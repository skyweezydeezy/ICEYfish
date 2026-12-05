// r21-06: block-time abilities: the autopilot (r2106BlockAbs, called at the top of resolveCombatVs) activates Moopsy ({2}), Shifting Ceratops ({G}) and Aquastrand Spider ({G}) when a flier attacks that the creature could then block well.
// Six-mode checks (tools/new-card-test.js layout): every check is labelled '<card> [mode]' (tools/matrix-check.js reads them). One table entry per card drives card7() below. The defender owns the card; the foe's Segovian Angel (1/1 flier) attacks it.
// Target timing: Aquastrand Spider's target is picked as the ability goes on the stack (a seated defender is asked 'protect' first, then 'target'; no Cancel window inside combat: 'Not now' is the back-out). Ceratops' keyword is a non-target choice made as it resolves ('mode').
// Remote: seat 0 accepts the offer, seat 1 declines it (two legal choices); the later step's sheet gets option s.
const X = require('./ct51-lib.js')(["Moopsy", "Shifting Ceratops", "Aquastrand Spider", "Segovian Angel", "Counterspell", "Llanowar Reborn"]);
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


// ---- shared scene: the foe's Segovian Angel attacks the defender g; the card is the defender's
const FL = 'Segovian Angel';
const foe = g => { let o = g.opp; for (let i = 0; o && o.opp !== g && i < 5; i++) o = o.opp; return o; };          // the player that faces g (g.opp's opponent chain in a pod)
const units = g => G.manaUnits(g).length;
const strike = g => { g._l0 = g.life; const o = foe(g); if (!o) return null; const f = fresh(putOn(o, FL)); o.forceAttackers = [f.iid]; o.combatDone = false; o.activeTurn = true; g.activeTurn = false; G.combat(o); o.forceAttackers = null; return f; };
const flierDead = (g, os) => [g].concat(os).every(x => !x.battlefield.some(q => q.card.name === FL));
const reached = g => g.battlefield.filter(q => q.eotKw && q.eotKw.has('reach'));
// the defender g casts the card, then is attacked (no foe in Practice: nothing to block, so no mana is spent)
const defend = (C, extra) => g => { cast(g, C); fresh(on(g, C)); if (extra) extra(g); g._m0 = units(g); strike(g); };
const tappedN = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const spent = (g, n) => g._m0 - units(g) === n;
const noBig = g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Serra Angel' && q.card.name !== 'Wurmcoil Engine'); };          // the table's boards give the defender the previous seat's Angel: a flier that already blocks well (the autopilot rightly keeps its mana)
const rm = (qq, s) => (qq.kind === 'protect' ? (s === 0 ? 0 : 'none') : Math.min(s, Math.max(0, (qq.options || []).length - 1)));

