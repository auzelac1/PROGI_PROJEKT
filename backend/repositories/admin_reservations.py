from db import get_connection

def get_cancelled_reservations(ids):
    with get_connection() as conn:
        return conn.execute("""
        SELECT r.id_rezervacije, k.ime, k.prezime, k.email, k.telefon, r.datum_preuzimanja, r.datum_povratka, b.naziv
        FROM rezervacija r 
        JOIN korisnik k ON k.uuid = r.uuid
        JOIN brod b ON b.id_brod = r.id_brod
        WHERE r.id_rezervacije = ANY(%s::bigint[]) AND r.status = 'otkazana'
        ORDER BY r.id_rezervacije 
        """, (ids,)).fetchall()