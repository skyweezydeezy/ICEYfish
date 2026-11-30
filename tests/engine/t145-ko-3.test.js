// T-145 part C, CT35 batch 2a (cards K-O): Lifestream's Blessing, Orcrist, Klauth, Karn (restricted mana kept until end of turn).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Lifestream's Blessing", 'Orcrist, Goblin-cleaver', 'Klauth, Unrivaled Ancient', 'Karn, Legacy Reforged', 'Serra Angel', 'Forest', 'Sol Ring', 'Llanowar Elves', 'Llanowar Elves', 'Outrageous Robbery', 'Locke, Treasure Hunter', 'Lightning Bolt', 'Malevolent Whispers', 'Nibelheim Aflame'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
for (const n of NAMES.slice(0, 4).concat(['Outrageous Robbery', 'Locke, Treasure Hunter', 'Malevolent Whispers', 'Nibelheim Aflame'])) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no partial line', !bad.length, bad.map(r => r.text).join(' | ').slice(0, 80)); }
// Lifestream's Blessing
{ const fx = by("Lifestream's Blessing").a.spellFx;
  const g = bare(); put(g, 'Serra Angel'); const l0 = g.life; g._spellInst = inst(g, "Lifestream's Blessing"); G.applyEffects(g, fx, null, [], null);
  check("Lifestream's Blessing from the hand: draws X = 4 (Serra Angel's power), no life", g.hand.length === 4 && g.life === l0, g.hand.length + ' ' + (g.life - l0));
  const g2 = bare(); put(g2, 'Serra Angel'); const l2 = g2.life; const si = inst(g2, "Lifestream's Blessing"); si.foretoldTurn = 2; g2._spellInst = si; G.applyEffects(g2, fx, null, [], null);
  check("Lifestream's Blessing cast from exile (foretold): draws 4 and gains twice that, 8 life", g2.hand.length === 4 && g2.life - l2 === 8, g2.hand.length + ' ' + (g2.life - l2));
  const g3 = bare(); const l3 = g3.life; g3._spellInst = inst(g3, "Lifestream's Blessing"); g3._spellInst.foretoldTurn = 2; G.applyEffects(g3, fx, null, [], null); check("Lifestream's Blessing with no creature: X = 0, nothing", g3.hand.length === 0 && g3.life === l3); }
// Orcrist
{ const t = by('Orcrist, Goblin-cleaver').a.triggers.find(t => t.fx.some(f => f.type === 'tribeTreasure'));
  const g = bare(); put(g, 'Serra Angel'); put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); G.applyEffects(g, t.fx, null, [], null);
  check('Orcrist: the type you control most of (Angel x2) gives two Treasures', g.battlefield.filter(q => q.card.name === 'Treasure').length === 2, g.battlefield.filter(q => q.card.name === 'Treasure').length);
  const g2 = bare(); G.applyEffects(g2, t.fx, null, [], null); check('Orcrist with no creature: no Treasure', !g2.battlefield.some(q => q.card.name === 'Treasure')); }
// Klauth
{ const t = by('Klauth, Unrivaled Ancient').a.triggers.find(t => t.fx.some(f => f.type === 'restrictMana'));
  const g = bare(); const k = put(g, 'Klauth, Unrivaled Ancient'), a = put(g, 'Serra Angel'); k.attacking = true; a.attacking = true; const pw = G.powerOf(g, k) + G.powerOf(g, a);
  G.applyEffects(g, t.fx, k, [], null);
  check('Klauth: adds X mana, X = total power of the attacking creatures (' + pw + ')', g.floating.length === pw, g.floating.length);
  check('Klauth: the mana is kept until end of turn and can be any colour', g.floating.every(u => u.eot && u.colors.size === 5));
  g._payFor = inst(g, 'Serra Angel'); const ok = G.allUnits(g).length; g._payFor = null;
  check('Klauth: it pays for a spell', ok >= pw, ok);
  g._payFor = { abilityOf: a, card: a.card }; const ab = G.allUnits(g).filter(u => u.floating).length; g._payFor = null;
  check('Klauth: it cannot pay for an ability', ab === 0, ab); }
// Karn
{ const t = by('Karn, Legacy Reforged').a.triggers.find(t => t.fx.some(f => f.type === 'restrictMana'));
  const g = bare(); const k = put(g, 'Karn, Legacy Reforged'); put(g, 'Sol Ring'); G.applyEffects(g, t.fx, k, [], null);
  check('Karn: {C} for each artifact (Karn and Sol Ring = 2), kept until end of turn', g.floating.length === 2 && g.floating.every(u => u.eot && u.colors.has('C')), g.floating.length);
  g._payFor = inst(g, 'Serra Angel'); const non = G.allUnits(g).filter(u => u.floating).length; g._payFor = inst(g, 'Sol Ring'); const art = G.allUnits(g).filter(u => u.floating).length; g._payFor = null;
  check('Karn: the mana cannot cast a nonartifact spell but can cast an artifact spell', non === 0 && art === 2, non + ' ' + art); }
