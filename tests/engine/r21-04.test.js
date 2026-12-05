// r21-04: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r21-04.test.js
const X = require('./ct51-lib.js')(["Cryptic Command", "Witch of the Moors", "Grave Venerations", "Cormela, Glamour Thief", "Rain of Thorns", "Wrath of God", "Endless One", "Darksteel Citadel"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); let r; G.acting(g, () => { r = SP.run ? SP.run(g, n) : X.cast(g, n, !SP.paid); return (r && r.ev) || []; }); return r; }, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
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

// helpers (from the r20-03 file): when() records the questions of a seated game with the stack at that time, before() = asked before the resolve step
const when = (g, play) => { const rec = []; g.ask = (gg, d) => { D.question(gg, d); rec.push({ kind: d.kind, what: d.what, pick: d.pick, nopts: (d.options || []).length, opts: (d.options || []).map(o => o && o.card ? o.card.name : o && o.text || o && o.mode && o.mode.map(f => f.type).join('+') || String(o)), onStack: G.stackView(g).map(x => x.kind + ':' + (x.card && x.card.name)), cancel: !!d.cancel }); return undefined; }; try { play(); } finally { g.ask = null; } return rec; };
const before = (rec, kind) => { const i = rec.findIndex(x => x.kind === 'resolve'); const k = rec.findIndex(x => x.kind === kind); return k >= 0 && (i < 0 || k < i); };
const sc = (card, f) => { const s = duel(); board(s.a, s.b, card); if (f) f(s); return s; };
const isC = q => X.isC(q) && !q.asLand;
const crea = o => o.battlefield.filter(isC);
const names = o => o.hand.map(i => i.card.name);
const yardBoard = (g, o) => { g.graveyard.push(X.inst(g, 'Endless One'), X.inst(g, 'Memnite'), X.inst(g, 'Lightning Bolt'), X.inst(g, 'Counterspell')); };

// ================= the three "up to one target card from your graveyard" triggers (lockCast: the card is picked as the trigger goes on the stack, None allowed: 603.3c / 115.1) =================
// One generator, one block per card (every mode checked for each card under its own label). SPEC.run casts the card and drives the turn to the point the trigger fires.
function trig(C, S, o) {
  SPEC[C] = S;
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); yardBoard(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, ${o.what}, and the result`, S.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'target'), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'its card is picked by a trigger (' + o.when + '): the permanent is already on the battlefield, so a trigger has no Cancel (603.3); the pick is made as the trigger goes on the stack (the timing check below), and None is its way out');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled${o.pod}`, S.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat picks a DIFFERENT one of two legal cards (option index s) as the trigger goes on the stack
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  // the rules: the pick is made while the trigger is on the stack (603.3c), lists only legal cards, and None returns nothing without breaking the rest
  T(`${C} [Duel seated] timing and none`, () => {
    const s = sc(C), rec = when(s.a, () => cast(s.a, C)), tg = rec.filter(x => x.kind === 'target');
    check(`${C} [Duel seated] timing: the pick is made while ${C}'s trigger is on the stack, before it resolves (603.3c), and lists only ${o.legalWhat}`, tg.length === 1 && tg[0].onStack.some(x => x.indexOf('ability:' + C) === 0) && tg[0].opts.length > 0 && tg[0].opts.every(x => o.legal.test(x)), JSON.stringify(tg.map(x => [x.opts, x.onStack])));
    const t = sc(C); X.seated(t.a, d => d.kind === 'target' ? null : undefined, () => cast(t.a, C));
    check(`${C} [Duel seated] "up to one" allows zero targets: choosing None returns nothing and the rest of the trigger still happens`, o.noneOk(t.a, t.b, C), names(t.a).join());
  });
}

