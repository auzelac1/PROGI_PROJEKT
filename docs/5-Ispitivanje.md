# 5. Ispitivanje

**Cilj:** Prikazati kako tim provjerava važno ponašanje aplikacije, što je stvarno ispitano, što rezultati pokazuju i koji poznati nedostaci ostaju. Planirano ispitivanje nije dokaz uspješnog izvođenja.


## 5.1 Pristup ispitivanju

**Cilj:** Odabrati provjere koje obuhvaćaju glavne korisničke ciljeve, važne uvjete neuspjeha i projektno specifične nefunkcijske zahtjeve.

**Pristup ispitivanju:** Provjere obuhvaćaju prijavu i ovlasti, pretragu, rezervacije, responzivnost te izgradnju i statičku provjeru koda. Rezervacijski API testiran je kroz konzolu; za #92 i #93 dodatno su provjereni baza i primljeni mailovi. Automatizirani backend testovi koriste pytest; frontend se provjerava buildom, lintom i ručnim scenarijima. Rezultati i ograničenja navedeni su ispod.

Odaberite normalne slučajeve, granične vrijednosti i neuspjehe koji otkrivaju različita ponašanja. Selenium IDE može snimiti i ponovno izvesti osnovnu interakciju u pregledniku; Selenium WebDriver omogućuje zapis provjere preglednika u kodu. Selenium ili drugi prikladan alat koristite kada pomaže da sustavska provjera bude ponovljiva. Navedite alat koji tim stvarno koristi. Ispitivanje razreda ili pravila pripada razini komponente; otvaranje obrasca u pregledniku provjerava pokrenuti sustav. Tijek kontinuirane integracije (engl. *continuous integration*, CI) i njegova izvođenja navedite samo ako ga tim stvarno koristi. Kontinuirana integracija podrazumijeva da se promjene redovito integriraju u zajednički repozitorij te automatizirano izgrađuju i provjeravaju. Sama uporaba GitHub Actionsa ili drugog alata ne znači da projekt primjenjuje CI ako se takve provjere stvarno ne izvode nad promjenama.



## 5.2 Ispitni slučajevi

**Cilj:** Važne provjere učiniti ponovljivima bilježenjem scenarija, ulaza, koraka, očekivanog rezultata i rezultata izvođenja. Svakoj provjeri dodijelite stabilan ID koji se može koristiti u tablici sljedivosti zahtjeva.

