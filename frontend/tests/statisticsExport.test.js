import assert from 'node:assert/strict';
import { test } from 'node:test';
import ExcelJS from 'exceljs';
import {
    STATISTICS_TABLES, createStatisticsExport, downloadStatisticsFile
} from '../src/utils/statisticsExport.js';

const data = {
    summary: { reservations: 2, revenue: '14200.50', avg_occupancy: 0.125, cancelled: 1 },
    months: [
        { month: '2026-07-01', reservations: 2, revenue: '14200.50', cancelled: 1 },
        { month: '2026-08-01', reservations: 0, revenue: '0.00', cancelled: 0 }
    ],
    fleet_occupancy: [
        { boat_id: 1, boat_name: 'Čiovo; "Šime"\nŽuti', active: true, port_name: 'Šibenik',
            rented_days: 5, days_available: 40, occupancy: 0.125, revenue: '14200.50' },
        { boat_id: 2, boat_name: 'Bura', active: false, port_name: 'Zadar',
            rented_days: 0, days_available: 0, occupancy: null, revenue: '0.00' }
    ],
    cat_stat: [{ category_name: 'jedrilica', reservations: 2, rented_days: 5, revenue: '14200.50' }],
    services_stat: [
        { service_id: 1, service_name: 'Čišćenje', reservations: 1, reservation_share: 0.5 },
        { service_id: 2, service_name: 'Wi-Fi', reservations: 0, reservation_share: null }
    ]
};
const base = {
    data, dateFrom: '2026-01-01', dateTo: '2026-12-31',
    tables: STATISTICS_TABLES.map((table) => table.id)
};

test('XLSX ima pet listova, numeričke iznose/postotke, prazne ćelije i mjesečni zbroj', async () => {
    const original = structuredClone(data);
    const file = await createStatisticsExport({ ...base, format: 'xlsx' });
    assert.equal(file.filename, 'statistika_2026-01_2026-12.xlsx');
    assert.equal(file.blob.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await file.blob.arrayBuffer());
    assert.deepEqual(workbook.worksheets.map((sheet) => sheet.name), STATISTICS_TABLES.map((t) => t.label));
    const summary = workbook.getWorksheet('Sažetak');
    assert.equal(summary.getCell('B2').type, ExcelJS.ValueType.Number);
    assert.equal(summary.getCell('B2').value, 14200.5);
    assert.equal(summary.getCell('C2').value, 12.5);
    assert.equal(summary.getCell('C2').numFmt, '0.00');
    const months = workbook.getWorksheet('Po mjesecima');
    assert.equal(months.getCell('A2').value, 'srpanj 2026.');
    assert.equal(months.getCell('A4').value, 'Ukupno');
    assert.equal(months.getCell('D4').value, 14200.5);
    assert.equal(months.getCell('D3').value, 0);
    const boats = workbook.getWorksheet('Zauzetost po plovilima');
    assert.equal(boats.getCell('A2').value, data.fleet_occupancy[0].boat_name);
    assert.equal(boats.getCell('B3').value, 'Deaktivirano');
    assert.equal(boats.getCell('F3').value, null);
    assert.equal(workbook.getWorksheet('Usluge').getCell('C2').value, 50);
    assert.equal(workbook.getWorksheet('Usluge').getCell('C3').value, null);
    assert.deepEqual(data, original);
});

