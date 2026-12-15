# TODO: Izrada rezervacije i Moje rezervacije (F-3.1, F-3.2, F-4.1, F-4.2, NF-01, UC-001)

Popis zadataka za izradu rezervacije i stranicu Moje rezervacije. Kad nešto riješite, označite kvačicom `[x]`. Opći popis zadataka je u [`TODO.md`](./TODO.md), a upravljanje flotom u [`TODO_upravljanje_flotom.md`](./TODO_upravljanje_flotom.md).

Klijent odabire termin i broj osoba, klikom na „Nastavi” dobiva privremenu blokadu termina (rezervacija sa statusom „u tijeku”), bira dodatne usluge i klikom na „Rezerviraj” potvrđuje rezervaciju. Tok je opisan u `docs/3-Obrasci-uporabe.md` (UC-001), a pravila u `docs/2-Analiza-zahtjeva.md` (F-3.1, F-3.2, F-4.2, O-02 do O-10). Ukratko, uz odluke od 15. 12. 2026:

- **Rezervirati može samo klijent** (O-07), bez plaćanja (O-06). Klijent mora imati **broj telefona**; ako ga nema u profilu, upisuje ga na stranici rezervacije prije „Nastavi” i sprema se u profil.
- **Termin se bira u kalendaru** u kojem su zauzeti dani (potvrđene rezervacije, valjane blokade, nedostupnosti) precrtani. Datumi i broj osoba iz pretrage unaprijed su upisani.
- **Granice:** preuzimanje najranije **sutra**, najam najviše **30 dana**, početak najkasnije **12 mjeseci** od danas. Datumi su uključivi (O-10); broj osoba od 1 do kapaciteta modela.
- **Blokada traje 10 minuta** (F-3.2). Za to vrijeme klijent vidi odbrojavanje i gumb „Odustani”, koji blokadu odmah briše. Datumi i broj osoba su zaključani; za promjenu klijent odustaje i bira ponovno. Istekla blokada ne smeta nikome: upiti je zanemaruju, a briše se pri sljedećem „Nastavi” ili „Rezerviraj”.
- **Jedna blokada po klijentu** (O-09). Blokada se veže uz račun, ne uz preglednik. Ako klijent ima valjanu blokadu za **drugo** plovilo (druga kartica, drugi preglednik, povratak preko NavBara), stranica rezervacije pri otvaranju nudi „Nastavi s njom” ili „Odustani i započni novu”. Za **isto** plovilo blokada se nastavlja bez pitanja. Odabrane usluge ne prelaze u drugi preglednik; klijent ih bira ponovno.
- **Istodobnost (NF-01):** „Nastavi”, „Rezerviraj” i „Odustani” rade u jednoj transakciji koja prvo zaključa plovilo (`fleet.zakljucaj_brod`, `select … for update`), kao nedostupnost i deaktivacija. Zahtjevi za isto plovilo izvode se jedan za drugim (milisekunde), pa isti termin ne mogu dobiti dva klijenta.
- **Cijena** = broj dana (povratak − preuzimanje + 1) × `cijena_dan` + odabrane usluge jednokratno (O-04). Računa je backend pri potvrdi iz trenutnog cjenika i sprema u `cijena_uk`; frontend prikazuje isti izračun samo informativno.
- **Dodatne usluge** do potvrde su samo u pregledniku (`sessionStorage`), a u `rezervacija_usluga` upisuju se tek pri „Rezerviraj”.
- **Pri potvrdi** se ponovno provjerava stanje: istekla blokada (4a), plovilo u međuvremenu nedostupno ili deaktivirano (4b; admin je pritom blokadu obrisao), rezervacija već potvrđena (drugi preglednik).
- **E-pošta s potvrdom** (F-4.2) šalje se tek nakon spremanja. Ako ne uspije, rezervacija vrijedi, a klijent uz poruku o uspjehu vidi napomenu da potvrda nije poslana.
- **Moje rezervacije** (F-4.1): valjana blokada na vrhu s „Nastavi rezervaciju”, zatim nadolazeće, prošle i otkazane rezervacije.
- Vremenska prognoza (F-10.1) i admin pregled svih rezervacija (F-6.1) **nisu** dio ovog kruga.

## Dogovor o rutama

