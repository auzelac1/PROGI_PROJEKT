# TODO: Izrada rezervacije i Moje rezervacije (F-3.1, F-3.2, F-4.1, F-4.2, F-10.1, NF-01, UC-001)

Popis zadataka za izradu rezervacije i stranicu Moje rezervacije. Kad nešto riješite, označite kvačicom `[x]`. Opći popis zadataka je u [`TODO.md`](./TODO.md), a upravljanje flotom u [`TODO_upravljanje_flotom.md`](./TODO_upravljanje_flotom.md).

**Važna testna postavka:** `backend/config.py` trenutačno sadrži `HOLD_DURATION = timedelta(seconds=60 * 1)` (**1 minuta**). Dohvat, potvrda, brisanje, zauzeti datumi i pretraga koriste tu vrijednost; frontend odbrojava prema `expires`. Zahtjev F-3.2 i dalje propisuje **10 minuta**.

Klijent odabire termin i broj osoba, klikom na „Nastavi” dobiva privremenu blokadu termina (rezervacija sa statusom „u tijeku”), bira dodatne usluge i klikom na „Rezerviraj” potvrđuje rezervaciju. Tok je opisan u `docs/3-Obrasci-uporabe.md` (UC-001), a pravila u `docs/2-Analiza-zahtjeva.md` (F-3.1, F-3.2, F-4.2, O-02 do O-10). Zahtjevi:

- **Rezervirati može samo klijent** (O-07), bez plaćanja (O-06). Klijent mora imati **broj telefona**; ako ga nema u profilu, upisuje ga na stranici rezervacije prije „Nastavi” i sprema se u profil.
- **Termin se bira u kalendaru** u kojem su zauzeti dani (potvrđene rezervacije, valjane blokade, nedostupnosti) precrtani. Datumi i broj osoba iz pretrage unaprijed su upisani.
- **Granice:** preuzimanje najranije **sutra**, najam najviše **30 dana**, početak najkasnije **12 mjeseci** od danas. Datumi su uključivi (O-10); broj osoba od 1 do kapaciteta modela.
- **Prema zahtjevu blokada traje 10 minuta** (F-3.2; trenutačna testna postavka je 1 minuta, vidi gore). Za to vrijeme klijent vidi odbrojavanje i gumb „Odustani”, koji blokadu odmah briše. Datumi i broj osoba su zaključani; za promjenu klijent odustaje i bira ponovno. Istekla blokada ne smeta nikome: upiti je zanemaruju, a briše se pri sljedećem „Nastavi” ili „Rezerviraj”.
- **Jedna blokada po klijentu** (O-09). Blokada se veže uz račun, ne uz preglednik. **„Rezerviraj” je uvijek nova rezervacija**, i na istom plovilu (npr. drugi termin). Dok klijent ima valjanu blokadu, nova se ne može započeti: stranica rezervacije otvorena preko „Rezerviraj” prikaže poruku „Imate rezervaciju u tijeku (plovilo, termin, preostalo vrijeme). Dovršite je ili odustanite od nje u Mojim rezervacijama.” i ne nudi odabir termina.
- **Nastavak započete rezervacije** (druga kartica, drugi uređaj, nakon prijave) ide **samo preko Mojih rezervacija**, gumbom „Nastavi rezervaciju”. Aplikacija klijenta ne preusmjerava sama. Osvježavanje stranice za vrijeme blokade nastavlja je bez poruke. Odabrane usluge ne prelaze u drugi preglednik; klijent ih bira ponovno.
- **Istodobnost (NF-01):** „Nastavi”, „Rezerviraj” i „Odustani” rade u jednoj transakciji koja prvo zaključa plovilo (`fleet.zakljucaj_brod`, `select … for update`), kao nedostupnost i deaktivacija. Zahtjevi za isto plovilo izvode se jedan za drugim (milisekunde), pa isti termin ne mogu dobiti dva klijenta.
- **Cijena** = broj dana (povratak − preuzimanje + 1) × `cijena_dan` + odabrane usluge jednokratno (O-04). Računa je backend pri potvrdi iz trenutnog cjenika i sprema u `cijena_uk`; frontend prikazuje isti izračun samo informativno.
- **Dodatne usluge** do potvrde su samo u pregledniku (`sessionStorage`), a u `rezervacija_usluga` upisuju se tek pri „Rezerviraj”.
- **Pri potvrdi** se ponovno provjerava stanje: istekla blokada (4a), plovilo u međuvremenu nedostupno ili deaktivirano (4b; admin je pritom blokadu obrisao), rezervacija već potvrđena (drugi preglednik).
- **E-pošta s potvrdom** (F-4.2) šalje se tek nakon spremanja. Ako ne uspije, rezervacija vrijedi, a klijent uz poruku o uspjehu vidi napomenu da potvrda nije poslana.
- **Moje rezervacije** (F-4.1): valjana blokada na vrhu s „Nastavi rezervaciju” i „Odustani”, zatim nadolazeće, prošle i otkazane rezervacije.
- **Vremenska prognoza** (F-10.1, odluka 18. 12.): prikazuje se na stranici rezervacije za luku plovila i odabrani termin, preko Open-Meteo API-ja (besplatan, bez ključa; zove ga frontend izravno, backend ne treba ništa). Koordinate luke već su u `GET /api/boats/{id}` (`port.lat`, `port.lng`).
  - Prikazuje se tek kad su odabrana **oba** datuma; dok je odabran samo jedan, umjesto prognoze stoji „Odaberite datum povratka za prikaz prognoze.”
  - Svaka promjena bilo kojeg datuma dohvaća novu prognozu. Prikazuje se uvijek odgovor na **najnoviji** zahtjev; stariji se prekidaju ili zanemaruju. Dok novi ne stigne, prikazuje se učitavanje, a ne prognoza za stare datume.
  - Prognoza se prikazuje najviše **14 dana** unaprijed (Open-Meteo daje 16, ali zadnji dani ponekad još nisu dostupni pa poziv ne uspije): termin unutar 14 dana → prognoza za sve dane; termin koji počinje unutar 14 dana, a završava kasnije → prognoza za dostupne dane i napomena za ostale; termin koji počinje kasnije → samo napomena „Prognoza je dostupna najranije 14 dana prije.”
  - Ako servis ne odgovori, umjesto prognoze stoji „Prognoza trenutno nije dostupna.”; ostatak stranice radi normalno, a „Nastavi” nikad ne čeka prognozu.
  - Po danu: ikona i opis vremena, najviša i najniža temperatura, oborine, najjači vjetar.
  - Prognoza ostaje prikazana i nakon „Nastavi” (stanje blokade), za zaključane datume, uključujući otvaranje preko „Nastavi rezervaciju” i osvježavanje stranice.
