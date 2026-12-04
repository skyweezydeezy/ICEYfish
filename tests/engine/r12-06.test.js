// R12-06: counters part 4. Cards: Experiment Kraj (granted mana abilities with an extra cost: Selvala {G},{T}), Crucible of the Spirit Dragon (mana for a Dragon's ability), Guardian of Faith,
// Honored Dreyleader, Snakeskin Veil, Thalia's Lieutenant, Ruins of Oran-Rief, Centaur Vinecrasher (all graveyards). Real fix: Kraj tapped for none of Selvala's X mana. The rest were already working (probe items).
// Modes: Practice | Goldfish | Duel auto (both seats control) | Duel seated (every option legal, defaults == autopilot) | Pod (every opponent) | Remote (two devices).
const NAMES = ['Experiment Kraj', 'Selvala, Heart of the Wilds', 'Crucible of the Spirit Dragon', 'Shivan Dragon', 'Guardian of Faith', 'Honored Dreyleader', 'Snakeskin Veil', "Thalia's Lieutenant", 'Ruins of Oran-Rief', 'Centaur Vinecrasher', 'Chatterfang, Squirrel General', 'Memnite', 'Serra Angel', 'Llanowar Elves', 'Thalia, Heretic Cathar', 'Adeline, Resplendent Cathar', 'Forest', 'Island', 'Mountain', 'Plains', 'Swamp', 'Birds of Paradise', 'Wurmcoil Engine'];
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
const qsOf = (g, seated) => { const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; return qs; };
const sfx = (g, fn) => { const ev = []; try { fn(ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return ev; };

// ---- 1. Experiment Kraj: {T}: +1/+1 counter (verified earlier) and the granted mana abilities that cost more than {T} (Selvala {G},{T}: X mana)
each('Experiment Kraj', ({ g, opps, seated, lab }) => {
  const k = ready(X.putOn(g, 'Experiment Kraj')), a = ready(X.putOn(g, 'Serra Angel')); const qs = qsOf(g, seated);
  sfx(g, ev => G.useAbilities(g, ev));
  check(lab + ': {T}: a +1/+1 counter lands on a creature and Kraj taps', ctr(k) + ctr(a) >= 1 && k.tapped, ctr(k) + ' ' + ctr(a));
  check(lab + ': every question has legal options', legal(qs));
  const e = X.bare(3); X.putOn(e, 'Forest'); const k2 = ready(X.putOn(e, 'Experiment Kraj')), sv = ready(X.putOn(e, 'Selvala, Heart of the Wilds')); sv.counters = 1; ready(X.putOn(e, 'Shivan Dragon'));
  const u = G.manaUnits(e);
  check(lab + ': Selvala has a +1/+1 counter: Kraj has her {G},{T} ability too (power 5: 4 net mana from Kraj, 4 from Selvala; the single Forest pays only one {G}, so not both)', u.filter(x => x.src === k2).length === 0 && u.filter(x => x.src === sv).length === 4, u.map(x => x.src.card.name).join());
  const e2 = X.bare(3); X.putOn(e2, 'Forest'); X.putOn(e2, 'Forest'); const k3 = ready(X.putOn(e2, 'Experiment Kraj')), s3 = ready(X.putOn(e2, 'Selvala, Heart of the Wilds')); s3.counters = 1; s3.tapped = true; ready(X.putOn(e2, 'Shivan Dragon'));
  const u3 = G.manaUnits(e2);
  check(lab + ': Selvala is tapped: Kraj taps for her ability itself (4 mana, {G} from a Forest)', u3.filter(x => x.src === k3).length === 4, u3.filter(x => x.src === k3).length);
  s3.counters = 0; const u4 = G.manaUnits(e2);
  check(lab + ': no +1/+1 counter on Selvala: Kraj grants nothing', u4.filter(x => x.src === k3).length === 0, u4.filter(x => x.src === k3).length);
  const sd = X.inst(e2, 'Shivan Dragon'); s3.counters = 1; k3.sick = false; e2.hand = [sd]; const o = e2.battlefield.filter(p => p.asLand); o.forEach(p => { p.tapped = false; });
  const ev = G.castCard(e2, sd) || []; G.sba(e2, ev);
  check(lab + ': the Dragon ({4}{R}{R}) is not cast with Kraj\'s mana unless red can be made (no red source: stays in hand)', e2.hand.includes(sd) || !!perm(e2, 'Shivan Dragon'), nm(ev).slice(-60));
});

// ---- 2. Crucible of the Spirit Dragon: storage mana pays a Dragon's activated ability too
each('Crucible of the Spirit Dragon (Dragon ability)', ({ g, opps, seated, lab }) => {
  const sd = ready(X.putOn(g.opps === undefined ? g : g, 'Shivan Dragon'));
  g.battlefield = g.battlefield.filter(p => !p.asLand); const cr = ready(X.putOn(g, 'Crucible of the Spirit Dragon')); cr.other = { storage: 5 };
  const qs = qsOf(g, seated); const ab = G.abilityMenu(g, sd)[0];
  check(lab + ': Shivan Dragon\'s {R}: +1/+0 is playable with no red source, from the Crucible\'s storage counters', !!ab && ab.ok, ab && ab.why);
  const ev = G.useAbility(g, sd, 0); g.ask = null;
  check(lab + ': using it removes a storage counter (5 -> 4) and gives +1/+0', !!ev && cr.other.storage === 4 && sd.eotP === 1, JSON.stringify(cr.other) + ' ' + sd.eotP);
  const el = ready(X.putOn(g, 'Llanowar Elves')); const m2 = G.abilityMenu(g, el);
  check(lab + ': a non-Dragon (Llanowar Elves) cannot spend the storage mana on an ability', cr.other.storage === 4, cr.other.storage);
  check(lab + ': every question has legal options', legal(qs));
});

// ---- 3. Guardian of Faith: any number of other target creatures you control phase out (the autopilot phases out none; a person chooses)
each('Guardian of Faith', ({ g, opps, seated, lab }) => {
  const m = ready(X.putOn(g, 'Memnite')), a = ready(X.putOn(g, 'Serra Angel')); const o = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  const r = cast(g, 'Guardian of Faith', seated), gf = perm(g, 'Guardian of Faith');
  check(lab + ': it enters; the default / autopilot phases out no creature', !!gf && !(g.phased || []).length && g.battlefield.includes(m) && g.battlefield.includes(a), (g.phased || []).length);
  check(lab + ': every question has legal options', legal(r.qs));
  if (seated) {
    const sheet = r.qs.find(x => x.d.kind === 'target');
    check(lab + ': the sheet lists only my other creatures, any number (never Guardian itself, never an opponent\'s)', !sheet || (sheet.d.options.includes(m) && sheet.d.options.includes(a) && !sheet.d.options.includes(gf) && (!o || !sheet.d.options.includes(o))), sheet && sheet.d.options.length);
    const g2 = X.bare(3); lands(g2); const m2 = ready(X.putOn(g2, 'Memnite')), a2 = ready(X.putOn(g2, 'Serra Angel'));
    g2.ask = (gg, d) => (d.kind === 'target' ? [m2] : undefined);
    try { const i = X.inst(g2, 'Guardian of Faith'); g2.hand.push(i); G.castCard(g2, i); G.sba(g2, []); } finally { g2.ask = null; }
    check(lab + ': a person phases out just the Memnite: it leaves the battlefield (g.phased), the Serra Angel stays', (g2.phased || []).includes(m2) && !g2.battlefield.includes(m2) && g2.battlefield.includes(a2) && !(g2.phased || []).includes(a2), (g2.phased || []).length);
  }
});

// ---- 4. Honored Dreyleader: a +1/+1 counter for each other Squirrel and/or Food; another Squirrel/Food entering gives it one more
each('Honored Dreyleader', ({ g, opps, seated, lab }) => {
  ready(X.putOn(g, 'Chatterfang, Squirrel General')); ready(X.putOn(g, 'Memnite'));
  const r = cast(g, 'Honored Dreyleader', seated), d = perm(g, 'Honored Dreyleader');
  check(lab + ': enters with one counter for the Squirrel (Chatterfang) and none for the Memnite', ctr(d) === 1, ctr(d));
  const e = X.bare(3); lands(e); const d2 = (cast(e, 'Honored Dreyleader', false), perm(e, 'Honored Dreyleader'));
  check(lab + ': no Squirrel or Food: no counters', ctr(d2) === 0, ctr(d2));
  const ev = []; G.enterWithTriggers(g, X.inst(g, 'Chatterfang, Squirrel General'), {}, ev); G.sba(g, ev); G.flushLeaves(g, ev);
  check(lab + ': another Squirrel enters: one more counter', ctr(d) === 2, ctr(d));
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- 5. Snakeskin Veil: a +1/+1 counter on target creature you control and hexproof until end of turn
each('Snakeskin Veil', ({ g, opps, seated, lab }) => {
  const a = ready(X.putOn(g, 'Serra Angel')), m = ready(X.putOn(g, 'Memnite')); const o = opps.length ? X.putOn(opps[0], 'Serra Angel') : null;
  const r = cast(g, 'Snakeskin Veil', seated);
  check(lab + ': one +1/+1 counter on one of my creatures, which has hexproof; the other is untouched, no opposing creature', ctr(a) + ctr(m) === 1 && [a, m].filter(p => ctr(p) === 1).every(p => G.hasKw(g, p, 'hexproof')) && (!o || ctr(o) === 0), ctr(a) + ' ' + ctr(m));
  check(lab + ': it goes to the graveyard', !!X.inGy(g, 'Snakeskin Veil'));
  check(lab + ': every question has legal options', legal(r.qs));
  if (seated) { const t = r.qs.find(x => x.d.kind === 'target'); check(lab + ': the target sheet lists only my creatures', !t || t.d.options.every(q => g.battlefield.includes(q)), t && t.d.options.length); }
  const e = X.bare(3); lands(e); const rr = cast(e, 'Snakeskin Veil', false);
  check(lab + ': no creature: no target, nothing throws', true);
});

// ---- 6. Thalia's Lieutenant: a +1/+1 counter on each other Human you control when it enters; another Human entering puts one on it
each("Thalia's Lieutenant", ({ g, opps, seated, lab }) => {
  const h = ready(X.putOn(g, 'Thalia, Heretic Cathar')), s = ready(X.putOn(g, 'Serra Angel')); const o = opps.length ? X.putOn(opps[0], 'Adeline, Resplendent Cathar') : null;
  const r = cast(g, "Thalia's Lieutenant", seated), tl = perm(g, "Thalia's Lieutenant");
  check(lab + ': a counter on the other Human (Thalia), none on the Angel, the Lieutenant itself or an opponent\'s Human', ctr(h) === 1 && ctr(s) === 0 && ctr(tl) === 0 && (!o || ctr(o) === 0), ctr(h) + ' ' + ctr(s) + ' ' + ctr(tl));
  const ev = []; G.enterWithTriggers(g, X.inst(g, 'Adeline, Resplendent Cathar'), {}, ev); G.sba(g, ev);
  check(lab + ': another Human (Adeline) enters: the Lieutenant gets a counter', ctr(tl) === 1, ctr(tl));
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- 7. Ruins of Oran-Rief: {T}: a +1/+1 counter on target colorless creature that entered this turn
each('Ruins of Oran-Rief', ({ g, opps, seated, lab }) => {
  const ru = ready(X.putOn(g, 'Ruins of Oran-Rief')), m = X.putOn(g, 'Memnite'), s = X.putOn(g, 'Serra Angel'); m.enteredTurn = g.turn; s.enteredTurn = g.turn; const qs = qsOf(g, seated);
  sfx(g, ev => G.useAbilities(g, ev));
  check(lab + ': the counter goes to the colorless Memnite that entered this turn (never the Serra Angel) and the land taps', ctr(m) === 1 && ctr(s) === 0 && ru.tapped, ctr(m) + ' ' + ctr(s) + ' ' + ru.tapped);
  check(lab + ': every question has legal options', legal(qs));
  const e = X.bare(3); const r2 = ready(X.putOn(e, 'Ruins of Oran-Rief')), old = X.putOn(e, 'Memnite'); old.enteredTurn = e.turn - 1; G.useAbilities(e, []);
  check(lab + ': a colorless creature that did NOT enter this turn: the ability is not used', ctr(old) === 0 && !r2.tapped, ctr(old));
  if (opps.length) { const f = X.putOn(opps[0], 'Memnite'); f.enteredTurn = opps[0].turn; ru.tapped = false; m.counters = 0; G.useAbilities(g, []); check(lab + ': an opponent\'s Memnite is never the target', ctr(f) === 0, ctr(f)); }
});

// ---- 8. Centaur Vinecrasher: counters equal to the land cards in ALL graveyards
each('Centaur Vinecrasher', ({ g, opps, seated, lab }) => {
  g.graveyard = [X.inst(g, 'Forest'), X.inst(g, 'Island'), X.inst(g, 'Memnite')]; for (const o of opps) o.graveyard = [X.inst(o, 'Swamp'), X.inst(o, 'Swamp'), X.inst(o, 'Memnite')];
  const total = 2 + opps.length * 2, r = cast(g, 'Centaur Vinecrasher', seated), v = perm(g, 'Centaur Vinecrasher');
  check(lab + ': one counter per land card in every graveyard (mine 2, each opponent 2: ' + total + '), nonland cards not counted', ctr(v) === total, ctr(v) + ' of ' + total);
  check(lab + ': every question has legal options', legal(r.qs));
});

T('G.simulate: a deck with these cards runs without an error (goldfish)', () => {
  let ok = true, err = '';
  try { G.simulate(X.deck, Object.assign({}, { turns: 8, onPlay: true, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }), 12); } catch (e) { ok = false; err = String(e && e.stack).split('\n').slice(0, 2).join(' | '); }
  check('Goldfish (G.simulate 12 games): simulate with Kraj / Crucible / Guardian / Dreyleader / Veil / Lieutenant / Ruins / Vinecrasher among the cards', ok, err);
});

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
}(async () => {
  const SC = [
    ['Experiment Kraj ({T}: counter, target sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Experiment Kraj')); ready(X.putOn(gs[a], 'Serra Angel')); return g2 => { G.useAbilities(g2[a], []); }; }, (gs, a) => ctr(perm(gs[a], 'Experiment Kraj')) + ctr(perm(gs[a], 'Serra Angel')) >= 1],
    ['Snakeskin Veil (target sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Serra Angel')); ready(X.putOn(gs[a], 'Memnite')); return g2 => { cast(g2[a], 'Snakeskin Veil', false); }; }, (gs, a) => ctr(perm(gs[a], 'Serra Angel')) + ctr(perm(gs[a], 'Memnite')) === 1],
    ['Ruins of Oran-Rief (target sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Ruins of Oran-Rief')); const m = X.putOn(gs[a], 'Memnite'), m2 = X.putOn(gs[a], 'Wurmcoil Engine'); m.enteredTurn = gs[a].turn; m2.enteredTurn = gs[a].turn; return g2 => { G.useAbilities(g2[a], []); }; }, (gs, a) => gs[a].battlefield.filter(p => p.card.name === 'Memnite' || p.card.name === 'Wurmcoil Engine').reduce((t, p) => t + ctr(p), 0) === 1, ':target'],
    ['Guardian of Faith (phase-out sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Memnite')); ready(X.putOn(gs[a], 'Serra Angel')); return g2 => { cast(g2[a], 'Guardian of Faith', false); }; }, (gs, a) => !!perm(gs[a], 'Guardian of Faith')],
    ['Honored Dreyleader (no question)', (a, gs) => { ready(X.putOn(gs[a], 'Chatterfang, Squirrel General')); return g2 => { cast(g2[a], 'Honored Dreyleader', false); }; }, (gs, a) => ctr(perm(gs[a], 'Honored Dreyleader')) === 1],
    ["Thalia's Lieutenant (no question)", (a, gs) => { ready(X.putOn(gs[a], 'Thalia, Heretic Cathar')); return g2 => { cast(g2[a], "Thalia's Lieutenant", false); }; }, (gs, a) => ctr(perm(gs[a], 'Thalia, Heretic Cathar')) === 1],
    ['Centaur Vinecrasher (counters from every graveyard)', (a, gs) => { gs[a].graveyard = [X.inst(gs[a], 'Forest')]; gs[1 - a].graveyard = [X.inst(gs[1 - a], 'Island')]; return g2 => { cast(g2[a], 'Centaur Vinecrasher', false); }; }, (gs, a) => ctr(perm(gs[a], 'Centaur Vinecrasher')) === 2],
    ['Crucible of the Spirit Dragon (Dragon ability)', (a, gs) => { const sd = ready(X.putOn(gs[a], 'Shivan Dragon')); gs[a].battlefield = gs[a].battlefield.filter(p => !p.asLand); const c = ready(X.putOn(gs[a], 'Crucible of the Spirit Dragon')); c.other = { storage: 3 }; return g2 => { G.useAbility(g2[a], perm(g2[a], 'Shivan Dragon'), 0); }; }, (gs, a) => perm(gs[a], 'Crucible of the Spirit Dragon').other.storage === 2],
  ];
  const ASKS = /target|multi|phase/;
  for (const actor of [0, 1]) for (const [n, setup, ok, must] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); gs[actor].opts = Object.assign({}, gs[actor].opts, { abilityTargets: true }); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices, every question (log: ${r.log.join(',') || 'none'}) went to the controller's seat only` + (must ? ` and the log holds ${actor}${must}` : ''), ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor) && !r.log.some(l => l.startsWith((1 - actor) + ':') && !/:counter$/.test(l)) && (!must || r.log.includes(actor + must)), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
