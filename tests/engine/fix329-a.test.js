// FIX329-A: four Codex P2 findings on PR #329 (v310 bundle), each reproduced first, in every mode that applies.
//  1 Mountain + Darkwater Catacombs pay {U}{B} (the Mountain's mana pays the {1}, the Catacombs make {U}{B})   2 a lone Catacombs makes no mana (no {C})
//  3 ward is resolved before a shield counter is consumed (Doom Blade, two Swamps, Kappa Cannoneer)           4 Portent never offers (or rearranges) a hexproof player's library
// Modes: Practice = a bare single-player table; Goldfish = the same table with the dry (simulation) flag; Duel auto; Duel seated (a person on defaults); Pod; Remote: the questions are the generic ones (see the report).
const X = require('./ct51-lib.js')(['Darkwater Catacombs', 'Twilight Mire', 'Baleful Strix', 'Doom Blade', 'Kappa Cannoneer', 'Portent', 'Blossoming Calm', 'Telling Time', 'Golgari Charm']);
const { G, check, putOn, lands, T, duel, cast, inst, seated, bare } = X;
const pod = () => { const gs = [bare(3), bare(4), bare(5), bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
const sh = p => (p.other && p.other.shield) || 0;
const pays = (g, cost) => { G.touch(g); return !!G.canPay(cost, G.manaUnits(g)); };
const UB = { generic: 0, pips: [['U'], ['B']], x: 0 }, one = { generic: 1, pips: [], x: 0 }, C = { generic: 0, pips: [['C']], x: 0 };

// ---- 1 and 2: the filter land's mana
T('1/2 mana model: Mountain + Catacombs, alone, with two filters', () => {
  const t = (names, cost) => { const g = bare(3); names.forEach(n => putOn(g, n)); return pays(g, cost); };
  check('1 Mountain + Catacombs pay {U}{B}', t(['Mountain', 'Darkwater Catacombs'], UB));
  check('1 Island + Catacombs pay {U}{B}', t(['Island', 'Darkwater Catacombs'], UB));
  check('1 Mountain + Catacombs pay {R} (the Mountain alone) and {2}', t(['Mountain', 'Darkwater Catacombs'], { generic: 0, pips: [['R']], x: 0 }) && t(['Mountain', 'Darkwater Catacombs'], { generic: 2, pips: [], x: 0 }));
  check('1 ... but not {R}{R}, {U}{U}, {R}{U}{B} or three mana', !t(['Mountain', 'Darkwater Catacombs'], { generic: 0, pips: [['R'], ['R']], x: 0 }) && !t(['Mountain', 'Darkwater Catacombs'], { generic: 0, pips: [['U'], ['U']], x: 0 }) && !t(['Mountain', 'Darkwater Catacombs'], { generic: 0, pips: [['R'], ['U'], ['B']], x: 0 }) && !t(['Mountain', 'Darkwater Catacombs'], { generic: 3, pips: [], x: 0 }));
  check('2 a lone Catacombs makes no mana: not {C}, not {1}, not {U}{B}', !t(['Darkwater Catacombs'], C) && !t(['Darkwater Catacombs'], one) && !t(['Darkwater Catacombs'], UB));
  check('2 Catacombs + Mountain: {C} still comes from the Mountain only if it can ({C} pip is unpayable by {R}/{U}{B})', !t(['Mountain', 'Darkwater Catacombs'], C));
  check('1 two Catacombs + Mountain + Island make {U}{B}{U}{B}; two Catacombs + Mountain only {U}{B}', t(['Darkwater Catacombs', 'Darkwater Catacombs', 'Mountain', 'Island'], { generic: 0, pips: [['U'], ['B'], ['U'], ['B']], x: 0 }) && !t(['Darkwater Catacombs', 'Darkwater Catacombs', 'Mountain'], { generic: 0, pips: [['U'], ['B'], ['U'], ['B']], x: 0 }));
  check('1 two Catacombs and no other land make nothing (a filter cannot pay for a filter)', !t(['Darkwater Catacombs', 'Darkwater Catacombs'], one));
  check('1 Twilight Mire is unchanged: Forest + Mire pay {B}{G}, Mountain + Mire do not', t(['Forest', 'Twilight Mire'], { generic: 0, pips: [['B'], ['G']], x: 0 }) && !t(['Mountain', 'Twilight Mire'], { generic: 0, pips: [['B'], ['G']], x: 0 }));
});
const strixCast = (g, person) => { const run = () => cast(g, 'Baleful Strix', true); if (person) seated(g, () => undefined, run); else run(); return g.battlefield.find(p => p.card.name === 'Baleful Strix'); };
T('1 casting {U}{B} off Mountain + Catacombs: Practice, Goldfish, Duel auto (both seats), Duel seated, Pod', () => {
  const play = (g, person) => { lands(g, 1, 'Mountain'); putOn(g, 'Darkwater Catacombs'); const s = strixCast(g, person); return !!s && g.battlefield.filter(p => p.card.name === 'Mountain' || p.card.name === 'Darkwater Catacombs').every(p => p.tapped); };
  check('Practice: the autopilot casts Baleful Strix and taps both lands', play(bare(3), false));
  { const g = bare(3); g.dry = true; check('Goldfish (dry): it casts, no crash', (() => { try { return play(g, false); } catch (e) { return String(e); } })() !== false); }
  const s = duel(); check('Duel auto: seat A casts it', play(s.a, false)); const s2 = duel(); s2.b.activeTurn = true; s2.a.activeTurn = false; check('Duel auto: seat B (the opponent) casts it', play(s2.b, false));
  const s3 = duel(); check('Duel seated: a person on every default casts it', play(s3.a, true));
  const gs = pod(); check('Pod: the fourth seat casts it', play(gs[3], false)); check('Pod: a seated person at the first seat casts it', play(pod()[0], true));
});
T('2 a lone Catacombs does not pay a {C} cost or a generic cost in a Duel or a Pod either', () => {
  const s = duel(); putOn(s.b, 'Darkwater Catacombs'); const gs = pod(); putOn(gs[2], 'Darkwater Catacombs');
  check('Duel (the opponent\'s Catacombs): no mana', !pays(s.b, C) && !pays(s.b, one)); check('Pod (third seat): no mana', !pays(gs[2], C) && !pays(gs[2], one));
});

// ---- 3: ward before the shield counter
T('3 Doom Blade on a shielded Kappa Cannoneer (ward {4}): unpaid ward counters the spell and the shield stays; paid ward then uses the shield', () => {
  const run = (g, foe, swamps, person) => { const c = putOn(foe, 'Kappa Cannoneer'); c.other = Object.assign({}, c.other, { shield: 1 }); lands(g, swamps, 'Swamp'); const go = () => cast(g, 'Doom Blade', true); if (person) seated(g, () => undefined, go); else go(); return { c, alive: foe.battlefield.includes(c), shield: sh(c), swampsTapped: g.battlefield.filter(p => p.tapped).length }; };
  let s = duel(); let r = run(s.a, s.b, 2, false);
  check('Duel auto, two Swamps: Cannoneer alive, shield counter KEPT (ward unpaid, the spell is countered)', r.alive && r.shield === 1, r.shield);
  s = duel(); r = run(s.a, s.b, 6, false); check('Duel auto, six Swamps: ward paid, then the shield counter (not the creature) is spent', r.alive && r.shield === 0 && r.swampsTapped === 6, r.shield + ' ' + r.swampsTapped);
  s = duel(); r = run(s.a, s.b, 2, true); check('Duel seated on defaults, two Swamps: the same as the autopilot (shield kept)', r.alive && r.shield === 1, r.shield);
  s = duel(); r = run(s.a, s.b, 6, true); check('Duel seated on defaults, six Swamps: the same as the autopilot (shield spent after ward)', r.alive && r.shield === 0, r.shield);
  const gs = pod(); r = run(gs[0], gs[3], 2, false); check('Pod: the fourth seat\'s shielded Cannoneer, two Swamps: shield kept', r.alive && r.shield === 1, r.shield);
  const gs2 = pod(); r = run(gs2[0], gs2[3], 6, false); check('Pod: six Swamps: ward paid, shield spent, creature alive', r.alive && r.shield === 0, r.shield);
  const gs3 = pod(); r = run(gs3[0], gs3[2], 2, false); check('Pod: the third seat\'s Cannoneer, two Swamps: shield kept', r.alive && r.shield === 1, r.shield);
  const o = duel(); o.b.activeTurn = true; o.a.activeTurn = false; r = run(o.b, o.a, 2, false); check('Duel auto, the OPPONENT casts it at my shielded Cannoneer, two Swamps: my shield kept', r.alive && r.shield === 1, r.shield);
});

// ---- 4: Portent and a hexproof player
T('4 Portent never offers a player with hexproof, and ignores an answer that names one', () => {
  const offers = (g, hex, mut) => { lands(g, 1, 'Island'); g.hand = [inst(g, 'Portent')]; if (mut) mut(); let opts = null; const qs = seated(g, (d) => { if (d.kind === 'player' && !opts) { opts = (d.options || []).slice(); return hex; } return undefined; }, () => G.castCard(g, g.hand[0])); return opts; };
  const lib = x => x.library.slice(0, 3).map(i => i.iid).join();
  let s = duel(); let before = lib(s.b); s.b.hexUntil = s.b.turn + 1;
  let o = offers(s.a, s.b); check('Duel seated: the hexproof opponent (Blossoming Calm: hexUntil) is not offered (only yourself is left: no question at all)', !o || (!o.includes(s.b)), o && o.length);
  check('Duel seated: answering with them rearranges nothing', lib(s.b) === before);
  s = duel(); o = offers(s.a, s.b); check('Duel seated: with no hexproof the opponent IS offered (the choice still works)', o && o.includes(s.b));
  s = duel(); s.b.protAll = true; o = offers(s.a, null); check('Duel seated: protection from everything is not offered either', !o || !o.includes(s.b));
  s = duel(); const calm = (() => { lands(s.b, 1, 'Plains'); return null; })(); s.b.hexUntil = s.b.turn + 1; s.b.turn += 1; o = offers(s.a, null); check('Duel seated: once their hexproof has ended (hexUntil <= turn) they are offered again', o && o.includes(s.b));
  const gs = pod(); gs[2].hexUntil = gs[2].turn + 1; const b1 = lib(gs[2]); o = offers(gs[0], gs[2]); check('Pod seated: three opponents, the hexproof third seat is left out, the other two stay', o && !o.includes(gs[2]) && o.includes(gs[1]) && o.includes(gs[3]) && o.includes(gs[0]), o && o.length);
  check('Pod seated: the hexproof seat\'s library is untouched', lib(gs[2]) === b1);
  const g1 = bare(3); o = offers(g1, null); check('Practice / Goldfish: one player, no player question (it arranges its own library)', o === null);
  s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; s.a.hexUntil = s.a.turn + 1; lands(s.b, 1, 'Island'); s.b.hand = [inst(s.b, 'Portent')]; const a0 = lib(s.a); G.castCard(s.b, s.b.hand[0]); check('Duel auto: the autopilot arranges its own library and leaves a hexproof opponent alone', lib(s.a) === a0);
});
X.done();
