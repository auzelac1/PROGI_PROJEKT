import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import Alert from '../components/Alert';
import IzvozStatistike from '../components/IzvozStatistike';
import PublicFooter from '../components/PublicFooter';
import PublicHeader from '../components/PublicHeader';
import TablicaKategorija from '../components/TablicaKategorija';
import TablicaPlovila from '../components/TablicaPlovila';
import TablicaUsluga from '../components/TablicaUsluga';
import Ucitavanje from '../components/Ucitavanje';

import { getStatistics } from '../services/statisticsServices';
import { eur, postotak } from '../utils/format';
import { porukaGreske } from '../utils/greske';

const MJESECI = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];
const KRATKI = ['sij', 'velj', 'ožu', 'tra', 'svi', 'lip', 'srp', 'kol', 'ruj', 'lis', 'stu', 'pro'];
const MAX_MJESECI = 24;
const MAX_UNAPRIJED = 12;
const BOJA_PROSLI = '#0E3A5C';
const BOJA_BUDUCI = '#A9BED0';
const OBLIK = /^\d{4}-\d{2}$/;

const uMjesece = (ym) => {
  const [g, m] = ym.split('-').map(Number);
  return g * 12 + (m - 1);
};

const izMjeseci = (n) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;

const tekuciMjesec = () => {
  const sad = new Date();
  return `${sad.getFullYear()}-${String(sad.getMonth() + 1).padStart(2, '0')}`;
};

const prviDatum = (ym) => `${ym}-01`;

const zadnjiDatum = (ym) => {
  const [g, m] = ym.split('-').map(Number);
  return `${ym}-${String(new Date(g, m, 0).getDate()).padStart(2, '0')}`;
};

const nazivMjeseca = (isoDatum) => {
  const [g, m] = isoDatum.slice(0, 7).split('-').map(Number);
  return `${MJESECI[m - 1]} ${g}.`;
};

const kratkiNaziv = (isoDatum) => {
  const [g, m] = isoDatum.slice(0, 7).split('-').map(Number);
  return `${KRATKI[m - 1]} ${String(g).slice(2)}`;
};

const jeBuduci = (isoDatum) => isoDatum.slice(0, 7) > tekuciMjesec();

const zadanoRazdoblje = () => {
  const godina = new Date().getFullYear();
  return { od: `${godina}-01`, kraj: `${godina}-12` };
};

function provjeri({ od, kraj }) {
  if (!OBLIK.test(od) || !OBLIK.test(kraj)) return 'Odaberite početni i završni mjesec.';
  if (uMjesece(od) > uMjesece(kraj)) return 'Početni mjesec ne smije biti nakon završnog.';
  if (uMjesece(kraj) - uMjesece(od) + 1 > MAX_MJESECI) return 'Prikazuje se najviše 24 mjeseca.';
  if (uMjesece(kraj) - uMjesece(tekuciMjesec()) > MAX_UNAPRIJED) return 'Prikazuje se najviše 12 mjeseci unaprijed.';
  return '';
}

function Pokazatelj({ naziv, vrijednost }) {
  return (
    <div className='col-6 col-lg-3'>
      <div className='p-3 border rounded-4 bg-white shadow-sm h-100 text-start'>
        <div className='small text-muted fw-bold'>{naziv}</div>
        <div className='fs-3 fw-bold'>{vrijednost}</div>
      </div>
    </div>
  );
}

function Odjeljak({ naslov, children }) {
  return (
    <section className='p-4 border rounded-4 bg-white shadow-sm mt-4 text-start'>
      <h2 className='h4 mb-3'>{naslov}</h2>
      {children}
    </section>
  );
}

