// pre-w2d (PRE-W2D, precon wave 2): Teapot Slinger, Pyreswipe Hawk, Moonstone Eulogist, Bello, Bard of the Brambles, Bootleggers' Stash, Gourmand's Talent, The Odd Acorn Gang, Sword of the Squeak, Cache Grab, Insatiable Frugivore, Evercoat Ursine, Grothama, All-Devouring.
// One suite() per card: six modes, every check labelled '<card> [mode]' (tools/matrix-check.js reads the labels). The card's own scene is SPEC[card]:
//   setup(g, os, mode)   what is on the table before the card is cast (default board(): lands and an Elves for the caster, Serra Angel + Wurmcoil Engine for every opponent)
//   scene(g, os, mode)   after the cast: plays what the card does (leaves, deaths, upkeep, the ability) and returns { ok, why }: the Oracle result read from the state
//   remote: [{ kind, label, answer(s), what }]   the questions the scene asks a seated person (each seat answers with a different choice)
const X = require('./ct51-lib.js')(["Teapot Slinger", "Pyreswipe Hawk", "Moonstone Eulogist", "Bello, Bard of the Brambles", "Bootleggers' Stash", "Gourmand's Talent", "The Odd Acorn Gang", "Sword of the Squeak", "Cache Grab", "Insatiable Frugivore", "Evercoat Ursine", "Grothama, All-Devouring", "Toski, Bearer of Secrets", "Gilded Lotus", "Thran Dynamo", "Fireball", "Shock", "Forest", "Swamp", "Plains", "Mountain"]);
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
  if (process.env.ONLY && !C.startsWith(process.env.ONLY)) return;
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


// ---- helpers of this file
const lostBy = (g, os) => (os.length ? os.map(o => 40 - o.life) : [g.damage || 0]);          // life lost per opponent (goldfish: the damage dealt)
const paid = (g, n) => X.cast(g, n, true);          // cast with mana (the spent mana counts: expend)
const free = (g, n) => { const i = X.inst(g, n); g.hand.push(i); i.freeCast = true; const ev = G.castCard(g, i, true) || []; i.freeCast = false; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return i; };          // cast without paying (no mana is spent)
const untapAll = g => { g.battlefield.forEach(p => { p.tapped = false; }); };
const clearBlockers = os => os.forEach(o => { o.battlefield = o.battlefield.filter(q => !G.isCreaturePerm(q)); });
const kinds = (g, k) => g.battlefield.filter(q => q.card.name === k).length;
const tokenOf = (g, name, sub, p, t) => G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p, t, colors: ['G'], subtypes: [sub], keywords: [], artifact: false, name }, 1, [], null);
const lastTok = g => g.battlefield[g.battlefield.length - 1];

// ---- Teapot Slinger: expend 4
suite("Teapot Slinger", {
  what: 'the fourth mana spent on spells in a turn: 2 damage to EACH opponent, once per turn (not for a free spell)',
  podWhat: 'all three opponents lose 2',
  setupPractice: g => { lands(g, 2, 'Forest'); },
  scene: (g, os) => {
    if (!perm(g, 'Teapot Slinger')) return res(false, 'no Slinger');
    const d = b => lostBy(g, os).map((v, i) => v - b[i]), b0 = lostBy(g, os); g.spentThisTurn = 0; untapAll(g);
    free(g, 'Serra Angel'); if (d(b0).some(v => v)) return res(false, 'a free spell (no mana spent) triggered expend');
    paid(g, 'Mind Stone'); paid(g, 'Memnite'); if (d(b0).some(v => v)) return res(false, 'only 2 mana spent: no damage yet ' + d(b0));
    paid(g, 'Llanowar Elves'); if (d(b0).some(v => v)) return res(false, 'only 3 mana spent: no damage yet ' + d(b0));
    paid(g, 'Sol Ring'); if (d(b0).some(v => v !== 2)) return res(false, 'the 4th mana: want 2 to each opponent, got ' + d(b0));
    untapAll(g); paid(g, 'Serra Angel'); if (d(b0).some(v => v !== 2)) return res(false, 'a later spell the same turn dealt expend damage again ' + d(b0));
    g.spentThisTurn = 0; untapAll(g); const b4 = lostBy(g, os); paid(g, 'Serra Angel'); if (d(b4).some(v => v !== 2)) return res(false, 'a new turn: want 2 again, got ' + d(b4));
    return res(true, 'opponents lost ' + d(b0));
  },
});

