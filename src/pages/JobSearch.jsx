import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../context/JobsContext.jsx';
import { RESUME_KEY, loadJSON, normalizeResume, saveJSON } from '../lib/resumeModel.js';
import { addSkillToResume, matchPercent, parseJobLink, savedJobKeywords, skillGaps } from '../lib/matching.js';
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
  const [saved, setSaved] = useState(EMPTY);
  const [posting, setPosting] = useState('');
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState('');
  const [skillNote, setSkillNote] = useState('');
  const [resume, setResume] = useState(() => loadJSON(RESUME_KEY));

  const keywords = savedJobKeywords(jobs, 14);
  const gaps = skillGaps(resume, jobs);
  const postingGaps = posting ? skillGaps(resume, [{ ...saved, notes: posting }]) : [];

  const open = (board) => {
    const url = board.url(encodeURIComponent(keyword.trim()), encodeURIComponent(place.trim()));
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const openAll = () => {
    BOARDS.forEach((b, i) => setTimeout(() => open(b), i * 400));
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
    if (!looksLikeLink(link)) return undefined;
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

      <section className='panel js-save'>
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
