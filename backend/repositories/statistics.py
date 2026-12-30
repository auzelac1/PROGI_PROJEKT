from db import get_connection

def get_monthly(date_from, date_to, conn):
    return conn.execute("""
        SELECT mjeseci.mjesec::date AS month,
               COUNT(rezervacija.id_rezervacije)
                   FILTER (WHERE rezervacija.status = 'potvrdena') AS reservations,
               COUNT(rezervacija.id_rezervacije)
                   FILTER (WHERE rezervacija.status = 'otkazana') AS cancelled,
               COALESCE(
                   SUM(rezervacija.cijena_uk)
                       FILTER (WHERE rezervacija.status = 'potvrdena'),
                   0
               ) AS revenue
        FROM generate_series(
            date_trunc('month', %(date_from)s::date),
            date_trunc('month', %(date_to)s::date),
            interval '1 month'
        ) AS mjeseci(mjesec)
        LEFT JOIN rezervacija
            ON date_trunc('month', rezervacija.datum_preuzimanja::date) = mjeseci.mjesec
           AND rezervacija.datum_preuzimanja::date
               BETWEEN %(date_from)s::date AND %(date_to)s::date
        GROUP BY mjeseci.mjesec
        ORDER BY mjeseci.mjesec
    """, {"date_from": date_from, "date_to": date_to}).fetchall()

def get_boat_stats(date_from, date_to, conn):
    return conn.execute("""
        WITH razdoblje AS (
            SELECT (%(date_to)s::date - %(date_from)s::date + 1) AS broj_dana
        ),
        rezervacije AS (
            SELECT rezervacija.id_brod,
                   SUM(
                       LEAST(rezervacija.datum_povratka, %(date_to)s::date)
                       - GREATEST(rezervacija.datum_preuzimanja, %(date_from)s::date)
                       + 1
                   ) AS dani_najma,
                   COALESCE(
                       SUM(rezervacija.cijena_uk)
                           FILTER (
                               WHERE rezervacija.datum_preuzimanja::date
                                   BETWEEN %(date_from)s::date AND %(date_to)s::date
                           ),
                       0
                   ) AS prihod
            FROM rezervacija
            WHERE rezervacija.status = 'potvrdena'
              AND rezervacija.datum_preuzimanja::date <= %(date_to)s::date
              AND rezervacija.datum_povratka::date >= %(date_from)s::date
            GROUP BY rezervacija.id_brod
        ),
        nedostupnosti AS (
            SELECT n.id_brod,
                   COUNT(DISTINCT d.dan) AS dani_nedostupnosti
            FROM nedostupnost n
            CROSS JOIN LATERAL generate_series(
                GREATEST(n.datum_pocetak, %(date_from)s::date),
                LEAST(n.datum_kraj, %(date_to)s::date),
                interval '1 day'
            ) AS d(dan)
            WHERE n.datum_pocetak::date <= %(date_to)s::date
              AND n.datum_kraj::date >= %(date_from)s::date
            GROUP BY n.id_brod
        )
        SELECT brod.id_brod AS boat_id,
               brod.naziv AS boat_name,
               brod.aktivan AS active,
               luka.ime_luka AS port_name,
               COALESCE(rezervacije.dani_najma, 0) AS rented_days,
               razdoblje.broj_dana - COALESCE(nedostupnosti.dani_nedostupnosti, 0)
                   AS days_available,
               COALESCE(rezervacije.dani_najma, 0)::float
                   / NULLIF(
                       razdoblje.broj_dana
                       - COALESCE(nedostupnosti.dani_nedostupnosti, 0),
                       0
                   ) AS occupancy,
               COALESCE(rezervacije.prihod, 0) AS revenue
        FROM brod
        JOIN luka ON luka.id_luka = brod.id_luka
        CROSS JOIN razdoblje
        LEFT JOIN rezervacije ON rezervacije.id_brod = brod.id_brod
        LEFT JOIN nedostupnosti ON nedostupnosti.id_brod = brod.id_brod
        WHERE brod.aktivan
           OR rezervacije.id_brod IS NOT NULL
        ORDER BY occupancy DESC NULLS LAST, brod.naziv
    """, {"date_from": date_from, "date_to": date_to}).fetchall()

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