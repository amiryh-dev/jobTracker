import dns from 'dns/promises';
import net from 'net';

// Errors we are happy to show to the user. Anything else becomes a generic message.
export class PageError extends Error {}

export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const v = ip.toLowerCase();
  return v === '::' || v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80') || v.startsWith('::ffff:');
}

// Only public web addresses may be fetched, so nobody can use this to reach our own network.
async function assertPublic(link) {
  const url = new URL(link);
  if (!['http:', 'https:'].includes(url.protocol)) throw new PageError('Use a link that starts with http:// or https://');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new PageError('That link cannot be opened.');
  const addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) throw new PageError('That link cannot be opened.');
}

export async function fetchHtml(link, { maxBytes = 1500000, timeoutMs = 8000, maxRedirects = 3 } = {}) {
  let current = link;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertPublic(current);
    const res = await fetch(current, {
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JobTrackerBot/1.0)', Accept: 'text/html,application/xhtml+xml' },
    });
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) {
      current = new URL(next, current).toString();
      continue;
    }
    if (!res.ok) throw new PageError(`That site did not let us read the page (status ${res.status}).`);
    if (!/html/i.test(res.headers.get('content-type') || '')) throw new PageError('That link is not a web page.');

    const reader = res.body.getReader();
    const chunks = [];
    let size = 0;
    while (size < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
    await reader.cancel().catch(() => {});
    return Buffer.concat(chunks).toString('utf8');
  }
  throw new PageError('That link redirects too many times.');
}
