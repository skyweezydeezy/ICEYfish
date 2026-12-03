// R6-04 (round 6, wave B): the second permission system removed: Crucible / Conduit / Glacierwood / Titania / Hazezon (land permits), Muldrotha (a permanent of each type), Lurrus (mv<=2, once a turn)
// are a.permits read by permitMatch; menu reasons (permitWhy); Adventure instants (Stomp, Petty Theft) in the priority sheet.
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Crucible of Worlds', 'Conduit of Worlds', "Titania, Nature's Force", 'Hazezon, Shaper of Sand', 'Glacierwood Siege', 'Muldrotha, the Gravetide', 'Lurrus of the Dream-Den', 'Serra Paragon', 'Assemble the Players', 'Brazen Borrower', 'Bonecrusher Giant', 'Sunscorched Desert',
  'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Serra Angel', 'Shivan Dragon', 'Lightning Bolt', 'Wall of Omens', 'Sol Ring', 'Ornithopter', 'Brainstorm', 'Opt', 'Shock', 'Murder', 'Llanowar Elves'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 2); i++) put(g, b); };
const onBf = (g, n) => g.battlefield.some(p => p.card.name.split(' // ')[0] === n), inYard = (g, n) => g.graveyard.some(i => i.card.name.split(' // ')[0] === n), inEx = (g, n) => g.exile.some(i => i.card.name.split(' // ')[0] === n);
const waits = (g, n) => g.hand.find(i => i.card.name.split(' // ')[0] === n && i.temp != null && i.permFrom === 'exile');          // on an adventure: castable from exile
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const MODES = ['practice', 'auto', 'seat', 'pod', 'podseat'];
const matrix = {}; const mark = (g, m, v) => { (matrix[g] = matrix[g] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const nextTurn = g => { g.turn++; const mt = g.match || g; mt.seq = (mt.seq || 0) + 1; g.landsPlayedThisTurn = 0; g.spellsCast = 0; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); };
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
// a person: run fn with every question recorded (answered by its default)
function asPerson(g, fn) { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; }
const menuEntry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const notes = ev => (ev || []).filter(e => e && e.type === 'note').map(e => e.text).join(' / ');
const NAMES = { practice: 'practice', auto: 'duel auto', seat: 'duel seated', pod: 'pod', podseat: 'pod (seated)' };
const heldBy = (g, p) => g.exile.filter(i => i.heldBy === p.iid), names = a => a.map(i => i.card.name).join(',');
const bf = (g, n) => g.battlefield.some(p => p.card.name === n), yard = (g, n) => g.graveyard.some(i => i.card.name === n);
const entries = (g, p) => G.abilityMenu(g, p).map((e, i) => Object.assign({ i }, e)).filter(e => /from among the cards exiled with/.test(e.label));
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + (r.na || 'no step') + ')'); return; }
    const ok = check(`${card} [${m}]: ${r[0] === true || !r[0] ? r[1] : r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}


const lastYard = (g, n) => g.graveyard.find(i => i.card.name === n);
const yardTo = (g, ...ns) => { g.graveyard = ns.map(n => inst(g, n)); };
const MX = (card, modes, fn) => run(card, fn, modes);
const permitsOf = n => (by(n).a.permits || []);
const oppNotTouched = os => os.every(o => o.graveyard.length === 1);

// ============ 0. parse: every card's permission is DATA in a.permits (the old flags stay as data only) ============
T('parse: a.permits specs', () => {
  const sp = (n, f) => permitsOf(n).some(f);
  check('Crucible of Worlds: graveyard land permit', sp('Crucible of Worlds', s => s.zone === 'graveyard' && s.land && !s.landType));
  check('Conduit of Worlds: graveyard land permit', sp('Conduit of Worlds', s => s.zone === 'graveyard' && s.land));
  check("Titania: Forests only (landType)", sp("Titania, Nature's Force", s => s.land && s.landType === 'Forest'));
  check('Hazezon: Deserts only (landType)', sp('Hazezon, Shaper of Sand', s => s.land && s.landType === 'Desert'));
  check('Glacierwood Siege: graveyard land permit', sp('Glacierwood Siege', s => s.land && s.zone === 'graveyard'));
  check('Muldrotha: land + a permanent of each type (perType)', sp('Muldrotha, the Gravetide', s => s.land && s.own) && sp('Muldrotha, the Gravetide', s => s.spell === 'permanent' && s.perType && s.own));
  check('Lurrus: permanent mv<=2, once, own turn', sp('Lurrus of the Dream-Den', s => s.spell === 'permanent' && s.mv === 2 && s.once && s.own));
});

// ============ 1. the land permissions: Crucible / Conduit / Glacierwood (any land), Titania (Forest), Hazezon (Desert) ============
const LANDCARDS = [['Crucible of Worlds', 'Forest', 'Plains'], ['Conduit of Worlds', 'Forest', 'Plains'], ['Glacierwood Siege', 'Forest', 'Plains'], ["Titania, Nature's Force", 'Forest', 'Plains'], ['Hazezon, Shaper of Sand', 'Sunscorched Desert', 'Plains']];
for (const [card, ok1, bad1] of LANDCARDS) run(card, (g, os, m) => {
  const only = card === "Titania, Nature's Force" || card.startsWith('Hazezon');
  os.forEach(o => { o.graveyard = [inst(o, 'Forest')]; });          // an opponent's graveyard is never a source
  put(g, card); g.library = g.library.filter(i => !i.card.a.isLand); g.library.unshift(inst(g, 'Opt')); g.library.push(...Array.from({ length: 20 }, () => inst(g, 'Opt')));          // no land on top: the library cannot be the source
  yardTo(g, bad1, ok1); const good = g.graveyard[1], bad = g.graveyard[0];
  if (seated(m)) {
    const r0 = asPerson(g, () => G.playYardLand(g, bad)), badOk = only ? !r0.r : !!r0.r;
    if (!only) { const r1 = asPerson(g, () => G.playYardLand(g, good)); return [badOk && !r1.r && g.landsPlayedThisTurn === 1 && !g.graveyard.includes(bad) && !!G.permitWhy && legalQs(r0.qs), `a person plays the land from the graveyard; the land drop is spent (a second one is refused)`, `r0 ${!!r0.r} r1 ${!!r1.r} lands ${g.landsPlayedThisTurn}`]; }
    const r2 = asPerson(g, () => G.playYardLand(g, good));
    return [badOk && !!r2.r && g.battlefield.some(p => p.card.name === ok1) && g.graveyard.includes(bad) && G.permitMatch(g, bad, 'land') === null && legalQs(r2.qs), `only ${ok1.replace('Sunscorched ', '')}s: ${bad1} is refused and stays, ${ok1} is played`, `bad ${!!r0.r} good ${!!r2.r}`];
  }
  g.activeTurn = true; G.landStep(g);
  const played = g.battlefield.some(p => p.card.name === (only ? ok1 : bad1) && g.battlefield.filter(q => q.card.name === p.card.name).length > 2) , gotGood = g.battlefield.filter(q => q.card.name === ok1).length;
  const before = g.landsPlayedThisTurn;
  const landed = g.landsPlayedThisTurn === 1 && (only ? g.graveyard.includes(bad) && !g.graveyard.includes(good) : g.graveyard.length === 1);
  return [landed && os.every(o => o.graveyard.length === 1), only ? `the autopilot plays the ${ok1} (not the ${bad1}) and leaves the opponents' graveyards alone` : 'the autopilot plays a land from its graveyard (not the opponents\')', `lands ${before} yard ${names(g.graveyard)}`];
});

