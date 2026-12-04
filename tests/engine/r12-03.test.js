// R12-03 (round 12): costs part 5. Dust Bowl ({3},{T}, sacrifice a land: destroy target nonbasic land: yours too), Trading Post (sacrifice a creature: an artifact card back), Windswept Heath (fetch: Forest or Plains),
// Spectra Ward (Aura: +2/+2, protection from each color), Obsidian Charmaw ({1} less per land your opponents control that could produce {C}), Flare of Duplication (a seated person's sheet for the copy of their OWN spell),
// Goblin Chirurgeon (the sacrifice default is another Goblin, never itself). Stretch: burn / ping at a planeswalker; noncombat damage from a deathtouch / lifelink creature.
// Modes: Practice | Goldfish (G.simulate + each card's Practice scene) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).

const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Dust Bowl', 'Trading Post', 'Windswept Heath', 'Spectra Ward', 'Obsidian Charmaw', 'Flare of Duplication', 'Goblin Chirurgeon', 'Cunning Sparkmage', 'Basilisk Collar', 'Mogg Fanatic', 'Wastes', 'Command Tower', 'Reliquary Tower', 'Sol Ring', 'Wurmcoil Engine', 'Memnite', 'Llanowar Elves', 'Serra Angel', 'Shivan Dragon', 'Lightning Bolt', 'Harmonize', 'Murder', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const putTok = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), { token: true }, []); p.token = true; p.sick = false; p.tapped = false; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; g.energy = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 2); i++) put(g, b); };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const tapAll = g => g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; });
const only = (g, spec) => { tapAll(g); for (const [name, k] of spec) g.battlefield.filter(q => q.asLand && q.card.name === name && q.tapped).slice(0, k).forEach(q => { q.tapped = false; }); };
const MODES = ['practice', 'auto', 'autob', 'seat', 'pod', 'podseat'];
const NAMES = { practice: 'practice', auto: 'duel auto (seat 1)', autob: 'duel auto (seat 2, the opponent controls it)', seat: 'duel seated', pod: 'pod', podseat: 'pod (seated)' };
const matrix = {}, mark = (c, m, v) => { (matrix[c] = matrix[c] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b);
  if (mode === 'autob') { b.activeTurn = true; a.activeTurn = false; lands(b, k); lands(a, 1); return { g: b, os: [a] }; }
  a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect' || d.kind === 'may' || d.kind === 'counter');
const seatedRun = (g, fn, answer, qs0) => { const qs = qs0 || []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return answer ? answer(d) : undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; };
const doIt = (g, m, fn, answer) => seated(m) ? seatedRun(g, fn, answer) : { r: fn(), qs: [] };
const lastQs = (qs, kind) => qs.filter(x => x.d.kind === kind);
const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const nm = ev => (ev || []).filter(e => e.type === 'note').map(e => e.text).join(' | ');
const nameSet = list => list.map(x => x.card.name).sort().join(',');
const inY = (g, n) => g.graveyard.some(i => i.card.name === n), inH = (g, n) => g.hand.some(i => i.card.name === n), onB = (g, n) => g.battlefield.some(q => q.card.name === n);
const SUBJECTS = []; const sub = n => { SUBJECTS.push(n); return n; };
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + r.na + ')'); return; }
    const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}

