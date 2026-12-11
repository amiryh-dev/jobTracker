// Dependency-free resume file extraction (.pdf, .docx, plain text).
// Uses the browser's built-in DecompressionStream so no npm packages are needed
// (CI runs `npm ci`, which fails if package.json and the lockfile drift apart).
//
// Output is plain text with one visual line per line. Page breaks are marked with a
// form feed (\f) and paragraph gaps with a blank line, so the parser can find sections.

const utf8 = new TextDecoder('utf-8');

export async function fileToText(file) {
  const name = (file.name || '').toLowerCase();
  const buf = await file.arrayBuffer();
  if (name.endsWith('.pdf')) return extractPdf(buf);
  if (name.endsWith('.docx')) return extractDocx(buf);
  if (name.endsWith('.doc')) throw new Error('legacy-doc');
  return utf8.decode(buf);
}

async function inflate(bytes, format) {
  const ds = new DecompressionStream(format);
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const CP1252 = {
  0x80: '\u20ac', 0x82: '\u201a', 0x83: '\u0192', 0x84: '\u201e', 0x85: '\u2026', 0x86: '\u2020', 0x87: '\u2021',
  0x88: '\u02c6', 0x89: '\u2030', 0x8a: '\u0160', 0x8b: '\u2039', 0x8c: '\u0152', 0x8e: '\u017d',
  0x91: '\u2018', 0x92: '\u2019', 0x93: '\u201c', 0x94: '\u201d', 0x95: '\u2022', 0x96: '\u2013', 0x97: '\u2014',
  0x98: '\u02dc', 0x99: '\u2122', 0x9a: '\u0161', 0x9b: '\u203a', 0x9c: '\u0153', 0x9e: '\u017e', 0x9f: '\u0178',
  0xb7: '\u2022', 0xa0: ' ',
};
const fixChars = (s) => s.replace(/[\x80-\x9f\xa0\xb7]/g, (c) => CP1252[c.charCodeAt(0)] || c);

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}