Nove klijentske rute idu u **novi** router `backend/routers/rezervacije.py` (prefiks `/api/reservations`), svaka sa `Depends(provjeri_ulogu("klijent"))`. U postojeći `routers/reservations.py` **ne dodavati** ništa: on je cijeli zaštićen za admina, pa bi klijent dobio `403`. Logika za bazu je u novom `backend/repositories/rezervacije.py`. Frontend uvijek šalje `Authorization: Bearer <token>`. Imena polja mogu se mijenjati, ali onda odmah javiti osobama koje ih koriste.

**Blokada** (odgovor više ruta): `{id_rezervacije, id_brod, naziv, datum_preuzimanja, datum_povratka, broj_osoba, istjece_u}`, gdje je `istjece_u` = `vrijeme_nastanak + 10 minuta` (računa baza; frontend iz njega računa odbrojavanje).

| Ruta | Što radi | Backend |
| :--- | :--- | :--- |
| `GET /api/reservations/current` | valjana blokada prijavljenog klijenta ili `null` | Ana Uzelac |
| `POST /api/reservations` | „Nastavi”: tijelo `{id_brod, datum_preuzimanja, datum_povratka, broj_osoba}`; `201` i blokada; `400` s porukom (pravila datuma, kapacitet 2a, nema telefona); `404` plovilo ne postoji ili je neaktivno; `409 {razlog: "zauzeto"}` (2b); `409 {razlog: "postoji_blokada", blokada}` (O-09) | Nikolina |
| `DELETE /api/reservations/{id}` | „Odustani”: briše klijentovu blokadu; `204`; `404` ako to nije njegova blokada „u tijeku” | Antonija |
| `POST /api/reservations/{id}/confirm` | „Rezerviraj”: tijelo `{id_brod, datum_preuzimanja, datum_povratka, usluge: [id_dodatne_usluge, …]}`; `200 {rezervacija, mail_poslan}`; `400` usluga ne pripada modelu; `409 {razlog}` gdje je razlog `istekla`, `nedostupno`, `neaktivno` ili `potvrdena` | Antonija |
| `GET /api/reservations/mine` | sve rezervacije klijenta: `id_rezervacije`, `status`, plovilo (`id_brod`, `naziv`, naslovna fotografija), luka (`ime_luka`), datumi s vremenima preuzimanja i povratka, `broj_osoba`, usluge (`naziv`, `cijena`), `cijena_uk`; za valjanu blokadu i `istjece_u` | Ana Uzelac |

**Napomena za potvrdu:** tijelo nosi i plovilo i datume jer nedostupnost i deaktivacija **brišu** blokadu „u tijeku” (`fleet.otkazi_pogodjene`). Ako blokade više nema, backend iz tih podataka utvrđuje razlog: plovilo neaktivno → `neaktivno`; nedostupnost u terminu → `nedostupno`; inače → `istekla`. Postoji, ali starija od 10 minuta → obrisati je i vratiti `istekla`. Već potvrđena (isti klijent u drugom pregledniku) → `potvrdena`.

**Postojeće rute koje se koriste:** `GET /api/boats/{id}` (podaci plovila, usluge s cijenama), `GET /api/boats/{id}/busy` (zauzeti dani za kalendar, godinu dana unaprijed), `PATCH /api/users/{uuid}` (klijent smije spremiti svoj telefon).

**Sučelja frontend komponenti** (Luka ih umeće u stranicu; do tada koristi privremene zamjene):

| Komponenta | Prima | Vraća / javlja | Tko |
| :--- | :--- | :--- | :--- |
| `OdabirTermina` | `idBrod`, `kapacitet`, `pocetno` (`{od, do, brojOsoba}` iz adrese) | `onPromjena({od, do, brojOsoba})`, s `null` dok odabir nije ispravan | Ian |
| `OdbrojavanjeBlokade` | `istjeceU` | `onOdustani()`, `onIsteklo()` | Ian |
| `OdabirUsluga` | `usluge` (`[{id_dodatne_usluge, naziv, cijena}]`), `cijenaDan`, `brojDana`, `idRezervacije` | `onPromjena([id, …])`; sam čuva odabir u `sessionStorage` pod ključem `rezervacija-usluge-<idRezervacije>` i prikazuje sažetak cijene | Ana B. |
| `BlokadaUTijeku` | `blokada` (oblik iz tablice ruta) | `onNastavi()`, `onOdustani()` | Ana B. |

