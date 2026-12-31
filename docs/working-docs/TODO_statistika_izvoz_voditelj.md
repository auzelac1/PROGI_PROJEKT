# TODO: Statistika i izvoz (F-9.1, F-9.2, UC-009)

Popis zadataka za statistiku poslovanja i izvoz podataka (voditelj). Kad nešto riješite, označite kvačicom `[x]`. Opći popis zadataka je u [`TODO.md`](./TODO.md).

Stranica je `/statistics` (poveznica za voditelja već postoji u `NavBarLinks.jsx`). Plan je dogovoren stavku po stavku, redom kako su na stranici:

1. odabir razdoblja *(dogovoreno)*
2. sažetak (brojevi na vrhu) *(dogovoreno)*
3. rezervacije i prihod po mjesecima *(dogovoreno)*
4. zauzetost po plovilima *(dogovoreno)*
5. najtraženije kategorije plovila *(dogovoreno)*
6. najtraženije dodatne usluge *(dogovoreno)*
7. izvoz *(dogovoreno)*

## Odluke

### Opće pravilo (odluka 26. 12. 2026.)

- **Rezervacija pripada mjesecu svog datuma preuzimanja** (`datum_preuzimanja`), za sve pokazatelje osim zauzetosti. Npr. najam od 28. 6. do 5. 7. ulazi cijeli u lipanj, s cijelim iznosom. Zauzetost broji stvarne dane najma unutar razdoblja (stavka 4).
- Blokade „u tijeku” se nigdje ne broje.

### 1. Odabir razdoblja (odluka 26. 12. 2026.)

- Razdoblje se bira u **cijelim mjesecima**: od mjeseca i godine do mjeseca i godine (npr. 1/2026 – 6/2026, 11/2026 – 2/2027, ili jedan mjesec 5/2026 – 5/2026).
- **Početak ne smije biti nakon kraja**; uspoređuju se mjesec i godina zajedno, pa je razdoblje unutar iste godine dopušteno.
- **Zadano** pri otvaranju stranice: **tekuća godina** (siječanj – prosinac).
- **Najdulje razdoblje: 24 mjeseca**, uključujući početni i završni mjesec.
- **Budućnost:** kraj razdoblja smije biti **najviše 12 mjeseci nakon tekućeg mjeseca** (toliko se unaprijed može rezervirati), npr. u prosincu 2026. najkasnije prosinac 2027. Ograničenje od 24 mjeseca vrijedi i tada. Uz razdoblje koje seže u budućnost stranica prikazuje napomenu da se buduće rezervacije još mogu otkazati ili izmijeniti.
- **Kako se broji** (odluka 26. 12. 2026.): **duljina razdoblja broji se uključivo**, jer je to broj mjeseci koje voditelj vidi (siječanj 2026. – prosinac 2027. = 24, dopušteno; do siječnja 2028. = 25, nije). **„Unaprijed” je razlika od tekućeg mjeseca**, kao u pravilu za rezervacije (početak najkasnije 12 mjeseci unaprijed): u prosincu 2026. najkasniji kraj je prosinac 2027. (razlika 12), jer se već može rezervirati najam koji počinje u prosincu 2027. U ruti, s rednim brojem mjeseca (godina × 12 + mjesec): greška ako je `mjesec(date_to) − mjesec(date_from) + 1 > 24` ili `mjesec(date_to) − mjesec(danas) > 12`. Isto računa i frontend, ako polja dobiju `max`.
- **Odabir na stranici:** polje „Do mjeseca” ne nudi mjesece prije „Od mjeseca” (ni ranije godine), npr. `min` na `<input type="month">`. Ako je završni mjesec već bio raniji od novog početnog, postavlja se na početni. Provjera u ruti ostaje, jer se zahtjev može poslati i mimo stranice.

### 2. Sažetak (odluka 26. 12. 2026.)

Četiri broja za odabrano razdoblje:

1. **broj rezervacija:** potvrđene rezervacije s preuzimanjem u razdoblju (uključujući završene);
2. **prihod:** zbroj `cijena_uk` tih rezervacija;
3. **prosječna zauzetost flote:** ukupni omjer (vidi niže);
4. **broj otkazanih:** otkazane rezervacije s preuzimanjem u razdoblju; ne utječu na prihod ni zauzetost.

### Zauzetost (vrijedi za sažetak i za stavku 4)