test('CSV ima BOM, hrvatske znakove, decimalni zarez, navodnike i razmake između tablica', async () => {
    const csvData = structuredClone(data);
    csvData.summary.avg_occupancy = 10 / 29;
    csvData.fleet_occupancy[0].occupancy = 2 / 3;
    const file = await createStatisticsExport({ ...base, data: csvData, format: 'csv' });
    assert.equal(file.filename, 'statistika_2026-01_2026-12.csv');
    assert.equal(file.blob.type, 'text/csv;charset=utf-8');
    const bytes = new Uint8Array(await file.blob.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
    const csv = await file.blob.text();
    assert.ok(csv.includes('2;14200,5;34,48;1'));
    assert.ok(csv.includes(';5;40;66,67;14200,5'));
    assert.ok(csv.includes('"Čišćenje";1;50,00'));
    assert.ok(csv.includes('"srpanj 2026.";2;1;14200,5'));
    assert.ok(csv.includes('"Čiovo; ""Šime""\nŽuti"'));
    assert.ok(csv.includes('"Bura";"Deaktivirano";"Zadar";0;0;;0'));
    assert.ok(csv.includes('\r\n\r\n"Po mjesecima"\r\n'));
    assert.ok(csv.includes('"Wi-Fi";0;\r\n'));
    assert.ok(!csv.includes('null'));
});

test('izvoz sadrži samo odabrane tablice, u redoslijedu stranice', async () => {
    const selection = { ...base, tables: ['services_stat', 'summary'] };
    const csv = await (await createStatisticsExport({ ...selection, format: 'csv' })).blob.text();
    assert.ok(csv.indexOf('Sažetak') < csv.indexOf('Usluge'));
    assert.ok(!csv.includes('Po mjesecima'));
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await (await createStatisticsExport({ ...selection, format: 'xlsx' })).blob.arrayBuffer());
    assert.deepEqual(workbook.worksheets.map((s) => s.name), ['Sažetak', 'Usluge']);
});

test('nulti rezultati i prazne tablice mogu se izvesti u oba formata', async () => {
    const empty = { ...base, data: {
        summary: { reservations: 0, revenue: '0', avg_occupancy: null, cancelled: 0 },
        months: [], fleet_occupancy: [], cat_stat: [], services_stat: []
    } };
    const csv = await (await createStatisticsExport({ ...empty, format: 'csv' })).blob.text();
    assert.ok(csv.includes('0;0;;0'));
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await (await createStatisticsExport({ ...empty, format: 'xlsx' })).blob.arrayBuffer());
    assert.equal(workbook.getWorksheet('Sažetak').getCell('C2').value, null);
    assert.equal(workbook.getWorksheet('Usluge').rowCount, 1);
});

test('bez tablice ili formata javlja što nedostaje; neispravni podaci odbijaju izvoz', async () => {
    await assert.rejects(createStatisticsExport({ ...base, tables: [], format: 'csv' }), /barem jednu tablicu/);
    await assert.rejects(createStatisticsExport({ ...base, format: '' }), /Odaberite format/);
    await assert.rejects(createStatisticsExport({ ...base, format: 'pdf' }), {message: 'Krivi format / ne postoji implementacija za tog'});
    await assert.rejects(createStatisticsExport({ ...base, tables: ['unknown'], format: 'csv' }), /Nepoznata tablica/);
    await assert.rejects(createStatisticsExport({ ...base, data: null, format: 'csv' }), /Najprije prikažite/);
    await assert.rejects(createStatisticsExport({ ...base, dateTo: undefined, format: 'csv' }), /razdoblje/);
    const invalid = structuredClone(data);
    invalid.summary.revenue = 'not-a-number';
    await assert.rejects(createStatisticsExport({ ...base, data: invalid, format: 'xlsx' }), /neispravan broj/);
});

test('preuzimanje koristi Blob URL i oslobađa ga nakon pokretanja', (t) => {
    const blob = new Blob(['test']);
    const createUrl = t.mock.method(URL, 'createObjectURL', () => 'blob:test-statistics');
    const revokeUrl = t.mock.method(URL, 'revokeObjectURL', () => {});
    const timeout = t.mock.method(globalThis, 'setTimeout', () => 1);
    const actions = [];
    const link = { click: () => actions.push('click'), remove: () => actions.push('remove') };
    const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { configurable: true, value: {
        createElement: (tag) => { assert.equal(tag, 'a'); return link; },
        body: { appendChild: (element) => { assert.equal(element, link); actions.push('append'); } }
    } });
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'document', original);
        else delete globalThis.document;
    });
    downloadStatisticsFile({ blob, filename: 'statistika.csv' });
    assert.equal(createUrl.mock.calls[0].arguments[0], blob);
    assert.equal(link.href, 'blob:test-statistics');
    assert.equal(link.download, 'statistika.csv');
    assert.deepEqual(actions, ['append', 'click', 'remove']);
    assert.equal(revokeUrl.mock.callCount(), 0);
    timeout.mock.calls[0].arguments[0]();
    assert.equal(revokeUrl.mock.calls[0].arguments[0], 'blob:test-statistics');
});
