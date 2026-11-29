// T-145 CT37 batch 3 (T-Z, digits): Temple of the Dragon Queen (enters tapped unless a Dragon is revealed or controlled), Titan of Littjara (draws per creature that shares a type) read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Temple of the Dragon Queen', 'Titan of Littjara'];
const EXTRA = ['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Command Tower', 'Shivan Dragon', 'Elfsworn Giant', 'Lightning Bolt'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral' && !r.back);
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
const temple = (g, setup) => { setup(g); const p = G.enter(g, inst(g, 'Temple of the Dragon Queen'), {}); return p; };
check('Temple of the Dragon Queen: nothing to reveal, no Dragon: enters tapped', temple(mkG(), g => { g.hand = [inst(g, 'Lightning Bolt')]; }).tapped === true);
check('Temple of the Dragon Queen: a Dragon card in hand (revealed): enters untapped', temple(mkG(), g => { g.hand = [inst(g, 'Shivan Dragon')]; }).tapped === false);
check('Temple of the Dragon Queen: you control a Dragon: enters untapped', temple(mkG(), g => { put(g, 'Shivan Dragon'); }).tapped === false);
check('Temple of the Dragon Queen: a non-Dragon creature in hand and on the battlefield: still tapped', temple(mkG(), g => { g.hand = [inst(g, 'Serra Angel')]; put(g, 'Elfsworn Giant'); }).tapped === true);
// Titan
const titanRun = (setup, tribe) => { const g = mkG(); g.deck = Object.assign({}, g.deck, { tribe: tribe || null }); const t = put(g, 'Titan of Littjara'); setup(g, t); g.hand = [inst(g, 'Lightning Bolt'), inst(g, 'Mountain')]; const h0 = g.hand.length, y0 = g.graveyard.length; G.applyEffects(g, trig('Titan of Littjara', 'attack').fx, t, [], null); return { g, h0, y0 }; };
{ const { g, h0, y0 } = titanRun((g) => { put(g, 'Elfsworn Giant'); put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); }, 'Giant'); check('Titan of Littjara (chosen type Giant): one Giant shares a type (Angel and Elf do not): draws 1, discards 1', g.hand.length === h0 && g.graveyard.length === y0 + 1, 'hand ' + g.hand.length + '/' + h0 + ' yard +' + (g.graveyard.length - y0)); }
{ const { g, h0, y0 } = titanRun((g) => { put(g, 'Elfsworn Giant'); put(g, 'Elfsworn Giant'); }, 'Giant'); check('Titan of Littjara (chosen Giant): two Giants draw two, discard one (net +1 card)', g.hand.length === h0 + 1 && g.graveyard.length === y0 + 1, 'hand ' + g.hand.length + '/' + h0); }
{ const { g, h0, y0 } = titanRun((g) => { put(g, 'Elfsworn Giant'); put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); }, 'Elf'); check('Titan of Littjara (chosen type Elf): the Elf shares, the Giant does not: one card', g.hand.length === h0 && g.graveyard.length === y0 + 1); }
{ const { g, h0, y0 } = titanRun((g) => { put(g, 'Elfsworn Giant'); put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); }, null); check('Titan of Littjara: no creature shares a type: no draw and no discard', g.hand.length === h0 && g.graveyard.length === y0, 'hand ' + g.hand.length + '/' + h0 + ' yard +' + (g.graveyard.length - y0)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
