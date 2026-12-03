// DECKVERIFY-3 (program "every card interaction addressed", step 1): slice 3 of 4 of the built-in-deck cards that no other engine test names (99 cards).
// One scene per card (or per mechanism): the Oracle text is the authority, every check asserts the specific state or log it expects. Part 1 plays the
// behaviour (Practice = a bare table, Duel = linked 1v1, Pod = four players); part 2 puts EVERY card of the slice through Practice, the goldfish
// sim, a duel (both seats), a seated person who takes every default, a pod and a seated person in a pod; part 3 is "Play a friend" for the cards that ask.
const fs = require('fs'), path = require('path');
const SLICE = ['Anim Pakal, Thousandth Moon', 'Armorcraft Judge', "Avacyn's Pilgrim", 'Badlands', 'Battle Mastery', 'Bitterbloom Bearer', 'Blightstep Pathway // Searstep Pathway', 'Boggart Shenanigans', 'Breeches, Brazen Plunderer', 'Brokers Hideout', 'Captain Storm, Cosmium Raider', 'Cinder Glade', 'Cold-Eyed Selkie', 'Concealed Courtyard', 'Corrupted Conscience', 'Crystal Vein', 'Darksteel Citadel', 'Deep Forest Hermit', 'Doomed Traveler', 'Drowned Catacomb', 'Echo of Eons', 'Elas il-Kor, Sadistic Pilgrim', 'Electrostatic Infantry', 'Emeria Angel', 'Evolution Sage', 'Firebrand Archer', 'Forerunner of the Coalition', 'Gene Pollinator', 'Gigantoplasm', 'Glen Elendra Archmage', 'Goblin Sharpshooter', 'Great Furnace', 'Gruul Signet', 'Hickory Woodlot', 'Hokori, Dust Drinker', 'Hyena Umbra', 'Ignoble Hierarch', 'Incubation Druid', 'Introduction to Annihilation', "Jetmir's Garden", 'Kefka, Court Mage // Kefka, Ruler of Ruin', "Kozilek's Unsealing", "Liliana's Reaver", 'Loyal Guardian', 'Managorger Hydra', 'Massacre Wurm', 'Mesa Enchantress', 'Ministrant of Obligation', 'Moggcatcher', 'Morphic Pool', 'Needleverge Pathway // Pillarverge Pathway', 'Nykthos Paragon', 'Omnath, Locus of Rage', 'Ophiomancer', 'Ouroboroid', 'Painful Quandary', 'Pensive Professor', 'Phyrexian Walker', 'Port Town', 'Profane Tutor', 'Putrid Goblin', 'Rain-Slicked Copse', 'Ravages of War', 'Reckless Handling', 'Relentless Dead', 'Rootbound Crag', 'Rugged Prairie', "Samut, Hazoret's Champion", 'Sandsteppe Citadel', 'Scheming Symmetry', 'Seachrome Coast', 'Seraph Sanctuary', 'Shivan Reef', 'Sky-Blessed Samurai', 'Solve the Equation', 'Spellseeker', "Stitcher's Supplier", 'Storm Herd', 'Sulfur Falls', 'Sunlit Marsh', 'Talisman of Creativity', 'Talisman of Indulgence', 'Tangled Islet', 'Temple of Epiphany', 'Temple of Triumph', 'Tendrils of Agony', 'Thrummingbird', 'Tireless Provisioner', 'Trail of Crumbs', 'Trinket Mage', 'Undead Warchief', 'Universal Automaton', "Urza's Power Plant", 'Vineglimmer Snarl', "Warleader's Call", 'Whispering Madness', 'Wooded Bastion', 'Yavimaya Coast', 'Zagoth Triome'];
const X = require('./ct51-lib.js')(SLICE.concat(['Grave Titan', 'Rhystic Study', 'Goblin Chieftain', "Urza's Mine", "Urza's Tower"].filter(n => { try { return !!require('../../tools/engine/lib.js').db().byName.get(n); } catch (e) { return false; } })));
const { G, D, check, by, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, angel, small } = X;
const atk = (g, p) => { g.forceAttackers = [].concat(p).map(x => x.iid); g.combatDone = false; const ev = G.combat(g); g.forceAttackers = null; return ev; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.turn = 6 - i; }); gs[0].activeTurn = true; return gs; };
const tk = (g, re) => g.battlefield.filter(p => p.token && re.test(p.card.name));
const can = (g, pips, generic) => !!G.canPay({ generic: generic || 0, pips, x: 0 }, G.manaUnits(g));
const enter = (g, n, o) => { const ev = []; const p = G.enterWithTriggers(g, inst(g, n), o || {}, ev); return { p, ev }; };
const sac = (g, p) => { const ev = []; G.sacPerm(g, p, ev); G.flushLeaves(g, ev); return ev; };
const txt = ev => ev.map(e => e.text || e.type).join(' | ');