- **Zauzetost plovila** = dani najma unutar razdoblja / dostupni dani u razdoblju.
  - **Dani najma:** dani potvrđenih rezervacija koji padaju u razdoblje, obje granice uključene (kao kod cijene). Najam od 28. 6. do 5. 7. za razdoblje „lipanj” daje 3 dana.
  - **Dostupni dani:** dani u razdoblju minus dani nedostupnosti tog plovila (tablica `nedostupnost`, samo dio unutar razdoblja).
- **Prosječna zauzetost flote** je **ukupni omjer**: zbroj dana najma svih plovila / zbroj dostupnih dana svih plovila (ne prosjek postotaka). Plovilo koje je gotovo cijelo razdoblje bilo nedostupno tako ne iskrivljuje prosjek.
- **Koja plovila ulaze:** sva trenutno aktivna, plus deaktivirana koja imaju barem jednu potvrđenu rezervaciju u razdoblju. Baza ne pamti kad je plovilo dodano ni kad je deaktivirano, pa se plovilo dodano usred razdoblja računa kao dostupno od početka razdoblja (zauzetost mu je malo niža od stvarne). Odluka je da se zbog toga ne dodaje novi stupac.
- Plovilo bez ijednog dostupnog dana (cijelo razdoblje nedostupno) nema zauzetost (prikaz „—”) i ne ulazi u prosjek.

### 3. Rezervacije i prihod po mjesecima (odluka 26. 12. 2026.)

- **Tablica** s jednim retkom za **svaki mjesec** odabranog razdoblja, i mjeseci bez rezervacija (s nulama). Stupci: mjesec, broj rezervacija, broj otkazanih, prihod; zadnji redak **Ukupno** (jednak sažetku).
- **Stupčasti graf** po mjesecima iznad tablice (biblioteka na frontendu, npr. `recharts`), s **prekidačem** „Prihod / Rezervacije” koji mijenja što stupci prikazuju (zadano prihod). Graf ima jedan niz stupaca i jednu os.
- **Budući mjeseci** (razdoblje seže u budućnost) su **malo zasivljeni** i u tablici i u grafu, jer se buduće rezervacije još mogu otkazati ili izmijeniti.

### 4. Zauzetost po plovilima (odluka 26. 12. 2026.)

- **Tablica**, jedan redak po plovilu (plovila prema pravilu iz odjeljka „Zauzetost”). Stupci: plovilo, luka, dani najma, dostupni dani, **zauzetost** (postotak, kao broj u svom stupcu, bez trake), **prihod** (zbroj `cijena_uk` njegovih potvrđenih rezervacija s preuzimanjem u razdoblju).
- **Poredak:** po zauzetosti silazno; pri jednakoj zauzetosti po nazivu plovila. Plovila bez dostupnih dana („—”) su na dnu.
- **Deaktivirana plovila** (ulaze jer imaju rezervaciju u razdoblju) uz naziv imaju oznaku „deaktivirano”.

### 5. Najtraženije kategorije plovila (odluka 26. 12. 2026.)

- **Tablica** (bez grafa), jedan redak po kategoriji modela. Stupci: kategorija, broj rezervacija, dani najma, prihod. Sve prema općem pravilu: potvrđene rezervacije s preuzimanjem u razdoblju; dani najma su **svi** dani tih rezervacija (ne samo dani unutar razdoblja, kao kod zauzetosti).
- **Poredak:** po broju rezervacija silazno; pri jednakom broju po nazivu kategorije.
- **Kategorije bez rezervacija** prikazuju se s nulama, na dnu. Kategorije su stalne (`jedrilica`, `motorni brod`, `katamaran`, `ostalo`, provjera u tablici `model`), pa se uvijek prikazuju sve četiri.

### 6. Najtraženije dodatne usluge (odluka 26. 12. 2026.)

- **Tablica** (bez grafa), jedan redak po usluzi. Stupci: usluga, broj rezervacija (potvrđene s preuzimanjem u razdoblju koje imaju tu uslugu), **udio** (taj broj / broj svih tih rezervacija, u postocima; kad rezervacija nema, „—”).
- **Bez stupca prihoda:** baza ne pamti po kojoj je cijeni usluga naplaćena (`rezervacija_usluga` ima samo ID-jeve, a cijena u `model_usluge` se može promijeniti ili usluga povući), pa prihod po usluzi ne bi bio točan.
- **Poredak:** po broju rezervacija silazno; pri jednakom broju po nazivu usluge.
- **Usluge bez rezervacija** (sve iz tablice `dodatne_usluge`) prikazuju se s nulama, na dnu.

