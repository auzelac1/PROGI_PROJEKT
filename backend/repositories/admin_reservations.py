from db import get_connection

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
    raise NotImplementedError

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
               OR k.ime ILIKE %(search)s
               OR k.prezime ILIKE %(search)s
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
