import { differenceInSeconds } from "date-fns";
import { useEffect, useState } from "react";
import Alert from "./Alert";

function OdbrojavanjeBlokade({istjeceU, onOdustani, onIsteklo}) { //istjeceU={"2026-12-16T21:08:00+01:00"}
    
    const [secondsDifference, setSecondsDifference] = useState(differenceInSeconds(new Date(istjeceU), new Date()));
    const [isteklo, setIsteklo] = useState(false);
    const [odustao, setOdustao] = useState(false);

    const [istekloAlert, setIstekloAlert] = useState(false);
    const [odustaoAlert, setOdustaoAlert] = useState(false);

    useEffect(() => {

        function countdown() {

            if (isteklo || odustao) return;

            let difference = differenceInSeconds(new Date(istjeceU), new Date());

            if (difference > 0 && !isteklo) {
                setSecondsDifference(difference);
            } else {
                setSecondsDifference(0);
                setIsteklo(true);
                setIstekloAlert(true);

                onIsteklo(true);
            }

        }

        let intervalId = setInterval(countdown, 1000);

        return () => clearInterval(intervalId);

    }, [isteklo, odustao])

    function odustaniOdRezervacije() {
        setOdustao(true);
        setOdustaoAlert(true);
        setSecondsDifference(0);
        onOdustani(true);
    }

    const minutes = Math.floor(secondsDifference / 60);
    const seconds = secondsDifference % 60;

    return (
        <div>
            <div className={`${minutes > 2 ? 'text-muted' : (minutes > 0 ? 'text-warning' : 'text-danger')} d-flex justify-content-end align-items-center gap-2 pb-3`}>
                <svg width="24" height="24" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clip-path="url(#clip0_1_25)">
                        <path d="M10 5V10L13.3333 11.6667M18.3333 10C18.3333 14.6024 14.6024 18.3333 10 18.3333C5.39763 18.3333 1.66667 14.6024 1.66667 10C1.66667 5.39763 5.39763 1.66667 10 1.66667C14.6024 1.66667 18.3333 5.39763 18.3333 10Z" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke={`${minutes > 2 ? '#5c6c7e' : (minutes > 0 ? '#ffc107' : '#dc3545')}`}/>
                    </g>
                    <defs>
                        <clipPath id="clip0_1_25">
                            <rect width="20" height="20" fill="white"/>
                        </clipPath>
                    </defs>
                </svg>
                <span className="fw-bold">
                    {String(minutes).padStart(2, "0")} : {String(seconds).padStart(2, "0")}    
                </span>
                <button className="btn btn-outline-secondary back-link" disabled={isteklo || odustao} onClick={() => odustaniOdRezervacije()}>Odustani</button>
            </div>
            {istekloAlert && <Alert onClose={() => setIstekloAlert(false)} alertType={'danger'} alertText={[<strong>Vaše vrijeme za rezervaciju je isteklo.</strong>, ' Možete nastaviti s rezervacijom, no Vaša rezervacija više nema prioritet nad drugima.']}/>}
            {odustaoAlert && <Alert onClose={() => setOdustaoAlert(false)} alertType={'danger'} alertText={[<strong>Odustali ste od izrade rezervacije.</strong>, ' Započetu rezervaciju možete nastaviti uređivati, no ona više neće imati prioritet nad drugima.']}/>}
        </div>
    )
}

export default OdbrojavanjeBlokade