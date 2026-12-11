// Keyword matching between a resume and saved jobs, plus job-link parsing.

const STOP = new Set(
  ('a an the and or but if then so to of in on for with at by from as is are was were be been being this that these those ' +
    'you your we our they their he she it i me my will would can could should have has had do does did not no yes role job ' +
    'work team new all any more most other into out up down over under about across per via etc using use used position company')
    .split(' ')
);

export function extractKeywords(text, limit = 30) {
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, ' ')
    .split(/\s+/);
  const counts = {};
  for (const raw of words) {
    const w = raw.replace(/^\.+|\.+$/g, '');
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
    counts[w] = (counts[w] || 0) + 1;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}

export function jobSearchText(job) {
  return [job.position, job.company, job.notes, job.location].filter(Boolean).join(' ');
}

export function resumeSearchText(resume) {
  const exp = (resume.experience || [])
    .map((e) => [e.role, e.company, e.bullets].filter(Boolean).join(' '))
    .join(' ');
  const edu = (resume.education || []).map((e) => [e.degree, e.school].join(' ')).join(' ');
  return [resume.summary, resume.skills, exp, edu].filter(Boolean).join(' ');
}

// How much of a job's key terms appear in the resume (0-100), or null if the job has no terms.
export function matchPercent(resume, job) {
  if (!resume) return null;
  const resumeWords = new Set(extractKeywords(resumeSearchText(resume), 300));
  const jk = extractKeywords(jobSearchText(job), 25);
  if (!jk.length) return null;
  const hits = jk.filter((k) => resumeWords.has(k)).length;
  return Math.round((hits / jk.length) * 100);
}

// Most common keywords across everything the person saved.
export function savedJobKeywords(jobs, limit = 12) {
  return extractKeywords(jobs.map(jobSearchText).join(' '), limit);
}

// Saved-job keywords the resume does not mention yet - good skills to add.
export function skillGaps(resume, jobs) {
  if (!resume) return [];
  const resumeWords = new Set(extractKeywords(resumeSearchText(resume), 400));
  return savedJobKeywords(jobs, 30).filter((k) => !resumeWords.has(k)).slice(0, 12);
}

const titleize = (s) =>
  (s || '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase());

// Pull company / role / location out of a pasted posting URL. Best effort, no scraping.
export function parseJobLink(link) {
  try {
    const u = new URL(link);
    const p = u.searchParams;
    const out = {
      company: p.get('company') || '',
      position: p.get('keywords') || p.get('q') || p.get('position') || p.get('title') || '',
      location: p.get('location') || p.get('l') || '',
      jobLink: link,
    };
    if (!out.position) {
      const seg = decodeURIComponent(u.pathname).split('/').filter(Boolean).pop() || '';
      const clean = seg.replace(/-\d+$/, '');
      const parts = clean.split(/-at-|--at--/i);
      if (parts.length === 2) {
        out.position = titleize(parts[0]);
        out.company = titleize(parts[1]);
      } else if (clean) {
        out.position = titleize(clean);
      }
    }
    return out;
  } catch {
    return null;
  }
}
