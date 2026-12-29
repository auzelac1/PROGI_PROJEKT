from db import get_connection

def get_monthly(date_from, date_to, conn):
    raise NotImplementedError          # antonija

def get_boat_stats(date_from, date_to, conn):
    raise NotImplementedError          # antonija

def get_cat_stat(date_from, date_to, conn):
    return conn.execute("""
        SELECT k.kategorija AS category_name, COUNT(r.id_rezervacije) as reservations, 
        coalesce(SUM(r.datum_povratka - r.datum_preuzimanja + 1), 0) as rented_days,
        coalesce(SUM(r.cijena_uk), 0) as revenue
        FROM (VALUES('jedrilica'), ('motorni brod'), ('katamaran'), ('ostalo')) AS k(kategorija)
        LEFT JOIN model m ON m.kategorija = k.kategorija
        LEFT JOIN brod b on b.id_model = m.id_model
        LEFT JOIN rezervacija r on r.id_brod = b.id_brod
        AND r.status = 'potvrdena' AND r.datum_preuzimanja BETWEEN %(date_from)s AND %(date_to)s
        GROUP BY k.kategorija
        ORDER BY reservations DESC, category_name""",
        {"date_from": date_from, "date_to": date_to}).fetchall()         # nikolina

def get_services_stat(date_from, date_to, conn): 
    return conn.execute("""
        WITH ukupno AS(
            SELECT COUNT(*) AS broj
            FROM rezervacija WHERE status = 'potvrdena'
            AND datum_preuzimanja BETWEEN %(date_from)s AND %(date_to)s
        )
        SELECT d.id_dodatne_usluge AS service_id, d.naziv AS service_name,
        COUNT(r.id_rezervacije) as reservations, COUNT(r.id_rezervacije)::float/ NULLIF(u.broj, 0) AS reservation_share
        FROM dodatne_usluge d
        CROSS JOIN ukupno u
        LEFT JOIN rezervacija_usluga ru ON d.id_dodatne_usluge = ru.id_dodatne_usluge
        LEFT JOIN rezervacija r ON r.id_rezervacije = ru.id_rezervacije
        AND r.status = 'potvrdena'
        AND r.datum_preuzimanja BETWEEN %(date_from)s AND %(date_to)s
        GROUP BY d.id_dodatne_usluge, d.naziv, u.broj
        ORDER BY reservations DESC, service_name""",
        {"date_from":date_from, "date_to": date_to}).fetchall()

def get_statistics_data(date_from, date_to):
    with get_connection() as conn:
        return (
            get_monthly(date_from, date_to, conn),
            get_boat_stats(date_from, date_to, conn),
            get_cat_stat(date_from, date_to, conn),
            get_services_stat(date_from, date_to, conn),
        )