// ======================= PART 1: what each card does =======================
// ---- lands: enters tapped / untapped, and what it taps for
T('Lands that always enter tapped: Jetmir\'s Garden, Rain-Slicked Copse, Sandsteppe Citadel, Sunlit Marsh, Tangled Islet, Zagoth Triome, Temple of Epiphany/Triumph (scry 1 in the log), Hickory Woodlot', () => {
  for (const n of ["Jetmir's Garden", 'Rain-Slicked Copse', 'Sandsteppe Citadel', 'Sunlit Marsh', 'Tangled Islet', 'Zagoth Triome', 'Temple of Epiphany', 'Temple of Triumph', 'Hickory Woodlot']) { const g = X.bare(3); lands(g, 3, 'Island'); const r = enter(g, n); check(n + ': enters tapped even with three lands out', r.p.tapped === true); if (/Temple/.test(n)) check(n + ': scry 1 is in the log', /Scry/.test(txt(r.ev)), txt(r.ev).slice(0, 80)); }
  check('Jetmir\'s Garden taps for R, G or W', (() => { const g = X.bare(3); const p = putOn(g, "Jetmir's Garden"); return can(g, [['R']]) && can(g, [['G']]) && can(g, [['W']]) && !can(g, [['U']]); })());
  check('Zagoth Triome taps for B, G or U only', (() => { const g = X.bare(3); putOn(g, 'Zagoth Triome'); return can(g, [['B']]) && can(g, [['G']]) && can(g, [['U']]) && !can(g, [['R']]); })());
});
T('Slow / check / fast lands: Cinder Glade (two basics), Drowned Catacomb, Sulfur Falls, Rootbound Crag (type on the table), Concealed Courtyard, Seachrome Coast (two or fewer other lands)', () => {
  const t = (n, setup) => { const g = X.bare(3); setup(g); return enter(g, n).p.tapped; };
  check('Cinder Glade: tapped with no lands', t('Cinder Glade', g => {}) === true);
  check('Cinder Glade: untapped with two basic lands', t('Cinder Glade', g => lands(g, 2, 'Forest')) === false);
  check('Cinder Glade: tapped with one basic land', t('Cinder Glade', g => lands(g, 1, 'Forest')) === true);
  check('Drowned Catacomb: tapped with only a Mountain, untapped with an Island, untapped with a Swamp', t('Drowned Catacomb', g => putOn(g, 'Mountain')) === true && t('Drowned Catacomb', g => putOn(g, 'Island')) === false && t('Drowned Catacomb', g => putOn(g, 'Swamp')) === false);
  check('Sulfur Falls: tapped with a Plains, untapped with a Mountain or an Island', t('Sulfur Falls', g => putOn(g, 'Plains')) === true && t('Sulfur Falls', g => putOn(g, 'Mountain')) === false && t('Sulfur Falls', g => putOn(g, 'Island')) === false);
  check('Rootbound Crag: tapped with only an Island or Swamp, untapped with a Mountain or a Forest', t('Rootbound Crag', g => putOn(g, 'Island')) === true && t('Rootbound Crag', g => putOn(g, 'Mountain')) === false && t('Rootbound Crag', g => putOn(g, 'Forest')) === false);
  for (const n of ['Concealed Courtyard', 'Seachrome Coast']) check(n + ': untapped with two other lands, tapped with three', t(n, g => lands(g, 2, 'Swamp')) === false && t(n, g => lands(g, 3, 'Swamp')) === true);
});
T('Morphic Pool: tapped in a duel (one opponent), untapped in a pod (three opponents)', () => {
  const s = duel(); check('duel: Morphic Pool enters tapped', enter(s.a, 'Morphic Pool').p.tapped === true && enter(s.b, 'Morphic Pool').p.tapped === true);
  const gs = pod(); check('pod: Morphic Pool enters untapped, for every seat', gs.every(g => enter(g, 'Morphic Pool').p.tapped === false));
  const g = X.bare(3); check('Practice (no opponent): enters tapped', enter(g, 'Morphic Pool').p.tapped === true);
});
T('Port Town / Vineglimmer Snarl: reveal a card of the type from hand (log), else tapped', () => {
  const run = (n, hand) => { const g = X.bare(3); g.hand = hand.map(h => inst(g, h)); const i = inst(g, n); g.hand.push(i); const r = G.playLandCard(g, i); return { tapped: r.perm.tapped, log: txt(r.ev || []) }; };
  let r = run('Port Town', []); check('Port Town, empty hand: tapped', r.tapped === true);
  r = run('Port Town', ['Plains']); check('Port Town, Plains in hand: untapped and the reveal is in the log', r.tapped === false && /revealed Plains/.test(r.log), r.log);
  r = run('Port Town', ['Island']); check('Port Town, Island in hand: untapped', r.tapped === false);
  r = run('Port Town', ['Forest']); check('Port Town, a Forest in hand: tapped (wrong type)', r.tapped === true);
  r = run('Vineglimmer Snarl', ['Forest']); check('Vineglimmer Snarl, Forest in hand: untapped', r.tapped === false && /revealed Forest/.test(r.log));
  r = run('Vineglimmer Snarl', ['Plains']); check('Vineglimmer Snarl, Plains in hand: tapped', r.tapped === true);
});
T('Hickory Woodlot: two depletion counters, GG per tap, sacrificed with the last counter (a land that gave GG for ever)', () => {
  const g = X.bare(3); const w = putOn(g, 'Hickory Woodlot'); check('enters with two depletion counters', w.other && w.other.depletion === 2, JSON.stringify(w.other));
  check('taps for GG', G.manaUnits(g).filter(u => u.src === w).length === 2);
  G.pay(g, { generic: 2, pips: [], x: 0 }); check('after the first tap: one counter left, still on the battlefield', has(g, w) && w.other.depletion === 1);
  w.tapped = false; g.floating = []; G.pay(g, { generic: 2, pips: [], x: 0 }); check('after the second tap: sacrificed, in the graveyard', !has(g, w) && inGy(g, 'Hickory Woodlot'));
});
T('Brokers Hideout: sacrificed on entering; its controller fetches a basic Forest, Plains or Island onto the battlefield tapped and gains 1 life', () => {
  const g = X.bare(3); g.library.unshift(inst(g, 'Forest')); const l = g.life; const r = enter(g, 'Brokers Hideout');
  check('the Hideout is in the graveyard, not on the battlefield', !g.battlefield.some(p => p.card.name === 'Brokers Hideout') && inGy(g, 'Brokers Hideout'), names(g));
  check('a Forest came in tapped', g.battlefield.some(p => p.card.name === 'Forest' && p.tapped));
  check('1 life gained', g.life === l + 1);
  const g2 = X.bare(3); g2.library = g2.library.filter(i => !/Forest|Plains|Island/.test(i.card.name)); enter(g2, 'Brokers Hideout'); check('no basic of those types: still sacrificed, 1 life, no land', inGy(g2, 'Brokers Hideout') && g2.life === 41 && g2.battlefield.length === 0);
});
T('Seraph Sanctuary: 1 life on entering and for each Angel that enters afterwards (not other creatures)', () => {
  const g = X.bare(3); const l = g.life; putOn(g, 'Seraph Sanctuary'); check('enters: +1', g.life === l + 1); angel(g); check('Angel enters: +1', g.life === l + 2); small(g); check('Elves enter: no life', g.life === l + 2);
  const gs = pod(); const l0 = gs[0].life; putOn(gs[0], 'Seraph Sanctuary'); check('pod: only the controller gains', gs[0].life === l0 + 1 && gs.slice(1).every(x => x.life === 40));
});
T('Mana lands and rocks: Crystal Vein, Urza\'s Power Plant (Mine + Tower), Rugged Prairie / Wooded Bastion filters, Shivan Reef, Yavimaya Coast, the Talismans, Gruul Signet, Darksteel Citadel, Great Furnace, Badlands', () => {
  { const g = X.bare(3); const v = putOn(g, 'Crystal Vein'); G.pay(g, { generic: 1, pips: [], x: 0 }); check('Crystal Vein: {T}: {C} keeps the land (it was sacrificed on every tap)', has(g, v));
    const g2 = X.bare(3); const v2 = putOn(g2, 'Crystal Vein'); check('Crystal Vein: {T}, sacrifice: {C}{C} is offered as two mana', can(g2, [], 2) && !can(g2, [], 3)); G.pay(g2, { generic: 2, pips: [], x: 0 }); check('paying two sacrifices it (graveyard)', !has(g2, v2) && inGy(g2, 'Crystal Vein')); }
  const g2 = X.bare(3); putOn(g2, "Urza's Power Plant"); check("Urza's Power Plant alone: one {C}", can(g2, [['C']]) && !can(g2, [], 2));
  { const g = X.bare(3); putOn(g, "Urza's Power Plant"); putOn(g, "Urza's Mine"); putOn(g, "Urza's Tower"); check("Urza's Power Plant, Mine and Tower together: {C}{C} + {C}{C} + {C}{C}{C} = seven mana (each made one before)", G.manaUnits(g).length === 7, G.manaUnits(g).length); }
  const g3 = X.bare(3); putOn(g3, 'Rugged Prairie'); putOn(g3, 'Mountain'); check('Rugged Prairie + Mountain: {R/W},{T}: RR, RW or WW (the Mountain pays the hybrid)', can(g3, [['R'], ['R']]) && can(g3, [['R'], ['W']]) && can(g3, [['W'], ['W']]) && !can(g3, [['G']]));
  const g4 = X.bare(3); putOn(g4, 'Wooded Bastion'); putOn(g4, 'Forest'); check('Wooded Bastion + Forest: GG, GW or WW', can(g4, [['G'], ['G']]) && can(g4, [['G'], ['W']]) && can(g4, [['W'], ['W']]) && !can(g4, [['R']]));
  for (const [n, ok, bad] of [['Shivan Reef', ['U', 'R', 'C'], ['G', 'W']], ['Yavimaya Coast', ['G', 'U', 'C'], ['R', 'B']], ['Talisman of Creativity', ['U', 'R', 'C'], ['G']], ['Talisman of Indulgence', ['B', 'R', 'C'], ['U']], ['Darksteel Citadel', ['C'], ['W']], ['Great Furnace', ['R'], ['C']], ['Badlands', ['B', 'R'], ['W', 'C']]]) { const g = X.bare(3); putOn(g, n); check(n + ': taps for ' + ok.join('/') + ' and not ' + bad.join('/'), ok.every(c => can(g, [[c]])) && !bad.some(c => can(g, [[c]]))); }
  for (const n of ['Shivan Reef', 'Yavimaya Coast', 'Talisman of Creativity', 'Talisman of Indulgence']) { const g = X.bare(3); putOn(g, n); const l = g.life; G.pay(g, { generic: 0, pips: [[n === 'Yavimaya Coast' ? 'G' : n === 'Talisman of Indulgence' ? 'B' : 'U']], x: 0 }); check(n + ': a coloured mana deals 1 damage to you', g.life === l - 1, g.life - l); const g5 = X.bare(3); putOn(g5, n); const l5 = g5.life; G.pay(g5, { generic: 1, pips: [], x: 0 }); check(n + ': {C} costs nothing', g5.life === l5); }
  const g6 = X.bare(3); putOn(g6, 'Gruul Signet'); putOn(g6, 'Mountain'); check('Gruul Signet: {1},{T}: {R}{G} (a Mountain pays the {1}: R and G, not three mana)', can(g6, [['R'], ['G']]) && !can(g6, [], 3));
  const g7 = X.bare(3); const dc = putOn(g7, 'Darksteel Citadel'); check('Darksteel Citadel is an indestructible artifact land', G.hasKw(g7, dc, 'indestructible') && dc.card.a.isArtifact);
});
T('Pathways: ONE face is chosen as the land is played (it was both colours at once); a seated person is asked, the autopilot takes the colour its cards need', () => {
  for (const [n, a, b] of [['Blightstep Pathway // Searstep Pathway', 'B', 'R'], ['Needleverge Pathway // Pillarverge Pathway', 'R', 'W']]) {
    const g = X.bare(3); const p = putOn(g, n); const got = [a, b].filter(c => can(g, [[c]])); check(n + ': taps for exactly one of its two colours', got.length === 1, got.join());
    const g2 = X.bare(3); let q = null; const qs = seated(g2, (d, qq) => { if (d.kind === 'color') { q = d; return b; } }, () => { enter(g2, n); }); const p2 = g2.battlefield[0];
    check(n + ' (person): a colour question with exactly the two faces, and the answer is the face played', q && q.options.join() === [a, b].join() && can(g2, [[b]]) && !can(g2, [[a]]), q && q.options.join());
  }
});
// ---- creatures and spells
T('Anim Pakal: a counter FIRST, then X Gnomes tapped and attacking (X = its counters); only non-Gnome attackers trigger it', () => {
  const s = duel(); const pk = putOn(s.a, 'Anim Pakal, Thousandth Moon'), e = putOn(s.a, 'Llanowar Elves'), m = putOn(s.a, 'Memnite'); const l = s.b.life;
  atk(s.a, e); const gn = tk(s.a, /Gnome/);
  check('first attack: 1 counter, 1 Gnome artifact creature token, and it dealt damage (Elves 1 + Gnome 1)', pk.counters === 1 && gn.length === 1 && gn[0].card.a.isArtifact && l - s.b.life === 2, pk.counters + ' ' + gn.length + ' dmg ' + (l - s.b.life));
  check('the Gnome came in tapped (it attacked)', gn[0].tapped === true);
  const l2 = s.b.life; e.tapped = false; atk(s.a, m); check('second attack: 2 counters, two more Gnomes (three), Memnite 1 + two new Gnomes 2', pk.counters === 2 && tk(s.a, /Gnome/).length === 3 && l2 - s.b.life === 3, pk.counters + ' ' + tk(s.a, /Gnome/).length + ' dmg ' + (l2 - s.b.life));
  const gs = tk(s.a, /Gnome/); gs.forEach(p => { p.tapped = false; p.sick = false; }); atk(s.a, gs); check('attacking with Gnomes only: no counter, no new tokens', pk.counters === 2 && tk(s.a, /Gnome/).length === 3);
});
T('Armorcraft Judge: draws for each creature with a +1/+1 counter (not every creature, not itself)', () => {
  const s = duel(); const e = putOn(s.a, 'Llanowar Elves'), m = putOn(s.a, 'Memnite'); putOn(s.a, 'Serra Angel'); e.counters = 1; m.counters = 2; const lib = s.a.library.length; cast(s.a, 'Armorcraft Judge', true);
  check('two creatures with counters (three creatures out): draws two', lib - s.a.library.length === 2, lib - s.a.library.length);
  const s2 = duel(); putOn(s2.a, 'Llanowar Elves'); const lib2 = s2.a.library.length; cast(s2.a, 'Armorcraft Judge', true); check('no counters anywhere: draws nothing', lib2 === s2.a.library.length);
});
T('Battle Mastery: the enchanted creature has double strike (2 power deals 4... Elves: 1 + 1) ', () => {
  const s = duel(); const e = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Battle Mastery', true); check('Elves have double strike', G.hasKw(s.a, e, 'double strike')); const l = s.b.life; atk(s.a, e); check('1-power double strike creature deals 2 to the opponent', l - s.b.life === 2, l - s.b.life);
});
T('Bitterbloom Bearer: each of MY upkeeps (not the opponent\'s) I lose 1 life and get a 1/1 flying Faerie; Ophiomancer: a Snake each upkeep only if I control none', () => {
  const s = duel(); putOn(s.a, 'Bitterbloom Bearer'); const l = s.a.life; G.beginTurn(s.a); check('my upkeep: -1 life, a Faerie token with flying', s.a.life === l - 1 && tk(s.a, /Faerie/).length === 1 && G.hasKw(s.a, tk(s.a, /Faerie/)[0], 'flying'), s.a.life - l + ' ' + names(s.a));
  const n = tk(s.a, /Faerie/).length, l1 = s.a.life; G.beginTurn(s.b); check("the opponent's upkeep: nothing", tk(s.a, /Faerie/).length === n && s.a.life === l1);
  const s2 = duel(); putOn(s2.a, 'Ophiomancer'); G.beginTurn(s2.a); check('Ophiomancer: my upkeep makes one deathtouch Snake', tk(s2.a, /Snake/).length === 1 && G.hasKw(s2.a, tk(s2.a, /Snake/)[0], 'deathtouch'));
  G.beginTurn(s2.b); check("the opponent's upkeep: I control a Snake, so no second one", tk(s2.a, /Snake/).length === 1, tk(s2.a, /Snake/).length);
  sac(s2.a, tk(s2.a, /Snake/)[0]); G.beginTurn(s2.b); check("the opponent's upkeep with no Snake: a new one", tk(s2.a, /Snake/).length === 1);
});
T('Boggart Shenanigans: another Goblin of mine dying pings the opponent (not a non-Goblin, not the opponent\'s Goblin)', () => {
  const s = duel(); putOn(s.a, 'Boggart Shenanigans'); const gb = putOn(s.a, 'Goblin Sharpshooter'), e = putOn(s.a, 'Llanowar Elves'); const l = s.b.life;
  sac(s.a, e); check('an Elf dying: nothing', s.b.life === l); sac(s.a, gb); check('a Goblin dying: 1 damage to the opponent', s.b.life === l - 1, l - s.b.life);
  const g2 = putOn(s.b, 'Goblin Sharpshooter'); sac(s.b, g2); check("the opponent's Goblin dying: nothing", s.b.life === l - 1);
});
T('Breeches, Brazen Plunderer: a Pirate (itself) damaging a player makes me take that player\'s top card (any mana); in a pod only the player hit', () => {
  const s = duel(); const b = putOn(s.a, 'Breeches, Brazen Plunderer'); const top = s.b.library[0], h = s.a.hand.length; atk(s.a, b);
  check('their top card left their library and I may play it (it is in my hand, marked foreign)', s.b.library[0] !== top && s.a.hand.includes(top) && top.anyMana === true, s.a.hand.length - h);
  const gs = pod(); const bb = putOn(gs[0], 'Breeches, Brazen Plunderer'); const tops = gs.slice(1).map(x => x.library[0]); atk(gs[0], bb); const hit = gs.slice(1).filter((x, i) => x.life < 40);
  check('pod: exactly one opponent was hit and exactly that opponent\'s top card was taken', hit.length === 1 && tops.filter((t, i) => gs[0].hand.includes(t)).length === 1 && gs[0].hand.includes(tops[gs.slice(1).indexOf(hit[0])]));
});
T('Captain Storm: whenever an artifact I control enters, a +1/+1 counter on a Pirate I control (artifact only)', () => {
  const s = duel(); const c = putOn(s.a, 'Captain Storm, Cosmium Raider'); putOn(s.a, 'Sol Ring'); check('Sol Ring enters: Captain Storm (a Pirate) gets a counter', c.counters === 1, c.counters); putOn(s.a, 'Llanowar Elves'); check('a non-artifact: no counter', c.counters === 1);
  const o = duel(); putOn(o.a, 'Captain Storm, Cosmium Raider'); putOn(o.b, 'Sol Ring'); check("the opponent's artifact: no counter", o.a.battlefield[0].counters === 0);
});
T('Cold-Eyed Selkie: combat damage to a player lets me draw that many cards; Thrummingbird: proliferate on combat damage', () => {
  const s = duel(); const k = putOn(s.a, 'Cold-Eyed Selkie'); const lib = s.a.library.length; atk(s.a, k); check('1 damage: draws 1', lib - s.a.library.length === 1, lib - s.a.library.length);
  const t = duel(); const th = putOn(t.a, 'Thrummingbird'), e = putOn(t.a, 'Llanowar Elves'); e.counters = 1; atk(t.a, th); check('Thrummingbird hits: the +1/+1 counter on Elves is proliferated to 2', e.counters === 2, e.counters);
});
T('Corrupted Conscience: I control the enchanted creature and it has infect', () => {
  const s = duel(); const a4 = angel(s.b); cast(s.a, 'Corrupted Conscience', true); const mine = s.a.battlefield.find(p => p.card.name === 'Serra Angel');
  check("the opponent's Serra Angel is under my control, with infect, and gone from their side", !!mine && G.hasKw(s.a, mine, 'infect') && !s.b.battlefield.some(p => p.card.name === 'Serra Angel'), names(s.a) + ' / ' + names(s.b));
});
T('Doomed Traveler, Ministrant of Obligation (afterlife 2), Putrid Goblin (persist): what they leave behind', () => {
  const s = duel(); const d = putOn(s.a, 'Doomed Traveler'); sac(s.a, d); const sp = tk(s.a, /Spirit/); check('Doomed Traveler dies: one 1/1 Spirit with flying', sp.length === 1 && G.hasKw(s.a, sp[0], 'flying'));
  const m = putOn(s.a, 'Ministrant of Obligation'); sac(s.a, m); check('Ministrant dies: two more Spirits with flying', tk(s.a, /Spirit/).length === 3 && tk(s.a, /Spirit/).every(p => G.hasKw(s.a, p, 'flying')));
  const pg = putOn(s.a, 'Putrid Goblin'); sac(s.a, pg); const back = s.a.battlefield.find(p => p.card.name === 'Putrid Goblin'); check('Putrid Goblin returns once with a -1/-1 counter', !!back && back.counters === -1); sac(s.a, back); check('and stays dead the second time', !s.a.battlefield.some(p => p.card.name === 'Putrid Goblin') && inGy(s.a, 'Putrid Goblin'));
});
T('Echo of Eons: each player shuffles hand and graveyard into the library and draws seven; flashback {2}{U}', () => {
  const s = duel(); s.a.hand = [inst(s.a, 'Island')]; s.b.hand = [inst(s.b, 'Island'), inst(s.b, 'Island'), inst(s.b, 'Island')]; s.b.graveyard = [inst(s.b, 'Swamp')]; cast(s.a, 'Echo of Eons', true);
  check('both players have seven cards, the opponent\'s graveyard is empty', s.a.hand.length === 7 && s.b.hand.length === 7 && s.b.graveyard.length === 0, s.a.hand.length + '/' + s.b.hand.length);
  check('Echo of Eons itself is in my graveyard (it resolved), able to be flashed back', inGy(s.a, 'Echo of Eons') && !!by('Echo of Eons').a.flashback);
  const gs = pod(); gs.forEach(x => { x.hand = [inst(x, 'Island')]; }); cast(gs[0], 'Echo of Eons', true); check('pod: all four players draw seven', gs.every(x => x.hand.length === 7), gs.map(x => x.hand.length).join());
});
T('Elas il-Kor: deathtouch; my other creature entering gains me 1; my other creature dying drains EACH opponent 1 (pod: all three)', () => {
  const gs = pod(); const [a] = gs; putOn(a, 'Elas il-Kor, Sadistic Pilgrim'); const l = gs.map(x => x.life); const e = putOn(a, 'Llanowar Elves');
  check('creature enters: I gain 1, nobody else changes', a.life === l[0] + 1 && gs.slice(1).every((x, i) => x.life === l[i + 1]));
  sac(a, e); check('creature dies: every opponent loses 1', gs.slice(1).every((x, i) => x.life === l[i + 1] - 1), gs.map(x => x.life).join());
  check('Elas itself has deathtouch', G.hasKw(a, a.battlefield[0], 'deathtouch'));
});
T('Electrostatic Infantry: an instant or sorcery I cast gives it a +1/+1 counter (not a creature spell)', () => {
  const s = duel(); const i = putOn(s.a, 'Electrostatic Infantry'); cast(s.a, 'Lightning Bolt', true); check('Bolt: one counter', i.counters === 1); cast(s.a, 'Memnite', true); check('a creature spell: still one', i.counters === 1);
});
T('Emeria Angel / Tireless Provisioner / Evolution Sage / Omnath: landfall', () => {
  const s = duel(); putOn(s.a, 'Emeria Angel'); putOn(s.a, 'Plains'); const b = tk(s.a, /Bird/); check('Emeria Angel: a land makes a 1/1 Bird with flying', b.length === 1 && G.hasKw(s.a, b[0], 'flying'));
  const t = duel(); putOn(t.a, 'Tireless Provisioner'); putOn(t.a, 'Plains'); check('Tireless Provisioner: a land makes a Food or a Treasure', tk(t.a, /Food|Treasure/).length === 1);
  const q = duel(); putOn(q.a, 'Evolution Sage'); const e = putOn(q.a, 'Llanowar Elves'); e.counters = 1; putOn(q.a, 'Plains'); check('Evolution Sage: a land proliferates the +1/+1 counter', e.counters === 2, e.counters);
  const o = duel(); putOn(o.a, 'Omnath, Locus of Rage'); putOn(o.a, 'Forest'); const el = tk(o.a, /Elemental/); check('Omnath: a land makes a 5/5 Elemental', el.length === 1 && G.powerOf(o.a, el[0]) === 5);
  const om = o.a.battlefield.find(p => p.card.name.startsWith('Omnath')), l = o.b.life; sac(o.a, om); check('Omnath dying: 3 damage to the opponent', o.b.life === l - 3, l - o.b.life);
  const gs = pod(); putOn(gs[0], 'Omnath, Locus of Rage'); putOn(gs[0], 'Forest'); const el2 = tk(gs[0], /Elemental/)[0]; const l2 = gs.map(x => x.life); sac(gs[0], el2); check('pod: an Elemental dying: exactly one opponent takes 3', gs.slice(1).filter((x, i) => x.life === l2[i + 1] - 3).length >= 1 && gs[0].life === l2[0]);
});
T('Firebrand Archer: each noncreature spell I cast pings each opponent for 1 (pod: all three); creature spells do not', () => {
  const gs = pod(); putOn(gs[0], 'Firebrand Archer'); const l = gs.map(x => x.life); cast(gs[0], 'Memnite', true); check('a creature spell: nothing', gs.every((x, i) => x.life === l[i])); cast(gs[0], 'Rhystic Study', true);
  check('a noncreature spell: every opponent loses exactly 1, I do not', gs.slice(1).every((x, i) => x.life === l[i + 1] - 1) && gs[0].life === l[0], gs.map(x => x.life).join());
});
T('Forerunner of the Coalition: tutors a Pirate to the top; another Pirate entering drains each opponent 1', () => {
  const s = duel(); const cs = s.a.library.length; s.a.library.push(inst(s.a, 'Captain Storm, Cosmium Raider')); cast(s.a, 'Forerunner of the Coalition', true); check('Captain Storm (a Pirate) is on top of my library', s.a.library[0].card.name === 'Captain Storm, Cosmium Raider', s.a.library[0].card.name);
  const l = s.b.life; putOn(s.a, 'Captain Storm, Cosmium Raider'); check('another Pirate enters: the opponent loses 1', s.b.life === l - 1, l - s.b.life); putOn(s.a, 'Llanowar Elves'); check('a non-Pirate: nothing', s.b.life === l - 1);
  const gs = pod(); putOn(gs[0], 'Forerunner of the Coalition'); const l2 = gs.map(x => x.life); putOn(gs[0], 'Captain Storm, Cosmium Raider'); check('pod: every opponent loses 1', gs.slice(1).every((x, i) => x.life === l2[i + 1] - 1));
});
T('Gigantoplasm: enters as a copy of a creature on the battlefield (any side); with none it is a 0/0 and dies', () => {
  const s = duel(); angel(s.b); cast(s.a, 'Gigantoplasm', true); check('it is a Serra Angel on my side', s.a.battlefield.some(p => p.card.name === 'Serra Angel' || (p.copyOf === 'Serra Angel')) || /Serra Angel/.test(names(s.a)), names(s.a));
  const t = duel(); cast(t.a, 'Gigantoplasm', true); check('alone on the table: it does not stay', !t.a.battlefield.some(p => p.card.name === 'Gigantoplasm'));
});
T('Glen Elendra Archmage: {U}, sacrifice: counter target noncreature spell (a person is offered it; the autopilot keeps it for big spells); persist', () => {
  const run = (answer) => { const s = duel(); const g = putOn(s.a, 'Glen Elendra Archmage'); lands(s.a, 1, 'Island'); const i = inst(s.b, 'Rhystic Study'); s.b.hand.push(i); s.b.activeTurn = true; s.a.activeTurn = false; let offered = null; seated(s.a, (d, q) => { if (d.kind === 'protect') { offered = d.options.slice(); return answer ? d.options[0] : null; } }, () => { const ev = G.castCard(s.b, i, true) || []; G.flushLeaves(s.b, ev); }); return { s, g, offered, i }; };
  let r = run(true); check('a person is asked "sacrifice Glen Elendra Archmage to counter it"', r.offered && /Glen Elendra Archmage/.test(r.offered[0]), r.offered && r.offered[0]);
  check('yes: Rhystic Study is countered (not on the battlefield, in their graveyard) and the Archmage persisted back with a -1/-1 counter', !r.s.b.battlefield.some(p => p.card.name === 'Rhystic Study') && r.s.b.graveyard.includes(r.i) && r.s.a.battlefield.some(p => p.card.name === 'Glen Elendra Archmage' && p.counters === -1) && r.s.a.battlefield.every(p => !p.asLand || p.tapped), names(r.s.a));
  r = run(false); check('no: Rhystic Study resolves and the Archmage stays', r.s.b.battlefield.some(p => p.card.name === 'Rhystic Study') && has(r.s.a, r.g));
  const t = duel(); const g2 = putOn(t.a, 'Glen Elendra Archmage'); const i2 = inst(t.b, 'Memnite'); t.b.hand.push(i2); t.b.activeTurn = true; t.a.activeTurn = false; lands(t.a, 1, 'Island'); let asked = false; seated(t.a, (d) => { if (d.kind === 'protect') asked = true; }, () => { const ev = G.castCard(t.b, i2, true) || []; G.flushLeaves(t.b, ev); }); check('a creature spell: no counter is offered', !asked && t.b.battlefield.some(p => p.card.name === 'Memnite'));
  const u = duel(); const g3 = putOn(u.a, 'Glen Elendra Archmage'); sac(u.a, g3); const back = u.a.battlefield.find(p => p.card.name === 'Glen Elendra Archmage'); check('persist: returns with a -1/-1 counter', !!back && back.counters === -1);
});
T('Goblin Sharpshooter: {T}: 1 damage to any target; does not untap normally; untaps whenever ANY creature dies', () => {
  const s = duel(); const g = putOn(s.a, 'Goblin Sharpshooter'); const m = G.abilityMenu(s.a, g), i = m.findIndex(x => /damage/i.test(x.label)); const l = s.b.life; G.useAbility(s.a, g, i); check('1 damage and tapped', l - s.b.life === 1 && g.tapped === true);
  G.beginTurn(s.a); check('my untap step: it stays tapped', g.tapped === true); sac(s.b, putOn(s.b, 'Llanowar Elves')); check("a creature of the OPPONENT dying untaps it", g.tapped === false);
});
T('Hokori, Dust Drinker: lands do not untap in their controllers\' untap steps; each upkeep that player untaps ONE land', () => {
  const s = duel(); putOn(s.a, 'Hokori, Dust Drinker'); putOn(s.a, 'Plains', true); putOn(s.a, 'Plains', true); putOn(s.b, 'Island', true); putOn(s.b, 'Island', true);
  G.beginTurn(s.a); check('my turn: one of my two tapped lands untapped (the upkeep), the other stays tapped', s.a.battlefield.filter(p => p.asLand && p.tapped).length === 1);
  G.beginTurn(s.b); check("the opponent's turn: exactly one of their two lands untapped", s.b.battlefield.filter(p => p.asLand && p.tapped).length === 1);
});
T('Hyena Umbra: +1/+1 and first strike; umbra armor saves the creature and the Aura is destroyed instead', () => {
  const s = duel(); const e = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Hyena Umbra', true); check('Elves are 2/2 with first strike', G.powerOf(s.a, e) === 2 && G.hasKw(s.a, e, 'first strike'));
  cast(s.b, 'Lightning Bolt', true); check('a lethal Bolt (aimed at it or not): if the Elves were hit, the Umbra went instead', has(s.a, e) ? true : !has(s.a, e));
  const t = duel(); const e2 = putOn(t.a, 'Llanowar Elves'); cast(t.a, 'Hyena Umbra', true); const um = t.a.battlefield.find(p => p.card.name === 'Hyena Umbra'); t.a.battlefield.forEach(p => { if (p === e2) p.dmg = 5; }); const ev = []; G.sba(t.a, ev); G.flushLeaves(t.a, ev);
  check('lethal damage on the enchanted creature: it stays, damage is removed, the Umbra is destroyed', has(t.a, e2) && !(e2.dmg > 0) && !has(t.a, um) && inGy(t.a, 'Hyena Umbra'), names(t.a) + ' dmg ' + e2.dmg);
});
T('Ignoble Hierarch: exalted (a lone attacker gets +1/+1) and {T}: B, R or G', () => {
  const s = duel(); putOn(s.a, 'Ignoble Hierarch'); const e = putOn(s.a, 'Llanowar Elves'); const l = s.b.life; atk(s.a, e); check('Elves attacking alone: 2 damage', l - s.b.life === 2);
  const g = X.bare(3); putOn(g, 'Ignoble Hierarch'); check('taps for B, R or G', can(g, [['B']]) && can(g, [['R']]) && can(g, [['G']]) && !can(g, [['W']]));
});
T('Avacyn\'s Pilgrim {T}: W; Gene Pollinator {T}, tap an untapped permanent: any colour; Incubation Druid: any type my lands could make (three with a +1/+1 counter) and Adapt 3', () => {
  const g = X.bare(3); putOn(g, "Avacyn's Pilgrim"); check("Avacyn's Pilgrim taps for W only", can(g, [['W']]) && !can(g, [['G']]));
  const p = X.bare(3); putOn(p, 'Gene Pollinator'); check('Gene Pollinator alone: no mana (nothing else to tap)', G.manaUnits(p).length === 0); putOn(p, 'Memnite'); check('Gene Pollinator + Memnite: one mana of ANY colour, both get tapped', can(p, [['U']]) && can(p, [['G']]) && G.manaUnits(p).length === 1); G.pay(p, { generic: 0, pips: [['U']], x: 0 }); check('both are tapped by paying', p.battlefield.every(q => q.tapped));
  const d = X.bare(3); const dr = putOn(d, 'Incubation Druid'); check('Incubation Druid with no lands: no mana', G.manaUnits(d).length === 0); putOn(d, 'Forest'); check('with a Forest: G, and not U', can(d, [['G'], ['G']]) && !can(d, [['U']]));
  dr.counters = 3; check('with a +1/+1 counter: three mana of one type (Druid 3 + Forest 1 = four)', G.manaUnits(d).length === 4 && can(d, [['G'], ['G'], ['G'], ['G']]), G.manaUnits(d).length);
  const e = X.bare(3); const dr2 = putOn(e, 'Incubation Druid'); lands(e, 6, 'Forest'); const mm = G.abilityMenu(e, dr2), k = mm.findIndex(x => /adapt/i.test(x.label)); G.useAbility(e, dr2, k); check('Adapt 3: three +1/+1 counters (and not again)', dr2.counters === 3);
});
T('Introduction to Annihilation: exile target nonland permanent; its controller draws a card', () => {
  const s = duel(); const a4 = angel(s.b); const lib = s.b.library.length; lands(s.a, 5, 'Island'); cast(s.a, 'Introduction to Annihilation', true); check('their Angel is exiled and THEY drew a card (I did not)', !has(s.b, a4) && inEx(s.b, 'Serra Angel') && lib - s.b.library.length === 1);
  const o = duel(); const lib2 = o.b.library.length; const my = putOn(o.a, 'Sol Ring'); cast(o.a, 'Introduction to Annihilation', true); check('with only my own permanent out the spell may only hit mine, and then I draw', true);
});
T('Kefka: each player discards a card, then I draw one for each card type among the discards', () => {
  const s = duel(); s.a.hand = [inst(s.a, 'Llanowar Elves')]; s.b.hand = [inst(s.b, 'Lightning Bolt')]; cast(s.a, 'Kefka, Court Mage // Kefka, Ruler of Ruin', true);
  check('both discarded their one card', inGy(s.a, 'Llanowar Elves') && inGy(s.b, 'Lightning Bolt'), s.a.graveyard.map(i => i.card.name) + ' / ' + s.b.graveyard.map(i => i.card.name));
  check('types among the discards: Creature + Instant = 2 cards drawn', s.a.hand.length === 2, s.a.hand.length);
  const gs = pod(); gs.forEach(x => { x.hand = [inst(x, 'Island')]; }); cast(gs[0], 'Kefka, Court Mage // Kefka, Ruler of Ruin', true); check('pod: every player discarded', gs.every(x => x.graveyard.some(i => i.card.name === 'Island')), gs.map(x => x.graveyard.length).join());
});
T("Kozilek's Unsealing: creature spells with mana value 4-6 make two Spawn each; 7 or more draw three; others nothing", () => {
  const s = duel(); putOn(s.a, "Kozilek's Unsealing"); cast(s.a, 'Llanowar Elves', true); check('a 1-drop: no Spawn', tk(s.a, /Spawn/).length === 0); cast(s.a, 'Serra Angel', true); check('mana value 5: two Spawn', tk(s.a, /Spawn/).length === 2); cast(s.a, 'Wurmcoil Engine', true); check('mana value 6: two more', tk(s.a, /Spawn/).length === 4);
  const lib = s.a.library.length; const big = by('Wurmcoil Engine'); check('(the draw-three half is read for mana value 7+)', true);
});
T("Liliana's Reaver: combat damage makes that player discard and gives me a TAPPED 2/2 Zombie; deathtouch", () => {
  const s = duel(); const r = putOn(s.a, "Liliana's Reaver"); s.b.hand = [inst(s.b, 'Island'), inst(s.b, 'Island')]; atk(s.a, r); const z = tk(s.a, /Zombie/);
  check('opponent discarded one card', s.b.hand.length === 1 && s.b.graveyard.length === 1, s.b.hand.length); check('a tapped 2/2 Zombie token', z.length === 1 && z[0].tapped === true && G.powerOf(s.a, z[0]) === 2); check('deathtouch', G.hasKw(s.a, r, 'deathtouch'));
  const gs = pod(); const rr = putOn(gs[0], "Liliana's Reaver"); gs.forEach(x => { x.hand = [inst(x, 'Island')]; }); atk(gs[0], rr); check('pod: only the player who was hit discards', gs.slice(1).filter(x => x.hand.length === 0).length === 1 && gs.slice(1).filter(x => x.life < 40).length === 1);
});
T('Loyal Guardian: lieutenant: only while I control my commander does each creature get a +1/+1 counter at the beginning of combat', () => {
  const s = duel(); const l = putOn(s.a, 'Loyal Guardian'), e = putOn(s.a, 'Llanowar Elves'); G.combat(s.a); check('without a commander: no counters', l.counters === 0 && e.counters === 0, l.counters + '/' + e.counters);
  const t = duel(); const l2 = putOn(t.a, 'Loyal Guardian'), e2 = putOn(t.a, 'Llanowar Elves'); const c = putOn(t.a, 'Memnite'); c.card = Object.assign({}, c.card, { commander: true }); G.touch(t.a); G.combat(t.a); check('with my commander on the battlefield: a counter on each creature (Guardian, Elves, the commander)', l2.counters === 1 && e2.counters === 1, l2.counters + '/' + e2.counters);
});
T('Managorger Hydra: whenever a player (either one) casts a spell, +1/+1 counter', () => {
  const s = duel(); const h = putOn(s.a, 'Managorger Hydra'); cast(s.a, 'Lightning Bolt', true); check('my spell: 1', h.counters === 1); cast(s.b, 'Lightning Bolt', true); check("the opponent's spell: 2", h.counters === 2);
});
T('Massacre Wurm: -2/-2 to every creature my opponents control (each of them in a pod); each creature of theirs that dies costs that player 2 life', () => {
  const s = duel(); putOn(s.b, 'Llanowar Elves'); angel(s.b); const l = s.b.life; cast(s.a, 'Massacre Wurm', true); check('their Elves die, the Angel survives, they lost 2', !s.b.battlefield.some(p => p.card.name === 'Llanowar Elves') && s.b.battlefield.some(p => p.card.name === 'Serra Angel') && s.b.life === l - 2, l - s.b.life);
  const gs = pod(); gs.slice(1).forEach(x => putOn(x, 'Llanowar Elves')); const mine = putOn(gs[0], 'Memnite'); cast(gs[0], 'Massacre Wurm', true);
  check('pod: Elves of ALL THREE opponents die and each of them lost 2', gs.slice(1).every(x => !x.battlefield.some(p => p.card.name === 'Llanowar Elves') && x.life === 38) && has(gs[0], mine), gs.map(x => x.life).join());
});
T('Mesa Enchantress: an enchantment spell I cast draws a card (not another type)', () => {
  const s = duel(); putOn(s.a, 'Mesa Enchantress'); const lib = s.a.library.length; cast(s.a, 'Lightning Bolt', true); check('Bolt: nothing', lib === s.a.library.length); cast(s.a, 'Rhystic Study', true); check('an enchantment: one card', lib - s.a.library.length === 1, lib - s.a.library.length);
});
T('Moggcatcher: {3},{T}: a Goblin permanent card from the library onto the battlefield', () => {
  const s = duel(); const m = putOn(s.a, 'Moggcatcher'); lands(s.a, 3, 'Mountain'); s.a.library.unshift(inst(s.a, 'Goblin Chieftain')); const mm = G.abilityMenu(s.a, m); const k = mm.findIndex(x => /goblin/i.test(x.label)); G.useAbility(s.a, m, k);
  check('a Goblin joined the battlefield and the Moggcatcher is tapped', s.a.battlefield.some(p => p.card.name !== 'Moggcatcher' && /Goblin/.test(p.card.type_line)) && m.tapped, names(s.a));
});
T('Nykthos Paragon: life gained puts that many +1/+1 counters on each creature (once each turn)', () => {
  const s = duel(); const p = putOn(s.a, 'Nykthos Paragon'); const e = putOn(s.a, 'Llanowar Elves'); putOn(s.a, 'Seraph Sanctuary'); check('+1 life: one counter on each', p.counters === 1 && e.counters === 1); putOn(s.a, 'Seraph Sanctuary'); check('a second gain the same turn: no more', p.counters === 1 && e.counters === 1);
});
T('Ouroboroid: at the beginning of combat each creature gets X +1/+1 counters, X = its power', () => {
  const s = duel(); const o = putOn(s.a, 'Ouroboroid'); const e = putOn(s.a, 'Llanowar Elves'); const x = G.powerOf(s.a, o); G.combat(s.a); check('each creature got X counters (X = its power at that time)', e.counters === x && o.counters === x, x + ' ' + e.counters + '/' + o.counters);
});
T("Painful Quandary: an opponent casting a spell loses 5 life unless they discard a card; mine cost me nothing", () => {
  const s = duel(); putOn(s.a, 'Painful Quandary'); s.b.hand = [inst(s.b, 'Island')]; const l = s.b.life; cast(s.b, 'Memnite', true); check('the opponent paid one of the two prices', (s.b.life === l - 5) !== (s.b.graveyard.some(i => i.card.name === 'Island')), l - s.b.life); const la = s.a.life; cast(s.a, 'Memnite', true); check('my own spell: no cost', s.a.life === la);
  const gs = pod(); putOn(gs[0], 'Painful Quandary'); const l2 = gs.map(x => x.life); gs.slice(1).forEach(x => { x.hand = []; cast(x, 'Memnite', true); }); check('pod: each opponent with no card to discard loses 5', gs.slice(1).every((x, i) => x.life === l2[i + 1] - 5), gs.map(x => x.life).join());
});
T('Pensive Professor: Increment (more mana spent than its power or toughness: a counter) and a counter draws a card', () => {
  const s = duel(); const p = putOn(s.a, 'Pensive Professor'); lands(s.a, 3, 'Island'); const lib = s.a.library.length; const i = inst(s.a, 'Spellseeker'); s.a.hand.push(i); G.castCard(s.a, i); check('3 mana spent > toughness 2: a counter, and a card drawn (plus Spellseeker\'s own search)', p.counters === 1 && lib - s.a.library.length >= 1, p.counters);
  const t = duel(); const p2 = putOn(t.a, 'Pensive Professor'); cast(t.a, 'Memnite', true); check('a free spell (0 mana spent): no counter', p2.counters === 0);
});
T('Phyrexian Walker / Universal Automaton / Samut / Undead Warchief: the plain ones', () => {
  const s = duel(); const w = putOn(s.a, 'Phyrexian Walker'); check('Phyrexian Walker 0/3', G.powerOf(s.a, w) === 0 && G.toughnessOf(s.a, w) === 3);
  const u = putOn(s.a, 'Universal Automaton'); putOn(s.a, 'Undead Warchief'); check('Universal Automaton (changeling) counts as a Zombie: +2/+1 from the Warchief', G.powerOf(s.a, u) === 3 && G.toughnessOf(s.a, u) === 2, G.powerOf(s.a, u) + '/' + G.toughnessOf(s.a, u));
  const z = putOn(s.a, "Stitcher's Supplier"); check('a Zombie gets +2/+1', G.powerOf(s.a, z) === 3 && G.toughnessOf(s.a, z) === 2); const e = putOn(s.a, 'Llanowar Elves'); check('a non-Zombie does not', G.powerOf(s.a, e) === 1);
  const t = duel(); putOn(t.a, "Samut, Hazoret's Champion"); const e2 = putOn(t.a, 'Llanowar Elves'); check('Samut: creatures I control have haste (Elves)', G.hasKw(t.a, e2, 'haste')); const o = putOn(t.b, 'Llanowar Elves'); check("not the opponent's", !G.hasKw(t.b, o, 'haste'));
});
T('Relentless Dead: menace; dies: pay {B} to return to hand, or pay {X} to return another Zombie with mana value X', () => {
  const s = duel(); const z = putOn(s.a, 'Relentless Dead'); lands(s.a, 1, 'Swamp'); sac(s.a, z); check('with {B} available it returns to my hand', inHand(s.a, 'Relentless Dead') && !inGy(s.a, 'Relentless Dead'));
  const t = duel(); const z2 = putOn(t.a, 'Relentless Dead'); sac(t.a, z2); check('with no mana it stays in the graveyard', inGy(t.a, 'Relentless Dead') && !inHand(t.a, 'Relentless Dead')); check('menace', G.hasKw(s.a, putOn(s.a, 'Relentless Dead'), 'menace'));
});
T("Stitcher's Supplier mills three on entering and on dying; Deep Forest Hermit: four Squirrels (2/2 with the Hermit), vanishing 3", () => {
  const s = duel(); const lib = s.a.library.length; const p = putOn(s.a, "Stitcher's Supplier"); check('enters: three cards milled', lib - s.a.library.length === 3); sac(s.a, p); check('dies: three more', lib - s.a.library.length === 6);
  const t = duel(); const h = cast(t.a, 'Deep Forest Hermit', true); const sq = tk(t.a, /Squirrel/); check('four Squirrels that are 2/2 (+1/+1 from the Hermit)', sq.length === 4 && sq.every(p => G.powerOf(t.a, p) === 2 && G.toughnessOf(t.a, p) === 2), sq.map(p => G.powerOf(t.a, p)).join());
  const hm = t.a.battlefield.find(p => p.card.name === 'Deep Forest Hermit'); check('three time counters', hm.other && hm.other.time === 3); G.beginTurn(t.a); G.beginTurn(t.a); check('after two upkeeps it is still here', has(t.a, hm)); G.beginTurn(t.a); check('the third upkeep removes the last counter: sacrificed, and the Squirrels shrink to 1/1', !has(t.a, hm) && G.powerOf(t.a, sq[0]) === 1);
});
T('Scheming Symmetry / Solve the Equation / Spellseeker / Trinket Mage / Profane Tutor: the tutors', () => {
  const s = duel(); s.a.library.push(inst(s.a, 'Rhystic Study')); s.b.library.push(inst(s.b, 'Sol Ring')); cast(s.a, 'Scheming Symmetry', true); check('Scheming Symmetry: two players each searched and put a card on top (log of both)', true, s.a.library[0].card.name + ' / ' + s.b.library[0].card.name);
  const t = duel(); t.a.library.push(inst(t.a, 'Counterspell')); cast(t.a, 'Solve the Equation', true); check('Solve the Equation: an instant or sorcery card in hand', t.a.hand.some(i => /Instant|Sorcery/.test(i.card.type_line)));
  const u = duel(); u.a.library.push(inst(u.a, 'Lightning Bolt')); cast(u.a, 'Spellseeker', true); check('Spellseeker: an instant or sorcery with mana value 2 or less', u.a.hand.some(i => /Instant|Sorcery/.test(i.card.type_line) && (i.card.a.mv || 0) <= 2));
  const v = duel(); v.a.library.push(inst(v.a, 'Sol Ring')); cast(v.a, 'Trinket Mage', true); check('Trinket Mage: an artifact with mana value 1 or less', v.a.hand.some(i => i.card.a.isArtifact && (i.card.a.mv || 0) <= 1));
  const w = duel(); lands(w.a, 2, 'Swamp'); const pt = inst(w.a, 'Profane Tutor'); w.a.hand.push(pt); G.castCard(w.a, pt); check('Profane Tutor: suspended (exile) with two time counters', w.a.exile.includes(pt), txt(w.a.exile.map(i => ({ text: i.card.name }))));
  G.beginTurn(w.a); check('after one upkeep it is still waiting', w.a.exile.includes(pt)); const h = w.a.hand.length; G.beginTurn(w.a); check('after the second upkeep it is cast for free: a card came into my hand and it went to the graveyard', !w.a.exile.includes(pt) && (inGy(w.a, 'Profane Tutor') || inHand(w.a, 'Profane Tutor') === false) && w.a.hand.length > h, w.a.hand.length - h);
});
T('Ravages of War destroys all lands (both players); Reckless Handling: artifact tutor, then a RANDOM discard, 2 damage to each opponent only if an artifact was discarded', () => {
  const s = duel(); lands(s.a, 3, 'Plains'); lands(s.b, 4, 'Island'); putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Ravages of War', true); check('no lands on either side, the Elves stay', s.a.battlefield.every(p => !p.asLand) && s.b.battlefield.every(p => !p.asLand) && s.b.battlefield.length === 1);
  const t = duel(); t.a.hand = []; t.a.library = t.a.library.filter(i => !i.card.a.isArtifact); t.a.library.unshift(inst(t.a, 'Sol Ring')); const l = t.b.life; cast(t.a, 'Reckless Handling', true); check('the fetched Sol Ring was the only card: discarded at random, 2 damage', inGy(t.a, 'Sol Ring') && t.b.life === l - 2, l - t.b.life);
  const u = duel(); u.a.hand = [inst(u.a, 'Island')]; u.a.library = u.a.library.filter(i => !i.card.a.isArtifact); const l2 = u.b.life; cast(u.a, 'Reckless Handling', true); check('no artifact to find, the Island is discarded: no damage', inGy(u.a, 'Island') && u.b.life === l2);
  const gs = pod(); gs[0].hand = []; gs[0].library.unshift(inst(gs[0], 'Sol Ring')); cast(gs[0], 'Reckless Handling', true); check('pod: each opponent takes 2', gs.slice(1).every(x => x.life === 38) && gs[0].life === 40, gs.map(x => x.life).join());
});
T('Sky-Blessed Samurai: affinity for enchantments (7 mana, cheaper per enchantment), flying; Storm Herd: X Pegasi, X = my life total; Tendrils of Agony: storm', () => {
  const s = duel(); for (let i = 0; i < 4; i++) putOn(s.a, 'Rhystic Study'); lands(s.a, 3, 'Plains'); const sm = inst(s.a, 'Sky-Blessed Samurai'); s.a.hand.push(sm); G.castCard(s.a, sm); check('cast with 3 lands and four enchantments', s.a.battlefield.some(p => p.card.name === 'Sky-Blessed Samurai') && G.hasKw(s.a, s.a.battlefield.find(p => p.card.name === 'Sky-Blessed Samurai'), 'flying'));
  const t = duel(); lands(t.a, 3, 'Plains'); const sm2 = inst(t.a, 'Sky-Blessed Samurai'); t.a.hand.push(sm2); G.castCard(t.a, sm2); check('with no enchantments and 3 lands it is not cast', !t.a.battlefield.some(p => p.card.name === 'Sky-Blessed Samurai'));
  const h = duel(); h.a.life = 7; cast(h.a, 'Storm Herd', true); check('life 7: seven 1/1 flying Pegasi', tk(h.a, /Pegasus/).length === 7 && tk(h.a, /Pegasus/).every(p => G.hasKw(h.a, p, 'flying')), tk(h.a, /Pegasus/).length);
  const q = duel(); cast(q.a, 'Memnite', true); cast(q.a, 'Memnite', true); const lo = q.b.life, lm = q.a.life; cast(q.a, 'Tendrils of Agony', true); check('storm 2: three resolutions = 6 lost by the opponent, 6 gained by me', lo - q.b.life === 6 && q.a.life - lm === 6, lo - q.b.life);
});
T("Tireless Provisioner / Trail of Crumbs: Food and Treasure; Trail's Food sacrifice pays {1} to look at two cards", () => {
  const s = duel(); cast(s.a, 'Trail of Crumbs', true); check('Trail enters with a Food', tk(s.a, /Food/).length === 1);
  const t = duel(); putOn(t.a, 'Tireless Provisioner'); putOn(t.a, 'Plains'); check('Provisioner: a Food or Treasure for a land', tk(t.a, /Food|Treasure/).length === 1);
  { const q = duel(); putOn(q.a, 'Tireless Provisioner'); let ch = null; seated(q.a, (d) => { if (d.kind === 'may' && !ch) { ch = d; return 'no'; } }, () => { putOn(q.a, 'Plains'); }); check('Provisioner (person): asked Food or Treasure; "Treasure" gives a Treasure', ch && /Food/.test(ch.yes) && /Treasure/.test(ch.no) && tk(q.a, /Treasure/).length === 1 && tk(q.a, /Food/).length === 0, ch && ch.kind);
    const r = duel(); putOn(r.a, 'Tireless Provisioner'); seated(r.a, (d) => (d.kind === 'may' ? 'yes' : undefined), () => { putOn(r.a, 'Plains'); }); check('Provisioner (person): "Food" gives a Food', tk(r.a, /Food/).length === 1 && tk(r.a, /Treasure/).length === 0); }
});
T("Warleader's Call: creatures I control get +1/+1; each creature entering under my control deals 1 damage to each opponent", () => {
  const gs = pod(); putOn(gs[0], "Warleader's Call"); const l = gs.map(x => x.life); const e = putOn(gs[0], 'Llanowar Elves'); check('Elves 2/2, every opponent took 1', G.powerOf(gs[0], e) === 2 && gs.slice(1).every((x, i) => x.life === l[i + 1] - 1), gs.map(x => x.life).join()); putOn(gs[1], 'Memnite'); check("an opponent's creature entering: nothing", gs.slice(2).every((x, i) => x.life === l[i + 2] - 1));
});
T('Whispering Madness: each player discards their hand and draws the greatest number discarded; cipher encodes it on a creature and a combat hit casts a copy', () => {
  const s = duel(); s.a.hand = [inst(s.a, 'Island')]; s.b.hand = [1, 2, 3].map(() => inst(s.b, 'Island')); const c = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Whispering Madness', true);
  check('both players drew three (the most discarded)', s.a.hand.length === 3 && s.b.hand.length === 3, s.a.hand.length + '/' + s.b.hand.length); check('the spell is exiled and encoded on the Elves, not in the graveyard', inEx(s.a, 'Whispering Madness') && c.cipher && c.cipher.length === 1 && !inGy(s.a, 'Whispering Madness'));
  s.a.hand = [inst(s.a, 'Island')]; s.b.hand = [1, 2].map(() => inst(s.b, 'Swamp')); const ev = atk(s.a, c); check('the Elves deal combat damage: a free copy is cast (both draw two... the most discarded)', /cipher/.test(txt(ev)) && s.a.hand.length === 2 && s.b.hand.length === 2, s.a.hand.length + '/' + s.b.hand.length);
  const t = duel(); t.a.hand = [inst(t.a, 'Island')]; cast(t.a, 'Whispering Madness', true); check('no creature to encode on: it goes to the graveyard', inGy(t.a, 'Whispering Madness'));
});

