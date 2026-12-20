import { useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInSeconds, format, parseISO } from 'date-fns';

export default function BlokadaUTijeku({ blokada, samoPoruka }) {
  const [sada] = useState(() => new Date());

  if (!samoPoruka) return null;

  const minute = Math.max(0, Math.ceil(differenceInSeconds(new Date(blokada.expires), sada) / 60));
  const termin =
    format(parseISO(blokada.start_date), 'dd.MM.yyyy') +
    ' - ' +
    format(parseISO(blokada.end_date), 'dd.MM.yyyy');

  return (
    <div className='alert alert-info'>
      <p className='mb-2'>
        {'Imate rezervaciju u tijeku (' +
          blokada.ship_name +
          ', ' +
          termin +
          ', preostalo vrijeme: ' +
          minute +
          ' min). Dovršite je ili odustanite od nje u Mojim rezervacijama.'}
      </p>
      <Link to='/my-reservations'>Moje rezervacije</Link>
    </div>
  );
}