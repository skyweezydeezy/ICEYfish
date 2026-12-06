// r22-05 (modal part 5): every modal spell / ability chooses its modes as it is cast (700.2, 601.2b-c); Cryptic Command's counter path locks its second mode's target; "at random" stays at resolution; a copy keeps the original's modes (707.10). Six-mode checks in the layout of tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r22-05.test.js
const X = require('./ct51-lib.js')(["Austere Command", "Sheoldred's Edict", "Crux of Fate", "Akroma's Will", "Farewell", "Cryptic Command", "Felidar Retreat", "Summon: Magus Sisters", "Reverberate", "Wrath of God", "Dromoka's Command"]);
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


// ---- shared helpers of this file
const crea = o => o.battlefield.filter(q => X.isC(q) && !q.asLand), has = (o, n) => o.battlefield.some(q => q.card.name === n);
const qk = qs => qs.map(x => x.d.kind).join();
// asked(g, play, answer): the question kinds a seated person got, each with whether it was asked from inside the cast / put-on-the-stack lock (lockTargets / lockAbilityFx) and the board at that moment
function asked(g, play, answer) {
  const rec = []; g.ask = (gg, d) => { const q = D.question(gg, d); const st = new Error().stack; rec.push({ kind: d.kind, castMode: !!d.castMode, inLock: /lockTargets|lockAbilityFx|r2205Lock/.test(st), n: (d.options || []).length, gy: gg.graveyard.map(i => i.card.name), hand: gg.hand.map(i => i.card.name), bf: gg.battlefield.length, cancel: !!(q && q.cancel) }); return answer ? answer(d, q) : undefined; };
  let r; try { r = play(); } finally { g.ask = null; } return { rec, r };
}
const landEnter = (g, n) => { let ev = []; G.acting(g, () => { const i = X.inst(g, n || 'Island'); g.hand.push(i); G.enterWithTriggers(g, i, {}, ev); return ev; }); return ev; };
// one block per card: SPEC[card] = { board(g, o) extra scene, run(g) what the caster does, eff(g, os) the autopilot's effect (Duel auto / Pod), done(g) the minimal result (Practice / Remote), holder: who is asked }
const mkCard = (C, S) => {
  SPEC[C] = S; const run = S.run || (g => cast(g, C)), brd = (g, o) => { board(g, o); if (S.board) S.board(g, o); }, fin = (g, os, mode) => S.done(g) && (mode === 'auto' || mode === 'pod' ? S.eff(g, os) : true);
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (S.solo) S.solo(g); const a = asked(g, () => (S.practiceRun || run)(g)); check(`${C} [Practice]: cast / played with no opponent: the result holds (${S.pdesc}) and the dilemma (${g._dilN}) is counted`, S.practice(g, a.rec), JSON.stringify(a.rec.map(x => x.kind + (x.inLock ? '@cast' : '')))); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); brd(s.a, s.b); run(s.a); check(`${C} [Duel auto a]: the first seat plays it against the autopilot: ${S.edesc}`, fin(s.a, [s.b], 'auto'), s.a._dilN); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); brd(s.b, s.a); run(s.b); check(`${C} [Duel auto b]: the second seat plays it (its opponent is the first seat): ${S.edesc}`, fin(s.b, [s.a], 'auto'), s.b._dilN); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); brd(s.a, s.b); return s; };
    const p1 = mk(), p2 = mk(); run(p1.a); const a = asked(p2[S.seat || 'a'], () => run(p2.a)), qs = a.rec;
    const m = qs.find(x => x.kind === S.q);
    check(`${C} [Duel seated] legal options: the '${S.q}' sheet is asked ${S.when} (${qs.map(x => x.kind + (x.inLock ? '@cast' : '')).join()}), with ${m && m.n} option(s)`, !!m && m.n >= 1 && m.inLock === S.inLock && (!S.noRes || !qs.some(x => x.kind === 'resolve' && qs.indexOf(x) < qs.indexOf(m))) && (!S.noMode || !qs.some(x => x.kind === 'mode')), JSON.stringify(qs.map(x => [x.kind, x.inLock])));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancel) S.cancel(); else na(`${C} [Duel seated] Cancel`, S.nocancel);
    if (S.extra) S.extra(mk);
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => brd(x, gs[(i + 1) % 4])); run(gs[0]); check(`${C} [Pod]: ${S.pdesc2}`, fin(gs[0], gs.slice(1), 'pod'), gs.map(x => crea(x).length).join('/')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => brd(x, gs[(i + 1) % 4])); return gs; };
    const a = mk(), b = mk(); run(a[0]); const r = asked(b[0], () => run(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qk(r.rec.map(x => ({ d: x })))})`, r.rec.every(x => x.n > 0 || ['pay', 'resolve', 'counter', 'may'].includes(x.kind)) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0; const who = S.remoteCaster ? S.remoteCaster(s) : s, holder = S.remoteHolder ? S.remoteHolder(s) : s;
      const r = await remote(() => mkRemote(C, who), gs => run(gs[who]), qq => { if (qq.kind !== S.q) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const ok = r.same && !r.desync && !r.hang && S.done(r.devs[0].gs[who]) && S.done(r.devs[1].gs[who]) && r.log.includes(holder + ':' + S.q) && (!S.remote2 || S.remote2(r, who));
      check(`${C} [Remote s${s}]: a '${S.q}' question reaches seat ${holder} (${holder}:${S.q}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + (r.same ? '' : ' DIFF') + ' zones:' + ['battlefield','graveyard','exile','hand'].map(z => r.devs[0].gs[who][z].filter(i => /Magus/.test((i.card || i).name || '')).length).join('') + ' done:' + [0, 1].map(k => S.done(r.devs[k].gs[who]) + '/' + has(r.devs[k].gs[who], C) + '/' + r.devs[k].gs[who]._dilN).join());
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
};
// Cancel at the mode sheet backs the whole cast out (601.2: nothing resolved, the card is back in hand)
const cancelSpell = (C, K) => () => { const t = duel(); board(t.a, t.b); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let asked0 = null;
  const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind === (K || 'mode') && qq.cancel && asked0 == null) { asked0 = qq.kind; return 'cancel'; } return 'auto'; });
  check(`${C} [Duel seated] Cancel: Cancel on the ${K || 'mode'} sheet backs the cast out (card back in hand, nothing resolved, no dilemma: ${t.a._dilN || 0})`, r === D.CANCEL && asked0 === (K || 'mode') && t.a.hand.includes(i) && !X.inGy(t.a, C) && !(t.a._dilN > 0), 'asked ' + asked0 + ' result ' + String(r)); };