// ---- Pyreswipe Hawk: expend 6, gain control of up to one target artifact for as long as you control it
suite("Pyreswipe Hawk", {
  what: 'the 6th mana spent on spells in a turn takes one artifact of an opponent; it goes back when the Hawk leaves; not before the 6th mana',
  podWhat: 'the artifact of the FARTHEST opponent can be taken (every opponent is a legal target, not only the nearest)',
  setupPractice: g => { lands(g, 2, 'Forest'); },
  setup: (g, o) => { putOn(o, 'Sol Ring'); },
  remote: [{ kind: 'target', label: 'which artifact to take', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => !!perm(g, s === 0 ? 'Wurmcoil Engine' : 'Sol Ring') && !!perm(g, 'Pyreswipe Hawk'), say: ['takes the first artifact (Wurmcoil Engine)', 'takes the second artifact (Sol Ring)'] }],
  scene: (g, os, mode) => {
    const hawk = perm(g, 'Pyreswipe Hawk'); if (!hawk) return res(false, 'no Hawk');
    g.spentThisTurn = 0; untapAll(g);
    if (!os.length) { paid(g, 'Serra Angel'); paid(g, 'Mind Stone'); return res(true, 'no opponent: nothing to take, no throw'); }
    if (mode === 'pod') os.slice(0, 2).forEach(o => { o.battlefield = o.battlefield.filter(q => !q.card.a.isArtifact); });
    const arts = os.map(o => o.battlefield.filter(q => q.card.a.isArtifact)), all = [].concat(...arts), had = () => all.filter(q => g.battlefield.includes(q));
    paid(g, 'Serra Angel'); if (had().length) return res(false, 'an artifact was taken before the 6th mana');
    paid(g, 'Mind Stone'); if (had().length !== 1) return res(false, 'after the 6th mana I control ' + had().length + ' of their artifacts, want 1');
    const t = had()[0], owner = os.find(o => arts[os.indexOf(o)].includes(t));
    if (mode === 'pod' && owner !== os[2]) return res(false, 'the taken artifact came from opponent ' + os.indexOf(owner) + ', only opponent 2 had one');
    if (g.spentThisTurn >= 6) { untapAll(g); paid(g, 'Sol Ring'); if (had().length !== 1) return res(false, 'a second artifact was taken the same turn'); }
    if (mode === 'remote') return res(true, 'took ' + t.card.name);          // the remote check reads the state with the artifact taken
    leave(g, perm(g, 'Pyreswipe Hawk')); if (had().length || !owner.battlefield.includes(t)) return res(false, 'the Hawk left but ' + t.card.name + ' did not go back to its owner');
    return res(true, 'took ' + t.card.name + ' from ' + (os.indexOf(owner)) + ' and gave it back');
  },
});

// ---- Moonstone Eulogist: whenever you sacrifice an artifact, +1/+1 counter and 1 life
suite("Moonstone Eulogist", {
  what: 'each artifact I sacrifice (Sol Ring, a Food, an artifact creature) puts a +1/+1 counter on it and gains 1 life; no trigger for a non-artifact or an opponent\'s artifact',
  setupPractice: g => { lands(g, 2, 'Forest'); },
  scene: (g, os) => {
    const m = perm(g, 'Moonstone Eulogist'); if (!m) return res(false, 'no Eulogist');
    const c0 = m.counters || 0, l0 = g.life, sac = p => { G.sacPerm(g, p, []); G.flushLeaves(g, []); };
    sac(putOn(g, 'Sol Ring')); if ((m.counters || 0) !== c0 + 1 || g.life !== l0 + 1) return res(false, 'Sol Ring: counters ' + (m.counters || 0) + ' life ' + g.life + ' (want +1 each)');
    const el = putOn(g, 'Llanowar Elves'); sac(el); if ((m.counters || 0) !== c0 + 1) return res(false, 'a creature without the artifact type gave a counter');
    sac(putOn(g, 'Wurmcoil Engine')); if ((m.counters || 0) !== c0 + 2) return res(false, 'an artifact creature sacrificed: counters ' + (m.counters || 0) + ', want ' + (c0 + 2));
    G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: false, name: 'Food', artifact: true }, 1, [], null); const food = lastTok(g), l1 = g.life;
    const it = item(g, food, /Gain 3 life/); if (!it || !it.ok) return res(false, 'no usable Food ability'); G.useAbility(g, food, it.i); flush(g);
    if (g.life !== l1 + 3 + 1 || (m.counters || 0) !== c0 + 3) return res(false, 'cracking a Food: life ' + (g.life - l1) + ' (want 4), counters ' + (m.counters || 0) + ' (want ' + (c0 + 3) + ')');
    if (os[0]) { const a = putOn(os[0], 'Sol Ring'); G.sacPerm(os[0], a, []); G.flushLeaves(os[0], []); if ((m.counters || 0) !== c0 + 3) return res(false, "an opponent's sacrifice gave me a counter"); }
    return res(true, 'counters ' + c0 + ' -> ' + (m.counters || 0) + ', life ' + l0 + ' -> ' + g.life);
  },
});