## Baza i backend — Ana Uzelac

Datoteke: `backend/routers/rezervacije.py`, `backend/repositories/rezervacije.py`, `db/migrations/`.

- [ ] **Dogovor ruta** (gornje tablice) objaviti timu i prema potrebi dopuniti. *(Radi se prvo.)*
- [ ] **Kostur:** `routers/rezervacije.py` s pet ruta iz tablice (prazna tijela, npr. `raise HTTPException(501)`) i zaštitom za klijenta; router uključen u `main.py`; `repositories/rezervacije.py` s potpisima zajedničkih funkcija. Tako svi rade u istim datotekama bez sudara. *(Radi se prvo.)*
- [ ] **`obrisi_istekle_blokade(conn, uuid=None, id_brod=None)`**: briše rezervacije „u tijeku” starije od 10 minuta (i njihove `rezervacija_usluga`) za klijenta ili plovilo. Koriste je Nikolina („Nastavi”) i Antonija („Rezerviraj”). Bez toga stara istekla blokada zbog indeksa `rezervacija_jedna_u_tijeku` sprječava klijenta da započne novu (npr. istekla blokada na Buri iz testnih podataka).
- [ ] `GET /api/reservations/current`.
- [ ] `GET /api/reservations/mine`: jedan upit s plovilom, lukom, vremenima i naslovnom fotografijom; usluge kao `json_agg` (kao `get_models`). Istekle blokade ne vraćati.
- [ ] **Testni podaci** za nove slučajeve (dopuna `003` ili novi `004_…sql`): plovilo bez ikakvih rezervacija, potvrđena rezervacija za rubni slučaj O-10 (povratak i novi najam isti dan), model s više dodatnih usluga, plovilo s nedostupnošću u bliskoj budućnosti (za 4b).
- [ ] *(Po želji)* **Ograničenje u bazi** kao sigurnosna mreža: `exclude using gist` nad `(id_brod, daterange(datum_preuzimanja, datum_povratka, '[]'))` za status „potvrdena” (traži ekstenziju `btree_gist`). Ne zamjenjuje zaključavanje plovila, jer ne pokriva nedostupnosti ni blokade.

## Backend — Nikolina Žderić

Datoteke: `backend/routers/rezervacije.py`, `backend/repositories/rezervacije.py`.

- [ ] **`termin_slobodan(id_brod, od, do, conn)`**: nema preklapanja s potvrđenim rezervacijama, valjanim blokadama (mlađim od 10 minuta) ni nedostupnostima tog plovila; uključivi datumi (O-10). Isti uvjeti kao u `get_boat_busy_dates` i `search_boats`.
- [ ] **`POST /api/reservations`** („Nastavi”), sve u jednoj transakciji:
  - provjere prije baze: preuzimanje ≥ sutra, preuzimanje ≤ danas + 12 mjeseci, preuzimanje ≤ povratak, najviše 30 dana, broj osoba ≥ 1 (`400` s porukom);
  - klijent ima telefon (`400` „Upišite broj telefona.”);
  - `fleet.zakljucaj_brod` (`404` ako ne postoji), plovilo aktivno (`404`), broj osoba ≤ kapacitet modela (`400`, 2a);
  - `obrisi_istekle_blokade` za klijenta i plovilo;
  - valjana blokada klijenta: za isto plovilo vratiti nju; za drugo `409 {razlog: "postoji_blokada", blokada}` (O-09);
  - `termin_slobodan`, inače `409 {razlog: "zauzeto"}` (2b);
  - upis rezervacije sa statusom „u tijeku”, `id_luka` = trenutna matična luka plovila, `cijena_uk` prazna; vratiti blokadu (`201`).
- [ ] **Čišćenje razvojne baze** od testnih plovila i modela (SVK2, SVKO, „Test Plovilo”, „Test Plovilo 2”, „Testni Novi Model”, „novi model test”, „testni model”, ABC…). Redoslijed zbog stranih ključeva: fotografije (u bazi i u Storageu), nedostupnosti, `rezervacija_usluga`, rezervacije, plovila; zatim modeli bez plovila s `model_oprema` i `model_usluge`. Prije brisanja provjeriti s timom da nitko ne koristi neko od tih plovila.

