// Second Breakfast deck: goldfish games 1-150 of 300 run without errors, and the goldfish win rate by turn 10 (part of second-breakfast.test.js).
// (Split out of second-breakfast.test.js so each file runs well under 60 s: its header and helpers are copied so this file runs alone.)
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const load = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', f), 'utf8'));
const SB = load('second-breakfast-loaded.json'), V = load('veyran-loaded.json'), F = load('frodo-loaded.json');
V.cards.find(c => /Veyran/.test(c.name)).commander = true;
const deck = G.buildDeck(SB.cards, SB.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name.startsWith(n));
const fresh = (mirror) => {
  const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.library = g.library.slice(0, 60);
  if (!mirror) return g;
  const b = G.newGame(deck, O, 4); b.turn = 6; b.command = []; b.hand = []; b.library = b.library.slice(0, 60); G.linkMatch(g, b); return g;
};
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: typeof n === 'string' ? by(n) : n }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: typeof n === 'string' ? by(n) : n });
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G']), floating: true }); };
const rainbow = deck.unique.find(c => c.a.isLand && c.a.produce && c.a.produce.colors.size >= 2 && !c.a.entersTapped && !c.a.tapCond && !c.a.fetch);
const lands = (g, n) => { for (let i = 0; i < n; i++) { const p = G.enter(g, { iid: g.nextIid++, card: rainbow }, {}); p.tapped = false; p.enteredTurn = 1; } };
const soldier = { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' };
const tokens = (g, n) => G.createTokens(g, soldier, n, [], null);
const food = g => G.createTokens(g, { type: 'token', n: 1, creature: false, artifact: true, name: 'Food' }, 1, [], null);


let thr = 0; for (let i = 0; i < 150; i++) { try { G.simulate(deck, O, 700 + i); } catch (e) { thr++; if (thr < 3) console.log(e.stack); } }
check('150 goldfish games with this deck run without errors (games 1-150 of 300; seeds 700-849)', thr === 0, thr);
const mc = G.monteCarlo(SB.cards, Object.assign({}, O, { turns: 10 }), 500, 5, null, SB.tokens);
const killBy10 = mc.kill.slice(0, 10).reduce((a, b) => a + b, 0);
check('the goldfish wins with this deck by turn 10 in many games', killBy10 > 0.4 && mc.errors === 0, `${(killBy10 * 100).toFixed(0)}%, errors ${mc.errors}`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
