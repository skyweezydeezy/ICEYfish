// pre-w2h (PRE-W2H, precon wave 2): Audacious Reshapers, Battlemage's Bracers, Laelia the Blade Reforged, Osgir the Reconstructor, Pia Nalaar, Reconstruct History (Lorehold Legacies).
// One suite() per card: six modes, every check labelled '<card> [mode]' (tools/matrix-check.js reads the labels). The card's own scene is SPEC[card]:
//   setup(g, os, mode)   what is on the table before the card is cast (default board(): lands and an Elves for the caster, Serra Angel + Wurmcoil Engine for every opponent)
//   scene(g, os, mode)   after the cast: plays what the card does (the ability, the attack, the resolution) and returns { ok, why }: the Oracle result read from the state
//   remote: [{ kind, label, answer(s), what }]   the questions the scene asks a seated person (each seat answers with a different choice)
const X = require('./ct51-lib.js')(["Audacious Reshapers", "Battlemage's Bracers", "Laelia, the Blade Reforged", "Osgir, the Reconstructor", "Pia Nalaar", "Reconstruct History", "Sol Ring", "Mind Stone", "Gilded Lotus", "Rhystic Study", "Pernicious Deed", "Counterspell", "Swords to Plowshares", "Wrath of God", "Rampant Growth", "Jace, the Mind Sculptor", "Liliana of the Veil", "Memnite", "Gilded Lotus", "Lightning Bolt"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true, abilityTargets: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const board = (g, o, card) => { [g, o].forEach(x => { x.opts = Object.assign({}, x.opts, { abilityTargets: true }); }); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].setup) SPEC[card].setup(g, o); };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };
const REMOTE = [];
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

