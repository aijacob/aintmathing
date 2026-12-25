import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { deflateRawSync, deflateSync } from 'node:zlib';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check } from '../src/index.js';
import { md5, rc4, sha256, sha512, aesDecrypt, aesEncrypt } from '../src/pdf/crypt.js';

const bin = fileURLToPath(new URL('../bin/aintmathing.js', import.meta.url)), fixture = (n) => new Uint8Array(readFileSync(new URL(`./fixtures/${n}.pdf`, import.meta.url)));
const run = (args, opt = {}) => { const r = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: opt.cwd, env: { ...process.env, FORCE_COLOR: '0', GITHUB_ACTIONS: opt.gh ? 'true' : '' } }); return { code: r.status, out: r.stdout + r.stderr }; };
const quick = (ms, fn) => { const t = Date.now(), r = fn(); assert.ok(Date.now() - t < ms, `${Date.now() - t} ms`); return r; };

/** A zip file from names and contents, enough for the reader. */
function zip(files) {
  const parts = [], dir = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text), data = deflateRawSync(raw), n = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, data); dir.push(c, n); at += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(dir), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(dir.length / 2, 8); end.writeUInt16LE(dir.length / 2, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}
const word = (body) => zip({ '[Content_Types].xml': '<Types/>', '_rels/.rels': '<Relationships><Relationship Id="a" Type="x/officeDocument" Target="word/document.xml"/></Relationships>', 'word/document.xml': `<w:document><w:body>${body}</w:body></w:document>` });

test('small files that unpack into huge ones are refused, not opened', () => {
  const r = quick(20000, () => check(word('<w:p>'.repeat(4e6)), { name: 'bomb.docx' }));
  assert.equal(r.status, 'blocked'); assert.match(r.message, /too big/);
  const z = deflateSync(Buffer.alloc(120e6, 48)), kids = Array.from({ length: 20 }, (_, i) => i + 10);
  const pdf = Buffer.concat([Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 20/Kids[${kids.map((k) => `${k} 0 R`).join(' ')}]>>endobj\n3 0 obj<</Length ${z.length}/Filter/FlateDecode>>stream\n`), z, Buffer.from(`\nendstream endobj\n${kids.map((k) => `${k} 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Contents 3 0 R>>endobj\n`).join('')}trailer<</Root 1 0 R>>\n`)]);
  assert.equal(quick(30000, () => check(new Uint8Array(pdf), { name: 'bomb.pdf' })).status, 'blocked');
});
test('a PDF page with millions of letters is skipped and reported', () => {
  const body = deflateSync(Buffer.from(`BT /F1 9 Tf 10 10 Td ${'(AAAAAAAAAAAAAAAAAAAA)Tj '.repeat(1e5)}ET`)).toString('latin1');
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 400]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${body.length}/Filter/FlateDecode>>\nstream\n${body}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  const pdf = Buffer.from(`%PDF-1.4\n${objs.map((o, i) => `${i + 1} 0 obj\n${o}\nendobj\n`).join('')}trailer\n<</Root 1 0 R>>\n%%EOF`, 'latin1');
  assert.match(check(new Uint8Array(pdf), { name: 'letters.pdf' }).notes.join(), /too much on it/);
});
test('tables built to be slow stay within the time limit', () => {
  const t = `| ${'h |'.repeat(30)}\n|${'---|'.repeat(30)}\n${Array.from({ length: 2900 }, (_, i) => `| ${i % 8 ? 'x' : 'Total'} |${Array.from({ length: 29 }, (_, k) => ` ${(i * k) % 977} |`).join('')}`).join('\n')}`;
  const r = quick(9000, () => check(`${t}\n\nand\n\n${t}`, { time: 100 }));
  assert.match(r.notes.join(), /took too long/);
});
test('a long indented block is read once, not once per line', () => quick(3000, () => check('\t<li>a  <b>b</b></li>\n'.repeat(6000))));
test('control codes in a document do not reach the terminal', () => {
  const bad = '\u001b[2J\u001b]0;gotcha\u0007', r = check(`| Item | Cost |\n|---|---|\n| A${bad} | 1,200 |\n| B | 3,400 |\n| C | 800 |\n| Total${bad} | 4,600 |`);
  assert.equal(r.findings.length, 1);
  for (const f of r.findings) for (const v of [f.title, f.math, f.hint, f.where]) assert.doesNotMatch(v ?? '', /[\u0000-\u001f\u007f-\u009f]/);
});
test('names cannot smuggle commands into a build log', { skip: process.platform === 'win32' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'aint-'));
  try {
    writeFileSync(join(dir, '::add-mask::x.md'), '15 x 480 = 7,300'); writeFileSync(join(dir, 'a,b:c.md'), '15 x 480 = 7,300');
    const { out } = run(['.'], { cwd: dir, gh: true }), commands = out.split('\n').filter((l) => l.trimStart().startsWith('::'));
    assert.equal(commands.length, 2); for (const c of commands) assert.match(c, /^::error file=[^:]*,line=1,title=[^:]*::/);
  } finally { rmSync(dir, { recursive: true }); }
});
test('shortcuts that lead in circles or nowhere do not stop a folder check', { skip: process.platform === 'win32' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'aint-'));
  try {
    mkdirSync(join(dir, 'sub')); symlinkSync('..', join(dir, 'sub/up')); symlinkSync('/nowhere/at/all', join(dir, 'gone.md')); writeFileSync(join(dir, 'sub/ok.md'), '15 x 480 = 7,300');
    const { code, out } = run([dir]); assert.equal(code, 1); assert.equal(out.match(/That makes/g).length, 1);
  } finally { rmSync(dir, { recursive: true }); }
});
test('protected PDFs that open without a password are read, others stay closed', () => {
  for (const n of ['rc4-128', 'aes-128', 'aes-256']) assert.deepEqual(check(fixture(n), { name: 'x.pdf', debug: true }).findings.map((f) => f.id).sort(), ['line', 'tax', 'weekday'], n);
  const r = check(fixture('password'), { name: 'x.pdf' }); assert.equal(r.status, 'blocked'); assert.match(r.message, /password/);
});
test('the ciphers and hashes agree with the ones in Node', () => {
  const hex = (b) => Buffer.from(b).toString('hex');
  for (const n of [0, 1, 55, 56, 63, 64, 111, 112, 200]) {
    const m = crypto.randomBytes(n);
    for (const [name, fn] of [['md5', md5], ['sha256', sha256], ['sha512', sha512], ['sha384', (x) => sha512(x, true)]]) assert.equal(hex(fn(m)), crypto.createHash(name).update(m).digest('hex'), `${name} ${n}`);
  }
  for (const size of [16, 32]) {
    const key = crypto.randomBytes(size), iv = crypto.randomBytes(16), m = crypto.randomBytes(80), c = crypto.createCipheriv(`aes-${size * 8}-cbc`, key, iv), e = Buffer.concat([c.update(m), c.final()]);
    assert.equal(hex(aesDecrypt(key, e, iv)), hex(m)); assert.equal(hex(aesEncrypt(key, m, iv)), hex(e.subarray(0, 80)));
  }
  assert.equal(hex(rc4(Buffer.from('Key'), Buffer.from('Plaintext'))), 'bbf316e8d940af0ad3');
});
