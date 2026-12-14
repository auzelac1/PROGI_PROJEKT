import { useState } from 'react';
import PregledModal from './PregledModal';
import useOtkazTok from '../hooks/useOtkazTok';
import { addUnavailability } from '../services/adminFleetServices';

export default function NedostupnostModal({ show, onClose, idBrod, onSpremljeno }) {
  const [danas] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [datumOd, setDatumOd] = useState('');
  const [datumDo, setDatumDo] = useState('');
  const [razlog, setRazlog] = useState('');
  const [greska, setGreska] = useState('');
  const [radi, setRadi] = useState(false);

  const zatvori = () => {
    setDatumOd('');
    setDatumDo('');
    setRazlog('');
    setGreska('');
    onClose();
  };

  const tok = useOtkazTok('Potvrda otkaza rezervacija', () => {
    zatvori();
    if (onSpremljeno) onSpremljeno();
  });

  const posalji = async (e) => {
    e.preventDefault();
    const tekst = razlog.trim();
    if (!datumOd || !datumDo || !tekst) {
      setGreska('Ispunite datum od, datum do i razlog.');
      return;
    }
    if (datumOd < danas) {
      setGreska('Datum od ne može biti u prošlosti.');
      return;
    }
    if (datumOd > datumDo) {
      setGreska('Datum od ne može biti kasniji od datuma do.');
      return;
    }
    setGreska('');
    setRadi(true);
    const ishod = await tok.pokreni(
      (potvrdjene) => addUnavailability(idBrod, {
        datum_od: datumOd,
        datum_do: datumDo,
        razlog: tekst,
        ...(potvrdjene ? { potvrdjene_rezervacije: potvrdjene } : {})
      }),
      tekst
    );
    setRadi(false);
    if (!ishod.ok && ishod.greska) setGreska(ishod.greska);
  };

  return (
    <>
      <PregledModal
        show={show && !tok.potvrdaOtvorena}
        onClose={zatvori}
        naslov="Evidentiraj nedostupnost"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={zatvori} disabled={radi}>Odustani</button>
            <button type="submit" form="nedostupnost-forma" className="btn pregled-btn px-4" disabled={radi}>
              {radi ? 'Spremam…' : 'Spremi'}
            </button>
          </>
        }
      >
        <form id="nedostupnost-forma" onSubmit={posalji} noValidate>
          {greska && <div className="alert alert-danger" role="alert">{greska}</div>}
          <div className="row g-3">
            <div className="col-md-6">
              <label htmlFor="nedostupnost-od" className="form-label fw-semibold">Datum od</label>
              <input
                id="nedostupnost-od"
                type="date"
                className="form-control"
                min={danas}
                max={datumDo || undefined}
                value={datumOd}
                onChange={(e) => setDatumOd(e.target.value)}
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="nedostupnost-do" className="form-label fw-semibold">Datum do</label>
              <input
                id="nedostupnost-do"
                type="date"
                className="form-control"
                min={datumOd || danas}
                value={datumDo}
                onChange={(e) => setDatumDo(e.target.value)}
              />
            </div>
            <div className="col-12">
              <label htmlFor="nedostupnost-razlog" className="form-label fw-semibold">Razlog</label>
              <input
                id="nedostupnost-razlog"
                type="text"
                className="form-control"
                placeholder="npr. Servis motora"
                value={razlog}
                onChange={(e) => setRazlog(e.target.value)}
              />
            </div>
          </div>
        </form>
      </PregledModal>
      {tok.prikaz}
    </>
  );
}
