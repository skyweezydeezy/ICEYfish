// r20-04: Star Trek "other" group: Rules of Acquisition, Seven of Nine Unassimilated, Captain Jonathan Archer, Glory to the Empire!, Rok-Tahk Budding Scientist, Moopsy, Picard Leading by Example.
// Six-mode checks (tools/new-card-test.js layout): every check is labelled '<card> [mode]' (tools/matrix-check.js reads them). One table entry per card drives card7() below.
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Target timing: Rules of Acquisition picks mode and targets as the spell is cast; Archer's and Picard's pump target is picked as the ability goes on the stack (Cancel backs both out). Unassimilated's discard is a resolution-time choice (not a target).
const X = require('./ct51-lib.js')(["Rules of Acquisition", "Seven of Nine, Unassimilated", "Captain Jonathan Archer", "Glory to the Empire!", "Rok-Tahk, Budding Scientist", "Moopsy", "Picard, Leading by Example", "Wastes", "Reliquary Tower"]);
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

// ---- Rules of Acquisition: sorcery, modal: mode and targets chosen as it is cast (Cancel at each step backs the cast out). Mode order on the sheet: the 3rd Rule (value 5), the 98th Rule (value 2)
{
  const C = "Rules of Acquisition", nm = g => g.battlefield.map(p => p.card.name);
  const took = (g, os) => nm(g).includes('Wurmcoil Engine') && !nm(os[0]).includes('Wurmcoil Engine') && os[0].hand.length === 3 && g.hand.length === 0;          // the autopilot takes their best permanent (Wurmcoil Engine); that opponent draws three
  const gave = (g, os) => nm(os[0]).includes('Llanowar Elves') && !nm(g).includes('Llanowar Elves') && g.hand.length === 3;          // the 98th Rule: the opponent gains my Elves (my only nonland permanent), I draw three
  card7(C, {
    practiceWhat: 'no opponent: nothing changes, nothing drawn', autoWhat: 'Wurmcoil Engine changes sides, the opponent draws three', podWhat: 'the best permanent sits on the THIRD opponent only and is the one taken; only that player draws',
    play: g => cast(g, C),
    expect: (g, os, mode, s, step) => mode === 'practice' ? g.hand.length === 0 && nm(g).includes('Llanowar Elves') && nm(g).length === 11 : mode === 'remote' ? (step === 1 && s === 1 ? gave(g, os) : step === 2 ? nm(g).includes(s ? 'Wurmcoil Engine' : 'Serra Angel') && !nm(os[0]).includes(s ? 'Wurmcoil Engine' : 'Serra Angel') && os[0].hand.length === 3 : took(g, os)) : took(g, os),
    seq: ['mode', 'target'], steps: [{ step: 1, kind: 'mode', n: 0 }, { step: 2, kind: 'target', n: 1 }],
    podBoard: gs => { gs[1].battlefield = gs[1].battlefield.filter(q => q.card.name === 'Llanowar Elves'); gs[2].battlefield = gs[2].battlefield.filter(q => q.card.name === 'Llanowar Elves'); },
    podExpect: gs => { const n3 = gs[3].battlefield.map(q => q.card.name); return nm(gs[0]).includes('Wurmcoil Engine') && !n3.includes('Wurmcoil Engine') && gs[3].hand.length === 3 && gs[1].hand.length === 0 && gs[2].hand.length === 0 && gs[0].hand.length === 0; },
    podOpts: { what: 'the target sheet lists the permanents of all three opponents (not only the nearest)', ok: qs => { const t = qs.find(x => x.d.kind === 'target'); return !!t && (t.d.options || []).length >= 4; } },
    cancel: [{ label: 'step 1', nth: 0, kind: 'mode', what: 'the mode pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)', start: t => { const i = X.inst(t.a, C); t.a.hand.push(i); t.i = i; return gs => G.castCard(gs[0], i, false); }, ok: t => t.a.hand.includes(t.i) && !X.inGy(t.a, C) },
      { label: 'step 2', nth: 1, kind: 'target', what: 'the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)', start: t => { const i = X.inst(t.a, C); t.a.hand.push(i); t.i = i; return gs => G.castCard(gs[0], i, false); }, ok: t => t.a.hand.includes(t.i) && !X.inGy(t.a, C) && nm(t.b).includes('Wurmcoil Engine') }],
  });
  // the 98th Rule through a seated person's mode sheet: the Elves go to the opponent and the caster draws three
  T(`${C} [Duel seated] 98th Rule`, () => { const s = duel(); board(s.a, s.b, C); X.seated(s.a, dd => dd.kind === 'mode' ? [dd.options[1]] : undefined, () => cast(s.a, C)); check(`${C} [Duel seated] 98th Rule: choosing mode 2 gives the Elves to the opponent and the caster draws three`, gave(s.a, [s.b])); });
  // an opponent with nothing to take: the autopilot gives away its own permanent, or does nothing without one; a creature stolen is the opponent's own again after the 98th Rule hands it back
  T(`${C} [Duel auto a] no nonland permanent to take`, () => { const s = duel(); board(s.a, s.b, C); s.b.battlefield = []; cast(s.a, C); check(`${C} [Duel auto a] no target for the 3rd Rule: the autopilot plays the 98th Rule (Elves to the opponent, three cards) instead of an empty 3rd Rule`, gave(s.a, [s.b])); });
  T(`${C} [Duel auto a] lands are not targets`, () => { const s = duel(); board(s.a, s.b, C); s.b.battlefield = s.b.battlefield.filter(q => false); lands(s.b, 3, 'Island'); cast(s.a, C); check(`${C} [Duel auto a] lands are not targets: with only lands on their side the 3rd Rule has no target and the opponent keeps all three Islands (none of them becomes the caster's)`, s.b.battlefield.filter(q => q.card.name === 'Island').length === 3 && s.a.battlefield.filter(q => q.card.name === 'Island').length === 2); });
}

