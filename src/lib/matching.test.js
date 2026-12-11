import { describe, it, expect } from 'vitest';
import { addSkillToResume, skillGaps, parseJobLink } from './matching.js';
import { normalizeResume } from './resumeModel.js';

const job = { company: 'Citi', position: 'Software Developer', location: 'Waterloo', notes: 'Python SQL Docker. Python and SQL daily.' };

describe('skillGaps', () => {
  it('lists job keywords missing from the resume, without company or place names', () => {
    const resume = normalizeResume({ skillGroups: [{ label: 'Languages', items: 'SQL' }] });
    const gaps = skillGaps(resume, [job]);
    expect(gaps).toContain('python');
    expect(gaps).toContain('docker');
    expect(gaps).not.toContain('sql');
    expect(gaps).not.toContain('citi');
    expect(gaps).not.toContain('waterloo');
  });
});

describe('addSkillToResume', () => {
  it('fills the empty skill group first', () => {
    const r = addSkillToResume(normalizeResume(null, 'Sam', 's@x.ca'), 'python');
    expect(r.skillGroups).toEqual([{ label: 'Skills', items: 'python' }]);
    expect(r.skills).toBe('python');
    expect(r.name).toBe('Sam');
  });
  it('then uses an Additional Skills group and skips duplicates', () => {
    let r = normalizeResume({ skillGroups: [{ label: 'Programming', items: 'Java, SQL' }] });
    r = addSkillToResume(r, 'docker');
    r = addSkillToResume(r, 'Docker');
    r = addSkillToResume(r, 'sql');
    r = addSkillToResume(r, 'react');
    expect(r.skillGroups[0].items).toBe('Java, SQL');
    expect(r.skillGroups[1]).toEqual({ label: 'Additional Skills', items: 'docker, react' });
  });
  it('lets the gap disappear once the skill is added', () => {
    const r = addSkillToResume(normalizeResume({ skillGroups: [{ label: 'A', items: 'SQL' }] }), 'python');
    expect(skillGaps(r, [job])).not.toContain('python');
  });
});

describe('parseJobLink', () => {
  it('still guesses from the link text', () => {
    expect(parseJobLink('https://x.com/jobs/data-analyst-at-acme-123').company).toBe('Acme');
  });
});
