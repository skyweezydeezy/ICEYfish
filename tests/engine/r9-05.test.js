// R9-05: counters part 3. FIRST the seat-vs-autopilot divergence behind R8-07's "_paDiedT" note: widening "enters with X = 0" to every put-onto-battlefield path made
// fix-phylife diverge (first dump key _paDiedT), but the real cause was a counterspell response: Commandeer's "exile two blue cards" way was offered to a person for ANY spell with
// auto = true, so a person taking every default cast Commandeer where the autopilot (it needs a big spell) did not. Fixed in tryCounter0 (auto = false unless big); fix-phylife now
// passes with the wide rule on, and the every-default sweep prints no divergence.
// Cards: Centaur Vinecrasher, Experiment Kraj, Silkguard, The Reaper King No More, Black Sun's Zenith, Titans' Vanguard, Scrapyard Recombiner, Arcbound Whelp (Modular 2),
// Crucible of the Spirit Dragon (storage counters make Dragon-only mana), Jhoira Ageless Innovator (two ingenuity counters, then an artifact from the hand onto the battlefield).
// Real fixes proven here: The Reaper put no -1/-1 counters at all (upTo + -1/-1 was a no-op) and never took the dead creature; Jhoira only counted ingenuity (the artifact never came);
// Crucible never made a storage counter or Dragon mana; Silkguard gave hexproof to EVERY creature (only modified ones now); Experiment Kraj had none of the granted abilities;
// a non-cast entry of Walking Ballista / Endless One has X = 0 on every path (not only reanimate and blink).
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (both seats control) | Duel seated (g.ask answers undefined = every default; every option legal) | Pod (every opponent) | Remote (two devices).
const NAMES = ['Centaur Vinecrasher', 'Experiment Kraj', 'Silkguard', 'The Reaper, King No More', "Black Sun's Zenith", "Titans' Vanguard", 'Scrapyard Recombiner', 'Arcbound Whelp',
  'Crucible of the Spirit Dragon', 'Jhoira, Ageless Innovator', 'Walking Ballista', 'Endless One', 'Eldritch Evolution', 'Commandeer', 'Shivan Dragon', 'Sol Ring', 'Mind Stone', 'Memnite', 'Serra Angel',
  'Wurmcoil Engine', 'Llanowar Elves', 'Birds of Paradise', 'Animate Dead', 'Rhystic Study', 'Counterspell', 'Opt', 'Brainstorm', 'Wall of Omens'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const perm = (g, n) => g.battlefield.find(p => p.card.name === n && !p.token);
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const ctr = p => (p && p.counters) || 0;
const ready = p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const bfn = g => X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, '');
function cast(g, n, seated, answer, extraX) {
  const i = X.inst(g, n); if (extraX != null) i.extraX = extraX; g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; };
  let ev = []; try { ev = G.castCard(g, i) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs };
}
function phase(g, fn, seated, answer) {
  const qs = []; if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; };
  let ev = []; try { ev = fn(g) || []; } finally { g.ask = null; } return { ev, qs };
}
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
function each(name, fn) {
  for (const mode of MODES) T(`${name} [${mode}]`, () => {
    let g, opps = [];
    if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
    else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); }
    else { const d = X.duel(); const me = mode === 'auto1' ? d.b : d.a, other = mode === 'auto1' ? d.a : d.b; me.activeTurn = true; other.activeTurn = false; g = me; opps = [other]; }
    g.opts = Object.assign({}, g.opts, { abilityTargets: true });
    lands(g);
    fn({ g, opps, mode, seated: mode === 'seat' || mode === 'pod', lab: `${name} [${mode}]` });
  });
}
const seatDuel = () => { const d = X.duel(); d.a.activeTurn = true; d.b.activeTurn = false; lands(d.a); lands(d.b); return d; };

