import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('../public/x_share.js');
const XShare = globalThis.XShare;

test('isValidHandle accepts X handles, rejects junk', () => {
  assert.equal(XShare.isValidHandle('zothstudio'), true);
  assert.equal(XShare.isValidHandle('a'), true);
  assert.equal(XShare.isValidHandle('user_123'), true);
  assert.equal(XShare.isValidHandle('toolonghandle123456'), false);
  assert.equal(XShare.isValidHandle('has space'), false);
  assert.equal(XShare.isValidHandle('has-dash'), false);
  assert.equal(XShare.isValidHandle(''), false);
  assert.equal(XShare.isValidHandle(null), false);
});

test('isValidDraft accepts 1-280 chars, rejects control chars', () => {
  assert.equal(XShare.isValidDraft('Hello world'), true);
  assert.equal(XShare.isValidDraft('x'.repeat(280)), true);
  assert.equal(XShare.isValidDraft('x'.repeat(281)), false);
  assert.equal(XShare.isValidDraft(''), false);
  assert.equal(XShare.isValidDraft('line\nbreak'), false);
  assert.equal(XShare.isValidDraft(null), false);
});

test('parseDraftView reads handle+draft, drops invalid', () => {
  assert.deepEqual(
    XShare.parseDraftView('?handle=zothstudio&draft=' + encodeURIComponent('Hello X!')),
    { handle: 'zothstudio', draft: 'Hello X!' }
  );
  assert.equal(XShare.parseDraftView('?handle=bad-handle!&draft='), null);
  assert.deepEqual(XShare.parseDraftView('?draft=' + encodeURIComponent('Just text')), { draft: 'Just text' });
  assert.equal(XShare.parseDraftView(''), null);
});

test('buildDraftQuery round-trips through parseDraftView', () => {
  const o = { handle: 'zothstudio', draft: 'Shipping v1.2.0 today' };
  assert.deepEqual(XShare.parseDraftView(XShare.buildDraftQuery(o)), o);
});

test('buildDraftQuery never encodes secrets (handle/draft only)', () => {
  const q = XShare.buildDraftQuery({ handle: 'zothstudio', draft: 'hi', token: 'SECRET', cfgAccessSecret: 'SECRET' });
  assert.ok(!q.includes('SECRET'));
  assert.ok(!q.includes('token'));
  assert.ok(q.includes('handle=zothstudio'));
});
