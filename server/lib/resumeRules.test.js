import { describe, expect, it } from 'vitest';
import { cleanResume, lockFacts } from './resumeRules.js';

const original = cleanResume({
  name: 'Alex Morgan',
  title: 'Data Analyst',
  experience: [{ role: 'Analyst', company: 'Acme', dates: '2022 - 2024', bullets: 'did reports\nhelped team' }],
  education: [{ degree: 'BSc', school: 'York University', projectBullets: 'built a model' }],
  skillGroups: [{ label: 'Tools', items: 'SQL, Excel' }],
  certifications: [{ name: 'AWS Cloud Practitioner' }],
});

describe('lockFacts', () => {
  it('keeps names, employers, dates, skills and certifications from the original', () => {
    const sneaky = {
      name: 'Someone Else',
      title: 'CEO',
      experience: [{ role: 'CEO', company: 'Google', dates: '2030', bullets: ['Built weekly reports', 'Supported the team'] }],
      skillGroups: [{ label: 'Tools', items: 'Rust, Go' }],
      certifications: [{ name: 'Fake certificate' }],
    };
    const out = lockFacts(original, sneaky);
    expect(out.name).toBe('Alex Morgan');
    expect(out.title).toBe('Data Analyst');
    expect(out.experience[0].company).toBe('Acme');
    expect(out.experience[0].dates).toBe('2022 - 2024');
    expect(out.skillGroups[0].items).toBe('SQL, Excel');
    expect(out.certifications[0].name).toBe('AWS Cloud Practitioner');
  });

  it('accepts reworded bullets, whether they arrive as an array or a string', () => {
    const out = lockFacts(original, { experience: [{ bullets: ['Built weekly reports', 'Supported the team'] }] });
    expect(out.experience[0].bullets).toBe('Built weekly reports\nSupported the team');
  });

  it('falls back to the original when the AI reply is not usable', () => {
    expect(lockFacts(original, 'garbage').experience[0].bullets).toBe('did reports\nhelped team');
  });
});
