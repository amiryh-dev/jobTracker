import { describe, it, expect } from 'vitest';
import { mapAdzuna } from './adzuna.js';

describe('mapAdzuna', () => {
  it('cleans titles and keeps only real postings', () => {
    const out = mapAdzuna({
      count: 321,
      results: [
        { id: 1, title: '<strong>Software</strong> Developer', company: { display_name: 'Citi' }, location: { display_name: 'Waterloo, Ontario' },
          description: 'Build &amp; ship <b>apps</b>...', redirect_url: 'https://www.adzuna.ca/land/ad/1', created: '2026-12-10T12:00:00Z', salary_min: 70000, salary_max: 90000, salary_is_predicted: '0' },
        { id: 2, title: 'Broken', redirect_url: 'javascript:alert(1)' },
        { id: 3, title: 'Analyst', company: { display_name: 'Acme' }, redirect_url: 'https://x.ca/3', salary_min: 50000, salary_max: 50000, salary_is_predicted: '1' },
      ],
    });
    expect(out.total).toBe(321);
    expect(out.jobs.length).toBe(2);
    expect(out.jobs[0].title).toBe('Software Developer');
    expect(out.jobs[0].snippet).toBe('Build & ship apps...');
    expect(out.jobs[0].salary).toBe('$70k to $90k');
    expect(out.jobs[0].posted).toBe('2026-12-10');
    expect(out.jobs[1].salary).toBe('');
  });
  it('handles an empty response', () => {
    expect(mapAdzuna(null)).toEqual({ total: 0, jobs: [] });
  });
});
