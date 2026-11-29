// T-145 part D batch 2 (built-in lines): Xolatoyac, Sevinne's Reclamation, Lethal Scheme, Yavimaya Bloomsage read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Xolatoyac, the Smiling Flood', "Sevinne's Reclamation", 'Lethal Scheme', 'Yavimaya Bloomsage // Channel'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.concat(['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Birds of Paradise', 'Rancor', 'Wild Growth', 'Command Tower']).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
{ const g = bare(); const x = put(g, 'Xolatoyac, the Smiling Flood'), m = put(g, 'Mountain'); G.applyEffects(g, trig('Xolatoyac, the Smiling Flood', 'etb').fx, x, [], null);
  check('Xolatoyac: the land gets a flood counter and is an Island as well as a Mountain', m.other && m.other.flood === 1 && G.landIs(g, m, 'Island') && G.landIs(g, m, 'Mountain'), JSON.stringify(m.other));
  const u = G.manaUnits(g).filter(q => q.src === m); check('Xolatoyac: the flooded Mountain can now make {U}', u.length && u.some(q => q.colors.has('U')) && u.some(q => q.colors.has('R')), u.length + ' units');
  m.other.flood = 0; g.bfVer = (g.bfVer || 0) + 1; check('Xolatoyac: with the counter gone it is not an Island', !G.landIs(g, m, 'Island')); }
{ const g = bare(); const x = put(g, 'Xolatoyac, the Smiling Flood'), m = put(g, 'Mountain'), m2 = put(g, 'Mountain'); G.applyEffects(g, trig('Xolatoyac, the Smiling Flood', 'etb').fx, x, [], null);
  const fl = [m, m2].filter(q => q.other && q.other.flood); check('Xolatoyac: only the land with the counter is an Island', fl.length === 1 && [m, m2].filter(q => G.landIs(g, q, 'Island')).length === 1); }
{ const mk = () => { const g = bare(); g.graveyard = [{ iid: g.nextIid++, card: by('Llanowar Elves') }, { iid: g.nextIid++, card: by('Birds of Paradise') }]; return g; };
  const fx = by("Sevinne's Reclamation").a.spellFx;
  { const g = mk(), ev = []; g._spellInst = { card: by("Sevinne's Reclamation"), castYardNow: false }; G.applyEffects(g, fx, null, ev, null); g._spellInst = null;
    check("Sevinne's Reclamation: cast from hand returns one permanent card and is not copied", g.battlefield.length === 1 && g.graveyard.length === 1, g.battlefield.length + ' on bf'); }
  { const g = mk(), ev = []; g._spellInst = { card: by("Sevinne's Reclamation"), castYardNow: true }; G.applyEffects(g, fx, null, ev, null); g._spellInst = null;
    check("Sevinne's Reclamation: cast from the graveyard it is copied: a second card returns with a new target", g.battlefield.length === 2 && g.graveyard.length === 0, g.battlefield.length + ' on bf');
    check("Sevinne's Reclamation: the log says it was copied", ev.some(e => /was cast from a graveyard: you copy it/.test(e.text || ''))); }
  { const g = bare(); g.graveyard = [{ iid: g.nextIid++, card: by('Llanowar Elves') }]; g._spellInst = { card: by("Sevinne's Reclamation"), castYardNow: true }; G.applyEffects(g, fx, null, [], null);
    check("Sevinne's Reclamation: the copy with no other legal target does nothing", g.battlefield.length === 1); } }
{ const fx = by('Lethal Scheme').a.spellFx;
  check('Lethal Scheme: the destroy comes first, then the connive', fx.length === 2 && fx[0].type === 'removal' && fx[1].type === 'conniveConvoke');
  { const g = bare(); const a = put(g, 'Llanowar Elves'), b = put(g, 'Birds of Paradise'); g.library.unshift({ iid: g.nextIid++, card: by('Mountain') }); g.library.unshift({ iid: g.nextIid++, card: by('Serra Angel') }); const ev = [];
    g._spellInst = { card: by('Lethal Scheme'), _convoke: [a] }; G.applyEffects(g, [fx[1]], null, ev, null); g._spellInst = null;
    check('Lethal Scheme: a creature that convoked draws then discards; a nonland card discarded gives it a +1/+1 counter', a.counters === 1 && g.hand.length === 0 && g.graveyard.some(i => i.card.name === 'Serra Angel') && !b.counters, 'counters ' + a.counters + ' hand ' + g.hand.length);
    check('Lethal Scheme: the log shows the connive', ev.some(e => /connives: Serra Angel is not a land card/.test(e.text || ''))); }
  { const g = bare(); const a = put(g, 'Llanowar Elves'); g.library.unshift({ iid: g.nextIid++, card: by('Mountain') }); g.hand = [{ iid: g.nextIid++, card: by('Mountain') }]; const ev = [];
    g._spellInst = { card: by('Lethal Scheme'), _convoke: [a] }; G.applyEffects(g, [fx[1]], null, ev, null); g._spellInst = null;
    check('Lethal Scheme: a land card discarded gives no counter', !a.counters && g.hand.length === 1 && g.graveyard.length === 1); }
  { const g = bare(); const a = put(g, 'Llanowar Elves'), b = put(g, 'Birds of Paradise'); g.library.unshift({ iid: g.nextIid++, card: by('Serra Angel') }); g.library.unshift({ iid: g.nextIid++, card: by('Serra Angel') }); const ev = [];
    g._spellInst = { card: by('Lethal Scheme'), _convoke: [a, b] }; G.applyEffects(g, [fx[1]], null, ev, null); g._spellInst = null;
    check('Lethal Scheme: each creature that convoked connives (two creatures, two cards drawn and discarded)', a.counters === 1 && b.counters === 1 && g.graveyard.length === 2); }
  { const g = bare(); const a = put(g, 'Llanowar Elves'); const h = g.library.length; g._spellInst = null; G.applyEffects(g, [fx[1]], null, [], null); check('Lethal Scheme: nothing convoked, nothing connives', g.library.length === h && !a.counters); } }
{ // the whole cast: two sick creatures convoke it, their opponent's creature dies, and each convoker connives
  const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
  const g = mkG(), b = mkG(); G.linkMatch(g, b); const put2 = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; return p; };
  for (let i = 0; i < 2; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; }
  const c1 = put2(g, 'Serra Angel'), c2 = put2(g, 'Serra Angel'); c1.sick = c2.sick = true; const vic = put2(b, 'Serra Angel'); vic.sick = false;
  g.library.unshift({ iid: g.nextIid++, card: by('Serra Angel') }); g.library.unshift({ iid: g.nextIid++, card: by('Serra Angel') });
  const i = { iid: g.nextIid++, card: by('Lethal Scheme') }; g.hand = [i]; G.castPhase(g);
  check('Lethal Scheme cast for real: the target dies, the convoking creatures drew, discarded and got counters', !b.battlefield.includes(vic) && ((c1.counters || 0) + (c2.counters || 0)) >= 1 && g.graveyard.some(x => x.card.name === 'Lethal Scheme'), `vic dead ${!b.battlefield.includes(vic)}, counters ${c1.counters || 0}/${c2.counters || 0}, convoke ${i._convoke && i._convoke.length}`); }
{ const tr = trig('Yavimaya Bloomsage', 'end');
  { const g = bare(); const y = put(g, 'Yavimaya Bloomsage'), a = put(g, 'Serra Angel'); a.counters = 2; const ev = []; G.applyEffects(g, tr.fx, y, ev, null);
    check('Yavimaya Bloomsage: the counter takes it to power 7, so it becomes prepared', a.counters === 3 && y.prepared === true, 'power ' + G.powerOf(g, a) + ' prepared ' + y.prepared);
    check('Yavimaya Bloomsage: the log says it becomes prepared', ev.some(e => /becomes prepared/.test(e.text || ''))); }
  { const g = bare(); const y = put(g, 'Yavimaya Bloomsage'), a = put(g, 'Serra Angel'); G.applyEffects(g, tr.fx, y, [], null);
    check('Yavimaya Bloomsage: power 5 is not enough, it stays unprepared', a.counters === 1 && !y.prepared); } }
//@@TESTS
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
