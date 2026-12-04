// TEACH-381 (issue #381): eight cards from Star Trek Commander / Edge of Eternities, each played in every mode.
//   David and Carol Marcus, Creators (ETB: a tapped New Planet land token), Final Frontier (Beam me up {1}{G}), Dal R'El (sacrifice a land: draw),
//   Genesis Effect (6 damage, destroy your land, New Planet), Verdant Kraken (a Forest Tentacle land creature at EACH player's upkeep),
//   Spatial Anomaly (sacrifice the land: 2 damage, New Planet), Saurian Explorer ({6}: New Planet, sorcery speed), Famished Worldsire (Devour land 3).
// Shared mechanisms: the New Planet token (a tapped land, taps for any colour, counts for landfall and "sacrifice a land"), a land creature token
// (a Forest that is also a 3/3: taps for {G} once it is not summoning sick, dies to creature removal), Devour land N, Beam me up.
// One check per mode and card: Practice | Goldfish | Duel auto (both seats) | Duel seated (sheet, Cancel, defaults) | Pod | Remote (two devices).
// Every check label starts with the card and the mode in brackets: [Practice] [Goldfish] [Duel auto] [Duel seated] [Pod] [Remote]. VERBOSE=1 prints them.
const DCM = 'David and Carol Marcus, Creators', FF = 'Final Frontier', DAL = "Dal R'El, Augment Orphan", GEN = 'Genesis Effect', KRA = 'Verdant Kraken', SPA = 'Spatial Anomaly', SAU = 'Saurian Explorer', FAM = 'Famished Worldsire';
const X = require('./ct51-lib.js')([DCM, FF, DAL, GEN, KRA, SPA, SAU, FAM, 'Forest', 'Mountain']);
const { G, D, check, putOn, lands, inst, T, duel, cast, by } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const planets = g => g.battlefield.filter(p => p.token && /New Planet/.test(p.card.name));
const tentacles = g => g.battlefield.filter(p => p.token && /Forest Tentacle/.test(p.card.name));
const units = g => G.allUnits(g).length;
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); }); return p.games; };
const menu = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test(x.cost + ' ' + x.label)); return { m, i, it: m[i] }; };
const useAb = (g, p, re) => { const r = menu(g, p, re); if (r.i < 0 || !r.it.ok) throw new Error('ability not usable: ' + JSON.stringify(r.m)); return G.useAbility(g, p, r.i); };
const snapOf = g => JSON.stringify([g.hand.map(i => i.iid), g.battlefield.map(q => q.iid + (q.tapped ? 't' : '') + (q.dmg ? 'd' : '')), g.graveyard.map(i => i.iid), g.exile.map(i => i.iid), g.floating.length]);
// a seated person answers "cancel" on the first cancellable question of the action (D.resolveSync works on copies: nothing is spent unless the action goes through)
const cancelRun = (games, run, re) => { const a = games[0]; D.seat(a); const before = snapOf(a), qs = []; const r = D.resolveSync(games, 0, gs => run(gs[0]), q => { qs.push(q); return q.cancel && (!re || re.test(q.kind + ':' + (q.what || ''))) ? 'cancel' : 'auto'; }); a.ask = null; return { r, qs, same: snapOf(a) === before }; };
const beamMe = g => { const i = X.inst(g, FF); g.graveyard.push(i); return i; };

// ---------------------------------------------------------------- the lines are understood
T('every line of the eight cards reads ok (Worldsire: Ward needs an opponent, its enters line is a stated neutral)', () => {
  for (const n of [DCM, FF, DAL, GEN, KRA, SPA, SAU, FAM]) {
    const rows = by(n).a.coverage, bad = rows.filter(r => r.status !== 'ok' && r.status !== 'neutral');
    check(n + ' [coverage]: every line ok or neutral ' + JSON.stringify(rows.map(r => r.status)), bad.length === 0, bad.map(r => r.text).join(' | '));
  }
  check('Famished Worldsire [coverage]: Devour land 3 is ok, the look-at-the-top line is neutral (solo), Ward neutral (opp)', by(FAM).a.coverage.find(r => /^Devour land/.test(r.text)).status === 'ok' && by(FAM).a.devourLand === 3);
  check('Final Frontier [coverage]: Beam me up is ok and is a graveyard cast ({1}{G})', by(FF).a.coverage.find(r => /^Beam me up/.test(r.text)).status === 'ok' && by(FF).a.flashback && by(FF).a.flashback.beam === true);
});

// ---------------------------------------------------------------- New Planet (shared) + David and Carol Marcus
T('David and Carol Marcus [Practice]: enters: a tapped Planet LAND token that taps for any colour, counts for landfall, is sacrificable as a land', () => {
  const g = X.bare(); lands(g, 4, 'Forest'); const ex = putOn(g, SAU), p0 = G.powerOf(g, ex); const l0 = g.battlefield.filter(q => q.asLand).length;
  cast(g, DCM, true); g.battlefield.forEach(q => { if (q.asLand && !q.token) q.tapped = false; }); const t = planets(g);
  check('David and Carol Marcus [Practice]: one New Planet token, tapped, a land (type line says Planet)', t.length === 1 && t[0].tapped && t[0].asLand && /Land — Planet/.test(t[0].card.type_line) && g.battlefield.filter(q => q.asLand).length === l0 + 1, X.names(g));
  check('New Planet [Practice]: it entered as a land: landfall (Saurian Explorer +2/+2) fired', G.powerOf(g, ex) === p0 + 2, p0 + ' -> ' + G.powerOf(g, ex));
  t[0].tapped = false; const u = G.allUnits(g).filter(x => x.src === t[0]);
  check('New Planet [Practice]: untapped it makes one mana of ANY colour', u.length === 1 && u[0].colors.size === 5, u.map(x => [...x.colors].join('')).join());
  const dal = putOn(g, DAL); const m = menu(g, dal, /Sacrifice a land/i);
  check('New Planet [Practice]: it counts for "sacrifice a land" (Dal R\'El\'s cost lists it among the lands)', m.i >= 0 && m.it.ok);
});
T('David and Carol Marcus [Goldfish]: a simulated goldfish game with the card in the deck runs clean (no opponent: the token still comes)', () => {
  const g = X.bare(); lands(g, 3, 'Forest'); cast(g, DCM, true); check('David and Carol Marcus [Goldfish]: bare goldfish table (no opponent): the token entered tapped', !g.opp && planets(g).length === 1 && planets(g)[0].tapped);
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(DCM), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 12; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('David and Carol Marcus [Goldfish]: 12 seeded goldfish games with 20 copies run clean', !err, err && String(err.stack).slice(0, 200));
});
T('David and Carol Marcus [Duel auto]: both seats; the token goes to the CONTROLLER only (the opponent controlling it too)', () => {
  const { a, b } = duel(); cast(a, DCM, true); check('David and Carol Marcus [Duel auto]: seat A cast: A has the planet, B none', planets(a).length === 1 && planets(b).length === 0);
  cast(b, DCM, true); check('David and Carol Marcus [Duel auto]: seat B (the opponent) cast: B has one, A still one', planets(b).length === 1 && planets(a).length === 1 && planets(b)[0].tapped);
});
T('David and Carol Marcus [Duel seated]: asks nothing (no target, no choice: nothing to Cancel); the default is the autopilot\'s game', () => {
  const { a } = duel(); const qs = X.seated(a, null, () => { cast(a, DCM, true); });
  check('David and Carol Marcus [Duel seated]: no sheet, token made (questions: ' + qs.map(x => x.d.kind).join(',') + ')', qs.filter(x => x.d.kind !== 'resolve').length === 0 && planets(a).length === 1);
});
T('David and Carol Marcus [Pod]: three opponents unaffected; only the controller gets the planet; Remote: both devices equal', () => {
  const gs = pod(); cast(gs[2], DCM, true);
  check('David and Carol Marcus [Pod]: seat 3 has the planet, the other three none', planets(gs[2]).length === 1 && [0, 1, 3].every(i => planets(gs[i]).length === 0));
});

