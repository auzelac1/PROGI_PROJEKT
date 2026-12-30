import UsersTable from "../components/UsersTable"

import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

function Users() {

    return (
        <main className="pregled">
            <PublicHeader />
            <div className="container py-5">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h1 className="my-0">Korisnici</h1>
                </div>
                <UsersTable />
            </div>
            <PublicFooter />
        </main>
            
    )
}

export default Users