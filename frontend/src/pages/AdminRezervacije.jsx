import { useEffect, useState } from 'react';

import Alert from '../components/Alert';
import DetaljiRezervacije from '../components/DetaljiRezervacije';
import OtkazRezervacije from '../components/OtkazRezervacije';
import PublicFooter from '../components/PublicFooter';
import PublicHeader from '../components/PublicHeader';
import Ucitavanje from '../components/Ucitavanje';

import { getAllReservations } from '../services/adminReservationServices';
import { datum } from '../utils/datumi';
import { porukaGreske } from '../utils/greske';
import { isBefore } from 'date-fns';
import UrediRezervaciju from '../components/UrediRezervaciju';

const POCETNI_FILTRI = { status: 'potvrdena', od: '', do: '', pretraga: '' };

const STATUSI = {
  potvrdena: 'Potvrđena',
  otkazana: 'Otkazana'
};

function imeKlijenta(rezervacija) {
  const ime = [rezervacija.client_firstname, rezervacija.client_lastname]
    .filter(Boolean)
    .join(' ');
  return ime || rezervacija.client_email;
}

export default function AdminRezervacije() {
  const [forma, setForma] = useState(POCETNI_FILTRI);
  const [filtri, setFiltri] = useState(POCETNI_FILTRI);
  const [rezervacije, setRezervacije] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [odabrana, setOdabrana] = useState(null);

  const [editReservation, setEditReservation] = useState(false);
  const [otkazivanje, setOtkazivanje] = useState(false);
  const [osvjezi, setOsvjezi] = useState(0);
  const [spremljenoStatus, setSpremljenoStatus] = useState([]);

  useEffect(() => {
    let otkazano = false;
    getAllReservations({
      status: filtri.status === 'sve' || filtri.status === 'zavrsene' ? undefined : filtri.status,
      date_from: filtri.od,
      date_to: filtri.do,
      search: filtri.pretraga
    })
      .then((podaci) => {
        if (otkazano) return;
        let reservations = podaci;
        if (filtri.status === 'zavrsene') {
          reservations = podaci.filter((r) => isBefore(new Date(`${r.end_date}T${r.drop_off_time}`), new Date()) && r.status !== 'otkazana');
        } else if (filtri.status === 'potvrdena') {
          reservations = podaci.filter((r) => !isBefore(new Date(`${r.end_date}T${r.drop_off_time}`), new Date()));
        }
        setRezervacije(reservations);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (otkazano) return;
        setRezervacije([]);
        setError(porukaGreske(err));
        setLoading(false);
      });
    return () => {
      otkazano = true;
    };
  }, [filtri, osvjezi]);

  const promijeni = (polje, vrijednost) => {
    setForma((prethodna) => ({ ...prethodna, [polje]: vrijednost }));
  };

  const filtriraj = (e) => {
    e.preventDefault();
    if (forma.od && forma.do && forma.do < forma.od) {
      setError('Kraj razdoblja ne smije biti prije početka.');
      return;
    }
    setLoading(true);
    setFiltri({ ...forma });
  };

  return (
    <main className='pregled'>
      <PublicHeader />
      <div className='container py-5'>
        <h1 className='mb-4 mt-0'>Rezervacije</h1>
        {spremljenoStatus.length === 2 && <Alert alertText={(spremljenoStatus[1] === true ? 'Izmjene su pohranjene. Klijent je obaviješten e-poštom.' : (spremljenoStatus[1] === false ? 'Izmjene su pohranjene, ali klijentu nije poslana e-pošta.' : 'Nema promjena.'))} alertType={spremljenoStatus[1] === true ? 'success' : (spremljenoStatus[1] === false ? 'danger' : 'primary')} onClose={() => {setSpremljenoStatus([])}} />}
        <form onSubmit={filtriraj} className='bg-white p-4 rounded-4 shadow-lg mb-4'>
          <div className='row g-3 align-items-end'>
            <div className='col-md'>
              <label
                htmlFor='filter-status'
                className='form-label small text-muted fw-bold text-start d-block mb-1'
              >
                Status
              </label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <select
                  id='filter-status'
                  className='form-select border-0 bg-transparent shadow-none'
                  value={forma.status}
                  onChange={(e) => promijeni('status', e.target.value)}
                >
                  <option value='potvrdena'>Potvrđene</option>
                  <option value='otkazana'>Otkazane</option>
                  <option value="zavrsene">Završene</option>
                  <option value='sve'>Sve</option>
                </select>
              </div>
            </div>
            <div className='col-md'>
              <label
                htmlFor='filter-od'
                className='form-label small text-muted fw-bold text-start d-block mb-1'
              >
                Datum od
              </label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <input
                  id='filter-od'
                  type='date'
                  className='form-control border-0 bg-transparent shadow-none'
                  value={forma.od}
                  onChange={(e) => promijeni('od', e.target.value)}
                />
              </div>
            </div>
            <div className='col-md'>
              <label
                htmlFor='filter-do'
                className='form-label small text-muted fw-bold text-start d-block mb-1'
              >
                Datum do
              </label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <input
                  id='filter-do'
                  type='date'
                  className='form-control border-0 bg-transparent shadow-none'
                  value={forma.do}
                  min={forma.od || undefined}
                  onChange={(e) => promijeni('do', e.target.value)}
                />
              </div>
            </div>
            <div className='col-md'>
              <label
                htmlFor='filter-pretraga'
                className='form-label small text-muted fw-bold text-start d-block mb-1'
              >
                Klijent
              </label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <input
                  id='filter-pretraga'
                  type='text'
                  className='form-control border-0 bg-transparent shadow-none'
                  placeholder='Ime, prezime ili e-pošta'
                  value={forma.pretraga}
                  onChange={(e) => promijeni('pretraga', e.target.value)}
                />
              </div>
            </div>
            <div className='col-md-auto'>
              <button type='submit' className='btn pregled-btn w-100 py-2 px-4'>
                Filtriraj
              </button>
            </div>
          </div>
        </form>
        {error && <Alert alertText={error} alertType='danger' onClose={() => setError('')} />}
        {loading && <Ucitavanje />}
        {!loading && !error && rezervacije.length === 0 && (
          <p>Nema rezervacija za odabrane filtre.</p>
        )}
        {!loading && rezervacije.length > 0 && (
          <div className='table-responsive'>
            <table className='table table-hover align-middle text-start border-0'>
              <thead>
                <tr>
                  <th>Broj</th>
                  <th>Klijent</th>
                  <th>Plovilo</th>
                  <th>Termin</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rezervacije.map((rezervacija) => (
                  <tr
                    key={rezervacija.reservation_id}
                    onClick={() => setOdabrana(rezervacija)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{'#' + rezervacija.reservation_id}</td>
                    <td>{imeKlijenta(rezervacija)}</td>
                    <td>{rezervacija.ship_name}</td>
                    <td>{datum(rezervacija.start_date) + ' - ' + datum(rezervacija.end_date)}</td>
                    <td>{rezervacija.status === 'potvrdena' && isBefore(new Date(`${rezervacija.end_date}T${rezervacija.drop_off_time}`), new Date()) ? <span class="badge bg-secondary">Završena</span> : <span class={`badge bg-${rezervacija.status === 'potvrdena' ? 'success' : 'danger'}`}>{STATUSI[rezervacija.status] || rezervacija.status}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <PublicFooter />
      <DetaljiRezervacije
        rezervacija={odabrana}
        otvoren={odabrana !== null}
        onZatvori={() => setOdabrana(null)}
        onUredi={() => {setEditReservation(odabrana); setOdabrana(null);}}
        onOtkazi={() => {setOtkazivanje(odabrana); setOdabrana(null);}}
      />
      {editReservation && <UrediRezervaciju show={editReservation} onClose={() => setEditReservation(false)} rezervacija={editReservation} onSpremljeno={(status) => {setSpremljenoStatus(status); setEditReservation(false); setOsvjezi((n) => n + 1);}} />}
      {otkazivanje && (
        <OtkazRezervacije
          rezervacija={otkazivanje}
          onZavrseno={() => setOsvjezi((n) => n + 1)}
          onZatvori={() => setOtkazivanje(false)}
        />
      )}
    </main>
  );
}
