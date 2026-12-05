// r17-03: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r17-03.test.js
const X = require('./ct51-lib.js')(["Captain Kathryn Janeway", "Jean-Luc Picard, Luminary", "Data, Exploring Humanity", "Chancellor Gorkon", "Christine Chapel, Combat Medic", "Species 8472", "Deep Space Scan", "Live Long and Prosper", "Make It So", "Wastes", "Oberth-Class Starship"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast0 = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// cast = the forced cast; a card's SPEC may add pre(g) (set the scene before the cast), around(fn) (wrap the cast) and after(g) (what happens next: Gorkon dies, Data's draws), so every mode plays the whole card
const cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); const run = () => cast0(g, n); const r = SP.around ? SP.around(g, run) : run(); if (SP.after) SP.after(g); return r; };
const on = (g, n) => g.battlefield.find(p => p.card.name === n), cnt = p => p.counters || 0, L0 = g => g.library.length, names = g => new Set(g.battlefield.filter(q => q.asLand && !q.phased).map(q => q.card.name)).size;
const ch = p => (p.charge || 0) + ((p.other && p.other.charge) || 0);          // charge counters: a Station keeps them in p.charge (A1's stage rules), other permanents in p.other
const crs = g => g.battlefield.filter(q => X.isC(q));
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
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

