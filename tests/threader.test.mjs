import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await import('../public/threader.js');
const { splitThread, threadStats, LIMIT, MAX_PARTS } = globalThis.XThreader;

test('short text stays a single unnumbered-suffix part', () => {
  const parts = splitThread('hello world');
  assert.equal(parts.length, 1);
  assert.ok(parts[0].endsWith('(1/1)'));
  assert.ok(parts[0].length <= LIMIT);
});

test('long text splits on word boundaries with exact numbering inside limit', () => {
  const text = Array(60).fill('lorem').join(' ');
  const parts = splitThread(text);
  assert.ok(parts.length > 1);
  const st = threadStats(parts);
  assert.equal(st.withinLimit, true);
  assert.equal(st.overLimit, 0);
  parts.forEach((p, i) => {
    assert.ok(p.endsWith(`(${i + 1}/${parts.length})`), `bad suffix: ${p.slice(-8)}`);
    assert.ok(p.length <= LIMIT, `part ${i} overflows: ${p.length}`);
  });
  const rejoined = parts.map((p) => p.replace(/ \(\d+\/\d+\)$/, '')).join(' ');
  assert.equal(rejoined, text);
});

test('overlong words hard-split and caps hold under hostile input', () => {
  const parts = splitThread('a'.repeat(900));
  assert.ok(parts.length > 1 && parts.length <= MAX_PARTS);
  assert.equal(threadStats(parts).withinLimit, true);
  assert.deepEqual(splitThread(''), []);
  assert.deepEqual(splitThread(null), []);
  assert.deepEqual(splitThread('   '), []);
  const capped = splitThread('word '.repeat(5000));
  assert.ok(capped.length <= MAX_PARTS);
  const evil = splitThread('<script>alert(1)</script> '.repeat(40));
  assert.ok(evil.every((p) => p.length <= LIMIT));
});

test('composer wires the splitter with textContent-only rendering', () => {
  for (const f of ['public/threader.js', 'public/app.js', 'public/index.html', 'public/style.css']) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), `missing ${f}`);
  }
  const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
  for (const needle of ['threader.js', 'btnThread', 'threadPreview', 'Split into Thread']) {
    assert.ok(html.includes(needle), `index.html missing: ${needle}`);
  }
  const app = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8');
  for (const needle of ['renderThreadPreview', 'XThreader.splitThread', 'threadStats', 'Copy Thread Text', 'Copy post', 'copy-part', 'dataset.part']) {
    assert.ok(app.includes(needle), `app.js missing: ${needle}`);
  }
  const renderStart = app.indexOf('function renderThreadPreview');
  const renderEnd = app.indexOf('\nconst threadBtn', renderStart);
  const renderSpan = app.slice(renderStart, renderEnd === -1 ? undefined : renderEnd);
  assert.ok(!/\.innerHTML\s*=(?!=)/.test(renderSpan), 'preview must use textContent, never innerHTML');
});