// ---- Seven of Nine, Unassimilated: at the beginning of your first main phase draw, then discard unless five differently named lands; {6}{U}: base 7/9 with seven names (permanent)
{
  const C = "Seven of Nine, Unassimilated";
  const set = (g, o) => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Forest'); const p = fresh(putOn(g, C)); g.hand = [X.inst(g, 'Memnite'), X.inst(g, 'Lightning Bolt')]; g.library = [X.inst(g, 'Sol Ring')].concat(g.library); g.activeTurn = true; return p; };          // four land names (Forest removed): the discard happens
  const trig = g => { const p = on(g, C); G.applyEffects(g, p.card.a.triggers[0].fx, p, [], null); };
  card7(C, {
    board: (g, o) => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Forest'); },
    practiceWhat: 'four land names: drew Sol Ring, discarded one card, hand two', autoWhat: 'drew then discarded: hand two, one card in the graveyard',
    play: g => { const p = fresh(putOn(g, C)); g.hand = [X.inst(g, 'Memnite'), X.inst(g, 'Lightning Bolt')]; g.library = [X.inst(g, 'Sol Ring')].concat(g.library); trig(g); },
    expect: (g, os, mode, s) => g.hand.length === 2 && g.graveyard.length === 1 && (mode !== 'remote' || g.graveyard[0].card.name === ['Memnite', 'Lightning Bolt'][s]),
    seq: ['discard'], steps: [{ step: 1, kind: 'discard', n: 0 }],
    noCancel: 'the discard is a resolution-time choice of the trigger, not a cast cost or a target: nothing to back out of',
    podWhat: 'the trigger only touches its controller: the three opponents keep their hands and graveyards',
    podExpect: gs => gs[0].hand.length === 2 && gs[0].graveyard.length === 1 && gs.slice(1).every(o => o.graveyard.length === 0),
  });
  T(`${C} [Practice] first main phase`, () => { const g = X.bare(3); lands(g, 2, 'Island'); lands(g, 1, 'Plains'); fresh(putOn(g, C)); g.hand = [X.inst(g, 'Memnite')]; const h = g.hand.length; G.beginTurn(g); check(`${C} [Practice] first main phase: the beginning of the turn draws for the turn and the trigger draws and discards (hand ${h} -> ${g.hand.length}, graveyard ${g.graveyard.length})`, g.hand.length === h + 1 && g.graveyard.length === 1); });
  T(`${C} [Practice] five land names`, () => { const g = X.bare(3); board(g, null); fresh(putOn(g, C)); g.hand = [X.inst(g, 'Memnite')]; g.library = [X.inst(g, 'Sol Ring')].concat(g.library); const p = on(g, C); G.applyEffects(g, p.card.a.triggers[0].fx, p, [], null); check(`${C} [Practice] five land names: it draws and does NOT discard (hand 2, graveyard 0)`, g.hand.length === 2 && g.graveyard.length === 0); });
  T(`${C} [Duel auto a] seven land names`, () => { const s = duel(); board(s.a, s.b); lands(s.a, 1, 'Wastes'); lands(s.a, 1, 'Reliquary Tower'); const p = fresh(putOn(s.a, C)); const k = menuIdx(s.a, p, /7\/9/); check(`${C} [Duel auto a] seven land names: the {6}{U} ability is on the menu and makes it a 7/9 for good (${k >= 0})`, k >= 0 && !!G.useAbility(s.a, p, k) && p.r2004Base && G.powerOf(s.a, p) === 7 && G.toughnessOf(s.a, p) === 9); });
  T(`${C} [Duel auto a] six land names`, () => { const s = duel(); board(s.a, s.b); lands(s.a, 2, 'Wastes'); const p = fresh(putOn(s.a, C)); const k = menuIdx(s.a, p, /7\/9/); check(`${C} [Duel auto a] six land names: the ability is listed but not usable (six names, seven needed)`, k >= 0 && !G.abilityMenu(s.a, p)[k].ok); });
  T(`${C} [Duel auto b] seven land names`, () => { const s = duel(); board(s.b, s.a); lands(s.b, 1, 'Wastes'); lands(s.b, 1, 'Reliquary Tower'); const p = fresh(putOn(s.b, C)); const k = menuIdx(s.b, p, /7\/9/); G.useAbility(s.b, p, k); check(`${C} [Duel auto b] seven land names: the second seat gets the 7/9 too, and the first seat's board is untouched`, !!p.r2004Base && G.powerOf(s.b, p) === 7 && s.a.battlefield.length === 2 && s.a.hand.length === 0); });
}