| ID ispitnog slučaja | Scenarij ispitivanja | Ulazni podaci | Očekivani rezultat | Stvarni rezultat | Ishod | Koraci ispitivanja |
| --- | --- | --- | --- | --- | --- | --- |
| CT-01 | Komponenta: nevaljani datumi (F-2.1) | Početak sutra; završetak danas. | Iznimka HTTP 400 prije dohvata plovila. | Podignuta je iznimka HTTP 400; `fleet.search_boats` nije pozvan. | Prošlo | [backend/tests/test_boats_local.py](../backend/tests/test_boats_local.py), pokretanje u 5.3. |
| CT-02 | Komponenta: granica cijene (F-2.1) | `max_price=0`, zatim `max_price=-1`. | Nula se prihvaća; negativna cijena daje HTTP 400. | Nula je proslijeđena pretrazi; za -1 podignuta je iznimka HTTP 400 bez pozivanja pretrage. | Prošlo | [backend/tests/test_boats_local.py](../backend/tests/test_boats_local.py), pokretanje u 5.3. |
| ST-01 | Sustav: Google prijava (F-1.1; UC-010) | Ispitni Google račun. | Prijava uspijeva i profil prikazuje prijavljenog korisnika. | Pokrenuto, Google računi se mogu prijaviti, te se stvore u sustavu kao korisnici, ime i prezime s računa je preuzeto i registrirano točno. | Prošlo | Otvoriti prijavu; dovršiti Google prijavu; otvoriti profil. |
| ST-02 | Sustav: pretraga po luci i cijeni (F-2.1; UC-007) | ACI marina Split (`port=1`); cijena do 400 €; bez datuma i drugih filtara. | Redom po cijeni: Strijela (ID 15; 220 €), Maestral (ID 5; 300 €), Adriana (ID 1; 320 €). | Prikazana su navedena tri plovila očekivanim redoslijedom. | Prošlo | Otvoriti `/plovila?port=1&max_price=400`; provjeriti točno navedena tri plovila prema snimci baze u 5.3. |
| ST-03 | Sustav: datumi u kalendaru (F-2.1; UC-007) | Jučer; sutra; prekosutra. | Jučer nije dostupan; početak nije nakon završetka; jednodnevni raspon je dopušten. | Prošli datumi i obrnuti raspon nisu dostupni; jednodnevna pretraga je dopuštena. | Prošlo | Provjeriti jučerašnji datum; odabrati sutra kao početak; provjeriti ograničenje završetka; odabrati prekosutra kao završetak i provjeriti ograničenje početka; pretražiti s oba datuma sutra. |
| ST-04 | Sustav: nepostojeće plovilo (F-2.2; UC-007) | ID 19; u trenutku upita ne postoji u bazi. | Prikazuje se poruka da plovilo nije pronađeno. | Rezultat stranice: "Plovilo nije pronađeno Možda je uklonjeno iz ponude. Pogledajte cijeli katalog." | Prošlo | Ponovno provjeriti da ID 19 nije dodan; otvoriti `/plovila/19`; zabilježiti prikazanu poruku. |
| ST-05 | Rezervacija bez usluga (F-3.1, F-4.1, F-4.2; UC-001) | Nevera (16), 5. 3. 2027., 1 osoba, bez usluga. | Potvrda za 450 €, ponovni dohvat, prikaz i mail. | #92 potvrđena za 450 €; API, sučelje, baza i primljeni mail podudaraju se. | Prošlo | `proceed`, `confirm` s `services: []`, ponovni `mine`; provjeriti sučelje, mail i bazu. |
| ST-06 | Sustav: pristup bez prijave (F-8.1, djelomično) | `GET /api/users` bez tokena prijave. | Zahtjev je odbijen porukom `Not authenticated`. | Zahtjev poslan preko Swagger UI-ja bez tokena vratio je `{"detail":"Not authenticated"}`. | Prošlo | Bez zaglavlja `Authorization` poslati `GET https://progiprojekt.vercel.app/api/users`; provjeriti poruku odbijanja. |
| ST-07 | Sustav: ovlasti prijavljenog klijenta (F-8.1, djelomično) | Valjan token klijenta bez administratorske uloge. | `GET /api/users` vraća HTTP 403. | GET /api/me s tokenom korisnika vraća HTTP 200 i ulogu klijent, GET/api/users vraća "Korisnici: 403 {detail: 'Pristup odbijen'}". | Prošlo | Poslati zahtjev s `Authorization: Bearer <token klijenta>`; provjeriti status 403 i da popis korisnika nije vraćen. |
| ST-08 | Višednevni najam s uslugama (F-3.1, F-4.1, F-4.2; UC-001) | Nevera (16), 8.–10. 3. 2027., 1 osoba, usluge 3 i 7. | 3 × 450 € + 80 € + 70 € = 1.500 €; spremljene obje usluge i primljen mail. | #93 potvrđena za 1.500 €; ponovni dohvat, baza i mail imaju točne podatke. | Prošlo (API, SQL i mail) | Potvrditi s `services: [3, 7]`; provjeriti cijenu, ponovni dohvat, mail i bazu. Sučelje nije provjereno. |
| ST-09 | Odustajanje i istek blokade (F-3.2, F-4.1; UC-001) | Nevera (16), 15. 3. 2027., 1 osoba; blokada 1 minuta. | `hold_exists` tijekom blokade; odustajanje 204; potvrda nakon isteka `409 expired`; termin se oslobađa. | Svih 17 provjera prošlo; #94 uklonjena, #95 istekla, završni `current: null` i `busy: []`. | Prošlo (API) | Stvoriti blokadu, ponoviti `proceed`, odustati; zatim novu blokadu pustiti da istekne i pokušati potvrdu. |
| ST-10 | Granice datuma, kapacitet i zauzetost (F-3.1; UC-001) | Referentni datum 30. 12. 2026.; Nevera (16), kapacitet 8; Bonaca (17) za početak sutra. | Danas, 31 dan, +367 dana, 9 osoba i zauzet termin odbijeni; sutra, 30 dana i +366 dana dopušteni. | Svih 8 kriterija prošlo kroz dva izvođenja; blokade #96–#98 uklonjene s 204. | Prošlo (API) | Slati `proceed` za navedene granice, provjeriti status i `detail`, uspješne blokade ukloniti. Datumi u 5.3. |
| ST-11 | Bez telefona i ponovna potvrda (F-3.1; UC-001) | Potvrđena #78; slobodna Bonaca (17), 31. 12. 2026., bez telefona. | `409 already_confirmed` i `400` s porukom za unos telefona. | Oba kriterija prošla; #78 nepromijenjena, izvorni telefon vraćen, bez nove blokade. | Prošlo (API) | Ponoviti potvrdu #78; privremeno isprazniti vlastiti telefon, poslati `proceed` i vratiti telefon. |
| NF-T-01 | Responzivnost (NF-02) | Širine 375, 768 i 1440 px. | Navigacija, pretraga i filtri dostupni su bez vodoravnog prelijevanja stranice. | Pokrenuto, pregled s manjih uređaja radi. | Prošlo | Otvoriti početnu i katalog na svakoj širini; provjeriti raspored i kontrole. |
| NF-T-02 | Istodobno zauzimanje termina (NF-01; UC-001) | Dva različita klijenta, Nevera (16), 5. 3. 2027.; početni `current: null`, `busy: []`. | Jedan `proceed` daje 201, drugi `409 unavailable`. | Google klijent dobio je #91 i 201; interni klijent `409 unavailable`. | Prošlo (API blokada) | Iz dva preglednika istodobno poslati isti zahtjev i zabilježiti oba odgovora. |
| QA-01 | Izgradnja frontenda | Trenutačni izvorni kod i instalirane ovisnosti. | `npm run build` završava kodom 0. | Kod 0; izgrađen frontend; upozorenje za JS paket veći od 500 kB. | Prošlo | U folderu `frontend` pokrenuti `npm run build`. |
| QA-02 | Statička provjera koda | Trenutačni izvorni kod. | `npm run lint` završava kodom 0; upozorenja se bilježe. | Kod 0; ostaju upozorenja za neiskorištene varijable, React ključeve i učinke. | Prošlo | U folderu `frontend` pokrenuti `npm run lint`; pregledati izlaz. |



