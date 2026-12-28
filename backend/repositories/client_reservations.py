import psycopg
from config import HOLD_DURATION
from db import get_connection
from repositories import fleet

UPIT_MOJIH_REZERVACIJA = """
    SELECT r.id_rezervacije AS reservation_id,
           r.status AS status,
           CASE WHEN r.status = 'u tijeku' THEN r.vrijeme_nastanak + %s END
           AS expires,
           r.id_brod AS ship_id,
           b.naziv AS ship_name,
           r.datum_preuzimanja AS start_date,
           r.datum_povratka AS end_date,
           l.ime_luka AS port_name,
           r.broj_osoba AS num_of_people,
           ARRAY(
                SELECT du.naziv
                FROM rezervacija_usluga ru
                JOIN dodatne_usluge du ON ru.id_dodatne_usluge = du.id_dodatne_usluge
                WHERE ru.id_rezervacije = r.id_rezervacije
                ORDER BY du.naziv
            ) AS services,
            b.vrijeme_preuzimanja AS pick_up_time,
            b.vrijeme_povratka AS drop_off_time,
            r.cijena_uk AS final_price
    FROM rezervacija r
    JOIN brod b ON b.id_brod = r.id_brod
    JOIN luka l ON r.id_luka = l.id_luka
"""

def get_valid_hold(uuid, conn=None): #druga fja. NE treba ovoj predati svoju konekciju (zato None)
    query = """
        SELECT r.id_rezervacije AS reservation_id,
               r.id_brod AS ship_id,
               b.naziv AS ship_name,
               r.datum_preuzimanja AS start_date,
               r.datum_povratka AS end_date,
               r.broj_osoba AS num_of_people,
               r.vrijeme_nastanak + %s AS expires
        FROM rezervacija r
        JOIN brod b ON b.id_brod = r.id_brod
        WHERE r.uuid = %s
          AND r.status = 'u tijeku'
          AND r.vrijeme_nastanak + %s > now()
        """
    params = (HOLD_DURATION, uuid, HOLD_DURATION)
    if conn is not None:
        return conn.execute(query, params).fetchone()
    with get_connection() as conn:
        return conn.execute(query, params).fetchone()

def insert_hold(uuid, ship_id, start_date, end_date, num_of_people):
    # return (blokada, None) ili (None, error_code)
    try:
        with get_connection() as conn:
            if not fleet.zakljucaj_brod(ship_id, conn):
                return None, "not_found"

            plovilo = conn.execute("""
                SELECT b.aktivan, b.id_luka, m.kapacitet
                FROM brod b
                JOIN model m ON m.id_model = b.id_model
                WHERE b.id_brod = %s
                """, (ship_id,)).fetchone()

            if not plovilo["aktivan"]:
                return None, "inactive"
            if num_of_people > plovilo["kapacitet"]:
                return None, "capacity_exceeded"
            delete_expired_holds(conn)
            if get_valid_hold(uuid, conn) is not None:
                return None, "hold_exists"
            if not is_period_available(ship_id, start_date, end_date, conn):
                return None, "unavailable"

            conn.execute("""
                INSERT INTO rezervacija (uuid, status, id_brod, broj_osoba, datum_preuzimanja, datum_povratka, id_luka)
                VALUES (%s, 'u tijeku', %s, %s, %s, %s, %s)
                """, (uuid, ship_id, num_of_people, start_date, end_date, plovilo["id_luka"]))

            return get_valid_hold(uuid, conn), None

    except psycopg.errors.UniqueViolation:
        return None, "hold_exists"


def calculate_price(ship_id, start_date, end_date, services, conn):
    plovilo = conn.execute("""
        SELECT b.cijena_dan, b.id_model
        FROM brod b
        WHERE b.id_brod = %s
        """, (ship_id,)).fetchone()
    if plovilo is None:
        raise LookupError("Ship not found")

    broj_dana = (end_date - start_date).days + 1
    cijena_plovila = plovilo["cijena_dan"] * broj_dana

    jedinstvene_usluge = list(dict.fromkeys(services))
    if not jedinstvene_usluge:
        return cijena_plovila

    cijena_usluga = conn.execute("""
        SELECT COALESCE(SUM(mu.cijena), 0) AS services_total
        FROM model_usluge mu
        WHERE mu.id_model = %s
          AND mu.id_dodatne_usluge = ANY(%s::bigint[])
        """, (plovilo["id_model"], jedinstvene_usluge)).fetchone()["services_total"]

    return cijena_plovila + cijena_usluga


