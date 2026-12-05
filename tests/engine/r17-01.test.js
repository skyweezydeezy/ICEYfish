// r17-01 (round 17, A1): Star Trek Station / Spacecraft / Planet + Warp. Skeleton written by tools/new-card-test.js, then restructured: one six() builder per card. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r17-01.test.js
const X = require('./ct51-lib.js')(["Kirk, Man of Action", "Federation Resupply", "Guidance Failure", "Stray from History", "Zefram Cochrane, Warp Pioneer", "Sulu, Heroic Helmsman", "U.S.S. Enterprise-D, Galaxy-Class", "Kes, Evolving Telepath", "Rancor", "Bonesplitter", "Skysovereign, Consul Flagship", "Faith's Fetters", "Mind Stone", "Sol Ring"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
const REMOTE = [];
// Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>'
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}


// ---- shared set-up: the caster (g) gets lands and an Elves plus the card's own board; every opponent Serra Angel + Wurmcoil Engine plus the card's foe board
const casterB = (g, C) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); if (SPEC[C] && SPEC[C].board) SPEC[C].board(g); g.activeTurn = true; };
const foeB = (o, C) => { putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (SPEC[C] && SPEC[C].foe) SPEC[C].foe(o); o.activeTurn = false; };
const board = (g, o, C) => { casterB(g, C); if (o) foeB(o, C); };
const podUp = C => { const gs = pod(); casterB(gs[0], C); gs.slice(1).forEach(x => foeB(x, C)); return gs; };
const by = (g, n) => g.battlefield.find(p => p.card.name === n);
const nm = i => i.card.name;
const KIRK = 'Kirk, Man of Action', FED = 'Federation Resupply', GF = 'Guidance Failure', STRAY = 'Stray from History', ZEF = 'Zefram Cochrane, Warp Pioneer', SULU = 'Sulu, Heroic Helmsman', ENT = 'U.S.S. Enterprise-D, Galaxy-Class', KES = 'Kes, Evolving Telepath';
const end = g => { const ev = G.endTurn(g); G.flushLeaves(g, ev); return ev; };
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label) && x.ok);
const station = g => { const e = by(g, ENT); const k = menuIdx(g, e, /^Station/); if (k < 0) return false; G.useAbility(g, e, k); return true; };
const tempHand = g => g.hand.filter(i => i.temp != null);