Scenarij određuje funkcionalnost koja se ispituje. Opaženi rezultat i **Prošlo**, **Nije prošlo** ili **Blokirano** unesite tek nakon izvođenja; do tada koristite **Nije pokrenuto**. Koraci ispitivanja moraju omogućiti drugom članu tima da ponovi provjeru. Izvorni kod automatiziranog ispitivanja čuvajte u Git repozitoriju projekta i iz relevantnog slučaja postavite poveznicu na njega; za ručnu provjeru ovdje dokumentirajte korake. Odaberite normalne slučajeve, smislene nevaljane ulaze ili granice, neuspjehe i relevantna svojstva kvalitete. Funkcionalnost koja nije implementirana predstavlja nedovršen opseg; provjera kako aplikacija obrađuje nevaljani ID valjano je negativno ispitivanje.



## 5.3 Provedena ispitivanja i rezultati

**Cilj:** Navesti reviziju aplikacije, okruženje i dokaze potrebne za tumačenje stvarnih rezultata u tablici ispitnih slučajeva. Dodajte kratak zapis izvođenja kada te podatke nije moguće jasno prenijeti poveznicom na kod ispitivanja ili CI izvođenje.

**Okruženje:** Rezervacijske provjere provedene su 30. 12. 2026. preko konzole objavljene aplikacije `progiprojekt.vercel.app`, s Google i internim klijentskim računom. Revizija objavljenog backenda nije zabilježena.