export default function Statistika() {
  const [forma, setForma] = useState(zadanoRazdoblje);
  const [filtri, setFiltri] = useState(zadanoRazdoblje);
  const [rezultat, setRezultat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [greskaForme, setGreskaForme] = useState('');
  const [metrika, setMetrika] = useState('prihod');

  useEffect(() => {
    let otkazano = false;
    const dateFrom = prviDatum(filtri.od);
    const dateTo = zadnjiDatum(filtri.kraj);
    getStatistics(dateFrom, dateTo)
      .then((data) => {
        if (otkazano) return;
        setRezultat({ data, dateFrom, dateTo });
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (otkazano) return;
        setRezultat(null);
        setError(porukaGreske(err));
        setLoading(false);
      });
    return () => {
      otkazano = true;
    };
  }, [filtri]);

  const maxKraj = izMjeseci(uMjesece(tekuciMjesec()) + MAX_UNAPRIJED);
  const gornjaGranica = (od) => izMjeseci(Math.min(uMjesece(maxKraj), uMjesece(od) + MAX_MJESECI - 1));

  const promijeniOd = (vrijednost) => {
    setGreskaForme('');
    setForma((prethodna) => {
      if (!OBLIK.test(vrijednost)) return { ...prethodna, od: vrijednost };
      const kraj = OBLIK.test(prethodna.kraj) ? prethodna.kraj : vrijednost;
      const donja = uMjesece(vrijednost);
      const gornja = Math.min(uMjesece(maxKraj), donja + MAX_MJESECI - 1);
      return { od: vrijednost, kraj: izMjeseci(Math.max(donja, Math.min(uMjesece(kraj), gornja))) };
    });
  };

  const promijeniKraj = (vrijednost) => {
    setGreskaForme('');
    setForma((prethodna) => ({ ...prethodna, kraj: vrijednost }));
  };

  const prikazi = (e) => {
    e.preventDefault();
    const poruka = provjeri(forma);
    if (poruka) {
      setGreskaForme(poruka);
      return;
    }
    setGreskaForme('');
    setError('');
    setLoading(true);
    setFiltri({ ...forma });
  };

  const [monthAsc, setMonthAsc] = useState(0);
  const [revenueAsc, setRevenueAsc] = useState(0);
  const [reservationsAsc, setReservationsAsc] = useState(0);

  const podaci = rezultat ? rezultat.data : null;
  const mjeseci = podaci
    ? podaci.months.map((m) => ({
        mjesec: m.month,
        naziv: nazivMjeseca(m.month),
        oznaka: kratkiNaziv(m.month),
        prihod: Number(m.revenue),
        rezervacije: m.reservations,
        otkazane: m.cancelled,
        buduci: jeBuduci(m.month)
      })).sort((a, b) => {
        if (monthAsc === 1) {
          return uMjesece(a.mjesec) - uMjesece(b.mjesec);
        }

        if (monthAsc === 2) {
          return uMjesece(b.mjesec) - uMjesece(a.mjesec);
        }

        return 0;
    }).sort((a, b) => {
      if (revenueAsc === 1) return a.prihod - b.prihod;
      if (revenueAsc === 2) return b.prihod - a.prihod;
      return 0;
    }).sort((a, b) => {
      if (reservationsAsc === 1) return a.rezervacije - b.rezervacije;
      if (reservationsAsc === 2) return b.rezervacije - a.rezervacije;
      return 0;
    })

    : [];
  const imaBuducih = mjeseci.some((m) => m.buduci);
  const buduceRazdoblje = uMjesece(filtri.kraj) > uMjesece(tekuciMjesec());

  return (
    <main className='pregled'>
      <PublicHeader />
      <div className='container py-5'>
        <h1 className='mb-4 mt-0'>Statistika</h1>

        <form onSubmit={prikazi} className='bg-white p-4 rounded-4 shadow-lg mb-4'>
          <div className='row g-3 align-items-end'>
            <div className='col-md'>
              <label htmlFor='stat-od' className='form-label small text-muted fw-bold text-start d-block mb-1'>
                Od mjeseca
              </label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <input
                  id='stat-od'
                  type='month'
                  className='form-control border-0 bg-transparent shadow-none'
                  value={forma.od}
                  max={maxKraj}
                  required
                  onChange={(e) => promijeniOd(e.target.value)}
                />
              </div>
            </div>
            <div className='col-md'>
              <label htmlFor='stat-kraj' className='form-label small text-muted fw-bold text-start d-block mb-1'>
                Do mjeseca
              </label>
              <div className='input-group border rounded-3 p-1 bg-light'>
                <input
                  id='stat-kraj'
                  type='month'
                  className='form-control border-0 bg-transparent shadow-none'
                  value={forma.kraj}
                  min={OBLIK.test(forma.od) ? forma.od : undefined}
                  max={OBLIK.test(forma.od) ? gornjaGranica(forma.od) : maxKraj}
                  required
                  onChange={(e) => promijeniKraj(e.target.value)}
                />
              </div>
            </div>
            <div className='col-md-auto'>
              <button type='submit' className='btn pregled-btn w-100 py-2 px-4' disabled={loading}>
                Prikaži
              </button>
            </div>
          </div>
        </form>

        {greskaForme && <Alert alertText={greskaForme} alertType='danger' onClose={() => setGreskaForme('')} />}
        {error && <Alert alertText={error} alertType='danger' onClose={() => setError('')} />}
        {loading && <Ucitavanje />}

        {!loading && !error && podaci && (
          <>
            {buduceRazdoblje && (
              <div className='alert alert-info text-start' role='note'>
                Razdoblje obuhvaća i buduće mjesece. Buduće rezervacije još se mogu otkazati ili izmijeniti, pa se prikazane brojke mogu promijeniti.
              </div>
            )}

            <div className='row g-3'>
              <Pokazatelj naziv='Rezervacije' vrijednost={podaci.summary.reservations} />
              <Pokazatelj naziv='Prihod' vrijednost={eur(Number(podaci.summary.revenue))} />
              <Pokazatelj naziv='Prosječna zauzetost flote' vrijednost={postotak(podaci.summary.avg_occupancy)} />
              <Pokazatelj naziv='Otkazane rezervacije' vrijednost={podaci.summary.cancelled} />
            </div>

            <Odjeljak naslov='Rezervacije i prihod po mjesecima'>
              <div className='btn-group mb-3' role='group' aria-label='Prikaz grafa'>
                <button
                  type='button'
                  className={`btn ${metrika === 'prihod' ? 'pregled-btn' : 'btn-outline-secondary'}`}
                  aria-pressed={metrika === 'prihod'}
                  onClick={() => setMetrika('prihod')}
                >
                  Prihod
                </button>
                <button
                  type='button'
                  className={`btn ${metrika === 'rezervacije' ? 'pregled-btn' : 'btn-outline-secondary'}`}
                  aria-pressed={metrika === 'rezervacije'}
                  onClick={() => setMetrika('rezervacije')}
                >
                  Rezervacije
                </button>
              </div>

              <div
                style={{ width: '100%', height: 320 }}
                role='img'
                aria-label={`Stupčasti graf: ${metrika === 'prihod' ? 'prihod' : 'broj rezervacija'} po mjesecima. Iste podatke sadrži tablica ispod grafa.`}
              >
                <ResponsiveContainer width='100%' height='100%'>
                  {/*  */}
                  <BarChart data={mjeseci} margin={{ top: 8, right: 8, left: window.innerWidth < 768 ? 35 : 45, bottom: 8 }}>
                    <CartesianGrid strokeDasharray='3 3' vertical={false} />
                    <XAxis dataKey='oznaka' tick={{ fontSize: 12 }} />
                    <YAxis
                      allowDecimals={false}
                      width={metrika === 'prihod' ? 90 : 40}
                      tickFormatter={(v) => (metrika === 'prihod' ? eur(v) : v)}
                    />
                    <Tooltip
                      formatter={(v) => [metrika === 'prihod' ? eur(v) : v, metrika === 'prihod' ? 'Prihod' : 'Rezervacije']}
                      labelFormatter={(_, stavke) => (stavke && stavke.length > 0 ? stavke[0].payload.naziv : '')}
                    />
                    <Bar dataKey={metrika} radius={[4, 4, 0, 0]}>
                      {mjeseci.map((m) => (
                        <Cell key={m.mjesec} fill={m.buduci ? BOJA_BUDUCI : BOJA_PROSLI} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className='d-flex flex-wrap gap-4 small mt-2'>
                <span>
                  <span className='d-inline-block rounded-1 me-2 align-middle' style={{ width: 14, height: 14, background: BOJA_PROSLI }} />
                  Prošli i tekući mjeseci
                </span>
                {imaBuducih && (
                  <span>
                    <span className='d-inline-block rounded-1 me-2 align-middle' style={{ width: 14, height: 14, background: BOJA_BUDUCI }} />
                    Budući mjeseci
                  </span>
                )}
              </div>

              <div className='table-responsive mt-4'>
                <table className='table align-middle text-start'>
                  <thead>
                    <tr>
                      <th>Mjesec <button className='border-0' style={{background: "#F2F6F8", color: "#0E3A5C"}} onClick={() => setMonthAsc((prev) => (prev + 1) % 3)}>{monthAsc === 0 ? '◆' : monthAsc === 1 ? '▼' : '▲'}</button></th>
                      <th className='text-end'>Rezervacije <button className='border-0' style={{background: "#F2F6F8", color: "#0E3A5C"}} onClick={() => setReservationsAsc((prev) => (prev + 1) % 3)}>{reservationsAsc === 0 ? '◆' : reservationsAsc === 1 ? '▼' : '▲'}</button></th>
                      <th className='text-end'>Otkazane</th>
                      <th className='text-end'>Prihod <button className='border-0' style={{background: "#F2F6F8", color: "#0E3A5C"}} onClick={() => setRevenueAsc((prev) => (prev + 1) % 3)}>{revenueAsc === 0 ? '◆' : revenueAsc === 1 ? '▼' : '▲'}</button></th>
                    </tr>
                  </thead>
                  <tbody>
                    {mjeseci.map((m) => {
                      const buduci = jeBuduci(m.mjesec);
                      return (
                        <tr key={m.mjesec} className={buduci ? 'text-muted' : ''} style={buduci ? { opacity: 0.65 } : undefined}>
                          <td>{nazivMjeseca(m.mjesec)}</td>
                          <td className='text-end'>{m.rezervacije}</td>
                          <td className='text-end'>{m.otkazane}</td>
                          <td className='text-end'>{eur(Number(m.prihod))}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className='table-group-divider'>
                    <tr className='fw-bold'>
                      <td>Ukupno</td>
                      <td className='text-end'>{podaci.summary.reservations}</td>
                      <td className='text-end'>{podaci.summary.cancelled}</td>
                      <td className='text-end'>{eur(Number(podaci.summary.revenue))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Odjeljak>

            <Odjeljak naslov='Zauzetost po plovilima'>
              <TablicaPlovila plovila={podaci.fleet_occupancy} />
            </Odjeljak>

            <Odjeljak naslov='Najtraženije kategorije plovila'>
              <TablicaKategorija kategorije={podaci.cat_stat} />
            </Odjeljak>

            <Odjeljak naslov='Najtraženije dodatne usluge'>
              <TablicaUsluga usluge={podaci.services_stat} />
            </Odjeljak>

            <IzvozStatistike data={rezultat.data} dateFrom={rezultat.dateFrom} dateTo={rezultat.dateTo} />
          </>
        )}
      </div>
      <PublicFooter />
    </main>
  );
}
