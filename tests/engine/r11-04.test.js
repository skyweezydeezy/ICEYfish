// R11-04 (round 11): permissions part 6. yardCastTurn is out of permitMark's autopilot loop (the marks are g._apMarks, read through apMarked); Diluvian Primordial, Sorcerous Squall, Villainous Wealth,
// Siphon Insight and Author of Shadows (cards cast from / exiled out of an opponent's zones: fx oppYardFree, villainousWealth, siphonInsight, authorShadows).
// Modes: Practice | Goldfish (G.simulate) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Diluvian Primordial', 'Sorcerous Squall', 'Villainous Wealth', 'Siphon Insight', 'Author of Shadows', 'Serra Angel', 'Lightning Bolt', 'Opt', 'Memnite', 'Shivan Dragon', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const deck = G.buildDeck([...new Set(CARDS)].map(find), []);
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
const nextTurn = g => { g.turn++; const mt = g.match || g; mt.seq = (mt.seq || 0) + 1; g.landsPlayedThisTurn = 0; g.spellsCast = 0; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); };
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
function asPerson(g, fn) { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; }
const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const names = a => a.map(i => i.card.name).join(',');
const bf = (g, n) => g.battlefield.some(p => p.card.name.split(' // ')[0] === n), inEx = (g, n) => g.exile.some(i => i.card.name.split(' // ')[0] === n), yard = (g, n) => g.graveyard.some(i => i.card.name === n);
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