// ============ 1. Dust Bowl: {3}, {T}, Sacrifice a land: Destroy target nonbasic land (any nonbasic land, yours too) ============
const DB = sub('Dust Bowl');
T('Dust Bowl parses: a.landKill (sacLand, nonbasic, anyLand), lines ok / neutral(opp)', () => { const k = by(DB).a.landKill; check('Dust Bowl: a.landKill sacLand nonbasic anyLand; no line unread', !!k && k.sacLand && k.nonbasic && k.anyLand === true && by(DB).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(by(DB).a.coverage.map(r => r.status))); });
const dbEntry = (g, p) => entry(g, p, /^Destroy target nonbasic land$/);
const nonbasicsOf = x => x.battlefield.filter(q => q.asLand && !/\bBasic\b/.test(q.card.type_line || ''));
function dbScene(g, os) { const dust = put(g, DB); put(g, 'Reliquary Tower'); for (const o of os) { put(o, 'Command Tower'); put(o, 'Reliquary Tower'); } tapAll(g); only(g, [['Plains', 2], ['Island', 2], ['Swamp', 1], ['Mountain', 2], ['Forest', 2]]); dust.tapped = false; return dust; }
run(DB, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent, the destroy-land menu entry needs one (landKill: g.opp)' };
  let ok = true, det = [];
  for (const o of (m === 'pod' || m === 'podseat' ? os : [os[0]])) {
    g.battlefield = g.battlefield.filter(q => q.asLand && !q.card.a.landKill && q.card.name !== 'Reliquary Tower'); os.forEach(x => { x.battlefield = x.battlefield.filter(q => q.asLand && !['Command Tower', 'Reliquary Tower'].includes(q.card.name)); });
    const dust = dbScene(g, os), n0 = g.battlefield.filter(q => q.asLand).length, myNb0 = nonbasicsOf(g).length, ct = o.battlefield.find(q => q.card.name === 'Command Tower');
    if (seated(m)) {
      const e = dbEntry(g, dust); if (!e || !e.ok) return [false, 'the menu offers Destroy target nonbasic land', JSON.stringify(e)];
      const d = seatedRun(g, () => G.useAbility(g, dust, e.i), q => (q.kind === 'target' ? q.options.find(x => x === ct) : undefined));
      const tq = lastQs(d.qs, 'target')[0], sq = lastQs(d.qs, 'sacrifice')[0];
      const sheetOk = !!tq && tq.d.options.every(x => x.asLand && !/\bBasic\b/.test(x.card.type_line || '')) && tq.d.options.includes(ct) && os.every(x => nonbasicsOf(x).every(q => tq.d.options.includes(q))) && tq.d.options.some(x => g.battlefield.includes(x)) && !!sq && sq.d.options.every(x => x.asLand && x !== dust && x !== ct) && legalQs(d.qs);
      ok = ok && !!d.r && !o.battlefield.includes(ct) && g.battlefield.filter(q => q.asLand).length === n0 - 1 && dust.tapped && sheetOk; det.push(`o${o.pid} sheet ${tq ? tq.d.options.length : '-'} targets (every nonbasic land, yours too), sac ${sq ? sq.d.options.length : '-'}`);
      // a person's default = the autopilot's pick: their best nonbasic land goes
      const sc2 = scene(m, 140 + os.indexOf(o), 5), g2 = sc2.g; const dust2 = dbScene(g2, sc2.os), e2 = dbEntry(g2, dust2), d2 = seatedRun(g2, () => G.useAbility(g2, dust2, e2.i));
      const gone = sc2.os.filter(x => !x.battlefield.some(q => q.card.name === 'Command Tower')).length; ok = ok && !!d2.r && gone === 1 && myNb0 === nonbasicsOf(g2).length; det.push('default destroys a Command Tower');
    } else {
      const ev = []; G.useAbilities(g); const lost = !o.battlefield.includes(ct) || os.some(x => nonbasicsOf(x).length < 2);
      ok = ok && lost && g.battlefield.filter(q => q.asLand).length === n0 - 1 && dust.tapped; det.push(`autopilot o${o.pid} lost ${lost}`);
    }
  }
  return [ok, 'Destroy target nonbasic land: their Command Tower goes, a land of mine is the sacrifice, {3} paid; a person chooses the target (every nonbasic land) and the sacrifice, the default is the autopilot\'s', det.join('; ')];
});
T('Dust Bowl: a person may destroy their OWN nonbasic land; Cancel on the target sheet backs out (nothing paid)', () => {
  for (const m of ['seat', 'podseat']) {
    const sc = scene(m, 150 + MODES.indexOf(m), 5), g = sc.g, dust = dbScene(g, sc.os), own = g.battlefield.find(q => q.card.name === 'Reliquary Tower'), e = dbEntry(g, dust), t0 = g.battlefield.filter(q => q.asLand && !q.tapped).length;
    const dc = seatedRun(g, () => G.useAbility(g, dust, e.i), q => (q.kind === 'target' ? null : undefined));
    check(`Dust Bowl [${m}]: Cancel on the target sheet: no mana spent, nothing sacrificed, nothing destroyed`, g.battlefield.filter(q => q.asLand && !q.tapped).length === t0 && !dust.tapped && sc.os.every(o => nonbasicsOf(o).length === 2), `untapped ${g.battlefield.filter(q => q.asLand && !q.tapped).length}/${t0}`);
    const d = seatedRun(g, () => G.useAbility(g, dust, dbEntry(g, dust).i), q => (q.kind === 'target' ? q.options.find(x => x === own) : undefined));
    check(`Dust Bowl [${m}]: a person's pick of their own Reliquary Tower destroys it`, !g.battlefield.includes(own) && sc.os.every(o => nonbasicsOf(o).length === 2), JSON.stringify(g.battlefield.filter(q => q.asLand).length));
  }
});