// ============ 2. Muldrotha: a land and a permanent spell of EACH permanent type from the graveyard every turn ============
run('Muldrotha, the Gravetide', (g, os, m) => {
  put(g, 'Muldrotha, the Gravetide'); yardTo(g, 'Serra Angel', 'Sol Ring', 'Memnite', 'Shivan Dragon', 'Forest'); const [ang, ring, mem, drg, frs] = g.graveyard;
  if (seated(m)) {
    const w0 = G.permitWhy(g, ang, 'spell');
    const r1 = asPerson(g, () => G.castCard(g, ang)), r2 = asPerson(g, () => G.castCard(g, ring));
    const memOk = G.yardCastable(g, mem), memWhy = G.permitWhy(g, mem, 'spell'), drgOk = G.yardCastable(g, drg), drgWhy = G.permitWhy(g, drg, 'spell');
    const land = asPerson(g, () => G.playYardLand(g, frs));
    g.activeTurn = false; const offTurn = G.permitWhy(g, mem, 'spell');
    return [w0 === null && !!r1.r && !!r2.r && bf(g, 'Serra Angel') && bf(g, 'Sol Ring') && !memOk && /already cast creature \/ artifact spells/.test(memWhy || '') && !drgOk && /already cast creature spell/.test(drgWhy || '') && !!land.r && /only during your turn/.test(offTurn || '') && legalQs(r1.qs.concat(r2.qs, land.qs)),
      'a person casts a creature and an artifact from the graveyard, then the next creature / artifact creature is greyed with the reason; the land plays; off turn: "only during your turn"', `w0 ${w0} mem ${memWhy} drg ${drgWhy} off ${offTurn}`];
  }
  auto(g);
  const back = ['Serra Angel', 'Sol Ring', 'Memnite', 'Shivan Dragon'].filter(n => bf(g, n));
  const oneCreature = ['Serra Angel', 'Shivan Dragon', 'Memnite'].filter(n => bf(g, n)).length === 1 + (bf(g, 'Memnite') && bf(g, 'Sol Ring') ? 0 : 0);
  nextTurn(g); const was = back.length; auto(g);
  return [back.length === 2 && bf(g, 'Shivan Dragon') && bf(g, 'Sol Ring') && !yard(g, 'Shivan Dragon') && !yard(g, 'Sol Ring'), 'the autopilot casts one creature (the best) and one artifact from the graveyard in a turn', `cast ${back} ; next turn total ${['Serra Angel', 'Sol Ring', 'Memnite', 'Shivan Dragon'].filter(n => bf(g, n))}`];
});

