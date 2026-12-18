import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import ShipImage from '../components/ShipImage';
import PortsMap from '../components/PortsMap';
import PrijavaModal from '../components/PrijavaModal';
import NedostupnostModal from '../components/NedostupnostModal';
import PhotoEditor from '../components/PhotoEditor';
import PregledModal from '../components/PregledModal';
import Ucitavanje from '../components/Ucitavanje';
import useOtkazTok from '../hooks/useOtkazTok';
import { eur } from '../utils/format';
import { porukaGreske } from '../utils/greske';
import { useProfileContext } from '../contexts/ProfileContext';

import { useStyles } from '../useStyles';
import indexCss from '../styles/index.css?url';
import { getBoat, getPorts } from '../services/fleetServices';
import { getAdminBoat, updateBoat, setBoatStatus } from '../services/adminFleetServices';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

const vrijeme = (v) => (v ? String(v).slice(0, 5) : '');
const broj = (v) => (Number.isNaN(Number(v)) ? v : Number(v));
const datum = (d) => new Date(d).toLocaleDateString('hr-HR');
const RAZLOG_DEAKTIVACIJE = 'Plovilo je povučeno iz flote.';
const klasa = (greska) => 'form-control' + (greska ? ' is-invalid' : '');

function Polje({ id, oznaka, greska, kolona = 'col-md-6', children }) {
  return (
    <div className={kolona}>
      <label htmlFor={id} className="form-label fw-semibold">{oznaka}</label>
      {children}
      {greska && <div className="invalid-feedback d-block">{greska}</div>}
    </div>
  );
}

function validiraj(forma) {
  const g = {};
  if (!forma.naziv.trim()) g.naziv = 'Unesite naziv plovila.';
  const godina = Number(forma.godina_proizvodnje);
  if (!Number.isInteger(godina) || godina < 1950 || godina > new Date().getFullYear() + 1) {
    g.godina_proizvodnje = 'Unesite ispravnu godinu proizvodnje.';
  }
  if (!forma.id_luka) g.id_luka = 'Odaberite matičnu luku.';
  const cijena = Number(forma.cijena_dan);
  if (forma.cijena_dan === '' || Number.isNaN(cijena) || cijena < 0) g.cijena_dan = 'Cijena ne smije biti negativna.';
  if (!forma.vrijeme_preuzimanja) g.vrijeme_preuzimanja = 'Unesite vrijeme preuzimanja.';
  if (forma.vrijeme_preuzimanja < "06:00" || forma.vrijeme_preuzimanja > "18:00") g.vrijeme_preuzimanja = 'Vrijeme preuzimanja mora biti između 6:00 i 18:00.'
  if (!forma.vrijeme_povratka) g.vrijeme_povratka = 'Unesite vrijeme povratka.';
  if (forma.vrijeme_povratka > "22:00" || forma.vrijeme_povratka < "10:00") g.vrijeme_povratka = 'Vrijeme povratka mora biti između 10:00 i 22:00';
  if (forma.vrijeme_preuzimanja && forma.vrijeme_povratka && forma.vrijeme_preuzimanja >= forma.vrijeme_povratka) {
    g.vrijeme_preuzimanja = 'Vrijeme preuzimanja mora biti prije vremena povrata.';
  }
  return g;
}