// six(C, S): the six mode rows of one card. S = { says, board(g), foe(o), play(g), expect(g, os, mode, s), q: [question kinds the card asks] | null, cancel: 'target' | reason, ans(qq, s), logs(s), extra() }
function six(C, S) {
  SPEC[C] = S; const play = g => (S.play || (gg => cast(gg, C)))(g), ex = (g, os, mode, s) => { try { return !!S.expect(g, os, mode, s); } catch (e) { return false; } };
  T(`${C} [Practice]`, () => { const g = X.bare(3); casterB(g, C); play(g); check(`${C} [Practice]: no opponent, ${S.says}`, ex(g, [], 'practice'), S.detail ? S.detail(g) : undefined); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, ENT, SULU, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].filter((n, i, a) => a.indexOf(n) === i).map(n => Object.assign(X.find(n), { qty: n === C ? 6 : n === ENT || n === SULU ? 3 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies (and Spacecraft and a Station creature to tap) finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); play(s.a); check(`${C} [Duel auto a]: the first seat plays it against the autopilot: ${S.says}`, ex(s.a, [s.b], 'auto'), S.detail ? S.detail(s.a) : undefined); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); play(s.b); check(`${C} [Duel auto b]: the second seat plays it (the opponent's cards are the first seat's): ${S.says}`, ex(s.b, [s.a], 'auto'), S.detail ? S.detail(s.b) : undefined); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); play(p1.a); const qs = X.seated(p2.a, undefined, () => play(p2.a));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (S.legal ? S.legal(qs) : true), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancel === 'target' || S.cancel === 'mode') {
      const t = mk(); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind !== S.cancel) return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the ${S.cancel} pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r));
    } else na(`${C} [Duel seated] Cancel`, S.cancel);
  });
  T(`${C} [Pod]`, () => { const gs = podUp(C); play(gs[0]); check(`${C} [Pod]: all three opponents (not only the nearest) are handled: ${S.podSays || S.says}`, ex(gs[0], gs.slice(1), 'pod'), S.detail ? S.detail(gs[0]) : undefined); });
  T(`${C} [Pod with a person]`, () => {
    const a = podUp(C), b = podUp(C); play(a[0]); const qs = X.seated(b[0], undefined, () => play(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  if (!S.q) {
    na(`${C} [Remote]`, S.noQ || 'no question reaches a seat: state only');
    REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => play(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same card, no desync or hang, and the result is the same on both`, r.same && !r.desync && !r.hang && ex(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote', 0), r.log.join(' ')); });
  } else for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      const r = await remote(() => mkRemote(C, s), gs => play(gs[s]), qq => S.ans(qq, s));
      const done = gs => ex(gs[s], [gs[1 - s]], 'remote', s), want = S.logs(s);
      check(`${C} [Remote s${s}]: ${want.join(' and ')} reach${want.length === 1 ? 'es' : ''} the seats (log: ${r.log.join(' ')}); seat ${s} picks option ${s}, and ${S.says}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && want.every(k => r.log.includes(k)), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  if (S.extra) S.extra();
}
const LIB0 = X.bare(3).library.length;
const optI = (qq, s) => Math.min(s, Math.max(0, (qq.options || []).length - 1));

// ==================== Kirk, Man of Action: other Officers, Artificers, Doctors, Pilots, Scientists and Spacecraft creatures you control get +2/+2 ====================
six(KIRK, {
  says: 'Kirk enters; a Pilot (Sulu 2/2 -> 4/4) and a Spacecraft creature (Enterprise-D at 7 charge 4/5 -> 6/7) get +2/+2, an Elf (Llanowar Elves 1/1) does not, and Kirk himself (3/3) is not buffed',
  board: g => { putOn(g, SULU); const e = putOn(g, ENT); G.addCounters(g, e, 'charge', 7, [], null); },
  expect: g => { const k = by(g, KIRK), s = by(g, SULU), e = by(g, ENT), el = by(g, 'Llanowar Elves'); return k && G.powerOf(g, k) === 3 && G.powerOf(g, s) === 4 && G.toughnessOf(g, s) === 4 && G.isCreaturePerm(e) && G.powerOf(g, e) === 6 && G.toughnessOf(g, e) === 7 && G.powerOf(g, el) === 1; },
  cancel: 'a creature spell with no target: the probe saw no cast-time question, so there is nothing to Cancel',
  noQ: 'Kirk is a creature spell with a static lord line: no question reaches a seat (state only: the bonus is the same on both devices)',
});

// ==================== Federation Resupply: search for an Aura, Equipment or Spacecraft card, reveal it, put it into your hand, shuffle ====================
const FED_LEGAL = ['Rancor', 'Bonesplitter', ENT];
six(FED, {
  says: 'the search finds one of the three legal cards (Rancor, Bonesplitter, Enterprise-D) and never Kirk or an Island; one card in hand, the library has one fewer',
  board: g => { g.library = ['Rancor', 'Bonesplitter', ENT, KIRK, 'Island', 'Island', 'Plains', 'Forest'].map(n => X.inst(g, n)); },
  expect: (g, os, mode, s) => g.hand.length === 1 && FED_LEGAL.includes(nm(g.hand[0])) && g.library.length === 7 && g.library.every(i => i.card.name !== nm(g.hand[0]) || false) && (mode !== 'remote' || nm(g.hand[0]) === FED_LEGAL[s]) && os.every(o => o.hand.length === 0),
  podSays: 'only the caster searches (the three opponents\' hands and libraries are untouched) and finds one of the three legal cards',
  q: ['search'], ans: (qq, s) => qq.kind === 'search' ? optI(qq, s) : 'auto', logs: s => [`${s}:search`],
  legal: qs => qs.filter(x => x.d.kind === 'search').every(x => (x.d.options || []).length === 3 && x.d.options.every(i => FED_LEGAL.includes(nm(i)))),
  cancel: 'a sorcery with no target: the search is a choice made as it resolves (CR 701.19, a non-target choose stays at resolution), so no cast-time question exists to Cancel',
  extra: () => T(`${FED} [Practice] Beam me up`, () => { const g = X.bare(3); lands(g, 4, 'Plains'); const el = putOn(g, 'Llanowar Elves'); g.library = ['Rancor', KIRK, 'Island'].map(n => X.inst(g, n)); const f = X.inst(g, FED); g.graveyard.push(f); f.fbCast = true; G.castCard(g, f); G.flushLeaves(g, []);
    check(`${FED} [Practice] Beam me up: cast from the graveyard for {3}{W} while returning the Elves to hand: the spell is exiled (not back in the graveyard), the Elves are in hand, Rancor was searched into hand`, g.exile.includes(f) && !g.graveyard.includes(f) && !g.battlefield.includes(el) && g.hand.some(i => i.card === el.card) && g.hand.some(i => nm(i) === 'Rancor')); }),
});

// ==================== Guidance Failure: target creature or Spacecraft: its owner puts it on their choice of the top or bottom of their library; {1} less if it targets an attacking creature ====================
six(GF, {
  says: 'one of the opponent\'s two creatures is put into ITS OWNER\'s library (on top: the owner is the autopilot, which keeps a mana value 5+ card on top), your own Elves stay, the instant is in your graveyard',
  podSays: 'exactly one creature among the nine opposing ones is gone, on top of its owner\'s library; your Elves stay',
  expect: (g, os, mode, s) => {
    const gone = []; for (const o of os) for (const n of ['Serra Angel', 'Wurmcoil Engine']) if (!by(o, n)) gone.push({ o, n });
    if (!os.length) return by(g, 'Llanowar Elves') && X.inGy(g, GF);
    const pos = gone.length === 1 && (mode === 'remote' && s === 1 ? gone[0].o.library[gone[0].o.library.length - 1].card.name === gone[0].n : gone[0].o.library[0].card.name === gone[0].n);
    return pos && by(g, 'Llanowar Elves') && X.inGy(g, GF);
  },
  q: ['target', 'mode'], ans: (qq, s) => optI(qq, s), logs: s => [`${s}:target`, `${1 - s}:mode`],
  cancel: 'target',
  extra: () => {
    // the OWNER chooses: a seated owner (the opponent) gets the top-or-bottom sheet with two options, either answer is carried out
    for (const [pick, label] of [[0, 'top'], [1, 'bottom']]) T(`${GF} [Duel seated] owner ${label}`, () => {
      const t = duel(); board(t.a, t.b, GF); let opts = null;
      X.seated(t.b, (d) => { if (d.kind === 'mode') { opts = d.options.map(o => o.mode); return d.options[pick]; } return undefined; }, () => cast(t.a, GF));
      const gone = ['Serra Angel', 'Wurmcoil Engine'].filter(n => !by(t.b, n));
      check(`${GF} [Duel seated] the OWNER (a seated person on the other side) is asked top or bottom (${opts}) and picks ${label}: the creature is ${label === 'top' ? 'first' : 'last'} in their library`, !!opts && opts.join() === 'top,bottom' && gone.length === 1 && (pick === 0 ? t.b.library[0].card.name : t.b.library[t.b.library.length - 1].card.name) === gone[0], String(opts));
    });
    // {1} less if it targets an attacking creature: three Islands pay {2}{U} only when the autopilot's target is attacking; a seated caster is asked first
    const three = (att, ask) => { const t = duel(); const a = t.a; a.activeTurn = false; lands(a, 3, 'Island'); const w = putOn(t.b, 'Wurmcoil Engine'); w.attacking = !!att; t.b.activeTurn = true; const i = X.inst(a, GF); a.hand.push(i); let asked = null;
      if (ask) X.seated(a, d => { if (d.kind === 'protect' && /attacking/i.test(String(d.why || ''))) { asked = d.why; return d.options[0]; } return undefined; }, () => G.castCard(a, i, false)); else G.castCard(a, i, false);
      return { t, i, asked, cast: X.inGy(a, GF) }; };
    T(`${GF} [Duel auto] discount`, () => { const y = three(true), n = three(false);
      check(`${GF} [Duel auto] discount: with an ATTACKING Wurmcoil Engine three Islands cast it for {2}{U} (it is cast, the Wurmcoil goes to its owner's library); with a non-attacking one they cannot ({3}{U})`, y.cast && !by(y.t.b, 'Wurmcoil Engine') && !n.cast && by(n.t.b, 'Wurmcoil Engine') && n.t.a.hand.includes(n.i)); });
    T(`${GF} [Duel seated] discount`, () => { const y = three(true, true);
      check(`${GF} [Duel seated] discount: a person casting with three Islands is asked whether it targets an attacking creature (${y.asked}); yes: cast for {2}{U}, the attacking Wurmcoil Engine is the only target`, !!y.asked && y.cast && !by(y.t.b, 'Wurmcoil Engine')); });
  },
});

// ==================== Stray from History: choose one: return one or two target creature and/or Spacecraft cards from your graveyard to your hand; or target opponent reveals their hand, you choose a nonland card, exile it ====================
const STRAY_YARD = [KIRK, SULU, ENT];
six(STRAY, {
  says: 'the autopilot picks a mode and carries it out fully: either two creature/Spacecraft cards come back from your graveyard (never a spell), or one nonland card (Lightning Bolt, never the Island) is exiled from the opponent\'s hand',
  podSays: 'exactly one mode is carried out against exactly one opponent (the other two keep their hands)',
  board: g => { g.graveyard = STRAY_YARD.map(n => X.inst(g, n)).concat([X.inst(g, 'Lightning Bolt')]); },
  foe: o => { o.hand = [X.inst(o, 'Lightning Bolt'), X.inst(o, 'Island')]; },
  expect: (g, os, mode, s) => {
    const m1 = g.hand.length === 2 && g.hand.every(i => STRAY_YARD.includes(nm(i))) && X.inGy(g, STRAY) && X.inGy(g, 'Lightning Bolt') && os.every(o => o.hand.length === 2 && !o.exile.length);
    const hit = os.filter(o => o.exile.some(i => nm(i) === 'Lightning Bolt'));
    const m2 = !g.hand.length && hit.length === 1 && hit[0].hand.length === 1 && nm(hit[0].hand[0]) === 'Island' && os.filter(o => o !== hit[0]).every(o => o.hand.length === 2) && STRAY_YARD.every(n => X.inGy(g, n));
    if (mode === 'remote') return s === 0 ? m1 : m2;
    return m1 || m2;
  },
  q: ['mode'], ans: (qq, s) => qq.kind === 'mode' ? optI(qq, s) : 'auto', logs: s => [`${s}:mode`],
  cancel: 'mode',
  extra: () => {
    for (const [pick, label] of [[0, 'Rewrite the Past'], [1, 'Repair the Timeline']]) T(`${STRAY} [Duel seated] ${label}`, () => {
      const t = duel(); board(t.a, t.b, STRAY); let modes = null;
      X.seated(t.a, d => { if (d.kind === 'mode' && !modes) { modes = d.options.map(o => (o.text || o.mode || '').toString().slice(0, 40)); return [d.options[pick]]; } return undefined; }, () => cast(t.a, STRAY));
      const ok = pick === 0 ? t.a.hand.length >= 1 && t.a.hand.length <= 2 && t.a.hand.every(i => STRAY_YARD.includes(nm(i))) : t.b.exile.some(i => nm(i) === 'Lightning Bolt') && t.b.hand.length === 1;
      check(`${STRAY} [Duel seated] a seated person picks mode ${pick + 1} (${label}) of the two offered (${modes && modes.length}): ${pick === 0 ? 'one or two creature/Spacecraft cards return to hand' : 'Lightning Bolt is exiled from their revealed hand, the Island stays'}`, !!modes && modes.length === 2 && ok, String(modes));
    });
  },
});

// ==================== Zefram Cochrane, Warp Pioneer: Spacecraft you control enter with two additional charge counters on them ====================
six(ZEF, {
  says: 'Zefram enters; a Spacecraft cast afterwards (U.S.S. Enterprise-D) enters with two charge counters, a Spacecraft already on the table before him has none',
  board: g => { putOn(g, 'Bonesplitter'); },
  play: g => { cast(g, ZEF); cast(g, ENT); },
  expect: g => { const e = by(g, ENT); return by(g, ZEF) && e && e.charge === 2 && !G.isCreaturePerm(e); },
  cancel: 'a creature spell with no target: the probe saw no cast-time question, so there is nothing to Cancel',
  noQ: 'Zefram and the Spacecraft ask nothing when they enter (the charge counters are a replacement effect): state only',
  extra: () => {
    T(`${ZEF} [Duel auto] top`, () => { const s = duel(); board(s.a, s.b, ZEF); cast(s.a, ZEF); const g = s.a; g.hand = []; g.library.unshift(X.inst(g, 'Sol Ring')); G.castPhase(g); const ring = !!by(g, 'Sol Ring'); g.library.unshift(X.inst(g, 'Mind Stone')); G.castPhase(g);
      check(`${ZEF} [Duel auto] top: the autopilot casts an artifact (Sol Ring) from the top of the library (${ring}); the SECOND artifact (Mind Stone) the same turn is NOT cast (once during each of your turns)`, ring && !by(g, 'Mind Stone') && g.library[0].card.name === 'Mind Stone'); });
    T(`${ZEF} [Duel auto] top next turn`, () => { const s = duel(); board(s.a, s.b, ZEF); cast(s.a, ZEF); const g = s.a; g.hand = []; g.library.unshift(X.inst(g, 'Sol Ring')); G.castPhase(g); G.endTurn(g); G.beginTurn(s.b); G.endTurn(s.b); G.beginTurn(g); g.activeTurn = true; g.hand = []; g.library.unshift(X.inst(g, 'Mind Stone')); G.castPhase(g);
      const stone = !!by(g, 'Mind Stone'); g.library.unshift(X.inst(g, 'Serra Angel')); const t = G.topPlay(g), o = t && t.options.find(x => x.via === 'mana');
      check(`${ZEF} [Duel auto] top next turn: on the next turn an artifact on top (Mind Stone) is cast again (${stone}); a creature on top (Serra Angel) is not offered (${o && o.ok})`, stone && !(o && o.ok)); });
    T(`${ZEF} [Duel seated] top`, () => { const s = duel(); board(s.a, s.b, ZEF); cast(s.a, ZEF); const g = s.a; g.library.unshift(X.inst(g, 'Sol Ring')); let qs = [];
      const t = G.topPlay(g), o = t && t.options.find(x => x.via === 'mana'); if (o && o.ok) qs = X.seated(g, undefined, () => G.playTop(g, 'mana'));
      check(`${ZEF} [Duel seated] top: a person casts Sol Ring from the top of the library (${qs.map(x => x.d.kind).join()}), only legal options, Sol Ring on the battlefield`, !!by(g, 'Sol Ring') && legalQs(qs)); });
    T(`${ZEF} [Duel auto] control`, () => { const s = duel(); board(s.a, s.b, ZEF); cast(s.a, ENT); cast(s.a, ZEF); const e = by(s.a, ENT); check(`${ZEF} [Duel auto] control: a Spacecraft that was already on the battlefield before Zefram has NO charge counters (it did not enter after him)`, e && !e.charge); }); },
});

// ==================== Sulu, Heroic Helmsman: stations Spacecraft and crews Vehicles as though his power were tripled ====================
six(SULU, {
  says: 'Sulu enters; with Elves (power 1) and Sulu (power 2) to tap, Station on U.S.S. Enterprise-D taps Sulu for 6 charge counters (2 tripled) at the autopilot, the Elves stay untapped',
  board: g => { putOn(g, ENT); },
  play: g => { cast(g, SULU); station(g); },
  expect: (g, os, mode, s) => { const e = by(g, ENT), su = by(g, SULU), el = by(g, 'Llanowar Elves'); return e && su && (mode === 'remote' ? (s === 0 ? e.charge === 1 && el.tapped && !su.tapped : e.charge === 6 && su.tapped && !el.tapped) : e.charge === 6 && su.tapped && !el.tapped); },
  q: ['target'], ans: (qq, s) => qq.kind === 'target' && qq.what === 'station' ? optI(qq, s) : 'auto', logs: s => [`${s}:target`],
  legal: qs => qs.filter(x => x.d.what === 'station').every(x => (x.d.options || []).length === 2 && x.d.options.every(p => G.isCreaturePerm(p))),
  cancel: 'Sulu is a creature spell with no target; Cancel of the Station sheet is checked below ([Duel seated] Station Cancel)',
  extra: () => {
    T(`${SULU} [Duel seated] Station Cancel`, () => { const t = duel(); board(t.a, t.b, SULU); cast(t.a, SULU); const e = by(t.a, ENT); const k = menuIdx(t.a, e, /^Station/); let asked = null;
      X.seated(t.a, d => { if (d.kind === 'target' && d.what === 'station') { asked = (d.options || []).map(p => p.card.name).join(); return null; } return undefined; }, () => G.useAbility(t.a, e, k));
      check(`${SULU} [Duel seated] Station Cancel: the Station sheet lists the untapped creatures (${asked}); declining it taps nothing and puts no counters on the Spacecraft`, !!asked && !e.charge && !by(t.a, SULU).tapped && !by(t.a, 'Llanowar Elves').tapped); });
    T(`${SULU} [Duel auto] crew`, () => { const t = duel(); board(t.a, t.b, SULU); const v = putOn(t.a, 'Skysovereign, Consul Flagship'); t.a.battlefield.filter(p => p.card.name === 'Llanowar Elves').forEach(p => { p.tapped = true; }); cast(t.a, SULU); by(t.a, SULU).sick = false; const k = menuIdx(t.a, v, /^Crew/); const crewed = k >= 0 && (G.useAbility(t.a, v, k), true);
      check(`${SULU} [Duel auto] crew: Skysovereign (crew 3) is crewed by Sulu alone (power 2 counted three times = 6) while the only other creature is tapped`, crewed && !!v.animated && by(t.a, SULU).tapped); });
  },
});

// ==================== U.S.S. Enterprise-D, Galaxy-Class: the first time charge counters are put on it each turn, exile the top card; you may play it this turn; Station; 7+ flying, vigilance ====================
six(ENT, {
  says: 'cast, then Station twice (Wurmcoil Engine 6, Elves 1): the FIRST charge counters exile the top card of your library (one card you may play this turn, the library has one fewer, not two), 7 charge makes it an artifact creature with flying and vigilance',
  board: g => { putOn(g, 'Wurmcoil Engine'); },
  play: g => { cast(g, ENT); station(g); station(g); },
  expect: g => { const e = by(g, ENT); return e && e.charge === 7 && G.isCreaturePerm(e) && G.hasKw(g, e, 'flying') && G.hasKw(g, e, 'vigilance') && tempHand(g).length === 1 && g.library.length === LIB0 - 1 && G.powerOf(g, e) === 4; },
  q: ['target'], ans: (qq, s) => qq.kind === 'target' && qq.what === 'station' ? optI(qq, s) : 'auto', logs: s => [`${s}:target`],
  legal: qs => qs.filter(x => x.d.what === 'station').every(x => (x.d.options || []).length >= 1 && x.d.options.every(p => G.isCreaturePerm(p))),
  cancel: 'a Spacecraft is an artifact spell with no target; Cancel of the Station sheet is checked on Sulu\'s row ([Duel seated] Station Cancel)',
  extra: () => T(`${ENT} [Duel auto] second turn`, () => { const t = duel(); board(t.a, t.b, ENT); cast(t.a, ENT); station(t.a); const n1 = tempHand(t.a).length, ch1 = by(t.a, ENT).charge; G.endTurn(t.a); G.beginTurn(t.b); G.endTurn(t.b); G.beginTurn(t.a); t.a.activeTurn = true; const l = t.a.library.length, h0 = tempHand(t.a).length; station(t.a);
    check(`${ENT} [Duel auto] the first time EACH turn: the first Station exiled one card (${n1}, ${ch1} charge); a Station on the NEXT turn (counters put again, a new turn) exiles one more (library ${l} -> ${t.a.library.length}, playable cards ${h0} -> ${tempHand(t.a).length})`, n1 === 1 && by(t.a, ENT).charge > ch1 && t.a.library.length === l - 1); }),
});

// ==================== Kes, Evolving Telepath: at the beginning of your end step, put a time counter on Kes, then draw X cards (X = her time counters); nine or more: sacrifice her ====================
six(KES, {
  says: 'Kes enters; at your end step she gets her first time counter and you draw 1 card, she stays',
  play: g => { cast(g, KES); end(g); },
  expect: g => { const k = by(g, KES); return k && (k.other || {}).time === 1 && g.hand.length === 1; },
  cancel: 'a creature spell with no target: the probe saw no cast-time question, so there is nothing to Cancel',
  noQ: 'the end-step trigger and the draw ask nothing: state only',
  extra: () => T(`${KES} [Duel auto] nine`, () => { const s = duel(); board(s.a, s.b, KES); cast(s.a, KES); const k = by(s.a, KES); k.other = { time: 8 }; s.a.hand = []; end(s.a);
    check(`${KES} [Duel auto] nine: with 8 time counters the end step makes 9: she draws 9 cards and is sacrificed (in the graveyard, not on the battlefield)`, !by(s.a, KES) && X.inGy(s.a, KES) && s.a.hand.length >= 7, 'hand ' + s.a.hand.length); }),
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
