import { postotak } from '../utils/format';

export default function TablicaUsluga({ usluge }) {
  if (!usluge || usluge.length === 0) {
    return <p>Nema podataka o uslugama za odabrano razdoblje.</p>;
  }

  return (
    <div className='table-responsive'>
      <table className='table align-middle text-start'>
        <thead>
          <tr>
            <th>Usluga</th>
            <th className='text-end'>Rezervacije</th>
            <th className='text-end'>Udio</th>
          </tr>
        </thead>
        <tbody>
          {usluge.map((usluga) => (
            <tr key={usluga.service_id}>
              <td>{usluga.service_name}</td>
              <td className='text-end'>{usluga.reservations}</td>
              <td className='text-end'>{postotak(usluga.reservation_share)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}