from db import get_connection

#osnovni podaci o brodu + oprema + dodatne usluge (s cijenom) + podaci o luci + fotografije
def get_boat_info(id_boat): 
    with get_connection() as conn:
            basics = conn.execute("select * from brod where id_brod = %s", (id_boat,)).fetchone()
            if basics is None:
                return None
            equipment = conn.execute(
                """
                select oprema.id_opreme, oprema.naziv
                from model_oprema join
                                oprema on model_oprema.id_opreme = oprema.id_opreme
                where model_oprema.id_model = %s
                order by oprema.naziv
                """
                 , (basics["id_model"],)).fetchall()
            model_info = conn.execute("select * from model where id_model = %s", (basics["id_model"],)).fetchone()
            services = conn.execute(
                """
                select dodatne_usluge.id_dodatne_usluge, dodatne_usluge.naziv, model_usluge.cijena
                from model_usluge
                join dodatne_usluge on model_usluge.id_dodatne_usluge = dodatne_usluge.id_dodatne_usluge
                where model_usluge.id_model = %s
                order by dodatne_usluge.naziv
                """
                 , (basics["id_model"],)).fetchall()
            port_info = conn.execute("select * from luka where id_luka = %s",(basics["id_luka"],)).fetchone()
            photos = conn.execute("select * from fotografija where id_brod = %s order by redoslijed",(id_boat,)).fetchall()

            boat_info = {}
            boat_info["basics"] = basics
            boat_info["model"] = model_info
            boat_info["port"] = port_info
            boat_info["equipment"] = equipment
            boat_info["services"] = services
            boat_info["photos"] = photos

            return boat_info

def get_boat_busy_dates(id_boat, date_from, date_to):
    params = {"id": id_boat, "od": date_from, "do": date_to}
    with get_connection() as conn:
        return conn.execute("""
            select datum_preuzimanja as od, datum_povratka as do, 'rezervacija' as izvor
            from rezervacija
            where id_brod = %(id)s
              and datum_preuzimanja <= %(do)s
              and datum_povratka >= %(od)s
              and (status = 'potvrdena'
                   or (status = 'u tijeku' and vrijeme_nastanak > now() - interval '10 minutes'))

            union all

            select datum_pocetak, datum_kraj, 'nedostupnost'
            from nedostupnost
            where id_brod = %(id)s
              and datum_pocetak <= %(do)s
              and datum_kraj >= %(od)s

            order by od
        """, params).fetchall()
        
def pogodjene_rezervacije(id_brod, od=None, do=None, conn=None):
    params = {"id": id_brod, "od": od, "do": do}
    upit = """
        select r.id_rezervacije, k.ime, k.prezime, k.email, k.telefon,
            r.datum_preuzimanja, r.datum_povratka, r.status, b.naziv
        from rezervacija r
        join korisnik k on k.uuid = r.uuid
        join brod b on b.id_brod = r.id_brod
        where r.id_brod = %(id)s
            and r.datum_povratka >= current_date
            and (r.status = 'potvrdena'
                or (r.status = 'u tijeku'
                    and r.vrijeme_nastanak > now() - interval '10 minutes'))
            and (%(od)s::date is null or r.datum_povratka >= %(od)s)
            and (%(do)s::date is null or r.datum_preuzimanja <= %(do)s)
        order by r.datum_preuzimanja, r.id_rezervacije
    """
    if conn is not None:
        return conn.execute(upit, params).fetchall()
    with get_connection() as conn:
        return conn.execute(upit, params).fetchall()


def search_boats(date_from=None, date_to=None, num_of_people=None, port=None, category=None,
                 max_price=None, min_cabins=None, equipment=None, services=None):
    params = {"od": date_from, "do": date_to, "br_osoba": num_of_people,
              "luka": port, "kategorija": category,
              "max_cijena": max_price, "min_kabina": min_cabins,
              "oprema": list(set(equipment)) if equipment else None,
              "usluge": list(set(services)) if services else None}
    with get_connection() as conn:
        rows = conn.execute("""
            select b.id_brod, b.naziv, b.cijena_dan, b.godina_proizvodnje,
                   m.kategorija, m.tip, m.proizvodjac, m.model, m.kapacitet, m.broj_kabina,
                   l.id_luka, l.ime_luka,
                   (select f.url_foto from fotografija f
                     where f.id_brod = b.id_brod order by f.redoslijed limit 1) as naslovna_foto
            from brod b
            join model m on m.id_model = b.id_model
            join luka  l on l.id_luka  = b.id_luka
            where b.aktivan
              and (%(kategorija)s::text is null or m.kategorija = %(kategorija)s)
              and (%(luka)s::bigint is null or b.id_luka = %(luka)s)
              and (%(br_osoba)s::int is null or m.kapacitet >= %(br_osoba)s)
              and (%(max_cijena)s::numeric is null or b.cijena_dan <= %(max_cijena)s)
              and (%(min_kabina)s::int is null or m.broj_kabina >= %(min_kabina)s)
              and (%(oprema)s::bigint[] is null or b.id_model in(
                  select id_model from model_oprema
                  where id_opreme = any(%(oprema)s::bigint[])
                  group by id_model
                  having count(*) = cardinality(%(oprema)s::bigint[])
              ))
              and (%(usluge)s::bigint[] is null or b.id_model in(
                  select id_model from model_usluge
                  where id_dodatne_usluge = any(%(usluge)s::bigint[])
                  group by id_model
                  having count(*) = cardinality(%(usluge)s::bigint[])
              ))
              and (%(od)s::date is null or not exists (
                    select 1 from rezervacija r
                    where r.id_brod = b.id_brod
                      and (r.status = 'potvrdena'
                           or (r.status = 'u tijeku'
                               and r.vrijeme_nastanak > now() - interval '10 minutes'))
                      and r.datum_preuzimanja <= %(do)s and r.datum_povratka >= %(od)s))
              and (%(od)s::date is null or not exists (
                    select 1 from nedostupnost n
                    where n.id_brod = b.id_brod
                      and n.datum_pocetak <= %(do)s and n.datum_kraj >= %(od)s))
            order by b.cijena_dan
        """, params).fetchall()

    boats = []
    for row in rows:
        boats.append({
            "basics": {"id_brod": row["id_brod"], "naziv": row["naziv"],
                       "cijena_dan": row["cijena_dan"], "godina_proizvodnje": row["godina_proizvodnje"]},
            "model":  {"kategorija": row["kategorija"], "tip": row["tip"], "proizvodjac": row["proizvodjac"],
                       "model": row["model"], "kapacitet": row["kapacitet"], "broj_kabina": row["broj_kabina"]},
            "port":   {"id_luka": row["id_luka"], "ime_luka": row["ime_luka"]},
            "photos": [{"url_foto": row["naslovna_foto"]}] if row["naslovna_foto"] else [],
        })
    return boats