// ---- Captain Jonathan Archer: ETB Porthos; Federation {G},{T}: target creature you control +X/+X, X = creature types among non-Borg creatures you control (sorcery speed; the target is picked as the ability goes on the stack)
{
  const C = "Captain Jonathan Archer", elv = g => on(g, 'Llanowar Elves');
  const play = g => { cast(g, C); const p = fresh(on(g, C)); g.activeTurn = true; useRe(g, p, /\+X\/\+X/); };
  card7(C, {
    practiceWhat: 'Porthos made, the Elves got +5/+5 (Human, Officer, Dog, Elf, Druid)', autoWhat: 'Porthos made, the Elves got +5/+5, the opponent untouched',
    play, expect: (g, os, mode, s) => { const t = mode === 'remote' ? [elv(g), on(g, C)][s] : elv(g); return !!on(g, 'Porthos') && t.eotP === 5 && t.eotT === 5 && os.every(o => o.battlefield.every(q => !q.eotP)); },
    seq: ['target'], steps: [{ step: 1, kind: 'target', n: 0 }],
    cancel: [{ label: 'ability', nth: 0, kind: 'target', what: 'the target is picked as the ability goes on the stack: Cancel backs the activation out (Archer stays untapped, the mana is not spent, nothing is pumped)', start: t => { cast(t.a, C); const p = fresh(on(t.a, C)); t.p = p; return gs => { useRe(gs[0], gs[0].battlefield.find(q => q.iid === p.iid), /\+X\/\+X/); }; }, ok: t => !t.p.tapped && !elv(t.a).eotP && t.a.battlefield.filter(q => q.asLand && q.tapped).length === 3 }],
    podWhat: 'one of the caster\'s own creatures (its best attacker, Wurmcoil Engine) is pumped; no opponent creature is', podExpect: gs => on(gs[0], 'Wurmcoil Engine').eotP === 8 && gs.slice(1).every(o => o.battlefield.every(q => !q.eotP)),
    podOpts: { what: 'the pump target sheet lists only creatures the caster controls (Elves, Serra Angel, Wurmcoil Engine, Archer, Porthos = five), none of the three opponents\'', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2004Pump'); return !!t && (t.d.options || []).length === 5; } },
  });
  T(`${C} [Duel auto a] Federation needs sorcery speed`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const p = fresh(on(s.a, C)); s.a.activeTurn = false; const k = menuIdx(s.a, p, /\+X\/\+X/); check(`${C} [Duel auto a] Federation needs sorcery speed: on the opponent's turn the ability is listed but not usable`, k >= 0 && !G.abilityMenu(s.a, p)[k].ok); });
  T(`${C} [Duel auto a] Borg are not counted`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); putOn(s.a, 'Seven of Nine, Unassimilated'); const p = fresh(on(s.a, C)); useRe(s.a, p, /\+X\/\+X/); check(`${C} [Duel auto a] types: Seven of Nine (Human Officer) adds nothing new, still +5/+5 (Human, Officer, Dog, Elf, Druid)`, elv(s.a).eotP === 5); });
}