export default function ShipDetailsPage() {
  useStyles(indexCss);

  const location = useLocation();
  const { date_from, date_to, num_of_people } = location.state || {};

  const { loggedUser } = useProfileContext();
  const uloga = loggedUser ? loggedUser.uloga : 'korisnik';
  const jeAdmin = uloga === 'admin';
  const jeKlijent = uloga === 'klijent';
  const jeGost = uloga === 'korisnik';
  const mozeRezervirati = jeGost || jeKlijent;

  const { id } = useParams();
  const navigate = useNavigate();
  const [ship, setShip] = useState(undefined);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const [pitajPrijavu, setPitajPrijavu] = useState(false);
  const [poruka, setPoruka] = useState(null);
  const [uredjivanje, setUredjivanje] = useState(false);
  const [forma, setForma] = useState(null);
  const [greske, setGreske] = useState({});
  const [greskaForme, setGreskaForme] = useState('');
  const [smetajuce, setSmetajuce] = useState([]);
  const [spremanje, setSpremanje] = useState(false);
  const [luke, setLuke] = useState([]);
  const [nedostupnost, setNedostupnost] = useState(false);
  const [fotoModal, setFotoModal] = useState(false);
  const akcija = useRef(true);

  const dohvati = useCallback(() => (jeAdmin ? getAdminBoat(id) : getBoat(id)), [jeAdmin, id]);

  const osvjezi = () => dohvati().then(setShip).catch(() => setError(true));

  const statusTok = useOtkazTok('Potvrda deaktivacije plovila', () => {
    osvjezi();
    setPoruka({ tip: 'success', tekst: akcija.current ? 'Plovilo je aktivirano.' : 'Plovilo je deaktivirano.' });
  });

  useEffect(() => {
    setShip(undefined);
    setActive(0);
    setError(false);
    setUredjivanje(false);
    setPoruka(null);
    dohvati().then(setShip).catch((err) => {
      if (err && err.status === 404) setShip(null);
      else setError(true);
    });
  }, [dohvati]);

  if (error) return <main className="pregled section"><div className="container"><p className="text-danger">Plovilo se trenutno ne može učitati. Pokušajte ponovno kasnije.</p></div></main>;
  if (ship === undefined) return <main className="pregled section"><div className="container"><Ucitavanje /></div></main>;
  if (ship === null) {
    return (
      <main className="pregled section"><div className="container">
        <h1 className="h3">Plovilo nije pronađeno</h1>
        <p>Možda je uklonjeno iz ponude. <Link to="/plovila">Pogledajte cijeli katalog</Link>.</p>
      </div></main>
    );
  }

  const neaktivno = ship.basics.aktivan === false;

  const query = new URLSearchParams();
  if (date_from !== null) {
    query.append('date_from', date_from);
  }
  if (date_to !== null) {
    query.append('date_to', date_to);
  }
  if (num_of_people !== null) {
    query.append('num_of_people', num_of_people);
  }

  const rezerviraj = () => (jeKlijent ? navigate(`/rezervacija/${ship.basics.id_brod}${query.toString() ? `?${query}` : ''}`) : setPitajPrijavu(true));

  const promijeniStatus = async (aktivan) => {
    setPoruka(null);
    akcija.current = aktivan;
    const ishod = await statusTok.pokreni(
      (potvrdjene) => setBoatStatus(ship.basics.id_brod, {
        aktivan,
        ...(potvrdjene ? { potvrdjene_rezervacije: potvrdjene } : {})
      }),
      RAZLOG_DEAKTIVACIJE
    );
    if (!ishod.ok && ishod.greska) setPoruka({ tip: 'danger', tekst: ishod.greska });
  };

  const zapocniUredjivanje = () => {
    setForma({
      naziv: ship.basics.naziv,
      godina_proizvodnje: String(ship.basics.godina_proizvodnje),
      id_luka: String(ship.port.id_luka),
      cijena_dan: String(ship.basics.cijena_dan),
      vrijeme_preuzimanja: vrijeme(ship.basics.vrijeme_preuzimanja),
      vrijeme_povratka: vrijeme(ship.basics.vrijeme_povratka)
    });
    setGreske({});
    setGreskaForme('');
    setSmetajuce([]);
    setPoruka(null);
    setUredjivanje(true);
    getPorts().then(setLuke).catch(() => {});
  };

  const odustani = () => {
    setUredjivanje(false);
    setForma(null);
    setGreske({});
    setGreskaForme('');
    setSmetajuce([]);
  };

  const promijeni = (polje) => (e) => setForma((f) => ({ ...f, [polje]: e.target.value }));

  const spremi = async (e) => {
    e.preventDefault();
    const g = validiraj(forma);
    setGreske(g);
    if (Object.keys(g).length > 0) return;

    const original = {
      naziv: ship.basics.naziv,
      godina_proizvodnje: Number(ship.basics.godina_proizvodnje),
      id_luka: broj(ship.port.id_luka),
      cijena_dan: Number(ship.basics.cijena_dan),
      vrijeme_preuzimanja: vrijeme(ship.basics.vrijeme_preuzimanja),
      vrijeme_povratka: vrijeme(ship.basics.vrijeme_povratka)
    };
    const nova = {
      naziv: forma.naziv.trim(),
      godina_proizvodnje: Number(forma.godina_proizvodnje),
      id_luka: broj(forma.id_luka),
      cijena_dan: Number(forma.cijena_dan),
      vrijeme_preuzimanja: forma.vrijeme_preuzimanja,
      vrijeme_povratka: forma.vrijeme_povratka
    };
    const izmjene = {};
    Object.keys(nova).forEach((k) => {
      if (nova[k] !== original[k]) izmjene[k] = nova[k];
    });
    if (Object.keys(izmjene).length === 0) {
      odustani();
      return;
    }

    setSpremanje(true);
    setGreskaForme('');
    setSmetajuce([]);
    try {
      await updateBoat(ship.basics.id_brod, izmjene);
      odustani();
      setPoruka({ tip: 'success', tekst: 'Promjene su spremljene.' });
      await osvjezi();
    } catch (err) {
      const lista = err.status === 409 && err.data ? (err.data.rezervacije || (err.data.detail && err.data.detail.rezervacije)) : null;
      if (lista) {
        setSmetajuce(lista);
        setGreskaForme('Matična luka ne može se promijeniti jer plovilo ima buduće potvrđene rezervacije ili rezervacije u tijeku.');
      } else {
        setGreskaForme(porukaGreske(err));
      }
    } finally {
      setSpremanje(false);
    }
  };

  const naFotografije = (photos) => {
    setShip((s) => ({ ...s, photos }));
    setActive((a) => Math.max(0, Math.min(a, photos.length - 1)));
  };

  const modelSpecs = [
    ['Vrsta', ship.model.tip],
    ['Proizvođač i model', `${ship.model.proizvodjac} ${ship.model.model}`],
    ['Kapacitet', `${ship.model.kapacitet} osoba`],
    ['Kabine', ship.model.broj_kabina],
    ['Ležajevi', ship.model.broj_lezajeva]
  ];

  const specs = [
    ...modelSpecs.slice(0, 2),
    ['Godina proizvodnje', ship.basics.godina_proizvodnje],
    ...modelSpecs.slice(2),
    ['Matična luka', ship.port.ime_luka],
    ...(ship.basics.vrijeme_preuzimanja ? [['Vrijeme preuzimanja', vrijeme(ship.basics.vrijeme_preuzimanja)]] : []),
    ...(ship.basics.vrijeme_povratka ? [['Vrijeme povratka', vrijeme(ship.basics.vrijeme_povratka)]] : [])
  ];

  const popisLuka = luke.length > 0 ? luke : [ship.port];

  return (
    <main className="pregled">
      <PublicHeader />

      <div className="container py-5">
        <nav aria-label="Navigacija" className="mb-3">
          <button type="button" onClick={() => navigate(-1)} className="btn btn-sm btn-outline-secondary back-link">
            <span className="me-1">&lsaquo;&nbsp;</span> Natrag
          </button>
        </nav>

        {poruka && (
          <div className={`alert alert-${poruka.tip} alert-dismissible`} role="status">
            {poruka.tekst}
            <button type="button" className="btn-close" aria-label="Zatvori" onClick={() => setPoruka(null)} />
          </div>
        )}

        <div className="row g-4">
          <div className="col-lg-8">
            <ShipImage src={ship.photos[active]?.url_foto} alt={ship.basics.naziv} className="gallery-main" />
            {ship.photos.length > 1 && (
              <div className="gallery-thumbs">
                {ship.photos.map((photo, i) => (
                  <button key={photo.url_foto} type="button" className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Fotografija ${i + 1}`}>
                    <ShipImage src={photo.url_foto} alt="" />
                  </button>
                ))}
              </div>
            )}
            {jeAdmin && (
              <div className="mt-3">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setFotoModal(true)}>Uredi fotografije</button>
              </div>
            )}

            <h1 className="mt-4">
              {ship.basics.naziv}
              {neaktivno && <span className="badge text-bg-danger ms-3 fs-6 align-middle">Neaktivno</span>}
            </h1>
            <p className="text-muted">{ship.model.tip}, matična luka {ship.port.ime_luka}</p>

            <div className="p-4 border rounded-4 bg-white shadow-sm mt-4">
              <h2 className="h4 mb-3">Osnovni podaci</h2>
              {!uredjivanje ? (
                <>
                  <dl className="specs mb-0">{specs.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
                  {jeAdmin && (
                    <div className="mt-4">
                      <button type="button" className="btn btn-outline-secondary" onClick={zapocniUredjivanje}>Uredi</button>
                    </div>
                  )}
                </>
              ) : (
                <form onSubmit={spremi} noValidate>
                  {greskaForme && (
                    <div className="alert alert-danger" role="alert">
                      {greskaForme}
                      {smetajuce.length > 0 && (
                        <ul className="mb-0 mt-2">
                          {smetajuce.map((r) => (
                            <li key={r.id_rezervacije}>
                              {r.ime} {r.prezime}, {datum(r.datum_preuzimanja)} – {datum(r.datum_povratka)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  <div className="row g-3">
                    <Polje id="u-naziv" oznaka="Naziv" greska={greske.naziv} kolona="col-12">
                      <input id="u-naziv" type="text" className={klasa(greske.naziv)} value={forma.naziv} onChange={promijeni('naziv')} />
                    </Polje>
                    <Polje id="u-godina" oznaka="Godina proizvodnje" greska={greske.godina_proizvodnje}>
                      <input id="u-godina" type="number" className={klasa(greske.godina_proizvodnje)} value={forma.godina_proizvodnje} onChange={promijeni('godina_proizvodnje')} />
                    </Polje>
                    <Polje id="u-luka" oznaka="Matična luka" greska={greske.id_luka}>
                      <select id="u-luka" className={'form-select' + (greske.id_luka ? ' is-invalid' : '')} value={forma.id_luka} onChange={promijeni('id_luka')}>
                        {popisLuka.map((p) => <option key={p.id_luka} value={String(p.id_luka)}>{p.ime_luka}</option>)}
                      </select>
                    </Polje>
                    <Polje id="u-cijena" oznaka="Cijena po danu" greska={greske.cijena_dan}>
                      <div className="input-group">
                        <input id="u-cijena" type="number" min="0" step="10" className={klasa(greske.cijena_dan)} value={forma.cijena_dan} onChange={promijeni('cijena_dan')} />
                        <span className="input-group-text">€</span>
                      </div>
                    </Polje>
                    <Polje id="u-preuzimanje" oznaka="Vrijeme preuzimanja" greska={greske.vrijeme_preuzimanja} kolona="col-6 col-md-3">
                      <input id="u-preuzimanje" type="time" className={klasa(greske.vrijeme_preuzimanja)} value={forma.vrijeme_preuzimanja} onChange={promijeni('vrijeme_preuzimanja')} />
                    </Polje>
                    <Polje id="u-povrat" oznaka="Vrijeme povratka" greska={greske.vrijeme_povratka} kolona="col-6 col-md-3">
                      <input id="u-povrat" type="time" className={klasa(greske.vrijeme_povratka)} value={forma.vrijeme_povratka} onChange={promijeni('vrijeme_povratka')} />
                    </Polje>
                  </div>

                  <h3 className="h6 text-muted mt-4 mb-3">Podaci modela (samo za čitanje)</h3>
                  <dl className="specs mb-0">{modelSpecs.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>

                  <div className="d-flex gap-2 mt-4">
                    <button type="submit" className="btn pregled-btn px-4" disabled={spremanje}>{spremanje ? 'Spremam…' : 'Spremi'}</button>
                    <button type="button" className="btn btn-outline-secondary px-4" onClick={odustani} disabled={spremanje}>Odustani</button>
                  </div>
                </form>
              )}
            </div>

            {ship.equipment.length > 0 && <div className="p-4 border rounded-4 bg-white shadow-sm mt-4">
              <h2 className="h4 mb-3">Oprema</h2>
              <ul className="equip mb-0">{ship.equipment.map((o) => <li key={o.id_opreme}>{o.naziv}</li>)}</ul>
            </div>}

            {ship.services.length > 0 && <div className="p-4 border rounded-4 bg-white shadow-sm mt-4">
              <h2 className="h4 mb-3">Dodatne usluge</h2>
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead><tr><th>Usluga</th><th className="text-end">Cijena (jednokratno)</th></tr></thead>
                  <tbody>{ship.services.map((u) => <tr key={u.id_dodatne_usluge}><td>{u.naziv}</td><td className="text-end fw-bold">{eur(u.cijena)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>}

            <div className="p-4 border rounded-4 bg-white shadow-sm mt-4">
              <h2 className="h4 mb-3">Lokacija preuzimanja</h2>
              <PortsMap ports={[ship.port]} zoom={11} height={320} />
            </div>
          </div>

          <div className="col-lg-4">
            <aside className="booking-card">
              <div><span className="ship-price big">{eur(ship.basics.cijena_dan)}</span> <span className="ship-price-day">po danu</span></div>
              <p className="small text-muted mt-1">Najkraći najam je 1 dan. Dodatne usluge naplaćuju se jednokratno.</p>

              {jeAdmin ? (
                <div className="d-grid gap-2 mt-3">
                  <button type="button" className="btn btn-lg pregled-btn" onClick={() => setNedostupnost(true)}>Evidentiraj nedostupnost</button>
                  <button
                    type="button"
                    className={`btn btn-lg ${neaktivno ? 'btn-outline-secondary' : 'btn-outline-danger'}`}
                    onClick={() => promijeniStatus(neaktivno)}
                    disabled={statusTok.radi}
                  >
                    {neaktivno ? 'Aktiviraj' : 'Deaktiviraj'}
                  </button>
                </div>
              ) : mozeRezervirati ? (
                <>
                  <button type="button" className="btn btn-lg pregled-btn w-100 mt-3" onClick={rezerviraj}>Rezerviraj</button>
                  {jeGost && <p className="small text-muted mt-2 mb-0">Za rezervaciju je potrebna prijava.</p>}
                </>
              ) : (
                <p className="small text-muted mt-3 mb-0">Rezervaciju može izraditi samo klijent. Za rezervaciju se prijavite klijentskim računom.</p>
              )}
            </aside>
          </div>
        </div>
      </div>

      <PrijavaModal show={pitajPrijavu} onClose={() => setPitajPrijavu(false)} />

      {jeAdmin && (
        <NedostupnostModal
          show={nedostupnost}
          onClose={() => setNedostupnost(false)}
          idBrod={ship.basics.id_brod}
          onSpremljeno={() => {
            osvjezi();
            setPoruka({ tip: 'success', tekst: 'Razdoblje nedostupnosti je spremljeno.' });
          }}
        />
      )}

      {jeAdmin && (
        <PregledModal
          show={fotoModal}
          onClose={() => setFotoModal(false)}
          naslov="Uredi fotografije"
          velik
          footer={<button type="button" className="btn btn-outline-secondary" onClick={() => setFotoModal(false)}>Zatvori</button>}
        >
          <PhotoEditor idBrod={ship.basics.id_brod} fotografije={ship.photos} onFotografije={naFotografije} />
        </PregledModal>
      )}

      {statusTok.prikaz}
      <PublicFooter />
    </main>
  );
}