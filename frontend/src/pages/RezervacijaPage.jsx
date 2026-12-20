import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';

import Alert from '../components/Alert';
import OdabirTermina from '../components/OdabirTermina';
import OdbrojavanjeBlokade from '../components/OdbrojavanjeBlokade';
import Prognoza from '../components/Prognoza';
import PublicFooter from '../components/PublicFooter';
import PublicHeader from '../components/PublicHeader';
import Ucitavanje from '../components/Ucitavanje';
import OdabirUsluga from '../privremeno/OdabirUsluga';

import { getBoat } from '../services/fleetServices';
import {
  abandonHold,
  confirmReservation,
  getCurrentHold,
  startHold
} from '../services/reservationServices';
import { porukaGreske } from '../utils/greske';

export default function RezervacijaPage() {
  const { id } = useParams();
  const [ship, setShip] = useState(undefined);
  const [blokada, setBlokada] = useState(null);
  const [ucitano, setUcitano] = useState(false);
  const [greskaUcitavanja, setGreskaUcitavanja] = useState(false);
  const [greskaTermina, setGreskaTermina] = useState(false);
  const [greska, setGreska] = useState('');
  const [radi, setRadi] = useState(false);
  const [validateForm, setValidateForm] = useState(null);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [odabraneUsluge, setOdabraneUsluge] = useState([]);
  const [uspjeh, setUspjeh] = useState(null);

  useEffect(() => {
    let otkazano = false;
    Promise.all([getBoat(id), getCurrentHold()])
      .then(([plovilo, trenutna]) => {
        if (otkazano) return;
        setShip(plovilo);
        setBlokada(trenutna);
        setUcitano(true);
      })
      .catch(() => {
        if (otkazano) return;
        setGreskaUcitavanja(true);
        setUcitano(true);
      });
    return () => {
      otkazano = true;
    };
  }, [id]);

  const nastavi = async () => {
    setGreska('');
    if (!validateForm) return;
    const odabir = await validateForm();
    if (!odabir) return;
    setRadi(true);
    try {
      const nova = await startHold({
        ship_id: ship.basics.id_brod,
        start_date: odabir.od,
        end_date: odabir.do,
        num_of_people: odabir.brojOsoba
      });
      setBlokada(nova);
    } catch (err) {
      setGreska(porukaGreske(err));
    } finally {
      setRadi(false);
    }
  };

  const odustani = async () => {
    setGreska('');
    try {
      await abandonHold(blokada.reservation_id);
      setBlokada(null);
    } catch (err) {
      setGreska(porukaGreske(err));
    }
  };

  const rezerviraj = async () => {
    setGreska('');
    setRadi(true);
    try {
      const odgovor = await confirmReservation({
        reservation_id: blokada.reservation_id,
        ship_id: blokada.ship_id,
        start_date: blokada.start_date,
        end_date: blokada.end_date,
        services: odabraneUsluge
      });
      setUspjeh(odgovor);
    } catch (err) {
      setGreska(porukaGreske(err));
    } finally {
      setRadi(false);
    }
  };

  if (!ucitano) {
    return (
      <main className='pregled section'>
        <div className='container'>
          <Ucitavanje />
        </div>
      </main>
    );
  }

  if (greskaUcitavanja || ship === null) {
    return (
      <main className='pregled section'>
        <div className='container'>
          <p className='text-danger'>
            {ship === null
              ? 'Plovilo ne postoji.'
              : 'Stranica rezervacije se trenutno ne može učitati. Pokušajte ponovno kasnije.'}
          </p>
        </div>
      </main>
    );
  }

  if (uspjeh) {
    return (
      <main className='pregled'>
        <PublicHeader />
        <div className='container py-4'>
          <h1 className='h3'>Rezervacija je potvrđena.</h1>
        </div>
        <PublicFooter />
      </main>
    );
  }

  return (
    <main className='pregled'>
      <PublicHeader />
      <div className='container py-4'>
        <h1 className='h3 mb-1'>{ship.basics.naziv}</h1>
        <p className='text-muted'>
          {ship.model.proizvodjac + ' ' + ship.model.model + ', matična luka ' + ship.port.ime_luka}
        </p>
        {greskaTermina && (
          <Alert alertText={greskaTermina} alertType='danger' onClose={() => setGreskaTermina(false)} />
        )}
        {greska && <Alert alertText={greska} alertType='danger' onClose={() => setGreska('')} />}
        {blokada ? (
          <>
            <OdbrojavanjeBlokade
              istjeceU={blokada.expires}
              onOdustani={odustani}
              onIsteklo={() => {}}
            />
            <div className='mb-3'>
              <p className='mb-1'>
                <strong>Plovilo: </strong>
                {blokada.ship_name}
              </p>
              <p className='mb-1'>
                <strong>Luka: </strong>
                {ship.port.ime_luka}
              </p>
              <p className='mb-1'>
                <strong>Termin: </strong>
                {format(parseISO(blokada.start_date), 'dd.MM.yyyy') +
                  ' - ' +
                  format(parseISO(blokada.end_date), 'dd.MM.yyyy')}
              </p>
              <p className='mb-1'>
                <strong>Broj osoba: </strong>
                {blokada.num_of_people}
              </p>
            </div>
            <Prognoza
              lat={ship.port.lat}
              lng={ship.port.lng}
              imeLuke={ship.port.ime_luka}
              startDate={blokada.start_date}
              endDate={blokada.end_date}
            />
            <OdabirUsluga
              usluge={ship.services}
              cijenaDan={ship.basics.cijena_dan}
              brojDana={
                differenceInCalendarDays(parseISO(blokada.end_date), parseISO(blokada.start_date)) + 1
              }
              idRezervacije={blokada.reservation_id}
              onPromjena={setOdabraneUsluge}
            />
            <button type='button' className='btn btn-primary' onClick={rezerviraj} disabled={radi}>
              {radi ? 'Radim…' : 'Rezerviraj'}
            </button>
          </>
        ) : (
          <>
            <OdabirTermina
              idBrod={ship.basics.id_brod}
              kapacitet={ship.model.kapacitet}
              onError={setGreskaTermina}
              setValidateForm={setValidateForm}
              setStartDate={setStartDate}
              setEndDate={setEndDate}
            />
            <Prognoza
              lat={ship.port.lat}
              lng={ship.port.lng}
              imeLuke={ship.port.ime_luka}
              startDate={startDate}
              endDate={endDate}
            />
            <button type='button' className='btn btn-primary' onClick={nastavi} disabled={radi}>
              {radi ? 'Radim…' : 'Nastavi'}
            </button>
          </>
        )}
      </div>
      <PublicFooter />
    </main>
  );
}