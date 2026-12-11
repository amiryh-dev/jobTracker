import { describe, it, expect } from 'vitest';
import { findSkills, skillMatch } from './skills.js';
import { normalizeResume } from './resumeModel.js';

describe('findSkills', () => {
  it('finds skills written in different ways', () => {
    const found = findSkills('We use Python, SQL and React.js with Node.js on AWS. CI/CD via GitHub Actions. C++ is a plus.');
    for (const s of ['Python', 'SQL', 'React', 'Node.js', 'AWS', 'CI/CD', 'GitHub Actions', 'C++']) expect(found).toContain(s);
  });
  it('does not mistake one skill for another or for a plain word', () => {
    const found = findSkills('Strong JavaScript skills. You will excel in a fast paced team and express ideas clearly.');
    expect(found).toContain('JavaScript');
    expect(found).not.toContain('Java');
    expect(found).not.toContain('Express.js');
    expect(found).not.toContain('Git');
  });
});

describe('skillMatch', () => {
  const resume = normalizeResume({ skillGroups: [{ label: 'Tech', items: 'Python, SQL, Docker' }] });
  it('is the share of the required skills the resume lists', () => {
    const m = skillMatch(resume, 'Needs Python, SQL, React and AWS experience.');
    expect(m.percent).toBe(50);
    expect(m.basis).toBe('skills');
    expect(m.matched).toEqual(['Python', 'SQL']);
    expect(m.missing).toEqual(['React', 'AWS']);
  });
  it('falls back to keywords when the job names few skills, and waits for a description', () => {
    expect(skillMatch(resume, 'Friendly sales associate wanted for retail store').basis).toBe('keywords');
    expect(skillMatch(resume, '   ')).toBe(null);
    expect(skillMatch(null, 'Python')).toBe(null);
  });
});