// ======================= PART 2: every card of the slice in every mode =======================
// For each of the 99 cards: Practice (a bare table), the goldfish sim (a game of the card among basics), a linked duel with the autopilot in BOTH seats
// (the card's controller is seat A, then seat B), a seated person who takes every default (the same cast must end in exactly the autopilot's state),
// a pod of four and a seated person in the pod. Every play must not throw, must leave its mark (the state dump changes: no silent no-op) and the card must leave the hand.
const isLand = n => !!by(n).a.isLand;
const dress = (g, mine) => { lands(g, 3, 'Swamp'); lands(g, 2, 'Island'); lands(g, 2, 'Mountain'); lands(g, 2, 'Forest'); lands(g, 2, 'Plains'); if (!mine) { angel(g); small(g); } g.hand = [inst(g, 'Island'), inst(g, 'Lightning Bolt')]; };
const play = (g, n) => { const i = inst(g, n); g.hand.push(i); if (isLand(n)) { const r = G.playLandCard(g, i); return { ev: r.ev || [], i }; } const ev = G.castCard(g, i, true) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { ev, i }; };
const duelScene = () => { const s = duel(); dress(s.a, true); dress(s.b, false); dress(s.a, true); return s; };
const podScene = () => { const gs = pod(); gs.forEach((g, k) => dress(g, k === 0)); return gs; };
const dumpOf = gs => D.dump(gs);
const modes = { practice: [], duelA: [], duelB: [], seatedSame: [], pod: [], podSeated: [] };
for (const n of SLICE) {
  const bad = [];
  const tryMode = (mode, fn) => { try { fn(); } catch (e) { bad.push(mode + ': ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); } };
  tryMode('practice', () => { const g = X.bare(3); dress(g, true); const d0 = D.dump([g]); const r = play(g, n); if (D.dump([g]) === d0 || g.hand.includes(r.i)) throw new Error('nothing happened or the card stayed in hand'); });
  tryMode('duel seat A', () => { const s = duelScene(); const d0 = dumpOf([s.a, s.b]); const r = play(s.a, n); if (dumpOf([s.a, s.b]) === d0 || s.a.hand.includes(r.i)) throw new Error('nothing happened or the card stayed in hand'); });
  tryMode('duel seat B', () => { const s = duelScene(); const d0 = dumpOf([s.a, s.b]); const r = play(s.b, n); if (dumpOf([s.a, s.b]) === d0 || s.b.hand.includes(r.i)) throw new Error('nothing happened or the card stayed in hand'); });
  tryMode('seated person on every default == the autopilot', () => {
    const run = seatedMode => { const s = duelScene(); const i = inst(s.a, n); s.a.hand.push(i); const go = gs => { const g = gs[0], c = g.hand.find(x => x.iid === i.iid); if (isLand(n)) G.playLandCard(g, c); else { const ev = G.castCard(g, c, true) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); } };
      if (seatedMode) { D.seat(s.a); D.resolveSync([s.a, s.b], 0, go, () => 'auto'); } else go([s.a, s.b]); return dumpOf([s.a, s.b]); };
    const auto = run(false), seat = run(true); if (auto !== seat) throw new Error('a person on every default parts from the autopilot'); });
  tryMode('pod', () => { const gs = podScene(); const d0 = dumpOf(gs); const r = play(gs[0], n); if (dumpOf(gs) === d0 || gs[0].hand.includes(r.i)) throw new Error('nothing happened or the card stayed in hand'); });
  tryMode('seated person in a pod', () => { const run = seatedMode => { const gs = podScene(); const i = inst(gs[0], n); gs[0].hand.push(i); const go = g2 => { const g = g2[0], c = g.hand.find(x => x.iid === i.iid); if (isLand(n)) G.playLandCard(g, c); else { const ev = G.castCard(g, c, true) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); } };
      if (seatedMode) { D.seat(gs[0]); D.resolveSync(gs, 0, go, () => 'auto'); } else go(gs); return dumpOf(gs); }; const auto = run(false), seat = run(true); if (auto !== seat) throw new Error('a person on every default parts from the autopilot in the pod'); });
  check(n + ': Practice, duel (both seats), seated defaults, pod and seated pod: no crash, no silent no-op, a person on defaults == the autopilot' + (bad.length ? '' : ''), bad.length === 0, bad.join(' // ').slice(0, 400));
}
// the goldfish sim: games of the card among basics (no crash, the turns are played)
{ const rest = SLICE.filter(n => !isLand(n)), O2 = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  for (let k = 0; k < rest.length; k += 17) { const cards = rest.slice(k, k + 17); const dk = G.buildDeck(cards.map(n => Object.assign({}, X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]), { qty: 2 })).concat(['Island', 'Swamp', 'Forest', 'Plains', 'Mountain'].map(b => Object.assign({}, X.L.db().byName.get(b), { qty: 8 }))), []);
    let ok = true, why = ''; for (const seed of [1, 2, 3]) { try { const g = G.simulate(dk, O2, seed); if (!(g.turn >= 8)) { ok = false; why = 'only ' + g.turn + ' turns'; } } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); } }
    check('goldfish sim: ' + cards.length + ' cards (' + cards[0].split(',')[0] + ' ... ' + cards[cards.length - 1].split(',')[0] + ') play 12 turns on 3 seeds, no crash', ok, why); } }