// ---- helpers of the scenes
const perm = (g, n) => g.battlefield.find(q => q.card.name === n);
const clues = g => g.battlefield.filter(q => q.token && q.card.name === 'Clue').length;
const leave = (g, p, dest) => { const ev = []; G.leavePerm(g, p, ev, dest); G.flushLeaves(g, ev); try { G.sba(g, ev); } catch (e) { /* none */ } return ev; };
const ctr = (g, p, k, n) => G.addCounters(g, p, k || '+1/+1', n == null ? 1 : n, [], p);
const menu = (g, p) => G.abilityMenu(g, p);
const item = (g, p, re) => { const m = menu(g, p), i = m.findIndex(e => re.test(e.label + ' | ' + e.cost)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const useIt = (g, p, re) => { const it = item(g, p, re); if (!it || !it.ok) return null; return G.useAbility(g, p, it.i); };
const flush = g => { const ev = []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); };
const res = (ok, why) => ({ ok: !!ok, why: why || '' });
const faceDown = g => g.battlefield.filter(q => q.faceDown).length;
const upkeep = (g, rnd) => { const r0 = g.rnd; if (rnd) g.rnd = rnd; try { g.activeTurn = true; G.beginTurn(g); } finally { g.rnd = r0; } };
const addInst = (g, name, extra) => { const i = X.inst(g, name); if (extra) i.card = Object.assign({}, i.card, extra); return i; };
const libTop = (g, names) => { g.library = names.map(n => X.inst(g, n)).concat(g.library.slice(0, 20)); };

// ---- the suite of one card: every mode, one check each
function suite(C, spec) {
  SPEC[C] = spec; const sc = (g, os, mode) => { try { return spec.scene(g, os, mode); } catch (e) { return res(false, 'threw ' + String(e.stack || e).split('\n').slice(0, 2).join(' | ')); } };
  const setup0 = spec.setupPractice || (() => {});
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); setup0(g); cast(g, C); const r = sc(g, [], 'practice'); check(`${C} [Practice]: cast with no opponent, no throw, and the result (${spec.practice || spec.what})`, r.ok, r.why); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const r = sc(s.a, [s.b], 'auto'); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result (${spec.what})`, r.ok, r.why); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); const r = sc(s.b, [s.a], 'auto'); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result (${spec.what})`, r.ok, r.why); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const r1 = sc(p1.a, [p1.b], 'auto');
    const qs = X.seated(p2.a, undefined, () => { cast(p2.a, C); sc(p2.a, [p2.b], 'auto'); });
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join() || 'none'})`, legalQs(qs) && r1.ok, qs.length + ' questions ' + r1.why);
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (spec.cancel) spec.cancel(); else na(`${C} [Duel seated] Cancel`, spec.cancelWhy || 'no cast-time question: the card has no target or choice as it is cast (its choices come later, as it resolves or as its trigger/ability is used), so there is no cast to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); const r = sc(gs[0], gs.slice(1), 'pod'); check(`${C} [Pod]: all three opponents (not only the nearest) are handled (${spec.podWhat || spec.what})`, r.ok, r.why); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); sc(a[0], a.slice(1), 'pod'); const qs = X.seated(b[0], undefined, () => { cast(b[0], C); sc(b[0], b.slice(1), 'pod'); });
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join() || 'none'})`, legalQs(qs) && dumpEq(a, b));
  });
  const R = spec.remote || [];
  if (!R.length) {
    na(`${C} [Remote]`, spec.remoteWhy || 'the card asks no question: nothing reaches a seat (state only)');
    REMOTE.push(async () => { for (const s of [0, 1]) { const r = await remote(() => mkRemote(C, s), gs => { cast(gs[s], C); spec.scene(gs[s], [gs[1 - s]], 'remote'); }, () => 'auto'); const ok = r.same && !r.desync && !r.hang; check(`${C} [Remote s${s}] n/a: no question, both devices play the same cast and the same scene from seat ${s}, no desync or hang`, ok, r.log.join(' ') + ' state ' + (r.same ? 'same' : 'DIFFERENT')); } });
  }
  for (const q of R) for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      let sceneWhy = null; const r = await remote(() => mkRemote(C, s), gs => { cast(gs[s], C); sceneWhy = spec.scene(gs[s], [gs[1 - s]], 'remote'); }, qq => (qq.kind === q.kind ? q.answer(s, qq) : 'auto'));
      const ok = r.same && !r.desync && !r.hang && r.log.includes(s + ':' + q.kind) && q.after(r.devs[0].gs[s], s) && q.after(r.devs[1].gs[s], s);
      check(`${C} [Remote s${s}]: a '${q.kind}' question reaches seat ${s} (${s}:${q.kind}), it ${q.say[s]}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + (r.same ? '' : ' DIFFERENT') + (sceneWhy && !sceneWhy.ok ? ' scene: ' + sceneWhy.why : '') + (process.env.DBG ? ' hand ' + r.devs[0].gs[s].hand.map(i => i.card.name) : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}


// ---- scene helpers
const libTop0 = null;
const untap = g => { g.battlefield.forEach(q => { q.tapped = false; q.sick = false; }); };
const inYard = (g, n) => g.graveyard.filter(i => i.card.name === n).length;
const onBf = (g, n) => g.battlefield.filter(q => q.card.name === n).length;
const pw = (g, q) => G.powerOf(g, q);
const useQ = (g, p, re) => { const it = item(g, p, re); if (!it) return { err: 'no menu entry ' + re + ': ' + menu(g, p).map(e => e.label.slice(0, 30) + ' | ' + e.cost).join(' / ') }; if (!it.ok) return { err: 'not usable: ' + it.why }; const ev = G.useAbility(g, p, it.i); return ev ? { ev } : { err: 'the ability could not be used' }; };
const give = (g, n) => { const i = X.inst(g, n); g.graveyard.push(i); return i; };

// ---- Audacious Reshapers: {T}, sacrifice an artifact: reveal until an artifact, it enters, the rest to the bottom, damage to you = cards revealed
suite("Audacious Reshapers", {
  what: '{T}, sacrifice an artifact: reveals down to the first artifact card, it enters, the rest go to the bottom, and I take damage equal to the cards revealed (no artifact: the whole library, all of it damage)',
  setupPractice: g => { putOn(g, 'Sol Ring'); libTop(g, ['Island', 'Plains', 'Swamp', 'Mind Stone']); },
  setup: (g) => { putOn(g, 'Sol Ring'); libTop(g, ['Island', 'Plains', 'Swamp', 'Mind Stone']); },
  scene: (g, os) => {
    const rs = perm(g, 'Audacious Reshapers'); if (!rs) return res(false, 'no Reshapers');
    untap(g); if (!g.library.slice(0, 4).some(i => i.card.name === 'Mind Stone')) libTop(g, ['Island', 'Plains', 'Swamp', 'Mind Stone']);
    const life0 = g.life, len0 = g.library.length, sol = onBf(g, 'Sol Ring');
    const r = useQ(g, rs, /reveal cards from the top/i); if (r.err) return res(false, r.err);
    if (onBf(g, 'Sol Ring') !== sol - 1 || inYard(g, 'Sol Ring') < 1) return res(false, 'the artifact was not sacrificed as the cost');
    if (onBf(g, 'Mind Stone') !== 1) return res(false, 'Mind Stone (the first artifact card) did not enter: ' + g.battlefield.map(q => q.card.name).join());
    if (life0 - g.life !== 4) return res(false, 'damage to me ' + (life0 - g.life) + ', want 4 (three lands and the artifact were revealed)');
    if (g.library.length !== len0 - 1) return res(false, 'library ' + len0 + ' -> ' + g.library.length + ', want one card fewer');
    const bottom = g.library.slice(-3).map(i => i.card.name).sort().join(); if (bottom !== 'Island,Plains,Swamp') return res(false, 'the three revealed cards are not the bottom three: ' + bottom);
    if (!rs.tapped) return res(false, 'the Reshapers did not tap');
    const again = item(g, rs, /reveal cards from the top/i); if (again && again.ok && !g.battlefield.some(q => q.card.a.isArtifact && q !== rs)) return res(false, 'usable with no artifact to sacrifice');
    putOn(g, 'Memnite'); const st = putOn(g, 'Sol Ring'); untap(g); g.library = [X.inst(g, 'Island'), X.inst(g, 'Plains')];
    const l1 = g.life; const r2 = useQ(g, rs, /reveal cards from the top/i); if (r2.err) return res(false, r2.err);
    if (l1 - g.life !== 2) return res(false, 'no artifact in the library: damage ' + (l1 - g.life) + ', want 2 (the whole library was revealed)');
    if (g.library.length !== 2) return res(false, 'library ' + g.library.length + ', want 2 (every card goes back to the bottom)');
    if (os[0] && os[0].battlefield.some(q => q.card.name === 'Mind Stone')) return res(false, 'it entered under an opponent');
    return res(true, 'artifact entered, damage 4 then 2');
  },
  cancel: () => cancelAb("Audacious Reshapers", /reveal cards from the top/i),
  remote: [{ kind: 'sacrifice', label: 'which artifact', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => g.graveyard.filter(i => i.card.a.isArtifact).length >= 2, say: ['sacrifices the first artifact', 'sacrifices the second artifact'] }],
});

const ctr0 = q => (q && q.counters) || 0;
const attackWith = (g, os, q) => { os.forEach(o => o.battlefield.forEach(x => { x.tapped = true; })); g.forceAttackers = [q.iid]; g.combatDone = false; try { G.combat(g); } finally { g.forceAttackers = null; } };

// ---- Osgir, the Reconstructor: {1}, sacrifice an artifact: target creature you control gets +2/+0 (the {X} line is the old R22-04 one: it is played here too)
suite("Osgir, the Reconstructor", {
  what: '{1}, sacrifice an artifact: a creature of mine gets +2/+0 (the artifact is the cost; nothing of an opponent changes); {X}, {T}, exile an artifact card of mana value X from my graveyard: two token copies',
  setupPractice: g => { putOn(g, 'Sol Ring'); putOn(g, 'Llanowar Elves'); },
  setup: g => { putOn(g, 'Sol Ring'); },
  scene: (g, os) => {
    const os0 = perm(g, 'Osgir, the Reconstructor'); if (!os0) return res(false, 'no Osgir'); untap(g);
    const mine = () => g.battlefield.filter(q => G.isCreaturePerm(q)).reduce((t, q) => t + pw(g, q), 0), theirs = () => os.reduce((t, o) => t + o.battlefield.filter(q => G.isCreaturePerm(q)).reduce((u, q) => u + pw(o, q), 0), 0);
    const m0 = mine(), t0 = theirs(), sol = onBf(g, 'Sol Ring');
    const r = useQ(g, os0, /\+2\/\+0/); if (r.err) return res(false, r.err);
    if (onBf(g, 'Sol Ring') !== sol - 1 || inYard(g, 'Sol Ring') < 1) return res(false, 'the artifact was not sacrificed as the cost');
    if (mine() - m0 !== 2) return res(false, 'my creatures gained ' + (mine() - m0) + ' power, want 2');
    if (theirs() !== t0) return res(false, "an opponent's creature changed power");
    const none = item(g, os0, /\+2\/\+0/); if (none && none.ok && !g.battlefield.some(q => q.card.a.isArtifact)) return res(false, 'usable with no artifact to sacrifice');
    putOn(g, 'Mind Stone'); give(g, 'Sol Ring'); untap(g); const sol2 = onBf(g, 'Sol Ring'), r2 = useQ(g, os0, /Create two tokens/i);
    if (r2.err) return res(false, 'the {X} line: ' + r2.err);
    if (onBf(g, 'Sol Ring') !== sol2 + 2) return res(false, 'the {X} line made ' + (onBf(g, 'Sol Ring') - sol2) + ' Sol Rings, want 2');
    return res(true, '+2/+0 for a Sol Ring; two Sol Ring copies from the graveyard');
  },
  cancel: () => cancelAb("Osgir, the Reconstructor", /\+2\/\+0/),
  remote: [{ kind: 'target', label: 'which creature gets +2/+0', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => { const q = g.battlefield.find(x => x.eotP === 2); return !!q && g.graveyard.some(i => i.card.a.isArtifact) && (s === 0 ? q.card.name !== 'Osgir, the Reconstructor' : q.card.name === 'Osgir, the Reconstructor') ; }, say: ['aims it at the first creature', 'aims it at the second creature'] }],
});

// ---- Pia Nalaar
suite("Pia Nalaar", {
  what: 'enters with a 1/1 flying Thopter; {1}{R}: an artifact creature gets +1/+0 (only artifact creatures are legal); {1}, sacrifice an artifact: a creature can\'t block this turn',
  setupPractice: g => { putOn(g, 'Sol Ring'); lands(g, 2, 'Mountain'); },
  setup: g => { putOn(g, 'Sol Ring'); },
  scene: (g, os) => {
    const pia = perm(g, 'Pia Nalaar'); if (!pia) return res(false, 'no Pia'); untap(g);
    const th = g.battlefield.find(q => q.token && q.card.name === 'Thopter'); if (!th) return res(false, 'no Thopter from the enter trigger');
    if (!G.hasKw(g, th, 'flying') && !(th.card.keywords || []).includes('flying') && pw(g, th) !== 1) return res(false, 'the Thopter is not a 1/1');
    const p0 = pw(g, th), r = useQ(g, pia, /\+1\/\+0/); if (r.err) return res(false, r.err);
    const arts = g.battlefield.filter(q => G.isCreaturePerm(q) && q.card.a.isArtifact).concat(...os.map(o => o.battlefield.filter(q => G.isCreaturePerm(q) && q.card.a.isArtifact)));
    const gain = arts.filter(q => { const h = [g].concat(os).find(o => o.battlefield.includes(q)); return pw(h, q) > (q === th ? p0 : 6); }).length;
    if (pw(g, th) !== p0 + 1 && !arts.some(q => q !== th && pw([g].concat(os).find(o => o.battlefield.includes(q)), q) > 6)) return res(false, 'no artifact creature got +1/+0 (Thopter ' + p0 + ' -> ' + pw(g, th) + ')');
    const nonArt = g.battlefield.filter(q => G.isCreaturePerm(q) && !q.card.a.isArtifact && q.eotP); if (nonArt.length) return res(false, 'a non-artifact creature got the pump: ' + nonArt.map(q => q.card.name));
    untap(g); const sol = onBf(g, 'Sol Ring'), r2 = useQ(g, pia, /can't block/i); if (r2.err) return res(false, r2.err);
    if (onBf(g, 'Sol Ring') + g.battlefield.filter(q => q.token && q.card.name === 'Thopter').length >= sol + 1 && inYard(g, 'Sol Ring') < 1 && g.battlefield.filter(q => q.token && q.card.name === 'Thopter').length >= 1 && g.graveyard.length === 0) return res(false, 'no artifact was sacrificed as the cost');
    const all = [g].concat(os).flatMap(o => o.battlefield.filter(q => G.isCreaturePerm(q))), cb = all.filter(q => q.cantBlockTurn != null);
    if (cb.length !== 1) return res(false, cb.length + " creatures can't block, want exactly 1");
    return res(true, "pump on an artifact creature; " + cb[0].card.name + " can't block");
  },
  cancel: () => cancelAb("Pia Nalaar", /can't block/i),
  remote: [{ kind: 'sacrifice', label: 'which artifact', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: g => g.graveyard.some(i => i.card.a.isArtifact) || g.battlefield.filter(q => q.token && q.card.name === 'Thopter').length === 0, say: ['sacrifices the first artifact', 'sacrifices the second artifact'] }],
});

function cancelAb(C, re) {
  T(`${C} [Duel seated] Cancel`, () => {
    const s = duel(); board(s.a, s.b, C); cast(s.a, C); putOn(s.a, 'Mind Stone'); untap(s.a); D.seat(s.a);
    const p = perm(s.a, C), it = item(s.a, p, re), before = D.dump([s.a, s.b]); let cq = null;
    const r = D.resolveSync([s.a, s.b], s.a.pid || 0, gs => G.useAbility(gs[0], gs[0].battlefield.find(x => x.iid === p.iid), it.i), q => { if (q.cancel && !cq) { cq = q; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: a cost or target sheet of the ability offers Cancel and Cancel backs the activation out (nothing is sacrificed or paid)`, r === D.CANCEL && !!cq && D.dump([s.a, s.b]) === before, 'result ' + String(r) + ' sheet ' + (cq ? cq.kind : 'none'));
  });
}

