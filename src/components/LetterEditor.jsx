import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../context/JobsContext.jsx';
import { aiFixLetter, aiWriteLetter } from '../lib/resumeAI.js';
import { LETTER_KEY, RESUME_KEY, blankLetter, loadJSON, normalizeResume, saveJSON, withDerived } from '../lib/resumeModel.js';
import { SheetHeader } from './ResumeSheet.jsx';
import Icon from './Icon.jsx';

const today = () => new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });

export default function LetterEditor() {
  const { user } = useAuth();
  const { jobs } = useJobs();
  const resume = normalizeResume(loadJSON(RESUME_KEY), user.name, user.email);
  const [l, setL] = useState(() => ({ ...blankLetter(), date: today(), ...loadJSON(LETTER_KEY) }));
  const [tone, setTone] = useState('professional');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [changes, setChanges] = useState([]);

  useEffect(() => { saveJSON(LETTER_KEY, l); }, [l]);

  const set = (key) => (e) => setL((s) => ({ ...s, [key]: e.target.value }));

  // Fill the company, role and notes from a job already on the board.
  const pickJob = (e) => {
    const job = jobs[Number(e.target.value)];
    if (!job) return;
    setL((s) => ({
      ...s,
      company: job.company || '',
      position: job.position || '',
      jobText: job.notes || s.jobText,
      recipient: ['Hiring Manager', job.company, job.location].filter(Boolean).join('\n'),
      subject: job.position || '',
    }));
  };

  const runAI = async (name, task) => {
    setBusy(name);
    setError('');
    try {
      await task();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const write = () => runAI('write', async () => {
    const job = { company: l.company, position: l.position, description: l.jobText };
    const { body } = await aiWriteLetter(withDerived(resume), job, tone);
    setL((s) => ({ ...s, body }));
    setChanges([]);
  });

  const improve = () => runAI('improve', async () => {
    const { body, changes: list } = await aiFixLetter(l.body);
    setL((s) => ({ ...s, body }));
    setChanges(list);
  });

  const paragraphs = l.body.split(/\n{2,}/).filter((p) => p.trim());

  return (
    <div className='resume-grid'>
      <section className='panel resume-form'>
        <div className='panel-head' style={{ marginBottom: 0 }}>
          <h3>Cover letter</h3>
          <button className='btn primary' onClick={() => window.print()}><Icon name='file-text' />Print or save PDF</button>
        </div>
        <p className='muted'>Your name and contact details come from the Resume tab.</p>

        {jobs.length > 0 && (
          <label>Use a job from your board
            <select defaultValue='' onChange={pickJob}>
              <option value='' disabled>Choose a job…</option>
              {jobs.map((j, i) => <option key={i} value={i}>{j.position} at {j.company}</option>)}
            </select>
          </label>
        )}
        <div className='form-grid'>
          <label>Company<input value={l.company} onChange={set('company')} /></label>
          <label>Job title<input value={l.position} onChange={set('position')} /></label>
        </div>
        <label>Job posting (helps the AI match the letter)<textarea rows={4} value={l.jobText} onChange={set('jobText')} placeholder='Paste the posting or key requirements.' /></label>

        <div className='rf-import ai-box'>
          <h4>Write with AI</h4>
          <p className='muted'>Uses only facts from your resume. Review it and make it yours before you send it.</p>
          <label>Tone
            <select value={tone} onChange={(e) => setTone(e.target.value)}>
              <option value='professional'>Professional</option>
              <option value='friendly'>Friendly</option>
              <option value='confident'>Confident</option>
              <option value='formal'>Formal</option>
            </select>
          </label>
          <div className='rf-import-row'>
            <button type='button' className='btn primary' disabled={!!busy} onClick={write}><Icon name='sparkle' />{busy === 'write' ? 'Writing…' : 'Write letter'}</button>
            <button type='button' className='btn' disabled={!!busy || l.body.trim().length < 30} onClick={improve}><Icon name='sparkle' />{busy === 'improve' ? 'Improving…' : 'Improve my letter'}</button>
          </div>
          {error && <div className='err' role='alert'>{error}</div>}
          {changes.length > 0 && (
            <div className='rf-import-msg' role='status'>
              <b>What the AI changed</b>
              <ul>{changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
          )}
        </div>

        <div className='form-grid'>
          <label>Date<input value={l.date} onChange={set('date')} /></label>
          <label>Subject<input value={l.subject} onChange={set('subject')} placeholder='Data Analyst Position' /></label>
          <label className='full'>Recipient (one line each)<textarea rows={3} value={l.recipient} onChange={set('recipient')} placeholder={'Hiring Manager\nCompany\nCity, ON'} /></label>
          <label>Greeting<input value={l.salutation} onChange={set('salutation')} /></label>
          <label>Closing<input value={l.closing} onChange={set('closing')} /></label>
        </div>
        <label>Letter (blank line between paragraphs)<textarea rows={14} value={l.body} onChange={set('body')} /></label>
        <label>Signature<input value={l.signature} onChange={set('signature')} placeholder={resume.name} /></label>
        <p className='caption-4 muted'>Saved in this browser as you type.</p>
      </section>

      <article className='resume-sheet letter' aria-label='Cover letter preview'>
        <SheetHeader r={resume} />
        {l.date && <p>{l.date}</p>}
        {l.recipient && <p>{l.recipient}</p>}
        {l.subject && <p>Re: {l.subject}</p>}
        <p>{l.salutation}</p>
        {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        <p>{l.closing}</p>
        <p>{l.signature || resume.name}</p>
      </article>
    </div>
  );
}
