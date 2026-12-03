// FOLLOW-317: the six engine follow-ups left open after Version 317. Each was reproduced on a small board first (the check failed), then fixed.
//  1) "target player" done to an opponent (Bojuka Bog, Hedron Crab) with no opponent that can be targeted (hexproof: Shalai): the controller is the only
//     legal target, so Bog exiles its controller's own graveyard and Crab mills its controller (it used to hit the hexproof opponent).
//  2) Oran-Rief, the Vastwood: "a +1/+1 counter on each green creature that entered this turn": every player's, not only its controller's.
//  3) A trigger's "target opponent" (Geralf's Messenger; Lotleth Giant asked twice too, but deals no damage at all: a separate bug) is chosen once, as it goes on the stack: its damage or drain no longer asks
//     a seated pod player a second 'player' (face) question when it resolves.
//  4) Pod: while a spell waits for an answer, every seat sees it (pendingSpell), so a third seat's Mystic Snake that enters then counters it.
//  5) Spellstutter Sprite: Play a friend (two devices) cast from hand in answer to Wrath of God.
//  6) Return the Favor: the redirect the autopilot answers with is the seated default too (the counter question's default, then the mode question's);
//     a person's non-default mana payment keeps the order they picked (who pays each pip), not the sorted order.
// Modes: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote, per fix (n/a with the reason). Run: node tests/run.js follow-317
const X = require('./ct51-lib.js')(['Bojuka Bog', 'Hedron Crab', 'Shalai, Voice of Plenty', 'Oran-Rief, the Vastwood', 'Geralf\'s Messenger',
  'Mystic Snake', 'Spellstutter Sprite', 'Faerie Seer', 'Wrath of God', 'Return the Favor', 'Murder', 'Incubation Druid']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const yard = (g, k) => { for (let i = 0; i < (k || 2); i++) g.graveyard.push(inst(g, 'Memnite')); };
const ctr = p => p.counters || 0;
const isOn = (g, n) => g.battlefield.some(p => p.card.name === n);
const kinds = qs => qs.map(q => q.d.kind + (q.d.what ? ':' + q.d.what : '')).join(',');
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };

// ---------------------------------------------------------------- 1) Bojuka Bog / Hedron Crab with no targetable opponent
T('1 Duel auto: the other player has hexproof (Shalai): Bojuka Bog exiles its controller\'s own graveyard', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.b, 'Shalai, Voice of Plenty'); yard(s.a); yard(s.b); const ev = [];
  putOn(s.a, 'Bojuka Bog', false, ev);
  check('own graveyard exiled, the hexproof player\'s kept', s.a.graveyard.length === 0 && s.b.graveyard.length === 2 && ev.some(e => /^Your graveyard is exiled/.test(e.text || '')), s.a.graveyard.length + '/' + s.b.graveyard.length);
});
T('1 Duel auto, control: without Shalai Bojuka Bog exiles the other player\'s graveyard', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; yard(s.a); yard(s.b);
  putOn(s.a, 'Bojuka Bog');
  check('their graveyard exiled, mine kept', s.a.graveyard.length === 2 && s.b.graveyard.length === 0, s.a.graveyard.length + '/' + s.b.graveyard.length);
});
T('1 Duel seated: hexproof opponent: no player question; own graveyard exiled (as the autopilot)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.b, 'Shalai, Voice of Plenty'); yard(s.a); yard(s.b);
  const qs = X.seated(s.a, null, () => putOn(s.a, 'Bojuka Bog'));
  check('no player question, same result', !qs.some(q => q.d.kind === 'player') && s.a.graveyard.length === 0 && s.b.graveyard.length === 2, kinds(qs) + ' ' + s.a.graveyard.length + '/' + s.b.graveyard.length);
});
T('1 Duel auto: Hedron Crab with a hexproof opponent mills its controller (landfall)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.b, 'Shalai, Voice of Plenty'); putOn(s.a, 'Hedron Crab'); const la = s.a.library.length, lb = s.b.library.length;
  putOn(s.a, 'Island');
  check('I mill 3, the hexproof player mills none', la - s.a.library.length === 3 && s.b.library.length === lb, (la - s.a.library.length) + '/' + (lb - s.b.library.length));
});
T('1 Pod auto: every opponent has hexproof: Bog exiles its controller\'s graveyard; one legal opponent: theirs', () => {
  const gs = pod(); for (const k of [1, 2, 3]) putOn(gs[k], 'Shalai, Voice of Plenty'); gs.forEach(x => yard(x));
  putOn(gs[0], 'Bojuka Bog');
  check('all hexproof: mine exiled, theirs kept', gs[0].graveyard.length === 0 && [1, 2, 3].every(k => gs[k].graveyard.length === 2), gs.map(x => x.graveyard.length).join('/'));
  const hs = pod(); for (const k of [1, 2]) putOn(hs[k], 'Shalai, Voice of Plenty'); hs.forEach(x => yard(x));
  putOn(hs[0], 'Bojuka Bog');
  check('one legal opponent: only theirs exiled', hs[3].graveyard.length === 0 && hs[0].graveyard.length === 2 && hs[1].graveyard.length === 2 && hs[2].graveyard.length === 2, hs.map(x => x.graveyard.length).join('/'));
});
T('1 Pod seated: every opponent has hexproof: no question, own graveyard exiled', () => {
  const gs = pod(); for (const k of [1, 2, 3]) putOn(gs[k], 'Shalai, Voice of Plenty'); gs.forEach(x => yard(x));
  const qs = X.seated(gs[0], null, () => putOn(gs[0], 'Bojuka Bog'));
  check('no player question, mine exiled', !qs.some(q => q.d.kind === 'player') && gs[0].graveyard.length === 0 && [1, 2, 3].every(k => gs[k].graveyard.length === 2), kinds(qs) + ' ' + gs.map(x => x.graveyard.length).join('/'));
});
T('1 Practice (no opponent): Bojuka Bog enters without error and keeps my graveyard', () => {
  const g = X.bare(5); g.activeTurn = true; yard(g);
  putOn(g, 'Bojuka Bog');
  check('graveyard kept', g.graveyard.length === 2, g.graveyard.length);
});

