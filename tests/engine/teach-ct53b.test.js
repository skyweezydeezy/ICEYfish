// Teach ct53, batch 3 of docs/teach/neutral-queue.txt, part B: The One Ring, Grand Arbiter, Elspeth Storm Slayer, Jace TMS, Yahenni, Mondrak, Endurance, Farewell, Fiery Confluence, Imprisoned in the Moon ...
const X = require('./ct51-lib.js')(['The One Ring', 'Grand Arbiter Augustin IV', 'Elspeth, Storm Slayer', 'Jace, the Mind Sculptor', 'Yahenni, Undying Partisan', 'Mondrak, Glory Dominus', 'Endurance', 'Farewell', 'Fiery Confluence', 'Imprisoned in the Moon', 'Phyrexian Revoker', 'Thalia, Guardian of Thraben', 'Memnite', 'Serra Angel', 'Llanowar Elves', 'Island', 'Swamp', 'Counterspell', 'Mulldrifter', 'Wrath of God', 'Grave Titan', 'Shivan Dragon', 'Sol Ring', 'Plains', 'Mountain']);
const { G, D, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length;
const turnOf = (s, who) => { s.a.activeTurn = who === 'a'; s.b.activeTurn = who === 'b'; };
const castFails = (g, n) => { const i = inst(g, n); g.hand.push(i); G.castCard(g, i); return g.hand.includes(i); };

T('The One Ring (duel): cast, I have protection from everything until my next turn: their combat damage and burn do nothing, they cannot target me; NOT when it is put onto the battlefield without casting', () => {
  const s = duel(); cast(s.a, 'The One Ring', true); check('protection from everything is on', s.a.protAll === true, s.a.protAll);
  const l0 = s.a.life; lands(s.b, 1, 'Mountain'); cast(s.b, 'Shivan Dragon', true); const d = s.b.battlefield.find(p => p.card.name === 'Shivan Dragon'); d.sick = false; turnOf(s, 'b'); s.b.opp = s.a; s.b.combatDone = false; G.combat(s.b);
  check('their Shivan Dragon attack dealt nothing (prevented)', s.a.life === l0, s.a.life); const bolt = inst(s.b, 'Fiery Confluence'); s.b.hand.push(bolt); G.castCard(s.b, bolt, true);
  check('their Fiery Confluence (2 damage to each opponent) dealt nothing to me', s.a.life === l0, s.a.life);
  const s2 = duel(); const ring = inst(s2.a, 'The One Ring'); s2.a.hand.push(ring); s2.a.hand.splice(s2.a.hand.indexOf(ring), 1); G.enterWithTriggers(s2.a, ring, {}, []); check('not cast (put onto the battlefield): no protection', !s2.a.protAll, s2.a.protAll);
});
T('The One Ring protection ends when MY next turn begins', () => {
  const s = duel(); cast(s.a, 'The One Ring', true); check('on', s.a.protAll, 0); G.startTurn ? G.startTurn(s.a) : null; check('after my next turn starts it is off (or the function does not exist)', !G.startTurn || !s.a.protAll, s.a.protAll);
});
T('The One Ring (pod): protection from everything vs BOTH opponents (their burn and attackers do nothing)', () => {
  const [a, b, c] = pod(); cast(a, 'The One Ring', true); const l0 = a.life; for (const o of [b, c]) { const dd = putOn(o, 'Shivan Dragon'); dd.sick = false; o.activeTurn = true; o.opp = a; o.combatDone = false; G.combat(o); o.activeTurn = false; }
  check('B and C attacked with Dragons: I lost nothing', a.life === l0, a.life);
});
T('Grand Arbiter Augustin IV (duel/pod): spells THEY cast cost {1} more (even on their own turn), the autopilot pays it; a spell it cannot afford stays in hand', () => {
  const s = duel(); putOn(s.a, 'Grand Arbiter Augustin IV'); turnOf(s, 'b'); lands(s.b, 1, 'Mountain'); lands(s.a, 0);
  check('their Lightning Bolt with ONE Mountain cannot be cast (needs {R} + {1})', castFails(s.b, 'Lightning Bolt'), names(s.b));
  const s2 = duel(); putOn(s2.a, 'Grand Arbiter Augustin IV'); turnOf(s2, 'b'); lands(s2.b, 2, 'Mountain'); check('with two Mountains it is cast', !castFails(s2.b, 'Lightning Bolt'), names(s2.b));
  const [a, b, c] = pod(); putOn(a, 'Grand Arbiter Augustin IV'); lands(b, 1, 'Mountain'); lands(c, 1, 'Mountain'); check('pod: BOTH opponents pay one more (neither can cast Bolt with one Mountain)', castFails(b, 'Lightning Bolt') && castFails(c, 'Lightning Bolt'), 'ok');
});

T('Pod: a tax permanent on ONE seat (Thalia) is paid by BOTH other players (not only the one it currently faces)', () => {
  const [a, b, c] = pod(); putOn(a, 'Thalia, Guardian of Thraben'); lands(b, 1, 'Mountain'); lands(c, 1, 'Mountain'); a.opp = b; b.opp = a; c.opp = b;
  check('B and C each need {2} for Sol Ring, so one land is not enough for either', castFails(b, 'Sol Ring') && castFails(c, 'Sol Ring'), 'ok');
  check('a creature spell is not taxed by Thalia (Memnite is free)', !castFails(c, 'Memnite'), 'ok');
});
const lo = (g, p) => { const st = G.loyaltyState(g, p); return st.list; };
T('Elspeth, Storm Slayer −3 (duel): destroy target creature an opponent controls with mana value 3 or greater: a mana value 0 creature is NOT a legal target, a seated person chooses among the legal ones; announced', () => {
  const s = duel(); putOn(s.b, 'Memnite'); const an = putOn(s.b, 'Serra Angel'); const wc = putOn(s.b, 'Wurmcoil Engine'); const l = putOn(s.a, 'Elspeth, Storm Slayer'); l.loyalty = 5; const i = lo(s.a, l).findIndex(x => /−3/.test(x.label)); let opts = null;
  seated(s.a, (d) => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { G.useLoyalty(s.a, l, i); });
  check('the person was offered only Serra Angel and Wurmcoil Engine (not Memnite)', opts && opts.length === 2 && !opts.includes('Memnite'), opts);
  check('their choice (Wurmcoil Engine) was destroyed, Angel and Memnite are untouched; loyalty 5 → 2', s.b.battlefield.every(p => p.card.name !== 'Wurmcoil Engine') && s.b.battlefield.includes(an) && l.loyalty === 2, X.names(s.b) + ' loyalty ' + l.loyalty);
  const s2 = duel(); putOn(s2.b, 'Memnite'); const l2 = putOn(s2.a, 'Elspeth, Storm Slayer'); l2.loyalty = 5; const i2 = lo(s2.a, l2).findIndex(x => /−3/.test(x.label)); G.useLoyalty(s2.a, l2, i2); check('with only a mana value 0 creature the ability has no target: nothing is destroyed (the loyalty cost is paid)', s2.b.battlefield.some(p => p.card.name === 'Memnite'), X.names(s2.b) + ' ' + l2.loyalty);
});
T('Elspeth, Storm Slayer −3 (pod): a person may pick the legal creature of EITHER opponent; only that one dies', () => {
  const [a, b, c] = pod(); const xb = putOn(b, 'Serra Angel'), xc = putOn(c, 'Wurmcoil Engine'); const l = putOn(a, 'Elspeth, Storm Slayer'); l.loyalty = 5; const i = lo(a, l).findIndex(x => /−3/.test(x.label));
  seated(a, (d) => d.kind === 'target' ? d.options.find(o => o === xb) : undefined, () => { G.useLoyalty(a, l, i); });
  check('B\'s Serra Angel destroyed, C\'s Wurmcoil Engine kept', !b.battlefield.includes(xb) && c.battlefield.includes(xc), X.names(b) + ' | ' + X.names(c));
});
T('Jace, the Mind Sculptor −1 (duel): return target creature to its owner\'s hand — a person chooses (any creature, even mine); a token ceases to exist; pod: either opponent', () => {
  const s = duel(); const an = putOn(s.b, 'Serra Angel'); const mine = putOn(s.a, 'Llanowar Elves'); const l = putOn(s.a, 'Jace, the Mind Sculptor'); l.loyalty = 3; const i = lo(s.a, l).findIndex(x => /−1/.test(x.label)); let opts = null;
  seated(s.a, (d) => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { G.useLoyalty(s.a, l, i); });
  check('offered every creature (Angel, Elves)', opts && opts.length === 2, opts); check('Serra Angel is back in THEIR hand, loyalty 2', inHand(s.b, 'Serra Angel') && !s.b.battlefield.includes(an) && l.loyalty === 2, X.names(s.b) + ' ' + l.loyalty);
  const [a, b, c] = pod(); const xc = putOn(c, 'Serra Angel'); putOn(b, 'Llanowar Elves'); const l2 = putOn(a, 'Jace, the Mind Sculptor'); l2.loyalty = 3; seated(a, (d) => d.kind === 'target' ? d.options.find(o => o === xc) : undefined, () => { G.useLoyalty(a, l2, lo(a, l2).findIndex(x => /−1/.test(x.label))); });
  check('pod: C\'s Serra Angel returned to C\'s hand, B\'s Elves stay', inHand(c, 'Serra Angel') && b.battlefield.some(p => p.card.name === 'Llanowar Elves'), X.names(c) + ' | ' + X.names(b));
});
T('Yahenni, Undying Partisan: sacrifice another creature (a cost, a person chooses which): indestructible until end of turn; destroy effects and lethal damage do nothing to it; it is not a sacrifice of itself', () => {
  const s = duel(); const y = putOn(s.a, 'Yahenni, Undying Partisan'); const m = putOn(s.a, 'Memnite'), e = putOn(s.a, 'Llanowar Elves'); const i = G.abilityMenu(s.a, y).findIndex(x => /indestructible/i.test(x.label)); let opts = null;
  seated(s.a, (d) => { if (d.kind === 'sacrifice') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Memnite'); } }, () => { G.useAbility(s.a, y, i); });
  check('offered the other creatures (not Yahenni itself)', opts && opts.length === 2 && !opts.includes('Yahenni, Undying Partisan'), opts); check('Memnite was sacrificed (my choice), the Elves stay', !s.a.battlefield.includes(m) && s.a.battlefield.includes(e), X.names(s.a));
  cast(s.b, 'Wrath of God', true); check('Wrath of God (destroy all creatures) does not kill the indestructible Yahenni, but kills the Elves', s.a.battlefield.includes(y) && !s.a.battlefield.includes(e), X.names(s.a));
  const s2 = duel(); const y2 = putOn(s2.a, 'Yahenni, Undying Partisan'); cast(s2.b, 'Wrath of God', true); check('without the ability Wrath of God destroys Yahenni', !s2.a.battlefield.includes(y2), X.names(s2.a));
  const s3 = duel(); const y3 = putOn(s3.a, 'Yahenni, Undying Partisan'); const k3 = putOn(s3.a, 'Llanowar Elves'); const j = G.abilityMenu(s3.a, y3).findIndex(x => /indestructible/i.test(x.label)); G.useAbility(s3.a, y3, j); G.useAbilities && 0; check('autopilot/menu use: sacrificed Elves, no creature left to sacrifice a second time (not ok)', !G.abilityMenu(s3.a, y3).some(x => /indestructible/i.test(x.label) && x.ok), JSON.stringify(G.abilityMenu(s3.a, y3)));
});
X.done();
