// R8-04 (round 8): the one-permission-system move, part 4. The yardCastTurn families Past in Flames, Yawgmoth's Will, Emet-Selch, Lier, Gisa and Geralf / Rivaz / Kess, Noctis, Squee, Quilled Greatwurm,
// The Indomitable, Kethis and Mission Briefing are now a.permits specs (static) or permitGrants (a spell or ability gives a temporary one), read by permitMatch / permitMark / yardCastable.
// Modes: Practice | Goldfish (G.simulate) | Duel auto seat 1 | Duel auto seat 2 (the opponent controls it) | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Past in Flames', "Yawgmoth's Will", 'Emet-Selch of the Third Seat', 'Lier, Disciple of the Drowned', 'Gisa and Geralf', 'Rivaz of the Claw', 'Kess, Dissident Mage', 'Noctis, Prince of Lucis', 'Squee, the Immortal', 'Quilled Greatwurm', 'The Indomitable', 'Kethis, the Hidden Hand', 'Mission Briefing', "Smuggler's Copter", 'Karakas',
  'Rotting Regisaur', 'Shivan Dragon', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Serra Angel', 'Lightning Bolt', 'Wall of Omens', 'Sol Ring', 'Opt', 'Shock', 'Murder'];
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
const nextTurn = g => { g.turn++; const mt = g.match || g; mt.seq = (mt.seq || 0) + 1; g.landsPlayedThisTurn = 0; g.spellsCast = 0; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); };
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
function asPerson(g, fn) { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; }
const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const names = a => a.map(i => i.card.name).join(',');
const bf = (g, n) => g.battlefield.some(p => p.card.name.split(' // ')[0] === n), inEx = (g, n) => g.exile.some(i => i.card.name.split(' // ')[0] === n), yard = (g, n) => g.graveyard.some(i => i.card.name === n);
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + (r.na || 'no step') + ')'); return; }
    const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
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
const permit = (g, c) => G.permitMatch(g, c, 'spell', 'graveyard');
const mv = n => G.permitWhy ? n : n;
const fxOf = (card, type) => by(card).a.spellFx.filter(f => f.type === type);
const tapped = (g, n, k) => { for (let i = 0; i < k; i++) put(g, n).tapped = true; };

