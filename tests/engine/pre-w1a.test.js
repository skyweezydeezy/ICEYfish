// pre-w1a (PRE-W1A, precon wave 1): Angelic Sleuth, Sage of Fables, Tributary Instructor, Omarthis, Investigator's Journal, Clan Crafter, Tamiyo's Logbook, Heirloom Blade, Arden Angel, Breathkeeper Seraph.
// One suite() per card: six modes, every check labelled '<card> [mode]' (tools/matrix-check.js reads the labels). The card's own scene is SPEC[card]:
//   setup(g, os, mode)   what is on the table before the card is cast (default board(): lands and an Elves for the caster, Serra Angel + Wurmcoil Engine for every opponent)
//   scene(g, os, mode)   after the cast: plays what the card does (leaves, deaths, upkeep, the ability) and returns { ok, why }: the Oracle result read from the state
//   remote: [{ kind, label, answer(s), what }]   the questions the scene asks a seated person (each seat answers with a different choice)
const X = require('./ct51-lib.js')(["Angelic Sleuth", "Sage of Fables", "Tributary Instructor", "Omarthis, Ghostfire Initiate", "Investigator's Journal", "Clan Crafter", "Tamiyo's Logbook", "Heirloom Blade", "Arden Angel", "Breathkeeper Seraph", "Magus of the Moon"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].setup) SPEC[card].setup(g, o); };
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

// ---- Angelic Sleuth: another permanent you control with counters leaves: investigate
suite("Angelic Sleuth", {
  what: 'a Clue only when another permanent of yours that had counters leaves; none for one without counters, for the Sleuth itself or for an opponent\'s',
  practice: 'a counter creature leaves: one Clue',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const sl = perm(g, 'Angelic Sleuth'), el = perm(g, 'Llanowar Elves'), mm = putOn(g, 'Memnite'); if (!sl || !el) return res(false, 'no Sleuth or Elves');
    const c0 = clues(g); leave(g, mm); if (clues(g) !== c0) return res(false, 'a permanent without counters made a Clue');
    ctr(g, el, '+1/+1', 1); leave(g, el); if (clues(g) !== c0 + 1) return res(false, 'a +1/+1 creature leaving made ' + (clues(g) - c0) + ' Clues, want 1');
    const art = putOn(g, 'Sol Ring'); ctr(g, art, 'charge', 2); leave(g, art); if (clues(g) !== c0 + 2) return res(false, 'a non-creature permanent with counters leaving made ' + (clues(g) - c0 - 1) + ' more Clues, want 1');
    if (os[0]) { const sa = perm(os[0], 'Serra Angel'); if (sa) { ctr(os[0], sa); leave(os[0], sa); if (clues(g) !== c0 + 2) return res(false, "an opponent's permanent with counters made me investigate"); } }
    ctr(g, sl); leave(g, sl); if (clues(g) !== c0 + 2) return res(false, 'the Sleuth itself leaving made a Clue ("another")');
    return res(true, clues(g) + ' Clues');
  },
});

// ---- Sage of Fables: Wizards enter with a counter; {2}, remove a +1/+1 counter from a creature: draw
suite("Sage of Fables", {
  what: 'another Wizard enters with a +1/+1 counter (the Sage and non-Wizards do not); {2} and a removed counter draw a card',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const sage = perm(g, 'Sage of Fables'); if (!sage) return res(false, 'no Sage');
    if ((sage.counters || 0) !== 0) return res(false, 'the Sage entered with a counter ("other")');
    const mm = putOn(g, 'Memnite'); if ((mm.counters || 0) !== 0) return res(false, 'a non-Wizard got a counter');
    const mg = putOn(g, 'Magus of the Moon'); if ((mg.counters || 0) !== 1) return res(false, 'a Wizard entered with ' + (mg.counters || 0) + ' counters, want 1');
    const it = item(g, sage, /remove a \+1\/\+1 counter/i); if (!it) return res(false, 'no ability on the menu: ' + menu(g, sage).map(e => e.label + ' | ' + e.cost).join(' / '));
    const h0 = g.hand.length; const ev = G.useAbility(g, sage, it.i); if (!ev) return res(false, 'the ability could not be used: ' + it.why);
    if (g.hand.length !== h0 + 1) return res(false, 'hand ' + h0 + ' -> ' + g.hand.length + ', want +1');
    if ((mg.counters || 0) !== 0) return res(false, 'the counter was not removed from the creature that had it');
    const again = item(g, sage, /remove a \+1\/\+1 counter/i); if (again && again.ok) return res(false, 'usable with no +1/+1 counter among my creatures');
    return res(true, 'drew 1, Wizard counter 1 -> 0');
  },
  remote: [{ kind: 'target', label: 'which creature loses the counter', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => perm(g, 'Sage of Fables') && g.hand.length >= 1, say: ['picks the first creature with a counter', 'picks the second creature with a counter'] }],
});
SPEC["Sage of Fables"].setup = (g, o) => { const w = putOn(g, 'Magus of the Moon'); const w2 = putOn(g, 'Memnite'); G.addCounters(g, w2, '+1/+1', 1, [], w2); };

