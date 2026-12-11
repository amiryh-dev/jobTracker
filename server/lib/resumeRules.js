// Rules that keep the AI honest. The model may reword text, but it can never change facts.

const text = (v, max = 4000) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
// Bullets may arrive as an array or as one string. We always store one bullet per line.
const multiline = (v) => (Array.isArray(v) ? v.map((x) => text(x, 500)).join('\n') : text(v, 4000));

export function cleanResume(x) {
  const r = x && typeof x === 'object' ? x : {};
  return {
    name: text(r.name, 80),
    email: text(r.email, 120),
    phone: text(r.phone, 40),
    location: text(r.location, 80),
    links: text(r.links, 300),
    title: text(r.title, 120),
    focus: text(r.focus, 200),
    summary: text(r.summary, 1200),
    highlights: multiline(r.highlights),
    skillGroups: list(r.skillGroups, 12).map((g) => ({ label: text(g?.label, 60), items: text(g?.items, 500) })),
    experience: list(r.experience, 12).map((e) => ({
      role: text(e?.role, 120),
      company: text(e?.company, 120),
      location: text(e?.location, 80),
      dates: text(e?.dates, 60),
      bullets: multiline(e?.bullets),
      kind: ['related', 'additional', 'project'].includes(e?.kind) ? e.kind : 'related',
    })),
    education: list(r.education, 5).map((e) => ({
      degree: text(e?.degree, 160),
      school: text(e?.school, 120),
      location: text(e?.location, 80),
      gpa: text(e?.gpa, 20),
      dates: text(e?.dates, 60),
      note: text(e?.note, 300),
      projectTitle: text(e?.projectTitle, 160),
      projectBullets: multiline(e?.projectBullets),
    })),
    certifications: list(r.certifications, 12).map((c) => ({ name: text(c?.name, 120), issuer: text(c?.issuer, 120), date: text(c?.date, 40) })),
  };
}

// "Fix with AI" may only reword: summary, highlights, job bullets and project bullets.
// Names, employers, dates, schools, skills and certifications always come from the original.
export function lockFacts(original, aiResume) {
  const ai = cleanResume(aiResume);
  const o = original;
  return {
    ...o,
    summary: ai.summary || o.summary,
    highlights: ai.highlights || o.highlights,
    experience: (o.experience || []).map((e, i) => ({ ...e, bullets: ai.experience[i]?.bullets || e.bullets })),
    education: (o.education || []).map((e, i) => ({ ...e, projectBullets: ai.education[i]?.projectBullets || e.projectBullets })),
  };
}

export const cleanChanges = (v) => list(v, 8).map((c) => text(c, 200)).filter(Boolean);
export const cleanBody = (v) => text(v, 6000).trim();