// ============ 1. Past in Flames: each instant and sorcery in your graveyard has flashback this turn (a temporary permit that exiles; not the creature card; gone next turn) ============
run('Past in Flames', (g, os, m) => {
  const bolt = inst(g, 'Lightning Bolt'), ang = inst(g, 'Serra Angel'); g.graveyard.push(bolt, ang); const before = !!permit(g, bolt);
  G.applyEffects(g, fxOf('Past in Flames', 'pastInFlames'), null, [], null); const e = permit(g, bolt);
  if (before || !e || !e.spec.exile || permit(g, ang)) return [false, 'only instants / sorceries get the permit (exile after), none before the spell', `before ${before} e ${!!e} ang ${!!permit(g, ang)}`];
  const p = castYard(g, m, bolt);
  const bolt2 = inst(g, 'Lightning Bolt'); g.graveyard.push(bolt2); nextTurn(g); const gone = !permit(g, bolt2);
  return [p.offered && inEx(g, 'Lightning Bolt') && !g.graveyard.includes(bolt) && gone && legalQs(p.qs), 'Bolt is cast from the graveyard and exiled; the creature card gets nothing; the permit is gone next turn', `ex ${inEx(g, 'Lightning Bolt')} gone ${gone} offered ${p.offered}`];
});
// ============ 2. Yawgmoth's Will: play a land and cast spells from the graveyard this turn, exiled instead of the graveyard ============
run("Yawgmoth's Will", (g, os, m) => {
  const wall = inst(g, 'Wall of Omens'), pl = inst(g, 'Plains'); g.graveyard.push(wall, pl); const l0 = g.landsPlayedThisTurn;
  G.applyEffects(g, fxOf("Yawgmoth's Will", 'yawgWill'), null, [], null); const e = permit(g, wall);
  if (!e || !e.spec.exile || g.landsPlayedThisTurn !== l0 + 1 || yard(g, 'Plains')) return [false, 'the land is played from the graveyard and the spell card is permitted (exile)', `e ${!!e} lands ${l0}->${g.landsPlayedThisTurn}`];
  const p = castYard(g, m, wall);
  return [p.offered && bf(g, 'Wall of Omens') && legalQs(p.qs), 'Wall of Omens is cast from the graveyard', `bf ${g.battlefield.map(q => q.card.name).slice(-3)}`];
});
// ============ 3. Emet-Selch: whenever an opponent loses life, one instant / sorcery from your graveyard this turn (once a turn, exiled after) ============
run('Emet-Selch of the Third Seat', (g, os, m) => {
  put(g, 'Emet-Selch of the Third Seat'); const bolt = inst(g, 'Lightning Bolt'), shock = inst(g, 'Shock'); g.graveyard.push(bolt, shock); const before = !!permit(g, bolt) || !!permit(g, shock);
  G.damageOpp(g, 1, []); const got = g.graveyard.filter(i => permit(g, i)); G.damageOpp(g, 1, []); const got2 = g.graveyard.filter(i => permit(g, i));
  if (before || got.length !== 1 || got2.length !== 1 || !permit(g, got[0]).spec.exile) return [false, 'no permit before; one card after the life loss (exile); a second loss the same turn gives no second', `before ${before} ${got.length} ${got2.length}`];
  const c = got[0], p = castYard(g, m, c);
  return [p.offered && inEx(g, c.card.name) && legalQs(p.qs), 'the chosen instant is cast from the graveyard and exiled', `ex ${names(g.exile)}`];
});
// ============ 4. Lier, Disciple of the Drowned: instants and sorceries in your graveyard have flashback (cast, exiled; creatures get nothing) ============
run('Lier, Disciple of the Drowned', (g, os, m) => {
  put(g, 'Lier, Disciple of the Drowned'); const bolt = inst(g, 'Lightning Bolt'), ang = inst(g, 'Serra Angel'); g.graveyard.push(bolt, ang);
  const e = permit(g, bolt); if (!e || !e.spec.exile || permit(g, ang)) return [false, 'the instant has the permit (exile), the creature not', `${!!e} ${!!permit(g, ang)}`];
  const p = castYard(g, m, bolt);
  return [p.offered && inEx(g, 'Lightning Bolt') && yard(g, 'Serra Angel') && legalQs(p.qs), 'Bolt is cast from the graveyard and exiled, the Angel stays', `ex ${names(g.exile)}`];
});
// ============ 5. Gisa and Geralf / Rivaz of the Claw / Kess: one card of its type a turn from the graveyard (Kess: exiled after) ============
run('Gisa and Geralf', (g, os, m) => {
  put(g, 'Gisa and Geralf'); const z = inst(g, 'Rotting Regisaur'), z2 = inst(g, 'Rotting Regisaur'), ang = inst(g, 'Serra Angel'); g.graveyard.push(z, z2, ang);
  if (!permit(g, z) || permit(g, ang)) return [false, 'a Zombie creature card has the permit, the Angel not', ''];
  const p = castYard(g, m, z); const second = g.graveyard.filter(i => i.card.name === 'Rotting Regisaur').length === 1 ? G.permitWhy(g, g.graveyard.find(i => i.card.name === 'Rotting Regisaur'), 'spell') : 'x';
  return [p.offered && g.battlefield.filter(q => q.card.name === 'Rotting Regisaur').length === 1 && /already used/.test(second || '') && legalQs(p.qs), 'one Zombie is cast, the second is refused "already used this turn"', `bf ${g.battlefield.filter(q => q.card.name === 'Rotting Regisaur').length} second ${second}`];
});
run('Rivaz of the Claw', (g, os, m) => {
  put(g, 'Rivaz of the Claw'); const d = inst(g, 'Shivan Dragon'), ang = inst(g, 'Serra Angel'), z = inst(g, 'Rotting Regisaur'); g.graveyard.push(d, ang, z);
  if (!permit(g, d) || permit(g, ang) || permit(g, z)) return [false, 'only the Dragon creature card has the permit', ''];
  const p = castYard(g, m, d); return [p.offered && bf(g, 'Shivan Dragon') && yard(g, 'Serra Angel') && legalQs(p.qs), 'the Dragon is cast from the graveyard', `bf ${names(g.battlefield.filter(q => !q.asLand).map(q => q.inst || q))}`];
});
run('Kess, Dissident Mage', (g, os, m) => {
  put(g, 'Kess, Dissident Mage'); const b = inst(g, 'Lightning Bolt'), ang = inst(g, 'Serra Angel'); g.graveyard.push(b, ang);
  const e = permit(g, b); if (!e || !e.spec.exile || permit(g, ang)) return [false, 'the instant has the permit with exile, the creature not', ''];
  const p = castYard(g, m, b); return [p.offered && inEx(g, 'Lightning Bolt') && legalQs(p.qs), 'Bolt is cast from the graveyard and exiled', `ex ${names(g.exile)}`];
});
// ============ 6. Noctis, Prince of Lucis: artifact spells from the graveyard for 3 life (finality counter); not with 3 life or less ============
run('Noctis, Prince of Lucis', (g, os, m) => {
  put(g, 'Noctis, Prince of Lucis'); g.life = 30; const sr = inst(g, 'Sol Ring'), ang = inst(g, 'Serra Angel'); g.graveyard.push(sr, ang);
  if (!permit(g, sr) || permit(g, ang)) return [false, 'the artifact has the permit, the creature not', ''];
  const p = castYard(g, m, sr), perm = g.battlefield.find(q => q.card.name === 'Sol Ring');
  const sr2 = inst(g, 'Sol Ring'); g.graveyard.push(sr2); g.life = 3; const low = !permit(g, sr2), why = G.permitWhy(g, sr2, 'spell');
  return [p.offered && !!perm && g.life === 3 && low && /life/.test(why || '') && legalQs(p.qs), 'Sol Ring is cast for 3 life; with 3 life the next one is refused with the reason', `perm ${!!perm} life ${g.life} low ${low} why ${why}`];
});
// ============ 7. Squee, the Immortal: cast from the graveyard or from exile ============
run('Squee, the Immortal', (g, os, m) => {
  const s = inst(g, 'Squee, the Immortal'); g.graveyard.push(s); if (!permit(g, s)) return [false, 'Squee has its own permit in the graveyard', ''];
  const p = castYard(g, m, s); return [p.offered && bf(g, 'Squee, the Immortal') && legalQs(p.qs), 'Squee is cast from the graveyard', `bf ${bf(g, 'Squee, the Immortal')}`];
});
run('Squee, the Immortal', (g, os, m) => {
  if (seated(m)) return { na: 'a person has no menu entry for a card in exile (the autopilot puts it back into the graveyard at its cast phase): see REMAINING WORK' };
  const s = inst(g, 'Squee, the Immortal'); g.exile.push(s); auto(g); return [bf(g, 'Squee, the Immortal'), 'Squee in exile is cast (the autopilot)', ''];
}, ['practice', 'auto', 'autob', 'pod']);
// ============ 8. Quilled Greatwurm: from the graveyard by removing six counters from among creatures you control ============
run('Quilled Greatwurm', (g, os, m) => {
  const a = put(g, 'Serra Angel'), q = inst(g, 'Quilled Greatwurm'); g.graveyard.push(q); a.counters = 5; const few = !permit(g, q) && /counters/.test(G.permitWhy(g, q, 'spell') || '');
  a.counters = 6; if (!few || !permit(g, q)) return [false, 'five counters: refused with the reason; six: permitted', `few ${few}`];
  const p = castYard(g, m, q);
  return [p.offered && bf(g, 'Quilled Greatwurm') && (a.counters || 0) === 0 && legalQs(p.qs), 'Quilled Greatwurm is cast and the six counters come off', `counters ${a.counters}`];
});
// ============ 9. The Indomitable: from the graveyard while you control three or more tapped Pirates and/or Vehicles ============
run('The Indomitable', (g, os, m) => {
  const v = inst(g, 'The Indomitable'); g.graveyard.push(v); tapped(g, "Smuggler's Copter", 2); G.touch(g); const few = !permit(g, v) && /tapped/.test(G.permitWhy(g, v, 'spell') || '');
  tapped(g, "Smuggler's Copter", 1); G.touch(g); if (!few || !permit(g, v)) return [false, 'two tapped Vehicles: refused with the reason; three: permitted', `few ${few}`];
  const p = castYard(g, m, v); return [p.offered && bf(g, 'The Indomitable') && legalQs(p.qs), 'The Indomitable is cast from the graveyard', `bf ${bf(g, 'The Indomitable')}`];
});
// ============ 10. Kethis, the Hidden Hand: exile two legendary cards: every legendary card left in the graveyard may be played this turn (spells and lands) ============
run('Kethis, the Hidden Hand', (g, os, m) => {
  const k = put(g, 'Kethis, the Hidden Hand'); const leg = ['Lier, Disciple of the Drowned', 'Emet-Selch of the Third Seat', 'Gisa and Geralf'].map(n => inst(g, n)), kar = inst(g, 'Karakas'), bolt = inst(g, 'Lightning Bolt'); g.graveyard.push(...leg, kar, bolt);
  const before = [...leg, kar].some(i => G.permitMatch(g, i, i.card.a.isLand ? 'land' : 'spell', 'graveyard'));
  let qs = []; if (seated(m)) { const e = entry(g, k, /exile two legendary/i); if (!e || !e.ok) return [false, 'the menu entry is usable', e && e.why]; qs = asPerson(g, () => G.useAbility(g, k, e.i)).qs; } else G.useAbilities(g);
  const left = g.graveyard.filter(i => i.card.a.isLegendary), ok = left.length === 2 && left.every(i => G.permitMatch(g, i, i.card.a.isLand ? 'land' : 'spell', 'graveyard')) && !permit(g, bolt);
  if (before || !ok) return [false, 'two legendary cards are exiled, the two left (a land too) may be played, the Bolt not', `before ${before} left ${names(left)}`];
  for (const c of left.slice()) { if (c.card.a.isLand) { if (seated(m)) G.playYardLand(g, c); } else if (seated(m)) { const r = asPerson(g, () => G.castCard(g, c)); qs = qs.concat(r.qs); } }
  if (!seated(m)) auto(g);
  return [g.graveyard.filter(i => i.card.a.isLegendary).length === 0 && legalQs(qs), 'the remaining legendary cards are played / cast from the graveyard', `left ${names(g.graveyard.filter(i => i.card.a.isLegendary))}`];
});
// ============ 11. Mission Briefing: surveil 2, then choose an instant or sorcery in your graveyard: you may cast it this turn (exiled after); an artifact is not allowed ============
run('Mission Briefing', (g, os, m) => {
  const b = inst(g, 'Lightning Bolt'), sr = inst(g, 'Sol Ring'); g.graveyard.push(sr, b);
  const r = asPerson(g, () => G.applyEffects(g, fxOf('Mission Briefing', 'bilboCast'), null, [], null)); const e = permit(g, b);
  if (!e || !e.spec.exile || permit(g, sr)) return [false, 'only the instant is permitted (exile after)', `e ${!!e} sr ${!!permit(g, sr)}`];
  const p = castYard(g, m, b); return [p.offered && inEx(g, 'Lightning Bolt') && legalQs(r.qs.concat(p.qs)), 'the chosen instant is cast and exiled', `ex ${names(g.exile)}`];
});

