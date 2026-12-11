import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../context/JobsContext.jsx';
import { RESUME_KEY, loadJSON, normalizeResume, saveJSON } from '../lib/resumeModel.js';
import { addSkillToResume, matchPercent, parseJobLink, skillGaps } from '../lib/matching.js';
import Icon from '../components/Icon.jsx';

const BOARDS = [
  { name: 'LinkedIn', url: (k, l) => `https://www.linkedin.com/jobs/search/?keywords=${k}&location=${l}` },
  { name: 'Indeed Canada', url: (k, l) => `https://ca.indeed.com/jobs?q=${k}&l=${l}` },
  { name: 'Google Jobs', url: (k, l) => `https://www.google.com/search?q=${k}+jobs+in+${l}&ibp=htl;jobs` },
  { name: 'Job Bank', url: (k, l) => `https://www.jobbank.gc.ca/jobsearch/jobsearch?searchstring=${k}&locationstring=${l}` },
];

const EMPTY = { company: '', position: '', location: '', jobLink: '', notes: '' };
const looksLikeLink = (s) => /^https?:\/\/\S+\.\S+/i.test(s);

// One click on a skill adds it to the resume's Technical Skills.
function SkillChips({ skills, onAdd }) {
  return (
    <div className='chips'>
      {skills.map((s) => (
        <button key={s} type='button' className='chip' title='Add to your resume' onClick={() => onAdd(s)}>+ {s}</button>
      ))}
    </div>
  );
}

