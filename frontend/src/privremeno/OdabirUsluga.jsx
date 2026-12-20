import { useEffect, useState } from 'react';

import { eur } from '../utils/format';

function procitaj(kljuc) {
  try {
    const spremljeno = sessionStorage.getItem(kljuc);
    return spremljeno ? JSON.parse(spremljeno) : [];
  } catch {
    return [];
  }
}

export default function OdabirUsluga({ usluge, idRezervacije, onPromjena }) {
  const kljuc = 'rezervacija-usluge-' + idRezervacije;
  const [odabrano, setOdabrano] = useState(() => procitaj(kljuc));

  useEffect(() => {
    try {
      sessionStorage.setItem(kljuc, JSON.stringify(odabrano));
    } catch {
      return;
    }
  }, [kljuc, odabrano]);

  useEffect(() => {
    onPromjena(odabrano);
  }, [odabrano, onPromjena]);

  const promijeni = (idUsluge) => {
    setOdabrano((prethodno) =>
      prethodno.includes(idUsluge)
        ? prethodno.filter((x) => x !== idUsluge)
        : [...prethodno, idUsluge]
    );
  };

  if (usluge.length === 0) return null;

  return (
    <div className='mb-3'>
      <h2 className='h5'>Dodatne usluge</h2>
      {usluge.map((usluga) => (
        <div className='form-check' key={usluga.id_dodatne_usluge}>
          <input
            className='form-check-input'
            type='checkbox'
            id={'usluga-' + usluga.id_dodatne_usluge}
            checked={odabrano.includes(usluga.id_dodatne_usluge)}
            onChange={() => promijeni(usluga.id_dodatne_usluge)}
          />
          <label className='form-check-label' htmlFor={'usluga-' + usluga.id_dodatne_usluge}>
            {usluga.naziv + ' (' + eur(usluga.cijena) + ')'}
          </label>
        </div>
      ))}
    </div>
  );
}