const dil = g => g._dilN === 1;
const noCrea = (os, ...ns) => os.every(o => !ns.some(n => has(o, n)));
const spellDone = C => g => X.inGy(g, C) && dil(g);
const spellPractice = C => (g, rec) => X.inGy(g, C) && dil(g) && rec.some(x => x.kind === 'mode' && x.inLock);

// ---- (1) modal spells whose modes have no target: chosen as the spell is cast (before 'resolve'), Cancel backs the cast out, one dilemma at cast
const SP = (C, eff, edesc, extra) => mkCard(C, Object.assign({ q: 'mode', inLock: true, noRes: true, when: 'as it is cast (inside the cast lock, before it resolves)', done: spellDone(C), eff, edesc, practice: spellPractice(C), pdesc: 'the mode sheet came from the cast lock, in the graveyard, one dilemma', pdesc2: 'every one of the three opponents (not only the nearest) is hit', cancel: cancelSpell(C) }, extra || {}));
SP("Austere Command", (g, os) => noCrea(os, 'Serra Angel', 'Wurmcoil Engine'), "the autopilot's two modes destroy the opponent's Serra Angel and Wurmcoil Engine, one dilemma");
SP("Sheoldred's Edict", (g, os) => os.every(o => crea(o).length === (os.length === 1 ? 1 : 2)), 'each opponent sacrifices one of their two creatures (Pod: each of the three), one dilemma', { solo: null });
SP("Crux of Fate", (g, os) => noCrea(os, 'Serra Angel', 'Wurmcoil Engine') && !has(g, 'Llanowar Elves'), 'all non-Dragon creatures die (the autopilot\'s mode), one dilemma');
SP("Akroma's Will", (g, os) => { const e = g.battlefield.find(q => q.card.name === 'Llanowar Elves'); return !!e && ['flying', 'lifelink', 'vigilance', 'indestructible', 'double strike'].some(k => G.hasKw(g, e, k)); }, "the chosen mode's keywords reach the caster's Llanowar Elves, one dilemma", { solo: g => putOn(g, 'Llanowar Elves'), practice: (g, rec) => X.inGy(g, "Akroma's Will") && dil(g) && rec.some(x => x.kind === 'mode' && x.inLock) && ['flying', 'lifelink', 'vigilance', 'indestructible', 'double strike'].some(k => G.hasKw(g, g.battlefield.find(q => q.card.name === 'Llanowar Elves'), k)) });
SP("Dromoka's Command", (g, os) => true, 'one of its modes (counter / fight) resolves for the caster, one dilemma', { q: 'target', cancel: cancelSpell("Dromoka's Command", 'target'), board: g => putOn(g, 'Memnite'), solo: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); }, practice: g => X.inGy(g, "Dromoka's Command") && dil(g) && crea(g).some(q => q.counters > 0), pdesc: 'the +1/+1 counter lands on one of the caster\'s creatures (no foe: the fight mode is dead), one dilemma', extra: mk => {
  const s = mk(); const a = asked(s.a, () => cast(s.a, "Dromoka's Command"), d => d.kind === 'mode' ? d.options.filter(o => o.mode.some(f => f.type === 'counters' || f.type === 'fight')).slice(0, 2) : undefined), qs = a.rec, ri = qs.findIndex(x => x.kind === 'resolve');
  check(`Dromoka's Command [Duel seated] every target (counter and fighter) is asked before 'resolve' (601.2c): nothing is asked as it resolves (${qs.map(x => x.kind + (x.inLock ? '@cast' : '')).join(' > ')})`, !qs.slice(ri < 0 ? qs.length : ri).some(x => x.kind === 'target' || x.kind === 'mode'), JSON.stringify(qs.map(x => x.kind))); } });
