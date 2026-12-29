export const STATISTICS_TABLES = [
    { id: 'summary', label: 'Sažetak' },
    { id: 'months', label: 'Po mjesecima' },
    { id: 'fleet_occupancy', label: 'Zauzetost po plovilima' },
    { id: 'cat_stat', label: 'Kategorije' },
    { id: 'services_stat', label: 'Usluge' }
];

const oblikMjeseca = new Intl.DateTimeFormat('hr-HR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
});

function pretvoriUBroj(value, multiplier = 1) {
    // prazna vrijednost ostaje prazna celija, a ne nula

    if (value === null || value === undefined) {
        return null;
    } 

    // prihod s API-ja moze doci kao tekst. Excel treba dobiti pravi broj
    // za postotke koristimo mnozitelj 100: npr. udio 0.25 postaje 25
    const broj = Number(value) * multiplier;
    if (value === '' || !Number.isFinite(broj)) { 
        throw new Error('Statistika sadrži neispravan broj.');
    }

    return broj; 
}

// svaku vrstu statistike slozimo u isti oblik: zaglavlja i redove celija
// stupciSDecimalama su indeksi stupaca, od nule, za prikaz na dvije decimale u Excelu
// stupciSPostocima su indeksi stupaca koje CSV zapisuje na dvije decimale
// svaka tablica ima oba popisa; prazan popis znaci da nema takvih stupaca
function pripremiTablicu(idTablice, podaci) { 
    switch (idTablice) { 
        case 'summary': {
            const sazetak = podaci.summary;

            return { 
                zaglavlja: ['Rezervacije', 'Prihod (€)', 'Prosječna zauzetost flote (%)', 'Otkazane'],
                redovi: [[
                    pretvoriUBroj(sazetak.reservations), 
                    pretvoriUBroj(sazetak.revenue), 
                    pretvoriUBroj(sazetak.avg_occupancy, 100), 
                    pretvoriUBroj(sazetak.cancelled)
                ]],
                stupciSDecimalama: [1, 2],
                stupciSPostocima: [2]
            };
        } 

        case 'months': { 
            const redovi = [];
            let ukupnoRezervacija = 0;
            let ukupnoOtkazanih = 0;
            let ukupniPrihod = 0;

            for (const mjesec of podaci.months) {
                const rezervacije = pretvoriUBroj(mjesec.reservations);
                const otkazane = pretvoriUBroj(mjesec.cancelled);
                const prihod = pretvoriUBroj(mjesec.revenue);
                const datumMjeseca = new Date(mjesec.month + 'T00:00:00Z');

                redovi.push([
                    oblikMjeseca.format(datumMjeseca), 
                    rezervacije,  
                    otkazane, 
                    prihod
                ]);

                ukupnoRezervacija += rezervacije;
                ukupnoOtkazanih += otkazane;
                ukupniPrihod += prihod;
            } 

            // da ne bi bilo floating point errora, 0.1 + 0.2 = 0.30000000004
            ukupniPrihod = Math.round(ukupniPrihod * 100) / 100;
            redovi.push(['Ukupno', ukupnoRezervacija, ukupnoOtkazanih, ukupniPrihod]);

            return { 
                zaglavlja: ['Mjesec', 'Rezervacije', 'Otkazane', 'Prihod (€)'], 
                redovi, 
                stupciSDecimalama: [3],
                stupciSPostocima: []
            };
        }

        case 'fleet_occupancy':
            return {
                zaglavlja: ['Plovilo', 'Status', 'Luka', 'Dani najma', 'Dostupni dani', 'Zauzetost (%)', 'Prihod (€)'],
                redovi: podaci.fleet_occupancy.map((plovilo) => [
                    plovilo.boat_name, 
                    plovilo.active ? 'Aktivno' : 'Deaktivirano', 
                    plovilo.port_name, 
                    pretvoriUBroj(plovilo.rented_days), 
                    pretvoriUBroj(plovilo.days_available), 
                    pretvoriUBroj(plovilo.occupancy, 100), 
                    pretvoriUBroj(plovilo.revenue) 
                ]),
                stupciSDecimalama: [5, 6],
                stupciSPostocima: [5]
            }; 

        case 'cat_stat':
            return { 
                zaglavlja: ['Kategorija', 'Rezervacije', 'Dani najma', 'Prihod (€)'],
                redovi: podaci.cat_stat.map((kategorija) => [
                    kategorija.category_name, 
                    pretvoriUBroj(kategorija.reservations), 
                    pretvoriUBroj(kategorija.rented_days), 
                    pretvoriUBroj(kategorija.revenue) 
                ]),
                stupciSDecimalama: [3],
                stupciSPostocima: []
            };

        case 'services_stat':
            return { 
                zaglavlja: ['Usluga', 'Rezervacije', 'Udio (%)'],
                redovi: podaci.services_stat.map((usluga) => [
                    usluga.service_name, 
                    pretvoriUBroj(usluga.reservations), 
                    pretvoriUBroj(usluga.reservation_share, 100)
                ]),
                stupciSDecimalama: [2],
                stupciSPostocima: [2]
            }; 

        default:
            throw new Error('Kriva izabrana tablica statistike.');
    } 
} 

