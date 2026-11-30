// T-145 CT37 batch 4: paid-mana-on-cast tracking (inst.paidMana, cond paidMin) and The Emperor of Palamecia
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['The Emperor of Palamecia'];
const EXTRA = ['Command Tower', 'Lightning Bolt', 'Sol Ring', 'Serra Angel', 'Hedron Archive', 'Mountain'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const lands = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
const E = 'The Emperor of Palamecia';
check('Emperor: every line ok or neutral', !by(E).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral').length);
{ const g = mkG(); lands(g, 8); const w = inst(g, 'Hedron Archive'); g.hand = [w]; G.castCard(g, w, false); check('paidMana: Hedron Archive (4 mana) records 4', w.paidMana === 4, w.paidMana); }
{ const g = mkG(); lands(g, 8); const b = inst(g, 'Lightning Bolt'); g.hand = [b]; G.castCard(g, b, false); check('paidMana: Lightning Bolt records 1', b.paidMana === 1, b.paidMana); }
{ const g = mkG(); const b = inst(g, 'Lightning Bolt'); g.hand = [b]; b.freeCast = true; G.castCard(g, b, true); check('paidMana: a free cast spends 0', b.paidMana === 0, b.paidMana); }
const emp = (g) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(E) }, {}, []); p.sick = false; return p; };
{ const g = mkG(); lands(g, 8); const p = emp(g); const w = inst(g, 'Hedron Archive'); g.hand = [w]; G.castCard(g, w, false); check('Emperor: a four-mana noncreature spell puts a +1/+1 counter on it', p.counters === 1, p.counters); }
{ const g = mkG(); lands(g, 8); const p = emp(g); const b = inst(g, 'Lightning Bolt'); g.hand = [b]; G.castCard(g, b, false); check('Emperor: a one-mana spell does nothing', !p.counters, p.counters); }
{ const g = mkG(); lands(g, 8); const p = emp(g); const a = inst(g, 'Serra Angel'); g.hand = [a]; G.castCard(g, a, false); check('Emperor: a creature spell does nothing', !p.counters, p.counters); }
{ const g = mkG(); lands(g, 12); const p = emp(g); for (let i = 0; i < 3; i++) { const w = inst(g, 'Hedron Archive'); g.hand = [w]; G.castCard(g, w, false); } check('Emperor: the third counter transforms it (The Lord Master of Hell)', !g.battlefield.includes(p) ? false : (p.transformed || p.flipped || /Lord Master/.test((p.card.name || '') + (p.face || ''))), p.counters + ' ' + p.card.name); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
