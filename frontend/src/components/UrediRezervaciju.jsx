// Vlastiti (bez dodatnih biblioteka) sa Bootstrap klasama.
import { useEffect, useRef, useState } from 'react';
import Alert from './Alert';
import OdabirTermina from './OdabirTermina';
import { getBoat } from '../services/fleetServices';
import OdabirUsluga from './OdabirUsluga';
import Ucitavanje from './Ucitavanje';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { alterReservation } from '../services/adminReservationServices';

export default function UrediRezervaciju({ show, onClose, rezervacija, onSpremljeno }) {
  const pointerStartedOnBackdrop = useRef(false);
    useEffect(() => {
      if (!show) return undefined;
      const onKey = (e) => e.key === 'Escape' && onClose();
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }, [show, onClose]);

    const [error, setError] = useState(false);
    const [capacity, setCapacity] = useState(0);
    const [validateForm, setValidateForm] = useState(null);
    const [boat, setBoat] = useState([]);
    const [odabraneUsluge, setOdabraneUsluge] = useState(rezervacija.services?.map((el) => el[0]) ?? []);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState(rezervacija.start_date);
    const [endDate, setEndDate] = useState(rezervacija.end_date);
    const [brojDana, setBrojDana] = useState(differenceInCalendarDays(parseISO(rezervacija.end_date), parseISO(rezervacija.start_date)) + 1)

    const [saving, setSaving] = useState(false);

    useEffect(() => {

        async function fetchData() {
            try {
                const boat = await getBoat(rezervacija.ship_id);
                setBoat(boat);
                setCapacity(boat.model.kapacitet);
                setLoading(false);
            } catch {
                setError('Trenutno ne možemo pristupiti poslužitelju.');
            } 

        }

        fetchData();

    }, []);

    useEffect(() => {
        if (startDate != null && endDate != null) {
            if (startDate <= endDate) {
              setBrojDana(differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1);
          } else {
              setBrojDana(0);
          }
        }
    }, [startDate, endDate]);
  
  if (!show) return null;

    async function handleEditReservation() {
        const validno = await validateForm();
        if (!validno) return;
        let novaRezervacija = {
            "reservation_id": rezervacija.reservation_id,
            "status": "potvrdena",
            "start_date": validno.od,
            "end_date": validno.do,
            "num_of_people": validno.brojOsoba,
            "services": odabraneUsluge
        }
        setSaving(true);
        alterReservation(novaRezervacija).then((response) => {
            onSpremljeno([response[0], response[1]]);
        }).catch((e) => {
            if (e.response?.status === 400) {
                //Do ovdje nikad ne bi trebalo doći jer se
                //već obavlja provjera ispravnosti podataka
                //prije poziva backenda.             
                setError(e.response.data.detail);
            } else {
              const errorMessages = {
                  unavailable: 'Termin je zauzet.',
                  capacity_exceeded: 'Premašen je kapacitet plovila.',
                  invalid_service: 'Odabrana usluga nije dostupna.',
                  not_editable: 'Rezervaciju nije moguće urediti.',
                  not_found: 'Rezervacija nije pronađena.'
              };

              setError(
                  errorMessages[e.response?.data?.detail] ||
                  'Dogodila se pogreška prilikom izmjene rezervacije.'
              );
          }
        }).finally(() => {setSaving(false);})
    }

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
        <div className="modal-dialog modal-dialog-center modal-lg" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 id="prijava-naslov" className="modal-title h4">Uredi rezervaciju</h2>
              <button type="button" className="btn-close" aria-label="Zatvori" onClick={onClose} />
            </div>
            <div className="modal-body">
                {error && <Alert alertType={'danger'} alertText={error} />}
                <OdabirTermina idBrod={rezervacija.ship_id} kapacitet={capacity} onError={setError} setStartDate={setStartDate} setEndDate={setEndDate} setValidateForm={setValidateForm} iskljuciRezervaciju={rezervacija.reservation_id} pocetniOd={rezervacija.start_date} pocetniDo={rezervacija.end_date} pocetniBrOsoba={rezervacija.num_of_people}/>
                <div className="py-2"></div>
                {loading ? <Ucitavanje /> : <OdabirUsluga usluge={boat.services} cijenaDan={boat.basics.cijena_dan} brojDana={brojDana} idRezervacije={rezervacija.reservation_id} onPromjena={setOdabraneUsluge} pocetniOdabir={rezervacija.services} />}
                <button
                    type="submit"
                    className="btn pregled-btn w-100 mt-3 py-2 px-4 d-flex align-items-center justify-content-center"
                    style={{ height: '48px', fontSize: '1.05rem' }}
                    onClick={handleEditReservation}
                    disabled={saving}
                    >
                    {saving ? 'Spremanje...' : 'Potvrdi izmjene'}
                </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </div>
  );
}