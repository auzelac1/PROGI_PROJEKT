import { useState } from 'react';
import Alert from './Alert';

export default function ModelStavkeEditor({ vrsta, stavke, ponuda, onChange }) {
  const jeUsluga = vrsta === 'usluge';
  const idKey = jeUsluga ? 'id_dodatne_usluge' : 'id_opreme';
  const [odabrano, setOdabrano] = useState('');
  const [noviNaziv, setNoviNaziv] = useState('');
  const [novaCijena, setNovaCijena] = useState('');
  const [greska, setGreska] = useState('');
  const [greskaPokusaj, setGreskaPokusaj] = useState(0);
  const prikaziGresku = (poruka) => {
    setGreska(poruka);
    setGreskaPokusaj((attempt) => attempt + 1);
  };

  const slobodne = ponuda.filter((p) => !stavke.some((s) => s[idKey] === p[idKey]));

  const ocistiUnos = () => {
    setOdabrano('');
    setNoviNaziv('');
    setNovaCijena('');
    setGreska('');
  };

  const cijenaJeIspravna = () => {
    if (!jeUsluga) return true;
    return novaCijena !== '' && Number(novaCijena) >= 0;
  };

  const dodajIzPopisa = () => {
    const stavka = ponuda.find((p) => String(p[idKey]) === odabrano);
    if (!stavka) {
      prikaziGresku('Odaberite stavku iz popisa.');
      return;
    }
    if (!cijenaJeIspravna()) {
      prikaziGresku('Unesite cijenu usluge.');
      return;
    }
    const nova = { [idKey]: stavka[idKey], naziv: stavka.naziv };
    if (jeUsluga) nova.cijena = Number(novaCijena);
    onChange([...stavke, nova]);
    ocistiUnos();
  };

  const dodajNovu = () => {
    const naziv = noviNaziv.trim();
    if (naziv === '') {
      prikaziGresku('Unesite naziv.');
      return;
    }
    const postoji = [...stavke, ...ponuda].some(
      (s) => s.naziv.toLowerCase() === naziv.toLowerCase()
    );
    if (postoji) {
      prikaziGresku('Stavka s tim nazivom već postoji.');
      return;
    }
    if (!cijenaJeIspravna()) {
      prikaziGresku('Unesite cijenu usluge.');
      return;
    }
    const nova = { naziv };
    if (jeUsluga) nova.cijena = Number(novaCijena);
    onChange([...stavke, nova]);
    ocistiUnos();
  };

  const promijeniCijenu = (index, vrijednost) => {
    onChange(
      stavke.map((s, i) =>
        i === index ? { ...s, cijena: vrijednost === '' ? '' : Number(vrijednost) } : s
      )
    );
  };

  const ukloni = (index) => {
    onChange(stavke.filter((_, i) => i !== index));
  };

  return (
    <div>
      {stavke.length === 0 && <p className='text-muted'>Nema stavki.</p>}
      <ul className='list-group mb-3'>
        {stavke.map((s, i) => (
          <li
            key={s[idKey] ?? 'nova-' + s.naziv}
            className='list-group-item d-flex align-items-center gap-2'
          >
            <span className='flex-grow-1'>{s.naziv}</span>
            {jeUsluga && (
              <div className='input-group input-group-sm w-auto'>
                <input
                  type='number'
                  min='0'
                  step='10'
                  className='form-control'
                  style={{ width: '6rem' }}
                  value={s.cijena}
                  onChange={(e) => promijeniCijenu(i, e.target.value)}
                />
                <span className='input-group-text'>€</span>
              </div>
            )}
            <button
              type='button'
              className='btn btn-outline-danger btn-sm'
              onClick={() => ukloni(i)}
            >
              Ukloni
            </button>
          </li>
        ))}
      </ul>

      <div className='border rounded-4 p-3'>
        <div className='row g-2 align-items-end'>
          <div className='col-md-6'>
            <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Iz popisa</label>
            <div className='input-group border rounded-3 p-1 bg-light'>
              <select
                className='form-select border-0 bg-transparent shadow-none px-1'
                value={odabrano}
                onChange={(e) => setOdabrano(e.target.value)}
              >
                <option value=''>Odaberite…</option>
                {slobodne.map((p) => (
                  <option key={p[idKey]} value={p[idKey]}>
                    {p.naziv}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className='col-md-6'>
            <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Novi naziv</label>
            <div className='input-group border rounded-3 p-1 bg-light'>
              <input
                type='text'
                className='form-control border-0 bg-transparent shadow-none px-1'
                placeholder={jeUsluga ? 'npr. Ronilačka oprema' : 'npr. Klima uređaj'}
                value={noviNaziv}
                onChange={(e) => setNoviNaziv(e.target.value)}
              />
            </div>
          </div>
          {jeUsluga && (
            <div className='col-md-4'>
              <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Cijena (€)</label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <input
                  type='number'
                  min='0'
                  step='10'
                  className='form-control border-0 bg-transparent shadow-none px-1'
                  value={novaCijena}
                  onChange={(e) => setNovaCijena(e.target.value)}
                />
              </div>
            </div>
          )}
          <div className='col-12 d-flex gap-2'>
            <button
              type='button'
              className='btn btn-primary btn-sm'
              onClick={dodajIzPopisa}
            >
              Dodaj iz popisa
            </button>
            <button
              type='button'
              className='btn btn-outline-secondary back-link btn-sm'
              onClick={dodajNovu}
            >
              Dodaj novu
            </button>
          </div>
        </div>
        {greska && <Alert key={greskaPokusaj} focusOnMount alertType="danger" alertText={greska} onClose={() => setGreska('')} />}
      </div>
    </div>
  );
}