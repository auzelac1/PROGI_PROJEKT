import { deletePhoto, setCoverPhoto, uploadPhotos } from '../services/adminFleetServices';
import Alert from './Alert';
import { useState } from 'react';

const PRAZNO = [];
const DOZVOLJENI_TIPOVI = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PO_SLICI = 3 * 1024 * 1024;
const MAX_UKUPNO = 4 * 1024 * 1024;
const MAX_BROJ = 10;
const pregledi = new WeakMap();

function pregled(datoteka) {
  if (!pregledi.has(datoteka)) {
    pregledi.set(datoteka, URL.createObjectURL(datoteka));
  }
  return pregledi.get(datoteka);
}

function ukloniPregled(datoteka) {
  if (pregledi.has(datoteka)) {
    URL.revokeObjectURL(pregledi.get(datoteka));
    pregledi.delete(datoteka);
  }
}

function poruka(greska) {
  if (greska && greska.data && typeof greska.data.detail === 'string') {
    return greska.data.detail;
  }
  return greska && greska.message ? greska.message : 'Došlo je do pogreške.';
}

export default function PhotoEditor({
  idBrod = null,
  fotografije = PRAZNO,
  datoteke = PRAZNO,
  onFotografije,
  onDatoteke
}) {
  const postojece = idBrod !== null;
  const [radi, setRadi] = useState(false);
  const [greska, setGreska] = useState('');
  const [greskaPokusaj, setGreskaPokusaj] = useState(0);
  const prikaziGresku = (poruka) => {
    setGreska(poruka);
    setGreskaPokusaj((attempt) => attempt + 1);
  };

  const stavke = postojece
    ? fotografije.map((f) => ({ kljuc: f.url_foto, src: f.url_foto }))
    : datoteke.map((d, i) => ({
        kljuc: d.name + '-' + d.lastModified + '-' + i,
        src: pregled(d)
      }));

  const provjeri = (nove) => {
    const sve = postojece ? nove : [...datoteke, ...nove];
    if (sve.length > MAX_BROJ) {
      return 'Najviše 10 fotografija odjednom.';
    }
    for (const d of nove) {
      if (!DOZVOLJENI_TIPOVI.includes(d.type)) {
        return 'Dopuštene su samo JPG, PNG i WebP fotografije.';
      }
      if (d.size > MAX_PO_SLICI) {
        return 'Svaka fotografija smije imati najviše 3 MiB.';
      }
    }
    if (sve.reduce((zbroj, d) => zbroj + d.size, 0) > MAX_UKUPNO) {
      return 'Ukupna veličina fotografija smije biti najviše 4 MiB.';
    }
    return '';
  };

  const odaberi = async (e) => {
    const nove = Array.from(e.target.files);
    e.target.value = '';
    if (nove.length === 0) return;
    const problem = provjeri(nove);
    if (problem) {
      prikaziGresku(problem);
      return;
    }
    setGreska('');
    if (!postojece) {
      onDatoteke([...datoteke, ...nove]);
      return;
    }
    setRadi(true);
    try {
      const odgovor = await uploadPhotos(idBrod, nove);
      onFotografije(odgovor.photos);
    } catch (err) {
      prikaziGresku(poruka(err));
    } finally {
      setRadi(false);
    }
  };

  const obrisi = async (index) => {
    setGreska('');
    if (!postojece) {
      ukloniPregled(datoteke[index]);
      onDatoteke(datoteke.filter((_, i) => i !== index));
      return;
    }
    if (fotografije.length <= 1) {
      prikaziGresku('Zadnja fotografija ne može se obrisati.');
      return;
    }
    setRadi(true);
    try {
      const odgovor = await deletePhoto(idBrod, fotografije[index].url_foto);
      onFotografije(odgovor.photos);
    } catch (err) {
      prikaziGresku(poruka(err));
    } finally {
      setRadi(false);
    }
  };

    const postaviNaslovnu = async (index) => {
    setGreska('');
    if (!postojece) {
      const nove = [...datoteke];
      [nove[0], nove[index]] = [nove[index], nove[0]];
      onDatoteke(nove);
      return;
    }
    setRadi(true);
    try {
      const odgovor = await setCoverPhoto(idBrod, fotografije[index].url_foto);
      onFotografije(odgovor.photos);
    } catch (err) {
      prikaziGresku(poruka(err));
    } finally {
      setRadi(false);
    }
  };

  return (
    <div>
      {stavke.length === 0 && <p className='text-muted'>Nema fotografija.</p>}
      <div className='row g-3 mb-3'>
        {stavke.map((s, i) => (
          <div key={s.kljuc} className='col-6 col-md-4 col-lg-3'>
            <div className='card h-100'>
              <img
                src={s.src}
                alt={'Fotografija ' + (i + 1)}
                className='card-img-top'
                style={{ height: '120px', objectFit: 'cover' }}
              />
              <div className='card-body p-2'>
                {i === 0 && <span className='badge mb-2 d-inline' style={{background: '#12808F'}}>Naslovna</span>}
                <div className='d-flex flex-wrap gap-1'>
                  {i !== 0 && (
                    <button
                      type='button'
                      className='btn btn-outline-secondary btn-sm'
                      disabled={radi}
                      onClick={() => postaviNaslovnu(i)}
                    >
                      Postavi kao naslovnu
                    </button>
                  )}
                  <button
                    type='button'
                    className='btn btn-outline-danger btn-sm ms-auto'
                    disabled={radi}
                    onClick={() => obrisi(i)}
                  >
                    Obriši
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <label className={'btn btn-primary btn-sm' + (radi ? ' disabled' : '')}>
        {radi ? 'Radim…' : 'Dodaj fotografije'}
        <input
          type='file'
          accept='image/jpeg,image/png,image/webp'
          multiple
          hidden
          disabled={radi}
          onChange={odaberi}
        />
      </label>
      {greska && <Alert key={greskaPokusaj} focusOnMount alertType="danger" alertText={greska} onClose={() => setGreska('')} />}
    </div>
  );
}