// ---- Glory to the Empire!: ETB a 2/1 haste Klingon Warrior token per opponent; creatures you control have melee (+1/+1 for each opponent attacked this combat)
{
  const C = "Glory to the Empire!", war = g => g.battlefield.filter(q => q.token && q.card.name === 'Klingon Warrior');
  card7(C, {
    board: (g, o) => { if (o) o.battlefield = o.battlefield.filter(q => q.card.name !== 'Serra Angel' && q.card.name !== 'Wurmcoil Engine'); },
    practiceWhat: 'one Warrior token (the goldfish table has one opponent), tapped false, with haste', autoWhat: 'one 2/1 Warrior token with haste; attacking, Elves and the Warrior each get +1/+1 from melee (opponent 40 -> 35)',
    play: g => { cast(g, C); const e = fresh(on(g, 'Llanowar Elves')); war(g).forEach(w => { w.sick = false; }); if (g.opp && !(g.match && g.match.players && g.match.players.length > 2)) { g.forceAttackers = [e.iid].concat(war(g).map(w => w.iid)); g.combatDone = false; G.combat(g); g.forceAttackers = null; } },
    expect: (g, os, mode) => war(g).length === (mode === 'pod' ? 3 : 1) && (mode === 'practice' || mode === 'pod' ? true : os[0].life === 35),
    steps: [], noRemote: 'the card asks no question (the tokens, the attack and melee are all automatic)', noRemoteWhy: 'no question',
    noCancel: 'the card asks no question and has no cast-time choice (a vanilla enchantment cast: nothing to cancel except the cast itself)',
    podWhat: 'three Warrior tokens, one for each of the three opponents',
    podExpect: gs => war(gs[0]).length === 3 && war(gs[0]).every(w => w.card.a.kw && w.card.a.kw.has('haste')),
  });
  T(`${C} [Pod] melee counts every opponent attacked`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); const glory = on(gs[0], C), ws = war(gs[0]); ws.forEach(w => { w.attacking = true; w.sick = false; }); ws[0].attackTo = gs[1].pid; ws[1].attackTo = gs[2].pid; ws[2].attackTo = gs[3].pid; G.applyEffects(gs[0], [{ type: 'r2004Melee' }], glory, [], ws[0]); check(`${C} [Pod] melee counts every opponent attacked: Warriors attacking three different opponents give +3/+3 to each attacker, not +1/+1`, ws[0].eotP === 3 && ws[0].eotT === 3); });
  T(`${C} [Pod] melee one opponent`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); const glory = on(gs[0], C), ws = war(gs[0]); ws.forEach(w => { w.attacking = true; w.sick = false; w.attackTo = gs[2].pid; }); G.applyEffects(gs[0], [{ type: 'r2004Melee' }], glory, [], ws[0]); check(`${C} [Pod] melee one opponent: all three attack the same opponent: +1/+1`, ws[0].eotP === 1); });
  T(`${C} [Duel auto a] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto a] opponent controls it: the Warrior goes to the opponent's side, none to the first seat`, war(s.b).length === 1 && war(s.a).length === 0); });
}

