import { useState } from 'react';
import { eur } from '../utils/format';

export default function TablicaKategorija({ kategorije }) {

  const [revenueAsc, setRevenueAsc] = useState(0);

  const k = revenueAsc === 0 ? kategorije : [...kategorije].sort((a, b) => {
    if (revenueAsc === 1) return a.revenue - b.revenue;
    if (revenueAsc === 2) return b.revenue - a.revenue;
    return 0;
  })

  if (!kategorije || kategorije.length === 0) {
    return <p>Nema podataka o kategorijama za odabrano razdoblje.</p>;
  }

  return (
    <div className='table-responsive'>
      <table className='table align-middle text-start'>
        <thead>
          <tr>
            <th>Kategorija</th>
            <th className='text-end'>Rezervacije</th>
            <th className='text-end'>Dani najma</th>
            <th className='text-end'>Prihod <button className='border-0' style={{background: "#F2F6F8", color: "#0E3A5C"}} onClick={() => setRevenueAsc((prev) => (prev + 1) % 3)}>{revenueAsc === 0 ? '◆' : revenueAsc === 1 ? '▼' : '▲'}</button></th>
          </tr>
        </thead>
        <tbody>
          {k.map((kategorija) => (
            <tr key={kategorija.category_name}>
              <td>{kategorija.category_name}</td>
              <td className='text-end'>{kategorija.reservations}</td>
              <td className='text-end'>{kategorija.rented_days}</td>
              <td className='text-end'>{eur(Number(kategorija.revenue))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}