// ============ 2. Trading Post: {1}, {T}, Sacrifice a creature: Return target artifact card from your graveyard to your hand ============
const TP = sub('Trading Post');
T('Trading Post parses: a.postReturn, every line ok', () => { check('Trading Post: a.postReturn; no line unread', !!by(TP).a.postReturn && by(TP).a.coverage.filter(r => /artifact card from your graveyard/.test(r.text)).every(r => r.status === 'ok'), JSON.stringify(by(TP).a.coverage.map(r => r.status))); });
function tpScene(g, os, tok) { const tp = put(g, TP), fan = put(g, 'Mogg Fanatic'), mem = tok ? putTok(g, 'Memnite') : put(g, 'Memnite'); for (const n of ['Wurmcoil Engine', 'Sol Ring', 'Lightning Bolt']) g.graveyard.push(inst(g, n)); for (const o of os) o.graveyard.push(inst(o, 'Sol Ring')); tapAll(g); only(g, [['Plains', 1]]); return { tp, fan, mem }; }
run(TP, (g, os, m) => {
  const { tp, fan, mem } = tpScene(g, os, !seated(m) && m !== 'practice'); let ok = true, det = [];
  if (seated(m) || m === 'practice') {
    const e = entry(g, tp, /^Return target artifact card/); if (!e || !e.ok) return [false, 'the menu offers the ability', JSON.stringify(e)];
    const want = g.graveyard.find(i => i.card.name === 'Sol Ring');
    const d = doIt(g, m, () => G.useAbility(g, tp, e.i), q => (q.kind === 'sacrifice' ? q.options.find(x => x === fan) : q.kind === 'target' ? q.options.find(x => x === want) : undefined));
    if (m === 'practice') ok = !!d.r && inH(g, 'Wurmcoil Engine') && [fan, mem].filter(x => g.battlefield.includes(x)).length === 1 && inY(g, 'Sol Ring') && inY(g, 'Lightning Bolt') && tp.tapped;          // no sheets (the default: the best artifact card back, the cheaper creature)
    else ok = !!d.r && inH(g, 'Sol Ring') && !g.battlefield.includes(fan) && g.battlefield.includes(mem) && inY(g, 'Wurmcoil Engine') && inY(g, 'Lightning Bolt') && tp.tapped;
    if (seated(m)) { const sh = lastQs(d.qs, 'sacrifice')[0], tg = lastQs(d.qs, 'target')[0]; ok = ok && !!sh && nameSet(sh.d.options) === 'Memnite,Mogg Fanatic' && !!tg && tg.d.options.length >= 2 && tg.d.options.every(x => x.card ? x.card.a.isArtifact : true) && !tg.d.options.some(x => x.card && x.card.name === 'Lightning Bolt') && legalQs(d.qs); det.push('sheets ' + (sh ? nameSet(sh.d.options) : '-') + ' / ' + (tg ? tg.d.options.map(x => x.card ? x.card.name : x.name || '?').join(',') : '-')); }
    // Cancel on the sacrifice sheet: nothing happens
    const sc2 = scene(m, 160 + MODES.indexOf(m), 5), s2 = tpScene(sc2.g, sc2.os); if (seated(m)) { const e2 = entry(sc2.g, s2.tp, /^Return target artifact card/), d2 = seatedRun(sc2.g, () => G.useAbility(sc2.g, s2.tp, e2.i), q => (q.kind === 'sacrifice' ? null : undefined)); ok = ok && !s2.tp.tapped && sc2.g.battlefield.includes(s2.fan) && !inH(sc2.g, 'Sol Ring') && !inH(sc2.g, 'Wurmcoil Engine'); det.push('cancel ok'); }
  } else {          // the autopilot: after combat it gives up a token for the best artifact card (mana value 3 or more)
    g.combatDone = true; G.useAbilities(g);
    ok = inH(g, 'Wurmcoil Engine') && !g.battlefield.includes(mem) && g.battlefield.includes(fan) && tp.tapped && os.every(o => inY(o, 'Sol Ring')); det.push('autopilot Wurmcoil back, token gone');
  }
  return [ok, 'sacrifice a creature, an artifact card (only artifact cards of YOUR graveyard) comes back; the autopilot returns a 3+ mana artifact for a token', det.join('; ')];
});

