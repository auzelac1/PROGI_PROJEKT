import { useState } from 'react';

import EditUserModal from "./EditUserModal"
import Alert from './Alert';

import { useUsersContext } from '../contexts/UsersContext';
import { useProfileContext } from '../contexts/ProfileContext';

function UsersTable() {
    const {loggedUser} = useProfileContext();

    const {users, setUsers, loading, setLoading, error, setError, success, setSuccess} = useUsersContext();

    const [activeUser, setActiveUser] = useState({
        uuid: "",
        ime: "",
        prezime: "",
        email: "",
        uloga: "",
        telefon: ""
    });

    const [searchName, setSearchName] = useState("");
    const [searchEmail, setSearchEmail] = useState("");
    const [searchPhone, setSearchPhone] = useState("");
    const [searchRole, setSearchRole] = useState("");

    const filteredUsers = users.filter(user => {

        const fullName = `${user.ime ?? ""} ${user.prezime ?? ""}`;

        return (
            fullName.toLowerCase().includes(searchName.toLowerCase().trim()) &&
            user.email.toLowerCase().includes(searchEmail.toLowerCase().trim()) &&
            (user.telefon ?? "").toLowerCase().includes(searchPhone.toLowerCase().trim()) &&
            user.uloga.toLowerCase().includes(searchRole.toLowerCase())
        );
    });

    return (
        <>
            {error && <Alert alertText={error} alertType="danger" onClose={() => {setError("")}}/>}
            {success && <Alert alertText={success} alertType="success" onClose={() => {setSuccess("")}}/>}
            <div className="mb-4">
                <div className="bg-white p-4 rounded-4 shadow-lg" style={{ maxWidth: '1600px' }}>
                    <div className="row g-3 align-items-end">
                        <div className="col-md">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Klijent</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input type="text" className="form-control border-0 bg-transparent shadow-none"
                                    value={searchName}
                                    onChange={(e) => setSearchName(e.target.value)}
                                    placeholder='Pretraži po nazivu'
                                />
                            </div>
                        </div>
                        <div className="col-md">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">E-Mail</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input type="text" className="form-control border-0 bg-transparent shadow-none"
                                    value={searchEmail}
                                    onChange={(e) => setSearchEmail(e.target.value)}
                                    placeholder='Pretraži po emailu'
                                />
                            </div>
                        </div>
                        <div className="col-md">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Telefon</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <input type="text" className="form-control border-0 bg-transparent shadow-none"
                                    value={searchPhone}
                                    onChange={(e) => setSearchPhone(e.target.value)}
                                    placeholder='Pretraži po telefonu'
                                />
                            </div>
                        </div>
                        <div className="col-md">
                            <label className="form-label small text-muted fw-bold text-start d-block mb-1">Uloga</label>
                            <div className="input-group border rounded-3 p-1 bg-light">
                                <select
                                    className="form-select border-0 bg-transparent shadow-none"
                                    value={searchRole}
                                    onChange={(e) => setSearchRole(e.target.value)}
                                >
                                    <option value="" defaultChecked>Pretraži po ulozi</option>
                                    <option value="klijent">Klijent</option>
                                    <option value="admin">Administrator</option>
                                    <option value="djelatnik">Djelatnik</option>
                                    <option value="voditelj">Voditelj</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="table-responsive">
                <table className="table border-0">
                    <thead>
                        <tr>
                            <th>Ime</th>
                            <th>Prezime</th>
                            <th>Email</th>
                            <th>Telefon</th>
                            <th>Uloga</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && <tr><td colSpan="6" className='text-center'>Dohvaćamo korisnike...</td></tr>}

                        {filteredUsers.map(user => (
                            <tr key={user.uuid}>
                                <td>{user.ime}</td>
                                <td>{user.prezime}</td>
                                <td>{user.email}</td>
                                <td>{user.telefon}</td>
                                <td>{user.uloga}</td>
                                {user.uuid !== loggedUser.uuid ?
                                <td>
                                    <button onClick={() => setActiveUser(user)} className="btn btn-outline-secondary" data-bs-toggle="modal" data-bs-target="#EditUserModal">
                                        Uredi
                                    </button>
                                </td> : <td></td>}
                            </tr>
                        ))}

                        {filteredUsers.length === 0 && !loading && (
                            <tr>
                                <td colSpan="6" className="text-center">
                                    Nema pronađenih korisnika.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <EditUserModal activeUser={activeUser} />
        </>
    )

}

export default UsersTable