def confirm_hold(uuid, reservation_id, services, ship_id, start_date, end_date):
    # return (rezervacija, None) ili (None, error_code)
    with get_connection() as conn:
        if not fleet.zakljucaj_brod(ship_id, conn):
            return None, "not_found"

        blokada = conn.execute("""
            SELECT r.id_rezervacije, r.status, r.id_brod,
                   r.datum_preuzimanja, r.datum_povratka,
                   r.vrijeme_nastanak + %s <= now() AS istekla
            FROM rezervacija r
            WHERE r.id_rezervacije = %s AND r.uuid = %s
            """, (HOLD_DURATION, reservation_id, uuid)).fetchone()

        if blokada is None:
            plovilo = conn.execute(
                "SELECT aktivan FROM brod WHERE id_brod = %s",
                (ship_id,)
            ).fetchone()
            if plovilo is not None and not plovilo["aktivan"]:
                return None, "inactive"
            if fleet.preklapa_nedostupnost(ship_id, start_date, end_date, conn):
                return None, "unavailable"
            return None, "expired"

        if blokada["status"] == "potvrdena":
            return None, "already_confirmed"

        if blokada["status"] != "u tijeku":
            return None, "expired"

        if blokada["istekla"]:
            conn.execute(
                "DELETE FROM rezervacija WHERE id_rezervacije = %s",
                (reservation_id,)
            )
            return None, "expired"

        jedinstvene_usluge = list(dict.fromkeys(services))
        model_plovila = conn.execute("""
            SELECT b.id_model
            FROM brod b
            WHERE b.id_brod = %s
            """, (blokada["id_brod"],)).fetchone()
        if model_plovila is None:
            return None, "not_found"

        if jedinstvene_usluge:
            broj_vazecih_usluga = conn.execute("""
                SELECT COUNT(*) AS valid_count
                FROM model_usluge
                WHERE id_model = %s
                  AND id_dodatne_usluge = ANY(%s::bigint[])
                """, (model_plovila["id_model"], jedinstvene_usluge)).fetchone()["valid_count"]

            if broj_vazecih_usluga != len(jedinstvene_usluge):
                return None, "invalid_service"

        konacna_cijena = calculate_price(
            blokada["id_brod"],
            blokada["datum_preuzimanja"],
            blokada["datum_povratka"],
            jedinstvene_usluge,
            conn
        )

        conn.execute("""
            UPDATE rezervacija
            SET status = 'potvrdena', cijena_uk = %s
            WHERE id_rezervacije = %s
            """, (konacna_cijena, reservation_id))

        if jedinstvene_usluge:
            conn.cursor().executemany("""
                INSERT INTO rezervacija_usluga (id_rezervacije, id_dodatne_usluge)
                VALUES (%s, %s)
                """, [(reservation_id, id_usluge) for id_usluge in jedinstvene_usluge])

        potvrdena = conn.execute(
            UPIT_MOJIH_REZERVACIJA + " WHERE r.id_rezervacije = %s",
            (HOLD_DURATION, reservation_id)
        ).fetchone()
        return potvrdena, None

def delete_hold(uuid, reservation_id):
    with get_connection() as conn:
        blokada = conn.execute("""
            SELECT id_brod, status
            FROM rezervacija
            WHERE id_rezervacije = %s AND uuid = %s
            """, (reservation_id, uuid)).fetchone()
        if blokada is None:
            return None

        if not fleet.zakljucaj_brod(blokada["id_brod"], conn):
            return None

        trenutno_stanje = conn.execute("""
            SELECT status
            FROM rezervacija
            WHERE id_rezervacije = %s AND uuid = %s
            """, (reservation_id, uuid)).fetchone()
        if trenutno_stanje is None:
            return None
        if trenutno_stanje["status"] == "potvrdena":
            return "already_confirmed"
        if trenutno_stanje["status"] == "u tijeku":
            conn.execute(
                "DELETE FROM rezervacija WHERE id_rezervacije = %s",
                (reservation_id,)
            )
        return None

def get_my_reservations(uuid):
    upit = UPIT_MOJIH_REZERVACIJA + """
        WHERE r.uuid = %s
              AND (r.status = 'u tijeku' AND r.vrijeme_nastanak + %s > now()
              OR r.status = 'potvrdena'
              OR r.status = 'otkazana')
        ORDER BY r.datum_preuzimanja
        """
    with get_connection() as conn:
        return conn.execute(upit, (HOLD_DURATION, uuid, HOLD_DURATION)).fetchall()

def delete_expired_holds(conn):
    query = """
            DELETE FROM rezervacija
            WHERE rezervacija.vrijeme_nastanak + %s <= now()
            AND rezervacija.status = 'u tijeku'
            """
   
    conn.execute(query, (HOLD_DURATION,))
    
def is_period_available(ship_id, start_date, end_date, conn, exclude_reservation_id=None):
    query = """
        SELECT 1
        FROM rezervacija
        WHERE id_brod = %(ship_id)s
          AND datum_preuzimanja <= %(end_date)s
          AND datum_povratka >= %(start_date)s
          AND (%(exclude_reservation_id)s::bigint is null or %(exclude_reservation_id)s != id_rezervacije)
          AND (status = 'potvrdena'
               OR (status = 'u tijeku' AND vrijeme_nastanak > now() - %(hold_duration)s))
        LIMIT 1
        """
    params = {"ship_id": ship_id, "start_date": start_date, "end_date": end_date, "hold_duration": HOLD_DURATION, "exclude_reservation_id": exclude_reservation_id}
    reservation_overlaps = conn.execute(query, params).fetchone() is not None

    if reservation_overlaps:
        return False
    return not fleet.preklapa_nedostupnost(ship_id, start_date, end_date, conn)