### Pristup i slanje razdoblja (odluka 26. 12. 2026.)

- **Statistiku vidi samo voditelj** (UC-009): ruta `provjeri_ulogu("voditelj")`, stranica zaštićena za voditelja.
- **Razdoblje se backendu šalje kao datumi:** `date_from` = prvi dan početnog mjeseca, `date_to` = zadnji dan završnog mjeseca (kao raspored i `/all`). Ruta bez baze provjerava pravila iz stavke 1: `date_from` je prvi dan u mjesecu, `date_to` zadnji dan u mjesecu, početak nije nakon kraja, najviše 24 mjeseca, kraj najviše 12 mjeseci nakon tekućeg mjeseca (inače `400`).
- **Oba datuma su obavezna** (bez zadane vrijednosti u ruti; bez njih FastAPI vraća `422`). Zadanu tekuću godinu zna samo frontend: pri otvaranju stranice upiše siječanj i prosinac tekuće godine u polja i odmah pošalje zahtjev s njima.

### 7. Izvoz (odluka 26. 12. 2026.)

- **Što se izvozi:** tablice sa stranice, za odabrano razdoblje, s kvačicom za svaku: sažetak, po mjesecima, zauzetost po plovilima, kategorije, usluge. Popis pojedinačnih rezervacija se **ne** izvozi (osobni podaci klijenata voditelju za statistiku ne trebaju).
- **Formati:** voditelj bira jedan:
  - **Excel (.xlsx):** svaka odabrana tablica je zaseban list u jednoj datoteci (biblioteka na frontendu, npr. SheetJS ili ExcelJS);
  - **CSV:** odabrane tablice jedna ispod druge, svaka s naslovom i praznim retkom između; razdjelnik `;`, UTF-8 s oznakom BOM (da se hrvatski znakovi i decimalni zarez ispravno otvore u Excelu).
- **Datoteku radi frontend**, iz podataka koji su već na stranici. Nova ruta nije potrebna, a izvoz sadrži točno ono što voditelj vidi.
- **Brojevi u datoteci su brojevi**, a ne tekst (`14200.00`, a ne „14.200,00 €”), da se u Excelu može računati. Valuta i postotak idu u naslov stupca („Prihod (€)”, „Zauzetost (%)”).
- **Ime datoteke:** `statistika_<od>_<do>.<nastavak>`, npr. `statistika_2026-01_2026-12.xlsx`.
- **Iznimke iz UC-009:** ako nije odabrana nijedna tablica ili nijedan format, gumb „Izvezi” javlja što nedostaje (7a); ako izrada datoteke ne uspije, poruka o grešci, a stranica ostaje kakva je (8a).

## Ruta

