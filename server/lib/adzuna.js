// Turns an Adzuna search response into the small shape the Job Search page needs.
const strip = (s) =>
  String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

const k = (n) => `$${Math.round(n / 1000)}k`;

// Adzuna also estimates salaries. Only show the ones the employer actually posted.
function salaryText(j) {
  if (String(j.salary_is_predicted) === '1') return '';
  const lo = Number(j.salary_min) || 0;
  const hi = Number(j.salary_max) || 0;
  if (lo && hi && Math.round(lo / 1000) !== Math.round(hi / 1000)) return `${k(lo)} to ${k(hi)}`;
  return lo || hi ? k(lo || hi) : '';
}

export function mapAdzuna(data) {
  const list = Array.isArray(data?.results) ? data.results : [];
  const jobs = list
    .map((j) => ({
      id: String(j.id || j.redirect_url || ''),
      title: strip(j.title),
      company: strip(j.company?.display_name),
      location: strip(j.location?.display_name),
      snippet: strip(j.description),
      link: String(j.redirect_url || ''),
      posted: String(j.created || '').slice(0, 10),
      salary: salaryText(j),
    }))
    .filter((j) => j.title && /^https?:\/\//i.test(j.link));
  return { total: Number(data?.count) || 0, jobs };
}
