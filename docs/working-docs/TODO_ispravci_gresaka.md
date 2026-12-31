# TODO: Ispravci grešaka prije predaje

Greške pronađene pregledom cijele aplikacije na `main`, commit `9744583`. Kad nešto riješite, označite kvačicom `[x]`. Ranije dogovoreni zadaci ostaju u postojećim TODO datotekama; ovdje su samo oni koji se tiču ispravaka i predaje.

**Prioritet:** 🔴 riješiti prvo, 🟡 riješiti prije predaje, ⚪ ako ostane vremena.

| Područje | Tko |
| :--- | :--- |
| Frontend | Ian, Ana Bartulović, Luka |
| Backend | Antonija, Nikolina |
| Testovi i DevOps | Tonko |
| Baza | Ana Uzelac |

## Odluke

- **Rezervacijska blokada traje jednu minutu** (odluka korisnika 31. 12. 2026.); F-3.2 i arhitekturni opis usklađeni su s `HOLD_DURATION`. ST-09 već pokriva API istek s tom vrijednošću.

- **Najam koji traje se ne otkazuje.** Najam traje od dana preuzimanja do dana povratka, uključujući oba dana. Nedostupnost i deaktivacija otkazuju samo rezervacije kojima preuzimanje počinje najranije sutra. Najam koji traje ostaje potvrđen, a klijent ne dobiva mail o otkazu.
- **Raspored je samo za čitanje, i za administratora** (F-5.1). Uređivanje i otkazivanje ostaju na stranici „Sve rezervacije” (`/reservations`).

## Frontend: Ian Vrbaslija

- [x] 🔴 **Korisniku se može spremiti tuđa uloga** (`components/EditUserModal.jsx:19-22`). `useEffect` ovisi samo o `activeUser.telefon`. Ako se otvori admin bez telefona pa klijent bez telefona, prozor prikazuje „klijent”, a šalje `admin`. Popravak: ovisnost o cijelom `activeUser`.
  - *Provjera:* otvoriti admina pa klijenta, oba bez telefona, i spremiti bez promjena; klijent ostaje `klijent`.
- [x] 🔴 **Novo plovilo prolazi s neispravnom godinom ili vremenom** (`pages/NovoPlovilo.jsx:68-73`). Uz provjeru raspona sati i godine dodati `valid = false`. U retku 65 poruka treba glasiti „**prije** vremena povratka”.
- [x] 🟡 **Povratak na novi model ne radi** (`pages/NovoPlovilo.jsx:93`). Izbornik vraća tekst `"-1"`, a uspoređuje se s brojem `-1`, pa spremanje ne uspije nakon odabira postojećeg modela i povratka na novi.
- [x] 🟡 **Prikazati poruku kad model već postoji** (`pages/NovoPlovilo.jsx:128`, `catch` u `handleAddBoat`). Stranica za svaku grešku piše „Dogodila se greška prilikom dodavanja plovila.” Nakon Nikolinina ispravka backend za postojeći model vraća `409` s porukom u `detail`, pa je treba prikazati:
  ```jsx
  setErrorMsg(error.status === 409 ? error.data.detail : "Dogodila se greška prilikom dodavanja plovila.");
  ```
  - *Provjera (nakon Nikolinina ispravka):* dodati novi model „Bavaria”, „Cruiser 46”; mora pisati da model već postoji.
- [x] 🟡 **Prekid mreže odjavljuje korisnika** (`contexts/ProfileContext.jsx:44-48`). Token brisati samo kad backend vrati `401`, a ne pri svakoj grešci.
- [x] 🟡 **Istek prijave nakon 60 minuta.** Autorizirani servisi koriste `authenticatedFetch`: 401 za trenutačni token briše prijavu i šalje `session-expired`; `ProfileContext` otvara `/prijava?expired`. `getMe` zadržava HTTP status. Mrežna greška, 403 i 500 ne brišu token; zakašnjeli 401 stare prijave ne briše novu Ručna provjera prikaza poruke ostaje dio glavnog toka.

## Frontend: Ana Bartulović

- [x] 🔴 **Raspored se sruši kad se obriše „Datum od”** (`pages/Raspored.jsx:121`). `format(addDays(new Date(""), 30))` baca grešku i stranica ostane prazna. Računati `max` samo kad datum postoji.
- [x] 🔴 **Uređivanje rezervacije uvijek javlja općenitu grešku** (`components/UrediRezervaciju.jsx:77-92`). Čita se `e.response.status` i `e.response.data`, a servis šalje `e.status` i `e.data`.
  - *Provjera:* pomaknuti rezervaciju na zauzet termin; mora pisati „Termin je zauzet.”
- [x] 🔴 **Maknuti uređivanje i otkazivanje iz rasporeda** (`pages/Raspored.jsx:222-231`). `DetaljiRezervacije` uvijek otvarati sa `samoPregled` i bez `onUredi` i `onOtkazi`. Izbaciti `UrediRezervaciju`, `OtkazRezervacije` te stanja i uvoze koji nakon toga ostanu nekorišteni (`editReservation`, `otkazivanje`, `spremljenoStatus`, `osvjezi`, `loggedUser`). Time nestaje i greška da se nakon izmjene gubi filtar luke.
  - *Provjera:* kao administrator otvoriti buduću rezervaciju iz rasporeda; nema gumba „Uredi” i „Otkaži”. Na `/reservations` gumbi i dalje rade.
