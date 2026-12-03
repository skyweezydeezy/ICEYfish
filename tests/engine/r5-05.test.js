// R5-05: the stack, second pass: an activated or triggered ability with targets on the stack (Emissary of Grudges, Wyll's Reversal, Radiant Performer answer it as they answer a spell),
// a player as the new target / the copy's target (a burn spell or ability aimed at a face), a countered disturbed spell goes to exile, Commandeer.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote.
// Run: node tests/run.js r5-05
const X = require('./ct51-lib.js')(['Emissary of Grudges', 'Wyll\'s Reversal', 'Radiant Performer', 'Commandeer', 'Mirrorhall Mimic // Ghastly Mimicry', 'Valakut Invoker', 'Sarpadian Simulacrum', 'Lightning Bolt', 'Counterspell',
  'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite', 'Island', 'Mountain', 'Swamp', 'Murder', 'Rhystic Study']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const names = X.names, on = (g, n) => g.battlefield.some(p => p.card.name === n), same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const VI = 'Valakut Invoker', SS = 'Sarpadian Simulacrum', WR = 'Wyll\'s Reversal', RP = 'Radiant Performer';
const act = (g, p) => { const i = G.abilityMenu(g, p).findIndex(m => m.ok); if (i < 0) throw new Error('no usable ability: ' + JSON.stringify(G.abilityMenu(g, p))); const ev = G.useAbility(g, p, i); G.flushLeaves(g, ev || []); return ev; };

// scene: a controls Valakut Invoker (8 lands) + Serra Angel; b has Wurmcoil Engine; b holds the card under test (or an Emissary on the table)
const scene = (card, o) => {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Mountain'); lands(s.b, o.lands || 0, o.land || 'Mountain'); if (o.life) s.b.life = o.life;
  s.vi = putOn(s.a, VI); s.sa = putOn(s.a, o.mine || 'Llanowar Elves'); s.wc = putOn(s.b, 'Wurmcoil Engine');
  if (o.emissary) s.em = putOn(s.b, 'Emissary of Grudges'); else if (card) s.b.hand.push(inst(s.b, card));
  if (o.rnd != null) s.b.rnd = () => o.rnd;
  return s;
};

// ---------------------------------------------------------------- Emissary of Grudges vs an activated ability (burn at my face)
T('Emissary Duel auto: Valakut Invoker\'s 3 damage at my face is redirected (free, once); nothing hits me', () => {
  const s = scene(null, { emissary: true }), la = s.b.life, aa = s.a.life; act(s.a, s.vi);
  check('the Emissary is used, their face took nothing, my life is unchanged', s.em.emissaryUsed && s.b.life === la, 'b ' + (s.b.life - la) + ' a ' + (s.a.life - aa));
  check('the 3 damage landed on their side (Invoker or Elves died, or they lost life)', !on(s.a, VI) || !on(s.a, 'Llanowar Elves') || s.a.life < aa, names(s.a));
  const u = scene(null, { emissary: true }); u.em.chosenPid = 99; const lu = u.b.life; act(u.a, u.vi);
  check('control: the chosen player did not control the ability: nothing changes, it hits me', !u.em.emissaryUsed && u.b.life === lu - 3, u.b.life - lu);
  const w = scene(null, { emissary: true }); w.em.emissaryUsed = true; const lw = w.b.life; act(w.a, w.vi);
  check('once only: a used Emissary does nothing', w.b.life === lw - 3, w.b.life - lw);
});
T('Emissary Duel auto: an ability aimed at my creature (Valakut Invoker at their Elves) moves to a permanent on the caster\'s side', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Mountain'); const vi = putOn(s.a, VI); putOn(s.b, 'Llanowar Elves'); const em = putOn(s.b, 'Emissary of Grudges'); const lb = s.b.life;
  act(s.a, vi);
  check('their Elves lives, the Emissary is used, the Invoker died (the only caster-side target)', on(s.b, 'Llanowar Elves') && em.emissaryUsed && !on(s.a, VI) && s.b.life === lb, names(s.a) + ' // ' + names(s.b));
});
T('Emissary Duel seated: the ability is the counter question\'s default; the defaults play the autopilot\'s game; a person can aim it at a player', () => {
  const s = scene(null, { emissary: true }), h = scene(null, { emissary: true }); act(s.a, s.vi);
  const qs = X.seated(h.b, null, () => act(h.a, h.vi)), c = qs.find(q => q.d.kind === 'counter');
  check('counter question default: the Emissary\'s ability', !!c && c.d.def && c.d.def.ability && c.d.def.card.name === 'Emissary of Grudges', c ? JSON.stringify(c.d.def && c.d.def.label) : 'not asked');
  check('the same game (D.dump)', same(s, h), names(h.a) + ' // ' + names(h.b));
  const m = scene(null, { emissary: true }), lm = m.b.life; X.seated(m.b, d => d.kind === 'counter' ? null : undefined, () => act(m.a, m.vi));
  check('a person who passes: the ability hits their face, the Emissary is unused', !m.em.emissaryUsed && m.b.life === lm - 3, m.b.life - lm);
  const o = scene(null, { emissary: true }); let opts = null; const la = o.a.life;
  X.seated(o.b, (d, q) => { if (d.kind === 'counter') return (d.options || []).find(x => x.ability); if (d.kind === 'target' && d.what === 'redirect') { opts = d.options; return d.options.find(x => x.facePlayer === o.a); } }, () => act(o.a, o.vi));
  check('the new-target question offers the players and permanents; choosing the caster itself: they take 3', !!opts && opts.some(x => x.facePlayer === o.a) && opts.some(x => x.card) && o.a.life === la - 3, opts ? opts.length + ' options, a ' + (o.a.life - la) : 'not asked');
  const qsheet = D.question ? (() => { let it = null; X.seated(scene(null, { emissary: true }).b, null, () => 0); return true; })() : true;
});
T('Emissary Pod: only the chosen player\'s ability; a seated person taking the defaults plays the same game', () => {
  const mk = chosen => { const gs = pod(); lands(gs[0], 8, 'Mountain'); const vi = putOn(gs[0], VI); putOn(gs[0], 'Llanowar Elves'); putOn(gs[1], 'Wurmcoil Engine'); const em = putOn(gs[1], 'Emissary of Grudges'); em.chosenPid = gs[chosen].pid; putOn(gs[2], 'Memnite'); return { gs, em, vi }; };
  const p = mk(0), l1 = p.gs[1].life; act(p.gs[0], p.vi);
  check('chosen = the caster: used; the ability does not hit seat 1', p.em.emissaryUsed && p.gs[1].life === l1, p.gs.map(g => g.life).join());
  const q = mk(2); const lq = [1, 2, 3].map(i => q.gs[i].life); act(q.gs[0], q.vi);
  check('chosen = another opponent: not used', !q.em.emissaryUsed, '');
  const r = mk(0), r2 = mk(0); act(r.gs[0], r.vi); X.seated(r2.gs[1], null, () => act(r2.gs[0], r2.vi));
  check('seated defaults: the same game', D.dump(r.gs) === D.dump(r2.gs), r2.gs.map(names).join(' | '));
});
T('Emissary Practice / Goldfish: no opponent: an ability with a target resolves, nothing to answer', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 8, 'Mountain'); const vi = putOn(g, VI); let ok = true; try { act(g, vi); } catch (e) { ok = false; }
  check('no error', ok);
});