// ---------------------------------------------------------------- 2) Oran-Rief, the Vastwood: every player's green creatures
const oranAb = () => X.by('Oran-Rief, the Vastwood').a.activated.find(x => x.fx.some(f => f.type === 'counters'));
const fresh = (g, p, seq) => { p.enteredTurn = g.turn; p.enteredSeq = seq; return p; };
T('2 Duel auto: Oran-Rief puts a counter on the other player\'s green creature that entered this turn too (not on an old one)', () => {
  const s = duel(); s.a.match.seq = 10; s.a.activeTurn = true; s.b.activeTurn = false; const r = putOn(s.a, 'Oran-Rief, the Vastwood');
  const mine = fresh(s.a, putOn(s.a, 'Llanowar Elves'), 10), theirs = fresh(s.b, putOn(s.b, 'Llanowar Elves'), 10), old = fresh(s.b, putOn(s.b, 'Llanowar Elves'), 8), red = fresh(s.b, putOn(s.b, 'Memnite'), 10);
  G.applyEffects(s.a, oranAb().fx, r, [], null);
  check('mine 1, theirs 1, their old Elves 0, their colorless 0', ctr(mine) === 1 && ctr(theirs) === 1 && ctr(old) === 0 && ctr(red) === 0, [mine, theirs, old, red].map(ctr).join());
});
T('2 Duel seated: no question for "each"; the same counters as the autopilot', () => {
  const s = duel(); s.a.match.seq = 10; s.a.activeTurn = true; s.b.activeTurn = false; const r = putOn(s.a, 'Oran-Rief, the Vastwood');
  const mine = fresh(s.a, putOn(s.a, 'Llanowar Elves'), 10), theirs = fresh(s.b, putOn(s.b, 'Llanowar Elves'), 10);
  const qs = X.seated(s.a, null, () => G.applyEffects(s.a, oranAb().fx, r, [], null));
  check('no target question; both Elves have a counter', !qs.some(q => q.d.kind === 'target') && ctr(mine) === 1 && ctr(theirs) === 1, kinds(qs));
});
T('2 Pod: every seat\'s green creature that entered this turn gets a counter', () => {
  const gs = pod(); gs[0].match.seq = 10; const r = putOn(gs[0], 'Oran-Rief, the Vastwood'); const es = gs.map(x => fresh(x, putOn(x, 'Llanowar Elves'), 10));
  G.applyEffects(gs[0], oranAb().fx, r, [], null);
  check('four counters, one per seat', es.every(e => ctr(e) === 1), es.map(ctr).join());
});
T('2 Practice (solo): Oran-Rief still counts this turn\'s green creature', () => {
  const g = X.bare(5); g.activeTurn = true; const r = putOn(g, 'Oran-Rief, the Vastwood'); const e = putOn(g, 'Llanowar Elves'); e.enteredTurn = g.turn;
  G.applyEffects(g, oranAb().fx, r, [], null);
  check('one counter', ctr(e) === 1, ctr(e));
});

