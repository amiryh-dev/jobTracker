// `key` is what the API stores; `label` is what people see.
export const STATUSES = [
  { key: 'Wishlist', label: 'Saved', color: 'var(--s-wish)' },
  { key: 'Applied', label: 'Applied', color: 'var(--s-applied)' },
  { key: 'Interview', label: 'Interview', color: 'var(--s-interview)' },
  { key: 'Offer', label: 'Offer', color: 'var(--s-offer)' },
  { key: 'Rejected', label: 'Rejected', color: 'var(--s-rejected)' },
];
export const INTERVIEW_TYPES = ['Phone screen', 'Technical', 'Behavioural', 'On-site'];

const statusOf = (status) => STATUSES.find((s) => s.key === status) || STATUSES[0];
export const colorOf = (status) => statusOf(status).color;
export const labelOf = (status) => statusOf(status).label;

const LOGO_COLORS = ['#5AC8FA', '#AF52DE', '#FFB800', '#34C759', '#FF9F0A', '#FF375F', '#5E5CE6', '#0A84FF'];
export const logoColor = (name = '') =>
  LOGO_COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % LOGO_COLORS.length];

// ----- dates (stored as "YYYY-MM-DD") -----
export const toISO = (d) => {
  const z = new Date(d);
  z.setMinutes(z.getMinutes() - z.getTimezoneOffset());
  return z.toISOString().slice(0, 10);
};
export const today = () => toISO(new Date());
export const daysFrom = (s) => Math.round((new Date(`${s}T00:00`) - new Date(`${today()}T00:00`)) / 864e5);
export const fmtDate = (s) =>
  s ? new Date(`${s}T00:00`).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '';

export const isOpen = (j) => !['Offer', 'Rejected'].includes(j.status);
export const needsFollowUp = (j) => j.followUpDate && isOpen(j) && daysFrom(j.followUpDate) <= 7;
export const isLate = (j) => j.followUpDate && isOpen(j) && daysFrom(j.followUpDate) <= 0;

// Monday of the current week, as YYYY-MM-DD
export const weekStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toISO(d);
};
export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