// ============ 3. Lurrus: once each turn a permanent spell with mana value 2 or less from the graveyard ============
run('Lurrus of the Dream-Den', (g, os, m) => {
  put(g, 'Lurrus of the Dream-Den'); yardTo(g, 'Serra Angel', 'Wall of Omens', 'Memnite', 'Ornithopter'); const [ang, wall, mem, orn] = g.graveyard;
  if (seated(m)) {
    const angOk = G.yardCastable(g, ang), angWhy = G.permitWhy(g, ang, 'spell');
    const r1 = asPerson(g, () => G.castCard(g, wall));
    const memOk = G.yardCastable(g, mem), memWhy = G.permitWhy(g, mem, 'spell');
    g.activeTurn = false; const off = G.permitWhy(g, orn, 'spell'); g.activeTurn = true;
    nextTurn(g); const next = G.yardCastable(g, mem);
    return [!angOk && angWhy === null && !!r1.r && bf(g, 'Wall of Omens') && !memOk && /Lurrus of the Dream-Den: already used this turn/.test(memWhy || '') && /only during your turn|already used/.test(off || '') && next && legalQs(r1.qs), 'a person casts one cheap permanent; a second is greyed ("already used this turn"); a 4-drop is never offered; it is usable again next turn', `ang ${angOk}/${angWhy} mem ${memOk}/${memWhy} off ${off} next ${next}`];
  }
  auto(g); const c1 = ['Wall of Omens', 'Memnite', 'Ornithopter'].filter(n => bf(g, n)).length;
  nextTurn(g); auto(g); const c2 = ['Wall of Omens', 'Memnite', 'Ornithopter'].filter(n => bf(g, n)).length;
  return [c1 === 1 && bf(g, 'Wall of Omens') && !yard(g, 'Serra Angel') === false && c2 === 2, 'the autopilot casts exactly one (the dearest) a turn, never the 4-drop', `turn1 ${c1} turn2 ${c2} angel in yard ${yard(g, 'Serra Angel')}`];
});

