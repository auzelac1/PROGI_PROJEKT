// Vlastiti (bez dodatnih biblioteka) sa Bootstrap klasama.
import { useEffect, useRef, useState } from 'react';
import { getCategories, getEquipment, getServices } from '../services/fleetServices';
import Alert from './Alert';
import ModelStavkeEditor from './ModelStavkeEditor';

export default function DodajModelModal({ show, onClose, onAdd }) {
  const pointerStartedOnBackdrop = useRef(false);
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [show, onClose]);

  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [noOfPeople, setNoOfPeople] = useState('');
  const [cabins, setCabins] = useState('');
  const [beds, setBeds] = useState('');

  const [modelEquipment, setModelEquipment] = useState([]);
  const [modelServices, setModelServices] = useState([]);

  const [categories, setCategories] = useState([]);
  
  function resetFields() {
    setType('');
    setCategory('');
    setManufacturer('');
    setModel('');
    setNoOfPeople('');
    setCabins('');
    setBeds('');
    setModelEquipment([]);
    setModelServices([]);
  }

  useEffect(() => {
        if (!show) return undefined;
        resetFields();
        getCategories().then((res) => setCategories(res)).catch((e) => {});
    }, [show]);

    

    const [error, setError] = useState(0);
    const [errMsg, setErrMsg] = useState('');

  function handleAddModel(e) {
    e.preventDefault();
    if (!type || !category || !manufacturer || !model || !noOfPeople || !cabins || !beds) {
        setErrMsg("Molimo ispunite sva polja.");
        setError((attempt) => attempt + 1);
    } else if (modelServices.some((s) => s.cijena === '' || s.cijena === null)) {
        setErrMsg('Unesite cijenu za sve usluge.');
        setError((attempt) => attempt + 1);
    } else {
        let noviModel = {
            tip: type,
            kategorija: category,
            proizvodjac: manufacturer,
            model: model,
            kapacitet: noOfPeople,
            broj_kabina: cabins,
            broj_lezajeva: beds,
            services: modelServices,
            equipment: modelEquipment
        }
        onAdd(noviModel);
        resetFields();
    }
  }

  const [equipmentList, setEquipmentList] = useState([]);
  const [servicesList, setServicesList] = useState([]);

  useEffect(() => {
        Promise.all([getEquipment(), getServices()])
            .then(([eqRes, servRes]) => {
                setEquipmentList(eqRes);
                setServicesList(servRes);
            })
            .catch(() => {});
    }, [show]);

  if (!show) return null;

  return (
    <div className="pregled">
      <div
        className="modal d-block modal-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="prijava-naslov"
        tabIndex={-1}
        onPointerDown={(e) => {
          pointerStartedOnBackdrop.current = e.target === e.currentTarget;
        }}
        onPointerCancel={() => {
          pointerStartedOnBackdrop.current = false;
        }}
        onClick={(e) => {
          // Tonko: kada bi se izabro dio teksta unutar nekog polja i mouse se pomakne izvan prozora za selekciju,
          // izaslo bi iz tog prozora
          const shouldClose = pointerStartedOnBackdrop.current && e.target === e.currentTarget;
          pointerStartedOnBackdrop.current = false;
          if (shouldClose) onClose();
        }}
      >
        <div className="modal-dialog modal-dialog-centere" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 id="prijava-naslov" className="modal-title h4">Dodaj model</h2>
              <button type="button" className="btn-close" aria-label="Zatvori" onClick={onClose} />
            </div>
            <div className="modal-body">
                {error > 0 && <Alert key={error} focusOnMount alertType={"danger"} alertText={errMsg} onClose={() => setError(0)}/>}
              <form onSubmit={handleAddModel}>
                    <div className="row g-3">
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Tip</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input
                                    type="text"
                                    className="form-control border-0 bg-transparent shadow-none px-1"
                                    placeholder="Unesite tip modela"
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Kategorija</label>
                            <div className="d-flex align-items-center gap-2">
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <select
                                        className="form-select border-0 bg-transparent shadow-none px-1"
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                    >
                                        <option value="">Odaberite kategoriju plovila</option>
                                        {categories.map((cat) => (
                                        <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Proizvođač</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input
                                    type="text"
                                    className="form-control border-0 bg-transparent shadow-none px-1"
                                    placeholder="Unesite proizvođača"
                                    value={manufacturer}
                                    onChange={(e) => setManufacturer(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Model</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input
                                    type="text"
                                    className="form-control border-0 bg-transparent shadow-none px-1"
                                    placeholder="Unesite oznaku modela"
                                    value={model}
                                    onChange={(e) => setModel(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Kapacitet</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input
                                    type="number"
                                    min="1"
                                    className="form-control border-0 bg-transparent shadow-none px-1"
                                    placeholder="Unesite broj osoba"
                                    value={noOfPeople}
                                    onChange={(e) => setNoOfPeople(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Broj kabina</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input
                                    type="number"
                                    min="0"
                                    className="form-control border-0 bg-transparent shadow-none px-1"
                                    placeholder="Unesite broj kabina"
                                    value={cabins}
                                    onChange={(e) => setCabins(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Broj ležajeva</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input
                                    type="number"
                                    min="0"
                                    className="form-control border-0 bg-transparent shadow-none px-1"
                                    placeholder="Unesite broj ležajeva"
                                    value={beds}
                                    onChange={(e) => setBeds(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Oprema</label>
                            <ModelStavkeEditor vrsta="oprema" stavke={modelEquipment} ponuda={equipmentList} onChange={(newModelEquipment) => setModelEquipment(newModelEquipment)}/>
                        </div>
                        <div className="col-md-6">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Dodatne usluge</label>
                            <ModelStavkeEditor vrsta="usluge" stavke={modelServices} ponuda={servicesList} onChange={(newModelServices) => setModelServices(newModelServices)}/>
                        </div>
                        <div className="col-12">
                            <button
                            type="submit"
                            className="btn pregled-btn w-100 py-2 px-4 d-flex align-items-center justify-content-center"
                            style={{ height: '48px', fontSize: '1.05rem' }}
                            >
                            Dodaj model
                            </button>
                        </div>
                    </div>
                </form>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </div>
  );
}