export function datum(d) {
  if (!d) return '';
  const [godina, mjesec, dan] = String(d).slice(0, 10).split('-');
  return `${Number(dan)}. ${Number(mjesec)}. ${godina}.`;
}

export function vrijeme(v) {
  return v ? String(v).slice(0, 5) : '';
}