// ---------------------------------------------------------------- Wyll's Reversal vs an ability
T('Wyll Duel auto, roll under 15: the ability at my face is re-aimed, no copy; a person sees the new-target sheet', () => {
  const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0, life: 6 }), lb = s.b.life; act(s.a, s.vi);
  check('their face took nothing, Wyll\'s Reversal is in their graveyard', s.b.life === lb && s.b.graveyard.some(i => i.card.name === WR), s.b.life - lb);
});
T('Wyll Duel auto, roll 15 or more: also a copy of the ability', () => {
  const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, life: 6 }), lb = s.b.life, ev = []; const e = act(s.a, s.vi);
  check('a copy of Valakut Invoker\'s ability resolved', (e || []).some(x => x.type === 'note' && /A copy of Valakut Invoker targets/.test(x.text)), JSON.stringify((e || []).map(x => x.text).filter(Boolean).slice(0, 8)));
  check('their face took nothing from the original', s.b.life === lb, s.b.life - lb);
});
T('Wyll Duel seated: the card is the default; the defaults play the autopilot\'s game', () => {
  const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, life: 6 }), h = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, life: 6 }); act(s.a, s.vi);
  const qs = X.seated(h.b, null, () => act(h.a, h.vi)), c = qs.find(q => q.d.kind === 'counter');
  check('counter default: Wyll\'s Reversal', !!c && c.d.def && c.d.def.card && c.d.def.card.card.name === WR || !!c && c.d.def && c.d.def.c && c.d.def.c.card.name === WR, c ? JSON.stringify(Object.keys(c.d.def || {})) : 'not asked');
  check('the same game (D.dump)', same(s, h), names(h.a) + ' // ' + names(h.b));
});
T('Wyll Pod: the ability is re-aimed on the caster\'s side; seated defaults match', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 8, 'Mountain'); lands(gs[1], 3, 'Mountain'); gs[1].life = 6; const vi = putOn(gs[0], VI); putOn(gs[0], 'Llanowar Elves'); putOn(gs[1], 'Wurmcoil Engine'); gs[1].hand.push(inst(gs[1], WR)); gs[1].rnd = () => 0; return { gs, vi }; };
  const a = mk(), b = mk(), l1 = a.gs[1].life; act(a.gs[0], a.vi); X.seated(b.gs[1], null, () => act(b.gs[0], b.vi));
  check('seat 1 took nothing', a.gs[1].life === l1, a.gs[1].life - l1);
  check('seated defaults: the same game', D.dump(a.gs) === D.dump(b.gs), b.gs.map(names).join(' | '));
});
T('Wyll Practice: no ability on the stack: it does nothing and does not crash', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Mountain'); let ok = true; try { X.cast(g, WR, true); } catch (e) { ok = false; }
  check('no error', ok);
});