// ============ 3. Windswept Heath: {T}, Pay 1 life, Sacrifice: Search for a Forest or Plains card ============
const WH = sub('Windswept Heath');
T('Windswept Heath parses: a.fetchSpec (Forest, Plains; 1 life), every line ok', () => { const f = by(WH).a.fetchSpec; check('Windswept Heath: fetchSpec Forest|Plains life 1; every line ok', !!f && f.life === 1 && Array.isArray(f.types) && f.types.includes('Forest') && f.types.includes('Plains') && by(WH).a.coverage.every(r => r.status === 'ok'), JSON.stringify(f)); });
const libOf = (g, names) => { g.library = names.map(n => inst(g, n)).concat(Array.from({ length: 30 }, () => ({ iid: g.nextIid++, card: by('Swamp') }))); };
run(WH, (g, os, m) => {
  const nBasic = (x, n) => x.battlefield.filter(q => q.card.name === n).length; const fp0 = nBasic(g, 'Forest') + nBasic(g, 'Plains'); libOf(g, ['Mountain', 'Forest', 'Plains', 'Island']); const lib0 = g.library.length, h = inst(g, WH); g.hand.push(h); g.landsPlayedThisTurn = 0; let det = [];
  const d = doIt(g, m, () => G.playLandCard(g, h), q => undefined);
  const heathGone = !g.battlefield.some(q => q.card.name === WH) && inY(g, WH);
  let ok = heathGone && g.life === 39 && g.library.length === lib0 - 1;
  ok = ok && nBasic(g, 'Forest') + nBasic(g, 'Plains') === fp0 + 1;          // exactly one of the two came in
  if (seated(m)) { const mq = lastQs(d.qs, 'may')[0], sq = lastQs(d.qs, 'search')[0]; ok = ok && !!sq && sq.d.options.every(x => ['Forest', 'Plains'].includes(x.card ? x.card.name : x)) && sq.d.options.length >= 1 && legalQs(d.qs); det.push('sheets ' + d.qs.map(x => x.d.kind).join(',') + ' search ' + (sq ? sq.d.options.map(x => x.card ? x.card.name : x).join('/') : '-')); }
  // no Forest or Plains in the library: it is not cracked (the autopilot) / nothing to find
  const sc2 = scene(m, 170 + MODES.indexOf(m), 5), g2 = sc2.g; libOf(g2, ['Mountain', 'Island']); const h2 = inst(g2, WH); g2.hand.push(h2); doIt(g2, m, () => G.playLandCard(g2, h2), q => (q.kind === 'may' ? 'no' : undefined));
  ok = ok && g2.battlefield.some(q => q.card.name === WH) && g2.life === 40; det.push('no target: stays, no life paid');
  return [ok, 'it is cracked: 1 life, a Forest or Plains from the library (a person: only those two in the sheet), Heath in the graveyard; with neither in the library it stays', det.join('; ')];
});

// ============ 4. Spectra Ward: Enchant creature; +2/+2 and protection from each color ============
const SW = sub('Spectra Ward');
T('Spectra Ward parses: a.protAuraAll, every line ok', () => { check('Spectra Ward: a.protAuraAll and every line ok', by(SW).a.protAuraAll === true && by(SW).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(SW).a.coverage.map(r => r.status))); });
const attachedTo = (g, n) => { const w = g.battlefield.find(q => q.card.name === SW); return w ? g.battlefield.find(q => q.iid === w.attachedTo) : null; };
const dmgOf = (g, n) => g.battlefield.filter(q => q.card.name === n).reduce((t, q) => t + (q.dmg || 0), 0);
run(SW, (g, os, m) => {
  let ok = true, det = [];
  const ang = put(g, 'Serra Angel'), mem = put(g, 'Memnite'); os.forEach(o => put(o, 'Llanowar Elves')); const w = hand(g, SW);
  const d = doIt(g, m, () => G.castCard(g, w, false), q => (q.kind === 'target' ? q.options.find(x => x === ang) : undefined));
  const host = attachedTo(g, SW);
  ok = !!host && host === ang && G.powerOf(g, ang) === 6 && !!w; det.push(`attached to ${host ? host.card.name : '-'}, power ${G.powerOf(g, ang)}`);
  if (seated(m)) { const tq = lastQs(d.qs, 'target')[0]; ok = ok && !!tq && tq.d.options.every(x => x.card && x.card.a.isCreature) && tq.d.options.includes(ang) && tq.d.options.includes(mem) && legalQs(d.qs); det.push('sheet ' + (tq ? tq.d.options.length : '-') + ' creatures (only mine: the engine never offers an opponent\'s creature to an Aura)'); }
  if (!os.length) return Object.assign([ok, 'cast on my creature: +2/+2 (6/6 Serra Angel), attached; protection needs another player: n/a', det.join('; ')]);
  for (const o of (m === 'pod' || m === 'podseat' ? os : [os[0]])) {          // every opponent's red and black spells cannot touch it: no damage, Murder cannot target it
    o.activeTurn = true; g.activeTurn = false; lands(o, 1); const b1 = hand(o, 'Lightning Bolt'), mu = hand(o, 'Murder'); o.battlefield.filter(q => q.card.name === 'Llanowar Elves').forEach(q => { q.dmg = 0; });
    G.castCard(o, b1, false); G.castCard(o, mu, false);
    ok = ok && g.battlefield.includes(ang) && dmgOf(g, 'Serra Angel') === 0; det.push(`o${o.pid}: Bolt + Murder: Angel alive, no damage`);
    o.activeTurn = false; g.activeTurn = true;
  }
  return [ok, 'Spectra Ward on my Serra Angel: 6/6, and no opponent\'s Lightning Bolt (damage) or Murder (targeting) can touch it', det.join('; ')];
});
T('Spectra Ward: a person\'s burn sheet leaves out the protected creature; the autopilot\'s burn never hits it; damage from a colored source is prevented', () => {
  for (const m of ['auto', 'autob', 'seat', 'pod', 'podseat']) {
    const sc = scene(m, 180 + MODES.indexOf(m), 5), g = sc.g;
    for (const o of sc.os) { put(o, 'Serra Angel'); const wd = put(o, SW); put(o, 'Llanowar Elves'); if (!attachedTo(o, SW) || attachedTo(o, SW).card.name !== 'Serra Angel') check(`Spectra Ward [${m}]: setup attaches to the Angel`, false); }
    const ang = sc.os[0].battlefield.find(q => q.card.name === 'Serra Angel'), elf = sc.os[0].battlefield.find(q => q.card.name === 'Llanowar Elves'), bolt = hand(g, 'Lightning Bolt');
    const r = doIt(g, m, () => G.castCard(g, bolt, false), q => (q.kind === 'target' ? q.options.find(x => x === elf) || undefined : undefined));
    const angels = sc.os.map(o => o.battlefield.find(q => q.card.name === 'Serra Angel'));
    check(`Spectra Ward [${m}]: my Lightning Bolt cannot hurt a warded Serra Angel on any seat (no damage on them)`, angels.every(q => !q.dmg), 'dmg ' + angels.map(q => q.dmg || 0));
    if (seated(m)) { const tq = lastQs(r.qs, 'target')[0]; check(`Spectra Ward [${m}]: the Bolt sheet offers no warded creature, still offers the other creatures`, !!tq && tq.d.options.every(x => !angels.includes(x)) && tq.d.options.some(x => x.card && x.card.name === 'Llanowar Elves'), tq ? tq.d.options.map(x => x.card ? x.card.name : '?').join(',') : 'no sheet'); }
  }
});
T('Spectra Ward: a colored creature cannot block the warded attacker (and a colorless one can)', () => {
  for (const withWard of [true, false]) {
    const sc = scene('auto', 190, 5), g = sc.g, o = sc.os[0]; g.activeTurn = true; o.activeTurn = false; const att = put(g, 'Mogg Fanatic'); if (withWard) put(g, SW); put(o, 'Llanowar Elves'); o.life = 3; att.sick = false;
    if (withWard) check('Spectra Ward [auto]: the Aura is on Mogg Fanatic', attachedTo(g, SW) === att, String(attachedTo(g, SW) && attachedTo(g, SW).card.name));
    G.combat(g);
    check(`Spectra Ward [auto]: ${withWard ? 'warded 3/3 Mogg Fanatic: Llanowar Elves (green) cannot block it, 3 damage is lethal' : 'unwarded 1/1 control: Llanowar Elves is free to chump (the opponent lives)'}`, withWard ? o.life <= 0 || o.dead : o.life > 0 && !o.dead, 'life ' + o.life);
  }
});

