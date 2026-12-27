# Lokalni backend testovi

Ovi testovi služe za provjeru očuvanja funkcionalnosti aplikacije pri izmjeni koda/dodavnje novog.
Za detaljan prikaz svih backend testova dvokliknuti `testiraj.bat`
u korijenu projekta. Prozor ostaje otvoren do pritiska tipke. Backend koristi
`-vv -s --tb=long -rA`: svaki test ima naziv i rezultat, ispis se prikazuje
odmah, a padovi imaju detaljan opis.

Za pokretanje samo backenda s istim detaljima (powershell) :

```powershell
.\backend\.venv\Scripts\python.exe -m pytest -vv -s --tb=long -rA
```

Iz korijena projekta, s vec pripremljenim virtualnim okruzenjem:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest -q
```

Za novo okruzenje prvo instalirati `backend/requirements-test.txt`.

Zadrzani dodani testovi (broje se i parametrizirane varijante):

- `test_client_reservations.py` (9): odbijanje pocetka danas, obrnutih datuma i
  trajanja od 31 dana; prihvat najma od tocno 30 dana; obavezni telefon;
  zauzeti termin; potvrda uz neuspjelu e-postu; odbijanje istekle blokade bez
  e-poste; odustajanje s praznim odgovorom HTTP 204.
- `test_admin_reservations.py` (2): bez izmjene nema e-poste; otkaz rezervacije
  salje obavijest s odgovarajucim podacima.
- `test_schedule.py` (1): odbijanje rasporeda duljeg od 31 ukljucivog dana.
- `test_access.py` (1): klijent nema pristup administratorskim rezervacijama.
- `test_users.py` (2 dodana): klijent ne mijenja tudi profil i ne moze sebi
  dodijeliti administratorsku ulogu pri izmjeni vlastitog profila.

TestClient izvrsava stvarne FastAPI rute, validaciju i provjere uloga.
Za prijavljene scenarije zamjenjuje se dohvat identiteta, a ne provjera uloge.
Repozitoriji i slanje e-poste zamijenjeni su kontroliranim odgovorima; pokusaj
stvarne veze s bazom ili SMTP posluziteljem prekida test. Datumi u rutama
pretrage, klijentskih rezervacija i rasporeda fiksirani su na 1. lipnja 2030.

Rezultat ponovno potvrđen, uz lokalne testove: **51 passed**.
