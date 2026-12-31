export const SESSION_EXPIRED_EVENT = 'session-expired';

export async function authenticatedFetch(url, options = {}) {
    const response = await globalThis.fetch(url, options);

    if (response.status === 401 && typeof window !== 'undefined') {
        const token = localStorage.getItem('jwt_token');
        const authorization = new Headers(options.headers).get('Authorization');
        // Zakašnjeli odgovor stare prijave ne smije odjaviti novu prijavu.
        if (token && authorization === `Bearer ${token}`) {
            localStorage.removeItem('jwt_token');
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
    }

    return response;
}
