# TODO: Upravljanje rezervacijama i raspored preuzimanja (F-6.1, F-5.1, UC-002, UC-003, UC-004, UC-006)

Popis zadataka za upravljanje rezervacijama (administrator) i raspored preuzimanja i povrata (djelatnik i administrator). Kad nešto riješite, označite kvačicom `[x]`. Opći popis zadataka je u [`TODO.md`](./TODO.md), a izrada rezervacije u [`TODO_izrada_rezervacije.md`](./TODO_izrada_rezervacije.md).

Ovaj krug počinje kad svatko završi svoj dio izrade rezervacije, jer se nastavlja na funkcije i komponente iz izrade: `calculate_price`, `is_period_available`, `OdabirTermina`, `OdabirUsluga`, `useOtkazTok`.

Krug ima dva dijela: **upravljanje rezervacijama** (administrator) i **raspored preuzimanja i povrata** (F-5.1, UC-006; djelatnik i administrator). Backend rasporeda je gotov, pa frontend rasporeda može krenuti odmah, neovisno o upravljanju.

Odluke od 18. do 20. 12. 2026:

- **Popis svih rezervacija** (UC-002, administrator, stranica `/reservations`): sve rezervacije osim blokada „u tijeku”. Filtri: **status** (potvrđene, otkazane, sve; zadano potvrđene), **razdoblje** (rezervacije koje se preklapaju s odabranim rasponom datuma) i **pretraga po klijentu** (dio imena, prezimena ili e-pošte; velika i mala slova nisu bitna).
- **Pojedinosti, uređivanje i otkazivanje u prozoru** (odluka 19. 12.): ruta `/all` vraća **cijele** rezervacije (`AdminReservation`). Tablica prikazuje samo odabrana polja, a klik na redak otvara **prozor** (modal) sa svim podacima, uključujući klijenta. Gumbi „Uredi” i „Otkaži” postoje **samo u prozoru** i prikazuju se samo kad je `editable`. Zasebne rute ni stranice za pojedinosti nema.
- **Što se smije otkazati i urediti:** samo **buduće potvrđene** rezervacije, tj. status `potvrdena` i preuzimanje najranije sutra (`editable`). Otkazana, prošla i rezervacija čiji najam traje nemaju radnje (UC-003 4a, UC-004 4a), kao što ni nedostupnost ne otkazuje najam koji traje.
- **Jedna ruta za uređivanje i otkazivanje** (odluka 19. 12.): `PATCH /api/reservations/alter-reservation`. Otkazivanje je promjena statusa u `otkazana`. Frontend uvijek šalje **sva** polja (ID, status, datumi, broj osoba, usluge), a backend sam utvrđuje što se promijenilo.
- **Otkazivanje** (UC-003): administrator upisuje **obavezan razlog** i potvrđuje. Status postaje `otkazana`, a klijent dobiva postojeći mail o otkazu s razlogom (`send_cancellation_emails`). Razlog se ne sprema u bazu. Ako mail ne uspije, otkazivanje vrijedi, a administrator dobiva radnju „Pošalji ponovno” (postojeći `useOtkazTok`, `RezultatOtkazaModal`, `POST /api/reservations/cancellation-email`).
- **Uređivanje** (UC-004): administrator mijenja **datume, broj osoba i dodatne usluge**; plovilo se ne mijenja (za drugo plovilo rezervacija se otkazuje, a klijent rezervira ponovno). Vrijede **ista pravila kao pri izradi**: preuzimanje najranije sutra, najviše 30 dana, početak najkasnije 12 mjeseci (366 dana, kao u `create_hold` i kalendaru) unaprijed, broj osoba od 1 do kapaciteta modela, usluge samo iz ponude modela, termin slobodan (ne računajući samu rezervaciju koja se uređuje).
- **Ukupna cijena pri uređivanju:** broj osoba ne ulazi u cijenu (O-04), pa promjena samo broja osoba ne mijenja `cijena_uk`. Ako se promijene **datumi ili usluge** (ili oboje), cijela cijena računa se ponovno **po trenutnom cjeniku** (isto kao pri potvrdi, `calculate_price`; stara cijena po danu nije spremljena). Usluge se uspoređuju kao skup (redoslijed i ponavljanja ne znače promjenu).
- **Povučene usluge** (usluga koju rezervacija ima, a model je više ne nudi): rezervacija ih zadržava dok se ne preračuna cijena. Frontend šalje sve usluge rezervacije, i povučene (prikazane označene, uz napomenu „Usluga više nije u ponudi i bit će uklonjena ako promijenite datume ili usluge.”), a backend odlučuje: ako su se promijenili datumi ili usluge, povučene usluge se izostavljaju (bez greške) i cijena se računa po trenutnom cjeniku za najam i preostale usluge; ako se promijenio samo broj osoba, usluge i cijena ostaju. Povučena usluga ne može se **dodati** rezervaciji koja je nema (`invalid_service`). Načelo: ne pamtimo ono što ne moramo, pa se cijena usluge ne sprema uz rezervaciju.
- **Ako se ništa nije promijenilo**, ruta samo vraća rezervaciju kakva jest: bez upisa u bazu i bez maila klijentu.
- **Mail o izmjeni:** klijent dobiva mail s **cijelom rezervacijom u novom stanju** (ne samo izmjenama), po istom predlošku kao mail potvrde, s drukčijim uvodom. Ako ne uspije, izmjena vrijedi, a administrator vidi napomenu.
- **Istodobnost (NF-01):** otkazivanje i uređivanje rade u jednoj transakciji koja prvo zaključa plovilo (`fleet.zakljucaj_brod`), kao izrada rezervacije, nedostupnost i deaktivacija.
- **Provjere bez baze** (datumi, razlog) pišu se u ruti koja ih treba, bez zajedničke funkcije, iako se ista pravila datuma ponavljaju u `create_hold`.
- **Raspored preuzimanja i povrata** (F-5.1, UC-006, stranica `/schedule`; odluke 20. 12.):
  - **Djelatnik i administrator vide isto:** sve luke, s filtrom po luci. Djelatnik nije vezan uz luku i nema dodjele djelatnika rezervaciji (zadatak to ne traži), pa nova tablica u bazi ne treba.
  - **Što se prikazuje:** samo **potvrđene** rezervacije kojima **preuzimanje ili povrat** pada u odabrani raspon. Rezervacija koja traje kroz cijeli raspon (preuzeta prije, vraća se poslije) se ne prikazuje, jer se s njom u tom razdoblju ništa ne događa.
  - **Raspon:** zadano danas + 7 dana (8 dana, obje granice uključene); najviše **31 dan**; kraj ne smije biti prije početka.
  - **Prikaz po danima:** za svaki dan u rasponu dva popisa, **preuzimanja** i **povrati**, s vremenom, plovilom, lukom, brojem osoba i imenom klijenta. Ruta vraća **rezervacije** (ne zasebne događaje), a frontend iz svake složi preuzimanje i povrat i prikaže samo onaj dio koji je u rasponu. Rezervacija s preuzimanjem i povratom u rasponu pojavi se dvaput.
  - **Pojedinosti:** klik na redak otvara isti prozor kao na popisu svih rezervacija (`DetaljiRezervacije`), **samo za čitanje**, bez gumba „Uredi” i „Otkaži” (čak i kad je `editable`).