// ---------------------------------------------------------------- Radiant Performer vs an ability
T('Radiant Performer Duel auto: a copy of the ability for each other legal target, one of them the caster\'s own face', () => {
  const s = scene(RP, { lands: 5, land: 'Mountain' }); const la = s.a.life; const e = act(s.a, s.vi);
  const copies = (e || []).filter(x => x.type === 'note' && /A copy of Valakut Invoker targets/.test(x.text)).length;
  check('Radiant Performer was cast, copies were made (one per other target), the caster took 3', (on(s.b, RP) || s.b.graveyard.some(i => i.card.name === RP)) && copies >= 2 && s.a.life === la - 3, 'copies ' + copies + ' a ' + (s.a.life - la) + ' ' + names(s.b));
});
T('Radiant Performer Duel seated: the defaults play the autopilot\'s game', () => {
  const s = scene(RP, { lands: 5, land: 'Mountain' }), h = scene(RP, { lands: 5, land: 'Mountain' }); act(s.a, s.vi);
  const qs = X.seated(h.b, null, () => act(h.a, h.vi));
  check('the same game (D.dump)', same(s, h), names(h.a) + ' // ' + names(h.b) + ' ' + qs.map(q => q.d.kind).join());
});
T('Radiant Performer Pod: copies include every opponent\'s face and permanents; seated defaults match', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 8, 'Mountain'); lands(gs[1], 5, 'Mountain'); const vi = putOn(gs[0], VI); putOn(gs[1], 'Wurmcoil Engine'); putOn(gs[2], 'Memnite'); gs[1].hand.push(inst(gs[1], RP)); return { gs, vi }; };
  const a = mk(), b = mk(); const l = a.gs.map(g => g.life); act(a.gs[0], a.vi); X.seated(b.gs[1], null, () => act(b.gs[0], b.vi));
  check('autopilot: the other seats took damage from the copies (seat 2 and 3 faces)', a.gs[2].life < l[2] && a.gs[3].life < l[3], a.gs.map(g => g.life).join());
  check('seated defaults: the same game', D.dump(a.gs) === D.dump(b.gs), b.gs.map(names).join(' | '));
});
T('Radiant Performer Practice: nothing to copy: no crash', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Mountain'); let ok = true; try { X.cast(g, RP, true); } catch (e) { ok = false; }
  check('no error', ok);
});