export default function JobSearch() {
  const { user } = useAuth();
  const { jobs, setEditing } = useJobs();
  const [keyword, setKeyword] = useState('');
  const [place, setPlace] = useState('');
  const [results, setResults] = useState(null);
  const [listing, setListing] = useState(false);
  const [listError, setListError] = useState('');
  const [saved, setSaved] = useState(EMPTY);
  const [posting, setPosting] = useState('');
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState('');
  const [skillNote, setSkillNote] = useState('');
  const [resume, setResume] = useState(() => loadJSON(RESUME_KEY));
  const formRef = useRef(null);
  const fromListing = useRef('');

  const gaps = skillGaps(resume, jobs);
  const postingGaps = posting ? skillGaps(resume, [{ ...saved, notes: posting }]) : [];

  const open = (board) => {
    const url = board.url(encodeURIComponent(keyword.trim()), encodeURIComponent(place.trim()));
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Live listings from the server. Page 1 replaces the list, later pages are added to it.
  const search = async (page = 1) => {
    if (!keyword.trim()) return;
    setListing(true);
    setListError('');
    try {
      const q = new URLSearchParams({ what: keyword.trim(), where: place.trim(), page: String(page) });
      const data = await api(`/job-search?${q}`);
      setResults((prev) => (page === 1 || !prev ? data : { ...data, jobs: [...prev.jobs, ...data.jobs] }));
    } catch (err) {
      setListError(err.message);
      if (page === 1) setResults(null);
    } finally {
      setListing(false);
    }
  };
  const onSearch = (e) => {
    e.preventDefault();
    search(1);
  };

  // Copy a listing into the save form below. Its details are already known, so the link is not opened again.
  const pick = (job) => {
    fromListing.current = job.link;
    setSaved({ company: job.company, position: job.title.slice(0, 100), location: job.location, jobLink: job.link, notes: job.snippet.slice(0, 2000) });
    setPosting(job.snippet);
    setNote('Filled in from the listing. Check the details, then save.');
    if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const addSkill = (skill) => {
    const base = normalizeResume(resume, user.name, user.email);
    const next = addSkillToResume(base, skill);
    saveJSON(RESUME_KEY, next);
    setResume(next);
    setSkillNote(`Added "${skill}" to Technical Skills on your resume.`);
  };

  const setField = (e) => setSaved((s) => ({ ...s, [e.target.name]: e.target.value }));

  // Changing the link clears the details read from the old one.
  const onLink = (e) => {
    const link = e.target.value;
    setPosting('');
    setNote('');
    setSaved((s) => (s.jobLink.trim() ? { ...EMPTY, jobLink: link } : { ...s, jobLink: link }));
  };

  // Once a link is pasted, open the posting on the server and fill in company, role, location and notes.
  useEffect(() => {
    const link = saved.jobLink.trim();
    if (!looksLikeLink(link) || link === fromListing.current) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setReading(true);
      let found = null;
      let problem = '';
      try {
        const data = await api(`/job-link?url=${encodeURIComponent(link)}`);
        if (data.found) found = data;
        else problem = data.message || '';
      } catch (err) {
        problem = err.message;
      }
      if (cancelled) return;
      const guess = found ? null : parseJobLink(link);
      const source = found || guess || {};
      setSaved((s) => ({
        ...s,
        company: source.company || s.company,
        position: source.position || s.position,
        location: source.location || s.location,
        notes: found && found.description ? found.description.slice(0, 2000) : s.notes,
      }));
      setPosting(found ? found.description || '' : '');
      if (found) setNote('Filled in from the job posting. Check the details, then save.');
      else if (guess && (guess.position || guess.company)) setNote(`${problem ? `${problem} ` : ''}Filled in a guess from the link. Check the details.`);
      else setNote(`${problem || 'Could not read that page.'} Fill in the details by hand.`);
      setReading(false);
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      setReading(false);
    };
  }, [saved.jobLink]);

  const saveToBoard = (e) => {
    e.preventDefault();
    if (!saved.company.trim() || !saved.position.trim()) {
      setNote('Add a company and a role before saving.');
      return;
    }
    setEditing({ ...saved, status: 'Wishlist', appliedDate: '' });
    setSaved(EMPTY);
    setPosting('');
    setNote('');
  };

  const liveMatch = saved.jobLink && resume ? matchPercent(resume, { ...saved, notes: posting || saved.notes }) : null;

  return (
    <>
      <section className='panel'>
        <h3>Find jobs</h3>
        <p className='muted' style={{ marginTop: 4 }}>Search Canadian job listings and scroll through the results. Save any job to your board in one click.</p>
        <form className='js-form' onSubmit={onSearch}>
          <label>Role or keyword<input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder='Frontend developer' /></label>
          <label>Location<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder='Kitchener, ON or Remote' /></label>
          <div>
            <button type='submit' className='btn primary' disabled={!keyword.trim() || listing}>
              <Icon name='magnifying-glass' />{listing && !results ? 'Searching…' : 'Search jobs'}
            </button>
          </div>
        </form>
        {listError && <div className='err' role='alert' style={{ marginTop: 12 }}>{listError}</div>}
        {results && (
          <>
            <p className='muted' style={{ marginTop: 12 }}>{results.total.toLocaleString()} jobs found. Scroll the list to browse.</p>
            <div style={{ maxHeight: 520, overflowY: 'auto', display: 'grid', gap: 10, paddingRight: 6 }}>
              {results.jobs.length === 0 && <p className='muted'>No jobs found. Try another role or place.</p>}
              {results.jobs.map((j) => (
                <article key={j.id} style={{ border: '1px solid rgba(128,128,128,.28)', borderRadius: 12, padding: '12px 14px' }}>
                  <h4 style={{ margin: 0 }}>{j.title}</h4>
                  <div className='muted'>{[j.company, j.location, j.posted, j.salary].filter(Boolean).join(' · ')}</div>
                  <p style={{ margin: '6px 0 8px' }}>{j.snippet}</p>
                  <div className='js-boards'>
                    <a className='btn' href={j.link} target='_blank' rel='noopener noreferrer'>View posting</a>
                    <button type='button' className='btn primary' onClick={() => pick(j)}><Icon name='plus' />Save to board</button>
                  </div>
                </article>
              ))}
              {results.jobs.length > 0 && results.jobs.length < results.total && (
                <button type='button' className='btn' disabled={listing} onClick={() => search(results.page + 1)}>{listing ? 'Loading…' : 'Load more'}</button>
              )}
            </div>
          </>
        )}
        <p className='muted' style={{ marginTop: 12 }}>Or search on another site:</p>
        <div className='js-boards'>
          {BOARDS.map((b) => (
            <button key={b.name} type='button' className='btn' disabled={!keyword.trim()} onClick={() => open(b)}>{b.name}</button>
          ))}
        </div>
      </section>

      <section className='panel'>
        <h3>Skills your resume is missing</h3>
        {!resume && (
          <p className='muted' style={{ marginTop: 4 }}>Build your resume first, then the skills from your saved jobs show up here. <Link to='/resume-builder'>Open Resume Builder</Link></p>
        )}
        {resume && gaps.length === 0 && <p className='muted' style={{ marginTop: 4 }}>Nothing missing. Your resume covers the keywords in your saved jobs.</p>}
        {resume && gaps.length > 0 && (
          <>
            <p className='muted' style={{ marginTop: 4 }}>These keywords appear in your saved jobs but not in your resume. Tap the ones you have and they are added to your resume.</p>
            <SkillChips skills={gaps} onAdd={addSkill} />
          </>
        )}
        {skillNote && (
          <div className='rf-import-msg' role='status'>{skillNote} <Link to='/resume-builder'>View resume</Link></div>
        )}
      </section>

      <section className='panel js-save' ref={formRef}>
        <h3>Found one? Paste the link and save it</h3>
        <p className='muted' style={{ marginTop: 4 }}>We open the posting and fill in the company, role, location and description for you, then drop it in Saved.</p>
        <form className='js-form' onSubmit={saveToBoard}>
          <label style={{ gridColumn: '1 / -1' }}>Job posting link<input name='jobLink' value={saved.jobLink} onChange={onLink} placeholder='https://' /></label>
          <label>Company<input name='company' value={saved.company} onChange={setField} /></label>
          <label>Role<input name='position' value={saved.position} onChange={setField} /></label>
          <label>Location<input name='location' value={saved.location} onChange={setField} placeholder='Optional' /></label>
          {reading && <div className='rf-import-msg' style={{ gridColumn: '1 / -1' }} role='status'>Reading the job posting…</div>}
          {!reading && liveMatch !== null && (
            <div className='js-match' style={{ gridColumn: '1 / -1' }}>
              <span className={`pill ${liveMatch >= 60 ? 'green' : liveMatch >= 30 ? 'blue' : 'orange'}`}>{liveMatch}% resume match</span>
            </div>
          )}
          {!reading && postingGaps.length > 0 && (
            <div style={{ gridColumn: '1 / -1' }}>
              <p className='muted'>This posting asks for skills your resume does not list yet. Tap the ones you have.</p>
              <SkillChips skills={postingGaps} onAdd={addSkill} />
            </div>
          )}
          {note && !reading && <div className='rf-import-msg' style={{ gridColumn: '1 / -1' }} role='status'>{note}</div>}
          <div><button className='btn primary'><Icon name='plus' />Review and save</button></div>
        </form>
      </section>
    </>
  );
}
