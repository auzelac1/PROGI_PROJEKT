import { useState } from "react";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";
import { useEffect } from "react";
import { getPorts } from "../services/fleetServices";
import { addDays, format, isSameDay } from "date-fns";
import Ucitavanje from "../components/Ucitavanje";
import { getSchedule } from "../services/scheduleServices";
import { hr } from 'date-fns/locale';
import DetaljiRezervacije from "../components/DetaljiRezervacije";
import { useProfileContext } from "../contexts/ProfileContext";
import UrediRezervaciju from "../components/UrediRezervaciju";
import Alert from "../components/Alert";
import OtkazRezervacije from "../components/OtkazRezervacije";

function Raspored() {

    const {loggedUser} = useProfileContext();

    const [dateFrom, setDateFrom] = useState(format(new Date(), 'yyyy-MM-dd'));
    // Logičnije mi je da se prikazuju preuzimanja i povratci samo
    // za današnji dan jer za razdoblje od 7 dana broj preuzimanja i
    // povrataka može biti velik. Ako se ipak odluči da se prikazuje
    // razdoblje od 7 dana u startu => useState(format(addDays(new Date(), 7), 'yyyy-MM-dd')
    // Tonko: nek bude tjedan dana, preglednije, i vise se preuzimanja vidi
    const [dateTo, setDateTo] = useState(format(addDays(new Date(), 7), 'yyyy-MM-dd'));
    const [port, setPort] = useState('');
    const [ports, setPorts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const [showReservation, setShowReservation] = useState(false);
    const [editReservation, setEditReservation] = useState(false);

    useEffect(() => {
        getPorts().then((ports) => {
            setPorts(ports);
        }).catch(() => {});
    }, [])

    const [preuzimanja, setPreuzimanja] = useState([]);
    const [povratci, setPovratci] = useState([]);
    const [preostalaPreuzimanja, setPreostalaPreuzimanja] = useState([]);
    const [preostaliPovratci, setPreostaliPovratci] = useState([]);

    const [spremljenoStatus, setSpremljenoStatus] = useState([]);

    const [otkazivanje, setOtkazivanje] = useState(false);
    const [osvjezi, setOsvjezi] = useState(0); 

    useEffect(() => {
        /*
        Tonko: prije je tu bilo getAllReservations umjesto getSchedule, radilo je jer ustvari trazi 
        istu stvar, no ne bi uspjelo na acc djelatnika zbog restrikcija
        
        prije:
        admin:      INFO:     127.0.0.1:42415 - "GET /api/reservations/all?status=potvrdena&date_from=2026-12-29&date_to=2027-01-05 HTTP/1.1" 200 OK
        djelatnik:  INFO:     127.0.0.1:65231 - "GET /api/reservations/all?status=potvrdena&date_from=2026-12-29&date_to=2027-01-05 HTTP/1.1" 403 Forbidden
        
        nakon: 
        INFO:     127.0.0.1:1084 - "GET /api/schedule?date_from=2026-12-29&date_to=2027-01-05 HTTP/1.1" 200 OK
        */
        getSchedule({date_from: dateFrom, date_to: dateTo}).then((reservations) => {
            let pickups = reservations.sort((a, b) => new Date(a.start_date) > new Date(b.start_date) ? 1 : new Date(a.start_date) < new Date(b.start_date) ? -1 : a.pick_up_time > b.pick_up_time ? 1 : -1).filter((r) => new Date(r.start_date) >= new Date(dateFrom));
            setPreuzimanja(pickups);
            setPreostalaPreuzimanja(pickups.filter((r) => r.start_date !== format(new Date(), "yyyy-MM-dd") || r.pick_up_time > format(new Date(), "HH:mm:ss")));
            let dropoffs = reservations.sort((a, b) => new Date(a.end_date) > new Date(b.end_date) ? 1 : new Date(a.end_date) < new Date(b.end_date) ? -1 : a.drop_off_time > b.drop_off_time ? 1 : -1).filter((r) => new Date(r.end_date) <= new Date(dateTo));
            setPovratci(dropoffs);
            setPreostaliPovratci(dropoffs.filter((r) => r.end_date !== format(new Date(), "yyyy-MM-dd") || r.drop_off_time > format(new Date(), "HH:mm:ss")));
        }).catch((e) => {
            //console.log(e);
            setError(true);
        }).finally(() => setLoading(false));
    }, [osvjezi])

    function handleFilter(e) {
        e.preventDefault();
        setLoading(true);
        setError(false);
        getSchedule({date_from: dateFrom, date_to: dateTo}).then((reservations) => {
            let pickups = reservations.sort((a, b) => new Date(a.start_date) > new Date(b.start_date) ? 1 : new Date(a.start_date) < new Date(b.start_date) ? -1 : a.pick_up_time > b.pick_up_time ? 1 : -1).filter((r) => new Date(r.start_date) >= new Date(dateFrom)).filter((r) => r.port_name === port || port === '');
            setPreuzimanja(pickups);
            setPreostalaPreuzimanja(pickups.filter((r) => r.start_date !== format(new Date(), "yyyy-MM-dd") || r.pick_up_time > format(new Date(), "HH:mm:ss")));
            let dropoffs = reservations.sort((a, b) => new Date(a.end_date) > new Date(b.end_date) ? 1 : new Date(a.end_date) < new Date(b.end_date) ? -1 : a.drop_off_time > b.drop_off_time ? 1 : -1).filter((r) => new Date(r.end_date) <= new Date(dateTo)).filter((r) => r.port_name === port || port === '');
            setPovratci(dropoffs);
            setPreostaliPovratci(dropoffs.filter((r) => r.end_date !== format(new Date(), "yyyy-MM-dd") || r.drop_off_time > format(new Date(), "HH:mm:ss")));
            setLoading(false);
        }).catch((e) => {
            setError(true);
        }).finally(() => setLoading(false));
    }

  return (
    <main className="pregled">
        <PublicHeader/>
        <div className="container py-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="my-0">Raspored preuzimanja i povrata</h1>
            </div>
            {spremljenoStatus.length === 2 && <Alert alertText={(spremljenoStatus[1] === true ? 'Izmjene su pohranjene. Klijent je obaviješten e-poštom.' : (spremljenoStatus[1] === false ? 'Izmjene su pohranjene, ali klijentu nije poslana e-pošta.' : 'Nema promjena.'))} alertType={spremljenoStatus[1] === true ? 'success' : (spremljenoStatus[1] === false ? 'danger' : 'primary')} onClose={() => {setSpremljenoStatus([])}} />}
            <div className="mb-4">
                <div className="bg-white p-4 rounded-4 shadow-lg" style={{ maxWidth: '1600px' }}>
                    <form onSubmit={handleFilter}>
                        <div className="row g-3 align-items-end">
                            <div className="col-md">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Datum od</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input type="date" className="form-control border-0 bg-transparent shadow-none"
                                        value={dateFrom}
                                        min={format(new Date(), 'yyyy-MM-dd')}
                                        onChange={(e) => setDateFrom(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="col-md">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Datum do</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input type="date" className="form-control border-0 bg-transparent shadow-none"
                                        value={dateTo}
                                        min={dateFrom}
                                        max={format(addDays(new Date(dateFrom), 30), 'yyyy-MM-dd')}
                                        onChange={(e) => setDateTo(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="col-md">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Luka</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <span className="input-group-text bg-transparent border-0 text-muted ps-2">⚓</span>
                                    <select
                                        className="form-select border-0 bg-transparent shadow-none px-1"
                                        value={port}
                                        onChange={(e) => setPort(e.target.value)}
                                    >
                                        <option value="">Sve luke</option>
                                        {ports.map((p) => (
                                        <option key={p.id_luka} value={p.ime_luka}>{p.ime_luka}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="col-md-auto">
                                <button
                                    type="submit"
                                    className="btn pregled-btn w-100 py-2 px-4 d-flex align-items-center justify-content-center"
                                    style={{ height: '48px', fontSize: '1.05rem' }}
                                    >
                                    Filtriraj
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
            {loading && <Ucitavanje />}
            {error && <div className="text-danger">Trenutno ne možemo dohvatiti preuzimanja i povratke za odabrano razdoblje.</div>}
            {!loading && !error && <div className="row">
                <div className="col-md-6 mb-2 mb-md-0">
                    <h3 className="h3">Preuzimanja</h3>
                    {preostalaPreuzimanja.length === 0 && preuzimanja.length !== 0 && <div>Sva su plovila preuzeta.</div>}
                    {preostalaPreuzimanja.map((rezervacija) => (
                        <div key={rezervacija.reservation_id} className="border rounded-3 bg-white shadow-sm p-3 mb-3" onClick={() => setShowReservation(rezervacija)} style={{ cursor: 'pointer' }}>
                            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                                <h3 className="h4 mb-0">
                                    {format(new Date(rezervacija.start_date), "EEEE", { locale: hr })}, {format(new Date(rezervacija.start_date), 'd. M. yyyy.')}
                                </h3>
                                <span className={`badge bg-secondary`}>#{rezervacija.reservation_id}</span>
                            </div>
                            <dl className="specs mb-0">
                                    <div><dt>Plovilo</dt><dd>{rezervacija.ship_name}</dd></div>
                                    <div>
                                        <dt>Vrijeme</dt>
                                        <dd>{rezervacija.pick_up_time.slice(0, 5)}</dd>
                                    </div>
                                    <div>
                                        <dt>Luka</dt>
                                        <dd>{rezervacija.port_name}</dd>
                                    </div>
                                    <div><dt>Broj osoba</dt><dd>{rezervacija.num_of_people}</dd></div>
                                    <div>
                                        <dt>Klijent</dt>
                                        <dd>{rezervacija.client_firstname} {rezervacija.client_lastname}</dd>
                                    </div>
                                </dl>
                        </div>
                    ))}
                    {preuzimanja.length === 0 && <div>{isSameDay(new Date(dateFrom), new Date()) && isSameDay(new Date(dateTo), new Date()) ? 'Danas nema zakazanih preuzimanja.' : 'U odabranom razdoblju nema preuzimanja.'}</div>}
                </div>
                <div className="col-md-6">
                    <h3 className="h3">Povratci</h3>
                    {preostaliPovratci.length === 0 && povratci.length !== 0 && <div>Sva su plovila vraćena.</div>}
                    {preostaliPovratci.map((rezervacija) => (
                        <div key={rezervacija.reservation_id} className="border rounded-3 bg-white shadow-sm p-3 mb-3" onClick={() => setShowReservation(rezervacija)} style={{ cursor: 'pointer' }}>
                            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                                <h3 className="h4 mb-0">
                                    {format(new Date(rezervacija.end_date), "EEEE", { locale: hr })}, {format(new Date(rezervacija.end_date), 'd. M. yyyy.')}
                                </h3>
                                <span className={`badge bg-secondary`}>#{rezervacija.reservation_id}</span>
                            </div>
                            <dl className="specs mb-0">
                                    <div><dt>Plovilo</dt><dd>{rezervacija.ship_name}</dd></div>
                                    <div>
                                        <dt>Vrijeme</dt>
                                        <dd>{rezervacija.drop_off_time.slice(0, 5)}</dd>
                                    </div>
                                    <div>
                                        <dt>Luka</dt>
                                        <dd>{rezervacija.port_name}</dd>
                                    </div>
                                    <div><dt>Broj osoba</dt><dd>{rezervacija.num_of_people}</dd></div>
                                    <div>
                                        <dt>Klijent</dt>
                                        <dd>{rezervacija.client_firstname} {rezervacija.client_lastname}</dd>
                                    </div>
                                </dl>
                        </div>
                    ))}
                    {povratci.length === 0 && <div>{isSameDay(new Date(dateFrom), new Date()) && isSameDay(new Date(dateTo), new Date()) ? 'Danas nema zakazanih povrataka.' : 'U odabranom razdoblju nema povrataka.'}</div>}
                </div>
            </div>}
        </div>
        {showReservation && <DetaljiRezervacije rezervacija={showReservation} otvoren={showReservation} onZatvori={() => setShowReservation(false)} samoPregled={loggedUser.uloga === 'admin' ? false : true} onUredi={() => {setEditReservation(showReservation); setShowReservation(false);}} onOtkazi={() => {setOtkazivanje(showReservation); setShowReservation(false);}} />} 
        {editReservation && <UrediRezervaciju show={editReservation} onClose={() => setEditReservation(false)} rezervacija={editReservation} onSpremljeno={(status) => {setSpremljenoStatus(status); setEditReservation(false); setOsvjezi((n) => n + 1);}} />}
        {otkazivanje && (
            <OtkazRezervacije
                rezervacija={otkazivanje}
                onZavrseno={() => setOsvjezi((n) => n + 1)}
                onZatvori={() => setOtkazivanje(false)}
            />
        )}
        <PublicFooter/>
    </main>
  );
}

export default Raspored;