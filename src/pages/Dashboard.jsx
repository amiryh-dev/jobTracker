import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useJobs } from '../context/JobsContext.jsx';
import JobCard from '../components/JobCard.jsx';
import JobsTable from '../components/JobsTable.jsx';
import { Columns, HBars, Ring } from '../components/Charts.jsx';
import { matchPercent } from '../lib/matching.js';
import { STATUSES, daysFrom, fmtDate, needsFollowUp, toISO, weekStart } from '../lib/helpers.js';
import { useWeeklyGoal } from '../lib/goal.js';
import Icon from '../components/Icon.jsx';

const BOARD_COLUMNS = STATUSES.filter((s) => s.key !== 'Rejected');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const loadResume = () => {
  try { return JSON.parse(localStorage.getItem('jobtracker.resume')); } catch { return null; }
};

function Stat({ label, value, icon, tone, tint = '', note, noteTone = '' }) {
  return (
    <section className={`stat glass ${tint}`}>
      <div className='label'>{label}</div>
      <span className={`tile ${tone}`}><Icon name={icon} fill /></span>
      <div className='num'>{value}</div>
      {note && <span className={`pill ${noteTone}`}>{note}</span>}
    </section>
  );
}

function weeklyCounts(jobs, n = 8) {
  const rows = [];
  for (let w = n - 1; w >= 0; w--) {
    const end = new Date();
    end.setDate(end.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    const a = toISO(start);
    const b = toISO(end);
    rows.push({ label: fmtDate(b), value: jobs.filter((j) => j.appliedDate && j.appliedDate >= a && j.appliedDate <= b).length, highlight: w === 0 });
  }
  return rows;
}

function salaryBins(jobs) {
  const vals = jobs.map((j) => Number(j.salary)).filter((n) => n > 0).sort((a, b) => a - b);
  if (!vals.length) return null;
  const step = 20000;
  const lo = Math.floor(vals[0] / step) * step;
  const n = Math.min(8, Math.floor((vals[vals.length - 1] - lo) / step) + 1);
  const rows = Array.from({ length: n }, (_, i) => ({ label: `${(lo + i * step) / 1000}k`, value: 0 }));
  vals.forEach((v) => { rows[Math.min(n - 1, Math.floor((v - lo) / step))].value += 1; });
  const mid = Math.floor(vals.length / 2);
  const median = vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
  return { rows, median, count: vals.length };
}

const matchTone = (m) => (m >= 60 ? 'green' : m >= 30 ? 'blue' : 'orange');

export default function Dashboard() {
  const { jobs, setEditing } = useJobs();
  const [view, setView] = useState('board');
  const [weeklyGoal] = useWeeklyGoal();

  const resume = loadResume();
  const matches = resume
    ? jobs.map((j) => ({ job: j, m: matchPercent(resume, j) })).filter((x) => x.m !== null).sort((a, b) => b.m - a.m).slice(0, 3)
    : [];

  if (!jobs.length) {
    return (
      <div className='panel welcome'>
        <h2>Add your first application</h2>
        <p className='muted'>Save a job you applied to, or one you plan to apply to. Your board, interviews and weekly progress show up here.</p>
        <button className='btn primary' onClick={() => setEditing({})}><Icon name='plus' />Add job</button>
      </div>
    );
  }

  const count = (k) => jobs.filter((j) => j.status === k).length;
  const sent = jobs.filter((j) => j.status !== 'Wishlist');
  const sentThisWeek = jobs.filter((j) => j.appliedDate && j.appliedDate >= weekStart()).length;
  const replied = count('Interview') + count('Offer') + count('Rejected');
  const rate = sent.length ? ((replied / sent.length) * 100).toFixed(1) : '0.0';
  const interviewed = count('Interview') + count('Offer');

  const upcoming = jobs
    .filter((j) => j.interviewDate && daysFrom(j.interviewDate) >= 0)
    .sort((a, b) => a.interviewDate.localeCompare(b.interviewDate));
  const next = upcoming[0];
  const nextDay = next && new Date(`${next.interviewDate}T00:00`).toLocaleDateString('en-CA', { weekday: 'short' });
  const latestOffer = jobs.filter((j) => j.status === 'Offer').sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
  const followUp = jobs.filter(needsFollowUp).sort((a, b) => a.followUpDate.localeCompare(b.followUpDate))[0];
  const sinceApplied = followUp?.appliedDate ? -daysFrom(followUp.appliedDate) : null;
  const recent = [...jobs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const statusRows = STATUSES.map((s) => ({ label: s.label, value: count(s.key), color: s.color }));
  const weekRows = weeklyCounts(jobs);
  const dayCounts = DAYS.map(() => 0);
  jobs.forEach((j) => { if (j.appliedDate) dayCounts[(new Date(`${j.appliedDate}T00:00`).getDay() + 6) % 7] += 1; });
  const dayRows = DAYS.map((d, i) => ({ label: d, value: dayCounts[i] }));
  const peak = Math.max(...dayCounts);
  const bestDay = peak > 0 ? DAYS[dayCounts.indexOf(peak)] : null;
  const salary = salaryBins(jobs);
  const funnel = [
    { label: 'Applied to interview', value: pct(interviewed, sent.length) },
    { label: 'Interview to offer', value: pct(count('Offer'), interviewed) },
    { label: 'Reply rate', value: Math.round(Number(rate)) },
  ];
  const ageRows = [['0 to 7 days', 0, 7], ['8 to 14 days', 8, 14], ['15 to 30 days', 15, 30], ['31+ days', 31, Infinity]].map(([label, a, b]) => ({
    label,
    value: jobs.filter((j) => {
      if (j.status !== 'Applied' || !j.appliedDate) return false;
      const d = Math.max(0, -daysFrom(j.appliedDate));
      return d >= a && d <= b;
    }).length,
  }));
  const locMap = {};
  jobs.forEach((j) => { const l = (j.location || '').trim(); if (l) locMap[l] = (locMap[l] || 0) + 1; });
  const locRows = Object.entries(locMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));

  return (
    <>
      <div className='stats'>
        <Stat label='Applied' value={sent.length} icon='paper-plane-tilt' tone='blue' tint='tint-blue'
          note={sentThisWeek ? `+${sentThisWeek} this week` : 'None this week yet'} noteTone={sentThisWeek ? 'green' : ''} />
        <Stat label='Response rate' value={`${rate}%`} icon='chat-centered-text' tone='purple'
          note={`${replied} of ${sent.length} replied`} />
        <Stat label='Interviews' value={upcoming.length} icon='calendar-blank' tone='orange'
          note={next ? `Next on ${nextDay}` : 'None booked'} />
        <Stat label='Offers' value={count('Offer')} icon='check-circle' tone='green' tint='tint-purple'
          note={latestOffer ? latestOffer.company : 'Keep going'} noteTone={latestOffer ? 'green' : ''} />
      </div>

      <div className='charts'>
        <section className='panel chart'>
          <h3>Pipeline</h3>
          <p className='cap'>Applications by status</p>
          <HBars rows={statusRows} />
        </section>

        <section className='panel chart'>
          <h3>Applications per week</h3>
          <p className='cap'>Last 8 weeks, goal is {weeklyGoal} a week</p>
          <Columns rows={weekRows} label='Applications per week' />
        </section>

        <section className='panel chart ring-panel'>
          <h3>Weekly goal</h3>
          <p className='cap'>{sentThisWeek >= weeklyGoal ? 'Goal reached this week' : `${weeklyGoal - sentThisWeek} more to hit your goal`}</p>
          <Ring value={Math.min(sentThisWeek, weeklyGoal)} max={weeklyGoal} />
        </section>

        <section className='panel chart'>
          <h3>Conversion</h3>
          <p className='cap'>How far your applications get</p>
          <HBars rows={funnel} unit='%' max={100} />
        </section>

        <section className='panel chart'>
          <h3>Salary range</h3>
          {salary ? (
            <>
              <p className='cap'>Median ${Math.round(salary.median / 1000)}k CAD across {salary.count} listings (histogram, $20k bins)</p>
              <Columns rows={salary.rows} label='Salary histogram' />
            </>
          ) : <p className='cap'>Add a salary to your applications to see the spread of what you are targeting.</p>}
        </section>

        <section className='panel chart'>
          <h3>Best day to apply</h3>
          <p className='cap'>{bestDay ? `Most of your applications go out on ${bestDay}` : 'Applications by weekday'}</p>
          <Columns rows={dayRows} label='Applications by weekday' />
        </section>

        <section className='panel chart'>
          <h3>Waiting for a reply</h3>
          <p className='cap'>Applied jobs by days since you applied</p>
          <HBars rows={ageRows} />
        </section>

        <section className='panel chart'>
          <h3>Top locations</h3>
          {locRows.length ? <HBars rows={locRows} /> : <p className='cap'>Add a location to your applications to see where you are applying.</p>}
        </section>
      </div>

      <div className='dash'>
        <section className='panel'>
          <div className='panel-head'>
            <h3>Applications</h3>
            <div className='seg' role='tablist' aria-label='View'>
              <button role='tab' aria-selected={view === 'board'} className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>Board</button>
              <button role='tab' aria-selected={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>List</button>
            </div>
          </div>

          {view === 'board' ? (
            <div className='kanban'>
              {BOARD_COLUMNS.map((s) => {
                const items = jobs.filter((j) => j.status === s.key);
                return (
                  <div key={s.key} className='kcol'>
                    <div className='kcol-head'><i style={{ background: s.color }} />{s.label}<span>{items.length}</span></div>
                    {items.slice(0, 3).map((j) => <JobCard key={j.id} job={j} onOpen={setEditing} />)}
                    {items.length > 3 && <Link className='link' to='/board' style={{ display: 'block', padding: '4px 8px' }}>{items.length - 3} more on the board</Link>}
                    {s.key === 'Wishlist' && (
                      <button className='add-card' onClick={() => setEditing({ status: 'Wishlist' })}><Icon name='plus' />Add job</button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <JobsTable rows={recent.slice(0, 8)} compact />
              <Link className='link' to='/applications' style={{ display: 'inline-block', marginTop: 16 }}>See all {jobs.length} applications</Link>
            </>
          )}
        </section>

        <div className='dash-side'>
          {matches.length > 0 && (
            <section className='panel'>
              <div className='panel-head' style={{ marginBottom: 12 }}>
                <h3>Best matches</h3>
                <Link className='link' to='/job-search'>Search more</Link>
              </div>
              <p className='cap' style={{ marginTop: -8 }}>Saved jobs closest to your resume</p>
              {matches.map(({ job, m }) => (
                <div key={job.id} className='up' tabIndex={0} onClick={() => setEditing(job)} onKeyDown={(e) => e.key === 'Enter' && setEditing(job)}>
                  <div className='who'>
                    <b>{job.company}</b>
                    <span>{job.position}</span>
                  </div>
                  <span className={`pill ${matchTone(m)}`}>{m}%</span>
                </div>
              ))}
            </section>
          )}

          <section className='panel'>
            <div className='panel-head' style={{ marginBottom: 12 }}>
              <h3>Upcoming</h3>
              <Link className='link' to='/tracker?tab=interviews'>See all</Link>
            </div>
            {upcoming.length ? upcoming.slice(0, 3).map((j) => {
              const d = new Date(`${j.interviewDate}T00:00`);
              return (
                <div key={j.id} className='up' tabIndex={0} onClick={() => setEditing(j)} onKeyDown={(e) => e.key === 'Enter' && setEditing(j)}>
                  <div className='day'>
                    <small>{d.toLocaleDateString('en-CA', { weekday: 'short' })}</small>
                    <b>{d.getDate()}</b>
                  </div>
                  <div className='who'>
                    <b>{j.company}</b>
                    <span>{[j.interviewType, j.position].filter(Boolean).join(' · ')}</span>
                  </div>
                  <Icon name='caret-right' />
                </div>
              );
            }) : <p className='empty'>No interviews booked. Add an interview date to an application to see it here.</p>}
          </section>

          {followUp ? (
            <section className='nudge'>
              <h3>Follow up with {followUp.company}</h3>
              <p>
                {sinceApplied !== null && sinceApplied > 0
                  ? `It has been ${sinceApplied} days since you applied. A short note to the recruiter can help.`
                  : `Your follow up date is ${fmtDate(followUp.followUpDate)}. A short note to the recruiter can help.`}
              </p>
              <button className='btn' onClick={() => setEditing(followUp)}>Open application</button>
            </section>
          ) : (
            <section className='nudge calm'>
              <h3>No follow ups due</h3>
              <p>Set a follow up date on an application and it will show up here a week ahead.</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