// ---- Bello, Bard of the Brambles
suite("Bello, Bard of the Brambles", {
  what: 'during my turn each non-Equipment artifact (and non-Aura enchantment) with MV 4+ is a 4/4 Elemental creature with indestructible and haste that draws a card when it connects; a cheap artifact is not; on the opponent\'s turn it is not a creature',
  setup: g => { putOn(g, "Bootleggers' Stash"); putOn(g, 'Gilded Lotus'); putOn(g, 'Sol Ring'); },
  setupPractice: g => { putOn(g, "Bootleggers' Stash"); putOn(g, 'Gilded Lotus'); putOn(g, 'Sol Ring'); },
  scene: (g, os) => {
    const b = perm(g, 'Bello, Bard of the Brambles'), st = perm(g, "Bootleggers' Stash"), lo = perm(g, 'Gilded Lotus'), sr = perm(g, 'Sol Ring'); if (!b || !st || !lo || !sr) return res(false, 'missing a permanent');
    G.starfieldSync(g);
    for (const q of [st, lo]) { if (!G.isCreaturePerm(q) || G.powerOf(g, q) !== 4 || G.toughnessOf(g, q) !== 4 || !G.hasKw(g, q, 'haste') || !G.hasKw(g, q, 'indestructible')) return res(false, q.card.name + ' is not a 4/4 indestructible haste creature on my turn'); }
    if (G.isCreaturePerm(sr)) return res(false, 'Sol Ring (MV 1) is a creature');
    if (G.isCreaturePerm(b) && G.powerOf(g, b) !== 3) return res(false, 'Bello itself changed');
    clearBlockers(os); g.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); st.attackedTurn = lo.attackedTurn = null;
    const h0 = g.hand.length, d0 = lostBy(g, os); g.combatDone = false; G.combat(g);
    const hit = [st, lo].filter(q => q.attackedTurn === g.turn).length, drew = g.hand.length - h0;
    if (hit < 1) return res(false, 'neither animated artifact attacked'); if (drew < hit) return res(false, hit + ' animated creatures connected, drew ' + drew);
    g.activeTurn = false; G.starfieldSync(g); if (G.isCreaturePerm(st) || G.isCreaturePerm(lo)) return res(false, 'still creatures on the opponent\'s turn');
    g.activeTurn = true; G.starfieldSync(g); if (!G.isCreaturePerm(st)) return res(false, 'not a creature again on my turn');
    return res(true, hit + ' connected, drew ' + drew);
  },
});

// ---- Bootleggers' Stash: lands you control have "{T}: Create a Treasure token."
suite("Bootleggers' Stash", {
  what: 'every land I control can tap for a Treasure token (its tap ability); an opponent\'s lands cannot; a tapped land cannot; the autopilot turns its spare lands into Treasures at the end of its turn',
  setupPractice: g => { lands(g, 2, 'Forest'); },
  scene: (g, os) => {
    if (!perm(g, "Bootleggers' Stash")) return res(false, 'no Stash');
    const tre = () => g.battlefield.filter(q => q.token && q.card.name === 'Treasure').length, land = g.battlefield.find(q => q.asLand && !q.tapped); if (!land) return res(false, 'no land');
    const t0 = tre(); if (!useIt(g, land, /Create a Treasure/)) return res(false, 'no usable Treasure ability on a land: ' + menu(g, land).map(e => e.label).join(' / '));
    if (tre() !== t0 + 1 || !land.tapped) return res(false, 'Treasures ' + t0 + ' -> ' + tre() + ', land tapped ' + land.tapped);
    if (item(g, land, /Create a Treasure/) && item(g, land, /Create a Treasure/).ok) return res(false, 'usable again on a tapped land');
    if (os[0]) { const ol = os[0].battlefield.find(q => q.asLand); if (ol && item(os[0], ol, /Create a Treasure/)) return res(false, "an opponent's land has my Stash's ability"); }
    const spare = g.battlefield.filter(q => q.asLand && !q.tapped).length, t1 = tre(); g.activeTurn = true; G.endTurn(g);
    if (tre() !== t1 + spare) return res(false, 'end of turn: ' + spare + ' spare lands made ' + (tre() - t1) + ' Treasures');
    return res(true, 'manual +1, end of turn +' + spare);
  },
});

