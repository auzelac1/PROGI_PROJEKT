--testni podaci za upravljanje rezervacijama, raspored preuzimanja i povrata te statistiku
--pokretati SAMO na razvojnoj bazi, nakon 001 i 002 (003 i 004 nisu potrebni, ali smiju postojati)
--datumi su pomaci od dana pokretanja (D), pa podaci ostaju smisleni kad god se skripta pokrene
--skripta se smije ponovno pokrenuti: prvo briše ono što je sama upisala
--PAZNJA: briše i rezervacije testnog klijenta (testna prijava) na Kornatu, Maestralu, Sunriseu i Sunsetu
--
--korisnici (testna prijava, ista uuid kao u backendu, get_or_create_test_user):
--  internal-test:klijent   testni klijent; njegove su rezervacije za uređivanje i otkazivanje
--  internal-test:djelatnik testni djelatnik za raspored
--  test-005:*              izmišljeni klijenti za raspored i statistiku (adrese @example.invalid,
--                          e-pošta im se ne može poslati, pa se vidi popis neposlanih obavijesti)
--
--što se može provjeriti (D = dan pokretanja):
--  UPRAVLJANJE (testni klijent; admin na /reservations, klijent u Mojim rezervacijama)
--    U1 Kornat     D+10..D+16  nadolazeća potvrđena s uslugama: uređivanje (datumi, osobe, usluge)
--    U2 Maestral   D+20..D+24  nadolazeća potvrđena: otkazivanje s razlogom
--    U3 Sunrise    D-1..D+3    najam koji traje: nema gumba Uredi/Otkaži, alter-reservation → not_editable
--    U4 Kornat     D-20..D-14  prošla potvrđena: samo pregled
--    U5 Maestral   D+30..D+33  buduća otkazana: samo pregled, ne zauzima termin
--    U6 Sunset     D+12..D+15  povučena usluga: „SUP daska” je u rezervaciji, a model je ne nudi
--                              (oznaka „Povučena”; nestaje tek ako se promijene datumi ili usluge)
--  RASPORED (/schedule, zadano D..D+7, djelatnik ili admin)
--    R1 Kornat     D..D+5      preuzimanje i povrat u istom tjednu: pojavi se dvaput (Šibenik)
--    R2 Maestral   D+2..D+9    samo preuzimanje u tjednu (Split)
--    R3 Sunset     D-5..D+1    samo povrat u tjednu (Dubrovnik)
--    R4 Sunrise    D+5..D+6    preuzimanje i povrat u istom tjednu (Punat)
--    U3 Sunrise    D-1..D+3    povrat u tjednu
--    R5 Sirena     D-3..D+12   traje kroz cijeli tjedan: NE smije se pojaviti
--    filtar po luci: Šibenik, Split, Dubrovnik i Punat imaju barem po jedan redak
--  STATISTIKA (/statistics, voditelj; M = tekući mjesec, pomaci u mjesecima)
--    potvrđene rezervacije od M-11 do M+11 (prošle i buduće), s otkazanima između njih
--    M-4 nema nijedno preuzimanje (redak s nulama), ali u njega ulazi rezervacija iz M-5
--    S7 Sunset     preuzimanje 27. u M-5, povrat u M-4: prihod u M-5, dani zauzetosti u oba mjeseca
--    Odyssey       nedostupnost od 3. do 12. u M-3: smanjuje dostupne dane
--    Neptun        deaktivirano plovilo s prošlom potvrđenom rezervacijom (M-2): pojavi se u zauzetosti
--    Anima         deaktivirano plovilo bez rezervacija: ne smije se pojaviti
--    kategorija „ostalo” i usluga „oprema za ronjenje” nemaju rezervacija iz ove skripte
--blokade („u tijeku”) se ne upisuju jer vrijede samo 10 minuta

begin;

--datum u mjesecu pomaknutom od tekućeg: pg_temp.mj(-3, 12) = 12. dan prije tri mjeseca
create function pg_temp.mj(pomak integer, dan integer) returns date
language sql immutable as $$
    select (date_trunc('month', current_date) + make_interval(months => pomak))::date + (dan - 1)
