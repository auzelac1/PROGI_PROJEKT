import { authenticatedFetch as fetch } from './authenticatedFetch.js';

let API_URL = import.meta.env.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = '/api';
}

export async function getSchedule({ date_from, date_to, port_id } = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ date_from, date_to, port_id })) {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            params.set(key, String(value).trim());
        }
    }
    const query = params.toString();
    const putanja = query ? '/schedule?' + query : '/schedule';
    const token = localStorage.getItem('jwt_token');

    let response;
    try {
        response = await fetch(API_URL + putanja, {
            method: 'GET',
            headers: { 'Authorization': 'Bearer ' + token }
        });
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
        const greska = new Error('Trenutno ne možemo dohvatiti raspored.');
        greska.status = response.status;
        greska.data = data;
        throw greska;
    }

    return data;
}