## Backend — Antonija Gudelj

Datoteke: `backend/routers/rezervacije.py`, `backend/repositories/rezervacije.py`.

- [ ] **`izracunaj_cijenu(id_brod, od, do, usluge, conn)`**: broj dana × `cijena_dan` + zbroj cijena odabranih usluga iz `model_usluge` (O-04). Koriste je potvrda i Tonkov mail. *(Radi se prvo.)*
- [ ] **`POST /api/reservations/{id}/confirm`** („Rezerviraj”), sve u jednoj transakciji:
  - `fleet.zakljucaj_brod`;
  - blokada ne postoji ili nije klijentova → utvrditi razlog iz tijela (vidi napomenu za potvrdu): `409 {razlog: "neaktivno" | "nedostupno" | "istekla"}`;
  - već potvrđena → `409 {razlog: "potvrdena"}`; starija od 10 minuta → obrisati, `409 {razlog: "istekla"}`;
  - sve usluge pripadaju modelu plovila (`400`);
  - `status = 'potvrdena'`, `cijena_uk` iz `izracunaj_cijenu`, upis u `rezervacija_usluga`;
  - **nakon** transakcije poslati mail Tonkovom funkcijom; vratiti `{rezervacija, mail_poslan}`.
  - Može se početi prije Nikoline rute, s blokadom upisanom ručno u bazu.
- [ ] **`DELETE /api/reservations/{id}`** („Odustani”): zaključati plovilo, obrisati klijentovu rezervaciju „u tijeku” i njene `rezervacija_usluga`; `204`, ili `404` ako to nije klijentova blokada.

## Backend i devops — Tonko Buncuga

Datoteke: `backend/email_service.py`, `backend/confirmationTemplate.html`.

- [ ] **Mail potvrde** (F-4.2): predložak `confirmationTemplate.html` u stilu `cancellationTemplate.html` i funkcija `send_confirmation_email(rezervacija) -> bool`. Sadržaj: plovilo, matična luka, datumi s vremenima preuzimanja i povratka, broj osoba, odabrane usluge s cijenama, ukupan iznos. Vraća je li pružatelj prihvatio poruku (O-15); greške ne smiju srušiti potvrdu.
- [ ] **Test NF-T-02** (NF-01): kratka skripta koja istodobno šalje dva `POST /api/reservations` za isto plovilo i isti termin s dva testna klijentska računa; smije uspjeti točno jedan, drugi dobiva `409 {razlog: "zauzeto"}`. Rezultat upisati za poglavlje 5. Radi se kad je Nikolinina ruta gotova.
- [ ] Ručna provjera cijele aplikacije kad je sve gotovo (upute u `ispravi_tonko.md`), sada i s rezervacijama i Mojim rezervacijama.

## Frontend — Luka Martinić

**Nove datoteke:**

- [ ] `services/reservationServices.js`: svih pet ruta iz tablice, sa zaglavljem `Authorization: Bearer` (kao `adminFleetServices.js`); greška nosi `status` i `data`, da stranica može čitati `razlog`. *(Radi se prvo; koristi ga i Ana B.)*
- [ ] `pages/RezervacijaPage.jsx` na `/rezervacija/:id` (zamjenjuje privremenu `RezervacijaStranica` iz `privremeno/Stranice.jsx`), u `App.jsx` unutar `<ProtectedRoute allowedRoles={["klijent"]} …>`. Stranica je niz stanja:
  - **otvaranje:** `GET current`; blokada za isto plovilo → ravno u stanje blokade; za drugo → Anina `BlokadaUTijeku` u prozoru;
  - **odabir:** podaci plovila i Ianova `OdabirTermina`; „Nastavi” → `POST /api/reservations`;
  - **blokada:** Ianova `OdbrojavanjeBlokade`, Anina `OdabirUsluga`, „Rezerviraj” → `POST …/confirm`;
  - **uspjeh:** poruka, napomena ako je `mail_poslan` false, poveznica na Moje rezervacije; obrisati odabir usluga iz `sessionStorage`;
  - **poruke:** 2a (kapacitet), 2b (zauzeto), 4a (istekla), 4b (nedostupno ili neaktivno), već potvrđena; nakon 2b, 4a i 4b povratak na odabir.
