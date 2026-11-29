// T-145 CT37 batch 5: World War Hulk (next red or green creature free), Thundermane Dragon (power 4+ creatures from the top, haste), Wondrous Crucible (copy of a random card, cast free)
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['World War Hulk', 'Thundermane Dragon', 'Wondrous Crucible'];
const EXTRA = ['Command Tower', 'Shivan Dragon', 'Llanowar Elves', 'Serra Angel', 'Lightning Bolt', 'Hedron Archive', 'Forest', 'Mountain', 'Island', 'Giant Growth'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral' && !r.back);
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const lands = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
// World War Hulk
const hulkFx = () => { const g = mkG(); const t = by('World War Hulk').a.saga; return g; };
{ const g = mkG(); const fxs = []; (by('World War Hulk').a.saga ? by('World War Hulk').a.saga.chapters || [] : []).forEach(c => fxs.push(c)); const f1 = JSON.stringify(by('World War Hulk').a.saga || {}); check('World War Hulk: chapter I carries tzNextFree', /tzNextFree/.test(f1), f1.slice(0, 120)); }
{ const g = mkG(); const d = inst(g, 'Shivan Dragon'), e = inst(g, 'Llanowar Elves'), s = inst(g, 'Serra Angel'); g.hand = [d, e, s]; G.applyEffects(g, [{ type: 'tzNextFree', colors: ['R', 'G'] }], null, [], null);
  const c = x => { const k = G.effectiveCost ? G.effectiveCost(g, x) : null; return k ? k.generic + k.pips.length : -1; };
  check('World War Hulk: a red creature costs 0, a green creature costs 0, a white creature still costs mana', c(d) === 0 && c(e) === 0 && c(s) > 0, c(d) + ',' + c(e) + ',' + c(s)); }
{ const g = mkG(); lands(g, 2); const d = inst(g, 'Shivan Dragon'), e = inst(g, 'Llanowar Elves'); g.hand = [d, e]; G.applyEffects(g, [{ type: 'tzNextFree', colors: ['R', 'G'] }], null, [], null);
  const r = G.castCard(g, d, false); const free = !!r && g.battlefield.some(q => q.inst === d); const c2 = G.effectiveCost(g, e);
  check('World War Hulk: Shivan Dragon (6 mana) is cast free with 2 lands, and the NEXT creature costs full price again', free && c2.generic + c2.pips.length > 0 && g.tzFree === null, 'cast ' + free + ' next cost ' + (c2.generic + c2.pips.length)); }
{ const g = mkG(); const d = inst(g, 'Shivan Dragon'); g.hand = [d]; G.applyEffects(g, [{ type: 'tzNextFree', colors: ['R', 'G'] }], null, [], null); g.turn++; const c = G.effectiveCost(g, d); check('World War Hulk: only this turn', c.generic + c.pips.length > 0); }
// Thundermane
{ const g = mkG(); lands(g, 8); put(g, 'Thundermane Dragon'); g.library.unshift(inst(g, 'Shivan Dragon')); const t = g.library[0]; const r = G.castCard(g, t, false); const p = g.battlefield.find(q => q.inst === t);
  check('Thundermane Dragon: a power 6 creature is cast from the top of the library and has haste (not summoning sick)', !!r && !!p && p.sick === false, 'cast ' + !!r + ' sick ' + (p && p.sick)); }
{ const g = mkG(); put(g, 'Thundermane Dragon'); g.library.unshift(inst(g, 'Llanowar Elves')); check('Thundermane Dragon: a power 1 creature cannot be cast from the top', !G.topCastable(g)); }
{ const g = mkG(); put(g, 'Thundermane Dragon'); g.library.unshift(inst(g, 'Hedron Archive')); check('Thundermane Dragon: a noncreature spell cannot be cast from the top', !G.topCastable(g)); }
// Wondrous Crucible
const cr = by('Wondrous Crucible').a.triggers.find(t => t.kinds.includes('end'));
{ const g = mkG(); lands(g, 2); g.graveyard = [inst(g, 'Lightning Bolt')]; g.library = g.library.slice(0, 40); const l0 = g.library.length; const opp = { life: g.life }; const o0 = g.oppLife; G.applyEffects(g, cr.fx, put(g, 'Wondrous Crucible'), [], null);
  check('Wondrous Crucible: mills two, exiles one nonland card at random, and the copy is not a card left behind (no copy in hand or graveyard)', g.library.length === l0 - 2 && !g.hand.some(i => i.tzCopy) && !g.graveyard.some(i => i.tzCopy) && g.exile.length >= 1, 'library ' + (l0 - g.library.length) + ' exile ' + g.exile.length); }
{ const g = mkG(); g.graveyard = [inst(g, 'Shivan Dragon')]; g.library = []; const src = put(g, 'Wondrous Crucible'); G.applyEffects(g, cr.fx, src, [], null); const p = g.battlefield.find(q => q.card.name === 'Shivan Dragon');
  check('Wondrous Crucible: a copy of a creature spell is a Shivan Dragon TOKEN on the battlefield, the card stays exiled', !!p && p.token === true && g.exile.some(i => i.card.name === 'Shivan Dragon') && !g.graveyard.length, p && p.token); }
{ const g = mkG(); g.graveyard = [inst(g, 'Mountain')]; g.library = []; G.applyEffects(g, cr.fx, put(g, 'Wondrous Crucible'), [], null); check('Wondrous Crucible: only lands in the graveyard: nothing is exiled', g.exile.length === 0 && g.graveyard.length === 1); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