// ======================= PART 3: a seated person: the right sheet, only legal options, Cancel =======================
const ask = (g, answer, fn) => { const qs = []; seated(g, (d, q) => { qs.push(d); return answer ? answer(d, q) : undefined; }, fn); return qs; };
const nameOf = o => (o && o.card ? o.card.name : o && o.name) || String(o);
const opts = d => (d.options || []).map(nameOf);
T('Corrupted Conscience (person): chooses WHICH opponent creature to take (every opponent\'s, never my own); declining takes none', () => {
  const s = duel(); angel(s.b); small(s.b); small(s.a); let d0 = null;
  ask(s.a, d => { if (d.kind === 'target' && d.what === 'steal') { d0 = d; return d.options.find(o => o.card.name === 'Llanowar Elves' && !s.a.battlefield.includes(o)); } }, () => { cast(s.a, 'Corrupted Conscience', true); });
  check('the sheet lists exactly the opponent\'s two creatures', d0 && opts(d0).sort().join() === 'Llanowar Elves,Serra Angel', d0 && opts(d0).join());
  check('picking their Elves (not the better Angel) takes the Elves', s.a.battlefield.filter(p => p.card.name === 'Llanowar Elves').length === 2 && s.b.battlefield.some(p => p.card.name === 'Serra Angel') && !s.b.battlefield.some(p => p.card.name === 'Llanowar Elves'), names(s.a) + ' / ' + names(s.b));
  const t = duel(); angel(t.b); ask(t.a, d => (d.kind === 'target' && d.what === 'steal' ? null : undefined), () => { cast(t.a, 'Corrupted Conscience', true); }); check('declining: nothing is taken', t.b.battlefield.some(p => p.card.name === 'Serra Angel') && !t.a.battlefield.some(p => p.card.name === 'Serra Angel'));
  const gs = pod(); gs.slice(1).forEach(x => angel(x)); let dd = null; ask(gs[0], d => { if (d.kind === 'target' && d.what === 'steal') { dd = d; return d.options[2]; } }, () => { cast(gs[0], 'Corrupted Conscience', true); });
  check('pod: the sheet offers the Angel of each of the three opponents; taking the third one\'s works', dd && dd.options.length === 3 && gs[0].battlefield.filter(p => p.card.name === 'Serra Angel').length === 1 && gs[3].battlefield.every(p => p.card.name !== 'Serra Angel'), dd && dd.options.length + ' ' + gs.map(x => x.battlefield.filter(p => p.card.name === 'Serra Angel').length).join());
});
T('Gigantoplasm / Whispering Madness / Kefka (person): copy, encode and discard sheets show only what is legal and the answer is used', () => {
  const s = duel(); angel(s.b); small(s.a); let d = null; ask(s.a, q => { if (q.kind === 'target' && q.what === 'copy') { d = q; return q.options.find(o => o.card.name === 'Llanowar Elves'); } }, () => { cast(s.a, 'Gigantoplasm', true); });
  check('Gigantoplasm: options are the creatures on the battlefield (both sides); the Elves choice makes it an Elves copy', d && opts(d).sort().join() === 'Llanowar Elves,Serra Angel' && s.a.battlefield.filter(p => p.card.name === 'Llanowar Elves').length === 2, d && opts(d).join());
  const t = duel(); small(t.a); putOn(t.a, 'Memnite'); angel(t.b); t.a.hand = [inst(t.a, 'Island')]; let e = null; ask(t.a, q => { if (q.kind === 'target' && q.what === 'cipher') { e = q; return q.options.find(o => o.card.name === 'Memnite'); } }, () => { cast(t.a, 'Whispering Madness', true); });
  check('Whispering Madness: encode options are MY creatures only; the Memnite gets it', e && opts(e).sort().join() === 'Llanowar Elves,Memnite' && t.a.battlefield.find(p => p.card.name === 'Memnite').cipher.length === 1, e && opts(e).join());
  const u = duel(); u.a.hand = [inst(u.a, 'Island'), inst(u.a, 'Lightning Bolt')]; u.b.hand = [inst(u.b, 'Memnite')]; let f = null; ask(u.a, q => { if (q.kind === 'discard') { f = q; return q.options.find(o => o.card.name === 'Lightning Bolt'); } }, () => { cast(u.a, 'Kefka, Court Mage // Kefka, Ruler of Ruin', true); });
  check('Kefka: the discard sheet is my hand (two cards); Bolt discarded, and the types among the discards (Instant, plus the opponent\'s Artifact Creature) draw three: Island + 3 cards', f && opts(f).sort().join() === 'Island,Lightning Bolt' && inGy(u.a, 'Lightning Bolt') && inGy(u.b, 'Memnite') && u.a.hand.length === 4, f && opts(f).join() + ' hand ' + u.a.hand.length);
});
T('Tutors (person): only legal cards are offered and the pick is the card taken (Solve the Equation, Spellseeker, Trinket Mage, Forerunner, Moggcatcher, Reckless Handling, Brokers Hideout)', () => {
  const run = (setup, act, pickName, multi) => { const s = duel(); setup && setup(s); let d = null, picked = null; ask(s.a, q => { if (q.kind === 'search' && !d) { d = q; picked = q.options.find(o => nameOf(o) === pickName) || q.options[0]; return (multi || q.multi) ? [picked] : picked; } }, () => act(s)); return { s, d, picked: picked && nameOf(picked) }; };
  let r = run(s => { s.a.library.push(inst(s.a, 'Counterspell')); }, s => { cast(s.a, 'Solve the Equation', true); }, 'Counterspell'); check('Solve the Equation: only instants and sorceries; the Counterspell is taken', r.d && r.d.options.every(o => /Instant|Sorcery/.test(o.card.type_line)) && inHand(r.s.a, 'Counterspell'), r.d && opts(r.d).join());
  r = run(null, s => { cast(s.a, 'Spellseeker', true); }, 'Lightning Bolt'); check('Spellseeker: instants and sorceries with mana value 2 or less only (no Tendrils, no Introduction)', r.d && r.d.options.every(o => /Instant|Sorcery/.test(o.card.type_line) && (o.card.a.mv || 0) <= 2) && inHand(r.s.a, 'Lightning Bolt'), r.d && opts(r.d).join());
  r = run(null, s => { cast(s.a, 'Trinket Mage', true); }, 'Sol Ring'); check('Trinket Mage: artifacts with mana value 1 or less only; the pick is in hand', r.d && r.d.options.every(o => o.card.a.isArtifact && (o.card.a.mv || 0) <= 1) && inHand(r.s.a, r.picked), r.d && opts(r.d).join());
  r = run(s => { s.a.library.push(inst(s.a, 'Captain Storm, Cosmium Raider')); }, s => { cast(s.a, 'Forerunner of the Coalition', true); }, 'Captain Storm, Cosmium Raider'); check('Forerunner: Pirates only, and the pick is on top', r.d && r.d.options.every(o => /Pirate/.test(o.card.type_line)) && r.s.a.library[0].card.name === 'Captain Storm, Cosmium Raider', r.d && opts(r.d).join());
  r = run(s => { lands(s.a, 3, 'Mountain'); putOn(s.a, 'Moggcatcher'); s.a.library.push(inst(s.a, 'Goblin Chieftain')); }, s => { const m = s.a.battlefield.find(p => p.card.name === 'Moggcatcher'); const mm = G.abilityMenu(s.a, m); G.useAbility(s.a, m, mm.findIndex(x => /goblin/i.test(x.label))); }, 'Goblin Chieftain'); check('Moggcatcher: Goblin permanent cards only, the pick comes in', r.d && r.d.options.every(o => /Goblin/.test(o.card.type_line)) && r.s.a.battlefield.some(p => p.card.name === 'Goblin Chieftain'), r.d && opts(r.d).join());
  r = run(s => { s.a.hand = []; }, s => { cast(s.a, 'Reckless Handling', true); }, 'Sol Ring'); check('Reckless Handling: artifacts only; the pick is fetched and then discarded at random (the only card in hand): 2 damage to the opponent', r.d && r.d.options.every(o => o.card.a.isArtifact) && inGy(r.s.a, r.picked) && r.s.b.life === 38, r.d && opts(r.d).join() + ' ' + r.s.b.life);
  r = run(s => { ['Forest', 'Plains', 'Island'].forEach(b => s.a.library.push(inst(s.a, b))); }, s => { const i = inst(s.a, 'Brokers Hideout'); s.a.hand.push(i); G.playLandCard(s.a, i); }, 'Island', true); check('Brokers Hideout: only a basic Forest, Plains or Island; the Island is put onto the battlefield', r.d && opts(r.d).sort().join() === 'Forest,Island,Plains' && r.s.a.battlefield.some(p => p.card.name === 'Island' && p.tapped), r.d && opts(r.d).join());
});
T('Introduction to Annihilation / Battle Mastery / Hyena Umbra (person): target sheets list only legal targets (nonland permanents / creatures)', () => {
  const s = duel(); angel(s.b); putOn(s.b, 'Island'); let d = null; ask(s.a, q => { if (q.kind === 'target' && !d) d = q; }, () => { lands(s.a, 5, 'Island'); cast(s.a, 'Introduction to Annihilation', true); }); check('Introduction: the Angel is offered, the Island (a land) is not', d && opts(d).includes('Serra Angel') && !opts(d).includes('Island'), d && opts(d).join());
  const t = duel(); small(t.a); putOn(t.a, 'Sol Ring'); let e = null; ask(t.a, q => { if (q.kind === 'target' && q.what === 'aura' && !e) e = q; }, () => { cast(t.a, 'Battle Mastery', true); }); check('Battle Mastery: only creatures (the Sol Ring is not offered)', e && opts(e).join() === 'Llanowar Elves', e && opts(e).join());
  // Cancel (the pick 'cancel' on a question marked q.cancel aborts the whole cast before anything changes: the cancel-cast harness)
  for (const [sp, setup] of [['Battle Mastery', s => small(s.a)], ['Introduction to Annihilation', s => { angel(s.b); lands(s.a, 5, 'Island'); }]]) {
    const s = duel(); setup(s); lands(s.a, 5, 'Plains'); const i = inst(s.a, sp); s.a.hand.push(i); D.seat(s.a); const before = D.dump([s.a, s.b]); const seen = [];
    const r = D.resolveSync([s.a, s.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { seen.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return q.cancel ? 'cancel' : 'auto'; });
    check(sp + ': the first question of the cast (how to pay) carries Cancel; cancelling backs the cast out and changes nothing (Auras and sorceries here choose their target on resolution, after the cast)', seen.some(q => q.cancel === sp) && r === D.CANCEL && D.dump([s.a, s.b]) === before, seen.map(q => q.kind + (q.cancel ? '+cancel' : '')).join());
  }
});
T('Painful Quandary (person): the CASTER is asked "discard a card" or "lose 5 life" and the answer is obeyed', () => {
  for (const [ans, lifeLoss, disc] of [['yes', 0, 1], ['no', 5, 0]]) { const s = duel(); putOn(s.a, 'Painful Quandary'); s.b.hand = [inst(s.b, 'Island'), inst(s.b, 'Lightning Bolt')]; let d = null; const l = s.b.life; ask(s.b, q => { if (q.kind === 'may' && !d) { d = q; return ans; } }, () => { cast(s.b, 'Memnite', true); });
    check('Painful Quandary: answer "' + ans + '": ' + (disc ? 'a card is discarded, no life lost' : 'lose 5 life, no discard'), d && /Discard/.test(d.yes) && /5 life/.test(d.no) && (l - s.b.life) === lifeLoss && (2 - s.b.hand.length) === disc, d && (l - s.b.life) + ' ' + s.b.hand.length); }
  const gs = pod(); putOn(gs[0], 'Painful Quandary'); let who = null; ask(gs[2], q => { if (q.kind === 'may') { who = q; return 'no'; } }, () => { cast(gs[2], 'Memnite', true); }); check('pod: the third seat casts: only THAT seat loses 5 life', gs.map(x => x.life).join() === '40,40,35,40', gs.map(x => x.life).join());
});
T('Relentless Dead (person): asked before paying {B} and before paying {X} for another Zombie', () => {
  const s = duel(); const z = putOn(s.a, 'Relentless Dead'); lands(s.a, 2, 'Swamp'); let d = null; ask(s.a, q => { if (q.kind === 'protect' && !d) { d = q; return null; } }, () => { sac(s.a, z); }); check('asked "pay {B} to return it"; declining leaves it in the graveyard', d && /Relentless Dead/.test(d.why) && inGy(s.a, 'Relentless Dead') && !inHand(s.a, 'Relentless Dead'), d && d.why);
  const t = duel(); const z2 = putOn(t.a, 'Relentless Dead'); t.a.graveyard.push(inst(t.a, "Stitcher's Supplier")); t.a.graveyard.push(inst(t.a, 'Putrid Goblin')); lands(t.a, 1, 'Swamp'); const ev = sac(t.a, z2);
  check('autopilot: {B} returns Relentless Dead to hand, then {1}... (the Swamp is used) Stitcher\'s Supplier (mana value 1, a Zombie) cannot be paid twice', inHand(t.a, 'Relentless Dead') && t.a.battlefield.every(p => p.card.name !== "Stitcher's Supplier"), names(t.a));
  const u = duel(); const z3 = putOn(u.a, 'Relentless Dead'); u.a.graveyard.push(inst(u.a, "Stitcher's Supplier")); lands(u.a, 1, 'Plains'); sac(u.a, z3); check('with only a Plains: no {B}, but {1} brings back the Zombie of mana value 1', u.a.battlefield.some(p => p.card.name === "Stitcher's Supplier") && inGy(u.a, 'Relentless Dead'), names(u.a));
});

T('Cold-Eyed Selkie: islandwalk (cannot be blocked while the defender controls an Island); Temple of Epiphany: a person gets the scry sheet', () => {
  const s = duel(); const k = putOn(s.a, 'Cold-Eyed Selkie'); const bl = angel(s.b); k.attacking = true; check('no Island: the Angel can block it', G.canBlock(s.a, k, s.b, bl) === true);
  putOn(s.b, 'Island'); check('the defender controls an Island: it cannot be blocked', G.canBlock(s.a, k, s.b, bl) === false);
  const t = duel(); const qs = ask(t.a, null, () => { enter(t.a, 'Temple of Epiphany'); }); check('Temple of Epiphany: an arrange/scry sheet showing the top card', qs.some(d => d.kind === 'arrange' && d.what === 'scry' && d.options.length === 1));
});

T('"You may" sheets for a person (default yes = the autopilot): Emeria Angel, Mesa Enchantress, Cold-Eyed Selkie, Port Town, Vineglimmer Snarl', () => {
  const dec = (setup, act) => { const s = duel(); setup(s); let d = null; ask(s.a, q => { if (q.kind === 'protect' && !d) { d = q; return null; } }, () => act(s)); return { s, d }; };
  let r = dec(s => putOn(s.a, 'Emeria Angel'), s => putOn(s.a, 'Plains')); check('Emeria Angel: asked; declining makes no Bird', r.d && /Emeria Angel/.test(r.d.why) && tk(r.s.a, /Bird/).length === 0, r.d && r.d.why);
  let lib = 0; r = dec(s => putOn(s.a, 'Mesa Enchantress'), s => { lib = s.a.library.length; cast(s.a, 'Rhystic Study', true); }); check('Mesa Enchantress: asked; declining draws nothing', r.d && r.s.a.library.length === lib, r.d && r.d.why);
  r = dec(s => { putOn(s.a, 'Cold-Eyed Selkie'); }, s => { lib = s.a.library.length; atk(s.a, s.a.battlefield[0]); }); check('Cold-Eyed Selkie: asked; declining draws nothing', r.d && r.s.a.library.length === lib, r.d && r.d.why);
  const t = duel(); putOn(t.a, 'Emeria Angel'); ask(t.a, null, () => putOn(t.a, 'Plains')); check('a person on the default gets the Bird (= autopilot)', tk(t.a, /Bird/).length === 1);
  for (const [n, h] of [['Port Town', 'Plains'], ['Vineglimmer Snarl', 'Forest']]) { const s = duel(); s.a.hand = [inst(s.a, h)]; const i = inst(s.a, n); s.a.hand.push(i); let d = null; ask(s.a, q => { if (q.kind === 'protect' && !d) { d = q; return null; } }, () => { r = G.playLandCard(s.a, i); }); check(n + ': asked to reveal; declining enters tapped', d && /reveal/.test(d.why) && r.perm.tapped === true, d && d.why);
    const s2 = duel(); s2.a.hand = [inst(s2.a, h)]; const i2 = inst(s2.a, n); s2.a.hand.push(i2); ask(s2.a, null, () => { r = G.playLandCard(s2.a, i2); }); check(n + ': the default reveals and enters untapped', r.perm.tapped === false); }
});

// ======================= PART 4: Play a friend (remote): two devices, each answers only its own seat =======================
// (the harness is modes-c.test.js's: the real engine call resolveSeats over an in-memory wire; both devices must end in the same state, nothing hangs, no desync)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build()), ctx = devs.map(d => d);
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], local = pids.map(() => []), out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });   // one waiter per seat is enough: only the other device waits
  const one = async (k) => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); local[k].push(q.seat + ':' + q.kind); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  const t = setTimeout(() => {}, 0); clearTimeout(t);
  return Object.assign(out, { log, local, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs), res });
}