// ---------------------------------------------------------------- 3) a trigger's "target opponent" is asked once
for (const n of ['Geralf\'s Messenger']) {
  T('3 Pod seated: ' + n + ': one player question; the person\'s pick takes the damage', () => {
    const gs = pod(); gs.forEach(x => yard(x, 3)); const life = gs.map(x => x.life);
    const qs = X.seated(gs[0], d => d.kind === 'player' ? gs[2] : undefined, () => X.cast(gs[0], n, true));
    const ps = qs.filter(q => q.d.kind === 'player');
    check('asked once', ps.length === 1, kinds(qs));
    check('the chosen opponent (seat 2) lost life, the others did not', gs[2].life < life[2] && gs[1].life === life[1] && gs[3].life === life[3], gs.map(x => x.life).join('/'));
  });
}
T('3 Pod auto: Geralf\'s Messenger drains the focused opponent (unchanged)', () => {
  const gs = pod(); const life = gs.map(x => x.life);
  X.cast(gs[0], 'Geralf\'s Messenger', true);
  check('seat 1 loses 2, seats 2 and 3 none', gs[1].life === life[1] - 2 && gs[2].life === life[2] && gs[3].life === life[3], gs.map(x => x.life).join('/'));
});
T('3 Pod seated, every default: the same game as the autopilot', () => {
  const gs = pod(), hs = pod(); gs.forEach(x => yard(x, 3)); hs.forEach(x => yard(x, 3));
  X.cast(gs[0], 'Geralf\'s Messenger', true); X.seated(hs[0], null, () => X.cast(hs[0], 'Geralf\'s Messenger', true));
  check('same life totals', gs.map(x => x.life).join('/') === hs.map(x => x.life).join('/'), gs.map(x => x.life).join('/') + ' vs ' + hs.map(x => x.life).join('/'));
});
T('3 Duel seated: Geralf\'s Messenger asks no player question (one opponent)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const b0 = s.b.life;
  const qs = X.seated(s.a, null, () => X.cast(s.a, 'Geralf\'s Messenger', true));
  check('no player question, 2 life lost', !qs.some(q => q.d.kind === 'player') && s.b.life === b0 - 2, kinds(qs) + ' ' + b0 + '->' + s.b.life);
});

// ---------------------------------------------------------------- 4) Pod: a third seat sees the pending spell
T('4 Pod seated: a third seat\'s Mystic Snake that enters while the responder answers counters Wrath of God', () => {
  const gs = pod(), a = gs[0], d = a.opp, third = gs.find(x => x !== a && x !== d); lands(a, 6, 'Plains');
  const ang = putOn(third, 'Serra Angel'); let sees = null, r;
  X.seated(d, q => { if (q.kind === 'counter' && sees == null) { sees = !!third.pendingSpell; G.enterWithTriggers(third, inst(third, 'Mystic Snake'), {}, []); return null; } return undefined; }, () => { r = X.cast(a, 'Wrath of God', true); });
  check('the third seat saw the spell', sees === true, String(sees));
  check('Wrath countered: in the graveyard, the third seat\'s Angel lives', X.inGy(a, 'Wrath of God') && third.battlefield.includes(ang), r.ev.map(e => e.text).filter(Boolean).join('|'));
  check('afterwards no seat keeps the pending spell', gs.every(x => !x.pendingSpell), gs.map(x => !!x.pendingSpell).join());
});
T('4 Pod auto: Wrath of God with no answer resolves (every board loses its creatures), nothing is left pending', () => {
  const gs = pod(); lands(gs[0], 6, 'Plains'); gs.forEach(x => putOn(x, 'Serra Angel'));
  X.cast(gs[0], 'Wrath of God', true);
  check('no Angel left, no pending spell', gs.every(x => !isOn(x, 'Serra Angel') && !x.pendingSpell), gs.map(x => X.names(x)).join(' | '));
});