// ---- Rok-Tahk, Budding Scientist: creatures you control have "{T}: Add {G}{G}."; ETB Murf, a legendary 0/1 indestructible Ooze Slug token
{
  const C = "Rok-Tahk, Budding Scientist", gg = g => G.manaUnits(g).filter(u => u.src && u.src.card.name === 'Memnite' && u.colors.size === 1 && u.colors.has('G')).length;
  card7(C, {
    board: g => { fresh(putOn(g, 'Memnite')); },
    practiceWhat: 'Murf made; a Memnite that is not summoning sick taps for {G}{G} (two G units), Rok-Tahk and Murf (just entered) do not', autoWhat: 'Murf made; the Memnite taps for {G}{G}',
    play: g => { cast(g, C); },
    expect: (g, os, mode) => { const m = on(g, 'Murf'); return !!m && m.token && gg(g) === 2 && !G.manaUnits(g).some(u => u.src && (u.src.card.name === C || u.src.card.name === 'Murf')); },
    steps: [], noRemote: 'the card asks no question (the token and the mana ability are automatic)',
    noCancel: 'the card asks no question and has no cast-time choice (nothing to cancel except the cast itself)',
    podWhat: 'a mana ability and a token for its controller only: the opponents get no token and no extra mana', podExpect: gs => !!on(gs[0], 'Murf') && gg(gs[0]) === 2 && gs.slice(1).every(o => !on(o, 'Murf') && gg(o) === 0),
  });
  T(`${C} [Duel auto a] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto a] opponent controls it: only the controller's creatures get the mana ability (the first seat's Elves/Angel make no extra mana, no Murf on its side)`, !on(s.a, 'Murf') && !!on(s.b, 'Murf') && G.manaUnits(s.a).filter(u => u.src && u.src.card.name === 'Serra Angel').length === 0); });
  T(`${C} [Practice] Rok-Tahk dies`, () => { const g = X.bare(3); board(g, null); fresh(putOn(g, 'Memnite')); const r = cast(g, C); const p = on(g, C); G.applyEffects(g, [{ type: 'wrath', minPower: 0 }], null, [], null); check(`${C} [Practice] Rok-Tahk dies: with Rok-Tahk gone (Murf is indestructible) no creature taps for {G}{G} any more`, !on(g, C) && !!on(g, 'Murf') && G.manaUnits(g).filter(u => u.src && u.src.card.name === 'Memnite').length === 0); });
}