- Poveznice `/reservations` i `/schedule` već postoje u `NavBarLinks.jsx` (`/schedule` za admina i djelatnika).

## Dogovor o rutama

Vrijede ista pravila kao u izradi rezervacije (vidi [`TODO_izrada_rezervacije.md`](./TODO_izrada_rezervacije.md), „Dogovor o rutama”): ruta ne otvara konekciju; funkcija repozitorija vraća podatke i kod greške; ruta kod pretvara u HTTP status preko `ERROR_STATUS` i baca `HTTPException(status, kod)`, pa frontend dobiva `{"detail": "<kod>"}`; provjere koje ne trebaju bazu radi ruta (`HTTPException(400, "<poruka>")`); imena polja su na engleskom (`AS` u upitu).

**Datoteke:**

- `backend/routers/admin_reservations.py` i `backend/repositories/admin_reservations.py`: administratorske rute (prefiks `/api/reservations`, cijeli router zaštićen za admina). Sadrže `POST /cancellation-email`, `PATCH /alter-reservation` i `GET /all`.
- `backend/routers/schedule.py` i `backend/repositories/schedule.py`: raspored (prefiks `/api/schedule`, cijeli router zaštićen za admina **i** djelatnika). Zasebni router jer ga koriste dvije uloge, a admin router pušta samo admina.
- `backend/routers/errors.py`: zajednički `ERROR_STATUS` za sve rute rezervacija (klijentske i administratorske).
- `backend/email_service.py`: mailovi (`send_cancellation_emails`, `send_confirmation_email`, `send_change_email`).

**Zaštita za više uloga:** `provjeri_ulogu` u `repositories/users.py` prima **jednu ili više** uloga i pušta korisnika koji ima **bilo koju** od njih: `provjeri_ulogu("admin", "djelatnik")`. Postojeći pozivi s jednom ulogom rade kao prije. Dvije zasebne ovisnosti (`Depends(provjeri_ulogu("admin")), Depends(provjeri_ulogu("djelatnik"))`) ne rade, jer moraju proći **obje**. Isto će trebati i statistika (voditelj i admin).

