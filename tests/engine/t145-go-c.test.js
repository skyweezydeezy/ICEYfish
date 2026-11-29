// T-145 part C, go2 batch C (Card teaching 19): "you may discard a card. When you do, ..." is built: the effect only happens if a card is really discarded.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Inti, Seneschal of the Sun', 'Mount Velus Manticore', 'Serra Angel', 'Forest', 'Sol Ring'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
for (const n of NAMES.slice(0, 2)) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence', !bad.length); }
const dis = n => by(n).a.triggers.find(t => t.fx.some(f => f.type === 'discardFor')).fx;
{ const g = bare(); const i = put(g, 'Inti, Seneschal of the Sun'); const a = put(g, 'Serra Angel'); a.counters = 0;
  G.applyEffects(g, dis('Inti, Seneschal of the Sun'), i, [], null);
  check('Inti with an empty hand: no discard, no counter', !(a.counters || i.counters)); }
{ const g = bare(); const i = put(g, 'Inti, Seneschal of the Sun'); i.attacking = true; g.hand = [{ iid: g.nextIid++, card: by('Forest') }, { iid: g.nextIid++, card: by('Sol Ring') }]; const c0 = (i.counters || 0) + (g.battlefield.filter(q => q !== i).reduce((s, q) => s + (q.counters || 0), 0));
  G.applyEffects(g, dis('Inti, Seneschal of the Sun'), i, [], null);
  const c1 = g.battlefield.reduce((s, q) => s + (q.counters || 0), 0);
  check('Inti with cards in hand: one is discarded (the discard trigger then exiles a card to play) and a counter is put on the attacking creature', g.graveyard.length === 1 && g.hand.length === 2 && c1 === c0 + 1, g.hand.length + ' ' + c1 + ' ' + c0); }
{ const g = bare(); const m = put(g, 'Mount Velus Manticore'); const d0 = g.damage || 0; G.applyEffects(g, dis('Mount Velus Manticore'), m, [], null);
  check('Manticore with an empty hand: no damage', (g.damage || 0) === d0); }
for (const [n, k] of [['Forest', 1], ['Sol Ring', 1], ['Serra Angel', 1]]) { const g = bare(); const m = put(g, 'Mount Velus Manticore'); g.hand = [{ iid: g.nextIid++, card: by(n) }, { iid: g.nextIid++, card: by('Forest') }]; const d0 = g.damage || 0; G.applyEffects(g, dis('Mount Velus Manticore'), m, [], null);
  const hit = (g.damage || 0) - d0;
  check('Manticore discards a card (' + n + ') and deals X = its card types (' + k + ')', g.hand.length === 1 && g.graveyard.length === 1 && hit === k, hit); }
{ const tc = { name: 'Artifact Creature Test', type_line: 'Artifact Creature — Golem', mana_cost: '{2}', cmc: 2, oracle_text: '', power: '1', toughness: '1', qty: 1 };
  const d2 = G.buildDeck(cards.concat([tc]), base.tokens); const g = G.newGame(d2, O, 3); g.turn = 6; g.battlefield = []; g.graveyard = []; g.library = g.library.slice(0, 40);
  const m = G.enterWithTriggers(g, { iid: g.nextIid++, card: d2.unique.find(c => c.name === 'Mount Velus Manticore') }, {}, []); g.hand = [{ iid: g.nextIid++, card: d2.unique.find(c => c.name === 'Artifact Creature Test') }]; const d0 = g.damage || 0;
  G.applyEffects(g, d2.unique.find(c => c.name === 'Mount Velus Manticore').a.triggers[0].fx, m, [], null);
  check('Manticore discards an artifact creature: X = 2', (g.damage || 0) - d0 === 2, (g.damage || 0) - d0); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