$$;

create temp table test_klijent (
    oznaka  text primary key,
    uuid    text not null,
    ime     text not null,
    prezime text not null,
    email   text not null,
    telefon text
) on commit drop;

insert into test_klijent values
    ('T',  'internal-test:klijent',   'Test',  'Klijent', 'test-klijent@example.invalid', null),
    ('MH', 'test-005:marko.horvat',   'Marko', 'Horvat',  'marko.horvat@example.invalid', '+385911234567'),
    ('IK', 'test-005:ivana.kovac',    'Ivana', 'Kovač',   'ivana.kovac@example.invalid',  '+385922345678'),
    ('LB', 'test-005:luka.babic',     'Luka',  'Babić',   'luka.babic@example.invalid',   '+385983456789'),
    ('PN', 'test-005:petra.novak',    'Petra', 'Novak',   'petra.novak@example.invalid',  '+385954567890');

--testni klijent i djelatnik: kao pri testnoj prijavi (uloga se popravi, e-pošta ostaje ako ju je tester promijenio)
insert into korisnik (uuid, ime, prezime, email, uloga) values
    ('internal-test:klijent',   'Test', 'Klijent',   'test-klijent@example.invalid',   'klijent'),
    ('internal-test:djelatnik', 'Test', 'Djelatnik', 'test-djelatnik@example.invalid', 'djelatnik')
on conflict (uuid) do update set uloga = excluded.uloga;

insert into korisnik (uuid, ime, prezime, email, telefon, uloga)
select uuid, ime, prezime, email, telefon, 'klijent'
from test_klijent
where oznaka <> 'T'
on conflict (uuid) do nothing;

--provjera plovila: postoje, aktivna su (osim Neptuna i Anime, koji moraju biti deaktivirani)
do $$
declare
    problem text;
begin
    select string_agg(p.naziv, ', ') into problem
    from unnest(array['Kornat', 'Maestral', 'Sunrise', 'Sunset', 'Sirena',
                      'Mirna', 'Nevera', 'Vila Velebita', 'Odyssey']) as p (naziv)
    where not exists (select 1 from brod b where b.naziv = p.naziv and b.aktivan);
    if problem is not null then
        raise exception 'Nema aktivnog plovila: % (pokrenuti 002_test_data.sql ili aktivirati plovilo)', problem;
    end if;

    select string_agg(p.naziv, ', ') into problem
    from unnest(array['Neptun', 'Anima']) as p (naziv)
    where not exists (select 1 from brod b where b.naziv = p.naziv and not b.aktivan);
    if problem is not null then
        raise exception 'Plovilo mora postojati i biti deaktivirano: %', problem;
    end if;
end $$;

--usluge: obične (model ih nudi, cijena iz model_usluge); povucene (model ih ne nudi, cijena iz cijena_povucenih)
create temp table test_rezervacija (
    rb               text primary key,
    klijent          text not null,
    brod             text not null,
    status           text not null,
    broj_osoba       integer not null,
    od               date not null,
    do_              date not null,
    starost          interval not null,
    usluge           text[] not null default array[]::text[],
    povucene         text[] not null default array[]::text[],
    cijena_povucenih numeric(10, 2) not null default 0
) on commit drop;

insert into test_rezervacija
    (rb, klijent, brod, status, broj_osoba, od, do_, starost, usluge, povucene, cijena_povucenih)