**Pazi na putanje:** `admin_reservations` i `client_reservations` imaju isti prefiks, a admin router je u `main.py` uključen prvi. Admin ruta oblika `GET /{reservation_id}` uhvatila bi i klijentove `GET /current` i `GET /mine` (klijent bi dobio `403`). Zato admin rute nemaju ID u putanji: popis je `/all`, a uređivanje i otkazivanje primaju ID u tijelu.

**Oblici podataka** (Pydantic klase u `routers/admin_reservations.py`, već napisane):

| Klasa | Polja | Gdje |
| :--- | :--- | :--- |
| `AdminReservation` | `reservation_id`, `client_firstname`, `client_lastname`, `client_tel_num` (sva tri smiju biti `null`), `client_email`, `status`, `editable` (`true` ako je buduća potvrđena), `ship_id`, `ship_name`, `start_date`, `end_date`, `port_name`, `num_of_people`, `services` (lista parova `[id, naziv]`, abecedno), `pick_up_time`, `drop_off_time`, `final_price` | redak `GET /all`, prvi član odgovora `PATCH /alter-reservation`, redak `GET /api/schedule` (raspored ne koristi `editable`) |
| `AlterReservationRequest` | `reservation_id`, `status` (`"potvrdena"` = uredi, `"otkazana"` = otkaži), `reason` (neobavezan; obavezan kad je status `otkazana`), `start_date`, `end_date`, `num_of_people`, `services` (lista ID-jeva usluga) | tijelo `PATCH /alter-reservation`; sva polja se uvijek šalju |

Polja koja admin ne smije mijenjati (plovilo, klijent, cijena) nisu u `AlterReservationRequest`, pa ih Pydantic zanemari i kad ih netko pošalje.

**Rute:**

