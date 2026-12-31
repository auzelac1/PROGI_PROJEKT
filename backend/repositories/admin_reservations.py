from db import get_connection
from repositories import fleet
from repositories.client_reservations import is_period_available, calculate_price

UPIT_ADMIN_REZERVACIJE = """
    SELECT r.id_rezervacije AS reservation_id,
           k.ime AS client_firstname,
           k.prezime AS client_lastname,
           k.telefon AS client_tel_num,
           k.email AS client_email,
           r.status AS status,
           (r.status = 'potvrdena' AND r.datum_preuzimanja > current_date) AS editable,
           r.id_brod AS ship_id,
           b.naziv AS ship_name,
           r.datum_preuzimanja AS start_date,
           r.datum_povratka AS end_date,
           l.ime_luka AS port_name,
           r.broj_osoba AS num_of_people,
           coalesce((
                SELECT json_agg(json_build_array(du.id_dodatne_usluge, du.naziv) ORDER BY du.naziv)
                FROM rezervacija_usluga ru
                JOIN dodatne_usluge du ON ru.id_dodatne_usluge = du.id_dodatne_usluge
                WHERE ru.id_rezervacije = r.id_rezervacije
           ), '[]'::json) AS services,
           b.vrijeme_preuzimanja AS pick_up_time,
           b.vrijeme_povratka AS drop_off_time,
           r.cijena_uk AS final_price
    FROM rezervacija r
    JOIN korisnik k ON k.uuid = r.uuid
    JOIN brod b ON b.id_brod = r.id_brod
    JOIN luka l ON l.id_luka = r.id_luka
"""

def get_cancelled_reservations(ids):
    with get_connection() as conn:
        return conn.execute("""
        SELECT r.id_rezervacije, r.id_brod, k.ime, k.prezime, k.email, k.telefon, r.datum_preuzimanja, r.datum_povratka, b.naziv
        FROM rezervacija r 
        JOIN korisnik k ON k.uuid = r.uuid
        JOIN brod b ON b.id_brod = r.id_brod
        WHERE r.id_rezervacije = ANY(%s::bigint[]) AND r.status = 'otkazana'
        ORDER BY r.id_rezervacije 
        """, (ids,)).fetchall()

def update_reservation(reservation_id, status, reason, start_date, end_date, num_of_people, services):
    # vraća trojku (rezervacija, changed, error_code):
    #   (rezervacija, True, None)  - izmjena ili otkazivanje uspjelo, nešto se promijenilo
    #   (rezervacija, False, None) - ništa se nije promijenilo (nema upisa ni maila)
    #   (None, False, "<kod>")     - greška, kod iz routers/errors.py
    # rezervacija je rječnik s ključevima kao polja AdminReservation
    with get_connection() as conn:
        rezervacija = conn.execute("""
            SELECT id_brod
            FROM rezervacija
            WHERE id_rezervacije = %s AND status <> 'u tijeku'
            """, (reservation_id,)).fetchone()
        if rezervacija is None:
            return None, False, "not_found"
        
        fleet.zakljucaj_brod(rezervacija["id_brod"], conn)
        
        stara = conn.execute("""
            SELECT r.status, r.id_brod, r.datum_preuzimanja, r.datum_povratka,
                r.broj_osoba, b.id_model, m.kapacitet, r.datum_preuzimanja > current_date as buduca
                FROM rezervacija r
                JOIN brod b ON b.id_brod = r.id_brod
                JOIN model m ON m.id_model = b.id_model
                WHERE r.id_rezervacije = %s""", (reservation_id,)).fetchone()
        
        if stara["status"] != "potvrdena" or not stara["buduca"]:
            return None, False, "not_editable"
        
        if status == "otkazana":
            conn.execute("""
                UPDATE rezervacija SET status = 'otkazana'
                WHERE id_rezervacije = %s""", (reservation_id,))
            otkazana = conn.execute(
                UPIT_ADMIN_REZERVACIJE + " WHERE r.id_rezervacije = %s",
                (reservation_id,)
            ).fetchone()
            return otkazana, True, None
        
        if num_of_people > stara["kapacitet"]:
            return None, False, "capacity_exceeded"
        
        nove_usluge = set(services)
        
        stare_usluge = {red["id_dodatne_usluge"] for red in conn.execute("""
            SELECT id_dodatne_usluge
            FROM rezervacija_usluga
            WHERE id_rezervacije = %s""", (reservation_id,)).fetchall()}
        
        ponudene_usluge = {red["id_dodatne_usluge"] for red in conn.execute("""
            SELECT id_dodatne_usluge
            FROM model_usluge
            WHERE id_model = %s""", (stara["id_model"],)).fetchall()}
        
        if not nove_usluge <= (ponudene_usluge | stare_usluge):
            return None, False, "invalid_service"
        
        if not is_period_available(stara["id_brod"], start_date, end_date, conn,
                                   exclude_reservation_id = reservation_id):
            return None, False, "unavailable"
        
        datumi_promijenjeni = (start_date != stara["datum_preuzimanja"] or end_date != stara["datum_povratka"])
        usluge_promijenjene = nove_usluge != stare_usluge
        osobe_promijenjene = num_of_people != stara["broj_osoba"]
        
        if not (datumi_promijenjeni or usluge_promijenjene or osobe_promijenjene):
            nepromijenjena = conn.execute(
                UPIT_ADMIN_REZERVACIJE + " WHERE r.id_rezervacije = %s",
                (reservation_id,)
            ).fetchone()
            return nepromijenjena, False, None
        if datumi_promijenjeni or usluge_promijenjene:
            konacne_usluge = list(nove_usluge & ponudene_usluge)
            nova_cijena = calculate_price(stara["id_brod"], start_date, end_date, konacne_usluge, conn)
            conn.execute("""
                        UPDATE rezervacija
                        SET datum_preuzimanja = %s, datum_povratka = %s, broj_osoba = %s, cijena_uk = %s
                        WHERE id_rezervacije = %s""", (start_date, end_date, num_of_people, nova_cijena, reservation_id))
            
            conn.execute("""
                DELETE FROM rezervacija_usluga
                WHERE id_rezervacije = %s""", (reservation_id,))
            
            if konacne_usluge:
                conn.cursor().executemany("""
                    INSERT INTO rezervacija_usluga (id_rezervacije, id_dodatne_usluge)
                    VALUES (%s, %s)""", [(reservation_id, id_usluge) for id_usluge in konacne_usluge])
                
        else:
            conn.execute("""
                UPDATE rezervacija SET broj_osoba = %s
                WHERE id_rezervacije = %s""", (num_of_people, reservation_id))
        
        izmijenjena = conn.execute(
            UPIT_ADMIN_REZERVACIJE + " WHERE r.id_rezervacije = %s", (reservation_id,)
        ).fetchone()
        return izmijenjena, True, None