// ============ 5. Obsidian Charmaw: costs {1} less for each land your opponents control that could produce {C}; ETB destroy a nonbasic land an opponent controls ============
const OC = sub('Obsidian Charmaw');
T('Obsidian Charmaw parses: dynReduce oppLandC, every line ok or neutral', () => { check('Obsidian Charmaw: dynReduce counts their {C} lands; no line unread', !!by(OC).a.dynReduce && /could produce/.test(by(OC).a.dynReduce.what) && by(OC).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(by(OC).a.dynReduce)); });
run(OC, (g, os, m) => {
  let ok = true, det = []; const c = hand(g, OC), printed = G.effectiveCost(g, c);
  put(g, 'Wastes'); ok = printed.generic === 3 && G.effectiveCost(g, c).generic === 3; det.push('printed {3}{R}{R}; my own Wastes do not reduce it');
  if (!os.length) return [ok, 'no opponent: costs the printed {3}{R}{R}; my own Wastes do not count', det.join('; ')];
  for (const o of os) { put(o, 'Wastes'); put(o, 'Command Tower'); }          // each opponent: one land that could produce {C} (Wastes), one that cannot (Command Tower)
  const k = os.length; ok = ok && G.effectiveCost(g, c).generic === Math.max(0, 3 - k) && G.effectiveCost(g, c).pips.length === 2; det.push(`${k} opponent(s) with Wastes: generic ${G.effectiveCost(g, c).generic}`);
  if (m === 'pod' || m === 'podseat') { put(os[1], 'Reliquary Tower'); put(os[2], 'Ancient Tomb' in {} ? 'Wastes' : 'Reliquary Tower'); ok = ok && G.effectiveCost(g, c).generic === 0; det.push('more {C} lands: costs {R}{R}'); }
  os.forEach(o => put(o, 'Reliquary Tower')); const need = Math.max(0, 3 - G.effectiveCost(g, c).generic);
  only(g, [['Mountain', 2 + G.effectiveCost(g, c).generic]]);          // exactly the reduced cost in untapped Mountains
  const ts = os.flatMap(o => nonbasicsOf(o).map(q => [o, q]));
  const want = os[os.length - 1].battlefield.find(q => q.card.name === 'Command Tower'), d = doIt(g, m, () => G.castCard(g, c, false), q => (q.kind === 'target' ? q.options.find(x => x === want) : undefined));
  ok = ok && onB(g, OC) && g.battlefield.filter(q => q.asLand && !q.tapped).length === 0; det.push('cast with exactly the reduced mana');
  if (seated(m)) { const tq = lastQs(d.qs, 'target')[0]; ok = ok && !!tq && tq.d.options.every(x => x.asLand && !/\bBasic\b/.test(x.card.type_line || '') && !g.battlefield.includes(x)) && ts.every(([o, q]) => tq.d.options.includes(q)) && !os[os.length - 1].battlefield.includes(want) && legalQs(d.qs); det.push('ETB sheet ' + (tq ? tq.d.options.length : '-') + ' nonbasic lands of opponents'); }
  else ok = ok && os.some(o => nonbasicsOf(o).length < 3); 
  return [ok, 'costs {1} less per opponent land that could produce {C} (Wastes, Reliquary Tower: not Command Tower, not my own); cast with exactly that mana; the ETB destroys an opponent\'s nonbasic land (a person chooses among every opponent\'s)', det.join('; ')];
});