| Ruta | Što radi | Uspjeh | Greške | Backend |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/reservations/all?status=&date_from=&date_to=&search=` | popis svih rezervacija osim blokada; svi parametri neobavezni; `status` je `potvrdena` ili `otkazana`, a izostavljen znači **sve** (frontend zadano šalje `potvrdena`); razdoblje: rezervacije koje se preklapaju s `[date_from, date_to]`; `search`: dio imena, prezimena ili e-pošte | `200` lista `AdminReservation` (`[]` ako nema), poredana po datumu preuzimanja | `400` s porukom (`date_to` prije `date_from`); `422` (nepoznat status, krivi datum) | Ana Uzelac (provjere Tonko) |
| `PATCH /api/reservations/alter-reservation` | uređivanje ili otkazivanje; tijelo `AlterReservationRequest` | `200` lista od dva člana: `[AdminReservation, mail_sent]` | `400` s porukom (razlog, pravila datuma); `not_found`, `not_editable`, `capacity_exceeded`, `invalid_service`, `unavailable` | Ana Uzelac (ruta), Nikolina (`update_reservation`, provjere) |
| `POST /api/reservations/cancellation-email` | postojeća ruta: ponovno slanje maila o otkazu; tijelo `{"rezervacije": [id, …], "razlog": "…"}` | `200` `{"neposlano": [...]}` | `400` s porukom | postoji |
| `GET /api/schedule?date_from=&date_to=&port_id=` | raspored (admin i djelatnik): potvrđene rezervacije kojima preuzimanje **ili** povrat pada u `[date_from, date_to]`; svi parametri neobavezni: bez `date_from` = danas, bez `date_to` = `date_from` + 7 dana, bez `port_id` = sve luke | `200` lista `AdminReservation` (`[]` ako nema), poredana po datumu preuzimanja | `400` s porukom: „Datum završetka ne smije biti prije datuma početka.”, „Raspored se prikazuje maksimalno za 31 dan.”; `422` (`port_id` nije pozitivan broj, krivi datum); `403` za ostale uloge | Ana Uzelac (gotovo) |
| `GET /api/boats/{id}/busy?exclude_reservation=` | postojeća ruta; novi parametar izostavlja zadanu rezervaciju iz zauzetih dana (kalendar u obrascu uređivanja) | `200` | — | Nikolina |

**`mail_sent` u odgovoru `PATCH /alter-reservation`:**

| Vrijednost | Značenje | Poruka adminu (prijedlog) |
| :--- | :--- | :--- |
| `true` | mail poslan (o izmjeni ili o otkazu) | „Spremljeno. Klijent je obaviješten e-poštom.” |
| `false` | promjena je spremljena, ali mail nije poslan | „Spremljeno, ali klijentu nije poslana e-pošta.” (kod otkazivanja uz „Pošalji ponovno”) |
| `null` | ništa se nije promijenilo, mail nije ni trebao | „Nema promjena.” |

**Kodovi grešaka** su u `backend/routers/errors.py`. Za ovaj krug su novi ili prošireni:

| Kod | Kad | HTTP |
| :--- | :--- | :---: |
| `not_found` | rezervacija s tim ID-jem ne postoji (ili je blokada „u tijeku”); u izradi rezervacije isti kod znači da plovilo ne postoji | 404 |
| `not_editable` | rezervacija je otkazana, prošla ili njezin najam traje | 409 |

`capacity_exceeded`, `invalid_service` i `unavailable` znače isto kao u izradi rezervacije.

**Funkcije repozitorija** (`repositories/admin_reservations.py`):

| Funkcija | Vraća | Tko |
| :--- | :--- | :--- |
| `get_all_reservations(status, date_from, date_to, search)` | lista redaka u obliku `AdminReservation` (gotovo) | Ana Uzelac |
| `update_reservation(reservation_id, status, reason, start_date, end_date, num_of_people, services)` | trojka `(rezervacija, changed, kod)`: `(rezervacija, True, None)` kad se nešto promijenilo (izmjena ili otkaz), `(rezervacija, False, None)` kad se ništa nije promijenilo, `(None, False, "<kod>")` pri grešci; `rezervacija` je redak u obliku `AdminReservation` (kostur postoji) | Nikolina |
| `is_period_available(ship_id, start_date, end_date, conn, exclude_reservation_id=None)` | proširenje postojeće funkcije | Nikolina |
| `get_cancelled_reservations(ids)` | postojeća, za ponovno slanje maila o otkazu | postoji |
| `fetch_schedule(date_from, date_to, port_id)` (`repositories/schedule.py`) | lista redaka u obliku `AdminReservation` za raspored; oba datuma uvijek zadana (zadane vrijednosti postavlja ruta), `port_id` smije biti `None` (gotovo) | Ana Uzelac |

**Sučelja frontend komponenti:**

| Komponenta | Prima | Vraća / javlja | Tko |
| :--- | :--- | :--- | :--- |
| `DetaljiRezervacije` (prozor) | `rezervacija` (`AdminReservation`, redak iz popisa), `otvoren`, `onZatvori()`, `samoPregled` (neobavezan; `true` u rasporedu) | `onUredi()`, `onOtkazi()`; gumbi samo kad je `editable`, a nikad kad je `samoPregled` | Luka |
| `OtkazRezervacije` | `rezervacija` (`AdminReservation`) | `onZavrseno(novaRezervacija)`; sam vodi tok: razlog, potvrda, poziv, rezultat s ponovnim slanjem (`useOtkazTok`) | Ana B. |
| `UrediRezervaciju` | `rezervacija` (`AdminReservation`) | `onSpremljeno(novaRezervacija, mailSent)`, `onOdustani()` | Ian |
| `OdabirTermina` (proširenje) | novi prop `iskljuciRezervaciju` (ID; šalje se kao `exclude_reservation` ruti `/busy`) i početni datumi i broj osoba iz rezervacije (umjesto iz adrese) | kao prije | Ian |
| `OdabirUsluga` (proširenje) | novi prop `pocetniOdabir` (`[id, …]`, iz `services` rezervacije) i način rada bez `sessionStorage` (npr. `bezSpremanja`); povučene usluge prikazati označene, s napomenom | kao prije | Ana B. |

## Baza i backend — Ana Uzelac

Datoteke: `backend/routers/admin_reservations.py`, `backend/repositories/admin_reservations.py`, `backend/routers/errors.py`, `db/migrations/`.

- [x] **Dogovor ruta** (gornje tablice).
- [x] **Kostur:** `ERROR_STATUS` premješten u `routers/errors.py` (s `not_editable`) i importan u oba routera; klase `AlterReservationRequest` i `AdminReservation`; ruta `PATCH /alter-reservation` (poziv `update_reservation`, greške, mail o otkazu ili izmjeni, `mail_sent`); kostur `update_reservation` i `send_change_email` s `raise NotImplementedError`. Commit i push, da ostali mogu krenuti.
- [x] **`GET /api/reservations/all`** i `get_all_reservations`: jedan upit; `rezervacija` → `korisnik`, `brod`, `luka` (`r.id_luka`); bez statusa „u tijeku”; filtri preko `(%(ime)s::tip IS NULL OR …)`; razdoblje kao preklapanje (`datum_povratka >= date_from`, `datum_preuzimanja <= date_to`); `search` preko `ILIKE` na ime, prezime i e-poštu; `editable`; usluge kao parovi (`json_agg(json_build_array(…))`); poredano po datumu preuzimanja. Isprobano na razvojnoj bazi.
- [x] **Raspored, backend:** `provjeri_ulogu` prima više uloga; `routers/schedule.py` (`GET /api/schedule`, zadani datumi, provjere raspona: kraj nije prije početka, najviše 31 dan) i `repositories/schedule.py` (`fetch_schedule`: potvrđene, preuzimanje ili povrat u rasponu, neobavezna luka); router uključen u `main.py`. Isprobano: uloge (admin i djelatnik `200`, klijent i voditelj `403`, bez prijave `401`), rasponi, luka, postojeće admin rute rade kao prije.
- [ ] **Testni podaci** (`005_…sql`): buduća potvrđena s uslugama (za uređivanje i otkazivanje); najam koji traje (počeo jučer, završava za 3 dana: ne smije se urediti ni otkazati); prošla potvrđena; buduća otkazana; rezervacija s **povučenom uslugom** (usluga u `rezervacija_usluga`, a maknuta iz `model_usluge`). Za raspored: preuzimanja i povrati u idućih 7 dana u barem dvije luke, rezervacija s preuzimanjem i povratom u istom tjednu (pojavi se dvaput), rezervacija koja traje kroz cijeli tjedan (ne smije se pojaviti) i korisnik s ulogom **djelatnik** (u bazi ga trenutno nema).

## Backend — Nikolina Žderić

Datoteke: `backend/repositories/client_reservations.py` (`is_period_available`, iz izrade rezervacije), `backend/routers/boats.py` i `backend/repositories/fleet.py` (`/busy`, `get_boat_busy_dates`), `backend/routers/admin_reservations.py` (provjere u ruti `alter_reservation`), `backend/repositories/admin_reservations.py` (`update_reservation`).

Preuzeto od Antonije (odluka 20. 12.), da se Antonija posveti izradi rezervacije, na kojoj čeka cijeli tok. Obrazac je isti kao u `insert_hold`, a provjere datuma iste kao u `create_hold`.

- [ ] **Izuzimanje rezervacije:** `is_period_available(..., exclude_reservation_id=None)` ne računa zadanu rezervaciju; isti parametar `exclude_reservation` za `GET /api/boats/{id}/busy` (`get_boat_busy_dates`). Koriste ih `update_reservation` (niže) i Ianov kalendar u obrascu uređivanja. *(Radi se prvo; na tome čeka Ian.)*
- [ ] **Provjere bez baze u ruti `alter_reservation`**, na mjestu komentara `#provjera upita prije baze - napravi`, prije poziva `update_reservation`, svaka `HTTPException(400, "<poruka>")`. Status `otkazana` bez razloga → „Upišite razlog otkazivanja.”. Pri uređivanju (status `potvrdena`) ponoviti ista pravila datuma kao u Nikolininoj `create_hold` (bez zajedničke funkcije): `start_date` ≥ sutra; `start_date` ≤ danas + 366 dana; `end_date` ≥ `start_date`; najviše 30 dana, datumi uključivi (`(end_date - start_date).days + 1 <= 30`). Pri otkazivanju se datumi ne provjeravaju. Po želji dodati u klasu `reason: str | None = Field(default=None, min_length=1, pattern=r"\S")`, da prazan razlog i sami razmaci budu odbijeni s `422`.
- [ ] **`update_reservation`** (kostur postoji, s opisom povratne vrijednosti), sve u jednoj transakciji, svim funkcijama isti `conn`:
  1. pročitati rezervaciju (plovilo, status, datumi, broj osoba, usluge); ako je nema ili je „u tijeku” → `(None, False, "not_found")`;
  2. `fleet.zakljucaj_brod(id_brod, conn)`; ponovno pročitati status i datum preuzimanja;
  3. nije `potvrdena` ili `datum_preuzimanja <= current_date` → `(None, False, "not_editable")`;
  4. **otkazivanje** (status `otkazana`): `status = 'otkazana'` i vratiti `(redak, True, None)`; ostale provjere i polja se ne gledaju;
  5. **uređivanje:** broj osoba veći od kapaciteta modela → `(None, False, "capacity_exceeded")`;
  6. usluge bez ponavljanja (skup); svaka mora biti u `model_usluge` za model plovila **ili** već u `rezervacija_usluga` te rezervacije (povučena usluga), inače `(None, False, "invalid_service")`;
  7. `is_period_available(ship_id, start_date, end_date, conn, exclude_reservation_id=reservation_id)` je `False` → `(None, False, "unavailable")`;
  8. usporediti s postojećim stanjem: ništa promijenjeno → `(redak, False, None)` bez upisa; promijenjeni datumi ili usluge → izostaviti usluge koje model više ne nudi, a nova `cijena_uk` iz Antonijine `calculate_price` (izrada rezervacije; trenutni cjenik, preostale usluge); samo broj osoba → usluge i `cijena_uk` ostaju; upisati promjene; usluge zamijeniti (obrisati stare iz `rezervacija_usluga`, upisati nove);
  9. vratiti `(redak, True, None)`.

  `redak` je rezervacija u novom stanju, u obliku `AdminReservation` (isti `SELECT` kao u `get_all_reservations`, s `WHERE r.id_rezervacije = …`; zajednički dio upita može se izdvojiti u konstantu). Ruta iz njega šalje mail, pa mora sadržavati sva polja.

