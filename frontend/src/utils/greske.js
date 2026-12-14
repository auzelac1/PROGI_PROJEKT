export function porukaGreske(err) {
  const d = err && err.data;
  if (d && typeof d.detail === 'string') return d.detail;
  return err && err.message ? err.message : 'Došlo je do pogreške.';
}