// ---- Gourmand's Talent (Class): level 1 artifacts are Foods on my turn; level 2 first life gain each turn: 3/3 Raccoon; level 3: +1/+1 counter on each creature
const newTurn = g => { const m = g.match || g; m.seq = (m.seq || 0) + 1; g.lifeGainedThisTurn = 0; untapAll(g); };
const coons = g => g.battlefield.filter(q => q.token && q.card.name === 'Raccoon');
const bumpBf = g => { g.bfVer = (g.bfVer || 0) + 1; };
suite("Gourmand's Talent", {
  what: 'on my turn every artifact I control is a Food ({2}, {T}, sacrifice: gain 3 life); on the opponent\'s turn it is not; level 2: the first life gain each turn makes a 3/3 Raccoon (only the first); level 3: the first life gain also puts a +1/+1 counter on each creature',
  setupPractice: g => { lands(g, 3, 'Forest'); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); putOn(g, 'Thran Dynamo'); putOn(g, 'Llanowar Elves'); },
  setup: g => { putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); putOn(g, 'Thran Dynamo'); },
  scene: (g, os) => { let out; X.seated(g, undefined, () => { out = talentScene(g, os); }); return out; },
});
function talentScene(g, os) {
  {
    const t = perm(g, "Gourmand's Talent"), sr = perm(g, 'Sol Ring'), ms = perm(g, 'Mind Stone'), td = perm(g, 'Thran Dynamo'); if (!t || !sr || !ms || !td) return res(false, 'missing a permanent');
    const crack = p => { untapAll(g); const l = g.life, it = item(g, p, /Gain 3 life/); if (!it || !it.ok) return null; G.useAbility(g, p, it.i); flush(g); return g.life - l; };
    g.activeTurn = false; bumpBf(g); if (item(g, sr, /Gain 3 life/)) return res(false, 'an artifact is a Food on the OPPONENT\'s turn'); g.activeTurn = true; bumpBf(g);
    newTurn(g); const ft = crack(sr); if (ft !== 3) return res(false, 'level 1: cracking Sol Ring gained ' + ft + ', want 3: ' + menu(g, sr).map(e => e.label + '|' + e.why).join(' / ')); if (g.battlefield.includes(sr)) return res(false, 'Sol Ring was not sacrificed'); if (coons(g).length) return res(false, 'a Raccoon at level 1');
    newTurn(g); if (!useIt(g, t, /Level 2/) || t.level !== 2) return res(false, 'level 2 not reached (level ' + t.level + ')');
    newTurn(g); if (crack(ms) !== 3) return res(false, 'level 2: crack gained no 3'); if (coons(g).length !== 1 || G.powerOf(g, coons(g)[0]) !== 3) return res(false, 'the first life gain made ' + coons(g).length + ' Raccoons, want one 3/3');
    const el = perm(g, 'Llanowar Elves'), c0 = el ? (el.counters || 0) : 0;
    G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: false, name: 'Food', artifact: true }, 1, [], null); const food = lastTok(g); if (crack(food) !== 3) return res(false, 'a real Food was not crackable'); if (coons(g).length !== 1) return res(false, 'the SECOND life gain in a turn made another Raccoon');
    newTurn(g); if (!useIt(g, t, /Level 3/) || t.level !== 3) return res(false, 'level 3 not reached (level ' + t.level + ')');
    newTurn(g); const cn0 = coons(g).length, k0 = (coons(g)[0].counters || 0); if (crack(td) !== 3) return res(false, 'level 3: crack gained no 3');
    if (coons(g).length !== cn0 + 1) return res(false, 'level 3 turn: no new Raccoon'); if ((coons(g)[0].counters || 0) !== k0 + 1) return res(false, 'the first Raccoon got ' + ((coons(g)[0].counters || 0) - k0) + ' counters, want 1');
    if (el && (el.counters || 0) !== c0 + 1) return res(false, 'Elves got ' + ((el.counters || 0) - c0) + ' counters, want 1');
    return res(true, 'level 1 Food, 2 one Raccoon a turn, 3 counters on each creature');
  }
}