- [x] ⚪ Obrisano: nekorišteni `privremeno/Stranice.jsx`.

## Frontend: Luka Martinić

- [x] 🟡 **Obrisana cijena usluge postaje 0 €** (`components/ModelStavkeEditor.jsx:72`). `Number('')` daje 0, pa se usluga može spremiti kao besplatna. Prazno polje ostaviti praznim i ne dopustiti spremanje dok se cijena ne upiše.
- [x] 🟡 **Ograničenje fotografija** (`components/PhotoEditor.jsx:8` i `:70`). Ukupno je dopušteno 5 MiB, a backend prima najviše 4 MiB. Promijeniti i vrijednost i poruku na 4 MiB.
- [x] 🟡 **Mobitel i tablet:** proći glavne stranice na 375 px i 768 px (upute u `TODO.md`, „Responzivnost”).

## Backend: Antonija Gudelj

- [x] 🟡 **Pretraga rezervacija ne nalazi puno ime** (`repositories/admin_reservations.py:174-177`). „Ana Horvat” ne vraća ništa jer se ime i prezime traže odvojeno. Dodati uvjet nad spojenim imenom i prezimenom, a paziti da ime ili prezime smiju biti `null`.
- [x] 🟡 **Mail o otkazu** (`email_service.py:165-177`). Ime, naziv plovila i razlog provući kroz `escape` (već je uvezen), a datume ispisati kao `02.01.2027.` umjesto `2027-01-02`.
- [x] 🟡 **Krive poruke o veličini fotografija.** Stvarna ograničenja su 3 MiB po slici i 4 MiB ukupno:
  - `storage_service.py:18` piše 4 MiB, treba **3 MiB**
  - `routers/boats.py:255` i `routers/boat_photos.py:20` pišu 5 MiB, treba **4 MiB**

## Backend: Nikolina Žderić

- [x] 🟡 **Isti model dvaput vraća grešku 500** (`repositories/fleet.py:602`). Baza ne dopušta isti par proizvođač i model, a ta se greška ne hvata. Uhvatiti `UniqueViolation` i vratiti `409` s porukom da model već postoji.
- [x] 🔴 **Ne otkazivati najam koji traje** (`repositories/fleet.py:66`, `pogodjene_rezervacije`). Za nedostupnost i deaktivaciju vraćati samo rezervacije s `datum_preuzimanja > current_date` (isti uvjet kao `editable`).
  - **Pazi:** istu funkciju koristi i promjena luke (`fleet.py:504`). Prema O-13 luka se ne smije promijeniti dok najam traje, pa ondje mora ostati sadašnji uvjet `datum_povratka >= current_date`. Zato uvjet ne mijenjati za sve pozive, nego ga odvojiti, npr. parametrom.
  - *Provjera:* na plovilu s najmom koji traje i jednim budućim deaktivacija nudi otkaz samo budućeg, a promjena luke se i dalje odbija.
## Testovi i DevOps: Tonko Bunčuga

- [x] 🟡 **Frontend build i lint u GitHub Actions:** u postojeći workflow dodan je posao `frontend` s `npm ci`, `npm run build` i `npm run lint`. Backend pytest ostaje; izvođenje na GitHubu potvrditi nakon zasebne objave. [Workflow](../../.github/workflows/tests.yml).

- [ ] 🔴 **Testna prijava lozinkom:** provjeriti je li na Vercelu isključena. NF-03 kaže da aplikacija nema svoj obrazac za lozinku.
- [x] 🟡 **Uskladiti dokumentaciju s odlukom o najmu koji traje:** F-7.1 u `docs/2-Analiza-zahtjeva.md`, UC-005 (tok 5a) u `docs/3-Obrasci-uporabe.md`, opis pogođenih rezervacija u `TODO_upravljanje_flotom.md` i redak za Dupin u `backend_instructions_test_reservations.md` (deaktivacija više ne vraća `409`).
- [ ] 🟡 **Backend testovi za statistiku:** sada ih nema.
- [x] 🟡 **Test istodobnih rezervacija** (NF-T-02): proveden 30. 12. 2026. s Google klijentom i internim klijentom, rezultat 201 + 409 unavailable; dokazi su u `docs/5-Ispitivanje.md`. Ne ponavljati kao novu obavezu.
- [ ] 🟡 **Ručna provjera cijele aplikacije** sa svim ulogama, nakon ispravaka, i upis stvarnih rezultata u dokumentaciju.

## Baza: Ana Uzelac

- [x] 🟡 **Pripremljena migracija za rezervacije i raspored:** `005_test_upravljanje_raspored_statistika.sql`. Izvršenje na razvojnoj bazi treba potvrditi prije ručne provjere.
- [x] 🟡 **Pripremljeni podaci za statistiku:** uključeni u istu migraciju `005`; zaseban `006` nije potreban za opisani skup. Izvršenje na razvojnoj bazi još nije potvrđeno.

## Redoslijed

1. Svi 🔴 zadaci.
2. Ostali ispravci u kodu; paralelno Ana Uzelac priprema testne podatke.
3. Tonko piše testove za ispravke i ručno provjerava aplikaciju.
4. Čišćenje razvojne baze, nakon što su provjere gotove.

Tko lokalno dobije grešku da nedostaju `date-fns`, `exceljs`, `recharts` ili `react-date-range`, treba pokrenuti `npm install` u mapi `frontend`.
