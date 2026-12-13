//privremeno
import { useState } from 'react';
import { Modal } from 'react-bootstrap';
import { sendCancellationEmail } from '../services/adminFleetServices';

function rijecRezervacija(n) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'rezervacija';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'rezervacije';
  return 'rezervacija';
}

export default function RezultatOtkazaModal({ otvoren, otkazano = 0, neposlano = [], razlog = '', onZatvori }) {
  const [preostali, setPreostali] = useState(neposlano);
  const [radi, setRadi] = useState(false);
  const [neuspjeh, setNeuspjeh] = useState(false);
  const [poslano, setPoslano] = useState(false);

  const uPopis = (odgovor) => {
    const stavke = Array.isArray(odgovor) ? odgovor : (odgovor && odgovor.neposlano) || [];
    return stavke.map((s) => {
      const id = typeof s === 'object' ? s.id_rezervacije : s;
      const staro = preostali.find((p) => p.id_rezervacije === id) || { id_rezervacije: id };
      return typeof s === 'object' ? { ...staro, ...s } : staro;
    });
  };

  const posaljiPonovno = async () => {
    setRadi(true);
    setNeuspjeh(false);
    try {
      const odgovor = await sendCancellationEmail(preostali.map((r) => r.id_rezervacije), razlog);
      const ostalo = uPopis(odgovor);
      setPreostali(ostalo);
      if (ostalo.length === 0) setPoslano(true);
      else setNeuspjeh(true);
    } catch {
      setNeuspjeh(true);
    } finally {
      setRadi(false);
    }
  };

  return (
    <Modal show={otvoren} onHide={onZatvori} backdrop="static" keyboard={false} centered className="poppins">
      <Modal.Header closeButton>
        <Modal.Title className="fs-4">Rezultat otkaza</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {preostali.length === 0 && (
          <div className="alert alert-success mb-0">
            {poslano
              ? 'Obavijest je poslana svim klijentima.'
              : `Otkazano je ${otkazano} ${rijecRezervacija(otkazano)} i klijenti su obaviješteni.`}
          </div>
        )}
        {preostali.length > 0 && (
          <>
            <p>Rezervacije su otkazane, ali obavijest nije poslana sljedećim klijentima:</p>
            <ul className="list-group">
              {preostali.map((r) => (
                <li key={r.id_rezervacije} className="list-group-item">
                  <div className="fw-bold">{r.ime} {r.prezime}</div>
                  <div className="small">{r.email}</div>
                  <div className="small">{r.telefon}</div>
                </li>
              ))}
            </ul>
            {neuspjeh && (
              <div className="alert alert-danger mt-3 mb-0" role="alert">
                Slanje e-pošte trenutačno nije moguće. Nazovite klijente.
              </div>
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        {preostali.length > 0 && (
          <button type="button" className="btn btn-primary fw-bold px-4" onClick={posaljiPonovno} disabled={radi}>
            {radi ? 'Šaljem…' : 'Pošalji ponovno'}
          </button>
        )}
        <button type="button" className="btn btn-outline-secondary fw-bold px-4" onClick={onZatvori} disabled={radi}>
          Zatvori
        </button>
      </Modal.Footer>
    </Modal>
  );
}