import { useEffect, useRef, useState } from 'react';
import { eur } from '../utils/format';

const rijecDana = (n) => (n === 1 ? 'dan' : 'dana');

function dopusteneUsluge(ids, usluge) {
  if (!Array.isArray(ids)) return [];
  const dopusteni = new Set(usluge.map((u) => u.id_dodatne_usluge));
  return ids.filter((id) => dopusteni.has(id));
}

function ucitaj(kljuc, usluge) {
  try {
    const sirovo = sessionStorage.getItem(kljuc);
    if (!sirovo) return [];
    return dopusteneUsluge(JSON.parse(sirovo), usluge);
  } catch {
    return [];
  }
}

function spremi(kljuc, ids) {
  try {
    sessionStorage.setItem(kljuc, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}

function razdvoji(pocetniOdabir) {
  const ids = [];
  const nazivi = new Map();
  (Array.isArray(pocetniOdabir) ? pocetniOdabir : []).forEach((stavka) => {
    const id = Array.isArray(stavka) ? stavka[0] : stavka;
    if (!ids.includes(id)) ids.push(id);
    if (Array.isArray(stavka)) nazivi.set(id, stavka[1]);
  });
  return { ids, nazivi };
}

export default function OdabirUsluga({ usluge = [], cijenaDan, brojDana, idRezervacije, pocetniOdabir, onPromjena }) {
  const uredjivanje = pocetniOdabir !== undefined;
  const kljuc = `rezervacija-usluge-${idRezervacije}`;
  const { ids: pocetniIds, nazivi } = razdvoji(uredjivanje ? pocetniOdabir : []);
  const dostupni = new Set(usluge.map((u) => u.id_dodatne_usluge));
  const povucene = pocetniIds
    .filter((id) => !dostupni.has(id))
    .map((id) => ({ id, naziv: nazivi.get(id) || `Usluga br. ${id}` }));

  const pocetno = () => (uredjivanje ? pocetniIds : ucitaj(kljuc, usluge));
  const [stanje, setStanje] = useState(() => ({ kljuc, ids: pocetno() }));
  const naPromjenuRef = useRef(onPromjena);

  let odabrane = stanje.ids;
  if (stanje.kljuc !== kljuc) {
    odabrane = pocetno();
    setStanje({ kljuc, ids: odabrane });
  }

  useEffect(() => {
    naPromjenuRef.current = onPromjena;
  });

  useEffect(() => {
    if (!uredjivanje) spremi(kljuc, odabrane);
    if (naPromjenuRef.current) naPromjenuRef.current(odabrane);
  }, [kljuc, odabrane, uredjivanje]);

  const promijeni = (id) => {
    const sljedece = odabrane.includes(id) ? odabrane.filter((x) => x !== id) : [...odabrane, id];
    setStanje({ kljuc, ids: sljedece });
  };

  const dana = Number(brojDana) || 0;
  const najam = (Number(cijenaDan) || 0) * dana;
  const odabraneUsluge = usluge.filter((u) => odabrane.includes(u.id_dodatne_usluge));
  const uslugeUkupno = odabraneUsluge.reduce((zbroj, u) => zbroj + Number(u.cijena), 0);

  return (
    <div className="p-4 border rounded-4 bg-white shadow-sm">
      <h2 className="h4 mb-3">Dodatne usluge</h2>

      {usluge.length === 0 && povucene.length === 0 ? (
        <p className="text-muted">Za ovo plovilo nema dodatnih usluga.</p>
      ) : (
        <div className="list-group mb-3">
          {usluge.map((u) => {
            const id = `usluga-${idRezervacije}-${u.id_dodatne_usluge}`;
            return (
              <label key={u.id_dodatne_usluge} htmlFor={id} className="list-group-item d-flex align-items-center gap-3">
                <input
                  id={id}
                  type="checkbox"
                  className="form-check-input mt-0"
                  checked={odabrane.includes(u.id_dodatne_usluge)}
                  onChange={() => promijeni(u.id_dodatne_usluge)}
                />
                <span className="flex-grow-1">{u.naziv}</span>
                <span className="fw-bold">{eur(Number(u.cijena))}</span>
              </label>
            );
          })}
          {povucene.map((p) => {
            const id = `usluga-${idRezervacije}-povucena-${p.id}`;
            return (
              <label key={`povucena-${p.id}`} htmlFor={id} className="list-group-item d-flex align-items-center gap-3">
                <input
                  id={id}
                  type="checkbox"
                  className="form-check-input mt-0"
                  checked={odabrane.includes(p.id)}
                  onChange={() => promijeni(p.id)}
                />
                <span className="flex-grow-1">
                  {p.naziv}
                  <span className="d-block small text-muted">
                    Usluga više nije u ponudi i bit će uklonjena ako promijenite datume ili usluge.
                  </span>
                </span>
                <span className="badge text-bg-warning">Povučena</span>
              </label>
            );
          })}
        </div>
      )}

      <div className="border-top pt-3">
        <div className="d-flex justify-content-between">
          <span>Najam: {dana} {rijecDana(dana)} × {eur(Number(cijenaDan) || 0)}</span>
          <span>{eur(najam)}</span>
        </div>
        {odabraneUsluge.map((u) => (
          <div key={u.id_dodatne_usluge} className="d-flex justify-content-between">
            <span>{u.naziv}</span>
            <span>{eur(Number(u.cijena))}</span>
          </div>
        ))}
        <div className="d-flex justify-content-between align-items-baseline mt-2">
          <strong>Ukupno</strong>
          <strong className="fs-4">{eur(najam + uslugeUkupno)}</strong>
        </div>
        <p className="small text-muted mt-2 mb-0">
          Prikazani iznos je informativan. Konačnu cijenu izračunava poslužitelj pri potvrdi rezervacije.
        </p>
      </div>
    </div>
  );
}
