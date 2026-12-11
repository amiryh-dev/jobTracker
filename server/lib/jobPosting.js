// Reads a job posting page and returns company, role, location and description.
// Most job sites describe the job in JSON-LD (schema.org JobPosting). If that is missing we fall back to the page title.

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const decode = (s) =>
  String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
    }
    return NAMED[e.toLowerCase()] ?? match;
  });

const stripTags = (s) =>
  s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|li|div|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ');

// Some sites store the description as escaped HTML, so strip tags again after decoding.
export function htmlToText(html) {
  const once = decode(stripTags(String(html || '')));
  const text = /<[a-z][\s\S]*>/i.test(once) ? decode(stripTags(once)) : once;
  return text.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
}

function findJobPosting(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findJobPosting(item);
      if (found) return found;
    }
    return null;
  }
  const type = node['@type'];
  if (type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'))) return node;
  return findJobPosting(node['@graph']);
}

const nameOf = (v) => (typeof v === 'string' ? v : v && typeof v.name === 'string' ? v.name : '');

function placeOf(job) {
  const one = Array.isArray(job.jobLocation) ? job.jobLocation[0] : job.jobLocation;
  const a = one && one.address;
  const place = typeof a === 'string' ? a : a ? [a.addressLocality, a.addressRegion].filter(Boolean).join(', ') : '';
  if (String(job.jobLocationType || '').toUpperCase() === 'TELECOMMUTE') return place ? `${place} (Remote)` : 'Remote';
  return place;
}

function readJsonLd(html) {
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      const job = findJobPosting(JSON.parse(m[1].trim()));
      if (job) return { position: decode(job.title), company: decode(nameOf(job.hiringOrganization)), location: placeOf(job), description: htmlToText(job.description) };
    } catch { /* not valid JSON, try the next block */ }
  }
  return null;
}

const meta = (html, key) => {
  const tag = (html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'i')) || [''])[0];
  const content = tag.match(/content=(?:"([^"]*)"|'([^']*)')/i);
  return content ? decode(content[1] ?? content[2]).trim() : '';
};

const BOARD = /^(linkedin|indeed(\.com|\.ca)?|glassdoor|ziprecruiter|monster|job bank|google|workable|greenhouse|lever)$/i;

// "Citi hiring Software Developer in Waterloo, ON | LinkedIn", "Developer at Citi", "Developer - Citi - Waterloo, ON - Indeed.com"
export function splitTitle(raw) {
  const t = decode(raw).replace(/\s+/g, ' ').replace(/^job application for\s+/i, '').trim();
  let m = t.match(/^(.+?) hiring (.+?) in (.+?)(?:\s+[|\-\u2013]\s+.*)?$/i);
  if (m) return { company: m[1], position: m[2], location: m[3] };
  m = t.match(/^(.+?)\s+(?:at|@)\s+(.+?)(?:\s+[|\-\u2013]\s+.*)?$/i);
  if (m) return { position: m[1], company: m[2], location: '' };
  const parts = t.split(/\s+[|\-\u2013\u2014]\s+/).filter((p) => p && !BOARD.test(p));
  const place = parts[2] && /,\s*[A-Z]{2}$/.test(parts[2]) ? parts[2] : '';
  return { position: parts[0] || '', company: parts[1] || '', location: place };
}

const clip = (s, n) => String(s || '').trim().slice(0, n);

export function parseJobHtml(html) {
  const page = String(html || '');
  const out = readJsonLd(page) || { position: '', company: '', location: '', description: '' };
  if (!out.position || !out.company) {
    const title = meta(page, 'og:title') || decode((page.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
    const guess = splitTitle(title);
    out.position = out.position || guess.position;
    out.company = out.company || guess.company;
    out.location = out.location || guess.location;
  }
  if (!out.description) out.description = htmlToText(meta(page, 'og:description') || meta(page, 'description'));
  const result = {
    position: clip(out.position, 100),
    company: clip(out.company, 100),
    location: clip(out.location, 100),
    description: clip(out.description, 6000),
  };
  return { ...result, found: Boolean(result.position || result.company) };
}
