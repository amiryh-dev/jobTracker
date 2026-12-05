import { Link } from 'react-router-dom';
import { Logo } from '../components/Icons.jsx';

export default function Landing() {
  return (
    <div style={{ maxWidth: '48rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <header>
        <nav aria-label="Welcome navigation" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
          <Link to="/welcome" aria-current="page" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginRight: 'auto' }}>
            <Logo size={30} /> Job Tracker by Team Next Step
          </Link>
          <Link to="/signin">Sign in</Link>
          <Link className="btn primary" to="/signup">Create an account</Link>
        </nav>
      </header>
      <main style={{ marginTop: '3rem' }}>
        <h1>Keep your job search organized</h1>
        <p>Track applications, know when to follow up, and see upcoming interviews in one place.</p>
      </main>
    </div>
  );
}
