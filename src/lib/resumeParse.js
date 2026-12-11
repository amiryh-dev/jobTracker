// Turns resume text (pasted, or extracted from a PDF/DOCX/TXT) into the fields the Resume Builder uses.
// It reads the layout of a typical one-page resume: contact header, title and focus line,
// highlight bullets, grouped technical skills, education with a capstone, related and additional
// experience, and certifications. A cover letter in the same file is split out separately.

import {
  blankCert, blankEducation, blankExperience, blankResume, skillsFlat, splitItems,
} from './resumeModel.js';

const MONTH = '\\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?';
const YEAR = '(?:19|20)\\d{2}';
const DASH = '(?:\\s*[-\\u2013\\u2014]\\s*|\\s+to\\s+)';
const RANGE_RES = [
  new RegExp(`${MONTH}\\s*(?:${YEAR})?${DASH}(?:${MONTH}\\s*)?(?:${YEAR}|present|current|now|ongoing)`, 'i'),
  new RegExp(`\\b${YEAR}${DASH}(?:${YEAR}|present|current|now|ongoing)\\b`, 'i'),
];
const MONTH_YEAR = new RegExp(`${MONTH}\\s*${YEAR}`, 'i');
const YEAR_END = new RegExp(`\\b${YEAR}\\s*$`);

const BULLET = /^\s*(?:[\u2022\u25cf\u25aa\u25a0\u25e6\u25cb\u00b7\u2023*\u25b6\u27a2]|[-\u2013\u2014])\s+/;
const isBullet = (l) => BULLET.test(l);
const stripBullet = (l) => l.replace(BULLET, '').trim();

const SECTION_DEFS = [
  ['summary', /^((professional|career|personal) )?(summary|profile|objective)( statement)?$|^about( me)?$/],
  ['skills', /^((technical|core|key|relevant) )?(skills|competencies|technologies|proficiencies)( (&|and) (tools|technologies|abilities))?$|^tools( (&|and) technologies)?$|^technical (expertise|proficiencies)$/],
  ['additional', /^(additional|other|volunteer|community)( (work|relevant|professional))? (experience|work|involvement)$|^volunteer(ing)?( experience)?$/],
  ['experience', /^((related|relevant|professional|work|employment|co-?op|career|industry) )*(work )?(experience|history)$|^employment$/],
  ['education', /^education( (&|and) (training|certifications?))?$|^academic(s| background| qualifications)?$/],
  ['certifications', /^(certifications?|licen[sc]es( (&|and) certifications?)?|professional development|courses|training|certificates)$/],
  ['projects', /^((personal|selected|key|academic|technical|relevant) )?projects?$/],
  ['other', /^(awards?|honou?rs|achievements?|publications?|languages|interests|references|extracurriculars?|activities)( (&|and) \w+)?$/],
];

function sectionOf(line) {
  const t = line.replace(/\t/g, ' ').replace(/[:\u2013\u2014\-\s]+$/, '').trim().toLowerCase();
  if (!t || t.length > 45 || isBullet(line) || /[.!?]$/.test(t) || !/^[A-Z]/.test(line.trim())) return null;
  const hit = SECTION_DEFS.find(([, re]) => re.test(t));
  return hit ? hit[0] : null;
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+?\d{1,2}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}/;
const URLISH = /(?:https?:\/\/|www\.)\S+|\b(?:linkedin|github|gitlab|behance|dribbble|medium)\.com\/\S*|\b[a-z0-9-]+\.(?:com|ca|io|dev|me|net|org)\/\S*/i;
const PLACE = /^[A-Z][A-Za-z.'\u2019 -]+,\s*(?:[A-Z]{2}|[A-Z][a-z]+)(?:,\s*[A-Za-z ]+)?$/;

const isContactLine = (l) => EMAIL.test(l) || PHONE.test(l) || URLISH.test(l);

const TITLE_STOP = /\b(resume|curriculum|vitae|cover|letter|services|education|experience|skills|summary|objective|profile|page)\b/i;
function nameLike(l) {
  if (!l || l.length > 40 || /[\d@&|:/]/.test(l) || isBullet(l) || sectionOf(l) || TITLE_STOP.test(l)) return false;
  return /^[A-Za-z][A-Za-z.'\u2019-]*(?:\s+[A-Za-z][A-Za-z.'\u2019-]*){1,4}$/.test(l.trim());
}

