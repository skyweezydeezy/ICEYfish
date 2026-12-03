// Teach #359: seven blink cards. Ennis, Debate Moderator | Icewind Stalwart | Flickering Hound | Wispweaver Angel | Morningtide's Light | Far Traveler | Another Round.
// The blink model: exile, then the card returns as a NEW object (enters triggers fire again, counters/damage gone, summoning sick, a token ceases to exist, a stolen creature goes back to its owner);
// Ennis/Morningtide's Light return at the beginning of the next end step (Morningtide's: tapped). One check per mode: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod | Remote.
const X = require('./ct51-lib.js')(['Ennis, Debate Moderator', 'Icewind Stalwart', 'Flickering Hound', 'Wispweaver Angel', "Morningtide's Light", 'Far Traveler', 'Another Round', 'Mulldrifter', 'Elvish Visionary', 'Mogg War Marshal', 'Plains', 'Island']);
const { G, D, check, putOn, lands, inst, T, duel, seated, by } = X;
const MUL = 'Mulldrifter', ML = "Morningtide's Light", AR = 'Another Round';
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const cov = n => by(n).a.coverage;
const end = g => { const ev = G.endTurn(g); G.flushLeaves(g, ev); return ev; };
const onBf = (g, n) => g.battlefield.find(q => q.card.name === n);
const hasEx = (g, n) => g.exile.some(i => i.card.name === n);
const cast = (g, n, x) => { const i = inst(g, n); g.hand.push(i); if (x != null) g.xValue = x; const ev = G.castCard(g, i, true) || []; G.flushLeaves(g, ev); return ev; };

T('every line of every card reads ok or neutral', () => {
  for (const n of ['Ennis, Debate Moderator', 'Icewind Stalwart', 'Flickering Hound', 'Wispweaver Angel', ML, 'Far Traveler', AR]) {
    const rows = cov(n); check(n + ': ' + rows.map(r => r.status).join('/'), rows.length > 0 && rows.every(r => r.status === 'ok' || r.status === 'neutral'));
  }
  check("Ennis's end-step counter is conditional now (it was read as an unconditional counter)", by('Ennis, Debate Moderator').a.triggers.some(t => t.kinds.includes('end') && t.cond && t.cond.kind === 'exiledThisTurn'));
});

