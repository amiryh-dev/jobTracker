import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Backdrop from '../components/Backdrop.jsx';
import { Brand } from '../components/Logo.jsx';
import JobCard from '../components/JobCard.jsx';
import { CompanyMark } from '../components/JobCard.jsx';
import { useTheme } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';

// Sample data for the product preview. Fictional companies, clearly a demo.
const SAMPLE = {
  Wishlist: [
    { id: 's1', company: 'Northwind Freight', position: 'Junior Data Analyst', status: 'Wishlist', location: 'Toronto', appliedDate: '2026-11-13' },
    { id: 's2', company: 'Bluefin Health', position: 'QA Automation Intern', status: 'Wishlist', location: 'Remote', appliedDate: '2026-11-11' },
  ],
  Applied: [
    { id: 's3', company: 'Maplewave Labs', position: 'Junior Developer', status: 'Applied', location: 'React', appliedDate: '2026-11-08' },
    { id: 's4', company: 'Lakeshore Credit', position: 'AI Intern', status: 'Applied', location: 'Python', appliedDate: '2026-11-06' },
  ],
  Interview: [
    { id: 's5', company: 'Cedar Systems', position: 'Software Eng. Co-op', status: 'Interview', interviewDate: '2026-11-17', interviewType: 'Round 2' },
    { id: 's6', company: 'Portside Retail', position: 'Web Developer', status: 'Interview', interviewDate: '2026-11-20', interviewType: 'Round 1' },
  ],
  Offer: [
    { id: 's7', company: 'Kettle & Co', position: 'Full Stack Developer', status: 'Offer', appliedDate: '2026-11-04' },
  ],
};
const COLS = [
  { key: 'Wishlist', label: 'Saved', n: 6, color: 'var(--s-wish)' },
  { key: 'Applied', label: 'Applied', n: 11, color: 'var(--s-applied)' },
  { key: 'Interview', label: 'Interview', n: 3, color: 'var(--s-interview)' },
  { key: 'Offer', label: 'Offer', n: 1, color: 'var(--s-offer)' },
];

const FAQ = [
  ['Is Job Tracker free?', 'Yes. You can create an account and track all of your applications without paying anything. There is no paid plan.'],
  ['Who is it for?', 'Students and new grads applying to internships, co-ops and first jobs, or anyone juggling more applications than a spreadsheet can comfortably hold.'],
  ['Is my data private?', 'Each account only ever sees its own applications. Passwords are hashed with bcrypt before they are stored, and nothing is shared with recruiters or other users.'],
  ['Can I use it on my phone?', 'Yes. Job Tracker runs in any modern browser, and the layout adapts to small screens so you can update a status right after a call.'],
  ['Can I edit or delete an application?', 'Yes. Open any card to change its details, move it to another stage, or delete it. You can also delete your whole account from Settings.'],
  ['Can I get my data out?', 'Yes. The Applications page exports everything to a CSV file you can open in Excel or Google Sheets.'],
  ['Do I need to install anything?', 'No. Sign up in the browser and start adding jobs straight away.'],
];