// ------------------------------------------------------------------ text preparation
function rtfToText(s) {
  return s
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, n) => String.fromCharCode(n < 0 ? n + 65536 : +n))
    .replace(/\\(?:par|line)\b ?/g, '\n')
    .replace(/\\tab\b ?/g, '\t')
    .replace(/\{\\\*[^{}]*\}/g, '')
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\\([\\{}])/g, '$1');
}

function cleanLine(l) {
  return l.replace(/[ \u00a0]+/g, ' ').replace(/ ?\t ?/g, '\t').trim();
}

const flat = (l) => l.replace(/\t/g, ' ').replace(/\s+/g, ' ').trim();

// Drop headers and footers that repeat on every page. Keep the name block once.
function dropRepeats(pages) {
  if (pages.length < 2) return pages.flat();
  const seen = new Map();
  pages.forEach((p, i) => {
    for (const l of new Set(p.map(flat))) {
      if (l.length >= 6) seen.set(l, (seen.get(l) || new Set()).add(i));
    }
  });
  const repeated = (l) => (seen.get(flat(l))?.size || 0) >= 2 && !isBullet(l);

  const first = pages[0];
  let nameLine = null;
  const block = new Set();
  for (let i = 0; i < first.length && !nameLine; i++) {
    if (!nameLike(first[i])) continue;
    let j = i + 1;
    while (j < first.length && !first[j]) j++;
    if (j < first.length && isContactLine(first[j])) {
      nameLine = first[i];
      block.add(flat(first[i]));
      for (let k = j; k < first.length && (isContactLine(first[k]) || !first[k]); k++) if (first[k]) block.add(flat(first[k]));
    }
  }

  const out = [];
  const emitted = new Set();
  for (const l of pages.flat()) {
    if (l && repeated(l)) {
      const key = flat(l);
      if (block.has(key) && !emitted.has(key)) { emitted.add(key); out.push(l); }
      continue;
    }
    out.push(l);
  }
  return out;
}

function joinWrapped(arr) {
  let out = '';
  for (const part of arr) {
    if (!out) out = part;
    else if (/[a-z]-$/.test(out) && /^[a-z]/.test(part)) out += part;
    else out += ' ' + part;
  }
  return out;
}

// A wrapped line that continues the bullet above it is merged into that bullet.
function mergeBullets(lines) {
  const out = [];
  let inBullet = false;
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) { inBullet = false; out.push(''); continue; }
    if (isBullet(l)) { out.push(l); inBullet = true; continue; }
    const prev = out[out.length - 1] || '';
    const wrapped = inBullet && !pullDates(l).dates && !/^[A-Z][\w &/+.-]{1,40}:\s/.test(l) &&
      (/^[a-z(]/.test(l) || !/[.!?:;]$/.test(prev));
    if (wrapped) out[out.length - 1] = joinWrapped([prev, l]);
    else { out.push(l); inBullet = false; }
  }
  return out;
}

// ------------------------------------------------------------------ small parsers
export function pullDates(line) {
  const text = line.replace(/\t/g, ' ');
  for (const re of RANGE_RES) {
    const m = text.match(re);
    if (m) return { rest: tidy(text.replace(m[0], ' ')), dates: m[0].replace(/\s+/g, ' ').trim() };
  }
  const my = text.match(MONTH_YEAR);
  if (my) return { rest: tidy(text.replace(my[0], ' ')), dates: my[0].trim() };
  const y = text.match(YEAR_END);
  if (y && text.trim().length > 6) return { rest: tidy(text.replace(YEAR_END, ' ')), dates: y[0].trim() };
  return { rest: tidy(text), dates: '' };
}

function tidy(s) {
  return s.replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/[\s,|\u2013\u2014-]+$/, '').replace(/^[\s,|\u2013\u2014-]+/, '').trim();
}

function splitPlace(line) {
  const t = line.trim();
  const bar = t.split(/\s*\|\s*/);
  if (bar.length === 2) return [bar[0], bar[1]];
  const i = t.indexOf(',');
  if (i > 0) {
    const rest = t.slice(i + 1).trim();
    if (rest && rest.length <= 34 && !/\d/.test(rest)) return [t.slice(0, i).trim(), rest];
  }
  return [t, ''];
}

