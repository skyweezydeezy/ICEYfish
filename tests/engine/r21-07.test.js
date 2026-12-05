// r21-07: "face a dilemma" (Star Trek): a player faces a dilemma as they choose one or more modes for a spell or ability. Six-mode checks, one block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Every watcher is tested by casting Test of Loyalty (a plain "choose one" spell) as the dilemma source; Test of Loyalty itself is the control (one dilemma, counted).
const X = require('./ct51-lib.js')(["Seven of Nine", "Jett Reno, Problem Solver", "Melkotian Adjudicator", "Elim Garak, Simple Tailor", "Obsidian Order Operative", "Gabriel Lorca, Mirror Menace", "Tell Me What You See", "Captain Benjamin Sisko", "The Caretaker", "Test of Loyalty", "Rain of Thorns", "Lightning Bolt", "Memnite", "Rhystic Study", "Sol Ring", "Darksteel Citadel"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));

const duel = X.duel, names = o => o.hand.map(i => i.card.name);
const when = (g, play) => { const rec = []; g.ask = (gg, d) => { D.question(gg, d); rec.push({ kind: d.kind }); }; try { play(); } finally { g.ask = null; } return rec; };
const TOL = 'Test of Loyalty';   // the plain "choose one" spell that makes the player face a dilemma (mode 1: exile target card from a graveyard, draw; mode 2: return target creature card from your graveyard)
const dil = g => (g._dilSeq === ((g.match || g).seq || 0) ? g._dilN : 0) || 0;
const snap = g => { g._sn = { hand: g.hand.length, life: g.life, ol: (g.opp || {}).life, olib: g.opp ? g.opp.library.length : 0, offs: g.battlefield.filter(q => q.token && /Officer/.test(q.card.type_line || q.card.name || '')).length }; };
// SPEC[C]: where the watcher sits (battlefield, or the graveyard for Lorca), what it must have done, and which questions it asks
const WATCH = {
  'Seven of Nine': { expect: g => g.hand.length === g._sn.hand + 2, what: 'a card is drawn on top of the mode\'s own card (hand +2)' },
  'Jett Reno, Problem Solver': { expect: g => { const q = g.battlefield.find(p => p.card.name === 'Jett Reno, Problem Solver'); return !!q && ctr(q) === 1; }, what: 'Jett Reno gets one +1/+1 counter' },
  'Melkotian Adjudicator': { expect: g => { const q = g.battlefield.find(p => p.card.name === 'Melkotian Adjudicator'); return !!q && ctr(q) === 1; }, what: 'it gets one +1/+1 counter' },
  'Elim Garak, Simple Tailor': { expect: g => g.opp.life === g._sn.ol - 2 && g.life === g._sn.life + 2, what: 'each opponent loses 2 and you gain 2' },
  'Obsidian Order Operative': { expect: g => g.opp.life === g._sn.ol - 1 && g.life === g._sn.life + 1, what: 'each opponent loses 1 and you gain 1' },
  'Gabriel Lorca, Mirror Menace': { yard: true, ask: 'may', expect: g => names(g).includes('Gabriel Lorca, Mirror Menace') && !X.inGy(g, 'Gabriel Lorca, Mirror Menace'), what: '{B} is paid and Lorca returns from the graveyard to hand' },
  'Tell Me What You See': { ask: 'may', expect: g => names(g).includes('Tell Me What You See') && !g.battlefield.some(p => p.card.name === 'Tell Me What You See'), what: 'it returns to its owner\'s hand' },
  'Captain Benjamin Sisko': { end: true, expect: g => g.battlefield.filter(q => q.token && /Officer/i.test(q.card.name + q.card.type_line)).length === 1, what: 'one dilemma, one Officer token at the end step' },
  'The Caretaker': { end: true, expect: g => (g.r2107Dug || 0) > 0, what: 'the opponent exiles from their library until a nonland card (cast free)' },
  [TOL]: { expect: g => dil(g) === 1, what: 'exactly one dilemma is faced' },
};
const board = (g, o, card) => { g.activeTurn = true; ['Swamp', 'Island', 'Swamp', 'Swamp', 'Swamp', 'Island', 'Swamp'].forEach(b => putOn(g, b)); const W = WATCH[card]; if (card !== TOL) { if (W && W.yard) g.graveyard.push(X.inst(g, card)); else putOn(g, card); } g.graveyard.push(X.inst(g, 'Memnite')); if (o) { o.graveyard.push(X.inst(o, 'Lightning Bolt')); for (let i = 0; i < 12; i++) o.library.unshift(X.inst(o, i % 3 ? 'Lightning Bolt' : 'Memnite')); } };
const SPEC = {}, ctr = q => (typeof q.counters === 'number' ? q.counters : (q.counters && q.counters['+1/+1']) || 0);
const cast = (g, C, pre) => { snap(g); let r; G.acting(g, () => { r = X.cast(g, TOL, true); return r.ev; }); if ((WATCH[C] || {}).end) G.endTurn(g); return r; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const mkRemote = (C, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], C); gs[1 - s].activeTurn = false; return { gs }; };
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