## Backend — Antonija Gudelj

U ovom krugu nema novih zadataka: dovršava izradu rezervacije (`calculate_price`, `confirm_hold`, `delete_hold`, vidi [`TODO_izrada_rezervacije.md`](./TODO_izrada_rezervacije.md)). `calculate_price` koristi i Nikolinin `update_reservation`, pa je on prvi na redu. Provjere u ruti `alter_reservation` i `update_reservation` preuzela je Nikolina (odluka 20. 12.).

## Backend i devops — Tonko Buncuga

Datoteke: `backend/routers/admin_reservations.py` (provjere u ruti `get_reservations`), `backend/email_service.py`, `backend/confirmationTemplate.html`, `frontend/src/services/adminReservationServices.js`, `frontend/src/services/scheduleServices.js`.

**Pregled stanja 22. 12. 2026. (prema lokalnom kodu):** mail o izmjeni, provjere `/all` te servisi `adminReservationServices.js` i `scheduleServices.js` napravljeni su i označeni ispod. `GET /all` i backend rasporeda postoje. Puna provjera uređivanja/otkazivanja čeka Nikolinine provjere i `update_reservation` (još `NotImplementedError`) te frontend Luke, Ane B. i Iana. Provjera rasporeda čeka Ianovu stranicu, Lukin prozor za pojedinosti i Anine testne podatke `005` s djelatnikom; migracija `005` još nije u repozitoriju.