- Admin pregled svih rezervacija (F-6.1) **nije** dio ovog kruga (vidi [`TODO_upravljanje_rezervacijama_preuzimanja.md`](./TODO_upravljanje_rezervacijama_preuzimanja.md)).

## Dogovor o rutama

Dogovor ruta: svih pet klijentskih ruta ima funkcije repozitorija. `NotImplementedError` ostao je samo u admin `update_reservation`, izvan ovog klijentskog toka.

**Datoteke:**

- `backend/routers/client_reservations.py`: klijentske rute (prefiks `/api/reservations`). Cijeli router je zaštićen sa `dependencies=[Depends(provjeri_ulogu("klijent"))]`. Ruta koja treba korisnika dobiva ga parametrom `user=Depends(dohvati_trenutnog_korisnika)`, a `uuid` čita kao `user["uuid"]`. `uuid` nikad ne dolazi iz putanje ni iz tijela.
- `backend/repositories/client_reservations.py`: sva logika za bazu.
- `backend/routers/admin_reservations.py` i `backend/repositories/admin_reservations.py`: Tonkova admin ruta `/cancellation-email` (prije `reservations.py`).

**Pravila za rute i repozitorij:**

- **Ruta** radi s HTTP-om: provjeri ono što ne treba bazu (`400`), pozove **jednu** funkciju repozitorija i njezin rezultat pretvori u odgovor. Ruta nikad ne otvara konekciju na bazu.
- **Funkcija repozitorija** sama otvori konekciju (`with get_connection() as conn:`) i u njoj cijelu transakciju; manjim funkcijama predaje isti `conn`. Ne zna ništa o HTTP statusima, nego vraća **kod greške** (tekst, npr. `"unavailable"`):
  - `insert_hold` i `confirm_hold` vraćaju **uvijek par**: `(podaci, None)` pri uspjehu ili `(None, "<kod>")` pri grešci;
  - `delete_hold` vraća samo `None` (uspjeh) ili `"<kod>"`.
- **Greške:** ruta za kod pronađe HTTP status u rječniku `ERROR_STATUS` (`backend/routers/errors.py`, zajednički za sve rute rezervacija) i baci `HTTPException(status, kod)`. Frontend tada dobiva `{"detail": "<kod>"}` i po kodu bira poruku. Provjere bez baze (datumi, telefon) bacaju `HTTPException(400, "<poruka za korisnika>")`.
- **Uspjeh:** status se zadaje u dekoratoru (`status_code=201` ili `204`), a funkcija vraća samo podatke. Bez `status_code` FastAPI vraća `200`.
- **Imena polja** u odgovorima su na engleskom; upit ih daje preko `AS` (`r.id_rezervacije AS reservation_id` …). Ako se ime promijeni, odmah javiti osobama koje ga koriste.

**Oblici podataka** (Pydantic klase u `client_reservations.py`):

| Klasa | Polja | Gdje |
| :--- | :--- | :--- |
| `Hold` (blokada) | `reservation_id`, `ship_id`, `ship_name`, `start_date`, `end_date`, `num_of_people`, `expires` | odgovor `current` i `proceed` |
| `MyReservation` | `reservation_id`, `status`, `expires` (samo za blokadu, inače `null`), `ship_id`, `ship_name`, `start_date`, `end_date`, `port_name`, `num_of_people`, `services` (lista **naziva** usluga), `pick_up_time`, `drop_off_time`, `final_price` (`null` za blokadu) | odgovor `mine` i `confirm` |
| `HoldRequest` | `ship_id`, `start_date`, `end_date`, `num_of_people` | tijelo `proceed` |
| `ConfirmRequest` | `reservation_id`, `ship_id`, `start_date`, `end_date`, `services` (lista **ID-jeva** usluga) | tijelo `confirm` |

`expires` = `vrijeme_nastanak + HOLD_DURATION`; trajanje se prosljeđuje SQL upitu iz `backend/config.py` (trenutačno 1 minuta, zahtjev 10 minuta). Računa ga baza, a frontend iz njega računa odbrojavanje. `MyReservation` sadrži sva polja `Hold`a pod istim imenima, pa komponenta za blokadu radi s oba oblika. Usluge na kartici rezervacije imaju samo naziv: cijena usluge nije spremljena uz rezervaciju, pa bi se nakon promjene cjenika prikazala nova cijena koja se ne slaže sa `final_price`.

**Rute:**

