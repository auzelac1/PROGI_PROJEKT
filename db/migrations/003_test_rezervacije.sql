--testne rezervacije za upravljanje flotom (nedostupnost, deaktivacija, O-13, e-pošta)
--pokretati SAMO na razvojnoj bazi, nakon 001_initial_schema.sql i 002_test_data.sql
--upute, popis rezervacija i očekivani rezultati: docs/working-docs/backend_instructions_test_reservations.md

begin;

create temp table test_klijent (
    oznaka text primary key,
    email  text not null
) on commit drop;

insert into test_klijent (oznaka, email) values
    ('K1', 'nikolina.zderic06@gmail.com');

--provjera: klijent postoji i ima ulogu klijent; sva plovila postoje
do $$
declare
    problem text;
begin
    select string_agg(t.email, ', ') into problem
    from test_klijent t
    left join korisnik k on lower(k.email) = lower(t.email)
    where k.uuid is null;
    if problem is not null then
        raise exception 'Nema korisnika s adresom: % (osoba se prvo mora prijaviti u aplikaciju)', problem;
    end if;

    select string_agg(k.email || ' (' || k.uloga || ')', ', ') into problem
    from test_klijent t
    join korisnik k on lower(k.email) = lower(t.email)
    where k.uloga <> 'klijent';
    if problem is not null then
        raise exception 'Testni korisnici moraju imati ulogu klijent: %', problem;
    end if;

    select string_agg(b.naziv, ', ') into problem
    from unnest(array['Adriana', 'Bura', 'Dupin']) as b (naziv)
    where not exists (select 1 from brod where brod.naziv = b.naziv);
    if problem is not null then
        raise exception 'Nema plovila: % (prvo pokrenuti 002_test_data.sql)', problem;
    end if;
end $$;

--brisanje prijašnjih rezervacija testnog klijenta (da se skripta može ponovno pokrenuti)
delete from rezervacija_usluga
where id_rezervacije in (
    select r.id_rezervacije
    from rezervacija r
    join korisnik k on k.uuid = r.uuid
    join test_klijent t on lower(t.email) = lower(k.email)
);

delete from rezervacija
where uuid in (
    select k.uuid
    from korisnik k
    join test_klijent t on lower(t.email) = lower(k.email)
);

--od i do su pomaci u danima od danas; starost je koliko je davno rezervacija napravljena
create temp table test_rezervacija (
    rb         integer primary key,
    klijent    text not null,
    brod       text not null,
    status     text not null,
    broj_osoba integer not null,
    od         integer not null,
    do_        integer not null,
    starost    interval not null,
    usluge     text[] not null
) on commit drop;

insert into test_rezervacija values
    --1. buduća potvrđena, s dodatnim uslugama
    (1, 'K1', 'Adriana',  'potvrdena', 6,  30, 36, interval '5 days',  array['skiper', 'završno čišćenje']),
    --2. buduća potvrđena, druga rezervacija na istom plovilu (drugi mail)
    (2, 'K1', 'Adriana',  'potvrdena', 4,  45, 48, interval '2 days',  array[]::text[]),
    --3. buduća otkazana: ne smije biti među pogođenima
    (3, 'K1', 'Adriana',  'otkazana',  2,  60, 62, interval '3 days',  array[]::text[]),
    --4. prošla potvrđena: ne smije biti među pogođenima, zadržava luku u kojoj je ostvarena
    (4, 'K1', 'Adriana',  'potvrdena', 8, -20, -14, interval '40 days', array['posteljina i ručnici']),
    --5. u tijeku, svježa (blokada vrijedi 10 min od pokretanja skripte)
    (5, 'K1', 'Bura',     'u tijeku',  5,  20, 25, interval '0',       array[]::text[]),
    --6. potvrđena koja završava danas: rubni slučaj, najam još traje
    (6, 'K1', 'Dupin',    'potvrdena', 8,  -3,  0, interval '10 days', array[]::text[]);

--cijena_uk: cijena po danu × broj dana (datumi su uključivi) + dodatne usluge jednokratno (O-04)
--rezervacija u tijeku nema ukupnu cijenu dok se ne potvrdi
insert into rezervacija (uuid, status, id_brod, broj_osoba, datum_preuzimanja, datum_povratka,
                         vrijeme_nastanak, id_luka, cijena_uk)
select k.uuid,
       r.status,
       b.id_brod,
       r.broj_osoba,
       current_date + r.od,
       current_date + r.do_,
       now() - r.starost,
       b.id_luka,
       case when r.status = 'u tijeku' then null
            else b.cijena_dan * (r.do_ - r.od + 1)
                 + (select coalesce(sum(mu.cijena), 0)
                    from model_usluge mu
                    join dodatne_usluge du on du.id_dodatne_usluge = mu.id_dodatne_usluge
                    where mu.id_model = b.id_model
                      and du.naziv = any(r.usluge))
       end
from test_rezervacija r
join test_klijent t on t.oznaka = r.klijent
join korisnik k on lower(k.email) = lower(t.email)
join brod b on b.naziv = r.brod
order by r.rb;

--dodatne usluge upisuju se samo za potvrđene rezervacije
insert into rezervacija_usluga (id_rezervacije, id_dodatne_usluge)
select rez.id_rezervacije, du.id_dodatne_usluge
from test_rezervacija r
join test_klijent t on t.oznaka = r.klijent
join korisnik k on lower(k.email) = lower(t.email)
join brod b on b.naziv = r.brod
join rezervacija rez on rez.uuid = k.uuid
                    and rez.id_brod = b.id_brod
                    and rez.datum_preuzimanja = current_date + r.od
join dodatne_usluge du on du.naziv = any(r.usluge)
join model_usluge mu on mu.id_model = b.id_model
                    and mu.id_dodatne_usluge = du.id_dodatne_usluge
where r.status = 'potvrdena';

--pregled upisanog
select rez.id_rezervacije, k.email, b.naziv as plovilo, rez.status,
       rez.datum_preuzimanja, rez.datum_povratka, rez.cijena_uk,
       (select string_agg(du.naziv, ', ')
        from rezervacija_usluga ru
        join dodatne_usluge du on du.id_dodatne_usluge = ru.id_dodatne_usluge
        where ru.id_rezervacije = rez.id_rezervacije) as usluge
from rezervacija rez
join korisnik k on k.uuid = rez.uuid
join brod b on b.id_brod = rez.id_brod
join test_klijent t on lower(t.email) = lower(k.email)
order by b.naziv, rez.datum_preuzimanja;

commit;