// ---- The Odd Acorn Gang: Squirrels have "{T}: target Squirrel gets +2/+2 and trample, sorcery speed"; one or more Squirrels deal combat damage to a player: draw a card
const sqs = g => g.battlefield.filter(q => q.token && q.card.name === 'Squirrel');
const mkSq = g => { for (let i = 0; i < 2; i++) { tokenOf(g, 'Squirrel', 'Squirrel', 1, 1); const q = lastTok(g); q.sick = false; q.enteredTurn = 1; } };
suite("The Odd Acorn Gang", {
  what: 'every Squirrel I control can tap for +2/+2 and trample on a Squirrel until end of turn (sorcery speed, not while summoning sick, not on the opponent\'s Squirrels or for a non-Squirrel); one or more Squirrels connecting draw ONE card; the autopilot pumps the best other Squirrel',
  setupPractice: mkSq, setup: mkSq,
  remote: [{ kind: 'target', label: 'which Squirrel gets +2/+2', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => { const o = g.battlefield.filter(q => /Squirrel/.test(q.card.type_line || '') || q.card.name === 'Squirrel'); return o.length >= 3 && (o[s].eotP || 0) === 2; }, say: ['pumps the first Squirrel (The Odd Acorn Gang)', 'pumps the second Squirrel (a token)'] }],
  scene: (g, os, mode) => {
    const ag = perm(g, 'The Odd Acorn Gang'), [a, b] = sqs(g); if (!ag || !a || !b) return res(false, 'missing the Gang or the Squirrel tokens');
    const el = putOn(g, 'Llanowar Elves'); if (item(g, el, /Target Squirrel/)) return res(false, 'a non-Squirrel has the Gang\'s ability');
    const agIt = item(g, ag, /Target Squirrel/); if (!agIt) return res(false, 'the Gang (a Squirrel) has no pump ability'); if (agIt.ok) return res(false, 'the summoning-sick Gang can tap');
    g.activeTurn = false; if ((item(g, a, /Target Squirrel/) || {}).ok) return res(false, 'usable on the opponent\'s turn (sorcery speed)'); g.activeTurn = true;
    if (!useIt(g, a, /Target Squirrel/)) return res(false, 'the token\'s ability did not run: ' + ((item(g, a, /Target Squirrel/) || {}).why));
    if (!a.tapped) return res(false, 'the Squirrel did not tap as the cost');
    if (mode === 'remote') return res(true, 'pumped by the question');
    const t = [ag, a, b].find(q => (q.eotP || 0) === 2); if (!t || (q => q.eotT)(t) !== 2 || !G.hasKw(g, t, 'trample')) return res(false, 'nobody got +2/+2 and trample');
    if ((item(g, a, /Target Squirrel/) || {}).ok) return res(false, 'usable again on a tapped Squirrel');
    if (os[0]) { const osq = tokenOf(os[0], 'Squirrel', 'Squirrel', 1, 1); const q2 = lastTok(os[0]); q2.sick = false; if (item(os[0], q2, /Target Squirrel/)) return res(false, "an opponent's Squirrel has my Gang's ability"); }
    newTurn(g); g.battlefield.forEach(q => { q.eotP = 0; q.eotT = 0; });
    if (os.length) { G.useAbilities(g); if (!sqs(g).some(q => (q.eotP || 0) === 2) && (ag.eotP || 0) !== 2) return res(false, 'the autopilot did not pump a Squirrel precombat'); }
    clearBlockers(os); g.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); const h0 = g.hand.length; g.combatDone = false; G.combat(g);
    const hit = sqs(g).concat([ag]).filter(q => q.attackedTurn === g.turn).length; if (hit < 2) return res(false, 'only ' + hit + ' Squirrels attacked'); if (g.hand.length - h0 !== 1) return res(false, hit + ' Squirrels connected: drew ' + (g.hand.length - h0) + ', want exactly 1');
    return res(true, 'pump, sorcery speed, sick Gang, one draw for ' + hit + ' Squirrels');
  },
});