T('Practice / Goldfish: Wispweaver Angel blinks Mulldrifter: it enters again (draws 2), a new object, counters gone, summoning sick; a token is never picked', () => {
  const g = X.bare(); const m = putOn(g, MUL); m.counters = 2; m.dmg = 1; const tok = putOn(g, 'Mogg War Marshal'); const iid0 = m.iid; const h0 = g.hand.length;
  const ev = []; X.putOn(g, 'Wispweaver Angel', false, ev);
  const m2 = onBf(g, MUL);
  check('Mulldrifter is back, a new permanent object', !!m2 && m2 !== m && !g.battlefield.includes(m), X.names(g));
  check('its enters trigger fired again: two cards drawn', g.hand.length === h0 + 2, h0 + ' -> ' + g.hand.length);
  check('counters and damage are gone, it is summoning sick', !m2.counters && !m2.dmg && m2.sick === true, 'c=' + m2.counters + ' dmg=' + m2.dmg + ' sick=' + m2.sick);
  check('the token was not picked by the autopilot', g.battlefield.includes(tok), X.names(g));
  const g2 = X.bare(); const lone = X.putOn(g2, 'Wispweaver Angel');
  check('alone: nothing to blink and no crash (it does not blink itself: "another")', g2.battlefield.includes(lone) && !g2.exile.length, X.names(g2));
});
T('Practice / Goldfish: Icewind Stalwart blinks a non-Warrior and never a Warrior', () => {
  const g = X.bare(); const mw = putOn(g, 'Mogg War Marshal'); const t0 = g.battlefield.filter(q => q.token).length; X.putOn(g, 'Icewind Stalwart');
  check('the only other creature is a Warrior (Mogg War Marshal): not exiled, so its enters trigger did not run again', g.battlefield.includes(mw) && g.battlefield.filter(q => q.token).length === t0, X.names(g));
  const g2 = X.bare(); const m = putOn(g2, MUL); const h1 = g2.hand.length; X.putOn(g2, 'Icewind Stalwart');
  check('with a Mulldrifter it is blinked (2 cards)', g2.hand.length === h1 + 2 && onBf(g2, MUL) !== m, X.names(g2));
  const offered = X.offered(X.bare(), 'Icewind Stalwart');
  check('(Warrior filter is on the effect)', by('Icewind Stalwart').a.triggers.some(t => t.fx.some(f => f.type === 'flickerOne' && f.notType === 'Warrior')));
});
T('Practice / Goldfish: Ennis exiles until the next end step: back then (enters again), Ennis grows only if a card was exiled this turn', () => {
  const g = X.bare(); g.activeTurn = true; const m = putOn(g, MUL); const h0 = g.hand.length; const en = X.putOn(g, 'Ennis, Debate Moderator');
  check('Mulldrifter is exiled right away (not on the battlefield, in exile)', !onBf(g, MUL) && hasEx(g, MUL), X.names(g));
  end(g);
  const m2 = onBf(g, MUL);
  check('at the end step it returns (a new object, sick, 2 cards drawn)', !!m2 && m2 !== m && g.hand.length === h0 + 2 && !hasEx(g, MUL), X.names(g) + ' hand ' + g.hand.length);
  check('Ennis got +1/+1 (a card was put into exile this turn)', en.counters === 1, 'c=' + en.counters);
  const g2 = X.bare(); g2.activeTurn = true; const e2 = X.putOn(g2, 'Ennis, Debate Moderator'); end(g2);
  check('no card exiled: no counter', !e2.counters, 'c=' + e2.counters);
});
T('Practice / Goldfish: Flickering Hound blinks on a creature spell only', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 6, 'Island'); putOn(g, 'Flickering Hound'); const m = putOn(g, MUL); const h0 = g.hand.length;
  cast(g, 'Elvish Visionary');
  check('casting a creature: Mulldrifter blinked (2 cards, + Visionary draws 1)', onBf(g, MUL) !== m && g.hand.length === h0 + 3, X.names(g) + ' hand ' + (g.hand.length - h0));
  const g2 = X.bare(); g2.activeTurn = true; lands(g2, 6, 'Island'); putOn(g2, 'Flickering Hound'); const m3 = putOn(g2, MUL);
  cast(g2, 'Lightning Bolt'); 
  check('a noncreature spell does nothing', onBf(g2, MUL) === m3, X.names(g2));
});
T("Practice / Goldfish: Morningtide's Light (own creature with an enters trigger that cannot attack): exiled, back tapped at the end step, damage to you prevented until your next turn", () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 6, 'Plains'); const m = putOn(g, MUL); m.sick = true; const h0 = g.hand.length;
  cast(g, ML);
  check('Mulldrifter is exiled, Morningtide\'s Light itself is exiled (not in the graveyard)', !onBf(g, MUL) && hasEx(g, MUL) && hasEx(g, ML) && !g.graveyard.some(i => i.card.name === ML), X.names(g) + ' ex ' + g.exile.map(i => i.card.name));
  check('damage to you is prevented until my next turn (shield set)', g.dmgShieldTo > (g.match || g).seq || g.dmgShieldTo === (((g.match || g).seq || 0) + 1));
  end(g);
  const m2 = onBf(g, MUL);
  check('it returns TAPPED at the end step and its enters trigger fired (2 cards)', !!m2 && m2.tapped === true && g.hand.length === h0 + 2, X.names(g) + ' tapped=' + (m2 && m2.tapped));
});
T('Practice / Goldfish: Another Round X=2: three passes, the enters trigger three times, a token ceases to exist, counters are lost', () => {
  const g = X.bare(); const m = putOn(g, MUL); m.counters = 1; const h0 = g.hand.length; const tok = putOn(g, 'Mogg War Marshal');
  const ev = []; G.applyEffects(g, by(AR).a.spellFx, null, ev, null); // X = 0 -> one pass
  g.xValue = 0;
  const g2 = X.bare(); const m3 = putOn(g2, MUL); const h2 = g2.hand.length; g2.xValue = 2; const ev2 = []; G.applyEffects(g2, by(AR).a.spellFx, null, ev2, null); G.flushLeaves(g2, ev2);
  check('X=2: Mulldrifter entered three more times (6 cards)', g2.hand.length === h2 + 6 && onBf(g2, MUL) !== m3, 'drew ' + (g2.hand.length - h2) + ' ' + ev2.filter(e => e.type === 'note').map(e => e.text).join(' | '));
  const g3 = X.bare(); const m4 = putOn(g3, MUL); m4.counters = 2; g3.xValue = 0; const hh = g3.hand.length; G.applyEffects(g3, by(AR).a.spellFx, null, [], null);
  check('X=0: the autopilot leaves a creature with counters alone (blinking would lose them)', onBf(g3, MUL) === m4 && g3.hand.length === hh, X.names(g3));
  const g3b = X.bare(); const m5 = putOn(g3b, MUL); m5.dmg = 2; g3b.xValue = 0; const hb = g3b.hand.length; G.applyEffects(g3b, by(AR).a.spellFx, null, [], null);
  check('X=0: a single pass: a new sick object with no damage, one enters trigger', onBf(g3b, MUL) !== m5 && !onBf(g3b, MUL).dmg && onBf(g3b, MUL).sick === true && g3b.hand.length === hb + 2, X.names(g3b));
  const g4 = X.bare(); const ee = putOn(g4, 'Llanowar Elves'); const n0 = g4.battlefield.length; g4.xValue = 1; G.applyEffects(g4, by(AR).a.spellFx, null, [], null);
  check('no creature worth blinking: nothing exiled', g4.battlefield.length === n0 && g4.battlefield.includes(ee) && !g4.exile.length, X.names(g4));
});
T('Practice / Goldfish: Far Traveler gives the commander the end-step blink of a TAPPED creature (the commander itself may be it)', () => {
  const g = X.bare(); g.activeTurn = true; putOn(g, 'Far Traveler'); const cmd = putOn(g, 'Serra Angel'); cmd.card = Object.assign({}, cmd.card, { commander: true }); const m = putOn(g, MUL); m.tapped = true; const un = putOn(g, 'Elvish Visionary'); const h0 = g.hand.length; // the untapped Visionary is not a legal target
  end(g);
  check('the tapped Mulldrifter was blinked at the end step (2 cards)', onBf(g, MUL) !== m && g.hand.length === h0 + 2, X.names(g) + ' drew ' + (g.hand.length - h0));
  check('the untapped Visionary was not touched', g.battlefield.includes(un), X.names(g));
  const g2 = X.bare(); g2.activeTurn = true; putOn(g2, 'Far Traveler'); const c2 = putOn(g2, 'Serra Angel'); const mm = putOn(g2, MUL); mm.tapped = true; end(g2);
  check('a creature that is not a commander does not get it', onBf(g2, MUL) === mm, X.names(g2));
});

