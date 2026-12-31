from config import HOLD_DURATION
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

def get_boat_busy_dates(id_boat, date_from, date_to, exclude_reservation = None):
    params = {"id": id_boat, "od": date_from, "do": date_to, "hold_duration": HOLD_DURATION, "exclude_reservation": exclude_reservation}
    with get_connection() as conn:
        return conn.execute("""
            select datum_preuzimanja as od, datum_povratka as do, 'rezervacija' as izvor
            from rezervacija
            where id_brod = %(id)s
              and datum_preuzimanja <= %(do)s
              and datum_povratka >= %(od)s
              and (%(exclude_reservation)s::bigint is null or %(exclude_reservation)s != id_rezervacije)
              and (status = 'potvrdena'
                   or (status = 'u tijeku' and vrijeme_nastanak > now() - %(hold_duration)s))

            union all

            select datum_pocetak, datum_kraj, 'nedostupnost'
            from nedostupnost
            where id_brod = %(id)s
              and datum_pocetak <= %(do)s
              and datum_kraj >= %(od)s

            order by od
        """, params).fetchall()
        
def pogodjene_rezervacije(id_brod, od=None, do=None, conn=None, ukljuci_najam_u_tijeku=False):
    params = {"id": id_brod, "od": od, "do": do, "hold_duration": HOLD_DURATION,
              "ukljuci_najam_u_tijeku": ukljuci_najam_u_tijeku}
    upit = """
        select r.id_rezervacije, r.id_brod, k.ime, k.prezime, k.email, k.telefon,
            r.datum_preuzimanja, r.datum_povratka, r.status, b.naziv
        from rezervacija r
        join korisnik k on k.uuid = r.uuid
        join brod b on b.id_brod = r.id_brod
        where r.id_brod = %(id)s
            and r.datum_povratka >= current_date
            and (%(ukljuci_najam_u_tijeku)s or r.datum_preuzimanja > current_date)
            and (r.status = 'potvrdena'
                or (r.status = 'u tijeku'
                    and r.vrijeme_nastanak > now() - %(hold_duration)s))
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
              "usluge": list(set(services)) if services else None,
              "hold_duration": HOLD_DURATION}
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
                               and r.vrijeme_nastanak > now() - %(hold_duration)s))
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
                       id_brod=None, naziv=None, status="aktivan", max_price=None, min_cabins=None, equipment=None, services=None):
    params = {"br_osoba": num_of_people, "luka": port, "kategorija": category,
            "id_brod": id_brod, "naziv": naziv, "status": status,
            "max_cijena": max_price, "min_kabina": min_cabins,
            "oprema": list(set(equipment)) if equipment else None,
            "usluge": list(set(services)) if services else None}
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


def get_models():
    with get_connection() as conn:
        return conn.execute(
            """
            select m.*,
              coalesce(
                (
                  select json_agg(
                    json_build_object(
                      'id_opreme', o.id_opreme,
                      'naziv', o.naziv
                    ) order by o.naziv
                  )
                  from model_oprema mo
                  join oprema o on o.id_opreme = mo.id_opreme
                  where mo.id_model = m.id_model
                ),
                '[]'
              ) as equipment,
              coalesce(
                (
                  select json_agg(
                    json_build_object(
                      'id_dodatne_usluge', du.id_dodatne_usluge,
                      'naziv', du.naziv,
                      'cijena', mu.cijena
                    ) order by du.naziv
                  )
                  from model_usluge mu
                  join dodatne_usluge du
                    on du.id_dodatne_usluge = mu.id_dodatne_usluge
                  where mu.id_model = m.id_model
                ),
                '[]'
              ) as services
            from model m
            order by m.id_model
            """
        ).fetchall()


def _upsert_service_id(naziv: str, conn) -> int:
    ocisceni_naziv = naziv.strip()
    red = conn.execute(
        """
        insert into dodatne_usluge (naziv)
        values (%s)
        on conflict (naziv) do update set naziv = excluded.naziv
        returning id_dodatne_usluge
        """,
        (ocisceni_naziv,),
    ).fetchone()
    return red["id_dodatne_usluge"]


def update_model_services(id_model: int, services: list[dict]):
    with get_connection() as conn:
        model = conn.execute(
            "select id_model from model where id_model = %s", (id_model,)
        ).fetchone()
        if model is None:
            return None

        for stavka in services:
            id_usluge = stavka.get("id_dodatne_usluge")
            naziv = stavka.get("naziv")
            if id_usluge is None:
                if not naziv or not naziv.strip():
                    return {
                        "error": "los_zahtjev",
                        "detail": "Usluga mora imati id ili naziv.",
                    }
            else:
                postoji = conn.execute(
                    "select id_dodatne_usluge from dodatne_usluge where id_dodatne_usluge = %s",
                    (id_usluge,),
                ).fetchone()
                if postoji is None and (not naziv or not naziv.strip()):
                    return {
                        "error": "los_zahtjev",
                        "detail": "Odabrana usluga ne postoji.",
                    }

        conn.execute("delete from model_usluge where id_model = %s", (id_model,))

        vec_vidjeni_id_usluga = set()
        for stavka in services:
            id_usluge = stavka.get("id_dodatne_usluge")
            if id_usluge is None:
                id_usluge = _upsert_service_id(stavka["naziv"], conn)
            else:
                postoji = conn.execute(
                    "select id_dodatne_usluge from dodatne_usluge where id_dodatne_usluge = %s",
                    (id_usluge,),
                ).fetchone()
                if postoji is None:
                    id_usluge = _upsert_service_id(stavka["naziv"], conn)

            if id_usluge in vec_vidjeni_id_usluga:
                continue
            vec_vidjeni_id_usluga.add(id_usluge)

            conn.execute(
                """
                insert into model_usluge (id_model, id_dodatne_usluge, cijena)
                values (%s, %s, %s)
                """,
                (id_model, id_usluge, stavka["cijena"]),
            )

        return conn.execute(
            """
            select du.id_dodatne_usluge, du.naziv, mu.cijena
            from model_usluge mu
            join dodatne_usluge du on du.id_dodatne_usluge = mu.id_dodatne_usluge
            where mu.id_model = %s
            order by du.naziv
            """,
            (id_model,),
        ).fetchall()


def _upsert_equipment_id(naziv: str, conn) -> int:
    ocisceni_naziv = naziv.strip()
    red = conn.execute(
        """
        insert into oprema (naziv)
        values (%s)
        on conflict (naziv) do update set naziv = excluded.naziv
        returning id_opreme
        """,
        (ocisceni_naziv,),
    ).fetchone()
    return red["id_opreme"]


def update_model_equipment(id_model: int, equipment: list[dict]):
    with get_connection() as conn:
        model = conn.execute(
            "select id_model from model where id_model = %s", (id_model,)
        ).fetchone()
        if model is None:
            return None

        for stavka in equipment:
            id_opreme = stavka.get("id_opreme")
            naziv = stavka.get("naziv")
            if id_opreme is None:
                if not naziv or not naziv.strip():
                    return {
                        "error": "los_zahtjev",
                        "detail": "Oprema mora imati id ili naziv.",
                    }
            else:
                postoji = conn.execute(
                    "select id_opreme from oprema where id_opreme = %s",
                    (id_opreme,),
                ).fetchone()
                if postoji is None and (not naziv or not naziv.strip()):
                    return {
                        "error": "los_zahtjev",
                        "detail": "Odabrana oprema ne postoji.",
                    }

        conn.execute("delete from model_oprema where id_model = %s", (id_model,))

        vec_vidjeni_id_opreme = set()
        for stavka in equipment:
            id_opreme = stavka.get("id_opreme")
            if id_opreme is None:
                id_opreme = _upsert_equipment_id(stavka["naziv"], conn)
            else:
                postoji = conn.execute(
                    "select id_opreme from oprema where id_opreme = %s",
                    (id_opreme,),
                ).fetchone()
                if postoji is None:
                    id_opreme = _upsert_equipment_id(stavka["naziv"], conn)

            if id_opreme in vec_vidjeni_id_opreme:
                continue
            vec_vidjeni_id_opreme.add(id_opreme)

            conn.execute(
                """
                insert into model_oprema (id_model, id_opreme)
                values (%s, %s)
                """,
                (id_model, id_opreme),
            )

        return conn.execute(
            """
            select o.id_opreme, o.naziv
            from model_oprema mo
            join oprema o on o.id_opreme = mo.id_opreme
            where mo.id_model = %s
            order by o.naziv
            """,
            (id_model,),
        ).fetchall()


def update_boat_admin(id_brod: int, updates: dict):
    with get_connection() as conn:
        if not zakljucaj_brod(id_brod, conn):
            return {"error": "nije_pronadjeno"}

        trenutno = conn.execute(
            "select * from brod where id_brod = %s", (id_brod,)
        ).fetchone()

        novi_preuzimanje = updates.get(
            "vrijeme_preuzimanja", trenutno.get("vrijeme_preuzimanja")
        )
        novi_povratak = updates.get(
            "vrijeme_povratka", trenutno.get("vrijeme_povratka")
        )
        if (
            novi_preuzimanje is not None
            and novi_povratak is not None
            and novi_preuzimanje >= novi_povratak
        ):
            return {
                "error": "los_zahtjev",
                "detail": "Vrijeme preuzimanja mora biti prije vremena povratka.",
            }

        if updates.get("id_luka") is not None:
            luka = conn.execute(
                "select id_luka from luka where id_luka = %s", (updates["id_luka"],)
            ).fetchone()
            if luka is None:
                return {"error": "los_zahtjev", "detail": "Odabrana luka ne postoji."}

        if updates.get("id_model") is not None:
            model = conn.execute(
                "select id_model from model where id_model = %s", (updates["id_model"],)
            ).fetchone()
            if model is None:
                return {"error": "los_zahtjev", "detail": "Odabrani model ne postoji."}

        mijenja_luku = (
            updates.get("id_luka") is not None
            and updates["id_luka"] != trenutno["id_luka"]
        )
        if mijenja_luku:
            pogodjene = pogodjene_rezervacije(id_brod, conn=conn, ukljuci_najam_u_tijeku=True)
            if pogodjene:
                return {"error": "sukob", "reservations": pogodjene}

        if not updates:
            return {"boat": get_boat_info(id_brod)}

        dozvoljeni_stupci = [
            "naziv",
            "cijena_dan",
            "godina_proizvodnje",
            "id_luka",
            "id_model",
            "vrijeme_preuzimanja",
            "vrijeme_povratka",
        ]
        izrazi_za_azuriranje = []
        parametri = []
        for stupac in dozvoljeni_stupci:
            if stupac in updates and updates[stupac] is not None:
                izrazi_za_azuriranje.append(f"{stupac} = %s")
                parametri.append(updates[stupac])

        if izrazi_za_azuriranje:
            parametri.append(id_brod)
            conn.execute(
                f"update brod set {', '.join(izrazi_za_azuriranje)} where id_brod = %s",
                tuple(parametri),
            )

    return {"boat": get_boat_info(id_brod)}

def create_boat_admin(data: dict, photo_contents: list[bytes] | None = None):
    from repositories import photos

    with get_connection() as conn:
        preuzimanje = data.get("vrijeme_preuzimanja")
        povratak = data.get("vrijeme_povratka")
        if (
            preuzimanje is not None
            and povratak is not None
            and preuzimanje >= povratak
        ):
            return {
                "error": "los_zahtjev",
                "detail": "Vrijeme preuzimanja mora biti prije vremena povratka.",
            }

        luka = conn.execute(
            "select id_luka from luka where id_luka = %s", (data["id_luka"],)
        ).fetchone()
        if luka is None:
            return {"error": "los_zahtjev", "detail": "Odabrana luka ne postoji."}

        id_model = data.get("id_model")
        new_model = data.get("new_model")

        if new_model is not None:
            for usluga in new_model.get("services", []):
                id_usluge = usluga.get("id_dodatne_usluge")
                naziv = usluga.get("naziv")
                if id_usluge is None:
                    if not naziv or not naziv.strip():
                        return {
                            "error": "los_zahtjev",
                            "detail": "Usluga mora imati id ili naziv.",
                        }
                else:
                    postoji = conn.execute(
                        "select id_dodatne_usluge from dodatne_usluge where id_dodatne_usluge = %s",
                        (id_usluge,),
                    ).fetchone()
                    if postoji is None and (not naziv or not naziv.strip()):
                        return {
                            "error": "los_zahtjev",
                            "detail": "Odabrana usluga ne postoji.",
                        }

            for stavka_opreme in new_model.get("equipment", []):
                id_opreme = stavka_opreme.get("id_opreme")
                naziv = stavka_opreme.get("naziv")
                if id_opreme is None:
                    if not naziv or not naziv.strip():
                        return {
                            "error": "los_zahtjev",
                            "detail": "Oprema mora imati id ili naziv.",
                        }
                else:
                    postoji = conn.execute(
                        "select id_opreme from oprema where id_opreme = %s",
                        (id_opreme,),
                    ).fetchone()
                    if postoji is None and (not naziv or not naziv.strip()):
                        return {
                            "error": "los_zahtjev",
                            "detail": "Odabrana oprema ne postoji.",
                        }

            model_row = conn.execute(
                """
                insert into model (kategorija, tip, proizvodjac, model, kapacitet, broj_kabina, broj_lezajeva)
                values (%s, %s, %s, %s, %s, %s, %s)
                on conflict (proizvodjac, model) do nothing
                returning id_model
                """,
                (
                    new_model["kategorija"],
                    new_model.get("tip"),
                    new_model["proizvodjac"],
                    new_model["model"],
                    new_model["kapacitet"],
                    new_model.get("broj_kabina", 0),
                    new_model.get("broj_lezajeva", 0)
                ),
            ).fetchone()
            
            if model_row is None:
                return {
                    "error": "model_postoji",
                    "detail": "Model tog proizvođača i naziva već postoji. Odaberite ga s popisa.",
                }
            id_model = model_row["id_model"]

            vec_usluge = set()
            for s in new_model.get("services", []):
                id_usluge = s.get("id_dodatne_usluge")
                if id_usluge is None:
                    id_usluge = _upsert_service_id(s["naziv"], conn)
                else:
                    postoji = conn.execute(
                        "select id_dodatne_usluge from dodatne_usluge where id_dodatne_usluge = %s",
                        (id_usluge,),
                    ).fetchone()
                    if postoji is None:
                        id_usluge = _upsert_service_id(s["naziv"], conn)

                if id_usluge in vec_usluge:
                    continue
                vec_usluge.add(id_usluge)
                conn.execute(
                    """
                    insert into model_usluge (id_model, id_dodatne_usluge, cijena)
                    values (%s, %s, %s)
                    """,
                    (id_model, id_usluge, s["cijena"]),
                )

            vec_oprema = set()
            for eq in new_model.get("equipment", []):
                id_opreme = eq.get("id_opreme")
                if id_opreme is None:
                    id_opreme = _upsert_equipment_id(eq["naziv"], conn)
                else:
                    postoji = conn.execute(
                        "select id_opreme from oprema where id_opreme = %s",
                        (id_opreme,),
                    ).fetchone()
                    if postoji is None:
                        id_opreme = _upsert_equipment_id(eq["naziv"], conn)

                if id_opreme in vec_oprema:
                    continue
                vec_oprema.add(id_opreme)
                conn.execute(
                    """
                    insert into model_oprema (id_model, id_opreme)
                    values (%s, %s)
                    """,
                    (id_model, id_opreme),
                )
        else:
            if id_model is None:
                return {
                    "error": "los_zahtjev",
                    "detail": "Potrebno je poslati id_model ili new_model.",
                }
            model_row = conn.execute(
                "select id_model from model where id_model = %s", (id_model,)
            ).fetchone()
            if model_row is None:
                return {"error": "los_zahtjev", "detail": "Odabrani model ne postoji."}

        brod_row = conn.execute(
            """
            insert into brod (
                naziv, cijena_dan, godina_proizvodnje, id_luka, id_model,
                vrijeme_preuzimanja, vrijeme_povratka, aktivan
            )
            values (%s, %s, %s, %s, %s, %s, %s, %s)
            returning id_brod
            """,
            (
                data["naziv"],
                data["cijena_dan"],
                data["godina_proizvodnje"],
                data["id_luka"],
                id_model,
                preuzimanje,
                povratak,
                data.get("aktivan", True),
            ),
        ).fetchone()
        id_brod = brod_row["id_brod"]

        if photo_contents:
            photos.add_photos(conn, id_brod, photo_contents)

    return {"boat": get_boat_info(id_brod)}