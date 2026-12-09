import { Modal } from 'react-bootstrap';

function formatDatum(datum) {
  return new Date(datum).toLocaleDateString('hr-HR');
}

export default function PotvrdaOtkazaModal({
  otvoren,
  naslov = 'Potvrda otkaza rezervacija',
  rezervacije = [],
  promijenjeno = false,
  radi = false,
  greska = '',
  onPotvrdi,
  onOdustani
}) {
  return (
    <Modal show={otvoren} onHide={onOdustani} centered className='modal-danger poppins'>
      <Modal.Header closeButton>
        <Modal.Title className='fs-4 text-white'>{naslov}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {promijenjeno && (
          <div className='alert alert-warning'>
            Popis rezervacija u međuvremenu se promijenio. Provjerite novi popis i potvrdite ponovno.
          </div>
        )}
        {greska && <div className='alert alert-danger'>{greska}</div>}
        <p>
          Ova radnja otkazat će sljedeći broj rezervacija: <strong>{rezervacije.length}</strong>.
        </p>
        <ul className='list-group'>
          {rezervacije.map((r) => (
            <li key={r.id_rezervacije} className='list-group-item'>
              <div className='fw-bold'>
                {r.ime} {r.prezime}
              </div>
              <div className='small text-muted'>
                {formatDatum(r.datum_preuzimanja)} – {formatDatum(r.datum_povratka)} | {r.email}
              </div>
            </li>
          ))}
        </ul>
      </Modal.Body>
      <Modal.Footer>
        <p className='me-auto mb-0'>Ova je akcija nepovratna.</p>
        <button
          type='button'
          className='btn btn-outline-secondary fw-bold px-4'
          onClick={onOdustani}
          disabled={radi}
        >
          Odustani
        </button>
        <button
          type='button'
          className='button-danger button fw-bold px-4'
          onClick={onPotvrdi}
          disabled={radi}
        >
          Potvrdi otkaz svih
        </button>
      </Modal.Footer>
    </Modal>
  );
}