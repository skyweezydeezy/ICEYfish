// T-144 group L: autopilot routines (tribeAbilities, batch4Abilities, attackStepAbilities): the cost is paid at once and the effect goes on the stack; a seated opponent can respond.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Forest', 'Benthic Biomancer', 'Survival of the Fittest', 'Hedron Archive', 'Mystic Forge', 'Staff of Compleation', 'Bristly Bill, Spine Sower', 'Phyrexian Reclamation', 'Expedition Map', 'Sterling Grove', 'Whip of Erebos', 'Hullbreaker Horror', 'Redirect Lightning', 'Murder', 'Lightning Bolt', 'Wurmcoil Engine', 'Serra Angel', 'Shivan Dragon', 'Mountain', 'Swamp', 'Island', 'Sol Ring', 'Llanowar Elves', 'Young Pyromancer', 'Ajani, the Greathearted'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };


const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const on = (x, extra) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }, extra || {}); };




// one scene: a card with its ability on the board, the autopilot (castPhase) activates it, the seated opponent is asked at the stack step
const scene = (title, name, setup, state, expectAsk, expectAfter) => T(title, () => {
  const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt'));
  a.activeTurn = true; b.activeTurn = false; a.turn = 6;
  const ctx = setup(a, name); let seen = null;
  seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = state(a, ctx); return undefined; }, () => { G.castPhase(a); });
  check(title + ': the opponent was asked at the stack step', !!seen);
  check(title + ': cost paid, effect not yet (' + JSON.stringify(seen) + ')', !!seen && expectAsk(seen, ctx));
  check(title + ': effect happened afterwards', expectAfter(a, ctx));
  const [a2, b2] = match2(); a2.opts.priority = false; b2.opts.priority = false; lands(b2, 3, 'Mountain'); b2.hand.push(inst(b2, 'Lightning Bolt')); a2.activeTurn = true; b2.activeTurn = false; a2.turn = 6;
  const c2 = setup(a2, name); const qs = seated(b2, null, () => { G.castPhase(a2); });
  check(title + ' (priority off): no priority question', qs.filter(x => x.d.kind === 'priority' && x.d.step === 'stack').length === 0);
  check(title + ' (priority off): effect happened in one piece', expectAfter(a2, c2));
});
const handN = a => a.hand.length;
scene('Hedron Archive: sacrifice for two cards', 'Hedron Archive',
  (a, n) => { const p = putOn(a, n); lands(a, 4, 'Mountain'); a.hand = []; return { p, h0: 0 }; },
  (a, c) => ({ onBf: a.battlefield.includes(c.p), hand: handN(a) }),
  (s, c) => !s.onBf && s.hand === c.h0,
  (a, c) => !a.battlefield.includes(c.p) && handN(a) === c.h0 + 2);
scene('Staff of Compleation: pay 4 life, draw', 'Staff of Compleation',
  (a, n) => { const p = putOn(a, n); a.life = 40; a.hand = []; return { p, l0: 40 }; },
  (a, c) => ({ life: a.life, hand: handN(a), tapped: c.p.tapped }),
  (s, c) => s.life === c.l0 - 4 && s.tapped && s.hand === 0,
  (a, c) => handN(a) === 1);
scene('Mystic Forge: pay 1 life, exile the top card', 'Mystic Forge',
  (a, n) => { const p = putOn(a, n); a.life = 40; a.library = a.library.filter(i => !i.card.a.isLand); a.library.unshift(inst(a, 'Serra Angel')); const top = a.library[0]; a.hand = []; return { p, top, ex0: a.exile.length }; },
  (a, c) => ({ life: a.life, ex: a.exile.length, tapped: c.p.tapped }),
  (s, c) => s.life === 39 && s.tapped && s.ex === c.ex0,
  (a, c) => a.exile.includes(c.top));
scene('Phyrexian Reclamation: pay life, return a creature card', 'Phyrexian Reclamation',
  (a, n) => { const p = putOn(a, n); lands(a, 4, 'Swamp'); a.life = 40; a.hand = []; const c = inst(a, 'Wurmcoil Engine'); a.graveyard = [c]; return { p, c }; },
  (a, c) => ({ life: a.life, inYard: a.graveyard.includes(c.c), hand: a.hand.includes(c.c) }),
  (s, c) => s.life < 40 && s.inYard && !s.hand,
  (a, c) => a.hand.includes(c.c) && !a.graveyard.includes(c.c));
scene('Whip of Erebos: reanimate with haste', 'Whip of Erebos',
  (a, n) => { const p = putOn(a, n); lands(a, 5, 'Swamp'); a.hand = []; const c = inst(a, 'Wurmcoil Engine'); a.graveyard = [c]; return { p, c }; },
  (a, c) => ({ tapped: c.p.tapped, inYard: a.graveyard.includes(c.c) }),
  (s, c) => s.tapped && s.inYard,
  (a, c) => a.battlefield.some(q => q.inst === c.c || q.card === c.c.card) && !a.graveyard.includes(c.c));
scene('Benthic Biomancer: adapt', 'Benthic Biomancer',
  (a, n) => { const p = putOn(a, n); lands(a, 4, 'Island'); a.hand = []; return { p }; },
  (a, c) => ({ counters: c.p.counters || 0, tapped: a.battlefield.filter(q => q.asLand && q.tapped).length }),
  (s, c) => s.counters === 0 && s.tapped >= 2,
  (a, c) => c.p.counters === 1);
scene('Survival of the Fittest: discard, search for a creature', 'Survival of the Fittest',
  (a, n) => { const p = putOn(a, n); lands(a, 3, 'Forest'); const sp = inst(a, 'Young Pyromancer'); a.hand = [sp]; return { p, sp }; },
  (a, c) => ({ inYard: a.graveyard.includes(c.sp), hand: a.hand.length }),
  (s, c) => s.inYard && s.hand === 0,
  (a, c) => a.hand.length === 1 && a.graveyard.includes(c.sp));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
