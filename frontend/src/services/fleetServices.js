let API_URL = import.meta.env.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = "/api";
}

export async function getFleet(params = {}) {
    let response;
    const query = new URLSearchParams(params).toString();
    const url = query ? `${API_URL}/boats?${query}` : `${API_URL}/boats`;

    try {
        response = await fetch(url, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti podatke o floti.");
    }

    return await response.json();
}

export async function getBoat(id) {
    let response;

    try {
        response = await fetch(`${API_URL}/boats/${id}`, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti podatke o brodu.");
    }

    return await response.json();
}

export async function getPorts() {
    let response;

    try {
        response = await fetch(`${API_URL}/ports`, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti podatke o lukama.");
    }

    return await response.json();
}

export async function getCategories() {
    let response;

    try {
        response = await fetch(`${API_URL}/categories`, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti podatke o kategorijama.");
    }

    return await response.json();
}

export async function getEquipment() {
    let response;

    try {
        response = await fetch(`${API_URL}/equipment`, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti popis opreme.");
    }

    return await response.json();
}

export async function getServices() {
    let response;

    try {
        response = await fetch(`${API_URL}/services`, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti popis usluga.");
    }

    return await response.json();
}

export async function getBusyDates(id, reservationId, dateFrom = null, dateTo = null) {
    const params = new URLSearchParams();

    if (dateFrom !== null) params.append('date_from', dateFrom);
    if (dateTo !== null) params.append('date_to', dateTo);
    if (reservationId !== -1) params.append('exclude_reservation', reservationId);

    const putanja = `${API_URL}/boats/${id}/busy${params.toString() ? `?${params}` : ''}`;
    let response;

    try {
        response = await fetch(putanja, {
            method: 'GET',
            credentials: "include"
        });
    } catch {
        throw new Error("Trenutno ne možemo pristupiti poslužitelju.");
    }

    if (!response.ok) {
        throw new Error("Trenutno ne možemo dohvatiti zauzete termine.");
    }

    return await response.json();
}