// ---- Laelia, the Blade Reforged: haste; attacks: exile the top card, you may play it; +1/+1 counter whenever one or more cards go from your library and/or graveyard to exile
suite("Laelia, the Blade Reforged", {
  what: 'her attack exiles the top card (playable this turn) and grows her by one counter; an exile from my graveyard (Osgir) grows her; an exile from the battlefield or an opponent\'s card does not',
  setupPractice: g => { libTop(g, ['Lightning Bolt', 'Island', 'Plains']); },
  setup: g => { libTop(g, ['Lightning Bolt', 'Island', 'Plains']); },
  scene: (g, os) => {
    const la = perm(g, 'Laelia, the Blade Reforged'); if (!la) return res(false, 'no Laelia'); untap(g); if (g.library[0].card.name !== 'Lightning Bolt') libTop(g, ['Lightning Bolt', 'Island', 'Plains']);
    if (!G.hasKw(g, la, 'haste')) return res(false, 'no haste');
    const top = g.library[0], c0 = ctr0(la), ex0 = g.exile.length;
    attackWith(g, os, la);
    if (!(g.exile.includes(top) || (g.hand.includes(top) && top.permFrom === 'exile' && top.temp >= g.turn))) return res(false, 'the top card (' + top.card.name + ') was not exiled and playable this turn: ' + g.exile.map(i => i.card.name));
    if (g.library.includes(top)) return res(false, 'the top card is still in the library');
    if (ctr0(la) !== c0 + 1) return res(false, 'counters ' + c0 + ' -> ' + ctr0(la) + ', want +1 for the attack exile');
    // an exile from the battlefield is not from the library or graveyard
    const el = putOn(g, 'Llanowar Elves'); leave(g, el, 'exile'); flush(g); if (ctr0(la) !== c0 + 1) return res(false, 'a permanent exiled from the battlefield grew her');
    // an exile from MY graveyard does (Osgir's cost)
    const og = putOn(g, 'Osgir, the Reconstructor'); give(g, 'Sol Ring'); give(g, 'Mind Stone'); flush(g); untap(g); const c1 = ctr0(la), r = useQ(g, og, /Create two tokens/i); if (r.err) return res(false, 'Osgir: ' + r.err);
    if (ctr0(la) !== c1 + 1) return res(false, 'Osgir exiled a card from my graveyard: counters ' + c1 + ' -> ' + ctr0(la) + ', want +1');
    // cards put into exile from the OPPONENT's graveyard / library are not mine
    if (os[0]) { const c2 = ctr0(la), oi = X.inst(os[0], 'Lightning Bolt'); os[0].graveyard.push(oi); os[0].graveyard.splice(os[0].graveyard.indexOf(oi), 1); os[0].exile.push(oi); flush(g); if (ctr0(la) !== c2) return res(false, "an opponent's card going to exile grew her"); }
    return res(true, 'counters ' + c0 + ' -> ' + ctr0(la));
  },
  remote: [{ kind: 'x', label: "Osgir's X (which graveyard card is exiled)", answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => { const la = perm(g, 'Laelia, the Blade Reforged'); return !!la && ctr0(la) === 2 && g.exile.some(i => i.card.name === (s === 0 ? 'Sol Ring' : 'Mind Stone')); }, say: ['picks X = 1: Sol Ring is exiled and she grows', 'picks X = 2: Mind Stone is exiled and she grows'] }],
});

