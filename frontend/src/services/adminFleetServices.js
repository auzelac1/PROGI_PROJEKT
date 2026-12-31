import { authenticatedFetch as fetch } from './authenticatedFetch.js';

let API_URL = import.meta.env.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = '/api';
}

async function adminZahtjev(putanja, opcije, poruka) {
    const token = localStorage.getItem('jwt_token');
    const headers = { 'Authorization': 'Bearer ' + token };
    if (opcije.body && !(opcije.body instanceof FormData)) {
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

export function getAdminBoats(params = {}) {
    const query = new URLSearchParams(params).toString();
    const putanja = query ? '/admin/boats?' + query : '/admin/boats';
    return adminZahtjev(putanja, { method: 'GET' }, 'Trenutno ne možemo dohvatiti plovila.');
}

export function getAdminBoat(id) {
    return adminZahtjev('/admin/boats/' + id, { method: 'GET' }, 'Trenutno ne možemo dohvatiti plovilo.');
}

export function addUnavailability(id, podaci) {
    return adminZahtjev('/boats/' + id + '/unavailability', {
        method: 'POST',
        body: JSON.stringify(podaci)
    }, 'Nedostupnost nije spremljena.');
}

export function setBoatStatus(id, podaci) {
    return adminZahtjev('/boats/' + id + '/status', {
        method: 'PATCH',
        body: JSON.stringify(podaci)
    }, 'Status plovila nije promijenjen.');
}

export function updateBoat(id, podaci) {
    return adminZahtjev('/boats/' + id, {
        method: 'PATCH',
        body: JSON.stringify(podaci)
    }, 'Plovilo nije spremljeno.');
}

export function createBoat(formData) {
    return adminZahtjev('/boats', {
        method: 'POST',
        body: formData
    }, 'Plovilo nije dodano.');
}

export function getModels() {
    return adminZahtjev('/models', { method: 'GET' }, 'Trenutno ne možemo dohvatiti modele.');
}

export function saveModelServices(id, popis) {
    return adminZahtjev('/models/' + id + '/services', {
        method: 'PUT',
        body: JSON.stringify(popis)
    }, 'Usluge modela nisu spremljene.');
}

export function saveModelEquipment(id, popis) {
    return adminZahtjev('/models/' + id + '/equipment', {
        method: 'PUT',
        body: JSON.stringify(popis)
    }, 'Oprema modela nije spremljena.');
}

export function uploadPhotos(id, datoteke) {
    const formData = new FormData();
    datoteke.forEach((datoteka) => formData.append('files', datoteka));
    return adminZahtjev('/boats/' + id + '/photos', {
        method: 'POST',
        body: formData
    }, 'Fotografije nisu učitane.');
}

export function deletePhoto(id, urlFoto) {
    return adminZahtjev('/boats/' + id + '/photos?url_foto=' + encodeURIComponent(urlFoto), {
        method: 'DELETE'
    }, 'Fotografija nije obrisana.');
}

export function setCoverPhoto(id, urlFoto) {
    return adminZahtjev('/boats/' + id + '/photos/cover', {
        method: 'PATCH',
        body: JSON.stringify({ url_foto: urlFoto })
    }, 'Naslovna fotografija nije postavljena.');
}

export function sendCancellationEmail(rezervacije, razlog) {
    return adminZahtjev('/reservations/cancellation-email', {
        method: 'POST',
        body: JSON.stringify({ rezervacije, razlog })
    }, 'Slanje e-pošte trenutačno nije moguće.');
}