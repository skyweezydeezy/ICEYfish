// R12-02 (round 12): permissions part 7. Avatar's Wrath (until your next turn opponents cast spells only from their hands: castBlocked's wrathBy line, fx wrathLock), Gale's Redirection (both d20 results),
// Mizzix's Mastery ("Exile ~." now applied: a.selfExile), Doc Aurlock (the two discounts; it has no "Exile ~" line, that note was Mastery's), Isochron Scepter (verified), Greatest Show in the Multiverse (n/a: no sideboard, no artist data).
// Modes: Practice | Goldfish (G.simulate) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Avatar\'s Wrath', 'Gale\'s Redirection', 'Mizzix\'s Mastery', 'Doc Aurlock, Grizzled Genius', 'Isochron Scepter', 'Greatest Show in the Multiverse', 'Railway Brawler', 'Serra Angel', 'Lightning Bolt', 'Opt', 'Memnite', 'Shivan Dragon', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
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
const AW = "Avatar's Wrath", GR = "Gale's Redirection", MM = "Mizzix's Mastery", DA = 'Doc Aurlock, Grizzled Genius', IS = 'Isochron Scepter', GS = 'Greatest Show in the Multiverse';
const SUBJECTS = [AW, GR, MM, DA, IS, GS];
const castHand = (g, c) => G.castCard(g, c, false);
const tappedLands = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const lifeLost = os => os.reduce((t, o) => t + (40 - o.life), 0);
const roll = (g, v) => { g.rnd = () => v; };          // a d20 of 1 + floor(v * 20)
// run one cast in every mode; setup(g, os, m) returns the card, verify(g, os, m, qs, c) returns [ok, label, detail]
function cardRun(card, k, setup, cast, verify, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), k), g = sc.g, os = sc.os; const c = setup(g, os, m);
    let qs = [];
    if (seated(m)) { const r = asPerson(g, () => cast(g, c)); qs = r.qs; } else cast(g, c);
    const r = verify(g, os, m, qs, c); const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
    if (seated(m)) check(`${card} [${m}]: only legal sheets (every option list non-empty)`, legalQs(qs), qs.map(x => x.d.kind).join(','));
  });
}
// ---- Avatar's Wrath: the airbend, "Exile ~", and the lock: every opponent casts only from their hand until the caster's next turn ----
const bolt = (o, where) => { const b = inst(o, 'Lightning Bolt'); if (where === 'exile') { o.exile.push(b); G.grantPlay(o, b, { until: 'turn', free: true }); } else if (where === 'yard') o.graveyard.push(b); else o.hand.push(b); return b; };
cardRun(AW, 3, (g, os) => { os.forEach(o => { o._ex = bolt(o, 'exile'); o._hd = bolt(o, 'hand'); o._base = [G.castBlockWhy(o, o._ex), G.castBlockWhy(o, o._hd)]; put(o, 'Serra Angel'); }); return hand(g, AW); }, castHand, (g, os, m, qs) => {
  const exiled = g.exile.some(i => i.card.name === AW) && !g.graveyard.some(i => i.card.name === AW);
  if (!os.length) return [exiled, '"Exile ~": it is exiled (not in the graveyard), nothing else to lock with no opponent'];
  const locked = os.every(o => /Avatar/.test(G.castBlockWhy(o, o._ex) || '')), handOk = os.every(o => G.castBlockWhy(o, o._hd) === null), base = os.every(o => o._base[0] === null && o._base[1] === null);
  const gone = os.every(o => !bf(o, 'Serra Angel'));
  const before = os.map(o => G.castBlockWhy(o, o._ex)); g.turn++; const freed = os.every(o => G.castBlockWhy(o, o._ex) === null); g.turn--;
  return [exiled && locked && handOk && base && gone && freed, `exiled itself; EVERY opponent (${os.length}) is stopped casting from exile, their hand casts are fine, airbend took their creature, and it ends at the caster's next turn`, `exiled ${exiled} locked ${locked} hand ${handOk} base ${base} gone ${gone} freed ${freed} ${before}`];
});
T("Avatar's Wrath: the locked seat really cannot cast from exile, can from its hand, and can again after the caster's next turn (castCard on the locked seat)", () => {
  const sc = scene('auto', 77, 3), g = sc.g, o = sc.os[0]; o.activeTurn = false; const ex = bolt(o, 'exile'), hd = bolt(o, 'hand'); lands(o, 2); hand(g, AW); G.castCard(g, g.hand[0], false);
  o.activeTurn = true; g.activeTurn = false; const l0 = g.life; G.castCard(o, ex, false); check("Avatar's Wrath: the Bolt granted from exile to the locked seat is not cast (stays, no damage)", o.hand.includes(ex) && g.life === l0, 'life ' + g.life);
  G.castCard(o, hd, false); check("Avatar's Wrath: the Bolt in the locked seat's hand is cast", g.life === l0 - 3, 'life ' + g.life);
  g.turn++; G.castCard(o, ex, false); check("Avatar's Wrath: after the caster's next turn begins the exile cast works again", !o.hand.includes(ex), 'hand ' + o.hand.length);
});
// ---- Gale's Redirection: both results of d20 + mana value (1-14 any mana, 15+ free), for a spell cast by every opponent ----
function galeRun(m, v, k) {
  const sc = scene(m, 200 + MODES.indexOf(m) * 7 + k, 3), h = sc.g, c = sc.os[k]; h.activeTurn = false; c.activeTurn = true; lands(c, 2); const gr = hand(h, GR); roll(h, v);
  const an = inst(c, 'Serra Angel'); c.hand.push(an);
  let qs = []; if (seated(m)) { const r = asPerson(h, () => G.castCard(c, an, true)); qs = r.qs; } else G.castCard(c, an, true);
  return { h, c, os: sc.os, an, gr, qs, got: h.hand.find(i => i.card.name === 'Serra Angel') };
}
for (const m of MODES.filter(m => m !== 'practice')) T(`${GR} [${m}]`, () => {
  const n = scene(m, 1, 3).os.length; let allOk = true, d = '';
  for (let k = 0; k < n; k++) for (const [v, free] of [[0, false], [0.99, true]]) {
    const r = galeRun(m, v, k), g = r.got; const ok = !!g && !!g.freeCast === free && !!g.anyMana === !free && g.permUntil === 'remains' && !bf(r.c, 'Serra Angel') && r.h.graveyard.includes(r.gr) && (!seated(m) || hasQ(r.qs, 'counter'));
    if (!ok) { allOk = false; d += ` [opp ${k} roll ${1 + Math.floor(v * 20)}: got ${!!g} free ${g && g.freeCast} any ${g && g.anyMana} until ${g && g.permUntil} onbf ${bf(r.c, 'Serra Angel')} q ${r.qs.map(x => x.d.kind)}]`; }
    if (g && !seated(m)) { r.h.battlefield.forEach(q => { q.tapped = false; }); const t0 = tappedLands(r.h); const ce = G.castCard(r.h, g, false) || []; G.sba(r.h, ce); const spent = tappedLands(r.h) - t0; if (!bf(r.h, 'Serra Angel') || (free ? spent !== 0 : spent !== 5)) { allOk = false; d += ` [opp ${k} cast: onbf ${bf(r.h, 'Serra Angel')} spent ${spent}]`; } }
  }
  const ok = check(`${GR} [${m}]: for ${n} opponent(s): roll 1+5=6 -> castable by the exiler with any mana (pays 5), 20+5 -> free (pays 0), the spell leaves its caster, a person is asked the counter sheet`, allOk, d); mark(GR, NAMES[m], ok ? 'ok' : 'FAIL');
});
T(`${GR} [practice]`, () => { const g = scene('practice', 3, 3).g; hand(g, GR); let ok = true; try { G.castCard(g, g.hand[0], true); } catch (e) { ok = false; } const r = check(`${GR} [practice]: cast with no spell to exile, no error`, ok); mark(GR, NAMES.practice, r ? 'ok' : 'FAIL'); });
T(`${GR} Cancel`, () => {
  const sc = scene('seat', 300, 3), h = sc.g, c = sc.os[0]; h.activeTurn = false; c.activeTurn = true; lands(c, 2); hand(h, GR); const an = inst(c, 'Serra Angel'); c.hand.push(an);
  h.ask = (gg, d) => d.kind === 'counter' ? null : undefined; try { G.castCard(c, an, true); } finally { h.ask = null; }
  check(`${GR} Cancel: the Angel resolves for its caster and Gale's Redirection stays in hand`, bf(c, 'Serra Angel') && h.hand.some(i => i.card.name === GR));
});
// ---- Mizzix's Mastery: the exiled instant is copied and cast free; "Exile ~." sends the spell itself to exile ----
cardRun(MM, 3, (g, os) => { g.graveyard.push(inst(g, 'Lightning Bolt')); return hand(g, MM); }, castHand, (g, os, m, qs) => {
  const self = g.exile.some(i => i.card.name === MM) && !g.graveyard.some(i => i.card.name === MM), bo = g.exile.some(i => i.card.name === 'Lightning Bolt') && !g.graveyard.some(i => i.card.name === 'Lightning Bolt');
  const dmg = os.length ? lifeLost(os) === 3 : true;
  return [self && bo && dmg && (!seated(m) || hasQ(qs, 'target')), `the Bolt is exiled and its free copy is cast (opponent loses 3: ${os.length ? lifeLost(os) : 'no opponent'}), and Mizzix's Mastery itself is exiled, not put into the graveyard`, `self ${self} bolt ${bo} lost ${lifeLost(os)} q ${qs.map(x => x.d.kind)} ex ${names(g.exile)} gy ${names(g.graveyard)}`];
});
// ---- Doc Aurlock: spells cast from exile or the graveyard cost {2} less; plotting costs {2} less ----
cardRun(DA, 3, (g, os) => { put(g, DA); const an = inst(g, 'Serra Angel'); g.exile.push(an); G.grantPlay(g, an, { until: 'turn' }); return an; }, (g, an) => { G.castCard(g, an, false); }, (g, os, m, qs) => {
  return [bf(g, 'Serra Angel') && tappedLands(g) === 3, 'Serra Angel ({3}{W}{W}) cast from exile costs {1}{W}{W}: three lands tapped, not five', `onbf ${bf(g, 'Serra Angel')} tapped ${tappedLands(g)}`];
});
for (const m of MODES) T(`${DA} plot [${m}]`, () => {
  const mk = withDoc => { const sc = scene(m, 400 + MODES.indexOf(m), 0), g = sc.g; g.battlefield = []; g.hand = []; for (let i = 0; i < 2; i++) put(g, 'Forest'); if (withDoc) put(g, DA); const rb = hand(g, 'Railway Brawler'); g.turn = 6; G.postCombat(g); return { g, rb }; };
  const a = mk(true), b = mk(false);
  const ok = check(`${DA} plot [${m}]: with Doc the autopilot plots Railway Brawler (Plot {3}{G}) for {1}{G} from two lands; without it, it cannot`, a.g.exile.includes(a.rb) && !b.g.exile.includes(b.rb), `with ${a.g.exile.length} without ${b.g.exile.length}`);
  if (!ok) mark(DA, 'plot ' + NAMES[m], 'FAIL');
});
// ---- Isochron Scepter: imprint, then {2},{T}: copy the exiled card and cast the copy free ----
const abil = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => it.ok && re.test(it.label)); return i < 0 ? null : i; };
cardRun(IS, 3, (g, os) => { hand(g, 'Lightning Bolt'); return hand(g, IS); }, (g, c) => { G.castCard(g, c, false); const p = g.battlefield.find(q => q.card.name === IS); if (p) { p.tapped = false; p.sick = false; const i = abil(g, p, /copy/i); if (i != null) { const ev = G.useAbility(g, p, i); G.flushLeaves(g, ev || []); } } }, (g, os, m, qs) => {
  const p = g.battlefield.find(q => q.card.name === IS), imp = p && p.imprinted && p.imprinted.card.name === 'Lightning Bolt', ex = !g.hand.some(i => i.card.name === 'Lightning Bolt') && !g.graveyard.some(i => i.card.name === 'Lightning Bolt');          // KNOWN: the imprinted card is held on the permanent (p.imprinted), not listed in g.exile
  return [!!p && imp && ex && p.tapped && (os.length ? lifeLost(os) === 3 : true) && (!seated(m) || hasQ(qs, 'imprint')), `the Bolt is imprinted, then {2},{T} copies it and casts the copy free (opponent loses 3: ${os.length ? lifeLost(os) : 'no opponent'}); the original stays under the Scepter (not in hand or graveyard)`, `p ${!!p} imp ${imp} ex ${ex} tapped ${p && p.tapped} lost ${lifeLost(os)} q ${qs.map(x => x.d.kind)}`];
});
// ---- Greatest Show in the Multiverse: n/a (decision): five cards from outside the game with the same artist; the engine has no sideboard and no artist data, so the additional cost can never be paid ----
cardRun(GS, 4, (g, os) => hand(g, GS), (g, c) => { G.castCard(g, c, false); }, (g, os, m, qs, c) => [!bf(g, GS) && g.hand.includes(c) && tappedLands(g) === 0 && !qs.length, 'cannot be cast: no cards exist outside the game to exile (decision: n/a, not a sideboard stand-in), nothing is spent, no question is asked', `onbf ${bf(g, GS)} tapped ${tappedLands(g)}`]);
// ============ goldfish ============
T('goldfish: games with the six cards in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 12; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 700 + sd); done++; } } catch (e) { err = e; }
  const ok = check('12 goldfish games finish, quickly', !err && done === 12 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', ok ? 'ok (no crash/hang; no opponent zones in a goldfish, the Practice scene is the single-player check)' : 'FAIL');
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
    [AW, 3, (a, b) => { hand(a, AW); put(b, 'Serra Angel'); }, g => castHand(g, g.hand.find(i => i.card.name === AW)), null, g => g.exile.some(i => i.card.name === AW)],
    [MM, 3, (a, b) => { a.graveyard.push(inst(a, 'Lightning Bolt')); hand(a, MM); }, g => castHand(g, g.hand.find(i => i.card.name === MM)), 'target', g => g.exile.some(i => i.card.name === MM)],
    [IS, 3, (a, b) => { hand(a, 'Lightning Bolt'); hand(a, IS); }, g => { castHand(g, g.hand.find(i => i.card.name === IS)); }, 'imprint', g => g.battlefield.some(q => q.card.name === IS && q.imprinted)],
    [DA, 3, (a, b) => { put(a, DA); const an = inst(a, 'Serra Angel'); a.exile.push(an); G.grantPlay(a, an, { until: 'turn' }); }, g => { G.castCard(g, g.hand.find(i => i.card.name === 'Serra Angel'), false); }, null, g => bf(g, 'Serra Angel') && tappedLands(g) === 3],
  ];
  for (const [card, k, setup, act, kind, done] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, k); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a, b); return { gs: [a, b] }; };
      const r = await remote(build, gs => { act(gs[0]); }, q => 'auto');
      const asked = kind ? r.log.includes('0:' + kind) : true, ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]) && asked;
      check(`${card} Remote: ${kind ? `seat 0's device is asked '0:${kind}', ` : 'no question is asked (log: ' + r.log.join(' ') + '), '}both devices end identical with the card's result, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same ' + r.same);
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // Gale's Redirection: the HOLDER (seat 0) is asked '0:counter' when seat 1's spell is cast
  try {
    const build = () => { const a = G.newGame(deck, O, 63), b = G.newGame(deck, O, 64); clear(a); clear(b); G.linkMatch(a, b); lands(a, 3); lands(b, 3); a.activeTurn = false; b.activeTurn = true; hand(a, GR); a.rnd = () => 0.99; b.hand.push(inst(b, 'Serra Angel')); return { gs: [a, b] }; };
    const r = await remote(build, gs => { G.castCard(gs[1], gs[1].hand.find(i => i.card.name === 'Serra Angel'), true); }, q => 'auto');
    const ex = g => g.hand.some(i => i.card.name === 'Serra Angel' && i.freeCast);
    const ok = r.same && !r.desync && !r.hang && r.log.includes('0:counter') && ex(r.devs[0].gs[0]) && ex(r.devs[1].gs[0]);
    check(`${GR} Remote: seat 0's device is asked '0:counter', both devices end identical with the spell exiled and castable free`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same ' + r.same);
    mark(GR, 'remote', ok ? 'ok' : 'FAIL');
  } catch (e) { check(GR + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  mark(GS, 'remote', 'n/a (the cast is refused before any question; nothing reaches a device: the Duel seated check asserts no question)');
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row).length; check(`matrix: ${c} has Practice, Goldfish, Duel auto x2, Duel seated, Pod x2, Remote and no FAIL`, cells >= 8 && !Object.values(row).some(v => /FAIL/.test(v)), JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