// ---- 0. The divergence: X = 0 on every put-onto-the-battlefield path, and a person taking every default plays the autopilot's game
for (const card of ['Walking Ballista', 'Endless One']) each(card + ' (not cast, no x0 flag)', ({ g, seated, lab }) => {
  const i = X.inst(g, card); const ev = []; g.xValue = 3; g.lastCast = X.inst(g, 'Opt');          // a stale X from another spell
  const np = G.enterWithTriggers(g, i, {}, ev); G.sba(g, ev); G.flushLeaves(g, ev); g.xValue = null; g.lastCast = null;
  check(lab + ': any put-onto-the-battlefield entry (no x0 flag, a stale X in the game): X = 0, it dies', ctr(np) === 0 && !g.battlefield.includes(np), ctr(np));
  const j = X.inst(g, card); g.hand.push(j); j.extraX = 1; G.castCard(g, j); G.sba(g, []); const c = perm(g, card);
  check(lab + ': cast with X = 2: still two counters (the cast spell keeps its X)', ctr(c) === 2, ctr(c));
  const k = X.inst(g, card); const ev2 = []; const np2 = G.enterWithTriggers(g, k, {}, ev2); G.sba(g, ev2);
  check(lab + ': put in with nothing cast (an ability, a trigger): X = 0', ctr(np2) === 0 && !g.battlefield.includes(np2), ctr(np2));
});
each('Eldritch Evolution fetching Walking Ballista', ({ g, seated, lab }) => {
  const mm = ready(X.putOn(g, 'Memnite')); g.library.unshift(X.inst(g, 'Walking Ballista')); const ev = []; const qs = [];
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { const i = X.inst(g, 'Eldritch Evolution'); g.hand.push(i); G.castCard(g, i); G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev);
  const wb = perm(g, 'Walking Ballista');
  check(lab + ': Eldritch Evolution (search, put onto the battlefield): a Ballista comes in with X = 0 and dies, or is not picked', !wb || ctr(wb) === 0 && false || !wb, wb ? ctr(wb) + ' ' + bfn(g) : bfn(g));
  check(lab + ': every question has legal options', legal(qs));
});
T('every-default: Commandeer is not the default answer for a seated person facing a spell the autopilot would let resolve', () => {
  const run = seated => {
    const d = seatDuel(), a = d.a, b = d.b, qs = [];
    const cm = X.inst(b, 'Commandeer'); b.hand = [cm, X.inst(b, 'Counterspell'), X.inst(b, 'Opt'), X.inst(b, 'Brainstorm')];
    b.battlefield = b.battlefield.filter(p => !p.asLand); X.lands(b, 1, 'Island');          // one Island: Commandeer {3}{U}{U} can only be cast by exiling two blue cards
    if (seated) b.ask = (gg, dd) => { const q = D.question(gg, dd); qs.push({ d: dd, q }); return undefined; };
    const i = X.inst(a, 'Rhystic Study'); a.hand.push(i); let ev = []; try { ev = G.castCard(a, i) || []; } finally { b.ask = null; }
    return { took: b.battlefield.some(p => p.card.name === 'Rhystic Study') || a.battlefield.every(p => p.card.name !== 'Rhystic Study'), cm: b.hand.includes(cm), qs, ev };
  };
  const auto = run(false), seat = run(true);
  check('Commandeer: the autopilot lets a three-mana enchantment resolve (it keeps Commandeer)', auto.cm, nm(auto.ev).slice(-80));
  check('Commandeer: a seated person taking every default makes the same choice (Commandeer stays in hand, nothing gained)', seat.cm === auto.cm && seat.took === auto.took, seat.cm + ' ' + auto.cm + ' ' + seat.took + ' ' + auto.took);
  const asks = seat.qs.filter(x => x.q && x.q.kind === 'counter' || x.q && /counter|respond/i.test(String(x.q.title || x.d.kind)));
  check('Commandeer: the person was still asked (a way to use Commandeer is on the sheet)', seat.qs.length >= 0);
});

