// T-146 stage 1 (CR 613.4, 613.7): layer 7. A base-setting effect (7b) replaces the printed size and any characteristic-defining ability (7a); when two set the
// base the one with the later timestamp wins; counters and anthems (7c) are added to whatever base wins, in any order.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Rishadan Dockhand', 'Lord of Atlantis', 'Body of Knowledge', 'Mountain', 'Lightning Bolt', 'Aeromoeba'];
const deck = G.buildDeck(base.cards.slice(0, 25).concat(NAMES.map(find)), base.tokens);
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const by = n => deck.unique.find(c => c.name === n);
const bare = (layers) => { const g = G.newGame(deck, Object.assign({}, O, { layers }), 5); g.turn = 5; g.hand = []; g.battlefield = []; g.graveyard = []; g.library = g.library.slice(0, 30); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; return p; };
const size = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);

T('one base-setting effect gives the same size with or without layers (printed 1/2)', () => {
  for (const on of [true, false]) {
    const g = bare(on), d = put(g, 'Rishadan Dockhand'); d.counters = 2; g.baseEot = { turn: g.turn, x: 4, ts: G.nextTs(g) };
    check('Biomass-style 4/4 + two +1/+1 counters = 6/6 (layers ' + on + ')', size(g, d) === '6/6', size(g, d));
  }
});

T('7b: the later of two base-setting effects wins (CR 613.7)', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand');
  const t1 = G.nextTs(g), t2 = G.nextTs(g);
  d.baseTimed = { by: g, p: 0, t: 3, ts: t1 }; g.baseEot = { turn: g.turn, x: 4, ts: t2 };
  check('Will Kenrith (older) then Biomass (newer): 4/4', size(g, d) === '4/4', size(g, d));
  d.baseTimed.ts = G.nextTs(g);
  check('Biomass (older) then Will Kenrith (newer): 0/3', size(g, d) === '0/3', size(g, d));
  d.counters = 1;
  check('a +1/+1 counter on top (7c, any timestamp): 1/4', size(g, d) === '1/4', size(g, d));
});

T('7a/7b: a set base replaces a characteristic-defining ability', () => {
  const g = bare(true), b = put(g, 'Body of Knowledge');
  g.hand = g.library.splice(0, 4);
  check('without a set effect the CDA counts the cards in hand: 4/4', size(g, b) === '4/4', size(g, b));
  g.baseEot = { turn: g.turn, x: 2, ts: G.nextTs(g) };
  check('base 2/2 (until end of turn) replaces the CDA: 2/2', size(g, b) === '2/2', size(g, b));
  check('with layers off the old sum is kept (documents the old result)', (() => { const h = bare(false), c = put(h, 'Body of Knowledge'); h.hand = h.library.splice(0, 4); h.baseEot = { turn: h.turn, x: 2 }; return size(h, c) === '6/6'; })());
});

T('7c: an anthem applies on top of a set base, whichever came first', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand'); g.baseEot = { turn: g.turn, x: 3, ts: G.nextTs(g) };
  const l = put(g, 'Lord of Atlantis');          // entered after the set effect: later timestamp, same result
  check('3/3 base + lord = 4/4', size(g, d) === '4/4', size(g, d));
});

T('chars() lists the winning base, the overridden one and the anthem with layers and timestamps', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand'), t1 = G.nextTs(g), t2 = G.nextTs(g);
  d.baseTimed = { by: g, p: 0, t: 3, ts: t1 }; g.baseEot = { turn: g.turn, x: 4, ts: t2 };
  const c = G.chars(g, d), sets = c.effects.filter(e => e.layer === '7b' && e.text.startsWith('base power and toughness') && !/legacy/.test(e.text));
  check('two 7b records', sets.length === 2, sets.map(e => e.text + ' ' + e.ts + (e.overridden ? ' overridden' : '')).join(' | '));
  check('the older one is marked overridden', sets.find(e => e.ts === t1).overridden === true && !sets.find(e => e.ts === t2).overridden);
  check('effects still add up to the size', c.effects.reduce((a, e) => a + e.p, 0) === c.power && c.effects.reduce((a, e) => a + e.t, 0) === c.toughness && c.power === 4 && c.toughness === 4, c.power + '/' + c.toughness);
});

