import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { parseResumeText } from '../lib/resumeParse.js';
import { fileToText } from '../lib/resumeFile.js';
import Icon from '../components/Icon.jsx';

const KEY = 'jobtracker.resume';
const blank = (name, email) => ({
  name, email, phone: '', location: '', links: '', summary: '', skills: '',
  experience: [{ role: '', company: '', dates: '', bullets: '' }],
  education: [{ school: '', degree: '', dates: '' }],
});
const load = (name, email) => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === 'object' ? { ...blank(name, email), ...saved } : blank(name, email);
  } catch {
    return blank(name, email);
  }
};

export default function ResumeBuilder() {
  const { user } = useAuth();
  const [r, setR] = useState(() => load(user.name, user.email));
  const [raw, setRaw] = useState('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* private mode */ }
  }, [r]);

  const set = (e) => setR((s) => ({ ...s, [e.target.name]: e.target.value }));
  const setItem = (list, i, e) => setR((s) => ({ ...s, [list]: s[list].map((it, n) => (n === i ? { ...it, [e.target.name]: e.target.value } : it)) }));
  const add = (list, empty) => setR((s) => ({ ...s, [list]: [...s[list], empty] }));
  const remove = (list, i) => setR((s) => ({ ...s, [list]: s[list].filter((_, n) => n !== i) }));

  const importText = (text, filename = '') => {
    try {
      let parsed;
      if (/\.json$/i.test(filename)) {
        parsed = JSON.parse(text);
      } else {
        parsed = parseResumeText(text, { name: r.name, email: r.email });
      }
      if (!parsed || typeof parsed !== 'object') throw new Error('empty');
      setR((s) => ({ ...s, ...parsed }));
      setMsg('Imported. Check the fields below and adjust anything that looks off.');
    } catch {
      setMsg('Could not read that file. Try a .pdf, .docx, .txt, .md or .json file, or paste the text below.');
    }
  };

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setMsg('Reading ' + file.name + '…');
    try {
      const text = await fileToText(file);
      if (!text || !text.trim()) throw new Error('empty');
      setRaw(text);
      importText(text, file.name);
    } catch (err) {
      if (err && err.message === 'legacy-doc') {
        setMsg('.doc (old Word) is not supported. Save it as .docx or PDF, or paste the text below.');
      } else if (err && err.message === 'no text layer') {
        setMsg('That PDF looks scanned (no selectable text). Paste the text below instead.');
      } else {
        setMsg('Could not read that file. Try a .pdf, .docx, .txt, .md or .json file, or paste the text below.');
      }
    }
  };

  const contact = [r.email, r.phone, r.location, r.links].filter(Boolean).join('  |  ');
  const skills = r.skills.split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <div className='resume-grid'>
      <section className='panel resume-form'>
        <div className='panel-head' style={{ marginBottom: 0 }}>
          <h3>Your details</h3>
          <button className='btn primary' onClick={() => window.print()}><Icon name='file-text' />Print or save PDF</button>
        </div>

        <div className='rf-import'>
          <h4>Import an existing resume</h4>
          <p className='muted'>Upload a PDF, Word (.docx), or text file, or paste your resume, and the fields below fill in automatically.</p>
          <div className='rf-import-row'>
            <input ref={fileRef} type='file' accept='.pdf,.docx,.doc,.txt,.md,.markdown,.rtf,.json' onChange={onFile} style={{ display: 'none' }} />
            <button type='button' className='btn' onClick={() => fileRef.current && fileRef.current.click()}>
              <Icon name='file-text' />Choose file
            </button>
            <span className='muted'>.pdf, .docx, .txt, .md, .json</span>
          </div>
          <label>Or paste resume text
            <textarea name='raw' rows='4' value={raw} onChange={(e) => setRaw(e.target.value)} placeholder='Paste your resume here, then press Import.' />
          </label>
          <button type='button' className='btn' disabled={!raw.trim()} onClick={() => importText(raw)}>
            <Icon name='plus' />Import pasted text
          </button>
          {msg && <div className='rf-import-msg' role='status'>{msg}</div>}
        </div>

        <label>Full name<input name='name' value={r.name} onChange={set} /></label>
        <div className='form-grid'>
          <label>Email<input name='email' value={r.email} onChange={set} /></label>
          <label>Phone<input name='phone' value={r.phone} onChange={set} /></label>
          <label>Location<input name='location' value={r.location} onChange={set} placeholder='Kitchener, ON' /></label>
          <label>Links<input name='links' value={r.links} onChange={set} placeholder='linkedin.com/in/you' /></label>
        </div>
        <label>Summary<textarea name='summary' rows='3' value={r.summary} onChange={set} /></label>
        <label>Skills (separate with commas)<input name='skills' value={r.skills} onChange={set} placeholder='React, Node.js, SQL' /></label>

        <h3>Experience</h3>
        {r.experience.map((x, i) => (
          <div key={i} className='rf-entry'>
            <div className='form-grid'>
              <label>Role<input name='role' value={x.role} onChange={(e) => setItem('experience', i, e)} /></label>
              <label>Company<input name='company' value={x.company} onChange={(e) => setItem('experience', i, e)} /></label>
              <label className='full'>Dates<input name='dates' value={x.dates} onChange={(e) => setItem('experience', i, e)} placeholder='May 2024 to Present' /></label>
              <label className='full'>Achievements (one per line)<textarea name='bullets' rows='3' value={x.bullets} onChange={(e) => setItem('experience', i, e)} /></label>
            </div>
            {r.experience.length > 1 && <button className='btn danger' onClick={() => remove('experience', i)}>Remove</button>}
          </div>
        ))}
        <button className='btn' onClick={() => add('experience', { role: '', company: '', dates: '', bullets: '' })}><Icon name='plus' />Add experience</button>

        <h3>Education</h3>
        {r.education.map((x, i) => (
          <div key={i} className='rf-entry'>
            <div className='form-grid'>
              <label>School<input name='school' value={x.school} onChange={(e) => setItem('education', i, e)} /></label>
              <label>Program<input name='degree' value={x.degree} onChange={(e) => setItem('education', i, e)} /></label>
              <label className='full'>Dates<input name='dates' value={x.dates} onChange={(e) => setItem('education', i, e)} /></label>
            </div>
            {r.education.length > 1 && <button className='btn danger' onClick={() => remove('education', i)}>Remove</button>}
          </div>
        ))}
        <button className='btn' onClick={() => add('education', { school: '', degree: '', dates: '' })}><Icon name='plus' />Add education</button>
        <p className='caption-4 muted'>Saved in this browser as you type.</p>
      </section>

      <article className='resume-sheet' aria-label='Resume preview'>
        <h1>{r.name || 'Your name'}</h1>
        {contact && <p>{contact}</p>}
        {r.summary && (<><h2>Summary</h2><p>{r.summary}</p></>)}
        {skills.length > 0 && (<><h2>Skills</h2><p>{skills.join('  |  ')}</p></>)}
        {r.experience.some((x) => x.role || x.company) && (
          <>
            <h2>Experience</h2>
            {r.experience.filter((x) => x.role || x.company).map((x, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div className='row-line'><span>{[x.role, x.company].filter(Boolean).join(', ')}</span><span>{x.dates}</span></div>
                <ul>{x.bullets.split('\n').map((b) => b.trim()).filter(Boolean).map((b, n) => <li key={n}>{b}</li>)}</ul>
              </div>
            ))}
          </>
        )}
        {r.education.some((x) => x.school || x.degree) && (
          <>
            <h2>Education</h2>
            {r.education.filter((x) => x.school || x.degree).map((x, i) => (
              <div key={i} className='row-line'><span>{[x.degree, x.school].filter(Boolean).join(', ')}</span><span>{x.dates}</span></div>
            ))}
          </>
        )}
      </article>
    </div>
  );
}
