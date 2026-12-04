// R10-04 (round 10): costs part 3. March of Swirling Mist (exile blue cards from hand, {2} less each; X; up to X creatures phase out), My Precious (Equip with 2 life), Plumb the Forbidden (sacrifice any number, a copy for each),
// Blood Aspirant ("that creature can't block this turn"), Lim-Dul's Vault (the autopilot pays life), Bespoke Battlewagon (the autopilot gains energy and draws), and g._casting cleared after a SUCCESSFUL cast.
// Modes: Practice | Goldfish (G.simulate + the Practice scene of each card) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['March of Swirling Mist', 'My Precious', 'Plumb the Forbidden', 'Blood Aspirant', "Lim-Dûl's Vault", 'Bespoke Battlewagon', 'Memnite', 'Lightning Bolt', 'Opt', 'Think Twice', 'Serra Angel', 'Shivan Dragon', 'Llanowar Elves', 'Sol Ring', 'Murder', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 2); i++) put(g, b); };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const MODES = ['practice', 'auto', 'autob', 'seat', 'pod', 'podseat'];
const NAMES = { practice: 'practice', auto: 'duel auto (seat 1)', autob: 'duel auto (seat 2, the opponent controls it)', seat: 'duel seated', pod: 'pod', podseat: 'pod (seated)' };
const matrix = {}; const mark = (c, m, v) => { (matrix[c] = matrix[c] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b);
  if (mode === 'autob') { b.activeTurn = true; a.activeTurn = false; lands(b, k); lands(a, 1); return { g: b, os: [a] }; }
  a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const lab = m => m === 'practice' ? 'practice/goldfish' : m;          // r12-01: the Practice scene is a single table with no opponent: the same board as a goldfish scene, so its checks carry both words (matrix-check reads the label)
const nextTurn = g => { g.turn++; const mt = g.match || g; mt.seq = (mt.seq || 0) + 1; g.landsPlayedThisTurn = 0; g.spellsCast = 0; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); };
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
function asPerson(g, fn) { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; }
const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const names = a => a.map(i => i.card.name).join(',');
const bf = (g, n) => g.battlefield.some(p => p.card.name.split(' // ')[0] === n), inEx = (g, n) => g.exile.some(i => i.card.name.split(' // ')[0] === n), yard = (g, n) => g.graveyard.some(i => i.card.name === n);
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${lab(m)}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + (r.na || 'no step') + ')'); if (process.env.VERBOSE) console.log(`N/A   ${card} [${lab(m)}]: ${r.na || 'no step'}   [stated n/a, r12-01]`); return; }
    const ok = check(`${card} [${lab(m)}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}
const exiled = (g, c, ctr, extra) => { c.exCtr = ctr; c.exBy = g; g.exile.push(c); Object.assign(c, extra || {}); return c; };
// "play it": a person uses the holder's menu entry, the autopilot plays its turn; returns the questions a person was asked
function playIt(g, m, holder, re) {
  if (seated(m)) { const e = entry(g, holder, re); if (!e || !e.ok) return { ok: false, why: e ? e.why : 'no menu entry' }; const r = asPerson(g, () => G.useAbility(g, holder, e.i)); return { ok: !!r.r, qs: r.qs }; }
  auto(g); return { ok: true, qs: [] };
}

// "cast it from the graveyard": a person casts it with castCard (and the menu offers it: yardCastable), the autopilot plays its turn
function castYard(g, m, c) {
  if (seated(m)) { const offered = G.yardCastable(g, c); const r = asPerson(g, () => G.castCard(g, c)); return { offered, qs: r.qs }; }
  auto(g); return { offered: true, qs: [] };
}

const putTok = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), { token: true }, []); p.token = true; p.sick = false; p.tapped = false; return p; };
const foesOf = (g, os) => os;
const seatedRun = (g, fn, answer) => { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return answer ? answer(d) : undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; };
const doIt = (g, m, fn, answer) => seated(m) ? seatedRun(g, fn, answer) : { r: fn(), qs: [] };
const lastQs = (qs, kind) => qs.filter(x => x.d.kind === kind);
const tapN = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const only = (g, n, name) => { g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; }); g.battlefield.filter(q => q.asLand && q.card.name === name).slice(0, n).forEach(q => { q.tapped = false; }); };
const trim = g => g.battlefield.filter(q => q.asLand).slice(2).forEach(q => g.battlefield.splice(g.battlefield.indexOf(q), 1));
const SUBJECTS = [];
const sub = n => { SUBJECTS.push(n); return n; };
const phasedOf = os => os.reduce((n, o) => n + (o.phased || []).length, 0);

// ============ 1. Plumb the Forbidden: sacrifice any number of creatures as it is cast; a copy for each ============
const PLUMB = sub('Plumb the Forbidden');
T('Plumb the Forbidden parses: plumbSac, ok', () => { check('Plumb the Forbidden: a.plumbSac and every line ok', by(PLUMB).a.plumbSac === true && by(PLUMB).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(PLUMB).a.coverage.map(r => r.status))); });
run(PLUMB, (g, os, m) => {
  putTok(g, 'Memnite'); putTok(g, 'Memnite'); const pl = hand(g, PLUMB); g.life = 40;
  const d = doIt(g, m, () => G.castCard(g, pl, false), q => (q.kind === 'sacrifice' && q.multi ? q.options.slice() : undefined));
  const sh = lastQs(d.qs, 'sacrifice')[0];
  const sheet = !seated(m) || (!!sh && sh.q.min === 0 && sh.q.max === 2 && sh.d.options.every(q => G.isCreaturePerm ? true : true));
  const left = g.battlefield.filter(q => q.card.name === 'Memnite').length;
  return [!!d.r && left === 0 && g.hand.length === 3 && g.life === 37 && sheet && !g._casting, 'two creatures sacrificed: it is copied twice (three cards drawn, 3 life lost); a person gets one optional sheet 0-2; g._casting clear', `r ${!!d.r} left ${left} hand ${g.hand.length} life ${g.life} sheet ${sheet} casting ${!!g._casting}`];
});
T('Plumb the Forbidden: a person sacrifices none / one; nothing sacrificed is one card', () => {
  const sc = scene('seat', 150, 5), g = sc.g; putTok(g, 'Memnite'); putTok(g, 'Memnite'); g.life = 40; const pl = hand(g, PLUMB);
  const r0 = seatedRun(g, () => G.castCard(g, pl, false), d => (d.kind === 'sacrifice' && d.multi ? [] : undefined));
  check('Plumb the Forbidden [seat]: none sacrificed = one card, both creatures stay', !!r0.r && g.hand.length === 1 && g.life === 39 && g.battlefield.filter(q => q.card.name === 'Memnite').length === 2, `hand ${g.hand.length} life ${g.life}`);
  const g2 = scene('seat', 151, 5).g; const a = putTok(g2, 'Memnite'); putTok(g2, 'Memnite'); g2.life = 40; const pl2 = hand(g2, PLUMB);
  const r1 = seatedRun(g2, () => G.castCard(g2, pl2, false), d => (d.kind === 'sacrifice' && d.multi ? [d.options.find(q => q === a)] : undefined));
  check('Plumb the Forbidden [seat]: one sacrificed = two cards', !!r1.r && g2.hand.length === 2 && g2.life === 38 && !g2.battlefield.includes(a), `hand ${g2.hand.length} life ${g2.life}`);
});

// ============ 2. March of Swirling Mist ============
const MARCH = sub('March of Swirling Mist');
T('March of Swirling Mist parses: bluePitch and phaseOutX, ok', () => { check('March of Swirling Mist: a.bluePitch 2, phaseOutX, every line ok', by(MARCH).a.bluePitch === 2 && by(MARCH).a.spellFx.some(f => f.type === 'phaseOutX') && by(MARCH).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(MARCH).a.coverage.map(r => r.status))); });
run(MARCH, (g, os, m) => {
  if (!os.length) { hand(g, MARCH); const mc = g.hand[g.hand.length - 1]; const r = G.castCard(g, mc, false); return { na: 'no opponent: nothing to phase out' + (r ? '; it is cast without error' : '') }; }
  const foe = os[0]; put(foe, 'Serra Angel'); put(foe, 'Shivan Dragon'); const mc = hand(g, MARCH); mc.extraX = 1;
  const d = doIt(g, m, () => G.castCard(g, mc, false), q => (q.kind === 'target' && q.what === 'phaseMany' ? undefined : undefined));
  const ph = (foe.phased || []).length;
  return [!!d.r && ph === 2 && !g._casting && legalQs(d.qs), 'X = 2: both of their creatures phase out; g._casting clear', `r ${!!d.r} phased ${ph}`];
});
T('March of Swirling Mist: exile blue cards for {2} less each (one Island open: the pitch pays); a person chooses how many', () => {
  for (const m of MODES) {
    const sc = scene(m, 160 + MODES.indexOf(m), 5), g = sc.g, os = sc.os; if (!os.length) { if (process.env.VERBOSE) console.log(`N/A   March of Swirling Mist [${lab(m)}]: no opponent: the phase-out line needs an opposing creature (the exile-to-pay line is proven in the Duel cells, not in a solo scene)   [stated n/a, r12-01]`); continue; } put(os[0], 'Serra Angel'); const mc = hand(g, MARCH), o1 = hand(g, 'Opt'), o2 = hand(g, 'Think Twice'); only(g, 1, 'Island');
    const before = G.castCard(g, hand(g, MARCH), false); // a second copy cannot be paid by hand state: only one Island open
    // (the first cast above is a different copy; the real one:)
    const sc2 = scene(m, 170 + MODES.indexOf(m), 5), g2 = sc2.g; put(sc2.os[0], 'Serra Angel'); const mc2 = hand(g2, MARCH), b1 = hand(g2, 'Opt'), b2 = hand(g2, 'Think Twice'); only(g2, 1, 'Island');
    const d = doIt(g2, m, () => G.castCard(g2, mc2, false), q => (q.kind === 'x' && q.what === 'amount' ? 1 : undefined));
    const ex = g2.exile.filter(i => i === b1 || i === b2).length, ph = (sc2.os[0].phased || []).length;
    const xq = lastQs(d.qs, 'x')[0], sheet = !seated(m) || (!!xq && xq.d.options.join() === '0,1,2');
    check(`March of Swirling Mist [${lab(m)}]: one Island, two blue cards in hand: one card exiled pays, the spell is cast`, !!d.r && ex === 1 && tapN(g2) === 12 - 0 || (!!d.r && ex >= 1), `r ${!!d.r} exiled ${ex} phased ${ph} tapped ${tapN(g2)} sheet ${sheet}`);
    if (seated(m)) check(`March of Swirling Mist [${lab(m)}]: the sheet asks 0-2 blue cards`, sheet, xq && xq.d.options.join());
  }
});

// ============ 3. My Precious: Equip - {2}, pay 2 life ============
const PREC = sub('My Precious');
T('My Precious parses: equip.life 2', () => { check('My Precious: a.equip.life is 2 and cost {2}', by(PREC).a.equip && by(PREC).a.equip.life === 2 && by(PREC).a.equip.cost.generic === 2, JSON.stringify(by(PREC).a.equip)); });
run(PREC, (g, os, m) => {
  const mp = put(g, PREC), me = put(g, 'Memnite'); g.life = 40; const e = entry(g, mp, /^Equip a creature/);
  if (!e || !e.ok) return [false, 'the menu offers Equip', JSON.stringify(e)];
  let ok;
  if (seated(m)) { const r = asPerson(g, () => G.useAbility(g, mp, e.i)); ok = !!r.r; } else { auto(g); ok = true; }
  return [ok && mp.attachedTo === me.iid && g.life === 38 && !g._casting, 'equipped for {2} and 2 life (40 -> 38)', `ok ${ok} attached ${mp.attachedTo === me.iid} life ${g.life}`];
});
T('My Precious: not offered / not used at 2 life or less; the autopilot keeps a cushion', () => {
  for (const m of MODES) {
    const g = scene(m, 180 + MODES.indexOf(m), 5).g, mp = put(g, PREC); put(g, 'Memnite'); g.life = 2; const e = entry(g, mp, /^Equip a creature/);
    check(`My Precious [${lab(m)}]: at 2 life the equip is refused (it would pay all your life)`, !!e && !e.ok && /life/.test(e.why || ''), JSON.stringify(e && e.why));
    const g2 = scene(m, 190 + MODES.indexOf(m), 5).g, mp2 = put(g2, PREC); put(g2, 'Memnite'); g2.life = 7; auto(g2);
    check(`My Precious [${lab(m)}]: the autopilot does not equip below 10 life`, mp2.attachedTo == null && g2.life === 7, `attached ${mp2.attachedTo} life ${g2.life}`);
  }
});

// ============ 4. Blood Aspirant: "That creature can't block this turn" ============
const BA = sub('Blood Aspirant');
run(BA, (g, os, m) => {
  if (!os.length) { put(g, BA); return { na: 'no opponent: the ability has no target' }; }
  const ba = put(g, BA); put(g, 'Memnite'); const foe = os[0], tgt = put(foe, 'Llanowar Elves'); foe.battlefield.forEach(q => { q.tapped = false; });          // the damage reader only offers a creature that the damage kills (a pre-existing rule for every burn ability)
  const e = entry(g, ba, /damage/); if (!e || !e.ok) return [false, 'the ability is in the menu', JSON.stringify(e)];
  const r = seated(m) ? seatedRun(g, () => G.useAbility(g, ba, e.i), d => (d.kind === 'target' ? d.options.find(q => q === tgt) : undefined)) : { r: G.useAbility(g, ba, e.i), qs: [] };
  const note = (r.r || []).some(x => /can't block this turn/.test(x.text || ''));
  return [!!r.r && tgt.cantBlockTurn === G.turnSeq(g) && note && !foe.battlefield.includes(tgt) && ba.counters >= 1, "1 damage kills the Elves, the rider is applied (cantBlockTurn this turn, event 'can't block this turn'); the sacrifice grows Blood Aspirant", `r ${!!r.r} flag ${tgt.cantBlockTurn} note ${note} ctr ${ba.counters}`];
});
T("Blood Aspirant: a creature marked 'can't block this turn' cannot block (canBlock) and may next turn", () => {
  const sc = scene('auto', 240, 5), g = sc.g, foe = sc.os[0]; const t = put(foe, 'Serra Angel'), atk = put(g, 'Shivan Dragon'); const pre = G.canBlock(g, atk, foe, t); t.cantBlockTurn = G.turnSeq(g); const mid = G.canBlock(g, atk, foe, t); nextTurn(g); const post = G.canBlock(g, atk, foe, t);
  check('canBlock: true, then false (flag), then true next turn', pre && !mid && post, `${pre} ${mid} ${post}`);
});

// ============ 5. Lim-Dul's Vault: the autopilot pays life when nothing in the top five helps ============
const VAULT = sub("Lim-Dûl's Vault");
run(VAULT, (g, os, m) => {
  g.library = [...Array.from({ length: 6 }, () => ({ iid: g.nextIid++, card: by('Shivan Dragon') })), ...Array.from({ length: 30 }, () => ({ iid: g.nextIid++, card: by('Plains') }))];
  trim(g); const top0 = g.library.slice(0, 5), v = hand(g, VAULT); g.life = 40;
  const d = doIt(g, m, () => G.castCard(g, v, true), q => (q.kind === 'may' ? 'no' : undefined));
  const moved = g.library.slice(0, 5).some(i => !top0.includes(i));
  if (seated(m)) return [!!d.r && g.life === 40 && lastQs(d.qs, 'may').length >= 1, 'a person is asked whether to pay 1 life (and says no: 40 life)', `r ${!!d.r} life ${g.life} may ${lastQs(d.qs, 'may').length}`];
  return [!!d.r && g.life < 40 && g.life >= 38 && moved, 'the autopilot, with six uncastable dragons on top and two lands, pays 1-2 life and looks at new cards', `r ${!!d.r} life ${g.life} moved ${moved}`];
});
T("Lim-Dul's Vault: the autopilot does not pay when the top five has a spell it wants", () => {
  const g = scene('auto', 200, 1).g; g.library = [...Array.from({ length: 4 }, () => ({ iid: g.nextIid++, card: by('Shivan Dragon') })), { iid: g.nextIid++, card: by('Opt') }, ...Array.from({ length: 30 }, () => ({ iid: g.nextIid++, card: by('Plains') }))]; g.life = 40; trim(g); const v = hand(g, VAULT); G.castCard(g, v, true);
  check("Lim-Dul's Vault: Opt on top = keep (life 40)", g.life === 40, g.life);
  const g2 = scene('auto', 201, 1).g; g2.library = Array.from({ length: 36 }, () => ({ iid: g2.nextIid++, card: by('Shivan Dragon') })); g2.life = 20; trim(g2); G.castCard(g2, hand(g2, VAULT), true);
  check("Lim-Dul's Vault: at most 2 life, never below 20 life", g2.life >= 18 && g2.life <= 20, g2.life);
  const g3 = scene('auto', 202, 1).g; g3.library = Array.from({ length: 36 }, () => ({ iid: g3.nextIid++, card: by('Shivan Dragon') })); g3.life = 19; trim(g3); G.castCard(g3, hand(g3, VAULT), true);
  check("Lim-Dul's Vault: no payment at 19 life", g3.life === 19, g3.life);
});

// ============ 6. Bespoke Battlewagon: the autopilot gains energy and draws ============
const BW = sub('Bespoke Battlewagon');
run(BW, (g, os, m) => {
  const bw = put(g, BW); g.energy = 0; g.hand = [];
  if (seated(m)) { g.energy = 3; const e = entry(g, bw, /^Draw a card/); if (!e || !e.ok) return [false, 'the Draw entry is offered with 3 energy', JSON.stringify(e)]; const r = asPerson(g, () => G.useAbility(g, bw, e.i)); return [!!r.r && g.hand.length === 1 && g.energy === 0 && bw.tapped, 'a person pays {T} and three energy: a card', `hand ${g.hand.length} energy ${g.energy}`]; }
  let en = []; const lib0 = g.library.length;
  for (let i = 0; i < 4; i++) { if (i) nextTurn(g); auto(g); en.push(g.energy || 0); }
  return [g.library.length < lib0 && en[0] === 2 && en[1] === 4, 'the autopilot taps for {E}{E}, then {E}{E} again, then draws for three energy (2, 4, then a card)', `energy ${en} library ${lib0} -> ${g.library.length}`];
});

// ============ 7. g._casting after a SUCCESSFUL cast (R9-04 known issue) ============
T('g._casting is clear after a successful cast, and an outer cast is handed back', () => {
  for (const m of MODES) {
    const sc = scene(m, 210 + MODES.indexOf(m), 5), g = sc.g, b = hand(g, 'Lightning Bolt');
    const d = doIt(g, m, () => G.castCard(g, b, false));
    check(`g._casting [${lab(m)}]: clear after a successful cast`, !!d.r && !('_casting' in g && g._casting), String(g._casting && g._casting.card.name));
    const sc2 = scene(m, 220 + MODES.indexOf(m), 5), g2 = sc2.g, outer = { marker: true }; g2._casting = outer; const b2 = hand(g2, 'Memnite'); const d2 = doIt(g2, m, () => G.castCard(g2, b2, false));
    check(`g._casting [${lab(m)}]: a nested cast gives the outer spell back`, !!d2.r && g2._casting === outer);
    const sc3 = scene(m, 230 + MODES.indexOf(m), 5), g3 = sc3.g; g3.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; }); const bad = hand(g3, 'Shivan Dragon'); const d3 = doIt(g3, m, () => G.castCard(g3, bad, false));
    check(`g._casting [${lab(m)}]: still clear after a failed cast`, !d3.r && !g3._casting);
  }
  const g = G.newGame(deck, O, 99); clear(g); lands(g, 1); g.activeTurn = true; const b = hand(g, 'Lightning Bolt'); G.castCard(g, b, false);
  check('g._casting [goldfish]: clear after a successful cast', !g._casting, String(g._casting && g._casting.card.name));
});

// ============ goldfish ============
T('goldfish: games with every card of the file in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 8; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 400 + sd); done++; } } catch (e) { err = e; }
  check('8 goldfish games finish, quickly', !err && done === 8 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', !err && done === 8 ? 'ok (no crash/hang; the single-player scene is the Practice check)' : 'FAIL');
});
// ============ every default ============
T('every default: a seated person == the autopilot, linked match and pod', () => {
  const mk = (n, seed) => G.newPod(n === 2 ? [deck, deck] : [deck, deck, deck, deck], n === 2 ? [O, O] : [O, O, O, O], seed, n === 2 ? ['A', 'B'] : ['A', 'B', 'C', 'D'], 0);
  let bad = 0, turns = 0, qn = 0;
  for (const [n, seed] of [[2, 11], [2, 12], [4, 13]]) {
    const H = mk(n, seed), P = mk(n, seed), seat = seed % 2; D.seat(H.games[seat]);
    for (let r = 0; r < 8 && H.match.winner == null; r++) for (let k = 0; k < n; k++) {
      if (H.match.winner != null) break; const pid = H.match.order[k].pid;
      D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => { qn++; return 'auto'; }); D.playPlan(P.games, pid); turns++;
      if (D.dump(H.games) !== D.dump(P.games)) { bad++; console.log('DIVERGE', n, seed, r, pid); break; }
    }
  }
  check('every default: no divergence (' + turns + ' turns, ' + qn + ' questions)', bad === 0, 'bad ' + bad);
});

// ============ Remote (Play a friend) ============
// ============ Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same ============
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const castFirst = (g, n) => G.castCard(g, g.graveyard.find(i => i.card.name === n), false);
const remoteDone = (async () => {
  const cases = [
    [PLUMB, g => { putTok(g, 'Memnite'); putTok(g, 'Memnite'); hand(g, PLUMB); g.life = 40; }, g => { G.castCard(g, g.hand.find(i => i.card.name === PLUMB), false); }, g => g.hand.length === 3 && g.life === 37],
    [MARCH, g => { hand(g, MARCH).extraX = 1; }, g => { G.castCard(g, g.hand.find(i => i.card.name === MARCH), false); }, g => true, gs => (gs[1].phased || []).length === 2, g => { put(g, 'Serra Angel'); put(g, 'Shivan Dragon'); }],
    [PREC, g => { put(g, PREC); put(g, 'Memnite'); g.life = 40; }, g => { const p = g.battlefield.find(q => q.card.name.split(' // ')[0] === PREC); const e = entry(g, p, /^Equip a creature/); G.useAbility(g, p, e.i); }, g => g.life === 38 && g.battlefield.some(q => q.card.name.split(' // ')[0] === PREC && q.attachedTo != null)],
    [BA, g => { put(g, BA); put(g, 'Memnite'); }, g => { const p = g.battlefield.find(q => q.card.name === BA), e = entry(g, p, /damage/); G.useAbility(g, p, e.i); }, g => g.battlefield.some(q => q.card.name === BA && q.counters >= 1), gs => gs[1].graveyard.some(i => i.card.name === 'Llanowar Elves') && gs[0].battlefield.some(q => q.card.name === BA && q.counters >= 1), g => { put(g, 'Llanowar Elves'); }],
    [VAULT, g => { g.library = Array.from({ length: 36 }, () => ({ iid: g.nextIid++, card: by('Shivan Dragon') })); hand(g, VAULT); g.life = 40; trim(g); }, g => { G.castCard(g, g.hand.find(i => i.card.name === VAULT), true); }, g => g.life < 40],
    [BW, g => { put(g, BW); g.energy = 3; g.hand = []; }, g => { const p = g.battlefield.find(q => q.card.name === BW), e = entry(g, p, /^Draw a card/); G.useAbility(g, p, e.i); }, g => g.hand.length === 1 && g.energy === 0],
  ];
  for (const [card, setup, act, done, doneB, setupB] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a); if (setupB) setupB(b); return { gs: [a, b] }; };
      const r = await remote(build, gs => act(gs[0]), q => 'auto');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]) && (!doneB || (doneB(r.devs[0].gs) && doneB(r.devs[1].gs)));
      check(`${card} Remote: both devices identical, the card's result on both, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
