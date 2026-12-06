// R15-01: the built-in decks' NOOP watch list. oracle-probe.js gives a line NOOP when the engine applied it and the probe's snap saw nothing move. For about 60 deck cards that
// is probe blindness: the generic board has no Forest in the library, no Zombie in the yard, only untapped lands, and the snap does not read tapped state, delayed draws, land plays left, Ring level...
// This file gives each such line its own small scene (the board the line needs) and a check of the real state. A line whose check passes becomes EXECUTED(watch); a line whose check fails is a real gap
// (listed in docs/coverage/DECK-WATCH-R15.md for R15-08). Tool only: no sim.js edit.
//   node tools/engine/deck-watch.js            runs every entry, prints PASS / GAP / ERROR per line
//   node tools/engine/deck-watch.js "Wood Elves"
const P = require('./oracle-probe.js'), L = require('./lib.js'), G = P.G;
const norm = P.norm;

function scene(name, extras) {
  const card = L.db().byName.get(name);
  const ex = (extras || []).map(n => L.db().byName.get(n)).filter(Boolean).map(c => Object.assign({}, c, { qty: 1 }));
  const deck = G.buildDeck(P.base.cards.slice(0, 40).concat(P.fillCards(), ex, [Object.assign({}, card, { qty: 1 })]), P.base.tokens);
  const mine = deck.unique.find(c => c.name === name);
  const { g, b, refresh } = P.setup(deck, 3);
  const by = n => deck.unique.find(c => c.name === n);
  const S = { g, b, deck, mine, refresh, ev: [] };
  S.put = (who, n, o) => { const c = by(n); if (!c) throw new Error('no card ' + n); const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: c }, o || {}, []); if (p) { p.sick = false; p.enteredTurn = 1; } return p; };
  S.yard = (who, n) => { who.graveyard.push({ iid: who.nextIid++, card: by(n) }); };
  S.hand = (who, n) => { const i = { iid: who.nextIid++, card: by(n) }; who.hand.push(i); return i; };
  S.top = (who, n) => { who.library.unshift({ iid: who.nextIid++, card: by(n) }); };
  S.count = (who, n) => who.battlefield.filter(p => p.card.name === n).length;
  S.inst = null;
  S.cast = () => { S.inst = { iid: g.nextIid++, card: mine }; g.hand.push(S.inst); const ev = G.castCard(g, S.inst, true) || []; S.ev.push(...ev); return ev; };
  S.castPaid = () => { S.inst = { iid: g.nextIid++, card: mine }; g.hand.push(S.inst); const ev = G.castCard(g, S.inst, false) || []; S.ev.push(...ev); return ev; };          // a paid cast: "the amount of mana spent to cast" is 0 on a free cast
  S.perm = () => g.battlefield.find(p => p.card === mine);
  S.enter = () => { const p = S.put(g, name); S.ev.push(...[]); return p; };
  S.ab = i => { const p = S.perm(); p.tapped = false; p.sick = false; const ev = G.useAbility(g, p, i) || []; S.ev.push(...ev); return ev; };
  S.abOk = i => { const m = G.abilityMenu(g, S.perm())[i]; return m && m.ok ? '' : 'ability ' + i + ' not usable: ' + (m && m.why); };
  S.bf = (who, n) => who.battlefield.find(p => p.card.name === n);
  S.landsTapped = who => who.battlefield.filter(p => p.asLand && p.tapped).length;
  S.tapAll = () => g.battlefield.forEach(p => { if (p.asLand) p.tapped = true; });
  S.pt = (who, p) => G.powerOf(who, p) + '/' + G.toughnessOf(who, p);
  S.kw = (who, p, k) => G.hasKw(who, p, k);
  S.noteHas = re => S.ev.some(e => e && e.text && re.test(e.text));
  return S;
}

// Each entry: card, line (regex on the Oracle line), extras (card names added to the deck), run(S) -> '' when the check passes (a short proof string is returned as { ok: 'text' }), or a reason string for a gap.
const ok = t => ({ ok: t });
const W = [];
const add = (card, line, extras, run) => W.push({ card, line, extras, run });

module.exports = { scene, W, add, ok, G, L, P, norm };
require('./deck-watch-entries.js');
require('./deck-watch-pre-w1c.js');          // PRE-W1C: probe scenes for precon wave 1 part C
const results = (only) => {
  const out = [];
  for (const w of W) {
    if (only && w.card !== only) continue;
    let r;
    try { const S = scene(w.card, w.extras); r = w.run(S, G); } catch (e) { r = { error: String(e && e.stack || e).split('\n').slice(0, 3).join(' < ').slice(0, 300) }; }
    out.push({ card: w.card, line: w.line, verdict: r && r.ok ? 'EXECUTED(watch)' : r && r.error ? 'ERROR' : 'GAP', note: r && (r.ok || r.error) || r });
  }
  return out;
};
module.exports.results = results;
if (require.main === module) {
  G.setOracleLog(true);
  const only = process.argv[2];
  for (const r of results(only)) console.log(`${r.verdict.padEnd(16)} ${r.card} | ${String(r.line).slice(0, 60)} :: ${r.note}`);
}
require('./deck-watch-pre-w2e.js');          // PRE-W2E: probe scenes for precon wave 2 (arm-for-battle, token-triumph)
