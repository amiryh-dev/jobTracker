// Shape of the saved resume and cover letter, plus helpers shared by the builder, the parser and matching.

export const blankExperience = (kind = 'related') => ({ role: '', company: '', location: '', dates: '', bullets: '', kind });
export const blankEducation = () => ({
  degree: '', school: '', location: '', gpa: '', dates: '', note: '', projectTitle: '', projectBullets: '',
});
export const blankCert = () => ({ name: '', issuer: '', date: '' });
export const blankGroup = () => ({ label: '', items: '' });

export const blankResume = (name = '', email = '') => ({
  name, email, phone: '', location: '', links: '',
  title: '', focus: '', summary: '', highlights: '',
  skillGroups: [blankGroup()], skills: '',
  experience: [blankExperience()],
  education: [blankEducation()],
  certifications: [],
});

export const blankLetter = () => ({
  company: '', position: '', jobText: '',
  date: '', recipient: '', subject: '', salutation: 'Dear Hiring Manager,', body: '', closing: 'Sincerely,', signature: '',
});

export const RESUME_KEY = 'jobtracker.resume';
export const LETTER_KEY = 'jobtracker.coverletter';

export function loadJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
export function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

// Split on commas that are not inside brackets: "SQL (Oracle, MS), Python" gives two items.
export function splitItems(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of String(text || '')) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';' || ch === '|' || ch === '\u2022' || ch === '\u00b7') && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export const skillsFlat = (groups) =>
  (groups || []).flatMap((g) => splitItems(g.items)).join(', ');

export const lines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);

export const linkList = (text) =>
  String(text || '').split(/\s*(?:,|\|)\s*|\s{2,}|\n/).map((l) => l.trim()).filter(Boolean);

// Older saved resumes only had `skills` and plain experience rows. Upgrade them in place.
export function normalizeResume(saved, name = '', email = '') {
  const base = blankResume(name, email);
  if (!saved || typeof saved !== 'object') return base;
  const r = { ...base, ...saved };
  const strs = ['name', 'email', 'phone', 'location', 'links', 'title', 'focus', 'summary', 'highlights', 'skills'];
  for (const k of strs) if (typeof r[k] !== 'string') r[k] = base[k];

  let groups = Array.isArray(saved.skillGroups) ? saved.skillGroups : null;
  if (!groups || !groups.length) {
    groups = typeof saved.skills === 'string' && saved.skills.trim() ? [{ label: 'Skills', items: saved.skills }] : [blankGroup()];
  }
  r.skillGroups = groups.map((g) => ({ label: String(g?.label || ''), items: String(g?.items || '') }));

  const exp = Array.isArray(saved.experience) && saved.experience.length ? saved.experience : base.experience;
  r.experience = exp.map((e) => ({ ...blankExperience(), ...e, kind: ['related', 'additional', 'project'].includes(e?.kind) ? e.kind : 'related' }));
  const edu = Array.isArray(saved.education) && saved.education.length ? saved.education : base.education;
  r.education = edu.map((e) => ({ ...blankEducation(), ...e }));
  r.certifications = (Array.isArray(saved.certifications) ? saved.certifications : []).map((c) => ({ ...blankCert(), ...c }));
  r.skills = skillsFlat(r.skillGroups) || r.skills;
  return r;
}

// Keep the flat `skills` string in sync because job matching reads it.
export const withDerived = (r) => ({ ...r, skills: skillsFlat(r.skillGroups) });
