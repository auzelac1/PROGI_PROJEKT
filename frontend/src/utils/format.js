export function eur(iznos) {
    return new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' }).format(iznos);
}

export function postotak(udio) {
  if (udio === null || udio === undefined) return '—';
  return new Intl.NumberFormat('hr-HR', {
    style: 'percent',
    maximumFractionDigits: 1
  }).format(udio);
}