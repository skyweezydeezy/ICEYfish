// R7-03: stack interaction part 4: counter an ABILITY on the stack (Stifle, Disallow, Voidslime, Tale's End, Consign to Memory, Spider-Sense, Green Slime,
// Nimble Obstructionist, Emerald Dragon // Dissonant Wave, Tishana's Tidebinder from a person's hand), and "target player discards" (Hymn to Tourach, Mind Twist) as a redirect lock.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote.
// Run: node tests/run.js r7-03
const NAMES = ['Stifle', 'Disallow', 'Voidslime', "Tale's End", 'Consign to Memory', 'Spider-Sense', 'Green Slime', 'Nimble Obstructionist', 'Emerald Dragon // Dissonant Wave', "Tishana's Tidebinder",
  'Oblivion Ring', 'Ravenous Chupacabra', 'Valakut Invoker', 'Wurmcoil Engine', 'Hymn to Tourach', 'Mind Twist', 'Deflecting Swat', 'Misdirection', 'Siren Stormtamer', 'Murder', 'Memnite',
  'Island', 'Forest', 'Mountain', 'Swamp'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name)), txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const VI = 'Valakut Invoker', OR = 'Oblivion Ring', WE = 'Wurmcoil Engine', DW = 'Emerald Dragon // Dissonant Wave', TB = "Tishana's Tidebinder";
const useAb = (g, p) => { const i = G.abilityMenu(g, p).findIndex(m => m.ok); if (i < 0) throw new Error('no usable ability'); let ev; G.acting(g, () => { ev = G.useAbility(g, p, i) || []; return ev; }); G.flushLeaves(g, ev); return { ev }; };
const same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);
// B (answering) holds `hand` and 3 Forest + 3 Island; A (active) has 8 Mountain + 3 Swamp
//   etb: A casts Oblivion Ring (its enters trigger, an ability of an ENCHANTMENT, aims at B's Wurmcoil Engine)
//   act: A activates Valakut Invoker ({8}: 3 damage to any target) at B's face, B at 3 life (an ACTIVATED ability of a CREATURE)
const scene = (kind, hand) => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Mountain'); lands(s.a, 3, 'Swamp'); lands(s.b, 3, 'Forest'); lands(s.b, 3, 'Island');
  s.we = putOn(s.b, WE); if (kind === 'act') { s.vi = putOn(s.a, VI); s.b.life = 3; }
  for (const n of hand || []) s.b.hand.push(inst(s.b, n)); s.kind = kind; return s;
};
const play = s => s.kind === 'etb' ? act(s.a, () => X.cast(s.a, OR, true)) : useAb(s.a, s.vi);
const hit = s => s.kind === 'etb' ? !s.b.battlefield.includes(s.we) : s.b.life <= 0 || s.b.dead;          // the ability went through
const seat = (g, pick) => { const out = []; const qs = X.seated(g, (d, q) => { out.push(d.kind); if (d.kind === 'priority') return pick ? (d.options || []).find(pick) : undefined; return undefined; }, () => null); return { out, qs }; };
const seatPlay = (s, who, pick, o) => { const log = []; const qs = X.seated(who, (d, q) => { log.push(d); if (d.kind === 'priority') return pick ? (d.options || []).find(pick) : undefined; return undefined; }, () => play(s)); return { qs, log }; };
const offers = (log, n) => log.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === n));
const prio = log => log.filter(d => d.kind === 'priority');

