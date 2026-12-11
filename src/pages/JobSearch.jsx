import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../context/JobsContext.jsx';
import { RESUME_KEY, loadJSON, normalizeResume, saveJSON } from '../lib/resumeModel.js';
import { addSkillToResume, parseJobLink } from '../lib/matching.js';
import { skillMatch } from '../lib/skills.js';
import Icon from '../components/Icon.jsx';
import '../jobsearch.css';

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

// A circle that fills up to the match percent. percent is null until there is something to compare.
function MatchRing({ percent }) {
  const r = 52;
  const full = 2 * Math.PI * r;
  const tone = percent >= 70 ? 'green' : percent >= 40 ? 'blue' : 'orange';
  return (
    <div className='match-ring' role='img' aria-label={percent === null ? 'No match yet' : `${percent}% resume match`}>
      <svg viewBox='0 0 120 120'>
        <circle className='bg' cx='60' cy='60' r={r} />
        {percent !== null && (
          <circle className={`fg ${tone}`} cx='60' cy='60' r={r} strokeDasharray={full} strokeDashoffset={full * (1 - percent / 100)} transform='rotate(-90 60 60)' />
        )}
      </svg>
      <b>{percent === null ? '–' : `${percent}%`}</b>
    </div>
  );
}

const verdict = (p) => (p >= 70 ? 'Strong match' : p >= 40 ? 'Partial match' : 'Low match');

export default function JobSearch() {
  const { user } = useAuth();
  const { setEditing } = useJobs();
  const [keyword, setKeyword] = useState('');
  const [place, setPlace] = useState('');
  const [saved, setSaved] = useState(EMPTY);
  const [posting, setPosting] = useState('');
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState('');
  const [skillNote, setSkillNote] = useState('');
  const [resume, setResume] = useState(() => loadJSON(RESUME_KEY));

  // The text read from the link, or whatever the user typed or pasted as the description.
  const description = posting || saved.notes;
  const match = skillMatch(resume, `${saved.position} ${description}`);

  const open = (board) => {
    const url = board.url(encodeURIComponent(keyword.trim()), encodeURIComponent(place.trim()));
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const addSkill = (skill) => {
    const base = normalizeResume(resume, user.name, user.email);
    const next = addSkillToResume(base, skill);
    saveJSON(RESUME_KEY, next);
    setResume(next);
    setSkillNote(`Added "${skill}" to Technical Skills on your resume.`);
  };

  const setField = (e) => setSaved((s) => ({ ...s, [e.target.name]: e.target.value }));

  // Typing in the description replaces the text read from the link.
  const onDescription = (e) => {
    setPosting('');
    setField(e);
  };

  // Changing the link clears the details read from the old one.
  const onLink = (e) => {
    const link = e.target.value;
    setPosting('');
    setNote('');
    setSaved((s) => (s.jobLink.trim() ? { ...EMPTY, jobLink: link } : { ...s, jobLink: link }));
  };

  // Once a link is pasted, open the posting on the server and fill in company, role, location and description.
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
      else if (guess && (guess.position || guess.company)) setNote(`${problem ? `${problem} ` : ''}Filled in a guess from the link. Paste the job description to see your match.`);
      else setNote(`${problem || 'Could not read that page.'} Fill in the details and paste the job description by hand.`);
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

  return (
    <>
      <div className='js-top'>
        <Link className='btn' to='/'>← Back to dashboard</Link>
      </div>

      <section className='panel'>
        <h3>Search job sites</h3>
        <p className='muted' style={{ marginTop: 4 }}>Enter a role and a place, then open the search on the site you like. Found a posting? Save it below.</p>
        <div className='js-form'>
          <label>Role or keyword<input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder='Frontend developer' /></label>
          <label>Location<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder='Kitchener, ON or Remote' /></label>
        </div>
        <div className='js-boards'>
          {BOARDS.map((b) => (
            <button key={b.name} type='button' className='btn' disabled={!keyword.trim()} onClick={() => open(b)}>{b.name}</button>
          ))}
        </div>
      </section>

      <div className='js-split'>
        <section className='panel'>
          <h3>Resume match</h3>
          <p className='muted' style={{ marginTop: 4 }}>How well your skills match the job description.</p>
          {!resume && (
            <p className='muted' style={{ marginTop: 12 }}>Build your resume first, then your match shows up here. <Link to='/resume-builder'>Open Resume Builder</Link></p>
          )}
          {resume && (
            <>
              <div className='match-body'>
                <MatchRing percent={match ? match.percent : null} />
                <div className='match-text'>
                  {!match && <p className='muted'>Paste a job link or the job description to see your match.</p>}
                  {match && match.percent === null && <p className='muted'>Not enough detail in the description to compare.</p>}
                  {match && match.percent !== null && (
                    <>
                      <b>{verdict(match.percent)}</b>
                      <p>
                        {match.basis === 'skills'
                          ? `${match.matched.length} of ${match.matched.length + match.missing.length} skills in this job are on your resume.`
                          : 'Based on the key words in the description. It names few specific skills.'}
                      </p>
                    </>
                  )}
                </div>
              </div>
              {match && match.matched.length > 0 && (
                <div className='match-block'>
                  <h4>Skills you already have</h4>
                  <div className='chips'>{match.matched.map((s) => <span key={s} className='pill green'>{s}</span>)}</div>
                </div>
              )}
              {match && match.missing.length > 0 && (
                <div className='match-block'>
                  <h4>Recommended skills to add</h4>
                  <p className='muted'>Tap the ones you have. They are added to your resume.</p>
                  <SkillChips skills={match.missing} onAdd={addSkill} />
                </div>
              )}
              {skillNote && <div className='rf-import-msg' role='status'>{skillNote} <Link to='/resume-builder'>View resume</Link></div>}
            </>
          )}
        </section>

        <section className='panel'>
          <h3>Found one? Paste the link and save it</h3>
          <p className='muted' style={{ marginTop: 4 }}>We open the posting and fill in the details for you, then drop it in Saved.</p>
          <form className='js-form' onSubmit={saveToBoard}>
            <label className='js-wide'>Job posting link<input name='jobLink' value={saved.jobLink} onChange={onLink} placeholder='https://' /></label>
            <label>Company<input name='company' value={saved.company} onChange={setField} /></label>
            <label>Role<input name='position' value={saved.position} onChange={setField} /></label>
            <label className='js-wide'>Location<input name='location' value={saved.location} onChange={setField} placeholder='Optional' /></label>
            <label className='js-wide'>Job description
              <textarea name='notes' rows={5} maxLength={2000} value={saved.notes} onChange={onDescription} placeholder='Filled in from the link, or paste it here' />
            </label>
            {reading && <div className='rf-import-msg js-wide' role='status'>Reading the job posting…</div>}
            {note && !reading && <div className='rf-import-msg js-wide' role='status'>{note}</div>}
            <div className='js-wide'><button className='btn primary'><Icon name='plus' />Review and save</button></div>
          </form>
        </section>
      </div>
    </>
  );
}
