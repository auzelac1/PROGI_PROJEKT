# TODO: Upravljanje flotom (F-7.1, UC-005, UC-008)

Popis zadataka za upravljanje flotom. Kad nešto riješite, označite kvačicom `[x]`. Opći popis zadataka je u [`TODO.md`](./TODO.md).

Admin upravlja plovilima, opremom i dodatnim uslugama modela, fotografijama i razdobljima nedostupnosti. Ponašanje je opisano u `docs/3-Obrasci-uporabe.md` (UC-005, UC-008, UC-001 alternativa 4b) i u ograničenjima O-13 do O-15 u `docs/2-Analiza-zahtjeva.md`. Ukratko:

- **Oprema i dodatne usluge s cijenama vezane su uz model**, ne uz pojedino plovilo (P-01). Uređuju se u prozoru „Uredi usluge za model” / „Uredi opremu za model” na stranici flote i vrijede za sva plovila tog modela. Nova stavka bira se iz popisa ili se upisuje novi naziv.
- **Na stranici plovila** admin gumbom „Uredi” na mjestu mijenja podatke iz tablice `brod`: naziv, godinu proizvodnje, matičnu luku (samo iz popisa, O-14), cijenu po danu, vrijeme preuzimanja i povratka. Podaci modela tamo su samo za čitanje.
- **Promjena matične luke** odbija se ako plovilo ima buduće potvrđene rezervacije ili rezervacije u tijeku (O-13).
- **Nedostupnost i deaktivacija:** ako u razdoblju postoje rezervacije, aplikacija ih prikaže, a admin jednim klikom potvrđuje otkaz svih. Bez potvrde ništa se ne sprema. Otkaz potvrđenih, brisanje rezervacija u tijeku i upis nedostupnosti ili deaktivacije idu u **jednoj transakciji**. Ako se popis pogođenih rezervacija u međuvremenu promijenio, traži se nova potvrda.
- **E-pošta** se šalje tek nakon uspješnog spremanja. Klijenti kojima obavijest nije poslana prikazuju se adminu (ime, e-pošta, telefon) uz gumb „Pošalji ponovno”; ništa se ne pohranjuje (O-15).
- **Fotografije** se učitavaju s računala u Supabase Storage. Admin ih dodaje, briše (zadnja se ne može obrisati) i odabire naslovnu („Postavi kao naslovnu”); redoslijed ostalih se ne mijenja (O-16).
- **„Dodaj plovilo”** je zasebna stranica; bira se postojeći model ili se radi novi. Novo plovilo odmah je aktivno.

## Dogovor o rutama

Sve rute su samo za admina: `Depends(provjeri_ulogu("admin"))` iz `repositories/users.py`. Frontend uvijek šalje `Authorization: Bearer <token>` (kao `userServices.js`), a ne `credentials: "include"`. Imena polja mogu se mijenjati, ali onda odmah javiti osobama koje ih koriste.

| Ruta | Što radi | Backend |
| :--- | :--- | :--- |
| `GET /api/admin/boats` | sva plovila u istom obliku kao `GET /api/boats`, uz `basics.aktivan`; filtri `category`, `num_of_people` (kapacitet), `port`, `id_brod`, `naziv`, `status` (`aktivan` / `neaktivan` / `svi`, zadano `aktivan`) | Nikolina |
| `GET /api/admin/boats/{id}` | kao `GET /api/boats/{id}`, ali vraća i neaktivna plovila | Nikolina |
| `POST /api/boats/{id}/unavailability` | tijelo `{datum_od, datum_do, razlog, potvrdjene_rezervacije?}`; vidi napomenu ispod | Nikolina |
| `PATCH /api/boats/{id}/status` | tijelo `{aktivan, potvrdjene_rezervacije?}`; vidi napomenu ispod | Nikolina |
| `PATCH /api/boats/{id}` | tijelo s poljima plovila koja se mijenjaju; `409` s popisom rezervacija ako se mijenja luka, a vrijedi O-13 | Antonija |
| `POST /api/boats` | novo plovilo (`multipart/form-data`): podaci plovila, `id_model` ili podaci novog modela, barem jedna fotografija; vraća `id_brod` | Antonija |
| `GET /api/models` | svi modeli s tehničkim podacima, opremom i uslugama (s cijenama) | Antonija |
| `PUT /api/models/{id}/services` | cijeli novi popis usluga modela: `[{id_dodatne_usluge ili naziv, cijena}]` | Antonija |
| `PUT /api/models/{id}/equipment` | cijeli novi popis opreme modela: `[{id_opreme ili naziv}]` | Antonija |
| `POST /api/boats/{id}/photos` | upload jedne ili više fotografija | Tonko |
| `DELETE /api/boats/{id}/photos?url_foto=…` | brisanje iz baze i bucketa; `400` za zadnju fotografiju | Tonko |
| `POST /api/reservations/cancellation-email` | tijelo `{rezervacije: [id, …], razlog: "Kvar motora"}`; razlog je obavezan string; ponovno šalje obavijest o otkazu, samo za rezervacije sa statusom „otkazana”; vraća neposlane | Tonko |