| Ruta | Što radi | Uspjeh | Greške | Backend |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/reservations/current` | valjana blokada klijenta | `200` `Hold` ili `null` (nema blokade) | — | Ana Uzelac |
| `POST /api/reservations/proceed` | „Nastavi”: tijelo `HoldRequest` | `201` `Hold` | `400` s porukom (datumi, telefon); `not_found`, `hold_exists`, `inactive`, `capacity_exceeded`, `unavailable` | Nikolina |
| `POST /api/reservations/confirm` | „Rezerviraj”: tijelo `ConfirmRequest` | `200` `[MyReservation, mail_sent]` | `not_found`, `inactive`, `unavailable`, `expired`, `already_confirmed`, `invalid_service` | Antonija |
| `DELETE /api/reservations/{reservation_id}` | „Odustani”: briše klijentovu blokadu | `204` bez tijela, i kad nema što obrisati | `already_confirmed` | Antonija |
| `GET /api/reservations/mine` | potvrđene i otkazane rezervacije klijenta te njegova valjana blokada | `200` lista `MyReservation` (`[]` ako nema ništa) | — | Ana Uzelac |

Odgovor potvrde je **lista od dva člana**: `data[0]` je rezervacija, `data[1]` je `mail_sent` (`true`/`false`). Kad je `false`, rezervacija vrijedi, a frontend uz poruku o uspjehu prikaže napomenu da potvrda e-poštom nije poslana.

**Kodovi grešaka** (`ERROR_STATUS`). `400` znači da zahtjev nikad neće proći (treba promijeniti unos), a `409` da je zahtjev ispravan, ali se sukobljava s trenutnim stanjem u bazi.

| Kod | Kad | HTTP | Rute |
| :--- | :--- | :---: | :--- |
| `not_found` | plovilo s tim ID-jem ne postoji (`fleet.zakljucaj_brod` vrati `False`; npr. ručno poslan zahtjev ili obrisano testno plovilo) | 404 | `proceed`, `confirm` |
| `hold_exists` | klijent već ima valjanu blokadu, za bilo koje plovilo (O-09) | 409 | `proceed` |
| `inactive` | plovilo povučeno iz flote | 409 | `proceed`, `confirm` |
| `capacity_exceeded` | broj osoba veći od kapaciteta modela (2a) | 400 | `proceed` |
| `unavailable` | termin se preklapa s potvrđenom rezervacijom, valjanom blokadom ili nedostupnošću (2b, 4b) | 409 | `proceed`, `confirm` |
| `expired` | blokada je istekla ili je više nema (4a) | 409 | `confirm` |
| `already_confirmed` | rezervacija je već potvrđena (isti klijent u drugoj kartici ili ponovljeni zahtjev) | 409 | `confirm`, `DELETE` |
| `invalid_service` | odabrana usluga ne pripada modelu plovila | 400 | `confirm` |

**Statusi uspjeha:**

| Kod | Značenje | Rute |
| :---: | :--- | :--- |
| 200 | OK: uspjelo, odgovor nosi podatke | `GET current`, `GET mine`, `POST /confirm` |
| 201 | Created: uspjelo i nastao je novi zapis | `POST /proceed` (nova blokada) |
| 204 | No Content: uspjelo, odgovor nema tijela | `DELETE /{reservation_id}` („Odustani”) |

**Zašto tijelo potvrde nosi plovilo i datume:** nedostupnost i deaktivacija **brišu** blokadu „u tijeku” (`fleet.otkazi_pogodjene`). Ako blokade više nema, backend samo iz tijela može utvrditi razlog. Ti podaci služe **samo** za to; kad blokada postoji, potvrđuje se ono što je u bazi.

**Funkcije repozitorija** (`repositories/client_reservations.py`):

| Funkcija | Vraća | Tko |
| :--- | :--- | :--- |
| `get_valid_hold(uuid, conn=None)` | redak `Hold` ili `None`; `conn` se predaje kad se zove unutar transakcije | Ana Uzelac (gotovo) |
| `get_my_reservations(uuid)` | lista redaka `MyReservation` | Ana Uzelac (gotovo) |
| `delete_expired_holds(conn)` | ništa | Ana Uzelac (gotovo) |
| `insert_hold(uuid, ship_id, start_date, end_date, num_of_people)` | `(Hold, None)` ili `(None, kod)` | Nikolina |
| `is_period_available(ship_id, start_date, end_date, conn)` | `True` / `False` | Nikolina |
| `confirm_hold(uuid, reservation_id, services, ship_id, start_date, end_date)` | `(MyReservation, None)` ili `(None, kod)` | Antonija |
| `calculate_price(ship_id, start_date, end_date, services, conn)` | iznos (`Decimal`) | Antonija |
| `delete_hold(uuid, reservation_id)` | `None` ili kod | Antonija |

Postojeće funkcije iz `repositories/fleet.py` koje se koriste: `zakljucaj_brod(id_brod, conn)` (vraća `False` ako brod ne postoji) i `preklapa_nedostupnost(id_brod, od, do, conn)`.

**Postojeće rute koje se koriste:** `GET /api/boats/{id}` (podaci plovila, usluge s cijenama), `GET /api/boats/{id}/busy` (zauzeti dani za kalendar, godinu dana unaprijed), `PATCH /api/users/{uuid}` (klijent smije spremiti svoj telefon).

**Sučelja frontend komponenti** (stvarne komponente uključene su u `RezervacijaPage.jsx`; više nema privremenih zamjena u tom toku):

| Komponenta | Prima | Vraća / javlja | Tko |
| :--- | :--- | :--- | :--- |
| `OdabirTermina` | `idBrod`, `kapacitet`, `onError`, `setValidateForm`, `setStartDate`, `setEndDate`; početne vrijednosti sama čita iz adrese (`date_from`, `date_to`, `num_of_people`) | `onError(poruka)` kad ne uspije komunikacija s poslužiteljem (dohvat zauzetih dana, spremanje telefona), `onError(false)` kad je odabir ispravan; preko `setValidateForm` stranici predaje funkciju `validate`, koju stranica poziva pri „Nastavi”. `validate` je `async` (stranica je mora pričekati, `await`) i vraća `{od, do, brojOsoba}` ili `false`; greške unosa prikazuje sama ispod polja, a ako klijent nema telefon, sprema ga preko `PATCH /api/users/{uuid}`. `setStartDate` i `setEndDate` pri svakoj promjeni odabira mijenjaju datume koji se koriste za `Prognoza.jsx` | Ian |
| `OdbrojavanjeBlokade` | `istjeceU` (vrijednost `expires` iz blokade) | `onOdustani()`, `onIsteklo()` | Ian |
| `Prognoza` | `lat`, `lng`, `imeLuke` (iz `port` u detaljima plovila), `startDate`, `endDate` (`null` dok nije odabran) | ništa; sama dohvaća i prikazuje prognozu, učitavanje, napomenu ili grešku | Ian |
| `OdabirUsluga` | `usluge` (`[{id_dodatne_usluge, naziv, cijena}]` iz `GET /api/boats/{id}`), `cijenaDan`, `brojDana`, `idRezervacije` | `onPromjena([id, …])`; sam čuva odabir u `sessionStorage` pod ključem `rezervacija-usluge-<idRezervacije>` i prikazuje sažetak cijene | Ana B. |
| `BlokadaUTijeku` | `blokada` (`Hold` ili `MyReservation` sa statusom „u tijeku”), `samoPoruka` (bool) | `onNastavi()`, `onOdustani()`; sa `samoPoruka` samo prikaz i poveznica na Moje rezervacije, bez gumba | Ana B. |

## Baza i backend — Ana Uzelac

Datoteke: `backend/routers/client_reservations.py`, `backend/repositories/client_reservations.py`, `db/migrations/`.

- [x] **Dogovor ruta:** dokumentirati sučelja u gornjim tablicama i primijeniti ih u routeru i servisima.
- [x] **Router i repozitorij:** `client_reservations.py` s pet ruta, klasama, zajedničkim `ERROR_STATUS` i implementiranim funkcijama; router uključen u `main.py`. `send_confirmation_email` više nije privremena funkcija nego stvarna implementacija.
- [x] **`GET /api/reservations/current`** i `get_valid_hold`.
- [x] **`delete_expired_holds(conn)`**: briše sve rezervacije „u tijeku” starije od `HOLD_DURATION` (svih klijenata i plovila; istekla blokada ionako nikome ne vrijedi). `conn` je obavezan, jer se zove samo unutar transakcije. Blokade nemaju `rezervacija_usluga` (usluge se upisuju tek pri potvrdi, u istoj transakciji), pa se briše samo iz `rezervacija`. Koristi je Nikolina u „Nastavi”. Bez nje stara istekla blokada zbog indeksa `rezervacija_jedna_u_tijeku` sprječava klijenta da započne novu (npr. istekla blokada na Buri iz testnih podataka).
- [x] **`GET /api/reservations/mine`** i `get_my_reservations`: jedan upit; `rezervacija` → `brod` (naziv, vremena preuzimanja i povratka) → `luka` preko `r.id_luka`; usluge kao lista naziva (`rezervacija_usluga` → `dodatne_usluge`), za rezervaciju bez usluga `[]`, ne `NULL`; statusi `potvrdena` i `otkazana` te `u tijeku` samo ako nije istekla; `expires` samo za blokadu.
- [x] **Testni podaci:** `db/migrations/004_test_rezervacije_izrada.sql` (pokrenut na razvojnoj bazi 18. 12.). Dva klijenta (K1, K2) i šest rezervacija na plovilima Tramontana, Lavanda, Lastavica i Jugo, s datumima relativnim prema danu pokretanja: nadolazeće s uslugama i bez, rubni slučaj O-10 (novi najam dan nakon povratka), puni kapacitet, najam od 30 dana, otkazana i prošla. Na vrhu datoteke je popis provjera koje podaci omogućuju (npr. Tramontana s početkom na dan povratka → `unavailable`, Lavanda s 9 osoba → `capacity_exceeded`, privatnost u `mine`). Plovila bez rezervacija, modeli s više usluga i nedostupnosti u bliskoj budućnosti (4b) već postoje u bazi. Nakon ponovnog pokretanja `003` ponovno pokrenuti i `004`.
- [ ] *(Po želji)* **Ograničenje u bazi** kao sigurnosna mreža: `exclude using gist` nad `(id_brod, daterange(datum_preuzimanja, datum_povratka, '[]'))` za status „potvrdena” (traži ekstenziju `btree_gist`). Ne zamjenjuje zaključavanje plovila, jer ne pokriva nedostupnosti ni blokade.

## Backend — Nikolina Žderić

Datoteke: `backend/routers/client_reservations.py` (ruta `create_hold`), `backend/repositories/client_reservations.py`.

- [x] **`is_period_available(ship_id, start_date, end_date, conn)`**: nema preklapanja s potvrđenim rezervacijama, valjanim blokadama (mlađim od `HOLD_DURATION`) ni nedostupnostima tog plovila (`fleet.preklapa_nedostupnost`); uključivi datumi (O-10). Isti uvjeti kao u `get_boat_busy_dates` i `search_boats`.
- [x] **Provjere u ruti `create_hold`** prije poziva `insert_hold`, svaka `HTTPException(400, "<poruka>")`:
  - `start_date` ≥ sutra;
  - `start_date` ≤ danas + 12 mjeseci (366 dana, isto kao Ianov kalendar);
  - `end_date` ≥ `start_date`;
  - najviše 30 dana, datumi uključivi (O-10): `(end_date - start_date).days + 1 <= 30`;
  - klijent ima telefon (`user["telefon"]`), inače „Upišite broj telefona.”.
- [x] **`insert_hold`** („Nastavi”), sve u jednoj transakciji, svim funkcijama isti `conn`:
  1. `fleet.zakljucaj_brod(ship_id, conn)`; ako brod ne postoji (vrati `False`) → `(None, "not_found")`;
  2. plovilo neaktivno → `(None, "inactive")`;
  3. broj osoba veći od kapaciteta modela (`brod` → `model.kapacitet`) → `(None, "capacity_exceeded")`;
  4. `delete_expired_holds(conn)`;
  5. `get_valid_hold(uuid, conn)` vrati blokadu → `(None, "hold_exists")`; postojeća se nikad ne vraća kao nova;
  6. `is_period_available(...)` je `False` → `(None, "unavailable")`;
  7. upis: status `'u tijeku'`, `id_luka` = trenutna matična luka plovila, `cijena_uk` prazna. Ako upis baci `psycopg.errors.UniqueViolation` (isti klijent u dvije kartice istodobno za dva različita plovila; hvata ga indeks `rezervacija_jedna_u_tijeku`) → `(None, "hold_exists")`;
  8. vratiti `(blokada, None)`, gdje je blokada u obliku `Hold` (imena kao u `get_valid_hold`; `ship_name` iz tablice `brod`).
- [ ] **Čišćenje razvojne baze** od testnih plovila i modela (SVK2, SVKO, „Test Plovilo”, „Test Plovilo 2”, „Testni Novi Model”, „novi model test”, „testni model”, ABC…). Redoslijed zbog stranih ključeva: fotografije (u bazi i u Storageu), nedostupnosti, `rezervacija_usluga`, rezervacije, plovila; zatim modeli bez plovila s `model_oprema` i `model_usluge`. Prije brisanja provjeriti s timom da nitko ne koristi neko od tih plovila.

## Backend — Antonija Gudelj

Datoteke: `backend/routers/client_reservations.py` (rute `confirm_reservation` i `abandon_hold`), `backend/repositories/client_reservations.py`.

- [x] **`calculate_price(ship_id, start_date, end_date, services, conn)`**: broj dana (povratak − preuzimanje + 1) × `cijena_dan` + zbroj cijena odabranih usluga iz `model_usluge` za model plovila (O-04). *(Radi se prvo.)*
- [x] **`confirm_hold`** („Rezerviraj”), sve u jednoj transakciji:
  1. `fleet.zakljucaj_brod(ship_id, conn)`; ako brod ne postoji → `(None, "not_found")`;
  2. potražiti rezervaciju `reservation_id` **ovog** klijenta (`uuid`). Ako je nema (ili je tuđa; to se ne smije otkriti), utvrditi razlog iz tijela: plovilo neaktivno → `"inactive"`; `fleet.preklapa_nedostupnost(...)` → `"unavailable"`; inače → `"expired"`;
  3. status `'potvrdena'` → `(None, "already_confirmed")`;
  4. `'u tijeku'`, ali starija od `HOLD_DURATION` → obrisati je, `(None, "expired")`;
  5. usluge bez ponavljanja; svaka mora biti u `model_usluge` za model plovila, inače `(None, "invalid_service")`;
  6. `cijena_uk` iz `calculate_price`, s plovilom i datumima **iz baze**, ne iz tijela;
  7. `status = 'potvrdena'`, `cijena_uk`; upis u `rezervacija_usluga`;
  8. vratiti `(rezervacija, None)` u obliku `MyReservation` (isti upit kao `get_my_reservations`, za jednu rezervaciju).
  - Ruta nakon uspjeha zove `send_confirmation_email(rezervacija, user["email"])` (izvan transakcije) i vraća `(rezervacija, mail_sent)`. To je već u kosturu.
  - Implementacija postoji; provjera izračuna i potvrde u stvarnoj bazi ostaje Tonkov i Antonijin integracijski zadatak.
- [x] **`delete_hold`** („Odustani”), sve u jednoj transakciji:
  1. pročitati rezervaciju `reservation_id` ovog klijenta (plovilo i status); ako je nema → `None` (ruta vraća `204`);
  2. `fleet.zakljucaj_brod(id_brod, conn)`;
  3. **ponovno** pročitati status (dok se čekalo zaključavanje, „Rezerviraj” iz druge kartice mogao je potvrditi rezervaciju);
  4. `'potvrdena'` → `"already_confirmed"` (potvrđena se ne briše);
  5. `'u tijeku'` → obrisati redak (blokada nema `rezervacija_usluga`), vratiti `None`.

## Backend i devops — Tonko Buncuga

Datoteke: `backend/email_service.py`, `backend/confirmationTemplate.html`.

- [x] **Mail potvrde** (F-4.2): predložak `confirmationTemplate.html` u stilu `cancellationTemplate.html` i funkcija `send_confirmation_email(reservation, email) -> bool`, koja zamjenjuje privremenu u `email_service.py`. Prima adresu klijenta (`email`; ruta predaje `user["email"]`) i redak u obliku `MyReservation` (engleska imena: `ship_name`, `port_name`, `start_date`, `pick_up_time`, `services`, `final_price` …). Sadržaj: plovilo, matična luka, datumi s vremenima preuzimanja i povratka, broj osoba, nazivi odabranih usluga, ukupan iznos. Vraća je li pružatelj prihvatio poruku (O-15); greške ne smiju srušiti potvrdu, jer se zove nakon što je rezervacija već spremljena. **Predložak koristi i mail o izmjeni** (`send_change_email`, upravljanje rezervacijama): dio s podacima rezervacije je zajednički, a naslov i uvod se predaju („Rezervacija je potvrđena“ / „Došlo je do izmjene u Vašoj rezervaciji, ovo su novi podaci:“).
- [x] **Testovi rezervacijskih ruta i servisa:** obuhvatiti validaciju datuma/telefona, konflikt i istek, potvrdu uz neuspjeli mail, HTTP 204 i servisne greške. Stvarni SQL, izračun cijene, zaključavanje i dostavu maila provjeriti integracijskim testovima.
- [x] **Zajedničko trajanje blokade:** `HOLD_DURATION` koristi se u `client_reservations.py` i `fleet.py`; frontend računa prema `expires`.
- [ ] **Tonko — završna vrijednost F-3.2:** prije završne provjere i predaje vratiti `HOLD_DURATION` s testne 1 minute na zahtijevanih 10 minuta i ponoviti istek u pregledniku i bazi. Za kratke testove bilježiti korištenu vrijednost; ne čeka drugi kod.
- [ ] **Dva klijentska računa za testiranje:** pobrinuti se da se možeš prijaviti kao **dva različita klijenta** (npr. dva svoja Google računa). Svaki se jednom prijavi u aplikaciju, a admin mu na stranici Korisnici dodijeli ulogu `klijent`. Za provjeru admina treba i treći račun s ulogom `admin`. Testni klijenti iz `004` (K1, K2) su računi drugih članova tima, pa se njima ne možeš prijaviti. Testne rezervacije za svoje račune (nadolazeće, prošle, otkazane, s uslugama i bez) upiši sam izravno u bazu, po uzoru na `db/migrations/004_test_rezervacije_izrada.sql`: u tablici `test_klijent` zamijeni adrese svojima, a u popisu plovila i rezervacija uzmi **druga plovila** (Tramontana, Lavanda, Lastavica i Jugo već imaju rezervacije iz `004`; skripta ne provjerava preklapanja, pa bi s istim plovilima i datumima nastale dvostruke potvrđene rezervacije). Plovila bez rezervacija ima dovoljno, npr. ona koja u pretrazi nemaju zauzetih dana. Zatim pokreni skriptu u Supabase SQL Editoru. Skripta briše samo rezervacije tih klijenata na navedenim plovilima, pa ne dira tuđe podatke. `004` u repozitoriju ne mijenjaj; osobnu kopiju drži odvojeno od timske migracije `005` koju za admin rezervacije i raspored priprema Ana Uzelac; ne prepisivati njezine podatke.
- [ ] **Test NF-T-02** (NF-01): kratka skripta koja istodobno šalje dva `POST /api/reservations/proceed` za isto plovilo i isti termin s tvoja dva klijentska računa (token svakog računa uzeti iz preglednika nakon prijave); smije uspjeti točno jedan, drugi dobiva `409` s `{"detail": "unavailable"}`. Rezultat upisati za poglavlje 5. Nikolinina ruta je gotova: čeka se Tonkova priprema dvaju prijavljivih računa, tokena i slobodnog termina, ne nova implementacija.
- [ ] **Ručna provjera cijele aplikacije:** klijentska izrada i Moje rezervacije implementirane su i mogu se provjeravati sada uz stvarne račune/podatke (ponoviti nakon admin rezervacija i rasporeda). Testove ruta i servisa iz [`TODO.md`](./TODO.md) dopuniti provjerom stvarnog toka i NF-T-02. Za svaki scenarij zapisati korake, očekivani i stvarni rezultat (to ide u `docs/5-Ispitivanje.md`). Podaci: testne migracije `002`, `003` i `004`; računi: tvoja dva klijentska računa i admin. Prije početka provjeriti da računi imaju te uloge.
  - **Uloge i pristup:** neprijavljen korisnik, klijent i admin otvaraju svaku stranicu iz izbornika; stranice tuđe uloge nisu dostupne (preusmjeravanje ili `403`).
  - **Pretraga i pregled plovila** (UC-007): filtri i datumi, deaktivirano plovilo se ne prikazuje, plovilo nedostupno u odabranom razdoblju se ne prikazuje, karta luka.
  - **Upravljanje flotom** (UC-005, UC-008): dodavanje i uređivanje plovila, fotografije i naslovna fotografija, nedostupnost koja pogađa rezervacije (otkazivanje, mail o otkazu, ponovno slanje), deaktivacija plovila.
  - **Korisnici i profil** (UC-011): promjena uloge; admin ne može promijeniti svoju ulogu; uređivanje imena, prezimena i telefona u profilu.
  - **Izrada rezervacije** (UC-001): glavni tok od odabira termina do maila potvrde; prijenos datuma iz pretrage; klijent bez telefona; granice datuma (sutra, 30 dana, 12 mjeseci); 2a previše osoba (Lavanda, 9 osoba); 2b zauzet termin i O-10 (Tramontana: K1 vraća plovilo, a K2 ga preuzima dan poslije, što pokazuje da je novi najam dopušten od dana nakon povratka; početak na dan povratka K2 → odbijeno, dan poslije → dopušteno); „Odustani”; 4a istek blokade (pričekati trenutačni `HOLD_DURATION`; sada 1 minutu, a završnu provjeru F-3.2 ponoviti s 10 minuta); 4b admin za vrijeme blokade doda nedostupnost; osvježavanje stranice za vrijeme blokade; dvije kartice (`hold_exists`, `already_confirmed`); nastavak preko Mojih rezervacija; prognoza (termin unutar i izvan 14 dana, servis blokiran u alatima preglednika).
  - **Moje rezervacije** (F-4.1): blokada na vrhu s „Nastavi rezervaciju” i „Odustani”; nadolazeće, prošle i otkazane; jedan klijent ne vidi rezervacije drugoga; prazno stanje.
  - **Pronađene greške** upisati u TODO osobe čiji je dio, s koracima za ponavljanje.
- [x] **Početna dokumentacija ispitivanja:** `docs/5-Ispitivanje.md` i poveznice na dosadašnje provjere u tablici sljedivosti u `docs/2-Analiza-zahtjeva.md` već postoje.
- [ ] **Dopuniti dokumentaciju za rezervacije:** stvarni rezultat NF-T-02, ručni scenariji izrade i Mojih rezervacija, poznati nedostaci te odgovarajuće stavke sljedivosti. ST-05 i NF-T-02 još su zabilježeni kao nepokrenuti. Upisivati samo testove koji su stvarno provedeni.

## Frontend — Luka Martinić

**Nove datoteke:**

- [x] `services/reservationServices.js`: svih pet ruta iz tablice, sa zaglavljem `Authorization: Bearer` (kao `adminFleetServices.js`); greška nosi `status` i `data`, da stranica može čitati kod iz `data.detail`. `DELETE` vraća `204` bez tijela (ne pozivati `response.json()`). *(Radi se prvo; koristi ga i Ana B.)*
- [x] `pages/RezervacijaPage.jsx` na `/rezervacija/:id` (zamjenjuje privremenu `RezervacijaStranica` iz `privremeno/Stranice.jsx`), u `App.jsx` unutar `<ProtectedRoute allowedRoles={["klijent"]} …>`. Stranica je niz stanja:
  - **otvaranje:** `GET current`. Ako je odgovor `null` → odabir. Ako blokada postoji i stranica je otvorena **za nastavak** (adresa nosi oznaku, npr. `?nastavak=1`; postavlja je gumb „Nastavi rezervaciju” u Mojim rezervacijama, a stranica je doda u adresu i nakon „Nastavi”, da preživi osvježavanje) → stanje blokade. Inače (došlo se preko „Rezerviraj”, bilo koje plovilo) → Anina `BlokadaUTijeku` sa `samoPoruka` i bez odabira termina;
  - **odabir:** podaci plovila, Ianova `OdabirTermina` i ispod nje Ianova `Prognoza` (datumi koje stranica čuva u svom stanju: `useState` za početak i kraj, a njihove funkcije za postavljanje predaje `OdabirTermina` kao `setStartDate` i `setEndDate`; dok nisu odabrana oba datuma, oba su `null`); „Nastavi” → `await validate()` (funkcija iz `setValidateForm`); ako vrati `false`, ništa (greške su već ispod polja), inače `POST /api/reservations/proceed` s `{ship_id, start_date, end_date, num_of_people}` iz vraćenog `{od, do, brojOsoba}`; odgovor (`201`) je blokada u istom obliku kao `GET current`;
  - **blokada:** sažetak termina na vrhu (plovilo, luka, datumi, broj osoba; zaključano, bez kalendara), Ianova `OdbrojavanjeBlokade` (`istjeceU` = `expires`), Ianova `Prognoza` (datumi iz blokade: `start_date`, `end_date`), Anina `OdabirUsluga`, „Odustani” → `DELETE /api/reservations/{reservation_id}`, „Rezerviraj” → `POST /api/reservations/confirm` s `{reservation_id, ship_id, start_date, end_date, services: [id, …]}`;
  - **uspjeh:** odgovor je `[rezervacija, mail_sent]`; poruka, napomena ako je `mail_sent` `false`, poveznica na Moje rezervacije; obrisati odabir usluga iz `sessionStorage`;
  - **poruke** po kodu iz `data.detail`: `not_found` („Plovilo ne postoji.”), `capacity_exceeded` (2a), `unavailable` (2b, 4b), `inactive` (4b), `expired` (4a), `hold_exists`, `invalid_service`, a za `400` s porukom prikazati sam tekst. Nakon `unavailable`, `inactive` i `expired` povratak na odabir. Za `already_confirmed` poruka „Ova rezervacija je već potvrđena.” i preusmjeravanje na Moje rezervacije.
- [x] Izgled kao javne stranice (`PublicHeader`, `index.css`), ruta izvan `Layout`-a, kao `/plovila`.

## Frontend — Ana Bartulović

**Nove datoteke:**

- [x] `components/OdabirUsluga.jsx` (sučelje u tablici iznad): kvačice s nazivom i cijenom, čuvanje u `sessionStorage`, sažetak (najam: N dana × cijena; usluge; ukupno).
- [x] `components/BlokadaUTijeku.jsx`: plovilo (`ship_name`), termin, broj osoba i preostalo vrijeme (iz `expires`). U Mojim rezervacijama gumbi „Nastavi rezervaciju” (vodi na `/rezervacija/<ship_id>?nastavak=1`) i „Odustani” (`DELETE /api/reservations/{reservation_id}`, uz potvrdu; `204` znači da blokade više nema, `already_confirmed` da je u međuvremenu potvrđena). Na stranici rezervacije (`samoPoruka`) samo poruka „Dovršite je ili odustanite od nje u Mojim rezervacijama.” s poveznicom.
- [x] `pages/MojeRezervacije.jsx` na `/my-reservations` (link u NavBaru već postoji), u `App.jsx` unutar `<ProtectedRoute allowedRoles={["klijent"]} …>`. Podaci iz `GET /api/reservations/mine` (lista `MyReservation`):
  - valjana blokada (status `u tijeku`) na vrhu, kao `BlokadaUTijeku` s „Nastavi rezervaciju” i „Odustani”;
  - skupine **nadolazeće** (`potvrdena`, `end_date` ≥ danas), **prošle** i **otkazane** (`otkazana`);
  - kartica: plovilo (`ship_name` je poveznica na `/plovila/<ship_id>`), luka (`port_name`), datumi s vremenima (`pick_up_time`, `drop_off_time`), broj osoba, nazivi usluga (`services`), ukupan iznos (`final_price`), status;
  - prazno stanje (`[]`) s poveznicom na pretragu.
  - Koristi se stvarni `getMyReservations()` / `GET /api/reservations/mine`; nema lažnih podataka.

## Frontend — Ian Vrbaslija

**Nove datoteke:**

- [x] `components/OdabirTermina.jsx` (sučelje u tablici iznad): kalendar za raspon datuma (`react-date-range`) sa zauzetim danima iz `GET /api/boats/{id}/busy`; pravila: od sutra, najviše 12 mjeseci unaprijed, najviše 30 dana, raspon ne smije prijeći zauzet dan. Polje za broj osoba (1 do kapaciteta). Ako prijavljeni klijent nema telefon, polje za telefon koje se sprema preko `PATCH /api/users/{uuid}`.
- [x] `components/OdbrojavanjeBlokade.jsx`: preostalo vrijeme (mm:ss) iz `istjeceU` (`expires` iz blokade), gumb „Odustani”; kad vrijeme istekne, javlja `onIsteklo()`.
- [x] `OdabirTermina`: props `setStartDate` i `setEndDate` fje za ažuriranje datuma koji se koriste za prognozu. Stranica datume inače dobiva tek pozivom `validate` pri „Nastavi”, a `validate` prikazuje greške i sprema telefon, pa se ne smije zvati pri svakoj promjeni; prognoza zato nema odakle dobiti datume. Komponenta poziva `setStartDate` i `setEndDate` kad god se odabir promijeni (npr. `useEffect` ovisan o `dateFrom`, `dateTo`), uključujući početne datume iz adrese. `do` je `null` dok raspon nije dovršen: `react-date-range` nakon prvog klika postavi početak i kraj na isti dan, pa komponenta mora znati je li korisnik kliknuo i drugi put. Ostatak sučelja (`setValidateForm`, `onError`) ostaje isti.
- [x] **Osnovna prognoza:** `components/Prognoza.jsx` je uključena u odabir i blokadu, ima `AbortController`, granicu 14 dana i poruku pri grešci. Dogovoreni prikaz i scenariji su ispod; učitavanje bez starih podataka još nije dovršeno (zasebna otvorena stavka).
  - samo jedan datum → poruka, bez poziva; oba datuma → poziv `https://api.open-meteo.com/v1/forecast` s `latitude`, `longitude`, `daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max`, `timezone=Europe/Zagreb`, `start_date`, `end_date` (kraj odrezan na zadnji dostupni dan; termin izvan 14 dana → bez poziva, samo napomena);
  - poziv u `useEffect` ovisnom o `lat`, `lng`, `startDate`, `endDate`; u čišćenju prekinuti prethodni zahtjev (`AbortController`), da se uvijek prikaže najnoviji;
  - `weather_code` (WMO kod) pretvoriti u ikonu i opis (npr. vedro, djelomično oblačno, kiša, grmljavina);
  - implementirana su poruka za nepotpuni/udaljeni termin, prikaz po danu i greška; pri novom pozivu još nema posebnog stanja učitavanja ni čišćenja prethodne prognoze.
  - ručni test: termin unutar 14 dana, djelomično i potpuno izvan; brza promjena datuma; servis nedostupan (u alatima preglednika blokirati zahtjeve prema `api.open-meteo.com`); otvaranje preko „Nastavi rezervaciju”.