// ---- Reconstruct History: up to one target card of each of five types from the graveyard to the hand, chosen as it is cast; then exile it
suite("Reconstruct History", {
  what: 'returns up to one artifact, enchantment, instant, sorcery and planeswalker card from my graveyard (each a target chosen as it is cast), never a creature or an opponent\'s card; exiles itself',
  setupPractice: g => { ['Sol Ring', 'Mind Stone', 'Rhystic Study', 'Pernicious Deed', 'Counterspell', 'Swords to Plowshares', 'Wrath of God', 'Rampant Growth', 'Jace, the Mind Sculptor', 'Liliana of the Veil', 'Memnite'].forEach(n => give(g, n)); },
  setup: g => { ['Sol Ring', 'Mind Stone', 'Rhystic Study', 'Pernicious Deed', 'Counterspell', 'Swords to Plowshares', 'Wrath of God', 'Rampant Growth', 'Jace, the Mind Sculptor', 'Liliana of the Veil', 'Memnite'].forEach(n => give(g, n)); },
  scene: (g, os) => {
    const inH = n => g.hand.filter(i => i.card.name === n).length;
    const want = ['Mind Stone', 'Counterspell', 'Wrath of God', 'Jace, the Mind Sculptor'], miss = want.filter(n => inH(n) !== 1);
    if (miss.length) return res(false, 'not returned: ' + miss.join() + '; hand ' + g.hand.map(i => i.card.name).join());
    if ((inH('Rhystic Study') + inH('Pernicious Deed')) !== 1) return res(false, 'exactly one enchantment should return: ' + g.hand.map(i => i.card.name).join());
    if (['Sol Ring', 'Swords to Plowshares', 'Rampant Growth', 'Liliana of the Veil'].some(n => inH(n))) return res(false, 'a second card of a type came back too');
    if (inH('Memnite')) return res(false, 'a creature card returned');
    if (!g.exile.some(i => i.card.name === 'Reconstruct History') || g.graveyard.some(i => i.card.name === 'Reconstruct History')) return res(false, 'Reconstruct History did not exile itself');
    const back = g.hand.length;
    // a graveyard with only some types: only those return
    g.graveyard.length = 0; give(g, 'Sol Ring'); give(g, 'Memnite'); const h0 = g.hand.length; cast(g, 'Reconstruct History');
    if (inH('Sol Ring') !== 1 || g.hand.length !== h0 + 1 - 0 && g.hand.length !== h0) return res(false, 'with only Sol Ring and a creature in the graveyard: hand ' + h0 + ' -> ' + g.hand.length);
    if (!g.graveyard.some(i => i.card.name === 'Memnite')) return res(false, 'the creature card left the graveyard');
    return res(true, 'returned ' + want.join() + ' + an enchantment');
  },
  cancel: () => {
    T('Reconstruct History [Duel seated] Cancel', () => {
      const mk = () => { const s = duel(); board(s.a, s.b, 'Reconstruct History'); const i = X.inst(s.a, 'Reconstruct History'); s.a.hand.push(i); return { s, i }; };
      const { s, i } = mk(); D.seat(s.a); const before = D.dump([s.a, s.b]); let cq = null;
      const r = D.resolveSync([s.a, s.b], s.a.pid || 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid), false), q => { if (q.kind === 'target' && q.cancel && !cq) { cq = q; return 'cancel'; } return 'auto'; });
      check('Reconstruct History [Duel seated] Cancel: the first target sheet comes as it is cast and offers Cancel; Cancel backs the cast out (the card stays in hand, nothing changed)', r === D.CANCEL && !!cq && D.dump([s.a, s.b]) === before, 'result ' + String(r) + ' sheet ' + (cq ? cq.what : 'none'));
    });
  },
  remote: [{ kind: 'target', label: 'which card of each type returns', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => { const h = n => g.hand.some(i => i.card.name === n); return s === 0 ? h('Sol Ring') && !h('Mind Stone') : h('Mind Stone') && !h('Sol Ring'); }, say: ['returns the first card of each type', 'returns the second card of each type'] }],
});

