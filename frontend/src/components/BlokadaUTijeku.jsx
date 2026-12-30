import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { datum } from '../utils/datumi';

function preostaloSekundi(expires) {
  return Math.max(0, Math.floor((new Date(expires).getTime() - Date.now()) / 1000));
}

function oblik(sekunde) {
  const m = Math.floor(sekunde / 60);
  const s = sekunde % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function BlokadaUTijeku({ blokada, samoPoruka = false, radi = false, onNastavi, onOdustani, onIsteklo }) {
  const [preostalo, setPreostalo] = useState(() => preostaloSekundi(blokada.expires));
  const naIstekuRef = useRef(onIsteklo);

  useEffect(() => {
    naIstekuRef.current = onIsteklo;
  });

  useEffect(() => {
    const id = setInterval(() => {
      const ostalo = preostaloSekundi(blokada.expires);
      setPreostalo(ostalo);
      if (ostalo === 0) {
        clearInterval(id);
        if (naIstekuRef.current) naIstekuRef.current();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [blokada.expires]);

  const istekla = preostalo === 0;
  const termin = `${datum(blokada.start_date)} – ${datum(blokada.end_date)}`;

  return (
    <div className="p-4 border border-2 border-warning rounded-4 bg-white shadow-sm">
      <h2 className="h4 mb-3">Rezervacija u tijeku</h2>

      {samoPoruka ? (
        <>
          <p>
            {istekla
              ? 'Vaša blokada termina je istekla.'
              : `Imate rezervaciju u tijeku (${blokada.ship_name}, ${termin}, preostalo ${oblik(preostalo)}). Dovršite je ili odustanite od nje u Mojim rezervacijama.`}
          </p>
          <Link to="/my-reservations" className="btn pregled-btn mt-2">Moje rezervacije</Link>
        </>
      ) : (
        <>
          <dl className="specs mb-3">
            <div><dt>Plovilo</dt><dd>{blokada.ship_name}</dd></div>
            {blokada.port_name && <div><dt>Matična luka</dt><dd>{blokada.port_name}</dd></div>}
            <div><dt>Termin</dt><dd>{termin}</dd></div>
            <div><dt>Broj osoba</dt><dd>{blokada.num_of_people}</dd></div>
            <div>
              <dt>Preostalo vrijeme</dt>
              <dd>{istekla ? 'Blokada je istekla.' : oblik(preostalo)}</dd>
            </div>
          </dl>
          <div className="d-flex flex-wrap gap-2">
            {!istekla && (
              <button type="button" className="btn pregled-btn px-4" onClick={onNastavi} disabled={radi}>
                Nastavi rezervaciju
              </button>
            )}
            <button type="button" className="btn btn-outline-danger px-4" onClick={onOdustani} disabled={radi}>
              Odustani
            </button>
          </div>
        </>
      )}
    </div>
  );
}
