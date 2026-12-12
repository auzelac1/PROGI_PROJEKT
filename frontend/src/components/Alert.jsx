

import { useEffect, useRef } from 'react';

function Alert({alertText, alertType, onClose, focusOnMount = false}) {
    const alertRef = useRef(null);

    // Tonko: kada bi se dogodila greska pri unosu podatka, prvi put bi se ispravno prikazala
    // ali ako korisnik nije zatvorio error poruku i ponovno je unio krive podatke, ne bi se nista
    // "promijenilo" kod te error poruke na stranici
    // sada se osvjezi error da je jasno 
    useEffect(() => {
        if (!focusOnMount) return;
        const element = alertRef.current;
        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
        }
    }, [focusOnMount]);

    return (
        <div className={`alert alert-${alertType} alert-dismissible fade show`} role="alert" ref={alertRef} tabIndex={focusOnMount ? -1 : undefined}>
            {alertText}
            {onClose ? <button type="button" className="btn-close" onClick={onClose} aria-label="Close"></button> : <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>}
        </div>
    )

}

export default Alert