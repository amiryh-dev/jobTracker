import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../context/JobsContext.jsx';
import { daysFrom, greeting, weekStart } from '../lib/helpers.js';
import Backdrop from './Backdrop.jsx';
import { Brand } from './Logo.jsx';
import JobForm from './JobForm.jsx';
import Icon from './Icon.jsx';

const WEEKLY_GOAL = 6;

export const useTheme = () => {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('jobtracker.theme') === 'dark'; } catch { return false; }
  });
  useEffect(() => {
    document.body.classList.toggle('dark', dark);
    try { localStorage.setItem('jobtracker.theme', dark ? 'dark' : 'light'); } catch { /* private mode */ }
  }, [dark]);
  return [dark, setDark];
};

function Item({ to, end, icon, tone, label, count, className = '' }) {
  return (
    <NavLink to={to} end={end} className={className}>
      <span className={`tile ${tone}`}><Icon name={icon} fill /></span>
      <span>{label}</span>
      {count > 0 && <span className="count">{count}</span>}
    </NavLink>
  );
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const { jobs, loading, error, search, setSearch, editing, setEditing, toast } = useJobs();
  const location = useLocation();
  const navigate = useNavigate();
  const [dark, setDark] = useTheme();

  const firstName = user.name.split(' ')[0];
  const upcoming = jobs.filter((j) => j.interviewDate && daysFrom(j.interviewDate) >= 0);
  const thisWeekIv = upcoming.filter((j) => daysFrom(j.interviewDate) <= 7).length;
  const offers = jobs.filter((j) => j.status === 'Offer').length;
  const open = jobs.filter((j) => !['Offer', 'Rejected'].includes(j.status)).length;
  const sentThisWeek = jobs.filter((j) => j.appliedDate && j.appliedDate >= weekStart()).length;

  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const summary = jobs.length
    ? `You have ${plural(thisWeekIv, 'interview')} this week${offers ? ` and ${plural(offers, 'offer')} waiting for a reply` : ''}.`
    : 'Add the first job you applied to and your board starts here.';

  const PAGES = {
    '/': { title: `${greeting()}, ${firstName}`, sub: summary },
    '/applications': { title: 'Applications', sub: `${plural(jobs.length, 'application')} saved` },
    '/board': { title: 'Board', sub: 'Drag a card to change its status' },
    '/interviews': { title: 'Interviews', sub: 'Every interview date you have added' },
    '/profile': { title: 'My Profile', sub: 'Manage your account details and password' },
  };
  const page = PAGES[location.pathname] || PAGES['/'];

  const onSearch = (e) => {
    setSearch(e.target.value);
    if (location.pathname === '/') navigate('/applications');
  };

  return (
    <div className="app">
      <Backdrop />
      <aside className="side glass" aria-label="Main">
        <Link to="/" className="brand"><Brand /></Link>
        <nav className="nav">
          <Item to="/" end icon="squares-four" tone="blue" label="Dashboard" />
          <Item to="/board" icon="kanban" tone="purple" label="Board" count={open} />
          <Item to="/applications" icon="list-bullets" tone="green" label="Applications" count={jobs.length} />
          <Item to="/interviews" icon="calendar-blank" tone="orange" label="Interviews" count={upcoming.length} />
          <div className="nav-label">Account</div>
          <div className="me hide-sm">
            <span className="avatar sm" aria-hidden="true">{user.name[0]?.toUpperCase()}</span>
            <span className="me-text"><b>{user.name}</b><small>{user.email}</small></span>
          </div>
          <Item to="/profile" icon="user-circle" tone="gray" label="My Profile" />
          <button type="button" className="hide-sm" onClick={signOut}>
            <span className="tile gray"><Icon name="sign-out" fill /></span><span>Sign out</span>
          </button>
        </nav>
        <div className="spacer" />
        <div className="goal">
          <b>Weekly goal</b>
          <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={WEEKLY_GOAL} aria-valuenow={sentThisWeek}>
            <i style={{ transform: `scaleX(${Math.min(1, sentThisWeek / WEEKLY_GOAL)})` }} />
          </div>
          <p>{Math.min(sentThisWeek, WEEKLY_GOAL)} of {WEEKLY_GOAL} applications sent this week</p>
        </div>
      </aside>

      <main className="main" id="main">
        <header className="top">
          <div className="grow">
            <h1>{page.title}</h1>
            <p>{page.sub}</p>
          </div>
          <div className="top-actions">
          {location.pathname !== '/profile' && (
            <label className="searchbox" aria-label="Search applications">
              <Icon name="magnifying-glass" />
              <input value={search} onChange={onSearch} placeholder="Search company or role" />
            </label>
          )}
          <button className="icon-btn" onClick={() => setDark((d) => !d)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Icon name={dark ? 'sun' : 'moon'} />
          </button>
          <button className="btn primary" onClick={() => setEditing({})}>
            <Icon name="plus" /><span className="add-label">Add job</span>
          </button>
          <Link to="/profile" className="avatar" aria-label="My Profile">{user.name[0]?.toUpperCase()}</Link>
          </div>
        </header>

        {loading ? (
          <div className="panel empty">Loading your applications…</div>
        ) : error ? (
          <div className="panel empty">{error}</div>
        ) : (
          <Outlet />
        )}
      </main>

      {editing && <JobForm job={editing} onClose={() => setEditing(null)} />}
      <div className={`toast${toast ? ' show' : ''}`} role="status">{toast}</div>
    </div>
  );
}
