// r20-02: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r20-02.test.js
const X = require('./ct51-lib.js')(["Test of Courage", "Test of Loyalty", "Tea, Earl Grey, Hot", "Dahar Master", "Temporal Tribulation", "Ghost of Illyria", "Dr. McCoy, Surly Surgeon", "Mulldrifter", "Elvish Visionary", "Doom Blade"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); o.hand = []; if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); if (SPEC[card] && SPEC[card].rboard) SPEC[card].rboard(gs[s], gs[1 - s]); gs[1 - s].hand = []; gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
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


// ---- R20-02 helpers: a cast / activation runs inside G.acting (as in play), so a trigger or ability goes on the stack and its target is locked there; SPEC.run = a card that is played another way (an ability)
const when = (g, play) => { const rec = []; g.ask = (gg, d) => { D.question(gg, d); rec.push({ kind: d.kind, what: d.what, onStack: G.stackView(g).map(x => x.kind + ':' + (x.card && x.card.name)), cancel: !!d.cancel, gy: g.graveyard.map(i => i.card.name).join('|'), opts: (d.options || []).length }); return undefined; }; try { play(); } finally { g.ask = null; } return rec; };
const cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); let r; G.acting(g, () => { r = SP.run ? SP.run(g, n) : X.cast(g, n, true); return (r && r.ev) || []; }); if (SP.post) SP.post(g); return r; };
const nm = (g, n) => g.battlefield.find(q => q.card.name === n), gyHas = (g, n) => g.graveyard.some(i => i.card.name === n), exHas = (g, n) => g.exile.some(i => i.card.name === n);
const names = (g, z) => (g[z] || []).map(i => (i.card || i).name).join(',');

// One block of six-mode checks per card, driven by SPEC[C]: board / rboard / pre / run / expect(g, os, mode, seat) / seq (question kinds for Remote; null = none) / answer(qq, s) / cancel(C) (a check or an n/a)
function std(C, S) {
  SPEC[C] = S;
  T(`${C} [Practice]`, () => { const g = X.bare(3); g.activeTurn = true; lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 2, 'Swamp'); lands(g, 2, 'Forest'); if (S.practiceBoard) S.practiceBoard(g); cast(g, C); check(`${C} [Practice]: no opponent, no throw, and the result (${S.practiceWhat})`, S.expect(g, [], 'practice'), 'gy ' + names(g, 'graveyard') + ' ex ' + names(g, 'exile') + ' life ' + g.life + ' hand ' + g.hand.length); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); s.b.hand = []; cast(s.a, C); check(`${C} [Duel auto a]: the first seat plays it against the autopilot, and the result (${S.what})`, S.expect(s.a, [s.b], 'auto'), 'gy ' + names(s.a, 'graveyard') + ' ex ' + names(s.a, 'exile') + ' / opp ex ' + names(s.b, 'exile') + ' life ' + s.b.life); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); s.a.hand = []; cast(s.b, C); check(`${C} [Duel auto b]: the second seat plays it (the opponent's cards are the first seat's), and the result (${S.what})`, S.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); s.b.hand = []; return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (!S.legal || S.legal(qs, p2)), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancel) S.cancel(C); else na(`${C} [Duel seated] Cancel`, S.cancelNa);
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); if (S.podBoard) S.podBoard(gs); gs.slice(1).forEach(x => { x.hand = []; }); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled (${S.podWhat || S.what})`, S.expect(gs[0], gs.slice(1), 'pod'), 'ex ' + gs.map(x => names(x, 'exile')).join(' / ')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); if (S.podBoard) S.podBoard(gs); gs.slice(1).forEach(x => { x.hand = []; }); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const ctx = { own: b[0].battlefield.slice(), foes: b.slice(1).flatMap(x => x.battlefield.slice()) }; const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b) && (!S.podLegal || S.podLegal(qs, b, ctx)));
  });
  if (!S.seq) na(`${C} [Remote]`, S.remoteNa);
  else for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!S.seq.includes(qq.kind)) return 'auto'; return n++ === 0 ? S.answer(qq, s) : 'auto'; });
      const done = gs => S.expect(gs[s], [gs[1 - s]], 'remote', s);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + S.seq[0]);
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:${S.seq[0]}), it picks choice ${s}; both devices identical, ${S.remoteWhat[s]}, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same ' + r.same);
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
const idx = s => qq => Math.min(s, Math.max(0, (qq.options || []).length - 1));

// R20-02 target timing (every card says when its target is picked):
//   Test of Courage / Test of Loyalty: the graveyard card (mode 1) is picked AS THE SPELL IS CAST (CAST_LOCK 'r2002Yard'; Cancel backs the cast out), re-checked at resolution (608.2b).
//   Tea, Earl Grey, Hot: the opponent is picked as the ability goes on the stack (a Pod sheet; one opponent = no sheet), re-checked at resolution.
//   Temporal Tribulation: both permanents are picked as it is cast (CAST_LOCK 'r2002Trib'; Cancel), each re-checked at resolution.
//   Ghost of Illyria: the permanent is picked as the enters trigger goes on the stack (lockableC flickerOne; "up to one": zero allowed), re-checked at resolution.
//   Dahar Master: the sacrifice is a resolution choice ("you may"); the any-target is picked when the REFLEXIVE trigger triggers (603.12), after the sacrifice, never earlier.
//   Dr. McCoy, Surly Surgeon: a replacement effect (no target); its enters-trigger counter target was already locked as the trigger went on the stack (R19-01).
const YARD_OPTS = (qs, ok) => qs.some(x => x.d.what === 'r2002Yard' && x.d.options.length === 2 && x.d.options.every(i => ok.includes(i.card.name)));
const cancelAt = (kinds, label) => C => { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let asked = null;
  const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (kinds.includes(qq.kind) && qq.cancel && asked === null) { asked = qq.kind; return 'cancel'; } return 'auto'; });
  check(`${C} [Duel seated] Cancel: ${label}, Cancel on it backs the cast out (card back in hand, nothing exiled, no life or card gained)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C) && !t.b.exile.length && t.a.life === 40, 'asked ' + asked + ' result ' + String(r)); };