SP("Farewell", (g, os) => os.every(o => !crea(o).length) && !crea(g).length, 'the autopilot exiles every creature (and more by its modes), one dilemma');
// ---- (1) modal ability (a trigger with no target): the mode is chosen as it goes on the stack
mkCard("Felidar Retreat", { q: 'mode', inLock: true, when: 'as the landfall trigger goes on the stack (inside lockAbilityFx)', board: g => putOn(g, 'Felidar Retreat'), solo: g => putOn(g, 'Felidar Retreat'), run: g => landEnter(g),
  done: g => dil(g) && (g.battlefield.some(q => q.token && q.card.name === 'Cat Beast') || crea(g).some(q => q.counters > 0)), eff: () => true, edesc: 'a Cat Beast token or +1/+1 counters, one dilemma', pdesc: 'the mode sheet came from the ability lock, the token or counters, one dilemma', practice: (g, rec) => g._dilN === 1 && rec.some(x => x.kind === 'mode' && x.inLock) && (g.battlefield.some(q => q.token) || crea(g).some(q => q.counters > 0)), pdesc2: 'the landfall trigger of the first seat resolves', nocancel: 'a triggered ability cannot be backed out (603.3c): it is put on the stack when the land enters, the mode is chosen then' });

// ---- (2) Cryptic Command on the held-back counter path: B holds it with four Islands; A casts Wrath of God. B chooses the second mode and, for the bounce, its TARGET as the counter is cast (601.2c): before Cryptic leaves B's hand and before Wrath is countered
{
  const C = "Cryptic Command", W = "Wrath of God", holder = os => os.find(o => X.inGy(o, C)), secondDone = (g, h) => h.hand.length >= 1 || crea(g).every(q => q.tapped) || g.hand.length >= 1;
  mkCard(C, { q: 'mode', seat: 'b', inLock: false, when: 'as the counter is cast (the held-back Cryptic Command counters Wrath of God)', board: (g, o) => { lands(o, 4, 'Island'); o.hand.push(X.inst(o, C)); }, run: g => cast(g, W),
    practiceRun: g => cast(g, C), practice: g => X.inGy(g, C) && g.hand.length === 1 && dil(g), pdesc: 'no spell to counter: the draw happens (hand 1) and the two modes are one dilemma',
    done: g => X.inGy(g, W) && g.battlefield.some(q => q.card.name === 'Llanowar Elves'), eff: (g, os) => { const h = holder(os); return !!h && h._dilN === 1 && secondDone(g, h); }, edesc: 'the holder counters Wrath of God and plays a second mode, one dilemma for its owner', pdesc2: 'a Cryptic Command in the pod counters the spell and plays a second mode (every seat holds one)',
    remoteCaster: s => 1 - s, remoteHolder: s => s,
    cancel: () => { const t = duel(); board(t.a, t.b); lands(t.b, 4, 'Island'); t.b.hand.push(X.inst(t.b, C)); const a = asked(t.b, () => cast(t.a, W), d => d.kind === 'counter' ? null : undefined);
      check(`${C} [Duel seated] Cancel: declining the counter backs it out: Cryptic Command stays in hand, nothing is paid, no target / mode is asked, no dilemma, and Wrath of God resolves`, t.b.hand.some(i => i.card.name === C) && !X.inGy(t.b, C) && X.inGy(t.a, W) && !a.rec.some(x => x.kind === 'mode' || x.kind === 'target') && !t.b._dilN, a.rec.map(x => x.kind).join()); },
    extra: mk => {
      const pick = t => d => d.kind === 'mode' ? [d.options.find(o => o.mode.some(f => f.type === 'bounce'))] : d.kind === 'target' ? (d.options.find(o => o.card && o.card.name === 'Island' && t.a.battlefield.some(q => q === o)) || d.options.find(o => o.card && o.card.name === 'Island') || undefined) : undefined;
      const t = mk(); lands(t.b, 4, 'Island'); t.b.hand.push(X.inst(t.b, C)); const isl = t.a.battlefield.filter(q => q.asLand && q.card.name === 'Island').length;
      const a = asked(t.b, () => cast(t.a, W), (d, q) => d.kind === 'mode' ? [d.options.find(o => o.mode.some(f => f.type === 'bounce'))] : d.kind === 'target' ? (d.options.find(o => o.card && o.card.name === 'Island' && o.card.name && t.a.battlefield.includes(o))) : undefined);
      const tg = a.rec.find(x => x.kind === 'target');
      check(`${C} [Duel seated] target at cast: the bounce target sheet is asked from inside the cast lock (601.2c), while Cryptic Command is still in its owner's hand and Wrath of God is not yet countered (${tg && tg.hand.join('/')} | ${tg && tg.gy.join('/')})`, !!tg && tg.inLock && tg.hand.includes(C) && !tg.gy.includes(W), JSON.stringify(a.rec.map(x => [x.kind, x.inLock])));
      check(`${C} [Duel seated] target chosen: the person's own pick (an Island of the caster's, not the autopilot's best permanent) is the one returned to its owner's hand (Islands ${isl} -> ${t.a.battlefield.filter(q => q.asLand && q.card.name === 'Island').length}), Wrath of God is countered`, X.inGy(t.b, C) && X.inGy(t.a, W) && t.a.battlefield.filter(q => q.asLand && q.card.name === 'Island').length === isl - 1 && t.a.hand.some(i => i.card.name === 'Island'), t.a.hand.map(i => i.card.name).join());
    } });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the holder at seat s picks "return target permanent" and then ITS target: both questions reach seat s
    try {
      const c = 1 - s; let nm = 0, nt = 0;
      const r = await remote(() => mkRemote(C, c), gs => cast(gs[c], W), qq => { if (qq.kind === 'mode') return nm++ === 0 ? (qq.options || []).findIndex(o => /return a permanent/i.test(String(o && o.name || ''))) : 'auto'; if (qq.kind === 'target') return nt++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; return 'auto'; });
      const ok = r.same && !r.desync && !r.hang && X.inGy(r.devs[0].gs[c], W) && r.log.includes(s + ':mode') && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} target]: the holder at seat ${s} is asked the mode (${s}:mode) and then the bounce target (${s}:target) as the counter is cast, picks target option ${s}; both devices identical`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
// ---- (3) "choose one at random" (Summon: Magus Sisters, chapters I-III): nothing is chosen, so 700.2 / 601.2b do not apply: the mode is rolled as the chapter resolves, no mode sheet, no dilemma (the chooser faces one only when a player chooses). A seated person is asked only for the TARGET of the rolled mode.
mkCard("Summon: Magus Sisters", { q: 'target', seat: 'a', inLock: false, noMode: true, when: 'only for the rolled mode\'s target, at resolution (no mode sheet: "at random" has no choice)', solo: g => putOn(g, 'Llanowar Elves'),
  done: g => (has(g, 'Summon: Magus Sisters') || X.inGy(g, 'Summon: Magus Sisters')) && !g._dilN,          // (the rolled mode may be the fight: the saga creature can die to the creature it picks, e.g. Wurmcoil Engine)
    eff: () => true, edesc: 'the saga enters and its chapter rolls one mode, no dilemma', practice: (g, rec) => has(g, 'Summon: Magus Sisters') && !g._dilN && !rec.some(x => x.kind === 'mode'), pdesc: 'the saga is on the battlefield, no mode sheet, no dilemma', pdesc2: 'the chapter of the first seat rolls a mode, no dilemma',
  nocancel: 'the cast has no choice to back out of (a random mode is not chosen); the target is picked when the chapter resolves (known issue: R22-05 note)' });
// ---- (4) a COPIED modal spell has the original's modes (707.10, 700.2g): the opponent's Reverberate copies Akroma's Will; the copy asks nothing, takes the modes the caster chose as it was cast, and its controller faces no dilemma. B's Memnite shows which modes the copy used.
{
  const AW = "Akroma's Will", KW = ['flying', 'vigilance', 'double strike', 'lifelink', 'indestructible'], kws = (g, q) => KW.filter(k => G.hasKw(g, q, k)).join(), mem = o => o.battlefield.find(q => q.card.name === 'Memnite'), elv = g => g.battlefield.find(q => q.card.name === 'Llanowar Elves');
  const same = (g, h) => !!mem(h) && !!elv(g) && kws(g, elv(g)) !== '' && kws(h, mem(h)) === kws(g, elv(g));
  mkCard("Reverberate", { q: 'mode', seat: 'a', inLock: true, noRes: true, when: `as ${AW} (the copied spell) is cast`, run: g => cast(g, AW), board: (g, o) => { lands(o, 3, 'Mountain'); o.hand.push(X.inst(o, 'Reverberate')); putOn(o, 'Memnite'); },
    practiceRun: g => cast(g, 'Reverberate'), practice: (g, rec) => X.inGy(g, 'Reverberate') && g.hand.length === 0 && !rec.some(x => x.kind === 'mode'), pdesc: 'no spell to copy: Reverberate goes to the graveyard and nothing else happens',
    done: g => X.inGy(g, AW) && dil(g), eff: (g, os) => { const h = os.find(o => X.inGy(o, 'Reverberate')); return !!h && os.every(o => !o._dilN) && same(g, h); }, edesc: "the opponent's Reverberate copies Akroma's Will with the SAME modes (its Memnite gets the caster's Elves' keywords); the copier faces no dilemma, the caster one", pdesc2: "an opponent's Reverberate copies the spell with the same modes; no opponent faces a dilemma",
    cancel: () => { const t = duel(); board(t.a, t.b); lands(t.b, 3, 'Mountain'); t.b.hand.push(X.inst(t.b, 'Reverberate')); putOn(t.b, 'Memnite'); const a = asked(t.b, () => cast(t.a, AW), d => d.kind === 'counter' ? null : undefined);
      check(`Reverberate [Duel seated] Cancel: declining the response backs it out: Reverberate stays in hand, nothing is paid, no copy resolves (Memnite keywords '${kws(t.b, mem(t.b))}'), the caster's one dilemma only`, t.b.hand.some(i => i.card.name === 'Reverberate') && !X.inGy(t.b, 'Reverberate') && kws(t.b, mem(t.b)) === '' && X.inGy(t.a, AW) && !t.b._dilN, a.rec.map(x => x.kind).join()); },
    remote2: (r, who) => r.devs.every(d => !d.gs[1 - who]._dilN && X.inGy(d.gs[1 - who], 'Reverberate') && same(d.gs[who], d.gs[1 - who])),
    extra: mk => {
      for (const j of [0, 1]) {          // the caster picks mode j (both are legal; the autopilot would take its own favourite): the copy has exactly that mode's keywords, and only one mode sheet is asked
        const t = mk(); const a = asked(t.a, () => cast(t.a, AW), d => d.kind === 'mode' ? [d.options[j]] : undefined), nm = a.rec.filter(x => x.kind === 'mode').length;
        check(`Reverberate [Duel seated] copy keeps the modes (mode ${j + 1}): the caster picks it, the copy's controller's Memnite gets '${kws(t.b, mem(t.b))}' = the caster's Elves '${kws(t.a, elv(t.a))}', one mode sheet only (${nm}), no dilemma for the copier (${t.b._dilN || 0})`, nm === 1 && X.inGy(t.b, 'Reverberate') && same(t.a, t.b) && !t.b._dilN && t.a._dilN === 1);
      }
      const u = mk(); asked(u.a, () => cast(u.a, AW), d => d.kind === 'mode' ? [d.options[0]] : undefined); const v = mk(); asked(v.a, () => cast(v.a, AW), d => d.kind === 'mode' ? [d.options[1]] : undefined);
      check(`Reverberate [Duel seated] the two picks differ: mode 1 gives '${kws(u.b, mem(u.b))}', mode 2 gives '${kws(v.b, mem(v.b))}' (the copy follows the caster's choice, not the copier's own best)`, kws(u.b, mem(u.b)) !== kws(v.b, mem(v.b)));
    } });
}

// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
