// Veyran spellslinger deck: Veyran vs the Frodo deck and the Veyran mirror (part of spellslinger.test.js).
// (Split out of spellslinger.test.js so each file runs well under 60 s: its header and helpers are copied so this file runs alone.)
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'veyran-loaded.json'), 'utf8'));
V.cards.find(c => /Veyran/.test(c.name)).commander = true;
const F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo-loaded.json'), 'utf8'));
const deck = G.buildDeck(V.cards, V.tokens), frodo = G.buildDeck(F.cards, F.tokens);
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
const cast = (g, name) => { const i = inst(g, name); g.hand.push(i); return G.castCard(g, i, true); };


const vf = G.matchMonteCarlo(V.cards, V.tokens, F.cards, F.tokens, O, 200, 9), vv = G.matchMonteCarlo(V.cards, V.tokens, V.cards, V.tokens, O, 100, 11);
check('Veyran vs the Frodo deck and the Veyran mirror both finish without errors', vf.errors === 0 && vv.errors === 0, `errors ${vf.errors}/${vv.errors}`);
check('the Veyran mirror is roughly even once seats alternate', vv.winA / 100 > 0.3 && vv.winA / 100 < 0.7, `${vv.winA}-${vv.winB}-${vv.none}`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