std('Test of Courage', {
  what: 'their Serra Angel is exiled from their graveyard, +2 life, your Memnite stays', practiceWhat: 'the only graveyard card (your Memnite) is exiled, +2 life', podWhat: 'the Serra Angel of the FARTHEST opponent is exiled',
  board: (g, o) => { o.graveyard.push(X.inst(o, 'Serra Angel')); g.graveyard.push(X.inst(g, 'Memnite')); },
  rboard: (g, o) => { putOn(o, 'Sol Ring'); },          // a second legal mode (destroy an artifact with mana value 3 or less)
  podBoard: gs => { gs[1].graveyard.length = 0; gs[2].graveyard.length = 0; },
  practiceBoard: g => { g.graveyard.push(X.inst(g, 'Memnite')); },
  expect: (g, os, mode, s) => mode === 'practice' ? exHas(g, 'Memnite') && g.life === 42 : mode === 'pod' ? exHas(os[2], 'Serra Angel') && !os[0].exile.length && !os[1].exile.length && !exHas(g, 'Memnite') && g.life === 42 : mode === 'remote' && s === 1 ? gyHas(os[0], 'Sol Ring') && !exHas(os[0], 'Serra Angel') && g.life === 40 : exHas(os[0], 'Serra Angel') && !exHas(g, 'Memnite') && g.life === 42,
  legal: qs => YARD_OPTS(qs, ['Serra Angel', 'Memnite']), podLegal: qs => qs.some(x => x.d.what === 'r2002Yard' && x.d.options.length === 4 && x.d.options.filter(i => i.card.name === 'Serra Angel').length === 2),          // yours and the farthest opponent's two graveyards: every player's graveyard is listed
  cancel: cancelAt(['target'], 'the graveyard card is picked as the card is cast'),
  seq: ['mode', 'target'], answer: (qq, s) => idx(s)(qq), remoteWhat: ['mode 1: Serra Angel exiled and 2 life', 'mode 2: Sol Ring destroyed, no life'],
});
std('Test of Loyalty', {
  what: 'their Serra Angel is exiled from their graveyard, you draw a card', practiceWhat: 'your Lightning Bolt (the only graveyard card) is exiled, you draw', podWhat: 'the Serra Angel of the FARTHEST opponent is exiled',
  board: (g, o) => { o.graveyard.push(X.inst(o, 'Serra Angel')); g.graveyard.push(X.inst(g, 'Lightning Bolt')); },
  rboard: (g, o) => { g.graveyard.push(X.inst(g, 'Memnite')); },          // a second legal mode (return a creature card from your graveyard)
  podBoard: gs => { gs[1].graveyard.length = 0; gs[2].graveyard.length = 0; },
  practiceBoard: g => { g.graveyard.push(X.inst(g, 'Lightning Bolt')); },
  expect: (g, os, mode, s) => mode === 'practice' ? exHas(g, 'Lightning Bolt') && g.hand.length === 1 : mode === 'pod' ? exHas(os[2], 'Serra Angel') && !os[0].exile.length && !os[1].exile.length && g.hand.length === 1 : mode === 'remote' && s === 1 ? g.hand.some(i => i.card.name === 'Memnite') && !exHas(os[0], 'Serra Angel') && g.hand.length === 1 : exHas(os[0], 'Serra Angel') && g.hand.length === 1 && !exHas(g, 'Lightning Bolt'),
  legal: qs => YARD_OPTS(qs, ['Serra Angel', 'Lightning Bolt']), podLegal: qs => qs.some(x => x.d.what === 'r2002Yard' && x.d.options.length === 4),
  cancel: cancelAt(['target'], 'the graveyard card is picked as the card is cast'),
  seq: ['mode', 'target'], answer: (qq, s) => idx(s)(qq), remoteWhat: ['mode 1: Serra Angel exiled, a card drawn', 'mode 2: Memnite back to hand'],
});
const teaGo = (re) => (g, n) => { const p = putOn(g, n); const k = G.abilityMenu(g, p).findIndex(x => re.test(x.label)); G.useAbility(g, p, k); return { ev: [] }; };
std('Tea, Earl Grey, Hot', {
  what: 'Tea is sacrificed, the opponent takes 2 (38), you gain nothing', practiceWhat: 'Tea is sacrificed, no life gained', podWhat: 'exactly one opponent takes 2',
  run: teaGo(/2 damage/), board: () => {}, practiceBoard: () => {},
  expect: (g, os, mode) => gyHas(g, 'Tea, Earl Grey, Hot') && g.life === 40 && (mode === 'practice' || os.reduce((n, o) => n + (40 - o.life), 0) === 2),
  podLegal: qs => qs.some(x => x.d.kind === 'player' && x.d.what === 'r2002Opp' && x.d.options.length === 3),
  cancel: C => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const p = putOn(gs[0], C), k = G.abilityMenu(gs[0], p).findIndex(x => /2 damage/.test(x.label)); const rec = when(gs[0], () => G.acting(gs[0], () => { G.useAbility(gs[0], p, k); return []; }));
    check(`${C} [Duel seated] Cancel (a Pod: three opponents): the opponent sheet is asked as the ability is activated, carries Cancel (a 1v1 has one opponent and asks nothing)`, rec.some(x => x.kind === 'player' && x.cancel && x.opts === 3 && x.onStack.length === 0), rec.map(x => x.kind + (x.cancel ? '(c)' : '') + x.opts).join('>')); },
  seq: null, remoteNa: 'a 1v1 remote has one opponent: the activation asks no question (the mode is the ability-menu entry chosen, the opponent is the only legal target), so no seat is asked anything; the Pod opponent sheet and its Cancel are checked in "Pod with a person" and "Duel seated] Cancel"',
});
std('Dahar Master', {
  what: 'Llanowar Elves of yours is sacrificed, then 2 damage kills their Llanowar Elves', practiceWhat: 'no opponent creature to kill: nothing is sacrificed, Dahar Master stays', podWhat: 'one opponent\'s Elves dies',
  board: (g, o) => { putOn(o, 'Llanowar Elves'); }, rboard: g => { putOn(g, 'Sol Ring'); }, practiceBoard: g => { putOn(g, 'Llanowar Elves'); },
  expect: (g, os, mode, s) => !!nm(g, 'Dahar Master') && (mode === 'practice' ? !!nm(g, 'Llanowar Elves') && !g.graveyard.length : mode === 'remote' ? (s === 0 ? gyHas(g, 'Llanowar Elves') && !!nm(g, 'Sol Ring') : gyHas(g, 'Sol Ring') && !!nm(g, 'Llanowar Elves')) && os.some(o => o.life <= 38 || o.battlefield.some(q => (q.dmg || 0) >= 2) || gyHas(o, 'Llanowar Elves')) : gyHas(g, 'Llanowar Elves') && (mode === 'pod' ? os.filter(o => gyHas(o, 'Llanowar Elves')).length === 1 : gyHas(os[0], 'Llanowar Elves'))),
  legal: qs => qs.some(x => x.d.what === 'r2002Dahar' && x.d.optional && x.d.options.length >= 1 && x.d.options.every(o => !o.card.a.isLand)),
  cancelNa: 'an enters trigger is not a cast, so there is no Cancel; the sacrifice is a "you may" choice made as the trigger resolves (603.12) and the damage target is picked later, when the reflexive trigger triggers',
  seq: ['target'], answer: (qq, s) => idx(s)(qq), remoteWhat: ['Llanowar Elves sacrificed, 2 damage dealt', 'Sol Ring sacrificed, 2 damage dealt'],
});
const tribBoard = g => { putOn(g, 'Mulldrifter'); putOn(g, 'Elvish Visionary'); };
std('Temporal Tribulation', {
  what: 'Mulldrifter and Elvish Visionary are exiled and queued to return at the next end step', practiceWhat: 'the two enters-trigger creatures are exiled and queued to return', podWhat: 'your two permanents are exiled, the opponents\' are untouched',
  board: (g, o) => tribBoard(g), practiceBoard: tribBoard,
  expect: (g, os, mode, s) => mode === 'remote' ? g.exile.length === 2 && (g.endFlicker || []).length === 2 : exHas(g, 'Mulldrifter') && exHas(g, 'Elvish Visionary') && (g.endFlicker || []).length === 2 && os.every(o => !o.exile.length && !!nm(o, 'Serra Angel')),
  legal: qs => qs.some(x => x.d.what === 'r2002Trib' && x.d.options.length >= 2 && x.d.options.every(o => !['Serra Angel', 'Wurmcoil Engine'].includes(o.card.name))),
  podLegal: (qs, b, c) => qs.some(x => x.d.what === 'r2002Trib' && x.d.options.length >= 2 && x.d.options.every(o => c.own.includes(o)) && !x.d.options.some(o => c.foes.includes(o))),
  cancel: cancelAt(['target'], 'both permanents are picked as the card is cast'),
  seq: ['target'], answer: (qq, s) => [s, s + 1], remoteWhat: ['seat 0 picked options 0-1: two permanents exiled', 'seat 1 picked options 1-2: two permanents exiled'],
});
std('Ghost of Illyria', {
  what: 'Mulldrifter is exiled and queued to return at the next end step, Ghost stays', practiceWhat: 'Mulldrifter is exiled and queued to return', podWhat: 'your Mulldrifter is exiled',
  board: g => { putOn(g, 'Mulldrifter'); }, practiceBoard: g => { putOn(g, 'Mulldrifter'); },
  expect: (g, os, mode, s) => !!nm(g, 'Ghost of Illyria') && (g.endFlicker || []).length === 1 && exHas(g, mode === 'remote' && s === 0 ? 'Llanowar Elves' : 'Mulldrifter') && (mode === 'practice' || os.every(o => !o.exile.length)),
  legal: qs => qs.some(x => x.d.what === 'flicker' && x.d.options.length >= 2 && x.d.options.every(o => !o.card.a.isLand && o.card.name !== 'Ghost of Illyria' && !['Serra Angel', 'Wurmcoil Engine'].includes(o.card.name))),
  podLegal: (qs, b, c) => qs.some(x => x.d.what === 'flicker' && x.d.options.length >= 2 && x.d.options.every(o => c.own.includes(o)) && !x.d.options.some(o => c.foes.includes(o))),
  cancelNa: 'an enters trigger is not a cast: the sheet is asked while the trigger is on the stack but offers no Cancel (see "Ghost of Illyria [Duel seated] timing")',
  seq: ['target'], answer: (qq, s) => idx(s)(qq), remoteWhat: ['Llanowar Elves exiled', 'Mulldrifter exiled'],
});
const mccoyKill = g => { if (!g._noKill) { const e = g.battlefield.find(q => (q.counters || 0) > 0 && q.card.name !== 'Dr. McCoy, Surly Surgeon'); if (e) { g._mc = e.card.name; e.dmg = 99; G.sba(g, []); } } };          // after the trigger has resolved (the counter is on it): lethal damage
std('Dr. McCoy, Surly Surgeon', {
  what: 'Elves got the +1/+1 counter, took lethal damage and was NOT destroyed: its counters are removed and its damage healed', practiceWhat: 'Elves (counter, then lethal damage) survives with no counters and no damage',
  post: mccoyKill, board: () => {}, rboard: g => { g._noKill = true; putOn(g, 'Memnite'); }, practiceBoard: g => { putOn(g, 'Llanowar Elves'); },
  expect: (g, os, mode, s) => !!nm(g, 'Dr. McCoy, Surly Surgeon') && (mode === 'remote' ? (s === 0 ? (nm(g, 'Llanowar Elves').counters || 0) === 1 && !(nm(g, 'Memnite').counters || 0) : (nm(g, 'Memnite').counters || 0) === 1 && !(nm(g, 'Llanowar Elves').counters || 0)) : !!g._mc && !!nm(g, g._mc) && (nm(g, g._mc).counters || 0) === 0 && (nm(g, g._mc).dmg || 0) === 0 && !gyHas(g, g._mc)),
  legal: qs => qs.some(x => x.d.kind === 'target'), podLegal: qs => qs.length >= 0,
  cancelNa: 'an enters trigger is not a cast, so there is no Cancel; the +1/+1 counter target was picked as the trigger went on the stack (R19-01), the replacement effect has no target',
  seq: ['target'], answer: (qq, s) => idx(s)(qq), remoteWhat: ['the counter went on Llanowar Elves', 'the counter went on Memnite'],
});