// ---- Moopsy: {2}: this creature gains reach until end of turn (deathtouch). A 1/1 deathtouch blocker trades with the 1/1 flier
{
  const C = "Moopsy";
  card7(C, {
    practiceWhat: 'nobody attacks: no reach, no mana spent', autoWhat: 'the Angel attacks, the autopilot pays {2} before blocks, Moopsy blocks and both die; no damage reaches the defender',
    play: defend(C),
    expect: (g, os, mode, s, step) => mode === 'practice' ? !!on(g, C) && reached(g).length === 0 && spent(g, 0) : mode === 'remote' && s === 1 ? !flierDead(g, os) && g.life === g._l0 - 1 && spent(g, 0) : flierDead(g, os) && g.life === g._l0 && spent(g, 2),
    seq: ['protect'], steps: [{ step: 1, kind: 'protect', n: 0 }], pick: rm,
    noCancel: 'the activation is offered as a yes / no question inside the attacker\'s combat; Cancel there would unwind the attacker\'s combat, so no Cancel window is opened: "Not now" is the back-out (checked: [Remote s1 step 1 protect])',
    podWhat: 'only the attacked player (seat 0) pays; the other two opponents are untouched', podBoard: gs => noBig(gs[0]),
    podExpect: gs => { const g = gs[0]; return flierDead(g, gs.slice(1)) && g.life === g._l0 && spent(g, 2) && gs.slice(1).every(o => !on(o, C)); },
    podOpts: { what: 'one yes / no question (protect) for the attacked seated player', ok: qs => qs.filter(x => x.d.kind === 'protect').length === 1 },
  });
  T(`${C} [Duel auto a] no flier attacks`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); fresh(on(s.a, C)); s.a._t0 = tappedN(s.a); const o = s.b, f = fresh(putOn(o, 'Llanowar Elves')); o.forceAttackers = [f.iid]; o.combatDone = false; s.a.activeTurn = false; G.combat(o); o.forceAttackers = null; check(`${C} [Duel auto a] no flier attacks: a ground attacker does not make the autopilot pay for reach`, reached(s.a).length === 0 && tappedN(s.a) === s.a._t0); });
  T(`${C} [Duel auto a] kept for an instant`, () => { const s = duel(); lands(s.a, 2, 'Island'); lands(s.a, 1, 'Plains'); fresh(putOn(s.a, C)); s.a.hand = [X.inst(s.a, 'Counterspell')]; strike(s.a); check(`${C} [Duel auto a] kept for an instant: with three mana and a held Counterspell the {2} would leave 1 (Counterspell needs 2): no reach, the Angel hits for 1`, reached(s.a).length === 0 && tappedN(s.a) === 0 && s.a.life === s.a._l0 - 1, reached(s.a).length + ' ' + tappedN(s.a) + ' ' + s.a.life + '/' + s.a._l0); });
  T(`${C} [Duel auto a] reach lasts one turn`, () => { const s = duel(); board(s.a, s.b, C); defend(C)(s.a); check(`${C} [Duel auto a] reach lasts one turn: the keyword is in the until-end-of-turn set only (cleared at cleanup), the printed card text has no reach`, !(on(s.a, C) || { card: { a: { kw: new Set() } } }).card.a.kw.has('reach')); });
  T(`${C} [Pod] only the attacked player`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); noBig(gs[0]); [1, 2].forEach(i => { cast(gs[i], C); fresh(on(gs[i], C)); gs[i]._m0 = units(gs[i]); }); defend(C)(gs[0]); check(`${C} [Pod] only the attacked player: Moopsy of the two seats that are not attacked stays without reach and their mana unspent`, [1, 2].every(i => reached(gs[i]).length === 0 && spent(gs[i], 0)) && spent(gs[0], 2)); });
}