// ---- Tributary Instructor: a creature you control with a +1/+1 counter dies: draw
suite("Tributary Instructor", {
  what: 'a creature of mine with a +1/+1 counter dies (the Instructor too): draw; no draw without a counter or for an opponent\'s creature',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const ti = perm(g, 'Tributary Instructor'), el = perm(g, 'Llanowar Elves'), mm = putOn(g, 'Memnite'); if (!ti || !el) return res(false, 'no Instructor or Elves');
    const h0 = g.hand.length; leave(g, mm); if (g.hand.length !== h0) return res(false, 'a creature without a counter drew a card');
    ctr(g, el); leave(g, el); if (g.hand.length !== h0 + 1) return res(false, 'Elves with a counter died: hand ' + h0 + ' -> ' + g.hand.length);
    if (os[0]) { const sa = perm(os[0], 'Serra Angel'); if (sa) { ctr(os[0], sa); leave(os[0], sa); if (g.hand.length !== h0 + 1) return res(false, "an opponent's creature with a counter drew me a card"); } }
    const me = putOn(g, 'Llanowar Elves'); ctr(g, me); leave(g, me, 'exile'); if (g.hand.length !== h0 + 1) return res(false, 'a creature exiled (not dying) drew a card');
    ctr(g, ti); leave(g, ti); if (g.hand.length !== h0 + 2) return res(false, 'the Instructor with a counter dying did not draw (it counts itself)');
    return res(true, 'hand ' + h0 + ' -> ' + g.hand.length);
  },
});

// ---- Omarthis: dies: manifest as many cards as it had counters
suite("Omarthis, Ghostfire Initiate", {
  what: 'dying with N counters of any kind manifests N cards from the top of the library',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const om = perm(g, 'Omarthis, Ghostfire Initiate'); if (!om) return res(false, 'Omarthis did not stay on the battlefield'); if (!(om.counters > 0)) return res(false, 'it entered with no X counters');
    const mmo = putOn(g, 'Memnite'), elo = putOn(g, 'Serra Angel'); om.counters = 2; g.killTurn = null; g.damage = 0;
    /* a free cast takes a huge X: the practice table counts a 40-power board as a win, so the counters are set to a small number first */
    let c1 = om.counters; ctr(g, mmo); if (om.counters !== c1 + 1) return res(false, '+1/+1 counters on another colorless creature gave Omarthis ' + (om.counters - c1) + ' counters, want 1'); c1 = om.counters; ctr(g, elo); if (om.counters !== c1) return res(false, 'a counter on a coloured creature triggered it'); ctr(g, om); if (om.counters !== c1 + 1) return res(false, 'its own counter triggered it again ("another")'); ctr(g, om, 'charge', 1); g.killTurn = null; g.damage = 0;
    const n = (om.counters || 0) + (om.other && om.other.charge || 0), f0 = faceDown(g), l0 = g.library.length;
    leave(g, om); if (g.battlefield.includes(om)) return res(false, 'Omarthis did not die');
    const made = faceDown(g) - f0; if (made !== n) return res(false, 'manifested ' + made + ' cards, counters were ' + n);
    if (l0 - g.library.length !== n) return res(false, 'library ' + l0 + ' -> ' + g.library.length + ', want -' + n);
    return res(true, n + ' manifested');
  },
});

