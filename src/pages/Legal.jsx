import { Link } from 'react-router-dom';
import Backdrop from '../components/Backdrop.jsx';
import Icon from '../components/Icon.jsx';

const PAGES = {
  privacy: {
    title: 'Privacy',
    sections: [
      ['What we store', 'Your name, your email, a bcrypt hash of your password, and the applications you add: company, role, dates, location, salary, links, contacts and notes.'],
      ['Who can see it', 'Only you. Every request is checked against your sign in token, and the database only returns applications that belong to your account.'],
      ['What we do not do', 'We do not sell your data, show ads, or share anything with recruiters or other users.'],
      ['Deleting your data', 'Delete any application from its card, or delete your whole account from Settings. Both are permanent.'],
    ],
  },
  terms: {
    title: 'Terms',
    sections: [
      ['A student project', 'Job Tracker is a COMP229 team project at Centennial College. It is offered free and as is, without any guarantee of uptime.'],
      ['Your account', 'Keep your password private. You are responsible for what is saved in your account.'],
      ['Your content', 'What you add stays yours. Export it to CSV whenever you like.'],
      ['Changes', 'The team may change or shut down the service at the end of the course. We will say so on this page first.'],
    ],
  },
};

export default function Legal({ page }) {
  const p = PAGES[page];
  return (
    <main className="legal" id="main">
      <Backdrop />
      <div className="panel">
        <Link to="/" className="back-home" style={{ marginTop: 0, paddingTop: 0, marginBottom: 24 }}><Icon name="arrow-left" />Back to home</Link>
        <h1>{p.title}</h1>
        <p>Last updated November 2026</p>
        {p.sections.map(([h, t]) => (
          <section key={h}><h2>{h}</h2><p>{t}</p></section>
        ))}
      </div>
    </main>
  );
}

export function NotFound() {
  return (
    <main className="legal" id="main" style={{ textAlign: 'center' }}>
      <Backdrop />
      <div className="panel">
        <span className="brand-mark" style={{ width: 48, height: 48, fontSize: 24, margin: '0 auto 24px', borderRadius: 12 }}><Icon name="compass" /></span>
        <h1>This page is not on the board</h1>
        <p style={{ margin: '8px auto 24px', maxWidth: 400 }}>The link may be old, or the page was moved. Head back and pick up where you left off.</p>
        <Link to="/" className="btn primary">Back to Job Tracker</Link>
      </div>
    </main>
  );
}