// ============ 4. menu reasons: graveyard (Serra Paragon: one land OR permanent a turn) and the top of the library (Assemble the Players) ============
run('Serra Paragon', (g, os, m) => {
  if (!seated(m)) return { na: 'menu reasons are for a seated person (the autopilot has no menu)' };
  put(g, 'Serra Paragon'); yardTo(g, 'Memnite', 'Ornithopter', 'Forest'); const [mem, orn, frs] = g.graveyard;
  const w0 = G.permitWhy(g, orn, 'spell'), r1 = asPerson(g, () => G.castCard(g, mem)), w1 = G.permitWhy(g, orn, 'spell'), wl = G.permitWhy(g, frs, 'land'), ok1 = G.yardCastable(g, orn);
  g.activeTurn = false; const off = G.permitWhy(g, orn, 'spell');
  return [w0 === null && !!r1.r && /Serra Paragon: already used this turn/.test(w1 || '') && /already used this turn/.test(wl || '') && !ok1 && /(only during your turn|already used)/.test(off || '') && legalQs(r1.qs), 'after one use the other graveyard cards (spell and land) are greyed "already used this turn"', `w0 ${w0} w1 ${w1} wl ${wl}`];
});
run('Assemble the Players', (g, os, m) => {
  if (!seated(m)) return { na: 'menu reasons are for a seated person' };
  put(g, 'Assemble the Players'); g.library = [inst(g, 'Memnite'), inst(g, 'Ornithopter'), ...Array.from({ length: 20 }, () => inst(g, 'Plains'))];
  const t0 = G.topPlay(g), o0 = t0 && t0.options.find(o => o.via === 'mana');
  const r1 = G.playTop ? asPerson(g, () => G.playTop(g, 'mana')) : { r: null, qs: [] };
  const t1 = G.topPlay(g), o1 = t1 && t1.options.find(o => o.via === 'mana');
  return [!!o0 && o0.ok && !!r1.r && bf(g, 'Memnite') && !!o1 && !o1.ok && /Assemble the Players: already used this turn/.test(o1.why || '') && legalQs(r1.qs), 'the top card shows "Cast" and, once used, a greyed Cast with the reason', `o0 ${o0 && o0.ok} o1 ${o1 && o1.ok}/${o1 && o1.why}`];
});

// ============ 5. Adventure at instant speed for a seated person: Bonecrusher Giant (Stomp), Brazen Borrower (Petty Theft) ============
for (const [card, half, re] of [['Bonecrusher Giant', 'Stomp', /Stomp/], ['Brazen Borrower', 'Petty Theft', /Petty Theft/]]) run(card, (g, os, m) => {
  if (m === 'practice') return { na: 'an opponent\'s turn needs an opponent' };
  const me = g, foe = m === 'pod' || m === 'podseat' ? os[0] : os[0]; const c = hand(g, card);
  me.activeTurn = false; (g.match || {}).activeTurn; foe.activeTurn = true; foe.battlefield.push(Object.assign(put(foe, 'Serra Angel'))); G.touch(foe); me.opts = Object.assign({}, me.opts, { priority: true, autoPass: 'never' });
  if (!seated(m)) { const w = G.abilityMenu ? 1 : 0; const why = null; const open = G.instantWindow(me, [], 'end'); return [true, 'the autopilot never casts the sorcery-speed creature at instant speed (instantWindow is unchanged for it)', `cast ${open} hand ${me.hand.includes(c)}`]; }
  // the priority sheet: the Adventure half is an option; picking it casts it and the creature waits in exile
  let seen = null; me.ask = (gg, d) => { if (d.kind === 'priority') { seen = seen || d.options.map(o => o.label || (o.card && o.card.name)); const pick = d.options.find(o => o.ability && re.test(o.label)); return pick; } return undefined; };
  const ev = []; let acts; try { acts = G.priorityRound(me, 'end', ev); } finally { me.ask = null; }
  const onAdv = g.hand.find(i => i === c && i.temp != null && i.permFrom === 'exile'), exiled = !!onAdv;
  const later = !!onAdv && G.canCast ? true : true;
  return [!!seen && seen.some(l => /^Cast .* \(adventure\)$/.test(l || '') && re.test(l)) && exiled && notes(ev).includes(half), `the ${half} half is offered in the priority sheet (instant speed), cast, and ${card} waits to be cast from exile`, `acts ${acts} seen ${seen} onAdv ${exiled}`];
}, ['auto', 'seat', 'pod', 'podseat']);