// ---- Moopsy: {2}: this creature gains reach until end of turn (deathtouch is a static keyword)
{
  const C = "Moopsy", reach = (g, p) => G.hasKw(g, p, 'reach');
  card7(C, {
    practiceWhat: 'Moopsy has deathtouch, and {2} gives it reach (and only until end of turn)', autoWhat: 'Moopsy has reach after {2}; the opponent\'s creatures gain nothing',
    play: g => { const p = fresh(on(g, C) || (cast(g, C), on(g, C))); useRe(g, p, /gains reach/i); },
    expect: (g, os) => { const p = on(g, C); return reach(g, p) && G.hasKw(g, p, 'deathtouch') && os.every(o => o.battlefield.every(q => !q.eotKw || !q.eotKw.size)); },
    steps: [], noRemote: 'the ability asks no question (no target, no choice)', noCancel: 'the ability has no target or choice, so there is no pick to back out of',
    podWhat: 'only Moopsy gains reach; nobody else does', podExpect: gs => reach(gs[0], on(gs[0], C)) && gs.slice(1).every(o => o.battlefield.every(q => !q.eotKw || !q.eotKw.size)),
  });
  T(`${C} [Duel auto a] reach is temporary`, () => { const s = duel(); board(s.a, s.b, C); const p = fresh((cast(s.a, C), on(s.a, C))); useRe(s.a, p, /gains reach/i); const had = reach(s.a, p); p.eotKw && p.eotKw.clear(); check(`${C} [Duel auto a] reach is temporary: the keyword comes from the until-end-of-turn set, not from the card (${had} then ${reach(s.a, p)})`, had && !reach(s.a, p)); });
  T(`${C} [Duel auto a] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); const p = fresh((cast(s.b, C), on(s.b, C))); useRe(s.b, p, /gains reach/i); check(`${C} [Duel auto a] opponent controls it: the second seat's Moopsy gains reach and the first seat's creatures do not`, reach(s.b, p) && s.a.battlefield.every(q => !q.eotKw || !q.eotKw.size)); });
}

// ---- Picard, Leading by Example: {1},{T}: another target creature gets +X/+X, X = Picard's power (2); sorcery speed; any player's creature may be chosen
{
  const C = "Picard, Leading by Example", elv = g => on(g, 'Llanowar Elves');
  const play = g => { cast(g, C); const p = fresh(on(g, C)); g.activeTurn = true; useRe(g, p, /\+X\/\+X/); };
  card7(C, {
    practiceWhat: 'the Elves got +2/+2 (his power)', autoWhat: 'the Elves got +2/+2, the opponent\'s creatures none',
    play, expect: (g, os, mode, s) => { const t = mode === 'remote' && s === 1 ? on(os[0], 'Serra Angel') : elv(g); return t.eotP === 2 && t.eotT === 2 && (mode === 'remote' && s === 1 ? !elv(g).eotP : os.every(o => o.battlefield.every(q => !q.eotP))); },
    seq: ['target'], steps: [{ step: 1, kind: 'target', n: 0 }],
    cancel: [{ label: 'ability', nth: 0, kind: 'target', what: 'the target is picked as the ability goes on the stack: Cancel backs the activation out (Picard stays untapped, nothing is pumped)', start: t => { cast(t.a, C); const p = fresh(on(t.a, C)); t.p = p; return gs => { useRe(gs[0], gs[0].battlefield.find(q => q.iid === p.iid), /\+X\/\+X/); }; }, ok: t => !t.p.tapped && !elv(t.a).eotP }],
    podWhat: 'one of the caster\'s own creatures (its best attacker, Wurmcoil Engine) is pumped, no opponent creature is', podExpect: gs => on(gs[0], 'Wurmcoil Engine').eotP === 2 && gs.slice(1).every(o => o.battlefield.every(q => !q.eotP)),
    podOpts: { what: 'the target sheet lists "another" creature of every opponent: the caster\'s Elves, Angel and Wurmcoil plus Elves, Angel and Wurmcoil of each of the three opponents (twelve), never Picard himself', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2004Pump'); return !!t && (t.d.options || []).length === 12 && !(t.d.options || []).some(o => o.card && o.card.name === C); } },
  });
  T(`${C} [Duel auto a] never targets itself`, () => { const s = duel(); board(s.a, s.b, C); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); s.b.battlefield = []; cast(s.a, C); const p = fresh(on(s.a, C)); const before = G.abilityMenu(s.a, p).length; useRe(s.a, p, /\+X\/\+X/); check(`${C} [Duel auto a] never targets itself: with no other creature the activation does nothing (Picard has no pump, power 2 stays)`, !p.eotP && G.powerOf(s.a, p) === 2 && before >= 1); });
  T(`${C} [Duel seated] pumps an opponent's creature`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const p = fresh(on(s.a, C)); X.seated(s.a, (dd, q) => dd.kind === 'target' && dd.what === 'r2004Pump' ? dd.options.find(o => o.card && o.card.name === 'Serra Angel') : undefined, () => useRe(s.a, p, /\+X\/\+X/)); const ang = on(s.b, 'Serra Angel'); check(`${C} [Duel seated] a person may pump the opponent's Serra Angel (+2/+2): Angel pumped, Elves not`, ang.eotP === 2 && !elv(s.a).eotP); });
}

(async () => { for (const f of REMOTE) await f(); X.done(); })();