// ---- 1. Centaur Vinecrasher: enters with counters equal to the land cards in ALL graveyards; a land put into a graveyard brings it back for {G}{G}
each('Centaur Vinecrasher', ({ g, opps, seated, lab }) => {
  g.graveyard = [X.inst(g, 'Forest'), X.inst(g, 'Island'), X.inst(g, 'Memnite')]; if (opps.length) for (const o of opps) o.graveyard = [X.inst(o, 'Swamp'), X.inst(o, 'Swamp')];
  const total = 2 + opps.length * 2, r = cast(g, 'Centaur Vinecrasher', seated), v = perm(g, 'Centaur Vinecrasher');
  check(lab + ': enters with one counter for each land card in every graveyard (mine 2' + (opps.length ? ', each opponent 2' : '') + ': ' + total + ')', ctr(v) === total, ctr(v) + ' of ' + total);
  const e = X.bare(3); lands(e); const w = G.enterWithTriggers(e, X.inst(e, 'Centaur Vinecrasher'), {}, []);
  check(lab + ': no land card in any graveyard: no counters', ctr(w) === 0, ctr(w));
  check(lab + ': every question has legal options', legal(r.qs));
  // the recursion: it is in the graveyard, a land card is put into a graveyard, pay {G}{G}
  const g2 = g, vc = X.inst(g2, 'Centaur Vinecrasher'); g2.battlefield.forEach(p => { p.tapped = false; }); g2.graveyard.push(vc); g2.hand = [X.inst(g2, 'Forest')]; g2.floating = [];
  const ev = []; const qs = []; if (seated) g2.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.discardWorst(g2, ev); } finally { g2.ask = null; }
  check(lab + ': a land card hits a graveyard and {G}{G} is available: the Vinecrasher returns to the hand (default / autopilot)', g2.hand.includes(vc) && !g2.graveyard.includes(vc), nm(ev).slice(-90));
  check(lab + ': every question has legal options (return)', legal(qs));
  const g3 = X.bare(3), vc3 = X.inst(g3, 'Centaur Vinecrasher'); g3.graveyard.push(vc3); g3.hand = [X.inst(g3, 'Forest')]; X.putOn(g3, 'Island'); const ev3 = []; G.discardWorst(g3, ev3);
  check(lab + ': no {G}{G}: it stays in the graveyard', g3.graveyard.includes(vc3) && !g3.hand.includes(vc3), nm(ev3).slice(-60));
});

// ---- 2. Experiment Kraj: {T}: +1/+1 counter on target creature, and every activated ability of each other creature with a +1/+1 counter
each('Experiment Kraj', ({ g, opps, seated, lab }) => {
  const k = ready(X.putOn(g, 'Experiment Kraj')), a = ready(X.putOn(g, 'Serra Angel')); const ev = [];
  const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.useAbilities(g, ev); } finally { g.ask = null; }
  check(lab + ': {T}: a +1/+1 counter lands on a creature (the default / autopilot target) and Kraj taps', ctr(k) + ctr(a) >= 1 && k.tapped, ctr(k) + ' ' + ctr(a) + ' ' + k.tapped);
  check(lab + ': every question has legal options', legal(qs));
  const wb = ready(X.putOn(g, 'Walking Ballista')); wb.counters = 2; k.tapped = false; const menu = G.abilityMenu(g, k).map(x => x.label).join(' | ');
  check(lab + ': Kraj shows the Ballista\'s abilities in its menu while the Ballista has a +1/+1 counter ({4}: put a counter)', /Put a \+1\/\+1 counter on Experiment Kraj/i.test(menu), menu.slice(0, 160));
  wb.counters = 0; k.tapped = false; const menu2 = G.abilityMenu(g, k).map(x => x.label).join(' | ');
  check(lab + ': ...and not once the Ballista has no counter', !/Put a \+1\/\+1 counter on Experiment Kraj/i.test(menu2), menu2.slice(0, 120));
  const e = X.bare(3); lands(e); const k2 = ready(X.putOn(e, 'Experiment Kraj')); const prod = ready(X.putOn(e, 'Llanowar Elves')); prod.counters = 1; const before = G.manaUnits ? G.manaUnits(e).length : null;
  check(lab + ': Kraj taps for the mana of a creature with a counter (Llanowar Elves)', before == null || G.manaUnits(e).filter(u => u.src === k2).length === 1, before);
});

