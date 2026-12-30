import { useRef, useState } from 'react';
import PregledModal from './PregledModal';
import useOtkazTok from '../hooks/useOtkazTok';
import { alterReservation } from '../services/adminReservationServices';
import { datum } from '../utils/datumi';

const PORUKE = {
  not_editable: 'Rezervaciju više nije moguće otkazati.',
  not_found: 'Rezervacija ne postoji.'
};

function prevedi(err) {
  const kod = err && err.data ? err.data.detail : null;
  let tekst;
  if (typeof kod === 'string') {
    tekst = PORUKE[kod] || (/\s/.test(kod) ? kod : 'Otkazivanje nije uspjelo.');
  } else {
    tekst = (err && err.message) || 'Otkazivanje nije uspjelo.';
  }
  const nova = new Error(tekst);
  nova.status = err ? err.status : undefined;
  nova.data = { detail: tekst };
  return nova;
}

export default function OtkazRezervacije({ rezervacija, onZavrseno, onZatvori }) {
  const [otvoren, setOtvoren] = useState(true);
  const [razlog, setRazlog] = useState('');
  const [greska, setGreska] = useState('');
  const [radi, setRadi] = useState(false);
  const nova = useRef(null);

  const tok = useOtkazTok(
    'Potvrda otkazivanja rezervacije',
    () => {
      setOtvoren(false);
      if (onZavrseno) onZavrseno(nova.current);
    },
    onZatvori
  );

  const imeKlijenta =
    [rezervacija.client_firstname, rezervacija.client_lastname].filter(Boolean).join(' ') || rezervacija.client_email;

  const zatvori = () => {
    if (!radi && onZatvori) onZatvori();
  };

  const poziv = async () => {
    try {
      const odgovor = await alterReservation({
        reservation_id: rezervacija.reservation_id,
        status: 'otkazana',
        reason: razlog.trim(),
        start_date: rezervacija.start_date,
        end_date: rezervacija.end_date,
        num_of_people: rezervacija.num_of_people,
        services: Array.isArray(rezervacija.services) ? rezervacija.services.map((par) => par[0]) : []
      });
      const [otkazana, mailPoslan] = odgovor;
      nova.current = otkazana;
      return {
        otkazano: 1,
        neposlano:
          mailPoslan === false
            ? [
                {
                  id_rezervacije: otkazana.reservation_id,
                  ime: otkazana.client_firstname,
                  prezime: otkazana.client_lastname,
                  email: otkazana.client_email,
                  telefon: otkazana.client_tel_num
                }
              ]
            : []
      };
    } catch (err) {
      throw prevedi(err);
    }
  };

  const potvrdi = async () => {
    const tekst = razlog.trim();
    if (!tekst) {
      setGreska('Upišite razlog otkazivanja.');
      return;
    }
    setGreska('');
    setRadi(true);
    const ishod = await tok.pokreni(poziv, tekst);
    setRadi(false);
    if (!ishod.ok && ishod.greska) setGreska(ishod.greska);
  };

  return (
    <>
      <PregledModal
        show={otvoren}
        onClose={zatvori}
        naslov="Otkazivanje rezervacije"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={zatvori} disabled={radi}>
              Odustani
            </button>
            <button type="button" className="btn btn-danger px-4" onClick={potvrdi} disabled={radi}>
              {radi ? 'Otkazujem…' : 'Potvrdi otkazivanje'}
            </button>
          </>
        }
      >
        <p className="fw-semibold">
          Otkazati rezervaciju #{rezervacija.reservation_id} klijenta {imeKlijenta}?
        </p>
        <dl className="specs">
          <div><dt>Plovilo</dt><dd>{rezervacija.ship_name}</dd></div>
          <div><dt>Termin</dt><dd>{datum(rezervacija.start_date)} – {datum(rezervacija.end_date)}</dd></div>
        </dl>
        {greska && <div className="alert alert-danger" role="alert">{greska}</div>}
        <label htmlFor="otkaz-razlog" className="form-label fw-semibold">Razlog otkazivanja</label>
        <textarea
          id="otkaz-razlog"
          className="form-control"
          rows={3}
          value={razlog}
          onChange={(e) => {
            setRazlog(e.target.value);
            setGreska('');
          }}
          disabled={radi}
        />
        <p className="small text-muted mt-2 mb-0">
          Razlog se šalje klijentu e-poštom. Ova radnja je nepovratna.
        </p>
      </PregledModal>
      {tok.prikaz}
    </>
  );
}