const NAV = [
  ['home', 'Home'],
  ['features', 'Features'],
  ['how', 'How it works'],
  ['faq', 'FAQ'],
];

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fade and rise each .reveal element once, when it enters the viewport.
function useReveal(root) {
  useEffect(() => {
    const els = root.current.querySelectorAll('.reveal');
    if (reduceMotion()) { els.forEach((el) => el.classList.add('in')); return undefined; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [root]);
}

// Which section is on screen, for the nav highlight.
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && setActive(e.target.id));
    }, { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

function Tagline() {
  const ref = useRef(null);
  const words = [
    ['Stop'], ['guessing'], ['where'], ['you'], ['applied.'],
    ['Start'], ['knowing', true], ['what'], ['comes'], ['next.', true],
  ];
  useEffect(() => {
    const spans = ref.current.querySelectorAll('.w');
    if (reduceMotion()) { spans.forEach((s) => s.classList.add('on')); return undefined; }
    // A word lights up once it crosses a line 40% up from the bottom of the screen.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -40% 0px' });
    spans.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
  return (
    <section className="tagline" aria-label="Why Job Tracker">
      <div className="wrap">
        <p ref={ref}>
          {words.map(([w, accent], i) => (
            <span key={i}>
              <span className={`w${accent ? ' accent' : ''}`}>{w}</span>
              {i === 4 ? <br /> : ' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq-list">
      {FAQ.map(([q, a], i) => (
        <div key={q} className={`qa glass${open === i ? ' open' : ''}`}>
          <button aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
            {q}<Icon name="plus" />
          </button>
          <div className="ans" id={`faq-${i}`} role="region"><div><p>{a}</p></div></div>
        </div>
      ))}
    </div>
  );
}

function Preview() {
  return (
    <div className="mock glass reveal" role="img" aria-label="Preview of the Job Tracker board with sample applications">
      <div className="mock-dots" aria-hidden="true"><i style={{ background: '#FF5F57' }} /><i style={{ background: '#FEBC2E' }} /><i style={{ background: '#28C840' }} /></div>
      <div className="mock-body">
        <div className="mock-side" aria-hidden="true">
          <div className="on">Board <span>23</span></div>
          <div>Interviews <span>3</span></div>
          <div>Applications <span>23</span></div>
          <div>Settings</div>
        </div>
        <div className="mock-main">
          <div className="mock-head">
            <div className="mock-title">Fall 2026 search</div>
            <div className="seg" aria-hidden="true"><button className="on" tabIndex={-1}>Board</button><button tabIndex={-1}>List</button></div>
          </div>
          <div className="mock-stats">
            <div><small>Applied</small><b>23<em>+4</em></b></div>
            <div><small>Response rate</small><b>34.7%</b></div>
            <div><small>Interviews</small><b>3</b></div>
            <div><small>Next interview</small><b>Tue 2:15</b></div>
          </div>
          <div className="kanban">
            {COLS.map((c) => (
              <div key={c.key} className="kcol">
                <div className="kcol-head"><i style={{ background: c.color }} />{c.label}<span>{c.n}</span></div>
                {SAMPLE[c.key].map((j) => <JobCard key={j.id} job={j} titleAs="div" interactive={false} />)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const root = useRef(null);
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [email, setEmail] = useState('');
  const [emailErr, setEmailErr] = useState('');
  useTheme();
  useReveal(root);
  const active = useActiveSection(NAV.map(([id]) => id));

  useEffect(() => {
    document.title = 'Job Tracker · Every job application in one calm dashboard';
    document.body.style.overflow = menu ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menu]);

  const start = (e) => {
    e.preventDefault();
    if (!email.trim()) return setEmailErr('Enter your email to get started.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setEmailErr('That email does not look right. Check it and try again.');
    navigate('/signup', { state: { email: email.trim() } });
  };

  return (
    <div className="lp" ref={root}>
      <a href="#main" className="skip">Skip to content</a>
      <Backdrop />

      <header className="lp-nav glass">
        <Link to="/" className="brand"><Brand compact /></Link>
        <nav className="lp-links" aria-label="Sections">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={active === id ? 'on' : ''} aria-current={active === id ? 'true' : undefined}>{label}</a>
          ))}
        </nav>
        <Link to="/signin" className="signin">Sign in</Link>
        <Link to="/signup" className="btn primary">Start free</Link>
        <button className={`menu-btn${menu ? ' open' : ''}`} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <span /><span />
        </button>
      </header>

      <div className={`lp-menu${menu ? ' open' : ''}`} aria-hidden={!menu}>
        {[...NAV, ['signin', 'Sign in']].map(([id, label], i) => {
          const style = { transitionDelay: menu ? `${Math.min(i * 60, 340)}ms` : '0ms' };
          return id === 'signin'
            ? <Link key={id} to="/signin" style={style} tabIndex={menu ? 0 : -1}>{label}</Link>
            : <a key={id} href={`#${id}`} style={style} tabIndex={menu ? 0 : -1} onClick={() => setMenu(false)}>{label}</a>;
        })}
        <Link to="/signup" className="btn primary lg" style={{ transitionDelay: menu ? '340ms' : '0ms' }} tabIndex={menu ? 0 : -1}>Start tracking free</Link>
      </div>

      <main id="main">
        <section className="hero" id="home">
          <div className="wrap">
            <div className="badge glass"><b>New</b>Drag and drop board for every stage</div>
            <h1>Every job application<br className="hide-sm" /> in one calm dashboard</h1>
            <p className="lede">Save every role you apply to, move it from applied to offer,<br className="hide-sm" /> and walk into each interview prepared.</p>
            <div className="hero-ctas">
              <Link to="/signup" className="btn primary lg">Start tracking free</Link>
              <a href="#how" className="btn lg">See how it works</a>
            </div>
            <div className="ticks">
              <span><Icon name="check" />Free for students</span>
              <span><Icon name="check" />No credit card</span>
              <span><Icon name="check" />Set up in under a minute</span>
            </div>
            <Preview />
          </div>
        </section>

        <section className="section" id="features">
          <div className="wrap">
            <div className="reveal">
              <div className="eyebrow">Features</div>
              <h2 className="lp-h2">Built for the way a<br />job search really goes</h2>
              <p className="intro">Dozens of applications, different stages, a few interviews a week. Job Tracker keeps all of it in order.</p>
            </div>
            <div className="bento">
              <article className="feat glass w3 reveal">
                <span className="tile blue"><Icon name="kanban" fill /></span>
                <h3>See every stage at a glance</h3>
                <p>Drag a role from Saved to Applied to Interview to Offer. Your whole search fits on one screen.</p>
                <div className="stage-row" aria-hidden="true">
                  <div className="seg"><span>Saved</span><span>Applied</span><span className="on">Interview</span><span>Offer</span></div>
                </div>
              </article>
              <article className="feat glass w2 reveal">
                <span className="tile orange"><Icon name="calendar-check" fill /></span>
                <h3>Never lose track of an interview</h3>
                <p>Add the date once and it lands on your Interviews page, sorted by what is coming next.</p>
                <div className="mini-up" aria-hidden="true">
                  <div className="up">
                    <div className="day"><small>Tue</small><b>17</b></div>
                    <div className="who"><b>Cedar Systems</b><span>Round 2 · Video call</span></div>
                  </div>
                </div>
              </article>
              <article className="feat glass w2 reveal">
                <span className="tile purple"><Icon name="address-book" fill /></span>
                <h3>Notes and contacts with each role</h3>
                <p>Keep the recruiter&apos;s name, the job link, the salary and your prep notes right on the card.</p>
                <dl className="mini-note" aria-hidden="true">
                  <div><dt>Recruiter</dt><dd>Priya Raman</dd><dt>Salary</dt><dd>$62,500</dd><dt>Notes</dt><dd>Ask about the co-op extension</dd></div>
                </dl>
              </article>
              <article className="feat glass w3 reveal">
                <span className="tile green"><Icon name="magnifying-glass" fill /></span>
                <h3>Find any application in seconds</h3>
                <p>Search and filter by company, status or date when a recruiter calls back out of nowhere. Export the lot to CSV any time.</p>
                <div className="mini-search" aria-hidden="true">
                  <div className="field"><Icon name="magnifying-glass" />maple</div>
                  <div className="hit"><CompanyMark name="Maplewave Labs" size="sm" />Maplewave Labs · Junior Developer<span className="status"><i style={{ background: 'var(--s-applied)' }} />Applied</span></div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <Tagline />

        <section className="section" id="how">
          <div className="wrap">
            <div className="reveal">
              <div className="eyebrow">How it works</div>
              <h2 className="lp-h2">Three steps to<br />an organized search</h2>
            </div>
            <div className="steps">
              {[
                ['Create your account', 'Sign up with your email. No credit card and no setup.'],
                ['Add the jobs you apply to', 'Type in the company, role and link. It takes about ten seconds per job.'],
                ['Move them toward an offer', 'Update the stage after every reply and set a follow up date so nothing goes quiet.'],
              ].map(([t, d], i) => (
                <article key={t} className="step glass reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                  <div className="n">{i + 1}</div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="faq">
          <div className="wrap faq">
            <div className="reveal">
              <div className="eyebrow">FAQ</div>
              <h2 className="lp-h2">Questions,<br />answered</h2>
              <p className="intro">Something else on your mind? Ask Team Next Step through the COMP229 course page.</p>
            </div>
            <div className="reveal"><Faq /></div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="final glass reveal">
              <h2 className="lp-h2">Your next offer starts<br />with an organized search</h2>
              <p>Free for students. No credit card. Delete your account any time.</p>
              <form className="signup-inline" onSubmit={start} noValidate>
                <input id="cta-email" aria-label="Email address" type="email" autoComplete="email" placeholder="you@email.com" value={email}
                  onChange={(e) => { setEmail(e.target.value); setEmailErr(''); }} aria-invalid={Boolean(emailErr)} aria-describedby="cta-err" />
                <button className="btn primary">Start tracking free</button>
              </form>
              <p className="err" id="cta-err" role="alert">{emailErr}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="wrap lp-foot">
        <span>© 2026 Job Tracker · COMP229 team project, Centennial College</span>
        <nav aria-label="Legal">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/signin">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
