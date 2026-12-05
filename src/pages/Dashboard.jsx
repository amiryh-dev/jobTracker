import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJobs } from '../context/JobsContext.jsx';
import JobCard from '../components/JobCard.jsx';
import JobsTable from '../components/JobsTable.jsx';
import { STATUSES, daysFrom, fmtDate, needsFollowUp, toISO, weekStart } from '../lib/helpers.js';
import Icon from '../components/Icon.jsx';

const BOARD_COLUMNS = STATUSES.filter((s) => s.key !== 'Rejected');

function Stat({ label, value, icon, tone, tint = '', note, noteTone = '' }) {
  return (
    <section className={`stat glass ${tint}`}>
      <div className="label">{label}</div>
      <span className={`tile ${tone}`}><Icon name={icon} fill /></span>
      <div className="num">{value}</div>
      {note && <span className={`pill ${noteTone}`}>{note}</span>}
    </section>
  );
}

function WeekBars({ jobs }) {
  const weeks = [];
  for (let w = 3; w >= 0; w--) {
    const end = new Date();
    end.setDate(end.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    const a = toISO(start);
    const b = toISO(end);
    weeks.push({ label: fmtDate(a), n: jobs.filter((j) => j.appliedDate && j.appliedDate >= a && j.appliedDate <= b).length });
  }
  const top = Math.max(1, ...weeks.map((w) => w.n));
  return (
    <div className="bars" role="img" aria-label={`Applications per week: ${weeks.map((w) => `${w.label} ${w.n}`).join(', ')}`}>
      {weeks.map((w, i) => (
        <div key={w.label} className={`b${i === weeks.length - 1 ? ' now' : ''}`} title={`${w.n} applied`}>
          <i style={{ height: `${Math.max(8, (w.n / top) * 100)}%`, animationDelay: `${i * 80}ms` }} />
          <span>{w.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { jobs, setEditing } = useJobs();
  const [view, setView] = useState('board');

  if (!jobs.length) {
    return (
      <div className="panel welcome">
        <h2>Add your first application</h2>
        <p className="muted">Save a job you applied to, or one you plan to apply to. Your board, interviews and weekly progress show up here.</p>
        <button className="btn primary" onClick={() => setEditing({})}><Icon name="plus" />Add job</button>
      </div>
    );
  }

  const count = (k) => jobs.filter((j) => j.status === k).length;
  const sent = jobs.filter((j) => j.status !== 'Wishlist');
  const sentThisWeek = jobs.filter((j) => j.appliedDate && j.appliedDate >= weekStart()).length;
  const replied = count('Interview') + count('Offer') + count('Rejected');
  const rate = sent.length ? ((replied / sent.length) * 100).toFixed(1) : '0.0';

  const upcoming = jobs
    .filter((j) => j.interviewDate && daysFrom(j.interviewDate) >= 0)
    .sort((a, b) => a.interviewDate.localeCompare(b.interviewDate));
  const next = upcoming[0];
  const nextDay = next && new Date(`${next.interviewDate}T00:00`).toLocaleDateString('en-CA', { weekday: 'short' });

  const latestOffer = jobs.filter((j) => j.status === 'Offer').sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];

  const followUp = jobs.filter(needsFollowUp).sort((a, b) => a.followUpDate.localeCompare(b.followUpDate))[0];
  const sinceApplied = followUp?.appliedDate ? -daysFrom(followUp.appliedDate) : null;

  const recent = [...jobs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  return (
    <>
      <div className="stats">
        <Stat label="Applied" value={sent.length} icon="paper-plane-tilt" tone="blue" tint="tint-blue"
          note={sentThisWeek ? `+${sentThisWeek} this week` : 'None this week yet'} noteTone={sentThisWeek ? 'green' : ''} />
        <Stat label="Response rate" value={`${rate}%`} icon="chat-centered-text" tone="purple"
          note={`${replied} of ${sent.length} replied`} />
        <Stat label="Interviews" value={upcoming.length} icon="calendar-blank" tone="orange"
          note={next ? `Next on ${nextDay}` : 'None booked'} />
        <Stat label="Offers" value={count('Offer')} icon="check-circle" tone="green" tint="tint-purple"
          note={latestOffer ? latestOffer.company : 'Keep going'} noteTone={latestOffer ? 'green' : ''} />
      </div>

      <div className="dash">
        <section className="panel">
          <div className="panel-head">
            <h3>Applications</h3>
            <div className="seg" role="tablist" aria-label="View">
              <button role="tab" aria-selected={view === 'board'} className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>Board</button>
              <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>List</button>
            </div>
          </div>

          {view === 'board' ? (
            <div className="kanban">
              {BOARD_COLUMNS.map((s) => {
                const items = jobs.filter((j) => j.status === s.key);
                return (
                  <div key={s.key} className="kcol">
                    <div className="kcol-head"><i style={{ background: s.color }} />{s.label}<span>{items.length}</span></div>
                    {items.slice(0, 3).map((j) => <JobCard key={j.id} job={j} onOpen={setEditing} />)}
                    {items.length > 3 && <Link className="link" to="/board" style={{ display: 'block', padding: '4px 8px' }}>{items.length - 3} more on the board</Link>}
                    {s.key === 'Wishlist' && (
                      <button className="add-card" onClick={() => setEditing({ status: 'Wishlist' })}><Icon name="plus" />Add job</button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <JobsTable rows={recent.slice(0, 8)} compact />
              <Link className="link" to="/applications" style={{ display: 'inline-block', marginTop: 16 }}>See all {jobs.length} applications</Link>
            </>
          )}
        </section>

        <div className="dash-side">
          <section className="panel">
            <div className="panel-head" style={{ marginBottom: 12 }}>
              <h3>Upcoming</h3>
              <Link className="link" to="/interviews">See all</Link>
            </div>
            {upcoming.length ? upcoming.slice(0, 3).map((j) => {
              const d = new Date(`${j.interviewDate}T00:00`);
              return (
                <div key={j.id} className="up" tabIndex={0} onClick={() => setEditing(j)} onKeyDown={(e) => e.key === 'Enter' && setEditing(j)}>
                  <div className="day">
                    <small>{d.toLocaleDateString('en-CA', { weekday: 'short' })}</small>
                    <b>{d.getDate()}</b>
                  </div>
                  <div className="who">
                    <b>{j.company}</b>
                    <span>{[j.interviewType, j.position].filter(Boolean).join(' · ')}</span>
                  </div>
                  <Icon name="caret-right" />
                </div>
              );
            }) : <p className="empty">No interviews booked. Add an interview date to an application to see it here.</p>}
          </section>

          <section className="panel">
            <div className="panel-head" style={{ marginBottom: 0 }}>
              <h3>This month</h3>
              <span className="caption-4 muted">Applications per week</span>
            </div>
            <WeekBars jobs={jobs} />
          </section>

          {followUp ? (
            <section className="nudge">
              <h3>Follow up with {followUp.company}</h3>
              <p>
                {sinceApplied !== null && sinceApplied > 0
                  ? `It has been ${sinceApplied} days since you applied. A short note to the recruiter can help.`
                  : `Your follow up date is ${fmtDate(followUp.followUpDate)}. A short note to the recruiter can help.`}
              </p>
              <button className="btn" onClick={() => setEditing(followUp)}>Open application</button>
            </section>
          ) : (
            <section className="nudge calm">
              <h3>No follow ups due</h3>
              <p>Set a follow up date on an application and it will show up here a week ahead.</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
