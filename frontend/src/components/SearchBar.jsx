import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCategories, getPorts } from '../services/fleetServices';

export default function SearchBar({ admin = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [today] = useState(() => new Date().toLocaleDateString('en-CA'));

  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('date_from') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('date_to') || '');
  const [numOfPeople, setNumOfPeople] = useState(searchParams.get('num_of_people') || '');
  const [port, setPort] = useState(searchParams.get('port') || '');
  const [idBrod, setIdBrod] = useState(searchParams.get('id_brod') || '');
  const [naziv, setNaziv] = useState(searchParams.get('naziv') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'aktivan');

  const [categories, setCategories] = useState([]);
  const [ports, setPorts] = useState([]);

  useEffect(() => {
    Promise.all([getCategories(), getPorts()])
      .then(([catRes, portRes]) => {
        setCategories(catRes);
        setPorts(portRes);
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    if (e) e.preventDefault();

    if (admin) {
      const adminParams = new URLSearchParams(searchParams);
      adminParams.delete('date_from');
      adminParams.delete('date_to');
      const polja = {
        category,
        num_of_people: numOfPeople,
        port,
        id_brod: idBrod,
        naziv: naziv.trim(),
        status
      };
      Object.keys(polja).forEach((kljuc) => {
        if (polja[kljuc]) adminParams.set(kljuc, polja[kljuc]);
        else adminParams.delete(kljuc);
      });
      navigate('/fleet?' + adminParams.toString());
      return;
    }

    if ((dateFrom && !dateTo) || (!dateFrom && dateTo)) {
      alert('Molimo unesite oba datuma (datum od i datum do) ili ostavite oba prazna.');
      return;
    }

    if (dateFrom && dateTo) {
      //Tonko: today je definirana u cijeloj funkciji searchbar umjesto samo ovdje,
      // u izborniku datuma je stavljena provjera
      //ovo vec ne treba, al nek ostane
      if (dateFrom < today) {
        alert('Datum od ne može biti u prošlosti.');
        return;
      }
      if (dateFrom > dateTo) {
        alert('Datum od ne može biti kasniji od datuma do.');
        return;
      }
    }

    const params = new URLSearchParams(searchParams);

    if (category) params.set('category', category); else params.delete('category');
    if (dateFrom) params.set('date_from', dateFrom); else params.delete('date_from');
    if (dateTo) params.set('date_to', dateTo); else params.delete('date_to');
    if (numOfPeople) params.set('num_of_people', numOfPeople); else params.delete('num_of_people');
    if (port) params.set('port', port); else params.delete('port');

    navigate(`/plovila?${params.toString()}`);
  };

  return (
    <div className="bg-white p-4 rounded-4 shadow-lg" style={{ maxWidth: '1600px' }}>
      <form onSubmit={handleSearch}>
        <div className="row g-3 align-items-end">
          <div className="col-12 col-sm-6 col-xl">
            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Kategorija</label>
            <div className="input-group border rounded-3 p-1 bg-light">
              <span className="input-group-text bg-transparent border-0 text-muted ps-2">⛵</span>
              <select
                className="form-select border-0 bg-transparent shadow-none px-1"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Sve kategorije</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
          {!admin && (
         <>
          <div className="col-12 col-sm-6 col-xl">
            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Datum od</label>
            <div className="input-group border rounded-3 p-1 bg-light">
              <span className="input-group-text bg-transparent border-0 text-muted ps-2">📅</span>
              <input
                type="date"
                className="form-control border-0 bg-transparent shadow-none px-1"
                value={dateFrom}
                //Tonko: odmah se tu provjerava logika za najmanji/najveci datum
                min={today}
                max={dateTo || null}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl">
            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Datum do</label>
            <div className="input-group border rounded-3 p-1 bg-light">
              <span className="input-group-text bg-transparent border-0 text-muted ps-2">🌙</span>
              <input
                type="date"
                className="form-control border-0 bg-transparent shadow-none px-1"
                value={dateTo}
                //Tonko: tu se samo min gleda, max moze bit kad bilo
                min={dateFrom || today}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>
         </>
          )}
          <div className="col-12 col-sm-6 col-xl">
            <label className="form-label small text-muted fw-bold text-start d-block mb-1">{admin ? 'Kapacitet' : 'Gosti'}</label>
            <div className="input-group border rounded-3 p-1 bg-light">
              <span className="input-group-text bg-transparent border-0 text-muted ps-2">👥</span>
              <input
                type="number"
                min="1"
                className="form-control border-0 bg-transparent shadow-none px-1"
                placeholder="8 osoba"
                value={numOfPeople}
                onChange={(e) => setNumOfPeople(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl">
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
                  <option key={p.id_luka} value={p.id_luka}>{p.ime_luka}</option>
                ))}
              </select>
            </div>
          </div>
            {admin && (
            <>
              <div className='col-12 col-sm-6 col-xl'>
                <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Oznaka</label>
                <div className='input-group border rounded-3 p-1 bg-light'>
                  <span className='input-group-text bg-transparent border-0 text-muted ps-2'>#</span>
                  <input
                    type='number'
                    min='1'
                    className='form-control border-0 bg-transparent shadow-none px-1'
                    value={idBrod}
                    onChange={(e) => setIdBrod(e.target.value)}
                  />
                </div>
              </div>
              <div className='col-12 col-sm-6 col-xl'>
                <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Naziv</label>
                <div className='input-group border rounded-3 p-1 bg-light'>
                  <span className='input-group-text bg-transparent border-0 text-muted ps-2'>🚤</span>
                  <input
                    type='text'
                    className='form-control border-0 bg-transparent shadow-none px-1'
                    value={naziv}
                    onChange={(e) => setNaziv(e.target.value)}
                  />
                </div>
              </div>
              <div className='col-12 col-sm-6 col-xl'>
                <label className='form-label small text-muted fw-bold text-start d-block mb-1'>Status</label>
                <div className='input-group border rounded-3 p-1 bg-light'>
                  <select
                    className='form-select border-0 bg-transparent shadow-none px-1'
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value='aktivan'>Aktivna</option>
                    <option value='neaktivan'>Neaktivna</option>
                    <option value='svi'>Sva</option>
                  </select>
                </div>
              </div>
            </>
          )}
          <div className="col-12 col-xl-auto">
            <button
              type="submit"
              className="btn pregled-btn w-100 py-2 px-4 d-flex align-items-center justify-content-center"
              style={{ height: '48px', fontSize: '1.05rem' }}
            >
              Pretraži
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}