// ============ 6. Flare of Duplication: a seated person's own spell: the sheet for the red creature to sacrifice (Cancel = no copy) ============
const FLARE = sub('Flare of Duplication');
T('Flare of Duplication parses: a.sacAlt (red), every line ok', () => { check('Flare of Duplication: a.sacAlt red, every line ok', !!by(FLARE).a.sacAlt && by(FLARE).a.sacAlt.color === 'R' && by(FLARE).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(FLARE).a.coverage.map(r => r.status))); });
function flareOwn(g, m, answer) { tapAll(g); const fan = put(g, 'Mogg Fanatic'), dr = put(g, 'Shivan Dragon'), tok = putTok(g, 'Mogg Fanatic'), ang = put(g, 'Serra Angel'); const fl = hand(g, FLARE), h = hand(g, 'Harmonize'), n0 = g.hand.length; const d = seated(m) ? seatedRun(g, () => G.castCard(g, h, true), answer) : { r: G.castCard(g, h, true), qs: [] }; return { fan, dr, tok, ang, fl, d, gain: g.hand.length - n0 }; }
run(FLARE, (g, os, m) => {
  const r = flareOwn(g, m); let ok = r.gain === 4 && inY(g, FLARE) && inY(g, 'Mogg Fanatic') && !g.battlefield.includes(r.fan) && g.battlefield.includes(r.dr) && g.battlefield.includes(r.tok) && g.battlefield.includes(r.ang), det = [`gain ${r.gain}`];
  if (seated(m)) { const sh = lastQs(r.d.qs, 'sacrifice')[0]; ok = ok && !!sh && nameSet(sh.d.options) === 'Mogg Fanatic,Shivan Dragon' && sh.d.def === r.fan && !!sh.d.optional && legalQs(r.d.qs); det.push('sheet ' + (sh ? nameSet(sh.d.options) : 'NONE') + ' default ' + (sh && sh.d.def && sh.d.def.card.name)); }
  return [ok, 'my own Harmonize with no mana left: the copy is paid by sacrificing a nontoken red creature (a person gets the sheet: only Mogg Fanatic and Shivan Dragon, default the autopilot\'s Fanatic; the token and the Angel are not offered)', det.join('; ')];
});
T('Flare of Duplication: own spell, a person\'s Cancel = no copy (Flare stays in hand), a pick of Shivan Dragon sacrifices it', () => {
  for (const m of ['seat', 'podseat']) {
    const sc = scene(m, 200 + MODES.indexOf(m), 5), r = flareOwn(sc.g, m, d => (d.kind === 'sacrifice' ? null : undefined));
    check(`Flare of Duplication [${m}]: own spell, Cancel: Harmonize resolves once (3 cards), Flare stays in hand, both red creatures stay`, r.gain === 2 && inH(sc.g, FLARE) && sc.g.battlefield.includes(r.fan) && sc.g.battlefield.includes(r.dr), `gain ${r.gain}`);
    const sc2 = scene(m, 210 + MODES.indexOf(m), 5), r2 = flareOwn(sc2.g, m, d => (d.kind === 'sacrifice' ? d.options.find(q => q.card.name === 'Shivan Dragon') : undefined));
    check(`Flare of Duplication [${m}]: own spell, a person's pick (Shivan Dragon) is the one sacrificed, the copy resolves`, r2.gain === 4 && inY(sc2.g, 'Shivan Dragon') && sc2.g.battlefield.includes(r2.fan), `gain ${r2.gain}`);
  }
});

