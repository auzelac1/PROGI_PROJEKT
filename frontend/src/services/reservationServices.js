import { authenticatedFetch as fetch } from './authenticatedFetch.js';

let API_URL = import.meta.env.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = '/api';
}

async function rezervacijaZahtjev(putanja, opcije, poruka) {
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
    if (response.status !== 204) {
        try {
            data = await response.json();
        } catch {
            data = null;
        }
    }

    if (!response.ok) {
        const greska = new Error(poruka);
        greska.status = response.status;
        greska.data = data;
        throw greska;
    }

    return data;
}

export function getCurrentHold() {
    return rezervacijaZahtjev('/reservations/current', { method: 'GET' }, 'Trenutno ne možemo dohvatiti rezervaciju u tijeku.');
}

export function startHold(podaci) {
    return rezervacijaZahtjev('/reservations/proceed', {
        method: 'POST',
        body: JSON.stringify(podaci)
    }, 'Termin nije moguće blokirati.');
}

export function confirmReservation(podaci) {
    return rezervacijaZahtjev('/reservations/confirm', {
        method: 'POST',
        body: JSON.stringify(podaci)
    }, 'Rezervacija nije potvrđena.');
}

export function abandonHold(id) {
    return rezervacijaZahtjev('/reservations/' + id, { method: 'DELETE' }, 'Odustajanje nije uspjelo.');
}

export function getMyReservations() {
    return rezervacijaZahtjev('/reservations/mine', { method: 'GET' }, 'Trenutno ne možemo dohvatiti rezervacije.');
}