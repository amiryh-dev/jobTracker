import { useJobs } from '../context/JobsContext.jsx';
import { Columns, Ring } from '../components/Charts.jsx';
import { fmtDate, toISO } from '../lib/helpers.js';
import { useWeeklyGoal } from '../lib/goal.js';
import Icon from '../components/Icon.jsx';

const PRESETS = [3, 5, 6, 10, 15];

const mondayOf = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

export default function WeeklyGoals() {
  const { jobs } = useJobs();
  const [goal, setGoal] = useWeeklyGoal();

  const thisMon = mondayOf(new Date());
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(thisMon);
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const a = toISO(start);
    const b = toISO(end);
    weeks.push({
      label: fmtDate(a),
      value: jobs.filter((j) => j.appliedDate && j.appliedDate >= a && j.appliedDate <= b).length,
      highlight: i === 0,
    });
  }

  const current = weeks[7].value;
  let streak = 0;
  for (let i = current >= goal ? 7 : 6; i >= 0 && weeks[i].value >= goal; i--) streak += 1;
  const weeksHit = weeks.filter((w) => w.value >= goal).length;
  const best = Math.max(...weeks.map((w) => w.value));
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  const remaining = Math.max(0, goal - current);
  const perDay = remaining ? Math.ceil(remaining / daysLeft) : 0;

  return (
    <>
      <div className='goal-grid'>
        <section className='panel chart ring-panel'>
          <h3>This week</h3>
          <p className='cap'>
            {remaining === 0
              ? 'Goal reached. Nice work.'
              : `${remaining} more to go, about ${perDay} a day for the next ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`}
          </p>
          <Ring value={Math.min(current, goal)} max={goal} />
        </section>

        <section className='panel chart'>
          <h3>Your weekly goal</h3>
          <p className='cap'>How many applications do you want to send each week?</p>
          <div className='stepper'>
            <button className='icon-btn' onClick={() => setGoal(goal - 1)} disabled={goal <= 1} aria-label='Lower goal'>-</button>
            <b>{goal}</b>
            <button className='icon-btn' onClick={() => setGoal(goal + 1)} disabled={goal >= 100} aria-label='Raise goal'><Icon name='plus' /></button>
          </div>
          <div className='chips presets' role='group' aria-label='Goal presets'>
            {PRESETS.map((n) => (
              <button key={n} className={`chip${goal === n ? ' on' : ''}`} onClick={() => setGoal(n)}>{n}</button>
            ))}
          </div>
        </section>

        <section className='panel chart'>
          <h3>Streak</h3>
          <p className='cap'>Weeks in a row you hit your goal</p>
          <div className='big-num'>{streak}</div>
          <div className='pill-row'>
            <span className='pill green'>{weeksHit} of 8 weeks hit</span>
            <span className='pill blue'>Best week: {best}</span>
          </div>
        </section>
      </div>

      <section className='panel chart'>
        <h3>Last 8 weeks</h3>
        <p className='cap'>Applications sent per week, goal is {goal}</p>
        <Columns rows={weeks} label='Applications per week' />
      </section>
    </>
  );
}
