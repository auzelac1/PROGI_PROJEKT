import { useId, useState } from 'react';
import Alert from './Alert';
import {
    STATISTICS_TABLES,
    createStatisticsExport,
    downloadStatisticsFile
} from '../utils/statisticsExport';

// dateFrom/dateTo bi trebali pripadat ucitanim podacima, ne jos nepotvrdenim filtrima.
export default function IzvozStatistike({ data, dateFrom, dateTo }) {
    const id = useId();
    const [tables, setTables] = useState(STATISTICS_TABLES.map((t) => t.id));
    const [format, setFormat] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const available = Boolean(data && dateFrom && dateTo);

    const toggleTable = (tableId) => {
        setError('');
        setTables((current) => current.includes(tableId)
            ? current.filter((value) => value !== tableId)
            : [...current, tableId]);
    };

    const exportFile = async () => {
        setError('');
        if (!tables.length || !format) {
            setError(!tables.length
                ? 'Odaberite barem jednu tablicu za izvoz.'
                : 'Odaberite format izvoza.');
            setAttempt((value) => value + 1);
            return;
        }
        setBusy(true);
        try {
            const file = await createStatisticsExport({ data, dateFrom, dateTo, tables, format });
            downloadStatisticsFile(file);
        } catch (err) {
            if (import.meta.env.DEV) console.error('Izvoz statistike nije uspio:', err);
            setError('Datoteku nije moguće izraditi. Pokušajte ponovno.');
            setAttempt((value) => value + 1);
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className='border rounded-3 p-3 mt-4' aria-labelledby={`${id}-title`} aria-busy={busy}>
            <h2 id={`${id}-title`} className='h4'>Izvoz statistike</h2>
            <p className='text-muted'>Odaberite tablice i format datoteke za prikazano razdoblje.</p>
            {error && (
                <Alert key={attempt} focusOnMount alertType='danger' alertText={error} onClose={() => setError('')} />
            )}
            <fieldset disabled={busy || !available}>
                <legend className='fs-6 fw-bold'>Tablice za izvoz</legend>
                <div className='d-flex flex-wrap gap-3 mb-3'>
                    {STATISTICS_TABLES.map((table) => (
                        <div className='form-check' key={table.id}>
                            <input
                                id={`${id}-${table.id}`}
                                className='form-check-input'
                                type='checkbox'
                                checked={tables.includes(table.id)}
                                onChange={() => toggleTable(table.id)}
                            />
                            <label className='form-check-label' htmlFor={`${id}-${table.id}`}>{table.label}</label>
                        </div>
                    ))}
                </div>
                <label className='form-label' htmlFor={`${id}-format`}>Format datoteke</label>
                <select
                    id={`${id}-format`}
                    className='form-select mb-3'
                    value={format}
                    onChange={(event) => { setFormat(event.target.value); setError(''); }}
                >
                    <option value=''>Odaberite format…</option>
                    <option value='xlsx'>Excel (.xlsx)</option>
                    <option value='csv'>CSV (.csv)</option>
                </select>
                <button type='button' className='btn btn-primary' onClick={exportFile}>
                    {busy ? 'Izrada datoteke…' : 'Izvezi'}
                </button>
            </fieldset>
            {!available && <p className='text-muted mb-0 mt-2'>Izvoz je dostupan nakon prikaza statistike.</p>}
        </section>
    );
}
