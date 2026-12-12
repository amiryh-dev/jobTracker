import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Columns, Ring } from '../components/Charts.jsx';
import { nextMilestone, weeklyJoins } from '../lib/referrals.js';

// Running total of friends, drawn as a simple SVG line with a soft area under it.
function TotalLine({ rows }) {
  const W = 320;
  const H = 120;
  const P = 12;
  const top = Math.max(1, ...rows.map((r) => r.total));
  const x = (i) => P + (i * (W - 2 * P)) / (rows.length - 1);
  const y = (v) => H - P - (v / top) * (H - 2 * P);
  const pts = rows.map((r, i) => `${x(i)},${y(r.total)}`).join(' ');
  return (
    <>
      <svg className='line-chart' viewBox={`0 0 ${W} ${H}`} role='img' aria-label={`Friends joined, running total: ${rows.map((r) => `${r.label} ${r.total}`).join(', ')}`}>
        <polygon className='area' points={`${x(0)},${H - P} ${pts} ${x(rows.length - 1)},${H - P}`} />
        <polyline className='line' fill='none' points={pts} />
        {rows.map((r, i) => <circle key={r.label} className='dot' cx={x(i)} cy={y(r.total)} r='3.5' />)}
      </svg>
      <div className='line-axis'><span>{rows[0].label}</span><span>{rows[rows.length - 1].label}</span></div>
    </>
  );
}

export default function ReferFriend() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api('/referrals').then(setInfo).catch((e) => setError(e.message));
  }, []);

  const link = info ? `${window.location.origin}/signup?ref=${info.code}` : '';
  const mail = `mailto:?subject=${encodeURIComponent('Try Job Tracker')}&body=${encodeURIComponent(`I use Job Tracker to keep my job search organised. Sign up here: ${link}`)}`;
  const joined = info?.joined || [];
  const rows = weeklyJoins(joined);
  const next = info ? nextMilestone(info.count) : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy did not work. Select the link and copy it by hand.');
    }
  };

  return (
    <>
      <section className='panel refer'>
        <h3>Invite friends to Job Tracker</h3>
        <p className='muted' style={{ margin: '4px 0 16px' }}>Share your personal link. When a friend signs up with it, they show up in the graphs below.</p>

        {error && <div className='err' role='alert'>{error}</div>}
        {!info && !error && <p className='empty'>Getting your link…</p>}

        {info && (
          <>
            <div className='refer-row'>
              <input readOnly value={link} aria-label='Your invite link' onFocus={(e) => e.target.select()} />
              <button className='btn primary' onClick={copy}><Icon name={copied ? 'check' : 'gift'} />{copied ? 'Copied' : 'Copy link'}</button>
              <a className='btn' href={mail}><Icon name='paper-plane-tilt' />Email it</a>
            </div>
            <div className='refer-stat'>
              <b>{info.count}</b>
              <span>{info.count === 1 ? 'friend has' : 'friends have'} joined with your link</span>
            </div>
          </>
        )}
      </section>

      {info && (
        <div className='refer-grid'>
          <section className='panel chart'>
            <h3>Friends over time</h3>
            <p className='cap'>Total friends who joined, last 8 weeks</p>
            <TotalLine rows={rows} />
          </section>
          <section className='panel chart'>
            <h3>New each week</h3>
            <p className='cap'>Friends who joined per week</p>
            <Columns rows={rows} label='Friends joined per week' />
          </section>
          <section className='panel chart ring-panel'>
            <h3>Next milestone</h3>
            <p className='cap'>{next ? `${next - info.count} more to reach ${next} friends` : 'You reached every milestone. Thank you!'}</p>
            <Ring value={info.count} max={next || info.count || 1} />
          </section>
          <section className='panel chart'>
            <h3>Recent friends</h3>
            {joined.length === 0 && <p className='empty'>No one has joined yet. Share your link to get started.</p>}
            <ul className='friend-list'>
              {[...joined].reverse().slice(0, 6).map((f, i) => (
                <li key={`${f.at}-${i}`}><b>{f.name}</b><span className='muted'>{new Date(f.at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })}</span></li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
