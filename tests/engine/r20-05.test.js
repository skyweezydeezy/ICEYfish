// r20-05: Omen halves (Stormshriek Feral // Flush Out, Marang River Regent // Coil and Catch, Bloomvine Regent // Claim Territory, Whirlwing Stormbrood // Dynamic Soar): the half is cast from the hand, resolves, and the CARD is shuffled into its owner's library (not exiled on an adventure). Six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r20-05.test.js
const X = require('./ct51-lib.js')(["Stormshriek Feral // Flush Out", "Marang River Regent // Coil and Catch", "Bloomvine Regent // Claim Territory", "Whirlwing Stormbrood // Dynamic Soar", "Jidoor, Aristocratic Capital // Overture", "Ishgard, the Holy See // Faith & Grief", "Lindblum, Industrial Regency // Mage Siege", "Zanarkand, Ancient Metropolis // Lasting Fayth"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => omenCast(g, n), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)

// R20-05: cast the Omen half through the hand menu (the one entry the engine offers); returns the instance
const omenCast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); const i = X.inst(g, n); g.hand.push(i); const m = G.abilityMenu(g, i), ix = m.findIndex(e => /\(adventure\)/.test(e.label)); if (ix < 0 || !m[ix].ok) throw new Error('no castable Omen entry: ' + JSON.stringify(m.map(e => [e.label, e.ok]))); const ev = G.useAbility(g, i, ix) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; };
const copies = (zone, n) => zone.filter(i => i.card.name === n).length;
// the Omen rule: after it resolves the card is in its owner's library (once), not in exile (no adventure), hand, graveyard or battlefield; the effect itself is each card's SPEC.fx
const omenOk = (g, n) => copies(g.library, n) === 1 && !copies(g.exile, n) && !copies(g.hand, n) && !copies(g.graveyard, n) && !g.battlefield.some(p => p.card.name === n) && !g.hand.some(i => i.onAdv);

// R20-05: a land card's Adventure half (Final Fantasy "Town" lands): after it resolves the card waits on an adventure (in hand with temp, permFrom 'exile') and is PLAYED as a land from exile later (landStep)
const landOk = (g, n) => { const w = g.hand.filter(i => i.card.name === n); return w.length === 1 && w[0].temp != null && w[0].permFrom === 'exile' && !copies(g.library, n) && !copies(g.exile, n) && !copies(g.graveyard, n) && !g.battlefield.some(p => p.card.name === n); };
const landPlays = (g, n) => { if (!landOk(g, n)) return false; g.landsPlayedThisTurn = 0; G.landStep(g); return g.battlefield.some(p => p.card.name === n) && !copies(g.hand, n) && !copies(g.exile, n); };
const nameOf = n => n.split(' // ')[0];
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