function pripremiCsvCeliju(vrijednost, jePostotak = false) {
    if (vrijednost === null || vrijednost === undefined) {
        return '';
    }

    // hrvatski Excel koristi decimalni zarez. Brojevima ne dodajemo valutu ni znak %
    if (typeof vrijednost === 'number') { 
        const tekst = jePostotak ? vrijednost.toFixed(2) : String(vrijednost);
        return tekst.replace('.', ',');
    }

    // tekst stavimo u navodnike jer moze sadrzavati ; ili prijelom retka
    // navodnik unutar teksta u CSV-u se zapisuje dvaput: " postaje ""
    const tekst = String(vrijednost).replaceAll('"', '""');
    return '"' + tekst + '"';
}

function napraviCsvDatoteku(tablice) { 
    const odjeljci = [];

    for (const tablica of tablice) { 
        const redoviTablice = [[tablica.naslov], tablica.zaglavlja, ...tablica.redovi];
        const csvRedovi = [];

        for (const red of redoviTablice) {
            const celije = red.map((vrijednost, indeks) => {
                const jePostotak = tablica.stupciSPostocima.includes(indeks);
                return pripremiCsvCeliju(vrijednost, jePostotak);
            });
            csvRedovi.push(celije.join(';'));
        }

        odjeljci.push(csvRedovi.join('\r\n'));
    }

    // prazan red odvaja tablice, BOM na pocetku pomaze Excelu prepoznati hrvatske znakove
    const csvTekst = odjeljci.join('\r\n\r\n') + '\r\n';
    return new Blob(['\uFEFF', csvTekst], { type: 'text/csv;charset=utf-8' });
}

async function napraviExcelDatoteku(tablice) {
    // library se ucita tek kada korisnik zatrazi Excel izvoz

    const { default: ExcelJS } = await import('exceljs');
    const radnaKnjiga = new ExcelJS.Workbook();

    for (const tablica of tablice) { 
        const list = radnaKnjiga.addWorksheet(tablica.naslov);

        list.columns = tablica.zaglavlja.map((naslov, indeks) => {
            const imaDecimale = tablica.stupciSDecimalama.includes(indeks);
            const sirina = Math.min(42, Math.max(18, naslov.length + 2));

            return { 
                header: naslov, 
                width: sirina, 
                style: { numFmt: imaDecimale ? '0.00' : '0' } 
            };
        });

        list.addRows(tablica.redovi);
        list.getRow(1).font = { bold: true };
        // zaglavlje ostaje vidljivo kad se korisnik pomice prema dnu lista
        list.views = [{ state: 'frozen', ySplit: 1 }];
    }


    const sadrzajDatoteke = await radnaKnjiga.xlsx.writeBuffer();
    return new Blob([sadrzajDatoteke], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
}

// prima podatke koji su vec prikazani na stranici i razdoblje kojem pripadaju
// vraca datoteku u memoriji (Blob) i ime, a preuzimanje se pokrece zasebno
export async function createStatisticsExport({ data, dateFrom, dateTo, tables, format }) {

    if (!tables?.length) { 
        throw new Error('Odaberite barem jednu tablicu za izvoz.');
    }
    if (!format) {
        throw new Error('Odaberite format izvoza.');
    }
    if (!data) { 
        throw new Error('Najprije prikažite statistiku za odabrano razdoblje.');
    }
    if (!dateFrom || !dateTo) {
        throw new Error('Nedostaje razdoblje statistike.');
    } 


    // zadrzimo redoslijed tablica sa stranice, ne redoslijed oznacavanja kvacica
    const odabraneTablice = STATISTICS_TABLES.filter((tablica) => tables.includes(tablica.id));
    const brojOdabranihTablica = new Set(tables).size;
    if (odabraneTablice.length !== brojOdabranihTablica) {
        throw new Error('Nepoznata tablica statistike.');
    }  

    const tabliceZaIzvoz = [];
    for (const odabranaTablica of odabraneTablice) {
        const tablica = pripremiTablicu(odabranaTablica.id, data); 
        tablica.naslov = odabranaTablica.label;
        tabliceZaIzvoz.push(tablica);
    }

    let blob;
    if (format === 'xlsx') {
        blob = await napraviExcelDatoteku(tabliceZaIzvoz);
    }  
    else if (format === 'csv') {
        blob = napraviCsvDatoteku(tabliceZaIzvoz);
    } 
    else {
        throw new Error('Krivi format / ne postoji implementacija za tog');
    }


    // u nazivu je dovoljan mjesec: npr. statistika_2026-01_2026-12.xlsx
    const pocetniMjesec = dateFrom.slice(0, 7);
    const zavrsniMjesec = dateTo.slice(0, 7);
    return {
        blob, 
        filename: `statistika_${pocetniMjesec}_${zavrsniMjesec}.${format}` 
    };  
}

export function downloadStatisticsFile({ blob, filename }) {
    // privremena poveznica omogucuje preuzimanje datoteke izradene u pregledniku
    const url = URL.createObjectURL(blob);
    const poveznica = document.createElement('a');

    try { 
        poveznica.href = url;
        poveznica.download = filename;
        document.body.appendChild(poveznica);
        poveznica.click();
    } finally { 
        poveznica.remove();
        // oslobodimo URL nakon sto preglednik stigne zapoceti preuzimanje, povecati ako treba
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    } 
}