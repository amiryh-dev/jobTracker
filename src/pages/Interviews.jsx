import { Link } from 'react-router-dom';
import { useJobs } from '../context/JobsContext.jsx';
import { CompanyCell } from '../components/JobsTable.jsx';
import { daysFrom, fmtDate } from '../lib/helpers.js';
import { buildTodos, prepTip } from '../lib/workflow.js';
import { useJobActions } from '../lib/useJobActions.js';

const GROUPS = [
  { rank: 0, title: 'Interviews coming up', note: 'Your most important next steps.' },
  { rank: 1, title: 'Do now', note: 'Overdue or due very soon.' },
  { rank: 2, title: 'This week', note: '' },
  { rank: 3, title: 'Later', note: '' },
];

function Todo({ t, onOpen, advance, followedUp }) {
  return (
    <div className={`todo ${t.level}${t.kind === 'interview' ? ' hot' : ''}`}>
      <CompanyCell job={t.job} />
      <div className="todo-main">
        <b>{t.title}</b>
        <span>{t.detail}</span>
        {t.kind === 'interview' && <em>{prepTip(t.job.interviewType)}</em>}
      </div>
      <div className="todo-actions">
        {t.kind === 'apply' && <button type="button" className="btn primary" onClick={() => advance(t.job)}>Mark applied</button>}
        {t.kind === 'followup' && <button type="button" className="btn" onClick={() => followedUp(t.job)}>Followed up</button>}
        <button type="button" className="btn" onClick={() => onOpen(t.job)}>Open</button>
      </div>
    </div>
  );
}

// The next steps page: a to-do list built from your applications, with upcoming interviews at the top.
export default function Interviews() {
  const { jobs, matchesSearch, setEditing } = useJobs();
  const { advance, followedUp } = useJobActions();
  const todos = buildTodos(jobs).filter((t) => matchesSearch(t.job));
  const past = jobs
    .filter((j) => j.interviewDate && daysFrom(j.interviewDate) < 0 && matchesSearch(j))
    .sort((a, b) => b.interviewDate.localeCompare(a.interviewDate));

  if (!todos.length && !past.length) {
    return (
      <div className="panel empty">
        Nothing to do right now. <Link to="/job-search">Find jobs</Link> or add an application to get your next steps.
      </div>
    );
  }

  return (
    <>
      {GROUPS.map((g) => {
        const items = todos.filter((t) => t.rank === g.rank);
        if (!items.length) return null;
        return (
          <div className="panel" key={g.rank}>
            <h3>{g.title} <span className="chip-n">{items.length}</span></h3>
            {g.note && <p className="muted" style={{ margin: '0 0 8px' }}>{g.note}</p>}
            {items.map((t) => <Todo key={t.id} t={t} onOpen={setEditing} advance={advance} followedUp={followedUp} />)}
          </div>
        );
      })}
      {past.length > 0 && (
        <div className="panel">
          <h3>Past interviews</h3>
          {past.map((j) => (
            <div className="iv" key={j.id} tabIndex={0} onClick={() => setEditing(j)} onKeyDown={(e) => e.key === 'Enter' && setEditing(j)}>
              <div className="date"><b>{fmtDate(j.interviewDate)}</b><span>{-daysFrom(j.interviewDate)} days ago</span></div>
              <CompanyCell job={j} />
              {j.interviewType ? <span className="type">{j.interviewType}</span> : <span />}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