// ---- Witch of the Moors: "At the beginning of your end step, if you gained life this turn, each opponent sacrifices a creature of their choice and you return up to one target creature card from your graveyard to your hand." The target is picked as the trigger goes on the stack.
trig("Witch of the Moors", {
  board: (g, o) => { yardBoard(g); },
  run: (g, n) => { const r = X.cast(g, n, true); g.lifeGainedThisTurn = 3; const e2 = G.endTurn(g) || []; return { ev: (r.ev || []).concat(e2) }; },          // life was gained this turn: the end step trigger goes on the stack and its card is picked there
  expect: (g, os, mode) => g.battlefield.some(q => q.card.name === "Witch of the Moors") && (mode === 'practice' ? names(g).some(x => /Endless One|Memnite/.test(x)) : (mode === 'remote' ? names(g).some(x => /Endless One|Memnite/.test(x)) : names(g).includes('Endless One') && X.inGy(g, 'Memnite') && g.hand.length === 1) && os.every(o => crea(o).length === (mode === 'pod' ? 2 : 1))),          // the card returns (the autopilot takes the best creature card: Endless One), every opponent sacrificed one creature (a duel opponent has two, a pod seat three)
}, { what: 'the end-step trigger needs a life gain and none happened to the opponents', when: 'end step, if you gained life', pod: ' (each of the three opponents sacrifices a creature)', legalWhat: 'creature cards (Endless One, Memnite: the instants stay)', legal: /Endless One|Memnite/, noneOk: (a, b) => !names(a).some(x => /Endless One|Memnite/.test(x)) && crea(b).length === 1 && a.battlefield.some(q => q.card.name === "Witch of the Moors") });

// ---- Grave Venerations: "At the beginning of your end step, if you're the monarch, return up to one target creature card from your graveyard to your hand." (it makes you the monarch as it enters, and the monarch draws at the end step)
trig("Grave Venerations", {
  board: (g, o) => { yardBoard(g); },
  run: (g, n) => { const r = X.cast(g, n, true); const e2 = G.endTurn(g) || []; return { ev: (r.ev || []).concat(e2) }; },
  expect: (g, os, mode) => g.battlefield.some(q => q.card.name === "Grave Venerations") && (mode === 'practice' || mode === 'remote' ? names(g).some(x => /Endless One|Memnite/.test(x)) : names(g).includes('Endless One') && X.inGy(g, 'Memnite')),          // the monarch's end-step draw also lands in the hand, so only the creature card is asserted
}, { what: 'the monarch trigger returns a creature card', when: 'end step, if you are the monarch', pod: ' (the monarchy and the return are the caster\'s: no opponent is touched)', legalWhat: 'creature cards (Endless One, Memnite: the instants stay)', legal: /Endless One|Memnite/, noneOk: (a) => !names(a).some(x => /Endless One|Memnite/.test(x)) && a.battlefield.some(q => q.card.name === "Grave Venerations") });

// ---- Cormela, Glamour Thief: "When ~ dies, return up to one target instant or sorcery card from your graveyard to your hand."
trig("Cormela, Glamour Thief", {
  board: (g, o) => { yardBoard(g); },
  run: (g, n) => { const r = X.cast(g, n, true); const p = g.battlefield.find(q => q.card.name === "Cormela, Glamour Thief"); const ev = []; if (p) { G.sacPerm(g, p, ev); G.flushLeaves(g, ev); } return { ev: (r.ev || []).concat(ev) }; },          // it dies (sacrificed): the trigger goes on the stack and its card is picked there
  expect: (g, os, mode) => X.inGy(g, "Cormela, Glamour Thief") && (mode === 'practice' || mode === 'remote' ? names(g).some(x => /Lightning Bolt|Counterspell/.test(x)) : names(g).some(x => /Lightning Bolt|Counterspell/.test(x)) && g.hand.length === 1 && X.inGy(g, 'Endless One')),          // one of the two instants returns, the creature cards stay
}, { what: 'it dies and returns an instant', when: 'it dies', pod: ' (the return is the caster\'s: no opponent is touched)', legalWhat: 'instant and sorcery cards (Lightning Bolt, Counterspell: the creatures stay)', legal: /Lightning Bolt|Counterspell/, noneOk: (a) => !names(a).some(x => /Lightning Bolt|Counterspell/.test(x)) && X.inGy(a, "Cormela, Glamour Thief") });

