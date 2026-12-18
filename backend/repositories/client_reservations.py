from db import get_connection

def get_valid_hold(uuid, conn=None): #druga fja. NE treba ovoj predati svoju konekciju (zato None)
    query = """
        SELECT r.id_rezervacije AS reservation_id,
               r.id_brod AS ship_id,
               b.naziv AS ship_name,
               r.datum_preuzimanja AS start_date,
               r.datum_povratka AS end_date,
               r.broj_osoba AS num_of_people,
               r.vrijeme_nastanak + interval '10 minutes' AS expires
        FROM rezervacija r
        JOIN brod b ON b.id_brod = r.id_brod
        WHERE r.uuid = %s
          AND r.status = 'u tijeku'
          AND r.vrijeme_nastanak + interval '10 minutes' > now()
        """
    if conn is not None:
        return conn.execute(query, (uuid,)).fetchone()
    with get_connection() as conn:
        return conn.execute(query, (uuid,)).fetchone()

def insert_hold(uuid, ship_id, start_date, end_date, num_of_people):
    # return (blokada, None) ili (None, error_code)
    raise NotImplementedError


def confirm_hold(uuid, reservation_id, services, ship_id, start_date, end_date):
    # return (rezervacija, None) ili (None, error_code)
    raise NotImplementedError

def delete_hold(uuid, reservation_id):
    # return None ili error_code
    raise NotImplementedError

def get_my_reservations(uuid):
    query = """
        SELECT r.id_rezervacije AS reservation_id,
               r.status AS status,
               CASE WHEN r.status = 'u tijeku' THEN r.vrijeme_nastanak + interval '10 minutes' END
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
        WHERE r.uuid = %s
              AND (r.status = 'u tijeku' AND r.vrijeme_nastanak + interval '10 minutes' > now()
              OR r.status = 'potvrdena'
              OR r.status = 'otkazana')
        ORDER BY r.datum_preuzimanja
        """
    with get_connection() as conn:
        return conn.execute(query, (uuid,)).fetchall()

def delete_expired_holds(conn):
    query = """
            DELETE FROM rezervacija
            WHERE rezervacija.vrijeme_nastanak + interval '10 minutes' <= now() 
            AND rezervacija.status = 'u tijeku'
            """
   
    conn.execute(query) #nema if jer conn nije None, već se obavezno predaje veza!
    