**Servisi su gotovi** (preuzeto od Luke i Iana, odluka 20. 12.): Luka, Ana B. i Ian mogu ih koristiti. Prate obrazac postojećeg `adminFleetServices.js` (zaglavlje `Authorization: Bearer`, greška sa `status` i `data`).

- [x] **`services/adminReservationServices.js`** (za Luku, Anu B. i Iana): `getAllReservations(filtri)` (`GET /api/reservations/all`; filtre koji nisu zadani ne slati) i `alterReservation(tijelo)` (`PATCH /api/reservations/alter-reservation`), sa zaglavljem `Authorization: Bearer`; greška nosi `status` i `data`.
- [x] **`services/scheduleServices.js`** (za Ianov raspored): `getSchedule(filtri)` (`GET /api/schedule`; luku ne slati kad je odabrano „Sve luke”), sa zaglavljem `Authorization: Bearer`; greška nosi `status` i `data`.

- [x] **Mail o izmjeni:** funkcija `send_change_email(reservation)` u `email_service.py` (implementirana uz zajedničku funkciju `_send_reservation_email`). **Predložak:** isti kao za mail potvrde (`confirmationTemplate.html`, zadatak u `TODO_izrada_rezervacije.md`): isti dio s podacima rezervacije, a razlikuju se samo naslov i uvod. Uvod npr. „Došlo je do izmjene u Vašoj rezervaciji br. … Ovo su novi podaci:”. Ne radi se zaseban `changeTemplate.html`. **Prima** cijeli redak `altered_reservation` iz rute `PATCH /api/reservations/alter-reservation`: rječnik s engleskim ključevima kao polja `AdminReservation` (`reservation_id`, `client_firstname`, `client_lastname`, `client_email`, `client_tel_num`, `ship_name`, `port_name`, `start_date`, `end_date`, `pick_up_time`, `drop_off_time`, `num_of_people`, `services`, `final_price`). Adresu čita iz `client_email`; što prikazuje odlučuje sama funkcija, ruta joj ne bira polja. **Pazi:** ovdje je `services` lista parova `[id, naziv]`, a kod potvrde (`MyReservation`) lista naziva, pa za predložak treba uzeti drugi član svakog para. **Sadržaj:** cijela rezervacija u novom stanju, ne samo izmjene (klijent se ravna po zadnjem mailu): plovilo, luka, datumi s vremenima preuzimanja i povratka, broj osoba, nazivi usluga, ukupna cijena. **Vraća listu neposlanih**, kao `send_cancellation_emails`: `[]` ako je pružatelj prihvatio poruku, inače jedan element s `id_rezervacije`, `ime`, `prezime`, `email`, `telefon` (ruta iz toga javlja adminu `mail_sent: false`). Greške (pružatelj, predložak) hvata sama i tada vraća taj element; ne smije baciti iznimku, jer je izmjena u tom trenutku već spremljena.
- [x] **Provjere bez baze u ruti `GET /api/reservations/all`** (`get_reservations` u `routers/admin_reservations.py`), prije poziva repozitorija. Ruta prima neobavezne query parametre `status` (`potvrdena` / `otkazana`; izostavljen = sve), `date_from`, `date_to` i `search` (dio imena, prezimena ili e-pošte). Provjere:
  - `date_from` i `date_to` oba zadana, a `date_to` je prije `date_from` → `HTTPException(400, "Kraj razdoblja ne smije biti prije početka.")`;
  - `search` prazan ili samo razmaci (`?search=` kad admin obriše polje) → postaviti na `None`, kao da pretrage nema; inače maknuti razmake s početka i kraja (`strip()`).

  Ostale neispravne vrijednosti (npr. nepoznat status, datum u krivom obliku) FastAPI sam odbija s `422`.
