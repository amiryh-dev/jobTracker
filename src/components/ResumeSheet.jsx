import { linkList, lines } from '../lib/resumeModel.js';
import '../resume.css';

const bullets = (text) => lines(text).map((b, i) => <li key={i}>{b}</li>);

// Name on the left, contact details on the right, like the college sample.
export function SheetHeader({ r }) {
  const contact = [r.phone, r.email, r.location, ...linkList(r.links)].filter(Boolean);
  return (
    <div className='rs-head'>
      <h1>{r.name || 'Your name'}</h1>
      <div className='rs-contact'>
        {contact.map((c, i) => <div key={i}>{c.replace(/^https?:\/\/(www\.)?/, '')}</div>)}
      </div>
    </div>
  );
}

function Jobs({ r, kind, title }) {
  const rows = r.experience.filter((x) => x.kind === kind && (x.role || x.company));
  if (!rows.length) return null;
  return (
    <>
      <h2>{title}</h2>
      {rows.map((x, i) => (
        <div key={i} className='rs-entry'>
          <div className='row-line'><span>{x.role}</span><span>{x.dates}</span></div>
          <div>{[x.company, x.location].filter(Boolean).join(', ')}</div>
          <ul>{bullets(x.bullets)}</ul>
        </div>
      ))}
    </>
  );
}

export default function ResumeSheet({ r }) {
  const groups = r.skillGroups.filter((g) => g.items.trim());
  const education = r.education.filter((e) => e.degree || e.school);
  const certs = r.certifications.filter((c) => c.name);

  return (
    <article className='resume-sheet' aria-label='Resume preview'>
      <SheetHeader r={r} />
      {r.title && <div className='rs-title'>{r.title}</div>}
      {r.focus && <div className='rs-focus'>{r.focus}</div>}
      {r.summary && <p>{r.summary}</p>}
      {r.highlights.trim() && <ul>{bullets(r.highlights)}</ul>}

      {groups.length > 0 && (
        <>
          <h2>Technical Skills</h2>
          {groups.map((g, i) => <p key={i} className='rs-skill'><b>{g.label ? `${g.label}: ` : ''}</b>{g.items}</p>)}
        </>
      )}

      {education.length > 0 && (
        <>
          <h2>Education</h2>
          {education.map((e, i) => {
            const [label, ...rest] = e.projectTitle.split(':');
            return (
              <div key={i} className='rs-entry'>
                <b>{e.degree}</b>
                <div className='row-line'>
                  <span>{[e.school, e.location].filter(Boolean).join(', ')}{e.gpa && <i> GPA of {e.gpa}</i>}</span>
                  <span>{e.dates}</span>
                </div>
                {e.note && <i>{e.note}</i>}
                {e.projectTitle && <div><b>{label}{rest.length ? ':' : ''}</b>{rest.join(':')}</div>}
                <ul>{bullets(e.projectBullets)}</ul>
              </div>
            );
          })}
        </>
      )}

      <Jobs r={r} kind='related' title='Related Work Experience' />
      <Jobs r={r} kind='project' title='Projects' />
      <Jobs r={r} kind='additional' title='Additional Work Experience' />

      {certs.length > 0 && (
        <>
          <h2>Certifications</h2>
          {certs.map((c, i) => (
            <div key={i} className='row-line'>
              <span>{c.name}{c.issuer ? `, ${c.issuer}` : ''}</span><span>{c.date}</span>
            </div>
          ))}
        </>
      )}
    </article>
  );
}
