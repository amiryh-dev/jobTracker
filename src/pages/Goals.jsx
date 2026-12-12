import { useState } from 'react';
import { useJobs } from '../context/JobsContext.jsx';
import { Ring } from '../components/Charts.jsx';
import Icon from '../components/Icon.jsx';
import { weekStart } from '../lib/helpers.js';
import { useWeeklyGoal } from '../lib/goal.js';
import { PACES, ROLES, buildPlan, planPercent } from '../lib/goalPlan.js';
import WeeklyGoals from './WeeklyGoals.jsx';

const KEY = 'jobtracker.plan';
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { return {}; }
};

// Pick a role and a pace, get a weekly plan. Applications count from the board, the rest are ticked by hand.
export default function Goals() {
  const { jobs } = useJobs();
  const [, setWeeklyGoal] = useWeeklyGoal();
  const [state, setState] = useState(load);
  const week = weekStart();
  const done = state.week === week ? state.done || {} : {};
  const pace = state.pace || 'steady';

  const update = (patch) => {
    const next = { ...state, week, done, ...patch };
    setState(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  };

  // Choosing a role or pace also sets the weekly application goal used in the sidebar.
  const choose = (patch) => {
    const next = update(patch);
    if (next.role) setWeeklyGoal(buildPlan(next.role, next.pace || 'steady').find((g) => g.id === 'apply').target);
  };
  const step = (id, d) => update({ done: { ...done, [id]: Math.max(0, (done[id] || 0) + d) } });

  const plan = state.role ? buildPlan(state.role, pace) : null;
  const sent = jobs.filter((j) => j.appliedDate && j.appliedDate >= week).length;
  const count = (g) => (g.auto ? sent : done[g.id] || 0);
  const counts = plan ? Object.fromEntries(plan.map((g) => [g.id, count(g)])) : {};
  const finished = plan ? plan.filter((g) => count(g) >= g.target).length : 0;

  return (
    <>
      <section className='panel'>
        <h3>Plan your job search week</h3>
        <p className='muted' style={{ marginTop: 4 }}>Choose the kind of role you want and how much time you have. We turn that into goals for the week.</p>
        <div className='plan-pick'>
          <div>
            <b>Your role</b>
            <div className='chips' role='group' aria-label='Role'>
              {ROLES.map((r) => <button key={r.key} className={`chip${state.role === r.key ? ' on' : ''}`} onClick={() => choose({ role: r.key })}>{r.label}</button>)}
            </div>
          </div>
          <div>
            <b>Your pace</b>
            <div className='chips' role='group' aria-label='Pace'>
              {PACES.map((p) => <button key={p.key} className={`chip${pace === p.key ? ' on' : ''}`} onClick={() => choose({ pace: p.key })}>{p.label} <small>{p.hint}</small></button>)}
            </div>
          </div>
        </div>
      </section>

      {plan ? (
        <section className='panel'>
          <div className='plan-head'>
            <div>
              <h3>This week's goals</h3>
              <p className='muted' style={{ marginTop: 4 }}>{planPercent(plan, counts)}% done. Your weekly application goal is now {plan[0].target}. Progress resets every Monday.</p>
            </div>
            <Ring value={finished} max={plan.length} />
          </div>
          <div className='plan-list'>
            {plan.map((g) => {
              const n = count(g);
              return (
                <div key={g.id} className={`plan-row${n >= g.target ? ' done' : ''}`}>
                  <div><b>{g.title}</b><small>{g.why}</small></div>
                  <div className='plan-step'>
                    {g.auto ? (
                      <span className='pill blue'>{n} of {g.target} {g.unit}, from your board</span>
                    ) : (
                      <>
                        <button className='icon-btn' aria-label={`Fewer ${g.unit}`} onClick={() => step(g.id, -1)} disabled={n <= 0}>-</button>
                        <span>{n} of {g.target} {g.unit}</span>
                        <button className='icon-btn' aria-label={`More ${g.unit}`} onClick={() => step(g.id, 1)}><Icon name='plus' /></button>
                      </>
                    )}
                  </div>
                  <div className='plan-bar'><i style={{ width: `${Math.min(100, (n / g.target) * 100)}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className='panel empty'>Pick a role above to see your plan.</section>
      )}

      <h3 className='section-title'>Progress and streak</h3>
      <WeeklyGoals />
    </>
  );
}
