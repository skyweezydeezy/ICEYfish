// r22-07: Adventure halves that read as nothing (part 3). Fang Dragon // Forktail Sweep, Hezrou // Demonic Stench, Karvanista // Lupari Shield (no target); Moonshae Pixie // Pixie Dust, Sea Hag // Aquatic Ingress, Illithid Harvester // Plant Tadpoles, Elusive Otter // Grove's Bounty (up to N / X targets).
// Six-mode checks (tools/new-card-test.js layout), one table entry per card (card7 below). Every label is '<card> [mode]' (tools/matrix-check.js reads them).
// Target timing: the four targeted halves choose their targets AS THE HALF IS CAST (CAST_LOCK 'r22AdvTgt', lockTargets; Cancel backs the cast out); the three others have no target (the choice is not a target).
// Remote: each seat answers the cast-time 'target' sheet with a DIFFERENT one of two legal options (option index s).
const X = require('./ct51-lib.js')(["Fang Dragon // Forktail Sweep", "Hezrou // Demonic Stench", "Karvanista, Loyal Lupari // Lupari Shield", "Moonshae Pixie // Pixie Dust", "Sea Hag // Aquatic Ingress", "Illithid Harvester // Plant Tadpoles", "Elusive Otter // Grove's Bounty", "Azure Mage", "Thalia, Guardian of Thraben", "Counterspell"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => advCast(g, n), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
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
    if (d.podOpts) check(`${C} [Pod with a person] options: ${d.podOpts.what}`, d.podOpts.ok(qs, b), qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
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

// ---- shared helpers
const copies = (zone, n) => zone.filter(i => i.card.name === n).length;
const sq = g => (g.match || g).seq || 0;
// the Adventure half is cast through the hand menu (the one entry the engine offers); the card then waits on an adventure (715.4)
function advCast(g, n) { const i = X.inst(g, n); g.hand.push(i); const m = G.abilityMenu(g, i), ix = m.findIndex(e => /\(adventure\)/.test(e.label) && e.ok); if (ix < 0) throw new Error('no castable adventure entry: ' + JSON.stringify(m.map(e => [e.label, e.ok, e.why]))); const ev = G.useAbility(g, i, ix) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; }
const onAdv = (g, n) => { const w = g.hand.filter(i => i.card.name === n); return w.length === 1 && w[0].temp != null && w[0].permFrom === 'exile' && !copies(g.exile, n) && !copies(g.graveyard, n) && !g.battlefield.some(p => p.card.name === n); };
const FL = (g, k) => g.battlefield.filter(q => q.eotKw && q.eotKw.has(k));
const ctrs = g => g.battlefield.reduce((t, q) => t + (q.counters || 0), 0);

// ---- Fang Dragon // Forktail Sweep: 1 damage to each creature you don't control (no target)
card7("Fang Dragon // Forktail Sweep", {
  board: (g, o) => { putOn(g, 'Memnite'); if (o) putOn(o, 'Memnite'); },
  play: g => cast(g, "Fang Dragon // Forktail Sweep"),
  practiceWhat: 'no opponent: the half resolves (card on an adventure) and the caster\'s own Memnite is untouched',
  autoWhat: 'every creature the opponent controls takes 1: its Memnite dies, the Angel survives; the caster\'s own Memnite lives',
  podWhat: 'all three opponents\' Memnite die, none of the caster\'s',
  expect: (g, os) => onAdv(g, "Fang Dragon // Forktail Sweep") && copies(g.battlefield, 'Memnite') >= 1 && os.every(o => !o.battlefield.some(p => p.card.name === 'Memnite') && o.battlefield.some(p => p.card.name === 'Serra Angel')),
  noRemote: 'the half asks nothing: it hits every creature the opponents control (no target, no choice)',
  noRemoteWhy: 'no question',
  cancel: [],
  noCancel: 'the half takes no target and asks nothing as it is cast: the only sheet is the payment (no cast-time pick to back out of)',
});

// ---- Hezrou // Demonic Stench: each creature that blocked this turn gets -1/-1 until end of turn (no target)
{
  const C = "Hezrou // Demonic Stench", stamp = p => { p.blkSeq = sq(X._g || { seq: 0 }); return p; };
  card7(C, {
    board: (g, o) => { const v = fresh(putOn(g, 'Azure Mage')); v.blkSeq = sq(g); if (o) { const m = putOn(o, 'Memnite'); m.blkSeq = sq(g); on(o, 'Serra Angel').blkSeq = sq(g); } },
    play: g => cast(g, C),
    practiceWhat: 'the caster\'s own blocker (2/1 Azure Mage) gets -1/-1 and dies: "each creature that blocked", any controller',
    autoWhat: 'both blockers on the table: the opponent\'s Memnite and the caster\'s Vanguard die, the Angel that blocked is a 3/3 until end of turn, the Wurmcoil that did not block is untouched',
    podWhat: 'a blocker of every opponent is hit',
    expect: (g, os) => onAdv(g, C) && !on(g, 'Azure Mage') && os.every(o => !o.battlefield.some(p => p.card.name === 'Memnite') && (on(o, 'Serra Angel') ? on(o, 'Serra Angel').eotT === -1 : true) && !(on(o, 'Wurmcoil Engine') || {}).eotT),
    noRemote: 'the half asks nothing: no target and no choice',
    noRemoteWhy: 'no question',
    cancel: [],
    noCancel: 'the half takes no target and asks nothing as it is cast: the only sheet is the payment (no cast-time pick to back out of)',
  });
  // the stamp itself: a real combat (the foe attacks, the defender's Angel blocks) marks the blocker, and Demonic Stench then hits exactly that creature
  T(`${C} [Duel auto] real block`, () => {
    const s = duel(); const d = s.a, f = s.b; ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(d, 2, b));
    const ang = fresh(putOn(d, 'Serra Angel')); const att = fresh(putOn(f, 'Azure Mage')); f.forceAttackers = [att.iid]; f.combatDone = false; f.activeTurn = true; d.activeTurn = false; G.combat(f); f.forceAttackers = null;
    const blocked = ang.blkSeq === sq(d); d.activeTurn = true; const t0 = ang.eotT || 0; advCast(d, C);
    check(`${C} [Duel auto] real block: a creature that blocked in a real combat is stamped, and Demonic Stench gives it -1/-1 (a creature that did not block is not touched)`, blocked && (ang.eotT || 0) === t0 - 1, 'stamped ' + blocked + ' eotT ' + ang.eotT);
  });
}

// ---- Karvanista, Loyal Lupari // Lupari Shield: Humans you control gain indestructible until your next turn (no target)
{
  const C = "Karvanista, Loyal Lupari // Lupari Shield";
  card7(C, {
    board: g => { fresh(putOn(g, 'Azure Mage')); fresh(putOn(g, 'Thalia, Guardian of Thraben')); },
    play: g => cast(g, C),
    practiceWhat: 'the two Humans (Azure Mage, Thalia) gain indestructible until your next turn; Llanowar Elves (an Elf) does not',
    autoWhat: 'the same against an opponent: only the caster\'s Humans are changed',
    podWhat: 'the caster\'s Humans only, no opponent\'s creature gains it',
    expect: (g, os) => { const k = n => (on(g, n) || {}).kwUntil; return onAdv(g, C) && k('Azure Mage') && k('Azure Mage').indestructible === g.turn + 1 && k('Thalia, Guardian of Thraben') && k('Thalia, Guardian of Thraben').indestructible === g.turn + 1 && !(k('Llanowar Elves') || {}).indestructible && os.every(o => o.battlefield.every(p => !(p.kwUntil || {}).indestructible)); },
    noRemote: 'the half asks nothing: no target and no choice',
    noRemoteWhy: 'no question',
    cancel: [],
    noCancel: 'the half takes no target and asks nothing as it is cast: the only sheet is the payment (no cast-time pick to back out of)',
  });
  T(`${C} [Practice] indestructible`, () => { const g = X.bare(3); board(g, null, C); cast(g, C); const v = on(g, 'Azure Mage'), e = on(g, 'Llanowar Elves'); const ev = []; G.hurtCreature ? 0 : 0; v.dmg = 9; e.dmg = 9; try { G.sba(g, ev); } catch (x) { /* none */ } G.flushLeaves(g, ev);
    check(`${C} [Practice] indestructible: lethal damage does not destroy the Human (indestructible) but does destroy the Elf`, g.battlefield.includes(v) && !g.battlefield.includes(e), X.names(g)); });
}

const tgtQ = qs => qs.filter(x => x.d.kind === 'target');
const cancelAt = (C, label) => [{ kind: 'target', nth: 0, label, what: 'backing the cast out at the cast-time target sheet leaves the card in hand and the mana unspent', start: t => { const i = X.inst(t.a, C); t.a.hand.push(i); t.i = i; return gs => { const g = gs[0], p = g.hand.find(x => x.iid === i.iid), ix = G.abilityMenu(g, p).findIndex(e => /\(adventure\)/.test(e.label) && e.ok); G.useAbility(g, p, ix); }; }, ok: t => t.a.hand.includes(t.i) && t.i.temp == null && !t.a.battlefield.some(p => p.card.name === C) && !copies(t.a.exile, C) && t.a.battlefield.filter(q => q.asLand && q.tapped).length === 0 }];

// ---- Moonshae Pixie // Pixie Dust: up to three target creatures gain flying until end of turn (targets chosen as it is cast)
{
  const C = "Moonshae Pixie // Pixie Dust";
  card7(C, {
    board: g => { fresh(putOn(g, 'Memnite')); fresh(putOn(g, 'Azure Mage')); fresh(putOn(g, 'Thalia, Guardian of Thraben')); },
    play: g => cast(g, C),
    practiceWhat: 'the three best attackers (Thalia, Vanguard, Elves/Memnite by power) gain flying until end of turn',
    autoWhat: 'three of the caster\'s creatures gain flying, none of the opponent\'s',
    podWhat: 'three of the caster\'s creatures gain flying, no opponent\'s creature does',
    expect: (g, os, mode) => onAdv(g, C) && FL(g, 'flying').length >= (mode === 'remote' ? 1 : 3) && FL(g, 'flying').length <= 3 && os.every(o => FL(o, 'flying').length === 0 || mode === 'remote'),
    steps: [{ step: 1, kind: 'target', n: 0 }],
    podOpts: { what: 'the cast-time target sheet lists creatures of every opponent (and the caster\'s own), only legal ones', ok: (qs, gs) => { const t = tgtQ(qs)[0], opts = t ? (t.d.options || []) : []; return !!t && opts.length >= 6 && gs.slice(1).every(o => o.battlefield.some(q => opts.includes(q))) && opts.every(q => gs.some(x => x.battlefield.includes(q))); } },
    cancel: cancelAt(C, 'at the first target'),
  });
}

// ---- Sea Hag // Aquatic Ingress: up to two target creatures each get +1/+0 and can't be blocked this turn
{
  const C = "Sea Hag // Aquatic Ingress";
  card7(C, {
    board: g => { fresh(putOn(g, 'Memnite')); fresh(putOn(g, 'Azure Mage')); fresh(putOn(g, 'Thalia, Guardian of Thraben')); },
    play: g => cast(g, C),
    practiceWhat: 'two of the caster\'s creatures get +1/+0 and become unblockable until end of turn',
    autoWhat: 'two of the caster\'s creatures, none of the opponent\'s',
    podWhat: 'two of the caster\'s creatures, no opponent\'s',
    expect: (g, os, mode) => onAdv(g, C) && FL(g, 'unblockable').length >= 1 && FL(g, 'unblockable').length <= 2 && FL(g, 'unblockable').every(q => q.eotP === 1) && (mode === 'remote' || FL(g, 'unblockable').length === 2) && os.every(o => FL(o, 'unblockable').length === 0 || mode === 'remote'),
    steps: [{ step: 1, kind: 'target', n: 0 }],
    podOpts: { what: 'the cast-time target sheet lists the creatures of every opponent too', ok: (qs, gs) => { const t = tgtQ(qs)[0], opts = t ? (t.d.options || []) : []; return !!t && gs.slice(1).every(o => o.battlefield.some(q => opts.includes(q))); } },
    cancel: cancelAt(C, 'at the first target'),
  });
}

// ---- Illithid Harvester // Plant Tadpoles: tap X target creatures; they don't untap during their controllers' next untap steps
{
  const C = "Illithid Harvester // Plant Tadpoles", held = g => g.battlefield.filter(q => q.holdNext && q.tapped);
  card7(C, {
    board: (g, o) => { if (o) putOn(o, 'Memnite'); },
    play: g => cast(g, C),
    practiceWhat: 'no creature to target (nothing held): the half still resolves and the card waits on an adventure',
    autoWhat: 'X of the opponent\'s creatures (the biggest threats first) are tapped and held; the caster\'s are untouched',
    podWhat: 'X creatures across ALL opponents (not only the nearest) are tapped and held, the caster\'s are untouched',
    expect: (g, os, mode) => { const hs = os.reduce((t, o) => t.concat(held(o)), []), all = os.reduce((t, o) => t + o.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).length, 0); if (mode === 'remote') return onAdv(g, C) && held(g).length + hs.length >= 1; return onAdv(g, C) && held(g).length === 0 && (!os.length ? true : hs.length >= 1 && hs.length <= all); },
    steps: [{ step: 1, kind: 'target', n: 0 }],
    podOpts: { what: 'the cast-time target sheet lists every opponent\'s creatures', ok: (qs, gs) => { const t = tgtQ(qs)[0], opts = t ? (t.d.options || []) : []; return !!t && gs.slice(1).every(o => o.battlefield.some(q => opts.includes(q))); } },
    cancel: cancelAt(C, 'at the first target'),
  });
}

// ---- Elusive Otter // Grove's Bounty: distribute X +1/+1 counters among any number of target creatures you control
{
  const C = "Elusive Otter // Grove's Bounty";
  card7(C, {
    board: g => { fresh(putOn(g, 'Memnite')); fresh(putOn(g, 'Azure Mage')); },
    play: g => cast(g, C),
    practiceWhat: 'X +1/+1 counters land on the caster\'s own creature(s)',
    autoWhat: 'X counters on the caster\'s creatures only, the opponent\'s creatures get none',
    podWhat: 'X counters on the caster\'s creatures, none on any opponent\'s',
    expect: (g, os) => onAdv(g, C) && ctrs(g) >= 1 && os.every(o => ctrs(o) === 0) && g.battlefield.every(q => !q.counters || /Creature/.test(q.card.type_line)),
    steps: [{ step: 1, kind: 'target', n: 0 }],
    podOpts: { what: 'the cast-time target sheet lists only the caster\'s own creatures', ok: (qs, gs) => { const t = tgtQ(qs)[0], opts = t ? (t.d.options || []) : []; return !!t && opts.length >= 1 && opts.every(q => gs[0].battlefield.includes(q)); } },
    cancel: cancelAt(C, 'at the first target'),
  });
}

(async () => { for (const f of REMOTE) await f(); X.done(); })();