// ============ 7. Goblin Chirurgeon: the sacrifice default is another Goblin, never itself ============
const CHIR = sub('Goblin Chirurgeon');
T('Goblin Chirurgeon parses: regenSacGoblin, every line ok', () => { check('Goblin Chirurgeon: a.regenSacGoblin and every line ok', by(CHIR).a.regenSacGoblin === true && by(CHIR).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(CHIR).a.coverage.map(r => r.status))); });
run(CHIR, (g, os, m) => {
  let ok = true, det = [];
  const cp = put(g, CHIR), fan = put(g, 'Mogg Fanatic'), ang = put(g, 'Serra Angel'); os.forEach(o => put(o, 'Llanowar Elves'));
  const e = entry(g, cp, /^Regenerate target creature/); if (!e || !e.ok) return [false, 'the menu offers the ability', JSON.stringify(e)];
  const d = doIt(g, m, () => G.useAbility(g, cp, e.i), q => (q.kind === 'target' ? q.options.find(x => x === ang) : undefined));          // every default except the shielded creature
  ok = !!d.r && ang.regenShield === true && g.battlefield.includes(cp) && !g.battlefield.includes(fan); det.push(`default: Mogg Fanatic goes (Chirurgeon stays ${g.battlefield.includes(cp)}), shield ${ang.regenShield}`);
  if (seated(m)) { const sh = lastQs(d.qs, 'sacrifice')[0]; ok = ok && !!sh && nameSet(sh.d.options) === 'Goblin Chirurgeon,Mogg Fanatic' && sh.d.def === fan && legalQs(d.qs); det.push('sheet default ' + (sh && sh.d.def && sh.d.def.card.name)); }
  // alone: it is the only Goblin, so it is the sacrifice
  const sc2 = scene(m, 220 + MODES.indexOf(m), 5), g2 = sc2.g, cp2 = put(g2, CHIR), ang2 = put(g2, 'Serra Angel'), e2 = entry(g2, cp2, /^Regenerate target creature/);
  const d2 = doIt(g2, m, () => G.useAbility(g2, cp2, e2.i), q => (q.kind === 'target' ? q.options.find(x => x === ang2) : undefined)); ok = ok && !g2.battlefield.includes(cp2) && ang2.regenShield === true; det.push('alone: sacrifices itself');
  return [ok, 'Sacrifice a Goblin: the default is Mogg Fanatic, not the Chirurgeon itself (a person sees both, the default marked is the Fanatic); alone, it is the only Goblin', det.join('; ')];
});

// ============ Stretch: noncombat damage from a creature source with lifelink / deathtouch (Basilisk Collar on Cunning Sparkmage: llSrc in damageOpp, hurtCreature) ============
const SPARK = sub('Cunning Sparkmage');
run(SPARK, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent to ping (the ping needs "any target" that is not you)' };
  const sp = put(g, SPARK), col = put(g, 'Basilisk Collar'); col.attachedTo = sp.iid; let ok = true, det = [];
  const e = entry(g, sp, /damage to any target/); if (!e || !e.ok) return [false, 'the menu offers the ping', JSON.stringify(e)];
  const o = os[0], life0 = g.life; g.life = 10; const ol = o.life;
  const d = doIt(g, m, () => G.useAbility(g, sp, e.i), q => (q.kind === 'target' ? q.options.find(x => !x.card) || undefined : undefined));          // a person pings the face
  ok = !!d.r && g.life === 11 && o.life === ol - 1; det.push(`face: my life ${g.life} (lifelink +1), theirs ${o.life}`);
  const sc2 = scene(m, 230 + MODES.indexOf(m), 5), g2 = sc2.g, o2 = sc2.os[0], sp2 = put(g2, SPARK), col2 = put(g2, 'Basilisk Collar'); col2.attachedTo = sp2.iid; g2.battlefield = g2.battlefield.slice(); const dr = put(o2, 'Shivan Dragon'); g2.life = 10;
  const e2 = entry(g2, sp2, /damage to any target/), d2 = doIt(g2, m, () => G.useAbility(g2, sp2, e2.i), q => (q.kind === 'target' ? q.options.find(x => x === dr) : undefined));
  ok = ok && g2.life === 11 && !o2.battlefield.includes(dr); det.push(seated(m) ? 'Shivan Dragon (a person\'s pick): deathtouch kills it, lifelink +1' : 'autopilot ping: lifelink +1 and (R13-02: Oracle: deathtouch destroys any creature it damages) it aims at the Shivan Dragon, which dies');
  return [ok, 'Cunning Sparkmage with Basilisk Collar: the ping has lifelink (I gain 1) and deathtouch when aimed at a creature (a Shivan Dragon dies; the autopilot aims it there since R13-02)', det.join('; ')];
});