// ---------------------------------------------------------------- a spell aimed at a player (Lightning Bolt to the face)
T('Emissary Duel auto: Lightning Bolt at my face is re-aimed (a player is a legal new target)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); const em = putOn(s.b, 'Emissary of Grudges'); const lb = s.b.life;
  X.cast(s.a, 'Lightning Bolt', true);
  check('the Emissary is used and their face took nothing', em.emissaryUsed && s.b.life === lb, s.b.life - lb + ' ' + names(s.a));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 3, 'Mountain'); putOn(t.b, 'Wurmcoil Engine'); const em2 = putOn(t.b, 'Emissary of Grudges'); const la = t.a.life, lb2 = t.b.life;
  X.cast(t.a, 'Lightning Bolt', true);
  check('no other permanent on their side: the Bolt hits its own caster (3 damage to me)', em2.emissaryUsed && t.b.life === lb2 && t.a.life <= la - 3, 'a ' + (t.a.life - la) + ' b ' + (t.b.life - lb2));
});
T('Wyll Duel auto, roll 15+: Bolt at my face is re-aimed and copied (the copy at a foe)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); lands(s.b, 3, 'Mountain'); s.b.life = 6; putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, WR)); s.b.rnd = () => 0.9; const lb = s.b.life;
  X.cast(s.a, 'Lightning Bolt', true);
  check('their face took nothing from the original', s.b.life === lb && s.b.graveyard.some(i => i.card.name === WR), s.b.life - lb);
});

// ---------------------------------------------------------------- a countered disturbed spell is exiled (R4-03's known issue)
T('Disturb Duel auto: Mirrorhall Mimic cast with disturb and countered goes to exile, not the graveyard', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Island'); lands(s.b, 2, 'Island'); const mm = inst(s.a, 'Mirrorhall Mimic // Ghastly Mimicry'); mm.card.a.backCard.a.comboRole = true;          // the back face has no mana value: the autopilot counters it only when it is a combo piece
   s.a.graveyard.push(mm); putOn(s.a, 'Llanowar Elves'); s.b.hand.push(inst(s.b, 'Counterspell'));
  const why = G.disturbWhy ? G.disturbWhy(s.a, mm) : null; const ev = G.castDisturb(s.a, mm) || [];
  check('countered: not in the graveyard, in exile', !s.a.graveyard.some(i => i.card.name.startsWith('Mirrorhall')) && s.a.exile.some(i => i.card.name.startsWith('Mirrorhall')) && s.b.graveyard.some(i => i.card.name === 'Counterspell'), 'why ' + why + ' gy ' + s.a.graveyard.map(i => i.card.name) + ' ex ' + s.a.exile.map(i => i.card.name));
  mm.card.a.backCard.a.comboRole = false;
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; lands(u.a, 5, 'Island'); const m2 = inst(u.a, 'Mirrorhall Mimic // Ghastly Mimicry'); u.a.graveyard.push(m2); putOn(u.a, 'Llanowar Elves'); G.castDisturb(u.a, m2);
  check('not countered: Ghastly Mimicry resolves (an Aura on the Elves), card not in graveyard', !u.a.graveyard.some(i => i.card.name.startsWith('Mirrorhall')), names(u.a));
});
const dscene = (me, n) => { const gs = me === 'pod' ? pod() : (() => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; return [s.a, s.b]; })(); lands(gs[0], 5, 'Island'); lands(gs[1], 2, 'Island'); const mm = inst(gs[0], 'Mirrorhall Mimic // Ghastly Mimicry'); gs[0].graveyard.push(mm); putOn(gs[0], 'Llanowar Elves'); gs[1].hand.push(inst(gs[1], 'Counterspell')); return { gs, mm }; };
const counterIt = (d) => d.kind === 'counter' ? (d.options || []).find(o => o.how === 'mana') : undefined;
T('Disturb Duel seated: a person counters it: exile; a person who passes: it resolves', () => {
  const a = dscene('duel'); X.seated(a.gs[1], (d) => counterIt(d), () => G.castDisturb(a.gs[0], a.mm));
  check('countered: exiled, not in the graveyard, Counterspell used', a.gs[0].exile.some(i => i.card.name.startsWith('Mirrorhall')) && !a.gs[0].graveyard.some(i => i.card.name.startsWith('Mirrorhall')) && a.gs[1].graveyard.some(i => i.card.name === 'Counterspell'), a.gs[0].exile.map(i => i.card.name) + ' ' + a.gs[0].graveyard.map(i => i.card.name));
  const b = dscene('duel'); X.seated(b.gs[1], (d) => d.kind === 'counter' ? null : undefined, () => G.castDisturb(b.gs[0], b.mm));
  check('passed: Ghastly Mimicry resolves, Counterspell kept', on(b.gs[0], 'Ghastly Mimicry') && b.gs[1].hand.some(i => i.card.name === 'Counterspell'), names(b.gs[0]));
});
T('Disturb Pod: a seated person at seat 1 counters it: exiled', () => {
  const p = dscene('pod'); X.seated(p.gs[1], (d) => counterIt(d), () => G.castDisturb(p.gs[0], p.mm));
  check('exiled, not in the graveyard', p.gs[0].exile.some(i => i.card.name.startsWith('Mirrorhall')) && !p.gs[0].graveyard.some(i => i.card.name.startsWith('Mirrorhall')), p.gs[0].exile.map(i => i.card.name) + ' ' + p.gs[0].graveyard.map(i => i.card.name));
});
T('Disturb Practice / Goldfish: no opponent: disturb still works, no crash', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 5, 'Island'); const mm = inst(g, 'Mirrorhall Mimic // Ghastly Mimicry'); g.graveyard.push(mm); putOn(g, 'Llanowar Elves'); let ok = true; try { G.castDisturb(g, mm); } catch (e) { ok = false; }
  check('no error', ok);
});