values
    --upravljanje (testni klijent)
    ('U1', 'T', 'Kornat',   'potvrdena', 6, current_date + 10, current_date + 16, interval '5 days',
           array['skiper', 'posteljina i ručnici'], array[]::text[], 0),
    ('U2', 'T', 'Maestral', 'potvrdena', 4, current_date + 20, current_date + 24, interval '3 days',
           array['transfer iz zračne luke'], array[]::text[], 0),
    ('U3', 'T', 'Sunrise',  'potvrdena', 5, current_date - 1,  current_date + 3,  interval '20 days',
           array['završno čišćenje'], array[]::text[], 0),
    ('U4', 'T', 'Kornat',   'potvrdena', 6, current_date - 20, current_date - 14, interval '45 days',
           array['posteljina i ručnici'], array[]::text[], 0),
    ('U5', 'T', 'Maestral', 'otkazana',  3, current_date + 30, current_date + 33, interval '10 days',
           array[]::text[], array[]::text[], 0),
    ('U6', 'T', 'Sunset',   'potvrdena', 4, current_date + 12, current_date + 15, interval '30 days',
           array['skiper'], array['SUP daska'], 50.00),

    --raspored (izmišljeni klijenti)
    ('R1', 'MH', 'Kornat',   'potvrdena', 8, current_date,      current_date + 5,  interval '14 days',
           array['skiper'], array[]::text[], 0),
    ('R2', 'IK', 'Maestral', 'potvrdena', 6, current_date + 2,  current_date + 9,  interval '9 days',
           array['posteljina i ručnici', 'završno čišćenje'], array[]::text[], 0),
    ('R3', 'LB', 'Sunset',   'potvrdena', 4, current_date - 5,  current_date + 1,  interval '25 days',
           array[]::text[], array[]::text[], 0),
    ('R4', 'PN', 'Sunrise',  'potvrdena', 2, current_date + 5,  current_date + 6,  interval '2 days',
           array[]::text[], array[]::text[], 0),
    ('R5', 'MH', 'Sirena',   'potvrdena', 9, current_date - 3,  current_date + 12, interval '40 days',
           array['skiper', 'transfer iz zračne luke'], array[]::text[], 0),

    --statistika (izmišljeni klijenti; preuzimanje određuje mjesec)
    ('S1',  'IK', 'Mirna',         'potvrdena', 8,  pg_temp.mj(-11, 12), pg_temp.mj(-11, 18), interval '1 day',
            array['skiper'], array[]::text[], 0),
    ('S2',  'LB', 'Nevera',        'potvrdena', 4,  pg_temp.mj(-10, 12), pg_temp.mj(-10, 15), interval '1 day',
            array['posteljina i ručnici'], array[]::text[], 0),
    ('S3',  'PN', 'Vila Velebita', 'potvrdena', 6,  pg_temp.mj(-9, 13),  pg_temp.mj(-9, 17),  interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S4',  'MH', 'Odyssey',       'potvrdena', 10, pg_temp.mj(-8, 12),  pg_temp.mj(-8, 18),  interval '1 day',
            array['skiper', 'SUP daska'], array[]::text[], 0),
    ('S5',  'IK', 'Mirna',         'otkazana',  6,  pg_temp.mj(-7, 14),  pg_temp.mj(-7, 16),  interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S6',  'LB', 'Nevera',        'potvrdena', 5,  pg_temp.mj(-6, 12),  pg_temp.mj(-6, 17),  interval '1 day',
            array['Ronilačka oprema'], array[]::text[], 0),
    ('S7',  'PN', 'Sunset',        'potvrdena', 3,  pg_temp.mj(-5, 27),  pg_temp.mj(-5, 27) + 6, interval '1 day',
            array['transfer iz zračne luke'], array[]::text[], 0),
    --M-4: namjerno bez preuzimanja
    ('S8',  'MH', 'Mirna',         'potvrdena', 7,  pg_temp.mj(-3, 12),  pg_temp.mj(-3, 18),  interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S9',  'IK', 'Odyssey',       'potvrdena', 6,  pg_temp.mj(-3, 14),  pg_temp.mj(-3, 17),  interval '1 day',
            array['posteljina i ručnici'], array[]::text[], 0),
    ('S10', 'LB', 'Neptun',        'potvrdena', 8,  pg_temp.mj(-2, 12),  pg_temp.mj(-2, 16),  interval '1 day',
            array['skiper'], array[]::text[], 0),
    ('S11', 'PN', 'Vila Velebita', 'otkazana',  4,  pg_temp.mj(-2, 15),  pg_temp.mj(-2, 17),  interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S12', 'MH', 'Mirna',         'potvrdena', 5,  pg_temp.mj(-1, 12),  pg_temp.mj(-1, 15),  interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S13', 'IK', 'Nevera',        'potvrdena', 6,  pg_temp.mj(-1, 13),  pg_temp.mj(-1, 17),  interval '1 day',
            array['završno čišćenje'], array[]::text[], 0),
    ('S14', 'LB', 'Vila Velebita', 'potvrdena', 4,  pg_temp.mj(0, 12),   pg_temp.mj(0, 16),   interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S15', 'PN', 'Mirna',         'potvrdena', 9,  pg_temp.mj(1, 12),   pg_temp.mj(1, 17),   interval '1 day',
            array['skiper'], array[]::text[], 0),
    ('S16', 'MH', 'Odyssey',       'otkazana',  5,  pg_temp.mj(2, 14),   pg_temp.mj(2, 18),   interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S17', 'IK', 'Nevera',        'potvrdena', 4,  pg_temp.mj(3, 12),   pg_temp.mj(3, 15),   interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S18', 'LB', 'Vila Velebita', 'potvrdena', 8,  pg_temp.mj(5, 12),   pg_temp.mj(5, 18),   interval '1 day',
            array['posteljina i ručnici', 'transfer iz zračne luke'], array[]::text[], 0),
    ('S19', 'PN', 'Mirna',         'potvrdena', 6,  pg_temp.mj(7, 14),   pg_temp.mj(7, 17),   interval '1 day',
            array[]::text[], array[]::text[], 0),
    ('S20', 'MH', 'Odyssey',       'potvrdena', 10, pg_temp.mj(9, 12),   pg_temp.mj(9, 16),   interval '1 day',
            array['skiper'], array[]::text[], 0),
    ('S21', 'IK', 'Nevera',        'potvrdena', 7,  pg_temp.mj(11, 13),  pg_temp.mj(11, 18),  interval '1 day',
            array['skiper', 'posteljina i ručnici'], array[]::text[], 0);