// ============ goldfish ============
T('goldfish: games with every card of the file in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 8; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 500 + sd); done++; } } catch (e) { err = e; }
  check('8 goldfish games finish, quickly', !err && done === 8 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', !err && done === 8 ? 'ok (no crash/hang; the single-player scene is the Practice check)' : 'FAIL');
});
check('Dust Bowl [practice] n/a: single player has no opponent, the destroy-land menu entry needs one (landKill: g.opp)', true);
check('Cunning Sparkmage [practice] n/a: single player has no opponent to ping', true);
for (const c of SUBJECTS) T(`${c} [goldfish]`, () => {          // the goldfish path (G.simulate: single player, no opponent) with this card in a small deck, 40 copies of it among basics so it is drawn and cast/activated
  if (c === DB || c === SPARK) { mark(c, 'goldfish', 'n/a (no opponent: needs another player to target)'); check(`${c} [goldfish] n/a: no opponent in a goldfish game, the target is another player's land / any target that is not me (the matrix cell is n/a, the card is in the 8 seeded games above)`, true); return; }
  const d2 = G.buildDeck([find(c), find('Mountain'), find('Plains'), find('Forest'), find('Island'), find('Swamp'), find('Mogg Fanatic'), find('Memnite'), find('Serra Angel')].map(x => Object.assign(x, { qty: x.name === c ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
  const ok = check(`${c} [goldfish]: 4 seeded goldfish games with 6 copies of it in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); mark(c, 'goldfish', ok ? 'ok' : 'FAIL');
});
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

// ============ Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>' ============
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
  const cases = [
    // [card, setup(a, b), act(gs), done(gs), the '<seat>:<kind>' entries the log must hold]
    [DB, (a, b) => { dbScene(a, [b]); }, gs => { const d = gs[0].battlefield.find(q => q.card.name === DB); G.useAbility(gs[0], d, dbEntry(gs[0], d).i); }, gs => nonbasicsOf(gs[1]).length === 1 && gs[0].battlefield.find(q => q.card.name === DB).tapped, ['0:target', '0:sacrifice']],
    [TP, (a, b) => { tpScene(a, [b], false); }, gs => { const p = gs[0].battlefield.find(q => q.card.name === TP); G.useAbility(gs[0], p, entry(gs[0], p, /^Return target artifact card/).i); }, gs => (inH(gs[0], 'Sol Ring') || inH(gs[0], 'Wurmcoil Engine')) && gs[0].battlefield.filter(q => ['Mogg Fanatic', 'Memnite'].includes(q.card.name)).length === 1, ['0:sacrifice', '0:target']],
    [WH, (a, b) => { libOf(a, ['Mountain', 'Forest', 'Plains', 'Island']); hand(a, WH); a.landsPlayedThisTurn = 0; }, gs => { G.playLandCard(gs[0], gs[0].hand.find(i => i.card.name === WH)); }, gs => inY(gs[0], WH) && gs[0].life === 39, ['0:may', '0:search']],
    [SW, (a, b) => { put(a, 'Serra Angel'); put(a, 'Memnite'); hand(a, SW); }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === SW), false); }, gs => { const w = gs[0].battlefield.find(q => q.card.name === SW), h = w && gs[0].battlefield.find(q => q.iid === w.attachedTo); return !!h && h.card.name === 'Serra Angel'; }, ['0:target']],
    [OC, (a, b) => { hand(a, OC); put(b, 'Wastes'); put(b, 'Command Tower'); put(b, 'Reliquary Tower'); only(a, [['Mountain', 3]]); }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === OC), false); }, gs => onB(gs[0], OC) && nonbasicsOf(gs[1]).length === 1, ['0:target']],
    [FLARE, (a, b) => { tapAll(a); put(a, 'Mogg Fanatic'); put(a, 'Shivan Dragon'); hand(a, FLARE); hand(a, 'Harmonize'); }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Harmonize'), true); }, gs => inY(gs[0], FLARE) && inY(gs[0], 'Mogg Fanatic') && gs[0].hand.length === 6, ['0:sacrifice']],
    [CHIR, (a, b) => { put(a, CHIR); put(a, 'Mogg Fanatic'); put(a, 'Serra Angel'); }, gs => { const p = gs[0].battlefield.find(q => q.card.name === CHIR); G.useAbility(gs[0], p, entry(gs[0], p, /^Regenerate target creature/).i); }, gs => gs[0].battlefield.some(q => q.card.name === 'Serra Angel' && q.regenShield) && gs[0].battlefield.some(q => q.card.name === CHIR) && !onB(gs[0], 'Mogg Fanatic'), ['0:sacrifice', '0:target']],
  ];
  cases.push([SPARK, (a, b) => { const sp = put(a, SPARK), c = put(a, 'Basilisk Collar'); c.attachedTo = sp.iid; a.life = 10; }, gs => { const p = gs[0].battlefield.find(q => q.card.name === SPARK); G.useAbility(gs[0], p, entry(gs[0], p, /damage to any target/).i); }, gs => gs[0].life === 11 && gs[1].life === 39, []]);
  for (const [card, setup, act, done, wants] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a, b); return { gs: [a, b] }; };
      const r = await remote(build, gs => act(gs), q => 'auto');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && wants.every(w => r.log.includes(w));
      check(`${card} Remote: both devices identical, the result on both, no desync or hang, and the per-device log holds '${wants.join("', '")}'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