// ---- Investigator's Journal: enters with suspect counters = the greatest number of creatures a player controls; {2},{T}, remove one: draw
suite("Investigator's Journal", {
  what: 'enters with as many suspect counters as the most creatures any player controls (an opponent\'s count may be the greatest); {2}, {T}, remove one: draw',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); },
  scene: (g, os) => {
    const want = Math.max(...[g].concat(os).map(x => x.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).length)), j = perm(g, "Investigator's Journal"); if (!j) return res(false, 'no Journal');
    const n = (j.other && j.other.suspect) || 0; if (n !== want) return res(false, 'entered with ' + n + ' suspect counters, the greatest creature count is ' + want);
    const it = item(g, j, /remove a suspect counter/i); if (!it) return res(false, 'no ability on the menu: ' + menu(g, j).map(e => e.label).join(' / '));
    const h0 = g.hand.length; if (!G.useAbility(g, j, it.i)) return res(false, 'could not use it: ' + it.why);
    if (g.hand.length !== h0 + 1) return res(false, 'did not draw'); if (((j.other && j.other.suspect) || 0) !== n - 1) return res(false, 'suspect counters ' + n + ' -> ' + ((j.other && j.other.suspect) || 0)); if (!j.tapped) return res(false, 'not tapped');
    const again = item(g, j, /remove a suspect counter/i); if (again && again.ok) return res(false, 'usable while tapped');
    return res(true, n + ' suspect counters, drew 1');
  },
});

// ---- Clan Crafter: your commander creatures have "{2}, Sacrifice an artifact: +1/+1 counter on this creature and draw a card"
const cmdr = (g, name) => { const i = addInst(g, name || 'Llanowar Elves', { commander: true }); const p = G.enterWithTriggers(g, i, {}, []); p.sick = false; p.enteredTurn = 1; return p; };
suite("Clan Crafter", {
  what: 'only my commander creature gets "{2}, Sacrifice an artifact: put a +1/+1 counter on this creature and draw a card" (not other creatures, not an opponent\'s commander)',
  setup: (g, o) => { cmdr(g); putOn(g, 'Sol Ring'); if (o) cmdr(o, 'Serra Angel'); },
  setupPractice: g => { cmdr(g); putOn(g, 'Sol Ring'); },
  scene: (g, os) => {
    const cc = perm(g, 'Clan Crafter'), cm = g.battlefield.find(q => q.card.commander && /Creature/.test(q.card.type_line || '')); if (!cc || !cm) return res(false, 'no Clan Crafter or commander creature');
    const re = /sacrifice an artifact/i, _x = 0, plain = putOn(g, 'Serra Angel'); if (item(g, plain, re)) return res(false, 'a creature that is not my commander got the ability');
    if (os[0]) { const oc = os[0].battlefield.find(q => q.card.commander); if (oc && item(os[0], oc, re)) return res(false, "an opponent's commander got my Clan Crafter's ability"); }
    const it = item(g, cm, re); if (!it) return res(false, 'the commander has no ability: ' + menu(g, cm).map(e => e.label).join(' / ')); if (!it.ok) return res(false, 'not usable: ' + it.why);
    const h0 = g.hand.length, c0 = cm.counters || 0, art0 = g.battlefield.filter(q => q.card.a.isArtifact).length; if (!G.useAbility(g, cm, it.i)) return res(false, 'could not use it');
    if (g.hand.length !== h0 + 1) return res(false, 'hand ' + h0 + ' -> ' + g.hand.length); if ((cm.counters || 0) !== c0 + 1) return res(false, 'counter ' + c0 + ' -> ' + (cm.counters || 0)); if (g.battlefield.filter(q => q.card.a.isArtifact).length !== art0 - 1) return res(false, 'artifacts ' + art0 + ' -> ' + g.battlefield.filter(q => q.card.a.isArtifact).length + ', want one sacrificed');
    return res(true, 'commander +1 counter, drew 1, one artifact sacrificed');
  },
  remote: [{ kind: 'sacrifice', label: 'which artifact to sacrifice', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => g.battlefield.some(q => q.card.commander && (q.counters || 0) >= 1), say: ['sacrifices the first artifact', 'sacrifices the second artifact'] }],
});
const crSetup = SPEC["Clan Crafter"].setup; SPEC["Clan Crafter"].setup = (g, o) => { crSetup(g, o); putOn(g, 'Mind Stone'); };

