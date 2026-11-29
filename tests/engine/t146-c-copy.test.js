// T-146 part C, layer 1 (CR 613.1a, 707.2): a copy takes the COPIABLE values of what it copies: the card as the last copy effect left it. It does not take what other effects did
// on top (a type added, abilities removed), counters, or the power and toughness an animation gave. A copy of a copy is a copy of the first original.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const fx = path.join(ROOT, 'tests', 'fixtures');
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };

const base = JSON.parse(fs.readFileSync(path.join(fx, 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Clone', 'Serra Angel', 'Lord of Atlantis', 'Phyrexian Metamorph'];
function table(layers) {
  const deck = G.buildDeck(base.cards.slice(0, 20).concat(NAMES.map(find)), base.tokens);
  const g = G.newGame(deck, Object.assign({}, O, { layers }), 3); g.turn = 5; g.hand = []; g.battlefield = []; g.library = g.library.slice(0, 30);
  const by = n => deck.unique.find(c => c.name === n);
  return { g, by, put: (n, o) => G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, o || {}, []), clone: n => { const ev = [], before = g.battlefield.length; G.resolveSpell(g, { iid: g.nextIid++, card: by(n) }, ev); return g.battlefield[g.battlefield.length - 1]; } };
}

T('a Clone copies a creature; a second Clone copying the first Clone copies the original (copy of a copy)', () => {
  const { g, put, clone } = table(true), an = put('Serra Angel');
  const c1 = clone('Clone');
  check('Clone is a copy of Serra Angel: name, flying, 4/4', c1.card.name === 'Serra Angel' && G.hasKw(g, c1, 'flying') && G.powerOf(g, c1) === 4 && c1.copyOf === 'Serra Angel', c1.card.name + ' ' + c1.copyOf);
  an.dmg = 0; g.battlefield.splice(g.battlefield.indexOf(an), 1);          // the original is gone: only the first Clone is left to copy
  const c2 = clone('Clone');
  check('the second Clone copies the first: also a Serra Angel with flying', c2 !== c1 && c2.card.name === 'Serra Angel' && G.hasKw(g, c2, 'flying') && c2.copyOf === 'Serra Angel', c2.card.name);
  check('a layer 1 record in chars() with its timestamp', G.chars(g, c2).effects.some(e => e.layer === '1' && e.ts === c2.copyTs && /copy of Serra Angel/.test(e.text)), JSON.stringify(G.chars(g, c2).effects.map(e => e.layer + e.text)));
});

T('copiable values leave out a type another effect added (CR 707.2)', () => {
  const { g, put, clone } = table(true), an = put('Serra Angel', { addType: 'Wraith' });
  check('the Angel is an Angel Wraith', /Wraith/.test(an.card.type_line) && G.chars(g, an).subtypes.has('Wraith'));
  check('copiableCard gives the printed card', G.copiableCard(an).type_line === 'Creature — Angel', G.copiableCard(an).type_line);
  const c = clone('Clone');
  check('the Clone is an Angel, not a Wraith', c.card.name === 'Serra Angel' && !/Wraith/.test(c.card.type_line), c.card.type_line);
});

T('a later copy effect replaces the overlay: the overlay of the old card is ignored', () => {
  const { g, put } = table(true), an = put('Serra Angel', { addType: 'Wraith' }), lord = put('Lord of Atlantis');
  an.card = lord.card;          // it became a copy of the Lord (a copy effect after the type effect)
  check('copiable values are now the Lord\'s card', G.copiableCard(an) === lord.card);
});

T('layers off: a copy copies the card as it is (v246 code path unchanged for plain copies)', () => {
  const { g, put, clone } = table(false), an = put('Serra Angel'), c = clone('Clone');
  check('still a Serra Angel copy', c.card.name === 'Serra Angel' && G.hasKw(g, c, 'flying'));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