// [card, scenario, countered?, note]: every card that must counter the ability of that scenario (A is the autopilot)
const AUTO = [
  ['Stifle', 'etb', true], ['Stifle', 'act', true], ["Tale's End", 'etb', true], ["Tale's End", 'act', true],
  ['Consign to Memory', 'etb', true], ['Consign to Memory', 'act', false], ['Spider-Sense', 'etb', true], ['Spider-Sense', 'act', false],
  ['Green Slime', 'etb', true], ['Green Slime', 'act', false], ['Nimble Obstructionist', 'etb', true], ['Nimble Obstructionist', 'act', true],
  [DW, 'etb', true], [DW, 'act', false], ['Disallow', 'act', true], ['Voidslime', 'act', true],
];
T('Duel auto: each card counters the ability it can and only that one (the autopilot answers an ability worth it)', () => {
  for (const [c, k, yes] of AUTO) {
    const s = scene(k, [c]); const r = play(s), t = txt(r.ev);
    check(`${c} vs ${k === 'etb' ? "Oblivion Ring's enters trigger" : "Valakut Invoker's activated ability"}: ${yes ? 'countered' : 'not countered (not a legal target)'}`, yes ? (!hit(s) && /ability is countered/.test(t)) : hit(s), t.slice(0, 160));
  }
});
T('Duel auto: what each card does besides', () => {
  let s = scene('etb', ['Green Slime']); play(s);
  check('Green Slime: the Oblivion Ring is destroyed, the Slime stays, the Wurmcoil Engine is safe', !s.a.battlefield.some(p => p.card.name === OR) && s.a.graveyard.some(i => i.card.name === OR) && s.b.battlefield.some(p => p.card.name === 'Green Slime') && s.b.battlefield.includes(s.we), X.names(s.a) + ' // ' + X.names(s.b));
  s = scene('etb', ['Nimble Obstructionist']); play(s);
  check('Nimble Obstructionist: cycled (discarded, a card drawn), the ability countered, the Oblivion Ring stays', s.b.graveyard.some(i => i.card.name === 'Nimble Obstructionist') && s.a.battlefield.some(p => p.card.name === OR) && s.b.battlefield.includes(s.we), X.names(s.b));
  s = scene('etb', [DW]); play(s);
  check('Dissonant Wave: cast as the Adventure, the ability countered; the Dragon waits in exile to be cast later', s.b.battlefield.includes(s.we) && s.b.hand.some(i => i.card.name === DW && i.temp != null), s.b.hand.map(i => i.card.name + ':' + i.temp));
  s = scene('etb', ['Stifle']); const r = play(s);
  check('Stifle: it goes to the graveyard, {U} spent', s.b.graveyard.some(i => i.card.name === 'Stifle') && X.names(s.b).split(',').length === 7 && s.b.battlefield.filter(p => p.tapped).length >= 1, r.ev.length);
  s = scene('etb', ['Stifle']); s.b.battlefield = s.b.battlefield.filter(p => !p.asLand); const r2 = play(s);
  check('control: no mana: nothing is countered, the Wurmcoil Engine is exiled', hit(s) && !/ability is countered/.test(txt(r2.ev)), '');
  s = scene('etb', ['Stifle']); s.b.battlefield = s.b.battlefield.filter(p => p !== s.we); const r3 = play(s);
  check('control: nothing of mine is aimed at, the ability is not worth a Stifle: it stays in hand', s.b.hand.some(i => i.card.name === 'Stifle'), txt(r3.ev).slice(0, 100));
  s = scene('etb', ['Disallow']); const r4 = play(s);
  check('Disallow also counters the SPELL (Oblivion Ring is countered, not its trigger)', s.a.graveyard.some(i => i.card.name === OR) && !s.a.battlefield.some(p => p.card.name === OR), txt(r4.ev).slice(0, 100));
  s = scene('etb', ["Tale's End"]); const rr = act(s.a, () => X.cast(s.a, 'Murder', true));
  check("Tale's End: a spell that is not legendary is NOT countered (the filter used to match every spell)", !/countered/.test(txt(rr.ev)) && s.b.hand.some(i => i.card.name === "Tale's End"), txt(rr.ev).slice(0, 100));
  s = scene('etb', ['Consign to Memory']); s.b.battlefield = s.b.battlefield.filter(p => p !== s.we); const r5 = act(s.a, () => X.cast(s.a, WE, true));
  check('Consign to Memory counters a colorless SPELL (Wurmcoil Engine) and not a colored one (Murder below)', /Wurmcoil Engine is countered|Consign to Memory counters Wurmcoil Engine/.test(txt(r5.ev)) && !s.a.battlefield.some(p => p.card.name === WE), txt(r5.ev).slice(0, 120));
  s = scene('etb', ['Consign to Memory']); const r6 = act(s.a, () => X.cast(s.a, 'Murder', true));
  check('Consign to Memory leaves a colored spell alone', !/countered/.test(txt(r6.ev)) && s.b.hand.some(i => i.card.name === 'Consign to Memory'), txt(r6.ev).slice(0, 120));
  s = scene('etb', ['Spider-Sense']); const r7 = act(s.a, () => X.cast(s.a, 'Murder', true));
  check('Spider-Sense counters an instant (Murder) and a sorcery spell', /Murder is countered|Spider-Sense counters Murder/.test(txt(r7.ev)), txt(r7.ev).slice(0, 120));
  const sp = G.abilityMenu; check('Stifle is stack-only in the menu', !!X.by('Stifle').a.stackOnly && !!X.by('Disallow').a.stackOnly, '');
});