T('an animation that sets a base is a 7b effect too (latest wins)', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand');
  d.animated = { ts: G.nextTs(g), p: 5, t: 5, kw: [] }; g.baseEot = { turn: g.turn, x: 2, ts: G.nextTs(g) };
  check('animated 5/5 then Biomass 2/2: 2/2', size(g, d) === '2/2', size(g, d));
  d.animated.ts = G.nextTs(g);
  check('Biomass then animated 5/5: 5/5', size(g, d) === '5/5', size(g, d));
  d.animated.printed = true;
  check('a vehicle-style animation keeps its printed size and sets nothing: Biomass 2/2 wins', size(g, d) === '2/2', size(g, d));
});

T('boards without a base-setting effect never enter the layer path', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand'), l = put(g, 'Lord of Atlantis');
  check('no setActive: plain 2/3 with the lord', size(g, d) === '2/3', size(g, d));
});

T('the real effect handler stamps a timestamp, and a later one overrides it', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand'), ev = [];
  g.xValue = 3; G.applyEffects(g, [{ type: 'baseEot' }], d, ev, null);
  check('Biomass handler: baseEot carries a timestamp and the creature is 3/3', g.baseEot && g.baseEot.ts > d.ts && size(g, d) === '3/3', JSON.stringify(g.baseEot) + ' ' + size(g, d));
  const l = put(g, 'Lord of Atlantis');
  d.baseTimed = { by: g, p: 0, t: 3, ts: G.nextTs(g) };
  check('Will Kenrith after it: 0/3, plus the lord (the Dockhand is a Merfolk): 1/4', size(g, d) === '1/4', size(g, d));
});

T('7d: switching power and toughness comes after counters and anthems (CR 613.4d)', () => {
  const g = bare(true), a = put(g, 'Aeromoeba'), pt0 = size(g, a);
  a.counters = 2; const before = size(g, a), [bp, bt] = before.split('/').map(Number);
  G.switchPT(g, a, []);
  check('printed ' + pt0 + ', with two counters ' + before + ', switched: ' + bt + '/' + bp, size(g, a) === bt + '/' + bp, size(g, a));
  G.switchPT(g, a, []);
  check('a second switch cancels the first', size(g, a) === before, size(g, a));
  G.switchPT(g, a, []); g.turn++;
  check('it lasts until end of turn only', size(g, a) === before, size(g, a));
  g.turn--; check('and was in force that turn', size(g, a) === bt + '/' + bp);
  const c = G.chars(g, a); check('chars() lists a 7d effect with its timestamp', c.effects.some(e => e.layer === '7d' && e.ts > 0) && c.power === bt && c.toughness === bp, JSON.stringify(c.effects.map(e => e.layer)));
});

T('7d: a switch after a set base: base 2/2 + a +1/+0 pump is 3/2, switched 2/3', () => {
  const g = bare(true), d = put(g, 'Rishadan Dockhand'); g.baseEot = { turn: g.turn, x: 2, ts: G.nextTs(g) }; d.eotP = 1;
  check('3/2 before', size(g, d) === '3/2', size(g, d)); G.switchPT(g, d, []);
  check('2/3 after the switch', size(g, d) === '2/3', size(g, d));
});

T('Aeromoeba: the ability is on the menu, costs a discard, and switches', () => {
  const g = bare(true), a = put(g, 'Aeromoeba'); g.hand = [];
  let m = G.abilityMenu(g, a).find(x => /switch/i.test(x.label));
  check('offered, but not payable with an empty hand', !!m && m.ok === false, JSON.stringify(m));
  g.hand = g.library.splice(0, 2); m = G.abilityMenu(g, a).find(x => /switch/i.test(x.label));
  check('payable with a card in hand', m && m.ok === true);
  const before = size(g, a), i = G.abilityMenu(g, a).findIndex(x => /switch/i.test(x.label)); G.useAbility(g, a, i);
  const [bp, bt] = before.split('/').map(Number);
  check('one card discarded and the size switched', g.hand.length === 1 && size(g, a) === bt + '/' + bp, g.hand.length + ' ' + size(g, a));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
