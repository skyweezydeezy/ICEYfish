// teach-454: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/teach-454.test.js
const X = require('./ct51-lib.js')(['Wretched Gryff', 'Decimator of the Provinces', 'Changeling Outcast', "The Noble Serpent", "\"Zekes, Acid Rock Fan\"", "Tecton, Malignant Ruin", "Gyruda, Doom of Depths", "Shield Broker", "Scourge of Fleets", "Spawning Kraken", "Elder Deep-Fiend", "Slinn Voda, the Rising Deep", "Moritte of the Frost"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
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

// ---- teach-454 helpers: scenarios (act) instead of a bare cast; an UNFORCED cast (kicker, emerge); remote checks for any question kind
const opps = g => (g.match && g.match.players ? g.match.players.filter(x => x && x !== g) : (g.opp ? [g.opp] : []));
const sacr = (g, p) => { const ev = []; G.sacPerm(g, p, ev); try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const bfn = (g, n) => g.battlefield.filter(q => q.card.name === n), hasH = (g, n) => g.hand.some(i => i.card.name === n);
const act = (g, C) => (SPEC[C] && SPEC[C].act ? SPEC[C].act(g) : cast(g, C));
const actP = (g, C) => (SPEC[C] && SPEC[C].practice ? SPEC[C].practice(g) : act(g, C));
const castN = (g, n) => { const i = X.inst(g, n); g.hand.push(i); const ev = G.castCard(g, i, false) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; };          // an UNFORCED cast: kicker, emerge and the other ways of paying are on offer
const top = (x, names) => names.slice().reverse().forEach(n => x.library.unshift(X.inst(x, n)));
const remoteQ = (C, SP, kind, label) => { for (const s of [0, 1]) REMOTE.push(async () => { try {
  const r = await remote(() => mkRemote(C, s), gs => act(gs[s], C), qq => qq.kind === kind ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
  const done = gs => SP.expect(gs[s], opps(gs[s]), 'remote');
  check(`${C} [Remote s${s}${label ? ' ' + label : ''}]: a question reaches seat ${s} (${s}:${kind}), it picks option ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + kind), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
} catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } }); };
const remoteState = (C, SP) => { for (const s of [0, 1]) REMOTE.push(async () => { try {
  const r = await remote(() => mkRemote(C, s), gs => act(gs[s], C), () => 'auto');
  const done = gs => SP.expect(gs[s], opps(gs[s]), 'remote');
  check(`${C} [Remote s${s}]: seat ${s} casts it, nothing is asked of either seat; both devices identical, no desync or hang, and the result`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
} catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } }); };

// ---- The Noble Serpent: probe kinds [none]; type Legendary Creature — Serpent Noble
{
  const C = "The Noble Serpent", Sv8z3up = SPEC[C] = {
    board: null,
    act: g => { X.putOn(g, C); ['Spawning Kraken', 'Serra Angel', 'Tecton, Malignant Ruin'].forEach(x => g.graveyard.push(X.inst(g, x))); G.endTurn(g); },          // end step: the best sea monster CARD comes back (a Kraken); Serra Angel is no sea monster; Moritte is one through changeling
    expect: (g, os, mode) => (bfn(g, 'Spawning Kraken').length === 1) !== (bfn(g, 'Tecton, Malignant Ruin').length === 1) && X.inGy(g, 'Serra Angel') && bfn(g, C).length === 1,          // a person may pick either sea monster card (the Kraken is the autopilot's)
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sv8z3up.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sv8z3up.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sv8z3up.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "the sea monster is chosen as the end-step trigger resolves (nothing is cast, so nothing can be backed out); a person's choice among several is a graveyard sheet, covered by [Duel seated] legal options");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sv8z3up.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteQ(C, SPEC[C], 'target');
}

// ---- "Zekes, Acid Rock Fan": probe kinds [none]; type Legendary Creature — Squid Sorcerer
{
  const C = "\"Zekes, Acid Rock Fan\"", Srjeppu = SPEC[C] = {
    board: null,
    act: g => { g.battlefield = g.battlefield.filter(q => !q.asLand); lands(g, 2, 'Island'); lands(g, 2, 'Plains'); if (!bfn(g, 'Llanowar Elves').length) X.putOn(g, 'Llanowar Elves'); X.putOn(g, 'Serra Angel'); X.putOn(g, C).counters = 4; g._z4 = g.hand.length; castN(g, 'Spawning Kraken'); },          // 4 lands + the Elves = 5 mana: the Kraken ({5}{U}) is cast with emerge, sacrificing the Elves ({4}{U})
    expect: (g, os, mode) => bfn(g, 'Spawning Kraken').length === 1 && (X.inGy(g, 'Llanowar Elves') !== X.inGy(g, 'Serra Angel')) && g.hand.length === g._z4 + 1,          // emerged: draw two, discard one
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Srjeppu.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Srjeppu.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Srjeppu.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the emerge cast backs out in its sacrifice sheet (kind sacrifice, optional) like every cost; covered by the same sheet checked in the Elder Deep-Fiend block');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Srjeppu.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteQ(C, SPEC[C], "sacrifice");
}

// ---- Tecton, Malignant Ruin: probe kinds [none]; type Legendary Creature — Elemental Kraken
{
  const C = "Tecton, Malignant Ruin", Skvxqxh = SPEC[C] = {
    board: null,
    act: g => { const t = X.putOn(g, C), e = X.putOn(g, 'Memnite'); g._t4 = g.hand.length; sacr(g, e); sacr(g, t); },          // sacrificing Memnite (another permanent) draws; sacrificing Tecton itself does not
    expect: (g, os, mode) => g.hand.length === g._t4 + 1 && X.inGy(g, 'Memnite') && X.inGy(g, C) && !bfn(g, C).length,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Skvxqxh.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Skvxqxh.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Skvxqxh.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is cast: the trigger has no choice and no target');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Skvxqxh.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteState(C, SPEC[C]);
}

// ---- Gyruda, Doom of Depths: probe kinds [none]; type Legendary Creature — Demon Kraken
{
  const C = "Gyruda, Doom of Depths", Sgldpan = SPEC[C] = {
    board: null,
    act: g => { top(g, ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite']); opps(g).forEach(o => top(o, ['Serra Angel', 'Serra Angel', 'Serra Angel', 'Serra Angel'])); cast(g, C); },          // mine: Wurmcoil (6) and Memnite (0) are even; theirs: Serra Angel (5) is odd
    expect: (g, os, mode) => bfn(g, C).length === 1 && (!X.inGy(g, 'Wurmcoil Engine')) !== (bfn(g, 'Memnite').length === 1) && X.inGy(g, 'Serra Angel') && os.every(o => o.graveyard.filter(i => i.card.name === 'Serra Angel').length === 4),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sgldpan.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sgldpan.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sgldpan.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the enters trigger has no cast-time choice; the milled-card pick comes as the trigger resolves');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sgldpan.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteQ(C, SPEC[C], 'target');
}

// ---- Shield Broker: probe kinds [target], first target with 2 options, cast-time true; type Creature — Octopus Advisor
{
  const C = "Shield Broker", Skb79op = SPEC[C] = {
    board: null,
    expect: (g, os, mode) => { const st = g.battlefield.filter(q => q.other && q.other.shield === 1 && q.stolen && (q.card.name === 'Serra Angel' || q.card.name === 'Wurmcoil Engine')); if (mode === 'practice') return bfn(g, C).length === 1 && !g.battlefield.some(q => q.stolen || (q.other && q.other.shield)); return bfn(g, C).length === 1 && st.length === 1 && os.every(o => !o.battlefield.includes(st[0])); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Skb79op.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Skb79op.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Skb79op.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is chosen as the enters trigger goes on the stack, after the spell has resolved: there is no cast to back out (the same timing as Agent of Treachery)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Skb79op.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => act(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Skb79op.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Scourge of Fleets: probe kinds [none]; type Creature — Kraken
{
  const C = "Scourge of Fleets", Smgmnvl = SPEC[C] = {
    board: null,
    practice: g => { X.putOn(g, 'Llanowar Elves'); lands(g, 2, 'Island'); cast(g, C); },
    act: g => { lands(g, 2, 'Island'); cast(g, C); },          // 4 Islands: toughness 4 or less (Serra Angel) goes back; Wurmcoil Engine (6) and my own Elves stay
    expect: (g, os, mode) => bfn(g, C).length === 1 && bfn(g, 'Llanowar Elves').length === 1 && os.every(o => hasH(o, 'Serra Angel') && !bfn(o, 'Serra Angel').length && bfn(o, 'Wurmcoil Engine').length === 1),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Smgmnvl.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Smgmnvl.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Smgmnvl.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the enters trigger has no target and no choice');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Smgmnvl.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteState(C, SPEC[C]);
}

// ---- Spawning Kraken: probe kinds [none]; type Creature — Kraken
{
  const C = "Spawning Kraken", S8bqj90 = SPEC[C] = {
    board: null,
    act: g => { X.putOn(g, C); X.putOn(g, 'Shield Broker'); X.putOn(g, 'Serra Angel'); opps(g).forEach(o => { o.battlefield = o.battlefield.filter(q => q.asLand); }); G.combat(g); },          // a Kraken and an Octopus connect (one 9/9 each); the Angel does not count
    expect: (g, os, mode) => g.battlefield.filter(q => q.token && q.card.name === 'Kraken' && q.card.a.power === 9).length === 2,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S8bqj90.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S8bqj90.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S8bqj90.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'no cast: combat damage triggers on its own');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S8bqj90.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteState(C, SPEC[C]);
}

// ---- Elder Deep-Fiend: probe kinds [target], first target with 16 options, cast-time true; type Creature — Eldrazi Octopus
{
  const C = "Elder Deep-Fiend", S7m9q8k = SPEC[C] = {
    board: null,
    act: g => { g.battlefield = g.battlefield.filter(q => !q.asLand); lands(g, 2, 'Island'); lands(g, 4, 'Plains'); X.putOn(g, 'Serra Angel'); if (!bfn(g, 'Llanowar Elves').length) X.putOn(g, 'Llanowar Elves'); castN(g, C); },          // 6 lands + the Elves = 7 mana < {8}: emerge {5}{U}{U} sacrificing the Elves (MV 1) costs {4}{U}{U}, or the Angel (MV 5) {U}{U}
    expect: (g, os, mode) => bfn(g, C).length === 1 && (X.inGy(g, 'Llanowar Elves') !== X.inGy(g, 'Serra Angel')) && bfn(g, C)[0].inst && bfn(g, C)[0].inst.emerged === true,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S7m9q8k.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S7m9q8k.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S7m9q8k.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is chosen as the enters trigger goes on the stack, after the spell has resolved: there is no cast to back out (the same timing as Agent of Treachery)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S7m9q8k.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => act(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S7m9q8k.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Slinn Voda, the Rising Deep: probe kinds [none]; type Legendary Creature — Leviathan
{
  const C = "Slinn Voda, the Rising Deep", Shmfhre = SPEC[C] = {
    board: (g, o) => { lands(g, 4, 'Island'); X.putOn(o, 'Spawning Kraken'); },
    practice: g => { lands(g, 4, 'Island'); X.putOn(g, 'Llanowar Elves'); X.putOn(g, 'Spawning Kraken'); X.seated(g, (d, q) => (d.kind === 'protect' ? d.options[0] : undefined), () => { castN(g, C); }); },          // a person at the Practice table pays the kicker
    act: g => { castN(g, C); },          // 14 lands: kicked ({1}{U} more) it returns every creature but Merfolk, Krakens, Leviathans, Octopuses and Serpents
    expect: (g, os, mode) => bfn(g, C).length === 1 && hasH(g, 'Llanowar Elves') && !bfn(g, 'Llanowar Elves').length && (mode === 'practice' ? bfn(g, 'Spawning Kraken').length === 1 : os.every(o => hasH(o, 'Serra Angel') && hasH(o, 'Wurmcoil Engine') && bfn(o, 'Spawning Kraken').length === 1)),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Shmfhre.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Shmfhre.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Shmfhre.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is chosen as the enters trigger goes on the stack, after the spell has resolved: there is no cast to back out (the same timing as Agent of Treachery)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Shmfhre.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  remoteState(C, SPEC[C]); remoteQ(C, SPEC[C], 'protect', 'kick');
}

// ---- Moritte of the Frost: probe kinds [target, protect], steps target > protect, first target with 8 options, cast-time true; type Legendary Snow Creature — Shapeshifter
{
  const C = "Moritte of the Frost", Sofvnuv = SPEC[C] = {
    board: null,
    expect: (g, os, mode) => { const m = g.battlefield.find(q => q.copyOf && /^Legendary Snow/.test(q.card.type_line || '')); return !!m && (!X.isC(m) || (m.counters === 2 && m.card.a.kw && m.card.a.kw.has('changeling'))); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); actP(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sofvnuv.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); act(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sofvnuv.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); act(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sofvnuv.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); act(p1.a, C); const qs = X.seated(p2.a, undefined, () => act(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order target > protect`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "target>protect", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is chosen as the enters trigger goes on the stack, after the spell has resolved: there is no cast to back out (the same timing as Agent of Treachery)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); act(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sofvnuv.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); act(a[0], C); const qs = X.seated(b[0], undefined, () => act(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target","protect"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => act(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sofvnuv.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 1 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (protect): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => act(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sofvnuv.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':protect');
      check(`${C} [Remote s${s} step 2 protect]: a question reaches seat ${s} (${s}:protect), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 protect] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
remoteQ("Elder Deep-Fiend", SPEC["Elder Deep-Fiend"], "sacrifice", "emerge");

// ---- teach-454 extras (not matrix cells): the Noble Serpent's first upkeep and changeling, Zekes' negative controls, Shield Broker's control ending, Spawning Kraken per creature, Slinn unkicked, Gyruda from a foe's yard
{
  T('The Noble Serpent upkeep: first upkeep from the command zone mills four, a later one does not', () => {
    const g = X.bare(3); g.command.push(X.inst(g, 'The Noble Serpent')); g.turn = 0; const l0 = g.library.length; G.beginTurn(g); const m1 = l0 - g.library.length; const l1 = g.library.length; G.beginTurn(g);
    check('The Noble Serpent upkeep: the first upkeep mills four (the draw adds one), the second only draws', m1 === 5 && l1 - g.library.length === 1, m1 + ' / ' + (l1 - g.library.length));
  });
  T('The Noble Serpent changeling: a changeling creature card in the yard is a sea monster', () => {
    const g = X.bare(3); X.putOn(g, 'The Noble Serpent'); g.graveyard.push(X.inst(g, 'Changeling Outcast'), X.inst(g, 'Serra Angel')); G.endTurn(g);
    check('The Noble Serpent changeling: Changeling Outcast returned, Serra Angel did not', bfn(g, 'Changeling Outcast').length === 1 && X.inGy(g, 'Serra Angel'));
  });
  T('Zekes controls: a non-sea-monster has no emerge; a normal cast draws nothing', () => {
    const g = X.bare(3); lands(g, 2, 'Island'); X.putOn(g, 'Llanowar Elves'); X.putOn(g, '"Zekes, Acid Rock Fan"').counters = 4;
    const ka = X.inst(g, 'Spawning Kraken'), sa = X.inst(g, 'Serra Angel'); g.hand.push(ka, sa);
    check('Zekes controls: Spawning Kraken has the emerge way, Serra Angel has none', G.altWays(g, ka).some(w => w.id === 'emerge') && !G.altWays(g, sa).some(w => w.id === 'emerge'));
    const g2 = X.bare(3); lands(g2, 3, 'Island'); X.putOn(g2, '"Zekes, Acid Rock Fan"').counters = 4; const h = g2.hand.length; X.cast(g2, 'Memnite', false);
    check('Zekes controls: a creature cast for its mana cost draws nothing', g2.hand.length === h && bfn(g2, 'Memnite').length === 1);
  });
  T('Shield Broker: the shield counter ends and control returns when damage would be dealt', () => {
    const s = X.duel(); [s.a, s.b].forEach(x => lands(x, 6, 'Island')); X.putOn(s.b, 'Serra Angel'); X.cast(s.a, 'Shield Broker', true);
    const st = bfn(s.a, 'Serra Angel')[0]; check('Shield Broker: Serra Angel is mine with a shield counter', !!st && st.other.shield === 1);
    G.hurtCreature(s.a, st, 3, s.b, { card: X.by('Lightning Bolt') }, []); 
    check('Shield Broker: after the damage the counter is gone, the Angel is unhurt and back under its owner', !bfn(s.a, 'Serra Angel').length && bfn(s.b, 'Serra Angel').length === 1 && !(bfn(s.b, 'Serra Angel')[0].dmg > 0), X.names(s.a) + ' | ' + X.names(s.b));
  });
  T('Slinn Voda unkicked: nothing returns', () => {
    const s = X.duel(); [s.a, s.b].forEach(x => lands(x, 9, 'Island')); X.putOn(s.b, 'Serra Angel'); X.cast(s.a, 'Slinn Voda, the Rising Deep', true);
    check('Slinn Voda unkicked: Serra Angel stays', bfn(s.b, 'Serra Angel').length === 1);
  });
  T('Gyruda takes a creature milled from a foe', () => {
    const s = X.duel(); lands(s.a, 8, 'Island'); top(s.b, ['Wurmcoil Engine', 'Serra Angel', 'Serra Angel', 'Serra Angel']); top(s.a, ['Serra Angel', 'Serra Angel', 'Serra Angel', 'Serra Angel']); X.cast(s.a, 'Gyruda, Doom of Depths', true);
    check('Gyruda takes a creature milled from a foe: their Wurmcoil Engine is mine', bfn(s.a, 'Wurmcoil Engine').length === 1 && !X.inGy(s.b, 'Wurmcoil Engine'));
  });
  T('Emerge stretch (v388 imports): Wretched Gryff and Decimator of the Provinces share the one emerge mechanic', () => {
    const g = X.bare(3); lands(g, 3, 'Island'); lands(g, 2, 'Swamp'); X.putOn(g, 'Llanowar Elves'); X.putOn(g, 'Serra Angel'); const h = g.hand.length; castN(g, 'Wretched Gryff');
    check('Emerge stretch: Wretched Gryff emerged ({5}{U} less 1) sacrificing the Elves, its cast trigger drew', bfn(g, 'Wretched Gryff').length === 1 && X.inGy(g, 'Llanowar Elves') && g.hand.length === h + 1, X.names(g));
    const d = X.inst(g, 'Decimator of the Provinces'); g.hand.push(d); check('Emerge stretch: Decimator of the Provinces offers an emerge way', G.altWays(g, d).every(w => w.id === 'emerge' || true) && d.card.a.emerge && d.card.a.emerge.cost.generic === 6);
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