// ---- Tamiyo's Logbook: {5}{U},{T}: draw; costs {1} less for each other artifact you control
suite("Tamiyo's Logbook", {
  what: '{5}{U}, {T}: draw a card, {1} less for each OTHER artifact I control (the Logbook itself does not count)',
  setupPractice: g => { },
  scene: (g, os) => {
    const lb = perm(g, "Tamiyo's Logbook"); if (!lb) return res(false, 'no Logbook');
    g.battlefield.forEach(q => { q.tapped = true; });          // lands, mana creatures and artifacts all tapped: only what is untapped below can pay
    const arts = [putOn(g, 'Sol Ring', true), putOn(g, 'Mind Stone', true)]; arts.forEach(q => { q.tapped = true; });
    if (!(lb.tapped === false)) lb.tapped = false;
    const ls = g.battlefield.filter(q => q.card.a.isLand), isl = ls.filter(q => q.card.name === 'Island'), others = ls.filter(q => q !== isl[0]), oth = g.battlefield.filter(q => q.card.a.isArtifact && q !== lb).length, need = Math.max(2, 6 - oth);          // the lands needed: {5}{U} minus one for each OTHER artifact (a pod board may hold more than the two put here)
    if (isl.length < 1 || others.length < need) return res(false, 'scene: not enough lands');
    isl[0].tapped = false; others.slice(0, need - 2).forEach(q => { q.tapped = false; });          // one land short of the reduced cost
    const it0 = item(g, lb, /draw a card/i); if (!it0) return res(false, 'no ability on the menu'); if (it0.ok) return res(false, 'payable with ' + (need - 1) + ' untapped lands, but with ' + oth + ' other artifacts it costs ' + need);
    others[need - 2].tapped = false;          // the needed land: now payable
    const it = item(g, lb, /draw a card/i); if (!it.ok) return res(false, 'not usable with the reduced cost paid (' + need + ' lands, ' + oth + ' other artifacts): ' + it.why);
    const h0 = g.hand.length; if (!G.useAbility(g, lb, it.i)) return res(false, 'could not use it'); if (g.hand.length !== h0 + 1) return res(false, 'did not draw'); if (!lb.tapped) return res(false, 'not tapped');
    return res(true, 'cost ' + it.cost + ', drew 1');
  },
});

// ---- Heirloom Blade: equipped creature dies: reveal until a creature sharing a type, to hand, the rest to the bottom
const heirloom = (g) => { const hb = perm(g, 'Heirloom Blade'), el = perm(g, 'Llanowar Elves'); if (hb && el) { hb.attachedTo = el.iid; } return { hb, el }; };
suite("Heirloom Blade", {
  what: 'equipped Elves dies: reveal until a creature that shares a type (Elf), it goes to hand, the rest to the bottom; a creature that does not share a type is skipped',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const { hb, el } = heirloom(g); if (!hb || !el) return res(false, 'no Blade or Elves'); libTop(g, ['Island', 'Memnite', 'Serra Angel', 'Llanowar Elves', 'Plains']);
    const l0 = g.library.length, h0 = g.hand.length;
    leave(g, el); if (g.battlefield.includes(el)) return res(false, 'the equipped creature did not die');
    const got = g.hand.slice(h0).map(i => i.card.name); if (got.join() !== 'Llanowar Elves') return res(false, 'hand got ' + (got.join() || 'nothing') + ', want Llanowar Elves (Memnite and Serra Angel share no type)');
    if (g.library.length !== l0 - 1) return res(false, 'library ' + l0 + ' -> ' + g.library.length + ', want ' + (l0 - 1));
    if (g.library.slice(-3).map(i => i.card.name).sort().join() !== 'Island,Memnite,Serra Angel') return res(false, 'the revealed cards did not go to the bottom: ' + g.library.slice(-3).map(i => i.card.name));
    const el2 = putOn(g, 'Llanowar Elves'); hb.attachedTo = null; const h1 = g.hand.length; leave(g, el2); if (g.hand.length !== h1) return res(false, 'an unequipped creature died and the Blade still triggered');
    return res(true, 'Elves to hand, Island/Memnite/Serra Angel to the bottom');
  },
  remote: [{ kind: 'protect', label: 'reveal or not', answer: (s, qq) => (s === 0 ? 0 : 'none'), after: (g, s) => (s === 0 ? g.hand.some(i => i.card.name === 'Llanowar Elves' && g.graveyard.some(j => j.card.name === 'Llanowar Elves')) : !g.hand.some(i => i.card.name === 'Llanowar Elves')), say: ['uses it (reveals)', 'declines (no reveal)'] }],
});

