// Second Breakfast deck: matches against Veyran, itself and the old Frodo list (part of second-breakfast.test.js).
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


const m1 = G.matchMonteCarlo(SB.cards, SB.tokens, V.cards, V.tokens, O, 200, 31), m2 = G.matchMonteCarlo(SB.cards, SB.tokens, SB.cards, SB.tokens, O, 120, 33), m3 = G.matchMonteCarlo(SB.cards, SB.tokens, F.cards, F.tokens, O, 120, 35);
check('Second Breakfast vs Veyran, vs itself, and vs the old Frodo list: all finish without errors', m1.errors === 0 && m2.errors === 0 && m3.errors === 0, `errors ${m1.errors}/${m2.errors}/${m3.errors}`);
check('its own mirror is roughly even', m2.winA / 120 > 0.3 && m2.winA / 120 < 0.7, `${m2.winA}-${m2.winB}-${m2.none}`);
console.log(`vs Veyran: ${m1.winA}-${m1.winB}-${m1.none} | vs old Frodo: ${m3.winA}-${m3.winB}-${m3.none}`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
