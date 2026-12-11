import { CompanyCell } from './JobsTable.jsx';
import { labelOf } from '../lib/helpers.js';
import { FLOW, nextStatus, nextStep, stageIndex } from '../lib/workflow.js';

// Where an application is: finished steps are ticked, the current step is highlighted.
export function Stepper({ status }) {
  const at = stageIndex(status);
  if (at < 0) return <span className="flow-closed">Closed. Not moving forward.</span>;
  return (
    <ol className="flow-steps" aria-label="Application stage">
      {FLOW.map((s, i) => (
        <li key={s.key} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
          <i>{i < at ? '✓' : i + 1}</i>
          <span>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

// One application as a workflow row: company, stage, what to do next, and a button to move forward.
export default function ApplicationRow({ job, onOpen, onAdvance }) {
  const step = nextStep(job);
  const to = nextStatus(job.status);
  return (
    <div
      className="flow-row"
      tabIndex={0}
      onClick={() => onOpen(job)}
      onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && onOpen(job)}
    >
      <CompanyCell job={job} />
      <Stepper status={job.status} />
      <div className="flow-next">
        {step ? <><b className={step.level}>{step.title}</b><span>{step.detail}</span></> : <span className="muted">Closed</span>}
      </div>
      {to ? (
        <button type="button" className="btn" onClick={(e) => { e.stopPropagation(); onAdvance(job); }}>
          Move to {labelOf(to)}
        </button>
      ) : <span />}
    </div>
  );
}
