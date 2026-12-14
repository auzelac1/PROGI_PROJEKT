// Vlastiti prozor (bez dodatnih biblioteka) sa Bootstrap klasama.
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function PrijavaModal({ show, onClose }) {
  const pointerStartedOnBackdrop = useRef(false);

  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [show, onClose]);

  if (!show) return null;
  return (
    <div className="pregled">
      <div
        className="modal d-block"
        role="dialog"
        aria-modal="true"
        aria-labelledby="prijava-naslov"
        tabIndex={-1}
        onPointerDown={(e) => {
          pointerStartedOnBackdrop.current = e.target === e.currentTarget;
        }}
        onPointerCancel={() => {
          pointerStartedOnBackdrop.current = false;
        }}
        onClick={(e) => {
          // Tonko: kada bi se izabro dio teksta unutar nekog polja i mouse se pomakne izvan prozora za selekciju,
          // izaslo bi iz tog prozora
          const shouldClose = pointerStartedOnBackdrop.current && e.target === e.currentTarget;
          pointerStartedOnBackdrop.current = false;
          if (shouldClose) onClose();
        }}
      >
        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 id="prijava-naslov" className="modal-title h4">Prijavite se za rezervaciju</h2>
              <button type="button" className="btn-close" aria-label="Zatvori" onClick={onClose} />
            </div>
            <div className="modal-body">
              Plovilo možete pregledavati bez prijave, ali rezervaciju može izraditi samo prijavljeni klijent.
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Odustani</button>
              <Link to="/prijava" type="button" className="btn pregled-btn">Prijava</Link>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </div>
  );
}