**Napomena za nedostupnost i status:** bez `potvrdjene_rezervacije`, ili ako se taj popis ne poklapa s trenutno pogođenim rezervacijama, ruta vraća `409` i `{rezervacije: [{id_rezervacije, ime, prezime, email, telefon, datum_preuzimanja, datum_povratka, status}]}`, a ništa ne sprema. S ispravnim popisom sve radi u jednoj transakciji i vraća `{otkazano: N, neposlano: [{id_rezervacije, ime, prezime, email, telefon}]}`. Preklapanje s drugim razdobljem nedostupnosti vraća `400`.

## Baza i dokumentacija — Ana Uzelac

- [x] **`db/migrations/003_test_rezervacije.sql`**: šest testnih rezervacija testne klijentice Nikoline Žderić (Adriana, Bura, Dupin), upisano u razvojnu bazu. Obuhvaća buduće potvrđene, otkazanu, prošlu, jednu u tijeku i rubni slučaj koji završava danas, za testiranje nedostupnosti, deaktivacije, O-13 i e-pošte. Upute, popis rezervacija i očekivani rezultat za svaki slučaj su u [`backend_instructions_test_reservations.md`](./backend_instructions_test_reservations.md). Rezervacija u tijeku (Bura) vrijedi 10 minuta od pokretanja; naredba za osvježavanje je također tamo.
- [ ] Ažurirati tablicu sljedivosti za F-7.1 kad se rute i stranice naprave.

## Backend — Nikolina Žderić

Datoteke: `backend/routers/boats.py` (ili novi `backend/routers/admin_boats.py`), `backend/repositories/fleet.py`.

- [x] **Zajednička funkcija za pogođene rezervacije**, npr. `pogodjene_rezervacije(id_brod, od=None, do=None)`: potvrđene rezervacije koje još nisu završile i rezervacije u tijeku mlađe od 10 minuta (isti uvjet kao u `search_boats`), s imenom, prezimenom, e-poštom i telefonom klijenta. Bez datuma vraća sve buduće (za deaktivaciju i O-13). *(Radi se prvo; koristi je i Antonija.)*
- [x] `GET /api/admin/boats` i `GET /api/admin/boats/{id}`.
- [x] `POST /api/boats/{id}/unavailability`: provjera datuma (od ≤ do, ne u prošlosti), preklapanje s drugom nedostupnošću (`400`), pogođene rezervacije (`409`), transakcija, zatim slanje e-pošte Tonkovom funkcijom.
- [x] `PATCH /api/boats/{id}/status`: isto za deaktivaciju; aktivacija bez provjera.

## Backend — Antonija Gudelj

Datoteke: `backend/routers/boats.py` (ili novi `backend/routers/models.py`), `backend/repositories/fleet.py`, `backend/models.py` (Pydantic modeli za tijela zahtjeva).

- [ ] `GET /api/models`, `PUT /api/models/{id}/services`, `PUT /api/models/{id}/equipment`. Novi naziv usluge ili opreme upisuje se u `dodatne_usluge` / `oprema` (naziv je `unique`, pa postojeći naziv ne upisivati ponovno). Cijeli popis mijenja se u jednoj transakciji.
- [ ] `PATCH /api/boats/{id}`: provjera polja (cijena nije negativna, vrijeme preuzimanja prije povratka, luka postoji); kod promjene luke provjera O-13 Nikolininom funkcijom.
- [ ] `POST /api/boats`: novo plovilo, po potrebi i novi model s opremom i uslugama, sve u jednoj transakciji; fotografije Tonkovom pomoćnom funkcijom za Storage.

