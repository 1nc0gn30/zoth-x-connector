/**
 * X thread splitter: chops long composer text into numbered 280-char posts.
 * Browser: <script src="threader.js"></script> exposes window.XThreader.
 * Node: require('./threader.js') returns the same API (unit-tested).
 * Numbering suffix " (i/n)" is reserved inside the limit so no part overflows.
 * Caps: 25 parts max, 7000 chars input max; overlong words are hard-split.
 * Pure functions — no DOM, no network, no secrets.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.XThreader = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LIMIT = 280;
  var MAX_PARTS = 25;
  var MAX_INPUT = 7000;

  function wordsOf(text) {
    return String(text == null ? '' : text).split(/\s+/).filter(Boolean);
  }

  function suffixLen(i, n) {
    return (' (' + i + '/' + n + ')').length;
  }

  function splitThread(text, limit) {
    var lim = (typeof limit === 'number' && limit >= 20 && limit <= 500) ? Math.floor(limit) : LIMIT;
    var words = wordsOf(String(text == null ? '' : text).slice(0, MAX_INPUT));
    if (!words.length) return [];
    // Greedy pack with the worst-case suffix reserved, then renumber exactly.
    var parts = [];
    var cur = '';
    var reserve = suffixLen(MAX_PARTS, MAX_PARTS);
    for (var w = 0; w < words.length && parts.length < MAX_PARTS; w++) {
      var word = words[w];
      while (word.length > lim - reserve - 1 && parts.length < MAX_PARTS) {
        var take = lim - reserve - 1;
        if (cur) { parts.push(cur); cur = ''; }
        parts.push(word.slice(0, take));
        word = word.slice(take);
      }
      if (parts.length >= MAX_PARTS) break;
      var add = (cur ? ' ' : '') + word;
      if ((cur + add).length > lim - reserve) {
        if (cur) parts.push(cur);
        cur = word;
      } else {
        cur = cur + add;
      }
      cur = cur.trim();
    }
    if (cur && parts.length < MAX_PARTS) parts.push(cur);
    var n = parts.length;
    return parts.map(function (p, i) { return p + ' (' + (i + 1) + '/' + n + ')'; });
  }

  function threadStats(parts) {
    var list = Array.isArray(parts) ? parts : [];
    var over = 0;
    for (var i = 0; i < list.length; i++) {
      if (String(list[i]).length > LIMIT) over++;
    }
    return { count: list.length, overLimit: over, withinLimit: over === 0 };
  }

  return {
    LIMIT: LIMIT,
    MAX_PARTS: MAX_PARTS,
    splitThread: splitThread,
    threadStats: threadStats
  };
});
