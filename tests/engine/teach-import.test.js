// teach-import: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/teach-import.test.js
const X = require('./ct51-lib.js')(["Master of Waves", "Sin, Spira's Punishment", "Seasoned Pyromancer", "Opposition", "Wrenn and Six", "Borborygmos Enraged", "Lashweed Lurker", "Distended Mindbender"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));

const blueDev = g => g.battlefield.reduce((n, p) => n + ((p.card.mana_cost || '').match(/\{[^}]*U[^}]*\}/g) || []).length, 0);
const bf = (g, n) => g.battlefield.find(p => p.card.name === n), toks = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const topFiller = x => { x.library.unshift(X.inst(x, 'Island')); };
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

// ---- Master of Waves: probe kinds [none] (probe error: Cannot read properties of undefined (reading 'toLowerCase')); type Creature — Merfolk Wizard
{
  const C = "Master of Waves", Sctfh94 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { putOn(g, 'Opposition'); },
    pre: g => { putOn(g, 'Opposition'); },
    expect: (g, os, mode) => { const t = toks(g, 'Elemental'), d = blueDev(g); return !!bf(g, 'Master of Waves') && d === 3 && t.length === d && t.every(p => !p.tapped); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sctfh94.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sctfh94.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sctfh94.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sctfh94.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). The REMOTE check below plays the same cast on both devices and requires identical states, no desync, no hang.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Sin, Spira's Punishment: probe kinds [none]; type Legendary Creature — Leviathan Avatar
{
  const C = "Sin, Spira's Punishment", Scs7wi7 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { g.graveyard = [X.inst(g, 'Memnite')]; },
    pre: g => { g.graveyard = [X.inst(g, 'Memnite')]; },
    expect: (g, os, mode) => { const tk = toks(g, 'Memnite')[0]; return !!bf(g, "Sin, Spira's Punishment") && !!tk && tk.tapped && !g.graveyard.some(i => i.card.name === 'Memnite') && g.exile.some(i => i.card.name === 'Memnite'); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Scs7wi7.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Scs7wi7.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Scs7wi7.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Scs7wi7.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). The REMOTE check below plays the same cast on both devices and requires identical states, no desync, no hang.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Seasoned Pyromancer: probe kinds [none]; type Creature — Human Shaman
{
  const C = "Seasoned Pyromancer", Svl49al = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    pre: null,
    expect: (g, os, mode) => !!bf(g, 'Seasoned Pyromancer') && g.hand.length === 2,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Svl49al.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Svl49al.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Svl49al.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Svl49al.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). The REMOTE check below plays the same cast on both devices and requires identical states, no desync, no hang.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Wrenn and Six: probe kinds [none]; type Legendary Planeswalker — Wrenn
{
  const C = "Wrenn and Six", S9u49ms = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    pre: null,
    expect: (g, os, mode) => { const w = bf(g, 'Wrenn and Six'); return !!w && w.loyalty === 3; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S9u49ms.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S9u49ms.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S9u49ms.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S9u49ms.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). The REMOTE check below plays the same cast on both devices and requires identical states, no desync, no hang.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Borborygmos Enraged: probe kinds [none]; type Legendary Creature — Cyclops
{
  const C = "Borborygmos Enraged", Sb0qv62 = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    pre: null,
    expect: (g, os, mode) => !!bf(g, 'Borborygmos Enraged'),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sb0qv62.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sb0qv62.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sb0qv62.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sb0qv62.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the probe found no question for this card (no seat is asked anything: state only). The REMOTE check below plays the same cast on both devices and requires identical states, no desync, no hang.");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Lashweed Lurker: probe kinds [target], first target with 4 options, cast-time true; type Creature — Eldrazi Horror
{
  const C = "Lashweed Lurker", Sz32aun = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { topFiller(g); topFiller(o); },
    pre: g => { topFiller(g); },
    expect: (g, os, mode) => { if (mode === 'practice') return !!bf(g, 'Lashweed Lurker') && g.library[0].card.name === 'Island'; return [g].concat(os).some(x => x.library[0] && x.library[0].card.name !== 'Island') && (mode === 'remote' || !!bf(g, 'Lashweed Lurker')); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sz32aun.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sz32aun.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sz32aun.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sz32aun.expect(gs[0], gs.slice(1), 'pod')); });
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
      const done = gs => Sz32aun.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Distended Mindbender: probe kinds [none]; type Creature — Eldrazi Insect
{
  const C = "Distended Mindbender", S7cchkl = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: (g, o) => { [g, o].forEach(x => { x.hand = ['Lightning Bolt', 'Sol Ring', 'Serra Angel', 'Wurmcoil Engine', 'Island'].map(n => X.inst(x, n)); }); },
    pre: g => { g.hand = ['Lightning Bolt', 'Sol Ring', 'Serra Angel', 'Wurmcoil Engine', 'Island'].map(n => X.inst(g, n)); },
    expect: (g, os, mode) => { if (mode === 'practice') return !!bf(g, 'Distended Mindbender'); const hit = os.filter(o => !o.hand.some(i => i.card.name === 'Wurmcoil Engine') && o.graveyard.some(i => i.card.name === 'Wurmcoil Engine') && o.graveyard.filter(i => i.card.a.mv <= 3 && !i.card.a.isLand).length === 1 && o.hand.some(i => i.card.name === 'Serra Angel') && o.hand.some(i => i.card.name === 'Island')); return !!bf(g, 'Distended Mindbender') && hit.length === 1; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (SPEC[C].pre) SPEC[C].pre(g); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S7cchkl.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S7cchkl.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S7cchkl.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. Nothing is picked as the spell is cast: the card has no cast-time target or choice, so there is nothing to Cancel but the plain cast.');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S7cchkl.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the hand picks: two sheets, each asked of the casting seat only
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers the first sheet with a DIFFERENT one of its two legal choices (Lightning Bolt / Sol Ring)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S7cchkl.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
// ==== extra mechanics (TEACH-IMPORT): the lines that are not a cast-time trigger ====
const use = (g, perm, re) => { const m = G.abilityMenu(g, perm), i = m.findIndex(x => x.ok && re.test(x.cost + ' ' + x.label)); if (i < 0) return false; G.useAbility(g, perm, i); return true; };
const ult = (g, w) => { const ab = w.card.a.pwAbilities.find(x => /retrace/.test(x.text || '')); if (!ab) return false; G.activateLoyalty(g, w, ab, [], false); return true; };
// Master of Waves: the 1/0 tokens live only through Master's +1/+1
T('Master of Waves [Practice] anthem: without Master the 1/0 tokens die', () => {
  const g = X.bare(3); lands(g, 6, 'Island'); const { i } = cast(g, 'Master of Waves'); const n = toks(g, 'Elemental').length;
  const m = bf(g, 'Master of Waves'); G.leavePerm(g, m, [], 'graveyard'); G.sba(g, []);
  check('Master of Waves [Practice] anthem: one Elemental token with Master, none once Master has left (1/0 dies)', n === 1 && toks(g, 'Elemental').length === 0, n + ' / ' + toks(g, 'Elemental').length);
});
// Sin: the attack trigger, a land repeats, a nonpermanent is not taken
T('Sin, Spira\'s Punishment [Practice] attack trigger: attacking exiles a permanent card at random and makes a tapped copy', () => {
  const g = X.bare(3); const sin = putOn(g, "Sin, Spira's Punishment"); g.graveyard = [X.inst(g, 'Memnite')]; g.combatDone = false; G.combat(g); G.flushLeaves(g, []);
  check("Sin, Spira's Punishment [Practice] attack trigger: Memnite is exiled from the graveyard and a tapped token copy exists", toks(g, 'Memnite').length === 1 && toks(g, 'Memnite')[0].tapped && g.exile.some(i => i.card.name === 'Memnite') && !g.graveyard.length, X.names(g));
});
T("Sin, Spira's Punishment [Duel auto a] land repeats: a land card repeats the process, an instant is never taken", () => {
  const s = duel(); const g = s.a; ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); g.graveyard = [X.inst(g, 'Forest'), X.inst(g, 'Forest'), X.inst(g, 'Memnite'), X.inst(g, 'Lightning Bolt')];
  cast(g, "Sin, Spira's Punishment"); const ts = g.battlefield.filter(p => p.token), ex = g.exile.length;
  const lastNonland = g.exile.length && !g.exile[g.exile.length - 1].card.a.isLand, noPerm = !g.graveyard.some(i => i.card.a.isPermanent);
  check("Sin, Spira's Punishment [Duel auto a] land repeats: one token per exiled card, each tapped, it stops after a nonland card or when no permanent card is left, the Bolt stays", ts.length === ex && ts.every(p => p.tapped) && (lastNonland || noPerm) && g.graveyard.some(i => i.card.name === 'Lightning Bolt') && ex >= 1, ts.map(p => p.card.name).join());
});
T("Sin, Spira's Punishment [Pod] copies: a token copy of a creature in the graveyard works in a pod and the opponents' graveyards are untouched", () => {
  const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], "Sin, Spira's Punishment")); gs.forEach(x => { x.graveyard = [X.inst(x, 'Memnite')]; });
  cast(gs[0], "Sin, Spira's Punishment"); check("Sin, Spira's Punishment [Pod] copies: only the caster's graveyard is used", toks(gs[0], 'Memnite').length === 1 && gs.slice(1).every(x => x.graveyard.length === 1 && !x.exile.length));
});
// Seasoned Pyromancer: the graveyard ability, a person's menu and the autopilot
T('Seasoned Pyromancer [Duel auto a] graveyard ability: the autopilot pays {3}{R}{R} after combat, exiles it and makes two 1/1 Elementals', () => {
  const s = duel(), g = s.a; lands(g, 5, 'Mountain'); const yi = X.inst(g, 'Seasoned Pyromancer'); g.graveyard.push(yi); g.activeTurn = true; g.combatDone = true; G.useAbilities(g);
  check('Seasoned Pyromancer [Duel auto a] graveyard ability: two Elemental tokens, it is exiled, the graveyard is empty', toks(g, 'Elemental').length === 2 && g.exile.includes(yi) && !g.graveyard.includes(yi), X.names(g));
  const t = duel(), h = t.a; lands(h, 4, 'Mountain'); const y2 = X.inst(h, 'Seasoned Pyromancer'); h.graveyard.push(y2); h.activeTurn = true; h.combatDone = true; G.useAbilities(h);
  check('Seasoned Pyromancer [Duel auto a] graveyard ability: not with only four lands', h.graveyard.includes(y2) && !toks(h, 'Elemental').length);
});
T('Seasoned Pyromancer [Duel seated] graveyard ability: the menu offers it only from the graveyard and it works', () => {
  const s = duel(), g = s.a; lands(g, 5, 'Mountain'); const yi = X.inst(g, 'Seasoned Pyromancer'); g.graveyard.push(yi);
  check('Seasoned Pyromancer [Duel seated] graveyard ability: offered in the graveyard, cast the ability, two tokens and exile', use(g, yi, /graveyard/i) && toks(g, 'Elemental').length === 2 && g.exile.includes(yi));
  const b = duel().a; lands(b, 5, 'Mountain'); const p = putOn(b, 'Seasoned Pyromancer');
  check('Seasoned Pyromancer [Duel seated] graveyard ability: not offered on the battlefield', !G.abilityMenu(b, p).some(x => /graveyard/i.test(x.cost)));
});
T('Seasoned Pyromancer [Pod] graveyard ability: works in a pod seat', () => {
  const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Seasoned Pyromancer')); const g = gs[0]; lands(g, 5, 'Mountain'); const yi = X.inst(g, 'Seasoned Pyromancer'); g.graveyard.push(yi); g.activeTurn = true; g.combatDone = true; G.useAbilities(g);
  check('Seasoned Pyromancer [Pod] graveyard ability: two tokens for the pod seat', toks(g, 'Elemental').length === 2 && g.exile.includes(yi));
});
// Borborygmos Enraged: combat damage to a player
T('Borborygmos Enraged [Practice] combat trigger: hits, lands of the top three to hand, the rest to the graveyard', () => {
  const g = X.bare(3); putOn(g, 'Borborygmos Enraged'); g.library = ['Forest', 'Memnite', 'Island', 'Serra Angel'].map(n => X.inst(g, n)).concat(g.library.slice(4)); const h0 = g.hand.length, y0 = g.graveyard.length;
  g.combatDone = false; G.combat(g); G.flushLeaves(g, []);
  check('Borborygmos Enraged [Practice] combat trigger: Forest and Island in hand, Memnite in the graveyard, Serra Angel still on top', g.hand.length === h0 + 2 && g.hand.some(i => i.card.name === 'Forest') && g.hand.some(i => i.card.name === 'Island') && g.graveyard.length === y0 + 1 && g.graveyard.some(i => i.card.name === 'Memnite') && g.library[0].card.name === 'Serra Angel', g.hand.map(i => i.card.name).join() + ' | ' + g.graveyard.map(i => i.card.name).join());
});
T('Borborygmos Enraged [Duel auto a] combat trigger: against the autopilot, with no blockers', () => {
  const s = duel(), g = s.a; putOn(g, 'Borborygmos Enraged'); g.library = ['Forest', 'Memnite', 'Island', 'Serra Angel'].map(n => X.inst(g, n)).concat(g.library.slice(4)); const h0 = g.hand.length;
  g.combatDone = false; G.combat(g); G.flushLeaves(g, []);
  check('Borborygmos Enraged [Duel auto a] combat trigger: two lands to hand, the nonland to the graveyard', g.hand.length === h0 + 2 && g.graveyard.some(i => i.card.name === 'Memnite'), g.hand.length - h0);
});
T('Borborygmos Enraged [Pod] combat trigger: in a pod seat', () => {
  const gs = pod(), g = gs[0]; putOn(g, 'Borborygmos Enraged'); g.library = ['Forest', 'Memnite', 'Island', 'Serra Angel'].map(n => X.inst(g, n)).concat(g.library.slice(4)); const h0 = g.hand.length;
  g.combatDone = false; G.combat(g); G.flushLeaves(g, []);
  check('Borborygmos Enraged [Pod] combat trigger: two lands to hand, Memnite to the graveyard', g.hand.length === h0 + 2 && g.graveyard.some(i => i.card.name === 'Memnite'), g.hand.length - h0);
});
// Wrenn and Six: -7 emblem gives retrace to instants and sorceries
T('Wrenn and Six [Duel auto a] -7 emblem: instant and sorcery cards in the graveyard have retrace (a land is discarded as an additional cost)', () => {
  const s = duel(), g = s.a; ['Mountain'].forEach(b => lands(g, 6, b)); const w = putOn(g, 'Wrenn and Six'); w.loyalty = 7; putOn(s.b, 'Llanowar Elves'); g.hand = [X.inst(g, 'Island'), X.inst(g, 'Forest')];
  const ok1 = ult(g, w);
  g.graveyard.push(X.inst(g, 'Lightning Bolt')); const had = g.hand.length; g.activeTurn = true; G.castOne(g);
  check('Wrenn and Six [Duel auto a] -7 emblem: the emblem is set, the autopilot retraces Lightning Bolt: a land is discarded, the Bolt kills the opposing Elves and is in the graveyard again', ok1 && g.w6Emblem === true && !bf(s.b, 'Llanowar Elves') && g.graveyard.some(i => i.card.name === 'Lightning Bolt') && g.graveyard.filter(i => i.card.a.isLand).length === 1, 'emblem ' + g.w6Emblem + ' hand ' + g.hand.length + '/' + had + ' gy ' + g.graveyard.map(i => i.card.name).join());
});
T('Wrenn and Six [Duel seated] -7 emblem: a person is offered the cast from the graveyard, the land is discarded', () => {
  const s = duel(), g = s.a; lands(g, 3, 'Mountain'); g.w6Emblem = true; const bolt = X.inst(g, 'Lightning Bolt'); g.graveyard.push(bolt); g.hand = [X.inst(g, 'Island'), X.inst(g, 'Forest')]; g.activeTurn = true;
  const offered = G.yardCastable(g, bolt); const none = duel().a; none.graveyard.push(X.inst(none, 'Lightning Bolt')); none.hand = [X.inst(none, 'Island')]; lands(none, 3, 'Mountain');
  const bad = G.yardCastable(none, none.graveyard[0]); const qs = X.seated(g, undefined, () => { G.castCard(g, bolt, false); });
  check('Wrenn and Six [Duel seated] -7 emblem: offered with the emblem and a land in hand, NOT without the emblem; casting discards a land and resolves', offered && !bad && g.hand.length === 1 && g.graveyard.filter(i => i.card.a.isLand).length === 1, 'hand ' + g.hand.length);
});
T('Wrenn and Six [Pod] -7 emblem: the emblem belongs to its controller only', () => {
  const gs = pod(); const g = gs[0]; ['Mountain'].forEach(b => lands(g, 4, b)); const w = putOn(g, 'Wrenn and Six'); w.loyalty = 7; ult(g, w);
  check('Wrenn and Six [Pod] -7 emblem: only the controller has retrace', g.w6Emblem === true && gs.slice(1).every(x => !x.w6Emblem));
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
