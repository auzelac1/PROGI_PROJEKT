
import { useEffect, useState } from 'react';
import googleIcon from '../assets/google-icon.webp'
import { useSearchParams } from 'react-router-dom';

let API_URL = import.meta.env.VITE_API_URL;
if (API_URL === undefined) {
    API_URL = "/api";
}

function Login() {
    const [testEnabled, setTestEnabled] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();

    const expired = searchParams.has('expired');

    useEffect(() => { 
        fetch(`${API_URL}/auth/test-login`)
            .then(response => response.ok ? response.json() : null)
            .then(data => setTestEnabled(data?.enabled === true))
            .catch(() => {});
    }, []);
    
    async function loginTestUser(event) {
        
        event.preventDefault();
        const form = event.currentTarget;
        const credentials = Object.fromEntries(new FormData(form));
        setError('');
        setSubmitting(true);

        try { 
            const response = await fetch(`${API_URL}/auth/test-login`, { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify(credentials), 
            });
            const data = await response.json();
            if (!response.ok) { 
                throw new Error(typeof data.detail === 'string' 
                    ? data.detail : 'Testna prijava nije uspjela.');
            }
            localStorage.setItem('jwt_token', data.access_token);
            window.location.replace('/');
        } catch (err) { 
            setError(err.message);
        } finally {
            form.elements.password.value = '';
            setSubmitting(false);
        }
    }
    
    function LoginUser() {
        window.location.href = `${API_URL}/auth/google`;
    }

    return (
        <div id="styleCss">
            <div className="login-page">
                <div className="login-container text-center poppins">
                        <h1 className="syncopate fw-bold">Prijava</h1>
                        <hr className="divider" />
                        {expired && <p>Vaša sesija je istekla, molimo prijavite se ponovno.</p>}
                    <button className="button button-primary mt-3" onClick={LoginUser}>
                        <img src={googleIcon} alt="" height="30px" />
                        Prijavi se s Googleom
                    </button>
                    {testEnabled && (
                        <details className="mt-4 text-start">
                            <summary>Interna testna prijava</summary>
                            <form className="mt-3" onSubmit={loginTestUser}>
                                <fieldset disabled={submitting}>
                                    <label className="form-label" htmlFor="test-role">Uloga</label>
                                    <select id="test-role" name="uloga" className="form-select mb-3" defaultValue="klijent">
                                        <option value="voditelj">Voditelj</option> 
                                        <option value="klijent">Klijent</option> 
                                        <option value="djelatnik">Djelatnik</option> 
                                        <option value="admin">Admin</option> 
                                    </select> 
                                    <label className="form-label" htmlFor="test-password">Interna lozinka</label> 
                                    <input id="test-password" name="password" type="password" className="form-control"
                                        autoComplete="current-password" required maxLength={1024} /> 
                                    <button className="button button-primary mt-3" type="submit">
                                        {submitting ? 'Prijava…' : 'Prijavi se testnim računom'}
                                    </button>
                                </fieldset>
                            </form>
                        </details>
                    )}
                    {error && <p className="text-danger mt-3 mb-0" role="alert">{error}</p>}
                </div>
            </div>
        </div>
    )

}

export default Login
