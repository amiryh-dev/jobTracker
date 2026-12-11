import { useState } from 'react';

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

const CATS = ['All', ...new Set(ARTICLES.map((a) => a.cat))];

export default function KnowledgeBase() {
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const shown = ARTICLES.filter((a) => (cat === 'All' || a.cat === cat) && (!term || `${a.title} ${a.body.join(' ')}`.toLowerCase().includes(term)));

  return (
    <>
      <div className='kb-tools'>
        <div className='chips' role='group' aria-label='Topics'>
          {CATS.map((c) => <button key={c} className={`chip${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <input className='kb-search' value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search guides' aria-label='Search guides' />
      </div>
      <div className='kb-list'>
        {shown.map((a) => (
          <details key={a.title} className='kb-item'>
            <summary><span>{a.title}</span><span className='pill'>{a.cat}</span></summary>
            <ul className='kb-body'>{a.body.map((line) => <li key={line}>{line}</li>)}</ul>
          </details>
        ))}
        {!shown.length && <p className='empty'>No guides match your search.</p>}
      </div>
    </>
  );
}