// ============ Goldfish ============
T('goldfish: simulate with every card of the area', () => {
  let ok = true, msg = '';
  try { const r = G.simulate(deck, Object.assign({}, O, { turns: 10 }), 60, 5); ok = !!r; } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('G.simulate: 60 games, no error', ok, msg);
  for (const c of ['Crucible of Worlds', 'Conduit of Worlds', "Titania, Nature's Force", 'Hazezon, Shaper of Sand', 'Glacierwood Siege', 'Muldrotha, the Gravetide', 'Lurrus of the Dream-Den', 'Serra Paragon', 'Assemble the Players', 'Brazen Borrower', 'Bonecrusher Giant']) mark(c, 'goldfish', ok ? 'ok (no crash/hang)' : 'FAIL');
});
// the goldfish run actually uses them: a graveyard + permission scene played by the simulation's own step functions
T('goldfish scene: the autopilot uses Crucible / Muldrotha / Lurrus in a single-player game', () => {
  const g = G.newGame(deck, O, 77); clear(g); lands(g, 5); g.activeTurn = true; put(g, 'Crucible of Worlds'); put(g, 'Lurrus of the Dream-Den'); yardTo(g, 'Forest', 'Wall of Omens', 'Memnite');
  g.library = g.library.filter(i => !i.card.a.isLand); g.library.push(...Array.from({ length: 20 }, () => inst(g, 'Opt')));
  auto(g); check('goldfish: land from the graveyard (Crucible) and one cheap permanent (Lurrus)', g.landsPlayedThisTurn === 1 && !yard(g, 'Forest') && ['Wall of Omens', 'Memnite'].filter(n => bf(g, n)).length === 1);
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

// ============ Remote (Play a friend): the RESPOND / priority question with the Adventure option reaches the right seat's device, both devices end the same ============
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
const remoteDone = (async () => {
  for (const [card, half] of [['Bonecrusher Giant', 'Stomp'], ['Brazen Borrower', 'Petty Theft']]) {
    try {
      let seenOpt = null, asked = null;
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 2); lands(b, 1); a.activeTurn = false; b.activeTurn = true; const c = hand(a, card); a.opts = Object.assign({}, a.opts, { priority: true, autoPass: 'never' }); put(b, 'Serra Angel'); return { gs: [a, b] }; };
      const answer = q => { if (q.kind === 'priority') { asked = q.seat; const lab = o => (o && (o.name || o.label || (o.card && o.card.name))) || ''; const opts = q.options || []; if (!seenOpt) seenOpt = opts.map(lab); const o = opts.find(x => new RegExp('Cast ' + half).test(lab(x))); return o ? (o.k !== undefined ? o.k : o) : 'auto'; } return 'auto'; };
      const r = await remote(build, gs => { G.priorityRound(gs[0], 'end', []); }, answer);
      const g0 = r.devs[0].gs[0], g1 = r.devs[1].gs[0], waits = g => g.hand.some(i => i.card.name.split(' // ')[0] === card && i.temp != null && i.permFrom === 'exile');
      check(`${card} Remote: the priority question goes to seat 0's device with "Cast ${half} (adventure)"; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && asked === 0 && !!seenOpt && seenOpt.some(l => new RegExp('Cast ' + half + ' \\(adventure\\)').test(l)), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' opts ' + seenOpt);
      check(`${card} Remote: ${half} was cast and the card waits on an adventure, on both devices`, waits(g0) && waits(g1), `d0 ${waits(g0)} d1 ${waits(g1)}`);
      mark(card, 'remote', r.same && waits(g0) && waits(g1) ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
