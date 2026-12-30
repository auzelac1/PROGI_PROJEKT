import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';

import Alert from '../components/Alert';
import OdabirTermina from '../components/OdabirTermina';
import OdbrojavanjeBlokade from '../components/OdbrojavanjeBlokade';
import Prognoza from '../components/Prognoza';
import PublicFooter from '../components/PublicFooter';
import PublicHeader from '../components/PublicHeader';
import Ucitavanje from '../components/Ucitavanje';
import BlokadaUTijeku from '../components/BlokadaUTijeku';
import OdabirUsluga from '../components/OdabirUsluga';

import { getBoat } from '../services/fleetServices';
import {
  abandonHold,
  confirmReservation,
  getCurrentHold,
  startHold
} from '../services/reservationServices';
import { porukaGreske } from '../utils/greske';

const PORUKE = {
  not_found: 'Plovilo ne postoji.',
  capacity_exceeded: 'Odabrani broj osoba premašuje kapacitet plovila.',
  unavailable: 'Odabrani termin više nije dostupan. Odaberite neki drugi termin.',
  inactive: 'Plovilo trenutno nije dostupno za rezervaciju.',
  expired: 'Vaša blokada termina je istekla. Odaberite termin ponovno.',
  hold_exists: 'Već imate rezervaciju u tijeku.',
  invalid_service: 'Odabrana dodatna usluga nije dostupna za ovo plovilo.',
  already_confirmed: 'Ova rezervacija je već potvrđena.'
};

function kodGreske(err) {
  return err && err.data ? err.data.detail : null;
}

function porukaRezervacije(err) {
  const kod = kodGreske(err);
  if (typeof kod === 'string' && PORUKE[kod]) return PORUKE[kod];
  return porukaGreske(err);
}

function ocistiUsluge(idRezervacije) {
  try {
    sessionStorage.removeItem('rezervacija-usluge-' + idRezervacije);
  } catch {
    return;
  }
}

export default function RezervacijaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const nastavak = searchParams.get('nastavak') === '1';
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
  const [informacija, setInformacija] = useState('');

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

  const obradiGresku = (err) => {
    const kod = kodGreske(err);
    if (kod === 'already_confirmed') {
      navigate('/my-reservations', { state: { poruka: PORUKE.already_confirmed } });
      return;
    }
    if (kod === 'unavailable' || kod === 'inactive' || kod === 'expired') {
      setBlokada(null);
    }
    setGreska(porukaRezervacije(err));
  };

  const istekla = () => {
    setBlokada(null);
    setInformacija('');
    setGreska(PORUKE.expired);
  };

  const nastavi = async () => {
    setGreska('');
    setInformacija('');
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
      setSearchParams(
        (prethodni) => {
          const novi = new URLSearchParams(prethodni);
          novi.set('nastavak', '1');
          return novi;
        },
        { replace: true }
      );
      setBlokada(nova);
    } catch (err) {
      obradiGresku(err);
    } finally {
      setRadi(false);
    }
  };

  const odustani = async () => {
    setGreska('');
    try {
      await abandonHold(blokada.reservation_id);
      setBlokada(null);
      setInformacija('Odustali ste od rezervacije. Termin je oslobođen.');
    } catch (err) {
      obradiGresku(err);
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
      ocistiUsluge(blokada.reservation_id);
      setUspjeh(odgovor);
    } catch (err) {
      obradiGresku(err);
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
          {!uspjeh[1] && (
            <p className='alert alert-warning'>
              Potvrda e-poštom nije poslana, ali vaša rezervacija vrijedi.
            </p>
          )}
          <Link to='/my-reservations' className='btn btn-primary'>
            Moje rezervacije
          </Link>
        </div>
        <PublicFooter />
      </main>
    );
  }

  const zaNastavak = nastavak && blokada && blokada.ship_id === ship.basics.id_brod;

  return (
    <main className='pregled'>
      <PublicHeader />
      <div className='container py-5'>
        <h1 className='mb-2 mt-0'>{ship.basics.naziv}</h1>
        <p className='text-muted mb-4'>
          {ship.model.proizvodjac + ' ' + ship.model.model + ', matična luka ' + ship.port.ime_luka}
        </p>
        {greskaTermina && (
          <Alert alertText={greskaTermina} alertType='danger' onClose={() => setGreskaTermina(false)} />
        )}
        {greska && <Alert alertText={greska} alertType='danger' onClose={() => setGreska('')} />}
        {informacija && (
          <Alert alertText={informacija} alertType='info' onClose={() => setInformacija('')} />
        )}
        {/* Tonko: istek blokade ne bi otkljucao novi izbor termina */}
        {blokada && !zaNastavak && <BlokadaUTijeku blokada={blokada} samoPoruka onIsteklo={istekla} />}
        {zaNastavak && (
          <>
            <OdbrojavanjeBlokade
              istjeceU={blokada.expires}
              onOdustani={odustani}
              onIsteklo={istekla}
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
                {format(parseISO(blokada.start_date), 'd. M. yyyy.') +
                  ' - ' +
                  format(parseISO(blokada.end_date), 'd. M. yyyy.')}
              </p>
              <p className='mb-1'>
                <strong>Broj osoba: </strong>
                {blokada.num_of_people}
              </p>
            </div>
            <OdabirUsluga
              usluge={ship.services}
              cijenaDan={ship.basics.cijena_dan}
              brojDana={
                differenceInCalendarDays(parseISO(blokada.end_date), parseISO(blokada.start_date)) + 1
              }
              idRezervacije={blokada.reservation_id}
              onPromjena={setOdabraneUsluge}
            />
            <div className="d-flex justify-content-end">
              <button type='button' className='btn btn-primary px-4 py-2 mt-3 mb-2 mb-md-0' onClick={rezerviraj} disabled={radi}>
                {radi ? 'Radim…' : 'Rezerviraj'}
              </button>
            </div>
            <Prognoza
              lat={ship.port.lat}
              lng={ship.port.lng}
              imeLuke={ship.port.ime_luka}
              startDate={blokada.start_date}
              endDate={blokada.end_date}
            />
          </>
        )}
        {!blokada && (
          <>
            <OdabirTermina
              idBrod={ship.basics.id_brod}
              kapacitet={ship.model.kapacitet}
              onError={setGreskaTermina}
              setValidateForm={setValidateForm}
              setStartDate={setStartDate}
              setEndDate={setEndDate}
            />
            
            <div className="d-flex justify-content-end">
                <button type='button' className='btn btn-primary px-4 py-2 mt-3 mb-2 mb-md-0' onClick={nastavi} disabled={radi}>
                  {radi ? 'Radim…' : 'Nastavi'}
                </button>
            </div>
            <Prognoza
              lat={ship.port.lat}
              lng={ship.port.lng}
              imeLuke={ship.port.ime_luka}
              startDate={startDate}
              endDate={endDate}
            />
          </>
        )}
      </div>
      <PublicFooter />
    </main>
  );
}