import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

const TOOLS = [
  { to: '/', icon: 'squares-four', label: 'Dashboard', desc: 'Charts and stats for your search' },
  { to: '/resume-builder', icon: 'file-text', label: 'Resume Builder', desc: 'Build a resume for each role' },
  { to: '/job-search', icon: 'magnifying-glass', label: 'Job Search', desc: 'Find roles and save them' },
  { to: '/ai-discussion', icon: 'sparkle', label: 'AI Discussion', desc: 'Chat through your search' },
  { to: '/applications', icon: 'list-bullets', label: 'Applications', desc: 'Every job you saved or applied to' },
  { to: '/board', icon: 'kanban', label: 'Board', desc: 'Drag cards between stages' },
  { to: '/interviews', icon: 'calendar-blank', label: 'Interviews', desc: 'Upcoming interview dates' },
  { to: '/weekly-goals', icon: 'target', label: 'Weekly Goals', desc: 'Set and track weekly targets' },
  { to: '/refer-a-friend', icon: 'gift', label: 'Refer a Friend', desc: 'Invite friends to sign up' },
  { to: '/knowledge-base', icon: 'book-open', label: 'Knowledge Base', desc: 'Guides for every stage' },
  { icon: 'puzzle-piece', label: 'Chrome Extension', desc: 'Save jobs from any site', soon: true },
];

export default function AllTools() {
  return (
    <section className='panel'>
      <h3 style={{ marginTop: 0 }}>All Tools</h3>
      <div className='tools-grid'>
        {TOOLS.map((t) => {
          const body = (
            <>
              <span className='tile blue'><Icon name={t.icon} fill /></span>
              <b>{t.label}</b>
              <small>{t.soon ? 'Coming soon' : t.desc}</small>
            </>
          );
          return t.soon ? (
            <div key={t.label} className='tool-card disabled' aria-disabled='true'>{body}</div>
          ) : (
            <Link key={t.label} to={t.to} className='tool-card'>{body}</Link>
          );
        })}
      </div>
      <h3>Resources</h3>
      <Link className='link' to='/knowledge-base'>Knowledge Base</Link>
    </section>
  );
}
