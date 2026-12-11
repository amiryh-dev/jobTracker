import { useState } from 'react';
import { useJobs } from '../context/JobsContext.jsx';
import { savedJobKeywords, skillGaps, matchPercent, parseJobLink } from '../lib/matching.js';
import Icon from '../components/Icon.jsx';

const BOARDS = [
  { name: 'LinkedIn', url: (k, l) => `https://www.linkedin.com/jobs/search/?keywords=${k}&location=${l}` },
  { name: 'Indeed Canada', url: (k, l) => `https://ca.indeed.com/jobs?q=${k}&l=${l}` },
  { name: 'Google Jobs', url: (k, l) => `https://www.google.com/search?q=${k}+jobs+in+${l}&ibp=htl;jobs` },
  { name: 'Job Bank', url: (k, l) => `https://www.jobbank.gc.ca/jobsearch/jobsearch?searchstring=${k}&locationstring=${l}` },
];

const loadResume = () => {
  try { return JSON.parse(localStorage.getItem('jobtracker.resume')); } catch { return null; }
};

export default function JobSearch() {
  const { jobs, setEditing } = useJobs();
  const [keyword, setKeyword] = useState('');
  const [place, setPlace] = useState('');
  const [saved, setSaved] = useState({ company: '', position: '', location: '', jobLink: '' });
  const [note, setNote] = useState('');
  const resume = loadResume();

  const keywords = savedJobKeywords(jobs, 14);
  const gaps = skillGaps(resume, jobs);

  const open = (board) => {
    const url = board.url(encodeURIComponent(keyword.trim()), encodeURIComponent(place.trim()));
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const openAll = () => {
    BOARDS.forEach((b, i) => setTimeout(() => open(b), i * 400));
  };

  const setField = (e) => setSaved((s) => ({ ...s, [e.target.name]: e.target.value }));

  const onLink = (e) => {
    const link = e.target.value;
    setSaved((s) => ({ ...s, jobLink: link }));
    const parsed = link.trim() ? parseJobLink(link.trim()) : null;
    if (parsed) {
      setSaved((s) => ({
        ...s,
        jobLink: link,
        company: parsed.company || s.company,
        position: parsed.position || s.position,
        location: parsed.location || s.location,
      }));
      setNote(parsed.position || parsed.company ? 'Filled what we could read from the link. Adjust if needed.' : 'Could not read details from that link. Fill them in manually.');
    }
  };

  const saveToBoard = (e) => {
    e.preventDefault();
    if (!saved.company.trim() || !saved.position.trim()) {
      setNote('Add a company and a role before saving.');
      return;
    }
    setEditing({ ...saved, status: 'Wishlist', appliedDate: '' });
    setSaved({ company: '', position: '', location: '', jobLink: '' });
    setNote('');
  };

  const liveMatch = saved.jobLink ? matchPercent(resume, saved) : null;

  return (
    <>
      <section className='panel'>
        <h3>Search every job board at once</h3>
        <p className='muted' style={{ marginTop: 4 }}>Enter a role and a place, then open the same search on each site side by side.</p>
        <div className='js-form'>
          <label>Role or keyword<input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder='Frontend developer' /></label>
          <label>Location<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder='Kitchener, ON or Remote' /></label>
        </div>
        <div className='js-boards'>
          <button className='btn primary' disabled={!keyword.trim()} onClick={openAll}>
            <Icon name='magnifying-glass' />Open all boards
          </button>
          {BOARDS.map((b) => (
            <button key={b.name} className='btn' disabled={!keyword.trim()} onClick={() => open(b)}>
              {b.name}
            </button>
          ))}
        </div>
        {keywords.length > 0 && (
          <div className='js-keywords'>
            <p className='muted'>From the jobs you saved, these keywords show up most. Tap one to search it.</p>
            <div className='chips'>
              {keywords.map((k) => (
                <button key={k} className={`chip${keyword === k ? ' on' : ''}`} onClick={() => setKeyword(k)}>{k}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      {gaps.length > 0 && (
        <section className='panel'>
          <h3>Skills your resume is missing</h3>
          <p className='muted' style={{ marginTop: 4 }}>These keywords appear in your saved jobs but not in your resume. Add the ones you have.</p>
          <div className='chips'>
            {gaps.map((g) => <span key={g} className='pill orange'>{g}</span>)}
          </div>
        </section>
      )}

      <section className='panel js-save'>
        <h3>Found one? Paste the link and save it</h3>
        <p className='muted' style={{ marginTop: 4 }}>We read the company, role and location from the link, then drop it in Saved.</p>
        <form className='js-form' onSubmit={saveToBoard}>
          <label style={{ gridColumn: '1 / -1' }}>Job posting link<input name='jobLink' value={saved.jobLink} onChange={onLink} placeholder='https://' /></label>
          <label>Company<input name='company' value={saved.company} onChange={setField} /></label>
          <label>Role<input name='position' value={saved.position} onChange={setField} /></label>
          <label>Location<input name='location' value={saved.location} onChange={setField} placeholder='Optional' /></label>
          {liveMatch !== null && (
            <div className='js-match' style={{ gridColumn: '1 / -1' }}>
              <span className={`pill ${liveMatch >= 60 ? 'green' : liveMatch >= 30 ? 'blue' : 'orange'}`}>{liveMatch}% resume match</span>
            </div>
          )}
          {note && <div className='rf-import-msg' style={{ gridColumn: '1 / -1' }} role='status'>{note}</div>}
          <div><button className='btn primary'><Icon name='plus' />Review and save</button></div>
        </form>
      </section>
    </>
  );
}
