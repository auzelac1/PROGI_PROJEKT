import { authenticatedFetch as fetch } from './authenticatedFetch.js';

let API_URL = import.meta.env?.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = '/api';
} 

export async function getStatistics(dateFrom, dateTo) { 
    const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo });
    const token = localStorage.getItem('jwt_token');

    let response;
    try { 
        response = await fetch(API_URL + '/statistics?' + params, { 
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
        const greska = new Error(
            typeof data?.detail === 'string'
                ? data.detail 
                : 'Trenutno ne možemo dohvatiti statistiku.' 
        );
        greska.status = response.status;
        greska.data = data;
        throw greska;
    } 

    return data;
}