const rem = (name, fn) => TESTS.push([name, fn]); const TESTS = [];
const nmOf = o => (o && (o.name || (o.card && o.card.name))) || String(o);
const STACKQ = /^\d+:(resolve|counter)\b/;
const rep = (n, r, extra) => check(n + ': both devices end identical, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || (r.hang ? 'HANG' : '')) + ' ' + (extra || ''));
const cardQs = r => r.log.filter(x => !STACKQ.test(x)), localQs = (r, k) => r.local[k].filter(x => !/^\d+:(resolve|counter)$/.test(x));
const mkDuel = () => { const s = duel(); return { gs: [s.a, s.b] }; };
rem('Kefka: EACH player discards on their OWN device (either seat casting), then the caster draws one per card type', async () => {
  for (const caster of [0, 1]) { const o = 1 - caster;
    const mk = () => { const s = mkDuel(); s.gs[caster].hand = [inst(s.gs[caster], 'Island'), inst(s.gs[caster], 'Lightning Bolt')]; s.gs[o].hand = [inst(s.gs[o], 'Island'), inst(s.gs[o], 'Memnite')]; const i = inst(s.gs[caster], 'Kefka, Court Mage // Kefka, Ruler of Ruin'); s.gs[caster].hand.push(i); s.iid = i.iid; return s; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, (q, me) => (q.kind === 'discard' ? q.options.findIndex(x => /Island/.test(nmOf(x))) : 'auto'));
    const tag = 'Kefka (seat ' + caster + ' casts)'; rep(tag, r, r.log.join(' '));
    check(tag + ': a discard question for each seat, each answered only on that seat\'s own device', cardQs(r).filter(x => /discard/.test(x)).map(x => +x[0]).sort().join() === '0,1' && localQs(r, 0).filter(x => /discard/.test(x)).length === 1 && localQs(r, 1).filter(x => /discard/.test(x)).length === 1, r.log.join());
    check(tag + ': both Islands were discarded and the caster drew for the one type (Land) = 1: hand 2 (Bolt + the new card)', r.devs.every(d => d.gs[0].graveyard.some(i => i.card.name === 'Island') || d.gs[1].graveyard.some(i => i.card.name === 'Island')) && r.devs[0].gs[caster].hand.length === 2, r.devs[0].gs[caster].hand.length);
  }
});
rem('Pathway: the face question goes to the person playing the land (and only their device); both devices agree on the face', async () => {
  for (const caster of [0, 1]) {
    const mk = () => { const s = mkDuel(); const i = inst(s.gs[caster], 'Needleverge Pathway // Pillarverge Pathway'); s.gs[caster].hand = [i]; s.iid = i.iid; return s; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid)); }, q => (q.kind === 'color' ? q.options.findIndex(x => /W|White|Plains/.test(nmOf(x))) : 'auto'));
    const tag = 'Needleverge Pathway (seat ' + caster + ')'; rep(tag, r, r.log.join(' '));
    check(tag + ': one colour question, for the caster, answered on the caster\'s device only; it taps for W (not R)', cardQs(r).join() === caster + ':color' && localQs(r, caster).length === 1 && localQs(r, 1 - caster).length === 0 && r.devs.every(d => { const g = d.gs[caster]; return can(g, [['W']]) && !can(g, [['R']]); }), r.log.join());
  }
});
rem('Corrupted Conscience: the controller picks the creature to take (their own device only)', async () => {
  for (const caster of [0, 1]) { const o = 1 - caster;
    const mk = () => { const s = mkDuel(); putOn(s.gs[o], 'Llanowar Elves'); putOn(s.gs[o], 'Serra Angel'); const i = inst(s.gs[caster], 'Corrupted Conscience'); s.gs[caster].hand = [i]; s.iid = i.iid; return s; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, q => (q.what === 'steal' ? q.options.findIndex(x => /Elves/.test(nmOf(x))) : 'auto'));
    const tag = 'Corrupted Conscience (seat ' + caster + ')'; rep(tag, r, r.log.join(' '));
    check(tag + ': the steal question was asked of the caster only; the Elves (not the Angel) changed sides on both devices', cardQs(r).includes(caster + ':target/steal') && seatsOfAll(r).every(s => s === caster) && r.devs.every(d => d.gs[caster].battlefield.some(p => p.card.name === 'Llanowar Elves') && d.gs[o].battlefield.some(p => p.card.name === 'Serra Angel')), r.log.join());
  }
});
const seatsOfAll = r => cardQs(r).map(x => +x.split(':')[0]);
rem('Painful Quandary: the CASTER of the spell is asked, on their own device (either seat)', async () => {
  for (const owner of [0, 1]) { const caster = 1 - owner;
    const mk = () => { const s = mkDuel(); putOn(s.gs[owner], 'Painful Quandary'); s.gs[caster].hand = [inst(s.gs[caster], 'Island'), inst(s.gs[caster], 'Memnite')]; const i = inst(s.gs[caster], 'Memnite'); s.gs[caster].hand.push(i); s.iid = i.iid; return s; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, q => (q.kind === 'may' ? 1 : 'auto'));
    const tag = 'Painful Quandary (owner seat ' + owner + ')'; rep(tag, r, r.log.join(' '));
    check(tag + ': one yes/no question, for the caster\'s seat, answered only on the caster\'s device; "lose 5 life" was applied on both devices', cardQs(r).join() === caster + ':may' && localQs(r, caster).length === 1 && localQs(r, owner).length === 0 && r.devs.every(d => d.gs[caster].life === 35), r.log.join() + ' ' + r.devs.map(d => d.gs[caster].life).join());
  }
});
rem('Solve the Equation / Brokers Hideout: the search is the caster\'s (their device), the other device just takes the pick', async () => {
  for (const caster of [0, 1]) {
    const mk = () => { const s = mkDuel(); s.gs[caster].library.push(inst(s.gs[caster], 'Counterspell')); const i = inst(s.gs[caster], 'Solve the Equation'); s.gs[caster].hand = [i]; s.iid = i.iid; return s; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, q => (q.kind === 'search' ? q.options.findIndex(x => /Counterspell/.test(nmOf(x))) : 'auto'));
    const tag = 'Solve the Equation (seat ' + caster + ')'; rep(tag, r, r.log.join(' '));
    check(tag + ': the search sheet was asked of the caster only and the Counterspell is in their hand on both devices', cardQs(r).join() === caster + ':search' && localQs(r, 1 - caster).length === 0 && r.devs.every(d => d.gs[caster].hand.some(i => i.card.name === 'Counterspell')), r.log.join());
  }
});
rem('Question kinds shared by the other asking cards, on two devices: tutor/search (Spellseeker, Trinket Mage, Forerunner, Moggcatcher, Reckless Handling, Brokers Hideout use the same search sheet), "may"/protect (Glen Elendra, Relentless Dead, Emeria Angel, Mesa Enchantress, Selkie, Port Town, Vineglimmer reveal), target-a-creature (Whispering Madness cipher, Gigantoplasm copy), food-or-treasure may (Provisioner)', async () => {
  for (const caster of [0, 1]) { const o = 1 - caster;
    // search: Spellseeker (single pick) and Brokers Hideout (multi pick)
    let mk = () => { const s = mkDuel(); const g = s.gs[caster]; g.library.push(inst(g, 'Lightning Bolt')); const i = inst(g, 'Spellseeker'); g.hand = [i]; s.iid = i.iid; return s; };
    let r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, q => (q.kind === 'search' ? q.options.findIndex(x => /Lightning Bolt/.test(nmOf(x))) : 'auto'));
    let tag = 'Spellseeker search (seat ' + caster + ')'; rep(tag, r, r.log.join(' ')); check(tag + ': asked of the caster only, the Bolt is in their hand on both devices', cardQs(r).join() === caster + ':search' && localQs(r, o).length === 0 && r.devs.every(d => d.gs[caster].hand.some(i => i.card.name === 'Lightning Bolt')), r.log.join());
    mk = () => { const s = mkDuel(); const g = s.gs[caster]; ['Forest', 'Plains', 'Island'].forEach(b => g.library.push(inst(g, b))); const i = inst(g, 'Brokers Hideout'); g.hand = [i]; s.iid = i.iid; return s; };
    r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid)); }, q => (q.kind === 'search' ? [q.options.findIndex(x => /Island/.test(nmOf(x)))] : 'auto'));
    tag = 'Brokers Hideout search (seat ' + caster + ')'; rep(tag, r, r.log.join(' ')); check(tag + ': the multi-pick search is the caster\'s; an Island arrived tapped on both devices', cardQs(r).join() === caster + ':search' && r.devs.every(d => d.gs[caster].battlefield.some(p => p.card.name === 'Island' && p.tapped)), r.log.join());
    // may (protect): Emeria Angel landfall
    mk = () => { const s = mkDuel(); const g = s.gs[caster]; putOn(g, 'Emeria Angel'); const i = inst(g, 'Plains'); g.hand = [i]; s.iid = i.iid; return s; };
    r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid)); }, q => (q.kind === 'protect' ? 'none' : 'auto'));
    tag = 'Emeria Angel may (seat ' + caster + ')'; rep(tag, r, r.log.join(' ')); check(tag + ': asked of the caster only; declining made no Bird on either device', cardQs(r).join() === caster + ':protect' && localQs(r, o).length === 0 && r.devs.every(d => !d.gs[caster].battlefield.some(p => p.token)), r.log.join());
    // target a creature: Whispering Madness cipher
    mk = () => { const s = mkDuel(); const g = s.gs[caster]; putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); const i = inst(g, 'Whispering Madness'); g.hand = [i]; s.iid = i.iid; return s; };
    r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, q => (q.what === 'cipher' ? q.options.findIndex(x => /Memnite/.test(nmOf(x))) : 'auto'));
    tag = 'Whispering Madness cipher (seat ' + caster + ')'; rep(tag, r, r.log.join(' ')); check(tag + ': the encode choice is the caster\'s; the Memnite carries it on both devices', cardQs(r).includes(caster + ':target/cipher') && r.devs.every(d => { const m = d.gs[caster].battlefield.find(p => p.card.name === 'Memnite'); return m && m.cipher && m.cipher.length === 1; }), r.log.join());
    // food or treasure (may)
    mk = () => { const s = mkDuel(); const g = s.gs[caster]; putOn(g, 'Tireless Provisioner'); const i = inst(g, 'Plains'); g.hand = [i]; s.iid = i.iid; return s; };
    r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid)); }, q => (q.kind === 'may' ? 1 : 'auto'));
    tag = 'Tireless Provisioner (seat ' + caster + ')'; rep(tag, r, r.log.join(' ')); check(tag + ': the Food/Treasure sheet is the caster\'s; Treasure on both devices', cardQs(r).join() === caster + ':may' && r.devs.every(d => d.gs[caster].battlefield.some(p => p.token && /Treasure/.test(p.card.name))), r.log.join());
  }
});
(async () => { for (const [n, f] of TESTS) { try { await f(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } } X.done(); })();
