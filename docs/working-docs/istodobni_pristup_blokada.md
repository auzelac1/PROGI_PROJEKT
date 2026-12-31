# Istodobni pristup pri izradi rezervacije (NF-01)

## Problem

Izrada rezervacije sastoji se od dva dijela: odabira plovila, termina i broja osoba, nakon čega se klikne "Nastavi"."Nastavi" radi provjeru je li termin slobodan i upis blokade. Nakon "Nastavi" osoba ima jednu minutu rezervaciju u tijeku u bazi (blokada termina), tijekom čega ima vremena odabrati željene dodatne usluge. Nakon "Potvrdi", pod uvjetom da je sve uredu (u međuvremenu nije došlo do deaktivacije ili evidentiranja nedostupnosti plovila), osobi se mijenja status rezervacije iz "U tijeku" u "Potvrđena". Problem je ako dvije osobe istovremeno kliknu "Nastavi".

## Odluka

Odlučili smo riješiti problem istodobnog pristupa logikom mutexa - osoba čiji zahtjev za izradom rezervacije u tijeku (blokade) stigne prvi na bazu zaključava plovilo (sql naredba "select 1... for update") zbog koje onda Postgres dodaje tom plovilu u tablici plovila svoj atribut (to nije atribut tablice koji je nama vidljiv) "zaključan". Kad se plovilo ispravno zaključa, osoba provjerava je li plovilo dostupno u zadanom terminu (provjerava postojeće rezervacije koje se preklapaju te razdoblja nedostupnosti plovila). Ako je sve ok, izrađuje rezervaciju sa statusom "u tijeku". Po izradi rezervacija, plovilo se otključava automatski na kraju transakcije (uspjeh/odbijeno/greška) (slična ideja kao kritični odsječak i otključavanje resursa). Zatim osoba koja je isto htjela napraviti rezervaciju za isto plovilo zaključa plovilo (kao da uđe u K.O.) i ide napraviti rezervaciju - ako za željeni termin i plovilo postoji preklapanje među POTVRĐENIM/U TIJEKU rezervacijama, zahtjev se odbija. Važno: ako osoba A pokušava rezervirati brod 1 za 10. mjesec, a osoba B brod 1 za 8. mjesec, osoba B mora čekati otključavanje plovila, bez obzira na to što im se datumi ne preklapaju.

## Zašto baš ovo

Odlučili smo ovako jer istodobnih zahtjeva neće biti puno, pouzdano je, jednostavno i čekanje traje svega par milisekundi. Naravno, osobi B će izrada blokade proći jer se ne poklapa s datumima od A.
