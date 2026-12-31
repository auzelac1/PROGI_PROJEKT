import { authenticatedFetch as fetch } from './authenticatedFetch.js';

let API_URL = import.meta.env?.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = "/api";
}

export async function getMe() {
    let response;
    const token = localStorage.getItem('jwt_token'); // Dohvaćamo spremljeni JWT token

    try {
        response = await fetch(`${API_URL}/me`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}` // Šaljemo token u zaglavlju da backend zna tko je prijavljen
            }
        });
    } catch (err) {
        throw new Error(err.message);
    }

    if (!response.ok) {
        const error = new Error("Korisnik nije prijavljen.");
        error.status = response.status;
        throw error;
    }

    return await response.json();
}

export async function changePhoneNumber(uuid, phone, ime, prezime) {
    let response;
    const token = localStorage.getItem('jwt_token');

    try {
        response = await fetch(`${API_URL}/users/${uuid}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // I ovdje nam treba token za autorizaciju
            },
            body: JSON.stringify({
                telefon: phone,
                ime: ime,
                prezime: prezime
            })
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Došlo je do pogreške prilikom promjene telefonskog broja.");
    }

    return await response.json();
}

export async function changeTestEmail(email) {
    const response = await fetch(`${API_URL}/auth/test-email`, { 
        method: 'PATCH', 
        headers: { 
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`, 
        },
        body: JSON.stringify({ email }),
    });
    
    const data = await response.json();

    if (!response.ok) {
        throw new Error(typeof data.detail === 'string'
            ? data.detail : 'Unesite valjanu email adresu.');
    }

    return data;
}

export async function logout() {
    // JWT odjava je lokalna; backend nema rutu za odjavu.
    localStorage.removeItem('jwt_token');

    return { success: true };
}
