import { useState } from "react";
import ModelStavkeEditor from "../components/ModelStavkeEditor";
import { useStyles } from "../useStyles";
import indexCss from '../styles/index.css?url';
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

function NovoPlovilo() {
    useStyles(indexCss);

    const [model, setModel] = useState('');
    const [name, setName] = useState('');
    const [year, setYear] = useState('');
    const [active, setActive] = useState(false);
    const [port, setPort] = useState('');
    const [price, setPrice] = useState('');
    const [checkin, setCheckIn] = useState('');
    const [checkout, setCheckOut] = useState('');
    const [images, setImages] = useState([]);

    const [error, setError] = useState(false);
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

    const dodaj4Sata = (vrijeme) => {
        if (!vrijeme) return "";

        let [sati, minute] = vrijeme.split(":");

        sati = Number(sati) + 4;

        /*if (sati >= 24) {
            sati = sati - 24;
        }*/

        return `${String(sati).padStart(2, "0")}:${minute}`;
    };

    const navigate = useNavigate();

    const [addingBoat, setAddingBoat] = useState(false);

    async function handleAddBoat(e) {
        e.preventDefault();
        if (!model || !name.trim() || !year || !port || !price || !checkin || !checkout || images.length === 0) {
            setErrorMsg("Molimo ispunite sva polja.");
            setError(true);
        } else {

            let newBoat;

            if (newModel === null) {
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
                setErrorMsg("Dogodila se greška prilikom dodavanja plovila.");
                setError(true);
            } finally {
                setAddingBoat(false);
            }

        }
    }

    function selectNewModel(addedModel) {
        setNewModel(addedModel);
        let selectedNewModel = {
            id_model: -1,
            proizvodjac: addedModel.proizvodjac,
            model: addedModel.model
        }
        setModels((prevModels) => [...prevModels.filter((model) => model.id_model !== -1), selectedNewModel]);
        setModel(-1);
        setShowModal(false);
    }

  return (
    <main className="pregled">
        <PublicHeader/>
        <div className="container py-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="my-0">Dodaj plovilo</h1>
            </div>
            {error && <Alert alertType={"danger"} alertText={errorMsg} onClose={() => setError(false)}/>}
            <div className="mb-4">
                <div className="bg-white p-4 rounded-4 shadow-lg" style={{ maxWidth: '1600px' }}>
                    <form onSubmit={handleAddBoat}>
                        <div className="row g-3">
                            <div className="col-md-5">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Model</label>
                                <div className="d-md-flex align-items-center gap-2">
                                    <div className="input-group border rounded-3 p-1 bg-light">
                                        <select
                                            className="form-select border-0 bg-transparent shadow-none px-1"
                                            value={model}
                                            onChange={(e) => setModel(e.target.value)}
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
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="number"
                                        min="1900"
                                        className="form-control border-0 bg-transparent shadow-none px-1"
                                        placeholder="Unesite godinu proizvodnje"
                                        value={year}
                                        onChange={(e) => setYear(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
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
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="number"
                                        min="0"
                                        step="10"
                                        className="form-control border-0 bg-transparent shadow-none px-1"
                                        placeholder="Unesite cijenu po danu"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Vrijeme preuzimanja</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="time"
                                        min="06:00"
                                        max="18:00"
                                        className="form-control border-0 bg-transparent shadow-none px-1"
                                        value={checkin}
                                        onChange={(e) => setCheckIn(e.target.value)}
                                        disabled={addingBoat}
                                    />
                                </div>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Vrijeme povratka</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="time"
                                        min={dodaj4Sata(checkin)}
                                        max="22:00"
                                        className="form-control border-0 bg-transparent shadow-none px-1"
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
        <PublicFooter/>
    </main>
  );
}

export default NovoPlovilo;