const duel = () => { const pod = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); pod.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.floating = []; x.library = x.library.slice(0, 40); }); return pod.games; };
// Outrageous Robbery (a real opponent)
{ const fx = by('Outrageous Robbery').a.spellFx; const [a, b] = duel(); a.xValue = 3; const l0 = b.library.length; const top = b.library.slice(0, 3);
  G.applyEffects(a, fx, null, [], null);
  check('Outrageous Robbery X=3: three cards leave the opponent\'s library and are playable by you with any mana', b.library.length === l0 - 3 && top.every(c => a.hand.includes(c) && c.anyMana && c.temp > a.turn + 100), b.library.length + ' ' + a.hand.length);
  const g = bare(); g.xValue = 3; G.applyEffects(g, fx, null, [], null); check('Outrageous Robbery in a goldfish (no opponent library): nothing happens', g.hand.length === 0); }
// Locke
{ const t = by('Locke, Treasure Hunter').a.triggers.find(t => t.fx.some(f => f.type === 'lockeMug'));
  const [a, b] = duel(); const nl = a.library.find(c => !c.card.a.isLand); a.library.splice(a.library.indexOf(nl), 1); a.library.unshift(nl); const nb = b.library.find(c => !c.card.a.isLand); b.library.splice(b.library.indexOf(nb), 1); b.library.unshift(nb); const l1 = b.library.length;
  G.applyEffects(a, t.fx, null, [], null);
  check('Locke: each player mills a card; your nonland card may be cast from the graveyard this turn; no Treasure without a land', b.library.length === l1 - 1 && a.hand.includes(nl) && a.permFrom !== 0 && !a.battlefield.some(q => q.card.name === 'Treasure'), a.hand.length);
  const [c, d] = duel(); const ld = c.library.find(x => x.card.a.isLand); c.library.splice(c.library.indexOf(ld), 1); c.library.unshift(ld); G.applyEffects(c, t.fx, null, [], null);
  check('Locke: a land milled creates a Treasure and leaves nothing to cast', c.battlefield.some(q => q.card.name === 'Treasure') && !c.hand.includes(ld) && c.graveyard.includes(ld)); }
// Malevolent Whispers (a real opponent)
{ const fx = by('Malevolent Whispers').a.spellFx; const [a, b] = duel(); const v = G.enterWithTriggers(b, { iid: b.nextIid++, card: by('Serra Angel') }, {}, []); v.tapped = true; const p0 = G.powerOf(b, v);
  G.applyEffects(a, fx, null, [], null); const t = a.battlefield.find(q => q.card.name === 'Serra Angel');
  check('Malevolent Whispers: you gain control, it untaps, gets +2/+0 and has haste until end of turn', !!t && !b.battlefield.includes(v) && !t.tapped && G.powerOf(a, t) === p0 + 2 && !t.sick, t && G.powerOf(a, t) + ' ' + p0); }
// Nibelheim Aflame
{ const fx = by('Nibelheim Aflame').a.spellFx; const [a, b] = duel(); const big = G.enterWithTriggers(a, { iid: a.nextIid++, card: by('Serra Angel') }, {}, []); const el = G.enterWithTriggers(a, { iid: a.nextIid++, card: by('Llanowar Elves') }, {}, []); const oe = G.enterWithTriggers(b, { iid: b.nextIid++, card: by('Llanowar Elves') }, {}, []);
  a.hand = [inst(a, 'Forest')]; a._spellInst = inst(a, 'Nibelheim Aflame'); G.applyEffects(a, fx, null, [], null);
  check('Nibelheim Aflame from the hand: your Serra Angel (power 4) deals 4 to each other creature: both Elves die, the Angel lives, the hand stays', a.battlefield.includes(big) && !a.battlefield.includes(el) && !b.battlefield.includes(oe) && a.hand.length === 1, a.battlefield.length + ' ' + b.battlefield.length);
  const [c, d] = duel(); G.enterWithTriggers(c, { iid: c.nextIid++, card: by('Serra Angel') }, {}, []); c.hand = [inst(c, 'Forest'), inst(c, 'Forest')]; const si = inst(c, 'Nibelheim Aflame'); si.castYardNow = true; c._spellInst = si; c.hand.push(si); G.applyEffects(c, fx, null, [], null);
  check('Nibelheim Aflame cast from a graveyard: the hand is discarded and four cards are drawn', c.hand.length === 5 && c.hand.filter(i => i === si).length === 1 && c.graveyard.length >= 2, c.hand.length + ' ' + c.graveyard.length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
