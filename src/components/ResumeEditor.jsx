import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { fileToText } from '../lib/resumeFile.js';
import { parseResumeDocument } from '../lib/resumeParse.js';
import { aiFixResume, aiParseResume } from '../lib/resumeAI.js';
import {
  LETTER_KEY, RESUME_KEY, blankCert, blankEducation, blankExperience, blankGroup, blankLetter,
  loadJSON, normalizeResume, saveJSON, withDerived,
} from '../lib/resumeModel.js';
import ResumeSheet from './ResumeSheet.jsx';
import Icon from './Icon.jsx';

// Two tiny input helpers keep the long form below short.
const Text = ({ label, value, onChange, ...rest }) => (
  <label>{label}<input value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></label>
);
const Area = ({ label, value, onChange, rows = 3, ...rest }) => (
  <label>{label}<textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></label>
);

export default function ResumeEditor() {
  const { user } = useAuth();
  const [r, setR] = useState(() => normalizeResume(loadJSON(RESUME_KEY), user.name, user.email));
  const [raw, setRaw] = useState('');
  const [msg, setMsg] = useState('');
  const [aiError, setAiError] = useState('');
  const [busy, setBusy] = useState('');
  const [fix, setFix] = useState(null);
  const [job, setJob] = useState('');
  const fileRef = useRef(null);

  // Save as you type. Job matching reads this same copy.
  useEffect(() => { saveJSON(RESUME_KEY, withDerived(r)); }, [r]);

  const load = (data) => setR(normalizeResume(data, user.name, user.email));
  const set = (key) => (value) => setR((s) => ({ ...s, [key]: value }));
  const setRow = (list, i, key) => (value) =>
    setR((s) => ({ ...s, [list]: s[list].map((row, n) => (n === i ? { ...row, [key]: value } : row)) }));
  const addRow = (list, row) => setR((s) => ({ ...s, [list]: [...s[list], row] }));
  const removeRow = (list, i) => setR((s) => ({ ...s, [list]: s[list].filter((_, n) => n !== i) }));

  // ---- Import: file or pasted text -> sections
  const importText = (text, filename = '') => {
    try {
      if (/\.json$/i.test(filename)) {
        load(JSON.parse(text));
        setMsg('Imported.');
        return;
      }
      const { resume, letter, notes } = parseResumeDocument(text, { name: r.name, email: r.email });
      load(resume);
      if (letter) saveJSON(LETTER_KEY, { ...blankLetter(), ...letter });
      setMsg(['Imported. Check each section below.', ...notes].join(' '));
    } catch {
      setMsg('Could not read that file. Try a .pdf, .docx, .txt or .json file, or paste the text below.');
    }
  };

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setMsg(`Reading ${file.name}…`);
    try {
      const text = await fileToText(file);
      setRaw(text.replace(/\f/g, '\n'));
      importText(text, file.name);
    } catch (err) {
      if (err.message === 'legacy-doc') setMsg('Old .doc files are not supported. Save it as .docx or PDF, or paste the text below.');
      else if (err.message === 'no text layer') setMsg('That PDF has no selectable text (it may be a scan). Paste the text below instead.');
      else setMsg('Could not read that file. Try a .pdf, .docx, .txt or .json file, or paste the text below.');
    }
  };

  // ---- AI
  const runAI = async (name, task) => {
    setBusy(name);
    setAiError('');
    try {
      await task();
    } catch (err) {
      setAiError(err.message);
    } finally {
      setBusy('');
    }
  };

  const sortWithAI = () => runAI('parse', async () => {
    const { resume } = await aiParseResume(raw);
    load(resume);
    setMsg('Sorted into sections by AI. Check each section below.');
  });

  const fixWithAI = () => runAI('fix', async () => {
    const { resume, changes } = await aiFixResume(withDerived(r), job);
    setFix({ before: r, changes });
    load(resume);
  });

  return (
    <div className='resume-grid'>
      <section className='panel resume-form'>
        <div className='panel-head' style={{ marginBottom: 0 }}>
          <h3>Your details</h3>
          <button className='btn primary' onClick={() => window.print()}><Icon name='file-text' />Print or save PDF</button>
        </div>

        <div className='rf-import'>
          <h4>Import an existing resume</h4>
          <p className='muted'>Upload a PDF, Word (.docx) or text file, or paste your resume. Each section fills in automatically.</p>
          <div className='rf-import-row'>
            <input ref={fileRef} type='file' accept='.pdf,.docx,.doc,.txt,.md,.markdown,.rtf,.json' onChange={onFile} style={{ display: 'none' }} />
            <button type='button' className='btn' onClick={() => fileRef.current && fileRef.current.click()}><Icon name='file-text' />Choose file</button>
            <span className='muted'>.pdf, .docx, .txt, .md, .rtf, .json</span>
          </div>
          <Area label='Or paste resume text' value={raw} onChange={setRaw} rows={4} placeholder='Paste your resume here, then press Import.' />
          <div className='rf-import-row'>
            <button type='button' className='btn' disabled={!raw.trim()} onClick={() => importText(raw)}><Icon name='plus' />Import text</button>
            <button type='button' className='btn' disabled={!raw.trim() || !!busy} onClick={sortWithAI}><Icon name='sparkle' />{busy === 'parse' ? 'Sorting…' : 'Sort with AI'}</button>
          </div>
          {msg && <div className='rf-import-msg' role='status'>{msg}</div>}
        </div>

        <div className='rf-import ai-box'>
          <h4>Fix with AI</h4>
          <p className='muted'>Rewrites the wording of your highlights and bullets. Names, dates, employers, schools, skills and certifications are never changed.</p>
          <Area label='Target job (optional)' value={job} onChange={setJob} rows={3} placeholder='Paste the job posting to tailor the wording.' />
          <button type='button' className='btn primary' disabled={!!busy} onClick={fixWithAI}><Icon name='sparkle' />{busy === 'fix' ? 'Working…' : 'Fix with AI'}</button>
          {aiError && <div className='err' role='alert'>{aiError}</div>}
          {fix && (
            <div className='rf-import-msg' role='status'>
              <b>What the AI changed</b>
              <ul>{fix.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
              <button type='button' className='btn' onClick={() => { setR(fix.before); setFix(null); }}>Undo</button>{' '}
              <button type='button' className='btn' onClick={() => setFix(null)}>Keep changes</button>
            </div>
          )}
        </div>

        <h3>Contact</h3>
        <Text label='Full name' value={r.name} onChange={set('name')} />
        <div className='form-grid'>
          <Text label='Email' value={r.email} onChange={set('email')} />
          <Text label='Phone' value={r.phone} onChange={set('phone')} />
          <Text label='Location' value={r.location} onChange={set('location')} placeholder='Kitchener, ON' />
          <Text label='Links (separate with commas)' value={r.links} onChange={set('links')} placeholder='github.com/you, linkedin.com/in/you' />
        </div>

        <h3>Title and highlights</h3>
        <Text label='Title' value={r.title} onChange={set('title')} placeholder='Artificial Intelligence Developer' />
        <Text label='Focus areas (separate with |)' value={r.focus} onChange={set('focus')} placeholder='Machine Learning | Data Engineering | Python' />
        <Area label='Highlights (one per line)' value={r.highlights} onChange={set('highlights')} rows={5} />
        <Area label='Summary (optional paragraph)' value={r.summary} onChange={set('summary')} rows={3} />

        <h3>Technical skills</h3>
        {r.skillGroups.map((g, i) => (
          <div key={i} className='rf-entry'>
            <div className='form-grid'>
              <Text label='Group' value={g.label} onChange={setRow('skillGroups', i, 'label')} placeholder='Programming' />
              <Text label='Skills (separate with commas)' value={g.items} onChange={setRow('skillGroups', i, 'items')} />
            </div>
            {r.skillGroups.length > 1 && <button type='button' className='btn danger' onClick={() => removeRow('skillGroups', i)}>Remove</button>}
          </div>
        ))}
        <button type='button' className='btn' onClick={() => addRow('skillGroups', blankGroup())}><Icon name='plus' />Add skill group</button>

        <h3>Education</h3>
        {r.education.map((x, i) => (
          <div key={i} className='rf-entry'>
            <div className='form-grid'>
              <Text label='Program' value={x.degree} onChange={setRow('education', i, 'degree')} />
              <Text label='School' value={x.school} onChange={setRow('education', i, 'school')} />
              <Text label='Location' value={x.location} onChange={setRow('education', i, 'location')} />
              <Text label='GPA' value={x.gpa} onChange={setRow('education', i, 'gpa')} placeholder='4.2/4.5' />
              <Text label='Dates' value={x.dates} onChange={setRow('education', i, 'dates')} />
              <Text label='Note' value={x.note} onChange={setRow('education', i, 'note')} placeholder='Expected graduation April 2027' />
              <label className='full'>Capstone or project title<input value={x.projectTitle} onChange={(e) => setRow('education', i, 'projectTitle')(e.target.value)} placeholder='Capstone Project: Name' /></label>
              <label className='full'>Project bullets (one per line)<textarea rows={3} value={x.projectBullets} onChange={(e) => setRow('education', i, 'projectBullets')(e.target.value)} /></label>
            </div>
            {r.education.length > 1 && <button type='button' className='btn danger' onClick={() => removeRow('education', i)}>Remove</button>}
          </div>
        ))}
        <button type='button' className='btn' onClick={() => addRow('education', blankEducation())}><Icon name='plus' />Add education</button>

        <h3>Experience</h3>
        {r.experience.map((x, i) => (
          <div key={i} className='rf-entry'>
            <div className='form-grid'>
              <Text label='Role' value={x.role} onChange={setRow('experience', i, 'role')} />
              <Text label='Company' value={x.company} onChange={setRow('experience', i, 'company')} />
              <Text label='Location' value={x.location} onChange={setRow('experience', i, 'location')} />
              <Text label='Dates' value={x.dates} onChange={setRow('experience', i, 'dates')} placeholder='May 2024 to Present' />
              <label className='full'>Shown under
                <select value={x.kind} onChange={(e) => setRow('experience', i, 'kind')(e.target.value)}>
                  <option value='related'>Related work experience</option>
                  <option value='additional'>Additional work experience</option>
                  <option value='project'>Projects</option>
                </select>
              </label>
              <label className='full'>Achievements (one per line)<textarea rows={4} value={x.bullets} onChange={(e) => setRow('experience', i, 'bullets')(e.target.value)} /></label>
            </div>
            {r.experience.length > 1 && <button type='button' className='btn danger' onClick={() => removeRow('experience', i)}>Remove</button>}
          </div>
        ))}
        <button type='button' className='btn' onClick={() => addRow('experience', blankExperience())}><Icon name='plus' />Add experience</button>

        <h3>Certifications</h3>
        {r.certifications.map((x, i) => (
          <div key={i} className='rf-entry'>
            <div className='form-grid'>
              <Text label='Certification' value={x.name} onChange={setRow('certifications', i, 'name')} />
              <Text label='Issuer' value={x.issuer} onChange={setRow('certifications', i, 'issuer')} />
              <Text label='Date' value={x.date} onChange={setRow('certifications', i, 'date')} placeholder='January 2026' />
            </div>
            <button type='button' className='btn danger' onClick={() => removeRow('certifications', i)}>Remove</button>
          </div>
        ))}
        <button type='button' className='btn' onClick={() => addRow('certifications', blankCert())}><Icon name='plus' />Add certification</button>
        <p className='caption-4 muted'>Saved in this browser as you type.</p>
      </section>

      <ResumeSheet r={r} />
    </div>
  );
}
