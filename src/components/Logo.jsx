// Team Next Step logo: three rising steps with an arrow.
// The two small steps follow the text color, so the mark works in light and dark mode.
export default function Logo({ size = 32, title }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 200 200" role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true} aria-label={title}>
      <rect x="20" y="124" width="48" height="56" rx="10" fill="currentColor" fillOpacity="0.3" />
      <rect x="76" y="88" width="48" height="92" rx="10" fill="currentColor" fillOpacity="0.6" />
      <rect x="132" y="48" width="48" height="132" rx="10" fill="var(--team)" />
      <path d="M30 100 L74 62 L104 62 L148 22 M124 20 L150 20 L150 46" fill="none" stroke="var(--team)"
        strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The full lockup used in navigation: logo, site name and team name.
export function Brand({ compact = false }) {
  return (
    <>
      <Logo size={compact ? 26 : 32} title="Team Next Step logo" />
      <span className="brand-text">
        Job Tracker
        {!compact && <small>by Team Next Step</small>}
      </span>
    </>
  );
}