## Backend i devops — Tonko Buncuga

- [x] **Ključevi**: pružatelj e-pošte (Gmail SMTP izabran) i servisni ključ za Supabase Storage u `backend/.env.example` (bez vrijednosti) i u postavke na Vercelu.
- [x] **Modul za e-poštu**, `backend/email_service.py`: funkcija za slanje obavijesti o otkazu više klijenata odjednom preko jedne SMTP veze, koja vraća kome slanje nije uspjelo. Isti modul kasnije koriste UC-003 i F-4.2.
- [x] `POST /api/reservations/cancellation-email`.
- [x] **Fotografije**: pomoćna funkcija za upload u bucket (samo JPG, PNG, WebP, ograničena veličina) i rute za upload i brisanje.
- [ ] Ručna provjera cijele aplikacije kad je sve gotovo: sve stranice sa svim ulogama, prijava pronađenih grešaka (scenariji su u [`TODO_izrada_rezervacije.md`](./TODO_izrada_rezervacije.md), u odjeljku Tonko Buncuga). Automatske testove (`pytest`) zasad ne radimo.

**Dodano 14. 12. 2026:**

- [x] **Greška: dodavanje fotografija na postojeće plovilo vraća `500`.** *(Riješeno, `8b8eadf`.)* U commitu `1f4a80a` (dodavanje plovila) `photos.add_photos` dobio je prvi parametar `conn`, a `routers/boat_photos.py` ga i dalje zove kao `photos.add_photos(id_brod, contents)`. Popravak u ruti:
  ```python
  from db import get_connection

  with get_connection() as conn:
      return {"photos": photos.add_photos(conn, id_brod, contents)}
  ```
  `with` potvrđuje transakciju na kraju, a kod greške je poništava. Provjeriti upload u Swaggeru i preko „Uredi fotografije” na stranici plovila.
- [x] **Naslovna fotografija (O-16):** *(Riješeno, `8b8eadf`.)* `PATCH /api/boats/{id}/photos/cover` s tijelom `{"url_foto": "..."}`, u `boat_photos.py` (provjera admina je već na cijelom routeru), a logika u `repositories/photos.py`:
  - zaključati plovilo (`lock_boat`), provjeriti da fotografija pripada plovilu (inače `404`);
  - ako je već prva, samo vratiti popis;
  - inače zamijeniti redoslijed odabrane i dosadašnje prve. Zbog `unique (id_brod, redoslijed)` u tri koraka: odabranoj privremeno `-1`, dosadašnjoj prvoj stari redoslijed odabrane, odabranoj redoslijed prve;
  - vratiti `{"photos": [...]}`, kao upload i brisanje.

## Frontend — Luka Martinić

**Prerađuje:**

- [ ] `pages/Fleet.jsx` → stranica `/fleet` (katalog flote). Mrežu `BoatCard` i `FleetContext` zamijeniti rasporedom iz `pages/PlovilaPage.jsx`: `SearchBar` u admin načinu, `DodatniFilteri` i mreža `ShipCard`. Filtri se čitaju iz adrese, podaci iz `GET /api/admin/boats`. Zadržati poruke (`Alert`); brojača aktivnih i neaktivnih plovila nema (odluka 15. 12.). Gumbi „Uredi usluge za model”, „Uredi opremu za model” i „Dodaj plovilo” (vodi na `/fleet/novo`). Naslov „Flota” umjesto „Katalog plovila”. *Prije prerade proći kod s Ianom Vrbaslijom, autorom `Fleet.jsx`.*
- [ ] `components/SearchBar.jsx`: prop `admin`. U admin načinu nema datuma, „Gosti” postaje „Kapacitet”, dodaju se polja za oznaku i naziv plovila te izbornik statusa (aktivna / neaktivna / sva, zadano aktivna). „Pretraži” sada uvijek vodi na `/plovila?…`; u admin načinu mora ostati na `/fleet`. Javni izgled ostaje isti.
- [ ] `components/ShipCard.jsx`: prop `admin` za prikaz oznake plovila i oznake „Neaktivno”. Javni izgled ostaje isti.
- [ ] `components/DodatniFilteri.jsx`: provjeriti da radi na `/fleet`; obrisati zakomentirani stari blok na dnu datoteke.
- [ ] `App.jsx`: rute `/fleet` i `/fleet/novo`, obje unutar `<ProtectedRoute allowedRoles={["admin"]} …>`. Budući da stranica koristi izgled javnih stranica (`PublicHeader`, `index.css`), ruta ide izvan `Layout`-a, kao `/plovila`. Luka dodaje i rutu za Ianovu stranicu, da `App.jsx` ne mijenjaju dvije osobe.
- [ ] `services/fleetServices.js`: obrisati `checkReservations`, `setBoatStatus` i `cancelAllReservations` (zovu rute koje ne postoje). Admin pozive staviti u novu datoteku `services/adminFleetServices.js`, sa zaglavljem `Authorization: Bearer`, za sve rute iz tablice iznad. *(Radi se prvo, makar kao kostur, jer je koriste Ian i Ana.)*
- [ ] `components/DeleteModal.jsx`: osnova za `PotvrdaOtkazaModal.jsx` (ispod); kad ga ništa ne koristi, obrisati.

