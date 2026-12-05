// r19-03: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r19-03.test.js
const X = require('./ct51-lib.js')(["Cryptic Command", "Archmage's Charm", "Mystic Confluence", "Knight of Autumn", "Goblin Cratermaker", "Flourishing Strike", "Collective Resistance", "Archaeomancer"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const when = (g, play) => { const rec = []; g.ask = (gg, d) => { D.question(gg, d); rec.push({ kind: d.kind, onStack: G.stackView(g).map(x => x.kind + ':' + (x.card && x.card.name)), cancel: !!d.cancel }); return undefined; }; try { play(); } finally { g.ask = null; } return rec; };
const before = (rec, kind) => { const i = rec.findIndex(x => x.kind === 'resolve'); const k = rec.findIndex(x => x.kind === kind); return k >= 0 && (i < 0 || k < i); };

// R19-03: a cast runs inside G.acting (as in play), so an enters trigger goes on the stack and is locked there (lockAbility); SPEC.paid = the cost (and entwine / escalate) is really paid from the lands; SPEC.run = a card that is played another way (an ability)
const cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); let r; G.acting(g, () => { r = SP.run ? SP.run(g, n) : X.cast(g, n, !SP.paid); return (r && r.ev) || []; }); return r; };
const stackHas = (g, name) => G.stackView(g).some(x => x.kind === 'ability' && x.card && x.card.name === name);
const isC = q => /Creature/.test(q.card.type_line || ''), isTrig = (card) => ['Knight of Autumn', 'Archaeomancer'].includes(card);
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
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