// ============ Goldfish ============
const ALL = ['Past in Flames', "Yawgmoth's Will", 'Emet-Selch of the Third Seat', 'Lier, Disciple of the Drowned', 'Gisa and Geralf', 'Rivaz of the Claw', 'Kess, Dissident Mage', 'Noctis, Prince of Lucis', 'Squee, the Immortal', 'Quilled Greatwurm', 'The Indomitable', 'Kethis, the Hidden Hand', 'Mission Briefing'];
T('goldfish: simulate with every card of the area', () => {
  let ok = true, msg = '';
  try { const r = G.simulate(deck, Object.assign({}, O, { turns: 10 }), 60, 5); ok = !!r; } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('G.simulate: 60 games, no error', ok, msg);
  for (const c of ALL) mark(c, 'goldfish', ok ? 'ok (no crash/hang)' : 'FAIL');
});
T('goldfish scene: Lier + Bolt, Squee in a single-player game', () => {
  const g = G.newGame(deck, O, 77); clear(g); lands(g, 5); g.activeTurn = true; put(g, 'Lier, Disciple of the Drowned'); g.graveyard.push(inst(g, 'Lightning Bolt'), inst(g, 'Squee, the Immortal')); auto(g);
  check('goldfish: Bolt is cast from the graveyard (exiled) and Squee too', inEx(g, 'Lightning Bolt') && bf(g, 'Squee, the Immortal'), names(g.exile) + ' ' + names(g.battlefield.map(q => q.inst || q).filter(Boolean)));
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

// ============ Remote (Play a friend): the decide() sheets of the seated seat reach its device; both devices end the same ============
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
const castFirst = (g, n) => { const c = g.graveyard.find(i => i.card.name === n); G.castCard(g, c); };
const remoteDone = (async () => {
  const cases = [
    ['Past in Flames', g => { g.graveyard.push(inst(g, 'Lightning Bolt')); }, g => { G.applyEffects(g, fxOf('Past in Flames', 'pastInFlames'), null, [], null); castFirst(g, 'Lightning Bolt'); }, null, g => inEx(g, 'Lightning Bolt')],
    ["Yawgmoth's Will", g => { g.graveyard.push(inst(g, 'Wall of Omens')); }, g => { G.applyEffects(g, fxOf("Yawgmoth's Will", 'yawgWill'), null, [], null); castFirst(g, 'Wall of Omens'); }, null, g => bf(g, 'Wall of Omens')],
    ['Emet-Selch of the Third Seat', g => { put(g, 'Emet-Selch of the Third Seat'); g.graveyard.push(inst(g, 'Lightning Bolt')); }, g => { G.damageOpp(g, 1, []); castFirst(g, 'Lightning Bolt'); }, null, g => inEx(g, 'Lightning Bolt')],
    ['Lier, Disciple of the Drowned', g => { put(g, 'Lier, Disciple of the Drowned'); g.graveyard.push(inst(g, 'Lightning Bolt')); }, g => castFirst(g, 'Lightning Bolt'), null, g => inEx(g, 'Lightning Bolt')],
    ['Gisa and Geralf', g => { put(g, 'Gisa and Geralf'); g.graveyard.push(inst(g, 'Rotting Regisaur')); }, g => castFirst(g, 'Rotting Regisaur'), null, g => bf(g, 'Rotting Regisaur')],
    ['Rivaz of the Claw', g => { put(g, 'Rivaz of the Claw'); g.graveyard.push(inst(g, 'Shivan Dragon')); }, g => castFirst(g, 'Shivan Dragon'), null, g => bf(g, 'Shivan Dragon')],
    ['Kess, Dissident Mage', g => { put(g, 'Kess, Dissident Mage'); g.graveyard.push(inst(g, 'Lightning Bolt')); }, g => castFirst(g, 'Lightning Bolt'), null, g => inEx(g, 'Lightning Bolt')],
    ['Noctis, Prince of Lucis', g => { put(g, 'Noctis, Prince of Lucis'); g.life = 30; g.graveyard.push(inst(g, 'Sol Ring')); }, g => castFirst(g, 'Sol Ring'), null, g => bf(g, 'Sol Ring') && g.life === 27],
    ['Squee, the Immortal', g => { g.graveyard.push(inst(g, 'Squee, the Immortal')); }, g => castFirst(g, 'Squee, the Immortal'), null, g => bf(g, 'Squee, the Immortal')],
    ['Quilled Greatwurm', g => { put(g, 'Serra Angel').counters = 6; g.graveyard.push(inst(g, 'Quilled Greatwurm')); }, g => castFirst(g, 'Quilled Greatwurm'), null, g => bf(g, 'Quilled Greatwurm')],
    ['The Indomitable', g => { tapped(g, "Smuggler's Copter", 3); g.graveyard.push(inst(g, 'The Indomitable')); }, g => castFirst(g, 'The Indomitable'), null, g => bf(g, 'The Indomitable')],
    ['Kethis, the Hidden Hand', g => { put(g, 'Kethis, the Hidden Hand'); ['Lier, Disciple of the Drowned', 'Emet-Selch of the Third Seat', 'Gisa and Geralf'].forEach(n => g.graveyard.push(inst(g, n))); }, (g, h) => { const e = entry(g, h, /exile two legendary/i); G.useAbility(g, h, e.i); const c = g.graveyard.find(i => i.card.a.isLegendary); G.castCard(g, c); }, 'Kethis, the Hidden Hand', g => g.graveyard.filter(i => i.card.a.isLegendary).length === 0 && g.exile.length === 2],
    ['Mission Briefing', g => { g.graveyard.push(inst(g, 'Lightning Bolt')); }, g => { G.applyEffects(g, fxOf('Mission Briefing', 'bilboCast'), null, [], null); castFirst(g, 'Lightning Bolt'); }, null, g => inEx(g, 'Lightning Bolt')],
  ];
  for (const [card, setup, act, holderName, done] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a); return { gs: [a, b] }; };
      const r = await remote(build, gs => { const g = gs[0], h = holderName ? g.battlefield.find(p => p.card.name === holderName) : null; act(g, h); }, q => 'auto');
      check(`${card} Remote: both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' d0 ' + done(r.devs[0].gs[0]) + ' d1 ' + done(r.devs[1].gs[0]));
      mark(card, 'remote', r.same && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]) ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