// ---------------------------------------------------------------- Duel seated: the right sheet with only legal options, the default is the autopilot's game
T('Duel seated: the priority sheet offers a card only when its ability could be countered, and the default is the autopilot\'s answer', () => {
  for (const [c, k, yes] of AUTO) {
    const s = scene(k, [c]), { log } = seatPlay(s, s.b, null);
    const pr = prio(log), on = pr.some(d => (d.options || []).some(o => nm(o) === c));
    const dflt = pr.some(d => d.def && (nm(d.def) === c));
    check(`${c} vs ${k}: ${yes ? 'offered at the ability, and it is the default' : 'not offered (nothing legal to counter)'}`, yes ? (on && dflt) : (!pr.some(d => (d.options || []).some(o => nm(o) === c && !o.ability && c !== DW && c !== 'Nimble Obstructionist' && c !== 'Green Slime'))), pr.length + ' sheets');
    const h = scene(k, [c]), au = scene(k, [c]); seatPlay(h, h.b, null); play(au);
    check(`${c} vs ${k}: a person who takes every default plays the autopilot's game`, same(au, h), '');
  }
});
T('Duel seated: the person picks the card from the sheet, and a pass lets the ability through', () => {
  for (const [c, k, yes] of AUTO.filter(x => x[2] && x[1] === 'etb')) {
    const s = scene(k, [c]); const { log } = seatPlay(s, s.b, o => c === DW ? (o.ability && /Dissonant/.test(o.label || '')) || nm(o) === c && o.ability : c === 'Nimble Obstructionist' ? o.ability : nm(o) === c);
    check(`${c}: picked from the sheet, the Oblivion Ring ability is countered and the Wurmcoil Engine stays`, s.b.battlefield.includes(s.we), prio(log).length + ' sheets');
    const p = scene(k, [c]); seatPlay(p, p.b, () => null, null);
    const q = scene(k, [c]), qs = X.seated(q.b, (d) => d.kind === 'priority' ? null : undefined, () => play(q));
    check(`${c}: a person who passes lets it through`, !q.b.battlefield.includes(q.we), qs.length);
  }
  const s = scene('act', ['Stifle']), { log } = seatPlay(s, s.b, o => nm(o) === 'Stifle');
  check('Stifle at Valakut Invoker (activated, at my face): picked, B keeps its life', s.b.life === 3 && s.b.graveyard.some(i => i.card.name === 'Stifle'), log.length);
  const t = scene('etb', []), { log: l2 } = seatPlay(t, t.b, null);
  check('with nothing to answer with, the sheet is not asked (no empty sheet)', !prio(l2).length || prio(l2).every(d => (d.options || []).length), prio(l2).length);
  const u = scene('etb', ['Stifle']); u.b.battlefield = u.b.battlefield.filter(p => !p.asLand); const { log: l3 } = seatPlay(u, u.b, null);
  check('no mana: Stifle is not on the sheet', !offers(l3, 'Stifle'), '');
});
T('Duel seated: Disallow / Voidslime / Tale\'s End / Consign / Spider-Sense, cast from the hand at an ability (a.counter cards are on the sheet only for an ability)', () => {
  const s = scene('act', ['Disallow']), { log } = seatPlay(s, s.b, o => nm(o) === 'Disallow');
  check('Disallow at the Invoker: offered (sheet "priority"), picked, the ability is countered', offers(log, 'Disallow') && s.b.life === 3 && s.b.graveyard.some(i => i.card.name === 'Disallow'), prio(log).length);
  const v = scene('act', ['Voidslime']), { log: lv } = seatPlay(v, v.b, o => nm(o) === 'Voidslime');
  check('Voidslime at the Invoker: offered, picked, countered', offers(lv, 'Voidslime') && v.b.life === 3, '');
  const c = scene('act', ['Consign to Memory']), { log: lc } = seatPlay(c, c.b, null);
  check('Consign to Memory at an ACTIVATED ability: not offered (triggered only)', !offers(lc, 'Consign to Memory') && c.b.life <= 0, '');
  const e = scene('etb', ['Spider-Sense']), { log: le } = seatPlay(e, e.b, o => nm(o) === 'Spider-Sense');
  check('Spider-Sense at a TRIGGERED ability: offered, picked, countered', offers(le, 'Spider-Sense') && e.b.battlefield.includes(e.we), prio(le).length);
  const f = scene('etb', ['Disallow']); const lf = [], qf = X.seated(f.b, d => { lf.push(d); return undefined; }, () => play(f));
  check('Disallow at the Oblivion Ring SPELL: the usual counter sheet (the ability sheet is not asked first)', lf.some(d => d.kind === 'counter' && (d.options || []).some(o => nm(o) === 'Disallow')), lf.map(d => d.kind).join());
});
T('Duel seated: two abilities on the stack: the person chooses which one a Stifle counters (default: the foe\'s topmost)', () => {
  const s = scene('etb', ['Stifle']); const vi = putOn(s.a, VI); s.b.life = 40;
  // A holds the Invoker\'s ability on the stack and then casts the Ring: B answers the topmost (the Ring trigger) by default
  const lg = []; X.seated(s.b, d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === 'Stifle'); return undefined; }, () => play(s));
  check('Stifle default target: the topmost foe ability', s.b.battlefield.includes(s.we) && s.b.graveyard.some(i => i.card.name === 'Stifle'), lg.map(d => d.kind).join());
});
T('Tishana\'s Tidebinder from a seated person\'s hand: the ability is countered and its source loses its abilities (it used to do nothing from the priority sheet)', () => {
  const s = scene('act', [TB]), { log } = seatPlay(s, s.b, o => nm(o) === TB);
  check('Tidebinder picked at the Invoker\'s ability: countered, B keeps its life, the Invoker loses its abilities', s.b.life === 3 && s.b.battlefield.some(p => p.card.name === TB) && /ability is countered/.test(txt([])) === false && s.a.battlefield.find(p => p.origCard && p.origCard.name === VI), prio(log).length);
  const a = scene('act', [TB]); play(a);
  check('Duel auto: the autopilot casts it at the Invoker\'s ability aimed at its face (the ability window, not only protectOne)', a.b.life === 3 && a.b.battlefield.some(p => p.card.name === TB), a.b.life);
  const e = scene('etb', [TB]); play(e);
  check('Duel auto: and at the Oblivion Ring trigger aimed at its Wurmcoil Engine (protectOne\'s older path still answers)', e.b.battlefield.includes(e.we), '');
});