--rezervacije statistike napravljene su prije preuzimanja (ne „jučer” za prošle mjesece)
update test_rezervacija
set starost = (current_date - od + 20) * interval '1 day'
where rb like 'S%' and od < current_date;

--provjera: broj osoba ne prelazi kapacitet modela; obične usluge postoje za model, povučene ne
do $$
declare
    problem text;
begin
    select string_agg(r.rb || ' (' || r.broj_osoba || ' > ' || m.kapacitet || ')', ', ') into problem
    from test_rezervacija r
    join brod b on b.naziv = r.brod
    join model m on m.id_model = b.id_model
    where r.broj_osoba > m.kapacitet;
    if problem is not null then
        raise exception 'Previše osoba za model: %', problem;
    end if;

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

    select string_agg(r.rb || ': ' || u.naziv, ', ') into problem
    from test_rezervacija r
    cross join unnest(r.povucene) as u (naziv)
    join brod b on b.naziv = r.brod
    where not exists (select 1 from dodatne_usluge du where du.naziv = u.naziv)
       or exists (
            select 1
            from model_usluge mu
            join dodatne_usluge du on du.id_dodatne_usluge = mu.id_dodatne_usluge
            where mu.id_model = b.id_model and du.naziv = u.naziv
       );
    if problem is not null then
        raise exception 'Povučena usluga ne postoji ili ju model još nudi: %', problem;
    end if;
end $$;

--brisanje onoga što je skripta prije upisala (ponovno pokretanje)
create temp table za_brisanje on commit drop as
select r.id_rezervacije
from rezervacija r
join test_klijent t on t.uuid = r.uuid
where t.oznaka <> 'T'
   or r.id_brod in (select b.id_brod from brod b
                    where b.naziv in (select brod from test_rezervacija where klijent = 'T'));

delete from rezervacija_usluga where id_rezervacije in (select id_rezervacije from za_brisanje);
delete from rezervacija where id_rezervacije in (select id_rezervacije from za_brisanje);

delete from nedostupnost
where razlog = 'redovni servis (testni podaci)'
  and id_brod = (select id_brod from brod where naziv = 'Odyssey');

