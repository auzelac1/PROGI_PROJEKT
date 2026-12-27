import { Outlet } from "react-router-dom";

import PublicHeader from "./components/PublicHeader";
import Footer from "./components/Footer";


function Layout() {

    return (
        <>
            <PublicHeader />
            <div id="styleCss">
                <Outlet />
                <Footer />
            </div>
        </>
    )
}

export default Layout