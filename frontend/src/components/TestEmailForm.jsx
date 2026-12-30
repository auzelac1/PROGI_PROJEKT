import { useState } from 'react';
import { useProfileContext } from '../contexts/ProfileContext';
import { changeTestEmail } from '../services/profileServices';

function TestEmailForm({ user }) { 
    
    const { setLoggedUser, setErrorProfile, setSuccessProfile } = useProfileContext(); 
    const [saving, setSaving] = useState(false);
    
    async function saveEmail(event) { 

        event.preventDefault();
        const form = event.currentTarget;
        setSaving(true);
        setErrorProfile('');
        setSuccessProfile('');

        try {  
            const updated = await changeTestEmail(form.elements.email.value.trim());
            setLoggedUser(current => ({ ...current, ...updated })); 
            form.elements.email.value = updated.email; 
            setSuccessProfile('Email je spremljen. Poruke će se slati na tu adresu.');
        } catch (err) { 
            setErrorProfile(err.message);
        } finally { 
            setSaving(false);
        }

    }

    return (
        <form className="mt-3" onSubmit={saveEmail}>
            <label htmlFor="test-contact-email" className="form-label fw-bold">Email za testiranje poruka</label>
            <div className="d-flex flex-wrap gap-2"> 
                <input id="test-contact-email" name="email" type="email" className="form-control"
                    autoComplete="email" required maxLength={254} disabled={saving}
                    defaultValue={user.email} 
                    aria-describedby="test-contact-email-help" />
                <button type="submit" className="btn pregled-btn" disabled={saving}> 
                    {saving ? 'Spremanje…' : 'Spremi email'}
                </button>
            </div> 
            <p id="test-contact-email-help" className="small text-muted mt-2">
                Unesite adresu na kojoj želite primati poruke. Svi koji koriste ovu testnu ulogu dijele isti račun i email.
            </p>
        </form>
    ); 
}

export default TestEmailForm;
