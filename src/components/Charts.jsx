// Small dependency free charts (plain HTML/CSS/SVG) used on the Dashboard.

export function HBars({ rows, unit = '', max }) {
  const top = max || Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className='hbars'>
      {rows.map((r) => (
        <li key={r.label}>
          <span className='hb-label'>{r.label}</span>
          <span className='hb-track'><i style={{ width: `${Math.min(100, (r.value / top) * 100)}%`, background: r.color }} /></span>
          <b className='hb-val'>{r.value}{unit}</b>
        </li>
      ))}
    </ul>
  );
}

export function Columns({ rows, label }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className='vcols' role='img' aria-label={`${label}: ${rows.map((r) => `${r.label} ${r.value}`).join(', ')}`}>
      {rows.map((r, i) => (
        <div key={r.label} className={`vc${r.highlight ? ' now' : ''}`} title={`${r.label}: ${r.value}`}>
          <b>{r.value}</b>
          <span className='vc-bar'><i style={{ height: `${Math.max(4, (r.value / top) * 100)}%`, animationDelay: `${i * 60}ms` }} /></span>
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Ring({ value, max }) {
  const C = 2 * Math.PI * 40;
  const done = Math.min(1, max ? value / max : 0);
  return (
    <svg className='ring' viewBox='0 0 100 100' role='img' aria-label={`${value} of ${max}`}>
      <circle cx='50' cy='50' r='40' fill='none' stroke='var(--soft)' strokeWidth='10' />
      <circle cx='50' cy='50' r='40' fill='none' stroke='var(--blue)' strokeWidth='10' strokeLinecap='round'
        strokeDasharray={C} strokeDashoffset={C * (1 - done)} transform='rotate(-90 50 50)' />
      <text x='50' y='57' textAnchor='middle' fontSize='22' fontWeight='600' fill='var(--text)'>{value}/{max}</text>
    </svg>
  );
}
