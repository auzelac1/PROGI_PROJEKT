from db import get_connection

def fetch_schedule(date_from, date_to, port_id):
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
        WHERE r.status IN ('potvrdena')
            AND 
                ((r.datum_povratka >= %(date_from)s AND r.datum_povratka <= %(date_to)s)
                OR (r.datum_preuzimanja >= %(date_from)s AND r.datum_preuzimanja <= %(date_to)s))
            AND (%(port_id)s::bigint IS NULL OR r.id_luka = %(port_id)s)
        ORDER BY r.datum_preuzimanja, r.id_rezervacije
    """
    with get_connection() as conn:
        return conn.execute(query, {
            "date_from": date_from,
            "date_to": date_to,
            "port_id": port_id
        }).fetchall()