// ---------------------------------------------------------------- 6) Return the Favor: redirect as the seated default; payment order
const rtf = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 3, 'Mountain'); s.ang = putOn(s.b, 'Serra Angel'); s.wu = putOn(s.a, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Return the Favor')); return s; };
T('6 Duel auto: Murder at my Angel: Return the Favor redirects it to their Wurmcoil Engine', () => {
  const s = rtf(); X.cast(s.a, 'Murder', true);
  check('Angel lives, Wurmcoil destroyed', isOn(s.b, 'Serra Angel') && !isOn(s.a, 'Wurmcoil Engine'), X.names(s.a) + ' // ' + X.names(s.b));
});
T('6 Duel seated: the defaults are Return the Favor, then the redirect mode; taking them plays the autopilot\'s game', () => {
  const s = rtf(), h = rtf(); X.cast(s.a, 'Murder', true);
  const qs = X.seated(h.b, null, () => X.cast(h.a, 'Murder', true));
  const c = qs.find(q => q.d.kind === 'counter'), m = qs.find(q => q.d.kind === 'mode');
  check('counter question default: Return the Favor', !!c && c.d.def && c.d.def.c && c.d.def.c.card.name === 'Return the Favor', c ? JSON.stringify(c.d.def && (c.d.def.c ? c.d.def.c.card.name : c.d.def)) : 'not asked');
  check('mode question default: redirect', !!m && m.d.def && m.d.def.mode === 'redirect', m ? m.d.def && m.d.def.mode : 'not asked');
  check('the same game (D.dump)', D.dump([s.a, s.b]) === D.dump([h.a, h.b]), X.names(h.a) + ' // ' + X.names(h.b));
});
T('6 Pod seated: the next opponent answers Murder with Return the Favor by default, the same as the autopilot', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); lands(gs[1], 3, 'Mountain'); putOn(gs[1], 'Serra Angel'); putOn(gs[0], 'Wurmcoil Engine'); gs[1].hand.push(inst(gs[1], 'Return the Favor')); return gs; };
  const gs = mk(), hs = mk(); X.cast(gs[0], 'Murder', true); X.seated(hs[1], null, () => X.cast(hs[0], 'Murder', true));
  check('autopilot: redirected (Angel lives)', isOn(gs[1], 'Serra Angel') && !isOn(gs[0], 'Wurmcoil Engine'), gs.map(X.names).join(' | '));
  check('seated defaults: the same game', D.dump(gs) === D.dump(hs), hs.map(X.names).join(' | '));
});
T('6 Practice seated: a non-default payment keeps the person\'s order: Forest pays {G}, Incubation Druid the {1}', () => {
  const g = X.bare(5); g.activeTurn = true; const dr = putOn(g, 'Incubation Druid'); dr.counters = 1; putOn(g, 'Forest'); putOn(g, 'Island');
  X.seated(g, d => d.kind === 'pay' ? [d.options.find(o => d.units[o.u].src.card.name === 'Forest' && o.role === 'G'), d.options.find(o => d.units[o.u].src.card.name === 'Incubation Druid' && o.role === 'generic')] : undefined, () => G.pay(g, { generic: 1, pips: [['G']], x: 0 }));
  const fl = (g.floating || []).map(u => [...u.colors].sort().join(''));
  check('Druid and Forest tapped; the Druid\'s two leftover mana are still any land colour (G or U), not the {G} it would make for the pip', dr.tapped && g.battlefield.find(p => p.card.name === 'Forest').tapped && fl.length === 2 && fl.every(c => c === 'GU'), fl.join('/'));
});
T('6 Duel seated: the same payment on the active player\'s turn of a duel', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const dr = putOn(s.a, 'Incubation Druid'); dr.counters = 1; putOn(s.a, 'Forest'); putOn(s.a, 'Island');
  X.seated(s.a, d => d.kind === 'pay' ? [d.options.find(o => d.units[o.u].src.card.name === 'Forest' && o.role === 'G'), d.options.find(o => d.units[o.u].src.card.name === 'Incubation Druid' && o.role === 'generic')] : undefined, () => G.pay(s.a, { generic: 1, pips: [['G']], x: 0 }));
  const fl = (s.a.floating || []).map(u => [...u.colors].sort().join(''));
  check('leftover G or U', fl.length === 2 && fl.every(c => c === 'GU'), fl.join('/'));
});

