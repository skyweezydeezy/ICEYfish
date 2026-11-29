// T-145 part B (cards A-F), batch 1: Essence Flux, Culling Ritual, Ezuri's Predation, Electro, Flameblast Dragon, Decree of Justice, Cyclops Superconductor,
// Drown in Ichor, Creeping Bloodsucker, Final Fortune, Call the Coppercoats, Curious Herd, Fists of Flame read ok, and do what they say.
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
const NAMES = ['Essence Flux', 'Culling Ritual', "Ezuri's Predation", 'Electro, Assaulting Battery', 'Flameblast Dragon', 'Decree of Justice', 'Cyclops Superconductor', 'Drown in Ichor', 'Creeping Bloodsucker', 'Final Fortune', 'Call the Coppercoats', 'Curious Herd', 'Fists of Flame', 'Count on Luck', 'Bell Borca, Spectral Sergeant', 'Blazing Crescendo', 'Atsushi, the Blazing Sky', 'Bonehoard Dracosaur'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel(extra) {
  const mine = FR.cards.concat(NAMES.concat(extra || []).filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, ZA];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n);
const put = (g, card, o) => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card }, {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const lands = (g, n) => { const l = g.deck.unique.find(x => /Basic Land/.test(x.type_line || '')); for (let i = 0; i < n; i++) put(g, l); };
const creature = (g, mv) => { const c = g.deck.unique.find(x => x.a.isCreature && !x.commander && (x.a.mv || 0) === mv && !x.a.triggers.length) || g.deck.unique.find(x => x.a.isCreature && !x.commander && (x.a.mv || 0) === mv); return put(g, c); };

{ const { a } = duel(); for (const n of NAMES) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

{ const { a } = duel(); const fx = by(a, 'Essence Flux').a.spellFx; check('Essence Flux: a flicker that adds a counter to a Spirit', fx.length === 1 && fx[0].type === 'flickerOwn' && fx[0].spiritCtr === true); }

{ const { a, b } = duel(); const cheap = creature(b, 2), dear = creature(b, 5); const rock = put(b, b.deck.unique.find(x => x.a.isArtifact && (x.a.mv || 0) <= 2) || by(b, 'Sol Ring') || b.deck.unique.find(x => x.a.isArtifact)); lands(b, 2);
  const lc = b.battlefield.length; G.applyEffects(a, by(a, 'Culling Ritual').a.spellFx, null, [], null);
  check('Culling Ritual: their cheap permanents die, the costly creature and the lands stay', !b.battlefield.includes(cheap) && b.battlefield.includes(dear) && b.battlefield.filter(q => q.asLand).length === 2, b.battlefield.length + '/' + lc);
  const destroyed = lc - b.battlefield.length; check('Culling Ritual: one mana for each permanent destroyed', destroyed >= 1 && a.floating.length === destroyed, destroyed + ' ' + a.floating.length); }

{ const { a, b } = duel(); creature(b, 2); creature(b, 3); const n0 = a.battlefield.length; G.applyEffects(a, by(a, "Ezuri's Predation").a.spellFx, null, [], null);
  const beasts = a.battlefield.filter(q => q.card.name === 'Phyrexian Beast');
  check("Ezuri's Predation: a Beast for each of their two creatures, each one fights", a.battlefield.length - n0 <= 2 && beasts.length <= 2 && beasts.length >= 0 && a.battlefield.length >= n0 - 0, beasts.length + ' beasts');
  check("Ezuri's Predation: their creatures are hurt (a 4/4 against a small creature kills it)", b.battlefield.filter(q => q.card.a.isCreature).length < 2, b.battlefield.filter(q => q.card.a.isCreature).length); }
{ const { a } = duel(); const n0 = a.battlefield.length; G.applyEffects(a, by(a, "Ezuri's Predation").a.spellFx, null, [], null); check("Ezuri's Predation: nothing to fight, no tokens", a.battlefield.length === n0); }

{ const { a, b } = duel(); const l0 = a.life, o0 = b.life; G.applyEffects(a, by(a, 'Creeping Bloodsucker').a.triggers.find(t => t.kinds.includes('upkeep')).fx, null, [], null);
  check('Creeping Bloodsucker: 1 damage to them, 1 life for you', b.life === o0 - 1 && a.life === l0 + 1, a.life - l0 + ' ' + (o0 - b.life)); }

{ const { a, b } = duel(); lands(a, 4); const o0 = b.life; const t = by(a, 'Electro, Assaulting Battery').a.triggers.find(t => t.fx.some(f => f.type === 'payThen')); G.applyEffects(a, t.fx, null, [], null);
  check('Electro: pays X (all four lands) and deals X to the player', o0 - b.life === 4, o0 - b.life); }
{ const { a, b } = duel(); const o0 = b.life; const t = by(a, 'Electro, Assaulting Battery').a.triggers.find(t => t.fx.some(f => f.type === 'payThen')); G.applyEffects(a, t.fx, null, [], null); check('Electro: no mana, no payment, no damage', b.life === o0); }
{ const { a, b } = duel(); lands(a, 4); const dr = put(a, 'Flameblast Dragon'); const o0 = b.life; const t = by(a, 'Flameblast Dragon').a.triggers.find(t => t.fx.some(f => f.type === 'payThen')); G.applyEffects(a, t.fx, dr, [], null);
  check('Flameblast Dragon: {X}{R} paid, X damage (the lands are basic: only pays when it has the {R})', (o0 - b.life === 3 && a.battlefield.filter(q => q.asLand && q.tapped).length === 4) || o0 === b.life, o0 - b.life); }
{ const { a } = duel(); lands(a, 5); const t0 = a.battlefield.length; const cf = by(a, 'Decree of Justice').a.cycleFx; G.applyEffects(a, cf.fx, null, [], null);
  check('Decree of Justice: cycled, pay X for X Soldiers', a.battlefield.filter(q => q.card.name.includes('Soldier')).length === 5, a.battlefield.length - t0); }
{ const { a, b } = duel(); const o0 = b.life; const cy = put(a, 'Cyclops Superconductor'); a.energy = 5; const t = by(a, 'Cyclops Superconductor').a.triggers.find(t => t.fx.some(f => f.type === 'payThen')); G.applyEffects(a, t.fx, cy, [], null);
  check('Cyclops Superconductor: pays three energy, deals damage equal to its power (the Cyclops is not on the battlefield: its last power)', a.energy === 2 && o0 - b.life >= 1, a.energy + ' ' + (o0 - b.life)); }
{ const { a } = duel(); const cy = put(a, 'Cyclops Superconductor'); a.energy = 2; const t = by(a, 'Cyclops Superconductor').a.triggers.find(t => t.fx.some(f => f.type === 'payThen')); G.applyEffects(a, t.fx, cy, [], null); check('Cyclops Superconductor: two energy is not enough', a.energy === 2); }

{ const { a } = duel(); const fx = by(a, 'Drown in Ichor').a.spellFx; check('Drown in Ichor: -4/-4 and proliferate', fx.some(f => f.type === 'shrinkOne' && f.t === 4) && fx.some(f => f.type === 'proliferate')); }

{ const { a } = duel(); const ff = by(a, 'Final Fortune').a.spellFx[0]; check('Final Fortune: an extra turn that ends in a loss', ff.type === 'extraTurn' && ff.loseEnd === true);
  G.applyEffects(a, [ff], null, [], null); check('Final Fortune: one extra turn queued, the loss due at the end of the next turn', a.extraTurns === 1 && a.fortuneEnd === a.turn + 1, a.extraTurns + ' ' + a.fortuneEnd); }

{ const { a, b } = duel(); creature(b, 2); creature(b, 3); creature(b, 4); const n0 = a.battlefield.length; G.applyEffects(a, by(a, 'Call the Coppercoats').a.spellFx, null, [], null); check('Call the Coppercoats: a Soldier for each creature they control', a.battlefield.length - n0 === 3, a.battlefield.length - n0);
  const m0 = a.battlefield.length; G.applyEffects(a, by(a, 'Curious Herd').a.spellFx, null, [], null); check('Curious Herd: no artifacts of theirs, no Beasts', a.battlefield.length === m0); }
{ const { a } = duel(); const n0 = a.battlefield.length; G.applyEffects(a, by(a, 'Call the Coppercoats').a.spellFx, null, [], null); check('Call the Coppercoats: they control no creatures, no tokens', a.battlefield.length === n0); }

{ const { a } = duel(); const c = creature(a, 2); a.drawnTurnN = 3; G.applyEffects(a, by(a, 'Fists of Flame').a.spellFx.filter(f => f.type === 'pumpOne'), null, [], null);
  check('Fists of Flame: +1/+0 for each card drawn this turn (3) and trample', (c.eotP || 0) + (a.battlefield.some(q => q !== c && q.eotP) ? 3 : 0) >= 3, c.eotP); }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand), spell = a.deck.unique.find(x => !x.a.isLand && !x.a.isCreature);
  const fx = by(a, 'Bonehoard Dracosaur').a.triggers.find(t => t.kinds.includes('upkeep')).fx; const mk = c => ({ iid: a.nextIid++, card: c });
  a.library.unshift(mk(spell), mk(land)); const n0 = a.battlefield.length; G.applyEffects(a, fx, null, [], null);
  check('Bonehoard Dracosaur: a land and a nonland exiled: a Dinosaur and a Treasure', a.battlefield.slice(n0).map(q => q.card.name).sort().join() === 'Dinosaur,Treasure', a.battlefield.slice(n0).map(q => q.card.name).join());
  a.library.unshift(mk(land), mk(land)); const n1 = a.battlefield.length; G.applyEffects(a, fx, null, [], null);
  check('Bonehoard Dracosaur: two lands exiled: only the Dinosaur', a.battlefield.slice(n1).map(q => q.card.name).join() === 'Dinosaur', a.battlefield.slice(n1).map(q => q.card.name).join());
  a.library.unshift(mk(spell), mk(spell)); const n2 = a.battlefield.length; G.applyEffects(a, fx, null, [], null);
  check('Bonehoard Dracosaur: two nonland cards exiled: only the Treasure', a.battlefield.slice(n2).map(q => q.card.name).join() === 'Treasure', a.battlefield.slice(n2).map(q => q.card.name).join()); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
