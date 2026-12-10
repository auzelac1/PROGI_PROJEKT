import { useEffect } from 'react';

export default function PregledModal({ show, onClose, naslov, velik = false, footer = null, children }) {
  useEffect(() => {
    if (!show) return undefined;
    const naTipku = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', naTipku);
    return () => document.removeEventListener('keydown', naTipku);
  }, [show, onClose]);

  if (!show) return null;
  return (
    <div className="pregled" data-bs-theme="light">
      <div className="modal d-block" role="dialog" aria-modal="true" aria-labelledby="pregled-modal-naslov" tabIndex={-1} onClick={onClose}>
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable${velik ? ' modal-lg' : ''}`} onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 id="pregled-modal-naslov" className="modal-title h4">{naslov}</h2>
              <button type="button" className="btn-close" aria-label="Zatvori" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </div>
  );
}