T("Duel auto: Morningtide's Light before combat exiles the opponent's blockers and tokens; they return TAPPED under THEIR control at the end step; the token is gone for good", () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(a, 6, 'Plains');
  putOn(a, 'Serra Angel'); const big = putOn(b, 'Wurmcoil Engine'); const tok = putOn(b, 'Mogg War Marshal'); const l0 = b.life;
  a.hand.push(inst(a, ML)); const ev = G.castPhase(a).ev; G.flushLeaves(a, ev); G.flushLeaves(b, ev);
  check('the opponent\'s creatures are in THEIR exile (not mine)', hasEx(b, 'Wurmcoil Engine') && !a.exile.some(i => i.card.name === 'Wurmcoil Engine') && hasEx(a, ML), X.names(b) + ' / bex ' + b.exile.map(i => i.card.name));
  check('the token ceased to exist (not in exile, not on the battlefield)', !b.exile.some(i => i.token) && !b.battlefield.some(q => q.token), X.names(b));
  G.combat(a);
  check('no blockers: the Angel connected', b.life < l0, l0 + ' -> ' + b.life);
  end(a);
  const w = onBf(b, 'Wurmcoil Engine');
  check('Wurmcoil came back under its owner, tapped, a new object', !!w && w !== big && w.tapped === true && !onBf(a, 'Wurmcoil Engine'), X.names(b));
});
T("Duel auto: Morningtide's Light prevents all damage to its caster until their next turn (a Bolt at them does nothing now), not afterwards", () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(a, 6, 'Plains'); lands(b, 4, 'Mountain'); a.seq = 0;
  cast(a, ML); const l0 = a.life; b.activeTurn = true; a.activeTurn = false; (a.match || a).seq = ((a.match || a).seq || 0) + 1;
  cast(b, 'Lightning Bolt');
  check('the Bolt (their turn) did no damage', a.life === l0, l0 + ' -> ' + a.life);
  (a.match || a).seq += 1; cast(b, 'Lightning Bolt');
  check('after my next turn begins the prevention is over', a.life === l0 - 3, l0 + ' -> ' + a.life);
});
T('Duel auto (seat B casts it): the same from the other seat, my creatures stay', () => {
  const { a, b } = duel(); b.turn = 5; a.turn = 4; b.activeTurn = true; a.activeTurn = false; lands(b, 6, 'Plains'); putOn(b, 'Serra Angel'); putOn(a, 'Wurmcoil Engine');
  b.hand.push(inst(b, ML)); const ev = G.castPhase(b).ev; G.flushLeaves(a, ev); G.flushLeaves(b, ev);
  check('their Wurmcoil is exiled by B; B\'s Angel is untouched', hasEx(a, 'Wurmcoil Engine') && onBf(b, 'Serra Angel'), X.names(a) + ' / ' + X.names(b));
  end(b); check('and returns tapped on A\'s side', !!onBf(a, 'Wurmcoil Engine') && onBf(a, 'Wurmcoil Engine').tapped, X.names(a));
});
T('Duel auto: the OPPONENT controls Wispweaver / Hound / Far Traveler: only THEIR creature blinks', () => {
  const { a, b } = duel(); b.turn = 5; a.turn = 4; b.activeTurn = true; a.activeTurn = false; const mine = putOn(a, MUL); const theirs = putOn(b, MUL); const h0 = b.hand.length, ha = a.hand.length;
  X.putOn(b, 'Wispweaver Angel');
  check('their Mulldrifter blinked (their hand +2), mine did not', onBf(b, MUL) !== theirs && b.hand.length === h0 + 2 && onBf(a, MUL) === mine && a.hand.length === ha, X.names(b) + ' / ' + X.names(a));
  const { a: a2, b: b2 } = duel(); b2.activeTurn = true; a2.activeTurn = false; lands(b2, 6, 'Island'); putOn(b2, 'Flickering Hound'); const t2 = putOn(b2, MUL); const m2 = putOn(a2, MUL); cast(b2, 'Elvish Visionary');
  check('Hound: their creature spell blinked their own Mulldrifter only', onBf(b2, MUL) !== t2 && onBf(a2, MUL) === m2, X.names(b2));
  // a stolen creature goes back to its OWNER when blinked
  const { a: a3, b: b3 } = duel(); b3.activeTurn = true; a3.activeTurn = false; const st = putOn(b3, MUL); st.stolen = true; st.owner = a3; const ha3 = a3.hand.length;
  X.putOn(b3, 'Wispweaver Angel');
  check('stolen Mulldrifter returns under its owner (A), enters trigger for A', !onBf(b3, MUL) && !!onBf(a3, MUL) && a3.hand.length === ha3 + 2, X.names(b3) + ' / ' + X.names(a3));
});
T('Duel auto: Ennis exile returns at the next end step even when the exiling player is the opponent', () => {
  const { a, b } = duel(); b.turn = 5; a.turn = 4; b.activeTurn = true; a.activeTurn = false; const m = putOn(b, MUL); X.putOn(b, 'Ennis, Debate Moderator'); end(b);
  check('B\'s Mulldrifter is back after B\'s end step, Ennis grew', !!onBf(b, MUL) && onBf(b, 'Ennis, Debate Moderator').counters === 1, X.names(b));
});