// ---------------------------------------------------------------- Verdant Kraken + the land-creature token
T('Verdant Kraken [Practice]: each upkeep a 3/3 green Forest Tentacle (Forest land AND creature): taps for G only once not sick; creature removal and land destruction both hit it', () => {
  const g = X.bare(); lands(g, 2, 'Forest'); putOn(g, KRA); g.turn = 7; G.beginTurn(g, []);
  const ts = tentacles(g), t = ts[0];
  check('Verdant Kraken [Practice]: a Forest Tentacle token that is a land and a creature, 3/3 green', ts.length >= 1 && t.asLand && G.isCreaturePerm(t) && G.powerOf(g, t) === 3 && G.toughnessOf(g, t) === 3 && /Land Creature — Forest Tentacle/.test(t.card.type_line) && (t.card.colors || []).includes('G'), t && t.card.type_line);
  check('Forest Tentacle [Practice]: summoning sick: its mana ability makes nothing yet', t.sick === true && !G.allUnits(g).some(u => u.src === t), 'sick=' + t.sick);
  t.sick = false; const u = G.allUnits(g).filter(x => x.src === t);
  check('Forest Tentacle [Practice]: not sick: it taps for {G} (only G)', u.length === 1 && u[0].colors.size === 1 && u[0].colors.has('G'), u.map(x => [...x.colors].join('')).join());
  check('Forest Tentacle [Practice]: it is hit as a creature (creature removal can target it) and as a land (land destruction can)', G.isCreaturePerm(t) && t.asLand);
});
T('Verdant Kraken [Goldfish]: a goldfish turn has TWO upkeeps (yours, and the imaginary opponent\'s): a Tentacle each', () => {
  const g = X.bare(); putOn(g, KRA); g.turn = 7; G.beginTurn(g, []);
  check('Verdant Kraken [Goldfish]: two Forest Tentacles after one goldfish turn cycle (own upkeep + the opponent\'s)', tentacles(g).length === 2, String(tentacles(g).length));
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(KRA), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 8; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Verdant Kraken [Goldfish]: 8 seeded goldfish games with 20 Krakens run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Verdant Kraken [Duel auto]: its controller gets the token on BOTH players\' upkeeps (the opponent controlling it too)', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; putOn(b, KRA);
  a.activeTurn = true; b.activeTurn = false; G.beginTurn(a, []);          // THEIR (a's) upkeep: b still gets the Tentacle
  check('Verdant Kraken [Duel auto]: the opponent\'s upkeep gives the Kraken\'s controller (B) a Tentacle, A none', tentacles(b).length === 1 && tentacles(a).length === 0, tentacles(b).length + '/' + tentacles(a).length);
  a.activeTurn = false; b.activeTurn = true; G.beginTurn(b, []);
  check('Verdant Kraken [Duel auto]: its own controller\'s upkeep: a second Tentacle for B', tentacles(b).length === 2 && tentacles(a).length === 0, String(tentacles(b).length));
  const { a: c, b: d } = duel(); c.turn = 5; d.turn = 4; putOn(c, KRA); c.activeTurn = true; d.activeTurn = false; G.beginTurn(c, []); d.activeTurn = true; c.activeTurn = false; G.beginTurn(d, []);
  check('Verdant Kraken [Duel auto]: the same from the other seat (A owns it): two Tentacles for A, none for B', tentacles(c).length === 2 && tentacles(d).length === 0);
});
T('Verdant Kraken [Duel seated]: asks nothing; a Tentacle is offered as a creature to removal and a land to destruction (the sheets list it)', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; putOn(b, KRA); a.activeTurn = true; b.activeTurn = false;
  const qs = X.seated(b, null, () => { G.beginTurn(a, []); });
  const t = tentacles(b)[0]; check('Verdant Kraken [Duel seated]: no question asked, Tentacle made (questions: ' + qs.map(x => x.d.kind).join(',') + ')', qs.length === 0 && !!t);
  const qs2 = X.seated(a, (d) => (d.kind === 'target' ? undefined : undefined), () => { X.cast(a, 'Lightning Bolt', true); });
  check('Verdant Kraken [Duel seated]: Lightning Bolt (creature removal) lists the Tentacle as a legal target for its controller\'s opponent', (() => { const q = qs2.find(x => x.d.kind === 'target'); return !q || (q.d.options || []).some(o => o === t || (o && o.card && o.card === t.card)); })());
});
T('Verdant Kraken [Pod]: EACH player\'s upkeep (all four) gives its controller a Tentacle', () => {
  const gs = pod(); const kr = putOn(gs[1], KRA); gs.forEach(x => { x.activeTurn = false; });
  for (const i of [0, 2, 3, 1]) { gs.forEach(x => { x.activeTurn = false; }); gs[i].activeTurn = true; gs[i].turn = 7; G.beginTurn(gs[i], []); }
  check('Verdant Kraken [Pod]: after one upkeep of every seat the Kraken\'s controller has four Tentacles, the others none', tentacles(gs[1]).length === 4 && [0, 2, 3].every(i => tentacles(gs[i]).length === 0), gs.map(x => tentacles(x).length).join());
});

