import PregledModal from './PregledModal';

import { datum, vrijeme } from '../utils/datumi';
import { eur } from '../utils/format';

import { isBefore } from 'date-fns';

const STATUSI = {
  potvrdena: 'Potvrđena',
  otkazana: 'Otkazana'
};

export default function DetaljiRezervacije({
  rezervacija,
  otvoren,
  onZatvori,
  samoPregled = false,
  onUredi,
  onOtkazi
}) {
  if (!rezervacija) return null;

  const imeKlijenta = [rezervacija.client_firstname, rezervacija.client_lastname]
    .filter(Boolean)
    .join(' ');
  const usluge = rezervacija.services.map((par) => par[1]).join(', ');
  const radnje = rezervacija.editable && !samoPregled && Boolean(onUredi && onOtkazi);

  return (
    <PregledModal
      show={otvoren}
      onClose={onZatvori}
      naslov={'Rezervacija #' + rezervacija.reservation_id}
      velik
      footer={
        radnje ? (
          <>
            <button type='button' className='btn btn-outline-secondary' onClick={onUredi}>
              Uredi
            </button>
            <button type='button' className='btn btn-outline-secondary' onClick={onOtkazi}>
              Otkaži
            </button>
          </>
        ) : null
      }
    >
      <dl className='specs mb-0 text-start'>
        <div>
          <dt>Broj rezervacije</dt>
          <dd>{rezervacija.reservation_id}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{rezervacija.status === 'potvrdena' && isBefore(new Date(`${rezervacija.end_date}T${rezervacija.drop_off_time}`), new Date()) ? 'Završena' : (STATUSI[rezervacija.status] || rezervacija.status)}</dd>
        </div>
        <div>
          <dt>Klijent</dt>
          <dd>{imeKlijenta || '-'}</dd>
        </div>
        <div>
          <dt>E-pošta</dt>
          <dd>{rezervacija.client_email}</dd>
        </div>
        <div>
          <dt>Telefon</dt>
          <dd>{rezervacija.client_tel_num || '-'}</dd>
        </div>
        <div>
          <dt>Plovilo</dt>
          <dd>{rezervacija.ship_name}</dd>
        </div>
        <div>
          <dt>Luka</dt>
          <dd>{rezervacija.port_name}</dd>
        </div>
        <div>
          <dt>Preuzimanje</dt>
          <dd>{datum(rezervacija.start_date) + ' ' + vrijeme(rezervacija.pick_up_time)}</dd>
        </div>
        <div>
          <dt>Povrat</dt>
          <dd>{datum(rezervacija.end_date) + ' ' + vrijeme(rezervacija.drop_off_time)}</dd>
        </div>
        <div>
          <dt>Broj osoba</dt>
          <dd>{rezervacija.num_of_people}</dd>
        </div>
        <div>
          <dt>Dodatne usluge</dt>
          <dd>{usluge || 'Bez dodatnih usluga'}</dd>
        </div>
        <div>
          <dt>Ukupna cijena</dt>
          <dd>{eur(Number(rezervacija.final_price))}</dd>
        </div>
      </dl>
    </PregledModal>
  );
}