def get_all_reservations(status, date_from, date_to, search):
    query = """
        SELECT r.id_rezervacije AS reservation_id,
               k.ime AS client_firstname,
               k.prezime AS client_lastname,
               k.telefon AS client_tel_num,
               k.email AS client_email,
               r.status AS status,
               (r.status = 'potvrdena' AND r.datum_preuzimanja > current_date) AS editable,
               r.id_brod AS ship_id,
               b.naziv AS ship_name,
               r.datum_preuzimanja AS start_date,
               r.datum_povratka AS end_date,
               l.ime_luka AS port_name,
               r.broj_osoba AS num_of_people,
               coalesce((
                    SELECT json_agg(json_build_array(du.id_dodatne_usluge, du.naziv) ORDER BY du.naziv)
                    FROM rezervacija_usluga ru
                    JOIN dodatne_usluge du ON ru.id_dodatne_usluge = du.id_dodatne_usluge
                    WHERE ru.id_rezervacije = r.id_rezervacije
               ), '[]'::json) AS services,
               b.vrijeme_preuzimanja AS pick_up_time,
               b.vrijeme_povratka AS drop_off_time,
               r.cijena_uk AS final_price
        FROM rezervacija r
        JOIN korisnik k ON k.uuid = r.uuid
        JOIN brod b ON b.id_brod = r.id_brod
        JOIN luka l ON l.id_luka = r.id_luka
        WHERE r.status IN ('potvrdena', 'otkazana')
          AND (%(status)s::text IS NULL OR r.status = %(status)s)
          AND (%(date_from)s::date IS NULL OR r.datum_povratka >= %(date_from)s)
          AND (%(date_to)s::date IS NULL OR r.datum_preuzimanja <= %(date_to)s)
          AND (%(search)s::text IS NULL
               OR concat_ws(' ', k.ime, k.prezime) ILIKE %(search)s
               OR concat_ws(' ', k.prezime, k.ime) ILIKE %(search)s
               OR k.email ILIKE %(search)s)
        ORDER BY r.datum_preuzimanja, r.id_rezervacije
    """
    with get_connection() as conn:
        return conn.execute(query, {
            "status": status,
            "date_from": date_from,
            "date_to": date_to,
            "search": f"%{search}%" if search is not None else None,
        }).fetchall()
