import { eur } from '../utils/format';

export default function TablicaKategorija({ kategorije }) {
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
            <th className='text-end'>Prihod</th>
          </tr>
        </thead>
        <tbody>
          {kategorije.map((kategorija) => (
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