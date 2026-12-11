import { describe, it, expect } from 'vitest';
import { parseJobHtml, splitTitle, htmlToText } from './jobPosting.js';
import { isPrivateIp } from './safeFetch.js';

const ld = (obj) => `<html><head><script type="application/ld+json">${JSON.stringify(obj)}</script></head></html>`;

describe('parseJobHtml', () => {
  it('reads a JobPosting from JSON-LD', () => {
    const out = parseJobHtml(ld({
      '@context': 'https://schema.org', '@type': 'JobPosting', title: 'Software Developer, Co-op',
      hiringOrganization: { '@type': 'Organization', name: 'Citi' },
      jobLocation: { address: { addressLocality: 'Waterloo', addressRegion: 'ON' } },
      description: '&lt;p&gt;Build apps with &lt;b&gt;Python&lt;/b&gt; and SQL.&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Java&lt;/li&gt;&lt;/ul&gt;',
    }));
    expect(out.position).toBe('Software Developer, Co-op');
    expect(out.company).toBe('Citi');
    expect(out.location).toBe('Waterloo, ON');
    expect(out.description).toContain('Python and SQL');
    expect(out.description).toContain('- Java');
    expect(out.found).toBe(true);
  });

  it('finds the posting inside @graph and marks remote jobs', () => {
    const out = parseJobHtml(ld({ '@graph': [{ '@type': 'WebSite' }, { '@type': 'JobPosting', title: 'Data Analyst', hiringOrganization: 'Acme', jobLocationType: 'TELECOMMUTE' }] }));
    expect(out.company).toBe('Acme');
    expect(out.location).toBe('Remote');
  });

  it('falls back to the page title and description', () => {
    const out = parseJobHtml('<head><title>Acme hiring QA Analyst in Toronto, ON | LinkedIn</title><meta name="description" content="Test web apps &amp; APIs."></head>');
    expect(out.company).toBe('Acme');
    expect(out.position).toBe('QA Analyst');
    expect(out.location).toBe('Toronto, ON');
    expect(out.description).toBe('Test web apps & APIs.');
  });

  it('returns found false for a page with nothing useful', () => {
    expect(parseJobHtml('<html></html>').found).toBe(false);
  });

  it('ignores broken JSON-LD', () => {
    expect(parseJobHtml('<script type="application/ld+json">{oops</script><title>Dev at Zed</title>').company).toBe('Zed');
  });
});

describe('splitTitle', () => {
  it('handles the common title shapes', () => {
    expect(splitTitle('Job Application for Backend Engineer at Shopify')).toEqual({ position: 'Backend Engineer', company: 'Shopify', location: '' });
    expect(splitTitle('Software Developer - Citi - Waterloo, ON - Indeed.com')).toEqual({ position: 'Software Developer', company: 'Citi', location: 'Waterloo, ON' });
    expect(splitTitle('Designer | Figma').company).toBe('Figma');
  });
});

describe('safety', () => {
  it('blocks private and local addresses', () => {
    for (const ip of ['127.0.0.1', '10.0.0.5', '192.168.1.9', '172.16.0.1', '169.254.169.254', '::1', 'fd00::1']) expect(isPrivateIp(ip)).toBe(true);
    for (const ip of ['8.8.8.8', '151.101.1.69', '2606:4700::1111']) expect(isPrivateIp(ip)).toBe(false);
  });
  it('turns html into readable text', () => {
    expect(htmlToText('<p>One</p><p>Two &amp; three</p>')).toBe('One\nTwo & three');
  });
});