// ---- Sword of the Squeak
suite("Sword of the Squeak", {
  what: 'equipped creature gets +1/+1 for each creature I control with base power or toughness 1; a Hamster, Mouse, Rat or Squirrel that enters may get the Sword attached (not a Goblin)',
  setupPractice: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); },
  setup: g => { putOn(g, 'Memnite'); },
  remote: [{ kind: 'protect', label: 'attach it to the new creature?', answer: (s, qq) => (s === 0 ? 0 : 'none'), after: (g, s) => { const sw = perm(g, 'Sword of the Squeak'), z = g.battlefield.find(q => q.token && q.card.name === 'Rat'); return !!sw && !!z && (s === 0 ? sw.attachedTo === z.iid : sw.attachedTo !== z.iid); }, say: ['says yes: the Sword goes on the Rat', 'says no: the Sword stays where it is'] }],
  scene: (g, os, mode) => {
    const sw = perm(g, 'Sword of the Squeak'), el = perm(g, 'Llanowar Elves'), mm = perm(g, 'Memnite'); if (!sw || !el || !mm) return res(false, 'missing the Sword, the Elves or the Memnite');
    if (mode === 'remote') { tokenOf(g, 'Rat', 'Rat', 5, 5); return res(true, 'the Rat entered'); }
    sw.attachedTo = el.iid; bumpBf(g);
    if (G.powerOf(g, el) !== 3 || G.toughnessOf(g, el) !== 3) return res(false, 'Elves with the Sword and two 1-power creatures: ' + G.powerOf(g, el) + '/' + G.toughnessOf(g, el) + ', want 3/3');
    const sa = putOn(g, 'Serra Angel'); bumpBf(g); if (G.powerOf(g, el) !== 3) return res(false, 'a 4/4 counted');
    const big = putOn(g, 'Wurmcoil Engine'); bumpBf(g); if (G.powerOf(g, el) !== 3) return res(false, 'a 6/6 counted');
    if (os[0]) { putOn(os[0], 'Memnite'); bumpBf(g); if (G.powerOf(g, el) !== 3) return res(false, "an opponent's 1/1 counted"); }
    const types = ['Hamster', 'Mouse', 'Rat', 'Squirrel', 'Goblin'], seen = [];
    for (const ty of types) { sw.attachedTo = el.iid; bumpBf(g); tokenOf(g, ty, ty, 6, 6); const z = lastTok(g); seen.push(ty + ':' + (sw.attachedTo === z.iid ? 'attached' : 'no')); if ((ty === 'Goblin') === (sw.attachedTo === z.iid)) return res(false, ty + ' entered and the Sword is ' + seen[seen.length - 1]); }
    sw.attachedTo = el.iid; bumpBf(g); const rat = putOn(g, 'Insatiable Frugivore'); if (sw.attachedTo !== rat.iid) return res(false, 'a Rat card (Insatiable Frugivore) did not get the Sword');
    return res(true, '3/3 Elves; ' + seen.join(' '));
  },
});

// ---- Cache Grab: mill four, a permanent card to hand, a Food if you control a Squirrel or returned one
const cacheTop = g => libTop(g, ['Toski, Bearer of Secrets', 'Sol Ring', 'Shock', 'Fireball']);
suite("Cache Grab", {
  what: 'mill four; a permanent card from among them to hand (a Squirrel card makes a Food; so does controlling a Squirrel; neither: no Food; no permanent among them: nothing returns)',
  setup: cacheTop, setupPractice: g => { lands(g, 2, 'Forest'); cacheTop(g); },
  remote: [{ kind: 'target', label: 'which permanent card to put into your hand', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => g.hand.some(i => i.card.name === (s === 0 ? 'Toski, Bearer of Secrets' : 'Sol Ring')) && g.battlefield.filter(q => q.token && q.card.name === 'Food').length === (s === 0 ? 1 : 0), say: ['takes the first (Toski, a Squirrel: a Food)', 'takes the second (Sol Ring: no Food)'] }],
  scene: (g, os, mode) => {
    const food = () => g.battlefield.filter(q => q.token && q.card.name === 'Food').length, inH = n => g.hand.some(i => i.card.name === n);
    if (!g.graveyard.some(i => i.card.name === 'Fireball') || g.graveyard.some(i => i.card.name === 'Sol Ring') && inH('Sol Ring') && inH('Toski, Bearer of Secrets')) return res(false, 'the four cards were not milled / both taken');
    if (mode === 'remote') return res(true, 'cast once');
    if (!inH('Toski, Bearer of Secrets') || food() !== 1) return res(false, 'the autopilot should take the Squirrel card: hand ' + g.hand.map(i => i.card.name).join() + ', Foods ' + food());
    libTop(g, ['Shock', 'Fireball', 'Lightning Bolt', 'Counterspell']); const f1 = food(), h1 = g.hand.length; cast(g, 'Cache Grab'); if (g.hand.length !== h1 || food() !== f1) return res(false, 'four nonpermanent cards: hand ' + (g.hand.length - h1) + ' Foods ' + (food() - f1) + ' (want 0 and 0)');
    libTop(g, ['Sol Ring', 'Shock', 'Fireball', 'Lightning Bolt']); cast(g, 'Cache Grab'); if (!inH('Sol Ring') || food() !== f1) return res(false, 'Sol Ring returned with no Squirrel: Foods ' + (food() - f1) + ' (want 0)');
    tokenOf(g, 'Squirrel', 'Squirrel', 1, 1); libTop(g, ['Mind Stone', 'Shock', 'Fireball', 'Lightning Bolt']); cast(g, 'Cache Grab'); if (food() !== f1 + 1) return res(false, 'controlling a Squirrel: Foods ' + (food() - f1) + ', want 1');
    return res(true, 'Squirrel card Food, Sol Ring no Food, none returns nothing, a Squirrel on the table Food');
  },
});

