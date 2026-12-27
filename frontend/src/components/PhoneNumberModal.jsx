import { useState, useEffect } from "react"
import { Modal } from "bootstrap"

import { useProfileContext } from "../contexts/ProfileContext";

import { changePhoneNumber } from "../services/profileServices";

import Alert from "./Alert";

function PhoneNumberModal({uuid}) {

    const {loggedUser, setLoggedUser, setErrorProfile, setSuccessProfile} = useProfileContext();

    const [newPhone, setNewPhone] = useState(loggedUser.telefon);
    const [ime, setIme] = useState(loggedUser.ime);
    const [prezime, setPrezime] = useState(loggedUser.prezime);
    const [savingPhone, setSavingPhone] = useState(false);

    useEffect(() => {
        setNewPhone(loggedUser.telefon || "");
        setIme(loggedUser.ime);
        setPrezime(loggedUser.prezime);
    }, [loggedUser.telefon]);

    const [phoneError, setPhoneError] = useState(0);

    async function handleChangePhoneNumber() {
        setSavingPhone(true);

        const formattedPhone = newPhone.replace(/[\s()-]/g, "");
        const phoneRegex = /^(\+[1-9]\d{7,14})?$/;
        if (!phoneRegex.test(formattedPhone)) {
            setPhoneError((attempt) => attempt + 1);
            setSavingPhone(false);
            return;
        }

        setPhoneError(0);

        try {
            setErrorProfile("");
            setSuccessProfile("");
            const data = await changePhoneNumber(uuid, newPhone, ime, prezime);
            const editedUser = {
                ...loggedUser,
                ime: ime,
                prezime: prezime,
                email: loggedUser.email,
                telefon: newPhone,
                uloga: loggedUser.uloga
            }
            setLoggedUser(editedUser);
            setSuccessProfile("Vaši korisnički podatci uspješno su izmijenjeni.");
            const modalElement = document.getElementById("PhoneNumberModal");
            const modalInstance = Modal.getInstance(modalElement);
            modalInstance?.hide();
            setPhoneError(0);
        } catch (err) {
            const modalElement = document.getElementById("PhoneNumberModal");
            const modalInstance = Modal.getInstance(modalElement);
            modalInstance?.hide();
            setErrorProfile(err.message);
        } finally {
            setSavingPhone(false);
        }
    }

    return (
        <div className="modal fade" id="PhoneNumberModal" tabindex="-1" aria-labelledby="PhoneNumberModal" aria-hidden="true">
            <div className="modal-dialog">
                <div className="modal-content">
                    <div className="modal-header">
                        <h1 className="modal-title fs-4 m-0" id="PhoneNumberModal">Uredi profil</h1>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div className="modal-body">
                        {phoneError > 0 && <Alert key={phoneError} focusOnMount alertType="danger" alertText={["Broj telefona mora biti u obliku ", <strong>+1234567890</strong>, " i ne smije biti dulji od ", <strong>15</strong>, " znamenki."]} onClose={() => setPhoneError(0)} />}
                        <div className="row">
                            <div className="col-12 mb-2">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Ime</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        placeholder="Unesite ime"
                                        value={ime} onChange={(e) => setIme(e.target.value)} disabled={savingPhone}
                                    />
                                </div>
                            </div>
                            <div className="col-12 mb-2">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Prezime</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        placeholder="Unesite prezime"
                                        value={prezime} onChange={(e) => setPrezime(e.target.value)} disabled={savingPhone}
                                    />
                                </div>
                            </div>
                            <div className="col-12 mb-3">
                                <label className="form-label small text-muted fw-bold text-start d-block mb-1">Broj telefona</label>
                                <div className="input-group border rounded-3 p-1 bg-light">
                                    <input
                                        type="text"
                                        className="form-control border-0 bg-transparent shadow-none px-2"
                                        placeholder="npr. +385 12 345 6789"
                                        value={newPhone} onChange={(e) => setNewPhone(e.target.value)} disabled={savingPhone}
                                    />
                                </div>
                            </div>
                            <div className="col-12">
                                <button type="button" onClick={() => handleChangePhoneNumber()} className="btn pregled-btn w-100 py-2 px-4 d-flex align-items-center justify-content-center" disabled={savingPhone}>Potvrdi izmjene</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )

}

export default PhoneNumberModal