- [ ] Izgled kao javne stranice (`PublicHeader`, `index.css`), ruta izvan `Layout`-a, kao `/plovila`.

## Frontend — Ana Bartulović

**Nove datoteke:**

- [ ] `components/OdabirUsluga.jsx` (sučelje u tablici iznad): kvačice s nazivom i cijenom, čuvanje u `sessionStorage`, sažetak (najam: N dana × cijena; usluge; ukupno).
- [ ] `components/BlokadaUTijeku.jsx`: plovilo, termin, broj osoba i preostalo vrijeme; „Nastavi s njom” i „Odustani i započni novu”.
- [ ] `pages/MojeRezervacije.jsx` na `/my-reservations` (link u NavBaru već postoji), u `App.jsx` unutar `<ProtectedRoute allowedRoles={["klijent"]} …>`:
  - valjana blokada na vrhu (`BlokadaUTijeku` s „Nastavi rezervaciju”, vodi na `/rezervacija/<id_brod>`);
  - skupine **nadolazeće** (potvrđene, povratak ≥ danas), **prošle** i **otkazane**;
  - kartica: naslovna fotografija, plovilo, luka, datumi s vremenima, broj osoba, usluge, ukupan iznos, status;
  - prazno stanje s poveznicom na pretragu.
  - Dok `GET /api/reservations/mine` nije gotov, raditi s lažnim podacima u obliku iz tablice ruta.

## Frontend — Ian Vrbaslija

**Nove datoteke:**

- [ ] `components/OdabirTermina.jsx` (sučelje u tablici iznad): kalendar za raspon datuma (npr. `react-day-picker`) sa zauzetim danima iz `GET /api/boats/{id}/busy`; pravila: od sutra, najviše 12 mjeseci unaprijed, najviše 30 dana, raspon ne smije prijeći zauzet dan. Polje za broj osoba (1 do kapaciteta). Ako prijavljeni klijent nema telefon, polje za telefon koje se sprema preko `PATCH /api/users/{uuid}`.
- [ ] `components/OdbrojavanjeBlokade.jsx`: preostalo vrijeme (mm:ss) iz `istjeceU`, gumb „Odustani”; kad vrijeme istekne, javlja `onIsteklo()`.

**Prerađuje:**

- [ ] Prijenos datuma i broja osoba iz pretrage: `ShipCard` i poveznica na `/plovila/<id>` nose `date_from`, `date_to` i `num_of_people`; `ShipDetailsPage` ih prosljeđuje gumbu „Rezerviraj” (`/rezervacija/<id>?date_from=…`).

## Podjela zadataka (izrada rezervacije)

Isti broj znači da se može raditi istodobno.

| Redoslijed | Dio | Stavke | Tko |
| :---: | :--- | :--- | :--- |
| 1 | Baza, backend | dogovor ruta, kostur routera i repozitorija | **Ana Uzelac** |
| 2 | Baza, backend | brisanje isteklih blokada, `GET current`, `GET mine`, testni podaci, ograničenje (po želji) | **Ana Uzelac** |
| 2 | Backend | `termin_slobodan`, „Nastavi”, čišćenje razvojne baze | **Nikolina Žderić** |
| 2 | Backend | izračun cijene, „Rezerviraj”, „Odustani” | **Antonija Gudelj** |
| 2 | Backend, devops | mail potvrde | **Tonko Buncuga** |
| 2 | Frontend | `reservationServices.js`, stranica rezervacije | **Luka Martinić** |
| 2 | Frontend | `OdabirUsluga`, `BlokadaUTijeku`, Moje rezervacije | **Ana Bartulović** |
| 2 | Frontend | `OdabirTermina`, `OdbrojavanjeBlokade`, prijenos datuma iz pretrage | **Ian Vrbaslija** |
| 3 | Spajanje | potvrda poziva mail; Luka umeće komponente; frontend prelazi s lažnih podataka na prave rute | **Antonija, Tonko, Luka, Ana B.** |
| 4 | Testiranje | ručni test svog dijela; test NF-T-02 | **svi; Tonko** |
| 5 | Testiranje | ručna provjera cijele aplikacije | **Tonko Buncuga** |
