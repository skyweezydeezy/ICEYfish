// pre-w2b: precon wave 2, mind-flayarrrs + silverquill-statement. Deathbringer Regent, Haunted One, Hex, Magister of Worth, Nighthowler, Plague Spitter, Port of Karfell, Scholarship Sponsor, Spectral Searchlight, Stalking Leonin.
// Six-mode checks (tools/new-card-test.js layout, card7 table of r22-07), every label '<card> [mode]' (tools/matrix-check.js reads them). Target timing: Hex chooses all six targets AS IT IS CAST (CAST_LOCK 'pre2bHex', Cancel backs it out);
// Magister's vote, Scholarship Sponsor's search, Spectral Searchlight's player and colour, Port of Karfell's returned creature and Stalking Leonin's exile target are choices made while an ability resolves (no cast-time pick).
// Remote: each seat answers the step's sheet with a DIFFERENT one of two legal options (option index s).
const X = require('./ct51-lib.js')(["Deathbringer Regent", "Haunted One", "Hex", "Magister of Worth", "Nighthowler", "Plague Spitter", "Port of Karfell", "Scholarship Sponsor", "Spectral Searchlight", "Stalking Leonin", "Fyndhorn Elves", "Birds of Paradise"]);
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
const board = (g, o, card) => { const sp = card && SPEC[card]; if (!(sp && sp.noLands)) ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); if (o) { putOn(o, 'Serra Angel'); putOn(o, 'Memnite'); } if (sp && sp.board) sp.board(g, o); g.activeTurn = true; };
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
  SPEC[C] = { board: d.board, noLands: d.noLands };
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
    if (d.podOpts) check(`${C} [Pod with a person] options: ${d.podOpts.what}`, d.podOpts.ok(qs, b), qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
  });
  if (d.noRemote) { na(`${C} [Remote]`, d.noRemote); REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => d.play(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: ${d.noRemoteWhy || 'no question'}, both devices play the same action, no desync or hang`, r.same && !r.desync && !r.hang && d.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote', 0, 0), r.log.join(' ')); }); }
  for (const st of d.steps || []) for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s) at the step's question
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => d.play(gs[s]), qq => { if (Q_SKIP.includes(qq.kind) || qq.seat !== s) return 'auto'; return n++ === st.n ? (d.pick ? d.pick(qq, s, st) : Math.min(s, Math.max(0, (qq.options || []).length - 1))) : 'auto'; });
      const done = gs => { const ok = d.expect(gs[s], [gs[1 - s]], 'remote', s, st.step); if (!ok && process.env.DBG) console.log('DBG', C, 's' + s, X.names(gs[s]), '|', X.names(gs[1 - s]), '| gy', gs[s].graveyard.map(i => i.card.name).join(), gs[1 - s].graveyard.map(i => i.card.name).join()); return ok; };
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + st.kind);
      check(`${C} [Remote s${s} step ${st.step} ${st.kind}]: a question reaches seat ${s} (${s}:${st.kind}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step ${st.step} ${st.kind}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}


// ---- shared helpers
const copies = (zone, n) => zone.filter(i => i.card.name === n).length;
const bfn = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const yardCreatures = g => g.graveyard.filter(i => i.card.a.isCreature).length;
const creatures = g => g.battlefield.filter(q => X.isC(q));
const stamp = (g, o) => { g._l0 = g.life; if (o) o._l0 = o.life; };
const attack = (att, def, ids) => { att.opp = def; att.activeTurn = true; def.activeTurn = false; att.forceAttackers = ids; att.combatDone = false; G.combat(att); att.forceAttackers = null; };
const qOf = (qs, k) => qs.filter(x => x.d.kind === k);
const cancelCast = C => [{ kind: 'target', nth: 0, label: 'at the first target', what: 'backing the cast out at the cast-time target sheet leaves the card in hand and destroys nothing', start: t => { const i = X.inst(t.a, C); t.a.hand.push(i); t.i = i; t.n0 = t.b.battlefield.length; return gs => { const g = gs[0], p = g.hand.find(x => x.iid === i.iid); G.castCard(g, p); }; }, ok: t => t.a.hand.includes(t.i) && !t.a.battlefield.some(p => p.card.name === C) && t.b.battlefield.length === t.n0 && t.a.graveyard.length === 0 }];

// ---- Deathbringer Regent: five or more other creatures + cast from the hand: destroy all other creatures (a flickered or reanimated copy, or fewer than five: nothing)
const REGENT = "Deathbringer Regent";
card7(REGENT, {
  board: (g, o) => { putOn(g, 'Memnite'); putOn(g, 'Memnite'); if (!o) { putOn(g, 'Memnite'); putOn(g, 'Memnite'); } },          // 3 own creatures + the foe's two = five others (no foe: five of its own)
  play: g => cast(g, REGENT),
  practiceWhat: 'five other creatures of its own: all destroyed, only the Regent is left',
  autoWhat: 'three own + two foe creatures = five others: every other creature dies on both sides, the Regent stays',
  podWhat: 'every opponent\'s creatures die, not only the nearest one\'s',
  expect: (g, os) => creatures(g).length === 1 && bfn(g, REGENT) === 1 && os.every(o => creatures(o).length === 0) && os.every(o => yardCreatures(o) >= 2),
  noRemote: 'the trigger asks nothing: every other creature is destroyed (no target, no choice)',
  noRemoteWhy: 'no question',
  noCancel: 'a creature spell with no target and no choice as it is cast: the only sheet is the payment (no cast-time pick to back out of)',
});
T(`${REGENT} [Duel auto a] fewer than five other creatures`, () => { const s = duel(); lands(s.a, 8, 'Swamp'); putOn(s.a, 'Memnite'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Memnite'); cast(s.a, REGENT);
  check(`${REGENT} [Duel auto a]: only three other creatures: nothing is destroyed (the intervening if needs five)`, creatures(s.a).length === 2 && creatures(s.b).length === 2 && bfn(s.a, REGENT) === 1, X.names(s.a) + ' | ' + X.names(s.b)); });
T(`${REGENT} [Duel auto a] not cast`, () => { const s = duel(); for (let i = 0; i < 3; i++) putOn(s.a, 'Memnite'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Memnite'); putOn(s.b, 'Memnite'); putOn(s.a, REGENT);
  check(`${REGENT} [Duel auto a]: it enters without being cast (a flickered or reanimated Regent) with five other creatures: nothing is destroyed`, creatures(s.a).length === 4 && creatures(s.b).length === 3, X.names(s.a) + ' | ' + X.names(s.b)); });
T(`${REGENT} [Duel auto a] from the graveyard`, () => { const s = duel(); for (let i = 0; i < 3; i++) putOn(s.a, 'Memnite'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Memnite'); putOn(s.b, 'Memnite'); const i = X.inst(s.a, REGENT); s.a.graveyard.push(i); i._yardCast = true; s.a.hand.push(s.a.graveyard.splice(s.a.graveyard.indexOf(i), 1)[0]); G.castCard(s.a, i, true);
  check(`${REGENT} [Duel auto a]: cast from somewhere other than the hand (a flagged graveyard cast) with five other creatures: nothing is destroyed`, creatures(s.a).length === 4 && creatures(s.b).length === 3, X.names(s.a) + ' | ' + X.names(s.b)); });

// ---- Haunted One: commander creatures you own have "whenever this creature becomes tapped, it and other creatures you control that share a creature type with it get +2/+0 and undying until end of turn"
const HAUNT = "Haunted One", CMDR = 'Fyndhorn Elves';
X.by(CMDR).commander = true;          // only this test's scenes use this card: it is the commander creature
const cmdOf = g => g.battlefield.find(q => q.card.name === CMDR);
const haunt = g => { const c = cmdOf(g); attack(g, g.opp || null, [c.iid]); };
card7(HAUNT, {
  board: (g, o) => { putOn(g, HAUNT); putOn(g, CMDR); putOn(g, 'Memnite'); putOn(g, 'Memnite'); },
  play: g => { const c = cmdOf(g); (g.opp ? [g.opp] : []).forEach(o => o.battlefield.forEach(q => { q.tapped = true; })); g.activeTurn = true; g.forceAttackers = [c.iid]; g.combatDone = false; G.combat(g); g.forceAttackers = null; },          // the foe's creatures are tapped: nothing blocks and kills the commander
  practiceWhat: 'the commander attacks (becomes tapped): it and the other Elf get +2/+0 and undying, the Memnites do not',
  autoWhat: 'the commander attacks: it and the Llanowar Elves (shared type Elf) get +2/+0 and undying; the Memnites and the foe\'s creatures do not',
  podWhat: 'only the caster\'s Elves are pumped, no opponent\'s',
  expect: (g, os) => { const c = cmdOf(g), e = g.battlefield.find(q => q.card.name === 'Llanowar Elves'), m = g.battlefield.find(q => q.card.name === 'Memnite'); return G.powerOf(g, c) === 3 && G.powerOf(g, e) === 3 && G.powerOf(g, m) === 1 && c.eotKw && c.eotKw.has('undying') && e.eotKw && e.eotKw.has('undying') && !(m.eotKw && m.eotKw.has('undying')) && os.every(o => o.battlefield.every(q => G.powerOf(o, q) <= (q.card.name === 'Serra Angel' ? 4 : 1) && !(q.eotKw && q.eotKw.has('undying')))); },
  noRemote: 'the trigger asks nothing: it is a plain +2/+0 and undying (no choice); the attack declaration is the only question and it is not this card\'s',
  noRemoteWhy: 'no question from this card',
  noCancel: 'a trigger of a creature tapping to attack: nothing is cast, nothing to back out of',
});
T(`${HAUNT} [Duel auto a] non-commander and undying`, () => { const s = duel(); lands(s.a, 3, 'Swamp'); putOn(s.a, HAUNT); const c = putOn(s.a, CMDR), e = putOn(s.a, 'Llanowar Elves'), n = putOn(s.a, 'Fyndhorn Elves'); n.card = Object.assign({}, n.card); n.card.commander = false;
  attack(s.a, s.b, [e.iid]);          // a creature that is not a commander taps: no trigger
  const quiet = G.powerOf(s.a, e) === 1 && G.powerOf(s.a, c) === 1;
  e.dmg = 99; G.sba(s.a, []); G.flushLeaves(s.a, []);
  check(`${HAUNT} [Duel auto a]: a creature that is not a commander becomes tapped (attacks): nothing happens (the grant is only for commander creatures)`, quiet, G.powerOf(s.a, e) + ' ' + G.powerOf(s.a, c)); });
T(`${HAUNT} [Duel auto a] undying returns`, () => { const s = duel(); lands(s.a, 3, 'Swamp'); putOn(s.a, HAUNT); const c = putOn(s.a, CMDR), e = putOn(s.a, 'Llanowar Elves'); attack(s.a, s.b, [c.iid]);
  const ev = []; e.dmg = 99; G.sba(s.a, ev); G.flushLeaves(s.a, ev); const back = s.a.battlefield.find(q => q.card.name === 'Llanowar Elves');
  check(`${HAUNT} [Duel auto a]: the pumped Elf that dies this turn returns to the battlefield with a +1/+1 counter (undying until end of turn)`, !!back && (back.counters || 0) === 1 && copies(s.a.graveyard, 'Llanowar Elves') === 0, back ? 'counters ' + back.counters : 'gone'); });

// ---- Hex: destroy six target creatures (all six chosen as it is cast, any player's creature, Cancel backs it out)
const HEX = "Hex";
const destroyed = gs => gs.reduce((t, x) => t + yardCreatures(x), 0);
card7(HEX, {
  board: (g, o) => { if (o) { for (let i = 0; i < 4; i++) putOn(o, 'Memnite'); } else for (let i = 0; i < 5; i++) putOn(g, 'Memnite'); },          // the foe: Serra Angel + five Memnite = six (the caster's Elves is the seventh creature)
  play: g => cast(g, HEX),
  practiceWhat: 'no opponent: six creatures of its own are the only legal targets, all six die',
  autoWhat: 'six target creatures: all of the opponent\'s creatures die, the caster\'s own Llanowar Elves stays',
  podWhat: 'six creatures die across the opponents (the autopilot takes the best six), none of the caster\'s',
  podBoard: gs => { [2, 3].forEach(i => { putOn(gs[i], 'Serra Angel'); putOn(gs[i], 'Serra Angel'); }); },
  expect: (g, os, mode) => mode === 'practice' ? creatures(g).length === 0 && yardCreatures(g) === 6 : mode === 'remote' ? destroyed([g].concat(os)) === 6 : creatures(g).length === bfn(g, 'Llanowar Elves') + (mode === 'pod' ? 2 : 0) && os.reduce((t, o) => t + yardCreatures(o), 0) === 6 && g.graveyard.every(i => !i.card.a.isCreature || i.card.name === 'Hex'),
  podExpect: gs => creatures(gs[0]).length >= 1 && gs.slice(1).reduce((t, o) => t + yardCreatures(o), 0) === 6 && [2, 3].every(i => yardCreatures(gs[i]) >= 2) && yardCreatures(gs[0]) === 0,
  seq: ['target', 'target', 'target', 'target', 'target', 'target'],
  steps: [{ step: 1, kind: 'target', n: 0 }, { step: 6, kind: 'target', n: 5 }],
  podOpts: { what: 'every target sheet lists the creatures of every player (the caster\'s too) still unchosen, six sheets', ok: (qs, gs) => { const t = qOf(qs, 'target'); return t.length === 6 && t.every((x, i) => i === 0 ? (x.d.options || []).length >= 12 : (x.d.options || []).length === (t[i - 1].d.options || []).length - 1) && gs.slice(1).every(o => o.battlefield.some(q => (t[0].d.options || []).includes(q))); } },
  cancel: cancelCast(HEX),
});
T(`${HEX} [Duel auto a] more than six foes`, () => { const s = duel(); lands(s.a, 8, 'Swamp'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); for (let i = 0; i < 6; i++) putOn(s.b, 'Memnite'); cast(s.a, HEX);
  check(`${HEX} [Duel auto a]: eight foe creatures: the best six die (Angel and Wurmcoil Engine among them), the two weakest Memnites stay`, bfn(s.b, 'Serra Angel') === 0 && bfn(s.b, 'Wurmcoil Engine') === 0 && bfn(s.b, 'Memnite') === 2 && bfn(s.a, 'Llanowar Elves') === 1, X.names(s.b)); });
T(`${HEX} [Duel auto a] fewer than six`, () => { const s = duel(); lands(s.a, 8, 'Swamp'); putOn(s.a, 'Llanowar Elves'); for (let i = 0; i < 4; i++) putOn(s.b, 'Memnite'); const i = X.inst(s.a, HEX); s.a.hand.push(i);
  const why = G.castBlockWhy ? G.castBlockWhy(s.a, i) : null, ev = G.castCard(s.a, i, false) || [];
  check(`${HEX} [Duel auto a]: only five creatures on the battlefield: Hex cannot be cast (it needs six targets), nothing is destroyed`, s.a.hand.includes(i) && s.b.battlefield.length >= 4 && yardCreatures(s.b) === 0, String(why)); });
T(`${HEX} [Duel seated] own creatures`, () => { const s = duel(); lands(s.a, 8, 'Swamp'); const e = putOn(s.a, 'Llanowar Elves'); for (let i = 0; i < 5; i++) putOn(s.b, 'Memnite'); const i = X.inst(s.a, HEX); s.a.hand.push(i); let n = 0;
  X.seated(s.a, (d, q) => { if (d.kind !== 'target') return undefined; return n++ === 0 ? (d.options || []).find(o => o === e) : undefined; }, () => { G.castCard(s.a, i, true); });
  check(`${HEX} [Duel seated]: a person may include their own creature among the six targets (the Llanowar Elves picked first dies with five of the foe's)`, bfn(s.a, 'Llanowar Elves') === 0 && yardCreatures(s.a) === 1 && yardCreatures(s.b) === 5, X.names(s.a) + ' | ' + X.names(s.b)); });

// ---- Magister of Worth: will of the council: grace (every graveyard creature returns) or condemnation / a tie (destroy every other creature)
const MAG = "Magister of Worth";
const gy = (g, n, k) => { for (let i = 0; i < k; i++) g.graveyard.push(X.inst(g, n)); };
card7(MAG, {
  board: (g, o) => { gy(g, 'Memnite', 4); if (o) gy(o, 'Serra Angel', 4); },          // each graveyard holds more creature cards than its owner has on the battlefield: the autopilots vote grace
  play: g => cast(g, MAG),
  practiceWhat: 'no opponent: the notional opponent votes too; grace wins, the four Memnites return',
  autoWhat: 'both autopilots vote grace (more creatures in their graveyards than on the battlefield): every creature card returns on both sides',
  podWhat: 'all four players vote (grace) and every graveyard empties of creatures: every opponent\'s too',
  expect: (g, os, mode, s) => mode === 'remote' ? (s === 0 ? yardCreatures(g) === 0 && bfn(g, 'Memnite') >= 4 && os.every(o => yardCreatures(o) === 0 && o.battlefield.filter(q => q.card.name === 'Serra Angel').length >= 4) : creatures(g).length === 1 && creatures(os[0]).length === 0 && bfn(g, MAG) === 1) : yardCreatures(g) === 0 && bfn(g, 'Memnite') >= 4 && bfn(g, MAG) === 1 && os.every(o => yardCreatures(o) === 0 && (!o.battlefield.length || o.battlefield.filter(q => q.card.name === 'Serra Angel').length >= 4 || mode === 'practice')),
  seq: ['vote'],
  steps: [{ step: 1, kind: 'vote', n: 0 }],
  podOpts: { what: 'the caster is asked to vote first: grace and condemnation, then each seat after it', ok: (qs, gs) => { const v = qOf(qs, 'vote'); return v.length >= 1 && (v[0].d.options || []).join() === 'grace,condemnation'; } },
  noCancel: 'a creature spell whose vote happens when it enters (a trigger): nothing is chosen as it is cast, so there is no cast-time pick to back out of',
});
T(`${MAG} [Duel auto a] condemnation`, () => { const s = duel(); lands(s.a, 8, 'Swamp'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Memnite'); cast(s.a, MAG);
  check(`${MAG} [Duel auto a]: more creatures on the battlefield than in the graveyards: both vote condemnation, every other creature dies, Magister stays`, creatures(s.a).length === 1 && bfn(s.a, MAG) === 1 && creatures(s.b).length === 0, X.names(s.a) + ' | ' + X.names(s.b)); });
T(`${MAG} [Duel seated] a tie`, () => { const s = duel(); lands(s.a, 8, 'Swamp'); putOn(s.a, 'Llanowar Elves'); gy(s.a, 'Memnite', 4); gy(s.b, 'Serra Angel', 4); putOn(s.b, 'Memnite'); const i = X.inst(s.a, MAG); s.a.hand.push(i);
  const qs = X.seated(s.a, d => d.kind === 'vote' ? 'condemnation' : undefined, () => { G.castCard(s.a, i, true); });
  check(`${MAG} [Duel seated]: the caster votes condemnation, the autopilot grace: a tie destroys every other creature (the returned ones too: none came back)`, creatures(s.a).length === 1 && bfn(s.a, MAG) === 1 && creatures(s.b).length === 0 && yardCreatures(s.a) >= 4, qs.map(x => x.d.kind).join()); });

// ---- Nighthowler: it and the enchanted creature each get +X/+X (X = creature cards in all graveyards); bestow {2}{B}{B}
const NH = "Nighthowler";
const nhOf = g => g.battlefield.find(q => q.card.name === NH), elfOf = g => g.battlefield.find(q => q.card.name === 'Llanowar Elves');
const allYards = gs => gs.reduce((t, x) => t + yardCreatures(x), 0);
card7(NH, {
  board: (g, o) => { gy(g, 'Memnite', 1); if (o) gy(o, 'Memnite', 1); },
  play: g => { X.cast(g, NH, false); },
  practiceWhat: 'bestowed on its Llanowar Elves (the only creature): the Elves gets +1/+1 for the one creature card in the graveyard',
  autoWhat: 'bestowed on the Elves: it gets +X/+X, X = the creature cards in both graveyards (2)',
  podWhat: 'X counts the creature cards in every player\'s graveyard, not only the nearest opponent\'s',
  expect: (g, os) => { const nh = nhOf(g), host = nh && g.battlefield.find(q => q.iid === nh.attachedTo), n = allYards([g].concat(os)); return !!nh && !!host && nh.bestowed === true && G.powerOf(g, host) === host.card.a.power + n && G.toughnessOf(g, host) === host.card.a.toughness + n && n >= 1; },
  noRemote: 'bestow is chosen by the engine (the best creature) and asks nothing: no sheet reaches either seat',
  noRemoteWhy: 'no question',
  noCancel: 'the cast asks only the payment: bestow picks the best creature without a question, so there is no cast-time pick to back out of',
});
T(`${NH} [Duel auto a] as a creature`, () => { const s = duel(); ['Swamp', 'Plains'].forEach(b => lands(s.a, 2, b)); gy(s.a, 'Memnite', 2); gy(s.b, 'Serra Angel', 1); X.cast(s.a, NH, false); const nh = nhOf(s.a);
  check(`${NH} [Duel auto a]: with no creature to enchant it is a creature itself: +X/+X on its own 1/1... (no bestow): size = the creature cards in all graveyards (3)`, !!nh && !nh.bestowed && !nh.noCreature && G.powerOf(s.a, nh) === 3 && G.toughnessOf(s.a, nh) === 3, nh ? G.powerOf(s.a, nh) + '/' + G.toughnessOf(s.a, nh) : 'missing'); });
T(`${NH} [Duel auto a] host leaves`, () => { const s = duel(); ['Swamp', 'Plains'].forEach(b => lands(s.a, 2, b)); gy(s.a, 'Memnite', 2); const el = putOn(s.a, 'Llanowar Elves'); X.cast(s.a, NH, false); const nh = nhOf(s.a), ev = []; el.dmg = 99; G.sba(s.a, ev); G.flushLeaves(s.a, ev); const back = nhOf(s.a);
  check(`${NH} [Duel auto a]: when the enchanted creature dies Nighthowler stays as a creature (its own bonus: 1/1 base... size = creature cards in all graveyards, the Elves now counted)`, !!back && !back.bestowed && !back.noCreature && G.powerOf(s.a, back) === yardCreatures(s.a) && back.attachedTo == null, back ? G.powerOf(s.a, back) + ' yard ' + yardCreatures(s.a) : 'gone'); });

// ---- Plague Spitter: each upkeep of yours and when it dies, 1 damage to each creature and each player
const PS = "Plague Spitter";
const psOf = g => g.battlefield.find(q => q.card.name === PS);
card7(PS, {
  board: (g, o) => { putOn(g, PS); putOn(g, 'Memnite'); stamp(g, o); },
  play: g => { G.beginTurn(g, []); },
  practiceWhat: 'its upkeep: you lose 1; the Memnite and the Elves die, the Spitter (2/2) survives',
  autoWhat: 'its upkeep: both players lose 1, every creature takes 1: the Memnites and the Elves die, the Angel and the Spitter survive',
  podWhat: 'all four players lose 1 life and every creature takes 1, not only the nearest opponent\'s',
  expect: (g, os) => g.life === g._l0 - 1 && os.every(o => o.life === o._l0 - 1) && bfn(g, PS) === 1 && bfn(g, 'Memnite') === 0 && bfn(g, 'Llanowar Elves') === 0 && os.every(o => bfn(o, 'Memnite') === 0 && (bfn(o, 'Serra Angel') === 1 || mode0(o))),
  noRemote: 'both triggers ask nothing: 1 damage to each creature and each player (no target, no choice)',
  noRemoteWhy: 'no question',
  noCancel: 'a triggered ability of a permanent already on the battlefield: nothing is cast or chosen, so there is nothing to back out of',
});
const mode0 = o => !o.battlefield.some(q => q.card.name === 'Serra Angel') && o.battlefield.every(q => q.card.name !== 'Memnite');
T(`${PS} [Duel auto a] dies`, () => { const s = duel(); lands(s.a, 2, 'Swamp'); const sp = putOn(s.a, PS), a = putOn(s.b, 'Memnite'); putOn(s.b, 'Serra Angel'); stamp(s.a, s.b); sp.dmg = 5; const ev = []; G.sba(s.a, ev); G.flushLeaves(s.a, ev); G.flushLeaves(s.b, ev);
  check(`${PS} [Duel auto a]: when it dies it deals 1 damage to each creature and each player (both lose 1, the foe's Memnite dies, the Angel lives)`, bfn(s.a, PS) === 0 && s.a.life === s.a._l0 - 1 && s.b.life === s.b._l0 - 1 && !s.b.battlefield.includes(a) && bfn(s.b, 'Serra Angel') === 1, s.a.life + ' ' + s.b.life); });
T(`${PS} [Duel auto a] only your upkeep`, () => { const s = duel(); putOn(s.a, PS); putOn(s.b, 'Memnite'); stamp(s.a, s.b); G.beginTurn(s.b, []);
  check(`${PS} [Duel auto a]: the opponent's upkeep does not trigger it (it says "your upkeep"): no life is lost, nothing dies`, s.a.life === s.a._l0 && s.b.life === s.b._l0 && bfn(s.b, 'Memnite') === 1, s.a.life + ' ' + s.b.life); });

// ---- Port of Karfell: enters tapped, {T}: {U}; {3}{U}{B}{B}, {T}, sacrifice: mill four, then return a creature card from your graveyard to the battlefield tapped
const PORT = "Port of Karfell";
const portOf = g => g.battlefield.find(q => q.card.name === PORT);
const nonElf = g => creatures(g).filter(q => q.card.name !== 'Llanowar Elves');
card7(PORT, {
  board: (g, o) => { putOn(g, PORT); gy(g, 'Serra Angel', 1); gy(g, 'Memnite', 1); },
  play: g => { g._lib0 = g.library.length; g._nc0 = nonElf(g).length; useRe(g, portOf(g), /Mill four/); },
  practiceWhat: 'Port is sacrificed, four cards are milled, one creature card returns tapped',
  autoWhat: 'Port is sacrificed, four cards milled, the best creature card returns tapped',
  podWhat: 'the same in a four-player game: one creature returns tapped',
  expect: (g, os) => !portOf(g) && copies(g.graveyard, PORT) === 1 && g._lib0 - g.library.length === 4 && nonElf(g).filter(q => q.tapped).length === 1 && nonElf(g).length === g._nc0 + 1,
  steps: [{ step: 1, kind: 'target', n: 0 }],
  noCancel: 'the creature is chosen while the ability resolves (it does not target), after the mill: nothing is chosen as it is activated except the payment',
});
T(`${PORT} [Practice] enters tapped`, () => { const g = X.bare(3); const i = X.inst(g, PORT); g.hand.push(i); G.playLandCard(g, i); const p = portOf(g);
  check(`${PORT} [Practice]: played as a land it enters tapped (result: on the battlefield, tapped)`, !!p && p.tapped === true, p ? 'tapped ' + p.tapped : 'missing'); });
T(`${PORT} [Duel auto a] milled creature`, () => { const s = duel(); ['Island', 'Swamp'].forEach(b => lands(s.a, 3, b)); const p = putOn(s.a, PORT); s.a.library.unshift(X.inst(s.a, 'Serra Angel'), X.inst(s.a, 'Island'), X.inst(s.a, 'Island'), X.inst(s.a, 'Island')); useRe(s.a, p, /Mill four/);
  check(`${PORT} [Duel auto a]: the graveyard is empty before: the creature milled by the ability itself is the one that returns (tapped), four cards left the library`, !portOf(s.a) && bfn(s.a, 'Serra Angel') === 1 && s.a.battlefield.find(q => q.card.name === 'Serra Angel').tapped === true && copies(s.a.graveyard, 'Island') === 3, X.names(s.a)); });
T(`${PORT} [Duel auto a] no creature`, () => { const s = duel(); ['Island', 'Swamp'].forEach(b => lands(s.a, 3, b)); const p = putOn(s.a, PORT); s.a.library.unshift(...[0, 1, 2, 3].map(() => X.inst(s.a, 'Island'))); useRe(s.a, p, /Mill four/);
  check(`${PORT} [Duel auto a]: no creature card in the graveyard after the mill: Port is still sacrificed, four cards milled, nothing returns`, !portOf(s.a) && nonElf(s.a).length === 0 && copies(s.a.graveyard, 'Island') === 4, X.names(s.a)); });

// ---- Scholarship Sponsor: each player with fewer lands than the player with the most searches for up to the difference in basic lands (onto the battlefield tapped), then shuffles
const SPN = "Scholarship Sponsor";
const nLands = g => g.battlefield.filter(q => q.asLand).length, tappedLands = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const setLands = (g, n) => { g.battlefield = g.battlefield.filter(q => !q.asLand); lands(g, n, 'Plains'); };
card7(SPN, {
  noLands: true,
  board: (g, o) => { setLands(g, 2); if (o) setLands(o, 6); },
  play: g => { cast(g, SPN); },
  practiceWhat: 'it alone holds the most lands: nothing is searched',
  autoWhat: 'the caster has 2 lands, the opponent 6: the caster searches for up to 4 basic lands and puts them onto the battlefield tapped; the opponent has the most and searches for none',
  podWhat: 'lands 2 / 6 / 4 / 3: the three players below six search for 4, 2 and 3 basic lands (tapped), the player with six does not',
  podBoard: gs => { [2, 6, 4, 3].forEach((n, i) => setLands(gs[i], n)); },
  expect: (g, os, mode) => mode === 'practice' ? nLands(g) === 2 : mode === 'pod' ? true : nLands(g) === 6 && tappedLands(g) === 4 && os.every(o => nLands(o) === 6 && tappedLands(o) === 0),
  podExpect: gs => [6, 6, 6, 6].every((n, i) => nLands(gs[i]) === n) && [4, 0, 2, 3].every((n, i) => tappedLands(gs[i]) === n),
  seq: ['search'],
  steps: [{ step: 1, kind: 'search', n: 0 }],
  pick: (qq, s) => { const n = (qq.options || []).length; return s === 0 ? [0, 1, 2, 3].filter(i => i < n) : [n - 1, n - 2, n - 3, n - 4].filter(i => i >= 0); },          // a multi sheet (up to four lands) is answered with option indexes: seat 0 the first four, seat 1 the last four
  podOpts: { what: 'the search sheet lists only basic lands (the library\'s basics), never a nonbasic or a creature', ok: (qs, gs) => { const t = qOf(qs, 'search'); return t.length >= 1 && t.every(x => (x.d.options || []).length > 0 && (x.d.options || []).every(i => i.card.a.isLand && /\bBasic\b/.test(i.card.type_line || ''))); } },
  noCancel: 'the search happens as its enters trigger resolves: nothing is chosen as the creature is cast, so there is no cast-time pick to back out of',
});
T(`${SPN} [Duel seated] own pick`, () => { const s = duel(); setLands(s.a, 2); setLands(s.b, 4); const i = X.inst(s.a, SPN); s.a.hand.push(i); s.a.library.unshift(X.inst(s.a, 'Forest'), X.inst(s.a, 'Forest'));
  X.seated(s.a, (d, q) => d.kind === 'search' ? ((d.options || []).filter(o => o.card.name === 'Forest').slice(0, 2)) : undefined, () => { G.castCard(s.a, i, true); });
  check(`${SPN} [Duel seated]: the person picks Forests: two Forests come onto the battlefield tapped (up to the difference of 2)`, nLands(s.a) === 4 && s.a.battlefield.filter(q => q.card.name === 'Forest' && q.tapped).length >= 1, X.names(s.a)); });
REMOTE.push(async () => {          // the OTHER seat has fewer lands: its own device gets the search sheet (seat 1), the caster's device none
  const build = () => { const r = mkRemote(SPN, 0); setLands(r.gs[0], 6); setLands(r.gs[1], 2); return r; };
  const r = await remote(build, gs => cast(gs[0], SPN), qq => qq.kind === 'search' ? [0, 1, 2, 3].filter(i => i < (qq.options || []).length) : 'auto');
  check(`${SPN} [Remote s1 other seat]: the opponent has fewer lands: its device gets the search (1:search), the caster's none; both devices end identical`, r.same && !r.desync && !r.hang && r.log.includes('1:search') && !r.log.includes('0:search') && nLands(r.devs[0].gs[1]) === 6 && nLands(r.devs[1].gs[1]) === 6, r.log.join(' ')); });

// ---- Spectral Searchlight: {T}: choose a player; that player adds one mana of any colour they choose
const SL = "Spectral Searchlight";
const slOf = g => g.battlefield.find(q => q.card.name === SL), fl = g => g.floating.map(u => [...u.colors].join('')).join();
const seen = {};
card7(SL, {
  board: () => { },
  play: g => { cast(g, SL); const p = slOf(g); p.sick = false; useRe(g, p, /Choose a player/); },
  practiceWhat: 'it names itself (the only player) and adds one mana of the colour it needs most (W by default): one floating W',
  autoWhat: 'a seated person who takes the defaults names themselves: one W floats for the caster, none for the opponent',
  podWhat: 'the defaults name the caster: one mana for them, none for any of the three opponents',
  expect: (g, os, mode, s, step) => mode !== 'remote' ? fl(g) === 'W' && os.every(o => o.floating.length === 0) : step === 1 ? (s === 0 ? fl(g) === 'W' && os[0].floating.length === 0 : g.floating.length === 0 && fl(os[0]) === 'W') : (fl(g) === ['W', 'U'][s] && os[0].floating.length === 0),
  steps: [{ step: 1, kind: 'player', n: 0 }, { step: 2, kind: 'color', n: 1 }],
  noCancel: 'an activated mana ability of an artifact that is already on the battlefield: it never uses the stack and is chosen as it resolves; nothing is cast',
});
T(`${SL} [Duel seated] names the opponent`, () => { const s = duel(); lands(s.a, 3, 'Plains'); cast(s.a, SL); const p = slOf(s.a); p.sick = false;
  X.seated(s.a, (d, q) => d.kind === 'player' ? (d.options || []).find(o => o !== s.a) : d.kind === 'color' ? 'R' : undefined, () => { useRe(s.a, p, /Choose a player/); });
  check(`${SL} [Duel seated]: the person names the opponent and picks red: one {R} floats for the opponent, none for the caster`, fl(s.b) === 'R' && s.a.floating.length === 0 && p.tapped === true, fl(s.b) + ' / ' + fl(s.a)); });
T(`${SL} [Duel auto a] taps for any colour`, () => { const s = duel(); cast(s.a, SL); const p = slOf(s.a); p.sick = false; const e = X.inst(s.a, 'Wurmcoil Engine'); const before = s.a.battlefield.length; const i = X.inst(s.a, 'Llanowar Elves'); s.a.hand.push(i); G.castCard(s.a, i, false);
  check(`${SL} [Duel auto a]: the autopilot pays {G} for Llanowar Elves with the Searchlight as its only mana (any colour, for its controller), and it is tapped`, s.a.battlefield.some(q => q.card.name === 'Llanowar Elves') && p.tapped === true && p.card.a.produce && p.card.a.produce.colors.size === 5, X.names(s.a)); });

// ---- Stalking Leonin: when it enters, secretly choose an opponent; reveal the player you chose: exile target creature that's attacking you if the chosen player controls it. Activate only once
const LE = "Stalking Leonin";
const leOf = g => g.battlefield.find(q => q.card.name === LE);
const foesOf = g => ((g.match && g.match.players) || [g, g.opp]).filter(x => x && x !== g);
const leoPlay = g => { const foes = foesOf(g); foes.forEach(f => { if (!f.battlefield.some(q => q.card.name === 'Wurmcoil Engine')) putOn(f, 'Wurmcoil Engine'); }); cast(g, LE);
  for (const f of foes) { const ids = ['Wurmcoil Engine', 'Serra Angel'].map(n => f.battlefield.find(q => q.card.name === n)).filter(Boolean).map(q => q.iid); if (ids.length) attack(f, g, ids); } };
const chosenOf = g => { const l = leOf(g); return l ? foesOf(g).find(x => x.pid === l.chosenPid) : null; };
card7(LE, {
  noLands: true,
  board: (g, o) => { if (o) putOn(o, 'Serra Angel'); },
  play: leoPlay,
  practiceWhat: 'no opponent: nothing to choose or exile; the Leonin just enters',
  autoWhat: 'the opponent is chosen; it attacks with a Wurmcoil Engine and a Serra Angel: the Leonin is revealed and the best attacker (the Wurmcoil Engine) is exiled, the Angel is not (once)',
  podWhat: 'each of the three opponents attacks once: only the CHOSEN opponent\'s attacker is exiled (its Wurmcoil Engine); the other two opponents\' attackers stay',
  expect: (g, os, mode, s, step) => { const l = leOf(g); if (mode === 'practice') return !!l && g.exile.length === 0; const ch = chosenOf(g); if (mode === 'remote') { const ex = ch && ch.exile.map(i => i.card.name)[0]; if (ex) seen[s] = ex; return !!l && l.leoninUsed === true && ch.exile.length === 1; } return !!l && !!ch && l.leoninUsed === true && ch.exile.filter(i => i.card.name === 'Wurmcoil Engine').length === 1 && ch.exile.length === 1 && os.filter(o => o !== ch).every(o => o.exile.length === 0 && o.battlefield.some(q => q.card.name === 'Wurmcoil Engine')); },
  seq: ['target'],
  steps: [{ step: 1, kind: 'target', n: 0 }],
  podOpts: { what: 'the secret choice lists only opponents (never the caster) and the combat sheet lists only that player\'s attackers', ok: (qs, gs) => { const p = qOf(qs, 'player'), t = qOf(qs, 'target'); return p.length === 1 && (p[0].d.options || []).length === 3 && (p[0].d.options || []).every(o => o !== gs[0]) && t.length >= 1 && t.every(x => (x.d.options || []).length >= 1); } },
  noCancel: 'a creature spell with no cast-time pick: the choice of an opponent happens as its trigger resolves and the exile target is chosen when the ability is used in combat (an optional sheet), not as anything is cast',
});
REMOTE.push(async () => { check(`${LE} [Remote] the two seats exile DIFFERENT attackers (option 0 vs option 1 of the combat target sheet)`, seen[0] !== undefined && seen[1] !== undefined && seen[0] !== seen[1], JSON.stringify(seen)); });
T(`${LE} [Duel seated] declines`, () => { const s = duel(); lands(s.a, 2, 'Plains'); putOn(s.b, 'Wurmcoil Engine'); const i = X.inst(s.a, LE); s.a.hand.push(i);
  X.seated(s.a, (d, q) => d.kind === 'target' && d.what === 'pre2bLeonin' ? null : undefined, () => { G.castCard(s.a, i, true); const w = s.b.battlefield.find(q => q.card.name === 'Wurmcoil Engine'); attack(s.b, s.a, [w.iid]); });
  const l = leOf(s.a);
  check(`${LE} [Duel seated]: the person declines at the sheet: the attacker is not exiled, the Leonin is not used up (it can be revealed at a later attack)`, !!l && !l.leoninUsed && s.b.exile.length === 0 && s.b.battlefield.some(q => q.card.name === 'Wurmcoil Engine'), X.names(s.b)); });
T(`${LE} [Duel auto a] only once`, () => { const s = duel(); lands(s.a, 2, 'Plains'); const w1 = putOn(s.b, 'Wurmcoil Engine'), w2 = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, LE); attack(s.b, s.a, [w1.iid]); attack(s.b, s.a, [w2.iid]);
  check(`${LE} [Duel auto a]: activate only once: the first attacker is exiled, the second attack (next combat) is not touched`, s.b.exile.length === 1 && s.b.battlefield.includes(w2) && leOf(s.a).leoninUsed === true, X.names(s.b)); });
T(`${LE} [Duel auto a] not the chosen player`, () => { const s = duel(); lands(s.a, 2, 'Plains'); const w1 = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, LE); leOf(s.a).chosenPid = 99; attack(s.b, s.a, [w1.iid]);
  check(`${LE} [Duel auto a]: an attacker controlled by a player who is not the chosen one is not exiled (the Leonin keeps its activation)`, s.b.exile.length === 0 && !leOf(s.a).leoninUsed, X.names(s.b)); });

(async () => { for (const f of REMOTE) await f(); X.done(); })();