- [ ] **Ručna provjera rasporeda**, prijavljen kao djelatnik (testni korisnik iz `005`) i kao admin: zadani tjedan; filtar po luci; raspon od 31 dana prolazi, od 32 dana poruka; kraj prije početka poruka; rezervacija s preuzimanjem i povratom u rasponu vidi se dvaput; rezervacija koja traje kroz cijeli raspon i otkazana rezervacija se ne vide; prozor s pojedinostima nema gumbe; klijent i voditelj ne vide poveznicu, a izravan odlazak na `/schedule` ih ne pušta.

## Frontend — Luka Martinić

Servis `adminReservationServices.js` radi Tonko (vidi njegovu sekciju).

**Nove datoteke:**

- [ ] `components/DetaljiRezervacije.jsx`: **prozor** (npr. `PregledModal` s `velik`) sa svim podacima iz retka: broj rezervacije, status, klijent (ime, prezime, e-pošta, telefon), plovilo, luka, datumi s vremenima preuzimanja i povratka, broj osoba, usluge (nazivi iz parova), ukupna cijena. Gumbi „Uredi” i „Otkaži” samo kad je `editable`. Prop `samoPregled`: kad je `true`, gumba nema nikad (koristi ga Ianov raspored).
- [ ] `pages/AdminRezervacije.jsx` na `/reservations`, u `App.jsx` unutar `<ProtectedRoute allowedRoles={["admin"]} …>`: filtri status (izbornik Potvrđene / Otkazane / Sve; zadano Potvrđene, a „Sve” znači ne slati `status`), razdoblje (od, do) i polje za pretragu klijenta; tablica s odabranim poljima iz `AdminReservation` (npr. broj, klijent, plovilo, datumi, status); klik na redak otvara `DetaljiRezervacije`; „Otkaži” otvara Anin `OtkazRezervacije`, „Uredi” Ianov `UrediRezervaciju`; nakon uspjeha redak u tablici i prozor zamijeniti vraćenom rezervacijom (ili ponovno učitati popis); prazno stanje („Nema rezervacija za odabrane filtre.”).

## Frontend — Ana Bartulović

**Nove datoteke:**

