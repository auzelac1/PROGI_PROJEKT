import { useRef, useState } from 'react';
import PotvrdaOtkazaModal from '../components/PotvrdaOtkazaModal';
import RezultatOtkazaModal from '../components/RezultatOtkazaModal';
import { porukaGreske } from '../utils/greske';

function popisRezervacija(err) {
  const d = err && err.data;
  if (!d) return null;
  return d.rezervacije || (d.detail && d.detail.rezervacije) || null;
}

export default function useOtkazTok(naslovPotvrde, onZavrseno, onRezultatZatvoren) {
  const poziv = useRef(null);
  const razlogRef = useRef('');
  const [radi, setRadi] = useState(false);
  const [potvrda, setPotvrda] = useState(null);
  const [greska, setGreska] = useState('');
  const [rezultat, setRezultat] = useState(null);

  const izvrsi = async (potvrdjene) => {
    setRadi(true);
    setGreska('');
    try {
      const odgovor = await poziv.current(potvrdjene);
      setPotvrda(null);
      const neposlano = (odgovor && odgovor.neposlano) || [];
      const otkazano = (odgovor && odgovor.otkazano) || 0;
      if (otkazano > 0 || neposlano.length > 0) {
        setRezultat({ otkazano, neposlano, razlog: razlogRef.current, kljuc: Date.now() });
      }
      if (onZavrseno) onZavrseno();
      return { ok: true };
    } catch (err) {
      const lista = err.status === 409 ? popisRezervacija(err) : null;
      if (lista) {
        setPotvrda({ rezervacije: lista, promijenjeno: potvrdjene !== undefined });
        return { ok: false, potvrda: true };
      }
      const poruka = porukaGreske(err);
      setGreska(poruka);
      return { ok: false, greska: poruka };
    } finally {
      setRadi(false);
    }
  };

  const pokreni = (fn, razlog) => {
    poziv.current = fn;
    razlogRef.current = razlog;
    return izvrsi(undefined);
  };

  const prikaz = (
    <>
      <PotvrdaOtkazaModal
        otvoren={Boolean(potvrda)}
        naslov={naslovPotvrde}
        rezervacije={potvrda ? potvrda.rezervacije : []}
        promijenjeno={potvrda ? potvrda.promijenjeno : false}
        radi={radi}
        greska={greska}
        onPotvrdi={() => izvrsi(potvrda.rezervacije.map((r) => r.id_rezervacije))}
        onOdustani={() => {
          setPotvrda(null);
          setGreska('');
        }}
      />
      {rezultat && (
        <RezultatOtkazaModal
          key={rezultat.kljuc}
          otvoren
          otkazano={rezultat.otkazano}
          neposlano={rezultat.neposlano}
          razlog={rezultat.razlog}
          onZatvori={() => {
            setRezultat(null);
            if (onRezultatZatvoren) onRezultatZatvoren();
          }}
        />
      )}
    </>
  );

  return { pokreni, prikaz, radi, potvrdaOtvorena: Boolean(potvrda) };
}
