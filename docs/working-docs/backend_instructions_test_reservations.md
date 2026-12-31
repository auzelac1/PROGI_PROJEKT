# Testne rezervacije za upravljanje flotom

Upute za testiranje backenda flote (nedostupnost, deaktivacija, promjena luke prema O-13, e-pošta) na testnim rezervacijama iz [`db/migrations/003_test_rezervacije.sql`](../../db/migrations/003_test_rezervacije.sql).

## Gdje i kako

- Skripta se pokreće **samo na razvojnoj bazi**, nakon `001_initial_schema.sql` i `002_test_data.sql`. Već je pokrenuta na razvojnom Supabase projektu.
- Sve rezervacije pripadaju jednoj testnoj klijentici, **Nikolini Žderić**, koja provjerava stižu li obavijesti e-poštom. Njezina adresa upisana je u `insert into test_klijent` u skripti; za drugu testnu osobu mijenja se samo ta adresa.
- Testna osoba mora se barem jednom prijaviti u aplikaciju (Google) i imati ulogu `klijent` (rezervaciju može imati samo klijent, O-07). Inače skripta stane s porukom i ništa ne upiše.
- Skripta se može pokretati više puta: na početku briše **sve** postojeće rezervacije testne osobe, pa ih upisuje iznova.
- Datumi se računaju od dana pokretanja (`current_date`), pa skripta ne zastarijeva. Stvarne datume u bazi vidi upitom ispod.

Supabase prije pokretanja upozorava na „destructive operations” (to su dvije naredbe `delete` za rezervacije testne osobe) i na tablice bez RLS-a (to su privremene tablice `test_klijent` i `test_rezervacija`, koje se brišu same na kraju skripte). Odabrati **„Run without RLS”**.

## Što je u bazi

| # | Plovilo | Status | Termin (dani od pokretanja) | Svrha |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Adriana | potvrđena, sa skiperom i završnim čišćenjem | +30 do +36 | pogođena rezervacija |
| 2 | Adriana | potvrđena | +45 do +48 | druga pogođena rezervacija (drugi mail) |
| 3 | Adriana | otkazana | +60 do +62 | ne smije biti među pogođenima |
| 4 | Adriana | potvrđena, prošla | −20 do −14 | ne smije biti među pogođenima; zadržava luku u kojoj je ostvarena |
| 5 | Bura | u tijeku | +20 do +25 | pogođena samo jednu minutu od pokretanja |
| 6 | Dupin | potvrđena | −3 do 0 (završava na dan pokretanja) | rubni slučaj: najam još traje |

Jugo i Maestral nemaju rezervacija i služe kao kontrolna plovila.

Stvarni datumi i iznosi:

```sql
select rez.id_rezervacije, b.naziv as plovilo, rez.status,
       rez.datum_preuzimanja, rez.datum_povratka, rez.cijena_uk, rez.vrijeme_nastanak
from rezervacija rez
join brod b on b.id_brod = rez.id_brod
join korisnik k on k.uuid = rez.uuid
where k.email = '<adresa testne osobe>'
order by b.naziv, rez.datum_preuzimanja;
```

## Očekivani rezultati

„Danas” je dan pokretanja skripte.

| Plovilo | Radnja | Očekivano |
| :--- | :--- | :--- |
| Adriana | nedostupnost od danas+30 do danas+50 | `409`, pogođene rezervacije 1 i 2; 3 (otkazana) i 4 (prošla) nisu na popisu. Nakon potvrde stižu **2 maila**. |
| Adriana | nedostupnost od danas+40 do danas+44 | nema pogođenih, sprema se odmah (razdoblje je između rezervacija 1 i 2) |
| Adriana | deaktivacija | `409`, pogođene rezervacije 1 i 2 |
| Adriana | promjena matične luke | odbija se (O-13), smetaju rezervacije 1 i 2 |
| Jugo | promjena matične luke ili deaktivacija | uspijeva, plovilo nema rezervacija |
| Maestral | deaktivacija | uspijeva, plovilo nema rezervacija |
| Bura | deaktivacija unutar 1 min od pokretanja | `409`, pogođena rezervacija 5 (u tijeku) |
| Bura | deaktivacija nakon 1 min | nema pogođenih, blokada je istekla |
| Dupin | deaktivacija | nema budućih pogođenih rezervacija, deaktivacija uspijeva; rezervacija 6 ostaje potvrđena jer najam još traje, bez maila o otkazu |
| Dupin | promjena matične luke dok najam traje | odbija se s `409` prema O-13; rezervacija 6 sprječava premještaj |
| Adriana | javna pretraga od danas+30 do danas+36 | Adriana nije u rezultatima |

Nakon testa koji stvarno otkaže rezervacije ili deaktivira plovilo, ponovno pokrenuti skriptu da se rezervacije vrate. Deaktivirano plovilo ili upisanu nedostupnost skripta **ne vraća**; to treba poništiti ručno (aktivirati plovilo, obrisati redak iz `nedostupnost`).

## Rezervacija u tijeku

Klijent smije imati samo jednu rezervaciju u tijeku (`rezervacija_jedna_u_tijeku`), pa postoji samo jedna (5, Bura). Ona vrijedi samo jednu minutu od pokretanja skripte, pa je obično već istekla. Prije testa je osvježiti:

```sql
update rezervacija set vrijeme_nastanak = now()
where status = 'u tijeku' and id_brod = (select id_brod from brod where naziv = 'Bura');
```

Istek blokade testira se tako da se deaktivacija Bure pokuša više od jedne minute nakon osvježavanja.
