// T-145 A-O (AO3): Oreskos Explorer reads ok and fetches a Plains per player with more lands (it used to fetch any land).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n + '-loaded.json'), 'utf8'));
const FR = load('frodo'), ZA = load('zul-ashur');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const NAMES = ['Oreskos Explorer', 'Island', 'Plains', 'Swamp'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains', 'Swamp', 'Island'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.exile = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const cre = (g, ok) => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x));
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src || null, ev || [], subj || null);
const spell = (g, n) => by(g, n).a.spellFx;
const landN = g => g.battlefield.filter(q => q.card.a.isLand).length;

{ const { a } = duel(); const bad = by(a, 'Oreskos Explorer').a.coverage.filter(r => r.status === 'partial'); check('Oreskos Explorer: no partial line', !bad.length); }

// Oreskos Explorer: X Plains, X = players who control more lands than you
{ const { a, b } = duel(); const fx = trig(a, 'Oreskos Explorer', 'etb').fx; check('Oreskos Explorer: reads the Plains search by lands', fx[0].type === 'oreskos');
  for (let i = 0; i < 4; i++) put(b, 'Plains'); a.library.unshift(inst(a, 'Plains'), inst(a, 'Plains')); run(a, fx); check('Oreskos Explorer: the opponent has more lands: one Plains comes to your hand', a.hand.length === 1 && /Plains/.test(a.hand[0].card.type_line), a.hand.length);
  const { a: a2 } = duel(); a2.library.unshift(inst(a2, 'Plains')); put(a2, 'Island'); run(a2, fx); check('Oreskos Explorer: no player has more lands: no Plains', a2.hand.length === 0); }

console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