- [ ] `components/OtkazRezervacije.jsx`: polje za razlog (obavezno), potvrda („Otkazati rezervaciju #… klijenta …?”), poziv `alterReservation` s `status: "otkazana"`, `reason` i **ostalim poljima nepromijenjenima iz retka** (`reservation_id`, `start_date`, `end_date`, `num_of_people`, `services` kao lista ID-jeva iz parova). Odgovor je `[rezervacija, mail_sent]`; za postojeći `useOtkazTok` pretvoriti ga u oblik koji on čita: `{"otkazano": 1, "neposlano": mail_sent ? [] : [{id_rezervacije, ime, prezime, email, telefon}]}` (iz polja vraćene rezervacije), pa „Pošalji ponovno” radi preko postojećeg `POST /cancellation-email`. Za `not_editable` poruka „Rezervaciju više nije moguće otkazati.”
- [ ] `OdabirUsluga` (proširenje): `pocetniOdabir` i rad bez `sessionStorage` za obrazac uređivanja; usluge koje rezervacija ima, a model ih više ne nudi (nisu u `GET /api/boats/{id}`), prikazati označene, uz napomenu „Usluga više nije u ponudi i bit će uklonjena ako promijenite datume ili usluge.”, i slati ih dok ih admin ne odznači.

## Frontend — Ian Vrbaslija

Servisi `scheduleServices.js` i `adminReservationServices.js` (za `UrediRezervaciju`) radi Tonko (vidi njegovu sekciju).

**Nove datoteke:**

- [ ] `OdabirTermina` (proširenje): `iskljuciRezervaciju` (šalje `exclude_reservation` ruti `/busy`, da vlastiti dani rezervacije ne budu zauzeti) i početne vrijednosti iz rezervacije (umjesto iz adrese).
- [ ] `components/UrediRezervaciju.jsx` (prozor): `OdabirTermina` (s `iskljuciRezervaciju`), broj osoba, `OdabirUsluga` Ane B. (`pocetniOdabir` = ID-jevi iz parova `services`), informativni pregled nove cijene (broj dana × cijena po danu + usluge, iz `GET /api/boats/{id}`; samo kad su se promijenili datumi ili usluge), „Spremi” → `alterReservation` sa `status: "potvrdena"` i **svim** poljima. Odgovor je `[rezervacija, mail_sent]`: `true` → „Spremljeno. Klijent je obaviješten e-poštom.”, `false` → „Spremljeno, ali klijentu nije poslana e-pošta.”, `null` → „Nema promjena.”. Poruke po kodu: `unavailable`, `capacity_exceeded`, `invalid_service`, `not_editable`, `not_found`, a za `400` s porukom sam tekst.
- [ ] **Raspored:** `pages/Raspored.jsx` na `/schedule`, u `App.jsx` unutar `<ProtectedRoute allowedRoles={["admin", "djelatnik"]} …>` (poveznica u izborniku već postoji):
  - filtri **od** i **do** (početno danas i danas + 7, pa se uvijek šalju) i **luka** (izbornik iz postojećeg `getPorts()`, prva opcija „Sve luke”); prije poziva ista pravila kao backend: kraj nije prije početka, najviše 31 dan; za `400` prikazati poruku iz odgovora;
  - za **svaki dan** u rasponu naslov s datumom (npr. „Ponedjeljak, 22. 12. 2026.”) i dva popisa: **Preuzimanja** (rezervacije sa `start_date` tog dana, poredane po `pick_up_time`) i **Povrati** (`end_date` tog dana, po `drop_off_time`); redak: vrijeme, plovilo, luka, broj osoba, ime i prezime klijenta; dan bez ičega: „Nema preuzimanja ni povrata.”;
  - preuzimanje ili povrat izvan odabranog raspona ne prikazivati (ruta vraća cijelu rezervaciju, pa npr. povrat može biti nakon kraja raspona);
  - klik na redak otvara Lukin `DetaljiRezervacije` sa `samoPregled`; dok ga nema, privremeno jednostavan prozor;
  - `editable` se ne koristi.

## Podjela zadataka (upravljanje rezervacijama i raspored)

Isti broj znači da se može raditi istodobno.

| Redoslijed | Dio | Stavke | Tko |
| :---: | :--- | :--- | :--- |
| 1 | Baza, backend | dogovor ruta, kostur, zajednički `ERROR_STATUS`, popis svih rezervacija, backend rasporeda (gotovo) | **Ana Uzelac** |
| 2 | Baza | testni podaci `005` | **Ana Uzelac** |
| 2 | Backend | izuzimanje rezervacije u provjeri termina i `/busy`, zatim provjere u ruti `alter_reservation` i `update_reservation` | **Nikolina Žderić** |
| 2 | Backend | dovršetak izrade rezervacije (`calculate_price` prvi, jer ga treba `update_reservation`) | **Antonija Gudelj** |
| 2 | Frontend | servisi `adminReservationServices.js` i `scheduleServices.js` (gotovo, Luka, Ana B. i Ian mogu ih koristiti) | **Tonko Buncuga** |
| 2 | Backend, devops | mail o izmjeni, provjere u ruti `/all` | **Tonko Buncuga** |
| 2 | Frontend | `DetaljiRezervacije` (sa `samoPregled`), stranica `/reservations` | **Luka Martinić** |
| 2 | Frontend | `OtkazRezervacije`, proširenje `OdabirUsluga` | **Ana Bartulović** |
| 2 | Frontend | proširenje `OdabirTermina`, `UrediRezervaciju`, stranica `/schedule` | **Ian Vrbaslija** |
| 3 | Spajanje | Luka umeće otkazivanje i uređivanje u `/reservations`; Ian umeće `DetaljiRezervacije` u raspored; frontend prelazi s lažnih podataka na prave rute | **Luka, Ana B., Ian** |
| 4 | Testiranje | ručni test svog dijela | **svi** |
| 5 | Testiranje | ručna provjera cijele aplikacije, uključujući raspored kao djelatnik i admin | **Tonko Buncuga** |

Na kraju, u službenoj dokumentaciji (F-5.1, UC-006): djelatnik i administrator vide isti raspored svih luka s filtrom po luci; prikazuju se potvrđene rezervacije kojima preuzimanje ili povrat pada u raspon; raspon najviše 31 dan.