| Metoda | Ruta | Tko | Parametri | Odgovor | Greške |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/statistics` | voditelj | `date_from`, `date_to` (obavezni) | `Statistics` | `400` (razdoblje), `403`, `422` |

Jedna ruta za cijelu stranicu; izvoz nema svoju rutu. Datoteke: `backend/routers/statistics.py` (klase i ruta), `backend/repositories/statistics.py` (četiri funkcije), `frontend/src/services/statisticsServices.js`.

**Odgovor** (klase u `routers/statistics.py`):

| Polje | Klasa | Polja retka |
| :--- | :--- | :--- |
| `summary` | `Summary` | `reservations`, `revenue`, `avg_occupancy` (`float \| None`, udio 0–1), `cancelled` |
| `months` | `list[MonthInfo]` | `month` (prvi dan mjeseca), `reservations`, `cancelled`, `revenue` |
| `fleet_occupancy` | `list[BoatOccupancy]` | `boat_id`, `boat_name`, `active`, `port_name`, `rented_days`, `days_available`, `occupancy` (`float \| None`), `revenue` |
| `cat_stat` | `list[CategoryStatistics]` | `category_name`, `reservations`, `rented_days`, `revenue` |
| `services_stat` | `list[ServiceStatistics]` | `service_id`, `service_name`, `reservations`, `reservation_share` (`float \| None`) |

Brojevi se šalju „sirovi” (udio `0.31`, a ne „31 %”; prihod kao broj), a frontend ih formatira. `None` frontend prikazuje kao „—”.

**Funkcije repozitorija:** četiri pomoćne (`get_monthly`, `get_boat_stats`, `get_cat_stat`, `get_services_stat`) primaju `(date_from, date_to, conn)` i ne otvaraju vezu. Glavna funkcija `get_statistics_data(date_from, date_to)` otvori **jednu** vezu, u njoj pozove sve četiri i vrati tuple od četiri liste; ruta poziva samo nju. Svaka pomoćna vraća listu rječnika s ključevima kao u klasi retka (aliasi `AS` u SQL-u), već poredanu kako stranica prikazuje.

## Baza i backend — Ana Uzelac

Datoteke: `backend/routers/statistics.py`, `backend/main.py`, `db/migrations/`.

- [x] **Klase odgovora** (gornja tablica). Commit i push čim su gotove, jer prema njima rade svi ostali (repozitorij, servis, stranica, tablice, izvoz). *(Radi se prvo.)*
- [x] **Ruta `GET /api/statistics`** (`provjeri_ulogu("voditelj")`, `response_model=Statistics`): provjere bez baze, svaka `HTTPException(400, "poruka")`: `date_from` je prvi dan u mjesecu; `date_to` je zadnji dan u mjesecu (`date_to + timedelta(days=1)` je u novom mjesecu); početak nije nakon kraja; najviše 24 mjeseca; kraj najviše 12 mjeseci nakon tekućeg mjeseca. Zatim `get_statistics_data` (kostur u `repositories/statistics.py`: četiri pomoćne funkcije s `NotImplementedError` i glavna funkcija). **Sažetak** u ruti: `reservations`, `cancelled` i `revenue` su zbroj redaka `months`; `avg_occupancy` = zbroj `rented_days` / zbroj `days_available` plovila koja imaju dostupnih dana, a `None` kad je taj zbroj 0. Router uključiti u `main.py`. *Napravljeno:* provjere (pomoćna `convert_to_months`), `calculate_summary`, router u `main.py`; isprobano: provjere razdoblja na granicama (24 mjeseca, prosinac 2027., prijestupna veljača) i sažetak s oglednim recima (zbrojevi, `None` kod zauzetosti, prazne liste). Do upita Antonije i Nikoline ruta vraća `500` (`NotImplementedError` iz kostura).
- [x] **Pripremljeni testni podaci za statistiku** (`005_test_upravljanje_raspored_statistika.sql`; izvršenje u bazi treba potvrditi): potvrđene rezervacije s preuzimanjem kroz više mjeseci tekuće godine (i jedan mjesec bez rezervacija); otkazane; rezervacija koja prelazi iz jednog mjeseca u drugi; nedostupnost plovila u razdoblju; **deaktivirano** plovilo s potvrđenom rezervacijom u razdoblju i jedno bez nje (ne smije se pojaviti); kategorija i usluga bez rezervacija; buduće potvrđene rezervacije (iduća godina).

## Backend — Antonija Gudelj

Datoteka: `backend/repositories/statistics.py`. Ključevi rezultata kao u `MonthInfo` i `BoatOccupancy`. Ubraja se samo status `potvrdena` (otkazane posebno, gdje se traži); blokade „u tijeku” nigdje.

- [x] **Mjeseci** (`get_monthly`): jedan redak za **svaki** mjesec razdoblja, i bez rezervacija (`generate_series(date_from, date_to, interval '1 month')` i `LEFT JOIN`). Rezervacija pripada mjesecu svog `datum_preuzimanja` (`date_trunc('month', …)`). `reservations` = broj potvrđenih, `cancelled` = broj otkazanih, `revenue` = zbroj `cijena_uk` potvrđenih (`coalesce(…, 0)`). Poredano po mjesecu.
- [x] **Plovila** (`get_boat_stats`): sva **aktivna** plovila i **deaktivirana** koja imaju potvrđenu rezervaciju koja se preklapa s razdobljem. `rented_days` = zbroj dana potvrđenih rezervacija **unutar razdoblja** (obje granice uključene, rezervacija odrezana na razdoblje: `least(datum_povratka, date_to) - greatest(datum_preuzimanja, date_from) + 1`). `days_available` = broj dana razdoblja − dani nedostupnosti tog plovila unutar razdoblja (isto odrezano). `occupancy` = `rented_days::float / NULLIF(days_available, 0)`. `revenue` = zbroj `cijena_uk` potvrđenih rezervacija s **preuzimanjem** u razdoblju (opće pravilo). Luka iz `brod.id_luka`. Poredano: `occupancy` silazno (`NULLS LAST`), zatim po nazivu.

## Backend — Nikolina Žderić

*(Nakon `update_reservation`.)* Datoteka: `backend/repositories/statistics.py`. Ključevi kao u `CategoryStatistics` i `ServiceStatistics`. Ubrajaju se potvrđene rezervacije s preuzimanjem u razdoblju.

- [x] **Kategorije** (`get_cat_stat`): **sve četiri** (`jedrilica`, `motorni brod`, `katamaran`, `ostalo`, npr. `VALUES` i `LEFT JOIN`), i one bez rezervacija. Put: `rezervacija` → `brod` → `model.kategorija`. `rented_days` = **svi** dani tih rezervacija (`datum_povratka - datum_preuzimanja + 1`, bez rezanja na razdoblje). Poredano po broju rezervacija silazno, zatim po nazivu.
- [x] **Usluge** (`get_services_stat`): **sve** iz `dodatne_usluge` (`LEFT JOIN` na `rezervacija_usluga` i rezervacije u razdoblju), i one bez rezervacija. `reservations` = broj takvih rezervacija s tom uslugom; `reservation_share` = taj broj / broj **svih** potvrđenih rezervacija s preuzimanjem u razdoblju (`NULLIF`, pa `None` kad ih nema). Poredano po broju rezervacija silazno, zatim po nazivu.

## Frontend i testiranje — Tonko Buncuga

- [x] `services/statisticsServices.js`: `getStatistics(dateFrom, dateTo)` sa zaglavljem `Authorization`, isto kao ostali servisi; greška nosi `status` i `data` (za poruku iz `detail` kod `400`). *(Radi se prvo, uz klase.)*
- [x] `components/IzvozStatistike.jsx` (propovi: podaci iz odgovora i razdoblje): kvačice za sažetak, mjesece, plovila, kategorije i usluge; izbor formata (Excel ili CSV); gumb „Izvezi”. **XLSX**: svaka odabrana tablica zaseban list (biblioteka, npr. ExcelJS ili SheetJS). **CSV**: odabrane tablice jedna ispod druge, svaka s naslovom i praznim retkom između; razdjelnik `;`, UTF-8 s BOM-om. Brojevi kao brojevi; valuta i postotak u naslovu stupca („Prihod (€)”, „Zauzetost (%)”, vrijednost ×100); `None` kao prazna ćelija; mjesec kao tekst („srpanj 2026.”). Ime datoteke `statistika_<od>_<do>.<nastavak>` (npr. `statistika_2026-01_2026-12.xlsx`). Poruke: nijedna tablica ili nijedan format (7a); greška pri izradi datoteke (8a).
- [ ] **Ručna provjera statistike**, prijavljen kao voditelj: zadana tekuća godina, promjena razdoblja, poruke `400` (više od 24 mjeseca, više od 12 mjeseci unaprijed), brojevi u skladu s testnim podacima, oba formata izvoza otvorena u Excelu (hrvatski znakovi, decimale). Kao admin, djelatnik i klijent ruta vraća `403`, a stranica se ne otvara.

**Spajanje na stranicu — implementirano u `Statistika.jsx`:**

```jsx
import { getStatistics } from '../services/statisticsServices';
import IzvozStatistike from '../components/IzvozStatistike';

