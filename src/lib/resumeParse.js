// Turns pasted or uploaded resume text into the fields the Resume Builder uses.
// Text-based only (txt, md, rtf, json) so it stays dependency free and builds reliably.

const HEADINGS = {
  summary: ['summary', 'profile', 'objective', 'about'],
  skills: ['skills', 'technologies', 'technical skills', 'core competencies', 'tools'],
  experience: ['experience', 'work experience', 'employment', 'professional experience', 'work history'],
  education: ['education', 'academics', 'schooling'],
};

const titleCase = (s) =>
  (s || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const isContactLine = (l) =>
  /@|https?:\/\/|www\.|linkedin|github|\+?\d[\d\s().-]{6,}\d/i.test(l);

function sectionize(lines) {
  const out = { header: [] };
  let current = 'header';
  for (const line of lines) {
    const key = line.toLowerCase().replace(/[:\-–]/g, '').trim();
    const hit = Object.entries(HEADINGS).find(([, words]) => words.includes(key));
    if (hit) {
      current = hit[0];
      out[current] = out[current] || [];
      continue;
    }
    (out[current] = out[current] || []).push(line);
  }
  return out;
}

function parseExperience(lines) {
  const items = [];
  let currentItem = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const looksLikeHeader =
      /(\b(19|20)\d{2}\b|present|current| at )/i.test(line) && line.length <= 90;
    if (looksLikeHeader && (!currentItem || currentItem.bullets.length)) {
      if (currentItem) items.push(currentItem);
      const parts = line.split(/\s+(?:at|@|[-–|])\s+/i);
      currentItem = {
        role: parts[0] ? titleCase(parts[0]) : '',
        company: parts[1] ? titleCase(parts[1]) : '',
        dates: (line.match(/((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4})\s*(-|–|to)\s*((present|current)|((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4}))/i) || [''])[0],
        bullets: [],
      };
    } else if (currentItem) {
      currentItem.bullets.push(line.replace(/^[•\-*]\s*/, ''));
    }
  }
  if (currentItem) items.push(currentItem);
  return items.map((it) => ({ ...it, bullets: it.bullets.join('\n') }));
}

function parseEducation(lines) {
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const dates = (line.match(/((19|20)\d{2})\s*(-|–|to)?\s*((19|20)\d{2}|present)?/i) || [''])[0];
    const parts = line.replace(dates, '').split(/[,|–-]/).map((p) => p.trim()).filter(Boolean);
    if (parts.length) {
      items.push({
        school: parts[parts.length - 1] ? titleCase(parts[parts.length - 1]) : '',
        degree: parts[0] && parts.length > 1 ? titleCase(parts[0]) : '',
        dates,
      });
    }
  }
  return items;
}

export function parseResumeText(text, fallback = {}) {
  const clean = String(text || '').replace(/\r/g, '');
  // Strip common RTF control words if a .rtf was pasted.
  const deRtf = clean.replace(/\\[a-z]+-?\d* ?/gi, ' ').replace(/[{}]/g, ' ');
  const lines = deRtf.split('\n').map((l) => l.trim());
  const joined = lines.filter(Boolean).join('\n');

  const email = (joined.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [fallback.email || ''])[0];
  const phone = (joined.match(/(\+?\d[\d\s().-]{7,}\d)/) || [''])[0].trim();
  const linkLine = lines.find((l) => /linkedin\.com|github\.com|https?:\/\//i.test(l)) || '';
  const links = (linkLine.match(/((https?:\/\/|www\.)[^\s|]+|linkedin\.com\/[^\s|]+|github\.com\/[^\s|]+)/gi) || []).join(' ');

  const name = lines.find(
    (l) => l && !isContactLine(l) && l.length <= 40 && l.split(/\s+/).length <= 5
  ) || fallback.name || '';

  const sections = sectionize(lines);
  const summary = (sections.summary || []).join(' ').replace(/\s+/g, ' ').trim();
  const skills = (sections.skills || [])
    .join(', ')
    .replace(/[|•]/g, ',')
    .replace(/\s*,\s*/g, ', ')
    .replace(/(,\s*)+/g, ', ')
    .replace(/,$/, '')
    .trim();

  const experience = parseExperience(sections.experience || []);
  const education = parseEducation(sections.education || []);

  return {
    name: name.trim(),
    email: email.trim(),
    phone,
    location: '',
    links,
    summary,
    skills,
    experience: experience.length
      ? experience
      : [{ role: '', company: '', dates: '', bullets: (sections.experience || []).join('\n') }],
    education: education.length ? education : [{ school: '', degree: '', dates: '' }],
  };
}
