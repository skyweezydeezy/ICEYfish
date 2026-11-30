// Teach #284: Mazirek, Kraul Death Priest ("a player sacrifices another permanent", any player) and Squirrel Nest (the enchanted land's {T}: a 1/1 Squirrel).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the sets: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mazirek, Kraul Death Priest', 'Squirrel Nest', 'Llanowar Elves', 'Serra Angel', 'Forest', 'Swamp'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, [], { silent: true }); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const isOk = n => by(n).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral');
const pt = q => G.powerOf(q.g || null, q);

T('every line of both cards reads ok or neutral', () => {
  for (const n of ['Mazirek, Kraul Death Priest', 'Squirrel Nest']) check(`${n}: ${JSON.stringify(by(n).a.coverage.map(r => r.status))}`, isOk(n));
});

const counters = q => q.counters || 0;
T('Mazirek: your sacrifice of another permanent puts a +1/+1 counter on each creature you control', () => {
  const g = bare(); const mz = putOn(g, 'Mazirek, Kraul Death Priest'), bear = putOn(g, 'Serra Angel'), fod = putOn(g, 'Llanowar Elves');
  G.applyEffects(g, [{ type: 'sacSelf' }], fod, [], null); G.flushLeaves(g, []);
  check('Mazirek and the Bears each got one counter', counters(mz) === 1 && counters(bear) === 1, counters(mz) + ' / ' + counters(bear));
});
T('Mazirek: an opponent\'s sacrifice counts too', () => {
  const [g, b] = match2(); const mz = putOn(g, 'Mazirek, Kraul Death Priest'), bear = putOn(g, 'Serra Angel'); const theirs = putOn(b, 'Llanowar Elves'), tb = putOn(b, 'Serra Angel');
  G.applyEffects(b, [{ type: 'sacSelf' }], theirs, [], null); G.flushLeaves(b, []); G.flushLeaves(g, []);
  check('your creatures got a counter, theirs did not', counters(mz) === 1 && counters(bear) === 1 && counters(tb) === 0, counters(mz) + '/' + counters(bear) + '/' + counters(tb));
  check('the line is the anyPlayer kind', by('Mazirek, Kraul Death Priest').a.triggers.some(t => t.anyPlayer && t.another));
});
T('Mazirek: it does not trigger on its own sacrifice ("another permanent")', () => {
  const g = bare(); const mz = putOn(g, 'Mazirek, Kraul Death Priest'), bear = putOn(g, 'Serra Angel');
  G.applyEffects(g, [{ type: 'sacSelf' }], mz, [], null); G.flushLeaves(g, []);
  check('the Bears got no counter when Mazirek itself was sacrificed', counters(bear) === 0 && !g.battlefield.includes(mz), counters(bear));
});

T('Squirrel Nest: the enchanted land taps for a 1/1 green Squirrel after combat', () => {
  const g = bare(); const land = putOn(g, 'Forest'), nest = putOn(g, 'Squirrel Nest'); nest.attachedTo = land.iid; g.combatDone = true;
  G.useAbilities(g, []); G.flushLeaves(g, []);
  const sq = g.battlefield.filter(q => q.token && /Squirrel/.test(q.card.name));
  check('a Squirrel token exists and the land is tapped', sq.length === 1 && land.tapped, sq.length + ' tapped=' + land.tapped);
  const n0 = sq.length; G.useAbilities(g, []);
  check('the tapped land makes no second Squirrel', g.battlefield.filter(q => q.token && /Squirrel/.test(q.card.name)).length === n0);
});
T('Squirrel Nest: a Nest with no land to enchant does nothing', () => {
  const g = bare(); putOn(g, 'Squirrel Nest'); g.combatDone = true; G.useAbilities(g, []);
  check('no Squirrel', !g.battlefield.some(q => q.token && /Squirrel/.test(q.card.name)), g.battlefield.map(q => q.card.name + (q.token ? '(t)' : '') + ' att=' + q.attachedTo).join());
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
