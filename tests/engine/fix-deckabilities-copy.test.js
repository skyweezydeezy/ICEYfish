// Error fix: deckAbilities' "~ becomes a copy of target creature until end of turn" (Mirage Mirror, Hall of Echoes) read p.wood.card
// right after stackRun; when the ability waits on the stack p.wood is not set yet, so it threw
// "Cannot read properties of undefined (reading 'card')" (Duel "Bridge to the Inevitable Abyss" vs second-draw, seed 1636, first 0).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mirage Mirror', 'Hall of Echoes', 'Shivan Dragon', 'Island', 'Mountain'];
const deck = G.buildDeck(base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find)), base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; return g; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
for (const name of ['Mirage Mirror', 'Hall of Echoes']) for (const seated of [false, true]) {
  try {
    const g = bare(); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); for (let i = 0; i < 6; i++) putOn(g, 'Island');
    const m = putOn(g, name), dr = putOn(g, 'Shivan Dragon');
    if (seated) g.ask = (gg, d) => D.question(gg, d) && undefined;
    let threw = null; try { G.useAbilities(g); } catch (e) { threw = e; } finally { g.ask = null; }
    check(`${name}${seated ? ' (a person seated)' : ''}: no error when the copy ability waits on the stack`, !threw, threw && threw.message);
  } catch (e) { check(name + ' (threw)', false, e.stack.split('\n')[0]); }
}
{
  const F = require(path.join(ROOT, 'tools', 'lib', 'fastest.js')), L = F.loadDecks();
  const A = L.decks.find(d => d.file === 'bridge-to-the-inevitable-abyss.txt'), std = L.decks.find(d => d.file === 'second-draw.txt');
  let threw = null; try { F.playDuel(A, std, 1636, 0); } catch (e) { threw = e; }
  check('Duel Bridge to the Inevitable Abyss vs second-draw, seed 1636, first 0: no error', !threw, threw && threw.message);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
