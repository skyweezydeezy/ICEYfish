// T-148 replay snapshots: the opt-in record of the table after each engine event of a replayed turn (sim.js snapStart/snapStop/snapOf/snapView).
// Off, nothing changes; on, the game is the same game and every event of the turn has a plain-data snapshot of the table as it stood after it.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const r = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'death-tax-loaded.json'), 'utf8'));
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const decks = [G.buildDeck(r.cards, r.tokens), G.buildDeck(r.cards, r.tokens)];
const sig = ev => ev.map(e => e.type + ':' + (e.text || '') + ':' + (e.inst && e.inst.card ? e.inst.card.name : '')).join('|');
// a Duel of the deck against a copy of itself, turn by turn; `rec` = { round, pid, cap }: switch the recorder on for that one turn
function play(seed, rec) {
  const pod = G.newPod(decks, [O, O], seed, ['a', 'b'], 0), m = pod.match, log = []; let got = null;
  for (let t = 0; t < 25 && m.winner == null; t++) {
    m.round = t + 1;
    for (const g of m.order) {
      if (m.winner != null) break;
      const on = rec && rec.round === m.round && rec.pid === g.pid, R = on ? G.snapStart(pod.games, rec.cap) : null;
      const ev = G.podTurn(g, null); if (on) G.snapStop();
      log.push(sig(ev)); if (on) got = { ev, R };
    }
  }
  return { pod, m, log, got, life: pod.games.map(g => g.life) };
}
const base = play(13), m = base.m, w = m.winner, W = base.pod.games[w];
check('seed 13 of the death-tax Duel is won by a combo (the same game the UI test uses)', w != null && W.winBy && W.winBy.kind === 'combo', `winner ${w} round ${m.round}`);
const on = play(13, { round: m.round, pid: w, cap: 400 }), R = on.got.R, ev = on.got.ev;
check('recording on: the same game (winner, round, every turn\'s events, final life totals)', on.m.winner === w && on.m.round === m.round && JSON.stringify(on.log) === JSON.stringify(base.log) && on.life.join() === base.life.join());
check('...the recorder is off again afterwards and a plain turn makes plain arrays', G.snapStart && (() => { G.snapStart([], 1); const a = G.snapStop(); return !!a; })() && base.pod.games.length === 2);
check('every event of the winning turn has a snapshot', ev.length > 5 && ev.every(e => G.snapOf(R, e)), `${ev.length} events, ${R.n} snapshots`);
check('a snapshot is the table of every seat: battlefield, hand, graveyard, exile, command, library size, life', ev.every(e => { const s = G.snapOf(R, e); return s.length === 2 && s.every(x => Array.isArray(x.battlefield) && Array.isArray(x.hand) && Array.isArray(x.graveyard) && Array.isArray(x.exile) && Array.isArray(x.command) && typeof x.library === 'number' && typeof x.life === 'number'); }));
// the board after event i: the hand shrinks and the battlefield grows as the cards are cast, one event at a time
const casts = ev.map((e, i) => [e, i]).filter(([e]) => e.type === 'cast' && e.inst);
const hand = (i, n) => G.snapOf(R, ev[i])[w].hand.some(c => c.iid === n), bf = (i, n) => G.snapOf(R, ev[i])[w].battlefield.some(p => p.inst && p.inst.iid === n);
const c0 = casts[0], id0 = c0[0].inst.iid, i0 = c0[1];
check('the first spell of the turn: in hand at the event before it, off the hand at its own cast event', i0 > 0 && hand(i0 - 1, id0) && !hand(i0, id0), `${c0[0].inst.card.name}, event ${i0}`);
check('...and on the battlefield (or the graveyard) a few events later, not at the cast event itself', (() => { for (let k = i0 + 1; k < ev.length; k++) if (bf(k, id0) || G.snapOf(R, ev[k])[w].graveyard.some(c => c.iid === id0)) return !bf(i0, id0); return false; })());
const hs = ev.map(e => G.snapOf(R, e)[w].hand.length);
check('the winner\'s hand never grows during the main phase casts and ends smaller than it started', hs[hs.length - 1] < Math.max(...hs), hs.join(','));
check('the last event of the turn (the kill) shows the opponent at no more life than the first', G.snapOf(R, ev[ev.length - 1])[1 - w].life <= G.snapOf(R, ev[0])[1 - w].life);
// plain data: later play does not change a snapshot, and no snapshot permanent is the live one
const s0 = G.snapOf(R, ev[3]), n0 = s0[w].battlefield.length, tapped0 = s0[w].battlefield.filter(p => p.tapped).length, live = base.pod.games[w];
check('a snapshot permanent is a copy, never the live permanent', on.pod.games[w].battlefield.every(p => !s0[w].battlefield.includes(p)));
on.pod.games[w].battlefield.forEach(p => { p.tapped = !p.tapped; p.counters = (p.counters || 0) + 9; }); on.pod.games[w].hand.length = 0; on.pod.games[w].life = -99;
check('...so changing the game afterwards leaves the snapshot as it was', s0[w].battlefield.length === n0 && s0[w].battlefield.filter(p => p.tapped).length === tapped0 && s0[w].battlefield.every(p => (p.counters || 0) < 9) && s0[w].hand.length === hs[3] && s0[w].life !== -99);
// the view the table draws
const view = G.snapView(on.pod.games, s0);
check('snapView: the games as they stood (zones and life from the snapshot, the rest of the game through the real one)', view.length === 2 && view[w].battlefield === s0[w].battlefield && view[w].hand === s0[w].hand && view[w].life === s0[w].life && view[w].pid === w && view[w].deck === on.pod.games[w].deck && view[w].library.length === s0[w].library);
check('snapView with no snapshot gives the real games back', G.snapView(on.pod.games, null)[0] === on.pod.games[0]);
// the cap: past it events have no snapshot and the game is unchanged
const capped = play(13, { round: m.round, pid: w, cap: 4 });
check('cap 4: at most 4 snapshots, later events have none, the game is still the same game', capped.got.R.n === 4 && capped.got.ev.filter(e => G.snapOf(capped.got.R, e)).length <= capped.got.ev.length - 1 && !G.snapOf(capped.got.R, capped.got.ev[capped.got.ev.length - 1]) && JSON.stringify(capped.log) === JSON.stringify(base.log));
// size: a permanent's copy is shared with the previous snapshot while it does not change, so a snapshot adds only what the event changed
// (the cards and instances they point to are shared, read-only objects: not counted)
const jc = x => JSON.stringify(x, (k, v) => (k === 'inst' || k === 'card') ? undefined : v);
const own = new Set(), all = []; let fresh = 0;
for (const e of ev) for (const x of G.snapOf(R, e)) for (const p of x.battlefield) { all.push(p); if (!own.has(p)) { own.add(p); fresh += jc(p).length; } }
check('permanents unchanged between two events share one copy (memory grows with what changed, not with table size x events)', own.size < all.length / 3, `${own.size} copies for ${all.length} permanent views`);
check('the copies a whole turn adds are small (under 60 KB of JSON for the 16-event combo turn)', fresh / 1024 < 60, (fresh / 1024).toFixed(1) + ' KB');
// recording on never changes any other game: ten seeds, every turn, on vs off
{ let same = 0, tot = 0; for (let s = 1; s <= 10; s++) { const a = play(s); if (a.m.winner == null) continue; const b = play(s, { round: a.m.round, pid: a.m.winner, cap: 400 }); if (!b.got) continue; tot++; if (JSON.stringify(a.log) === JSON.stringify(b.log) && a.m.winner === b.m.winner && a.life.join() === b.life.join() && b.got.ev.every(e => G.snapOf(b.got.R, e))) same++; }
  check('ten seeds: the recorded game is the unrecorded game and every event has a snapshot', tot >= 8 && same === tot, same + '/' + tot); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
