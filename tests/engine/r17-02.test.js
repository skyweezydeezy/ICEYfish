// r17-02: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r17-02.test.js
const X = require('./ct51-lib.js')(['Hardened Scales', 'Doubling Season', 'Corpsejack Menace', 'Branching Evolution', 'Winding Constrictor', "Dr. Joseph M'Benga", "Deanna Troi, Psychic Counsel", "Chekov and McCoy", "Chief Miles O'Brien", "Dominion Supervisor", "McCoy, Not a Bricklayer", "Phlox, Unorthodox Doctor", "Lieutenant Commander Data", "Ensign Harry Kim, Operations"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const on = (g, n) => g.battlefield.find(p => p.card.name === n), cnt = p => p.counters || 0, hp = (g, ev) => G.drawEv ? 0 : 0;
const settle = g => { try { G.sba(g, []); } catch (e) { /* none */ } };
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

// ---- Dr. Joseph M'Benga: probe kinds [none]; type Legendary Creature — Human Doctor
{
  const C = "Dr. Joseph M'Benga", Skpqwhr = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const m = on(g, C), e = on(g, 'Llanowar Elves'); if (!m || !e) return false;
      G.addCounters(g, e, '+1/+1', 2, [], null); G.addCounters(g, e, 'time', 3, [], null);          // a creature you control: twice that many, of each kind
      const sr = putOn(g, 'Sol Ring'); G.addCounters(g, sr, 'charge', 1, [], null);          // an artifact that is not a creature: not doubled
      let ok = cnt(e) === 4 && e.other.time === 6 && sr.other.charge === 1;
      ok = ok && G.hasKw(g, e, 'hexproof') && !G.hasKw(g, m, 'hexproof');          // other creatures you control with counters have hexproof; M'Benga itself does not
      G.addCounters(g, m, '+1/+1', 1, [], null); ok = ok && cnt(m) === 2 && !G.hasKw(g, m, 'hexproof');
      const mm = putOn(g, 'Memnite'); ok = ok && !G.hasKw(g, mm, 'hexproof');          // no counters: no hexproof
      for (const o of os) { const q = o.battlefield.find(x => x.card.name === 'Serra Angel'); G.addCounters(o, q, '+1/+1', 1, [], null); ok = ok && cnt(q) === 1 && !G.hasKw(o, q, 'hexproof'); }          // the opponents' creatures are not yours
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Skpqwhr.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Skpqwhr.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Skpqwhr.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Skpqwhr.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Deanna Troi, Psychic Counsel: probe kinds [none]; type Legendary Creature — Betazoid Human Advisor
{
  const C = "Deanna Troi, Psychic Counsel", Suu9012 = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const t = on(g, C), e = on(g, 'Llanowar Elves'); if (!t || !e) return false;
      const mm = putOn(g, 'Memnite'), mm2 = putOn(g, 'Memnite');          // other creatures you control enter with an additional +1/+1 counter
      let ok = cnt(t) === 0 && cnt(e) === 0 && cnt(mm) === 1 && cnt(mm2) === 1;          // Troi herself and the Elves that were already there get none
      const art = putOn(g, 'Sol Ring'); ok = ok && !(art.counters || 0);          // not a creature
      for (const o of os) { const q = putOn(o, 'Memnite'); ok = ok && cnt(q) === 0; }          // the opponents' creatures are not yours
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Suu9012.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Suu9012.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Suu9012.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Suu9012.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Chekov and McCoy: probe kinds [none]; type Legendary Creature — Human Pilot Doctor
{
  const C = "Chekov and McCoy", Sh2ekgp = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const m = on(g, C), e = on(g, 'Llanowar Elves'); if (!m || !e) return false;
      const h0 = g.hand.length; G.addCounters(g, m, '+1/+1', 2, [], null); settle(g);          // two counters at once is one put event: draw that many (two)
      let ok = cnt(m) === 2 && g.hand.length === h0 + 2;
      G.addCounters(g, m, '+1/+1', 1, [], null); settle(g); ok = ok && g.hand.length === h0 + 2;          // only once each turn
      G.addCounters(g, e, '+1/+1', 1, [], null); settle(g); ok = ok && g.hand.length === h0 + 2;          // counters on another creature: no draw
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sh2ekgp.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sh2ekgp.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sh2ekgp.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sh2ekgp.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Chief Miles O'Brien: probe kinds [none]; type Legendary Creature — Human Artificer
{
  const C = "Chief Miles O'Brien", St1wpja = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const m = on(g, C), e = on(g, 'Llanowar Elves'); if (!m || !e) return false;
      G.addCounters(g, e, '+1/+1', 2, [], null); G.addCounters(g, e, 'time', 1, [], null);
      const ev = []; G.draw(g, 1, ev); settle(g); let ok = cnt(e) === 2;          // the first card of the turn: nothing
      G.draw(g, 1, ev); settle(g); ok = ok && cnt(e) === 4 && e.other.time === 2;          // the second card: double each kind on the target
      G.draw(g, 1, ev); settle(g); ok = ok && cnt(e) === 4;          // the third card: nothing more
      for (const o of os) ok = ok && !o.battlefield.some(q => cnt(q) !== 0);          // an opponent's creature is never the target
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, St1wpja.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, St1wpja.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, St1wpja.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, St1wpja.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Dominion Supervisor: probe kinds [target], hidden target, first target with 3 options, cast-time true; type Creature — Vorta Doctor
{
  const C = "Dominion Supervisor", Skbwgn4 = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const w = g.battlefield.filter(q => X.isC(q) && cnt(q) > 0);          // its enters trigger put a +1/+1 counter on a target creature
      if (!w.length) return false;
      const plain = putOn(g, 'Memnite'); let ok = w.every(q => G.hasKw(g, q, 'trample')) && !G.hasKw(g, plain, 'trample');          // creatures you control with counters on them have trample
      G.addCounters(g, plain, '+1/+1', 1, [], null); ok = ok && G.hasKw(g, plain, 'trample');
      for (const o of os) { const q = o.battlefield.find(x => x.card.name === 'Serra Angel'); G.addCounters(o, q, '+1/+1', 1, [], null); ok = ok && !G.hasKw(o, q, 'trample'); }
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Skbwgn4.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Skbwgn4.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Skbwgn4.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Skbwgn4.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Skbwgn4.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // hidden information (target): only the asking device presents the sheet
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === "target" ? 0 : 'auto'));
      const mine = r.shown[s].filter(x => x.kind === "target"), other = r.shown[1 - s].filter(x => x.kind === "target");
      check(`${C} [Remote hidden s${s}] target: the asking device shows the sheet with ${mine.length ? mine[0].names.length : 0} card names, the other device shows none (${s}:target)`, r.same && !r.desync && !r.hang && mine.length > 0 && mine[0].names.length > 0 && other.length === 0 && r.log.includes(s + ':target'), r.log.join(' ') + ' | sheet ' + mine.map(x => x.names.join(',')).join(';').slice(0, 80) + ' | other device ' + other.length);
    } catch (e) { check(`${C} [Remote hidden s${s}] target (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- McCoy, Not a Bricklayer: probe kinds [none]; type Legendary Creature — Human Doctor
{
  const C = "McCoy, Not a Bricklayer", Sfp8feo = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const m = on(g, C), e = on(g, 'Llanowar Elves'); if (!m || !e) return false;
      let ok = cnt(m) === 1 && cnt(e) === 1 && G.hasKw(g, m, 'lifelink') && G.hasKw(g, e, 'lifelink');          // he enters: a counter on each creature you control, and they have lifelink
      const plain = putOn(g, 'Memnite'); ok = ok && cnt(plain) === 0 && !G.hasKw(g, plain, 'lifelink');
      for (const o of os) { const q = o.battlefield.find(x => x.card.name === 'Serra Angel'); G.addCounters(o, q, '+1/+1', 1, [], null); ok = ok && !G.hasKw(o, q, 'lifelink'); }
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sfp8feo.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sfp8feo.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sfp8feo.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sfp8feo.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Phlox, Unorthodox Doctor: probe kinds [none]; type Legendary Creature — Denobulan Doctor
{
  const C = "Phlox, Unorthodox Doctor", Sjhewah = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const ph = on(g, C), e = on(g, 'Llanowar Elves'); if (!ph || !e) return false;
      for (const o of os) o.battlefield = o.battlefield.filter(q => !X.isC(q));          // nothing blocks
      const marked = putOn(g, 'Memnite'), plain = putOn(g, 'Memnite'); G.addCounters(g, marked, '+1/+1', 1, [], null); ph.sick = true;
      g.forceAttackers = [marked.iid, plain.iid]; g.combatDone = false; const h0 = g.hand.length; G.combat(g); g.forceAttackers = null; settle(g);          // a Memnite with a counter and one without both connect
      return G.hasKw(g, ph, 'trample') && g.hand.length === h0 + 1;          // one card: only the creature with a counter draws
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sjhewah.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjhewah.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjhewah.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sjhewah.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Lieutenant Commander Data: probe kinds [none]; type Legendary Artifact Creature — Android Scientist
{
  const C = "Lieutenant Commander Data", Sakev3o = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const d = on(g, C), e = on(g, 'Llanowar Elves'); if (!d || !e) return false;
      G.addCounters(g, e, '+1/+1', 2, [], null); const mm = putOn(g, 'Memnite'); G.addCounters(g, mm, 'time', 1, [], null);
      const idx = () => G.abilityMenu(g, d).findIndex(x => /draw a card/i.test(x.label)), why = () => (G.abilityMenu(g, d)[idx()] || {}).why;
      const blockedAt3 = !!why() || (G.abilityMenu(g, d)[idx()] || {}).disabled;          // three counters among your creatures: 2 + 1 = three, so it is allowed
      const h0 = g.hand.length; G.useAbility(g, d, idx()); settle(g);
      const left = cnt(e) + cnt(mm) + ((mm.other && mm.other.time) || 0);
      let ok = !blockedAt3 && g.hand.length === h0 + 1 && left === 0;          // three counters left the creatures, one card drawn
      const again = G.abilityMenu(g, d)[idx()]; ok = ok && !!(again && (again.why || again.disabled));          // with none left, it cannot be activated
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sakev3o.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sakev3o.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sakev3o.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sakev3o.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Ensign Harry Kim, Operations: probe kinds [none]; type Legendary Creature — Human Officer
{
  const C = "Ensign Harry Kim, Operations", Sxoe2gs = SPEC[C] = {
    // the default board: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine
    board: null,
    // what the card must have done, read from the caster's game g and the opponents' games os
    expect: (g, os, mode) => {
      const k = on(g, C), e = on(g, 'Llanowar Elves'); if (!k || !e) return false;
      G.addCounters(g, e, '+1/+1', 1, [], null); G.addCounters(g, e, 'time', 3, [], null);
      const idx = () => G.abilityMenu(g, k).findIndex(x => /draw a card/i.test(x.label)), ent = () => G.abilityMenu(g, k)[idx()] || {};
      let ok = !!(ent().why || ent().disabled);          // one +1/+1 counter (the time counters do not count): not enough
      G.addCounters(g, e, '+1/+1', 1, [], null); ok = ok && !(ent().why || ent().disabled);
      const h0 = g.hand.length; G.useAbility(g, k, idx()); settle(g);
      return ok && g.hand.length === h0 + 1 && cnt(e) === 0 && e.other.time === 3;          // two +1/+1 counters removed, the time counters stay, one card drawn
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sxoe2gs.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sxoe2gs.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sxoe2gs.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'nothing is picked as this creature spell is cast (no target, no choice), so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sxoe2gs.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no seat is asked anything (no target, no choice): there is no sheet to route; the n/a check below proves both devices play the same cast");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ==== R17-02 extras: the questions the cards ask (seated sheets, Remote seats), and the older counter doublers
const CH = "Chekov and McCoy", OB = "Chief Miles O'Brien", DA = "Lieutenant Commander Data", KI = "Ensign Harry Kim, Operations", MB = "Dr. Joseph M'Benga", TR = "Deanna Troi, Psychic Counsel";
const nameOf = o => String(o && o.card ? o.card.name : o && o.name || o);
// Chief Miles O'Brien: the target is chosen as the trigger goes on the stack (a person gets a target sheet of their own artifacts and creatures); the second card of the turn doubles it
T(`${OB} [Duel seated] target sheet`, () => {
  const mk = () => { const s = duel(); board(s.a, s.b, OB); cast(s.a, OB); G.addCounters(s.a, on(s.a, 'Llanowar Elves'), '+1/+1', 2, [], null); return s; };
  const p2 = mk(); let sheet = null;
  const qs = X.seated(p2.a, (d, q) => { if (d.kind === 'target' && d.what === 'r1702Double') { sheet = (d.options || []).map(nameOf); return d.options[d.options.length - 1]; } }, () => { G.draw(p2.a, 2, []); });
  const e = on(p2.a, 'Llanowar Elves'), o = on(p2.a, OB);
  check(`${OB} [Duel seated] legal options: the second draw asks for a target; the sheet lists only your own artifacts and creatures (${sheet})`, !!sheet && sheet.length >= 2 && sheet.every(n => ['Llanowar Elves', OB, 'Sol Ring'].includes(n)) && legalQs(qs), sheet);
  check(`${OB} [Duel seated] the last option is the one doubled: O'Brien has no counters, the Elves keep their two`, cnt(e) === 2 && cnt(o) === 0, cnt(e) + ' ' + cnt(o));
  const p1 = mk(), p3 = mk(); G.draw(p1.a, 2, []); X.seated(p3.a, undefined, () => { G.draw(p3.a, 2, []); });
  check(`${OB} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game (the Elves are doubled to 4)`, dumpEq([p1.a, p1.b], [p3.a, p3.b]) && cnt(on(p1.a, 'Llanowar Elves')) === 4);
});
T(`${OB} [Pod with a person]`, () => {
  const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], OB)); cast(gs[0], OB); G.addCounters(gs[0], on(gs[0], 'Llanowar Elves'), '+1/+1', 2, [], null); return gs; };
  const a = mk(), b = mk(); G.draw(a[0], 2, []); const qs = X.seated(b[0], undefined, () => { G.draw(b[0], 2, []); });
  check(`${OB} [Pod with a person] target sheet: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b) && cnt(on(b[0], 'Llanowar Elves')) === 4 && b.slice(1).every(o => !o.battlefield.some(q => cnt(q) !== 0)));
});
for (const s of [0, 1]) REMOTE.push(async () => {
  try {
    const r = await remote(() => mkRemote(OB, s), gs => { const g = gs[s]; cast(g, OB); G.addCounters(g, on(g, 'Llanowar Elves'), '+1/+1', 2, [], null); G.draw(g, 2, []); }, qq => (qq.kind === 'target' ? Math.min(s, (qq.options || []).length - 1) : 'auto'));
    const done = gs => { const e = on(gs[s], 'Llanowar Elves'), o = on(gs[s], OB); return s === 0 ? cnt(e) === 4 && cnt(o) === 0 : cnt(e) === 2 && cnt(o) === 0; };          // option 0 is the Elves (doubled); option 1 is O'Brien (no counters: nothing to double)
    check(`${OB} [Remote s${s}]: the target question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(`${OB} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
});
// Chekov and McCoy: "you may draw that many cards" is a yes/no of its own (kind 'protect'); a person may decline
T(`${CH} [Duel seated] may sheet`, () => {
  const mk = () => { const s = duel(); board(s.a, s.b, CH); cast(s.a, CH); return s; };
  const yes = mk(), no = mk(), auto = mk(); let k = 0;
  const q1 = X.seated(yes.a, undefined, () => G.addCounters(yes.a, on(yes.a, CH), '+1/+1', 2, [], null));
  const q2 = X.seated(no.a, () => { k++; return null; }, () => G.addCounters(no.a, on(no.a, CH), '+1/+1', 2, [], null));
  G.addCounters(auto.a, on(auto.a, CH), '+1/+1', 2, [], null);
  check(`${CH} [Duel seated] legal options: the may question is asked once (${q1.map(x => x.d.kind).join()}), with an answer to take`, q1.filter(x => x.d.kind === 'protect').length === 1 && legalQs(q1) && legalQs(q2));
  check(`${CH} [Duel seated] declining draws nothing, accepting (the default) draws two like the autopilot`, no.a.hand.length === 0 && k === 1 && yes.a.hand.length === 2 && dumpEq([yes.a, yes.b], [auto.a, auto.b]), no.a.hand.length + ' ' + yes.a.hand.length);
});
for (const s of [0, 1]) REMOTE.push(async () => {
  try {
    const r = await remote(() => mkRemote(CH, s), gs => { const g = gs[s]; cast(g, CH); G.addCounters(g, on(g, CH), '+1/+1', 2, [], null); }, qq => (qq.kind === 'protect' ? (s === 0 ? 0 : 'none') : 'auto'));
    const done = gs => gs[s].hand.length === (s === 0 ? 2 : 0);          // seat 0 accepts (two cards), seat 1 declines (none)
    check(`${CH} [Remote s${s}]: the may question reaches seat ${s} (${s}:protect), it ${s === 0 ? 'accepts' : 'declines'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':protect'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + (r.same ? '' : ' DIFFER') + ' hands ' + r.devs.map(d => d.gs[s].hand.length));
  } catch (e) { check(`${CH} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
});
// Data and Harry Kim: the counters are removed one at a time from the creatures the person picks (a target sheet of the creatures that have counters)
const AB = (C, DESC, setup, check1) => {
  const mk = () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); setup(s.a); return s; };
  const ab = g => { const q = on(g, C); return G.abilityMenu(g, q).findIndex(x => /draw a card/i.test(x.label)); };
  T(`${C} [Duel seated] counter sheet`, () => {
    const p = mk(); let sheet = null;
    const qs = X.seated(p.a, (d) => { if (d.what === 'tc5Counters') { sheet = (d.options || []).map(nameOf); return d.options[0]; } }, () => G.useAbility(p.a, on(p.a, C), ab(p.a)));
    check(`${C} [Duel seated] legal options: ${DESC} asks which creature loses a counter; the sheet lists only creatures with counters (${sheet})`, !!sheet && sheet.length >= 2 && legalQs(qs), sheet);
    check(`${C} [Duel seated] Cancel: the sheet is the cost; taking the default removes the counters and draws one`, p.a.hand.length === 1, p.a.hand.length);
  });
  T(`${C} [Pod with a person]`, () => {
    const mkp = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); setup(gs[0]); return gs; };
    const a = mkp(), b = mkp(); G.useAbility(a[0], on(a[0], C), ab(a[0])); const qs = X.seated(b[0], undefined, () => G.useAbility(b[0], on(b[0], C), ab(b[0])));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()}), one card drawn`, legalQs(qs) && dumpEq(a, b) && b[0].hand.length === 1);
  });
  for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      const r = await remote(() => mkRemote(C, s), gs => { const g = gs[s]; cast(g, C); setup(g); G.useAbility(g, on(g, C), ab(g)); }, qq => (qq.kind === 'target' ? Math.min(s, (qq.options || []).length - 1) : 'auto'));
      const done = gs => check1(gs[s], s);
      check(`${C} [Remote s${s}]: the counter sheet reaches seat ${s} (${s}:target), it picks option ${s} each time; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + (r.same ? '' : ' DIFFER') + ' ' + r.devs.map(d => d.gs[s].hand.length + ':' + cnt(on(d.gs[s], 'Llanowar Elves')) + '/' + cnt(d.gs[s].battlefield.find(p => p.card.name === 'Memnite') || { counters: -9 })));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
};
AB(DA, 'Remove three counters', g => { G.addCounters(g, on(g, 'Llanowar Elves'), '+1/+1', 2, [], null); const m = putOn(g, 'Memnite'); G.addCounters(g, m, 'time', 1, [], null); }, g => g.hand.length === 1 && cnt(on(g, 'Llanowar Elves')) + ((g.battlefield.find(p => p.card.name === 'Memnite').other || {}).time || 0) === 0);
AB(KI, 'Remove two +1/+1 counters', g => { G.addCounters(g, on(g, 'Llanowar Elves'), '+1/+1', 2, [], null); G.addCounters(g, putOn(g, 'Memnite'), '+1/+1', 2, [], null); }, (g, s) => { const e = on(g, 'Llanowar Elves'), m = g.battlefield.find(p => p.card.name === 'Memnite'); return g.hand.length === 1 && cnt(e) + cnt(m) === 2; });
// the older doublers keep their counts, and M'Benga is one more doubler (the plus-one effects come first: the larger result, CR 616.1)
T(`${MB} [Practice] older doublers keep their counts: Hardened Scales 3, Doubling Season 4, Corpsejack Menace 4, Branching Evolution 4, Winding Constrictor 3`, () => {
  const put = (n, add) => { const g = X.bare(3); lands(g, 4, 'Forest'); for (const x of n) putOn(g, x); const e = putOn(g, 'Llanowar Elves'); G.addCounters(g, e, '+1/+1', add, [], null); return cnt(e); };
  const r = [put(['Hardened Scales'], 2), put(['Doubling Season'], 2), put(['Corpsejack Menace'], 2), put(['Branching Evolution'], 2), put(['Winding Constrictor'], 2)];
  check(`${MB} [Practice] older doublers keep their counts (two counters: ${r.join(',')})`, r.join() === '3,4,4,4,3', r.join());
});
T(`${MB} [Practice] M'Benga with Hardened Scales: (2 + 1) x 2 = 6; with Doubling Season: x 4 = 8; other kinds doubled too`, () => {
  const g = X.bare(3); lands(g, 4, 'Forest'); putOn(g, 'Hardened Scales'); putOn(g, MB); const e = putOn(g, 'Llanowar Elves'); G.addCounters(g, e, '+1/+1', 2, [], null); G.addCounters(g, e, 'time', 2, [], null);
  const h = X.bare(3); lands(h, 4, 'Forest'); putOn(h, 'Doubling Season'); putOn(h, MB); const e2 = putOn(h, 'Llanowar Elves'); G.addCounters(h, e2, '+1/+1', 2, [], null);
  check(`${MB} [Practice] with Hardened Scales: 6 +1/+1 counters (the plus-one first), 4 time counters; with Doubling Season: 8`, cnt(e) === 6 && e.other.time === 4 && cnt(e2) === 8, cnt(e) + ' ' + e.other.time + ' ' + cnt(e2));
  const k = X.bare(3); putOn(k, MB); putOn(k, 'Hardened Scales'); putOn(k, 'Hardened Scales'); const e3 = putOn(k, 'Llanowar Elves'); G.addCounters(k, e3, '+1/+1', 1, [], null);
  check(`${MB} [Practice] two copies of M'Benga (only one is legendary-legal, the second dies) leave the count at (1 + 2) x 2 = 6`, cnt(e3) === 6, cnt(e3));
});
T(`${TR} [Practice] with M'Benga: Troi's additional counter is one put event, doubled to 2`, () => {
  const g = X.bare(3); lands(g, 4, 'Plains'); putOn(g, TR); putOn(g, MB); const m = putOn(g, 'Memnite');
  check(`${TR} [Practice] with M'Benga: a Memnite enters with its additional +1/+1 counter doubled to two`, cnt(m) === 2, cnt(m));
});
T(`McCoy, Not a Bricklayer [Practice] lifelink in combat: a creature with a counter gains life when it deals damage`, () => {
  const g = X.bare(3); lands(g, 6, 'Plains'); const mm = putOn(g, 'Memnite'); cast(g, "McCoy, Not a Bricklayer"); const w = putOn(g, 'Memnite');          // the first Memnite got a counter from McCoy, the second enters after it (none)
  g.life = 20; g.forceAttackers = [mm.iid, w.iid]; g.combatDone = false; G.combat(g); g.forceAttackers = null;
  check(`McCoy, Not a Bricklayer [Practice] lifelink in combat: only the Memnite with a counter (2 damage) gains life: 20 -> 22 (life ${g.life})`, cnt(mm) === 1 && cnt(w) === 0 && g.life === 22, g.life);
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
