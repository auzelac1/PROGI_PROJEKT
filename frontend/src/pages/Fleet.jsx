import { useEffect, useState } from "react";
import { Link, useSearchParams } from 'react-router-dom';

import PageTitle from "../components/PageTitle"
import Alert from "../components/Alert";
import DodatniFilteri from '../components/DodatniFilteri';
import PublicFooter from '../components/PublicFooter';
import PublicHeader from '../components/PublicHeader';
import SearchBar from '../components/SearchBar';
import ShipCard from '../components/ShipCard';
import Ucitavanje from '../components/Ucitavanje';
import UrediModelModal from '../components/UrediModelModal';

import { getAdminBoats } from '../services/adminFleetServices';
import indexCss from '../styles/index.css?url';
import { useStyles } from '../useStyles';

function Fleet() {
    useStyles(indexCss);

    const [searchParams] = useSearchParams();
    const kljuc = searchParams.toString();
    const [rezultat, setRezultat] = useState({ kljuc: null, plovila: [] });
    const [errorFleet, setErrorFleet] = useState('');
    const [successFleet, setSuccessFleet] = useState('');
    const [prozor, setProzor] = useState(null);

    useEffect(() => {
        let otkazano = false;
        getAdminBoats(new URLSearchParams(kljuc))
            .then((data) => {
                if (!otkazano) {
                    setErrorFleet('');
                    setRezultat({ kljuc, plovila: data });
                }
            })
            .catch(() => {
                if (!otkazano) {
                    setErrorFleet('Plovila se trenutno ne mogu učitati. Pokušajte ponovno kasnije.');
                    setRezultat({ kljuc, plovila: [] });
                }
            });
        return () => {
            otkazano = true;
        };
    }, [kljuc]);

    const loadingFleet = rezultat.kljuc !== kljuc;
    const fleet = rezultat.plovila;

    function handleModelSaved() {
        setErrorFleet('');
        setSuccessFleet(prozor === 'usluge' ? 'Usluge modela su spremljene.' : 'Oprema modela je spremljena.');
        setProzor(null);
    }

    let active = 0;
    let inactive = 0;

    fleet.map(boat => {
        if (boat.basics.aktivan) {
            active++;
        } else {
            inactive++;
        }
    })

    return (
        <main className="pregled">
            <PublicHeader />
            <PageTitle title="Flota" text={['BRODOVI U FLOTI: ', <strong>{fleet.length}</strong>, " | AKTIVNI: ", <strong>{active}</strong>, " | NEAKTIVNI: ", <strong>{inactive}</strong>]}/>
            <div className="container poppins">
                {errorFleet && <Alert alertText={errorFleet} alertType="danger" onClose={() => setErrorFleet("")} />}
                {successFleet && <Alert alertText={successFleet} alertType="success" onClose={() => setSuccessFleet("")} />}
                <div className='d-flex flex-wrap justify-content-end gap-2 mb-4'>
                    <button type='button' className='btn btn-outline-secondary back-link' onClick={() => setProzor('usluge')}>
                        Uredi usluge za model
                    </button>
                    <button type='button' className='btn btn-outline-secondary back-link' onClick={() => setProzor('oprema')}>
                        Uredi opremu za model
                    </button>
                    <Link to='/fleet/novo' className='btn btn-primary'>
                        Dodaj plovilo
                    </Link>
                </div>
                <div className='mb-4'>
                    <SearchBar admin />
                </div>
                <DodatniFilteri />
                {loadingFleet && <Ucitavanje />}
                {!loadingFleet && !errorFleet && fleet.length === 0 && (
                    <div className='text-center py-5 bg-white rounded-4 shadow-sm mb-4'>
                        <h3>Nema plovila koja odgovaraju traženim kriterijima</h3>
                        <p className='text-muted'>Pokušajte promijeniti filtre ili očistiti pretragu.</p>
                    </div>
                )}
                <div className="row">
                    {fleet.map(boat => (
                        <div className='col-12 col-md-6 col-lg-4 mb-4' key={boat.basics.id_brod}>
                            <ShipCard ship={boat} admin />
                        </div>
                    ))}
                </div>
            </div>
            {prozor && (
                <UrediModelModal vrsta={prozor} onZatvori={() => setProzor(null)} onSpremljeno={handleModelSaved} />
            )}
            <PublicFooter />
        </main>
    )
}

export default Fleet