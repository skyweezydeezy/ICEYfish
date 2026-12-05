// r18-03: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r18-03.test.js
const X = require('./ct51-lib.js')(["Lt. Cmdr. Geordi La Forge", "Optimization Annex", "U.S.S. Enterprise-D, Galaxy-Class", "Everflowing Chalice", "Coalition Relic", "Astral Cornucopia", "Tezzeret's Gambit", "Hardened Scales", "Doubling Season", "Sol Ring"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
const on = (g, n) => g.battlefield.find(p => p.card.name === n), cnt = p => p.counters || 0;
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

// ---- Lt. Cmdr. Geordi La Forge: probe kinds [none]; type Legendary Creature — Human Artificer
{
  const C = "Lt. Cmdr. Geordi La Forge", Sbbmol = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const m = on(g, C); if (!m) return false; const el = on(g, 'Llanowar Elves') || putOn(g, 'Llanowar Elves');
      const sol = putOn(g, 'Sol Ring'); G.addCounters(g, sol, 'charge', 1, [], null);          // an artifact you control: twice that many
      let ok = sol.other.charge === 2;
      G.addCounters(g, el, '+1/+1', 1, [], null); ok = ok && cnt(el) === 1;          // +1/+1 counters are not charge counters: not doubled
      for (const o of os) { const w = o.battlefield.find(x => x.card.name === 'Wurmcoil Engine'); G.addCounters(o, w, 'charge', 1, [], null); ok = ok && w.other.charge === 1; }          // the opponents' artifacts are not yours
      const an = putOn(g, 'Optimization Annex'); const s2 = putOn(g, 'Sol Ring'); G.addCounters(g, s2, 'charge', 1, [], null); ok = ok && s2.other.charge === 4;          // plus one first, then twice: (1+1)*2, the larger result (CR 616.1)
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sbbmol.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sbbmol.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sbbmol.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sbbmol.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Optimization Annex: probe kinds [none]; type Artifact Creature — Borg
{
  const C = "Optimization Annex", Sg20x7s = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const m = on(g, C); if (!m) return false;
      const sol = putOn(g, 'Sol Ring'); G.addCounters(g, sol, 'charge', 1, [], null); let ok = sol.other.charge === 2;          // that many plus one
      G.addCounters(g, sol, 'charge', 3, [], null); ok = ok && sol.other.charge === 6;
      const el = putOn(g, 'Llanowar Elves'); G.addCounters(g, el, '+1/+1', 1, [], null); ok = ok && cnt(el) === 1;          // only charge counters
      const hs = putOn(g, 'Hardened Scales'); G.addCounters(g, sol, 'charge', 1, [], null); ok = ok && sol.other.charge === 8;          // Hardened Scales is +1/+1 only: the artifact still gets one plus the Annex's one
      for (const o of os) { const w = o.battlefield.find(x => x.card.name === 'Wurmcoil Engine'); G.addCounters(o, w, 'charge', 1, [], null); ok = ok && w.other.charge === 1; }
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sg20x7s.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sg20x7s.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sg20x7s.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sg20x7s.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- U.S.S. Enterprise-D, Galaxy-Class: probe kinds [none]; type Legendary Artifact — Spacecraft
{
  const C = "U.S.S. Enterprise-D, Galaxy-Class", Stq91ox = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { if (!g.library.length) g.library.push(X.inst(g, 'Island'), X.inst(g, 'Island'), X.inst(g, 'Island')); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const e = on(g, C); if (!e) return false; const x0 = g.hand.length, ev = [];
      G.addCounters(g, e, 'charge', 1, ev, null);          // a third source (not Station): the trigger and the 'counters' event both happen
      let ok = g.hand.length === x0 + 1 && e.charge === 1 && ev.some(x => x.type === 'counters' && x.kind === 'charge');
      G.addCounters(g, e, 'charge', 2, [], null); ok = ok && g.hand.length === x0 + 1 && e.charge === 3;          // first time each turn only
      e.charge = 6; G.applyEffects(g, [{ type: 'proliferate' }], null, [], null);          // a proliferate crosses level 7: it is an artifact creature at once
      ok = ok && e.charge === 7 && G.isCreaturePerm(e) && g.hand.length === x0 + 1;
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Stq91ox.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Stq91ox.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Stq91ox.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Stq91ox.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Everflowing Chalice: probe kinds [none]; type Artifact
{
  const C = "Everflowing Chalice", S2ffkae = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const c = on(g, C); if (!c) return false; const b = (c.other && c.other.charge) || 0; G.addCounters(g, c, 'charge', 1, [], null);
      let ok = c.other.charge === b + 1;          // classic charge counters: unchanged without a replacement effect
      putOn(g, 'Optimization Annex'); G.addCounters(g, c, 'charge', 1, [], null); ok = ok && c.other.charge === b + 3;
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S2ffkae.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S2ffkae.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S2ffkae.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S2ffkae.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Coalition Relic: probe kinds [none]; type Artifact
{
  const C = "Coalition Relic", Sczlwum = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const c = on(g, C); if (!c) return false; G.addCounters(g, c, 'charge', 1, [], null); let ok = c.other.charge === 1;
      G.addCounters(g, c, 'charge', 1, [], null); ok = ok && c.other.charge === 2;
      putOn(g, 'Lt. Cmdr. Geordi La Forge'); G.addCounters(g, c, 'charge', 1, [], null); ok = ok && c.other.charge === 4;          // Geordi doubles
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sczlwum.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sczlwum.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sczlwum.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sczlwum.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Astral Cornucopia: probe kinds [none]; type Artifact
{
  const C = "Astral Cornucopia", Sjb3vpv = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const c = on(g, C); if (!c) return false; const b = (c.other && c.other.charge) || 0; G.addCounters(g, c, 'charge', 1, [], null);
      let ok = c.other.charge === b + 1;
      putOn(g, 'Doubling Season'); G.addCounters(g, c, 'charge', 1, [], null); ok = ok && c.other.charge === b + 3;          // Doubling Season: every kind
      const el = putOn(g, 'Llanowar Elves'); G.addCounters(g, el, '+1/+1', 1, [], null); ok = ok && cnt(el) === 2;          // and still right on +1/+1
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sjb3vpv.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjb3vpv.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjb3vpv.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["x"];
  { const t = duel(); board(t.a, t.b); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "x") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the x pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sjb3vpv.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["x"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => X.cast(gs[s], C, false), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sjb3vpv.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':x');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:x), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Tezzeret's Gambit: probe kinds [none]; type Sorcery
{
  const C = "Tezzeret's Gambit", Sqxxghy = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { const sol = putOn(g, 'Sol Ring'); G.addCounters(g, sol, 'charge', 1, [], null); },
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => {
      const sol = g.battlefield.find(p => p.card.name === 'Sol Ring'); if (!sol) return false;
      return sol.other.charge === 2;          // proliferate (the autopilot takes all of its own): one more charge counter
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].board) SPEC[C].board(g, null); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sqxxghy.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sqxxghy.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sqxxghy.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sqxxghy.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  // Remote: the proliferate sheet (kind 'target', multi) reaches the asking seat; two legal choices: the Sol Ring's charge counter or an Elves' +1/+1 counter
  REMOTE.push(async () => {
    for (const s of [0, 1]) {
      const r = await remote(() => { const x = mkRemote(C, s); G.addCounters(x.gs[s], on(x.gs[s], 'Llanowar Elves'), '+1/+1', 1, [], null); return x; }, gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; const want = s === 0 ? 'Sol Ring' : 'Llanowar Elves'; const i = (qq.options || []).findIndex(o => o && o.card && o.card.name === want); return i < 0 ? 'auto' : [i]; });
      const two = (r.shown[s].find(q => q.kind === 'target') || { names: [] }).names;
      const okState = r.devs.every(d => { const g = d.gs[s], el = on(g, 'Llanowar Elves'), sol = on(g, 'Sol Ring'); return !!el && !!sol && (s === 0 ? sol.other.charge === 2 && cnt(el) === 1 : sol.other.charge === 1 && cnt(el) === 2); });
      check(`${C} [Remote s${s}] the proliferate sheet reaches seat ${s} ('${s}:target' in the log) with two legal choices (${two.join(' | ')}); the pick (${s === 0 ? 'the Sol Ring' : 'the Elves'}) gets its counter and the other does not, both devices end the same`, r.log.includes(`${s}:target`) && two.length === 2 && okState && r.same && !r.desync && !r.hang, r.log.join(' ') + ' ' + JSON.stringify(r.shown[s]));
    }
  });
}
// ---- R18-03 wargame: replacements that must not move (not card rows)
T('R18-03 wargame: Doubling Season and Hardened Scales stay right on +1/+1 counters, with Geordi and Annex in play', () => {
  const g = X.bare(3); putOn(g, 'Doubling Season'); putOn(g, 'Hardened Scales'); putOn(g, 'Lt. Cmdr. Geordi La Forge'); putOn(g, 'Optimization Annex');
  const el = putOn(g, 'Llanowar Elves'); G.addCounters(g, el, '+1/+1', 1, [], null);
  check('R18-03 wargame: +1/+1 counters: (1+1 Scales) x2 Doubling Season = 4, the charge replacements add nothing', cnt(el) === 4, cnt(el));
  const sol = putOn(g, 'Sol Ring'); G.addCounters(g, sol, 'charge', 1, [], null);
  check('R18-03 wargame: charge counters on an artifact: (1 + Annex 1) x2 Geordi x2 Doubling Season = 8 (Scales is +1/+1 only)', sol.other.charge === 8, sol.other && sol.other.charge);
});
T('R18-03 wargame: Station with Geordi (the Spacecraft is an artifact you control) and the stage turns on at once', () => {
  const g = X.bare(3); lands(g, 6, 'Island'); if (!g.library.length) g.library.push(X.inst(g, 'Island'), X.inst(g, 'Island'));
  putOn(g, 'Lt. Cmdr. Geordi La Forge'); const e = X.cast(g, 'U.S.S. Enterprise-D, Galaxy-Class', true).i && on(g, 'U.S.S. Enterprise-D, Galaxy-Class');
  const h0 = g.hand.length; G.addCounters(g, e, 'charge', 2, [], null);
  check('R18-03 wargame: two charge counters under Geordi are four, level 7 not yet reached, Enterprise-D triggered once', e.charge === 4 && !G.isCreaturePerm(e) && g.hand.length === h0 + 1, e.charge + ' ' + (g.hand.length - h0));
  G.addCounters(g, e, 'charge', 2, [], null);
  check('R18-03 wargame: four more cross level 7 from a counter effect: an artifact creature at once, no second exile this turn', e.charge === 8 && G.isCreaturePerm(e) && g.hand.length === h0 + 1, e.charge);
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
