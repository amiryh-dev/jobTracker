import { Link } from 'react-router-dom';
import { useJobs } from '../context/JobsContext.jsx';
import { FLOW, buildTodos } from '../lib/workflow.js';

// Top of the tracker: the four stages with how many jobs are in each, and the single most important next step.
export default function FlowStrip({ onStage }) {
  const { jobs, setEditing } = useJobs();
  const top = buildTodos(jobs)[0];
  const closed = jobs.filter((j) => j.status === 'Rejected').length;

  return (
    <section className="flowstrip" aria-label="Job search workflow">
      <ol className="fs-steps">
        {FLOW.map((s) => {
          const n = jobs.filter((j) => j.status === s.key).length;
          return (
            <li key={s.key}>
              <button type="button" className={`fs-step${n ? ' active' : ''}`} onClick={() => onStage(s.key)}>
                <small>{s.label}</small>
                <b>{n}</b>
                <span>{s.hint}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {closed > 0 && (
        <button type="button" className="fs-closed" onClick={() => onStage('Rejected')}>{closed} closed (rejected)</button>
      )}
      {top ? (
        <div className={`nextup ${top.level}${top.kind === 'interview' ? ' hot' : ''}`}>
          <div>
            <small>Next up</small>
            <h3>{top.title} · {top.job.company}</h3>
            <p>{top.detail}</p>
          </div>
          <button type="button" className="btn primary" onClick={() => setEditing(top.job)}>Open</button>
        </div>
      ) : (
        <div className="nextup">
          <div>
            <small>Next up</small>
            <h3>You are all caught up</h3>
            <p>Nothing is due. Find new roles to keep your search moving.</p>
          </div>
          <Link className="btn primary" to="/job-search">Find jobs</Link>
        </div>
      )}
    </section>
  );
}
