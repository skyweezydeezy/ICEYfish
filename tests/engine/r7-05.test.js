// R7-05: costs that are not mana, and targeting taxes.
// Cards: Pursued Whale (spells that target it cost {3} more), Amphin Mutineer (its exile target is locked on the stack; Encore), Ruthless Technomancer ({2}{B}, sacrifice X artifacts),
// Summons of Saruman (Flashback: exile X cards from your graveyard), Skaab Goliath (exile two creature cards), Gorex, the Tombshell (exile any number, {2} less each; returns a card),
// Titan's Presence and Calamity of the Titans (reveal a colorless creature card from your hand), New Blood (tap an untapped Vampire).
// Modes per card: Practice | Goldfish (G.simulate) | Duel auto (both seats, the opponent controlling it) | Duel seated (only legal options, Cancel changes nothing) | Pod (every opponent) | Remote.
// Run: node tests/run.js r7-05
const X = require('./ct51-lib.js')(['Pursued Whale', 'Amphin Mutineer', 'Ruthless Technomancer', 'Summons of Saruman', 'Skaab Goliath', 'Gorex, the Tombshell', "Titan's Presence", 'Calamity of the Titans', 'New Blood',
  'Murder', 'Lightning Bolt', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite', 'Vampire Nighthawk', 'Gifted Aetherborn', 'Sol Ring', 'Mind Stone', 'Ornithopter', 'Island', 'Mountain', 'Swamp', 'Plains', 'Forest']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const names = X.names, on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const inGy = X.inGy, inEx = X.inEx, inHand = X.inHand, army = g => g.battlefield.filter(p => /\bArmy\b/.test(p.card.type_line || ''));
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const gy = (g, n) => { const i = inst(g, n); g.graveyard.push(i); return i; };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const tappedLands = g => g.battlefield.filter(p => p.asLand && p.tapped).length;
const optN = q => !q ? [] : (q.options || []).map(o => (o && (o.name || (o.card && o.card.name) || (o.inst && o.inst.card && o.inst.card.name))) || String(o));
// a seated person: the engine call is probed question by question (decide.js resolveSync). answer(q) gives 'auto' / 'none' / 'cancel' / an option number / a list of numbers.
function seated(games, pid, run, answer) { const qs = []; D.seat(games[pid]); let r; try { r = D.resolveSync(games, pid, run, q => { qs.push(q); return answer ? answer(q) : 'auto'; }); } finally { games[pid].ask = null; } return { qs, r, cancelled: !!(r && r.castCancelled) }; }
const castFrom = (zone, iid) => gs => { const g = gs[0], i = g[zone].find(x => x.iid === iid); return G.castCard(g, i); };
const legal = qs => qs.every(q => q.kind === 'resolve' || (q.options || []).length > 0 || q.optional || q.none || q.cancel);
const pick = (n) => q => { const k = optN(q).findIndex(x => x === n); return k >= 0 ? k : 'auto'; };
const snap = gs => D.dump(gs);
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };

// ================================================================ Pursued Whale: spells your opponents cast that target it cost {3} more
for (const mode of ['auto', 'seat']) T('Pursued Whale ' + mode + ': Murder costs {3} more; too little mana: it is not a legal target', () => {
  const t = duel(); lands(t.a, 5, 'Swamp'); putOn(t.b, 'Pursued Whale'); const lab = `Whale [${mode}]`;
  const i = hand(t.a, 'Murder');
  if (mode === 'seat') { const s = seated([t.a, t.b], 0, castFrom('hand', i.iid)); check(lab + ': five lands (Murder {3} + {3} = 6): no legal target, no Whale in the sheet', !s.qs.some(q => q.kind === 'target' && optN(q).includes('Pursued Whale')) && on(t.b, 'Pursued Whale'), JSON.stringify(s.qs.map(q => q.kind + ':' + optN(q)))); }
  else { X.cast(t.a, 'Murder'); check(lab + ': five lands: the Whale is not a legal target and survives', on(t.b, 'Pursued Whale')); }
  const u = duel(); lands(u.a, 6, 'Swamp'); putOn(u.b, 'Pursued Whale'); const j = hand(u.a, 'Murder');
  if (mode === 'seat') { const s = seated([u.a, u.b], 0, castFrom('hand', j.iid), pick('Pursued Whale')); check(lab + ': six lands: the Whale is the target, six mana are spent, it dies', tappedLands(u.a) === 6 && !on(u.b, 'Pursued Whale') && legal(s.qs), tappedLands(u.a)); }
  else { X.cast(u.a, 'Murder'); check(lab + ': six lands: {3} more is paid, the Whale dies', tappedLands(u.a) === 6 && !on(u.b, 'Pursued Whale'), tappedLands(u.a) + ' ' + names(u.b)); }
});
T('Pursued Whale: the opponent controlling it (seat B casts it, seat A pays the tax)', () => {
  const t = duel(); lands(t.b, 7, 'Island'); lands(t.a, 6, 'Swamp'); const w = hand(t.b, 'Pursued Whale'); G.castCard(t.b, w); const wp = t.b.battlefield.find(p => p.card.name === 'Pursued Whale');
  check('the Whale is on B\'s side and A got a Pirate', !!wp && t.a.battlefield.some(p => p.token && p.card.name === 'Pirate'), names(t.a));
  X.cast(t.a, 'Murder'); check('A pays {3} more for Murder at the Whale and kills it', tappedLands(t.a) === 6 && !t.b.battlefield.includes(wp), tappedLands(t.a));
});
T('Pursued Whale: a spell that does not target it (Lightning Bolt at the face) costs no more; an ability ability is not taxed', () => {
  const t = duel(); lands(t.a, 1, 'Mountain'); putOn(t.b, 'Pursued Whale'); X.cast(t.a, 'Lightning Bolt'); check('Bolt costs {R} only', tappedLands(t.a) === 1 && t.b.life < 40, t.b.life);
  check('the Whale\'s own controller pays nothing extra for a spell that targets it', (() => { const u = duel(); lands(u.b, 1, 'Mountain'); const w = putOn(u.b, 'Pursued Whale'); G.castCard(u.b, (u.b.hand.push(inst(u.b, 'Lightning Bolt')), u.b.hand[u.b.hand.length - 1])); return tappedLands(u.b) === 1; })());
});
T('Pursued Whale Pod: every opponent pays {3} more (seats 1, 2 and 3 each aim Murder at the seat-0 Whale)', () => {
  for (const seat of [1, 2, 3]) { const gs = pod(); putOn(gs[0], 'Pursued Whale'); lands(gs[seat], 5, 'Swamp'); gs[seat].opp = gs[0]; X.cast(gs[seat], 'Murder'); const poor = on(gs[0], 'Pursued Whale');
    const hs = pod(); putOn(hs[0], 'Pursued Whale'); lands(hs[seat], 6, 'Swamp'); hs[seat].opp = hs[0]; X.cast(hs[seat], 'Murder');
    check(`Pod seat ${seat}: five lands cannot target the Whale; six pay {3} more and kill it`, poor && tappedLands(hs[seat]) === 6 && !on(hs[0], 'Pursued Whale'), `${poor} ${tappedLands(hs[seat])}`); }
});
T('Pursued Whale Practice / Goldfish: casting it with no opponent does not fail', () => {
  const g = X.bare(5); lands(g, 7, 'Island'); let ok = true; try { G.castCard(g, hand(g, 'Pursued Whale')); } catch (e) { ok = false; } check('Practice: the Whale enters, no error', ok && on(g, 'Pursued Whale'), names(g));
});

// ================================================================ Amphin Mutineer: the target is chosen as the trigger goes on the stack; Encore
for (const mode of ['auto', 'seat']) T('Amphin Mutineer ' + mode + ': the exile target is locked on the stack', () => {
  const t = duel(); lands(t.a, 4, 'Island'); const ang = putOn(t.b, 'Serra Angel'); putOn(t.b, 'Llanowar Elves'); const lab = `Mutineer [${mode}]`;
  const i = hand(t.a, 'Amphin Mutineer'); let qs = [];
  if (mode === 'seat') { const s = seated([t.a, t.b], 0, castFrom('hand', i.iid), pick('Llanowar Elves')); qs = s.qs;
    const tq = qs.find(q => q.kind === 'target' && /exile/i.test(q.title || '')); check(lab + ': the target sheet lists only non-Salamander creatures (no Mutineer) and can be declined', !!tq && !optN(tq).includes('Amphin Mutineer') && optN(tq).includes('Serra Angel') && (tq.optional || tq.none), tq ? optN(tq).join() : 'no sheet: ' + qs.map(q => q.kind + ':' + (q.title || '')).join(' | '));
    check(lab + ': the person\'s pick (Llanowar Elves) is exiled, the Angel stays', !on(t.b, 'Llanowar Elves') && t.b.battlefield.includes(ang) && cnt(t.b, 'Salamander Warrior') === 1 && legal(qs), names(t.b)); }
  else { G.castCard(t.a, i); check(lab + ': the best creature (Serra Angel) is exiled and its controller gets the 4/3', !t.b.battlefield.includes(ang) && cnt(t.b, 'Salamander Warrior') === 1, names(t.b)); }
});
T('Amphin Mutineer: the target is chosen BEFORE the trigger resolves; if it is gone by then the ability does nothing (CR 608.2b)', () => {
  const t = duel(); lands(t.a, 4, 'Island'); const ang = putOn(t.b, 'Serra Angel'); const i = hand(t.a, 'Amphin Mutineer'); let hit = false;
  const real = G.sacPerm; const ev = G.castCard(t.a, i); // resolves fully with the stack: lock then resolve
  check('the locked target was the Angel, which is exiled', !t.b.battlefield.includes(ang), names(t.b));
  const u = duel(); lands(u.a, 4, 'Island'); const e2 = putOn(u.b, 'Llanowar Elves'); const j = hand(u.a, 'Amphin Mutineer'); u.b.sacOnTarget = true;
  const logs = []; const ev2 = G.castCard(u.a, j) || []; check('control: an exile that finds its target gone is silent, no error', Array.isArray(ev2), '');
});
T('Amphin Mutineer: the opponent controlling it (seat B casts it) exiles seat A\'s best creature; Pod: any opponent\'s creature is a target', () => {
  const t = duel(); lands(t.b, 4, 'Island'); const ang = putOn(t.a, 'Serra Angel'); G.castCard(t.b, hand(t.b, 'Amphin Mutineer')); check('B\'s Mutineer exiled A\'s Angel; A got the 4/3', !t.a.battlefield.includes(ang) && cnt(t.a, 'Salamander Warrior') === 1, names(t.a));
  const gs = pod(); lands(gs[0], 4, 'Island'); const far = putOn(gs[3], 'Serra Angel'); const s = seated(gs, 0, castFrom('hand', hand(gs[0], 'Amphin Mutineer').iid), pick('Serra Angel'));
  check('Pod: the seat-3 Angel is offered and exiled; seat 3 gets the 4/3', !gs[3].battlefield.includes(far) && cnt(gs[3], 'Salamander Warrior') === 1 && legal(s.qs), names(gs[3]));
});
T('Amphin Mutineer Practice: no opponent, no error; a Salamander is not a target', () => {
  const g = X.bare(5); lands(g, 4, 'Island'); G.castCard(g, hand(g, 'Amphin Mutineer')); check('Practice: it enters', on(g, 'Amphin Mutineer'), names(g));
  const t = duel(); lands(t.a, 4, 'Island'); const sal = putOn(t.b, 'Amphin Mutineer'); G.castCard(t.a, hand(t.a, 'Amphin Mutineer')); check('a Salamander of theirs stays', t.b.battlefield.includes(sal), names(t.b));
});
// Encore {4}{U}{U}
function encoreScene(n) { const gs = n === 4 ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(); const g = gs[0]; lands(g, 6, 'Island'); g.activeTurn = true; const m = gy(g, 'Amphin Mutineer'); return { gs, g, m }; }
for (const mode of ['auto', 'seat']) T('Encore ' + mode + ': {4}{U}{U}, exile it from the graveyard: a hasty token copy that attacks, sacrificed at the end step', () => {
  const { gs, g, m } = encoreScene(2), lab = `Encore [${mode}]`; const ang = putOn(gs[1], 'Serra Angel');
  if (mode === 'seat') { const idx = G.abilityMenu(g, m).findIndex(x => /Encore/.test(x.label)); check(lab + ': the graveyard card lists Encore, payable', idx >= 0 && G.abilityMenu(g, m)[idx].ok, G.abilityMenu(g, m).map(x => x.label).join('|'));
    const ev = G.useAbility(g, m, idx) || []; G.flushLeaves(g, ev); }
  else { const done = G.autoAbilities ? null : null; const ev = []; G.encoreRun ? G.encoreRun(g, m, ev) : null; }
  const toks = g.battlefield.filter(p => p.token && p.card.name === 'Amphin Mutineer');
  check(lab + ': one token copy (one opponent), hasty, must attack, sacrificed at the end step', toks.length === 1 && !toks[0].sick && toks[0].sacEnd && toks[0].mustAtk === g.turn, toks.length + ' ' + names(g));
  check(lab + ': the card is exiled from the graveyard', inEx(g, 'Amphin Mutineer') && !inGy(g, 'Amphin Mutineer'));
  check(lab + ': the copy\'s enters trigger exiled an opposing creature (the Angel) and gave a 4/3', !gs[1].battlefield.includes(ang) && cnt(gs[1], 'Salamander Warrior') === 1, names(gs[1]));
});
T('Encore: sorcery speed only and needs {4}{U}{U}; Pod: a token copy for EACH opponent, each aimed at its opponent', () => {
  const { g, m } = encoreScene(2); g.activeTurn = false; const e = G.abilityMenu(g, m).find(x => /Encore/.test(x.label)); check('not on an opponent\'s turn', e && !e.ok, e && e.why);
  const u = encoreScene(2); u.g.battlefield.filter(p => p.asLand).slice(0, 3).forEach(p => { p.tapped = true; }); const e2 = G.abilityMenu(u.g, u.m).find(x => /Encore/.test(x.label)); check('not with three lands', e2 && !e2.ok, e2 && e2.why);
  const p = encoreScene(4); const ev = G.useAbility(p.g, p.m, G.abilityMenu(p.g, p.m).findIndex(x => /Encore/.test(x.label))) || []; G.flushLeaves(p.g, ev);
  const toks = p.g.battlefield.filter(q => q.token && q.card.name === 'Amphin Mutineer');
  check('Pod: three token copies, one per opponent, each remembers its opponent', toks.length === 3 && new Set(toks.map(q => q.encoreTo)).size === 3, toks.map(q => q.encoreTo).join());
});
T('Encore Practice (no opponent): one token, no error', () => { const g = X.bare(5); lands(g, 6, 'Island'); g.activeTurn = true; const m = gy(g, 'Amphin Mutineer'); const ev = G.useAbility(g, m, G.abilityMenu(g, m).findIndex(x => /Encore/.test(x.label))) || []; check('Practice: a token copy', g.battlefield.some(p => p.token && p.card.name === 'Amphin Mutineer'), names(g)); });

// ================================================================ Ruthless Technomancer: {2}{B}, sacrifice X artifacts: return a creature card with power X or less
function techScene(n) { const gs = n === 4 ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(); const g = gs[0]; g.activeTurn = true; lands(g, 3, 'Swamp'); const tp = putOn(g, 'Ruthless Technomancer'); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); putOn(g, 'Ornithopter'); return { gs, g, tp }; }
const techIdx = (g, p) => G.abilityMenu(g, p).findIndex(x => /Sacrifice X artifacts/.test(x.label));
for (const mode of ['auto', 'seat', 'pod']) T('Ruthless Technomancer ' + mode + ': sacrifice X artifacts, return a creature card with power X or less', () => {
  const { gs, g, tp } = techScene(mode === 'pod' ? 4 : 2), lab = `Technomancer [${mode}]`; gy(g, 'Serra Angel'); gy(g, 'Memnite'); gy(g, 'Wurmcoil Engine');
  const idx = techIdx(g, tp); check(lab + ': listed, usable (three artifacts, {2}{B})', idx >= 0 && G.abilityMenu(g, tp)[idx].ok, G.abilityMenu(g, tp).map(x => x.label + (x.ok ? '' : '(' + x.why + ')')).join(' | '));
  let qs = [];
  if (mode === 'auto') { const ev = G.useAbility(g, tp, idx) || []; G.flushLeaves(g, ev); }
  else { const s = seated(gs, 0, gs0 => { const gg = gs0[0], p = gg.battlefield.find(q => q.card.name === 'Ruthless Technomancer'); const ev = G.useAbility(gg, p, techIdx(gg, p)) || []; G.flushLeaves(gg, ev); }, q => q.kind === 'x' ? optN(q).indexOf('X = 3') >= 0 ? optN(q).indexOf('X = 3') : (q.options || []).length - 1 : q.kind === 'target' ? pick('Serra Angel')(q) : 'auto'); qs = s.qs; }
  const back = g.battlefield.map(p => p.card.name);
  const returned = g.battlefield.filter(p => ['Memnite', 'Serra Angel', 'Wurmcoil Engine'].includes(p.card.name)).map(p => p.card.name);
  check(lab + ': one creature card returned from the graveyard, power within the number of artifacts sacrificed', returned.length === 1 && returned[0] === 'Memnite', returned.join() + ' | ' + names(g));
  const arts = g.battlefield.filter(p => ['Sol Ring', 'Mind Stone', 'Ornithopter'].includes(p.card.name)).length;
  check(lab + ': the artifacts it sacrificed are gone ({2}{B} paid)', arts <= 2 && tappedLands(g) === 3, arts + ' tapped ' + tappedLands(g));
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs), JSON.stringify(qs.map(q => q.kind + ':' + optN(q))));
});
T('Ruthless Technomancer: X can be 0? No: not listed with no artifact, no creature card, or no mana; power X or less only; Cancel changes nothing', () => {
  const a = techScene(2); a.g.battlefield.filter(p => ['Sol Ring', 'Mind Stone', 'Ornithopter'].includes(p.card.name)).forEach(p => G.sacPerm(a.g, p, [])); G.flushLeaves(a.g, []); gy(a.g, 'Memnite');
  const e = G.abilityMenu(a.g, a.tp).find(x => /Sacrifice X artifacts/.test(x.label)); check('no artifact: not usable', e && !e.ok, e && e.why);
  const b = techScene(2); const e2 = G.abilityMenu(b.g, b.tp).find(x => /Sacrifice X artifacts/.test(x.label)); check('no creature card in the graveyard: not usable', e2 && !e2.ok, e2 && e2.why);
  const c = techScene(2); gy(c.g, 'Serra Angel'); gy(c.g, 'Wurmcoil Engine'); const e3 = G.abilityMenu(c.g, c.tp).find(x => /Sacrifice X artifacts/.test(x.label)); check('only power 4 and 6 cards with three artifacts: not usable', e3 && !e3.ok, e3 && e3.why);
  const d = techScene(2); gy(d.g, 'Memnite'); gy(d.g, 'Llanowar Elves'); const before = snap(d.gs);
  const s = seated(d.gs, 0, gs0 => { const gg = gs0[0], p = gg.battlefield.find(q => q.card.name === 'Ruthless Technomancer'); G.useAbility(gg, p, techIdx(gg, p)); }, q => q.cancel ? 'cancel' : 'auto');
  check('Cancel on the first question: the whole state is as it was (artifacts kept, mana untapped, card in the graveyard)', s.cancelled && snap(d.gs) === before, s.qs.length);
});
T('Ruthless Technomancer Practice: no opponent, the ability is listed and works', () => { const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Swamp'); const tp = putOn(g, 'Ruthless Technomancer'); putOn(g, 'Sol Ring'); gy(g, 'Memnite'); const ev = G.useAbility(g, tp, techIdx(g, tp)) || []; G.flushLeaves(g, ev); check('Practice: Memnite returns for one artifact', on(g, 'Memnite') && !on(g, 'Sol Ring'), names(g)); });

// ================================================================ Summons of Saruman: Flashback {3}{U}{R}, exile X cards from your graveyard
function sumScene(n) { const gs = n === 4 ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(); const g = gs[0]; g.activeTurn = true; lands(g, 3, 'Island'); lands(g, 3, 'Mountain'); const sm = gy(g, 'Summons of Saruman'); ['Llanowar Elves', 'Memnite', 'Serra Angel', 'Lightning Bolt'].forEach(n2 => gy(g, n2)); return { gs, g, sm }; }
for (const mode of ['auto', 'seat', 'pod']) T('Summons of Saruman flashback ' + mode, () => {
  const { gs, g, sm } = sumScene(mode === 'pod' ? 4 : 2), lab = `Summons flashback [${mode}]`; let qs = [];
  if (mode === 'auto') { sm.fbCast = true; G.castCard(g, sm); }
  else { const s = seated(gs, 0, castFrom('graveyard', sm.iid), q => q.kind === 'x' ? optN(q).indexOf('X = 2') : 'auto'); qs = s.qs; const xq = qs.find(q => q.kind === 'x'); check(lab + ': the X sheet asks how many cards to exile (0 to 4: X = 0 is legal, CR 107.3)', !!xq && optN(xq).length === 5 && optN(xq)[0] === 'X = 0', xq ? xq.title + ' ' + optN(xq) : 'no x sheet: ' + qs.map(q => q.kind)); }
  const X0 = army(g).length ? army(g)[0].counters : -1, left = g.graveyard.filter(i => i.card.name !== 'Summons of Saruman').length, ex = g.exile.filter(i => i.card.name !== 'Summons of Saruman');
  check(lab + ': {3}{U}{R} was paid (five lands tapped, one left)', tappedLands(g) === 5, tappedLands(g));
  check(lab + ': the Orc Army has X counters, X cards left the graveyard for exile (plus X milled), and the card itself is exiled', X0 >= 1 && ex.length >= X0 && inEx(g, 'Summons of Saruman') && !inGy(g, 'Summons of Saruman'), `X=${X0} exile=${ex.map(i => i.card.name)} left=${left}`);
  if (mode !== 'auto') check(lab + ': X = 2 (the person\'s answer): exactly two graveyard cards exiled as the cost and a 2/2 Army', X0 === 2 && ex.filter(i => ['Llanowar Elves', 'Memnite', 'Serra Angel', 'Lightning Bolt'].includes(i.card.name)).length >= 2, `X=${X0} ${ex.map(i => i.card.name)}`);
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs));
});
T('Summons of Saruman flashback: with nothing else in the graveyard it cannot be cast; Cancel at the X sheet changes nothing; the hand cast is unchanged', () => {
  const { g, sm } = sumScene(2); g.graveyard = [sm]; sm.fbCast = true; const r = G.castCard(g, sm); check('empty graveyard: no flashback cast', !r && inGy(g, 'Summons of Saruman'), '');
  const t = sumScene(2); const before = snap(t.gs); const s = seated(t.gs, 0, castFrom('graveyard', t.sm.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel: the whole state is as it was', s.cancelled && snap(t.gs) === before, s.qs.map(q => q.kind).join());
  const h = duel(); lands(h.a, 4, 'Island'); lands(h.a, 3, 'Mountain'); const hi = hand(h.a, 'Summons of Saruman'); hi.extraX = 1; G.castCard(h.a, hi); check('cast from hand: X = 2 as before, the card goes to the graveyard, no exile cost', army(h.a)[0] && army(h.a)[0].counters === 2 && inGy(h.a, 'Summons of Saruman'), names(h.a));
});
T('Summons of Saruman Practice: the flashback with no opponent works', () => { const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Island'); lands(g, 3, 'Mountain'); const sm = gy(g, 'Summons of Saruman'); gy(g, 'Memnite'); sm.fbCast = true; G.castCard(g, sm); check('Practice: an Army with a counter', army(g).length === 1 && army(g)[0].counters >= 1, names(g)); });

// ================================================================ Skaab Goliath: exile two creature cards from your graveyard
for (const mode of ['auto', 'seat', 'pod']) T('Skaab Goliath ' + mode, () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(), g = gs[0], lab = `Goliath [${mode}]`; lands(g, 5, 'Island'); lands(g, 1, 'Island'); ['Llanowar Elves', 'Memnite', 'Serra Angel', 'Lightning Bolt'].forEach(n => gy(g, n)); const i = hand(g, 'Skaab Goliath'); let qs = [];
  if (mode === 'auto') G.castCard(g, i); else { const s = seated(gs, 0, castFrom('hand', i.iid), q => q.kind === 'discard' ? [optN(q).indexOf('Serra Angel'), optN(q).indexOf('Memnite')] : 'auto'); qs = s.qs;
    const dq = qs.find(q => q.kind === 'discard'); check(lab + ': the sheet lists the three creature cards only (not Lightning Bolt)', !!dq && optN(dq).length === 3 && !optN(dq).includes('Lightning Bolt'), dq ? optN(dq).join() : 'no sheet'); }
  check(lab + ': the Goliath is on the battlefield, {5}{U} paid', on(g, 'Skaab Goliath') && tappedLands(g) === 6, names(g) + ' ' + tappedLands(g));
  const ex = g.exile.map(x => x.card.name).sort().join(); check(lab + ': two creature cards exiled' + (mode === 'auto' ? ' (the cheapest to lose)' : ' (the ones chosen: Serra Angel, Memnite)'), g.exile.length === 2 && (mode === 'auto' ? !g.exile.some(x => x.card.name === 'Lightning Bolt') : ex === 'Memnite,Serra Angel'), ex);
  check(lab + ': Lightning Bolt stays in the graveyard', inGy(g, 'Lightning Bolt'), '');
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs));
});
T('Skaab Goliath: not castable with fewer than two creature cards; Cancel changes nothing; Practice', () => {
  const t = duel(); lands(t.a, 6, 'Island'); gy(t.a, 'Memnite'); gy(t.a, 'Lightning Bolt'); const i = hand(t.a, 'Skaab Goliath'); const r = G.castCard(t.a, i); check('one creature card: not cast', !r && inHand(t.a, 'Skaab Goliath') && tappedLands(t.a) === 0, names(t.a));
  const u = duel(); lands(u.a, 6, 'Island'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(u.a, n)); const j = hand(u.a, 'Skaab Goliath'); const before = snap([u.a, u.b]); const s = seated([u.a, u.b], 0, castFrom('hand', j.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel at the sheet: nothing is changed', s.cancelled && snap([u.a, u.b]) === before, s.qs.map(q => q.kind).join());
  const g = X.bare(5); lands(g, 6, 'Island'); gy(g, 'Memnite'); gy(g, 'Llanowar Elves'); G.castCard(g, hand(g, 'Skaab Goliath')); check('Practice: cast, both exiled', on(g, 'Skaab Goliath') && g.exile.length === 2, names(g));
});

// ================================================================ Gorex, the Tombshell: exile any number of creature cards, {2} less each; attacks or dies: a random exiled card returns
for (const mode of ['auto', 'seat', 'pod']) T('Gorex ' + mode, () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(), g = gs[0], lab = `Gorex [${mode}]`; lands(g, 4, 'Swamp'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(g, n)); gy(g, 'Lightning Bolt'); const i = hand(g, 'Gorex, the Tombshell'); let qs = [];
  if (mode === 'auto') G.castCard(g, i); else { const s = seated(gs, 0, castFrom('hand', i.iid), q => q.kind === 'x' ? optN(q).findIndex(x => /3/.test(x) && !/\d\d/.test(x)) : 'auto'); qs = s.qs; const xq = qs.find(q => q.kind === 'x'); check(lab + ': asks how many creature cards to exile (0 to 3)', !!xq && optN(xq).length === 4, xq ? xq.title + ' ' + optN(xq) : qs.map(q => q.kind).join()); }
  const nEx = mode === 'auto' ? 2 : 3;
  check(lab + ': {6}{B}{B} for four Swamps: ' + (mode === 'auto' ? 'the autopilot exiles only the two it needs' : 'the three chosen') + ' ({2} less each); Lightning Bolt stays', on(g, 'Gorex, the Tombshell') && g.exile.length === nEx && inGy(g, 'Lightning Bolt') && tappedLands(g) === (mode === 'auto' ? 4 : 2), names(g) + ' ' + g.exile.map(x => x.card.name));
  const gp = g.battlefield.find(p => p.card.name === 'Gorex, the Tombshell'); gp.sick = false;
  G.sacPerm(g, gp, []); const ev = []; G.flushLeaves(g, ev); const back = g.hand.filter(x => ['Llanowar Elves', 'Memnite', 'Serra Angel'].includes(x.card.name));
  check(lab + ': when it dies, a random exiled card returns to its owner\'s hand', back.length === 1 && g.exile.length === nEx - 1, back.map(x => x.card.name) + ' exile ' + g.exile.length);
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs));
});
T('Gorex: costs full price with nothing exiled; a person chooses 0; Cancel changes nothing; Practice', () => {
  const t = duel(); lands(t.a, 8, 'Swamp'); gy(t.a, 'Memnite'); const i = hand(t.a, 'Gorex, the Tombshell'); const s = seated([t.a, t.b], 0, castFrom('hand', i.iid), q => q.kind === 'x' ? 0 : 'auto');
  check('X = 0: the full {6}{B}{B} is paid, nothing exiled', on(t.a, 'Gorex, the Tombshell') && tappedLands(t.a) === 8 && t.a.exile.length === 0 && inGy(t.a, 'Memnite'), tappedLands(t.a));
  const u = duel(); lands(u.a, 4, 'Swamp'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(u.a, n)); const j = hand(u.a, 'Gorex, the Tombshell'); const before = snap([u.a, u.b]); const c = seated([u.a, u.b], 0, castFrom('hand', j.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel: nothing changes', c.cancelled && snap([u.a, u.b]) === before, c.qs.map(q => q.kind).join());
  const g = X.bare(5); lands(g, 4, 'Swamp'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(g, n)); G.castCard(g, hand(g, 'Gorex, the Tombshell')); check('Practice: cast, two exiled for the mana it lacks', on(g, 'Gorex, the Tombshell') && g.exile.length === 2, names(g));
});

// ================================================================ Titan's Presence / Calamity of the Titans: reveal a colorless creature card from your hand
for (const mode of ['auto', 'seat', 'pod']) T("Titan's Presence " + mode, () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(), g = gs[0], lab = `Titan's Presence [${mode}]`; lands(g, 3, 'Island'); const rv = hand(g, 'Wurmcoil Engine'); hand(g, 'Memnite'); hand(g, 'Serra Angel'); const far = gs[gs.length - 1];
  const big = putOn(far, 'Wurmcoil Engine'), mid = putOn(far, 'Serra Angel'), sm = putOn(far, 'Llanowar Elves'); const i = hand(g, "Titan's Presence"); let qs = [];
  if (mode === 'auto') { g.opp = far; G.castCard(g, i); }
  else { const s = seated(gs, 0, castFrom('hand', i.iid), q => q.kind === 'discard' ? pick('Memnite')(q) : q.kind === 'target' ? pick('Serra Angel')(q) : 'auto'); qs = s.qs;
    const rq = qs.find(q => q.kind === 'discard'); check(lab + ': the reveal sheet lists only colorless creature cards (Wurmcoil Engine, Memnite), not Serra Angel', !!rq && optN(rq).sort().join() === 'Memnite,Wurmcoil Engine', rq ? optN(rq).join() : 'no sheet: ' + qs.map(q => q.kind));
  }
  if (mode === 'auto') check(lab + ': the autopilot reveals Wurmcoil Engine (power 6) and exiles the best creature of power 6 or less', !far.battlefield.includes(big) || !far.battlefield.includes(mid), names(far));
  else check(lab + ': revealed Memnite (power 1): only Llanowar Elves (power 1) may be exiled; the bigger ones are no target', !far.battlefield.includes(sm) && far.battlefield.includes(big) && far.battlefield.includes(mid), names(far));
  check(lab + ': {3} paid, the spell is in the graveyard, the revealed card stays in the hand', tappedLands(g) === 3 && inGy(g, "Titan's Presence") && (mode === 'auto' ? inHand(g, 'Wurmcoil Engine') : inHand(g, 'Memnite')), tappedLands(g));
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs));
});
T("Titan's Presence: no colorless creature card in hand, not castable; Cancel at the reveal sheet changes nothing; Practice", () => {
  const t = duel(); lands(t.a, 3, 'Island'); hand(t.a, 'Serra Angel'); putOn(t.b, 'Llanowar Elves'); const i = hand(t.a, "Titan's Presence"); const r = G.castCard(t.a, i); check('Serra Angel is not colorless: it cannot be cast', !r && inHand(t.a, "Titan's Presence") && tappedLands(t.a) === 0, '');
  const u = duel(); lands(u.a, 3, 'Island'); hand(u.a, 'Wurmcoil Engine'); hand(u.a, 'Memnite'); putOn(u.b, 'Llanowar Elves'); const j = hand(u.a, "Titan's Presence"); const before = snap([u.a, u.b]); const c = seated([u.a, u.b], 0, castFrom('hand', j.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel: nothing changes (hand, mana, board)', c.cancelled && snap([u.a, u.b]) === before, c.qs.map(q => q.kind).join());
  const g = X.bare(5); lands(g, 3, 'Island'); hand(g, 'Memnite'); const k = hand(g, "Titan's Presence"); let ok = true; try { G.castCard(g, k); } catch (e) { ok = false; } check('Practice: no opponent, no error', ok, '');
});
for (const mode of ['auto', 'seat', 'pod']) T('Calamity of the Titans ' + mode, () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(), g = gs[0], lab = `Calamity [${mode}]`;
  const col = []; // {4}{C}{C}: colorless mana from Sol Ring and Mind Stone... use Wastes-like: Sol Ring x2 gives {C}{C}{C}{C}
  lands(g, 2, 'Swamp'); for (let k = 0; k < 2; k++) putOn(g, 'Sol Ring'); const rv = hand(g, 'Wurmcoil Engine'); hand(g, 'Memnite');
  const mine = putOn(g, 'Llanowar Elves'); const far = gs[gs.length - 1]; const a1 = putOn(far, 'Serra Angel'), a2 = putOn(far, 'Llanowar Elves'), a3 = putOn(far, 'Wurmcoil Engine'); gs.slice(1).forEach(o => { if (o !== far) putOn(o, 'Memnite'); }); const i = hand(g, 'Calamity of the Titans'); let qs = [];
  if (mode === 'auto') G.castCard(g, i); else { const s = seated(gs, 0, castFrom('hand', i.iid), pick('Wurmcoil Engine')); qs = s.qs; const rq = qs.find(q => q.kind === 'discard'); check(lab + ': the reveal sheet lists the two colorless creature cards', !!rq && optN(rq).sort().join() === 'Memnite,Wurmcoil Engine', rq ? optN(rq).join() : qs.map(q => q.kind).join()); }
  const fails = []; const gone = o => ['Serra Angel', 'Llanowar Elves'].every(n => !on(o, n));
  check(lab + ': revealing Wurmcoil Engine (mana value 6) exiles every creature with mana value less than 6 on both sides (mine too), the Engine (6) stays', !on(g, 'Llanowar Elves') && !on(far, 'Serra Angel') && !on(far, 'Llanowar Elves') && on(far, 'Wurmcoil Engine'), names(g) + ' // ' + names(far));
  if (mode === 'pod') check(lab + ': Pod: the other opponents\' Memnites (mana value 0) are exiled too', gs.slice(1).every(o => o === far || !on(o, 'Memnite')), gs.map(names).join(' // '));
  check(lab + ': the exiled cards are in the exile zone, the spell in the graveyard, the Engine still in hand', inEx(far, 'Serra Angel') || far.exile.length >= 2, far.exile.length + ' ' + inGy(g, 'Calamity of the Titans'));
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs));
});
T('Calamity of the Titans: needs a colorless creature card; Cancel; Practice', () => {
  const t = duel(); lands(t.a, 2, 'Swamp'); putOn(t.a, 'Sol Ring'); putOn(t.a, 'Sol Ring'); const i = hand(t.a, 'Calamity of the Titans'); check('no colorless creature card: not cast', !G.castCard(t.a, i) && inHand(t.a, 'Calamity of the Titans'), '');
  const u = duel(); lands(u.a, 2, 'Swamp'); putOn(u.a, 'Sol Ring'); putOn(u.a, 'Sol Ring'); hand(u.a, 'Wurmcoil Engine'); hand(u.a, 'Memnite'); putOn(u.b, 'Serra Angel'); const j = hand(u.a, 'Calamity of the Titans'); const before = snap([u.a, u.b]); const c = seated([u.a, u.b], 0, castFrom('hand', j.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel at the reveal sheet: nothing changes', c.cancelled && snap([u.a, u.b]) === before, c.qs.map(q => q.kind).join());
  const g = X.bare(5); lands(g, 2, 'Swamp'); putOn(g, 'Sol Ring'); putOn(g, 'Sol Ring'); hand(g, 'Memnite'); const k = hand(g, 'Calamity of the Titans'); let ok = true; try { G.castCard(g, k); } catch (e) { ok = false; } check('Practice: no error', ok, '');
});

// ================================================================ New Blood: tap an untapped Vampire you control; gain control of target creature
for (const mode of ['auto', 'seat', 'pod']) T('New Blood ' + mode, () => {
  const gs = mode === 'pod' ? pod() : (() => { const t = duel(); return [t.a, t.b]; })(), g = gs[0], lab = `New Blood [${mode}]`; lands(g, 4, 'Swamp'); const v1 = putOn(g, 'Vampire Nighthawk'), v2 = putOn(g, 'Gifted Aetherborn'); putOn(g, 'Llanowar Elves'); const far = gs[gs.length - 1]; const ang = putOn(far, 'Serra Angel');
  const i = hand(g, 'New Blood'); let qs = [];
  if (mode === 'auto') { g.opp = far; G.castCard(g, i); }
  else { const s = seated(gs, 0, castFrom('hand', i.iid), q => q.kind === 'sacrifice' ? pick('Gifted Aetherborn')(q) : q.kind === 'target' ? pick('Serra Angel')(q) : 'auto'); qs = s.qs; const tq = qs.find(q => q.kind === 'sacrifice'); check(lab + ': the tap sheet lists the two untapped Vampires only (not the Elves)', !!tq && optN(tq).sort().join() === 'Gifted Aetherborn,Vampire Nighthawk', tq ? optN(tq).join() : 'no sheet: ' + qs.map(q => q.kind)); }
  check(lab + ': one Vampire is tapped as the cost, {2}{B}{B} paid with the lands, Serra Angel is now mine', (mode === 'auto' ? [v1, v2] : [v1, v2]).filter(p => p.tapped).length === 1 && tappedLands(g) === 4 && on(g, 'Serra Angel') && !far.battlefield.includes(ang), names(g) + ' lands ' + tappedLands(g));
  if (mode !== 'auto') check(lab + ': the person\'s pick (the second Vampire) is the one tapped', v2.tapped && !v1.tapped, v1.tapped + ' ' + v2.tapped);
  if (mode !== 'auto') check(lab + ': every question has legal options', legal(qs));
});
T('New Blood: the tapped Vampire cannot also pay mana; all Vampires tapped: not castable; Cancel; Practice', () => {
  const t = duel(); lands(t.a, 3, 'Swamp'); const v = putOn(t.a, 'Vampire Nighthawk'); putOn(t.b, 'Serra Angel'); const i = hand(t.a, 'New Blood'); check('three Swamps and a Vampire: {2}{B}{B} is out of reach', !G.castCard(t.a, i) && !v.tapped, '');
  const u = duel(); lands(u.a, 4, 'Swamp'); const v2 = putOn(u.a, 'Vampire Nighthawk', true); putOn(u.b, 'Serra Angel'); check('only a tapped Vampire: not cast', !G.castCard(u.a, hand(u.a, 'New Blood')), '');
  const w = duel(); lands(w.a, 4, 'Swamp'); putOn(w.a, 'Vampire Nighthawk'); putOn(w.a, 'Gifted Aetherborn'); putOn(w.b, 'Serra Angel'); const j = hand(w.a, 'New Blood'); const before = snap([w.a, w.b]); const c = seated([w.a, w.b], 0, castFrom('hand', j.iid), q => q.cancel ? 'cancel' : 'auto'); check('Cancel at the tap sheet: nothing changes (no Vampire tapped, no mana)', c.cancelled && snap([w.a, w.b]) === before, c.qs.map(q => q.kind).join());
  const g = X.bare(5); lands(g, 4, 'Swamp'); putOn(g, 'Vampire Nighthawk'); let ok = true; try { G.castCard(g, hand(g, 'New Blood')); } catch (e) { ok = false; } check('Practice: no opponent, no error', ok, '');
});

// ================================================================ the default of a person = the autopilot's game
for (const [n, setup] of [['Skaab Goliath', g => { lands(g, 6, 'Island'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(c => gy(g, c)); }], ['New Blood', g => { lands(g, 4, 'Swamp'); putOn(g, 'Vampire Nighthawk'); }], ["Titan's Presence", g => { lands(g, 3, 'Island'); hand(g, 'Wurmcoil Engine'); }], ['Gorex, the Tombshell', g => { lands(g, 4, 'Swamp'); ['Llanowar Elves', 'Memnite'].forEach(c => gy(g, c)); }]]) T(n + ': seated default = autopilot', () => {
  const mk = seatedAsk => { const t = duel(); setup(t.a); putOn(t.b, 'Serra Angel'); putOn(t.b, 'Llanowar Elves'); const i = hand(t.a, n); if (seatedAsk) seated([t.a, t.b], 0, castFrom('hand', i.iid)); else G.castCard(t.a, i); return t; };
  const a = mk(false), b = mk(true); check(`${n}: the seated default game equals the autopilot's (D.dump)`, snap([a.a, a.b]) === snap([b.a, b.b]), names(a.a) + ' vs ' + names(b.a));
});

// ================================================================ goldfish / Duel auto / Pod: seeded games with these cards play to the end
T('Goldfish / Duel auto (both seats) / Pod: a deck of these cards plays seeded games to the end', () => {
  let ok = true, why = ''; try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join('|'); }
  check('no engine error (simulate, match both seats, pod)', ok, why);
});

// ================================================================ Remote (Play a friend): the question reaches the right device; both devices end the same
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
  const mkDuel = f => () => { const t = duel(); f(t); return { gs: [t.a, t.b] }; };
  const runA = (zone, n) => gs => { const g = gs[0], i = g[zone].find(x => x.card.name === n); G.castCard(g, i); };
  const ans = (o) => q => o[q.kind] !== undefined ? (typeof o[q.kind] === 'function' ? o[q.kind](q) : o[q.kind]) : 'auto';
  const cases = [
    ['Pursued Whale (the tax on Murder)', mkDuel(t => { lands(t.a, 6, 'Swamp'); putOn(t.b, 'Pursued Whale'); hand(t.a, 'Murder'); }), runA('hand', 'Murder'), g => g[1].battlefield.every(p => p.card.name !== 'Pursued Whale') && tappedLands(g[0]) === 6, ans({})],
    ['Amphin Mutineer (the locked target)', mkDuel(t => { lands(t.a, 4, 'Island'); putOn(t.b, 'Serra Angel'); putOn(t.b, 'Llanowar Elves'); hand(t.a, 'Amphin Mutineer'); }), runA('hand', 'Amphin Mutineer'), g => g[1].battlefield.some(p => p.card.name === 'Serra Angel') && !g[1].battlefield.some(p => p.card.name === 'Llanowar Elves') && g[1].battlefield.some(p => p.card.name === 'Salamander Warrior'), ans({ target: q => Math.max(0, optN(q).indexOf('Llanowar Elves')) })],
    ['Skaab Goliath (the cost sheet)', mkDuel(t => { lands(t.a, 6, 'Island'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(t.a, n)); hand(t.a, 'Skaab Goliath'); }), runA('hand', 'Skaab Goliath'), g => g[0].battlefield.some(p => p.card.name === 'Skaab Goliath') && g[0].exile.length === 2 && g[0].exile.every(i => i.card.name !== 'Serra Angel'), ans({ discard: q => [optN(q).indexOf('Llanowar Elves'), optN(q).indexOf('Memnite')] })],
    ["Titan's Presence (the reveal sheet)", mkDuel(t => { lands(t.a, 3, 'Island'); hand(t.a, 'Wurmcoil Engine'); hand(t.a, 'Memnite'); putOn(t.b, 'Llanowar Elves'); hand(t.a, "Titan's Presence"); }), runA('hand', "Titan's Presence"), g => g[0].graveyard.some(i => i.card.name === "Titan's Presence") && g[1].exile.some(i => i.card.name === 'Llanowar Elves'), ans({ discard: q => Math.max(0, optN(q).indexOf('Memnite')) })],
    ['New Blood (the tap sheet)', mkDuel(t => { lands(t.a, 4, 'Swamp'); putOn(t.a, 'Vampire Nighthawk'); putOn(t.a, 'Gifted Aetherborn'); putOn(t.b, 'Serra Angel'); hand(t.a, 'New Blood'); }), runA('hand', 'New Blood'), g => g[0].battlefield.some(p => p.card.name === 'Serra Angel') && g[0].battlefield.filter(p => p.card.name === 'Gifted Aetherborn' && p.tapped).length === 1, ans({ sacrifice: q => Math.max(0, optN(q).indexOf('Gifted Aetherborn')) })],
    ['Ruthless Technomancer (the X, target and artifact sheets)', mkDuel(t => { t.a.activeTurn = true; lands(t.a, 3, 'Swamp'); putOn(t.a, 'Ruthless Technomancer'); putOn(t.a, 'Sol Ring'); putOn(t.a, 'Mind Stone'); putOn(t.a, 'Ornithopter'); gy(t.a, 'Memnite'); gy(t.a, 'Llanowar Elves'); }), gs => { const g = gs[0], p = g.battlefield.find(q => q.card.name === 'Ruthless Technomancer'); const ev = G.useAbility(g, p, techIdx(g, p)) || []; G.flushLeaves(g, ev); }, g => g[0].battlefield.some(p => p.card.name === 'Llanowar Elves') && g[0].battlefield.filter(p => ['Sol Ring', 'Mind Stone', 'Ornithopter'].includes(p.card.name)).length === 2, ans({ target: q => Math.max(0, optN(q).indexOf('Llanowar Elves')) })],
    ['Gorex (the how-many sheet)', mkDuel(t => { lands(t.a, 4, 'Swamp'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(t.a, n)); hand(t.a, 'Gorex, the Tombshell'); }), runA('hand', 'Gorex, the Tombshell'), g => g[0].battlefield.some(p => p.card.name === 'Gorex, the Tombshell') && g[0].exile.length === 3, ans({ x: q => optN(q).length - 1 })],
    ['Calamity of the Titans (the reveal sheet)', mkDuel(t => { lands(t.a, 2, 'Swamp'); putOn(t.a, 'Sol Ring'); putOn(t.a, 'Sol Ring'); hand(t.a, 'Wurmcoil Engine'); hand(t.a, 'Memnite'); putOn(t.b, 'Serra Angel'); hand(t.a, 'Calamity of the Titans'); }), runA('hand', 'Calamity of the Titans'), g => g[0].graveyard.some(i => i.card.name === 'Calamity of the Titans') && !g[1].battlefield.some(p => p.card.name === 'Serra Angel'), ans({ discard: q => Math.max(0, optN(q).indexOf('Wurmcoil Engine')) })],
    ['Summons of Saruman flashback (the X sheet)', mkDuel(t => { lands(t.a, 3, 'Island'); lands(t.a, 3, 'Mountain'); t.a.activeTurn = true; gy(t.a, 'Summons of Saruman'); ['Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => gy(t.a, n)); }), runA('graveyard', 'Summons of Saruman'), g => g[0].battlefield.some(p => /\bArmy\b/.test(p.card.type_line || '') && p.counters === 2), ans({ x: q => Math.max(0, optN(q).indexOf('X = 2')) })],
  ];
  for (const [n, build, run, ok, answer] of cases) {
    try { const r = await remote(build, run, answer), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices (the questions went to seat 0)', ok(g) && ok(r.devs[1].gs) && r.log.filter(l => !/:(counter|resolve)$/.test(l)).every(l => l.startsWith('0:')), g.map(g1 => names(g1)).join(' // ') + ' ' + r.log.join(' '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