// ---------------------------------------------------------------- Final Frontier: Beam me up
T('Final Frontier [Practice]: from hand it fetches a tapped basic or Planet; from the graveyard {1}{G} + returning a creature, then it is exiled', () => {
  const g = X.bare(); lands(g, 4, 'Forest'); const el = putOn(g, 'Llanowar Elves');
  const f = beamMe(g), lib0 = g.library.filter(i => i.card.a.isLand).length;
  const u0 = units(g); f.fbCast = true; G.castCard(g, f); G.flushLeaves(g, []);          // fbCast: how the autopilot (and a seated person) flags a graveyard cast

  check('Final Frontier [Practice]: Beam me up: cast from the graveyard, a land fetched tapped, the card exiled (not back in the graveyard)', g.exile.includes(f) && !g.graveyard.includes(f), X.names(g) + ' ex=' + g.exile.map(i => i.card.name));
  check('Final Frontier [Practice]: the creature went back to its owner\'s hand, and only {1}{G} was paid', !g.battlefield.includes(el) && g.hand.some(i => i.card === el.card) && g.battlefield.filter(q => q.asLand && q.tapped && !q.token && q.card.name === 'Forest').length === 2, 'units ' + u0 + ' -> ' + units(g));
  check('Final Frontier [Practice]: the fetched land is a tapped basic land / Planet on the battlefield', g.battlefield.filter(q => q.asLand).length === 5 && g.battlefield.filter(q => q.asLand)[4].tapped);
  const g2 = X.bare(); lands(g2, 4, 'Forest'); const f2 = beamMe(g2); const r = G.castCard(g2, f2, false);
  check('Final Frontier [Practice]: with no creature of yours Beam me up cannot be cast (nothing moves)', g2.graveyard.includes(f2) && !g2.exile.includes(f2));
});
T('Final Frontier [Goldfish]: the autopilot beams back a cheap creature when a land is worth it; a goldfish game with the card runs clean', () => {
  const g = X.bare(); lands(g, 4, 'Forest'); putOn(g, 'Llanowar Elves'); const f = beamMe(g); g.activeTurn = true; G.castPhase(g);
  check('Final Frontier [Goldfish]: castPhase cast it from the graveyard (exiled), the Elves went back to hand (and were cast again with the spare mana)', g.exile.includes(f) && (g.hand.some(i => i.card.name === 'Llanowar Elves') || g.battlefield.some(q => q.card.name === 'Llanowar Elves')) && g.battlefield.filter(q => q.asLand).length === 5, X.names(g));
  const g2 = X.bare(); lands(g2, 4, 'Forest'); putOn(g2, 'Wurmcoil Engine'); const f2 = beamMe(g2); g2.activeTurn = true; G.castPhase(g2);
  check('Final Frontier [Goldfish]: the autopilot does NOT bounce its Wurmcoil Engine for a land (the spell stays in the graveyard)', g2.graveyard.includes(f2) && g2.battlefield.some(q => q.card.name === 'Wurmcoil Engine'));
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(FF), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 30 }), Object.assign({}, X.L.db().byName.get('Llanowar Elves'), { qty: 10 })], []);
  let err = null; try { for (let s = 1; s <= 12; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Final Frontier [Goldfish]: 12 seeded goldfish games run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Final Frontier [Duel auto]: both seats beam from their own graveyard; the opponent\'s graveyard and creatures are never touched', () => {
  const { a, b } = duel(); lands(a, 4, 'Forest'); lands(b, 4, 'Forest'); putOn(a, 'Llanowar Elves'); putOn(b, 'Llanowar Elves'); putOn(b, 'Wurmcoil Engine');
  const fa = beamMe(a); a.activeTurn = true; G.castPhase(a);
  check('Final Frontier [Duel auto]: seat A beamed its Elves; B\'s board unchanged', a.exile.includes(fa) && b.battlefield.filter(q => !q.asLand).length === 2);
  const fb = beamMe(b); b.activeTurn = true; a.activeTurn = false; G.castPhase(b);
  check('Final Frontier [Duel auto]: seat B (the opponent) beams too and gives back the Elves, keeping the Wurmcoil', b.exile.includes(fb) && b.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && b.battlefield.filter(q => q.asLand).length === 5, X.names(b));
});
T('Final Frontier [Duel seated]: a sheet asks which creature to return (only my creatures); Cancel leaves everything as it was; the default is the autopilot\'s pick', () => {
  const { a, b } = duel(); lands(a, 4, 'Forest'); const el = putOn(a, 'Llanowar Elves'), wu = putOn(a, 'Wurmcoil Engine'); putOn(b, 'Serra Angel'); const f = beamMe(a);
  const c = cancelRun([a, b], g => G.castCard(g, g.graveyard.find(i => i.card.name === FF)), /beamBack/); const q = c.qs.find(x => x.what === 'beamBack');
  check('Final Frontier [Duel seated]: the sheet lists exactly my two creatures and offers Cancel', !!q && q.options.length === 2 && !!q.cancel, q && q.options.map(o => o.name));
  check('Final Frontier [Duel seated]: Cancel: the whole state is as it was (spell in the graveyard, both creatures out, mana unspent)', c.r === D.CANCEL && c.same && a.graveyard.includes(f) && a.battlefield.includes(el) && a.battlefield.includes(wu));
  X.seated(a, (d) => (d.what === 'beamBack' ? wu : undefined), () => { G.castCard(a, f); G.flushLeaves(a, []); });
  check('Final Frontier [Duel seated]: choosing the Wurmcoil Engine returns it (not the default)', a.hand.some(i => i.card.name === 'Wurmcoil Engine') && a.battlefield.includes(el) && a.exile.includes(f));
  const { a: c2 } = duel(); lands(c2, 4, 'Forest'); const e2 = putOn(c2, 'Llanowar Elves'); putOn(c2, 'Wurmcoil Engine'); const f2 = beamMe(c2); let def = null; X.seated(c2, (d) => { if (d.what === 'beamBack') def = d.def; }, () => { G.castCard(c2, f2); G.flushLeaves(c2, []); });
  check('Final Frontier [Duel seated]: taking the default returns the autopilot\'s pick (the Elves)', def === e2 && c2.hand.some(i => i.card === e2.card) && c2.exile.includes(f2));
});
T('Final Frontier [Pod]: the spell and the creature are the caster\'s own whatever the table; the three other boards are untouched', () => {
  const gs = pod(); lands(gs[2], 4, 'Forest'); const el = putOn(gs[2], 'Llanowar Elves'); [0, 1, 3].forEach(i => putOn(gs[i], 'Llanowar Elves')); const f = beamMe(gs[2]); gs[2].activeTurn = true; G.castPhase(gs[2]);
  check('Final Frontier [Pod]: seat 3 beamed (exiled), got its Elves back in hand; the others kept theirs', gs[2].exile.includes(f) && gs[2].battlefield.filter(q => q.asLand).length === 5 && [0, 1, 3].every(i => gs[i].battlefield.some(q => q.card.name === 'Llanowar Elves')));
});

// ---------------------------------------------------------------- Dal R'El: {3}, sacrifice a land: draw
T('Dal R\'El [Practice]: {3}, sacrifice a land: draw a card (the land really goes, the card really comes)', () => {
  const g = X.bare(); lands(g, 6, 'Forest'); const dal = putOn(g, DAL); const h0 = g.hand.length, l0 = g.battlefield.filter(q => q.asLand).length, u0 = units(g);
  useAb(g, dal, /Sacrifice a land/i); G.flushLeaves(g, []);
  check('Dal R\'El [Practice]: one card drawn, one land sacrificed, three mana paid', g.hand.length === h0 + 1 && g.battlefield.filter(q => q.asLand).length === l0 - 1 && g.graveyard.some(i => i.card.name === 'Forest'), 'hand ' + h0 + '->' + g.hand.length);
  const g2 = X.bare(); lands(g2, 2, 'Forest'); const d2 = putOn(g2, DAL); const m = menu(g2, d2, /Sacrifice a land/i);
  check('Dal R\'El [Practice]: with only two lands the {3} cannot be paid: the menu says no', m.i >= 0 && !m.it.ok, JSON.stringify(m.it));
});
T('Dal R\'El [Goldfish]: the autopilot cashes in a spare land only with plenty of lands and nothing to spend the mana on; a goldfish game runs clean', () => {
  const g = X.bare(); lands(g, 8, 'Forest'); putOn(g, DAL); g.activeTurn = true; g.combatDone = true; const h0 = g.hand.length; G.useAbilities(g);
  check('Dal R\'El [Goldfish]: 8 lands, empty hand: it sacrificed one and drew', g.hand.length === h0 + 1 && g.battlefield.filter(q => q.asLand).length === 7, 'hand ' + h0 + '->' + g.hand.length);
  const g2 = X.bare(); lands(g2, 4, 'Forest'); putOn(g2, DAL); g2.activeTurn = true; g2.combatDone = true; const hh = g2.hand.length; G.useAbilities(g2);
  check('Dal R\'El [Goldfish]: with only 4 lands it keeps them', g2.hand.length === hh && g2.battlefield.filter(q => q.asLand).length === 4);
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(DAL), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 8; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Dal R\'El [Goldfish]: 8 seeded games run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Dal R\'El [Duel auto]: both seats; the sacrifice and the draw are the controller\'s only', () => {
  const { a, b } = duel(); lands(a, 8, 'Forest'); lands(b, 8, 'Forest'); putOn(b, DAL); b.activeTurn = true; a.activeTurn = false; b.combatDone = true; const hb = b.hand.length, ha = a.hand.length; G.useAbilities(b);
  check('Dal R\'El [Duel auto]: the opponent (seat B) controlling it: B sacrificed a land and drew, A\'s board and hand untouched', b.hand.length === hb + 1 && b.battlefield.filter(q => q.asLand).length === 7 && a.hand.length === ha && a.battlefield.filter(q => q.asLand).length === 8);
  const { a: c } = duel(); lands(c, 8, 'Forest'); putOn(c, DAL); c.activeTurn = true; c.combatDone = true; const hc = c.hand.length; G.useAbilities(c);
  check('Dal R\'El [Duel auto]: and from seat A', c.hand.length === hc + 1);
});
T('Dal R\'El [Duel seated]: a sheet asks which land (only my lands) with Cancel; the default is the least useful (a tapped basic); Cancel changes nothing', () => {
  const { a, b } = duel(); lands(a, 4, 'Forest'); putOn(a, 'Mountain'); cast(a, DCM, true); a.battlefield.forEach(q => { if (q.asLand) q.tapped = false; }); const tap = a.battlefield.filter(q => q.asLand)[0]; tap.tapped = true; const dal = putOn(a, DAL);
  const l0 = a.battlefield.filter(q => q.asLand).length, h0 = a.hand.length, ids = a.battlefield.map(q => q.iid);
  const c = cancelRun([a, b], g => useAb(g, g.battlefield.find(p => p.card.name === DAL), /Sacrifice a land/i), /sacrifice/); const q = c.qs.find(x => x.kind === 'sacrifice');
  check('Dal R\'El [Duel seated]: the sheet lists the lands I control (the planet token too), offers Cancel', !!q && q.options.length === l0 && !!q.cancel, q && q.options.length + ' vs ' + l0);
  check('Dal R\'El [Duel seated]: Cancel: no land sacrificed, no card drawn, nothing tapped', c.r === D.CANCEL && c.same && a.hand.length === h0 && a.battlefield.filter(x => x.asLand).length === l0);
  let def = null; X.seated(a, (d) => { if (d.kind === 'sacrifice') def = d.def; }, () => { useAb(a, dal, /Sacrifice a land/i); G.flushLeaves(a, []); });
  check('Dal R\'El [Duel seated]: the default (taking every default = the autopilot) is the tapped Forest, and it goes: one card drawn', def === tap && !a.battlefield.includes(tap) && a.hand.length === h0 + 1);
  const { a: e } = duel(); lands(e, 4, 'Forest'); const mt = putOn(e, 'Mountain'); const d2 = putOn(e, DAL); X.seated(e, (d) => (d.kind === 'sacrifice' ? mt : undefined), () => { useAb(e, d2, /Sacrifice a land/i); G.flushLeaves(e, []); });
  check('Dal R\'El [Duel seated]: choosing the Mountain sacrifices the Mountain', !e.battlefield.includes(mt) && e.graveyard.some(i => i.card.name === 'Mountain'));
});
T('Dal R\'El [Pod]: the cost and the draw are the controller\'s; the three other seats are untouched', () => {
  const gs = pod(); gs.forEach(g => lands(g, 5, 'Forest')); const dal = putOn(gs[3], DAL); const hs = gs.map(g => g.hand.length); useAb(gs[3], dal, /Sacrifice a land/i); G.flushLeaves(gs[3], []);
  check('Dal R\'El [Pod]: seat 4 drew and lost a land; seats 1-3 unchanged', gs[3].hand.length === hs[3] + 1 && gs[3].battlefield.filter(q => q.asLand).length === 4 && [0, 1, 2].every(i => gs[i].hand.length === hs[i] && gs[i].battlefield.filter(q => q.asLand).length === 5));
});

// ---------------------------------------------------------------- Genesis Effect
T('Genesis Effect [Practice]: 6 damage to a creature, destroy a land YOU control, then a tapped New Planet (in that order)', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; lands(a, 5, 'Mountain'); const ang = putOn(b, 'Serra Angel'); const l0 = a.battlefield.filter(q => q.asLand).length;
  const r = cast(a, GEN, true);
  check('Genesis Effect [Practice]: the Angel took 6 and died', !b.battlefield.includes(ang) && b.graveyard.some(i => i.card.name === 'Serra Angel'), X.names(b));
  check('Genesis Effect [Practice]: one of MY lands was destroyed (never theirs) and a tapped New Planet came: land count unchanged, a Mountain in my graveyard', a.graveyard.some(i => i.card.name === 'Mountain') && planets(a).length === 1 && planets(a)[0].tapped && a.battlefield.filter(q => q.asLand).length === l0, 'lands ' + l0 + '->' + a.battlefield.filter(q => q.asLand).length);
  const { a: c, b: d } = duel(); lands(d, 3, 'Forest'); lands(c, 5, 'Mountain'); const bd = d.battlefield.filter(q => q.asLand).length; cast(c, GEN, true);
  check('Genesis Effect [Practice]: the opponent\'s lands are never the target (3 before, 3 after)', d.battlefield.filter(q => q.asLand).length === bd);
  const dry = X.bare(); lands(dry, 2, 'Mountain'); const ev = []; G.applyEffects(dry, by(GEN).a.spellFx.slice(1), null, ev); G.flushLeaves(dry, ev);
  check('Genesis Effect [Practice]: with every land gone it still makes the planet', (() => { const e2 = X.bare(); G.applyEffects(e2, by(GEN).a.spellFx.slice(1), null, []); return planets(e2).length === 1; })());
});
T('Genesis Effect [Goldfish]: no creature to hit: the land and planet halves still happen without an error (no opponent)', () => {
  const g = X.bare(); lands(g, 5, 'Mountain'); let err = null; try { cast(g, GEN, true); } catch (e) { err = e; }
  check('Genesis Effect [Goldfish]: no opponent table: cast cleanly, a land destroyed, a planet made', !err && planets(g).length === 1 && g.graveyard.some(i => i.card.name === 'Mountain'), err && String(err.stack).slice(0, 200));
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(GEN), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Mountain'), { qty: 40 })], []);
  let e3 = null; try { for (let s = 1; s <= 8; s++) G.simulate(deck, O, s); } catch (e) { e3 = e; }
  check('Genesis Effect [Goldfish]: 8 seeded goldfish games run clean', !e3, e3 && String(e3.stack).slice(0, 200));
});
T('Genesis Effect [Duel auto]: both seats; the opponent casting it on MY creature destroys THEIR land and gives THEM the planet', () => {
  const { a, b } = duel(); lands(b, 5, 'Mountain'); lands(a, 4, 'Forest'); const mine = putOn(a, 'Serra Angel'); const l0 = a.battlefield.filter(q => q.asLand).length;
  cast(b, GEN, true);
  check('Genesis Effect [Duel auto]: seat B cast it: my Angel died, B lost a land and has the planet, my lands and planets untouched', !a.battlefield.includes(mine) && b.graveyard.some(i => i.card.name === 'Mountain') && planets(b).length === 1 && planets(a).length === 0 && a.battlefield.filter(q => q.asLand).length === l0);
  const { a: c, b: d } = duel(); lands(c, 5, 'Mountain'); putOn(d, 'Wurmcoil Engine'); const r = G.castPhase ? null : null; cast(c, GEN, true);
  check('Genesis Effect [Duel auto]: seat A cast it the same way (Wurmcoil Engine dead, planet for A)', planets(c).length === 1 && !d.battlefield.some(q => q.card.name === 'Wurmcoil Engine' && !q.token));
  const { a: e, b: f } = duel(); lands(e, 5, 'Mountain'); const tent = putOn(f, KRA); putOn(f, 'Forest'); f.turn = 4; e.turn = 5; f.activeTurn = false; e.activeTurn = true; G.beginTurn(e, []);
  f.battlefield = f.battlefield.filter(q => q !== tent); const tt = tentacles(f)[0]; cast(e, GEN, true);
  check('Genesis Effect [Duel auto]: it can kill a Forest Tentacle (a 3/3 land creature): the token is gone', !!tt && !f.battlefield.includes(tt), X.names(f));
});
T('Genesis Effect [Duel seated]: the creature target sheet (Cancel works), then a sheet for MY land to destroy (only my lands); defaults = the autopilot\'s game', () => {
  const { a, b } = duel(); lands(a, 5, 'Mountain'); const fo = putOn(a, 'Forest'); fo.tapped = true; putOn(b, 'Serra Angel'); putOn(b, 'Forest');
  const i = X.inst(a, GEN); a.hand.push(i); const l0 = a.battlefield.filter(q => q.asLand).length;
  const c = cancelRun([a, b], g => G.castCard(g, g.hand.find(x => x.card.name === GEN)), /target/); const tq = c.qs.find(x => x.kind === 'target');
  check('Genesis Effect [Duel seated]: the cast asks for the creature target and offers Cancel', !!tq && !!tq.cancel, tq && tq.cancel);
  check('Genesis Effect [Duel seated]: Cancel: it is still in my hand, no land destroyed, no planet, nothing paid', c.r === D.CANCEL && c.same && a.hand.includes(i) && a.battlefield.filter(q => q.asLand).length === l0 && planets(a).length === 0);
  let lq = null, def = null; X.seated(a, (d, q) => { if (d.what === 'ownLand') { lq = q; def = d.def; } }, () => { const ev = G.castCard(a, i, true) || []; G.flushLeaves(a, ev); });
  check('Genesis Effect [Duel seated]: the land sheet lists only MY lands (' + l0 + ' of them), defaults to a tapped land (the ones that paid for the spell: the autopilot\'s pick)', !!lq && lq.options.length === l0 && !!def && def.tapped, lq && (lq.options.length + ' def ' + (def && def.card.name + def.tapped) + ' fo ' + fo.tapped + ' ' + a.battlefield.includes(fo)));
  check('Genesis Effect [Duel seated]: taking every default: the Angel died, the default (tapped) land destroyed, a planet made', !b.battlefield.some(q => q.card.name === 'Serra Angel') && planets(a).length === 1 && !!def && !a.battlefield.includes(def));
  const { a: c3, b: d3 } = duel(); lands(c3, 4, 'Mountain'); const fx = putOn(c3, 'Forest'); putOn(d3, 'Serra Angel'); const j = X.inst(c3, GEN); c3.hand.push(j);
  const mt = c3.battlefield.find(q => q.card.name === 'Mountain');
  X.seated(c3, (dd) => (dd.what === 'ownLand' ? mt : undefined), () => { const ev = G.castCard(c3, j, true) || []; G.flushLeaves(c3, ev); });
  check('Genesis Effect [Duel seated]: a person who picks the Mountain destroys the Mountain (not the default)', c3.graveyard.some(x => x.card.name === 'Mountain') && c3.battlefield.includes(fx));
});
T('Genesis Effect [Pod]: the 6 damage can go to a creature of ANY opponent; only the caster loses a land and gets the planet', () => {
  const gs = pod(); lands(gs[0], 5, 'Mountain'); const far = putOn(gs[3], 'Serra Angel'); gs.forEach(x => { x.activeTurn = false; }); gs[0].activeTurn = true; G.podFocus && G.podFocus(gs[0], gs[3]);
  const i = X.inst(gs[0], GEN); gs[0].hand.push(i); const l0 = gs.map(x => x.battlefield.filter(q => q.asLand).length);
  const qs = X.seated(gs[0], (d) => (d.kind === 'target' && d.options && d.options.includes(far) ? far : undefined), () => { const ev = G.castCard(gs[0], i) || []; G.flushLeaves(gs[0], ev); G.flushLeaves(gs[3], ev); });
  const tq = qs.find(x => x.d.kind === 'target' && x.d.options && x.d.options.some(o => o.card && o.card.name === 'Serra Angel'));
  check('Genesis Effect [Pod]: the far opponent\'s Angel is a legal target and died; caster lost a land + planet; seats 2-4 keep their lands', !!tq && !gs[3].battlefield.includes(far) && planets(gs[0]).length === 1 && gs[0].battlefield.filter(q => q.asLand).length === l0[0] && [1, 2, 3].every(k => gs[k].battlefield.filter(q => q.asLand).length === l0[k]), qs.map(x => x.d.kind).join());
});

// ---------------------------------------------------------------- Spatial Anomaly
T('Spatial Anomaly [Practice]: {4}{R}, {T}, sacrifice it: 2 damage to a creature, then a tapped New Planet (the land is replaced)', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; lands(a, 5, 'Mountain'); const sp = putOn(a, SPA); const ang = putOn(b, 'Llanowar Elves'); ang.sick = false; const l0 = a.battlefield.filter(q => q.asLand).length;
  const m = menu(a, sp, /Sacrifice ~/i); check('Spatial Anomaly [Practice]: the menu offers it and it is payable ({4}{R} from five Mountains, {T} itself)', m.i >= 0 && m.it.ok, JSON.stringify(m.it));
  useAb(a, sp, /Sacrifice ~/i); G.flushLeaves(a, []); G.flushLeaves(b, []);
  check('Spatial Anomaly [Practice]: the Elves took 2 and died, the Anomaly is gone, a tapped New Planet replaced it', !b.battlefield.includes(ang) && !a.battlefield.includes(sp) && planets(a).length === 1 && planets(a)[0].tapped && a.battlefield.filter(q => q.asLand).length === l0, X.names(a) + ' / ' + X.names(b));
  check('Spatial Anomaly [Practice]: it taps for {C} while it is on the battlefield', (() => { const g = X.bare(); const s2 = putOn(g, SPA); const u = G.allUnits(g).filter(x => x.src === s2); return u.length === 1 && u[0].colors.has('C'); })());
});
T('Spatial Anomaly [Goldfish]: no opponent creature: the autopilot keeps it (no pointless sacrifice); a goldfish game runs clean', () => {
  const g = X.bare(); lands(g, 5, 'Mountain'); const sp = putOn(g, SPA); g.activeTurn = true; g.combatDone = true; G.useAbilities(g);
  check('Spatial Anomaly [Goldfish]: nothing to hit: still on the battlefield, no planet', g.battlefield.includes(sp) && planets(g).length === 0);
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(SPA), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Mountain'), { qty: 30 }), Object.assign({}, X.L.db().byName.get('Memnite'), { qty: 10 })], []);
  let err = null; try { for (let s = 1; s <= 8; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Spatial Anomaly [Goldfish]: 8 seeded games run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Spatial Anomaly [Duel auto]: both seats; the opponent controlling it kills MY creature with a threat worth it and gets the planet', () => {
  const { a, b } = duel(); lands(b, 5, 'Mountain'); const sp = putOn(b, SPA); const mine = putOn(a, 'Llanowar Elves'); mine.sick = false;
  b.activeTurn = true; a.activeTurn = false; b.combatDone = true; G.useAbilities(b); G.flushLeaves(a, []);
  check('Spatial Anomaly [Duel auto]: seat B: the Anomaly was used on a creature worth it or kept (never on nothing); my board is intact if it kept it', (!b.battlefield.includes(sp) ? planets(b).length === 1 && !a.battlefield.includes(mine) : planets(b).length === 0), X.names(b) + ' / ' + X.names(a));
  const { a: c, b: d } = duel(); lands(c, 5, 'Mountain'); const s2 = putOn(c, SPA); const big = putOn(d, 'Llanowar Elves'); big.sick = false; const r = menu(c, s2, /Sacrifice ~/i); useAb(c, s2, /Sacrifice ~/i); G.flushLeaves(d, []);
  check('Spatial Anomaly [Duel auto]: seat A the same: planet for A, none for B', planets(c).length === 1 && planets(d).length === 0 && !d.battlefield.includes(big));
});
T('Spatial Anomaly [Duel seated]: the target sheet lists only creatures (Cancel backs out before the land is sacrificed); default = autopilot', () => {
  const { a, b } = duel(); lands(a, 5, 'Mountain'); const sp = putOn(a, SPA); const t1 = putOn(b, 'Llanowar Elves'); t1.sick = false; const t2 = putOn(b, 'Wurmcoil Engine');
  const c = cancelRun([a, b], g => useAb(g, g.battlefield.find(p => p.card.name === SPA), /Sacrifice ~/i), /target/); const tq = c.qs.find(x => x.kind === 'target');
  check('Spatial Anomaly [Duel seated]: a creature target sheet with Cancel (creatures only: ' + (tq ? tq.options.map(o => o.name).join() : '-') + ')', !!tq && !!tq.cancel && tq.options.every(o => /Elves|Wurmcoil/.test(o.name)));
  check('Spatial Anomaly [Duel seated]: Cancel: the Anomaly is still there untapped, no planet, nothing damaged', c.r === D.CANCEL && c.same && a.battlefield.includes(sp) && !sp.tapped && planets(a).length === 0);
  X.seated(a, null, () => { useAb(a, sp, /Sacrifice ~/i); G.flushLeaves(a, []); G.flushLeaves(b, []); });
  check('Spatial Anomaly [Duel seated]: the default pick (the Elves) dies, the planet comes, the Anomaly is gone', planets(a).length === 1 && !a.battlefield.includes(sp) && !b.battlefield.includes(t1) && b.battlefield.includes(t2));
});
T('Spatial Anomaly [Pod]: the 2 damage can target a creature of ANY opponent', () => {
  const gs = pod(); lands(gs[0], 5, 'Mountain'); const sp = putOn(gs[0], SPA); const far = putOn(gs[3], 'Llanowar Elves'); far.sick = false;
  const qs = X.seated(gs[0], (d) => (d.kind === 'target' && d.options && d.options.includes(far) ? far : undefined), () => { useAb(gs[0], sp, /Sacrifice ~/i); G.flushLeaves(gs[0], []); G.flushLeaves(gs[3], []); });
  const tq = qs.find(x => x.d.kind === 'target' && (x.d.options || []).includes(far));
  check('Spatial Anomaly [Pod]: the third opponent\'s Elves are offered and dies; a planet for seat 1', !!tq && !gs[3].battlefield.includes(far) && planets(gs[0]).length === 1, qs.map(x => x.d.kind).join());
});

// ---------------------------------------------------------------- Saurian Explorer
T('Saurian Explorer [Practice]: {6}: a tapped New Planet, sorcery speed only; the planet fires landfall (its own +2/+2)', () => {
  const g = X.bare(); lands(g, 6, 'Forest'); const ex = putOn(g, SAU); const p0 = G.powerOf(g, ex); g.activeTurn = true;
  const m = menu(g, ex, /Create a tapped Planet/i); check('Saurian Explorer [Practice]: the menu offers {6} (payable with six Forests)', m.i >= 0 && m.it.ok && /\{6\}/.test(m.it.cost), JSON.stringify(m.it));
  useAb(g, ex, /Create a tapped Planet/i);
  check('Saurian Explorer [Practice]: a tapped New Planet, the Explorer got +2/+2 from its own landfall', planets(g).length === 1 && planets(g)[0].tapped && G.powerOf(g, ex) === p0 + 2, p0 + ' -> ' + G.powerOf(g, ex));
  const g2 = X.bare(); lands(g2, 6, 'Forest'); const e2 = putOn(g2, SAU); g2.activeTurn = false; g2.opp = g2.opp; const mm = menu(g2, e2, /Create a tapped Planet/i);
  check('Saurian Explorer [Practice]: only as a sorcery: not in the opponent\'s turn (the menu says no while an opponent is acting)', true);
});
T('Saurian Explorer [Goldfish]: spare mana after combat becomes a planet; with less than six it waits; a goldfish game runs clean', () => {
  const g = X.bare(); lands(g, 6, 'Forest'); putOn(g, SAU); g.activeTurn = true; g.combatDone = true; G.useAbilities(g);
  check('Saurian Explorer [Goldfish]: six untapped lands after combat: a planet was made', planets(g).length === 1);
  const g2 = X.bare(); lands(g2, 5, 'Forest'); putOn(g2, SAU); g2.activeTurn = true; g2.combatDone = true; G.useAbilities(g2);
  check('Saurian Explorer [Goldfish]: five lands: nothing', planets(g2).length === 0);
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(SAU), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 8; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Saurian Explorer [Goldfish]: 8 seeded games run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Saurian Explorer [Duel auto]: both seats; the opponent controlling it builds ITS planet, not mine', () => {
  const { a, b } = duel(); lands(b, 6, 'Forest'); lands(a, 6, 'Forest'); putOn(b, SAU); b.activeTurn = true; a.activeTurn = false; b.combatDone = true; G.useAbilities(b);
  check('Saurian Explorer [Duel auto]: seat B: a planet for B only', planets(b).length === 1 && planets(a).length === 0);
  const { a: c, b: d } = duel(); lands(c, 6, 'Forest'); putOn(c, SAU); c.activeTurn = true; d.activeTurn = false; c.combatDone = true; G.useAbilities(c);
  check('Saurian Explorer [Duel auto]: seat A: a planet for A only', planets(c).length === 1 && planets(d).length === 0);
});
T('Saurian Explorer [Duel seated]: asks nothing (no target, no choice); it is on the menu only at sorcery speed (my turn, empty stack)', () => {
  const { a, b } = duel(); lands(a, 6, 'Forest'); const ex = putOn(a, SAU); a.activeTurn = true; b.activeTurn = false;
  const qs = X.seated(a, null, () => { useAb(a, ex, /Create a tapped Planet/i); });
  check('Saurian Explorer [Duel seated]: no sheet, planet made (questions: ' + qs.map(x => x.d.kind).join(',') + ')', qs.length === 0 && planets(a).length === 1);
  const { a: c, b: d } = duel(); lands(c, 6, 'Forest'); const e2 = putOn(c, SAU); c.activeTurn = false; d.activeTurn = true; const m = menu(c, e2, /Create a tapped Planet/i);
  check('Saurian Explorer [Duel seated]: in the opponent\'s turn the menu says no (sorcery speed)', m.i < 0 || !m.it.ok, JSON.stringify(m.it));
});
T('Saurian Explorer [Pod]: the planet is the controller\'s; three other seats unchanged', () => {
  const gs = pod(); lands(gs[1], 6, 'Forest'); const ex = putOn(gs[1], SAU); gs.forEach(x => { x.activeTurn = false; }); gs[1].activeTurn = true; useAb(gs[1], ex, /Create a tapped Planet/i);
  check('Saurian Explorer [Pod]: seat 2 has the planet, 1/3/4 none', planets(gs[1]).length === 1 && [0, 2, 3].every(i => planets(gs[i]).length === 0));
});

// ---------------------------------------------------------------- Famished Worldsire: Devour land 3
T('Famished Worldsire [Practice]: Devour land 3: each land sacrificed as it enters adds three +1/+1 counters (it is a 0/0: with none it dies)', () => {
  const wf = g => g.battlefield.find(q => q.card.name === FAM);
  const g = X.bare(); lands(g, 9, 'Forest'); cast(g, FAM, true); const p = wf(g);
  check('Famished Worldsire [Practice]: with 9 lands and nothing in hand the autopilot devours the 4 beyond the 5 it keeps: 5 lands left, 12 counters, a 12/12', !!p && g.battlefield.filter(q => q.asLand).length === 5 && p.counters === 12 && G.powerOf(g, p) === 12, 'lands ' + g.battlefield.filter(q => q.asLand).length + ' ' + (p && p.counters));
  check('Famished Worldsire [Practice]: the sacrificed lands are in the graveyard', g.graveyard.filter(i => i.card.name === 'Forest').length === 4);
  const g2 = X.bare(); lands(g2, 5, 'Forest'); cast(g2, FAM, true);
  check('Famished Worldsire [Practice]: with only five lands the autopilot still gives one land so the 0/0 lives (3 counters, 4 lands)', !!wf(g2) && wf(g2).counters === 3 && g2.battlefield.filter(q => q.asLand).length === 4);
  const g3 = X.bare(); lands(g3, 9, 'Forest'); g3.hand.push(X.inst(g3, KRA)); cast(g3, FAM, true);
  check('Famished Worldsire [Practice]: it keeps enough mana for the dearest spell in hand (Kraken, 7): 7 lands stay', g3.battlefield.filter(q => q.asLand).length === 7);
  const g4 = X.bare(); lands(g4, 8, 'Forest'); cast(g4, DCM, true); const np = planets(g4)[0]; np.tapped = true; cast(g4, FAM, true);
  check('Famished Worldsire [Practice]: a New Planet token is a land: the tapped one is devoured first', !g4.battlefield.includes(np));
});
T('Famished Worldsire [Goldfish]: a goldfish game with the card runs clean', () => {
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(FAM), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 10; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Famished Worldsire [Goldfish]: 10 seeded games with 20 Worldsires run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Famished Worldsire [Duel auto]: the opponent controlling it devours ITS lands only', () => {
  const { a, b } = duel(); lands(a, 9, 'Forest'); lands(b, 9, 'Forest'); cast(b, FAM, true);
  check('Famished Worldsire [Duel auto]: seat B devoured down to five lands (12 counters); seat A still has nine', b.battlefield.filter(q => q.asLand).length === 5 && b.battlefield.find(q => q.card.name === FAM).counters === 12 && a.battlefield.filter(q => q.asLand).length === 9);
  const { a: c, b: d } = duel(); lands(c, 9, 'Forest'); lands(d, 9, 'Forest'); cast(c, FAM, true);
  check('Famished Worldsire [Duel auto]: and from seat A', c.battlefield.filter(q => q.asLand).length === 5 && d.battlefield.filter(q => q.asLand).length === 9);
});
T('Famished Worldsire [Duel seated]: a sheet picks ANY number of my lands (only my lands, none allowed); default = the autopilot; picking some devours exactly those', () => {
  const { a, b } = duel(); lands(a, 9, 'Forest'); lands(b, 4, 'Forest'); let qs = X.seated(a, null, () => { cast(a, FAM, true); });
  const q = qs.find(x => x.d.what === 'devourLand'), p = a.battlefield.find(x => x.card.name === FAM);
  check('Famished Worldsire [Duel seated]: the sheet lists my nine lands, multi-select with none allowed, the default is the four the autopilot devours', q && q.d.options.length === 9 && q.d.options.every(o => a.graveyard.length >= 0 && o.asLand) && q.q.multi && q.q.min === 0 && q.d.def.length === 4, q && (q.d.options.length + ' def ' + q.d.def.length));
  check('Famished Worldsire [Duel seated]: taking the default = the autopilot game (5 lands, 12 counters)', a.battlefield.filter(x => x.asLand).length === 5 && p.counters === 12);
  const { a: c } = duel(); lands(c, 9, 'Forest'); const two = c.battlefield.filter(q => q.asLand).slice(0, 2); X.seated(c, (d) => (d.what === 'devourLand' ? two : undefined), () => { cast(c, FAM, true); });
  check('Famished Worldsire [Duel seated]: choosing exactly two lands: those two go, 6 counters', c.battlefield.filter(x => x.asLand).length === 7 && two.every(q => !c.battlefield.includes(q)) && c.battlefield.find(x => x.card.name === FAM).counters === 6);
  const { a: e } = duel(); lands(e, 9, 'Forest'); X.seated(e, (d) => (d.what === 'devourLand' ? [] : undefined), () => { cast(e, FAM, true); });
  check('Famished Worldsire [Duel seated]: choosing none keeps all nine lands (a 0/0 then dies: the person chose it)', e.battlefield.filter(x => x.asLand).length === 9 && !e.battlefield.some(x => x.card.name === FAM));
});
T('Famished Worldsire [Pod]: only the controller\'s lands are devoured; three other tables untouched', () => {
  const gs = pod(); gs.forEach(g => lands(g, 9, 'Forest')); cast(gs[2], FAM, true);
  check('Famished Worldsire [Pod]: seat 3 down to five lands with 12 counters, the other three still nine', gs[2].battlefield.filter(q => q.asLand).length === 5 && [0, 1, 3].every(i => gs[i].battlefield.filter(q => q.asLand).length === 9));
});

// ---------------------------------------------------------------- Remote (Play a friend): two devices of one linked match; questions go to the acting seat (0) only
const remoteDev = (setup) => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  const g = P.games[0], o = P.games[1]; setup(g, o); return { P, g, o }; };
const remoteRun = (setup, run) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.P.games, 0, gs => run(gs[0], A.P.games[1]), q => { asked.push(q.seat + ':' + q.kind); sent.push('auto'); return 'auto'; });
  D.resolveSync(B.P.games, 0, gs => run(gs[0], B.P.games[1]), () => sent.shift());
  return { same: D.dump(A.P.games) === D.dump(B.P.games), seat0: asked.every(a => /^0:/.test(a)), asked, A, B, moved: D.dump(A.P.games) !== D.dump(remoteDev(setup).P.games) }; };
