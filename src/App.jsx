import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { JobsProvider } from './context/JobsContext.jsx';
import SignIn from './pages/SignIn.jsx';
import SignUp from './pages/SignUp.jsx';

// Code splitting: each group of pages is its own chunk, loaded only when needed.
// Visitors on the landing page never download the app pages, and signed in users
// never download the landing page.
const Landing = lazy(() => import('./pages/Landing.jsx'));
const Layout = lazy(() => import('./components/Layout.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Tracker = lazy(() => import('./pages/Tracker.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const AllTools = lazy(() => import('./pages/AllTools.jsx'));
const ResumeBuilder = lazy(() => import('./pages/ResumeBuilder.jsx'));
const JobSearch = lazy(() => import('./pages/JobSearch.jsx'));
const AIDiscussion = lazy(() => import('./pages/AIDiscussion.jsx'));
const WeeklyGoals = lazy(() => import('./pages/WeeklyGoals.jsx'));
const ReferFriend = lazy(() => import('./pages/ReferFriend.jsx'));
const KnowledgeBase = lazy(() => import('./pages/KnowledgeBase.jsx'));
const Legal = lazy(() => import('./pages/Legal.jsx'));
const NotFound = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.NotFound })));

const Splash = () => <div className='splash'>Loading…</div>;

// Signed in: the app. Signed out: the landing page at "/", sign in everywhere else.
function AppGate() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <div className='splash'>Loading…</div>;
  if (!user) return pathname === '/' ? <Landing /> : <Navigate to='/signin' replace />;
  return (
    <JobsProvider>
      <Layout />
    </JobsProvider>
  );
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className='splash'>Loading…</div>;
  if (user) return <Navigate to='/' replace />;
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<Splash />}>
    <Routes>
      <Route path='/signin' element={<GuestOnly><SignIn /></GuestOnly>} />
      <Route path='/signup' element={<GuestOnly><SignUp /></GuestOnly>} />
      <Route path='/privacy' element={<Legal page='privacy' />} />
      <Route path='/terms' element={<Legal page='terms' />} />
      <Route path='/' element={<AppGate />}>
        <Route index element={<Dashboard />} />
        <Route path='tracker' element={<Tracker />} />
        <Route path='applications' element={<Navigate to='/tracker?tab=list' replace />} />
        <Route path='board' element={<Navigate to='/tracker?tab=board' replace />} />
        <Route path='interviews' element={<Navigate to='/tracker?tab=interviews' replace />} />
        <Route path='profile' element={<Profile />} />
        <Route path='tools' element={<AllTools />} />
        <Route path='resume-builder' element={<ResumeBuilder />} />
        <Route path='job-search' element={<JobSearch />} />
        <Route path='ai-discussion' element={<AIDiscussion />} />
        <Route path='weekly-goals' element={<WeeklyGoals />} />
        <Route path='refer-a-friend' element={<ReferFriend />} />
        <Route path='knowledge-base' element={<KnowledgeBase />} />
      </Route>
      <Route path='*' element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}