// ================= one generator, one block per card (every mode under its own label) =================
function card(C) {
  const S = WATCH[C]; SPEC[C] = S; const prac = g => (S.practice ? S.practice(g) : S.expect(g));
  T(`${C} [Practice]`, () => { const g = X.bare(3); board(g, null, C); cast(g, C); check(`${C} [Practice]: no opponent: casting ${TOL} faces one dilemma (state) and ${C === TOL ? 'that is all' : S.what + ' (or, with nobody to hit, no throw)'}`, dil(g) === 1 && (['Elim Garak, Simple Tailor', 'Obsidian Order Operative', 'The Caretaker'].includes(C) ? true : prac(g)), 'dilemmas ' + dil(g)); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, the card and Test of Loyalty in a small deck
    const d2 = G.buildDeck([C, TOL, 'Island', 'Swamp', 'Llanowar Elves', 'Memnite', 'Serra Angel'].filter((n, i, a) => a.indexOf(n) === i).map(n => Object.assign(X.find(n), { qty: n === C || n === TOL ? 6 : 10 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies of it and of ${TOL} finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts ${TOL}: ${S.what}`, S.expect(s.a) && dil(s.a) === 1 && dil(s.b) === 0, 'dil ' + dil(s.a) + '/' + dil(s.b)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts ${TOL}: ${S.what}`, S.expect(s.b) && dil(s.b) === 1 && dil(s.a) === 0, 'dil ' + dil(s.b) + '/' + dil(s.a)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question lists only legal options (${qs.map(x => x.d.kind).join()}); the mode sheet is asked as the spell is cast`, legalQs(qs) && qs.some(x => x.d.kind === 'mode') && (!S.ask || qs.some(x => x.d.kind === S.ask)) && S.expect(p2.a), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    for (const [step, kind] of [[1, 'mode'], [2, 'target']]) {          // Cancel backs the cast out: no mode was chosen for good, so no dilemma
      const t = mk(), i = X.inst(t.a, TOL); t.a.hand.push(i); D.seat(t.a); snap(t.a); let asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => { let rr; G.acting(gs[0], () => { rr = G.castCard(gs[0], i, false); return []; }); return rr; }, qq => { if (qq.kind !== 'mode' && qq.kind !== 'target') return 'auto'; if (qq.kind === kind && qq.cancel && asked === null) { asked = qq.kind; return 'cancel'; } return qq.kind === 'mode' ? 0 : 'auto'; });
      check(`${C} [Duel seated] Cancel step ${step}: Cancel on the ${kind} sheet backs the cast out: no dilemma is faced (count ${dil(t.a)}), ${TOL} back in hand, the watcher did nothing`, r === D.CANCEL && asked !== null && dil(t.a) === 0 && t.a.hand.includes(i) && (C === TOL || !S.expect(t.a)), 'asked ' + asked + ' result ' + String(r));
    }
  });
  T(`${C} [Pod]`, () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); gs.forEach(snap); cast(gs[0], C);
        check(`${C} [Pod]: only the chooser (seat 0) faces the dilemma and only seat 0's ${C === TOL ? 'count moves' : 'copy of it triggers'}; the other three seats' own copies do nothing (dilemmas ${gs.map(dil).join('/')})`, S.expect(gs[0]) && dil(gs[0]) === 1 && gs.slice(1).every(x => dil(x) === 0 && (C === TOL || !S.expect(x))));
  });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b) && S.expect(b[0]));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers its own mode sheet with a different one of the two legal modes (option s); a 'may' (Lorca, Tell Me What You See) is answered yes
    try {
      let nm = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind === 'mode') return nm++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; if (qq.kind === 'may') return 'yes'; return 'auto'; });
      const done = gs => S.expect(gs[s]) && dil(gs[s]) === 1;
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode') && (!S.ask || r.log.includes(s + ':' + S.ask));
      check(`${C} [Remote s${s}]: the mode sheet reaches seat ${s} (${s}:mode${S.ask ? ' and ' + s + ':' + S.ask : ''}), it takes mode option ${s}; ${S.what}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
card('Seven of Nine');
card('Jett Reno, Problem Solver');
card('Melkotian Adjudicator');
card('Elim Garak, Simple Tailor');
card('Obsidian Order Operative');
card('Gabriel Lorca, Mirror Menace');
card('Tell Me What You See');
card('Captain Benjamin Sisko');
card('The Caretaker');
card('Test of Loyalty');

// ================= the dilemma rules (each under its card's label) =================
T('Elim Garak, Simple Tailor [Duel auto a]', () => {          // a non-modal spell faces no dilemma; a choose-one-or-more spell faces exactly one
  const s = duel(); board(s.a, s.b, 'Elim Garak, Simple Tailor'); snap(s.a); G.acting(s.a, () => X.cast(s.a, 'Lightning Bolt', true).ev);
  check('Elim Garak, Simple Tailor [Duel auto a]: Lightning Bolt (not modal) faces no dilemma: nobody is drained (' + s.b.life + ')', dil(s.a) === 0 && s.b.life === s.a._sn.ol - 3 && s.a.life === s.a._sn.life);
});
T('Test of Loyalty [Duel seated]', () => {
  const s = duel(); board(s.a, s.b, TOL); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Rhystic Study'); putOn(s.b, 'Darksteel Citadel'); snap(s.a);
  X.seated(s.a, d => (d.kind === 'mode' ? d.options : undefined), () => G.acting(s.a, () => X.cast(s.a, 'Rain of Thorns', true).ev));
  check('Test of Loyalty [Duel seated]: a "choose one or more" spell with all three modes chosen faces exactly ONE dilemma (' + dil(s.a) + ')', dil(s.a) === 1);
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
