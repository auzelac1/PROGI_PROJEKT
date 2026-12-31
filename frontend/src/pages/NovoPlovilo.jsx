import { useState } from "react";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";
import { getModels } from "../services/adminFleetServices";
import { useEffect } from "react";
import { getPorts } from "../services/fleetServices";
import PhotoEditor from "../components/PhotoEditor";
import Alert from "../components/Alert";
import { useNavigate } from 'react-router-dom';
import DodajModelModal from "../components/DodajModelModal";
import { createBoat } from "../services/adminFleetServices";
import PregledModal from "../components/PregledModal";

function NovoPlovilo() {

    const [model, setModel] = useState('');
    const [name, setName] = useState('');
    const [year, setYear] = useState('');
    const [active, setActive] = useState(true);
    const [port, setPort] = useState('');
    const [price, setPrice] = useState('');
    const [checkin, setCheckIn] = useState('');
    const [checkout, setCheckOut] = useState('');
    const [images, setImages] = useState([]);

    const [error, setError] = useState(0);
    const [errorMsg, setErrorMsg] = useState('');

    const [showModal, setShowModal] = useState(false);

    const [models, setModels] = useState([]);
    const [ports, setPorts] = useState([]);

    const [newModel, setNewModel] = useState(null);

    useEffect(() => {
        Promise.all([getModels(), getPorts()])
            .then(([modelsRes, portsRes]) => {
                setModels(modelsRes);
                setPorts(portsRes);
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        getPorts().then((res) => setPorts(res)).catch((e) => {});
    }, []);

    const navigate = useNavigate();

    const [addingBoat, setAddingBoat] = useState(false);

    const [timeError, setTimeError] = useState(false);
    const [priceError, setPriceError] = useState(false);
    const [yearError, setYearError] = useState(false);

    const [showModelInfo, setShowModelInfo] = useState(false);

    function validateForm() {
        setTimeError(false);
        setPriceError(false);
        setYearError(false);
        let valid = true;
        if (checkin >= checkout) {
            setTimeError('Vrijeme preuzimanja mora biti prije vremena povratka.');
            valid = false;
        }
        if (checkin < "06:00" || checkin > "18:00" || checkout > "22:00" || checkout < "10:00") {
            setTimeError('Vrijeme preuzimanja mora biti između 6:00 i 18:00, a vrijeme povratka između 10:00 i 22:00.');
            valid = false;
        }
        if (year < 1950 || year > new Date().getFullYear() + 1) {
            setYearError(`Godina proizvodnje mora barem biti 1950., a najviše ${new Date().getFullYear() + 1}.`);
            valid = false;
        }
        if (price < 0) {
            setPriceError('Najniža cijena je 0 €.');
            valid = false
        }

        return valid
    }

    async function handleAddBoat(e) {
        e.preventDefault();
        if (!model || !name.trim() || !year || !port || !price || !checkin || !checkout || images.length === 0) {
            setErrorMsg("Molimo ispunite sva polja.");
            setError((attempt) => attempt + 1);
        } else {

            if (!validateForm()) return; 

            let newBoat;

            if (Number(model) !== -1) {
                newBoat = {
                    id_model: model,
                    naziv: name.trim(),
                    godina_proizvodnje: year,
                    id_luka: port,
                    cijena_dan: price,
                    vrijeme_preuzimanja: checkin,
                    vrijeme_povratka: checkout,
                    aktivan: active
                }
            } else {
                newBoat = {
                    naziv: name.trim(),
                    godina_proizvodnje: year,
                    id_luka: port,
                    cijena_dan: price,
                    vrijeme_preuzimanja: checkin,
                    vrijeme_povratka: checkout,
                    aktivan: active,
                    new_model: newModel
                }
            }

            const requestBody = new FormData();
            requestBody.append("payload", JSON.stringify(newBoat));

            images.forEach((image) => {
                requestBody.append("files", image);
            });

            try {
                setAddingBoat(true);
                const response = await createBoat(requestBody);
                navigate(`/plovila/${response['basics'].id_brod}`);
            } catch (error) {
                setErrorMsg(error.status === 409 ? error.data.detail : "Dogodila se greška prilikom dodavanja plovila.");
                setError((attempt) => attempt + 1);
            } finally {
                setAddingBoat(false);
            }

        }
    }

    function selectNewModel(addedModel) {
        setNewModel(addedModel);
        let selectedNewModel = {
            id_model: -1,
            ...addedModel
        }
        setModels((prevModels) => [...prevModels.filter((model) => model.id_model !== -1), selectedNewModel]);
        setModel(-1);
        setShowModelInfo(false);
        setShowModal(false);
    }

    const selectedModel = models.find((m) => Number(m.id_model) === Number(model)) || newModel;

  return (
    <main className="pregled">
        <PublicHeader/>
        <div className="container py-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="my-0">Dodaj plovilo</h1>
            </div>
            {error > 0 && <Alert key={error} focusOnMount alertType={"danger"} alertText={errorMsg} onClose={() => setError(0)}/>}
            <div className="mb-4">
                <div className="bg-white p-4 rounded-4 shadow-lg" style={{ maxWidth: '1600px' }}>
                    <form onSubmit={handleAddBoat} noValidate>
                        <div className="row g-3">
                            <div className="col-md-5">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Model <button className="border-0 bg-white small text-muted fw-bold" type="button" onClick={() => setShowModelInfo(true)}>(klikni za tehničke podatke modela)</button></label>
                                <div className="d-md-flex align-items-center gap-2">
                                    <div className="input-group border rounded-3 p-1 bg-light">
                                        <select
                                            className="form-select border-0 bg-transparent shadow-none px-1"
                                            value={model}
                                            onChange={(e) => {setModel(e.target.value); setShowModelInfo(false);}}
                                            disabled={addingBoat}
                                        >
                                            <option value="">Odaberite model</option>
                                            {models.map((model) => (
                                            <option key={model.id_model} value={model.id_model}>{model.proizvodjac} {model.model}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button type="button" disabled={false} className="btn btn-outline-secondary back-link w-50 mt-2 mt-md-0" onClick={() => setShowModal(true)}> 
                                        <span className="mb-1">+</span> Novi model
                                    </button>
                                </div>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Naziv</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-1"
                                        placeholder="Unesite naziv plovila"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Godina proizvodnje</label>
                                <div className={`input-group border rounded-3 p-1 bg-light ${yearError ? 'is-invalid' : ''}`}>
                                    <input
                                        type="number"
                                        min="1900"
                                        max={new Date().getFullYear() + 1}
                                        className={`form-control border-0 bg-transparent shadow-none px-1 ${yearError ? 'is-invalid' : ''}`}
                                        placeholder="Unesite godinu proizvodnje"
                                        value={year}
                                        onChange={(e) => setYear(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                                {yearError && <div className="invalid-feedback">
                                    {yearError}
                                </div>}
                            </div>
                            <div className="col-md-1">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Aktivan</label>
                                <div className="bg-light">
                                    <input style={{height: '45px', width: '100%'}}
                                        type="checkbox"
                                        className="form-check-input mt-0"
                                        checked={active}
                                        onChange={(e) => setActive(e.target.checked)}
                                        disabled={addingBoat}
                                    />
                                </div>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Matična luka</label>
                                <div className="d-flex align-items-center gap-2">
                                    <div className="input-group border rounded-3 p-1 bg-light">
                                        <select
                                            className="form-select border-0 bg-transparent shadow-none px-1"
                                            value={port}
                                            onChange={(e) => setPort(e.target.value)}
                                            disabled={addingBoat}
                                        >
                                            <option value="">Odaberite matičnu luku</option>
                                            {ports.map((luka) => (
                                            <option key={luka.id_luka} value={luka.id_luka}>{luka.ime_luka}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Cijena po danu (€)</label>
                                <div className={`input-group border rounded-3 p-1 bg-light ${priceError ? 'is-invalid' : ''}`}>
                                    <input
                                        type="number"
                                        min="0"
                                        step="10"
                                        className={`form-control border-0 bg-transparent shadow-none px-1 ${priceError ? 'is-invalid' : ''}`}
                                        placeholder="Unesite cijenu po danu"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                                {priceError && <div className="invalid-feedback">
                                    {priceError}
                                </div>}
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Vrijeme preuzimanja</label>
                                <div className={`input-group border rounded-3 p-1 bg-light ${timeError ? 'is-invalid' : ''}`}>
                                    <input
                                        type="time"
                                        min="06:00"
                                        max="18:00"
                                        className={`form-control border-0 bg-transparent shadow-none px-1 ${timeError ? 'is-invalid' : ''}`}
                                        value={checkin}
                                        onChange={(e) => setCheckIn(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                                {timeError && <div className="invalid-feedback">
                                    {timeError}
                                </div>}
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Vrijeme povratka</label>
                                <div className={`input-group border rounded-3 p-1 bg-light ${timeError ? 'is-invalid' : ''}`}>
                                    <input
                                        type="time"
                                        min="10:00"
                                        max="22:00"
                                        className={`form-control border-0 bg-transparent shadow-none px-1 ${timeError ? 'is-invalid' : ''}`}
                                        value={checkout}
                                        onChange={(e) => setCheckOut(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                            </div>
                            <div className="col-12">
                                <PhotoEditor datoteke={images} onDatoteke={setImages}/>
                            </div>
                            <div className="col-12">
                                <button
                                type="submit"
                                className="btn pregled-btn w-100 py-2 px-4 d-flex align-items-center justify-content-center"
                                style={{ height: '48px', fontSize: '1.05rem' }}
                                disabled={addingBoat}
                                >
                                Dodaj plovilo
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
        <DodajModelModal show={showModal} onClose={() => setShowModal(false)} onAdd={(addedModel) => selectNewModel(addedModel)}/>
        {selectedModel && model !== '' && <PregledModal show={showModelInfo} velik onClose={() => setShowModelInfo(false)} naslov={`${selectedModel.proizvodjac} ${selectedModel.model}`}>
            <dl className='specs mb-0 text-start'>
            <div>
                <dt>Tip</dt>
                <dd>{selectedModel.tip}</dd>
            </div>
            <div>
                <dt>Kategorija</dt>
                <dd>{selectedModel.kategorija}</dd>
            </div>
            <div>
                <dt>Proizvođač</dt>
                <dd>{selectedModel.proizvodjac}</dd>
            </div>
            <div>
                <dt>Model</dt>
                <dd>{selectedModel.model}</dd>
            </div>
            <div>
                <dt>Kapacitet</dt>
                <dd>{selectedModel.kapacitet}</dd>
            </div>
            <div>
                <dt>Broj kabina</dt>
                <dd>{selectedModel.broj_kabina}</dd>
            </div>
            <div>
                <dt>Broj ležajeva</dt>
                <dd>{selectedModel.broj_lezajeva}</dd>
            </div>
            <div>
                <dt>Oprema</dt>
                <dd>{selectedModel.equipment.map((e) => e.naziv).join(', ') || '-'}</dd>
            </div>
            <div>
                <dt>Usluge</dt>
                <dd>{selectedModel.services.map((s) => `${s.naziv} (${s.cijena} €)`).join(', ') || '-'}</dd>
            </div>
            </dl>
        </PregledModal>}
        <PublicFooter/>
    </main>
  );
}

export default NovoPlovilo;