// ---------------------------------------------------------------- Goldfish and matches: decks of these cards play to the end
T('Goldfish / matches: a deck of these cards plays seeded games and matches to the end', () => {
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
const nameOf = o => o && (o.name || o.label || o.text || '');
(async () => {
  try {          // 5) Spellstutter Sprite from hand, three Faerie Seers out: X = 4 counters Wrath of God (mana value 4)
    const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); lands(s.b, 2, 'Island'); for (let i = 0; i < 3; i++) putOn(s.b, 'Faerie Seer'); putOn(s.b, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Spellstutter Sprite')); s.a.hand.push(inst(s.a, 'Wrath of God')); return { gs: [s.a, s.b] }; };
    let n = 0;
    const r = await remote(mk, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Wrath of God'), true); },
      q => { if (q.kind === 'counter' && q.seat === 1) { if (n++) return 'none'; const i = (q.options || []).findIndex(o => /Spellstutter/.test(nameOf(o))); return i >= 0 ? i : 'auto'; } return 'auto'; });
    const g = r.devs[0].gs;
    check('5 Remote: the counter question is on seat 1, both devices identical, no desync or hang', r.log.includes('1:counter') && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    check('5 Remote: the Sprite countered Wrath on both devices (Angel, Seers and Sprite live)', X.inGy(g[0], 'Wrath of God') && isOn(g[1], 'Serra Angel') && isOn(g[1], 'Spellstutter Sprite') && g[1].battlefield.filter(p => p.card.name === 'Faerie Seer').length === 3, X.names(g[1]));
    const mk0 = () => { const o = mk(); o.gs[1].battlefield = o.gs[1].battlefield.filter(p => p.card.name !== 'Faerie Seer'); return o; };
    const r0 = await remote(mk0, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Wrath of God'), true); }, q => q.kind === 'counter' && q.seat === 1 ? 'none' : 'auto');
    check('5 Remote, control: without Faeries the person passes, Wrath resolves on both devices', r0.same && !r0.desync && !r0.hang && !isOn(r0.devs[0].gs[1], 'Serra Angel'), X.names(r0.devs[0].gs[1]) + (r0.desync || '') + (r0.hang ? ' HANG' : ''));
  } catch (e) { check('5 remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  try {          // 3) a pod with two people (seats 0 and 1): Geralf's Messenger's opponent question reaches seat 0's device once
    const mk = () => { const gs = pod(); gs.forEach(x => yard(x, 3)); gs[0].hand.push(inst(gs[0], 'Geralf\'s Messenger')); return { gs }; };
    const r = await remote(mk, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Geralf\'s Messenger'), true); },
      q => { if (q.kind === 'player' && q.seat === 0) { const i = (q.options || []).findIndex(o => o && (o.pid === 2 || /\b2\b|c\b/.test(nameOf(o)))); return i >= 0 ? i : 'auto'; } return 'auto'; });
    const ps = r.log.filter(x => /:player$/.test(x));
    check('3 Remote pod: one player question, on seat 0; devices identical, no desync or hang', ps.length === 1 && ps[0] === '0:player' && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check('3 remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  try {          // 6) Return the Favor: the counter and mode questions reach the responder's device; the defaults redirect Murder on both devices
    const mk = () => { const s = rtf(); s.a.hand.push(inst(s.a, 'Murder')); return { gs: [s.a, s.b] }; };
    const r = await remote(mk, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Murder'), true); }, () => 'auto');
    const g = r.devs[0].gs;
    check('6 Remote: counter and mode questions on seat 1; devices identical', r.log.includes('1:counter') && r.log.includes('1:mode') && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    check('6 Remote: Murder redirected to Wurmcoil Engine on both devices', isOn(g[1], 'Serra Angel') && !isOn(g[0], 'Wurmcoil Engine'), X.names(g[0]) + ' // ' + X.names(g[1]));
  } catch (e) { check('6 remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  X.done();
})();