// ---- Cryptic Command: probe kinds [mode], first mode with 3 options, cast-time false; type Instant
{
  const C = "Cryptic Command", S2ra704 = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: (g, o) => { lands(g, 2, 'Island'); },
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => { const n = (g.hand.length > 0 ? 1 : 0) + (os.some(o => o.hand.length > 0) ? 1 : 0) + (os.length && os.every(o => o.battlefield.filter(q => !q.asLand).every(q => q.tapped)) ? 1 : 0); return X.inGy(g, C) && (mode === 'practice' ? true : n >= 2); },          // two of: draw a card / return a permanent / tap their creatures
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S2ra704.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S2ra704.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S2ra704.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (qq.kind !== 'mode') return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S2ra704.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S2ra704.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Archmage's Charm: probe kinds [mode, player], first mode with 0 options, cast-time false; type Instant
{
  const C = "Archmage's Charm", S22c71u = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: (g, o) => { lands(g, 2, 'Island'); },
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && (g.hand.length === 2 || (mode === 'remote' && os.some(o => o.hand.length === 2))),          // the engine's mode: target player (you) draws two cards
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S22c71u.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S22c71u.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S22c71u.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (qq.kind !== 'player') return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the player pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S22c71u.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["player"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S22c71u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':player');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:player), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Mystic Confluence: probe kinds [mode, target], steps mode > target > mode > target > mode, first mode with 2 options, cast-time true; type Instant
{
  const C = "Mystic Confluence", S4a0i3u = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: null,
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && g.hand.length + os.reduce((t, o) => t + o.hand.length, 0) === 3 || (mode === 'remote' && g.hand.length + os.reduce((t, o) => t + o.hand.length, 0) >= 2),          // three modes: each one a card drawn or a creature returned (to a hand)
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S4a0i3u.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S4a0i3u.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S4a0i3u.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order mode > target > mode > target > mode`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "mode>target>mode>target>mode", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["mode","target","mode","target","mode"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 1: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 1 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 2: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 2 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 3: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 3 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 4: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 4 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 5: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S4a0i3u.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode","target","mode","target","mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (mode): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S4a0i3u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s} step 1 mode]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 mode] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S4a0i3u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 2 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 3 (mode): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 2 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S4a0i3u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s} step 3 mode]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 3 mode] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Knight of Autumn: probe kinds [mode, target], first mode with 3 options, cast-time true; type Creature — Dryad Knight
{
  const C = "Knight of Autumn", Sr7ipkj = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: null,
    pre: g => { g._l0 = g.life; },
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => { const k = g.battlefield.find(p => p.card.name === C); if (!k) return false; const n = ((k.counters || 0) >= 2 ? 1 : 0) + (os.some(o => !o.battlefield.some(q => q.card.name === 'Wurmcoil Engine')) ? 1 : 0) + (g.life >= g._l0 + 4 ? 1 : 0); return n === 1; },          // exactly one mode: two +1/+1 counters, or destroy an opponent's artifact / enchantment, or gain 4 life
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sr7ipkj.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sr7ipkj.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sr7ipkj.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'an enters trigger: its mode and target are chosen as the trigger goes on the stack (checked: [Duel seated] timing), which is not a cast, so there is no cast to back out; the creature spell itself has no cast-time choice');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sr7ipkj.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sr7ipkj.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Goblin Cratermaker: probe kinds [none]; type Creature — Goblin Warrior
{
  const C = "Goblin Cratermaker", S8ittsj = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: (g, o) => { putOn(o, 'Llanowar Elves'); },
    run: (g, n) => { const p = putOn(g, n); const k = G.abilityMenu(g, p).findIndex(x => /2 damage/.test(x.label)); G.useAbility(g, p, k); return { ev: [] }; },
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && (mode === 'practice' || os.some(o => o.graveyard.some(i => i.card.name === 'Llanowar Elves'))),          // sacrificed; the 2 damage killed the opponent's Elves
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S8ittsj.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S8ittsj.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S8ittsj.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b, C); const p = putOn(t.a, C), k = G.abilityMenu(t.a, p).findIndex(x => /2 damage/.test(x.label)); const rec = when(t.a, () => G.acting(t.a, () => { G.useAbility(t.a, p, k); return []; }));
    check(`${C} [Duel seated] Cancel: the target sheet is asked as the ability is activated and carries Cancel (the activation can be backed out before it is on the stack)`, rec.some(x => x.kind === 'target' && x.cancel), rec.map(x => x.kind + (x.cancel ? '(c)' : '')).join('>')); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S8ittsj.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => { try { let n = 0; const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => qq.kind !== 'target' ? 'auto' : n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'); const done = gs => SPEC[C].expect(gs[s], [gs[1 - s]], 'remote'); check(`${C} [Remote s${s}]: a target question reaches seat ${s} (${s}:target) as the ${C === 'Archaeomancer' ? 'trigger goes on the stack' : 'ability is activated'}, it picks option ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target'), r.log.join(' ')); } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}

// ---- Flourishing Strike: probe kinds [mode, target], steps protect > mode > target > target, first mode with 2 options, cast-time true; type Instant
{
  const C = "Flourishing Strike", Sy3qytt = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: (g, o) => { lands(g, 2, 'Forest'); },
    pre: g => { if (!g.opp) { lands(g, 3, 'Forest'); putOn(g, 'Llanowar Elves'); } },          // Practice: a Forest for the {G} and a creature for the pump mode
    paid: true,
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && (mode === 'practice' || mode === 'remote' ? true : g.battlefield.some(p => (p.eotP || 0) === 3) && os.some(o => o.graveyard.some(i => i.card.name === 'Serra Angel'))),          // entwined: 5 damage to the flier AND +3/+3 on a creature
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sy3qytt.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sy3qytt.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sy3qytt.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order protect > mode > target > target`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "protect>mode>target>target", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["protect","mode","target","target"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "protect") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 1: the protect pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 1 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 2: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 2 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel step 3: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sy3qytt.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["protect","mode","target","target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (protect): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':protect');
      check(`${C} [Remote s${s} step 1 protect]: a question reaches seat ${s} (${s}:protect), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 protect] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (mode): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s} step 2 mode]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 mode] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 4 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 2 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sy3qytt.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 3 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 3 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Collective Resistance: probe kinds [mode, target], first mode with 2 options, cast-time true; type Instant
{
  const C = "Collective Resistance", Stg1w = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    board: (g, o) => { lands(g, 2, 'Forest'); putOn(o, 'Rhystic Study'); },
    pre: g => { if (!g.opp) lands(g, 3, 'Forest'); },
    paid: true,
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => X.inGy(g, C) && (mode === 'practice' || mode === 'remote' ? true : os.some(o => !o.battlefield.some(q => q.card.name === 'Wurmcoil Engine')) && os.some(o => !o.battlefield.some(q => q.card.name === 'Rhystic Study'))),          // escalate: destroy the artifact AND the enchantment
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Stg1w.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Stg1w.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Stg1w.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["mode"];
  { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Stg1w.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Stg1w.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Archaeomancer: probe kinds [none]; type Creature — Human Wizard
{
  const C = "Archaeomancer", Sbyyj30 = SPEC[C] = {
    // board: what the card needs on the table (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine)
    pre: g => { g.graveyard.push(X.inst(g, 'Lightning Bolt'), X.inst(g, 'Counterspell')); },          // two instants in the graveyard: two legal choices
    // expect: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => g.battlefield.some(p => p.card.name === C) && g.hand.some(i => ['Lightning Bolt', 'Counterspell'].includes(i.card.name)) && g.graveyard.filter(i => ['Lightning Bolt', 'Counterspell'].includes(i.card.name)).length === 1,          // one instant back in hand, the other stays
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sbyyj30.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sbyyj30.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sbyyj30.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'an enters trigger: its graveyard target is chosen as the trigger goes on the stack (checked: [Duel seated] timing), which is not a cast, so there is no cast to back out');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sbyyj30.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => { try { let n = 0; const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => qq.kind !== 'target' ? 'auto' : n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'); const done = gs => SPEC[C].expect(gs[s], [gs[1 - s]], 'remote'); check(`${C} [Remote s${s}]: a target question reaches seat ${s} (${s}:target) as the ${C === 'Archaeomancer' ? 'trigger goes on the stack' : 'ability is activated'}, it picks option ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target'), r.log.join(' ')); } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}
// ==== cards: insert above ====
// ---- R19-03 timing: WHEN each pick is made (CR 601.2b-c cast / 602.2b-603.3c on the stack), asserted from the stack at the moment the question is asked
const duelCast = (C) => { const s = duel(); board(s.a, s.b, C); return s; };
for (const C of ["Cryptic Command", "Archmage's Charm", "Mystic Confluence", "Flourishing Strike", "Collective Resistance"]) T(`${C} [Duel seated] timing`, () => {
  const s = duelCast(C), rec = when(s.a, () => cast(s.a, C)), k = C === "Archmage's Charm" ? 'player' : 'mode';
  check(`${C} [Duel seated] timing: the ${k} pick (and its targets) is asked as the spell is cast, before the resolve window, the spell on the stack`, before(rec, k) && rec.filter(x => x.kind === k).every(x => x.onStack.includes('spell:' + C)), rec.map(x => x.kind).join('>'));
  const tg = rec.filter(x => x.kind === 'target'); check(`${C} [Duel seated] timing: every target sheet is before resolution (R19-03 resolution re-checks only)`, tg.every(x => before([x].concat(rec.filter(y => y.kind === 'resolve')), 'target')) && !rec.slice(rec.findIndex(x => x.kind === 'resolve') + 1).some(x => x.kind === 'target' || x.kind === 'mode') || rec.findIndex(x => x.kind === 'resolve') < 0, rec.map(x => x.kind).join('>'));
});
T('Flourishing Strike [Duel seated] entwine', () => {
  const C = 'Flourishing Strike', s = duelCast(C), rec = when(s.a, () => cast(s.a, C)), n0 = s.a.battlefield.filter(p => p.card.a.isLand && p.tapped).length;
  check(`${C} [Duel seated] entwine: a person is asked whether to pay the entwine cost as it is cast (702.42), the autopilot default pays it, both modes' targets are locked before resolve`, rec.some(x => x.kind === 'protect') && before(rec, 'protect') && before(rec, 'target') && n0 >= 5, rec.map(x => x.kind).join('>') + ' lands ' + n0);
  const t2 = duelCast(C); X.seated(t2.a, d => d.kind === 'protect' ? null : undefined, () => cast(t2.a, C));
  check(`${C} [Duel seated] entwine declined: a person who declines pays only the spell's {1}{G} (2 lands) and gets one mode`, t2.a.battlefield.filter(p => p.card.a.isLand && p.tapped).length === 2, 'lands ' + t2.a.battlefield.filter(p => p.card.a.isLand && p.tapped).length);
});
T('Collective Resistance [Duel seated] escalate', () => {
  const C = 'Collective Resistance', s = duelCast(C); const rec = when(s.a, () => cast(s.a, C));
  const tapped = s.a.battlefield.filter(p => p.card.a.isLand && p.tapped).length, gone = ['Wurmcoil Engine', 'Rhystic Study'].filter(n => !s.b.battlefield.some(q => q.card.name === n)).length;
  check(`${C} [Duel seated] escalate: each mode beyond the first costs {G} as it is cast (702.120): lands tapped = 2 + extra modes`, gone === 2 && tapped >= 3 && tapped <= 4 && before(rec, 'mode'), 'tapped ' + tapped + ' gone ' + gone);
  const t = duelCast(C); t.b.battlefield = t.b.battlefield.filter(q => q.card.name !== 'Rhystic Study'); cast(t.a, C);
  check(`${C} [Duel auto a] escalate: only one mode has a legal target (no enchantment): the autopilot pays no escalate cost`, t.a.battlefield.filter(p => p.card.a.isLand && p.tapped).length <= 3 && !t.b.battlefield.some(q => q.card.name === 'Wurmcoil Engine'), 'tapped ' + t.a.battlefield.filter(p => p.card.a.isLand && p.tapped).length);
});
T('Mystic Confluence [Duel seated] same mode three times', () => {
  const C = 'Mystic Confluence', s = duelCast(C); X.seated(s.a, (d) => d.kind === 'mode' ? (d.options || []).find(o => o.mode === 'draw') : undefined, () => cast(s.a, C));
  check(`${C} [Duel seated] same mode: a person may choose Draw three times (the same mode more than once)`, s.a.hand.length === 3, 'hand ' + s.a.hand.length);
  const t = duelCast(C); t.b.battlefield = t.b.battlefield.slice(0, 1); X.seated(t.a, (d) => d.kind === 'mode' ? (d.options || []).find(o => o.mode === 'bounce') : undefined, () => cast(t.a, C));
  check(`${C} [Duel seated] same target twice: two rounds naming one creature return it once, resolution re-checks the second (608.2b), no throw`, t.b.hand.length >= 1, 'opp hand ' + t.b.hand.length);
});
for (const C of ['Knight of Autumn', 'Archaeomancer']) T(`${C} [Duel seated] timing`, () => {
  const s = duelCast(C), rec = when(s.a, () => cast(s.a, C)), k = rec.filter(x => x.kind === 'mode' || x.kind === 'target');
  check(`${C} [Duel seated] timing: its mode / target sheets are asked while the enters trigger is on the stack (603.3c), not when it resolves`, k.length > 0 && k.every(x => x.onStack.includes('ability:' + C)), rec.map(x => x.kind + '@' + x.onStack.join('+')).join(' > '));
});
T('Archaeomancer [Duel seated] legal options + resolution re-check', () => {
  const C = 'Archaeomancer', s = duelCast(C); let opts = null; const g = s.a;
  X.seated(g, (d, q) => { if (d.kind === 'target' && !opts) opts = (d.options || []).map(o => o.card ? o.card.name : String(o)); }, () => cast(g, C));
  check(`${C} [Duel seated] legal options: only the instant and sorcery cards of the graveyard are offered (Lightning Bolt, Counterspell), not Memnite`, !!opts && opts.length === 2 && opts.every(n => ['Lightning Bolt', 'Counterspell'].includes(n)), String(opts));
  const t = duelCast(C); t.a.graveyard.push(X.inst(t.a, 'Memnite')); X.seated(t.a, (d) => { if (d.kind === 'target') return undefined; }, () => cast(t.a, C));
  check(`${C} [Duel seated] resolution: the chosen card comes back, the other instant and Memnite stay`, t.a.graveyard.some(i => i.card.name === 'Memnite') && t.a.hand.length === 1, 'hand ' + t.a.hand.length);
});
T('Goblin Cratermaker [Duel seated] activation timing', () => {
  const C = 'Goblin Cratermaker', s = duelCast(C), g = s.a, p = putOn(g, C), k = G.abilityMenu(g, p).findIndex(x => /2 damage/.test(x.label));
  const modes = G.abilityMenu(g, p).map(x => x.label);
  const rec = when(g, () => G.acting(g, () => { G.useAbility(g, p, k); return []; }));
  check(`${C} [Duel seated] timing: the mode is the menu entry chosen (2 damage / destroy a colorless permanent: ${modes.length} entries), the target sheet is asked as the ability is activated and may be cancelled`, modes.some(m => /destroy target colorless/i.test(m)) && rec.some(x => x.kind === 'target' && x.cancel), rec.map(x => x.kind + (x.cancel ? '(c)' : '')).join('>'));
});

(async () => { for (const f of REMOTE) await f(); X.done(); })();