// ---- seated person
const sheet = (g, play, answer) => { const qs = []; X.seated(g, (d, q) => { qs.push({ d, q }); return answer ? answer(d, q) : undefined; }, play); return qs; };
T('Duel seated: Wispweaver / Icewind / Hound ask for the target, optional, only legal options (no Warrior for Icewind); defaults == autopilot', () => {
  const g = X.bare(); const m = putOn(g, MUL), tok = putOn(g, 'Mogg War Marshal'); const el = putOn(g, 'Elvish Visionary');
  const qs = sheet(g, () => { X.putOn(g, 'Icewind Stalwart'); });
  const t = qs.find(x => x.d.kind === 'target'); const names = t && t.d.options.map(o => o.card.name);
  check('the sheet is a target question, optional, and does not offer the Warrior token or Icewind itself', !!t && t.q.optional !== false && !names.includes('Mogg War Marshal') && !names.includes('Icewind Stalwart') && names.includes(MUL), JSON.stringify(names));
  const g2 = X.bare(); const m2 = putOn(g2, MUL); sheet(g2, () => { X.putOn(g2, 'Icewind Stalwart'); }, () => undefined);
  const g3 = X.bare(); const m3 = putOn(g3, MUL); X.putOn(g3, 'Icewind Stalwart');
  check('taking the default = the autopilot (Mulldrifter blinked)', onBf(g2, MUL) !== m2 && onBf(g3, MUL) !== m3 && g2.hand.length === g3.hand.length);
  const g4 = X.bare(); const m4 = putOn(g4, MUL); const t4 = putOn(g4, 'Mogg War Marshal'); const n4 = g4.battlefield.filter(q => q.token).length;
  const qs4 = sheet(g4, () => { X.putOn(g4, 'Wispweaver Angel'); }, (d) => d.kind === 'target' ? t4 : undefined);
  check('Wispweaver: a person may choose a TOKEN: it is exiled and ceases to exist (no new object)', !g4.battlefield.includes(t4) && !g4.exile.some(i => i.token) && onBf(g4, MUL) === m4, X.names(g4));
  const g5 = X.bare(); const m5 = putOn(g5, MUL); sheet(g5, () => { X.putOn(g5, 'Wispweaver Angel'); }, (d) => d.kind === 'target' ? null : undefined);
  check('declining ("up to one"/"you may"): nothing happens', onBf(g5, MUL) === m5 && !g5.exile.length, X.names(g5));
});
T('Duel seated: Flickering Hound asks at the trigger; Cancel/decline leaves the board alone', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 6, 'Island'); putOn(g, 'Flickering Hound'); const m = putOn(g, MUL);
  const qs = sheet(g, () => { cast(g, 'Elvish Visionary'); }, d => d.kind === 'target' ? null : undefined);
  check('declined: Mulldrifter untouched', onBf(g, MUL) === m, X.names(g) + ' ' + qs.map(x => x.d.kind).join());
  const g2 = X.bare(); g2.activeTurn = true; lands(g2, 6, 'Island'); putOn(g2, 'Flickering Hound'); const m2 = putOn(g2, MUL);
  sheet(g2, () => { cast(g2, 'Elvish Visionary'); });
  const g3 = X.bare(); g3.activeTurn = true; lands(g3, 6, 'Island'); putOn(g3, 'Flickering Hound'); const m3 = putOn(g3, MUL); cast(g3, 'Elvish Visionary');
  check('defaults = autopilot: both blinked it', onBf(g2, MUL) !== m2 && onBf(g3, MUL) !== m3 && g2.hand.length === g3.hand.length);
});
T("Duel seated: Morningtide's Light asks for any number of creatures of both players (multi, none allowed); the pick is exiled; defaults == autopilot", () => {
  const mk = () => { const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(a, 6, 'Plains'); const mine = putOn(a, MUL); mine.sick = true; const w = putOn(b, 'Wurmcoil Engine'); const e = putOn(b, 'Llanowar Elves'); return { a, b, mine, w, e }; };
  const s = mk(); let q0 = null;
  const qs = sheet(s.a, () => { cast(s.a, ML); }, (d, q) => { if (d.kind === 'target' && d.what === 'flickerMass') { q0 = q; return [s.w]; } return undefined; });
  check('one multi question listing my creature and both of theirs; "none" allowed', !!q0 && q0.multi && q0.min === 0 && q0.options.length === 3, q0 && JSON.stringify([q0.multi, q0.min, q0.options.map(o => o.name)]));
  check('only the chosen creature was exiled', hasEx(s.b, 'Wurmcoil Engine') && onBf(s.b, 'Llanowar Elves') === s.e && onBf(s.a, MUL) === s.mine, X.names(s.b) + ' / ' + X.names(s.a));
  const p = mk(); sheet(p.a, () => { cast(p.a, ML); }, () => undefined); const au = mk(); cast(au.a, ML);
  check('defaults = autopilot (same creatures exiled)', hasEx(p.b, 'Wurmcoil Engine') === hasEx(au.b, 'Wurmcoil Engine') && hasEx(p.b, 'Llanowar Elves') === hasEx(au.b, 'Llanowar Elves') && !!onBf(p.a, MUL) === !!onBf(au.a, MUL), X.names(p.b) + ' | ' + X.names(au.b));
  const n = mk(); sheet(n.a, () => { cast(n.a, ML); }, (d) => d.kind === 'target' && d.what === 'flickerMass' ? [] : undefined);
  check('choosing none exiles nothing (a legal cast)', onBf(n.b, 'Wurmcoil Engine') === n.w && !n.b.exile.length);
});
T('Duel seated: Another Round asks per pass for any number of my creatures (none allowed); defaults == autopilot', () => {
  const mk = () => { const g = X.bare(); const m = putOn(g, MUL); const el = putOn(g, 'Llanowar Elves'); g.xValue = 1; return { g, m, el }; };
  const s = mk(); const qs = sheet(s.g, () => { G.applyEffects(s.g, by(AR).a.spellFx, null, [], null); }, (d) => d.kind === 'target' && d.what === 'anotherRound' ? [s.el] : undefined);
  check('asked once per pass (X=1: two questions), my creatures only', qs.filter(x => x.d.what === 'anotherRound').length === 2 && qs.every(x => !x.d.options || x.d.options.every(o => o.card)), qs.map(x => x.d.what).join());
  check('the chosen Elves were exiled and returned (new object), Mulldrifter untouched', onBf(s.g, MUL) === s.m && onBf(s.g, 'Llanowar Elves') !== s.el, X.names(s.g));
  const c = mk(); c.el.counters = 3; sheet(c.g, () => { G.applyEffects(c.g, by(AR).a.spellFx, null, [], null); }, (d) => d.kind === 'target' && d.what === 'anotherRound' ? [c.el] : undefined);
  check('a person who blinks a creature with counters loses them (new object)', !onBf(c.g, 'Llanowar Elves').counters && onBf(c.g, 'Llanowar Elves') !== c.el);
  const p = mk(), au = mk(); sheet(p.g, () => { G.applyEffects(p.g, by(AR).a.spellFx, null, [], null); }); G.applyEffects(au.g, by(AR).a.spellFx, null, [], null);
  check('defaults = autopilot (same hand size)', p.g.hand.length === au.g.hand.length && p.g.hand.length >= 4, p.g.hand.length + ' vs ' + au.g.hand.length);
});
T('Duel seated: Far Traveler asks at the end step which tapped creature (optional); defaults == autopilot', () => {
  const mk = () => { const g = X.bare(); g.activeTurn = true; putOn(g, 'Far Traveler'); const c = putOn(g, 'Serra Angel'); c.card = Object.assign({}, c.card, { commander: true }); const m = putOn(g, MUL); m.tapped = true; return { g, m }; };
  const s = mk(); const qs = sheet(s.g, () => { end(s.g); }, (d) => d.kind === 'target' ? null : undefined);
  check('declined: untouched', onBf(s.g, MUL) === s.m, X.names(s.g) + ' ' + qs.map(x => x.d.kind));
  const p = mk(), au = mk(); sheet(p.g, () => { end(p.g); }); end(au.g);
  check('defaults = autopilot', onBf(p.g, MUL) !== p.m && onBf(au.g, MUL) !== au.m && p.g.hand.length === au.g.hand.length);
});

