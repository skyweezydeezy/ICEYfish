// shared scene helpers of the CT51 tests (teach-ct51*.test.js): a deck of the cards under test, bare games, a two-player duel, a seated person (g.ask)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const find = n => { const c = L.db().byName.get(n) || L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
module.exports = function (NAMES) {
  const deck = G.buildDeck([...new Set(NAMES.concat(['Sol Ring', 'Mind Stone', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Rhystic Study', 'Memnite', 'Lightning Bolt', 'Counterspell', 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest']))].map(find), []);
  let pass = 0, fail = 0;
  const X = { G, D, L, deck, pass: () => pass, fail: () => fail };
  X.check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
  X.by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
  X.bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
  X.inst = (g, n) => ({ iid: g.nextIid++, card: X.by(n) });
  X.putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, X.inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
  X.lands = (g, k, n) => { for (let i = 0; i < k; i++) X.putOn(g, n || 'Swamp'); };
  X.T = (name, fn) => { try { fn(); } catch (e) { X.check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
  X.seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
  X.duel = () => { const a = X.bare(3), b = X.bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
  X.cast = (g, n, force) => { const i = X.inst(g, n); g.hand.push(i); const ev = G.castCard(g, i, force) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; };
  X.has = (g, p) => g.battlefield.includes(p); X.inGy = (g, n) => g.graveyard.some(i => i.card.name === n); X.inEx = (g, n) => g.exile.some(i => i.card.name === n); X.inHand = (g, n) => g.hand.some(i => i.card.name === n);
  X.names = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).join();
  X.isC = q => /Creature/.test(q.card.type_line || '');
  X.offered = (g, n) => { let opts = null; X.seated(g, (d, q) => { if (d.kind === 'target' && !opts) opts = (d.options || []).map(o => (o && o.card ? o.card.name : String(o))); }, () => { X.cast(g, n, true); }); return opts; };
  X.big = g => X.putOn(g, 'Wurmcoil Engine'); X.small = g => X.putOn(g, 'Llanowar Elves'); X.angel = g => X.putOn(g, 'Serra Angel');
  X.done = () => { console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0); };
  return X;
};
