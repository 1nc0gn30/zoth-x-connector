/**
 * Zoth X Connector shareable draft links (pure, no DOM).
 *
 * Encodes a post draft into a shareable query string (?draft=&handle=)
 * and parses it back with strict allowlists. Prefill only — never posts,
 * never touches secrets (config/token fields are never encoded).
 *
 * UMD: works as window.XShare in the browser and as a CommonJS module
 * under node for unit tests (including "type":"module" repos, where the
 * API is read off globalThis after a side-effect require).
 */
(function (factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof globalThis !== 'undefined') globalThis.XShare = api;
  else if (typeof self !== 'undefined') self.XShare = api;
}(function () {
  'use strict';

  function isValidHandle(s) {
    return typeof s === 'string' && /^[A-Za-z0-9_]{1,15}$/.test(s);
  }

  function isValidDraft(s) {
    if (typeof s !== 'string') return false;
    if (s.length < 1 || s.length > 280) return false;
    // eslint-disable-next-line no-control-regex
    return !/[\x00-\x1f\x7f]/.test(s);
  }

  function parseDraftView(search) {
    var p;
    try {
      p = new URLSearchParams(search || '');
    } catch (e) {
      return null;
    }
    var out = {};
    if (p.has('handle')) {
      var h = p.get('handle');
      if (isValidHandle(h)) out.handle = h;
    }
    if (p.has('draft')) {
      var t = p.get('draft');
      if (isValidDraft(t)) out.draft = t;
    }
    return Object.keys(out).length ? out : null;
  }

  function buildDraftQuery(o) {
    var p = new URLSearchParams();
    o = o || {};
    if (isValidHandle(o.handle)) p.set('handle', o.handle);
    if (isValidDraft(o.draft)) p.set('draft', o.draft);
    return p.toString() ? '?' + p.toString() : '';
  }

  return {
    isValidHandle: isValidHandle,
    isValidDraft: isValidDraft,
    parseDraftView: parseDraftView,
    buildDraftQuery: buildDraftQuery
  };
}));