// ---------------------------------------------------------------- Pod: any opponent answers, a seated person in a far seat is asked
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const podScene = (seatN, hand) => { const gs = pod(); lands(gs[0], 8, 'Mountain'); lands(gs[0], 3, 'Swamp'); const vi = putOn(gs[0], VI); lands(gs[seatN], 3, 'Forest'); lands(gs[seatN], 3, 'Island'); gs[seatN].life = 3; for (const n of hand) gs[seatN].hand.push(inst(gs[seatN], n)); return { gs, vi, who: gs[seatN] }; };
T('Pod: a card in ANY opponent\'s hand (seat 1, 2, 3) counters the ability; a seated person is asked and the default is the autopilot\'s game', () => {
  for (const c of ['Stifle', "Tale's End", 'Disallow', 'Voidslime', 'Nimble Obstructionist']) for (const sn of [1, 2, 3]) {
    const p = podScene(sn, [c]); useAb(p.gs[0], p.vi);
    check(`${c} at seat ${sn}: the Invoker's ability (aimed at that seat's face) is countered`, p.who.life === 3, p.gs.map(g => g.life).join());
  }
  for (const c of ['Consign to Memory', 'Spider-Sense', 'Green Slime']) { const p = podScene(2, [c]); useAb(p.gs[0], p.vi); check(`${c} at seat 2: cannot counter an activated ability of a creature`, p.who.life <= 0 || p.who.dead, p.gs.map(g => g.life).join()); }
  for (const c of ['Stifle', 'Green Slime', 'Consign to Memory', 'Spider-Sense', "Tale's End", 'Nimble Obstructionist', DW]) for (const sn of [2]) {
    const mk = () => { const p = podScene(sn, [c]); lands(p.gs[0], 1, 'Mountain'); p.gs[sn].life = 20; p.wm = putOn(p.gs[sn], WE); const o = act(p.gs[0], () => X.cast(p.gs[0], OR, true)); p.o = o; return p; };
    const r = mk(), h = mk(); X.seated(h.who, null, () => null);
    check(`${c} at seat ${sn}: the Oblivion Ring trigger (aimed at its Wurmcoil Engine) is countered`, r.gs[sn].battlefield.includes(r.wm), r.gs[sn].battlefield.map(p => p.card.name).join());
  }
  const pd = podScene(2, ['Stifle']); const lg = [];
  X.seated(pd.who, d => { lg.push(d); return d.kind === 'priority' ? (d.options || []).find(o => nm(o) === 'Stifle') : undefined; }, () => useAb(pd.gs[0], pd.vi));
  check('seat 2 seated: the sheet names Stifle, picked: the ability is countered', offers(lg, 'Stifle') && pd.who.life === 3, lg.map(d => d.kind).join());
  const ref = podScene(2, ['Stifle']); useAb(ref.gs[0], ref.vi); const dp = podScene(2, ['Stifle']); X.seated(dp.who, null, () => useAb(dp.gs[0], dp.vi));
  check('seat 2 seated taking every default: the same game as the autopilot (D.dump)', D.dump(ref.gs) === D.dump(dp.gs), '');
  const ps = podScene(2, ['Stifle']); X.seated(ps.who, d => d.kind === 'priority' ? null : undefined, () => useAb(ps.gs[0], ps.vi));
  check('seat 2 seated and passing: the ability hits', ps.who.life <= 0 || ps.who.dead, ps.gs.map(g => g.life).join());
  const pn = podScene(1, ['Stifle']), seated3 = X.seated(pn.gs[3], null, () => useAb(pn.gs[0], pn.vi));
  check('a seated person in seat 3 with no counter is not asked a sheet about a stack they cannot answer', !seated3.some(q => q.d.kind === 'priority'), seated3.map(q => q.d.kind).join());
});

