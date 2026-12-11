import { fmtDate, isLate, logoColor } from '../lib/helpers.js';

export function CompanyMark({ name, size = 'md' }) {
  return (
    <span className={`mark mark-${size}`} style={{ background: logoColor(name) }} aria-hidden="true">
      {name[0]?.toUpperCase()}
    </span>
  );
}

// One application as a small card, used on the dashboard and the pipeline.
// `next` ({ title, level }) shows what to do next. `advance` ({ label, run }) adds a move-forward button.
export default function JobCard({ job, onOpen, dragProps = {}, dragging = false, titleAs: Title = 'h4', interactive = true, next = null, advance = null }) {
  const chip =
    job.status === 'Offer' ? { text: 'Offer received', tone: 'green' }
    : job.status === 'Interview' && job.interviewDate ? { text: fmtDate(job.interviewDate), tone: 'blue' }
    : job.location ? { text: job.location, tone: '' }
    : null;
  const side =
    job.status === 'Interview' && job.interviewType ? job.interviewType
    : job.appliedDate ? fmtDate(job.appliedDate)
    : fmtDate((job.createdAt || '').slice(0, 10));

  return (
    <article
      className={`jcard${dragging ? ' dragging' : ''}`}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onOpen(job) : undefined}
      onKeyDown={interactive ? (e) => e.key === 'Enter' && onOpen(job) : undefined}
      {...dragProps}
    >
      <div className="jcard-co"><CompanyMark name={job.company} size="sm" /><span>{job.company}</span></div>
      <Title className="jcard-title">{job.position}</Title>
      <div className="jcard-meta">
        {chip ? <span className={`pill ${chip.tone}`}>{chip.text}</span> : <span />}
        {isLate(job) ? <span className="late-text">Follow up</span> : <span>{side}</span>}
      </div>
      {next && <div className={`jcard-next ${next.level}`}>{next.title}</div>}
      {advance && (
        <button
          type="button"
          className="jcard-adv"
          onClick={(e) => { e.stopPropagation(); advance.run(); }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {advance.label} →
        </button>
      )}
    </article>
  );
}
