/* Wins by round: every winning Duel game the Fastest-win search finds is kept with the turn it won on, per deck, so any win can be played back by round.
   A win is { seed, first, turn, round, opp }: the same fields the Fastest-win replay (versus.js watch) needs. Pure functions; the app keeps the list in localStorage
   (isf_winseeds, per deck key). Bounded: at most PER_TURN per turn and MAX in all, the oldest kept first. Works in Node (tests) and the browser (window.ISFWinSeeds). */
(function (root) {
  'use strict';
  const PER_TURN = 12, MAX = 60;
  const same = (a, b) => a.seed === b.seed && a.first === b.first && a.opp === b.opp;
  const clean = w => w && Number.isFinite(w.seed) && (w.first === 0 || w.first === 1) && Number.isFinite(w.turn) && w.turn > 0 && w.opp ? { seed: w.seed >>> 0, first: w.first, turn: w.turn | 0, round: w.round | 0, opp: String(w.opp) } : null;
  // record(list, found): the stored list plus the new wins; duplicates dropped, bounded (earlier finds win a full slot)
  function record(list, found) {
    const out = [];
    for (const w of [].concat(list || [], found || [])) {
      const c = clean(w); if (!c || out.some(o => same(o, c))) continue;
      if (out.filter(o => o.turn === c.turn).length >= PER_TURN) continue;
      out.push(c);
    }
    // over MAX: drop from the slowest turns first, so the fast wins are never pushed out
    while (out.length > MAX) { const t = Math.max(...out.map(o => o.turn)); out.splice(out.map(o => o.turn).lastIndexOf(t), 1); }
    return out;
  }
  // rounds(list): [{ turn, n }] fastest first; only rounds that have a win
  function rounds(list) {
    const m = new Map(); for (const w of list || []) m.set(w.turn, (m.get(w.turn) || 0) + 1);
    return [...m].map(([turn, n]) => ({ turn, n })).sort((a, b) => a.turn - b.turn);
  }
  // pick(list, turn, k): the k-th (wrapping) stored win of that turn
  function pick(list, turn, k) {
    const l = (list || []).filter(w => w.turn === turn); if (!l.length) return null;
    return { win: l[((k % l.length) + l.length) % l.length], index: ((k % l.length) + l.length) % l.length, of: l.length };
  }
  const drop = (list, w) => (list || []).filter(o => !same(o, w));
  const api = { PER_TURN, MAX, record, rounds, pick, drop, same };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ISFWinSeeds = api;
})(typeof self !== 'undefined' ? self : this);