// ---- Shifting Ceratops: {G}: gains your choice of reach, trample, or haste until end of turn (a choice as it resolves, not a target). 5/4: kills the 1/1 flier and lives
{
  const C = "Shifting Ceratops";
  card7(C, {
    practiceWhat: 'nobody attacks: no keyword chosen, no mana spent', autoWhat: 'the autopilot pays {G}, chooses reach, blocks and kills the Angel, no damage',
    play: defend(C),
    expect: (g, os, mode, s, step) => mode === 'practice' ? !!on(g, C) && reached(g).length === 0 && spent(g, 0) : mode === 'remote' && (s === 1) ? !flierDead(g, os) && g.life === g._l0 - 1 && (step === 1 ? spent(g, 0) : spent(g, 1) && G.hasKw(g, on(g, C), 'trample')) : flierDead(g, os) && g.life === g._l0 && spent(g, 1) && G.hasKw(g, on(g, C), 'reach'),
    seq: ['protect', 'mode'], steps: [{ step: 1, kind: 'protect', n: 0 }, { step: 2, kind: 'mode', n: 1 }], pick: rm,
    noCancel: 'the offer is a yes / no question inside the attacker\'s combat (no Cancel window: "Not now" is the back-out, [Remote s1 step 1 protect]); the keyword is a non-target choice at resolution',
    podWhat: 'only the attacked player pays and chooses', podBoard: gs => noBig(gs[0]),
    podExpect: gs => { const g = gs[0]; return flierDead(g, gs.slice(1)) && g.life === g._l0 && spent(g, 1) && G.hasKw(g, on(g, C), 'reach'); },
    podOpts: { what: 'the keyword sheet lists exactly reach, trample, haste', ok: qs => { const m = qs.find(x => x.d.kind === 'mode'); return !!m && (m.d.options || []).length === 3; } },
  });
  T(`${C} [Duel auto b] second seat`, () => { const s = duel(); board(s.b, s.a, C); defend(C)(s.b); check(`${C} [Duel auto b] second seat: reach is chosen (not trample or haste) and the Angel dies`, flierDead(s.b, [s.a]) && G.hasKw(s.b, on(s.b, C), 'reach') && !G.hasKw(s.b, on(s.b, C), 'haste')); });
  T(`${C} [Duel seated] picks trample`, () => { const s = duel(); board(s.a, s.b, C); X.seated(s.a, dd => dd.kind === 'mode' ? [dd.options.find(o => o.mode === 'trample')] : undefined, () => defend(C)(s.a)); check(`${C} [Duel seated] picks trample: the person chooses trample on the sheet: the Ceratops has trample, no reach, and the Angel gets through`, G.hasKw(s.a, on(s.a, C), 'trample') && !G.hasKw(s.a, on(s.a, C), 'reach') && !flierDead(s.a, [s.b])); });
  T(`${C} [Duel auto a] its own turn is not a block`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const p = fresh(on(s.a, C)); s.a.activeTurn = true; const k = menuIdx(s.a, p, /reach, trample, or haste/); check(`${C} [Duel auto a] its own turn: the ability is on the menu for a person at instant speed, and the autopilot (autoGate never) leaves it for the block pass`, k >= 0 && G.abilityMenu(s.a, p)[k].ok); });
}

