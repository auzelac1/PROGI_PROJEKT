import { useCallback, useEffect, useState } from 'react';
import Alert from './Alert';
import { Modal } from 'react-bootstrap';
import {
  getModels,
  saveModelEquipment,
  saveModelServices
} from '../services/adminFleetServices';
import { getEquipment, getServices } from '../services/fleetServices';
import ModelStavkeEditor from './ModelStavkeEditor';

export default function UrediModelModal({ vrsta, onSpremljeno, onZatvori }) {
  const jeUsluga = vrsta === 'usluge';
  const naslov = jeUsluga ? 'Uredi usluge za model' : 'Uredi opremu za model';
  const [modeli, setModeli] = useState([]);
  const [ponuda, setPonuda] = useState([]);
  const [odabrano, setOdabrano] = useState('');
  const [stavke, setStavke] = useState([]);
  const [ucitavanje, setUcitavanje] = useState(true);
  const [radi, setRadi] = useState(false);
  const [greska, setGreska] = useState('');
  const [greskaPokusaj, setGreskaPokusaj] = useState(0);
  const prikaziGresku = useCallback((poruka) => {
    setGreska(poruka);
    setGreskaPokusaj((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    Promise.all([getModels(), jeUsluga ? getServices() : getEquipment()])
      .then(([popisModela, popisPonude]) => {
        setModeli(popisModela);
        setPonuda(popisPonude);
      })
      .catch((err) => prikaziGresku(err.message))
      .finally(() => setUcitavanje(false));
  }, [jeUsluga, prikaziGresku]);

  const odaberiModel = (id) => {
    setOdabrano(id);
    setGreska('');
    const model = modeli.find((m) => String(m.id_model) === id);
    const popis = model ? (jeUsluga ? model.services : model.equipment) : [];
    setStavke((popis || []).map((s) => ({ ...s })));
  };

  const spremi = async () => {
    if (jeUsluga && stavke.some((s) => s.cijena === '' || s.cijena === null)) {
      prikaziGresku('Unesite cijenu za sve usluge.');
      return;
    }
    setRadi(true);
    setGreska('');
    try {
      if (jeUsluga) {
        const tijelo = stavke.map((s) =>
          s.id_dodatne_usluge
            ? { id_dodatne_usluge: s.id_dodatne_usluge, cijena: Number(s.cijena) }
            : { naziv: s.naziv, cijena: Number(s.cijena) }
        );
        await saveModelServices(odabrano, tijelo);
      } else {
        const tijelo = stavke.map((s) =>
          s.id_opreme ? { id_opreme: s.id_opreme } : { naziv: s.naziv }
        );
        await saveModelEquipment(odabrano, tijelo);
      }
      onSpremljeno();
    } catch (err) {
      prikaziGresku(err.message);
    } finally {
      setRadi(false);
    }
  };

  return (
    <Modal show onHide={onZatvori} centered size='lg' contentClassName='pregled'>
      <Modal.Header closeButton>
        <Modal.Title as='h2' className='h4'>{naslov}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {ucitavanje && <p>Učitavanje…</p>}
        {greska && <Alert key={greskaPokusaj} focusOnMount alertType="danger" alertText={greska} onClose={() => setGreska('')} />}
        {!ucitavanje && (
          <>
            <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Model</label>
            <div className='input-group border rounded-3 p-1 bg-light mb-3'>
              <select
                className='form-select border-0 bg-transparent shadow-none px-1'
                value={odabrano}
                onChange={(e) => odaberiModel(e.target.value)}
              >
                <option value=''>Odaberite model…</option>
                {modeli.map((m) => (
                  <option key={m.id_model} value={m.id_model}>
                    {m.proizvodjac} {m.model}
                  </option>
                ))}
              </select>
            </div>
            {odabrano !== '' && (
              <ModelStavkeEditor
                vrsta={vrsta}
                stavke={stavke}
                ponuda={ponuda}
                onChange={setStavke}
              />
            )}
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        <button
          type='button'
          className='btn btn-outline-secondary back-link'
          onClick={onZatvori}
          disabled={radi}
        >
          Odbaci
        </button>
        <button
          type='button'
          className='btn btn-primary fw-bold px-4'
          onClick={spremi}
          disabled={radi || odabrano === ''}
        >
          {radi ? 'Spremam…' : 'Spremi'}
        </button>
      </Modal.Footer>
    </Modal>
  );
}