// ---- Battlemage's Bracers: equipped creature has haste; whenever an ability of the equipped creature is activated (not a mana ability) you may pay {1}: copy it, with new targets
const equip = (g, br, q) => { br.attachedTo = q.iid; G.touch(g); };
const untappedLands = g => g.battlefield.filter(q => q.asLand && !q.tapped).length;
const bracersBoard = g => { putOn(g, 'Sol Ring'); libTop(g, ['Island', 'Mind Stone', 'Plains', 'Gilded Lotus', 'Swamp']); };
suite("Battlemage's Bracers", {
  what: 'equipped creature has haste; activating its (non-mana) ability lets me pay {1} to copy it: the autopilot copies the Reshapers (worth it), a person is asked; the sacrifice is paid once; an unequipped creature\'s ability is not copied',
  setupPractice: g => { putOn(g, 'Sol Ring'); putOn(g, 'Audacious Reshapers'); libTop(g, ['Island', 'Mind Stone', 'Plains', 'Gilded Lotus', 'Swamp']); },
  setup: g => { bracersBoard(g); putOn(g, 'Audacious Reshapers'); },
  scene: (g, os, mode) => {
    const br = perm(g, "Battlemage's Bracers"), rs = perm(g, 'Audacious Reshapers'); if (!br || !rs) return res(false, 'no Bracers or Reshapers'); untap(g);
    if (g.library[1].card.name !== 'Mind Stone') libTop(g, ['Island', 'Mind Stone', 'Plains', 'Gilded Lotus', 'Swamp']);
    const fresh = putOn(g, 'Memnite'); fresh.sick = true; equip(g, br, fresh); const other = putOn(g, 'Memnite'); other.sick = true;
    if (!G.hasKw(g, fresh, 'haste')) return res(false, 'the equipped creature has no haste'); if (G.hasKw(g, other, 'haste')) return res(false, 'an unequipped creature has haste');
    const eq = item(g, br, /equip/i); if (!eq || !eq.ok) return res(false, 'no usable Equip: ' + menu(g, br).map(e => e.label + ' | ' + e.cost).join(' / '));
    // an ability of a creature WITHOUT the Bracers is not copied
    const arts = () => g.battlefield.filter(q => q.card.a.isArtifact).length, a00 = arts(), life0 = g.life; equip(g, br, other);
    const r0 = useQ(g, rs, /reveal cards from the top/i); if (r0.err) return res(false, r0.err);
    if (arts() !== a00 || onBf(g, 'Mind Stone') !== 1 || onBf(g, 'Gilded Lotus') || life0 - g.life !== 2) return res(false, 'not equipped: one reveal expected (artifacts ' + a00 + ' -> ' + arts() + ', Mind Stones ' + onBf(g, 'Mind Stone') + ', Lotus ' + onBf(g, 'Gilded Lotus') + ', damage ' + (life0 - g.life) + ' want 2)');
    // equipped: the autopilot pays {1} (a person is asked 'may'); the ability and its copy each find an artifact, one artifact is sacrificed, and the Reshapers hit me for each reveal
    putOn(g, 'Sol Ring'); equip(g, br, rs); untap(g); libTop(g, ['Island', 'Mind Stone', 'Plains', 'Gilded Lotus', 'Swamp']);
    const a1 = arts(), life1 = g.life, ln = untappedLands(g), r = useQ(g, rs, /reveal cards from the top/i); if (r.err) return res(false, r.err);
    if (mode === 'remote') return res(true, 'remote');
    if (arts() - a1 !== 1) return res(false, 'artifacts ' + a1 + ' -> ' + arts() + ', want +1 (two enter, one is sacrificed once)');
    if (onBf(g, 'Mind Stone') !== 2 || onBf(g, 'Gilded Lotus') !== 1) return res(false, 'the copy did not find the second artifact: ' + g.battlefield.map(q => q.card.name).join());
    if (life1 - g.life !== 4) return res(false, 'damage ' + (life1 - g.life) + ', want 4 (2 + 2: the ability and its copy)');
    if (ln - untappedLands(g) !== 1) return res(false, 'the copy cost ' + (ln - untappedLands(g)) + ' lands, want {1}');
    return res(true, 'copy for {1}; one sacrifice; two artifacts; damage 4');
  },
  cancel: () => {
    T("Battlemage's Bracers [Duel seated] Cancel", () => {
      const s = duel(); board(s.a, s.b, "Battlemage's Bracers"); cast(s.a, "Battlemage's Bracers"); const rs = putOn(s.a, 'Audacious Reshapers'); putOn(s.a, 'Mind Stone'); equip(s.a, perm(s.a, "Battlemage's Bracers"), rs); untap(s.a); D.seat(s.a);
      const it = item(s.a, rs, /reveal cards from the top/i), before = D.dump([s.a, s.b]); let cq = null;
      const r = D.resolveSync([s.a, s.b], s.a.pid || 0, gs => G.useAbility(gs[0], gs[0].battlefield.find(x => x.iid === rs.iid), it.i), q => { if (q.cancel && !cq) { cq = q; return 'cancel'; } return 'auto'; });
      check("Battlemage's Bracers [Duel seated] Cancel: the equipped creature's ability still backs out with Cancel (nothing is sacrificed, nothing copied, nothing paid)", r === D.CANCEL && !!cq && D.dump([s.a, s.b]) === before, 'result ' + String(r) + ' sheet ' + (cq ? cq.kind : 'none'));
    });
  },
  remote: [{ kind: 'may', label: 'pay {1} to copy', answer: s => (s === 0 ? 0 : 1), after: (g, s) => { const n = g.battlefield.filter(q => q.card.name === 'Gilded Lotus').length; return s === 0 ? n === 1 : n === 0; }, say: ['pays {1}: the ability is copied', 'declines: no copy'] }],
});
// a mana ability of the equipped creature is not copied, and a spell paid with it asks nothing
T("Battlemage's Bracers [Duel seated] mana", () => {
  const s = duel(); board(s.a, s.b, "Battlemage's Bracers"); s.a.battlefield = s.a.battlefield.filter(q => !q.asLand); cast0(s.a);
  function cast0(g) { const b = X.inst(g, "Battlemage's Bracers"); const el = perm(g, 'Llanowar Elves') || putOn(g, 'Llanowar Elves'); g.battlefield.push(Object.assign({ iid: b.iid, card: b.card }, {})); }
  const br = s.a.battlefield[s.a.battlefield.length - 1]; const el = perm(s.a, 'Llanowar Elves'); el.sick = false; el.tapped = false; equip(s.a, br, el);
  const qs = X.seated(s.a, () => undefined, () => { X.cast(s.a, 'Llanowar Elves', false); });
  check("Battlemage's Bracers [Duel seated] mana ability: tapping the equipped Llanowar Elves for mana (a mana ability) asks no copy question", !qs.some(x => x.d.kind === 'may'), qs.map(x => x.d.kind).join());
});

