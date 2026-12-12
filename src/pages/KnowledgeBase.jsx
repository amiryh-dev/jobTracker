import { useState } from 'react';
import { Ring } from '../components/Charts.jsx';

const ARTICLES = [
  { cat: 'Resume', title: 'Lead with results, not duties', body: ['Start each bullet with an action verb and end with the outcome.', 'Add a number where you can: time saved, users served, revenue, tickets closed.', 'Keep it to one page until you have about ten years of experience.'] },
  { cat: 'Resume', title: 'Tailor it to every posting', body: ['Copy the exact skills and tools from the job post into your skills section if you really have them.', 'Move the most relevant experience to the top of the page.', 'Save one version per role in the Resume Builder so you can reuse it.'] },
  { cat: 'Applying', title: 'Apply early and track everything', body: ['Applications sent in the first few days of a posting tend to be seen by a person, not buried.', 'Add every job to your board the moment you apply, with the date and the link.', 'Set a follow up date so nothing slips.'] },
  { cat: 'Applying', title: 'A cover letter that gets read', body: ['Keep it to three short paragraphs: why this company, why you, and a clear close.', 'Name one specific thing about the company that interests you.', 'Skip anything that repeats your resume line for line.'] },
  { cat: 'Interviews', title: 'Answer with the STAR method', body: ['Situation: set the scene in one sentence.', 'Task: say what you were responsible for.', 'Action: explain what you did, using I rather than we.', 'Result: finish with the outcome and what you learned.'] },
  { cat: 'Interviews', title: 'Questions to ask the interviewer', body: ['What does success look like in the first six months?', 'How does the team handle disagreements or tight deadlines?', 'What are the next steps and when should I expect to hear back?'] },
  { cat: 'Interviews', title: 'Phone screen basics', body: ['Take the call somewhere quiet and keep your resume open in front of you.', 'Prepare a 60 second summary of your background and why you want the role.', 'Have your salary range and availability ready in case they ask.'] },
  { cat: 'Follow ups', title: 'When and how to follow up', body: ['After applying: wait about a week, then send a short note to the recruiter.', 'After an interview: send a thank you within 24 hours that mentions something you discussed.', 'If you hear nothing, one polite nudge after a week is enough. Then move on.'] },
  { cat: 'Offers', title: 'Negotiating an offer', body: ['Thank them, ask for the offer in writing, and take a day to think.', 'Research the market range for the role and city before you reply.', 'Look at the whole package: salary, bonus, vacation, benefits, remote days and growth.'] },
  { cat: 'Networking', title: 'Reaching out for a referral', body: ['Message people who work at the company with a specific, easy question.', 'Make it simple to say yes: include the job link and two lines about your fit.', 'Thank them whether or not it leads anywhere.'] },
];

// Laid out like a book: chapters by topic, pages in order, a contents page on the left.
const CHAPTERS = [...new Set(ARTICLES.map((a) => a.cat))];
const PAGES = CHAPTERS.flatMap((c) => ARTICLES.filter((a) => a.cat === c));
const KEY = 'jobtracker.guidesRead';

const loadRead = () => {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); }
};

export default function KnowledgeBase() {
  const [page, setPage] = useState(0);
  const [read, setRead] = useState(loadRead);
  const a = PAGES[page];
  const readCount = PAGES.filter((p) => read.has(p.title)).length;

  const go = (i) => setPage(Math.max(0, Math.min(PAGES.length - 1, i)));
  const next = () => {
    const marked = new Set(read).add(a.title);
    setRead(marked);
    try { localStorage.setItem(KEY, JSON.stringify([...marked])); } catch { /* private mode */ }
    go(page + 1);
  };

  return (
    <div className='book'>
      <nav className='book-left' aria-label='Contents'>
        <h3>Contents</h3>
        <Ring value={readCount} max={PAGES.length} />
        <p className='cap'>guides read</p>
        {CHAPTERS.map((c, ci) => (
          <div key={c}>
            <h4>Chapter {ci + 1}: {c}</h4>
            <ul>
              {ARTICLES.filter((x) => x.cat === c).map((x) => (
                <li key={x.title}>
                  <button className={x.title === a.title ? 'on' : ''} onClick={() => go(PAGES.indexOf(x))}>{x.title}{read.has(x.title) ? ' ✓' : ''}</button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <article className='book-right' key={a.title}>
        <span className='pill'>{a.cat}</span>
        <h2>{a.title}</h2>
        <ul>{a.body.map((line) => <li key={line}>{line}</li>)}</ul>
        <div className='book-nav'>
          <button className='btn' onClick={() => go(page - 1)} disabled={page === 0}>← Previous</button>
          <span className='muted'>Page {page + 1} of {PAGES.length}</span>
          <button className='btn primary' onClick={next} disabled={page === PAGES.length - 1}>Next page →</button>
        </div>
      </article>
    </div>
  );
}