**Briše, kad zamjena radi:** `contexts/FleetContext.jsx`, `components/BoatCard.jsx`, `components/BoatInfoModal.jsx`.

**Nove datoteke:**

- [ ] `components/ModelStavkeEditor.jsx`: popis usluga (s cijenom) ili opreme modela; dodavanje iz popisa ili pod novim nazivom, promjena cijene, brisanje. Koristi se u prozoru ispod i u Ianovu obrascu za novi model. *(Radi se prvo.)*
- [ ] `components/UrediModelModal.jsx`: prozor s odabirom modela i `ModelStavkeEditor`, „Spremi” i „Odbaci”; jedan prozor s parametrom za usluge ili opremu.
- [ ] `components/PotvrdaOtkazaModal.jsx`: popis pogođenih rezervacija, „Potvrdi otkaz svih” i „Odustani”. Ako backend ponovno vrati `409`, prikazuje novi popis. *(Radi se prvo.)*
- [ ] `components/RezultatOtkazaModal.jsx`: poruka o uspjehu ili popis klijenata kojima obavijest nije poslana (ime, e-pošta, telefon), gumb „Pošalji ponovno”; ako ni to ne uspije, poruka „Slanje e-pošte trenutačno nije moguće. Nazovite klijente.” *(Radi se prvo.)*
- [x] `components/PhotoEditor.jsx`: sličice, dodavanje s računala, brisanje (zadnja se ne može obrisati), „Postavi kao naslovnu”. Dva načina: na postojećem plovilu odmah zove rute za fotografije, a u obrascu novog plovila samo skuplja datoteke. *(Radi se prvo.)*

**Dodano 14. 12. 2026:**

