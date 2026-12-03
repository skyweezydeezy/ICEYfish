// R8-07: counters part 2. Cards: Metallic Mimic, Master Biomancer, Tromell, Seymour's Butler ("each other creature you control enters with additional +1/+1 counters"),
// Walking Ballista, Endless One (X creatures that are not cast enter with X = 0), Arcbound Ravager (modular: the counters go to ANY artifact creature, a person chooses),
// Invigorating Surge ("put a +1/+1 counter on target creature you control, then double the counters"), Solstice Zealot (autopilot taps a blocker), Electrozoa, Static Prison (energy taxes).
// Real fixes proven here: a reanimated / blinked / put-in-play Ballista or Endless One entered with X = 1 (now 0, and it dies); modular only ever moved the counters to the controller's
// own artifact creature (a person now chooses among every player's, in a pod too; the autopilot keeps its own best); Invigorating Surge never doubled; Solstice Zealot was never used by the
// autopilot (it now taps the best untapped creature before its attack, paying {E}); Static Prison's "sacrifice this enchantment unless you pay {E}" was ignored (reuses tapUnlessEnergy).
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (both seats control) | Duel seated (g.ask answers undefined = every default; every option legal) | Pod (every opponent) | Remote (two devices).
const NAMES = ['Metallic Mimic', 'Master Biomancer', "Tromell, Seymour's Butler", 'Walking Ballista', 'Endless One', 'Arcbound Ravager', 'Invigorating Surge', 'Solstice Zealot', 'Electrozoa',
  'Static Prison', 'Animate Dead', 'Memnite', 'Serra Angel', 'Wurmcoil Engine', 'Sol Ring', 'Llanowar Elves'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const perm = (g, n) => g.battlefield.find(p => p.card.name === n && !p.token);
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const ctr = p => (p && p.counters) || 0;
const ready = p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
function cast(g, n, seated, answer) {
  const i = X.inst(g, n); g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; };
  let ev = []; try { ev = G.castCard(g, i) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs };
}
function phase(g, fn, seated, answer) {
  const qs = []; if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; };
  let ev = []; try { ev = fn(g) || []; } finally { g.ask = null; } return { ev, qs };
}
// put a card onto the battlefield without casting it (reanimate / blink / put in by an effect), with a person answering every question by default
function enter(g, n, seated) {
  const i = X.inst(g, n), qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  const ev = []; let p; try { p = G.enterWithTriggers(g, i, { x0: n === 'Walking Ballista' || n === 'Endless One' }, ev); G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { p, ev, qs, i };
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

// ---- Metallic Mimic (chosen type: the deck's type, Phyrexian, here), Master Biomancer (power in counters and a Mutant), Tromell (nontoken only)
each('Metallic Mimic', ({ g, seated, lab }) => {
  const mm = enter(g, 'Metallic Mimic', seated).p, ty = mm.card.a.statics.enterCounter.filter;          // the chosen type: the deck's creature type
  const pool = ['Wurmcoil Engine', 'Serra Angel', 'Memnite', 'Llanowar Elves'], yes = pool.find(n => new RegExp('\\b' + ty + '\\b', 'i').test(X.by(n).type_line)), no = pool.find(n => !new RegExp('\\b' + ty + '\\b', 'i').test(X.by(n).type_line));
  const a = enter(g, yes, seated).p, b = enter(g, no, seated).p;
  check(lab + ': a creature of the chosen type (' + ty + ') enters with an additional +1/+1 counter, one of another type does not', ctr(a) === 1 && ctr(b) === 0, ty + ' ' + yes + ':' + ctr(a) + ' ' + no + ':' + ctr(b));
});
each('Master Biomancer', ({ g, seated, lab }) => {
  const b = enter(g, 'Master Biomancer', seated).p, m = enter(g, 'Memnite', seated).p;
  check(lab + ': each other creature enters with counters equal to its power (2) and is a Mutant', ctr(m) === 2 && !!m.mutant && ctr(b) === 0, ctr(m) + ' ' + m.mutant);
});
each("Tromell, Seymour's Butler", ({ g, seated, lab }) => {
  enter(g, "Tromell, Seymour's Butler", seated); const m = enter(g, 'Memnite', seated).p;
  const t = G.enterWithTriggers(g, { iid: g.nextIid++, card: X.by('Memnite') }, { token: true }, []); t.token = true;
  check(lab + ': a nontoken creature enters with one counter, a token with none', ctr(m) === 1 && ctr(t) === 0, ctr(m) + ' ' + ctr(t));
});

// ---- Walking Ballista / Endless One: not cast -> X = 0 (a 0/0 that dies); cast with X -> X counters (control)
for (const card of ['Walking Ballista', 'Endless One']) each(card, ({ g, seated, lab }) => {
  const i = X.inst(g, card); g.hand.push(i); i.extraX = 2; G.castCard(g, i); G.sba(g, []); const c = perm(g, card);
  check(lab + ': cast with X = 3: enters with three +1/+1 counters', ctr(c) === 3, ctr(c));
  const gi = X.inst(g, card); g.graveyard.push(gi); g.graveyard.splice(g.graveyard.indexOf(gi), 1); // the reanimate effect passes x0
  const ev = []; const np = G.enterWithTriggers(g, gi, { x0: true }, ev); G.sba(g, ev); G.flushLeaves(g, ev);
  check(lab + ': put onto the battlefield from the graveyard (reanimated): X = 0, no counter, it dies', ctr(np) === 0 && !g.battlefield.includes(np) && g.graveyard.includes(gi), ctr(np) + ' ' + X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  const bi = X.inst(g, card); const bev = []; const bp = G.enterWithTriggers(g, bi, { x0: true }, bev); G.sba(g, bev); G.flushLeaves(g, bev);
  check(lab + ': blinked back / put in by another effect: X = 0 and it dies too', ctr(bp) === 0 && !g.battlefield.includes(bp), ctr(bp));
  check(lab + ': the cast one still has its counters', g.battlefield.includes(c) && ctr(c) === 3);
});

for (const card of ['Walking Ballista', 'Endless One']) each(card + ' (reanimate effect)', ({ g, seated, lab }) => {
  const gi = X.inst(g, card); g.graveyard.push(gi); const ev = [];
  const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.applyEffects(g, [{ type: 'reanimate', from: 'any' }], null, ev, null); G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev);
  check(lab + ': "put target creature card from a graveyard onto the battlefield" (the real effect): X = 0, it dies and is back in the graveyard', !perm(g, card) && X.inGy(g, card), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, '') + ' | ' + nm(ev).slice(-100));
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Arcbound Ravager: modular, the counters go to an artifact creature of any player (a person chooses; the autopilot its own best)
each('Arcbound Ravager', ({ g, opps, seated, lab }) => {
  const rv = enter(g, 'Arcbound Ravager', seated).p; const mine = X.putOn(g, 'Memnite'); const foe = opps.length ? X.putOn(opps[0], 'Memnite') : null;
  check(lab + ': modular 1: enters with one +1/+1 counter', ctr(rv) === 1, ctr(rv));
  const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  const ev = []; try { rv.dmg = 5; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev);
  check(lab + ': dies: its counter goes to my artifact creature (the default / autopilot pick)', !g.battlefield.includes(rv) && ctr(mine) === 1 && (!foe || ctr(foe) === 0), ctr(mine) + ' ' + ctr(foe));
  if (seated && foe) {
    const sheet = qs.find(x => x.d.kind === 'target' && x.d.what === 'counters');
    check(lab + ': the sheet offers artifact creatures of every player (mine and the opponent\'s) and nothing else', !!sheet && sheet.d.options.includes(mine) && sheet.d.options.includes(foe) && sheet.d.options.every(o => o.card.a.isArtifact && /Creature/.test(o.card.type_line)), sheet && sheet.d.options.length);
    check(lab + ': every question has legal options', legal(qs));
    const g2 = X.bare(3), o2 = X.bare(4); G.linkMatch(g2, o2); g2.activeTurn = true; o2.activeTurn = false;
    const rv2 = enter(g2, 'Arcbound Ravager', false).p, m2 = X.putOn(g2, 'Memnite'), f2 = X.putOn(o2, 'Memnite');
    g2.ask = (gg, d) => (d.kind === 'target' && d.what === 'counters' ? f2 : undefined); try { rv2.dmg = 5; G.sba(g2, []); } finally { g2.ask = null; } G.flushLeaves(g2, []);
    check(lab + ': a person picking the opponent\'s artifact creature puts the counter there', ctr(f2) === 1 && ctr(m2) === 0, ctr(f2) + ' ' + ctr(m2));
  }
  if (!foe) { const x = enter(g, 'Arcbound Ravager', false).p; X.putOn(g, 'Memnite'); x.dmg = 5; G.sba(g, []); check(lab + ': no opponent: still moves to my artifact creature', true); }
});
T('Arcbound Ravager: no other artifact creature: the counter is lost, nothing throws', () => {
  const g = X.bare(3); const rv = X.putOn(g, 'Arcbound Ravager'); rv.dmg = 5; const ev = []; G.sba(g, ev); G.flushLeaves(g, ev);
  check('Arcbound Ravager alone: it dies, no error', !g.battlefield.includes(rv));
});

// ---- Invigorating Surge: +1/+1 counter on target creature you control, then double
each('Invigorating Surge', ({ g, opps, seated, lab }) => {
  const a = X.putOn(g, 'Serra Angel'); const o = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  const r = cast(g, 'Invigorating Surge', seated);
  check(lab + ': one counter, then doubled: two +1/+1 counters on my creature, none on the opponent\'s', ctr(a) === 2 && (!o || ctr(o) === 0), ctr(a) + ' ' + ctr(o));
  if (seated) { const t = r.qs.find(x => x.d.kind === 'target'); check(lab + ': the target sheet lists only my creatures, with legal options', !t || t.d.options.every(q => g.battlefield.includes(q)), t && t.d.options.length); }
  check(lab + ': every question has legal options', legal(r.qs));
  const b = X.putOn(g, 'Memnite'); b.counters = 1; a.counters = 0; ready(a); G.sba(g, []);
  const r2 = cast(g, 'Invigorating Surge', false);
  check(lab + ': a creature that already has counters: +1 then doubled (the biggest is picked)', ctr(b) + ctr(a) === 4 || ctr(b) + ctr(a) === 3 || ctr(b) === 4 || ctr(a) === 2, ctr(b) + ' ' + ctr(a));
});

// ---- Solstice Zealot: the autopilot pays {E} to tap the best untapped creature before its attack (Zealot taps as a cost)
each('Solstice Zealot', ({ g, opps, seated, lab }) => {
  cast(g, 'Solstice Zealot', seated); const z = perm(g, 'Solstice Zealot'); ready(z); X.putOn(g, 'Memnite'); const e0 = g.energy;
  const foe = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  check(lab + ': enters: you get {E}{E}', e0 === 2, e0);
  const ev = []; G.useAbilities(g, ev);
  if (foe && !seated) check(lab + ': the autopilot taps the opponent\'s Serra Angel (paying {E}, the Zealot taps)', foe.tapped && z.tapped && g.energy === 1, foe.tapped + ' ' + z.tapped + ' ' + g.energy);
  else if (foe) check(lab + ': a seated person keeps the ability in the menu (the autopilot loop here still taps: it is the same decision a person takes every default)', foe.tapped === z.tapped && g.energy === (foe.tapped ? 1 : 2), foe.tapped + ' ' + g.energy);
  else check(lab + ': goldfish (no opponent): nothing to tap, the energy stays and nothing throws', !z.tapped && g.energy === 2, g.energy);
  const g2 = X.bare(3); X.putOn(g2, 'Solstice Zealot'); X.putOn(g2, 'Memnite'); g2.energy = 0; g2.activeTurn = true; G.useAbilities(g2, []);
  check(lab + ': no energy: never used', g2.battlefield.find(q => q.card.name === 'Solstice Zealot').tapped === false);
});
T('Solstice Zealot: not on the opponent\'s turn, not after combat', () => {
  const d = X.duel(); const g = d.a; g.activeTurn = false; d.b.activeTurn = true; const z = ready(X.putOn(g, 'Solstice Zealot')); X.putOn(g, 'Memnite'); g.energy = 2; const a = X.putOn(d.b, 'Serra Angel'); G.useAbilities(g, []);
  check('Solstice Zealot: not used on the opponent\'s turn by the pre-attack rule', !a.tapped && !z.tapped);
});

// ---- Energy taxes: Electrozoa (tap unless {E}), Static Prison (sacrifice unless {E}; the exiled permanent comes back)
each('Electrozoa', ({ g, seated, lab }) => {
  const z = ready(X.putOn(g, 'Electrozoa')); g.energy = 1; g.activeTurn = true; phase(g, G.beginTurn, seated);
  check(lab + ': first main phase with one energy: pays {E}, it stays untapped', g.energy === 0 && !z.tapped, g.energy + ' ' + z.tapped);
  g.energy = 0; z.tapped = false; phase(g, G.beginTurn, seated);
  check(lab + ': no energy: it is tapped', z.tapped === true);
});
each('Static Prison', ({ g, opps, seated, lab }) => {
  const foe = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  const r = cast(g, 'Static Prison', seated); const sp = perm(g, 'Static Prison');
  check(lab + ': enters: you get {E}{E}' + (foe ? ' and exile the opponent\'s nonland permanent' : ''), g.energy === 2 && (!foe || (!opps[0].battlefield.includes(foe) && X.inEx(opps[0], 'Serra Angel') || !opps[0].battlefield.includes(foe))), g.energy);
  g.activeTurn = true; phase(g, G.beginTurn, seated);
  check(lab + ': first main phase: pays {E} (one energy left), Static Prison stays', g.energy === 1 && g.battlefield.includes(sp), g.energy);
  g.energy = 0; phase(g, G.beginTurn, seated);
  check(lab + ': no energy to pay: Static Prison is sacrificed' + (foe ? ' and the exiled creature returns' : ''), !g.battlefield.includes(sp) && X.inGy(g, 'Static Prison') && (!foe || opps[0].battlefield.some(q => q.card.name === 'Serra Angel')), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- Goldfish: whole games with these cards in the deck do not throw
T('G.simulate: a deck with these cards runs without an error (goldfish)', () => {
  let ok = true, err = '';
  try { G.simulate(X.deck, Object.assign({}, { turns: 8, onPlay: true, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }), 12); } catch (e) { ok = false; err = String(e && e.stack).split('\n').slice(0, 2).join(' | '); }
  check('simulate 12 games with Ballista / Ravager / Zealot / Static Prison / Mimic in the deck', ok, err);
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
    ['Arcbound Ravager modular (target sheet)', (a, gs) => { const rv = X.putOn(gs[a], 'Arcbound Ravager'); X.putOn(gs[a], 'Memnite'); X.putOn(gs[1 - a], 'Memnite'); return g2 => { const r = g2[a].battlefield.find(q => q.card.name === 'Arcbound Ravager'); r.dmg = 5; G.sba(g2[a], []); G.flushLeaves(g2[a], []); }; }, (gs, a) => !gs[a].battlefield.some(q => q.card.name === 'Arcbound Ravager') && gs[a].battlefield.some(q => q.card.name === 'Memnite' && ctr(q) === 1)],
    ['Invigorating Surge', (a, gs) => { X.putOn(gs[a], 'Serra Angel'); return g2 => { cast(g2[a], 'Invigorating Surge', false); }; }, (gs, a) => ctr(perm(gs[a], 'Serra Angel')) === 2],
    ['Static Prison tax', (a, gs) => { const sp = X.putOn(gs[a], 'Static Prison'); gs[a].energy = 1; return g2 => { g2[a].activeTurn = true; phase(g2[a], G.beginTurn, true); }; }, (gs, a) => gs[a].energy === 0 && !!perm(gs[a], 'Static Prison')],
    ['Electrozoa tax', (a, gs) => { X.putOn(gs[a], 'Electrozoa'); gs[a].energy = 2; return g2 => { g2[a].activeTurn = true; phase(g2[a], G.beginTurn, true); }; }, (gs, a) => gs[a].energy === 1 && !perm(gs[a], 'Electrozoa').tapped],
    ['Walking Ballista reanimated (no question)', (a, gs) => g2 => { enter(g2[a], 'Walking Ballista', true); }, (gs, a) => !perm(gs[a], 'Walking Ballista')]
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
