import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Profile from './pages/Profile';
import Error404 from './pages/Error404';
import Users from './pages/Users';
import Login from './pages/Login';
import Logout from './pages/Logout';

import HomePage from './pages/HomePage';
import ShipDetailsPage from './pages/ShipDetailsPage';
import PlovilaPage from './pages/PlovilaPage';
import Fleet from './pages/Fleet';

import RezervacijaPage from './pages/RezervacijaPage';
import MojeRezervacije from './pages/MojeRezervacije';

import Ucitavanje from './components/Ucitavanje';

import ProtectedRoute from './ProtectedRoute';
import Layout from './Layout';

import { useProfileContext } from './contexts/ProfileContext';
import { UsersProvider } from './contexts/UsersContext';
import NovoPlovilo from './pages/NovoPlovilo';
import Raspored from './pages/Raspored';
import AdminRezervacije from './pages/AdminRezervacije';
import Statistika from './pages/Statistika';

function App() {
  const { loggedUser, loadingProfile } = useProfileContext();

  if (loadingProfile) {
    return <Ucitavanje />;
  }

  let user = loggedUser;

  return (
    <BrowserRouter>
      <Routes>
        <Route path='/prijava' element={<Login />} />
        <Route path='/login' element={<Login />} />
        <Route element={<ProtectedRoute allowedRoles={["klijent", "admin", "djelatnik", "voditelj"]} user={user} />}>
          <Route path='/profile' element={<Profile user={user} />} />
        </Route>
        <Route element={<Layout user={user} />}>
          <Route path='/logout' element={<Logout />} />
          <Route path='*' element={<Error404 />} />
        </Route>
        <Route path="/" element={<HomePage />} />
        <Route path="/plovila/:id" element={<ShipDetailsPage />} />
        <Route path="/plovila" element={<PlovilaPage />} />
        <Route element={<ProtectedRoute allowedRoles={['admin']} user={user} />}>
          <Route path='/fleet' element={<Fleet />} />
          <Route path='/fleet/novo' element={<NovoPlovilo />} />
          <Route path='/reservations' element={<AdminRezervacije />} />
          <Route path='/users' element={
              <UsersProvider>
                <Users />
              </UsersProvider>
            }
          />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['klijent']} user={user} />}>
          <Route path='/rezervacija/:id' element={<RezervacijaPage />} />
          <Route path='/my-reservations' element={<MojeRezervacije />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['admin', 'djelatnik']} user={user} />}>
          <Route path='/schedule' element={<Raspored />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['voditelj']} user={user} />}>
          <Route path='/statistics' element={<Statistika />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