def admin_search_boats(num_of_people=None, port=None, category=None,
                       id_brod=None, naziv=None, status="aktivan"):
    params = {"br_osoba": num_of_people, "luka": port, "kategorija": category,
              "id_brod": id_brod, "naziv": naziv, "status": status}
    with get_connection() as conn:
        rows = conn.execute("""
            select b.id_brod, b.naziv, b.cijena_dan, b.godina_proizvodnje, b.aktivan,
                   m.kategorija, m.tip, m.proizvodjac, m.model, m.kapacitet, m.broj_kabina,
                   l.id_luka, l.ime_luka,
                   (select f.url_foto from fotografija f
                     where f.id_brod = b.id_brod order by f.redoslijed limit 1) as naslovna_foto
            from brod b
            join model m on m.id_model = b.id_model
            join luka  l on l.id_luka  = b.id_luka
            where (%(status)s = 'svi' or b.aktivan = (%(status)s = 'aktivan'))
              and (%(kategorija)s::text is null or m.kategorija = %(kategorija)s)
              and (%(luka)s::bigint is null or b.id_luka = %(luka)s)
              and (%(br_osoba)s::int is null or m.kapacitet >= %(br_osoba)s)
              and (%(id_brod)s::bigint is null or b.id_brod = %(id_brod)s)
              and (%(naziv)s::text is null or b.naziv ilike '%%' || %(naziv)s || '%%')
            order by b.id_brod
        """, params).fetchall()

    boats = []
    for row in rows:
        boats.append({
            "basics": {"id_brod": row["id_brod"], "naziv": row["naziv"],
                       "cijena_dan": row["cijena_dan"], "godina_proizvodnje": row["godina_proizvodnje"],
                       "aktivan": row["aktivan"]},
            "model":  {"kategorija": row["kategorija"], "tip": row["tip"], "proizvodjac": row["proizvodjac"],
                       "model": row["model"], "kapacitet": row["kapacitet"], "broj_kabina": row["broj_kabina"]},
            "port":   {"id_luka": row["id_luka"], "ime_luka": row["ime_luka"]},
            "photos": [{"url_foto": row["naslovna_foto"]}] if row["naslovna_foto"] else [],
        })
    return boats


def get_categories():
    return ["jedrilica", "motorni brod", "katamaran", "ostalo"]

def get_equipment():
    with get_connection() as conn:
        return conn.execute("select id_opreme, naziv from oprema order by naziv").fetchall()

def get_services():
    with get_connection() as conn:
        return conn.execute("select id_dodatne_usluge, naziv from dodatne_usluge order by naziv").fetchall()

def get_ports():
    with get_connection() as conn:
        return conn.execute("select id_luka, ime_luka, lat, lng from luka order by ime_luka").fetchall()

def zakljucaj_brod(id_brod, conn):
    return conn.execute(
        "select 1 from brod where id_brod = %s for update", (id_brod,)
    ).fetchone() is not None
    
def preklapa_nedostupnost(id_brod, od, do, conn):
    return conn.execute("""
        select 1 from nedostupnost
        where id_brod = %s and datum_pocetak <= %s and datum_kraj >= %s
        limit 1
    """, (id_brod, do, od)).fetchone() is not None
    
def otkazi_pogodjene(pogodjene, conn):
    potvrdene = [r for r in pogodjene if r["status"] == "potvrdena"]
    u_tijeku = [r["id_rezervacije"] for r in pogodjene if r["status"] == "u tijeku"]
    if potvrdene:
        conn.execute(
            "update rezervacija set status = 'otkazana' where id_rezervacije = any(%s::bigint[])",
            ([r["id_rezervacije"] for r in potvrdene],))
    if u_tijeku:
        conn.execute("delete from rezervacija_usluga where id_rezervacije = any(%s::bigint[])", (u_tijeku,))
        conn.execute("delete from rezervacija where id_rezervacije = any(%s::bigint[])", (u_tijeku,))
    return potvrdene


def upisi_nedostupnost(id_brod, od, do, razlog, conn):
    conn.execute("""
        insert into nedostupnost (id_brod, datum_pocetak, datum_kraj, razlog)
        values (%s, %s, %s, %s)
    """, (id_brod, od, do, razlog))

def postavi_aktivan(id_brod, aktivan, conn):
    conn.execute("update brod set aktivan = %s where id_brod = %s", (aktivan, id_brod))
 