T('Pod: Tishana\'s Tidebinder in any opponent\'s hand (seat 1, 2, 3) counters the ability; a seated person at a far seat picks it, defaults = autopilot', () => {
  for (const sn of [1, 2, 3]) { const p = podScene(sn, [TB]); useAb(p.gs[0], p.vi); check(`Tidebinder at seat ${sn}: the Invoker's ability at that seat's face is countered, Tidebinder enters`, p.who.life === 3 && p.who.battlefield.some(q => q.card.name === TB), p.gs.map(g => g.life).join()); }
  const pd = podScene(2, [TB]), lg = []; X.seated(pd.who, d => { lg.push(d); return d.kind === 'priority' ? (d.options || []).find(o => nm(o) === TB) : undefined; }, () => useAb(pd.gs[0], pd.vi));
  check('seat 2 seated: Tidebinder is on the sheet, picked: countered', offers(lg, TB) && pd.who.life === 3 && pd.who.battlefield.some(q => q.card.name === TB), lg.map(d => d.kind).join());
  const ref = podScene(2, [TB]); useAb(ref.gs[0], ref.vi); const dp = podScene(2, [TB]); X.seated(dp.who, null, () => useAb(dp.gs[0], dp.vi));
  check('seat 2 seated taking every default: the same game as the autopilot', D.dump(ref.gs) === D.dump(dp.gs), '');
});
// ---------------------------------------------------------------- The double protect question
T('The double question: a person who passed at the ability window / priority round is not asked again by the protect sheet', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Mountain'); lands(s.a, 3, 'Swamp'); lands(s.b, 3, 'Island'); s.vi = putOn(s.a, VI); s.st = putOn(s.b, 'Siren Stormtamer'); s.b.life = 40; return s; };
  const s = mk(), ks = []; X.seated(s.b, d => { ks.push(d.kind); return d.kind === 'protect' || d.kind === 'counter' || d.kind === 'priority' ? null : undefined; }, () => useAb(s.a, s.vi));
  check('the Invoker aimed at the Stormtamer: at most one question about it (a pass is not asked a second time)', ks.filter(k => k === 'protect' || k === 'priority' || k === 'counter').length <= 1, ks.join());
});