// ---------------------------------------------------------------- DOCX
async function extractDocx(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0 && i > bytes.length - 66000; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip');

  const count = view.getUint16(eocd + 10, true);
  let pos = view.getUint32(eocd + 16, true);
  let target = null;
  for (let n = 0; n < count; n++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOff = view.getUint32(pos + 42, true);
    const name = utf8.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    if (name === 'word/document.xml') { target = { method, compSize, localOff }; break; }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  if (!target) throw new Error('no document.xml');

  const lo = target.localOff;
  const dataStart = lo + 30 + view.getUint16(lo + 26, true) + view.getUint16(lo + 28, true);
  let data = bytes.subarray(dataStart, dataStart + target.compSize);
  if (target.method === 8) data = await inflate(data, 'deflate-raw');

  const xml = utf8.decode(data);
  const lines = xml.split(/<\/w:p>/).map((p) => {
    const bullet = /<w:numPr>/.test(p) ? '\u2022 ' : '';
    const withTabs = p.replace(/<w:tab\/>/g, '<w:t>\t</w:t>');
    const text = [...withTabs.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');
    return text.trim() ? bullet + decodeEntities(text) : '';
  });
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

// ---------------------------------------------------------------- PDF
function bytesToLatin1(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return s;
}

function unescapePdf(s) {
  return s
    .replace(/\\([nrtbf()\\])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' }[c]))
    .replace(/\\([0-7]{1,3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))
    .replace(/\\\r?\n/g, '');
}

const DELIM = /[\s()<>[\]/%]/;

function tokenize(s) {
  const out = [];
  const n = s.length;
  let i = 0;
  while (i < n) {
    const c = s[i];
    if (c <= ' ') { i++; continue; }
    if (c === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
    if (c === '(') {
      let depth = 1;
      let j = i + 1;
      let buf = '';
      while (j < n) {
        const d = s[j];
        if (d === '\\') { buf += d + (s[j + 1] || ''); j += 2; continue; }
        if (d === '(') depth++;
        else if (d === ')') { depth--; if (depth === 0) break; }
        buf += d;
        j++;
      }
      out.push({ t: 'str', v: unescapePdf(buf) });
      i = j + 1;
      continue;
    }
    if (c === '<') {
      if (s[i + 1] === '<') { out.push({ t: 'op', v: '<<' }); i += 2; continue; }
      const j = s.indexOf('>', i);
      if (j < 0) break;
      out.push({ t: 'hex', v: s.slice(i + 1, j) });
      i = j + 1;
      continue;
    }
    if (c === '>') { i += s[i + 1] === '>' ? 2 : 1; continue; }
    if (c === '[' || c === ']') { out.push({ t: 'op', v: c }); i++; continue; }
    if (c === '/') {
      let j = i + 1;
      while (j < n && !DELIM.test(s[j])) j++;
      out.push({ t: 'name', v: s.slice(i + 1, j) });
      i = j;
      continue;
    }
    let j = i;
    while (j < n && !DELIM.test(s[j])) j++;
    const w = s.slice(i, j);
    i = j;
    out.push(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) ? { t: 'num', v: parseFloat(w) } : { t: 'op', v: w });
  }
  return out;
}

const GLYPH = '\uE000'; // one unmapped symbol glyph: a bullet or a dash
const UNREADABLE = '\uE001'; // text stored in an embedded font we cannot decode

// Rough text width in points: capitals and digits are wider than lowercase letters and spaces.
function textWidth(text, fs) {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if (/[A-Z]/.test(ch)) w += 0.68;
    else if (/[0-9]/.test(ch)) w += 0.56;
    else if (/[a-z]/.test(ch)) w += 0.52;
    else w += 0.38;
  }
  return w * fs;
}

// Walk one content stream and collect positioned text fragments.
function extractItems(content) {
  const toks = tokenize(content);
  const items = [];
  let stack = [];
  let tm = [1, 0, 0, 1, 0, 0];
  let tlm = [1, 0, 0, 1, 0, 0];
  let fs = 10;
  let lead = 0;
  let inArray = false;
  let arr = [];

  const move = (tx, ty) => {
    tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tlm[4] + tx * tlm[0] + ty * tlm[2], tlm[5] + tx * tlm[1] + ty * tlm[3]];
    tm = tlm.slice();
  };
  const size = () => Math.abs(fs * (tm[3] || 1)) || 10;
  const show = (text) => {
    if (!text) return;
    items.push({ x: tm[4], y: tm[5], fs: size(), text });
    tm[4] += textWidth(text, size()) * Math.abs(tm[0] || 1);
  };
  // Unmapped single glyphs (bullets, dashes in symbol fonts) become a placeholder.
  const hexText = (hex) => (hex.replace(/\s/g, '').length > 4 ? UNREADABLE : GLYPH);

  for (const tk of toks) {
    if (tk.t === 'op' && tk.v === '[') { inArray = true; arr = []; continue; }
    if (tk.t === 'op' && tk.v === ']') { inArray = false; continue; }
    if (inArray) { arr.push(tk); continue; }
    if (tk.t !== 'op') { stack.push(tk); continue; }

    const nums = stack.filter((x) => x.t === 'num').map((x) => x.v);
    switch (tk.v) {
      case 'BT': tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); break;
      case 'Tf': { const sz = stack.filter((x) => x.t === 'num').pop(); if (sz) fs = sz.v; break; }
      case 'TL': if (nums.length) lead = nums[0]; break;
      case 'Tm': if (nums.length >= 6) { tm = nums.slice(-6); tlm = tm.slice(); } break;
      case 'Td': if (nums.length >= 2) move(nums[nums.length - 2], nums[nums.length - 1]); break;
      case 'TD': if (nums.length >= 2) { lead = -nums[nums.length - 1]; move(nums[nums.length - 2], nums[nums.length - 1]); } break;
      case 'T*': move(0, -lead); break;
      case 'Tj': { const s = stack.find((x) => x.t === 'str' || x.t === 'hex'); if (s) show(s.t === 'hex' ? hexText(s.v) : s.v); break; }
      case "'": { move(0, -lead); const s = stack.find((x) => x.t === 'str'); if (s) show(s.v); break; }
      case '"': { move(0, -lead); const s = stack.find((x) => x.t === 'str'); if (s) show(s.v); break; }
      case 'TJ': {
        let text = '';
        for (const a of arr) {
          if (a.t === 'str') text += a.v;
          else if (a.t === 'num' && a.v < -220) text += ' ';
          else if (a.t === 'hex') text += hexText(a.v);
        }
        show(text);
        arr = [];
        break;
      }
      default: break;
    }
    stack = [];
  }
  return { items };
}

// Group fragments into lines by baseline, then left to right.
function itemsToLines(items) {
  const sorted = items.slice().sort((a, b) => b.y - a.y || a.x - b.x);
  const rows = [];
  for (const it of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row.y - it.y) <= Math.max(2, it.fs * 0.3)) row.items.push(it);
    else rows.push({ y: it.y, fs: it.fs, items: [it] });
  }
  const lines = [];
  let prevY = null;
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    let text = '';
    let endX = null;
    for (const it of row.items) {
      const gap = endX === null ? 0 : it.x - endX;
      if (endX !== null && gap > it.fs * 6) text = text.replace(/\s+$/, '') + '\t' + it.text.replace(/^\s+/, '');
      else text += it.text;
      endX = it.x + textWidth(it.text, it.fs);
    }
    text = fixChars(text).replace(/[ ]{2,}/g, ' ').trim();
    text = text
      .replace(/^\uE000\s*/, '\u2022 ')
      .replace(/[\uE000\uE001](?:\s*[\uE000\uE001])+/g, UNREADABLE)
      .replace(/\uE001/g, '[unreadable text]')
      .replace(/^(\[unreadable text\])$/, '\u2022 $1')
      .replace(/\uE000/g, (g, off, str) => {
        const before = str[off - 1] || '';
        const after = str[off + 1] || '';
        return /\s/.test(before) || /\s/.test(after) || before === '' ? '\u2013' : '\u2014';
      });
    if (!text) continue;
    if (prevY !== null && prevY - row.y > row.fs * 1.7) lines.push('');
    lines.push(text);
    prevY = row.y;
  }
  return lines;
}

async function extractPdf(buffer) {
  const bytes = new Uint8Array(buffer);
  const latin = bytesToLatin1(bytes);
  const pages = [];

  const streamRe = /stream\r?\n/g;
  let m;
  while ((m = streamRe.exec(latin)) !== null) {
    const start = m.index + m[0].length;
    const end = latin.indexOf('endstream', start);
    if (end < 0) continue;
    const dict = latin.slice(Math.max(0, m.index - 512), m.index);
    let data = bytes.subarray(start, end);
    if (/\/FlateDecode/.test(dict)) {
      try { data = await inflate(data, 'deflate'); }
      catch { try { data = await inflate(data, 'deflate-raw'); } catch { continue; } }
    }
    const content = bytesToLatin1(data);
    if (!/\bBT\b/.test(content) || !/\bET\b/.test(content)) continue;
    const lines = itemsToLines(extractItems(content).items);
    if (lines.length) pages.push(lines.join('\n'));
  }

  const text = pages.join('\n\f\n').trim();
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  if (letters < 40) throw new Error('no text layer');
  return text;
}
