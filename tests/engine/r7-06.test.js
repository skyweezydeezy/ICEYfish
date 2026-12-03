// R7-06: copy and phasing part 2. Crystalline Resonance copies a land (taps for its mana) or a planeswalker (no loyalty counters: it goes to the graveyard) and a PHASED-OUT Resonance is itself again
// when its controller's turn begins; an Aura/Equipment controlled by ANOTHER player phases out WITH its host (and in with it, to the player who controls it); Slip Out the Back's sheet offers every
// creature, any player's (the counter lands on it and it phases out until ITS controller's turn); The Deck of Many Things row 20: when that creature dies, its owner loses the game.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto (both seats) | Duel seated | Pod | Remote. Run: node tests/run.js r7-06
const X = require('./ct51-lib.js')(['Crystalline Resonance', 'Slip Out the Back', 'The Deck of Many Things', 'Teferi, Master of Time', 'Talon Gates of Madara', 'Oubliette', 'Bonesplitter', 'Sol Ring',
  'Cast Out', 'Hieroglyphic Illumination', 'Memnite', 'Wurmcoil Engine', 'Serra Angel', 'Llanowar Elves', 'Forest', 'Island', 'Plains', 'Mountain', 'Swamp']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const on = (g, n) => g.battlefield.some(p => p.card.name === n);
const ph = (g, n) => (g.phased || []).some(p => p.card.name === n);
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const pick = n => (d, q) => d.kind === 'target' ? (d.options || []).find(o => o.card && o.card.name === n) : undefined;
const mana = (g, k) => { for (let j = 0; j < k; j++) putOn(g, ['Island', 'Plains', 'Forest', 'Mountain', 'Swamp'][j % 5]); };
const settle = g => { try { G.settle(g, []); } catch (e) { /* none */ } };
const cycleMenu = (g, perm, re) => { const m = G.abilityMenu(g, perm); const i = m.findIndex(x => re.test(x.label)); return i < 0 || m[i].ok === false ? null : G.useAbility(g, perm, i); };
const cycleOne = (g, n) => { const i = inst(g, n); g.hand.push(i); const ev = cycleMenu(g, i, /^Cycling/); settle(g); return !!ev; };
const attTo = (g, host, n) => { const e = putOn(g, n); e.attachedTo = host.iid; return e; };
const loyal = (g, t, re) => G.loyaltyState(g, t).list.findIndex(x => re.test(x.label));
const isRes = p => p.card.a.triggers.some(t => t.fx.some(f => f.type === 'resonance'));
const roll = (g, v) => { g.rnd = () => v; };

// ---------------------------------------------------------------- Crystalline Resonance: a land
const SCENES = {
  practice: () => { const g = X.bare(3); mana(g, 6); return { g, foes: [], name: 'practice' }; },
  duelA: () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); return { g: s.a, foes: [s.b], name: 'duel A' }; },
  duelB: () => { const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; mana(s.b, 6); return { g: s.b, foes: [s.a], name: 'duel B (the opponent controlling it)' }; },
  pod: () => { const gs = pod(); mana(gs[0], 6); return { g: gs[0], foes: gs.slice(1), name: 'pod' }; },
};
for (const k of Object.keys(SCENES)) T('Crystalline Resonance copies a land (' + k + '): it is a land that taps for the land\'s mana, itself again next turn', () => {
  const { g, foes, name } = SCENES[k](); const r = putOn(g, 'Crystalline Resonance'); const sol = putOn(g, 'Forest'); const before = { asLand: r.asLand, produce: r.produce };
  const hist = []; X.seated(g, (d) => { if (d.kind === 'target' && d.what === 'copy') { hist.push(d.options.map(o => o.card.name)); return d.options.find(o => o === sol); } }, () => { cycleOne(g, 'Cast Out'); });
  check(name + ': the Forest is offered and chosen', hist.length === 1 && hist[0].includes('Forest') && !hist[0].includes('Crystalline Resonance'), JSON.stringify(hist));
  check(name + ': it is a Forest now: a land with the Forest\'s mana, keeping its own ability', r.card.name === 'Forest' && r.asLand === true && !!r.produce && r.produce.colors.has('G') && isRes(r) && r.origCard.name === 'Crystalline Resonance', r.card.name + ' asLand ' + r.asLand);
  G.beginTurn(g);
  check(name + ': at its controller\'s turn it is Crystalline Resonance again: not a land, no mana ability, ability intact', r.card.name === 'Crystalline Resonance' && !r.asLand && r.produce === before.produce && !r.origCard && isRes(r), r.card.name);
});
// ---------------------------------------------------------------- a planeswalker (no loyalty counters: dies)
T('Crystalline Resonance copies a planeswalker (Duel seated, Pod seated, Duel auto B): it has no loyalty counters, so it goes to its owner\'s graveyard as the real Crystalline Resonance', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); const r = putOn(s.a, 'Crystalline Resonance'); const t = putOn(s.b, 'Teferi, Master of Time'); t.loyalty = 5; let opts = null;
  X.seated(s.a, (d) => { if (d.kind === 'target' && d.what === 'copy') { opts = d.options.map(o => o.card.name); return d.options.find(o => o === t); } }, () => { cycleOne(s.a, 'Cast Out'); });
  check('seated: the planeswalker is offered; copying it puts Resonance in the graveyard (real card)', opts && opts.includes('Teferi, Master of Time') && !s.a.battlefield.includes(r) && X.inGy(s.a, 'Crystalline Resonance') && !X.inGy(s.a, 'Teferi, Master of Time'), (opts || []).join() + ' / ' + X.names(s.a) + ' / yard ' + s.a.graveyard.map(i => i.card.name));
  check('their Teferi is untouched', t.loyalty === 5 && s.b.battlefield.includes(t));
  const gs = pod(); mana(gs[0], 6); const r2 = putOn(gs[0], 'Crystalline Resonance'); const t3 = putOn(gs[3], 'Teferi, Master of Time'); t3.loyalty = 4; let o3 = null;
  X.seated(gs[0], (d) => { if (d.kind === 'target' && d.what === 'copy') { o3 = d.options.map(o => o.card.name); return d.options.find(o => o === t3); } }, () => { cycleOne(gs[0], 'Cast Out'); });
  check('Pod seated: the FARTHEST seat\'s planeswalker is offered; Resonance is gone to the graveyard', o3 && o3.includes('Teferi, Master of Time') && !gs[0].battlefield.includes(r2) && X.inGy(gs[0], 'Crystalline Resonance') && t3.loyalty === 4, (o3 || []).join());
  const b = duel(); b.b.activeTurn = true; b.a.activeTurn = false; mana(b.b, 6); const r4 = putOn(b.b, 'Crystalline Resonance'); const t4 = putOn(b.a, 'Teferi, Master of Time'); t4.loyalty = 5; putOn(b.a, 'Wurmcoil Engine'); cycleOne(b.b, 'Cast Out');
  check('Duel auto (seat B): the autopilot copies the Wurmcoil, never the planeswalker (it would die)', r4.card.name === 'Wurmcoil Engine' && b.b.battlefield.includes(r4), r4.card.name);
  const g = X.bare(3); mana(g, 6); const r5 = putOn(g, 'Crystalline Resonance'); putOn(g, 'Teferi, Master of Time').loyalty = 3; cycleOne(g, 'Cast Out');
  check('Practice/Goldfish autopilot: with only a planeswalker around it does not copy it', g.battlefield.includes(r5) && r5.card.name === 'Crystalline Resonance');
});
// ---------------------------------------------------------------- a phased-out Resonance reverts on time
T('A phased-out Crystalline Resonance is itself again when its controller\'s turn begins (it phases in as the real card, ability intact)', () => {
  for (const k of ['duelA', 'pod']) {
    const { g, foes, name } = SCENES[k](); const r = putOn(g, 'Crystalline Resonance'); const w = putOn(foes[foes.length - 1], 'Wurmcoil Engine'); cycleOne(g, 'Cast Out');
    check(name + ': copied the Wurmcoil first', r.card.name === 'Wurmcoil Engine');
    X.seated(g, (d) => d.kind === 'target' ? d.options.find(o => o === r) : undefined, () => { const i = inst(g, 'Slip Out the Back'); g.hand.push(i); G.castCard(g, i, true); }); check(name + ': phased out as the Wurmcoil copy', ph(g, 'Wurmcoil Engine') && !g.battlefield.includes(r));
    G.beginTurn(g);
    check(name + ': it phased in AND is Crystalline Resonance again (copy effect ended at the turn start)', g.battlefield.includes(r) && r.card.name === 'Crystalline Resonance' && !r.origCard && isRes(r) && !r.resonUntil, r.card.name);
  }
  // Teferi's Protection phases the copy out with everything
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); const r = putOn(s.a, 'Crystalline Resonance'); putOn(s.b, 'Wurmcoil Engine'); cycleOne(s.a, 'Cast Out');
  X.seated(s.a, (d) => d.kind === 'target' ? d.options.find(o => o === r) : undefined, () => { const i = inst(s.a, 'Slip Out the Back'); s.a.hand.push(i); G.castCard(s.a, i, true); }); G.beginTurn(s.b); check('the other player\'s turn does not undo it', ph(s.a, 'Wurmcoil Engine')); G.beginTurn(s.a);
  check('its own turn does', on(s.a, 'Crystalline Resonance') && !s.a.phased);
});
// ---------------------------------------------------------------- attachments controlled by another player
T('An Equipment another player controls phases out with its host (Teferi -3, Talon Gates, Slip Out), and phases in WITH it to ITS controller', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); const t = putOn(s.a, 'Teferi, Master of Time'); t.loyalty = 5;
  const w = putOn(s.b, 'Wurmcoil Engine', true); const bs = attTo(s.a, w, 'Bonesplitter');          // seat A's Bonesplitter on seat B's Wurmcoil
  G.useLoyalty(s.a, t, loyal(s.a, t, /−3/));
  check('Duel: Wurmcoil phased out of B; A\'s Bonesplitter went with it (out of A\'s battlefield too, still attached)', ph(s.b, 'Wurmcoil Engine') && ph(s.b, 'Bonesplitter') && !on(s.a, 'Bonesplitter') && bs.attachedTo === w.iid && !s.a.phased, X.names(s.a) + ' / ' + X.names(s.b));
  G.beginTurn(s.a); check('A\'s untap does not bring Bonesplitter back alone', !on(s.a, 'Bonesplitter') && ph(s.b, 'Bonesplitter'));
  G.beginTurn(s.b);
  check('B\'s untap: Wurmcoil is back and Bonesplitter is back on A\'s side, attached', on(s.b, 'Wurmcoil Engine') && on(s.a, 'Bonesplitter') && !on(s.b, 'Bonesplitter') && bs.attachedTo === w.iid && !s.b.phased, X.names(s.a) + ' / ' + X.names(s.b));
  // seated + Oubliette (link) + Talon Gates
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; lands(u.a, 6, 'Island'); const w2 = putOn(u.b, 'Wurmcoil Engine'); const bs2 = attTo(u.a, w2, 'Bonesplitter');
  X.seated(u.a, pick('Wurmcoil Engine'), () => { X.cast(u.a, 'Talon Gates of Madara', true); });
  check('Duel seated, Talon Gates: Wurmcoil chosen, A\'s Bonesplitter phased with it', ph(u.b, 'Wurmcoil Engine') && ph(u.b, 'Bonesplitter') && !on(u.a, 'Bonesplitter'), X.names(u.a) + ' / ' + X.names(u.b));
  const o = duel(); o.a.activeTurn = true; o.b.activeTurn = false; lands(o.a, 3, 'Swamp'); const w3 = putOn(o.b, 'Wurmcoil Engine'); const bs3 = attTo(o.a, w3, 'Bonesplitter'); X.cast(o.a, 'Oubliette', true); const ou = o.a.battlefield.find(p => p.card.name === 'Oubliette');
  check('Oubliette: both out, nothing in a graveyard', !on(o.b, 'Wurmcoil Engine') && !on(o.a, 'Bonesplitter') && !o.a.graveyard.length && !o.b.graveyard.length);
  G.leavePerm(o.a, ou, [], 'graveyard'); G.flushLeaves(o.a, []);
  const w4 = o.b.battlefield.find(p => p.card.name === 'Wurmcoil Engine');
  check('Oubliette left: Wurmcoil back (tapped) and A\'s Bonesplitter back on A\'s side, attached', !!w4 && w4.tapped && on(o.a, 'Bonesplitter') && bs3.attachedTo === w4.iid, X.names(o.a) + ' / ' + X.names(o.b));
  // pod: seat 3's equipment on seat 1's creature, seat 0 phases it
  const gs = pod(); lands(gs[0], 6, 'Island'); const t2 = putOn(gs[0], 'Teferi, Master of Time'); t2.loyalty = 5; const m = putOn(gs[1], 'Wurmcoil Engine'); const bs4 = attTo(gs[3], m, 'Bonesplitter');
  X.seated(gs[0], pick('Wurmcoil Engine'), () => { G.useLoyalty(gs[0], t2, loyal(gs[0], t2, /−3/)); });
  check('Pod: seat 3\'s Equipment on seat 1\'s Wurmcoil phases out with it', ph(gs[1], 'Wurmcoil Engine') && ph(gs[1], 'Bonesplitter') && !on(gs[3], 'Bonesplitter'), gs.map(X.names).join(' // '));
  G.beginTurn(gs[3]); check('seat 3\'s untap leaves it out', !on(gs[3], 'Bonesplitter')); G.beginTurn(gs[1]);
  check('seat 1\'s untap: Wurmcoil in seat 1, Bonesplitter in seat 3, attached', on(gs[1], 'Wurmcoil Engine') && on(gs[3], 'Bonesplitter') && bs4.attachedTo === m.iid, gs.map(X.names).join(' // '));
  // autopilot (seat B controlling Teferi's -3 through the engine's autopilot) and Practice
  const b = duel(); b.b.activeTurn = true; b.a.activeTurn = false; lands(b.b, 4, 'Island'); const tb = putOn(b.b, 'Teferi, Master of Time'); tb.loyalty = 5; const wa = putOn(b.a, 'Wurmcoil Engine'); attTo(b.b, wa, 'Bonesplitter');
  G.useLoyalty(b.b, tb, loyal(b.b, tb, /−3/));
  check('Duel auto (seat B controlling Teferi): their Wurmcoil and B\'s own Bonesplitter on it phase out together', ph(b.a, 'Wurmcoil Engine') && ph(b.a, 'Bonesplitter') && !on(b.b, 'Bonesplitter'), X.names(b.a) + ' / ' + X.names(b.b));
  const p = X.bare(3); lands(p, 6, 'Island'); putOn(p, 'Serra Angel'); X.cast(p, 'Talon Gates of Madara', true); check('Practice: Talon Gates with no opponent, no crash', true);
});
// ---------------------------------------------------------------- Slip Out the Back: any creature
T('Slip Out the Back: the sheet offers every creature of every player; the counter lands on it and it phases out until ITS controller\'s turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); putOn(s.a, 'Memnite'); const w = putOn(s.b, 'Wurmcoil Engine'); const bs = attTo(s.b, w, 'Bonesplitter'); let opts = null;
  X.seated(s.a, (d) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { X.cast(s.a, 'Slip Out the Back', true); });
  check('Duel seated: Memnite AND their Wurmcoil are offered', opts && opts.includes('Memnite') && opts.includes('Wurmcoil Engine'), opts && opts.join());
  check('their Wurmcoil got the +1/+1 counter and phased out with its Bonesplitter, in B\'s phased list', w.counters === 1 && ph(s.b, 'Wurmcoil Engine') && ph(s.b, 'Bonesplitter') && !ph(s.a, 'Wurmcoil Engine'), 'counters ' + w.counters + ' ' + X.names(s.b));
  G.beginTurn(s.a); check('my untap leaves it out', ph(s.b, 'Wurmcoil Engine')); G.beginTurn(s.b);
  check('their untap phases it in with the counter, Bonesplitter attached', on(s.b, 'Wurmcoil Engine') && w.counters === 1 && bs.attachedTo === w.iid);
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 3, 'Forest'); putOn(t.a, 'Memnite'); putOn(t.b, 'Wurmcoil Engine'); const A = t.a.battlefield.slice(), B = t.b.battlefield.slice(); X.cast(t.a, 'Slip Out the Back', true);
  const q = duel(); q.a.activeTurn = true; q.b.activeTurn = false; lands(q.a, 3, 'Forest'); putOn(q.a, 'Memnite'); putOn(q.b, 'Wurmcoil Engine'); X.seated(q.a, undefined, () => { X.cast(q.a, 'Slip Out the Back', true); });
  check('every default = the autopilot\'s game (their Wurmcoil is not the default: the engine\'s own pick)', D.dump([t.a, t.b]) === D.dump([q.a, q.b]));
  // Cancel path: a person who declines the target sheet does nothing bad
  const c = duel(); c.a.activeTurn = true; c.b.activeTurn = false; lands(c.a, 3, 'Forest'); putOn(c.a, 'Memnite'); let err = null; try { X.seated(c.a, (d) => d.kind === 'target' ? null : undefined, () => { X.cast(c.a, 'Slip Out the Back', true); }); } catch (e) { err = e; }
  check('declining the sheet: no error', !err, err && err.message);
  const b = duel(); b.b.activeTurn = true; b.a.activeTurn = false; lands(b.b, 3, 'Forest'); putOn(b.b, 'Serra Angel'); putOn(b.a, 'Wurmcoil Engine'); let e2 = null; try { X.cast(b.b, 'Slip Out the Back', true); } catch (e) { e2 = e; }
  check('Duel auto (seat B controlling it): resolves, a counter is on some creature', !e2 && [b.a, b.b].some(x => x.battlefield.concat(x.phased || []).some(p => p.counters > 0)), e2 && e2.message);
  const gs = pod(); lands(gs[2], 3, 'Forest'); putOn(gs[2], 'Memnite'); putOn(gs[0], 'Llanowar Elves'); putOn(gs[3], 'Wurmcoil Engine'); let o2 = null;
  X.seated(gs[2], (d) => { if (d.kind === 'target' && !o2) { o2 = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { X.cast(gs[2], 'Slip Out the Back', true); });
  check('Pod seated (seat 2): the elves of seat 0 and the Wurmcoil of seat 3 are offered; seat 3\'s Wurmcoil phased out of seat 3', o2 && ['Memnite', 'Llanowar Elves', 'Wurmcoil Engine'].every(n => o2.includes(n)) && ph(gs[3], 'Wurmcoil Engine') && !gs[2].phased, (o2 || []).join());
  G.beginTurn(gs[3]); check('seat 3\'s turn brings it back', on(gs[3], 'Wurmcoil Engine'));
  const pa = pod(); lands(pa[1], 3, 'Forest'); putOn(pa[1], 'Memnite'); putOn(pa[3], 'Wurmcoil Engine'); let e3 = null; try { X.cast(pa[1], 'Slip Out the Back', true); } catch (e) { e3 = e; }
  check('Pod autopilot: no error', !e3, e3 && e3.message);
  const g = X.bare(3); lands(g, 3, 'Forest'); const m = putOn(g, 'Memnite'); X.cast(g, 'Slip Out the Back', true);
  check('Practice: the only creature is mine, it gets the counter and phases out', m.counters === 1 && ph(g, 'Memnite'));
});
// ---------------------------------------------------------------- The Deck of Many Things, row 20
const run20 = (s, who) => { const p = putOn(who, 'The Deck of Many Things'); roll(who, 0.99); G.applyEffects(who, p.card.a.activated[0].fx, p, [], null); return p; };
T('The Deck of Many Things (20): when the creature it returned dies, ITS OWNER loses the game (Duel both seats, Pod, Practice); other ways of leaving do not', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.b.graveyard.push(inst(s.b, 'Wurmcoil Engine')); run20(s, s.a);
  const w = s.a.battlefield.find(p => p.card.name === 'Wurmcoil Engine'); check('their Wurmcoil is mine now, marked', !!w && w.deckDoom === s.b);
  G.leavePerm(s.a, w, [], 'hand'); check('bounced to hand: nobody loses', !(s.a.match && s.a.match.winner != null), 'winner ' + (s.a.match && s.a.match.winner));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; t.b.graveyard.push(inst(t.b, 'Wurmcoil Engine')); run20(t, t.a); const w2 = t.a.battlefield.find(p => p.card.name === 'Wurmcoil Engine');
  G.leavePerm(t.a, w2, [], null); G.flushLeaves(t.a, []);
  check('Duel: it died, its OWNER (B) loses: A wins',  t.a.match.winner === t.a.pid, JSON.stringify(t.a.match && { w: t.a.match.winner && t.a.match.winner.pid, r: t.a.match.reason }));
  const u = duel(); u.b.activeTurn = true; u.a.activeTurn = false; u.a.graveyard.push(inst(u.a, 'Wurmcoil Engine')); run20(u, u.b); const w3 = u.b.battlefield.find(p => p.card.name === 'Wurmcoil Engine'); G.leavePerm(u.b, w3, [], null); G.flushLeaves(u.b, []);
  check('Duel seat B controlling it: the owner (A) loses: B wins', u.b.match.winner === u.b.pid, JSON.stringify(u.b.match && { w: u.b.match.winner && u.b.match.winner.pid }));
  const own = duel(); own.a.activeTurn = true; own.b.activeTurn = false; own.a.graveyard.push(inst(own.a, 'Wurmcoil Engine')); run20(own, own.a); const w4 = own.a.battlefield.find(p => p.card.name === 'Wurmcoil Engine'); G.leavePerm(own.a, w4, [], null); G.flushLeaves(own.a, []);
  check('my own creature from my own yard: I lose when it dies', own.a.match.winner === own.b.pid);
  const gs = pod(); gs[3].graveyard.push(inst(gs[3], 'Wurmcoil Engine')); run20(null, gs[0]); const w5 = gs[0].battlefield.find(p => p.card.name === 'Wurmcoil Engine'); G.leavePerm(gs[0], w5, [], null); G.flushLeaves(gs[0], []);
  check('Pod: seat 3 (the owner) is eliminated, the others play on', gs[3].dead === true && !gs[0].dead && !gs[1].dead && !gs[2].dead, gs.map(x => x.dead).join());
  const g = X.bare(5); g.activeTurn = true; g.graveyard.push(inst(g, 'Wurmcoil Engine')); run20(null, g); const w6 = g.battlefield.find(p => p.card.name === 'Wurmcoil Engine'); let err = null; try { G.leavePerm(g, w6, [], null); G.flushLeaves(g, []); } catch (e) { err = e; }
  check('Practice (no opponent): no crash when it dies', !err, err && err.message);
});
// ---------------------------------------------------------------- Goldfish / matches / pods play to the end
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try {
    for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    const g = X.bare(3); lands(g, 6, 'Plains'); putOn(g, 'Memnite'); for (const n of ['Slip Out the Back', 'Crystalline Resonance', 'Oubliette', 'Talon Gates of Madara']) X.cast(g, n, true);
  } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pk = answer(q); give(q.seat, { sig: q.sig, pick: pk }); return pk; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  for (const [n, mk, run, ok, extra] of [
    ['Slip Out the Back (their creature)', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); putOn(s.a, 'Memnite'); const w = putOn(s.b, 'Wurmcoil Engine'); attTo(s.a, w, 'Bonesplitter'); return { gs: [s.a, s.b] }; },
      gs => { const i = inst(gs[0], 'Slip Out the Back'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, g => g.some(x => (x.phased || []).length > 0), 'target0'],
    ['Crystalline Resonance (a land)', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); putOn(s.a, 'Crystalline Resonance'); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; },
      gs => { cycleOne(gs[0], 'Cast Out'); }, g => g[0].battlefield.some(p => p.origCard && p.card.name !== 'Crystalline Resonance'), 'target0'],
    ['Talon Gates (foreign attachment)', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); attTo(s.a, w, 'Bonesplitter'); return { gs: [s.a, s.b] }; },
      gs => { const i = inst(gs[0], 'Talon Gates of Madara'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, g => ph(g[1], 'Bonesplitter') || ph(g[0], 'Bonesplitter')],
  ]) {
    try {
      const r = await remote(mk, run, q => q.options ? q.options.map((_, k) => k).slice(0, 1) : 'auto');
      const g = r.devs[0].gs;
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (extra === 'target0') check(n + ' Remote: the target question went to the caster\'s seat (0) only', r.log.includes('0:target') && !r.log.includes('1:target'), r.log.join(' '));
      check(n + ' Remote: the result is the same on both devices', ok(g) && ok(r.devs[1].gs), g.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // The Deck of Many Things row 20 asks nothing (the best creature is taken automatically): Remote n/a, but both devices must agree after the creature dies
  try {
    const r = await remote(() => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.b.graveyard.push(inst(s.b, 'Wurmcoil Engine')); roll(s.a, 0.99); putOn(s.a, 'The Deck of Many Things'); return { gs: [s.a, s.b] }; },
      gs => { const p = gs[0].battlefield.find(q => q.card.name === 'The Deck of Many Things'); G.applyEffects(gs[0], p.card.a.activated[0].fx, p, [], null); const w = gs[0].battlefield.find(q => q.card.name === 'Wurmcoil Engine'); G.leavePerm(gs[0], w, [], null); G.flushLeaves(gs[0], []); }, () => 'auto');
    check('Deck of Many Things Remote: no question asked, both devices end identical (the owner lost)', r.same && !r.hang && !r.log.length, r.log.join(' '));
  } catch (e) { check('Deck remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  X.done();
})();