// ---- Insatiable Frugivore: ETB Food, then may exile three cards from your graveyard and repeat; {3}{B}, sacrifice X Foods: creatures +X/+0 and menace
const yard7 = g => { g.graveyard = ['Shock', 'Fireball', 'Lightning Bolt', 'Counterspell', 'Island', 'Island', 'Plains'].map(n => X.inst(g, n)); };
const foods = g => g.battlefield.filter(q => q.token && q.card.name === 'Food');
suite("Insatiable Frugivore", {
  what: 'enters: a Food, then with 3+ cards in my graveyard exile three (the least useful) and make another Food, again; fewer than 3: just the one Food; {3}{B} and X Foods: my creatures get +X/+0 and menace until end of turn',
  setup: yard7, setupPractice: g => { lands(g, 2, 'Swamp'); yard7(g); },
  remote: [{ kind: 'x', label: 'how many Foods to sacrifice', answer: (s, qq) => s + 1, after: (g, s) => { const el = perm(g, 'Llanowar Elves'); return foods(g).length === 3 - (s + 1) && !!el && G.powerOf(g, el) === 1 + (s + 1); }, say: ['sacrifices 1 Food', 'sacrifices 2 Foods'] }],
  scene: (g, os, mode) => {
    const fr = perm(g, 'Insatiable Frugivore'); if (!fr) return res(false, 'no Frugivore');
    if (foods(g).length !== 3 || g.exile.length !== 6 || g.graveyard.length !== 1) return res(false, 'with 7 cards in the graveyard: ' + foods(g).length + ' Foods (want 3), ' + g.exile.length + ' exiled (want 6), ' + g.graveyard.length + ' left (want 1)');
    if (g.graveyard[0].card.name !== 'Counterspell') return res(false, 'the three lands and the cheap spells should go first; left: ' + g.graveyard[0].card.name);
    const el = perm(g, 'Llanowar Elves') || putOn(g, 'Llanowar Elves'); untapAll(g); fr.sick = false;
    const e0 = G.powerOf(g, el); if (!useIt(g, fr, /sacrifice X Foods/)) return res(false, 'the ability did not run: ' + ((item(g, fr, /sacrifice X Foods/) || {}).why || menu(g, fr).map(e => e.label).join(' / ')));
    const X_ = mode === 'remote' ? null : 3; if (X_ != null && (foods(g).length !== 0 || G.powerOf(g, el) !== e0 + 3 || !G.hasKw(g, el, 'menace') || G.powerOf(g, fr) !== 5)) return res(false, 'X=3: Foods ' + foods(g).length + ', Elves power ' + G.powerOf(g, el) + ' (want ' + (e0 + 3) + '), menace ' + G.hasKw(g, el, 'menace'));
    if (mode === 'remote') return res(true, 'X chosen by the question');
    g.graveyard = [X.inst(g, 'Shock'), X.inst(g, 'Island')]; const f0 = foods(g).length; cast(g, 'Insatiable Frugivore'); if (foods(g).length !== f0 + 1) return res(false, 'with 2 cards in the graveyard: ' + (foods(g).length - f0) + ' Foods, want 1'); if (g.graveyard.length !== 2) return res(false, 'it exiled with fewer than three cards');
    return res(true, '3 Foods and 6 exiled from 7; X=3 gave +3/+0 and menace; 2 cards: 1 Food');
  },
});