// Datumi su puni ISO datumi: prvi i zadnji dan odabranog razdoblja.
const data = await getStatistics(dateFrom, dateTo);
// Spremiti data, dateFrom i dateTo zajedno kao zadnji uspješno učitan rezultat.
// U prikazu (rezultat = taj spremljeni objekt):
<IzvozStatistike
  data={rezultat.data}
  dateFrom={rezultat.dateFrom}
  dateTo={rezultat.dateTo}
/>
```

Izvozu predavati razdoblje **učitanih podataka**, ne nove vrijednosti filtara prije klika „Prikaži”. Komponenta sama ne dohvaća podatke niti mijenja stranicu. Bez podataka izvoz je onemogućen. Sva polja iz odgovora koriste se po dogovorenim ključevima; XLSX iznose `Decimal` pretvara u brojeve, postotke množi sa 100, a `null` ostavlja praznim. Mjesečna tablica uključuje redak „Ukupno”. CSV koristi decimalni zarez za hrvatski Excel i navodnike za tekst s razdjelnicima, navodnicima ili novim redom. XLSX koristi ExcelJS koji se učitava tek pri izvozu.


## Frontend — Ana Bartulović

Stranica sada koristi stvarni `getStatistics`, Lukine tablice i Tonkov izvoz; više ne čeka kostur ni spajanje.

- [x] `pages/Statistika.jsx` na `/statistics` (poveznica u NavBaru već postoji), u `App.jsx` unutar `<ProtectedRoute allowedRoles={["voditelj"]}>`.
- [x] **Odabir razdoblja:** dva `<input type="month">` („Od mjeseca”, „Do mjeseca”) i gumb „Prikaži”. Pri otvaranju siječanj i prosinac tekuće godine i odmah zahtjev. „Do mjeseca” ima `min` = „Od mjeseca”; ako je kraj raniji od novog početka, postavlja se na početak. Pri slanju mjeseci postaju `date_from` (prvi dan) i `date_to` (zadnji dan mjeseca). Poruka iz `detail` kod `400`. Kad kraj seže iza tekućeg mjeseca, napomena da se buduće rezervacije još mogu otkazati ili promijeniti.
- [x] **Sažetak:** četiri broja (rezervacije, prihod, prosječna zauzetost flote, otkazane); iznosi `hr-HR` s €, zauzetost kao postotak, `None` kao „—”.
- [x] **Graf** (`recharts`, stupčasti, jedna os): prekidač „Prihod / Rezervacije” (zadano prihod), stupac po mjesecu iz `months`, oznake mjeseci („srp 26”), opis pri prelasku mišem; budući mjeseci (nakon tekućeg) svjetlijom bojom, uz legendu.
- [x] **Mjesečna tablica:** svi mjeseci, stupci mjesec („srpanj 2026.”), rezervacije, otkazane, prihod; redak „Ukupno”; budući mjeseci zasivljeni.
- [x] Mjesto za Lukine tablice i Tonkov izvoz (koraci 3 u podjeli).

## Frontend — Luka Martinić

*(Nakon `/reservations`.)* Komponente primaju retke iz odgovora; poredak već dolazi s backenda, pa ga frontend ne mijenja.

- [x] `components/TablicaPlovila.jsx` (`fleet_occupancy`): plovilo (oznaka „deaktivirano” kad je `active` false), luka, dani najma, dostupni dani, zauzetost (postotak, `None` kao „—”), prihod (€). `key` = `boat_id`.
- [x] `components/TablicaKategorija.jsx` (`cat_stat`): kategorija, rezervacije, dani najma, prihod. `key` = `category_name`.
- [x] `components/TablicaUsluga.jsx` (`services_stat`): usluga, rezervacije, udio (postotak, `None` kao „—”). `key` = `service_id`.

## Podjela zadataka (statistika i izvoz)

Isti broj znači da se može raditi istodobno.

| Redoslijed | Dio | Stavke | Tko |
| :---: | :--- | :--- | :--- |
| 1 | Backend | klase odgovora, ruta s provjerama i sažetkom, kostur repozitorija (gotovo; commit i push, da ostali mogu krenuti) | **Ana Uzelac** |
| 2 | Baza | testni podaci za statistiku | **Ana Uzelac** |
| 2 | Backend | repozitorij: mjeseci i plovila | **Antonija Gudelj** |
| 2 | Backend | repozitorij: kategorije i usluge (nakon `update_reservation`) | **Nikolina Žderić** |
| 2 | Frontend | `statisticsServices.js` i izvoz (implementirano i spremno za spajanje na stranicu) | **Tonko Buncuga** |
| 2 | Frontend | stranica `/statistics`: razdoblje, sažetak, graf, mjesečna tablica (nakon zadataka iz upravljanja) | **Ana Bartulović** |
| 2 | Frontend | tablice plovila, kategorija i usluga (nakon `/reservations`) | **Luka Martinić** |
| 3 | Spajanje | Implementirano: stranica koristi pravu rutu, Lukine tablice i Tonkov izvoz | **Ana B., Luka, Tonko** |
| 4 | Testiranje | ručni test svog dijela | **svi** |
| 5 | Testiranje | ručna provjera statistike kao voditelj i `403` za ostale uloge | **Tonko Buncuga** |

Ian nema zadataka iz statistike, jer ima najviše posla u upravljanju i rasporedu.

Na kraju, u službenoj dokumentaciji (F-9.1, F-9.2, UC-009): statistiku vidi samo voditelj; razdoblje u cijelim mjesecima (najviše 24, kraj najviše 12 mjeseci unaprijed); rezervacija pripada mjesecu preuzimanja; definicija zauzetosti; izvoz odabranih tablica u XLSX ili CSV radi frontend.
