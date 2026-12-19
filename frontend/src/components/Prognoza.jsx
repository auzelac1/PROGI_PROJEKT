import { useStyles } from "../useStyles"
import indexCss from '../styles/index.css?url';
import { addDays, differenceInDays, eachDayOfInterval, format, getWeek, isSameDay } from "date-fns";
import { hr } from "date-fns/locale";
import { useEffect, useState } from "react";
import getWeatherDescription from "../utils/weatherDescription";

function Prognoza({lat, lng, imeLuke, startDate = null, endDate = null}) {
    useStyles(indexCss);

    const brojDana = differenceInDays(endDate, startDate) + 1;
    const [weather, setWeather] = useState(null);

    const [notification, setNotification] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        
        const controller = new AbortController();

        async function getForecast() {

            setNotification(false);
            //Postoji mogućnost da se API-ju pristupa dok razdoblje za prognozu na API-ju nije 
            //ažurirano pa dolazi do greške. Zato je ograničenje prognoze 14 dana unaprijed.
            const forecastStart = addDays(new Date().setHours(1, 0, 0, 0), 1);
            const forecastEnd = addDays(new Date().setHours(1, 0, 0, 0), 14);

            if (!startDate || !endDate) {
                setNotification('Unesite oba datuma za prikaz prognoze.');
                return;
            }

            let start = new Date(startDate).setHours(1, 0, 0, 0);
            let end = new Date(endDate).setHours(1, 0, 0, 0);

            if (start > end) {
                let pom = start;
                start = end;
                end = pom;
            }

            if (start > forecastEnd) {
                setNotification('Prognoza je dostupna najranije 14 dana prije.'); 
                setWeather([]);
                return;
            }

            if (start >= forecastStart && start <= forecastEnd && end >= forecastStart && end <= forecastEnd) {
                setNotification(false);
            } else if (start >= forecastStart && start <= forecastEnd) {
                end = forecastEnd;
                setNotification('Prognoza je dostupna najranije 14 dana prije.');
            } else if (end >= forecastStart && end <= forecastEnd) {
                start = forecastStart;
                setNotification('Prognoza je dostupna najranije 14 dana prije.');
            } else {
                start = forecastStart;
                end = forecastEnd;
                setNotification(`Prognoza je dostupna samo za razdoblje od ${format(forecastStart, 'dd. MM. yyyy.')} do ${format(forecastEnd, 'dd. MM. yyyy.')}`)
            }

            const OPEN_METEO_API = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,precipitation_probability_max&timezone=Europe%2FBerlin&wind_speed_unit=kn&start_date=${format(start, 'yyyy-MM-dd')}&end_date=${format(end, 'yyyy-MM-dd')}`

            try {
                const meteoResponse = await fetch(OPEN_METEO_API, {
                    signal: controller.signal
                });
                if (!meteoResponse.ok) {
                    throw new Error();
                }
                const meteoData = await meteoResponse.json();
                setWeather(meteoData.daily);
                setError(false);
            } catch (error) {
                 if (error.name === "AbortError") {
                    return;
                }

                setNotification(false);
                setError('Prognoza trenutno nije dostupna.');
                setWeather([]);
            }
        }

        getForecast();

        return () => {
            controller.abort();
        };
    
    }, [lat, lng, startDate, endDate])

    return (
        <div className="row g-0">
            <h2 className="h3">Vremenska prognoza</h2>
            {notification && <div className="alert alert-primary" role="alert">
                {notification}
            </div>}
            {error && <div className="alert alert-danger" role="alert">
                {error}
            </div>}
            {weather?.time?.map((day, index) => (
                <div className="col-12 col-md-6 col-lg-4 col-xl-3 p-2">
                    <div className="forecast-day bg-white rounded-4 shadow-sm border px-4 py-4">
                        <div className="weatherIcon d-flex justify-content-between mb-lg-1">
                            <div dangerouslySetInnerHTML={{__html: getWeatherDescription(weather.weather_code[index]).icon}}></div>
                            <p className="h5 fw-bold d-flex align-items-end justify-content-around flex-column p-2"><span className="small text-muted">{format(new Date(weather.time[index]), "EEEE", { locale: hr })}</span><span>{format(new Date(weather.time[index]), "d. M. yyyy.")}</span></p>
                        </div>
                        <div className="weather-data">
                            <p className="h1 fw-bold d-inline-block">{Math.round(weather.temperature_2m_max[index])}°</p>
                            <span className="h3 text-muted fw-normal">/ {Math.round(weather.temperature_2m_min[index])}°</span>
                            <div className="h5 row mb-1">
                                <p className="small text-muted col-6 d-flex align-items-end">Vjetar</p>
                                <p className="fw-bold col-6 text-end d-flex justify-content-end align-items-center"><span className="fw-bold h4 mb-0" style={{rotate: `${weather.wind_direction_10m_dominant[index] + 90}deg`}}>➔</span>{Math.round(weather.wind_speed_10m_max[index])} kn</p>
                            </div>
                            <div className="h5 row mb-1">
                                <p className="small text-muted col-6 d-flex align-items-end">Udari vjetra</p>
                                <p className="fw-bold col-6 text-end d-flex justify-content-end align-items-center">{Math.round(weather.wind_gusts_10m_max[index])} kn</p>
                            </div>
                            <div className="h5 row mb-1">
                                <p className="small text-muted col-6 d-flex align-items-end">UV indeks</p>
                                <p className="fw-bold col-6 text-end d-flex justify-content-end align-items-center">{Math.round(weather.uv_index_max[index] * 10) / 10}</p>
                            </div>
                            <div className="h5 row mb-1">
                                <p className="small text-muted col-6 d-flex align-items-end">Izlazak</p>
                                <p className="fw-bold col-6 text-end d-flex justify-content-end align-items-center">{weather.sunrise[index].slice(11, 16)}</p>
                            </div>
                            <div className="h5 row mb-1">
                                <p className="small text-muted col-6 d-flex align-items-end">Zalazak</p>
                                <p className="fw-bold col-6 text-end d-flex justify-content-end align-items-center">{weather.sunset[index].slice(11, 16)}</p>
                            </div>
                            <div className="h5 row mb-1">
                                <p className="small text-muted col-6 d-flex align-items-end">Padaline</p>
                                <p className="fw-bold col-6 text-end d-flex justify-content-end align-items-center">{weather.precipitation_probability_max[index]}%</p>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}

export default Prognoza