**Prerađuje:**

- [x] Prijenos datuma i broja osoba iz pretrage: `ShipCard` i poveznica na `/plovila/<id>` nose `date_from`, `date_to` i `num_of_people`; `ShipDetailsPage` ih prosljeđuje gumbu „Rezerviraj” (`/rezervacija/<id>?date_from=…`).

## Podjela preostalog posla

| Tko | Napravljeno | Još ostaje / ovisnost |
| :--- | :--- | :--- |
| Ana Uzelac | Klijentske rute/kostur, `current`, `mine`, brisanje blokada i migracija `004`. | Opcionalno ograničenje baze; podaci `005` su u admin TODO-u. |
| Nikolina Žderić | Dostupnost i `proceed`. | Čišćenje razvojne baze uz dogovor s timom; admin proširenja su u zasebnom TODO-u. |
| Antonija Gudelj | Cijena, potvrda i odustajanje. | Integracijski test sa stvarnom bazom; ostali više ne čekaju ove funkcije. |
| Luka Martinić | Servisi i stranica rezervacije sa stvarnim komponentama. | Ručna provjera svojeg toka; nema blokade na Ani B. |
| Ana Bartulović | Usluge, blokada i Moje rezervacije. | Ukloniti neupotrijebljeni `privremeno/Stranice.jsx`; admin proširenje usluga zaseban je otvoreni zadatak. |
| Tonko Buncuga | Mail potvrde, trajanje iz konfiguracije, popravci datuma/odbrojavanja i lokalni testovi. | Računi/podaci, NF-T-02, testna baza, stvarni klijentski tok i dokumentacija; prije provjere F-3.2 vratiti 10 minuta. |

Spajanje klijentskog toka je napravljeno (`RezervacijaPage` koristi stvarne komponente, a potvrda poziva mail nakon transakcije). **Za klijentsko testiranje ne čeka se nova implementacija.** Završna regresija admin rezervacija i rasporeda čeka nositelje iz [njihova TODO-a](./TODO_upravljanje_rezervacijama_preuzimanja.md).