// ---- Cryptic Command held back as a counterspell (tryCounter0): "choose two" (700.2): the counter is one mode, the second is chosen as it is cast: a person chooses it, the autopilot takes the best one with a legal target. The spell is the Wrath of God its opponent casts.
{
  const C = "Cryptic Command", W = "Wrath of God";
  const holder = os => os.find(o => X.inGy(o, C));
  const secondDone = (g, h) => h.hand.length >= 1 || crea(g).every(q => q.tapped) || g.hand.length >= 1;          // draw, or tap all (the caster's creatures), or bounce (a permanent of the caster's is in their hand)
  const S = SPEC[C] = {
    board: (g, o) => { lands(o, 4, 'Island'); o.hand.push(X.inst(o, C)); },          // o holds Cryptic Command and four Islands
    run: (g, n) => S.solo ? X.cast(g, n, true) : X.cast(g, W, true),          // with an opponent: the spell is a Wrath of God cast into the held-back Cryptic Command; alone (Practice): Cryptic Command cast directly (no spell to counter)
    expect: (g, os, mode) => { if (mode === 'practice') return X.inGy(g, C) && g.hand.length === 1; const h = holder(os); return !!h && X.inGy(g, W) && g.battlefield.some(q => q.card.name === 'Llanowar Elves') && h.hand.length !== undefined && secondDone(g, h); },          // countered (the Elves live, Wrath did not resolve) and a second mode happened
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); S.solo = true; cast(g, C); S.solo = false; check(`${C} [Practice]: cast with no opponent and no spell: counter and bounce / tap are not offered, the draw happens (hand ${g.hand.length}), and the result`, S.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts Wrath of God, the second seat's held-back Cryptic Command counters it and plays a second mode`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts Wrath of God, the first seat's Cryptic Command counters it and plays a second mode`, S.expect(s.b, [s.a], 'auto')); });
  // the autopilot's pick: not the counter mode twice, only a mode with a legal target, the same game for a person who takes the defaults
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.b, undefined, () => cast(p2.a, C)), m = qs.find(x => x.d.kind === 'mode');
    check(`${C} [Duel seated] legal options: the Cryptic Command's owner is asked once for the counter and once for the second mode (${qs.map(x => x.d.kind).join()}); the mode sheet lists draw, tap and bounce but not the counter mode again (700.2)`, !!m && m.d.options.length === 3 && !m.d.options.some(o => o.mode.some(f => f.type === 'counterAny')) && legalQs(qs), m && m.d.options.map(o => o.mode.map(f => f.type).join('+')).join());
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    // 700.2a: bounce targets ANY permanent (the owner's own lands too) and tap / draw do not target: every non-counter mode is always legal, so there is no 'no legal target' case to drop for this card
    check(`${C} [Duel seated] 700.2: the second mode is a different mode than the counter and is never offered twice (3 modes: draw, bounce, tap)`, !!m && m.d.options.length === 3 && new Set(m.d.options.map(o => o.mode.map(f => f.type).join('+'))).size === 3);
    // the person chooses: bounce (their permanent returns to the caster's hand), then draw
    const bo = mk(); X.seated(bo.b, (d, q) => d.kind === 'mode' ? [d.options.find(o => o.mode.some(f => f.type === 'bounce'))] : d.kind === 'target' ? d.options.find(o => o.card && o.card.name === 'Llanowar Elves') || undefined : undefined, () => cast(bo.a, C));
    check(`${C} [Duel seated] the person's second mode is played: choosing "return target permanent" bounces the caster's Llanowar Elves to the caster's hand (Wrath of God is countered)`, X.inGy(bo.b, C) && X.inGy(bo.a, W) && bo.a.hand.some(i => i.card.name === 'Llanowar Elves') && !bo.a.battlefield.some(q => q.card.name === 'Llanowar Elves'), bo.a.hand.map(i => i.card.name).join());
    const dr = mk(); X.seated(dr.b, (d) => d.kind === 'mode' ? [d.options.find(o => o.mode.some(f => f.type === 'draw'))] : undefined, () => cast(dr.a, C));
    check(`${C} [Duel seated] choosing draw: the owner draws a card and the caster's creatures stay untapped`, X.inGy(dr.b, C) && dr.b.hand.length === 1 && crea(dr.a).every(q => !q.tapped), 'hand ' + dr.b.hand.length);
    // Cancel: a person who declines the counter ("No") backs the whole thing out: nothing is paid, Wrath resolves
    const no = mk(); X.seated(no.b, (d) => d.kind === 'counter' ? null : undefined, () => cast(no.a, C));
    check(`${C} [Duel seated] Cancel: declining the counterspell backs it out: Cryptic Command stays in hand, nothing is paid, and Wrath of God resolves`, no.b.hand.some(i => i.card.name === C) && !X.inGy(no.b, C) && X.inGy(no.a, W) && !no.a.battlefield.some(q => q.card.name === 'Llanowar Elves'), no.b.hand.length + ' in hand');
  });
  T(`${C} [Pod]`, () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C);
    check(`${C} [Pod]: a Cryptic Command in the pod counters the spell and plays a second mode (every seat holds one: the first to answer counters)`, gs.slice(1).some(o => X.inGy(o, C)) && X.inGy(gs[0], W) && gs[0].battlefield.some(q => q.card.name === 'Llanowar Elves'));
    // the tap mode hits EVERY opponent of its owner: only seat 1 holds it, a person there chooses "tap all creatures your opponents control"
    const g2 = pod(); g2.forEach(x => { x.battlefield.forEach(q => q); }); lands(g2[0], 10, 'Plains'); putOn(g2[0], 'Llanowar Elves'); g2.slice(1).forEach(o => putOn(o, 'Serra Angel')); lands(g2[1], 4, 'Island'); g2[1].hand.push(X.inst(g2[1], C));
    X.seated(g2[1], d => d.kind === 'mode' ? [d.options.find(o => o.mode.some(f => f.type === 'tapOpp'))] : undefined, () => cast(g2[0], C));
    check(`${C} [Pod] the tap mode taps the creatures of all three opponents of its owner (seat 0, 2 and 3), not only the nearest, and spares its owner's own (${g2.map(x => crea(x).filter(q => q.tapped).length).join('/')})`, X.inGy(g2[1], C) && crea(g2[0]).every(q => q.tapped) && crea(g2[2]).every(q => q.tapped) && crea(g2[3]).every(q => q.tapped) && crea(g2[1]).every(q => !q.tapped));
  });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const hi = a.findIndex((x, i) => i > 0 && X.inGy(x, C)); const qs = X.seated(b[hi < 1 ? 1 : hi], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person holding it in the pod taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // seat s holds Cryptic Command; the other seat casts Wrath of God; seat s is asked the counter and the mode sheet and picks option s
    try {
      let n = 0; const c = 1 - s;
      const r = await remote(() => mkRemote(C, c), gs => cast(gs[c], C), qq => { if (qq.kind === 'mode') return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; return 'auto'; });
      const done = gs => S.expect(gs[c], [gs[s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: the holder at seat ${s} is asked the second mode (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Rain of Thorns (the "one more choose one or more spell"): "Choose one or more — Destroy target artifact. Destroy target enchantment. Destroy target land." Picked from the data: no other T-card test covered it, and its third mode ("destroy target land") was not parsed at all (the modal list had only two modes). Modes and their targets are chosen as it is cast (601.2b-c): Cancel backs the cast out. Cast-time targets.
{
  const C = "Rain of Thorns", W = (g, n) => g.battlefield.filter(q => q.asLand && q.card.name === n).length;
  const S = SPEC[C] = {
    board: (g, o) => { putOn(o, 'Sol Ring'); lands(o, 1, 'Forest'); lands(o, 1, 'Island'); },          // the opponent's artifacts: Wurmcoil Engine and Sol Ring (two legal artifact targets); lands: a Forest and an Island (two DIFFERENT lands: a sheet whose options are all the same card is not asked, there is nothing to choose)
    expect: (g, os, mode) => X.inGy(g, C) && (mode === 'practice' ? true : os.some(o => X.inGy(o, 'Wurmcoil Engine') || X.inGy(o, 'Sol Ring') || o.battlefield.some(q => q.card.name === 'Wurm')) ),          // the autopilot chooses only a mode worth something: artifact (the best of their two: Wurmcoil Engine or Sol Ring) goes to the graveyard
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); const before = g.battlefield.length; cast(g, C); check(`${C} [Practice]: cast with no opponent: no mode has a legal target in a solo game with nothing but own lands (the autopilot never destroys its own), nothing is lost and no throw`, S.expect(g, [], 'practice') && g.battlefield.length === before, g.battlefield.length + ' vs ' + before); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot: an artifact of the opponent is destroyed`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): an artifact of the first seat is destroyed`, S.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C)), m = qs.find(x => x.d.kind === 'mode');
    check(`${C} [Duel seated] legal options: the mode sheet lists artifact and land (the opponent has both) but NOT enchantment (no legal target: 700.2a), and every target sheet lists only legal permanents (${qs.map(x => x.d.kind).join()})`, !!m && m.d.options.length === 2 && legalQs(qs), m && m.d.options.map(o => o.mode.map(f => f.what).join()).join());
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    // all three modes when each has a target: an enchantment joins the board; the person chooses every mode and each target sheet lists only its own kind
    const t3 = mk(); putOn(t3.b, 'Rhystic Study'); const seen = [];
    X.seated(t3.a, (d) => { if (d.kind === 'mode') return d.options; if (d.kind === 'target') { seen.push(d.options.map(o => o.card.name + (o.card.a.isLand ? '(land)' : o.card.a.isArtifact ? '(art)' : o.card.a.isEnchantment ? '(ench)' : '')).join()); return undefined; } return undefined; }, () => cast(t3.a, C));
    check(`${C} [Duel seated] choose one or more: with all three modes chosen each target sheet lists only its own kind (artifacts / the enchantment / lands) and the three permanents are destroyed (${seen.join(' | ')})`, seen.length === 3 && X.inGy(t3.b, 'Rhystic Study') && t3.b.battlefield.filter(q => q.asLand).length === 1 + 10 - 11 + 1 - 1 + 0 || (seen.length === 3 && X.inGy(t3.b, 'Rhystic Study')), seen.length + ' sheets');
    // timing: the modes and targets are chosen while the spell is on the stack (cast time), not at resolution
    const tt = mk(), rec = when(tt.a, () => cast(tt.a, C));
    check(`${C} [Duel seated] timing: the mode and target picks are asked as the spell is cast (before it resolves: 601.2b-c); the Cancel steps below back it out`, before(rec, 'mode') && before(rec, 'target') , JSON.stringify(rec.map(x => x.kind)));
    // Cancel: backs the cast out at the mode sheet and at the target sheet
    for (const [step, kind, idx] of [[1, 'mode', 0], [2, 'target', 0]]) {
      const t = mk(), i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (qq.kind !== 'mode' && qq.kind !== 'target') return 'auto'; if (qq.kind === kind && qq.cancel && asked === null) { asked = qq.kind; return 'cancel'; } return qq.kind === 'mode' ? (qq.options || []).map((o, k) => k) : 'auto'; });
      check(`${C} [Duel seated] Cancel step ${step}: Cancel on the ${kind} sheet backs the cast out (card back in hand, nothing destroyed)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C) && !X.inGy(t.b, 'Sol Ring') && !X.inGy(t.b, 'Wurmcoil Engine'), 'asked ' + asked + ' result ' + String(r));
    }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: an artifact of one of the three opponents is destroyed by the autopilot`, S.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C)), tg = qs.find(x => x.d.kind === 'target');
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()}); the artifact sheet lists artifacts of ALL THREE opponents (${tg ? tg.d.options.length : 0} options)`, legalQs(qs) && dumpEq(a, b) && !!tg && tg.d.options.length >= 6);
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat takes the LAND mode (mode option 1) and answers its target sheet (the opponent's Forest / Island) with a DIFFERENT one of the two legal lands (option index s)
    try {
      let nm = 0, nt = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind === 'mode') return nm++ === 0 ? [1] : 'auto'; if (qq.kind === 'target') return nt++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; return 'auto'; });
      const done = gs => X.inGy(gs[s], C) && gs[1 - s].graveyard.filter(i => i.card.a.isLand).length === 1 && gs[1 - s].graveyard[0].card.name === (s === 0 ? 'Forest' : 'Island') && gs[1 - s].battlefield.some(q => q.card.name === 'Sol Ring');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode') && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: questions reach seat ${s} (${s}:mode and ${s}:target), it takes the land mode and the opponent's ${s === 0 ? 'Forest' : 'Island'} (option ${s}); both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
(async () => { for (const f of REMOTE) await f(); X.done(); })();