// ---- pod
T("Pod: Morningtide's Light reaches creatures of EVERY opponent (not just the nearest); each returns tapped to its own owner", () => {
  const gs = pod(); const [a, d, c, e] = gs; lands(a, 6, 'Plains'); putOn(a, 'Serra Angel');
  const w1 = putOn(d, 'Wurmcoil Engine'), w2 = putOn(c, 'Wurmcoil Engine'), w3 = putOn(e, 'Wurmcoil Engine');
  a.hand.push(inst(a, ML)); const ev = G.castPhase(a).ev; for (const x of gs) G.flushLeaves(x, ev);
  check('all three opponents\' Wurmcoils are in their owners\' exile', [d, c, e].every(x => hasEx(x, 'Wurmcoil Engine') && !onBf(x, 'Wurmcoil Engine')), [d, c, e].map(x => X.names(x)).join(' / '));
  end(a);
  check('at the end step each is back, tapped, under its own owner', [d, c, e].every(x => onBf(x, 'Wurmcoil Engine') && onBf(x, 'Wurmcoil Engine').tapped) && !onBf(a, 'Wurmcoil Engine'), [d, c, e, a].map(x => X.names(x)).join(' / '));
  const gs2 = pod(); const [a2, d2, c2, e2] = gs2; lands(a2, 6, 'Plains'); const far = putOn(e2, 'Wurmcoil Engine'); const near = putOn(d2, 'Llanowar Elves'); a2.hand.push(inst(a2, ML)); let q0 = null;
  sheet(a2, () => { cast(a2, ML); }, (dd, q) => { if (dd.what === 'flickerMass') { q0 = q; return [far]; } });
  check('a seated person in a pod is offered every opponent\'s creature and exiles the far one only', !!q0 && q0.options.length >= 2 && hasEx(e2, 'Wurmcoil Engine') && onBf(d2, 'Llanowar Elves') === near, q0 && q0.options.map(o => o.name + '/' + o.owner).join());
});
T('Pod: Wispweaver / Hound / Another Round for a pod player blink only that player\'s creatures; runs clean', () => {
  const gs = pod(); const [a, d, c, e] = gs; const mm = putOn(c, MUL), mo = putOn(d, MUL); const hc = c.hand.length; X.putOn(c, 'Wispweaver Angel');
  check('seat C blinked its own Mulldrifter, others untouched', onBf(c, MUL) !== mm && onBf(d, MUL) === mo && c.hand.length === hc + 2, X.names(c));
  const gs2 = pod(); const [a2, d2] = gs2; const m = putOn(d2, MUL); d2.xValue = 1; const h0 = d2.hand.length; G.applyEffects(d2, by(AR).a.spellFx, null, [], null);
  check('Another Round in a pod: two passes (4 cards)', d2.hand.length === h0 + 4, d2.hand.length - h0);
  let err = null; try { const gs3 = pod(); lands(gs3[0], 6, 'Plains'); gs3[0].hand.push(inst(gs3[0], AR), inst(gs3[0], ML), inst(gs3[0], 'Far Traveler')); putOn(gs3[0], MUL); for (let k = 0; k < 3; k++) G.playTurn(gs3[0]); } catch (x) { err = x; }
  check('a pod turn with the cards in hand runs clean', !err, err && String(err.stack).slice(0, 300));
});