// ---- Evercoat Ursine: hideaway 3 twice; on combat damage to a player play one of the exiled cards free
const hidTop = g => libTop(g, ['Sol Ring', 'Mind Stone', 'Shock', 'Lightning Bolt', 'Fireball', 'Memnite']);
suite("Evercoat Ursine", {
  what: 'enters: two hideaways (look at the top three, exile one, the rest to the bottom); when it deals combat damage to a player I may play one exiled card free (no mana, a land would be my land drop); then the second on the next hit; nothing left: nothing happens',
  setup: hidTop, setupPractice: hidTop,
  remote: [{ kind: 'target', label: 'which card to hide, which to play', answer: (s, qq) => Math.min(s, Math.max(0, (qq.options || []).length - 1)), after: (g, s) => { const e = perm(g, 'Evercoat Ursine'), rem = e ? (e.pre2dHid || []).map(i => i.card.name) : []; return rem.length === 1 && rem[0] === (s === 0 ? 'Lightning Bolt' : 'Mind Stone'); }, say: ['hides the first of each three and plays the first hidden card', 'hides the second of each three and plays the second hidden card'] }],
  scene: (g, os, mode) => {
    const ev = perm(g, 'Evercoat Ursine'); if (!ev || !ev.pre2dHid || ev.pre2dHid.length !== 2) return res(false, 'not two cards hidden: ' + (ev && ev.pre2dHid ? ev.pre2dHid.length : 'none'));
    const hid = ev.pre2dHid.map(i => i.card.name); if (ev.pre2dHid.some(i => g.library.includes(i) || g.graveyard.includes(i))) return res(false, 'a hidden card is still in the library or graveyard');
    clearBlockers(os); ev.sick = false; untapAll(g); const tapped0 = g.battlefield.filter(q => q.tapped).length, bf0 = g.battlefield.length; g.combatDone = false; G.combat(g);
    if (ev.pre2dHid.length !== 1) return res(false, 'after the first hit ' + ev.pre2dHid.length + ' hidden cards are left, want 1');
    const played = hid.find(n => !ev.pre2dHid.some(i => i.card.name === n)); if (!played) return res(false, 'nothing was played');
    if (!g.battlefield.some(q => q.card.name === played) && !g.graveyard.some(i => i.card.name === played)) return res(false, played + ' did not end up in play or the graveyard (cast free)');
    if (mode === 'remote') return res(true, 'played ' + played);
    if (g.battlefield.some(q => q.asLand && q.tapped)) return res(false, 'a land was tapped: mana was paid for the free card');
    ev.attackedTurn = null; ev.tapped = false; untapAll(g); g.combatDone = false; G.combat(g); if (ev.pre2dHid.length !== 0) return res(false, 'the second hit left ' + ev.pre2dHid.length + ' hidden');
    ev.tapped = false; untapAll(g); g.combatDone = false; G.combat(g);
    return res(true, 'hid ' + hid.join(' and ') + ', played ' + played + ' free, then the other, then nothing');
  },
});

// ---- Grothama, All-Devouring: when it leaves, each player draws cards equal to the damage dealt to it this turn by sources they controlled
suite("Grothama, All-Devouring", {
  what: 'it leaves the battlefield: each player draws as many cards as the damage dealt to Grothama this turn by their own sources (mine, each opponent\'s); damage from an earlier turn counts for nobody',
  podWhat: 'each of the three opponents draws for the damage THEIR sources dealt',
  scene: (g, os, mode) => {
    const gr = perm(g, 'Grothama, All-Devouring'); if (!gr) return res(false, 'no Grothama');
    const el = perm(g, 'Llanowar Elves') || putOn(g, 'Llanowar Elves'), ev = [], hand = x => x.hand.length;
    const srcs = os.map(o => putOn(o, 'Serra Angel')), amt = os.map((o, i) => i + 1), me = 1, h0 = hand(g), o0 = os.map(hand);
    G.hurtCreature(g, gr, me, g, el, ev); os.forEach((o, i) => G.hurtCreature(g, gr, amt[i], o, srcs[i], ev)); G.sba(g, ev);
    const d = (gr.pre2dDmg && gr.pre2dDmg.by) || {}, tot = Object.values(d).reduce((t, v) => t + v, 0); if (tot !== (gr.dmg || 0)) return res(false, 'recorded ' + tot + ' damage, Grothama has ' + (gr.dmg || 0));
    if (mode === 'remote') { leave(g, gr); return res(hand(g) === h0 + me, 'I drew ' + (hand(g) - h0)); }
    G.sba(g, ev); leave(g, gr); G.flushLeaves(g, ev); if (hand(g) !== h0 + me) return res(false, 'I drew ' + (hand(g) - h0) + ', want ' + me);
    for (let i = 0; i < os.length; i++) if (hand(os[i]) !== o0[i] + amt[i]) return res(false, 'opponent ' + i + ' drew ' + (hand(os[i]) - o0[i]) + ', want ' + amt[i]);
    cast(g, 'Grothama, All-Devouring'); const gr2 = perm(g, 'Grothama, All-Devouring'); if (!gr2) return res(false, 'no second Grothama');
    G.hurtCreature(g, gr2, 2, g, el, ev); newTurn(g); const h1 = hand(g), o1 = os.map(hand); leave(g, gr2); G.flushLeaves(g, ev);
    if (hand(g) !== h1 || os.some((o, i) => hand(o) !== o1[i])) return res(false, 'damage from an earlier turn drew cards');
    return res(true, 'I drew ' + me + (os.length ? ', opponents ' + amt.join('/') : ''));
  },
});

(async () => { for (const f of REMOTE) await f(); X.done(); })();
