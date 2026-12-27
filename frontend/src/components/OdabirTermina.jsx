import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";

import { DateRange } from 'react-date-range';
import { hr } from "date-fns/locale";
import format from "date-fns/format"
import { addDays } from 'date-fns';
import 'react-date-range/dist/styles.css'; // main style file
import 'react-date-range/dist/theme/default.css'; // theme css file
import { differenceInCalendarDays, isSameDay } from 'date-fns';
import { eachDayOfInterval } from 'date-fns';

import { getBusyDates } from "../services/fleetServices";
import { useProfileContext } from "../contexts/ProfileContext";

import { changePhoneNumber } from "../services/profileServices";
import { getAllReservations } from "../services/adminReservationServices";


function firstAvailable(disabledDates) {
    for (let i = 1; i < 366; i++) {
        const date = addDays(new Date(), i);

        let isAvailable = !disabledDates.some((day) => isSameDay(date, day));

        if (isAvailable) {
            return date;
        } 
    }

    return false;
}

function OdabirTermina({idBrod, kapacitet, onError, setValidateForm, setStartDate, setEndDate, iskljuciRezervaciju = -1}) {
    const {loggedUser, setLoggedUser} = useProfileContext();
    let phoneInput = true;
    if (loggedUser.telefon || Number(iskljuciRezervaciju) !== -1) {
        phoneInput = false;
    }

    const [searchParams] = useSearchParams();

    const [passengers, setPassengers] = useState(searchParams.get('num_of_people') ?? '');
    const [dateFrom, setDateFrom] = useState(searchParams.get('date_from'));
    const [dateTo, setDateTo] = useState(searchParams.get('date_to'));
    const [phone, setPhone] = useState('');

    const [loading, setLoading] = useState(true);

    const [busyDates, setBusyDates] = useState([]);
    const [disabledDates, setDisabledDates] = useState([]);

    const [datesError, setDatesError] = useState(false);
    const [passengersError, setPassengersError] = useState(false);
    const [phoneError, setPhoneError] = useState(false);

    const [state, setState] = useState([]);

    useEffect(() => {

        async function fetchData() {
            try {
                let reservationDateFrom = null;
                let reservationDateTo = null;
                let reservationNumOfPeople = null;
                if (Number(iskljuciRezervaciju) !== -1) {
                    let reservations = await getAllReservations({status: 'potvrdena'});
                    let reservation = reservations.find(res => res.reservation_id === Number(iskljuciRezervaciju));
                    if (reservation) {
                        reservationDateFrom = reservation.start_date;
                        reservationDateTo = reservation.end_date;
                        reservationNumOfPeople = reservation.num_of_people;

                        setDateFrom(reservation.start_date);
                        setDateTo(reservation.end_date);
                        setPassengers(reservation.num_of_people);
                    }
                }

                const dates = await getBusyDates(idBrod, Number(iskljuciRezervaciju));
                setBusyDates(dates);
                setLoading(false);

                const d = dates.flatMap(range =>
                    eachDayOfInterval({
                        start: new Date(range.od),
                        end: new Date(range.do)
                    })
                )

                setDisabledDates(d);

                if (reservationDateFrom === null) {
                    const date = firstAvailable(d);
                    if (date) {
                        setState([
                            {
                                startDate: dateFrom ? new Date(dateFrom) : date,
                                endDate: dateTo ? new Date(dateTo) : date,
                                key: 'selection'
                            }
                        ])
                        if (!dateFrom) {
                            setDateFrom(format(date, 'yyyy-MM-dd'));
                        } 
                    } else {
                        setState([
                            {
                                startDate: dateFrom ? new Date(dateFrom) : addDays(new Date(), 1),
                                endDate: dateTo ? new Date(dateTo) : addDays(new Date(), 1),
                                key: 'selection'
                            }
                        ])
                        if (!dateFrom) {
                            setDateFrom(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
                        } 
                    }

                    if (setStartDate && setEndDate) {
                        // prognoza se prikazuje tek kad su zadana oba datuma
                        setStartDate(dateFrom && dateTo ? dateFrom : null);
                        setEndDate(dateFrom && dateTo ? dateTo : null);
                    }
                } else {
                    setState([
                        {
                            startDate: new Date(reservationDateFrom),
                            endDate: new Date(reservationDateTo),
                            key: 'selection'
                        }
                    ])

                    if (setStartDate && setEndDate) {
                        // prognoza se prikazuje tek kad su zadana oba datuma
                        setStartDate(reservationDateFrom);
                        setEndDate(reservationDateTo);
                    }
                }

            } catch {
                onError('Pojavio se problem prilikom komunikacije s poslužiteljem.');
            }
            
        }

        fetchData();

    }, [])

    useEffect(() => {
        document.addEventListener("click", hideOnClick, true);
    }, []);

    const [showCalendar, setShowCalendar] = useState(false);
    /* const [selectedDates, setSelectedDates] = useState(0); */
    const calRef = useRef(null);
    // fokus kalendara prije zadnje promjene: [raspon, 0] = bira se početak, [raspon, 1] = bira se kraj
    const focusRef = useRef([0, 0]);

    const hideOnClick = (e) => {
        if (calRef.current && !calRef.current.contains(e.target)) {
            setShowCalendar(false);
        }
    }

    async function validate() {
        if (loading) {
            return null;
        }

        let valid = true;
        // Tonko: frontend nije dopustavo rezervaciju na jedan dan, iako bi trebalo biti moguće
        if (differenceInCalendarDays(new Date(dateTo), new Date(dateFrom)) < 0) {
            setDatesError('Najmanje razdoblje najma iznosi 1 dan.');
            valid = false;
        }
        if (differenceInCalendarDays(new Date(dateTo), new Date(dateFrom)) > 29) {
            setDatesError('Najdulje razdoblje najma iznosi 30 dana.');
            valid = false;
        }
        if (!passengers || passengers <= 0) {
            setPassengersError('Broj putnika mora biti veći od 0.');
            valid = false;
        } else if (passengers > kapacitet) {
            setPassengersError(`Najveći broj putnika na plovilu je ${kapacitet}.`)
            valid = false;
        }
        if (new Date(dateFrom) < addDays(new Date().setHours(1, 0, 0, 0), 1) || new Date(dateTo) < addDays(new Date().setHours(1, 0, 0, 0), 1)
            || new Date(dateFrom) > addDays(new Date().setHours(1, 0, 0, 0), 366) || new Date(dateTo) > addDays(new Date().setHours(1, 0, 0, 0), 396)
        ) {
            setDatesError(`Datum povratka ili polaska ne smije biti prije ${format(addDays(new Date(), 1), 'dd. MM. yyyy.')}, datum polaska poslije ${format(addDays(new Date(), 366), 'dd. MM. yyyy.')} te datum povratka poslije ${format(addDays(new Date(), 396), 'dd. MM. yyyy.')}`)
            valid = false;
        } 
        if (!dateFrom || !dateTo) {
            setDatesError('Potrebno je unijeti datume preuzimanja i povratka.');
            valid = false;
        }
        if (dateFrom && dateTo) {
            const reservationRange = eachDayOfInterval({
                start: new Date(dateFrom),
                end: new Date(dateTo)
            });

            const validRange = !reservationRange.some((resDate) => disabledDates.some((date) => isSameDay(resDate, date)));
            if (!validRange) {
                setDatesError('Razdoblje rezervacije ne smije sadržavati dane nedostupnosti plovila.');
                valid = false;
            }
        }
        if (phoneInput) {
            if (!phone) {
                setPhoneError('Potrebno je unijeti broj telefona.')
                valid = false;
            }
            const formattedPhone = phone.replace(/[\s()-]/g, "");
            const phoneRegex = /^(\+[1-9]\d{7,14})?$/;
            if (!phoneRegex.test(formattedPhone)) {
                setPhoneError(["Broj telefona mora biti u obliku ", <strong>+1234567890</strong>, " i ne smije biti dulji od ", <strong>15</strong>, " znamenki."]);
                valid = false;
            }

            if (valid) {
                try {
                    const data = await changePhoneNumber(loggedUser.uuid, phone, loggedUser.ime, loggedUser.prezime);
                    const editedUser = {
                        ...loggedUser,
                        telefon: phone,
                    }
                    setLoggedUser(editedUser);
                } catch {
                    onError('Dogodila se pogreška prilikom komunikacije s poslužiteljem.');
                    valid = false;
                }
            }

        }

        if (!valid) {
            return false;
        } 

        onError(false);
        return {
            od: dateFrom,
            do: dateTo,
            brojOsoba: Number(passengers)
        }

    }

    useEffect(() => {
        setValidateForm(() => validate);
    }, [dateFrom, dateTo, passengers, phone, disabledDates, loading]);

    function changeDates(item) {
        const rasponOdabran = focusRef.current[1] === 1 || !isSameDay(item.selection.startDate, item.selection.endDate);
        setDatesError(false);
        setState([item.selection]);
        setDateFrom(format(item.selection.startDate, 'yyyy-MM-dd'));
        setDateTo(format(item.selection.endDate, 'yyyy-MM-dd'));
        if (setStartDate && setEndDate) {
            // prvi klik postavi početak i kraj na isti dan; dok nije odabran i kraj, prognoze nema
            setStartDate(rasponOdabran ? format(item.selection.startDate, 'yyyy-MM-dd') : null);
            setEndDate(rasponOdabran ? format(item.selection.endDate, 'yyyy-MM-dd') : null);
        }

        if (rasponOdabran) {
            setShowCalendar(false);
        }
    }

    function styleUnavailableDates(day) {
        let line = null;
        let isDisabled = disabledDates.some(date => isSameDay(date, day));
        if (isDisabled) {
            line = (
                <div
                    style={{
                        height: "3px",
                        width: "25px",
                        background: "#dc3545",
                        borderRadius: '10px',
                        position: "absolute",
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)'
                    }}
                />
            )
        }
        return (
            <div style={{background: isDisabled ? '#ffcccc' : '', width: isDisabled ? '100%' : ''}} >
            {line}
            <span style={{color: isDisabled ? '#dc3545' : ''}}>{format(day, "d")}</span>
            </div>
        )
    }


    return (
        <div className="">
            <div className="row">
                <div className={`col-md-${phoneInput ? '4' : '6'} calendar-wrapper`} ref={calRef}>
                    <label htmlFor={`termin-${idBrod}`} className="form-label small text-muted fw-bold text-start d-block mb-1">Razdoblje rezervacije</label>
                    <div className={`input-group border rounded-3 bg-light ${datesError ? 'is-invalid' : ''}`}>
                        <button
                            id={`termin-${idBrod}`}
                            // Tonko: promjena iz tekst oblika
                            type="button"
                            className={`form-control calendar-trigger bg-transparent shadow-none text-start d-flex align-items-center gap-2 user-select-none ${datesError ? 'is-invalid' : ''}`}
                            disabled={loading}
                            aria-expanded={showCalendar}
                            aria-controls={`kalendar-${idBrod}`}
                            onClick={() => { focusRef.current = [0, 0]; setShowCalendar((prev) => !prev); }}
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="flex-shrink-0" aria-hidden="true">
                                <rect x="3" y="5" width="18" height="16" rx="2" />
                                <path d="M16 3v4M8 3v4M3 11h18" />
                            </svg>
                            <span className={dateFrom && dateTo ? '' : 'text-muted'}>
                                {dateFrom && dateTo ? `${format(new Date(dateFrom), 'dd. MM. yyyy.')} - ${format(new Date(dateTo), 'dd. MM. yyyy.')}` : 'Odaberite datume preuzimanja i povratka'}
                            </span>
                        </button>
                    </div>
                    {showCalendar && (
                        <div id={`kalendar-${idBrod}`} className="calendar-popup shadow-lg rounded-4">
                            <DateRange
                                editableDateInputs={true}
                                onChange={(item) => {
                                    const { startDate, endDate } = item.selection;

                                    if (differenceInCalendarDays(endDate, startDate) > 29) {
                                        setDatesError('Najdulje razdoblje najma iznosi 30 dana.')
                                        return
                                    }

                                    if(startDate > addDays(new Date(), 366)) {
                                        setDatesError(`Datum preuzimanja najkasnije može biti ${format(addDays(new Date(), 366), 'dd. MM. yyyy.')}`);
                                        return;
                                    }

                                    changeDates(item);
                                }}
                                moveRangeOnFirstSelection={false}
                                onRangeFocusChange={(focus) => { focusRef.current = focus; }}
                                ranges={state}
                                locale={hr}
                                months={2}
                                direction={window.innerWidth < 768 ? "vertical" : "horizontal"}
                                minDate={addDays(new Date(), 1)}
                                maxDate={addDays(new Date(), 396)}
                                disabledDates={disabledDates}
                                dayContentRenderer={styleUnavailableDates}
                                rangeColors={['#0E3A5C']}
                            />
                        </div>
                    )}
                    {datesError && <div className="invalid-feedback">
                        {datesError}
                    </div>}
                </div>
                <div className={`col-md-${phoneInput ? '4' : '6'}`}>
                    <label className="form-label small text-muted fw-bold text-start d-block mb-1">Broj osoba</label>
                    <div className={`input-group border rounded-3 bg-light ${passengersError ? 'is-invalid' : ''}`}>
                        <input
                            type="number"
                            className={`form-control bg-transparent shadow-none ${passengersError ? 'is-invalid' : ''}`}
                            placeholder="Unesite broj osoba"
                            value={passengers}
                            step="1"
                            min="1"
                            onChange={(e) => {setPassengers(e.target.value); if (e.target.value <= kapacitet) {setPassengersError(false)} else {setPassengersError(`Najveći broj putnika na plovilu je ${kapacitet}.`)}}}
                            disabled={loading}
                        />
                    </div>
                    {passengersError && <div className="invalid-feedback">
                        {passengersError}
                    </div>}
                </div>
                <div className={`col-md-${phoneInput ? '4' : ' d-none'}`} >
                    <label className="form-label small text-muted fw-bold text-start d-block mb-1">Broj telefona</label>
                    <div className={`input-group border rounded-3 bg-light ${phoneError ? 'is-invalid' : ''}`}>
                        <input
                            type="text"
                            className={`form-control bg-transparent shadow-none ${phoneError ? 'is-invalid' : ''}`}
                            placeholder="Unesite broj telefona"
                            value={phone}
                            onChange={(e) => {setPhone(e.target.value); setPhoneError(false)}}
                            disabled={loading}
                        />
                    </div>
                    {phoneError && <div className="invalid-feedback">
                        {phoneError}
                    </div>}
                </div>
            </div>
            
        </div>
    )
}

export default OdabirTermina;