**NF-T-02:** Oba klijenta zabilježila su početak slanja u `20:47:44.009Z` za Neveru (16), 5. 3. 2027., jednu osobu. Rezultat je 201 (#91) i `409 unavailable`. Prvi pokušaj s dva odgovora 409 nije dokazao očekivani ishod; ponavljanje je prošlo nakon provjere slobodnog termina. #91 nije potvrđena, nego je nakon njezina isteka zasebno nastala #92.

**ST-05 i ST-08:** Za #92 (jedan dan, 450 €, bez usluga) i #93 (tri dana, 1.500 €, usluge 3 i 7) potvrđeni su ponovni dohvat, `current: null` i primljeni mailovi. SQL provjere u 20:55:52 i 21:05:26 UTC provedene su samo za čitanje. Cijene i usluge su točne; za svaki termin postoji samo jedna potvrđena rezervacija, bez aktivnih blokada testnih klijenata. Snimka sučelja dostavljena je za #92; prikaz #93 nije provjeren.

**ST-09:** Na Neveri za 15. 3. 2027. #94 uklonjena je praznim odgovorom 204, a #95 nakon isteka više nije dohvatljiva kao aktivna blokada; potvrda vraća `409 expired`. Svih 17 provjera prošlo. Testirano trajanje od jedne minute postalo je konačna odluka F-3.2 dana 31. 12. 2026. SQL i sučelje nisu zasebno provjereni za ovaj slučaj.

**ST-10:** Za Neveru su 30. 12. 2026. prošli odbijanje početka danas, prihvat 1.–30. 1. 2027. (30 dana), odbijanje 31. 12. 2026.–30. 1. 2027. (31 dan), prihvat početka 31. 12. 2027. (+366 dana), odbijanje 1. 1. 2028. (+367 dana), odbijanje 9 osoba pri kapacitetu 8 i zauzetog 31. 12. 2026. Prihvat početka sutra prvotno je bio blokiran zauzetošću Nevere, a potom prošao na slobodnoj Bonaci za 31. 12. 2026. Sve tri nastale blokade (#96–#98) uklonjene su, završni `current` je `null`. Granica +366 dana odgovara implementaciji, a ne nužno dvanaest kalendarskih mjeseci.

**ST-11:** Ponovna potvrda #78 (Odyssey) vratila je `409 already_confirmed` bez promjene provjeravanih podataka. Nakon pražnjenja telefona pokušaj za slobodnu Bonacu, 31. 12. 2026., vratio je `400` i „Upišite broj telefona.”. Izvorni telefon vraćen je i provjeren; završni `current` je `null`.

**Lokalne provjere 31. 12. 2026.:** `python -m pytest -q` — 51 prošao. QA-01 i QA-02 prolaze: `npm run build` i `npm run lint` završavaju kodom 0, uz upozorenja o veličini paketa i postojećim React pravilima. Automatizirani frontend testovi uklonjeni su odlukom korisnika; raniji rezultati tih testova nisu dio trenutačnog testnog skupa. Istek prijave kroz preglednik ostaje za ručnu provjeru. Frontend build/lint posao dodan je lokalno u postojeći workflow; izvođenje na GitHubu još nije potvrđeno. [Workflow](../.github/workflows/tests.yml).

**Referentni podaci baze za ranije testove (ne predstavljaju stanje pri novom rezervacijskom testu):** Dohvaćeni su 19. 11. 2026 iz baze konfigurirane za backend. Baza sadrži 18 plovila (17 aktivnih), 5 luka, 0 rezervacija i 3 razdoblja nedostupnosti.

Za ST-02 SQL upit vraća ID-ove **15, 5 i 1**, tim redom:

```sql
SELECT b.id_brod, b.naziv, b.cijena_dan
FROM brod b
WHERE b.aktivan AND b.id_luka = 1 AND b.cijena_dan <= 400
ORDER BY b.cijena_dan, b.id_brod;
```

Potvrđeno je da ID 19 ne postoji. Treba ponovno provjeriti kada se naprave rezervacije.

Stupci **Stvarni rezultat** i **Ishod** iznad mjerodavni su rezultati za pojedinačni slučaj. Nemojte kopirati sve rezultate u drugu obaveznu tablicu. Neuspješna i blokirana izvođenja zabilježite iskreno; pri ponovnom izvođenju zadržite relevantnu povijest umjesto prikazivanja starog uspješnog rezultata kao trenutačnog.


## 5.4 Poznati nedostaci i ograničenja ispitivanja

**Cilj:** Omogućiti čitatelju da vidi nedostatke koji utječu na uporabu trenutačne aplikacije i važno ponašanje koje tim nije mogao provjeriti.

| Problem ili ograničenje | Korisniku vidljiv učinak ili neprovjereno ponašanje | Dokaz ili poveznica na zadatak |
| --- | --- | --- |
| NF-T-02 i naknadna potvrda izvedeni su u odvojenim koracima. | Konkurentni pokušaj stvorio je blokadu #91 (201 + 409 unavailable); nakon njezina isteka potvrđena je nova rezervacija #92. SQL potvrđuje jednu potvrđenu rezervaciju za testni termin, ali #91 nije potvrđena u istom izvođenju. | NF-T-02 i ST-05, zapis u 5.3. |
| Statička provjera i izgradnja prijavljuju upozorenja. | Posljedice upozorenja na vidljivo ponašanje i brzinu učitavanja nisu posebno ispitane. | QA-01 i QA-02. |


Detaljnu reprodukciju nedostatka i napredak čuvajte u alatu za praćenje zadataka, uz kratku poveznicu ovdje za nedostatke koji bitno utječu na aplikaciju ili demonstraciju. Ako je obavezna funkcionalnost nedovršena, jasno to navedite u završnim rezultatima; nemojte je nazivati poznatim nedostatkom niti uspješnim ispitivanjem. Iskreno zabilježite i nedostajuću mogućnost ispitivanja, primjerice vanjskog pružatelja koji tijekom izvođenja nije bio dostupan. Ovaj odjeljak ne zahtijeva drugi potpuni dnevnik problema.


**Završna provjera:** ID-ovi ispitivanja i očekivani ishodi odgovaraju primjenjivim zahtjevima i obrascima uporabe. Izvedeni rezultati upućuju na stvarnu reviziju aplikacije i pregledljivo izvođenje ili ponovljivo opažanje. Važni neuspjesi i otvoreni nedostaci ostaju vidljivi, dok završni opis isporučenih funkcionalnosti odražava ono što podržavaju ispitivanja i pokrenuta aplikacija.
