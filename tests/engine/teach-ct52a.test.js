// Teach ct52 (owner: "Cards with neutral lines need to be tested and implemented correctly"), batch 2 of docs/teach/neutral-queue.txt, part A.
const TG = "Tergrid, God of Fright // Tergrid's Lantern", BI = 'Birgi, God of Storytelling // Harnfel, Horn of Bounty';
const X = require('./ct51-lib.js')([TG, 'Smallpox', 'Duress', 'Thoughtseize', "Sheoldred's Edict", 'Altar of Dementia', 'Syr Konrad, the Grim', 'Archivist of Oghma', 'Demonic Tutor', 'Eternal Witness', 'Witch of the Moors', 'Hope of Ghirapur', 'Lightning Helix', 'Lightning Bolt', 'Doom Blade', 'Shalai, Voice of Plenty']);
const { G, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const lib = (g, ...n) => { g.library = n.map(x => inst(g, x)).concat(g.library); };
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length;

T('Tergrid: what an opponent discards (a permanent card) and sacrifices (a nontoken permanent) comes onto MY battlefield; what I give up does not', () => {
  const s = duel(); putOn(s.a, TG); putOn(s.a, 'Memnite'); lands(s.b, 2, 'Swamp'); s.b.hand = [inst(s.b, 'Wurmcoil Engine')]; cast(s.a, 'Smallpox', true);
  check('their discarded Wurmcoil Engine entered under MY control', s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && !s.b.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && gyN(s.b, 'Wurmcoil Engine') === 0, names(s.a) + ' | b gy ' + s.b.graveyard.map(i => i.card.name));
  check('their sacrificed Swamp came to me too (a land is a nontoken permanent); one Swamp is left on their side', names(s.a).split(',').filter(x => x === 'Swamp').length === 1 && s.b.battlefield.filter(p => p.card.name === 'Swamp').length === 1, names(s.a) + ' | ' + names(s.b));
  check('my own sacrifice (Memnite) and my discard stay in MY graveyard (no trigger for my own cards)', gyN(s.a, 'Memnite') === 1 && !s.b.battlefield.some(p => p.card.name === 'Memnite'), s.a.graveyard.map(i => i.card.name));
});
T('Tergrid: an opponent discarding a NONPERMANENT card (Thoughtseize taking an instant) does not trigger; a permanent card taken by my own Thoughtseize does not either (I am the discarder? no: they discard)', () => {
  const s = duel(); putOn(s.a, TG); s.b.hand = [inst(s.b, 'Counterspell')]; cast(s.a, 'Thoughtseize', true);
  check('their discarded Counterspell (an instant) stays in their graveyard', gyN(s.b, 'Counterspell') === 1 && !s.a.battlefield.some(p => p.card.name === 'Counterspell'), s.b.graveyard.map(i => i.card.name));
  const s2 = duel(); putOn(s2.a, TG); s2.b.hand = [inst(s2.b, 'Wurmcoil Engine')]; cast(s2.a, 'Thoughtseize', true);
  check('Thoughtseize making them discard a creature: it comes onto my side', s2.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), names(s2.a));
});
T('Tergrid: an edict — the creature they sacrifice enters under my control, not as a token', () => {
  const s = duel(); putOn(s.a, TG); putOn(s.b, 'Serra Angel'); cast(s.a, "Sheoldred's Edict", true);
  check('Serra Angel came over to me', s.a.battlefield.some(p => p.card.name === 'Serra Angel') && !s.b.battlefield.some(p => p.card.name === 'Serra Angel'), names(s.a) + ' | ' + names(s.b));
});
T("Tergrid's Lantern (back face): {T} they lose 3 life UNLESS they sacrifice a nonland permanent or discard; a person is asked; the creature face has no such ability", () => {
  const s0 = duel(); const t0 = putOn(s0.a, TG); check('the Tergrid creature face does NOT offer the Lantern abilities', G.abilityMenu(s0.a, t0).length === 0, G.abilityMenu(s0.a, t0).map(x => x.label));
  const mk = () => { const s = duel(); lands(s.a, 4, 'Swamp'); const i = inst(s.a, TG); s.a.hand.push(i); const ev = G.castBackFace(s.a, i) || []; G.flushLeaves(s.a, ev); const l = s.a.battlefield.find(p => p.card.name === "Tergrid's Lantern"); return { s, l }; };
  { const { s, l } = mk(); check("the Lantern enters (cast from the back face, {3}{B})", !!l, X.names(s.a)); if (l) { const m = G.abilityMenu(s.a, l), i = m.findIndex(x => /loses 3 life unless/i.test(x.label)); s.b.hand = []; const lb = s.b.life; G.useAbility(s.a, l, i); check('nothing to give up (no hand, no nonland permanent): they lose 3 life; the Lantern taps', s.b.life === lb - 3 && l.tapped, s.b.life + ' ' + l.tapped); } }
  { const { s, l } = mk(); const w = putOn(s.b, 'Wurmcoil Engine'); s.b.hand = [inst(s.b, 'Serra Angel')]; s.b.life = 3; const i = G.abilityMenu(s.a, l).findIndex(x => /loses 3 life unless/i.test(x.label));
    G.useAbility(s.a, l, i); check('at 3 life the autopilot gives something up instead of dying (life still 3), and the card they gave up is under MY control by the Lantern? (no: Tergrid is not out)', s.b.life === 3 && !s.b.dead, 'life ' + s.b.life + ' | b ' + names(s.b) + ' hand ' + s.b.hand.length); }
  { const { s, l } = mk(); s.b.hand = [inst(s.b, 'Counterspell')]; putOn(s.b, 'Serra Angel'); const i = G.abilityMenu(s.a, l).findIndex(x => /loses 3 life unless/i.test(x.label)); const lb = s.b.life;
    const qs = seated(s.b, d => d.kind === 'mode' && d.what === 'unlessSacDisc' ? d.options.find(o => o.mode === 'life') : undefined, () => { G.useAbility(s.a, l, i); });
    check('a seated opponent is asked (lose life / sacrifice / discard) and may take the life loss', qs.some(x => x.d.what === 'unlessSacDisc') && s.b.life === lb - 3 && s.b.hand.length === 1, qs.map(x => x.d.kind + ':' + x.d.what) + ' life ' + s.b.life); }
  { const { s, l } = mk(); const e = putOn(s.b, 'Llanowar Elves'); const sa = putOn(s.b, 'Serra Angel'); const i = G.abilityMenu(s.a, l).findIndex(x => /loses 3 life unless/i.test(x.label)); const lb = s.b.life;
    seated(s.b, (d) => d.kind === 'mode' && d.what === 'unlessSacDisc' ? d.options.find(o => o.mode === 'sac') : d.kind === 'sacrifice' ? e : undefined, () => { G.useAbility(s.a, l, i); });
    check('choosing to sacrifice: the chosen nonland permanent (Elves) is sacrificed, no life lost', !has(s.b, e) && has(s.b, sa) && s.b.life === lb, X.names(s.b) + ' life ' + s.b.life); }
  { const { s, l } = mk(); putOn(s.a, TG); lands(s.b, 1, 'Swamp'); s.b.hand = [inst(s.b, 'Wurmcoil Engine')]; s.b.life = 2; const i = G.abilityMenu(s.a, l).findIndex(x => /loses 3 life unless/i.test(x.label));
    seated(s.b, (d) => d.kind === 'mode' && d.what === 'unlessSacDisc' ? d.options.find(o => o.mode === 'discard') : undefined, () => { G.useAbility(s.a, l, i); });
    check('with Tergrid out, the discarded Wurmcoil Engine comes over to me and they keep their life', s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && s.b.life === 2, X.names(s.a) + ' life ' + s.b.life); }
});
T('Altar of Dementia: a person picks WHO mills; the opponent loses cards equal to the sacrificed creature\'s power; the sacrifice is the cost', () => {
  const s = duel(); const al = putOn(s.a, 'Altar of Dementia'); const w = putOn(s.a, 'Wurmcoil Engine'); const m = G.abilityMenu(s.a, al), i = m.findIndex(x => /mill/i.test(x.label)); const lb = s.b.library.length, la = s.a.library.length;
  const qs = seated(s.a, (d, q) => d.kind === 'mode' && d.what === 'millWho' ? d.options.find(o => o.mode === 'opp') : undefined, () => { G.useAbility(s.a, al, i); });
  check('a person is asked who mills', qs.some(x => x.d.what === 'millWho'), qs.map(x => x.d.kind + ':' + x.d.what));
  check('the opponent milled 6 (Wurmcoil power); I milled none; Wurmcoil was sacrificed (its Wurms may remain)', s.b.library.length === lb - 6 && s.a.library.length === la && !has(s.a, w), s.b.library.length + ' ' + s.a.library.length);
  const s2 = duel(); const lb0 = s2.b.library.length; const al2 = putOn(s2.a, 'Altar of Dementia'); putOn(s2.a, 'Wurmcoil Engine'); const i2 = G.abilityMenu(s2.a, al2).findIndex(x => /mill/i.test(x.label)); const l2 = s2.a.library.length;
  seated(s2.a, (d) => d.kind === 'mode' && d.what === 'millWho' ? d.options.find(o => o.mode === 'me') : undefined, () => { G.useAbility(s2.a, al2, i2); });
  check('choosing yourself mills my own library', s2.a.library.length === l2 - 6 && s2.b.library.length === lb0, s2.a.library.length + '/' + s2.b.library.length);
  const s3 = duel(); const al3 = putOn(s3.a, 'Altar of Dementia'); putOn(s3.a, 'Wurmcoil Engine'); s3.b.library = s3.b.library.slice(0, 5); const i3 = G.abilityMenu(s3.a, al3).findIndex(x => /mill/i.test(x.label)); G.useAbility(s3.a, al3, i3);
  check('the autopilot mills the opponent when it empties their library', s3.b.library.length === 0, s3.b.library.length);
});
T('Syr Konrad: {1}{B} each player mills a card (cost paid at activation); a creature card milled from any library pings the opponent', () => {
  const s = duel(); const k = putOn(s.a, 'Syr Konrad, the Grim'); const m0 = G.abilityMenu(s.a, k); check('without mana the ability cannot be used', !m0.some(x => /mills a card/i.test(x.label) && x.ok), m0.map(x => x.label + x.ok));
  lands(s.a, 2, 'Swamp'); lib(s.a, 'Serra Angel'); lib(s.b, 'Wurmcoil Engine'); const m = G.abilityMenu(s.a, k), i = m.findIndex(x => /mills a card/i.test(x.label)); const lb = s.b.life, la = s.a.life, ll = s.a.library.length, lo = s.b.library.length;
  check('with {1}{B} it is usable', i >= 0 && m[i].ok !== false, m.map(x => x.label + ':' + x.ok)); if (i >= 0) { G.useAbility(s.a, k, i); check('both players milled exactly one card', s.a.library.length === ll - 1 && s.b.library.length === lo - 1, s.a.library.length + '/' + s.b.library.length); check('both lands tapped for the cost', s.a.battlefield.filter(p => p.asLand && p.tapped).length === 2);
    check('two creature cards milled: Konrad deals 1 damage to the opponent for each (my own life unchanged)', s.b.life === lb - 2 && s.a.life === la, 'opp ' + (s.b.life - lb) + ' me ' + (s.a.life - la)); }
});
T('Archivist of Oghma: an opponent searching their library (Demonic Tutor) gives ME 1 life and a card; my own search does not', () => {
  const s = duel(); putOn(s.a, 'Archivist of Oghma'); const h = s.a.hand.length, l = s.a.life; lands(s.b, 2, 'Swamp'); cast(s.b, 'Demonic Tutor', true);
  check('Demonic Tutor by the opponent: I gained 1 life and drew a card', s.a.life === l + 1 && s.a.hand.length === h + 1, 'life ' + (s.a.life - l) + ' hand ' + (s.a.hand.length - h));
  const s2 = duel(); putOn(s2.b, 'Archivist of Oghma'); const l2 = s2.a.life, h2 = s2.b.hand.length; cast(s2.a, 'Demonic Tutor', true);
  check('my own search triggers THEIR Archivist (it is "an opponent" for them), not mine', s2.b.hand.length === h2 + 1, String(s2.b.hand.length - h2));
  const s3 = duel(); putOn(s3.a, 'Archivist of Oghma'); cast(s3.a, 'Demonic Tutor', true); check('my search with my own Archivist: no trigger', s3.a.life === 40 && s3.a.hand.length === 1, 'life ' + s3.a.life);
});
T('Witch of the Moors: at my end step, IF I gained life this turn, each opponent sacrifices a creature of THEIR choice and I return a creature card from my graveyard', () => {
  const mk = gain => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Witch of the Moors'); s.a.graveyard.push(inst(s.a, 'Wurmcoil Engine')); if (gain) { lands(s.a, 2, 'Mountain'); cast(s.a, 'Lightning Helix', true); } const keep = putOn(s.b, 'Serra Angel'), fodder = putOn(s.b, 'Llanowar Elves'); return { s, keep, fodder }; };
  { const { s, keep, fodder } = mk(true); const la = s.a.life; const qs = seated(s.b, (d) => d.kind === 'sacrifice' || (d.kind === 'target' && d.what === 'edict') ? fodder : undefined, () => { G.endTurn(s.a); });
    check('with life gained (Lightning Helix), the opponent sacrifices a creature (a person is asked) and keeps the other', !has(s.b, fodder) && has(s.b, keep), X.names(s.b) + ' asked ' + qs.map(x => x.d.kind + ':' + (x.d.what || '')));
    check('I returned Wurmcoil Engine from my graveyard to my hand', inHand(s.a, 'Wurmcoil Engine') && !inGy(s.a, 'Wurmcoil Engine'), s.a.hand.map(i => i.card.name)); }
  { const { s, keep, fodder } = mk(false); G.endTurn(s.a); check('with NO life gained nothing happens (both creatures stay, nothing returns)', has(s.b, keep) && has(s.b, fodder) && inGy(s.a, 'Wurmcoil Engine'), X.names(s.b)); }
  { const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; putOn(s.a, 'Witch of the Moors'); lands(s.a, 2, 'Mountain'); cast(s.a, 'Lightning Helix', true); putOn(s.b, 'Llanowar Elves'); G.endTurn(s.b); check("on the OPPONENT's end step the Witch does not trigger (it is 'your end step')", s.b.battlefield.some(p => p.card.name === 'Llanowar Elves'), X.names(s.b)); }
});
T("Hope of Ghirapur: {sacrifice}: the player it dealt combat damage to this turn can't cast noncreature spells until my next turn (a person's ability; hexproof stops it)", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const h = putOn(s.a, 'Hope of Ghirapur'); check('before it hits, the ability is not offered', !G.abilityMenu(s.a, h).some(x => x.ok), G.abilityMenu(s.a, h).map(x => x.label + x.ok));
  s.a.forceAttackers = [h.iid]; const lb = s.b.life; G.combat(s.a); check('Hope hit the opponent', s.b.life < lb, s.b.life); const m = G.abilityMenu(s.a, h), i = m.findIndex(x => /can't cast noncreature/i.test(x.label));
  check('after dealing combat damage the ability is offered and usable', i >= 0 && m[i].ok, m.map(x => x.label + x.ok + x.why));
  const bolt = inst(s.b, 'Lightning Bolt'), crea = inst(s.b, 'Serra Angel'); s.b.hand.push(bolt, crea); if (i >= 0) { G.useAbility(s.a, h, i); check('Hope is sacrificed as the cost', !has(s.a, h) && inGy(s.a, 'Hope of Ghirapur')); check("the opponent can't cast their noncreature spell (Lightning Bolt) but can cast a creature spell", G.castBlocked(s.b, bolt) === true && !G.castBlocked(s.b, crea), String(G.castBlocked(s.b, bolt))); }
  G.endTurn(s.a); s.b.activeTurn = true; s.a.activeTurn = false; check("still locked on the opponent's own turn (until MY next turn)", G.castBlocked(s.b, bolt) === true);
  G.beginTurn(s.a); check("my next turn begins: the lock is gone", !G.castBlocked(s.b, bolt), String(G.castBlocked(s.b, bolt)));
  const s2 = duel(); s2.a.activeTurn = true; s2.b.activeTurn = false; const h2 = putOn(s2.a, 'Hope of Ghirapur'); putOn(s2.b, 'Shalai, Voice of Plenty'); s2.a.forceAttackers = [h2.iid]; G.combat(s2.a); const m2 = G.abilityMenu(s2.a, h2), i2 = m2.findIndex(x => /can't cast noncreature/i.test(x.label));
  check('against a hexproof player the ability cannot target (not offered)', i2 < 0 || m2[i2].ok === false, i2 >= 0 ? String(m2[i2].why) : 'none');
});
X.done();