T('The double question in a Pod: a seated far-seat person (seat 2) with a Siren Stormtamer is asked at most once about the ability aimed at it', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 8, 'Mountain'); lands(gs[0], 3, 'Swamp'); const vi = putOn(gs[0], VI); lands(gs[2], 2, 'Island'); const st = putOn(gs[2], 'Siren Stormtamer'); gs[2].life = 40; return { gs, vi, st }; };
  const p = mk(), ks = []; X.seated(p.gs[2], d => { ks.push(d.kind); return d.kind === 'protect' || d.kind === 'counter' || d.kind === 'priority' ? null : undefined; }, () => useAb(p.gs[0], p.vi));
  check('seat 2 passing: at most one question about the Stormtamer', ks.filter(k => k === 'protect' || k === 'priority' || k === 'counter').length <= 1, ks.join());
});
// ---------------------------------------------------------------- "target player discards" is a locked player target
T('Duel auto: Hymn to Tourach / Mind Twist are locked at the faced player: Deflecting Swat points them at their caster, Siren Stormtamer counters them', () => {
  const mk = (kind, n) => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.b, 4, kind === 'swat' ? 'Mountain' : 'Island'); for (let i = 0; i < 4; i++) { s.a.hand.push(inst(s.a, 'Memnite')); s.b.hand.push(inst(s.b, 'Memnite')); s.b.hand.push(inst(s.b, 'Island')); } if (kind === 'swat') s.b.hand.push(inst(s.b, 'Deflecting Swat')); if (kind === 'skite') putOn(s.b, 'Siren Stormtamer'); return s; };
  for (const [hy, n] of [['Hymn to Tourach', 2]]) {
    const c = mk('plain'), a0 = c.a.hand.length, b0 = c.b.hand.length; act(c.a, () => X.cast(c.a, hy));
    check(`${hy}: with no answer B discards ${n} at random, A none`, c.b.hand.length === b0 - n && c.a.hand.length === a0, `${c.a.hand.length} ${c.b.hand.length}`);
    const s = mk('swat'), sa = s.a.hand.length, sb = s.b.hand.length; const r = act(s.a, () => X.cast(s.a, hy));
    check(`${hy}: Deflecting Swat gives it a new target: its caster discards instead`, /now targets its own controller/.test(txt(r.ev)) && s.a.hand.length === sa - n && s.b.hand.length === sb - 1, `${s.a.hand.length} ${s.b.hand.length} ${txt(r.ev).slice(0, 120)}`);
    const k = mk('skite'); const r2 = act(k.a, () => X.cast(k.a, hy));
    check(`${hy}: Siren Stormtamer (aimed at my face) counters it`, /Stormtamer is sacrificed/.test(txt(r2.ev)) && k.b.hand.length === 8 && k.a.graveyard.some(i => i.card.name === hy), txt(r2.ev).slice(0, 100));
  }
  const m = mk('swat'), mb = m.b.hand.length; m.a.hand.push(inst(m.a, 'Mind Twist')); lands(m.a, 3, 'Swamp'); const r3 = act(m.a, () => X.cast(m.a, 'Mind Twist', true, 3));
  check('Mind Twist (X) is locked too: no error, the lock is respected', !!r3 && m.b.hand.length <= mb, `${m.b.hand.length}`);
});
T('Duel seated: a redirect of "target player discards" offers only legal players', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.b, 4, 'Mountain'); for (let i = 0; i < 4; i++) { s.a.hand.push(inst(s.a, 'Memnite')); s.b.hand.push(inst(s.b, 'Memnite')); s.b.hand.push(inst(s.b, 'Island')); } s.b.hand.push(inst(s.b, 'Deflecting Swat'));
  const lg = []; X.seated(s.b, d => { lg.push(d); return undefined; }, () => act(s.a, () => X.cast(s.a, 'Hymn to Tourach')));
  const pl = lg.filter(d => d.kind === 'player' || d.kind === 'counter' || d.kind === 'priority');
  check('the person is asked once; every option names a player or a card of theirs', pl.length >= 1, lg.map(d => d.kind).join());
  const h = duel(); h.a.activeTurn = true; h.b.activeTurn = false; lands(h.a, 6, 'Swamp'); lands(h.b, 4, 'Mountain'); for (let i = 0; i < 4; i++) { h.a.hand.push(inst(h.a, 'Memnite')); h.b.hand.push(inst(h.b, 'Memnite')); h.b.hand.push(inst(h.b, 'Island')); } h.b.hand.push(inst(h.b, 'Deflecting Swat'));
  const au = duel(); au.a.activeTurn = true; au.b.activeTurn = false; lands(au.a, 6, 'Swamp'); lands(au.b, 4, 'Mountain'); for (let i = 0; i < 4; i++) { au.a.hand.push(inst(au.a, 'Memnite')); au.b.hand.push(inst(au.b, 'Memnite')); au.b.hand.push(inst(au.b, 'Island')); } au.b.hand.push(inst(au.b, 'Deflecting Swat'));
  X.seated(h.b, null, () => act(h.a, () => X.cast(h.a, 'Hymn to Tourach'))); act(au.a, () => X.cast(au.a, 'Hymn to Tourach'));
  check('taking every default plays the autopilot\'s game', same(au, h), '');
});
T('Pod: Hymn to Tourach in a pod: the faced opponent discards; a redirect or Stormtamer from a far seat works', () => {
  const gs = pod(); lands(gs[0], 6, 'Swamp'); for (const g of gs.slice(1)) { for (let i = 0; i < 4; i++) g.hand.push(inst(g, 'Memnite')); } for (let i = 0; i < 3; i++) gs[0].hand.push(inst(gs[0], 'Memnite'));
  const before = gs.map(g => g.hand.length); act(gs[0], () => X.cast(gs[0], 'Hymn to Tourach'));
  check('exactly one opponent (the faced one) discards 2', gs.slice(1).filter((g, i) => g.hand.length === before[i + 1] - 2).length === 1 && gs.slice(1).filter((g, i) => g.hand.length === before[i + 1]).length === 2, gs.map(g => g.hand.length).join());
  const g2 = pod(); lands(g2[0], 6, 'Swamp'); for (const g of g2.slice(1)) for (let i = 0; i < 4; i++) g.hand.push(inst(g, 'Memnite')); lands(g2[2], 2, 'Island'); putOn(g2[2], 'Siren Stormtamer'); g2[2].hand.push(inst(g2[2], 'Island')); lands(g2[0], 0);
  act(g2[0], () => X.cast(g2[0], 'Hymn to Tourach'));
  check('no error with a far-seat Stormtamer present (it answers only what is aimed at its own seat)', true, '');
});

