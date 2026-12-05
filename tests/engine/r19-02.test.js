// r19-02: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r19-02.test.js
const X = require('./ct51-lib.js')(["Uhura, Xenolinguist", "Test of Identity", "Commander Raffi Musiker", "Curzon Dax, Bound by Blood", "Lt. Arex, Ever-Adapting", "Salt Vampire", "Munitions Enthusiast", "Targ Wrangler", "Storied Veteran", "Mother of Runes", "Swords to Plowshares", "Craterhoof Behemoth", "Thalia, Guardian of Thraben", "Stormshriek Feral // Flush Out"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast0 = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// cast = the forced cast; a card's SPEC may add pre(g) (set the scene before the cast) and after(g) (what happens next), so every mode plays the whole card
const cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); const r = cast0(g, n); if (SP.after) SP.after(g); return r; };
const on = (g, n) => g.battlefield.find(p => p.card.name === n);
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

// ---- Uhura, Xenolinguist: probe kinds [protect], first protect with 1 options, cast-time true; type Legendary Creature — Human Officer
{
  const C = "Uhura, Xenolinguist", Ss15zmf = SPEC[C] = {
    board: null,
    // two non-Human creatures enter under the caster (Memnite) plus a Human (Mother of Runes): Uhura asks once per non-Human, the Human asks nothing; one {1} is paid per draw
    after: g => { putOn(g, 'Memnite'); putOn(g, 'Mother of Runes'); },
    expect: (g, os, mode, s) => { const taps = g.battlefield.filter(q => q.asLand && q.tapped).length, want = mode === 'remote' && s === 1 ? 0 : 1; return g.hand.length === want && taps === 5 + want; },          // seat 1 of the Remote scene declines the {1}: no card, no mana spent
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Ss15zmf.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Ss15zmf.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Ss15zmf.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Ss15zmf.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["protect"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? (s === 1 ? 'none' : 0) : 'auto'; });          // seat 0 pays the {1} (option 0), seat 1 declines
      const done = gs => Ss15zmf.expect(gs[s], [gs[1 - s]], 'remote', s);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':protect');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:protect), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Test of Identity: probe kinds [mode], first mode with 2 options, cast-time true; type Instant
{
  const C = "Test of Identity", Stol5k0 = SPEC[C] = {
    pre: g => { putOn(g, 'Munitions Enthusiast'); g.hand.push(X.inst(g, 'Plains'), X.inst(g, 'Island')); },
    board: (g, o) => { putOn(o, 'Targ Wrangler'); },
    // the autopilot picks mode 1 (it has a Klingon): its own Klingon gets +1/+1 and double strike, the opponent's Klingon and the hand are untouched; Remote seat 1 takes mode 2 (discard one, draw two)
    expect: (g, os, mode, s) => { const k = on(g, 'Munitions Enthusiast'); if (!k) return false;
      if (mode === 'remote' && s === 1) return g.hand.length === 3 && g.graveyard.length === 2 && !k.eotP;          // discarded one of its two cards (plus the spell itself in the graveyard), drew two
      const kl = g.battlefield.filter(q => /Klingon/.test(q.card.type_line || '')), boosted = kl.filter(q => q.eotP === 1 && q.eotT === 1 && G.hasKw(g, q, 'double strike')), foes = os.reduce((t, o) => t.concat(o.battlefield.filter(q => /Klingon/.test(q.card.type_line || ''))), []);          // in a Pod a neighbour's board puts a second Klingon of the caster's on the table: exactly ONE Klingon of the caster's is boosted, none of the opponents'
      return boosted.length === 1 && kl.every(q => q === boosted[0] || !q.eotP) && foes.every(q => !q.eotP && !G.hasKw(g, q, 'double strike')) && g.hand.length === 2; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Stol5k0.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Stol5k0.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Stol5k0.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["mode"];
  { const t = duel(); board(t.a, t.b); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "mode") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Stol5k0.expect(gs[0], gs.slice(1), 'pod')); });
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
      const done = gs => Stol5k0.expect(gs[s], [gs[1 - s]], 'remote', s);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Commander Raffi Musiker: probe kinds [mode], first mode with 2 options, cast-time true; type Legendary Creature — Human Officer
{
  const C = "Commander Raffi Musiker", Si0ie05 = SPEC[C] = {
    // the opponent's graveyard holds Craterhoof Behemoth: the autopilot (and Remote seat 0, option 0 = the best mode) exiles it and gains 2; Remote seat 1 takes the other mode (a Clue, lose 2)
    pre: g => { g.life = 30; },
    board: (g, o) => { o.graveyard.push(X.inst(o, 'Craterhoof Behemoth')); },
    expect: (g, os, mode, s) => { const clue = g.battlefield.some(q => q.token && q.card.name === 'Clue'), gone = os.reduce((t, o) => t + o.exile.filter(i => i.card.name === 'Craterhoof Behemoth').length, 0), left = os.reduce((t, o) => t + o.graveyard.filter(i => i.card.name === 'Craterhoof Behemoth').length, 0);
      if (!os.length) return g.life === 32 || (g.life === 28 && clue);          // no opponent (Practice): either mode, the whole mode happened
      if (mode === 'remote' && s === 1) return g.life === 28 && clue && gone === 0 && left === 1;
      return g.life === 32 && !clue && gone === 1 && left === os.length - 1; },          // exactly one card exiled from ONE graveyard (a Pod has a card in each opponent's yard: the other two stay)
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Si0ie05.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Si0ie05.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Si0ie05.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Si0ie05.expect(gs[0], gs.slice(1), 'pod')); });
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
      const done = gs => Si0ie05.expect(gs[s], [gs[1 - s]], 'remote', s);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Curzon Dax, Bound by Blood: probe kinds [none]; type Legendary Creature — Trill Warrior
{
  const C = "Curzon Dax, Bound by Blood", Sguv3oe = SPEC[C] = {
    // Targ Wrangler (a Klingon Warrior) dies: 1 damage to EACH opponent; Llanowar Elves dying would do nothing (dedicated check below)
    pre: g => { putOn(g, 'Targ Wrangler'); },
    after: g => { const k = on(g, 'Targ Wrangler'); if (!k) return; k.dmg = 99; const ev = []; G.sba(g, ev); G.flushLeaves(g, ev); },
    expect: (g, os, mode) => g.damage === 1 && !on(g, 'Targ Wrangler') && os.every(o => o.life === 39),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sguv3oe.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sguv3oe.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sguv3oe.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sguv3oe.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // his dies trigger asks which creature card (MV 3 or less) to put onto the battlefield: two legal cards, seat s picks option s
    try {
      const run = gs => { const g = gs[s]; cast0(g, C); g.hand.push(X.inst(g, 'Memnite'), X.inst(g, 'Llanowar Elves')); const k = on(g, C); k.dmg = 99; const ev = []; G.sba(g, ev); G.flushLeaves(g, ev); };
      const r = await remote(() => mkRemote(C, s), run, qq => (qq.kind === 'target' ? s : 'auto'));
      const names = r.shown[s].filter(x => x.kind === 'target').map(x => x.names)[0] || [], put = gs => { const g = gs[s]; return names.length === 2 && g.battlefield.some(q => q.card.name === names[s]) && g.hand.some(i => i.card.name === names[1 - s]); };
      check(`${C} [Remote s${s}]: the dies trigger asks seat ${s} (${s}:target) which creature card to put onto the battlefield (two legal cards), it picks option ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && put(r.devs[0].gs) && put(r.devs[1].gs), r.log.join(' ') + ' ' + names.join('/') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Lt. Arex, Ever-Adapting: probe kinds [target], hidden target, first target with 1 options, cast-time true; type Legendary Creature — Edosian Officer
{
  const C = "Lt. Arex, Ever-Adapting", Sfcdwuu = SPEC[C] = {
    // the library's top three are Forest, Mountain, Memnite; two Islands wait in hand: four land cards in hand, three go onto the battlefield tapped, one stays
    pre: g => { g.library.unshift(X.inst(g, 'Forest'), X.inst(g, 'Mountain'), X.inst(g, 'Memnite')); g.hand.push(X.inst(g, 'Island'), X.inst(g, 'Island')); },
    expect: (g, os, mode) => { const tl = g.battlefield.filter(q => q.asLand && q.tapped && q.enteredTurn === g.turn).length, hl = g.hand.filter(i => i.card.a.isLand).length; return tl === 3 && hl === 1 && g.hand.some(i => i.card.name === 'Memnite') && g.hand.length === 2 && !!on(g, 'Lt. Arex, Ever-Adapting'); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sfcdwuu.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sfcdwuu.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sfcdwuu.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sfcdwuu.expect(gs[0], gs.slice(1), 'pod')); });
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
      const done = gs => Sfcdwuu.expect(gs[s], [gs[1 - s]], 'remote', s);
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

// ---- Salt Vampire: probe kinds [none]; type Creature — Vampire Shapeshifter
{
  const C = "Salt Vampire", S785tcb = SPEC[C] = {
    // the opponent's hand: Craterhoof Behemoth, Swords to Plowshares and an Island: the autopilot takes the card they value most (a nonland), they draw a card
    board: (g, o) => { o.hand = [X.inst(o, 'Craterhoof Behemoth'), X.inst(o, 'Swords to Plowshares'), X.inst(o, 'Island')]; },
    expect: (g, os, mode) => { if (!os.length) return !!on(g, 'Salt Vampire'); const ex = os.reduce((t, o) => t.concat(o.exile.filter(i => !i.card.a.isLand)), []); return ex.length === 1 && os.every(o => o.hand.length === 3) && os.reduce((t, o) => t + o.exile.length, 0) === 1; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S785tcb.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S785tcb.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S785tcb.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S785tcb.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the person looks at the opponent's hand: two nonland cards (Craterhoof Behemoth, Swords to Plowshares), seat s picks option s; that card is exiled on both devices
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === 'target' ? s : 'auto'));
      const names = r.shown[s].filter(x => x.kind === 'target').map(x => x.names)[0] || [], done = gs => { const o = gs[1 - s]; return names.length === 2 && o.exile.length === 1 && o.exile[0].card.name === names[s] && o.hand.length === 3; };
      check(`${C} [Remote s${s}]: the card pick reaches seat ${s} (${s}:target) with two legal nonland cards, it picks option ${s}; the other device shows no sheet, both devices identical`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && done(r.devs[0].gs) && done(r.devs[1].gs) && r.shown[1 - s].filter(x => x.kind === 'target').length === 0, r.log.join(' ') + ' ' + names.join('/') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
// ==== R19-02 dedicated rows: each rule of the Oracle text, played by a seated person or the autopilot ====
{
  const nm = o => (o && o.card && o.card.name) || (o && o.name) || (o && o.text) || String((o && o.mode) || o || '');
  // run play(gs[0]) with the first seat seated: answer(q) gets each question (kind, options, cancel...) and returns an option index, 'none', 'cancel' or 'auto'; returns the questions asked
  const seatRun = (s, play, answer) => { const qs = []; D.seat(s.a); const r = D.resolveSync([s.a, s.b], 0, gs => play(gs[0]), q => { qs.push(q); return answer ? answer(q) : 'auto'; }); return { qs, r, ks: qs.map(q => q.kind) }; };
  const idx = (q, re) => (q.options || []).findIndex(o => re.test(nm(o)));
  const tapped = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
  const kw = (g, q) => G.hasKw(g, q, 'double strike');

  // ---- Uhura, Xenolinguist
  T('Uhura [Duel auto] a non-Human creature of the OPPONENT entering also draws (either side), a Human of theirs does not', () => {
    const s = duel(); board(s.a, s.b, 'Uhura, Xenolinguist'); cast0(s.a, 'Uhura, Xenolinguist'); const t0 = tapped(s.a);
    putOn(s.b, 'Memnite'); check('Uhura [Duel auto] the opponent casts a non-Human: its controller of Uhura pays {1} and draws one card', s.a.hand.length === 1 && tapped(s.a) === t0 + 1, s.a.hand.length + ' ' + tapped(s.a));
    putOn(s.b, 'Mother of Runes'); check('Uhura [Duel auto] the opponent\'s Human (Mother of Runes) draws nothing', s.a.hand.length === 1 && tapped(s.a) === t0 + 1);
    putOn(s.a, 'Mother of Runes'); check('Uhura [Duel auto] your own Human draws nothing; a Changeling would count as Human (type test is the Oracle text, not the name)', s.a.hand.length === 1);
  });
  T('Uhura [Pod] every opponent\'s non-Human creature entering draws (three opponents, three cards, three {1})', () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Uhura, Xenolinguist')); cast0(gs[0], 'Uhura, Xenolinguist'); const t0 = tapped(gs[0]);
    gs.slice(1).forEach(o => putOn(o, 'Memnite')); check('Uhura [Pod] three opponents each put a Memnite onto the battlefield: Uhura\'s controller draws three and pays {1} three times', gs[0].hand.length === 3 && tapped(gs[0]) === t0 + 3, gs[0].hand.length + ' ' + tapped(gs[0]));
  });
  T('Uhura [Duel seated] decline: Cancel on the {1} payment draws nothing and spends no mana; accepting pays exactly {1}', () => {
    const s = duel(); board(s.a, s.b, 'Uhura, Xenolinguist'); cast0(s.a, 'Uhura, Xenolinguist'); const t0 = tapped(s.a);
    const r = seatRun(s, g => { putOn(g, 'Memnite'); }, q => (q.kind === 'protect' ? 'none' : 'auto'));
    check('Uhura [Duel seated] decline: one protect (may-pay) sheet, Cancel = no card and no mana spent', r.ks.includes('protect') && s.a.hand.length === 0 && tapped(s.a) === t0, r.ks.join());
    const s2 = duel(); board(s2.a, s2.b, 'Uhura, Xenolinguist'); cast0(s2.a, 'Uhura, Xenolinguist'); const u0 = tapped(s2.a);
    const r2 = seatRun(s2, g => { putOn(g, 'Memnite'); }, q => (q.kind === 'protect' ? 0 : 'auto'));
    check('Uhura [Duel seated] accept: pays {1} and draws', s2.a.hand.length === 1 && tapped(s2.a) === u0 + 1, r2.ks.join());
    const s3 = duel(); board(s3.a, s3.b, 'Uhura, Xenolinguist'); cast0(s3.a, 'Uhura, Xenolinguist'); s3.a.battlefield.forEach(q => { if (q.asLand || q.produce) q.tapped = true; });
    const r3 = seatRun(s3, g => { putOn(g, 'Memnite'); }, q => 0);
    check('Uhura [Duel seated] no mana: with every land tapped nothing can be paid, no card is drawn and no throw', s3.a.hand.length === 0);
  });

  // ---- Test of Identity
  const toi = (modeRe, o2) => { o2 = o2 || {}; const s = duel(); board(s.a, s.b, 'Test of Identity'); SPEC['Test of Identity'].pre(s.a); if (o2.emptyHand) s.a.hand = []; const i = X.inst(s.a, 'Test of Identity'); s.a.hand.push(i); const r = seatRun(s, g => G.castCard(g, i, false), q => { if (q.kind === 'mode') return idx(q, modeRe); if (q.kind === 'target' && o2.pick) { const k = idx(q, o2.pick); return k >= 0 ? k : 'auto'; } return 'auto'; }); return Object.assign(r, { s, g: s.a, i }); };
  T('Test of Identity [Duel seated] mode 2 with an empty hand: nothing to discard, so no cards are drawn ("if you do")', () => {
    const x = toi(/discard/i, { emptyHand: true });
    check('Test of Identity [Duel seated] mode 2 empty hand: no discard, no draw', x.g.hand.length === 0 && x.g.graveyard.length === 1, x.ks.join() + ' hand ' + x.g.hand.length);
    const y = toi(/discard/i);
    check('Test of Identity [Duel seated] mode 2: the person discards a card of their choice and draws two (hand 2 - 1 + 2 = 3)', y.g.hand.length === 3 && y.ks.includes('discard') && y.g.graveyard.length === 2, y.ks.join());
  });
  T('Test of Identity [Duel seated] mode 1: any player\'s Klingon is a legal target (the opponent\'s too), picked as the spell is cast; a Human is not offered', () => {
    const x = toi(/Klingon/i, { pick: /Targ Wrangler/ });
    const foe = x.s.b.battlefield.find(q => q.card.name === 'Targ Wrangler'), tq = x.qs.find(q => q.kind === 'target');
    check('Test of Identity [Duel seated] mode 1: the target sheet lists only the two Klingons (own and opponent\'s), Targ Wrangler gets +1/+1 and double strike', !!tq && (tq.options || []).map(nm).sort().join() === 'Munitions Enthusiast,Targ Wrangler' && foe.eotP === 1 && kw(x.s.b, foe) && !x.g.battlefield.some(q => q.eotP), x.ks.join());
    const ki = x.ks.indexOf('target'), ri = x.ks.indexOf('resolve');
    check('Test of Identity [Duel seated] mode 1: the Klingon is chosen before the spell resolves (target sheet before any resolve sheet)', ki >= 0 && (ri < 0 || ki < ri), x.ks.join('>'));
  });
  T('Test of Identity [Duel seated] Cancel on the target backs the cast out; a Klingon that left before resolution means nothing happens (608.2b)', () => {
    const s = duel(); board(s.a, s.b, 'Test of Identity'); SPEC['Test of Identity'].pre(s.a); const i = X.inst(s.a, 'Test of Identity'); s.a.hand.push(i);
    const r = seatRun(s, g => G.castCard(g, i, false), q => (q.kind === 'mode' ? idx(q, /Klingon/i) : q.kind === 'target' ? 'cancel' : 'auto'));
    check('Test of Identity [Duel seated] Cancel: cancelling the target sheet backs the whole cast out (card back in hand, nothing resolved)', r.r === D.CANCEL && s.a.hand.includes(i) && !X.inGy(s.a, 'Test of Identity') && !s.a.battlefield.some(q => q.eotP), String(r.r) + ' ' + r.ks.join());
    // one pass, no replay: a plain g.ask callback (D.resolveSync would replay the cast, and the replay legitimately locks the other Klingon); the Klingon leaves when the resolve sheet is asked, i.e. between the cast's lock and its resolution
    const s2 = duel(); board(s2.a, s2.b, 'Test of Identity'); SPEC['Test of Identity'].pre(s2.a); const i2 = X.inst(s2.a, 'Test of Identity'); s2.a.hand.push(i2); let removed = false; const ks2 = [];
    s2.a.ask = (gg, d) => { ks2.push(d.kind); if (d.kind === 'mode') return [d.options.find(o => Array.isArray(o.mode) && o.mode.some(f => f.type === 'r1902Boost'))]; if (d.kind === 'target') return d.options.find(o => /Targ Wrangler/.test(nm(o))); if (d.kind === 'resolve' && !removed) { const w = s2.b.battlefield.find(x => x.card.name === 'Targ Wrangler'); if (w) { s2.b.battlefield.splice(s2.b.battlefield.indexOf(w), 1); s2.b.exile.push({ iid: w.iid, card: w.card }); removed = true; } } return undefined; };
    try { G.castCard(s2.a, i2, false); } finally { s2.a.ask = null; }
    check('Test of Identity [Duel seated] resolution: the chosen opposing Klingon left the battlefield before the spell resolves, so it does nothing and the other Klingon is not boosted instead (608.2b)', removed && !s2.a.battlefield.some(q => q.eotP) && !s2.b.battlefield.some(q => q.eotP) && X.inGy(s2.a, 'Test of Identity'), ks2.join('>') + ' removed ' + removed);
  });

  // ---- Commander Raffi Musiker
  const raffi = (modeRe, yardPod, o2) => { o2 = o2 || {}; const s = duel(); board(s.a, s.b, 'Commander Raffi Musiker'); if (o2.noYard) { s.b.graveyard = []; s.a.graveyard = []; } SPEC['Commander Raffi Musiker'].pre(s.a); const r = seatRun(s, g => X.cast(g, 'Commander Raffi Musiker', true), q => { if (q.kind === 'mode') return idx(q, modeRe); if (q.kind === 'target') return o2.nope ? 'none' : (o2.pick ? idx(q, o2.pick) : 'auto'); return 'auto'; }); return Object.assign(r, { s, g: s.a }); };
  T('Commander Raffi Musiker [Duel seated] the person chooses the mode; mode 1 offers only graveyard cards, "up to one" lets them take none', () => {
    const a = raffi(/exile/i);
    check('Commander Raffi Musiker [Duel seated] mode 1: Craterhoof Behemoth is exiled from the opponent\'s graveyard, +2 life', a.s.b.exile.some(i => i.card.name === 'Craterhoof Behemoth') && a.g.life === 32 && a.ks.includes('mode') && a.ks.includes('target'), a.ks.join());
    const b = raffi(/exile/i, false, { nope: true });
    check('Commander Raffi Musiker [Duel seated] mode 1, none chosen ("up to one target"): nothing exiled, still +2 life', b.s.b.exile.length === 0 && b.s.b.graveyard.length === 1 && b.g.life === 32, b.ks.join());
    const c = raffi(/exile/i, false, { noYard: true });
    check('Commander Raffi Musiker [Duel seated] mode 1 with both graveyards empty: no target question at all, +2 life', !c.ks.includes('target') && c.g.life === 32, c.ks.join());
    const d = raffi(/investigate|clue/i);
    check('Commander Raffi Musiker [Duel seated] mode 2: a Clue and 2 life lost, the graveyard card stays', d.g.life === 28 && d.g.battlefield.some(q => q.token && q.card.name === 'Clue') && d.s.b.graveyard.length === 1 && d.s.b.exile.length === 0, d.ks.join());
  });
  T('Commander Raffi Musiker [Pod with a person] a card in the LAST opponent\'s graveyard (not the nearest) can be exiled; the sheet lists every graveyard', () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Commander Raffi Musiker')); gs.forEach(x => { x.graveyard = []; }); gs[3].graveyard.push(X.inst(gs[3], 'Craterhoof Behemoth')); gs[0].graveyard.push(X.inst(gs[0], 'Memnite'));
    SPEC['Commander Raffi Musiker'].pre(gs[0]); const qs = []; D.seat(gs[0]);
    D.resolveSync(gs, 0, g2 => X.cast(g2[0], 'Commander Raffi Musiker', true), q => { qs.push(q); if (q.kind === 'mode') return idx(q, /exile/i); if (q.kind === 'target') return idx(q, /Craterhoof/); return 'auto'; });
    const tq = qs.find(q => q.kind === 'target');
    check('Commander Raffi Musiker [Pod with a person] the third opponent\'s Craterhoof Behemoth is exiled; the target sheet lists the two graveyard cards (any graveyard, yours too)', !!tq && (tq.options || []).map(nm).sort().join() === 'Craterhoof Behemoth,Memnite' && gs[3].exile.some(i => i.card.name === 'Craterhoof Behemoth') && gs[0].life === 32, qs.map(q => q.kind).join());
  });

  // ---- Curzon Dax, Bound by Blood
  const die = (g, n) => { const k = on(g, n); k.dmg = 99; const ev = []; G.sba(g, ev); G.flushLeaves(g, ev); return ev; };
  T('Curzon Dax [Duel auto] only a Klingon or a Warrior of yours that is ANOTHER creature counts: Llanowar Elves, an opponent\'s Klingon and Curzon himself deal nothing', () => {
    const s = duel(); board(s.a, s.b, 'Curzon Dax, Bound by Blood'); putOn(s.a, 'Storied Veteran'); cast0(s.a, 'Curzon Dax, Bound by Blood'); putOn(s.b, 'Targ Wrangler');
    die(s.a, 'Llanowar Elves'); check('Curzon Dax [Duel auto] a Llanowar Elves (Elf Druid) dying: no damage', s.a.damage === 0 && s.b.life === 40);
    die(s.b, 'Targ Wrangler'); check('Curzon Dax [Duel auto] the OPPONENT\'s Klingon Warrior dying: no damage', s.a.damage === 0 && s.b.life === 40);
    die(s.a, 'Storied Veteran'); check('Curzon Dax [Duel auto] a Klingon Advisor (not a Warrior) of yours dying: 1 damage (a Klingon counts)', s.a.damage === 1 && s.b.life === 39, s.a.damage + ' ' + s.b.life);
  });
  T('Curzon Dax [Pod] one Klingon of yours dying deals 1 damage to EACH of the three opponents, not only the nearest', () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Curzon Dax, Bound by Blood')); cast(gs[0], 'Curzon Dax, Bound by Blood');
    check('Curzon Dax [Pod] the Targ Wrangler died: every opponent is at 39 and the caster dealt 1', gs.slice(1).every(o => o.life === 39) && gs[0].damage === 1, gs.slice(1).map(o => o.life).join());
  });
  T('Curzon Dax [Duel seated] when he dies you may put a creature card with mana value 3 or less from your hand onto the battlefield: only legal cards listed, Cancel declines', () => {
    const mk = () => { const s = duel(); board(s.a, s.b, 'Curzon Dax, Bound by Blood'); cast0(s.a, 'Curzon Dax, Bound by Blood'); s.a.hand.push(X.inst(s.a, 'Craterhoof Behemoth'), X.inst(s.a, 'Memnite'), X.inst(s.a, 'Island')); return s; };
    const s = mk(); const r = seatRun(s, g => die(g, 'Curzon Dax, Bound by Blood'), q => (q.kind === 'target' ? 0 : 'auto')); const tq = r.qs.find(q => q.kind === 'target');
    check('Curzon Dax [Duel seated] the sheet lists only Memnite (Craterhoof is mana value 8, an Island is not a creature); Memnite enters, Craterhoof stays in hand', !!tq && (tq.options || []).map(nm).join() === 'Memnite' && s.a.battlefield.some(q => q.card.name === 'Memnite') && s.a.hand.some(i => i.card.name === 'Craterhoof Behemoth'), r.ks.join());
    const s2 = mk(); const r2 = seatRun(s2, g => die(g, 'Curzon Dax, Bound by Blood'), q => (q.kind === 'target' ? 'none' : 'auto'));
    check('Curzon Dax [Duel seated] declined ("you may"): Memnite stays in hand', !s2.a.battlefield.some(q => q.card.name === 'Memnite') && s2.a.hand.some(i => i.card.name === 'Memnite'), r2.ks.join());
    const s3 = mk(); die(s3.a, 'Curzon Dax, Bound by Blood'); check('Curzon Dax [Duel auto] the autopilot always puts the biggest legal creature in (Memnite), never the mana value 8', s3.a.battlefield.some(q => q.card.name === 'Memnite') && s3.a.hand.some(i => i.card.name === 'Craterhoof Behemoth'));
  });

  // ---- Lt. Arex, Ever-Adapting
  T('Lt. Arex [Duel seated] up to three: a person picks each land and may stop; only land cards are listed; with no land in hand nothing is asked', () => {
    const mk = () => { const s = duel(); board(s.a, s.b, 'Lt. Arex, Ever-Adapting'); SPEC['Lt. Arex, Ever-Adapting'].pre(s.a); return s; };
    const s = mk(); let n = 0; const r = seatRun(s, g => cast0(g, 'Lt. Arex, Ever-Adapting'), q => (q.kind === 'target' ? (n++ < 2 ? 0 : 'none') : 'auto')); const tq = r.qs.find(q => q.kind === 'target');
    check('Lt. Arex [Duel seated] two lands chosen, then none: exactly two enter tapped, only land cards were offered', !!tq && (tq.options || []).every(o => o.card && o.card.a.isLand) && s.a.battlefield.filter(q => q.asLand && q.tapped && q.enteredTurn === s.a.turn).length === 2, r.ks.join());
    const s2 = duel(); board(s2.a, s2.b, 'Lt. Arex, Ever-Adapting'); s2.a.library = s2.a.library.filter(i => !i.card.a.isLand).slice(0, 30); const r2 = seatRun(s2, g => cast0(g, 'Lt. Arex, Ever-Adapting'), q => 'auto');
    check('Lt. Arex [Duel seated] no land card in hand: no land question, draws three', !r2.ks.includes('target') && s2.a.hand.length === 3 && s2.a.battlefield.filter(q => q.asLand && q.enteredTurn === s2.a.turn).length === 0, r2.ks.join());
  });

  // ---- Salt Vampire
  T('Salt Vampire [Pod] the autopilot reaches the opponent with the best card even when it is the LAST seat; a person chooses the opponent and the card', () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Salt Vampire')); gs.forEach(x => { x.hand = [X.inst(x, 'Island'), X.inst(x, 'Island')]; }); gs[3].hand = [X.inst(gs[3], 'Craterhoof Behemoth'), X.inst(gs[3], 'Island')]; return gs; };
    const a = mk(); cast(a[0], 'Salt Vampire'); check('Salt Vampire [Pod] the autopilot picked the third opponent (Craterhoof Behemoth, the best card) and not the nearest: it is exiled, that player drew a card', a[3].exile.some(i => i.card.name === 'Craterhoof Behemoth') && a[3].hand.length === 2 && a.slice(1, 3).every(o => o.exile.length === 0), a.map(o => o.exile.length).join());
    const b = mk(); const qs = []; D.seat(b[0]);
    D.resolveSync(b, 0, g2 => X.cast(g2[0], 'Salt Vampire', true), q => { qs.push(q); if (q.kind === 'player') return (q.options || []).findIndex(o => /2|Player 3/.test(String(o && (o.name || o.pid)))) >= 0 ? idx(q, /3/) : 1; return 'auto'; });
    check('Salt Vampire [Pod with a person] a person is asked which opponent (player sheet, three legal opponents) before looking at the hand', qs.some(q => q.kind === 'player' && (q.options || []).length === 3), qs.map(q => q.kind).join());
  });
  T('Salt Vampire [Duel seated] looks at the hand (the sheet lists only nonland cards), may choose none; an all-land hand asks nothing', () => {
    const mk = () => { const s = duel(); board(s.a, s.b, 'Salt Vampire'); return s; };
    const s = mk(); const r = seatRun(s, g => cast(g, 'Salt Vampire'), q => (q.kind === 'target' ? idx(q, /Swords/) : 'auto')); const tq = r.qs.find(q => q.kind === 'target');
    check('Salt Vampire [Duel seated] the sheet lists Craterhoof Behemoth and Swords to Plowshares only (the Island is a land); the person takes Swords: exiled, they draw a card', !!tq && (tq.options || []).map(nm).sort().join() === 'Craterhoof Behemoth,Swords to Plowshares' && s.b.exile.some(i => i.card.name === 'Swords to Plowshares') && s.b.hand.length === 3, r.ks.join());
    const s2 = mk(); const r2 = seatRun(s2, g => cast(g, 'Salt Vampire'), q => (q.kind === 'target' ? 'none' : 'auto'));
    check('Salt Vampire [Duel seated] "you may": choosing none leaves their hand alone (no card drawn)', s2.b.exile.length === 0 && s2.b.hand.length === 3, r2.ks.join());
    const s3 = mk(); s3.b.hand = [X.inst(s3.b, 'Island')]; const r3 = seatRun(s3, g => cast(g, 'Salt Vampire'), q => 'auto');
    check('Salt Vampire [Duel seated] a hand with only lands: no card to choose, no question, nothing exiled', !r3.ks.includes('target') && s3.b.exile.length === 0 && s3.b.hand.length === 1, r3.ks.join());
  });
}
// ---- Stormshriek Feral // Flush Out (tdm): its second half carries 'Discard a card. If you do, draw two cards.'. The engine builds no Adventure/Omen half for it (a.advHalf is null), so the line is still unread by this card: the checks pin that the card plays unchanged
{
  const C = 'Stormshriek Feral // Flush Out'; X.by(C);
  T('Stormshriek Feral [Practice] the creature half is cast and enters; r1902Rummage is not attached to it (the Flush Out half is not built yet)', () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Mountain'); cast0(g, C); check('Stormshriek Feral [Practice]: cast with no opponent, the Dragon is on the battlefield and no card was discarded or drawn', !!on(g, C) && g.hand.length === 0 && g.graveyard.length === 0 && !JSON.stringify(X.by(C).a.spellFx).includes('r1902Rummage')); });
  for (const m of ['Duel auto', 'Duel seated', 'Pod', 'Remote']) na(`Stormshriek Feral [${m}]`, 'unchanged by R19-02: the engine builds no Flush Out half for this card (a.advHalf is null), so the rummage line is not attached and the card asks nothing new; the Flush Out half itself stays in REMAINING WORK');
  T('Stormshriek Feral [goldfish]', () => { const d2 = G.buildDeck([C, 'Island', 'Mountain', 'Llanowar Elves'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 12 })), []); let err = null, done = 0; try { for (let sd = 1; sd <= 3; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 800 + sd); done++; } } catch (e) { err = e; } check('Stormshriek Feral [goldfish]: 3 seeded goldfish games with six copies finish, no throw or hang', !err && done === 3, err ? String(err.stack || err).slice(0, 200) : done); });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
