import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { JobsProvider } from './context/JobsContext.jsx';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import SignIn from './pages/SignIn.jsx';
import SignUp from './pages/SignUp.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Applications from './pages/Applications.jsx';
import Board from './pages/Board.jsx';
import Interviews from './pages/Interviews.jsx';
import Profile from './pages/Profile.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <div className="splash">Loading…</div>;
  if (!user) return <Navigate to={pathname === '/' ? '/welcome' : '/signin'} replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash">Loading…</div>;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<GuestOnly><Landing /></GuestOnly>} />
      <Route path="/signin" element={<GuestOnly><SignIn /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><SignUp /></GuestOnly>} />
      <Route
        element={
          <RequireAuth>
            <JobsProvider>
              <Layout />
            </JobsProvider>
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="applications" element={<Applications />} />
        <Route path="board" element={<Board />} />
        <Route path="interviews" element={<Interviews />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