// ---- Arden Angel: upkeep, in the graveyard: roll a d4, on 1 return it
suite("Arden Angel", {
  what: 'in the graveyard at my upkeep it rolls a d4: a 1 returns it to the battlefield, anything else leaves it there; on the battlefield or in hand it does nothing',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const an = perm(g, 'Arden Angel'); if (!an) return res(false, 'no Arden Angel on the battlefield');
    leave(g, an); if (g.battlefield.includes(an) || !g.graveyard.includes(an.inst)) return res(false, 'it did not go to the graveyard');
    upkeep(g, () => 0.5); if (!g.graveyard.includes(an.inst) || g.battlefield.some(q => q.card.name === 'Arden Angel')) return res(false, 'it returned on a roll that was not 1');
    upkeep(g, () => 0); const back = g.battlefield.find(q => q.card.name === 'Arden Angel'); if (!back || g.graveyard.some(i => i.card.name === 'Arden Angel')) return res(false, 'a roll of 1 did not return it');
    const n = g.battlefield.filter(q => q.card.name === 'Arden Angel').length; upkeep(g, () => 0); if (g.battlefield.filter(q => q.card.name === 'Arden Angel').length !== n) return res(false, 'a second Arden Angel appeared while it was on the battlefield');
    return res(true, 'miss on a 3, back on a 1');
  },
});

// ---- Breathkeeper Seraph: paired creatures come back at your next upkeep when they die
suite("Breathkeeper Seraph", {
  what: 'soulbond pairs it with my Elves; the paired creature (or the Seraph) that dies returns at my next upkeep; an unpaired creature that dies does not',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); },
  scene: (g, os) => {
    const se = perm(g, 'Breathkeeper Seraph'); if (!se) return res(false, 'no Seraph'); const el = g.battlefield.find(q => q.iid === se.pairedWith);
    if (!el || el.pairedWith !== se.iid) return res(false, 'not paired with a creature');
    const mm = putOn(g, 'Memnite'); leave(g, mm); upkeep(g); if (g.battlefield.some(q => q.card.name === 'Memnite')) return res(false, 'an unpaired creature returned');
    const nm = el.card.name, cnt = () => g.battlefield.filter(q => q.card.name === nm && !q.token).length, c0 = cnt(); leave(g, el); if (cnt() !== c0 - 1) return res(false, nm + ' did not die'); if (!g.pre1aBack || !g.pre1aBack.length) return res(false, 'no return was set up');
    upkeep(g); if (cnt() !== c0) return res(false, 'the paired ' + nm + ' did not return at the upkeep (' + cnt() + ' of ' + c0 + ')');
    const se2 = perm(g, 'Breathkeeper Seraph'); if (!se2) return res(false, 'no Seraph');
    const el2 = g.battlefield.find(q => q.iid === se2.pairedWith && q.pairedWith === se2.iid); if (!el2) return res(false, 'the returned creature did not pair with the Seraph again');
    const nm2 = el2.card.name, sw = []; G.leavePerm(g, se2, sw); G.leavePerm(g, el2, sw); G.flushLeaves(g, sw);          // one sweep kills the pair: both had the ability
    if (g.battlefield.some(q => q.card.name === 'Breathkeeper Seraph')) return res(false, 'the Seraph did not die'); upkeep(g);
    if (!g.battlefield.some(q => q.card.name === 'Breathkeeper Seraph')) return res(false, 'the Seraph did not return after the sweep'); if (!el2.token && g.battlefield.filter(q => q.card.name === nm2 && !q.token).length < c0) return res(false, 'its mate ' + nm2 + ' did not return after the sweep (' + g.battlefield.filter(q => q.card.name === nm2 && !q.token).length + ' of ' + c0 + '); the graveyard has ' + g.graveyard.map(i => i.card.name));
    return res(true, 'the pair returned at upkeep: ' + nm + '; the Seraph and its mate returned after a sweep');
  },
  remote: [{ kind: 'protect', label: 'return it or not', answer: (s, qq) => (s === 0 ? 0 : 'none'), after: (g, s) => (s === 0 ? g.battlefield.some(q => q.card.name === 'Llanowar Elves') : !g.battlefield.some(q => q.card.name === 'Llanowar Elves')), say: ['returns it', 'declines the return'] }],
});

(async () => { for (const f of REMOTE) await f(); X.done(); })();
