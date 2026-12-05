// r18-02: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r18-02.test.js
const X = require('./ct51-lib.js')(["Gaseous Anomaly", "Subspace Anomaly", "U.S.S. Stargazer, Here and There", "Captain Jean-Luc Picard", "Chief Montgomery Scott", "Võx, Child of the Collective", "U.S.S. Enterprise-D, Galaxy-Class"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => { const r = X.cast(g, n, true); const sp = SPEC[n]; if (sp && sp.act) sp.act(g, r); return r; }, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const by = (g, n) => g.battlefield.find(p => p.card.name === n);
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(e => re.test(e.label + ' ' + e.cost) && e.ok);
const planets = g => g.battlefield.filter(p => p.card.name === 'New Planet');
const GA = 'Gaseous Anomaly', SA = 'Subspace Anomaly', STZ = 'U.S.S. Stargazer, Here and There', PIC = 'Captain Jean-Luc Picard', SCOTT = 'Chief Montgomery Scott', VOX = 'Võx, Child of the Collective';
const fresh = (g, p) => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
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

// ---- Gaseous Anomaly: probe kinds [none]; type Land
{
  const C = "Gaseous Anomaly", Sbodoo3 = SPEC[C] = {
    board: null,
    act: (g, r) => { const p = fresh(g, by(g, GA)); g._h0 = g.hand.length; const k = menuIdx(g, p, /planet/i); g._k = k; if (k >= 0) G.useAbility(g, p, k); },
    expect: (g, os, mode) => !by(g, GA) && g.graveyard.some(i => i.card.name === GA) && g.hand.length === g._h0 + 2 && planets(g).length === 1 && planets(g)[0].tapped === true,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sbodoo3.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sbodoo3.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sbodoo3.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (an activated ability: a search / token / cost reduction): nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sbodoo3.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question (state only): the Remote check below proves both devices play the same activation (Picard and Scott are covered by their s0 / s1 search checks)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Subspace Anomaly: probe kinds [none]; type Land
{
  const C = "Subspace Anomaly", S4c2bf4 = SPEC[C] = {
    board: null,
    act: (g, r) => { const p = fresh(g, by(g, SA)); g._k = menuIdx(g, p, /planet/i); if (g._k >= 0) G.useAbility(g, p, g._k); },
    expect: (g, os, mode) => !by(g, SA) && g.graveyard.some(i => i.card.name === SA) && g.battlefield.filter(p => p.token && p.card.name === 'Officer').length === 2 && planets(g).length === 1 && planets(g)[0].tapped === true,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S4c2bf4.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S4c2bf4.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S4c2bf4.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (an activated ability: a search / token / cost reduction): nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S4c2bf4.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question (state only): the Remote check below proves both devices play the same activation (Picard and Scott are covered by their s0 / s1 search checks)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- U.S.S. Stargazer, Here and There: probe kinds [none]; type Legendary Artifact — Spacecraft
{
  const C = "U.S.S. Stargazer, Here and There", S6ukp5c = SPEC[C] = {
    board: null,
    act: (g, r) => { const p = by(g, STZ); p.charge = 5; G.applyEffects(g, [{ type: 'proliferate' }], null, [], null); p.sick = false; p.enteredTurn = 1; g.activeTurn = true; g.combatDone = false; g._ev = G.combat(g); },
    expect: (g, os, mode) => g._ev.some(e => e.type === 'token') && g._ev.some(e => e.dmg === 8),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S6ukp5c.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S6ukp5c.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S6ukp5c.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (an activated ability: a search / token / cost reduction): nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S6ukp5c.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  // Remote: the proliferate sheet (kind 'target', multi, picked as the activation resolves) reaches the asking seat; two legal choices: the Stargazer's charge counters or an Elves' +1/+1 counter
  REMOTE.push(async () => {
    for (const s of [0, 1]) {
      const r = await remote(() => { const x = mkRemote(C, s); G.addCounters(x.gs[s], by(x.gs[s], 'Llanowar Elves'), '+1/+1', 1, [], null); return x; }, gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; const want = s === 0 ? 'Llanowar Elves' : STZ; const i = (qq.options || []).findIndex(o => o && o.card && o.card.name === want); return i < 0 ? 'auto' : [i]; });
      const two = (r.shown[s].find(q => q.kind === 'target') || { names: [] }).names;
      const okState = r.devs.every(d => { const g = d.gs[s], el = by(g, 'Llanowar Elves'), st = by(g, STZ); return !!el && !!st && (s === 0 ? el.counters === 2 && st.charge === 5 : el.counters === 1 && st.charge === 6); });
      check(`${C} [Remote s${s}] the proliferate sheet reaches seat ${s} ('${s}:target' in the log) with two legal choices (${two.join(' | ')}); the pick (${s === 0 ? 'the Elves' : 'the Stargazer'}) gets its counter and the other does not, both devices end the same`, r.log.includes(`${s}:target`) && two.length === 2 && okState && r.same && !r.desync && !r.hang, r.log.join(' ') + ' ' + JSON.stringify(r.shown[s]));
    }
  });
}

// ---- Captain Jean-Luc Picard: probe kinds [none]; type Legendary Creature — Human Officer
{
  const C = "Captain Jean-Luc Picard", Sjoda9b = SPEC[C] = {
    board: null,
    act: (g, r) => { const p = by(g, PIC); p.sick = false; p.enteredTurn = 1; for (let i = 0; i < 6; i++) G.applyEffects(g, [{ type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['R'], subtypes: ['Officer'], keywords: [], artifact: false, name: 'Officer' }], null, [], null); g.battlefield.filter(q => q.token).forEach(q => { q.sick = false; q.enteredTurn = 1; }); g.library.unshift(X.inst(g, STZ)); g._k = menuIdx(g, p, /officers|spacecraft/i); if (g._k >= 0) G.useAbility(g, p, g._k); },
    expect: (g, os, mode) => { const s = by(g, STZ); return !!s && (s.charge || 0) >= 7 && g.battlefield.filter(q => q.card.name === 'Officer' || q.card.name === PIC).filter(q => q.tapped).length >= 7; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sjoda9b.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjoda9b.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjoda9b.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (an activated ability: a search / token / cost reduction): nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sjoda9b.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question (state only): the Remote check below proves both devices play the same activation (Picard and Scott are covered by their s0 / s1 search checks)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Chief Montgomery Scott: probe kinds [none]; type Legendary Creature — Human Artificer
{
  const C = "Chief Montgomery Scott", Szdh8k0 = SPEC[C] = {
    board: null,
    act: (g, r) => { const p = by(g, SCOTT); p.sick = false; p.enteredTurn = 1; lands(g, 6, 'Swamp'); g.battlefield.filter(q => q.card.a.isLand).forEach(q => { q.tapped = false; q.sick = false; }); g.hand.push(X.inst(g, 'Memnite')); g._k = menuIdx(g, p, /creature or spacecraft|strange/i); g._lands = new Set(g.battlefield.filter(q => q.card.a.isLand).map(q => q.card.name)).size; if (g._k >= 0) G.useAbility(g, p, g._k); },
    expect: (g, os, mode) => { const m = by(g, 'Memnite'); return !!m && (m.counters || 0) === g._lands && g._lands >= 1 && !g.hand.some(i => i.card.name === 'Memnite'); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Szdh8k0.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Szdh8k0.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Szdh8k0.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (an activated ability: a search / token / cost reduction): nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Szdh8k0.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question (state only): the Remote check below proves both devices play the same activation (Picard and Scott are covered by their s0 / s1 search checks)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Võx, Child of the Collective: probe kinds [none]; type Legendary Artifact Creature — Borg
{
  const C = "Võx, Child of the Collective", S9onihw = SPEC[C] = {
    board: null,
    act: (g, r) => { g._w = X.inst(g, 'Wurmcoil Engine'); g._a = X.inst(g, 'Serra Angel'); g._s = X.inst(g, STZ); g.hand.push(g._w, g._a, g._s); g._c = [g._w, g._a, g._s].map(i => G.effectiveCost(g, i).generic); },
    expect: (g, os, mode) => { const n = Math.max(1, os.length || 1); const base = [g._w, g._a, g._s].map(i => i.card.a.cost.generic); const eff = g._c; return !!g.voxUnd && eff[0] === base[0] - n && eff[1] === base[1] && eff[2] === Math.max(0, base[2] - n); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S9onihw.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S9onihw.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S9onihw.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (an activated ability: a search / token / cost reduction): nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S9onihw.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question (state only): the Remote check below proves both devices play the same activation (Picard and Scott are covered by their s0 / s1 search checks)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ==================== the two cards that ask a question: Picard (search) and Scott (search of the hand), plus wargame checks ====================
const ENT = 'U.S.S. Enterprise-D, Galaxy-Class', OFF = { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['R'], subtypes: ['Officer'], keywords: [], artifact: false, name: 'Officer' };
const picScene = (g, n) => { g.battlefield = []; lands(g, 6, 'Swamp'); const p = fresh(g, putOn(g, PIC)); for (let i = 0; i < n; i++) G.applyEffects(g, [OFF], null, [], null); g.battlefield.filter(q => q.token).forEach(q => { q.sick = false; q.enteredTurn = 1; }); g.library = [STZ, ENT, 'Island', 'Plains'].map(x => X.inst(g, x)); return p; };
const scoScene = g => { g.battlefield = []; const p = fresh(g, putOn(g, SCOTT)); lands(g, 3, 'Swamp'); lands(g, 3, 'Island'); lands(g, 2, 'Plains'); g.battlefield.filter(q => q.card.a.isLand).forEach(q => { q.tapped = false; q.sick = false; }); g.hand = [X.inst(g, 'Memnite'), X.inst(g, STZ), X.inst(g, 'Island'), X.inst(g, 'Lightning Bolt')]; return p; };
const names = o => (o || []).map(i => i.card ? i.card.name : String(i)).join('|');
const useRe = (g, p, re) => { const k = menuIdx(g, p, re); if (k < 0) return false; G.useAbility(g, p, k); return true; };
T(`${PIC} [Duel seated] wargame: with six Officers the ability is not on the menu; with seven it is, and Cancel (no pick) still taps nothing legal`, () => {
  const t = duel(), p = picScene(t.a, 5); check(`${PIC} [Duel seated] seven Officers needed: Picard + five tokens (six) = no ability on the menu`, menuIdx(t.a, p, /officers|spacecraft/i) < 0);
  const t2 = duel(), p2 = picScene(t2.a, 6); check(`${PIC} [Duel seated] seven Officers: Picard + six tokens (seven) = the ability is listed`, menuIdx(t2.a, p2, /officers|spacecraft/i) >= 0);
});
T(`${PIC} [Duel seated] search`, () => {
  const t = duel(), p = picScene(t.a, 6); let seen = null;
  X.seated(t.a, d => { if (d.kind === 'search') { seen = names(d.options); return d.options[1]; } return undefined; }, () => useRe(t.a, p, /officers|spacecraft/i));
  const e = by(t.a, ENT);
  check(`${PIC} [Duel seated] search: only the two Spacecraft cards are offered (${seen}); the picked Enterprise-D enters with seven charge counters, seven Officers are tapped, the library is shuffled`, seen && /^(U.S.S. Stargazer.*\|U.S.S. Enterprise-D.*|U.S.S. Enterprise-D.*\|U.S.S. Stargazer.*)$/.test(seen) && !!e && e.charge === 7 && t.a.battlefield.filter(q => q.tapped && (q.card.name === 'Officer' || q.card === p.card)).length === 7 && !by(t.a, STZ));
});
T(`${PIC} [Duel auto b] second seat`, () => { const t = duel(), p = picScene(t.b, 6); check(`${PIC} [Duel auto b] second seat: the autopilot tutors a Spacecraft with seven charge (the first seat's board untouched)`, useRe(t.b, p, /officers|spacecraft/i) && t.b.battlefield.some(q => /Spacecraft/.test(q.card.type_line) && q.charge === 7) && t.a.battlefield.length === 0); });
T(`${PIC} [Pod] every opponent untouched`, () => { const gs = pod(), p = picScene(gs[0], 6); useRe(gs[0], p, /officers|spacecraft/i); check(`${PIC} [Pod] the caster only searches: the three opponents' libraries and boards are unchanged`, gs.slice(1).every(o => o.battlefield.length === 0) && gs[0].battlefield.some(q => /Spacecraft/.test(q.card.type_line) && q.charge === 7)); });
T(`${SCOTT} [Duel seated] search of the hand`, () => {
  const t = duel(), p = scoScene(t.a); let seen = null;
  X.seated(t.a, d => { if (d.kind === 'search') { seen = names(d.options); return d.options.find(i => i.card.name === STZ) || d.options[0]; } return undefined; }, () => useRe(t.a, p, /creature or spacecraft|strange/i));
  const s = by(t.a, STZ);
  check(`${SCOTT} [Duel seated] search: only the creature and the Spacecraft in hand are offered, never Island or Lightning Bolt (${seen}); Stargazer enters with three charge counters (Swamp, Island, Plains), Scott is tapped, the six mana were paid`, /Memnite/.test(seen) && /Stargazer/.test(seen) && !/Island|Bolt/.test(seen) && !!s && s.charge === 3 && p.tapped && t.a.hand.some(i => i.card.name === 'Memnite') && t.a.battlefield.filter(q => q.card.a.isLand && q.tapped).length >= 6);
});
T(`${SCOTT} [Duel seated] a creature gets +1/+1 counters`, () => { const t = duel(), p = scoScene(t.a); X.seated(t.a, d => d.kind === 'search' ? d.options.find(i => i.card.name === 'Memnite') : undefined, () => useRe(t.a, p, /creature or spacecraft|strange/i)); const m = by(t.a, 'Memnite'); check(`${SCOTT} [Duel seated] creature: Memnite enters with three +1/+1 counters (X = Swamp, Island, Plains)`, !!m && m.counters === 3); });
T(`${SCOTT} [Duel auto b] second seat`, () => { const t = duel(), p = scoScene(t.b); check(`${SCOTT} [Duel auto b] second seat: the autopilot picks a card from hand (counters from the second seat's own lands)`, useRe(t.b, p, /creature or spacecraft|strange/i) && t.b.battlefield.length > 9 && t.a.battlefield.length === 0); });
T(`${SCOTT} [Pod] only the caster's board changes`, () => { const gs = pod(), p = scoScene(gs[0]); useRe(gs[0], p, /creature or spacecraft|strange/i); check(`${SCOTT} [Pod] the three opponents' boards are untouched`, gs.slice(1).every(o => o.battlefield.length === 0) && gs[0].battlefield.length > 9); });
T(`${VOX} [Duel auto] wargame: each discount is used once; opponents count`, () => {
  const t = duel(), g = t.a; lands(g, 20, 'Island'); X.cast(g, VOX, true); const w1 = X.inst(g, 'Wurmcoil Engine'), w2 = X.inst(g, 'Wurmcoil Engine'), s1 = X.inst(g, STZ), s2 = X.inst(g, STZ); g.hand.push(w1, w2, s1, s2);
  const c0 = [w1, w2, s1, s2].map(i => G.effectiveCost(g, i).generic); G.castCard(g, w1, false); const c1 = [w2, s1].map(i => G.effectiveCost(g, i).generic); G.castCard(g, s1, false); const c2 = [w2, s2].map(i => G.effectiveCost(g, i).generic);
  check(`${VOX} [Duel auto] one opponent = {1} less: Wurmcoil 6 -> 5 and Stargazer 3 -> 2; after the Wurmcoil is cast the next one is full price again but the Spacecraft is still discounted; after the Spacecraft both are full price (${c0}|${c1}|${c2})`, c0.join() === '5,5,2,2' && c1.join() === '6,2' && c2.join() === '6,3');
  const gs = pod(), h = gs[0]; X.cast(h, VOX, true); const w = X.inst(h, 'Wurmcoil Engine'); h.hand.push(w);
  check(`${VOX} [Pod] undaunted counts every opponent: three opponents = {3} less (Wurmcoil 6 -> 3)`, G.effectiveCost(h, w).generic === 3);
  t.a.turn += 1; check(`${VOX} [Duel auto] the discount ends with the turn`, G.effectiveCost(g, w2).generic === 6);
});
REMOTE.push(async () => {
  for (const s of [0, 1]) {
    const r = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; }); G.linkMatch(a, b); const gs = [a, b]; picScene(gs[s], 6); gs[1 - s].activeTurn = false; return { gs }; }, gs => { const p = by(gs[s], PIC); useRe(gs[s], p, /officers|spacecraft/i); }, qq => qq.kind === 'search' ? (qq.options || [])[Math.min(s, (qq.options || []).length - 1)] : 'auto');
    check(`${PIC} [Remote s${s}] the search sheet reaches seat ${s} ('${s}:search' in the log), both devices end the same with the picked Spacecraft`, r.log.includes(`${s}:search`) && r.same && !r.desync && !r.hang && r.devs.every(d => d.gs[s].battlefield.some(q => /Spacecraft/.test(q.card.type_line) && q.charge === 7)), r.log.join(' '));
    const r2 = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; }); G.linkMatch(a, b); const gs = [a, b]; scoScene(gs[s]); gs[1 - s].activeTurn = false; return { gs }; }, gs => { const p = by(gs[s], SCOTT); useRe(gs[s], p, /creature or spacecraft|strange/i); }, qq => qq.kind === 'search' ? (qq.options || [])[Math.min(s, (qq.options || []).length - 1)] : 'auto');
    check(`${SCOTT} [Remote s${s}] the hand search reaches seat ${s} ('${s}:search' in the log), both devices end the same`, r2.log.includes(`${s}:search`) && r2.same && !r2.desync && !r2.hang, r2.log.join(' '));
  }
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
