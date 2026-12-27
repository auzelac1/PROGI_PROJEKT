import ProfileInfo from "../components/ProfileInfo";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";

import { useProfileContext } from "../contexts/ProfileContext";

function Profile() {
    const {loggedUser} = useProfileContext();

    return (
        <>
            <main className="pregled">
                <PublicHeader/>
                <div className="container py-5">
                    <ProfileInfo user={loggedUser} />
                </div>
                <PublicFooter/>
            </main>

        </>
    )
}

export default Profile