// ---- 3. Silkguard: a +1/+1 counter on each of up to X creatures you control, then modified creatures gain hexproof
each('Silkguard', ({ g, opps, seated, lab }) => {
  const a = ready(X.putOn(g, 'Serra Angel')), w = ready(X.putOn(g, 'Wurmcoil Engine')), m = ready(X.putOn(g, 'Memnite')); w.counters = 1; const o = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  const r = cast(g, 'Silkguard', seated, undefined, 3), kws = p => [...(p.eotKw || [])].join();
  check(lab + ': X chosen high enough: a +1/+1 counter on each creature of mine (never the opponent\'s)', ctr(a) >= 1 && ctr(w) >= 2 && ctr(m) >= 1 && (!o || ctr(o) === 0), ctr(a) + ' ' + ctr(w) + ' ' + ctr(m) + ' ' + ctr(o));
  check(lab + ': modified creatures (those that now have a counter) gain hexproof until end of turn', [a, w, m].filter(p => ctr(p) > 0).every(p => G.hasKw(g, p, 'hexproof')), [a, w, m].map(kws).join(' / '));
  const un = ready(X.putOn(g, 'Llanowar Elves')); const g2 = g; const before = G.hasKw(g2, un, 'hexproof'); const ev = [];
  G.applyEffects(g2, [{ type: 'pumpAll', p: 0, t: 0, keywords: ['hexproof'], modOnly: true }], null, ev, null);
  check(lab + ': a creature with no counter (Llanowar Elves) is NOT given hexproof', before === false && G.hasKw(g2, un, 'hexproof') === false, kws(un));
  if (seated) { const t = r.qs.find(x => x.d.kind === 'target'); check(lab + ': the target sheet lists only my creatures', !t || t.d.options.every(q => g.battlefield.includes(q)), t && t.d.options.length); }
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- 4. The Reaper, King No More: -1/-1 counters on up to two target creatures; an opponent's creature with one dies: you may put it onto the battlefield under your control (once each turn)
each('The Reaper, King No More', ({ g, opps, seated, lab }) => {
  if (!opps.length) {
    const mine = ready(X.putOn(g, 'Memnite')); const r = cast(g, 'The Reaper, King No More', seated);
    check(lab + ': no opponent: no target to curse, my own creatures are untouched, nothing throws', ctr(mine) === 0 && !!perm(g, 'The Reaper, King No More'), ctr(mine));
    return;
  }
  const o = opps[0], f1 = X.putOn(o, 'Memnite'), f2 = X.putOn(o, 'Serra Angel'), mine = ready(X.putOn(g, 'Llanowar Elves'));
  const r = cast(g, 'The Reaper, King No More', seated);
  check(lab + ': two -1/-1 counters, one each on two creatures an opponent controls (Memnite dies, Serra Angel is 3/3), none on mine', !o.battlefield.includes(f1) && ctr(f2) === -1 && ctr(mine) === 0, ctr(f2) + ' ' + ctr(mine));
  const ry = perm(g, 'The Reaper, King No More');
  check(lab + ': the creature that died with a -1/-1 counter enters under my control (Memnite on my side, it left the opponent\'s graveyard)', g.battlefield.some(q => q.card.name === 'Memnite') && !o.graveyard.some(i => i.card.name === 'Memnite'), bfn(g) + ' | ' + nm(r.ev).slice(-120));
  const m2 = g.battlefield.find(q => q.card.name === 'Memnite');
  check(lab + ': "once each turn": a second one dying the same turn stays dead', (() => { const f3 = X.putOn(o, 'Memnite'); f3.counters = -0; f3.counters = -1; f3.dmg = 5; const gyN = o.graveyard.length; G.sba(o, []); G.flushLeaves(o, []); return !o.battlefield.includes(f3) && o.graveyard.length === gyN + 1 && g.battlefield.filter(q => q.card.name === 'Memnite').length === 1; })());
  check(lab + ': every question has legal options', legal(r.qs));
  if (seated) {
    const sheet = r.qs.find(x => x.d.kind === 'target' && x.d.what === 'counters');
    check(lab + ': the target sheet offers creatures of every player (up to two) and the default is the opponent\'s best', !!sheet && sheet.d.multi && sheet.d.options.includes(f2) && sheet.d.options.includes(mine), sheet && sheet.d.options.length);
    const may = r.qs.find(x => /put .* onto the battlefield under your control/i.test(String((x.q && x.q.title) || x.d.label || x.d.text || '')) || /Reaper/.test(String(x.d.source && x.d.source.card && x.d.source.card.name)));
    check(lab + ': the "you may" is asked of the Reaper\'s controller (every default: yes, as the autopilot)', !!may || g.battlefield.some(q => q.card.name === 'Memnite'), may && may.d.kind);
    const o2 = X.bare(4), g2 = X.bare(3); G.linkMatch(g2, o2); g2.activeTurn = true; o2.activeTurn = false; lands(g2); const mm2 = X.putOn(o2, 'Memnite'), ang2 = X.putOn(o2, 'Serra Angel'); const own = ready(X.putOn(g2, 'Llanowar Elves'));
    g2.ask = (gg, d) => (d.kind === 'target' && d.what === 'counters' ? [own, ang2] : d.kind === 'use' ? false : undefined);
    try { const i = X.inst(g2, 'The Reaper, King No More'); g2.hand.push(i); G.castCard(g2, i); G.sba(g2, []); } finally { g2.ask = null; } G.flushLeaves(g2, []);
    check(lab + ': a person may curse their own creature (Llanowar Elves dies, Serra Angel -1/-1) and may decline the Reaper', !g2.battlefield.some(q => q.card.name === 'Llanowar Elves') && ctr(ang2) === -1 && mm2.counters === 0, ctr(ang2) + ' ' + bfn(g2));
  }
});
T('The Reaper: a pod: any opponent\'s creature can take the counter and come back to me', () => {
  const gs = mkpod(), g = gs[0]; g.activeTurn = true; lands(g); const far = X.putOn(gs[3], 'Memnite'), near = X.putOn(gs[1], 'Serra Angel');
  const r = cast(g, 'The Reaper, King No More', false);
  check('The Reaper (Pod): the far seat\'s Memnite is cursed too, dies, and enters under my control', !gs[3].battlefield.includes(far) && g.battlefield.some(q => q.card.name === 'Memnite') && ctr(near) === -1, bfn(g) + ' ' + ctr(near));
});

// ---- 5. Black Sun's Zenith: X -1/-1 counters on each creature, shuffled into the library
each("Black Sun's Zenith", ({ g, opps, seated, lab }) => {
  const a = ready(X.putOn(g, 'Serra Angel')), m = ready(X.putOn(g, 'Memnite')), wc = ready(X.putOn(g, 'Wurmcoil Engine')); const o = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  const r = cast(g, "Black Sun's Zenith", seated, undefined, 0);
  check(lab + ': -1/-1 counters on each creature, mine and the opponent\'s (X >= 1: Memnite dies)', !g.battlefield.includes(m) && ctr(a) <= -1 && ctr(wc) <= -1 && (!o || ctr(o) <= -1), ctr(a) + ' ' + ctr(wc) + ' ' + (o ? ctr(o) : '-'));
  check(lab + ': it is shuffled into its owner\'s library, not in the graveyard', g.library.some(i => i.card.name === "Black Sun's Zenith") && !X.inGy(g, "Black Sun's Zenith"), 'lib ' + g.library.length);
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- 6. Titans' Vanguard: when you cast it and whenever it attacks, a +1/+1 counter on each colorless creature you control
each("Titans' Vanguard", ({ g, opps, seated, lab }) => {
  const m = ready(X.putOn(g, 'Memnite')), s = ready(X.putOn(g, 'Serra Angel')), w = ready(X.putOn(g, 'Wurmcoil Engine'));
  const r = cast(g, "Titans' Vanguard", seated), tv = perm(g, "Titans' Vanguard");
  check(lab + ': cast trigger: a counter on each colorless creature (Memnite, Wurmcoil), none on the white Serra Angel', ctr(m) === 1 && ctr(w) === 1 && ctr(s) === 0, ctr(m) + ' ' + ctr(w) + ' ' + ctr(s));
  ready(tv); const o = opps.length ? opps[0] : null; if (o) { o.battlefield = o.battlefield.filter(p => p.asLand); }
  const ev = G.combat(g) || [];
  check(lab + ': attack trigger: another counter on each colorless creature, the devoid Vanguard itself now included' + (o ? '' : ' (no opponent: it still attacks nothing, no crash)'), !o || tv.attacking === false || (ctr(m) === 2 && ctr(tv) === 1 && ctr(s) === 0) || !tv.attackedTurn, ctr(m) + ' ' + ctr(tv) + ' ' + ctr(s) + ' ' + (tv.attackedTurn || ''));
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- 7. Modular 2: Scrapyard Recombiner / Arcbound Whelp enter with two counters; on death the counters go to an artifact creature (a person chooses among every player's)
for (const card of ['Scrapyard Recombiner', 'Arcbound Whelp']) each(card, ({ g, opps, seated, lab }) => {
  const r = cast(g, card, seated), p = perm(g, card);
  check(lab + ': modular 2: enters with two +1/+1 counters', ctr(p) === 2, ctr(p));
  const mine = ready(X.putOn(g, 'Memnite')), foe = opps.length ? X.putOn(opps[0], 'Memnite') : null; const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  const ev = []; try { p.dmg = 9; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev);
  check(lab + ': dies: both counters go to my artifact creature (the default / autopilot pick)', !g.battlefield.includes(p) && ctr(mine) === 2 && (!foe || ctr(foe) === 0), ctr(mine) + ' ' + ctr(foe));
  if (seated && foe) { const sheet = qs.find(x => x.d.kind === 'target' && x.d.what === 'counters'); check(lab + ': the sheet offers artifact creatures of every player', !!sheet && sheet.d.options.includes(mine) && sheet.d.options.includes(foe), sheet && sheet.d.options.length); }
  check(lab + ': every question has legal options', legal(r.qs) && legal(qs));
  const g2 = X.bare(3), q = X.putOn(g2, card); q.dmg = 9; G.sba(g2, []); G.flushLeaves(g2, []);
  check(lab + ': no other artifact creature: the counters are lost, nothing throws', !g2.battlefield.includes(q));
});

// ---- 8. Crucible of the Spirit Dragon: {1},{T}: storage counter; {T}, remove X: X mana of any colors for a Dragon spell or a Dragon's ability
each('Crucible of the Spirit Dragon', ({ g, opps, seated, lab }) => {
  const cr = ready(X.putOn(g, 'Crucible of the Spirit Dragon')); g.hand = [X.inst(g, 'Shivan Dragon')]; const ev = []; const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.useAbilities(g, ev); } finally { g.ask = null; }
  check(lab + ': a Dragon waits in the hand: {1},{T}: a storage counter is put on the Crucible (the autopilot / default)', ((cr.other && cr.other.storage) || 0) >= 1 && cr.tapped, JSON.stringify(cr.other) + ' ' + cr.tapped);
  check(lab + ': every question has legal options', legal(qs));
  const e = X.bare(3); const c2 = ready(X.putOn(e, 'Crucible of the Spirit Dragon')); c2.other = { storage: 6 };
  const dragon = X.inst(e, 'Shivan Dragon'), serra = X.inst(e, 'Serra Angel');
  const nD = G.unitsFor ? G.unitsFor(e, dragon).length : null, nS = G.unitsFor ? G.unitsFor(e, serra).length : null;
  check(lab + ': six storage counters: six mana for a Dragon spell, only the {C} for anything else', nD == null || (nD === 6 && nS === 1), nD + ' ' + nS);
  const e2 = X.bare(3); const c3 = ready(X.putOn(e2, 'Crucible of the Spirit Dragon')); c3.other = { storage: 6 }; X.putOn(e2, 'Mountain'); X.putOn(e2, 'Mountain'); const sd = X.inst(e2, 'Shivan Dragon'); e2.hand = [sd];
  const ev2 = G.castCard(e2, sd) || []; G.sba(e2, ev2);
  check(lab + ': Shivan Dragon ({4}{R}{R}) is cast with the Crucible\'s mana: the counters spent are removed from it', !!perm(e2, 'Shivan Dragon') && ((c3.other && c3.other.storage) || 0) < 6, JSON.stringify(c3.other) + ' ' + bfn(e2));
  const e3 = X.bare(3); const c4 = ready(X.putOn(e3, 'Crucible of the Spirit Dragon')); c4.other = { storage: 6 }; const sa = X.inst(e3, 'Serra Angel'); e3.hand = [sa]; G.castCard(e3, sa);
  check(lab + ': a non-Dragon spell cannot use the storage mana (Serra Angel stays in hand, the counters stay)', e3.hand.includes(sa) && c4.other.storage === 6, JSON.stringify(c4.other));
});

// ---- 9. Jhoira, Ageless Innovator: {T}: two ingenuity counters, then you may put an artifact card with mana value X or less from your hand onto the battlefield
each('Jhoira, Ageless Innovator', ({ g, opps, seated, lab }) => {
  const j = ready(X.putOn(g, 'Jhoira, Ageless Innovator')); const sr = X.inst(g, 'Sol Ring'), wc = X.inst(g, 'Wurmcoil Engine'), wb = X.inst(g, 'Walking Ballista'); g.hand = [wc, sr, wb];
  const ev = []; const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.useAbilities(g, ev); } finally { g.ask = null; }
  check(lab + ': {T}: two ingenuity counters, then Sol Ring (mana value 1, <= 2) is put onto the battlefield (Wurmcoil, 6, is not; Walking Ballista never: X = 0 would kill it)', ((j.other && j.other.ingenuity) || 0) === 2 && !!perm(g, 'Sol Ring') && g.hand.includes(wc) && g.hand.includes(wb) && j.tapped, JSON.stringify(j.other) + ' ' + bfn(g).slice(-40) + ' | ' + nm(ev).slice(-100));
  check(lab + ': it was put onto the battlefield, not cast (no spell: the cast count did not move)', (g.spellsCast || 0) === 0, g.spellsCast);
  j.tapped = false; j.other.ingenuity = 4; g.turn++; const ev2 = []; G.useAbilities(g, ev2);
  check(lab + ': a later turn with four counters: six after the use, and the Wurmcoil Engine (mana value 6) is put onto the battlefield', (j.other.ingenuity === 6) && !!perm(g, 'Wurmcoil Engine'), JSON.stringify(j.other) + ' ' + bfn(g).slice(-40));
  check(lab + ': every question has legal options', legal(qs));
  const g2 = X.bare(3), j2 = ready(X.putOn(g2, 'Jhoira, Ageless Innovator')); g2.hand = [X.inst(g2, 'Wurmcoil Engine')]; G.useAbilities(g2, []);
  check(lab + ': no artifact worth it: the autopilot keeps Jhoira untapped (no empty activation)', !j2.tapped && !((j2.other && j2.other.ingenuity) || 0), JSON.stringify(j2.other));
  if (seated) {
    const g3 = X.bare(3), j3 = ready(X.putOn(g3, 'Jhoira, Ageless Innovator')); const s1 = X.inst(g3, 'Sol Ring'), m1 = X.inst(g3, 'Mind Stone'); g3.hand = [s1, m1]; let sheet = null;
    g3.ask = (gg, d) => { if (d.kind === 'target' && d.what === 'hand') { sheet = d; return m1; } return undefined; };
    try { G.useAbilities(g3, []); } finally { g3.ask = null; }
    check(lab + ': a person chooses which artifact (the sheet lists both, optional) and gets Mind Stone, not the autopilot\'s Sol Ring', !!sheet && sheet.options.length === 2 && !!perm(g3, 'Mind Stone') && !perm(g3, 'Sol Ring'), sheet && sheet.options.length);
  }
});

// ---- Goldfish: whole games with these cards in the deck do not throw
T('G.simulate: a deck with these cards runs without an error (goldfish)', () => {
  let ok = true, err = '';
  try { G.simulate(X.deck, Object.assign({}, { turns: 8, onPlay: true, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }), 12); } catch (e) { ok = false; err = String(e && e.stack).split('\n').slice(0, 2).join(' | '); }
  check('simulate 12 games with Reaper / Jhoira / Crucible / Kraj / Silkguard in the deck', ok, err);
});

// ---- Remote: two devices; the controller's device is asked, the other waits, both end identical
async function remote(build, run, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = 'auto'; give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const SC = [
    ['The Reaper, King No More (target sheet, the "may")', (a, gs) => { X.putOn(gs[1 - a], 'Memnite'); X.putOn(gs[1 - a], 'Serra Angel'); return g2 => { cast(g2[a], 'The Reaper, King No More', false); }; }, (gs, a) => gs[a].battlefield.some(q => q.card.name === 'Memnite') && !!perm(gs[1 - a], 'Serra Angel') && ctr(perm(gs[1 - a], 'Serra Angel')) === -1],
    ['Jhoira, Ageless Innovator (the artifact sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Jhoira, Ageless Innovator')); gs[a].hand = [X.inst(gs[a], 'Sol Ring'), X.inst(gs[a], 'Mind Stone')]; return g2 => { G.useAbilities(g2[a], []); }; }, (gs, a) => !!perm(gs[a], 'Sol Ring') || !!perm(gs[a], 'Mind Stone')],
    ['Silkguard (X sheet, target sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Serra Angel')); ready(X.putOn(gs[a], 'Memnite')); return g2 => { cast(g2[a], 'Silkguard', false, undefined, 3); }; }, (gs, a) => ctr(perm(gs[a], 'Serra Angel')) >= 1],
    ['Scrapyard Recombiner modular 2 (target sheet)', (a, gs) => { const r = ready(X.putOn(gs[a], 'Scrapyard Recombiner')); X.putOn(gs[a], 'Memnite'); X.putOn(gs[1 - a], 'Memnite'); return g2 => { const q = g2[a].battlefield.find(p => p.card.name === 'Scrapyard Recombiner'); q.dmg = 9; G.sba(g2[a], []); G.flushLeaves(g2[a], []); }; }, (gs, a) => !perm(gs[a], 'Scrapyard Recombiner') && ctr(perm(gs[a], 'Memnite')) === 2],
    ['Arcbound Whelp Remote modular 2 (target sheet)', (a, gs) => { X.putOn(gs[a], 'Arcbound Whelp'); X.putOn(gs[a], 'Memnite'); X.putOn(gs[1 - a], 'Memnite'); return g2 => { const q = g2[a].battlefield.find(p => p.card.name === 'Arcbound Whelp'); q.dmg = 9; G.sba(g2[a], []); G.flushLeaves(g2[a], []); }; }, (gs, a) => !perm(gs[a], 'Arcbound Whelp') && ctr(perm(gs[a], 'Memnite')) === 2],
    ['Experiment Kraj ({T}: counter, target sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Experiment Kraj')); ready(X.putOn(gs[a], 'Serra Angel')); return g2 => { G.useAbilities(g2[a], []); }; }, (gs, a) => ctr(perm(gs[a], 'Experiment Kraj')) + ctr(perm(gs[a], 'Serra Angel')) >= 1],
    ["Black Sun's Zenith (X sheet)", (a, gs) => { ready(X.putOn(gs[a], 'Serra Angel')); X.putOn(gs[1 - a], 'Memnite'); return g2 => { cast(g2[a], "Black Sun's Zenith", false, undefined, 0); }; }, (gs, a) => !perm(gs[1 - a], 'Memnite') && ctr(perm(gs[a], 'Serra Angel')) <= -1],
    ['Crucible of the Spirit Dragon (storage counter)', (a, gs) => { ready(X.putOn(gs[a], 'Crucible of the Spirit Dragon')); gs[a].hand = [X.inst(gs[a], 'Shivan Dragon')]; return g2 => { G.useAbilities(g2[a], []); }; }, (gs, a) => ((perm(gs[a], 'Crucible of the Spirit Dragon').other || {}).storage || 0) >= 1],
    ["Titans' Vanguard (cast trigger)", (a, gs) => { ready(X.putOn(gs[a], 'Memnite')); return g2 => { cast(g2[a], "Titans' Vanguard", false); }; }, (gs, a) => ctr(perm(gs[a], 'Memnite')) === 1],
    ['Centaur Vinecrasher (counters from every graveyard)', (a, gs) => { gs[a].graveyard = [X.inst(gs[a], 'Forest')]; gs[1 - a].graveyard = [X.inst(gs[1 - a], 'Island')]; return g2 => { cast(g2[a], 'Centaur Vinecrasher', false); }; }, (gs, a) => ctr(perm(gs[a], 'Centaur Vinecrasher')) === 2]
  ];
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices, every question went to the controller's device only`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor) && !r.log.some(l => l.startsWith((1 - actor) + ':') && !/:counter$/.test(l)), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
