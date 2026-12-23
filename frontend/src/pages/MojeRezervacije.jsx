import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BlokadaUTijeku from '../components/BlokadaUTijeku';
import PregledModal from '../components/PregledModal';
import Ucitavanje from '../components/Ucitavanje';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import { useStyles } from '../useStyles';
import indexCss from '../styles/index.css?url';
import { eur } from '../utils/format';
import { datum, vrijeme } from '../utils/datumi';
import { getMyReservations, abandonHold } from '../services/reservationServices';

const dan = (d) => String(d).slice(0, 10);

function Kartica({ rezervacija, oznaka }) {
  const usluge = Array.isArray(rezervacija.services) ? rezervacija.services : [];
  return (
    <div className="p-4 border rounded-4 bg-white shadow-sm">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <h3 className="h5 mb-0">
          <Link to={`/plovila/${rezervacija.ship_id}`}>{rezervacija.ship_name}</Link>
        </h3>
        <span className={`badge ${oznaka.klasa}`}>{oznaka.tekst}</span>
      </div>
      <dl className="specs mb-0">
        <div><dt>Matična luka</dt><dd>{rezervacija.port_name}</dd></div>
        <div>
          <dt>Preuzimanje</dt>
          <dd>{datum(rezervacija.start_date)} {vrijeme(rezervacija.pick_up_time)}</dd>
        </div>
        <div>
          <dt>Povratak</dt>
          <dd>{datum(rezervacija.end_date)} {vrijeme(rezervacija.drop_off_time)}</dd>
        </div>
        <div><dt>Broj osoba</dt><dd>{rezervacija.num_of_people}</dd></div>
        <div>
          <dt>Dodatne usluge</dt>
          <dd>{usluge.length > 0 ? usluge.join(', ') : 'Bez dodatnih usluga'}</dd>
        </div>
        <div>
          <dt>Ukupan iznos</dt>
          <dd>{rezervacija.final_price !== null && rezervacija.final_price !== undefined ? eur(Number(rezervacija.final_price)) : ''}</dd>
        </div>
      </dl>
    </div>
  );
}

function Skupina({ naslov, rezervacije, oznaka }) {
  if (rezervacije.length === 0) return null;
  return (
    <section className="mt-5">
      <h2 className="h4 mb-3">{naslov}</h2>
      <div className="d-grid gap-4">
        {rezervacije.map((r) => <Kartica key={r.reservation_id} rezervacija={r} oznaka={oznaka} />)}
      </div>
    </section>
  );
}

export default function MojeRezervacije() {
  useStyles(indexCss);

  const navigate = useNavigate();
  const { state } = useLocation();
  const [rezervacije, setRezervacije] = useState(null);
  const [greska, setGreska] = useState(false);
  const [poruka, setPoruka] = useState(() => (state && state.poruka ? { tip: 'warning', tekst: state.poruka } : null));
  const [potvrdaOdustanka, setPotvrdaOdustanka] = useState(false);
  const [radi, setRadi] = useState(false);

  const ucitaj = useCallback(
    () => getMyReservations().then((podaci) => {
      setRezervacije(podaci);
      setGreska(false);
    }).catch(() => setGreska(true)),
    []
  );

  useEffect(() => {
    ucitaj();
  }, [ucitaj]);

  const lista = rezervacije || [];
  const danas = new Date().toLocaleDateString('sv-SE');
  const blokada = lista.find((r) => r.status === 'u tijeku') || null;
  const potvrdjene = lista.filter((r) => r.status === 'potvrdena');
  const poPocetkuRastuce = (a, b) => dan(a.start_date).localeCompare(dan(b.start_date));
  const poPocetkuPadajuce = (a, b) => dan(b.start_date).localeCompare(dan(a.start_date));
  const nadolazece = potvrdjene.filter((r) => dan(r.end_date) >= danas).sort(poPocetkuRastuce);
  const prosle = potvrdjene.filter((r) => dan(r.end_date) < danas).sort(poPocetkuPadajuce);
  const otkazane = lista.filter((r) => r.status === 'otkazana').sort(poPocetkuPadajuce);

  const odustani = async () => {
    setRadi(true);
    try {
      await abandonHold(blokada.reservation_id);
      setPoruka({ tip: 'success', tekst: 'Blokada termina je uklonjena.' });
    } catch (err) {
      const kod = err && err.data ? err.data.detail : null;
      if (kod === 'already_confirmed') {
        setPoruka({ tip: 'warning', tekst: 'Rezervacija je u međuvremenu potvrđena.' });
      } else {
        setPoruka({ tip: 'danger', tekst: 'Odustajanje trenutno nije moguće. Pokušajte ponovno kasnije.' });
      }
    } finally {
      setRadi(false);
      setPotvrdaOdustanka(false);
      await ucitaj();
    }
  };

  return (
    <main className="pregled">
      <PublicHeader />

      <div className="container py-5">
        <h1 className="mb-4">Moje rezervacije</h1>

        {poruka && (
          <div className={`alert alert-${poruka.tip} alert-dismissible`} role="status">
            {poruka.tekst}
            <button type="button" className="btn-close" aria-label="Zatvori" onClick={() => setPoruka(null)} />
          </div>
        )}

        {greska && (
          <p className="text-danger">Rezervacije se trenutno ne mogu učitati. Osvježite stranicu ili pokušajte kasnije.</p>
        )}

        {!greska && rezervacije === null && <Ucitavanje />}

        {!greska && rezervacije !== null && lista.length === 0 && (
          <div className="p-4 border rounded-4 bg-white shadow-sm">
            <p>Još nemate nijednu rezervaciju.</p>
            <Link to="/plovila" className="btn pregled-btn">Pretražite plovila</Link>
          </div>
        )}

        {!greska && blokada && (
          <div className="mb-4">
            <BlokadaUTijeku
              blokada={blokada}
              radi={radi}
              onNastavi={() => navigate(`/rezervacija/${blokada.ship_id}?nastavak=1`)}
              onOdustani={() => setPotvrdaOdustanka(true)}
              onIsteklo={ucitaj}
            />
          </div>
        )}

        {!greska && (
          <>
            <Skupina naslov="Nadolazeće rezervacije" rezervacije={nadolazece} oznaka={{ tekst: 'Potvrđena', klasa: 'text-bg-success' }} />
            <Skupina naslov="Prošle rezervacije" rezervacije={prosle} oznaka={{ tekst: 'Završeno', klasa: 'text-bg-secondary' }} />
            <Skupina naslov="Otkazane rezervacije" rezervacije={otkazane} oznaka={{ tekst: 'Otkazana', klasa: 'text-bg-danger' }} />
          </>
        )}
      </div>

      <PregledModal
        show={potvrdaOdustanka}
        onClose={() => setPotvrdaOdustanka(false)}
        naslov="Odustajanje od rezervacije"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setPotvrdaOdustanka(false)} disabled={radi}>
              Natrag
            </button>
            <button type="button" className="btn btn-danger px-4" onClick={odustani} disabled={radi}>
              {radi ? 'Brišem…' : 'Da, odustani'}
            </button>
          </>
        }
      >
        Blokada termina bit će uklonjena, a termin će ponovno biti slobodan. Ova radnja je nepovratna.
      </PregledModal>

      <PublicFooter />
    </main>
  );
}