- [x] **„Postavi kao naslovnu” u `PhotoEditor` (O-16):** gumb na svakoj sličici osim naslovne; ne prikazuje se ako je samo jedna fotografija. (PR #15)
  - Na postojećem plovilu zove novu funkciju `setCoverPhoto(id, urlFoto)` u `adminFleetServices.js` (`PATCH /boats/{id}/photos/cover`, tijelo `{ url_foto }`) i prikaže popis koji vrati backend. Ruta radi Tonko.
  - U obrascu novog plovila (`NovoPlovilo`) samo premjesti odabranu datoteku na prvo mjesto u popisu; backend sprema fotografije redom kojim su poslane.
- [x] **Sitnica u `ModelStavkeEditor`:** gumb „Dodaj novu” onemogućen je dok je polje „Novi naziv” prazno, pa izgleda kao da ne radi. Dodati kratku uputu ispod polja (npr. „Upišite naziv nove usluge / opreme”) ili ostaviti gumb uključen i na klik prikazati postojeću poruku „Unesite naziv.”. (PR #15)

## Frontend — Ana Bartulović

**Prerađuje** `pages/ShipDetailsPage.jsx` za admina:

- [ ] Dohvat preko `GET /api/admin/boats/{id}`, da admin vidi i neaktivna plovila (javni `getBoat` za njih vraća `404`). Uz naslov oznaka „Neaktivno”.
- [ ] Okvir „Osnovni podaci”: gumb „Uredi” na dnu okvira. Polja plovila postaju polja za unos: naziv, godina proizvodnje, matična luka (izbornik iz `getPorts()`), cijena po danu, vrijeme preuzimanja i povratka. Ispod su „Spremi” i „Odustani”. Polja modela (vrsta, proizvođač i model, kapacitet, kabine, ležajevi) ostaju samo za čitanje. Naziv (naslov) i cijena (okvir desno) sada su izvan tog okvira; u načinu uređivanja urediti ih na mjestu ili premjestiti u okvir.
- [ ] Kod `409` iz `PATCH /api/boats/{id}` (O-13) prikazati rezervacije koje smetaju i zadržati unos.
- [ ] Okvir desno (`booking-card`): za admina umjesto „Rezerviraj” gumbi „Evidentiraj nedostupnost” i „Deaktiviraj” / „Aktiviraj”. „Rezerviraj” prikazati samo neprijavljenom korisniku i klijentu (O-07); sada se prikazuje svim prijavljenim ulogama.
- [ ] Galerija: gumb „Uredi fotografije” otvara Lukin `PhotoEditor`.

**Nove datoteke:**

- [ ] `components/NedostupnostModal.jsx`: datum od, datum do i razlog; iste provjere datuma kao u `SearchBar.jsx` (ne u prošlosti, od ≤ do). Kod `409` otvara Lukin `PotvrdaOtkazaModal`, a nakon potvrde `RezultatOtkazaModal`.
- [ ] Deaktivacija koristi isti tok s `PATCH /api/boats/{id}/status`.

**Koristi:** Lukine `PotvrdaOtkazaModal`, `RezultatOtkazaModal`, `PhotoEditor` i `adminFleetServices.js`. Do tada se može raditi s privremenim zamjenama.

## Frontend — Ian Vrbaslija

**Nova datoteka** `pages/NovoPlovilo.jsx` (stranica `/fleet/novo`; rutu dodaje Luka):

- [ ] Model: izbornik postojećih modela (`GET /api/models`), uz prikaz tehničkih podataka odabranog, ili opcija „Novi model” s poljima tip, kategorija (`getCategories()`), proizvođač, model, kapacitet, broj kabina i ležajeva te opremom i uslugama s cijenama preko Lukina `ModelStavkeEditor`.
- [ ] Podaci plovila: naziv, godina proizvodnje, matična luka (`getPorts()`), cijena po danu, vrijeme preuzimanja i povratka (preuzimanje prije povratka).
- [ ] Fotografije: Lukin `PhotoEditor` u načinu za novo plovilo; barem jedna obavezna.
- [ ] Provjere uz svako polje, slanje `POST /api/boats`, nakon uspjeha preusmjeravanje na `/plovila/<id_brod>`.
- [ ] Izgled kao stranica `/fleet` (`PublicHeader`, `index.css`).

**Uz to:** prije nego što Luka počne prerađivati `Fleet.jsx`, `FleetContext.jsx`, `BoatCard.jsx`, `BoatInfoModal.jsx` i `DeleteModal.jsx`, proći s njim taj kod i dogovoriti što se zadržava.

## Podjela zadataka (upravljanje flotom)

Isti broj znači da se može raditi istodobno.

| Redoslijed | Dio | Stavke | Tko |
| :---: | :--- | :--- | :--- |
| 1 | [x] Baza | testne rezervacije `003_test_rezervacije.sql` | **Ana Uzelac** |
| 1 | Backend | pogođene rezervacije, admin popis i detalji plovila, nedostupnost, deaktivacija | **Nikolina Žderić** |
| 1 | Backend, devops | ključevi, modul za e-poštu, ponovno slanje, fotografije, ručna provjera aplikacije | **Tonko Buncuga** |
| 2 | Backend | modeli (usluge, oprema), uređivanje plovila s O-13, novo plovilo | **Antonija Gudelj** |
| 1 | Frontend | `/fleet`, `SearchBar` i `ShipCard` u admin načinu, rute, `adminFleetServices.js`, `ModelStavkeEditor`, prozori za usluge i opremu, potvrda otkaza, rezultat otkaza, `PhotoEditor` | **Luka Martinić** |
| 2 | Frontend | `ShipDetailsPage` za admina, `NedostupnostModal`, deaktivacija | **Ana Bartulović** |
| 2 | Frontend | `NovoPlovilo.jsx` | **Ian Vrbaslija** |
| — | Dokumentacija | sljedivost za F-7.1 | **Ana Uzelac** |