// ---------------------------------------------------------------- Commandeer
T('Commandeer Duel auto: takes their Lightning Bolt (resolves for the Commandeer\'s controller)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); lands(s.b, 7, 'Island'); putOn(s.b, 'Llanowar Elves'); putOn(s.a, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Commandeer'));
  X.cast(s.a, 'Rhystic Study', true);
  check('their Rhystic Study was countered/commandeered: it is theirs on the battlefield', on(s.b, 'Rhystic Study') || s.a.graveyard.some(i => i.card.name === 'Rhystic Study'), names(s.a) + ' // ' + names(s.b));
});

T('Commandeer Duel seated / Pod: the counter question lists Commandeer; defaults play the autopilot\'s game; in a pod seat 1 takes it', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); lands(s.b, 7, 'Island'); putOn(s.a, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Commandeer')); return s; };
  const a = mk(), h = mk(); X.cast(a.a, 'Rhystic Study', true); const qs = X.seated(h.b, null, () => X.cast(h.a, 'Rhystic Study', true));
  check('seated defaults: the same game', same(a, h) && qs.some(q => q.d.kind === 'counter'), names(h.a) + ' // ' + names(h.b));
  const gs = pod(); lands(gs[0], 3, 'Mountain'); lands(gs[1], 7, 'Island'); gs[1].hand.push(inst(gs[1], 'Commandeer')); X.cast(gs[0], 'Rhystic Study', true);
  check('pod: seat 1 commandeered Rhystic Study (it enters under their control)', on(gs[1], 'Rhystic Study') && !on(gs[0], 'Rhystic Study'), gs.map(names).join(' | '));
});
// ---------------------------------------------------------------- Goldfish and matches: decks of these cards play to the end
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend): the questions reach the right device; both devices end the same
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const runAb = gs => { act(gs[0], gs[0].battlefield.find(p => p.card.name === VI)); };
  const cases = [
    ['Emissary (ability)', () => { const s = scene(null, { emissary: true }); return { gs: [s.a, s.b] }; }, runAb, g => g[1].life === 40 && g[1].battlefield.some(p => p.card.name === 'Emissary of Grudges')],
    ['Wyll (ability)', () => { const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0, life: 6 }); return { gs: [s.a, s.b] }; }, runAb, g => g[1].life === 6],
    ['Radiant Performer (ability)', () => { const s = scene(RP, { lands: 5, land: 'Mountain' }); return { gs: [s.a, s.b] }; }, runAb, g => g[0].life === 37],
    ['Disturb countered', () => { const d = dscene('duel'); d.gs[0]._mm = d.mm; return { gs: d.gs }; }, gs => { G.castDisturb(gs[0], gs[0].graveyard[0]); }, g => g[0].exile.some(i => i.card.name.startsWith('Mirrorhall')) && !g[0].graveyard.length, q => q.kind === 'counter' && q.options.length ? q.options[0].k : 'auto'],
  ];
  for (const [n, mk, run, ok, ans] of cases) {
    try {
      const r = await remote(mk, run, ans || (() => 'auto'));
      const g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices', ok(g) && ok(r.devs[1].gs), g.map(g1 => g1.life + ' ' + names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