--nedostupnost za statistiku: Odyssey od 3. do 12. u M-3
insert into nedostupnost (id_brod, datum_pocetak, datum_kraj, razlog)
select id_brod, pg_temp.mj(-3, 3), pg_temp.mj(-3, 12), 'redovni servis (testni podaci)'
from brod
where naziv = 'Odyssey';

--cijena_uk: cijena po danu × broj dana (datumi su uključivi) + usluge modela + povučene usluge (stara cijena)
insert into rezervacija (uuid, status, id_brod, broj_osoba, datum_preuzimanja, datum_povratka,
                         vrijeme_nastanak, id_luka, cijena_uk)
select t.uuid,
       r.status,
       b.id_brod,
       r.broj_osoba,
       r.od,
       r.do_,
       now() - r.starost,
       b.id_luka,
       b.cijena_dan * (r.do_ - r.od + 1)
       + (select coalesce(sum(mu.cijena), 0)
          from model_usluge mu
          join dodatne_usluge du on du.id_dodatne_usluge = mu.id_dodatne_usluge
          where mu.id_model = b.id_model
            and du.naziv = any(r.usluge))
       + r.cijena_povucenih
from test_rezervacija r
join test_klijent t on t.oznaka = r.klijent
join brod b on b.naziv = r.brod
order by r.od, r.rb;

--usluge se upisuju samo za potvrđene rezervacije (kao u 004)
insert into rezervacija_usluga (id_rezervacije, id_dodatne_usluge)
select rez.id_rezervacije, du.id_dodatne_usluge
from test_rezervacija r
join test_klijent t on t.oznaka = r.klijent
join brod b on b.naziv = r.brod
join rezervacija rez on rez.uuid = t.uuid
                    and rez.id_brod = b.id_brod
                    and rez.datum_preuzimanja = r.od
cross join unnest(r.usluge || r.povucene) as u (naziv)
join dodatne_usluge du on du.naziv = u.naziv
where r.status = 'potvrdena';

--provjera: nijedna nova potvrđena rezervacija ne preklapa drugu potvrđenu ni nedostupnost istog plovila
do $$
declare
    problem text;
begin
    select string_agg(distinct r.rb || ' ' || r.brod || ' (' || r.od || ' – ' || r.do_ || ')', ', ') into problem
    from test_rezervacija r
    join test_klijent t on t.oznaka = r.klijent
    join brod b on b.naziv = r.brod
    join rezervacija nova on nova.uuid = t.uuid and nova.id_brod = b.id_brod and nova.datum_preuzimanja = r.od
    where r.status = 'potvrdena'
      and (
        exists (
            select 1 from rezervacija druga
            where druga.id_brod = nova.id_brod
              and druga.id_rezervacije <> nova.id_rezervacije
              and druga.status = 'potvrdena'
              and daterange(druga.datum_preuzimanja, druga.datum_povratka, '[]')
                  && daterange(nova.datum_preuzimanja, nova.datum_povratka, '[]'))
        or exists (
            select 1 from nedostupnost n
            where n.id_brod = nova.id_brod
              and daterange(n.datum_pocetak, n.datum_kraj, '[]')
                  && daterange(nova.datum_preuzimanja, nova.datum_povratka, '[]'))
      );
    if problem is not null then
        raise exception 'Preklapanje s postojećom rezervacijom ili nedostupnošću: % (pomaknuti datume u skripti)', problem;
    end if;
end $$;

--pregled upisanog
select r.rb, t.ime || ' ' || t.prezime as klijent, r.brod, l.ime_luka as luka, rez.status,
       rez.datum_preuzimanja, rez.datum_povratka, rez.cijena_uk,
       (select string_agg(du.naziv, ', ' order by du.naziv)
        from rezervacija_usluga ru
        join dodatne_usluge du on du.id_dodatne_usluge = ru.id_dodatne_usluge
        where ru.id_rezervacije = rez.id_rezervacije) as usluge
from test_rezervacija r
join test_klijent t on t.oznaka = r.klijent
join brod b on b.naziv = r.brod
join luka l on l.id_luka = b.id_luka
join rezervacija rez on rez.uuid = t.uuid and rez.id_brod = b.id_brod and rez.datum_preuzimanja = r.od
order by r.rb;

commit;