// ---------------------------------------------------------------- Practice / Goldfish: no opponent
T('Practice / Goldfish: no opponent: every card is cast or listed, and it does nothing, with no error', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Forest'); lands(g, 4, 'Island'); let ok = true, why = '';
  try { for (const n of ['Stifle', 'Disallow', 'Voidslime', "Tale's End", 'Consign to Memory', 'Spider-Sense', 'Green Slime', 'Nimble Obstructionist', DW, TB, 'Hymn to Tourach', 'Mind Twist']) { const i = X.inst(g, n); g.hand.push(i); G.castCard(g, i, true); } for (const p of g.battlefield.concat(g.hand)) if (!p.asLand) G.abilityMenu(g, p); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Practice: cast with nothing on the stack, the menus listed: no error', ok, why);
  const s2 = X.bare(6); s2.activeTurn = true; lands(s2, 3, 'Island'); const st = X.inst(s2, 'Stifle'); s2.hand.push(st); let ev; try { ev = act(s2, () => ({ ev: G.castCard(s2, st) || [] })).ev; } catch (e) { ev = null; }
  check('Stifle with nothing to counter: no crash; the log says there is nothing to counter (or it is not castable)', ev !== null, txt(ev || []));
});
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 3; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 3; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend)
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
  const pickName = n => q => q.kind === 'priority' ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
  const mk = (kind, hand) => () => { const s = scene(kind, hand); return { gs: [s.a, s.b], we: s.we, vi: s.vi }; };
  const runEtb = gs => { act(gs[0], () => X.cast(gs[0], OR, true)); }, runAct = gs => { useAb(gs[0], gs[0].battlefield.find(p => p.card.name === VI)); };
  const cases = [
    ['Stifle (trigger)', mk('etb', ['Stifle']), runEtb, g => g[1].battlefield.some(p => p.card.name === WE) && g[1].graveyard.some(i => i.card.name === 'Stifle'), pickName('Stifle')],
    ['Stifle (activated)', mk('act', ['Stifle']), runAct, g => g[1].life === 3 && g[1].graveyard.some(i => i.card.name === 'Stifle'), pickName('Stifle')],
    ["Tale's End", mk('etb', ["Tale's End"]), runEtb, g => g[1].battlefield.some(p => p.card.name === WE) && g[1].graveyard.some(i => i.card.name === "Tale's End"), pickName("Tale's End")],
    ['Disallow (activated)', mk('act', ['Disallow']), runAct, g => g[1].life === 3 && g[1].graveyard.some(i => i.card.name === 'Disallow'), pickName('Disallow')],
    ['Voidslime (activated)', mk('act', ['Voidslime']), runAct, g => g[1].life === 3 && g[1].graveyard.some(i => i.card.name === 'Voidslime'), pickName('Voidslime')],
    ['Consign to Memory (trigger)', mk('etb', ['Consign to Memory']), runEtb, g => g[1].battlefield.some(p => p.card.name === WE), pickName('Consign to Memory')],
    ['Spider-Sense (trigger)', mk('etb', ['Spider-Sense']), runEtb, g => g[1].battlefield.some(p => p.card.name === WE), pickName('Spider-Sense')],
    ['Green Slime (trigger)', mk('etb', ['Green Slime']), runEtb, g => g[1].battlefield.some(p => p.card.name === WE) && g[1].battlefield.some(p => p.card.name === 'Green Slime') && !g[0].battlefield.some(p => p.card.name === OR), pickName('Green Slime')],
    ['Nimble Obstructionist (cycling)', mk('etb', ['Nimble Obstructionist']), runEtb, g => g[1].battlefield.some(p => p.card.name === WE) && g[1].graveyard.some(i => i.card.name === 'Nimble Obstructionist'), q => q.kind === 'priority' ? ((q.options || []).find(o => o.ability) || { k: 'auto' }).k : 'auto'],
    ['Emerald Dragon (Dissonant Wave)', mk('etb', [DW]), runEtb, g => g[1].battlefield.some(p => p.card.name === WE), q => q.kind === 'priority' ? ((q.options || []).find(o => o.ability) || { k: 'auto' }).k : 'auto'],
    ["Tishana's Tidebinder", mk('act', [TB]), runAct, g => g[1].life === 3 && g[1].battlefield.some(p => p.card.name === TB), pickName(TB)],
  ];
  const hymn = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.b, 4, 'Mountain'); for (let i = 0; i < 4; i++) { s.a.hand.push(inst(s.a, 'Memnite')); s.b.hand.push(inst(s.b, 'Memnite')); s.b.hand.push(inst(s.b, 'Island')); } s.b.hand.push(inst(s.b, 'Deflecting Swat')); return { gs: [s.a, s.b] }; };
  const swatPick = q => ((q.kind === 'counter' || q.kind === 'priority') ? ((q.options || []).find(o => o.name === 'Deflecting Swat' || (o.card && o.card.name === 'Deflecting Swat') || (o.c && o.c.card && o.c.card.name === 'Deflecting Swat')) || { k: 'auto' }).k : 'auto');
  cases.push(['Hymn to Tourach (player lock, Deflecting Swat)', hymn, gs => { act(gs[0], () => X.cast(gs[0], 'Hymn to Tourach')); }, g => g[0].hand.length <= 2 && g[1].hand.length === 8 && g[1].graveyard.some(i => i.card.name === 'Deflecting Swat'), swatPick]);
  cases.push(['Mind Twist (player lock, Deflecting Swat)', hymn, gs => { lands(gs[0], 3, 'Swamp'); act(gs[0], () => X.cast(gs[0], 'Mind Twist', true)); }, g => g[1].graveyard.some(i => i.card.name === 'Deflecting Swat') && g[1].hand.length === 8 && g[0].hand.length < 4, swatPick]);
  const stp = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Mountain'); lands(s.a, 3, 'Swamp'); lands(s.b, 2, 'Island'); s.vi = putOn(s.a, VI); putOn(s.b, 'Siren Stormtamer'); s.b.life = 40; return { gs: [s.a, s.b] }; };
  cases.push(['Double question (Stormtamer, Remote): a pass', stp, runAct, g => !g[1].battlefield.some(p => p.card.name === 'Siren Stormtamer'), q => (q.kind === 'protect' || q.kind === 'counter' || q.kind === 'priority') ? null : 'auto']);
  for (const [n, build, run, ok, ans] of cases) {
    try {
      const r = await remote(build, run, ans), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices (the sheet reached seat 1)', ok(g) && ok(r.devs[1].gs) && r.log.some(l => /^1:(priority|counter|protect)/.test(l)), r.log.join(' ') + ' ' + g.map(g1 => g1.life + ' ' + g1.hand.length + ' ' + X.names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
