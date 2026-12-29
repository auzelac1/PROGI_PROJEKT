import { eur, postotak } from '../utils/format';

export default function TablicaPlovila({ plovila }) {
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
            <th className='text-end'>Dani najma</th>
            <th className='text-end'>Dostupni dani</th>
            <th className='text-end'>Zauzetost</th>
            <th className='text-end'>Prihod</th>
          </tr>
        </thead>
        <tbody>
          {plovila.map((plovilo) => (
            <tr key={plovilo.boat_id}>
              <td>
                {plovilo.boat_name}
                {!plovilo.active && (
                  <span className='badge text-bg-secondary ms-2'>deaktivirano</span>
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