const hasQ = (qs, kind) => qs.some(x => x.d.kind === kind);
const DP = 'Diluvian Primordial', SQ = 'Sorcerous Squall', VW = 'Villainous Wealth', SI = 'Siphon Insight', AS = 'Author of Shadows';
const SUBJECTS = [DP, SQ, VW, SI, AS];
const exileAll = g => g.exile.map(i => i.card.name);
const cnt = (arr, n) => arr.filter(x => x === n).length;
const lib = (o, names) => { names.forEach((n, k) => o.library.splice(k, 1, inst(o, n))); };
// run one cast in every mode; fn(g, os, m) sets up (before) and returns a function that checks after (given the questions a person was asked)
function cardRun(card, k, setup, cast, verify, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), k), g = sc.g, os = sc.os; const c = setup(g, os, m);
    let qs = [];
    if (seated(m)) { const r = asPerson(g, () => cast(g, c)); qs = r.qs; } else cast(g, c);
    const r = verify(g, os, m, qs, c); const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
    if (seated(m)) { const l = check(`${card} [${m}]: only legal sheets (every option list non-empty)`, legalQs(qs), qs.map(x => x.d.kind).join(',')); }
  });
}
const castHand = (g, c) => G.castCard(g, c, false);
const tappedLands = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const soc = m => m === 'practice';
// ---- Diluvian Primordial: each opponent's graveyard, one instant or sorcery each, free, exiled afterwards ----
cardRun(DP, 5, (g, os, m) => { os.forEach(o => { o.graveyard.push(inst(o, 'Lightning Bolt'), inst(o, 'Opt'), inst(o, 'Serra Angel')); }); return hand(g, DP); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [bf(g, DP) && g.exile.length === 0, 'with no opponent the creature enters and nothing else happens'];
  const per = os.map(o => o.graveyard.filter(i => i.card.a.isInstantSorcery).length), ex = exileAll(g), n = ex.length;
  const ok = bf(g, DP) && n === os.length && per.every(x => x === 1) && os.every(o => o.graveyard.some(i => i.card.name === 'Serra Angel')) && tappedLands(g) === 7 && (!seated(m) || hasQ(qs, 'target'));
  return [ok, `one instant or sorcery per opponent (${os.length}) cast free and exiled, the creature taken from none, only the 7 mana for ${DP} spent`, `${per} ex ${ex} tapped ${tappedLands(g)} q ${qs.map(x => x.d.kind)}`];
});
// ---- Sorcerous Squall: target opponent mills nine, then one instant or sorcery from their graveyard free (exiled) ----
cardRun(SQ, 5, (g, os) => { os.forEach(o => o.graveyard.push(inst(o, 'Lightning Bolt'))); return hand(g, SQ); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [g.exile.length === 0 && g.graveyard.some(i => i.card.name === SQ), 'with no opponent it is cast and goes to the graveyard (the opponent has no zones)'];
  const milled = os.filter(o => o.library.length === 31), ex = exileAll(g);
  return [milled.length === 1 && cnt(ex, 'Lightning Bolt') === 1 && os.every(o => !o.graveyard.some(i => i.card.name === 'Lightning Bolt')) || (milled.length === 1 && ex.length === 1), 'exactly one opponent mills nine, then its graveyard instant is cast free and exiled', `milled ${milled.length} ex ${ex} libs ${os.map(o => o.library.length)}`];
});
// ---- Villainous Wealth: target opponent exiles the top X, any number of spells with mana value X or less cast free ----
cardRun(VW, 2, (g, os) => { os.forEach(o => lib(o, ['Memnite', 'Serra Angel', 'Lightning Bolt'])); return hand(g, VW); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [g.graveyard.some(i => i.card.name === VW), 'with no opponent it is cast and goes to the graveyard'];
  const o = os.find(x => x.library.length < 40), X = o ? 40 - o.library.length : 0, seen = [['Memnite', 0], ['Serra Angel', 5], ['Lightning Bolt', 1]].slice(0, X).filter(([, v]) => v <= X).map(([n]) => n);
  const got = n => bf(g, n) || g.graveyard.some(i => i.card.name === n) || os.some(x => x.graveyard.some(i => i.card.name === n));          // an instant goes to its owner's graveyard
  const ok = !!o && X >= 1 && os.filter(x => x.library.length < 40).length === 1 && seen.every(got) && ['Memnite', 'Serra Angel', 'Lightning Bolt'].filter(n => !seen.includes(n)).every(n => !got(n));
  return [ok, 'X cards leave one opponent library; those of the top X with mana value X or less are cast without paying (and no more)', `X ${X} seen ${seen} bf ${g.battlefield.filter(q => !q.asLand).map(q => q.card.name)} yard ${names(g.graveyard)} q ${qs.map(x => x.d.kind)}`];
});
// ---- Siphon Insight: top two of an opponent's library, exile one, play it, mana of any color ----
cardRun(SI, 5, (g, os) => { os.forEach(o => lib(o, ['Serra Angel', 'Plains'])); return hand(g, SI); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [g.graveyard.some(i => i.card.name === SI) || g.exile.some(i => i.card.name === SI), 'with no opponent it resolves without a card to exile'];
  const o = os.find(x => x.library.length === 39), sa = g.hand.find(i => i.card.name === 'Serra Angel'), pm = sa && G.playPermission(g, sa);
  const ok = !!o && os.filter(x => x.library.length < 40).length === 1 && !!pm && pm.until === 'remains' && !!sa.anyMana && (!seated(m) || hasQ(qs, 'imprint'));
  return [ok, 'one of the top two cards is exiled to you with a play-until-it-leaves permission (any mana), the other goes to the bottom', `hand ${names(g.hand)} libs ${os.map(x => x.library.length)} q ${qs.map(x => x.d.kind)}`];
});
// ---- Author of Shadows: every opponent's graveyard exiled, one nonland card of it castable ----
cardRun(AS, 5, (g, os) => { os.forEach(o => o.graveyard.push(inst(o, 'Serra Angel'), inst(o, 'Lightning Bolt'), inst(o, 'Plains'))); return hand(g, AS); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [bf(g, AS), 'with no opponent the creature enters and nothing else happens'];
  const sa = g.hand.find(i => i.card.name === 'Serra Angel'), total = os.reduce((t, o) => t + o.exile.length, 0);
  const ok = bf(g, AS) && os.every(o => o.graveyard.length === 0) && !!sa && !!G.playPermission(g, sa) && total === os.length * 3 - 1 && (!seated(m) || hasQ(qs, 'imprint'));
  return [ok, "every opponent's graveyard is exiled and one nonland card of it may be cast (the chosen Serra Angel waits in the hand with its permission)", `exiled ${total} hand ${names(g.hand)} q ${qs.map(x => x.d.kind)}`];
});
// the exiled card is castable afterwards (any color mana, a permission, not a stale mark)
T('Author of Shadows: the chosen card is cast afterwards from exile (autopilot, duel)', () => {
  const sc = scene('auto', 91, 5), g = sc.g, o = sc.os[0]; o.graveyard.push(inst(o, 'Serra Angel')); const a = hand(g, AS); G.castCard(g, a, false);
  const sa = g.hand.find(i => i.card.name === 'Serra Angel'); const before = tappedLands(g); G.castCard(g, sa, false);
  check('Author of Shadows: Serra Angel is cast with the permission (any color) and enters', bf(g, 'Serra Angel'), `bf ${g.battlefield.map(q => q.card.name)}`);
});
// ---- the autopilot marks live in g._apMarks, never a yardCastTurn field ----
T('yardCastTurn: the autopilot mark is g._apMarks and the card keeps no yardCastTurn', () => {
  const sc = scene('auto', 92, 5), g = sc.g;   G.permitGrant(g, null, { zone: 'graveyard', spell: 'any' }); const b = inst(g, 'Lightning Bolt'); g.graveyard.push(b); G.castPhase(g);
  check('the graveyard Lightning Bolt (permit grant) is marked by the autopilot and keeps no yardCastTurn field', b.yardCastTurn === undefined, `field ${b.yardCastTurn}`);
  check('g._apMarks names the turn and the marked cards (not the card)', !!g._apMarks && g._apMarks.turn === g.turn && g._apMarks.ids[b.iid] === 1, JSON.stringify(g._apMarks));
  g.turn++; check('a mark of an older turn is not a mark now', !(g._apMarks && g._apMarks.turn === g.turn));
  const src = require('fs').readFileSync(path.join(ROOT, 'goldfish', 'static', 'sim.js'), 'utf8'); check('sim.js writes yardCastTurn nowhere but a comment and one note', (src.match(/yardCastTurn/g) || []).length <= 3, (src.match(/yardCastTurn/g) || []).length);
});
// ============ goldfish ============
T('goldfish: games with the five cards in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 12; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 500 + sd); done++; } } catch (e) { err = e; }
  check('12 goldfish games finish, quickly', !err && done === 12 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', !err && done === 12 ? 'ok (no crash/hang; no opponent zones in a goldfish, the Practice scene is the single-player check)' : 'FAIL');
});
// ============ every default ============
T('every default: a seated person == the autopilot, linked match and pod', () => {
  const mk = (n, seed) => G.newPod(n === 2 ? [deck, deck] : [deck, deck, deck, deck], n === 2 ? [O, O] : [O, O, O, O], seed, n === 2 ? ['A', 'B'] : ['A', 'B', 'C', 'D'], 0);
  let bad = 0, turns = 0, qn = 0;
  for (const [n, seed] of [[2, 21], [2, 22], [4, 23]]) {
    const H = mk(n, seed), P = mk(n, seed), seat = seed % 2; D.seat(H.games[seat]);
    for (let r = 0; r < 8 && H.match.winner == null; r++) for (let k = 0; k < n; k++) {
      if (H.match.winner != null) break; const pid = H.match.order[k].pid;
      D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => { qn++; return 'auto'; }); D.playPlan(P.games, pid); turns++;
      if (D.dump(H.games) !== D.dump(P.games)) { bad++; console.log('DIVERGE', n, seed, r, pid); break; }
    }
  }
  check('every default: no divergence (' + turns + ' turns, ' + qn + ' questions)', bad === 0, 'bad ' + bad);
});
// ============ Remote ============
const remoteDone = (async () => {
  const cases = [
    [DP, 5, (a, b) => { b.graveyard.push(inst(b, 'Lightning Bolt')); hand(a, DP); }, g => castHand(g, g.hand.find(i => i.card.name === DP)), 'target', (g) => g.exile.some(i => i.card.name === 'Lightning Bolt')],
    [SQ, 5, (a, b) => { b.graveyard.push(inst(b, 'Lightning Bolt')); hand(a, SQ); }, g => castHand(g, g.hand.find(i => i.card.name === SQ)), 'target', g => g.exile.some(i => i.card.name === 'Lightning Bolt')],
    [VW, 2, (a, b) => { lib(b, ['Memnite', 'Serra Angel']); hand(a, VW); }, g => castHand(g, g.hand.find(i => i.card.name === VW)), 'protect', g => bf(g, 'Memnite')],
    [SI, 5, (a, b) => { lib(b, ['Serra Angel', 'Plains']); hand(a, SI); }, g => castHand(g, g.hand.find(i => i.card.name === SI)), 'imprint', g => g.hand.some(i => i.card.name === 'Serra Angel')],
    [AS, 5, (a, b) => { b.graveyard.push(inst(b, 'Serra Angel'), inst(b, 'Lightning Bolt')); hand(a, AS); }, g => castHand(g, g.hand.find(i => i.card.name === AS)), 'imprint', g => g.hand.some(i => i.card.name === 'Serra Angel')],
  ];
  for (const [card, k, setup, act, kind, done] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, k); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a, b); return { gs: [a, b] }; };
      const r = await remote(build, gs => { act(gs[0]); }, q => 'auto');
      const asked = r.log.includes('0:' + kind), ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]) && asked;
      check(`${card} Remote: seat 0's device is asked '0:${kind}', both devices end identical with the card's result, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same ' + r.same);
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has Practice, Goldfish, Duel auto x2, Duel seated, Pod x2, Remote and no FAIL`, cells.length === 8 && !cells.some(v => /FAIL/.test(v)), JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
