import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getStatistics } from '../src/services/statisticsServices.js';

function storage(t) {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { getItem: (key) => key === 'jwt_token' ? 'test-voditelj-token' : null }
    });
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'localStorage', original);
        else delete globalThis.localStorage;
    });
}

test('šalje oba datuma i Bearer token te vraća odgovor bez promjena', async (t) => {
    storage(t);
    const data = { summary: { revenue: '14200.50' }, months: [] };
    const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(data));
    assert.deepEqual(await getStatistics('2026-01-01', '2026-12-31'), data);
    const [url, options] = fetch.mock.calls[0].arguments;
    assert.equal(url, '/api/statistics?date_from=2026-01-01&date_to=2026-12-31');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Authorization, 'Bearer test-voditelj-token');
});

for (const status of [400, 401, 403, 422, 500]) {
    test(`HTTP ${status} zadržava status i tijelo greške`, async (t) => {
        storage(t);
        const detail = status === 422 ? [{ msg: 'Obavezno polje.' }] : 'Poruka poslužitelja.';
        const data = { detail };
        t.mock.method(globalThis, 'fetch', async () => Response.json(data, { status }));
        await assert.rejects(getStatistics('2026-01-01', '2026-12-31'), (error) => {
            assert.equal(error.status, status);
            assert.deepEqual(error.data, data);
            assert.equal(error.message, typeof detail === 'string'
                ? detail : 'Trenutno ne možemo dohvatiti statistiku.');
            return true;
        });
    });
}

test('odgovor bez JSON-a ne skriva HTTP grešku', async (t) => {
    storage(t);
    t.mock.method(globalThis, 'fetch', async () => new Response('Internal Server Error', { status: 500 }));
    await assert.rejects(getStatistics('2026-01-01', '2026-12-31'), (error) => {
        assert.equal(error.status, 500);
        assert.equal(error.data, null);
        return true;
    });
});

test('mrežna greška ima razumljivu poruku', async (t) => {
    storage(t);
    t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
    await assert.rejects(getStatistics('2026-01-01', '2026-12-31'), /ne možemo pristupiti poslužitelju/);
});