function parseContacts(lines) {
  const out = { email: '', phone: '', location: '', links: [] };
  for (const l of lines) {
    for (const tok of l.split(/\s*(?:\||\u2022|\u00b7|\t| {2,})\s*/)) {
      const t = tok.trim();
      if (!t) continue;
      if (EMAIL.test(t) && !out.email) out.email = t.match(EMAIL)[0];
      else if (PHONE.test(t) && !/@|\//.test(t) && !out.phone) out.phone = t.match(PHONE)[0];
      else if (URLISH.test(t)) out.links.push(t.match(URLISH)[0].replace(/[.,;]+$/, ''));
      else if (PLACE.test(t) && !out.location) out.location = t;
    }
  }
  return out;
}

function parseSkills(lines) {
  const groups = [];
  let last = null;
  for (const raw of lines) {
    const line = stripBullet(raw.trim());
    if (!line) continue;
    const m = line.match(/^([^:,|\u2022]{2,45}):\s*(.*)$/);
    if (m && !/^https?$/i.test(m[1])) {
      last = { label: m[1].trim(), items: m[2].trim() };
      groups.push(last);
    } else if (last) {
      const glue = /[,;]\s*$/.test(last.items) || /^[a-z]/.test(line) ? ' ' : ', ';
      last.items = (last.items + glue + line).trim();
    } else {
      last = { label: '', items: line };
      groups.push(last);
    }
  }
  return groups
    .map((g) => ({ label: g.label || 'Skills', items: splitItems(g.items).join(', ') }))
    .filter((g) => g.items);
}

function assignRoleCompany(entry, rest) {
  const m = rest.match(/^(.+?)(?:\s+(?:at|@)\s+|\s*\|\s*|\s+[\u2013\u2014-]\s+)(.+)$/i);
  if (m) {
    entry.role = m[1].trim();
    const [c, loc] = splitPlace(m[2]);
    entry.company = c;
    entry.location = loc;
  } else {
    entry.role = rest;
  }
}

function parseExperience(rawLines, kind) {
  const items = [];
  let cur = null;
  const start = () => { cur = { ...blankExperience(kind), bullets: [] }; items.push(cur); return cur; };
  for (const raw of mergeBullets(rawLines)) {
    const line = raw.trim();
    if (!line) continue;
    if (isBullet(line)) { (cur || start()).bullets.push(stripBullet(line)); continue; }

    const { rest, dates } = pullDates(line);
    if (dates) {
      start().dates = dates;
      assignRoleCompany(cur, rest);
      continue;
    }
    if (cur && !cur.bullets.length && (!cur.company || !cur.role)) {
      if (!cur.company) [cur.company, cur.location] = splitPlace(rest);
      else cur.role = rest;
      continue;
    }
    if (cur && cur.bullets.length && (line.length > 80 || /[.!?]$/.test(line))) {
      cur.bullets.push(line);
      continue;
    }
    start();
    assignRoleCompany(cur, rest);
  }
  return items.map((e) => ({ ...e, bullets: e.bullets.join('\n') }));
}

const DEGREE = /\b(diploma|degree|bachelor|master|b\.?sc|m\.?sc|b\.?a\.?|m\.?a\.?|b\.?eng|m\.?eng|ph\.?d|doctorate|associate|certificate|post-?graduate|mba|high school|ged)\b/i;
const SCHOOL = /\b(college|university|institute|school|academy|polytechnic|universit[e\u00e9]|cegep)\b/i;
const GPA = /\b(?:cumulative\s+)?GPA\b[:\s]*(?:of\s*)?([\d.]+(?:\s*\/\s*[\d.]+)?)/i;

function parseEducation(rawLines) {
  const items = [];
  let cur = null;
  const start = () => { cur = { ...blankEducation(), projectBullets: [] }; items.push(cur); return cur; };
  for (const raw of mergeBullets(rawLines)) {
    const line = raw.trim();
    if (!line) continue;
    if (isBullet(line)) { (cur || start()).projectBullets.push(stripBullet(line)); continue; }

    const proj = line.match(/^((?:capstone|major|final|thesis|honou?rs|senior)?\s*(?:project|thesis)\b[^:]*):\s*(.*)$/i);
    if (proj && cur) { cur.projectTitle = line.trim(); continue; }
    if (cur && /^(expected|anticipated|gpa|cgpa|honou?rs|dean'?s|relevant coursework|coursework|awards?|minor|major|concentration)\b/i.test(line)) {
      cur.note = cur.note ? `${cur.note}; ${line}` : line;
      continue;
    }

    let { rest, dates } = pullDates(line);
    const gpa = rest.match(GPA);
    if (gpa) rest = tidy(rest.replace(gpa[0], ' '));

    if (DEGREE.test(rest) && (!cur || cur.degree)) start();
    if (!cur) start();

    if (DEGREE.test(rest) && !cur.degree) {
      const parts = rest.split(/\s*,\s*/);
      const si = parts.findIndex((p, i) => i > 0 && SCHOOL.test(p));
      if (si > 0) {
        cur.degree = parts.slice(0, si).join(', ');
        cur.school = parts[si];
        cur.location = parts.slice(si + 1).join(', ');
      } else {
        cur.degree = rest;
      }
    } else if (!cur.school) {
      [cur.school, cur.location] = splitPlace(rest);
    } else if (!cur.degree) {
      cur.degree = rest;
    } else {
      cur.note = cur.note ? `${cur.note}; ${rest}` : rest;
    }
    if (gpa) cur.gpa = gpa[1].replace(/\s+/g, '');
    if (dates && !cur.dates) cur.dates = dates;
  }
  return items.map((e) => ({ ...e, projectBullets: e.projectBullets.join('\n') }));
}

function parseCerts(rawLines) {
  const out = [];
  for (const raw of rawLines) {
    const line = stripBullet(raw.trim());
    if (!line) continue;
    const { rest, dates } = pullDates(line);
    const [name, issuer] = rest.split(/\s*(?:,|\s[|\u2013\u2014-]\s)\s*(.+)/).filter((x) => x !== undefined && x !== '');
    out.push({ ...blankCert(), name: (name || rest).trim(), issuer: (issuer || '').trim(), date: dates });
  }
  return out;
}

// ------------------------------------------------------------------ cover letter
const CLOSING = /^(sincerely|best regards|kind regards|warm regards|regards|yours (?:truly|sincerely|faithfully)|respectfully|thank you|best|cheers)[,.!]?$/i;
const DATE_LINE = new RegExp(`^${MONTH}\\s*\\d{1,2},?\\s*${YEAR}$|^\\d{4}-\\d{2}-\\d{2}$|^\\d{1,2}\\s+${MONTH}\\s+${YEAR}$`, 'i');

function pullLetter(lines, nameLine) {
  const dear = lines.findIndex((l) => /^dear\b.{0,60}$/i.test(l.trim()));
  if (dear < 0) return null;
  let close = -1;
  for (let i = dear + 2; i < lines.length; i++) if (CLOSING.test(lines[i].trim())) { close = i; break; }
  if (close < 0) return null;

  let end = close;
  for (let j = close + 1; j < lines.length && j <= close + 3; j++) {
    const t = lines[j].trim();
    if (!t) continue;
    if (t.length <= 40 && !/[.!?@]/.test(t) && !sectionOf(t)) end = j;
    break;
  }

  let startIdx = dear;
  let steps = 0;
  for (let i = dear - 1; i >= 0 && steps < 14; i--, steps++) {
    const t = lines[i].trim();
    if (t === '\f') break;
    if (t && (isContactLine(t) || (nameLine && flat(t) === flat(nameLine)) || sectionOf(t))) break;
    startIdx = i;
  }

  const pre = lines.slice(startIdx, dear).map((l) => l.trim()).filter(Boolean);
  const subject = pre.find((l) => /^re:/i.test(l)) || '';
  const date = pre.find((l) => DATE_LINE.test(l)) || '';
  const recipient = pre.filter((l) => l !== subject && l !== date).join('\n');

  const paras = [];
  let cur = [];
  for (const l of lines.slice(dear + 1, close)) {
    if (!l.trim() || l === '\f') { if (cur.length) paras.push(joinWrapped(cur)); cur = []; } else cur.push(l.trim());
  }
  if (cur.length) paras.push(joinWrapped(cur));

  return {
    range: [startIdx, end],
    letter: {
      date,
      recipient,
      subject: subject.replace(/^re:\s*/i, ''),
      salutation: lines[dear].trim(),
      body: paras.join('\n\n'),
      closing: lines[close].trim(),
      signature: end > close ? lines[end].trim() : '',
    },
  };
}

// ------------------------------------------------------------------ main
export function parseResumeDocument(text, fallback = {}) {
  let src = String(text || '').replace(/\r/g, '');
  if (/^\s*\{\\rtf/.test(src)) src = rtfToText(src);
  // One flat list of lines; a form feed line marks each page break.
  const raw = src.split('\f').flatMap((page, i) => [...(i ? ['\f'] : []), ...page.split('\n').map(cleanLine)]);

  const notes = [];
  const nameLine0 = raw.find((l, i) => nameLike(l) && raw.slice(i + 1, i + 4).some((x) => x && isContactLine(x))) || '';

  // Take a cover letter out first, so its signature is not mistaken for a repeated header.
  let letter = null;
  let body = raw;
  const found = pullLetter(raw, nameLine0);
  if (found) {
    letter = found.letter;
    body = raw.filter((_, i) => i < found.range[0] || i > found.range[1]);
    notes.push('A cover letter was found in the file and moved to the Cover Letter builder.');
  }

  const pages = [[]];
  for (const l of body) (l === '\f' ? pages.push([]) : pages[pages.length - 1].push(l));
  let all = dropRepeats(pages);
  all = all.filter((l, i) => l || (i > 0 && all[i - 1]));

  const secs = { header: [] };
  let cur = 'header';
  for (const l of all) {
    const key = l ? sectionOf(l) : null;
    if (key) { cur = key; secs[cur] = secs[cur] || []; continue; }
    (secs[cur] = secs[cur] || []).push(l);
  }

  // Header: name, contact block, title, focus line, highlight bullets.
  const head = secs.header;
  const nameIdx = head.findIndex((l, i) => nameLike(l) && head.slice(i + 1, i + 4).some((x) => x && isContactLine(x)));
  const nIdx = nameIdx >= 0 ? nameIdx : head.findIndex((l) => nameLike(l));
  const name = nIdx >= 0 ? head[nIdx].trim() : fallback.name || '';

  const after = head.slice(nIdx + 1);
  let k = 0;
  const contactLines = [];
  while (k < after.length && (!after[k] || isContactLine(after[k]) || PLACE.test(after[k].trim()))) {
    if (after[k]) contactLines.push(after[k]);
    k++;
  }
  const contacts = parseContacts(contactLines.length ? contactLines : head.filter(isContactLine));

  let title = '';
  let focus = '';
  const hl = [];
  const para = [];
  for (const l of mergeBullets(after.slice(k))) {
    const t = l.trim();
    if (!t) continue;
    if (isBullet(t)) { hl.push(stripBullet(t)); continue; }
    if (/(?:\s[|\u2022\u00b7]\s)/.test(t) && t.length <= 140 && !focus) { focus = t; continue; }
    if (!title && t.length <= 70 && !/[.!?]$/.test(t)) { title = t; continue; }
    para.push(t);
  }

  const summaryLines = secs.summary || [];
  const summaryBullets = summaryLines.filter((l) => isBullet(l.trim()));
  if (summaryBullets.length) hl.push(...mergeBullets(summaryLines).filter((l) => isBullet(l)).map(stripBullet));
  else if (summaryLines.some((l) => l.trim())) para.push(joinWrapped(summaryLines.map((l) => l.trim()).filter(Boolean)));

  const skillGroups = parseSkills(secs.skills || []);
  const experience = [
    ...parseExperience(secs.experience || [], 'related'),
    ...parseExperience(secs.additional || [], 'additional'),
    ...parseExperience(secs.projects || [], 'project'),
  ];
  const education = parseEducation(secs.education || []);
  const certifications = parseCerts(secs.certifications || []);
  const leftover = (secs.other || []).map((l) => l.trim()).filter(Boolean);

  const base = blankResume(fallback.name || '', fallback.email || '');
  const resume = {
    ...base,
    name,
    email: contacts.email || fallback.email || '',
    phone: contacts.phone,
    location: contacts.location,
    links: contacts.links.join(', '),
    title,
    focus,
    summary: para.join(' ').replace(/\s+/g, ' ').trim(),
    highlights: hl.join('\n'),
    skillGroups: skillGroups.length ? skillGroups : base.skillGroups,
    experience: experience.length ? experience : base.experience,
    education: education.length ? education : base.education,
    certifications,
  };
  resume.skills = skillsFlat(resume.skillGroups);
  if (/\[unreadable text\]/.test(src)) notes.push('Some text in this PDF uses a font that cannot be read. Look for "[unreadable text]" below and retype it, or upload a .docx instead.');
  if (leftover.length) notes.push(`Could not place these lines: ${leftover.slice(0, 4).join(' / ')}${leftover.length > 4 ? '...' : ''}`);
  if (!experience.length && !education.length && !skillGroups.length) notes.push('No section headings were recognised. Try "Sort with AI" to split the text into sections.');

  return { resume, letter, notes, leftover };
}

export const parseResumeText = (text, fallback = {}) => parseResumeDocument(text, fallback).resume;
