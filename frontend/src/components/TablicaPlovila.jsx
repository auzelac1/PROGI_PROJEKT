import { useState } from 'react';
import { eur, postotak } from '../utils/format';

export default function TablicaPlovila({ plovila }) {

  const [rentedAsc, setRentedAsc] = useState(0);
  const [revenueAsc, setRevenueAsc] = useState(0);

  const p = rentedAsc === 0 && revenueAsc === 0 ? plovila : [...plovila].sort((a, b) => {
    if (revenueAsc === 1) return a.revenue - b.revenue;
    if (revenueAsc === 2) return b.revenue - a.revenue;
    return 0;
  }).sort((a, b) => {
    if (rentedAsc === 1) return a.rented_days - b.rented_days;
    if (rentedAsc === 2) return b.rented_days - a.rented_days;
    return 0;
  });

  if (!plovila || plovila.length === 0) {
    return <p>Nema podataka o plovilima za odabrano razdoblje.</p>;
  }

  return (
    <div className='table-responsive'>
      <table className='table align-middle text-start'>
        <thead>
          <tr>
            <th>Plovilo</th>
            <th>Luka</th>
            <th className='text-end'>Dani najma <button className='border-0' style={{background: "#F2F6F8", color: "#0E3A5C"}} onClick={() => setRentedAsc((prev) => (prev + 1) % 3)}>{rentedAsc === 0 ? '◆' : rentedAsc === 1 ? '▼' : '▲'}</button></th>
            <th className='text-end'>Dostupni dani</th>
            <th className='text-end'>Zauzetost</th>
            <th className='text-end'>Prihod <button className='border-0' style={{background: "#F2F6F8", color: "#0E3A5C"}} onClick={() => setRevenueAsc((prev) => (prev + 1) % 3)}>{revenueAsc === 0 ? '◆' : revenueAsc === 1 ? '▼' : '▲'}</button></th>
          </tr>
        </thead>
        <tbody>
          {p.map((plovilo) => (
            <tr key={plovilo.boat_id}>
              <td>
                {plovilo.boat_name}
                {!plovilo.active && (
                  <span className='badge text-bg-danger ms-2'>Neaktivno</span>
                )}
              </td>
              <td>{plovilo.port_name}</td>
              <td className='text-end'>{plovilo.rented_days}</td>
              <td className='text-end'>{plovilo.days_available}</td>
              <td className='text-end'>{postotak(plovilo.occupancy)}</td>
              <td className='text-end'>{eur(Number(plovilo.revenue))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}