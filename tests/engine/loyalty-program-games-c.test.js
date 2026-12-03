// Loyalty Program deck: goldfish win rate, and the first half of the 16 pairings (part of loyalty-program.test.js).
// (Split out of loyalty-program.test.js so each file runs well under 60 s: its header and helpers are copied so this file runs alone.)
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const load = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', f), 'utf8'));
const LP = load('loyalty-program-loaded.json'), SB = load('second-breakfast-loaded.json'), V = load('veyran-loaded.json'), F = load('frodo-loaded.json');
V.cards.find(c => /Veyran/.test(c.name)).commander = true;
const deck = G.buildDeck(LP.cards, LP.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name.startsWith(n));
const fresh = (mirror) => {
  const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.library = g.library.slice(0, 70);
  if (!mirror) return g;
  const b = G.newGame(deck, O, 4); b.turn = 6; b.command = []; b.hand = []; b.library = b.library.slice(0, 70); G.linkMatch(g, b); return g;
};
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: typeof n === 'string' ? by(n) : n }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: typeof n === 'string' ? by(n) : n });
const rainbow = deck.unique.find(c => c.a.isLand && c.a.produce && c.a.produce.colors.size >= 3 && !c.a.entersTapped && !c.a.tapCond && !c.a.fetch && !c.a.tapPain);
const lands = (g, n) => { for (let i = 0; i < n; i++) { const p = G.enter(g, { iid: g.nextIid++, card: rainbow }, {}); p.tapped = false; p.enteredTurn = 1; } };
const soldier = { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' };
const tokens = (g, n) => G.createTokens(g, soldier, n, [], null);
const food = g => G.createTokens(g, { type: 'token', n: 1, creature: false, artifact: true, name: 'Food' }, 1, [], null);


const mc2 = G.monteCarlo(LP.cards, Object.assign({}, O, { turns: 10 }), 400, 5, null, LP.tokens);
check('the goldfish win rate for the deck is not zero (planeswalkers, proliferate and tokens do something)', mc2.kill.slice(0, 10).reduce((a, b) => a + b, 0) > 0.05 && mc2.errors === 0, `${(mc2.kill.slice(0, 10).reduce((a, b) => a + b, 0) * 100).toFixed(0)}%`);
const decks = { LP, SB, V, F }; const names = Object.keys(decks); let errs = 0, played = 0;
for (let i = 0; i < 2; i++) for (let j = 0; j < names.length; j++) { const r = G.matchMonteCarlo(decks[names[i]].cards, decks[names[i]].tokens, decks[names[j]].cards, decks[names[j]].tokens, O, 20, 100 + i * 7 + j); errs += r.errors; played += 20; }
check('pairings of the four decks, first deck LP+SB against all four (8 pairings): play 20 matches each without errors', errs === 0, `${played} matches, ${errs} errors`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