// ---- Captain Kathryn Janeway: probe kinds [none]; type Legendary Creature — Human Officer
{
  const C = "Captain Kathryn Janeway", Slynso5 = SPEC[C] = {
    board: (g, o) => { g.library.unshift(X.inst(g, 'Serra Angel')); },
    expect: (g, os, mode) => {
      const j = on(g, C); if (!j) return false;
      let ok = cnt(j) === 1 || g.hand.some(i => i.card.a.isLand);          // she explored herself when she entered: a +1/+1 counter (a nonland on top) or a land card to hand
      g.library.unshift(X.inst(g, 'Serra Angel')); const m1 = putOn(g, 'Memnite'); ok = ok && cnt(m1) === 1;          // another creature enters, a nonland on top: it explores, +1/+1 counter
      const hl = g.hand.length; g.library.unshift(X.inst(g, 'Island')); const m2 = putOn(g, 'Memnite'); ok = ok && cnt(m2) === 0 && g.hand.length === hl + 1;          // a land on top: into hand, no counter
      g.library.unshift(X.inst(g, 'Serra Angel')); const top = g.library[0]; putOn(g, 'Sol Ring'); ok = ok && g.library[0] === top;          // a noncreature permanent does not explore: the top card is untouched
      for (const o of os) { const L = o.library.length, q = putOn(o, 'Memnite'); ok = ok && cnt(q) === 0 && o.library.length === L; }          // an opponent's creature entering does not make anything explore
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Slynso5.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Slynso5.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Slynso5.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "Janeway is a creature spell with no cast-time choice; the explore decision (keep on top or graveyard) is made when the enters trigger resolves, a 'may'-style resolution choice that has no Cancel (nothing is being cast)");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Slynso5.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["explore"];          // the question kinds a seat is asked, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Slynso5.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':explore');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:explore), it picks option ${s} (seat 0 keeps the revealed card on top, seat 1 puts it into the graveyard); both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });

}

// ---- Jean-Luc Picard, Luminary: probe kinds [none]; type Legendary Creature — Human Officer
{
  const C = "Jean-Luc Picard, Luminary", Sr7yj34 = SPEC[C] = {
    board: null,
    after: g => { putOn(g, 'Oberth-Class Starship'); putOn(g, 'Wurmcoil Engine'); G.draw(g, 1, []); },          // the Spacecraft (mana value 2: no card), then an artifact with mana value 6 (draws: the first card of the turn), then the second card: seek out
    expect: (g, os, mode) => {
      const pc = on(g, C), sp = on(g, 'Oberth-Class Starship'); if (!pc || !sp) return false;
      const others = () => crs(g).filter(q => q !== pc).reduce((t, q) => t + cnt(q), 0), oc = os.map(o => crs(o).reduce((t, q) => t + cnt(q), 0));
      let ok = others() === 1 && ch(sp) === 2 && g.hand.length >= 2;          // after(): the Wurmcoil Engine drew a card, the second card of the turn made seek out put a +1/+1 counter on one other creature of yours and two charge counters on the Spacecraft
      const h0 = g.hand.length; putOn(g, 'Sol Ring'); ok = ok && g.hand.length === h0;          // a historic permanent with mana value 1: no card
      putOn(g, 'Serra Angel'); ok = ok && g.hand.length === h0;          // not historic: nothing
      putOn(g, 'Rhystic Study'); ok = ok && g.hand.length === h0;          // an enchantment, not historic
      for (const o of os) { const h = g.hand.length; putOn(o, 'Wurmcoil Engine'); ok = ok && g.hand.length === h; }          // an opponent's historic permanent
      G.draw(g, 1, []); ok = ok && others() === 1 && ch(sp) === 2;          // the third card: nothing more
      os.forEach((o, i) => { ok = ok && crs(o).reduce((t, q) => t + cnt(q), 0) === oc[i]; });          // the opponents' creatures got none
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sr7yj34.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sr7yj34.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sr7yj34.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a creature spell with no cast-time choice; the seek-out targets are picked as the trigger goes on the stack (the \'target\' sheets in the seated list), which is not a cast');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sr7yj34.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the seek-out sheets: the creature first, then the Spacecraft
  for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sr7yj34.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: the seek-out creature sheet reaches seat ${s} (${s}:target), it picks option ${s} (seat 0 the first listed creature, seat 1 the second); both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });

}

// ---- Data, Exploring Humanity: probe kinds [none]; type Legendary Artifact Creature — Android Scientist
{
  const C = "Data, Exploring Humanity", Swd17ka = SPEC[C] = {
    board: null,
    after: g => { [['Island'], ['Island'], ['Sol Ring'], ['Island'], ['Mind Stone']].reverse().forEach(([n]) => g.library.unshift(X.inst(g, n))); const ev = []; G.draw(g, 1, ev); G.draw(g, 1, ev); G.draw(g, 1, ev); G.sba(g, ev); },
    expect: (g, os, mode) => {
      const d = on(g, C); if (!d) return false;          // after(): five known cards were put on top (Island, Island, Sol Ring, Island, Mind Stone), two cards drawn, then a third
      const has = n => g.battlefield.some(q => q.card.name === n) || g.hand.some(i => i.card.name === n);
      let ok = has('Sol Ring') && g.library.some(i => i.card.name === 'Mind Stone') && !has('Mind Stone');          // the second draw discovered 4: Sol Ring came out (cast or into hand); the third draw discovered nothing: Mind Stone is still in the library
      ok = ok && g.hand.filter(i => i.card.name === 'Island').length >= 3;          // all three draws were Islands
      for (const o of os) { const L = o.library.length; G.draw(o, 2, []); ok = ok && o.library.length === L - 2; }          // an opponent's second draw does not discover (this is your seek out)
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Swd17ka.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Swd17ka.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Swd17ka.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "a creature spell with no cast-time choice; discover 4 puts the free cast or hand pick to the autopilot's default in every mode (no sheet is asked)");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Swd17ka.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "discover 4 asks a seated person nothing in any mode here (the free cast or hand pick takes the autopilot's default): no sheet to route; the n/a check below proves both devices play the same two draws and the same discover");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Chancellor Gorkon: probe kinds [none]; type Legendary Creature — Klingon Noble
{
  const C = "Chancellor Gorkon", S1tkgg2 = SPEC[C] = {
    board: null,
    after: g => { const k = on(g, C); if (!k) return; k.dmg = 99; const ev = []; G.sba(g, ev); G.flushLeaves(g, ev); },
    expect: (g, os, mode) => {
      const k = g.graveyard.find(i => i.card.name === C); if (!k) return false;          // after(): Gorkon was destroyed
      if (!os.length) return !on(g, C);          // no opponent: nothing to exile, no throw
      const ex = os.reduce((t, o) => t.concat(o.exile.filter(i => i.card.a.isCreature)), []);
      return ex.length === 2 && ex.every(i => ['Serra Angel', 'Wurmcoil Engine'].includes(i.card.name)) && g.exile.length === 0;          // exactly two of the opponents' creatures are exiled (the two threats, whoever controls them), nothing of yours
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S1tkgg2.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S1tkgg2.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S1tkgg2.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "the two targets are picked as the dies trigger goes on the stack (the 'target' sheets in the seated list above), which is not a cast, so there is no cast to back out; a creature spell with no cast-time choice");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S1tkgg2.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  T(`${C} [Duel auto a] up to two`, () => {          // "up to two": one legal target exiles that one; none is fine; a third creature stays
    const s1 = duel(); putOn(s1.b, 'Serra Angel'); cast(s1.a, C); check(`${C} [Duel auto a] up to two: with one opposing creature, that one is exiled and Gorkon is in the graveyard`, !on(s1.a, C) && s1.a.graveyard.some(x => x.card.name === C) && crs(s1.b).length === 0 && s1.b.exile.some(x => x.card.name === 'Serra Angel'));
    const s0 = duel(); cast(s0.a, C); check(`${C} [Duel auto a] up to two: with no opposing creature nothing is exiled, no throw`, !on(s0.a, C) && s0.a.graveyard.some(x => x.card.name === C) && s0.b.exile.length === 0);
    const s3 = duel(); putOn(s3.b, 'Serra Angel'); putOn(s3.b, 'Wurmcoil Engine'); putOn(s3.b, 'Llanowar Elves'); cast(s3.a, C); check(`${C} [Duel auto a] up to two: never more than two (three opposing creatures, one stays)`, s3.b.exile.filter(x => x.card.a.isCreature).length === 2 && crs(s3.b).length === 1);
  });
  const SEQ = ["target"];          // the question kinds a seat is asked, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => S1tkgg2.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s} (each seat picks a different first exile target); both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });

}

// ---- Christine Chapel, Combat Medic: probe kinds [none]; type Legendary Creature — Human Doctor
{
  const C = "Christine Chapel, Combat Medic", Skbtgbx = SPEC[C] = {
    board: (g, o) => { lands(o, 3, 'Wastes'); },
    expect: (g, os, mode) => {
      const c = on(g, C); if (!c) return false;
      const n = names(g); let ok = g.life === 40 + n && cnt(c) === 2;          // gains life equal to the number of differently named lands (opponents' lands do not count); then two +1/+1 counters from "whenever you gain life"
      const l0 = g.life; lands(g, 3, 'Forest'); ok = ok && g.life === l0;          // lands that enter later gain nothing (it is an enters trigger)
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Skbtgbx.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Skbtgbx.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Skbtgbx.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a creature spell with no cast-time choice; the life-gain trigger asks nothing');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Skbtgbx.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, 'no seat is asked anything (life gain and counters are automatic): no sheet to route; the n/a check below proves both devices play the same cast');
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Species 8472: probe kinds [none]; type Creature — Insect Beast
{
  const C = "Species 8472", S8vbj6q = SPEC[C] = {
    board: (g, o) => { lands(o, 3, 'Wastes'); },
    expect: (g, os, mode) => {
      const c = on(g, C); if (!c) return false;
      const n = names(g); let ok = g.life === 40 + n && cnt(c) === 0;          // gains life equal to the number of differently named lands (opponents' lands do not count); no counters
      const l0 = g.life; lands(g, 3, 'Forest'); ok = ok && g.life === l0;
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S8vbj6q.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S8vbj6q.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S8vbj6q.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a creature spell with no cast-time choice; the life-gain trigger asks nothing');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S8vbj6q.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, 'no seat is asked anything (life gain is automatic): no sheet to route; the n/a check below proves both devices play the same cast');
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Deep Space Scan: probe kinds [none]; type Sorcery
{
  const C = "Deep Space Scan", Senyo58 = SPEC[C] = {
    board: (g, o) => { lands(o, 3, 'Wastes'); },
    expect: (g, os, mode) => {
      const n = names(g); let ok = g.hand.length === n && n >= 2 && g.noMaxHandTurn === g.turn;          // draws X (the differently named lands you control), no maximum hand size this turn
      for (const o of os) ok = ok && o.noMaxHandTurn !== o.turn && o.hand.length === 0;          // an opponent draws nothing
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Senyo58.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Senyo58.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Senyo58.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a sorcery with no target and no choice: draw X and no maximum hand size ask nothing');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Senyo58.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, 'no seat is asked anything: no sheet to route; the n/a check below proves both devices play the same cast and draws');
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Live Long and Prosper: probe kinds [none]; type Sorcery
{
  const C = "Live Long and Prosper", Spw75yv = SPEC[C] = {
    board: null,
    pre: g => { g.life = 15; for (let i = 0; i < 4; i++) g.hand.push(X.inst(g, 'Island')); },
    expect: (g, os, mode) => {
      let ok = g.life === 30 && g.hand.length === 8 && g.noMaxHandTurn === g.turn;          // pre(): 15 life, 4 cards in hand: life doubled to 30, four more cards drawn, no maximum hand size
      for (const o of os) ok = ok && o.life === 40 && o.hand.length === 0;          // the opponents are untouched
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Spw75yv.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Spw75yv.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Spw75yv.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a sorcery with no target and no choice: double life, draw and no maximum hand size ask nothing');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Spw75yv.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, 'no seat is asked anything: no sheet to route; the n/a check below proves both devices play the same cast and draws');
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Make It So: probe kinds [mode], first mode with 2 options, cast-time true; type Sorcery
{
  const C = "Make It So", Shhu9eu = SPEC[C] = {
    board: (g, o) => { const e = on(g, 'Llanowar Elves'); if (e) e.tapped = true; },
    around: (g, run) => { const f = X.by(C).a.spellFx.find(x => x.type === 'modal'), keep = f.modes; if (!g.ask && !SPEC[C].noForce) f.modes = [keep[0]]; try { return run(); } finally { f.modes = keep; } },
    expect: (g, os, mode) => {
      const e = on(g, 'Llanowar Elves'), tok = crs(g).some(q => q.token && q.card.name === 'Officer'); if (!e && mode !== 'practice') return false;
      const m1 = mode === 'remote' ? !tok : true;          // a remote seat may pick either mode (seat 0 the first listed, seat 1 the second): both draw two
      let ok = g.hand.length === 2;
      if (mode === 'practice') ok = ok && !tok;          // practice: only mode 1 is on offer (see around)
      else if (mode === 'remote') ok = ok && (tok ? !e.tapped === false : !e.tapped);          // mode 2: an Officer token; mode 1: the tapped Llanowar Elves untaps
      else ok = ok && !tok && !e.tapped;          // mode 1: untap target permanent you control (the Elves), draw two
      return ok;
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Shhu9eu.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Shhu9eu.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Shhu9eu.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); SPEC[C].noForce = true; cast(p1.a, C); SPEC[C].noForce = false; const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["mode"];
  { const t = duel(); board(t.a, t.b); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Shhu9eu.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); SPEC[C].noForce = true; cast(a[0], C); SPEC[C].noForce = false; const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Shhu9eu.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