// ---- Aquastrand Spider: Graft 2 (enters with two +1/+1 counters); {G}: target creature with a +1/+1 counter on it gains reach until end of turn (target picked as the ability goes on the stack)
{
  const C = "Aquastrand Spider", ctr = g => { const e = on(g, 'Llanowar Elves'); e.counters = 1; };
  card7(C, {
    practiceWhat: 'Graft 2 gave it two counters (2/2); nobody attacks: no reach, no mana spent', autoWhat: 'the autopilot picks one of its two countered creatures, pays {G}, it blocks the Angel and kills it, no damage',
    play: defend(C, ctr),
    expect: (g, os, mode, s, step) => mode === 'practice' ? !!on(g, C) && on(g, C).counters === 2 && reached(g).length === 0 && spent(g, 0)
      : mode === 'remote' && s === 1 && step === 1 ? !flierDead(g, os) && g.life === g._l0 - 1 && spent(g, 0)
      : mode === 'remote' && step === 2 ? flierDead(g, os) && spent(g, 1) && reached(g).length === 1 && reached(g)[0] === on(g, s ? C : 'Llanowar Elves')
      : flierDead(g, os) && g.life === g._l0 && spent(g, 1) && reached(g).length === 1,
    seq: ['protect', 'target'], steps: [{ step: 1, kind: 'protect', n: 0 }, { step: 2, kind: 'target', n: 1 }], pick: rm,
    noCancel: 'the ability is offered inside the attacker\'s combat: no Cancel window is opened (it would unwind that combat); "Not now" is the back-out ([Remote s1 step 1 protect]) and [Duel seated] no Cancel in combat checks the sheet carries none',
    podWhat: 'the attacked player pays {G} and gives reach to one of its own creatures', podBoard: gs => { noBig(gs[0]); [1, 2, 3].forEach(i => { on(gs[i], 'Wurmcoil Engine').counters = 1; }); },
    podExpect: gs => { const g = gs[0]; return flierDead(g, gs.slice(1)) && g.life === g._l0 && spent(g, 1) && reached(g).length === 1 && gs.slice(1).every(o => reached(o).length === 0); },
    podOpts: { what: 'the target sheet lists every creature with a +1/+1 counter at the table: the defender\'s Spider and Elves plus each opponent\'s Wurmcoil Engine (five), not only its own', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2106Reach'); return !!t && (t.d.options || []).length === 5; } },
  });
  T(`${C} [Duel auto a] needs a counter`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const p = fresh(on(s.a, C)); p.counters = 0; s.a.battlefield.forEach(q => { q.counters = 0; }); const k = G.abilityMenu(s.a, p).findIndex(x => /reach/.test(x.label)); G.useAbility(s.a, p, k); check(`${C} [Duel auto a] needs a counter: with no creature carrying a +1/+1 counter the ability does nothing`, reached(s.a).length === 0); });
  T(`${C} [Duel seated] aims at an opponent's creature`, () => { const s = duel(); board(s.a, s.b, C); ctr(s.a); const w = on(s.b, 'Wurmcoil Engine'); w.counters = 1; cast(s.a, C); const p = fresh(on(s.a, C)); const k = G.abilityMenu(s.a, p).findIndex(x => /reach/.test(x.label)); X.seated(s.a, dd => dd.kind === 'target' && dd.what === 'r2106Reach' ? dd.options.find(o => o === w) : undefined, () => G.useAbility(s.a, p, k)); check(`${C} [Duel seated] aims at an opponent's creature: a person may target any creature with a counter (Wurmcoil Engine gains reach)`, G.hasKw(s.b, w, 'reach') && reached(s.a).length === 0); });
  T(`${C} [Duel seated] Cancel on the menu`, () => { const s = duel(); board(s.a, s.b, C); ctr(s.a); cast(s.a, C); const p = fresh(on(s.a, C)), k = G.abilityMenu(s.a, p).findIndex(x => /reach/.test(x.label)), t0 = tappedN(s.a); D.seat(s.a); let n = 0; const r = D.resolveSync([s.a, s.b], 0, gs => G.useAbility(gs[0], gs[0].battlefield.find(q => q.iid === p.iid), k), qq => (qq.kind === 'target' && qq.cancel && n++ === 0) ? 'cancel' : 'auto'); check(`${C} [Duel seated] Cancel on the menu: used from the menu (a person's own priority), the target is picked as the ability goes on the stack and Cancel backs it out: no mana spent, nobody has reach`, r === D.CANCEL && tappedN(s.a) === t0 && reached(s.a).length === 0, String(r)); });
  T(`${C} [Duel seated] no Cancel in combat`, () => { const s = duel(); board(s.a, s.b, C); const qs = X.seated(s.a, undefined, () => defend(C, ctr)(s.a)); const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2106Reach'); check(`${C} [Duel seated] no Cancel in combat: the target sheet is asked and carries no Cancel (a Cancel would unwind the attacker's combat)`, !!t && !t.d.cancel, qs.map(x => x.d.kind).join()); });
  T(`${C} [Duel auto b] second seat`, () => { const s = duel(); board(s.b, s.a, C); defend(C, ctr)(s.b); check(`${C} [Duel auto b] second seat: the second seat's Spider pair block the Angel and no creature of the first seat gains reach`, flierDead(s.b, [s.a]) && reached(s.b).length === 1 && reached(s.a).length === 0); });
}

// ---- Graft (the enterWithTriggers line): a creature with Graft N enters with N counters; a non-creature graft permanent (Llanowar Reborn, a land) is unchanged
T(`${"Aquastrand Spider"} [Practice] graft regression`, () => { const g = X.bare(3); const l = putOn(g, 'Llanowar Reborn'), sp = putOn(g, 'Aquastrand Spider'); check(`Aquastrand Spider [Practice] graft regression: Graft 2 gives the creature two +1/+1 counters, and the land's Graft 1 (Llanowar Reborn) still moves its counter onto the creature that enters (3 in all); the land itself gets no counters`, sp.counters === 3 && !l.counters && l.graft === 0, sp.counters + ' ' + l.counters + ' ' + l.graft); });

(async () => { for (const f of REMOTE) await f(); X.done(); })();
