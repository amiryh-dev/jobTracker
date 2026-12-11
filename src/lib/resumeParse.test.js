import { describe, expect, it } from 'vitest';
import { parseResumeDocument, pullDates } from './resumeParse.js';

const FIXTURE = [
  'Resume Sample Header',
  'Alex Morgan',
  '647-555-0101',
  'github.com/alexm',
  'alex@example.com',
  'https://www.linkedin.com/in/alexm/',
  '',
  'May 1, 2026',
  '',
  'Hiring Manager',
  'Northwind Corp',
  'Toronto, ON',
  '',
  'Re: Data Analyst Position',
  '',
  'Dear Hiring Manager,',
  '',
  'I am excited to apply for the Data Analyst role at Northwind. My co-op work with Acme taught me',
  'how to turn messy data into clear reports.',
  '',
  'I would welcome an interview to talk further.',
  '',
  'Sincerely,',
  '',
  'Alex Morgan',
  '',
  'Footer line that repeats on every page',
  '\f',
  'Resume Sample Header',
  'Alex Morgan',
  '647-555-0101',
  'github.com/alexm',
  'alex@example.com',
  '',
  'DATA ANALYST',
  'REPORTING | SQL | DASHBOARDS',
  '',
  '\u2022 Recent graduate with hands-on analytics experience in',
  'agile teams',
  '\u2022 Strong written communication',
  '',
  'TECHNICAL SKILLS',
  '',
  'Programming: Python, SQL,',
  'R',
  'Tools: Excel, Power BI',
  '',
  'EDUCATION',
  '',
  'Advanced Diploma in Data Analytics (Co-op)',
  'Centennial College, Toronto, ON GPA of 4.1/4.5 September 2023 \u2013 Present',
  'Expected graduation April 2026',
  'Capstone Project: Sales Dashboard',
  '\u2022 Built a dashboard that tracks weekly sales',
  '\u2022 Presented results to faculty',
  '',
  'RELATED WORK EXPERIENCE',
  '',
  'Data Analyst Co-op May-August 2025',
  'Acme Analytics, Toronto, ON',
  '',
  '\u2022 Built weekly reports in SQL and Excel for the sales team and',
  'shared them with managers',
  '\u2022 Cleaned and validated large datasets',
  '',
  'ADDITIONAL WORK EXPERIENCE',
  '',
  'Library Assistant September 2022 \u2013 April 2023',
  'City Library, Toronto, ON',
  '\u2022 Helped visitors find books',
  '',
  'CERTIFICATIONS',
  '',
  'AWS Cloud Practitioner, Amazon Web Services January 2026',
  '',
  'Footer line that repeats on every page',
].join('\n');

describe('parseResumeDocument', () => {
  const { resume: r, letter, notes } = parseResumeDocument(FIXTURE);

  it('reads the header block once, ignoring repeated page headers and footers', () => {
    expect(r.name).toBe('Alex Morgan');
    expect(r.email).toBe('alex@example.com');
    expect(r.phone).toBe('647-555-0101');
    expect(r.links).toContain('github.com/alexm');
    expect(r.links).toContain('linkedin.com/in/alexm');
    expect(JSON.stringify(r)).not.toContain('Footer line');
    expect(JSON.stringify(r)).not.toContain('Sample Header');
  });

  it('reads the title, focus line and highlight bullets, joining wrapped lines', () => {
    expect(r.title).toBe('DATA ANALYST');
    expect(r.focus).toBe('REPORTING | SQL | DASHBOARDS');
    expect(r.highlights.split('\n')).toHaveLength(2);
    expect(r.highlights).toContain('analytics experience in agile teams');
  });

  it('groups technical skills by label and keeps a flat list for job matching', () => {
    expect(r.skillGroups).toEqual([
      { label: 'Programming', items: 'Python, SQL, R' },
      { label: 'Tools', items: 'Excel, Power BI' },
    ]);
    expect(r.skills).toBe('Python, SQL, R, Excel, Power BI');
  });

  it('splits education into degree, school, location, GPA, dates, note and capstone', () => {
    const e = r.education[0];
    expect(e.degree).toBe('Advanced Diploma in Data Analytics (Co-op)');
    expect(e.school).toBe('Centennial College');
    expect(e.location).toBe('Toronto, ON');
    expect(e.gpa).toBe('4.1/4.5');
    expect(e.dates).toBe('September 2023 \u2013 Present');
    expect(e.note).toBe('Expected graduation April 2026');
    expect(e.projectTitle).toBe('Capstone Project: Sales Dashboard');
    expect(e.projectBullets.split('\n')).toHaveLength(2);
  });

  it('keeps related and additional experience apart', () => {
    expect(r.experience).toHaveLength(2);
    const [related, extra] = r.experience;
    expect(related).toMatchObject({ kind: 'related', role: 'Data Analyst Co-op', company: 'Acme Analytics', location: 'Toronto, ON', dates: 'May-August 2025' });
    expect(related.bullets).toContain('for the sales team and shared them with managers');
    expect(extra).toMatchObject({ kind: 'additional', role: 'Library Assistant', company: 'City Library' });
  });

  it('reads certifications', () => {
    expect(r.certifications).toEqual([{ name: 'AWS Cloud Practitioner', issuer: 'Amazon Web Services', date: 'January 2026' }]);
  });

  it('moves a cover letter in the same file to the cover letter builder', () => {
    expect(letter.date).toBe('May 1, 2026');
    expect(letter.subject).toBe('Data Analyst Position');
    expect(letter.recipient).toBe('Hiring Manager\nNorthwind Corp\nToronto, ON');
    expect(letter.salutation).toBe('Dear Hiring Manager,');
    expect(letter.body.split('\n\n')).toHaveLength(2);
    expect(letter.closing).toBe('Sincerely,');
    expect(letter.signature).toBe('Alex Morgan');
    expect(notes.join(' ')).toContain('cover letter');
  });

  it('does not treat a wrapped word like "activities" as a section heading', () => {
    const text = 'Sam Lee\nsam@example.com\n\nEXPERIENCE\n\nAnalyst May 2024 - Present\nAcme, Toronto, ON\n\u2022 Reported on business\nactivities\n\u2022 Built dashboards';
    const exp = parseResumeDocument(text).resume.experience[0];
    expect(exp.bullets.split('\n')).toHaveLength(2);
    expect(exp.bullets).toContain('business activities');
  });
});

describe('pullDates', () => {
  it('finds ranges, single dates and open ended ranges', () => {
    expect(pullDates('Developer Jan 2020 to Mar 2021').dates).toBe('Jan 2020 to Mar 2021');
    expect(pullDates('AWS Practitioner January 2026').dates).toBe('January 2026');
    expect(pullDates('Engineer 2019 \u2013 Present').rest).toBe('Engineer');
    expect(pullDates('Skills: Python').dates).toBe('');
  });
});