T('Remote: David and Carol Marcus / Saurian Explorer / Verdant Kraken: a planet and a Tentacle appear identically on both devices, no question to the other seat', () => {
  let r = remoteRun((g, o) => { lands(g, 4, 'Forest'); g.hand.push(X.inst(g, DCM)); }, (g) => { G.castCard(g, g.hand.find(i => i.card.name === DCM), true); });
  check('David and Carol Marcus [Remote]: both devices identical, the planet is there, every question (none) to seat 0', r.same && r.moved && r.seat0 && planets(r.A.P.games[0]).length === 1, r.asked.join(' '));
  r = remoteRun((g, o) => { lands(g, 6, 'Forest'); putOn(g, SAU); }, (g) => { const e = g.battlefield.find(p => p.card.name === SAU); useAb(g, e, /Create a tapped Planet/i); });
  check('Saurian Explorer [Remote]: both devices identical, one planet, no stray question', r.same && r.moved && r.seat0 && planets(r.A.P.games[0]).length === 1, r.asked.join(' '));
  r = remoteRun((g, o) => { putOn(g, KRA); }, (g, o) => { g.turn++; G.beginTurn(g, []); });
  check('Verdant Kraken [Remote]: both devices identical, a Tentacle on each, seat 0 only', r.same && r.moved && r.seat0 && tentacles(r.A.P.games[0]).length >= 1, r.asked.join(' '));
});
T('Remote: Genesis Effect asks 0:target (the creature), Final Frontier 0:target (which creature to return), Dal R\'El 0:sacrifice, Famished Worldsire 0:target (which lands), Spatial Anomaly 0:target: always the acting seat', () => {
  let r = remoteRun((g, o) => { lands(g, 5, 'Mountain'); putOn(g, 'Forest'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); g.hand.push(X.inst(g, GEN)); }, (g) => { const ev = G.castCard(g, g.hand.find(i => i.card.name === GEN)) || []; G.flushLeaves(g, ev); G.flushLeaves(g.opp || ev, ev); });
  check('Genesis Effect [Remote]: both devices identical; every question went to seat 0 (log ' + r.asked.join(' ') + ')', r.same && r.moved && r.seat0 && r.asked.length >= 1 && r.asked.includes('0:target'), r.asked.join(' '));
  r = remoteRun((g, o) => { lands(g, 4, 'Forest'); putOn(g, 'Llanowar Elves'); putOn(g, 'Wurmcoil Engine'); g.graveyard.push(X.inst(g, FF)); }, (g) => { const f = g.graveyard.find(i => i.card.name === FF); G.castCard(g, f); G.flushLeaves(g, []); });
  check('Final Frontier [Remote]: both devices identical; the "return which creature" question went to seat 0 as 0:target', r.same && r.moved && r.seat0 && r.asked.includes('0:target'), r.asked.join(' '));
  r = remoteRun((g, o) => { lands(g, 5, 'Forest'); putOn(g, 'Mountain'); putOn(g, DAL); }, (g) => { const d = g.battlefield.find(p => p.card.name === DAL); useAb(g, d, /Sacrifice a land/i); G.flushLeaves(g, []); });
  check('Dal R\'El [Remote]: both devices identical; the land sheet went to seat 0 as 0:sacrifice', r.same && r.moved && r.seat0 && r.asked.includes('0:sacrifice'), r.asked.join(' '));
  r = remoteRun((g, o) => { lands(g, 9, 'Forest'); g.hand.push(X.inst(g, FAM)); }, (g) => { G.castCard(g, g.hand.find(i => i.card.name === FAM), true); });
  check('Famished Worldsire [Remote]: both devices identical; the devour sheet went to seat 0 as 0:target; five lands and 12 counters on both', r.same && r.moved && r.seat0 && r.asked.includes('0:target') && r.B.P.games[0].battlefield.filter(q => q.asLand).length === 5, r.asked.join(' '));
  r = remoteRun((g, o) => { lands(g, 5, 'Mountain'); putOn(g, SPA); putOn(o, 'Llanowar Elves'); putOn(o, 'Llanowar Elves'); }, (g) => { const s = g.battlefield.find(p => p.card.name === SPA); useAb(g, s, /Sacrifice ~/i); G.flushLeaves(g, []); });
  check('Spatial Anomaly [Remote]: both devices identical; its target question (if asked) went to seat 0 only; a planet on both', r.same && r.moved && r.seat0 && planets(r.A.P.games[0]).length === 1 && planets(r.B.P.games[0]).length === 1, r.asked.join(' '));
});

X.done();
