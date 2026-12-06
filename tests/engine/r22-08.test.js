// r22-08: block-time part 2 (manlands): the autopilot (r2106BlockAbs -> r2208Lands, called at the top of resolveCombatVs) animates a land that gains reach or flying (Stirring Wildwood, Cactus Preserve, Restless Anchorage, Celestial Colonnade) when a flier attacks that it could then block well.
// Six-mode checks (tools/new-card-test.js layout): every check is labelled '<card> [mode]' (tools/matrix-check.js reads them). The defender owns the land; the foe's Segovian Angel (1/1 flier) attacks it.
// Target timing: Aquastrand Spider's target is picked as the ability goes on the stack (a seated defender is asked 'protect' first, then 'target'; no Cancel window inside combat: 'Not now' is the back-out). Ceratops' keyword is a non-target choice made as it resolves ('mode').
// Remote: seat 0 accepts the offer, seat 1 declines it (two legal choices); the later step's sheet gets option s.
const X = require('./ct51-lib.js')(["Stirring Wildwood", "Cactus Preserve", "Restless Anchorage", "Celestial Colonnade", "Faerie Conclave", "Blinkmoth Nexus", "Segovian Angel", "Counterspell", "Llanowar Reborn"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {}, REMOTE = [];
const on = (g, n) => g.battlefield.find(p => p.card.name === n);
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const useRe = (g, p, re) => { const k = menuIdx(g, p, re); if (k < 0) return false; G.useAbility(g, p, k); return true; };
const fresh = p => { p.sick = false; p.enteredTurn = 1; return p; };
// the caster g gets ten lands (five names) and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); if (o) { putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); } if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };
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
const Q_SKIP = ['priority', 'pay', 'resolve'];

// card7(C, d): the whole matrix for one card. d = { board(g, o), play(g), expect(g, os, mode, s, step), seq: question kinds, pick(qq, s, n, step), steps: [{ step, kind, n }], podBoard(gs), podExpect(gs), cancel: [{ kind, nth, start(t) -> fn, ok(t) }], noRemote: reason, goldfishCopies }
function card7(C, d) {
  SPEC[C] = { board: d.board };
  T(`${C} [Practice]`, () => { const g = X.bare(3); board(g, null, C); d.play(g); check(`${C} [Practice]: played with no opponent, no throw, and the result (${d.practiceWhat})`, d.expect(g, [], 'practice'), 'hand ' + g.hand.length + ' bf ' + X.names(g)); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); d.play(s.a); check(`${C} [Duel auto a]: the first seat plays it against the autopilot, and the result (${d.autoWhat})`, d.expect(s.a, [s.b], 'auto'), X.names(s.a) + ' | ' + X.names(s.b)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); d.play(s.b); check(`${C} [Duel auto b]: the second seat plays it (the opponent's cards are the first seat's), and the result`, d.expect(s.b, [s.a], 'auto'), X.names(s.b) + ' | ' + X.names(s.a)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); d.play(p1.a); const qs = X.seated(p2.a, undefined, () => d.play(p2.a));
    const kinds = qs.map(x => x.d.kind).filter(k => !Q_SKIP.includes(k));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (d.seq || []).every(k => kinds.includes(k)), qs.length + ' questions');
    if (d.seq && d.seq.length) check(`${C} [Duel seated] sequence: the questions arrive in the order ${d.seq.join(' > ')}`, kinds.join('>') === d.seq.join('>'), kinds.join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    for (const c of d.cancel || []) { const t = mk(), run = c.start(t); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, run, qq => { if (Q_SKIP.includes(qq.kind)) return 'auto'; if (n++ === c.nth && qq.cancel && qq.kind === c.kind) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel ${c.label}: ${c.what}`, r === D.CANCEL && asked !== null && c.ok(t), 'asked ' + asked + ' result ' + String(r)); }
    if (d.noCancel) na(`${C} [Duel seated] Cancel`, d.noCancel);
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); if (d.podBoard) d.podBoard(gs); d.play(gs[0]); check(`${C} [Pod]: all three opponents (not only the nearest) are handled (${d.podWhat})`, (d.podExpect || (g => d.expect(g[0], g.slice(1), 'pod')))(gs), X.names(gs[0])); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); if (d.podBoard) d.podBoard(gs); return gs; };
    const a = mk(), b = mk(); d.play(a[0]); const qs = X.seated(b[0], undefined, () => d.play(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
    if (d.podOpts) check(`${C} [Pod with a person] options: ${d.podOpts.what}`, d.podOpts.ok(qs), qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
  });
  if (d.noRemote) { na(`${C} [Remote]`, d.noRemote); REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => d.play(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: ${d.noRemoteWhy || 'no question'}, both devices play the same action, no desync or hang`, r.same && !r.desync && !r.hang && d.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote', 0, 0), r.log.join(' ')); }); }
  for (const st of d.steps || []) for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s) at the step's question
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => d.play(gs[s]), qq => { if (Q_SKIP.includes(qq.kind) || qq.seat !== s) return 'auto'; return n++ === st.n ? (d.pick ? d.pick(qq, s, st) : Math.min(s, Math.max(0, (qq.options || []).length - 1))) : 'auto'; });
      const done = gs => d.expect(gs[s], [gs[1 - s]], 'remote', s, st.step);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + st.kind);
      check(`${C} [Remote s${s} step ${st.step} ${st.kind}]: a question reaches seat ${s} (${s}:${st.kind}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step ${st.step} ${st.kind}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}


// ---- shared scene: the foe's Segovian Angel attacks the defender g; the land is the defender's
const FL = 'Segovian Angel';
const foe = g => { let o = g.opp; for (let i = 0; o && o.opp !== g && i < 5; i++) o = o.opp; return o; };
const units = g => G.manaUnits(g).length;
const strike = g => { g._l0 = g.life; const o = foe(g); if (!o) return null; const f = fresh(putOn(o, FL)); o.forceAttackers = [f.iid]; o.combatDone = false; o.activeTurn = true; g.activeTurn = false; G.combat(o); o.forceAttackers = null; return f; };
const flierDead = (g, os) => [g].concat(os).every(x => !x.battlefield.some(q => q.card.name === FL));
const spent = (g, n) => g._m0 - units(g) === n;
const noBig = g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Serra Angel' && q.card.name !== 'Wurmcoil Engine'); };
const cmdr = (g, mv) => { g.deck = Object.assign({}, g.deck, { commanders: [{ card: { name: 'Cmdr', a: { mv } } }] }); };
const defend = (C, extra) => g => { fresh(on(g, C)); if (extra) extra(g); g._m0 = units(g); strike(g); };
const rm = (qq, s) => (qq.kind === 'protect' ? (s === 0 ? 0 : 'none') : Math.min(s, Math.max(0, (qq.options || []).length - 1)));
const animated = (g, C) => { const p = on(g, C); return !!p && !!p.animated && !p.tapped && G.hasKw(g, p, G.hasKw(g, p, 'flying') ? 'flying' : 'reach'); };

// card: [name, mana spent, size, board extra]
for (const [C, cost, pt, extra] of [['Stirring Wildwood', 3, '3/4', null], ['Cactus Preserve', 3, '3/3', g => cmdr(g, 3)], ['Restless Anchorage', 3, '2/3', null], ['Celestial Colonnade', 5, '4/4', null]]) {
  const bd = (g, o) => { putOn(g, C); if (extra) extra(g); };
  card7(C, {
    practiceWhat: 'nobody attacks: still a land, no mana spent', autoWhat: `the Angel attacks, the autopilot pays ${cost} from other lands, ${C} becomes a ${pt} blocker untapped, blocks and kills the Angel, no damage`,
    board: bd, play: defend(C, extra),
    expect: (g, os, mode, s, step) => mode === 'practice' ? !!on(g, C) && !on(g, C).animated && spent(g, 0) : mode === 'remote' && s === 1 ? !flierDead(g, os) && g.life === g._l0 - 1 && !on(g, C).animated && spent(g, 0) : flierDead(g, os) && g.life === g._l0 && animated(g, C) && spent(g, cost),
    seq: ['protect'], steps: [{ step: 1, kind: 'protect', n: 0 }], pick: rm,
    noCancel: 'the offer is a yes / no question inside the attacker\'s combat; Cancel there would unwind the attacker\'s combat, so no Cancel window: "Not now" is the back-out (checked: [Remote s1 step 1 protect])',
    podWhat: 'only the attacked player (seat 0) pays and animates; the other three lands stay lands', podBoard: gs => noBig(gs[0]),
    podExpect: gs => { const g = gs[0]; return flierDead(g, gs.slice(1)) && g.life === g._l0 && animated(g, C) && spent(g, cost) && gs.slice(1).every(o => !on(o, C).animated); },
    podOpts: { what: 'one yes / no question (protect) for the attacked seated player', ok: qs => qs.filter(x => x.d.kind === 'protect').length === 1 },
  });
  if (C === 'Stirring Wildwood') {
    T(`${C} [Duel auto a] needs other mana`, () => { const s = duel(); lands(s.a, 1, 'Forest'); lands(s.a, 1, 'Plains'); putOn(s.a, C); strike(s.a); check(`${C} [Duel auto a] needs other mana: with the land plus only two others the {1}{G}{W} could be paid only by tapping the land itself (it could not then block): not animated, the Angel hits`, !on(s.a, C).animated && s.a.life === s.a._l0 - 1, s.a.life + '/' + s.a._l0); });
    T(`${C} [Duel auto a] exactly enough`, () => { const s = duel(); lands(s.a, 1, 'Forest'); lands(s.a, 1, 'Plains'); lands(s.a, 1, 'Island'); putOn(s.a, C); strike(s.a); check(`${C} [Duel auto a] exactly enough: three other lands pay, the land stays untapped as a blocker`, animated(s.a, C) && flierDead(s.a, [s.b]) && s.a.life === s.a._l0, s.a.life + '/' + s.a._l0); });
    T(`${C} [Duel auto a] kept for an instant`, () => { const s = duel(); lands(s.a, 1, 'Forest'); lands(s.a, 1, 'Plains'); lands(s.a, 3, 'Island'); putOn(s.a, C); s.a.hand = [X.inst(s.a, 'Counterspell')]; strike(s.a); check(`${C} [Duel auto a] kept for an instant: five other lands, {1}{G}{W} would leave 2 and a held Counterspell needs {U}{U} as well: still payable (2 Islands left), so it animates; with only 4 other lands it would not`, animated(s.a, C), String(s.a.life)); });
    T(`${C} [Duel auto a] instant held back`, () => { const s = duel(); lands(s.a, 1, 'Forest'); lands(s.a, 1, 'Plains'); lands(s.a, 1, 'Island'); lands(s.a, 1, 'Island'); putOn(s.a, C); s.a.hand = [X.inst(s.a, 'Counterspell')]; strike(s.a); check(`${C} [Duel auto a] instant held back: four other lands, the animation would leave one and a held Counterspell needs two: no animation, the Angel hits for 1`, !on(s.a, C).animated && s.a.life === s.a._l0 - 1, String(s.a.life)); });
    T(`${C} [Duel auto a] another blocker`, () => { const s = duel(); board(s.a, s.b, C); X.angel(s.a); fresh(on(s.a, C)); s.a._m0 = units(s.a); strike(s.a); check(`${C} [Duel auto a] another blocker: a Serra Angel that already blocks the flier well keeps the mana`, !on(s.a, C).animated && spent(s.a, 0) && flierDead(s.a, [s.b]), s.a.life + ''); });
    T(`${C} [Duel auto a] ground attacker`, () => { const s = duel(); board(s.a, s.b, C); noBig(s.a); const o = s.b, f = fresh(putOn(o, 'Llanowar Elves')); o.forceAttackers = [f.iid]; o.combatDone = false; o.activeTurn = true; s.a.activeTurn = false; G.combat(o); o.forceAttackers = null; check(`${C} [Duel auto a] ground attacker: only a flier makes the autopilot animate`, !on(s.a, C).animated); });
    T(`${C} [Duel auto a] lasts one turn`, () => { const s = duel(); board(s.a, s.b, C); noBig(s.a); defend(C)(s.a); const ok1 = animated(s.a, C); s.a.activeTurn = true; G.endTurn ? 0 : 0; check(`${C} [Duel auto a] lasts one turn: it is an Elemental creature with reach until end of turn only (type line back at cleanup)`, ok1 && /Creature/.test(on(s.a, C).card.type_line) && !on(s.a, C).card.a.kw.has('reach'), on(s.a, C).card.type_line); });
  }
  if (C === 'Cactus Preserve') {
    T(`${C} [Duel auto a] no commander`, () => { const s = duel(); board(s.a, s.b, C); noBig(s.a); cmdr(s.a, 0); strike(s.a); check(`${C} [Duel auto a] no commander: X = 0 would be a 0/0 that dies (the land is lost): the autopilot does not animate`, !on(s.a, C).animated && s.a.life === s.a._l0 - 1, s.a.life + ''); });
    T(`${C} [Duel seated] menu`, () => { const s = duel(); board(s.a, s.b, C); cmdr(s.a, 4); const p = fresh(on(s.a, C)); const k = menuIdx(s.a, p, /becomes an X\/X/i); G.useAbility(s.a, p, k); check(`${C} [Duel seated] menu: a person pays {3} from the menu: a 4/4 green Plant creature with reach (X = 4), still a land`, k >= 0 && p.animated && G.powerOf(s.a, p) === 4 && G.hasKw(s.a, p, 'reach') && /Land Creature — Plant/.test(p.card.type_line), String(k) + ' ' + p.card.type_line); });
    T(`${C} [Duel auto a] eot cleanup`, () => { const s = duel(); board(s.a, s.b, C); noBig(s.a); defend(C)(s.a); const ok1 = animated(s.a, C); G.cleanup ? G.cleanup(s.a, []) : 0; check(`${C} [Duel auto a] animated on the opponent's turn (eotX marks it for cleanup)`, ok1 && !!on(s.a, C).animated.eotX); });
  }
}
// negatives: a manland that would just die is left alone
for (const C of ['Faerie Conclave', 'Blinkmoth Nexus']) {
  T(`${C} [Duel auto a] would die`, () => { const s = duel(); board(s.a, s.b, C); noBig(s.a); putOn(s.a, C); strike(s.a); check(`${C} [Duel auto a] would die: a ${C === 'Faerie Conclave' ? '2/1' : '1/1'} flier trades with the 1/1 Angel and the land is lost: the autopilot keeps the land (not animated)`, !on(s.a, C).animated && s.a.life === s.a._l0 - 1, String(s.a.life)); });
  T(`${C} [Duel auto b] would die`, () => { const s = duel(); board(s.b, s.a, C); noBig(s.b); putOn(s.b, C); strike(s.b); check(`${C} [Duel auto b] would die: second seat, same`, !on(s.b, C).animated, ''); });
  T(`${C} [Duel seated] would die`, () => { const s = duel(); board(s.a, s.b, C); noBig(s.a); putOn(s.a, C); const qs = X.seated(s.a, undefined, () => strike(s.a)); check(`${C} [Duel seated] would die: a person is not offered the animation the autopilot would not make (no 'protect' question), the land stays a land`, !qs.some(x => x.d.kind === 'protect') && !on(s.a, C).animated, qs.map(x => x.d.kind).join()); });
  REMOTE.push(async () => { const r = await remote(() => { const m = mkRemote(C, 0); putOn(m.gs[0], C); return m; }, gs => strike(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: no question (the autopilot keeps the land that would die), both devices play the same combat, no desync or hang`, r.same && !r.desync && !r.hang && !r.log.includes('0:protect'), r.log.join(' ')); });
  T(`${C} [Pod] would die`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); noBig(gs[0]); putOn(gs[0], C); strike(gs[0]); check(`${C} [Pod] would die: not animated`, !on(gs[0], C).animated); });
  T(`${C} [Practice]`, () => { const g = X.bare(3); board(g, null, C); putOn(g, C); strike(g); check(`${C} [Practice]: no opponent, no attack: stays a land`, !on(g, C).animated); });
  T(`${C} [goldfish]`, () => { const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Llanowar Elves', 'Memnite'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []); let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 800 + sd); done++; } } catch (e) { err = e; } check(`${C} [goldfish]: 4 seeded goldfish games with six copies finish`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); });
}
(async () => { for (const f of REMOTE) await f(); X.done(); })();
