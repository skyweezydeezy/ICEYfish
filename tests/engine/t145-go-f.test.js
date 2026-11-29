// T-145 A-O batch AO3 (G-O half): Ghastly Death Tyrant, Herigast, Necrodominance, Highway Robbery, Heritage Reclamation, Oreskos Explorer, Inspiring Refrain, Ignite the Future,
// Lifestream's Blessing, Mission Briefing, Goblin Traprunner, Get Lost, Hell to Pay, Inkshield, Imoen read ok, and do what they say.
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
const NAMES = ['Ghastly Death Tyrant', 'Herigast, Erupting Nullkite', 'Necrodominance', 'Highway Robbery', 'Heritage Reclamation', 'Oreskos Explorer', 'Inspiring Refrain', 'Ignite the Future', "Lifestream's Blessing", 'Mission Briefing', 'Goblin Traprunner', 'Get Lost', 'Hell to Pay', 'Inkshield', 'Imoen, Mystic Trickster', 'Island', 'Plains', 'Swamp'];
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

{ const { a } = duel(); for (const n of NAMES.slice(0, 15)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// Ghastly Death Tyrant: you lose life equal to the destroyed enchantment's mana value
{ let done = null; for (const en of duel().b.deck.unique.filter(x => x.a.isEnchantment && !x.a.isCreature && (x.a.mv || 0) >= 2)) { const { a, b } = duel(); const pe = put(b, en); if (!b.battlefield.includes(pe)) continue; a.life = 40; const gt = put(a, "Ghastly Death Tyrant"); run(a, trig(a, "Ghastly Death Tyrant", "etb").fx[0].modes[0], gt); if (!b.battlefield.includes(pe)) { done = { en, life: a.life }; break; } }
  check('Ghastly Death Tyrant: an enchantment is destroyed and you lose life equal to its mana value', !!done && done.life === 40 - done.en.a.mv, done && (done.en.name + ' life ' + done.life)); }

// Herigast: exile your hand and draw three (only when the hand is small)
{ const { a } = duel(); const h = by(a, 'Herigast, Erupting Nullkite'); const fx = trig(a, 'Herigast, Erupting Nullkite', 'selfcast').fx; check('Herigast: reads exile the hand, then draw three', fx[0].type === 'exileHandDraw' && fx[0].n === 3);
  a.hand = [inst(a, 'Island'), inst(a, 'Swamp')]; a.exile = []; const lib0 = a.library.length; run(a, fx); check('Herigast: with two cards in hand: both exiled, three drawn', a.hand.length === 3 && a.exile.length === 2 && a.library.length === lib0 - 3, a.hand.length + ' ' + a.exile.length);
  a.hand = [1, 2, 3, 4, 5].map(() => inst(a, 'Island')); a.exile = []; run(a, fx); check('Herigast: with five cards in hand it keeps them', a.hand.length === 5 && !a.exile.length); }

// Necrodominance: pay any amount of life, draw that many
{ const { a } = duel(); const fx = trig(a, 'Necrodominance', 'end').fx; check('Necrodominance: reads pay any amount of life', fx[0].type === 'payAnyLife');
  a.life = 40; const lib0 = a.library.length; run(a, fx); const paid = 40 - a.life; check('Necrodominance: life paid = cards drawn (more than none)', paid > 0 && a.hand.length === paid && a.library.length === lib0 - paid, 'paid ' + paid + ' hand ' + a.hand.length);
  const { a: a2 } = duel(); a2.life = 8; run(a2, trig(a2, 'Necrodominance', 'end').fx); check('Necrodominance: at low life it pays nothing', a2.life === 8 && !a2.hand.length, a2.life); }

// Highway Robbery: discard a card or sacrifice a land, then draw two
{ const { a } = duel(); const fx = spell(a, 'Highway Robbery'); check('Highway Robbery: reads discard or sacrifice, then draw two', fx[0].type === 'discardOrLand');
  for (let i = 0; i < 6; i++) put(a, "Island"); a.hand = [inst(a, "Swamp")]; const lib0 = a.library.length; run(a, fx); check('Highway Robbery: a spare card is discarded and two are drawn', a.hand.length === 2 && a.graveyard.length === 1 && a.library.length === lib0 - 2, a.hand.length + ' ' + a.graveyard.length);
  const { a: a2 } = duel(); for (let i = 0; i < 6; i++) put(a2, 'Island'); a2.hand = []; const l0 = landN(a2); run(a2, spell(a2, 'Highway Robbery')); check('Highway Robbery: an empty hand: a land is sacrificed and two are drawn', landN(a2) === l0 - 1 && a2.hand.length === 2, landN(a2) + ' ' + a2.hand.length);
  const { a: a3 } = duel(); a3.hand = []; run(a3, spell(a3, 'Highway Robbery')); check('Highway Robbery: nothing to discard and no lands to spare: nothing happens', !a3.hand.length); }

// Heritage Reclamation: exile a card from a graveyard, draw a card
{ const { a, b } = duel(); const fxs = spell(a, 'Heritage Reclamation')[0].modes[2]; check('Heritage Reclamation: the third mode reads exile a graveyard card and draw', fxs.some(f => f.type === 'gyExileOne') && fxs.some(f => f.type === 'draw'));
  const c = cre(b, x => true); b.graveyard.push(inst(b, c)); const n0 = b.graveyard.length; run(a, fxs); check('Heritage Reclamation: the opponent\'s graveyard card is exiled and you draw', b.graveyard.length === n0 - 1 && b.exile.length === 1 && a.hand.length === 1); }

// Oreskos Explorer: X Plains, X = players who control more lands than you
{ const { a, b } = duel(); const fx = trig(a, 'Oreskos Explorer', 'etb').fx; check('Oreskos Explorer: reads the Plains search by lands', fx[0].type === 'oreskos');
  for (let i = 0; i < 4; i++) put(b, 'Plains'); a.library.unshift(inst(a, 'Plains'), inst(a, 'Plains')); run(a, fx); check('Oreskos Explorer: the opponent has more lands: one Plains comes to your hand', a.hand.length === 1 && /Plains/.test(a.hand[0].card.type_line), a.hand.length);
  const { a: a2 } = duel(); a2.library.unshift(inst(a2, 'Plains')); put(a2, 'Island'); run(a2, fx); check('Oreskos Explorer: no player has more lands: no Plains', a2.hand.length === 0); }

// Inspiring Refrain: draw two, then suspended again with three time counters
{ const { a } = duel(); const c = by(a, 'Inspiring Refrain'); check('Inspiring Refrain: the card is set to exile itself with three time counters', c.a.resuspend === 3, c.a.resuspend); }

// Ignite the Future: cast from a graveyard, the exiled cards are free
{ const { a } = duel(); const fx = spell(a, 'Ignite the Future'); a.library.unshift(inst(a, 'Island'), inst(a, 'Plains'), inst(a, 'Swamp')); const ig = inst(a, 'Ignite the Future');
  a._spellInst = ig; ig.castYardNow = true; run(a, fx); a._spellInst = null; check('Ignite the Future: from a graveyard, all three cards are free to play', a.hand.length >= 3 && a.hand.slice(0, 3).every(i => i.freeCast), a.hand.map(i => i.freeCast));
  const { a: a2 } = duel(); a2.library.unshift(inst(a2, 'Island'), inst(a2, 'Plains'), inst(a2, 'Swamp')); a2._spellInst = inst(a2, 'Ignite the Future'); run(a2, spell(a2, 'Ignite the Future')); a2._spellInst = null; check('Ignite the Future: cast from the hand, they are not free', a2.hand.length >= 3 && !a2.hand.some(i => i.freeCast)); }

// Lifestream's Blessing: draw X (the greatest power), twice X life when cast from exile
{ const { a } = duel(); put(a, cre(a, x => (x.a.power || 0) >= 3)); const X = Math.max(...a.battlefield.filter(G.isCreaturePerm).map(q => G.powerOf(a, q))); const fx = spell(a, "Lifestream's Blessing"); const lib0 = a.library.length; a.life = 20;
  const bl = inst(a, "Lifestream's Blessing"); a._spellInst = bl; run(a, fx); a._spellInst = null; check("Lifestream's Blessing: draws X cards, no life when cast from the hand", a.hand.length === X && a.life === 20 && X >= 3, X + ' ' + a.hand.length);
  const { a: a2 } = duel(); put(a2, cre(a2, x => (x.a.power || 0) >= 3)); const X2 = Math.max(...a2.battlefield.filter(G.isCreaturePerm).map(q => G.powerOf(a2, q))); a2.life = 20; const bl2 = inst(a2, "Lifestream's Blessing"); bl2.foretoldTurn = 3; a2._spellInst = bl2; run(a2, spell(a2, "Lifestream's Blessing")); a2._spellInst = null;
  check("Lifestream's Blessing: cast from exile (foretold): you also gain twice X life", a2.life === 20 + 2 * X2 && a2.hand.length === X2, a2.life); }

// Mission Briefing: surveil 2, then cast an instant or sorcery card from the graveyard this turn
{ const { a } = duel(); const sp = a.deck.unique.find(x => x.a.isInstantSorcery && x.name !== 'Mission Briefing'); const si = inst(a, sp); a.graveyard.push(si); run(a, spell(a, 'Mission Briefing'));
  check('Mission Briefing: the instant or sorcery card in the graveyard may be cast this turn and is exiled afterwards', si.yardCastTurn === a.turn && si.exileInstead === true, sp.name); }

// Goblin Traprunner: flip three coins, a tapped and attacking Goblin for each win
{ const { a } = duel(); const tr = put(a, 'Goblin Traprunner'); const fx = trig(a, 'Goblin Traprunner', 'attack').fx; check('Goblin Traprunner: reads three coin flips', fx[0].type === 'attackToken' && fx[0].flips === 3);
  let seen = new Set(); for (let s = 0; s < 40; s++) { const { a: x } = duel(); x.rnd = G.mulberry32(s + 1); const t2 = put(x, 'Goblin Traprunner'); const n0 = x.battlefield.length; run(x, fx, t2); const gob = x.battlefield.filter(q => q.token && /Goblin/.test(q.card.name)); seen.add(gob.length); if (gob.some(q => !q.attacking || !q.tapped)) { seen.add('bad'); } }
  check('Goblin Traprunner: 0 to 3 Goblins by the flips (all values seen), each tapped and attacking', [0, 1, 2, 3].every(k => seen.has(k)) && !seen.has('bad'), [...seen]); }

// Get Lost: the destroyed permanent's controller creates two Map tokens
{ const { a, b } = duel(); const t = put(b, cre(b, x => true)); run(a, spell(a, 'Get Lost')); const maps = b.battlefield.filter(q => q.token && /Map/.test(q.card.name));
  check('Get Lost: the creature is destroyed and its controller gets two Map tokens', !b.battlefield.includes(t) && maps.length === 2, maps.length); }

// Hell to Pay: excess damage makes tapped Treasure tokens
{ const { a, b } = duel(); const t = put(b, cre(b, x => (x.a.toughness || 9) <= 3)); const tough = G.toughnessOf(b, t); a.xValue = tough + 3; const fx = spell(a, 'Hell to Pay'); a.floating = []; const o = a.xValue; a.xValue = o; run(a, fx.map(f => Object.assign({}, f, { n: tough + 3 })));
  const tr = a.battlefield.filter(q => q.token && /Treasure/.test(q.card.name)); check('Hell to Pay: X damage kills it and the excess becomes tapped Treasure tokens', !b.battlefield.includes(t) && tr.length === 3 && tr.every(q => q.tapped), tr.length + ' (toughness ' + tough + ')'); }

// Inkshield: combat damage to you is prevented, each point makes a 2/1 flying Inkling
{ const { a, b } = duel(); run(a, spell(a, 'Inkshield')); check("Inkshield: reads prevent combat damage", a.combatShield === ((a.match || a).seq || 0));
  const atk = put(b, cre(b, x => (x.a.power || 0) >= 3 && !x.a.triggers.length)); atk.sick = false; b.opp = a; a.opp = b; const life0 = a.life; G.combat(b); const ink = a.battlefield.filter(q => q.token && /Inkling/.test(q.card.name));
  check('Inkshield: an attack is prevented and one Inkling per damage prevented', a.life === life0 && ink.length === G.powerOf(b, atk) && ink.length >= 3, ink.length + ' life ' + a.life + ' power ' + G.powerOf(b, atk)); }

// Imoen: another card if you've completed a dungeon
{ const { a } = duel(); const fx = trig(a, 'Imoen, Mystic Trickster', 'end').fx; check('Imoen: reads the extra draw for a completed dungeon', fx.some(f => f.type === 'drawIfDungeon'));
  a.initiative = true; a.dungeonsDone = 0; const e = a.hand.length; run(a, fx); const n1 = a.hand.length - e; const { a: a2 } = duel(); a2.initiative = true; a2.dungeonsDone = 1; run(a2, trig(a2, 'Imoen, Mystic Trickster', 'end').fx); check('Imoen: one card without a completed dungeon, two with one', n1 === 1 && a2.hand.length === 2, n1 + ' ' + a2.hand.length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