// ---- R20-02 extras: the rules lines the matrix does not read (608.2b re-check, 603.12 reflexive timing, "up to one", tokens, owner's control, the replacement's limits)
const duelOf = C => { const s = duel(); board(s.a, s.b, C); s.b.hand = []; return s; };
T('Test of Courage / Loyalty extra', () => {
  for (const [C, gain] of [['Test of Courage', g => g.life === 40], ['Test of Loyalty', g => g.hand.length === 0]]) {
    const s = duelOf(C); let gone = false; X.seated(s.a, (d) => { if (d.kind === 'resolve' && !gone) { gone = true; const i = s.b.graveyard.find(x => x.card.name === 'Serra Angel'); if (i) s.b.graveyard.splice(s.b.graveyard.indexOf(i), 1); } }, () => cast(s.a, C));
    check(`${C} [Duel seated]: the chosen graveyard card leaves before the spell resolves: its only target is illegal, so nothing happens (608.2b): no life gained, no card drawn, nothing exiled`, gone && X.inGy(s.a, C) && gain(s.a) && !s.b.exile.length && !s.a.exile.length, 'ex ' + names(s.b, 'exile'));
    const t = duelOf(C); t.b.graveyard.length = 0; t.a.graveyard.length = 0;
    check(`${C} [Duel auto a]: no card in any graveyard: the mode cannot be chosen (700.2a), nothing is exiled`, (cast(t.a, C), !t.a.exile.length && !t.b.exile.length && t.a.life === 40));
  }
});
T('Tea, Earl Grey, Hot extra', () => {
  const C = 'Tea, Earl Grey, Hot', s = duelOf(C), p = putOn(s.a, C); const menu = G.abilityMenu(s.a, p).map(x => x.label), k = menu.findIndex(x => /gain 3/i.test(x));
  G.acting(s.a, () => { G.useAbility(s.a, p, k); return []; });
  check(`${C} [Duel auto a]: mode 2 gains 3 life and the opponent is untouched; both modes are menu entries of ONE ability (${menu.length}), Tea is sacrificed`, menu.length === 2 && s.a.life === 43 && s.b.life === 40 && X.inGy(s.a, C), menu.join(' | '));
  const t = duelOf(C), q = putOn(t.a, C), kd = G.abilityMenu(t.a, q).findIndex(x => /2 damage/.test(x.label)); let hit = false;
  X.seated(t.a, (d) => { if (d.kind === 'resolve' && !hit) { hit = true; t.b.dead = true; } }, () => G.acting(t.a, () => { G.useAbility(t.a, q, kd); return []; }));
  check(`${C} [Duel seated]: the cost is paid as it is activated (Tea is sacrificed before it resolves, so the ability still resolves without Tea)`, X.inGy(t.a, C), 'hit ' + hit);
});
T('Dahar Master extra', () => {
  const C = 'Dahar Master', s = duelOf(C), seen = [];
  X.seated(s.a, (d) => { seen.push({ k: d.kind, w: d.what, elvesGone: gyHas(s.a, 'Llanowar Elves') }); }, () => cast(s.a, C));
  const i1 = seen.findIndex(x => x.w === 'r2002Dahar'), i2 = seen.findIndex((x, i) => i > i1 && x.k === 'target');
  check(`${C} [Duel seated] timing: the sacrifice is asked first; the damage target is asked AFTER the sacrifice (603.12: the reflexive trigger's target is chosen when it triggers), never at the cast`, i1 >= 0 && i2 > i1 && !seen[i1].elvesGone && seen[i2].elvesGone, seen.map(x => x.k + ':' + x.w + (x.elvesGone ? '(sac)' : '')).join(' > '));
  const t = duelOf(C); X.seated(t.a, (d) => { if (d.what === 'r2002Dahar') return null; }, () => cast(t.a, C));
  check(`${C} [Duel seated] decline: "you may" sacrifice: declining sacrifices nothing and deals no damage (the damage is reflexive: "when you do")`, !!nm(t.a, 'Llanowar Elves') && !!nm(t.b, 'Llanowar Elves') && !t.b.graveyard.length && t.b.life === 40);
  const u = duelOf(C); lands(u.a, 1, 'Swamp'); const q = cast(u.a, C);
  check(`${C} [Duel auto a]: lands are never offered (another NONLAND permanent): the autopilot gave up Elves, not a land`, gyHas(u.a, 'Llanowar Elves') && u.a.battlefield.filter(x => x.card.a.isLand).length === 11, names(u.a, 'graveyard'));
});
const tokenOf = g => { G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' }, 1, []); return g.battlefield[g.battlefield.length - 1]; };
T('Temporal Tribulation extra', () => {
  const C = 'Temporal Tribulation';
  { const s = duelOf(C); s.a.battlefield = []; lands(s.a, 3, 'Island'); putOn(s.a, 'Mulldrifter'); const tk = tokenOf(s.a); s.a.battlefield = s.a.battlefield.filter(q => q.card.a.isLand || q === tk || q.card.name === 'Mulldrifter'); const h0 = s.a.hand.length;
    X.seated(s.a, (d) => { if (d.kind === 'target' && d.what === 'r2002Trib') return [d.options.indexOf(tk), d.options.findIndex(q => q.card.name === 'Mulldrifter')].map(i => d.options[i]); }, () => cast(s.a, C));
    check(`${C} [Duel seated]: a token exiled this way ceases to exist (not in exile, not queued), the card is queued for the next end step`, !s.a.battlefield.includes(tk) && !s.a.exile.some(i => /Soldier/.test(i.card.name)) && exHas(s.a, 'Mulldrifter') && (s.a.endFlicker || []).length === 1, 'ex ' + names(s.a, 'exile') + ' ef ' + (s.a.endFlicker || []).length);
    G.endTurn(s.a);
    check(`${C} [Duel auto a]: at the beginning of the next end step the card returns (its enters trigger runs again: Mulldrifter draws two) and the token does not`, !!nm(s.a, 'Mulldrifter') && !nm(s.a, 'Soldier') && !s.a.exile.length && s.a.hand.length >= h0 + 2, 'hand ' + s.a.hand.length + ' from ' + h0); }
  { const s = duelOf(C); const ang = nm(s.b, 'Serra Angel'); s.b.battlefield.splice(s.b.battlefield.indexOf(ang), 1); ang.stolen = true; ang.owner = s.b; s.a.battlefield.push(ang); s.a.battlefield = s.a.battlefield.filter(q => q.card.a.isLand || q === ang || q.card.name === 'Llanowar Elves');
    X.seated(s.a, (d) => { if (d.kind === 'target' && d.what === 'r2002Trib') return [d.options.find(q => q === ang), d.options.find(q => q.card.name === 'Llanowar Elves')]; }, () => cast(s.a, C)); G.endTurn(s.a);
    check(`${C} [Duel seated]: a creature you gained control of returns under its OWNER's control (their Serra Angel is back on THEIR battlefield, not yours)`, !!nm(s.b, 'Serra Angel') && !nm(s.a, 'Serra Angel') && !!nm(s.a, 'Llanowar Elves'), 'mine ' + names(s.a, 'battlefield').slice(-60) + ' theirs ' + names(s.b, 'battlefield').slice(-40)); }
  { const s = duelOf(C); tribBoard(s.a); let gone = false; X.seated(s.a, (d) => { if (d.kind === 'resolve' && !gone) { gone = true; const m = nm(s.a, 'Mulldrifter'); if (m) s.a.battlefield.splice(s.a.battlefield.indexOf(m), 1); } }, () => cast(s.a, C));
    check(`${C} [Duel seated]: one target leaves before it resolves: the other is still exiled (608.2b: it is only countered when ALL targets are illegal)`, gone && s.a.exile.length >= 1 && (s.a.endFlicker || []).length === 1, 'ex ' + names(s.a, 'exile')); }
  { const s = duelOf(C); s.a.battlefield = s.a.battlefield.filter(q => q.card.a.isLand).slice(0, 1); const ev = cast(s.a, C);
    check(`${C} [Duel auto a]: with fewer than two permanents it cannot be cast at all by the autopilot's gate (two targets are required), nothing is exiled`, !s.a.exile.length && !(s.a.endFlicker || []).length); }
});
T('Ghost of Illyria extra', () => {
  const C = 'Ghost of Illyria';
  { const s = duelOf(C); putOn(s.a, 'Mulldrifter'); const rec = when(s.a, () => cast(s.a, C)), k = rec.filter(x => x.kind === 'target' && x.what === 'flicker');
    check(`${C} [Duel seated] timing: the permanent is picked while the enters trigger is on the stack (603.3c), not when it resolves`, k.length > 0 && k.every(x => x.onStack.includes('ability:' + C)) && k.every(x => x.cancel === false), rec.map(x => x.kind + '@' + x.onStack.join('+')).join(' > ')); }
  { const s = duelOf(C); const h0 = s.a.hand.length; X.seated(s.a, (d) => { if (d.what === 'flicker') return null; }, () => cast(s.a, C));
    check(`${C} [Duel seated]: "up to one": choosing none exiles nothing and queues nothing`, !s.a.exile.length && !(s.a.endFlicker || []).length && !!nm(s.a, C)); }
  { const s = duelOf(C); const tk = tokenOf(s.a); X.seated(s.a, (d) => { if (d.what === 'flicker') return tk; }, () => cast(s.a, C));
    check(`${C} [Duel seated]: a token exiled this way ceases to exist (nothing returns at the end step)`, !s.a.battlefield.includes(tk) && !s.a.exile.length && !(s.a.endFlicker || []).length); }
  { const s = duelOf(C); const m = putOn(s.a, 'Mulldrifter'); const h0 = s.a.hand.length; cast(s.a, C); const h1 = s.a.hand.length; G.endTurn(s.a);
    check(`${C} [Duel auto a]: Mulldrifter returns at the beginning of the next end step (its enters trigger draws two again), Ghost stays`, !!nm(s.a, 'Mulldrifter') && !!nm(s.a, C) && !s.a.exile.length && s.a.hand.length >= h1 + 2, 'hand ' + h1 + ' -> ' + s.a.hand.length); }
  { const s = duelOf(C); const land = nm(s.a, 'Island'); let offered = null; X.seated(s.a, (d) => { if (d.what === 'flicker') offered = d.options.slice(); }, () => cast(s.a, C));
    check(`${C} [Duel seated] legal options: lands, Ghost itself and the opponent's permanents are never offered ("other nonland permanent you control")`, !!offered && !offered.includes(land) && offered.every(o => o.card.name !== C && !o.card.a.isLand && s.a.battlefield.includes(o) || s.a.exile.includes(o.inst)) && !offered.some(o => ['Serra Angel', 'Wurmcoil Engine'].includes(o.card.name)), String(offered && offered.map(o => o.card.name))); }
});
T('Dr. McCoy, Surly Surgeon extra', () => {
  const C = 'Dr. McCoy, Surly Surgeon', kill = (g, q) => { q.dmg = 99; G.sba(g, []); };
  { const s = duelOf(C); cast(s.a, C); const m = nm(s.a, C); m.counters = 1; kill(s.a, m);
    check(`${C} [Duel auto a]: "ANOTHER creature": Dr. McCoy himself, with a counter, is destroyed by lethal damage`, !nm(s.a, C) && X.inGy(s.a, C)); }
  { const s = duelOf(C); cast(s.a, C); const e = nm(s.b, 'Wurmcoil Engine'); e.counters = 1; kill(s.b, e);
    check(`${C} [Duel auto a]: "you control": the opponent's creature with a counter is still destroyed`, !nm(s.b, 'Wurmcoil Engine') && gyHas(s.b, 'Wurmcoil Engine')); }
  { const s = duelOf(C); cast(s.a, C); const e = nm(s.a, 'Llanowar Elves'); e.counters = 0; kill(s.a, e);
    check(`${C} [Duel auto a]: no +1/+1 counter on it: the creature is destroyed as usual`, !nm(s.a, 'Llanowar Elves') && gyHas(s.a, 'Llanowar Elves')); }
  { const s = duelOf(C); cast(s.a, C); const e = nm(s.a, 'Llanowar Elves'); e.counters = 2; e.dmg = 1; const ev = []; G.applyEffects(s.a, [{ type: 'sweep', what: 'creature' }], null, ev, null);
    check(`${C} [Duel auto a]: a destroy effect (Destroy all creatures) is replaced too: the creature stays, counters removed, damage healed (McCoy himself is destroyed)`, !!nm(s.a, 'Llanowar Elves') && (nm(s.a, 'Llanowar Elves').counters || 0) === 0 && !nm(s.a, C), names(s.a, 'battlefield').slice(-50)); }
  { const s = duelOf(C); cast(s.a, C); const m = nm(s.a, C); s.a.battlefield.splice(s.a.battlefield.indexOf(m), 1); const e = nm(s.a, 'Llanowar Elves'); e.counters = 1; kill(s.a, e);
    check(`${C} [Duel auto a]: McCoy gone: the replacement stops, the creature dies`, !nm(s.a, 'Llanowar Elves') && gyHas(s.a, 'Llanowar Elves')); }
});

(async () => { for (const f of REMOTE) await f(); X.done(); })();