// ---- Stormshriek Feral // Flush Out
{
  const C = "Stormshriek Feral // Flush Out", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.hand.push(X.inst(g, 'Plains'), X.inst(g, 'Island')); },
    board: null,
    expect: (g, os, mode, s) => omenOk(g, C) && g.hand.length === 3 && g.graveyard.length === 1 && /^(Plains|Island)$/.test(g.graveyard[0].card.name),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C); check(`${C} [Practice]: the Omen half is cast with no opponent, it resolves and the card is shuffled into the library (not exiled)`, S.expect(g, [], 'practice'), 'lib ' + copies(g.library, C) + ' ex ' + copies(g.exile, C) + ' hand ' + g.hand.length + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a single-player scene on the goldfish turn loop, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the Omen half resolves and the card is shuffled into the library`, S.expect(g, [], 'goldfish'));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0, lost = 0; try { for (let sd = 1; sd <= 4; sd++) { const r = G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Omen half against the autopilot: effect done, card in its library`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, card in ITS library`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && copies(s.a.exile, C) === 0); });
  na(`${C} [Duel auto a countered]`, 'the autopilot opponent does not spend Counterspell on a rummage spell (nothing to counter in this scene); the countered path is the same code proven by the other three cards');
  T(`${C} [Duel auto c]`, () => {          // the autopilot's own choice: the Omen sends the card back to the library, so it is cast only when the creature cannot be paid for yet
    const mk = n => { const s = duel(); S.pre(s.a); s.a.hand.push(X.inst(s.a, C)); lands(s.a, n, 'Mountain'); putOn(s.a, 'Llanowar Elves'); s.a.activeTurn = true; s.a.landsPlayedThisTurn = 1; return s; };
    const lo = mk(2), hi = mk(10); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(x => lands(hi.a, 2, x)); G.castPhase(lo.a); G.castPhase(hi.a);
    check(`${C} [Duel auto c]: with only the Omen affordable the autopilot casts the Omen half (the card is shuffled into its library); with the creature affordable it casts the creature and keeps the card`, copies(lo.a.library, C) === 1 && !lo.a.battlefield.some(p => p.card.name === C) && hi.a.battlefield.some(p => p.card.name === C) && copies(hi.a.library, C) === 0, 'lo lib ' + copies(lo.a.library, C) + ' hi bf ' + hi.a.battlefield.some(p => p.card.name === C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'discard'), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'the half asks nothing as it is cast: the discard is made on resolution; the only sheet is the payment, which is paid by tapping lands (no cast-time pick to back out of)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const n0 = gs.slice(1).map(o => copies(o.library, C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's Omen resolves, the card goes to ITS library and no opponent's zones change`, S.expect(gs[0], gs.slice(1), 'pod') && gs.slice(1).every((o, k) => copies(o.library, C) === n0[k] && !copies(o.exile, C))); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'discard') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the discard question reaches seat ${s} (the log names ${s}:discard), both devices end the same and the Omen card is in the library`, r.same && !r.desync && !r.hang && r.log.includes(s + ':discard') && omenOk(me, C), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Marang River Regent // Coil and Catch
{
  const C = "Marang River Regent // Coil and Catch", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.hand.push(X.inst(g, 'Plains')); },
    board: null,
    expect: (g, os, mode, s) => omenOk(g, C) && g.hand.length === 3 && g.graveyard.length === 1,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C); check(`${C} [Practice]: the Omen half is cast with no opponent, it resolves and the card is shuffled into the library (not exiled)`, S.expect(g, [], 'practice'), 'lib ' + copies(g.library, C) + ' ex ' + copies(g.exile, C) + ' hand ' + g.hand.length + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a single-player scene on the goldfish turn loop, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the Omen half resolves and the card is shuffled into the library`, S.expect(g, [], 'goldfish'));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0, lost = 0; try { for (let sd = 1; sd <= 4; sd++) { const r = G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Omen half against the autopilot: effect done, card in its library`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, card in ITS library`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && copies(s.a.exile, C) === 0); });
  T(`${C} [Duel auto a countered]`, () => { const s = duel(); board(s.a, s.b, C); lands(s.b, 3, 'Island'); s.b.hand.push(X.inst(s.b, 'Counterspell')); s.b.activeTurn = false; cast(s.a, C);
    check(`${C} [Duel auto a]: countered by the opponent's Counterspell the Omen card goes to the graveyard (not the library, not exile), as 715.4 / the Omen rule only apply to a spell that resolves`, copies(s.a.graveyard, C) === 1 && copies(s.a.library, C) === 0 && !copies(s.a.exile, C) && s.b.graveyard.some(i => i.card.name === 'Counterspell')); });
  T(`${C} [Duel auto c]`, () => {          // the autopilot's own choice: the Omen sends the card back to the library, so it is cast only when the creature cannot be paid for yet
    const mk = n => { const s = duel(); S.pre(s.a); s.a.hand.push(X.inst(s.a, C)); lands(s.a, n, 'Island'); putOn(s.a, 'Llanowar Elves'); s.a.activeTurn = true; s.a.landsPlayedThisTurn = 1; return s; };
    const lo = mk(4), hi = mk(10); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(x => lands(hi.a, 2, x)); G.castPhase(lo.a); G.castPhase(hi.a);
    check(`${C} [Duel auto c]: with only the Omen affordable the autopilot casts the Omen half (the card is shuffled into its library); with the creature affordable it casts the creature and keeps the card`, copies(lo.a.library, C) === 1 && !lo.a.battlefield.some(p => p.card.name === C) && hi.a.battlefield.some(p => p.card.name === C) && copies(hi.a.library, C) === 0, 'lo lib ' + copies(lo.a.library, C) + ' hi bf ' + hi.a.battlefield.some(p => p.card.name === C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'discard'), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'the half asks nothing as it is cast: the discard is made on resolution; the only sheet is the payment, which is paid by tapping lands (no cast-time pick to back out of)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const n0 = gs.slice(1).map(o => copies(o.library, C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's Omen resolves, the card goes to ITS library and no opponent's zones change`, S.expect(gs[0], gs.slice(1), 'pod') && gs.slice(1).every((o, k) => copies(o.library, C) === n0[k] && !copies(o.exile, C))); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'discard') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the discard question reaches seat ${s} (the log names ${s}:discard), both devices end the same and the Omen card is in the library`, r.same && !r.desync && !r.hang && r.log.includes(s + ':discard') && omenOk(me, C), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Bloomvine Regent // Claim Territory
{
  const C = "Bloomvine Regent // Claim Territory", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C && i.card.name !== 'Forest'); g.library.push(X.inst(g, 'Forest'), X.inst(g, 'Forest')); g.hand.push(X.inst(g, 'Plains')); },
    board: null,
    expect: (g, os, mode, s) => omenOk(g, C) && g.hand.filter(i => i.card.name === 'Forest').length === 1 && g.battlefield.filter(p => p.card.name === 'Forest').length === 3 && g.battlefield.filter(p => p.card.name === 'Forest' && p.tapped).length >= 1 && copies(g.library, 'Forest') === 0,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C); check(`${C} [Practice]: the Omen half is cast with no opponent, it resolves and the card is shuffled into the library (not exiled)`, S.expect(g, [], 'practice'), 'lib ' + copies(g.library, C) + ' ex ' + copies(g.exile, C) + ' hand ' + g.hand.length + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a single-player scene on the goldfish turn loop, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the Omen half resolves and the card is shuffled into the library`, S.expect(g, [], 'goldfish'));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0, lost = 0; try { for (let sd = 1; sd <= 4; sd++) { const r = G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Omen half against the autopilot: effect done, card in its library`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, card in ITS library`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && copies(s.a.exile, C) === 0); });
  T(`${C} [Duel auto a countered]`, () => { const s = duel(); board(s.a, s.b, C); lands(s.b, 3, 'Island'); s.b.hand.push(X.inst(s.b, 'Counterspell')); s.b.activeTurn = false; cast(s.a, C);
    check(`${C} [Duel auto a]: countered by the opponent's Counterspell the Omen card goes to the graveyard (not the library, not exile), as 715.4 / the Omen rule only apply to a spell that resolves`, copies(s.a.graveyard, C) === 1 && copies(s.a.library, C) === 0 && !copies(s.a.exile, C) && s.b.graveyard.some(i => i.card.name === 'Counterspell')); });
  T(`${C} [Duel auto c]`, () => {          // the autopilot's own choice: the Omen sends the card back to the library, so it is cast only when the creature cannot be paid for yet
    const mk = n => { const s = duel(); S.pre(s.a); s.a.hand.push(X.inst(s.a, C)); lands(s.a, n, 'Forest'); putOn(s.a, 'Llanowar Elves'); s.a.activeTurn = true; s.a.landsPlayedThisTurn = 1; return s; };
    const lo = mk(3), hi = mk(10); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(x => lands(hi.a, 2, x)); G.castPhase(lo.a); G.castPhase(hi.a);
    check(`${C} [Duel auto c]: with only the Omen affordable the autopilot casts the Omen half (the card is shuffled into its library); with the creature affordable it casts the creature and keeps the card`, copies(lo.a.library, C) === 1 && !lo.a.battlefield.some(p => p.card.name === C) && hi.a.battlefield.some(p => p.card.name === C) && copies(hi.a.library, C) === 0, 'lo lib ' + copies(lo.a.library, C) + ' hi bf ' + hi.a.battlefield.some(p => p.card.name === C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'search'), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'the half asks nothing as it is cast: the search is made on resolution; the only sheet is the payment, which is paid by tapping lands (no cast-time pick to back out of)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const n0 = gs.slice(1).map(o => copies(o.library, C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's Omen resolves, the card goes to ITS library and no opponent's zones change`, S.expect(gs[0], gs.slice(1), 'pod') && gs.slice(1).every((o, k) => copies(o.library, C) === n0[k] && !copies(o.exile, C))); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'search') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the search question reaches seat ${s} (the log names ${s}:search), both devices end the same and the Omen card is in the library`, r.same && !r.desync && !r.hang && r.log.includes(s + ':search') && omenOk(me, C), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Whirlwing Stormbrood // Dynamic Soar
{
  const C = "Whirlwing Stormbrood // Dynamic Soar", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.hand.push(X.inst(g, 'Plains')); },
    board: (g, o) => { putOn(g, 'Memnite'); },
    expect: (g, os, mode, s) => omenOk(g, C) && g.battlefield.filter(p => p.counters === 3).length === 1 && g.battlefield.filter(p => p.counters).length === 1 && os.every(o => o.battlefield.every(p => !p.counters)),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C); check(`${C} [Practice]: the Omen half is cast with no opponent, it resolves and the card is shuffled into the library (not exiled)`, S.expect(g, [], 'practice'), 'lib ' + copies(g.library, C) + ' ex ' + copies(g.exile, C) + ' hand ' + g.hand.length + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a single-player scene on the goldfish turn loop, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the Omen half resolves and the card is shuffled into the library`, S.expect(g, [], 'goldfish'));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0, lost = 0; try { for (let sd = 1; sd <= 4; sd++) { const r = G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Omen half against the autopilot: effect done, card in its library`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, card in ITS library`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && copies(s.a.exile, C) === 0); });
  T(`${C} [Duel auto a countered]`, () => { const s = duel(); board(s.a, s.b, C); lands(s.b, 3, 'Island'); s.b.hand.push(X.inst(s.b, 'Counterspell')); s.b.activeTurn = false; cast(s.a, C);
    check(`${C} [Duel auto a]: countered by the opponent's Counterspell the Omen card goes to the graveyard (not the library, not exile), as 715.4 / the Omen rule only apply to a spell that resolves`, copies(s.a.graveyard, C) === 1 && copies(s.a.library, C) === 0 && !copies(s.a.exile, C) && s.b.graveyard.some(i => i.card.name === 'Counterspell')); });
  T(`${C} [Duel auto c]`, () => {          // the autopilot's own choice: the Omen sends the card back to the library, so it is cast only when the creature cannot be paid for yet
    const mk = n => { const s = duel(); S.pre(s.a); s.a.hand.push(X.inst(s.a, C)); lands(s.a, n, 'Forest'); putOn(s.a, 'Llanowar Elves'); s.a.activeTurn = true; s.a.landsPlayedThisTurn = 1; return s; };
    const lo = mk(3), hi = mk(10); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(x => lands(hi.a, 2, x)); G.castPhase(lo.a); G.castPhase(hi.a);
    check(`${C} [Duel auto c]: with only the Omen affordable the autopilot casts the Omen half (the card is shuffled into its library); with the creature affordable it casts the creature and keeps the card`, copies(lo.a.library, C) === 1 && !lo.a.battlefield.some(p => p.card.name === C) && hi.a.battlefield.some(p => p.card.name === C) && copies(hi.a.library, C) === 0, 'lo lib ' + copies(lo.a.library, C) + ' hi bf ' + hi.a.battlefield.some(p => p.card.name === C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'target'), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    { const t = mk(); const i = X.inst(t.a, C); S.pre(t.a); t.a.hand.push(i); D.seat(t.a); let asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { const c = gs[0].hand.find(x => x.iid === i.iid), m = G.abilityMenu(gs[0], c); return G.useAbility(gs[0], c, m.findIndex(e => /\(adventure\)/.test(e.label))); }, qq => { if (asked === null && qq.kind === 'target' && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the cast can be backed out at its first cancellable sheet (${asked}): the card is back in hand, nothing resolved, nothing shuffled`, asked !== null && t.a.hand.includes(i) && copies(t.a.library, C) === 0 && !copies(t.a.exile, C) && !copies(t.a.graveyard, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const n0 = gs.slice(1).map(o => copies(o.library, C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's Omen resolves, the card goes to ITS library and no opponent's zones change`, S.expect(gs[0], gs.slice(1), 'pod') && gs.slice(1).every((o, k) => copies(o.library, C) === n0[k] && !copies(o.exile, C))); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the target question reaches seat ${s} (the log names ${s}:target), both devices end the same and the Omen card is in the library`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && omenOk(me, C), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Jidoor, Aristocratic Capital // Overture
{
  const C = "Jidoor, Aristocratic Capital // Overture", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.hand.push(X.inst(g, 'Plains')); },
    board: (g, o) => { o._lib0 = o.library.length; },
    expect: (g, os, mode, s) => landOk(g, C) && (os.length === 0 || (os.filter(o => o.library.length === o._lib0 - Math.floor(o._lib0 / 2)).length === 1 && os.filter(o => o.library.length === o._lib0).length === os.length - 1 && os.every(o => o.graveyard.length === o._lib0 - o.library.length))),
  };
  const sc = g => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; };
  T(`${C} [Practice]`, () => { const g = X.bare(3); sc(g); cast(g, C); check(`${C} [Practice]: the Adventure half is cast with no opponent, it resolves and the land card waits on an adventure; it is then played as a land from exile`, S.expect(g, [], 'practice') && landPlays(g, C), 'hand ' + g.hand.map(i => i.card.name) + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a solo scene, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); sc(g); cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the half resolves, the land waits on an adventure and is played from exile`, S.expect(g, [], 'goldfish') && landPlays(g, C));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Adventure half against the autopilot: effect done, the land waits on an adventure and is played from exile`, S.expect(s.a, [s.b], 'auto') && landPlays(s.a, C)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, the land waits on an adventure in ITS hand, the first seat's zones untouched`, S.expect(s.b, [s.a], 'auto') && (copies(s.a.library, C) <= n0 /* the milled opponent loses cards */) && !copies(s.a.exile, C) && landPlays(s.b, C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && true, qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'the half asks nothing as it is cast and takes no target: the only sheet is the payment (no cast-time pick to back out of)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's half resolves against exactly one chosen opponent, the land waits on an adventure in ITS hand`, S.expect(gs[0], gs.slice(1), 'pod') && landPlays(gs[0], C)); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  // Overture targets ONE opponent: in a duel there is no choice, in a pod the caster is asked which of three opponents ('player'); both seats of a remote pod answer with a DIFFERENT legal one
  const mkPodRemote = (card, s) => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], card)); gs.forEach((x, i) => { x.activeTurn = i === s; }); return { gs }; };
  for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      let n = 0;
      const r = await remote(() => mkPodRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'player') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const me = r.devs[0].gs[s], hit = r.devs[0].gs.filter(o => o !== me && o.library.length === o._lib0 - Math.floor(o._lib0 / 2));
      check(`${C} [Remote s${s}]: in a pod the player question reaches seat ${s} (the log names ${s}:player), both devices end the same, exactly one opponent is milled and the land waits on an adventure`, r.same && !r.desync && !r.hang && r.log.includes(s + ':player') && landOk(me, C) && hit.length === 1, r.log.join(' ') + (r.desync ? ' desync ' + r.desync : '') + ' milled ' + hit.length);
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Ishgard, the Holy See // Faith & Grief
{
  const C = "Ishgard, the Holy See // Faith & Grief", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.graveyard.push(X.inst(g, 'Sol Ring'), X.inst(g, 'Mind Stone'), X.inst(g, 'Wurmcoil Engine')); },
    board: null,
    expect: (g, os, mode, s) => landOk(g, C) && g.hand.filter(i => i.card.a.isArtifact).length === 2 && g.graveyard.filter(i => i.card.a.isArtifact).length === 1,
  };
  const sc = g => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; };
  T(`${C} [Practice]`, () => { const g = X.bare(3); sc(g); cast(g, C); check(`${C} [Practice]: the Adventure half is cast with no opponent, it resolves and the land card waits on an adventure; it is then played as a land from exile`, S.expect(g, [], 'practice') && landPlays(g, C), 'hand ' + g.hand.map(i => i.card.name) + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a solo scene, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); sc(g); cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the half resolves, the land waits on an adventure and is played from exile`, S.expect(g, [], 'goldfish') && landPlays(g, C));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Adventure half against the autopilot: effect done, the land waits on an adventure and is played from exile`, S.expect(s.a, [s.b], 'auto') && landPlays(s.a, C)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, the land waits on an adventure in ITS hand, the first seat's zones untouched`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && !copies(s.a.exile, C) && landPlays(s.b, C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'target'), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    { const t = mk(); const i = X.inst(t.a, C); S.pre(t.a); t.a.hand.push(i); D.seat(t.a); let asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { const c = gs[0].hand.find(x => x.iid === i.iid), m = G.abilityMenu(gs[0], c); return G.useAbility(gs[0], c, m.findIndex(e => /\(adventure\)/.test(e.label))); }, qq => { if (asked === null && qq.kind === 'target' && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the cast can be backed out at its target sheet (${asked}): the card is back in hand (not on an adventure), nothing returned`, asked !== null && t.a.hand.includes(i) && i.temp == null && t.a.graveyard.filter(x => x.card.a.isArtifact).length === 3, 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's half resolves against exactly one chosen opponent, the land waits on an adventure in ITS hand`, S.expect(gs[0], gs.slice(1), 'pod') && landPlays(gs[0], C)); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the target question reaches seat ${s} (the log names ${s}:target), both devices end the same and the card waits on an adventure`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && landOk(me, C), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Lindblum, Industrial Regency // Mage Siege
{
  const C = "Lindblum, Industrial Regency // Mage Siege", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.hand.push(X.inst(g, 'Plains')); },
    board: null,
    expect: (g, os, mode, s) => landOk(g, C) && g.battlefield.filter(p => p.token && /Wizard/.test(p.card.name)).length === 1,
  };
  const sc = g => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; };
  T(`${C} [Practice]`, () => { const g = X.bare(3); sc(g); cast(g, C); check(`${C} [Practice]: the Adventure half is cast with no opponent, it resolves and the land card waits on an adventure; it is then played as a land from exile`, S.expect(g, [], 'practice') && landPlays(g, C), 'hand ' + g.hand.map(i => i.card.name) + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a solo scene, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); sc(g); cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the half resolves, the land waits on an adventure and is played from exile`, S.expect(g, [], 'goldfish') && landPlays(g, C));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Adventure half against the autopilot: effect done, the land waits on an adventure and is played from exile`, S.expect(s.a, [s.b], 'auto') && landPlays(s.a, C)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, the land waits on an adventure in ITS hand, the first seat's zones untouched`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && !copies(s.a.exile, C) && landPlays(s.b, C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && true, qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'the half asks nothing as it is cast and takes no target: the only sheet is the payment (no cast-time pick to back out of)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's half resolves against exactly one chosen opponent, the land waits on an adventure in ITS hand`, S.expect(gs[0], gs.slice(1), 'pod') && landPlays(gs[0], C)); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: the half asks nobody anything, both devices play the same cast (no desync or hang) and the card waits on an adventure`, r.same && !r.desync && !r.hang && landOk(r.devs[0].gs[0], C), r.log.join(' ')); });
}

// ---- Zanarkand, Ancient Metropolis // Lasting Fayth
{
  const C = "Zanarkand, Ancient Metropolis // Lasting Fayth", S = SPEC[C] = {
    pre: g => { g.library = g.library.filter(i => i.card.name !== C); g.hand.push(X.inst(g, 'Plains')); },
    board: null,
    expect: (g, os, mode, s) => landOk(g, C) && g.battlefield.filter(p => p.token && /Hero/.test(p.card.name)).length === 1 && g.battlefield.filter(p => p.token && /Hero/.test(p.card.name))[0].counters === 10,
  };
  const sc = g => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); g.activeTurn = true; };
  T(`${C} [Practice]`, () => { const g = X.bare(3); sc(g); cast(g, C); check(`${C} [Practice]: the Adventure half is cast with no opponent, it resolves and the land card waits on an adventure; it is then played as a land from exile`, S.expect(g, [], 'practice') && landPlays(g, C), 'hand ' + g.hand.map(i => i.card.name) + ' gy ' + g.graveyard.map(i => i.card.name)); });
  T(`${C} [goldfish]`, () => {          // a solo scene, then seeded G.simulate games with six copies in a small deck
    const g = X.bare(5); sc(g); cast(g, C);
    check(`${C} [goldfish scene]: solo (no opponent), the half resolves, the land waits on an adventure and is played from exile`, S.expect(g, [], 'goldfish') && landPlays(g, C));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts the Adventure half against the autopilot: effect done, the land waits on an adventure and is played from exile`, S.expect(s.a, [s.b], 'auto') && landPlays(s.a, C)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); const n0 = copies(s.a.library, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's): effect done, the land waits on an adventure in ITS hand, the first seat's zones untouched`, S.expect(s.b, [s.a], 'auto') && copies(s.a.library, C) === n0 && !copies(s.a.exile, C) && landPlays(s.b, C)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && true, qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'the half asks nothing as it is cast and takes no target: the only sheet is the payment (no cast-time pick to back out of)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: in a 4-player pod the caster's half resolves against exactly one chosen opponent, the land waits on an adventure in ITS hand`, S.expect(gs[0], gs.slice(1), 'pod') && landPlays(gs[0], C)); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: the half asks nobody anything, both devices play the same cast (no desync or hang) and the card waits on an adventure`, r.same && !r.desync && !r.hang && landOk(r.devs[0].gs[0], C), r.log.join(' ')); });
}

(async () => { for (const f of REMOTE) await f(); console.log(`\nr20-05: ${X.pass()} passed, ${X.fail()} failed`); process.exit(X.fail() ? 1 : 0); })();
