import { useState } from 'react';
import { Modal } from 'react-bootstrap';

import { sendCancellationEmail } from '../services/adminFleetServices';

export default function RezultatOtkazaModal({
  otvoren,
  otkazano = 0,
  neposlano = [],
  razlog = '',
  onZatvori
}) {
  const [popis, setPopis] = useState(neposlano);
  const [radi, setRadi] = useState(false);
  const [neuspjelo, setNeuspjelo] = useState(false);

  async function posaljiPonovno() {
    setRadi(true);
    setNeuspjelo(false);
    try {
      const odgovor = await sendCancellationEmail(
        popis.map((r) => r.id_rezervacije),
        razlog
      );
      setPopis(odgovor.neposlano);
      if (odgovor.neposlano.length > 0) {
        setNeuspjelo(true);
      }
    } catch {
      setNeuspjelo(true);
    } finally {
      setRadi(false);
    }
  }

  return (
    <Modal show={otvoren} onHide={onZatvori} centered contentClassName='pregled'>
      <Modal.Header closeButton>
        <Modal.Title as='h2' className='h4'>Rezultat otkaza</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {popis.length === 0 ? (
          <p>
            Otkazano je <strong>{otkazano}</strong> rezervacija i klijenti su obaviješteni.
          </p>
        ) : (
          <>
            <p>Rezervacije su otkazane, ali obavijest nije poslana sljedećim klijentima:</p>
            <ul className='list-group mb-3'>
              {popis.map((r) => (
                <li key={r.id_rezervacije} className='list-group-item'>
                  <div className='fw-bold'>
                    {r.ime} {r.prezime}
                  </div>
                  <div className='small text-muted'>
                    {r.email} | {r.telefon}
                  </div>
                </li>
              ))}
            </ul>
            {neuspjelo && (
              <div className='alert alert-danger'>
                Slanje e-pošte trenutačno nije moguće. Nazovite klijente.
              </div>
            )}
            <button
              type='button'
              className='btn btn-outline-secondary fw-bold px-4'
              onClick={posaljiPonovno}
              disabled={radi}
            >
              Pošalji ponovno
            </button>
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        <button type='button' className='btn btn-outline-secondary button fw-bold px-4' onClick={onZatvori}>
          Zatvori
        </button>
      </Modal.Footer>
    </Modal>
  );
}