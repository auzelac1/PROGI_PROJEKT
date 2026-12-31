import { authenticatedFetch as fetch } from './authenticatedFetch.js';

let API_URL = import.meta.env.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = '/api';
}

async function adminRezervacijaZahtjev(putanja, opcije, poruka) {
    const token = localStorage.getItem('jwt_token');
    const headers = { 'Authorization': 'Bearer ' + token };
    if (opcije.body) {
        headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
        response = await fetch(API_URL + putanja, { ...opcije, headers });
    } catch {
        throw new Error('Trenutno ne možemo pristupiti poslužitelju.');
    }

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok) {
        const greska = new Error(poruka);
        greska.status = response.status;
        greska.data = data;
        throw greska;
    }

    return data;
}

export function getAllReservations({ status, date_from, date_to, search } = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ status, date_from, date_to, search })) {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            params.set(key, String(value).trim());
        }
    }
    const query = params.toString();
    const putanja = query ? '/reservations/all?' + query : '/reservations/all';
    return adminRezervacijaZahtjev(putanja, { method: 'GET' }, 'Trenutno ne možemo dohvatiti rezervacije.');
}

export function alterReservation(tijelo) {
    return adminRezervacijaZahtjev('/reservations/alter-reservation', {
        method: 'PATCH',
        body: JSON.stringify(tijelo)
    }, 'Promjene rezervacije nisu spremljene.');
}