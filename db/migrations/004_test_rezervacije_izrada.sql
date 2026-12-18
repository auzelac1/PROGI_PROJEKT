--testne rezervacije za izradu rezervacije (UC-001) i Moje rezervacije (F-4.1)
--pokretati SAMO na razvojnoj bazi, nakon 001, 002 i 003
--datumi su pomaci u danima od dana pokretanja, pa podaci ostaju budući kad god se skripta pokrene
--skripta se smije ponovno pokrenuti: prvo briše rezervacije testnih klijenata na plovilima iz ove skripte
--PAZNJA: 003 pri ponovnom pokretanju briše SVE rezervacije klijenta K1, pa i ove; nakon 003 ponovno pokrenuti 004
--
--što se s ovim podacima može provjeriti (D = dan pokretanja skripte):
--  kalendar zauzetih dana (GET /api/boats/{id}/busy): Tramontana D+14 do D+25 zauzeta, Lavanda D+7 do D+9, Lastavica D+30 do D+59
--  „Nastavi” → unavailable (2b): Tramontana s početkom D+18 (preklapa rezervaciju 1)
--  O-10, povratak i novi najam isti dan: Tramontana s početkom D+20 → unavailable (D+20 je dan povratka rezervacije 1)
--  O-10, dan nakon povratka: rezervacija 2 počinje D+21 i postoji; slobodno je ponovno od D+26
--  otkazana ne zauzima termin: Jugo D+40 do D+43 smije se rezervirati
--  „Nastavi” → capacity_exceeded (2a): Lavanda (kapacitet 8) s 9 osoba
--  najdulji najam: rezervacija 4 traje točno 30 dana
--  Moje rezervacije: K1 ima nadolazeće (1, 3), prošlu (6) i otkazanu (5); K2 ima nadolazeće (2, 4)
--  privatnost GET /api/reservations/mine: K1 ne smije vidjeti rezervacije 2 i 4, a K2 ne smije vidjeti 1, 3, 5 i 6
--blokade („u tijeku”) se ne upisuju jer vrijede samo 10 minuta; rade se kroz aplikaciju

begin;

create temp table test_klijent (
    oznaka text primary key,
    email  text not null
) on commit drop;

--K1 i K2: računi koji su se prijavili u aplikaciju i imaju ulogu klijent (ne admin)
insert into test_klijent (oznaka, email) values
    ('K1', 'nikolina.zderic06@gmail.com'),
    ('K2', 'roknjicvatra@gmail.com');

--provjera: klijenti postoje i imaju ulogu klijent; sva plovila postoje i aktivna su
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
    from unnest(array['Tramontana', 'Lavanda', 'Lastavica', 'Jugo']) as b (naziv)
    where not exists (select 1 from brod where brod.naziv = b.naziv and brod.aktivan);
    if problem is not null then
        raise exception 'Nema aktivnog plovila: % (prvo pokrenuti 002_test_data.sql ili ga aktivirati)', problem;
    end if;
end $$;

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
    --1. nadolazeća potvrđena, s dodatnim uslugama; povratak D+20 (rubni slučaj O-10)
    (1, 'K1', 'Tramontana', 'potvrdena', 6,  14, 20, interval '3 days',  array['skiper', 'posteljina i ručnici']),
    --2. drugi klijent, isto plovilo, počinje dan nakon povratka rezervacije 1 (O-10: dopušteno)
    (2, 'K2', 'Tramontana', 'potvrdena', 4,  21, 25, interval '1 day',   array[]::text[]),
    --3. nadolazeća potvrđena bez usluga, puni kapacitet modela (8)
    (3, 'K1', 'Lavanda',    'potvrdena', 8,   7,  9, interval '6 days',  array[]::text[]),
    --4. drugi klijent, najdulji dopušteni najam (30 dana, datumi uključivi)
    (4, 'K2', 'Lastavica',  'potvrdena', 2,  30, 59, interval '2 days',  array['transfer iz zračne luke']),
    --5. otkazana: ne zauzima termin, prikazuje se među otkazanima
    (5, 'K1', 'Jugo',       'otkazana',  3,  40, 43, interval '4 days',  array[]::text[]),
    --6. prošla potvrđena, s uslugom
    (6, 'K1', 'Jugo',       'potvrdena', 5, -10, -5, interval '30 days', array['završno čišćenje']);

--brisanje prijašnjih rezervacija testnih klijenata na plovilima iz ove skripte (ponovno pokretanje)
delete from rezervacija_usluga
where id_rezervacije in (
    select r.id_rezervacije
    from rezervacija r
    join korisnik k on k.uuid = r.uuid
    join test_klijent t on lower(t.email) = lower(k.email)
    join brod b on b.id_brod = r.id_brod
    where b.naziv in (select brod from test_rezervacija)
);

delete from rezervacija
where id_rezervacije in (
    select r.id_rezervacije
    from rezervacija r
    join korisnik k on k.uuid = r.uuid
    join test_klijent t on lower(t.email) = lower(k.email)
    join brod b on b.id_brod = r.id_brod
    where b.naziv in (select brod from test_rezervacija)
);

--cijena_uk: cijena po danu × broj dana (datumi su uključivi) + dodatne usluge jednokratno (O-04)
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
       b.cijena_dan * (r.do_ - r.od + 1)
       + (select coalesce(sum(mu.cijena), 0)
          from model_usluge mu
          join dodatne_usluge du on du.id_dodatne_usluge = mu.id_dodatne_usluge
          where mu.id_model = b.id_model
            and du.naziv = any(r.usluge))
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

--provjera: svaka navedena usluga postoji za model plovila (inače bi tiho izostala)
do $$
declare
    problem text;
begin
    select string_agg(r.rb || ': ' || u.naziv, ', ') into problem
    from test_rezervacija r
    cross join unnest(r.usluge) as u (naziv)
    join brod b on b.naziv = r.brod
    where not exists (
        select 1
        from model_usluge mu
        join dodatne_usluge du on du.id_dodatne_usluge = mu.id_dodatne_usluge
        where mu.id_model = b.id_model and du.naziv = u.naziv
    );
    if problem is not null then
        raise exception 'Usluga ne postoji za model plovila: %', problem;
    end if;
end $$;

--pregled upisanog
select rez.id_rezervacije, t.oznaka as klijent, b.naziv as plovilo, rez.status, rez.broj_osoba,
       rez.datum_preuzimanja, rez.datum_povratka, rez.cijena_uk,
       (select string_agg(du.naziv, ', ')
        from rezervacija_usluga ru
        join dodatne_usluge du on du.id_dodatne_usluge = ru.id_dodatne_usluge
        where ru.id_rezervacije = rez.id_rezervacije) as usluge
from rezervacija rez
join korisnik k on k.uuid = rez.uuid
join brod b on b.id_brod = rez.id_brod
join test_klijent t on lower(t.email) = lower(k.email)
where b.naziv in (select brod from test_rezervacija)
order by b.naziv, rez.datum_preuzimanja;

commit;
