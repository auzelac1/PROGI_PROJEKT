import {useState, useEffect} from 'react';
import { Modal } from 'bootstrap';

import { saveUser } from '../services/userServices';

import Alert from './Alert';

import { useUsersContext } from '../contexts/UsersContext';

function EditUserModal({activeUser}) {

    const [phoneNumber, setPhoneNumber] = useState(activeUser.telefon);
    const [role, setRole] = useState(activeUser.uloga);

    const {setUsers, error, setError, success, setSuccess} = useUsersContext();

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setPhoneNumber(activeUser.telefon || "");
        setRole(activeUser.uloga);
    }, [activeUser.telefon]);

    const [phoneError, setPhoneError] = useState(0);

    async function saveChanges() {
        setLoading(true);

        const formattedPhone = phoneNumber.replace(/[\s()-]/g, "");
        const phoneRegex = /^(\+[1-9]\d{7,14})?$/;
        if (!phoneRegex.test(formattedPhone)) {
            setPhoneError((attempt) => attempt + 1);
            setLoading(false);
            return;
        }

        setPhoneError(0);

        try {
            setError("");
            setSuccess("");
            const data = await saveUser(activeUser.uuid, phoneNumber, role);
            setSuccess("Izmjene su uspješno pohranjene.");
            const modalElement = document.getElementById("EditUserModal");
            const modalInstance = Modal.getInstance(modalElement);
            modalInstance?.hide();
            setTimeout(() => {
                window.scrollTo({
                    top: 0,
                    left: 0,
                    behavior: 'smooth',
                });
            }, 150);

            setUsers(prevUsers =>
                prevUsers.map(user =>
                    user.uuid === activeUser.uuid
                        ? {
                            uuid: user.uuid,
                            ime: user.ime,
                            prezime: user.prezime,
                            email: user.email,
                            telefon: phoneNumber,
                            uloga: role
                        }
                        : user
                )
            );
        } catch (err) {
            const modalElement = document.getElementById("EditUserModal");
            const modalInstance = Modal.getInstance(modalElement);
            modalInstance?.hide();
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="modal fade" id="EditUserModal" tabIndex="-1" aria-labelledby="EditUserModal" aria-hidden="true">
            <div className="modal-dialog modal-lg">
                <div className="modal-content">
                    <div className="modal-header">
                        <h1 className="modal-title fs-4 m-0" id="EditUserModal">Uredi korisnika</h1>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div className="modal-body">
                        {phoneError > 0 && <Alert key={phoneError} focusOnMount alertType="danger ms-0" alertText={["Broj telefona mora biti u obliku ", <strong>+1234567890</strong>, " i ne smije biti dulji od ", <strong>15</strong>, " znamenki."]} onClose={() => setPhoneError(0)} />}
                        <div className="row">
                            <div className="col-md-6 mb-2">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Ime</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        value={activeUser.ime} disabled
                                    />
                                </div>
                            </div>
                            <div className="col-md-6 mb-2">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Prezime</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        value={activeUser.prezime} disabled
                                    />
                                </div>
                            </div>
                            <div className="col-md-6 mb-2">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Email</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        value={activeUser.email} disabled
                                    />
                                </div>
                            </div>
                            <div className="col-md-6 mb-2">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Telefon</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        placeholder='npr. +385 12 345 6789' 
                                        value={phoneNumber} 
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        disabled={loading}
                                    />
                                </div>
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Uloga</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <select
                                        className="form-select border-0 bg-transparent shadow-none px-2"
                                        onChange={(e) => {e.target.blur(); setRole(e.target.value);}} disabled={loading}
                                    >
                                        <option value="klijent" selected={activeUser.uloga.toLowerCase() === "klijent"}>Klijent</option>
                                        <option value="admin" selected={activeUser.uloga.toLowerCase() === "admin"}>Administrator</option>
                                        <option value="djelatnik" selected={activeUser.uloga.toLowerCase() === "djelatnik"}>Djelatnik</option>
                                        <option value="voditelj" selected={activeUser.uloga.toLowerCase() === "voditelj"}>Voditelj</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="col-12">
                            <button type="button" onClick={saveChanges} className="btn pregled-btn w-100 py-2 px-4 d-flex align-items-center justify-content-center" disabled={loading}>{loading ? 'Spremanje...' : 'Potvrdi izmjene'}</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )

}

export default EditUserModal