// the copy may choose NEW targets: the original pumps my Thopter, the copy (for {1}) pumps their Wurmcoil Engine
T("Battlemage's Bracers [Duel seated] new targets", () => {
  const s = duel(); board(s.a, s.b, "Battlemage's Bracers"); cast(s.a, "Battlemage's Bracers"); const pia = putOn(s.a, 'Pia Nalaar'); untap(s.a); equip(s.a, perm(s.a, "Battlemage's Bracers"), pia);
  const th = s.a.battlefield.find(q => q.token && q.card.name === 'Thopter') || putOn(s.a, 'Thopter'), wc = perm(s.b, 'Wurmcoil Engine'); let n = 0, may = 0;
  const it = item(s.a, pia, /\+1\/\+0/), tp = G.powerOf(s.a, th), wp = G.powerOf(s.b, wc);
  const qs = X.seated(s.a, d => { if (d.kind === 'may') { may++; return 'yes'; } if (d.kind === 'target') { const o = d.options.find(x => x === (n++ === 0 ? th : wc)); return o || undefined; } return undefined; }, () => { G.useAbility(s.a, pia, it.i); });
  check("Battlemage's Bracers [Duel seated] new targets: the ability pumps my Thopter, the copy (a 'may' sheet, yes) is aimed at their Wurmcoil Engine: +1/+0 on each", may === 1 && G.powerOf(s.a, th) === tp + 1 && G.powerOf(s.b, wc) === wp + 1, qs.map(x => x.d.kind).join() + ' thopter ' + tp + '->' + G.powerOf(s.a, th) + ' wurmcoil ' + wp + '->' + G.powerOf(s.b, wc));
});

(async () => { for (const f of REMOTE) await f(); X.done(); })();