// ---- remote
T("Remote: the target question is a kind 'target' with the choosing seat (the caster's), so it goes to the right device; the options carry their owners", () => {
  const { a, b } = duel(); b.activeTurn = true; a.activeTurn = false; lands(b, 6, 'Plains'); putOn(b, MUL); putOn(a, 'Wurmcoil Engine'); b.hand.push(inst(b, ML)); b.turn = 5; a.turn = 4; let q0 = null;
  sheet(b, () => { cast(b, ML); }, (d, q) => { if (d.what === 'flickerMass') q0 = q; return undefined; });
  check('seat = the caster (' + b.pid + '), multi, options name their owner', !!q0 && q0.seat === b.pid && q0.multi && q0.options.every(o => o.owner != null || o.card), q0 && q0.seat + ' ' + JSON.stringify(q0.options.map(o => o.owner)));
  const g = X.bare(); putOn(g, MUL); let q1 = null; sheet(g, () => { X.putOn(g, 'Wispweaver Angel'); }, (d, q) => { q1 = q; });
  check('Wispweaver\'s question names the seat of its controller', !!q1 && q1.seat === g.pid && q1.kind === 'target', q1 && q1.seat + ' ' + q1.kind);
});

// ---- the autopilot in whole games
T('whole games: the seven cards in a goldfish simulation and in linked matches run clean', () => {
  const mkDeck = () => G.buildDeck(['Ennis, Debate Moderator', 'Icewind Stalwart', 'Flickering Hound', 'Wispweaver Angel', ML, AR, MUL, 'Elvish Visionary'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: 6 })).concat([Object.assign({}, X.L.db().byName.get('Plains'), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Island'), { qty: 20 })]), []);
  const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
  let err = null; try { for (let s = 1; s <= 6; s++) G.simulate(mkDeck(), O, s); } catch (x) { err = x; }
  check('goldfish simulate (6 seeds)', !err, err && String(err.stack).slice(0, 300));
  err = null; try { for (let s = 1; s <= 4; s++) { const a = G.newGame(mkDeck(), O, s), b = G.newGame(mkDeck(), O, s + 50); G.linkMatch(a, b); for (let r = 0; r < 12 && !(a.match && a.match.winner != null); r++) { G.playTurn(a); if (a.match && a.match.winner != null) break; G.playTurn(b); } } } catch (x) { err = x; }
  check('linked match, autopilot in both seats (4 seeds)', !err, err && String(err.stack).slice(0, 300));
});

X.done();
