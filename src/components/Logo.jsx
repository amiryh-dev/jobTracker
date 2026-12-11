import birdLogo from './logo-bird.png'

export default function Logo({ size = 32, title }) {
  return (
    <img
      src={birdLogo}
      alt={title || 'Next Step logo'}
      className="logo-mark"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      style={{ display: 'block' }}
    />
  )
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
  )
}