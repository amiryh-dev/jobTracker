// Dependency-free resume file extraction.
// Reads .pdf (text-based) and .docx using the browser's built-in DecompressionStream,
// so we never add npm packages (CI runs `npm ci` and would break on a stale lockfile).

const utf8 = new TextDecoder('utf-8');

export async function fileToText(file) {
  const name = (file.name || '').toLowerCase();
  const buf = await file.arrayBuffer();
  if (name.endsWith('.pdf')) return extractPdf(buf);
  if (name.endsWith('.docx')) return extractDocx(buf);
  if (name.endsWith('.doc')) {
    const err = new Error('legacy-doc');
    throw err;
  }
  // txt, md, rtf, json, csv ...
  return utf8.decode(buf);
}

async function inflate(bytes, format) {
  const ds = new DecompressionStream(format);
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// ---- DOCX: it's a zip; pull word/document.xml and strip the markup ----
async function extractDocx(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Find End Of Central Directory record (scan backwards).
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
  const lNameLen = view.getUint16(lo + 26, true);
  const lExtraLen = view.getUint16(lo + 28, true);
  const dataStart = lo + 30 + lNameLen + lExtraLen;
  let data = bytes.subarray(dataStart, dataStart + target.compSize);
  if (target.method === 8) data = await inflate(data, 'deflate-raw');

  const xml = utf8.decode(data);
  const paragraphs = xml.split(/<\/w:p>/);
  const text = paragraphs
    .map((p) => {
      const runs = [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]);
      return runs.join('');
    })
    .join('\n');
  return decodeEntities(text);
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}

// ---- PDF: inflate content streams and pull the text operators ----
async function extractPdf(buffer) {
  const bytes = new Uint8Array(buffer);
  const latin = bytesToLatin1(bytes);
  const chunks = [];

  const streamRe = /stream\r?\n/g;
  let m;
  while ((m = streamRe.exec(latin)) !== null) {
    const start = m.index + m[0].length;
    const end = latin.indexOf('endstream', start);
    if (end < 0) continue;
    // Look at the dictionary just before the stream keyword for /FlateDecode.
    const dictStart = Math.max(0, m.index - 512);
    const dict = latin.slice(dictStart, m.index);
    const raw = bytes.subarray(start, end);
    let contentBytes = raw;
    if (/\/FlateDecode/.test(dict)) {
      try { contentBytes = await inflate(raw, 'deflate'); }
      catch { try { contentBytes = await inflate(raw, 'deflate-raw'); } catch { continue; } }
    }
    const content = bytesToLatin1(contentBytes);
    const text = pullText(content);
    if (text.trim()) chunks.push(text);
  }

  const out = chunks.join('\n').replace(/[ \t]+/g, ' ').trim();
  if (!out) throw new Error('no text layer');
  return out;
}

function pullText(content) {
  const parts = [];
  // (text) Tj  and  [ ... ] TJ arrays
  const re = /\(((?:\\.|[^\\()])*)\)\s*(Tj|TJ|')|\[((?:[^\[\]]|\\.)*)\]\s*TJ/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    if (m[1] !== undefined) parts.push(unescapePdf(m[1]));
    else if (m[3] !== undefined) {
      const inner = m[3];
      const strs = [...inner.matchAll(/\(((?:\\.|[^\\()])*)\)/g)].map((x) => unescapePdf(x[1]));
      parts.push(strs.join(''));
    }
  }
  return parts.join(' ');
}

function unescapePdf(s) {
  return s
    .replace(/\\([nrtbf()\\])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' }[c] || c))
    .replace(/\\([0-7]{1,3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
}

function bytesToLatin1(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return s;
}
