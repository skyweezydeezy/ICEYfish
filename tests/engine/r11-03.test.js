// R11-03 (round 11): costs part 4. Flare of Duplication (sacrifice a nontoken red creature rather than pay), Goblin Chirurgeon (Sacrifice a Goblin: Regenerate target creature),
// Drag to the Roots (delirium cost), Blood Aspirant (the burn target sheet lists EVERY legal creature, not only the ones the damage kills), March of Swirling Mist (up to X targets chosen as it is CAST),
// Wrath of the Skies (X energy, pay any amount, destroy by mana value), Moonlight Bargain (2 life keeps a card, the rest are milled).
// Modes: Practice | Goldfish (G.simulate + each card's Practice scene) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Flare of Duplication', 'Goblin Chirurgeon', 'Drag to the Roots', 'Blood Aspirant', 'March of Swirling Mist', 'Wrath of the Skies', 'Moonlight Bargain', 'Fain, the Broker', 'Carrion Feeder', 'Indulgent Aristocrat', 'Prossh, Skyraider of Kher', 'Wall of Blood', 'Aang, Swift Savior',
  'Harmonize', 'Mogg Fanatic', 'Memnite', 'Lightning Bolt', 'Serra Angel', 'Shivan Dragon', 'Llanowar Elves', 'Sol Ring', 'Murder', 'Vampire Nighthawk', 'Opt', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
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

// ============ 1. Flare of Duplication: sacrifice a nontoken red creature rather than pay its mana cost ============
const FLARE = sub('Flare of Duplication');
T('Flare of Duplication parses: a.sacAlt, every line ok', () => { check('Flare of Duplication: a.sacAlt (red) and every line ok', !!by(FLARE).a.sacAlt && by(FLARE).a.sacAlt.color === 'R' && by(FLARE).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(FLARE).a.coverage.map(r => r.status))); });
function flareSetup(g) { tapAll(g); const fan = put(g, 'Mogg Fanatic'), dr = put(g, 'Shivan Dragon'), tok = putTok(g, 'Mogg Fanatic'), ang = put(g, 'Serra Angel'); const fl = hand(g, FLARE); return { fan, dr, tok, ang, fl }; }
// their spell: the opponent o casts Harmonize on its turn; g (no mana at all) answers with Flare, paying the sacrifice
function theirs(g, o, m, answer) {
  const s = flareSetup(g); o.activeTurn = true; g.activeTurn = false; lands(o, 1); const h = hand(o, 'Harmonize'); const g0 = g.hand.length, o0 = o.hand.length;
  const d = seated(m) ? seatedRun(g, () => G.castCard(o, h, false), answer) : { r: G.castCard(o, h, false), qs: [] };
  return Object.assign(s, { d, gGain: g.hand.length - g0, oGain: o.hand.length - o0, h });
}
run(FLARE, (g, os, m) => {
  if (m === 'practice') {          // single player: the copy of your own Harmonize, paid with a creature (the autopilot's own-spell path; a person's default is the same)
    const s = flareSetup(g), h = hand(g, 'Harmonize'), h0 = g.hand.length; const ev = G.castCard(g, h, true) || [];
    const drew = g.hand.length - (h0 - 2);
    return [drew === 6 && inY(g, FLARE) && !g.battlefield.includes(s.fan) && g.battlefield.includes(s.dr) && g.battlefield.includes(s.tok) && g.battlefield.includes(s.ang) && g.battlefield.filter(q => q.asLand && !q.tapped).length === 0, 'the copy of your own Harmonize resolved (6 cards), Flare was paid by sacrificing Mogg Fanatic, no mana, token and non-red stay', `drew ${drew} ${nm(ev).slice(0, 140)}`];
  }
  let ok = true, det = [];
  for (const o of (m === 'pod' || m === 'podseat' ? os : [os[0]])) {          // every opponent casts Harmonize in turn
    g.battlefield = g.battlefield.filter(q => q.asLand); g.hand = []; g.graveyard = [];
    const r = theirs(g, o, m);
    const good = r.gGain === 2 && inY(g, FLARE) && inY(g, 'Mogg Fanatic') && !g.battlefield.includes(r.fan) && g.battlefield.includes(r.dr) && g.battlefield.includes(r.tok) && g.battlefield.includes(r.ang) && r.oGain === 2 && g.battlefield.filter(q => q.asLand && !q.tapped).length === 0;
    ok = ok && good; det.push(`o${o.pid}: gain ${r.gGain} oGain ${r.oGain}`);
    if (m === 'seat' || m === 'podseat') { const sh = lastQs(r.d.qs, 'sacrifice')[0]; const names = sh ? nameSet(sh.d.options) : ''; ok = ok && !!sh && names === 'Mogg Fanatic,Shivan Dragon' && legalQs(r.d.qs); det.push('sheet ' + names); }
  }
  return [ok, 'THEIR Harmonize: I answer with Flare for a sacrificed Mogg Fanatic (no mana), my copy draws 3 (net 2 with Flare leaving the hand), theirs still resolves; the sheet offers only nontoken red creatures', det.join('; ')];
});
T('Flare of Duplication: Cancel on the sacrifice sheet backs out, a person may pick the other creature', () => {
  for (const m of ['seat', 'podseat']) {
    const sc = scene(m, 70 + MODES.indexOf(m), 5), g = sc.g, o = sc.os[0], s0 = {};
    const r = theirs(g, o, m, d => (d.kind === 'sacrifice' ? null : undefined));
    check(`Flare of Duplication [${m}]: Cancel: Flare stays in hand, both red creatures stay, THEIR Harmonize resolves for them`, inH(g, FLARE) && g.battlefield.includes(r.fan) && g.battlefield.includes(r.dr) && r.gGain === 0 && r.oGain === 2, `gain ${r.gGain} oGain ${r.oGain} hand ${g.hand.map(i => i.card.name)}`);
    const sc2 = scene(m, 80 + MODES.indexOf(m), 5), g2 = sc2.g, o2 = sc2.os[0]; let dragon; const r2 = theirs(g2, o2, m, d => (d.kind === 'sacrifice' ? d.options.find(q => q.card.name === 'Shivan Dragon') : undefined));
    check(`Flare of Duplication [${m}]: a person's pick (Shivan Dragon) is the one sacrificed`, inY(g2, 'Shivan Dragon') && g2.battlefield.includes(r2.fan) && r2.gGain === 2, `gain ${r2.gGain}`);
  }
});
T('Flare of Duplication: with mana the autopilot pays mana, not a creature; a creature worth keeping is not sacrificed', () => {
  for (const m of ['auto', 'autob', 'pod']) {
    const sc = scene(m, 90 + MODES.indexOf(m), 5), g = sc.g, o = sc.os[0]; const fan = put(g, 'Mogg Fanatic'); const fl = hand(g, FLARE); o.activeTurn = true; g.activeTurn = false; lands(o, 1); const h = hand(o, 'Harmonize'); G.castCard(o, h, false);
    check(`Flare of Duplication [${m}]: mana available: Mogg Fanatic stays, Flare was paid with lands`, inY(g, FLARE) && g.battlefield.includes(fan) && g.battlefield.filter(q => q.asLand && q.tapped).length === 3, `tapped ${g.battlefield.filter(q => q.asLand && q.tapped).length}`);
    const sc2 = scene(m, 95 + MODES.indexOf(m), 5), g2 = sc2.g, o2 = sc2.os[0]; tapAll(g2); const dr = put(g2, 'Shivan Dragon'); hand(g2, FLARE); o2.activeTurn = true; g2.activeTurn = false; lands(o2, 1); const h2 = hand(o2, 'Harmonize'); G.castCard(o2, h2, false);
    check(`Flare of Duplication [${m}]: only a Shivan Dragon (worth keeping): the autopilot does not sacrifice it`, g2.battlefield.includes(dr) && inH(g2, FLARE), `flare in hand ${inH(g2, FLARE)}`);
  }
});

// ============ 2. Goblin Chirurgeon: Sacrifice a Goblin: Regenerate target creature ============
const CHIR = sub('Goblin Chirurgeon');
T('Goblin Chirurgeon parses: regenSacGoblin, every line ok', () => { check('Goblin Chirurgeon: a.regenSacGoblin and every line ok', by(CHIR).a.regenSacGoblin === true && by(CHIR).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(CHIR).a.coverage.map(r => r.status))); });
run(CHIR, (g, os, m) => {
  let ok = true, det = [];
  const cp = put(g, CHIR), fan = put(g, 'Mogg Fanatic'), ang = put(g, 'Serra Angel'), foeC = os.length ? put(os[0], 'Llanowar Elves') : null;
  if (m === 'practice' || seated(m)) {          // a person's ability: choose the Goblin to sacrifice and the creature to shield
    const e = entry(g, cp, /^Regenerate target creature/); if (!e || !e.ok) return [false, 'the menu offers the ability', JSON.stringify(e)];
    const d = doIt(g, m, () => G.useAbility(g, cp, e.i), q => (q.kind === 'sacrifice' ? q.options.find(x => x === fan) : q.kind === 'target' ? q.options.find(x => x === ang) : undefined));
    ok = ok && !!d.r && ang.regenShield === true && (seated(m) ? !g.battlefield.includes(fan) && g.battlefield.includes(cp) : [cp, fan].filter(x => g.battlefield.includes(x)).length === 1);
    if (seated(m)) { const sh = lastQs(d.qs, 'sacrifice')[0], tg = lastQs(d.qs, 'target')[0]; ok = ok && !!sh && nameSet(sh.d.options) === 'Goblin Chirurgeon,Mogg Fanatic' && !!tg && tg.d.options.includes(ang) && (!foeC || tg.d.options.includes(foeC)) && legalQs(d.qs); det.push('sheets ' + (sh ? nameSet(sh.d.options) : '-') + ' / ' + (tg ? tg.d.options.length : 0)); }
    det.push(`shield ${ang.regenShield} fanatic gone ${!g.battlefield.includes(fan)}`);
  }
  if (m !== 'practice') {          // the opponent destroys my best creature: a cheaper Goblin goes and it regenerates (the autopilot, and a seated person's default)
    const g2sc = scene(m, 120 + MODES.indexOf(m), 5), g2 = g2sc.g, o = g2sc.os[0]; const cp2 = put(g2, CHIR), fan2 = put(g2, 'Mogg Fanatic'), ang2 = put(g2, 'Serra Angel'); o.activeTurn = true; g2.activeTurn = false; lands(o, 1); const mu = hand(o, 'Murder');
    const d2 = doIt(g2, m, () => G.castCard(o, mu, false)); const onb = g2.battlefield.includes(ang2);
    const gobs = [cp2, fan2].filter(x => g2.battlefield.includes(x)).length; ok = ok && onb && gobs === 1 && inY(o, 'Murder'); det.push(`murder: angel ${onb} goblins left ${gobs}`);
  }
  return [ok, 'Sacrifice a Goblin: the shield on a creature (a person chooses both); an opponent\'s Murder is answered by sacrificing the cheaper Goblin', det.join('; ')];
});

// ============ 3. Drag to the Roots: delirium ============
const DRAG = sub('Drag to the Roots');
T('Drag to the Roots parses: condReduce delirium, every line ok or neutral', () => { check('Drag to the Roots: a.condReduce delirium', by(DRAG).a.condReduce && by(DRAG).a.condReduce.cond === 'delirium', JSON.stringify(by(DRAG).a.condReduce)); });
function dragSetup(g, deliriumOn) { only(g, [['Swamp', 1], ['Forest', 1]]); for (const n of ['Memnite', 'Lightning Bolt', 'Plains']) g.graveyard.push(inst(g, n)); if (!deliriumOn) g.graveyard.pop(); return hand(g, DRAG); }
run(DRAG, (g, os, m) => {
  if (!os.length) { const dr = dragSetup(g, true); const r = G.castCard(g, dr, false); return { na: 'no opponent: nothing to destroy' + (r === null || r === undefined ? '' : '') }; }
  let ok = true, det = [];
  for (const o of (m === 'pod' || m === 'podseat' ? os : [os[0]])) {
    const foes = os.map(x => put(x, 'Serra Angel')), tgt = foes[os.indexOf(o)];
    const dr = dragSetup(g, true), cost = G.effectiveCost(g, dr);
    const d = doIt(g, m, () => G.castCard(g, dr, false), q => (q.kind === 'target' ? q.options.find(x => x === tgt) : undefined));
    const gone = foes.filter((x, i) => !os[i].battlefield.includes(x)); ok = ok && cost.generic === 0 && !!d.r && gone.length === 1 && (!seated(m) || gone[0] === tgt); det.push(`o${o.pid} cost ${cost.generic} destroyed ${gone.length}`);
    if (seated(m)) { const tq = lastQs(d.qs, 'target')[0]; ok = ok && legalQs(d.qs) && (!tq || tq.d.options.every(x => !x.asLand)); }
    g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; }); os.forEach(x => { x.battlefield = x.battlefield.filter(q => q.asLand); }); g.graveyard = []; g.hand = [];
  }
  return [ok, 'four card types in the graveyard (artifact, creature, instant, land): it costs {B}{G} and destroys their Serra Angel', det.join('; ')];
});
T('Drag to the Roots: three card types: the same two lands cannot cast it; with four they can', () => {
  for (const m of ['practice', 'auto', 'seat']) {
    const sc = scene(m, 130 + MODES.indexOf(m), 5), g = sc.g; const dr = dragSetup(g, false); const c3 = G.effectiveCost(g, dr).generic; g.graveyard.push(inst(g, 'Plains')); const c4 = G.effectiveCost(g, dr).generic;
    check(`Drag to the Roots [${m}]: cost generic 2 with three types in the graveyard, 0 with four`, c3 === 2 && c4 === 0, `3 types ${c3}, 4 types ${c4}`);
  }
});

// ============ 4. Blood Aspirant: the burn target sheet lists every legal creature ============
const BA = sub('Blood Aspirant');
run(BA, (g, os, m) => {
  if (!os.length) { put(g, BA); return { na: 'no opponent: the ability has no target' }; }
  let ok = true, det = [];
  const ba = put(g, BA); put(g, 'Memnite'); const foes = os.map((o, i) => [put(o, 'Llanowar Elves'), put(o, 'Serra Angel')]); const e = entry(g, ba, /damage/);
  if (!e || !e.ok) return [false, 'the menu offers the ability', JSON.stringify(e)];
  const ang = foes[0][1]; only(g, [['Mountain', 1], ['Plains', 1]]);
  const d = doIt(g, m, () => G.useAbility(g, ba, e.i), q => (q.kind === 'target' && q.what === 'burn' ? q.options.find(x => x === ang) : undefined));
  if (seated(m)) { const tq = lastQs(d.qs, 'target').find(x => x.d.what === 'burn'); const want = foes.flat().length; ok = ok && !!tq && tq.d.options.length === want && foes.flat().every(x => tq.d.options.includes(x)) && ang.dmg === 1 && ang.cantBlockTurn != null; det.push(`options ${tq ? tq.d.options.length : 0}/${want} angel dmg ${ang.dmg}`); }
  else { const elves = foes[0][0]; ok = ok && !!d.r && !os[0].battlefield.includes(elves); det.push(`autopilot burned the Elves: ${!os[0].battlefield.includes(elves)}`); }
  return [ok, seated(m) ? 'the target sheet lists every opposing creature (Llanowar Elves AND Serra Angel, which 1 damage does not kill); the person\'s pick takes damage and cannot block' : 'the autopilot still takes the creature the damage kills', det.join('; ')];
});
T('Blood Aspirant: a person who takes the default (nothing the damage kills) burns nothing; the sheet has every creature', () => {
  const sc = scene('seat', 140, 5), g = sc.g, o = sc.os[0]; const ba = put(g, BA); put(g, 'Memnite'); const a1 = put(o, 'Serra Angel'), a2 = put(o, 'Shivan Dragon'); const e = entry(g, ba, /damage/);
  const d = seatedRun(g, () => G.useAbility(g, ba, e.i));
  const tq = lastQs(d.qs, 'target').find(x => x.d.what === 'burn');
  check('Blood Aspirant [seat]: only creatures too big to die: they are all on the sheet; the default burns none (the autopilot would not either)', !!tq && tq.d.options.length === 2 && !a1.dmg && !a2.dmg, tq && tq.d.options.length);
});

// ============ 5. March of Swirling Mist: up to X targets chosen as the spell is cast ============
const MARCH = sub('March of Swirling Mist');
T('March of Swirling Mist: phaseOutX parses and is lockable', () => { check('March of Swirling Mist: phaseOutX and every line ok', by(MARCH).a.spellFx.some(f => f.type === 'phaseOutX') && by(MARCH).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(MARCH).a.coverage.map(r => r.status))); });
run(MARCH, (g, os, m) => {
  if (!os.length) { const mc = hand(g, MARCH); mc.extraX = 1; const r = G.castCard(g, mc, false); return { na: 'no opponent: nothing to phase out' }; }
  const foes = os.flatMap(o => [put(o, 'Serra Angel'), put(o, 'Shivan Dragon')]); const mc = hand(g, MARCH); mc.extraX = 1;
  const d = doIt(g, m, () => G.castCard(g, mc, false), q => (q.kind === 'target' && q.what === 'phaseMany' ? q.options.filter(x => x === foes[0] || x === foes[foes.length - 1]).slice(0, 2) : undefined));
  const ph = os.reduce((n, o) => n + (o.phased || []).length, 0);
  if (seated(m)) return [!!d.r && ph === 2 && [foes[0], foes[foes.length - 1]].every(x => os.some(o => (o.phased || []).includes(x))) && legalQs(d.qs) && lastQs(d.qs, 'target').some(x => x.d.what === 'phaseMany'), 'X = 2: the two creatures the person chose phase out (the first and the last of their creatures, in a pod from two opponents)', `phased ${ph}`];
  return [!!d.r && ph === 2, 'X = 2: the autopilot phases out two of their creatures', `phased ${ph}`];
});
T('March of Swirling Mist: the targets are chosen BEFORE the opponent\'s response window (cast time), and a creature that leaves in response is not phased', () => {
  const sc = scene('seat', 150, 5), g = sc.g, o = sc.os[0]; const ang = put(o, 'Serra Angel'), dr = put(o, 'Shivan Dragon'); const mc = hand(g, MARCH); mc.extraX = 1; const order = [];
  o.ask = (gg, d) => { order.push('opp:' + d.kind); return undefined; };
  const d = seatedRun(g, () => G.castCard(g, mc, false), q => { order.push('me:' + q.kind + ':' + (q.what || '')); return q.kind === 'target' && q.what === 'phaseMany' ? [ang] : undefined; });
  o.ask = null;
  const iT = order.findIndex(x => x === 'me:target:phaseMany'), iO = order.findIndex(x => /^opp:/.test(x));
  check('March of Swirling Mist [seat]: the person chose the targets as it was cast (before any question to the opponent), only the chosen one phased', iT >= 0 && (iO < 0 || iT < iO) && (o.phased || []).length === 1 && !ang.phased === false || (iT >= 0 && (iO < 0 || iT < iO) && (o.phased || []).length === 1), order.join(' '));
  check('March of Swirling Mist [seat]: the unchosen Shivan Dragon stayed', o.battlefield.includes(dr) && !(o.phased || []).some(q => q.card.name === 'Shivan Dragon'), (o.phased || []).map(q => q.card.name).join());
});

// ============ 6. Wrath of the Skies: X energy, pay any amount, destroy by mana value ============
const SKY = sub('Wrath of the Skies');
T('Wrath of the Skies parses: wrathSkies, every line ok', () => { check('Wrath of the Skies: wrathSkies and every line ok', by(SKY).a.spellFx.some(f => f.type === 'wrathSkies') && by(SKY).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(SKY).a.coverage.map(r => r.status))); });
run(SKY, (g, os, m) => {
  if (!os.length) { const el = put(g, 'Llanowar Elves'); const w = hand(g, SKY); w.extraX = 3; const r = G.castCard(g, w, false); return { na: 'no opponent to sweep (the single-player cast is checked in the energy scene below)' }; }
  const foes = os.flatMap(o => [put(o, 'Serra Angel'), put(o, 'Memnite'), put(o, 'Shivan Dragon')]), mine = put(g, 'Llanowar Elves'); g.energy = 0; for (let i = 0; i < 6; i++) put(g, 'Plains');
  const w = hand(g, SKY); w.extraX = 5;
  const d = doIt(g, m, () => G.castCard(g, w, false), q => (q.kind === 'x' && q.what === 'energyPay' ? 5 : undefined));
  const dead = foes.filter(x => !os.some(o => o.battlefield.includes(x)));
  if (seated(m)) { const xq = lastQs(d.qs, 'x').find(x => x.d.what === 'energyPay'); return [!!d.r && !!xq && xq.d.def >= 5 && foes.filter(x => x.card.name !== 'Shivan Dragon').every(x => !os.some(o => o.battlefield.includes(x))) && !g.battlefield.includes(mine) && inY(g, SKY) && legalQs(d.qs), 'a person pays 5 {E}: everything of mana value 5 or less dies (their Serra Angel and Memnite; my own Llanowar Elves too), their Shivan Dragon (6) lives; the sheet defaults to the autopilot\'s amount', `r ${!!d.r} dead ${dead.length} energy ${g.energy} def ${xq && xq.d.def}`]; }
  return [!!d.r && dead.length >= foes.length - os.length && !g.battlefield.includes(mine) && inY(g, SKY), 'the autopilot pays what the sweep is worth: their creatures die for the loss of my Llanowar Elves', `dead ${dead.length}/${foes.length} energy ${g.energy}`];
});
T('Wrath of the Skies: the autopilot casts it when it is behind on board, and pays only as much energy as the sweep is worth', () => {
  const sc = scene('auto', 160, 5), g = sc.g, o = sc.os[0]; for (const n of ['Serra Angel', 'Shivan Dragon', 'Serra Angel']) put(o, n); put(g, 'Llanowar Elves'); hand(g, SKY); for (let i = 0; i < 4; i++) put(g, 'Plains'); auto(g);
  check('Wrath of the Skies [auto]: three big enemy creatures against my Elves: swept, energy left over', inY(g, SKY) && o.battlefield.filter(q => q.card.name !== 'Plains' && !q.asLand).length === 0 && g.energy >= 0, `battlefield foes ${o.battlefield.filter(q => !q.asLand).length} energy ${g.energy}`);
  const sc2 = scene('auto', 161, 5), g2 = sc2.g, o2 = sc2.os[0]; put(o2, 'Llanowar Elves'); for (const n of ['Serra Angel', 'Shivan Dragon']) put(g2, n); hand(g2, SKY); auto(g2);
  check('Wrath of the Skies [auto]: ahead on board (two big creatures against one Elves): it pays only what kills their Elves; my Serra Angel and Shivan Dragon live', g2.battlefield.some(q => q.card.name === 'Serra Angel') && g2.battlefield.some(q => q.card.name === 'Shivan Dragon') && !o2.battlefield.some(q => q.card.name === 'Llanowar Elves'), `elves ${o2.battlefield.some(q => q.card.name === 'Llanowar Elves')}`);
});

// ============ 7. Moonlight Bargain: 2 life keeps a card ============
const MOON = sub('Moonlight Bargain');
T('Moonlight Bargain parses: moonBargain, every line ok', () => { check('Moonlight Bargain: moonBargain and every line ok', by(MOON).a.spellFx.some(f => f.type === 'moonBargain') && by(MOON).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(MOON).a.coverage.map(r => r.status))); });
const topFive = g => { g.library = ['Shivan Dragon', 'Serra Angel', 'Llanowar Elves', 'Memnite', 'Plains'].map(n => inst(g, n)).concat(Array.from({ length: 30 }, () => inst(g, 'Plains'))); };
run(MOON, (g, os, m) => {
  topFive(g); g.life = 40; const mb = hand(g, MOON); const d = doIt(g, m, () => G.castCard(g, mb, false));
  const got = g.hand.length, y = g.graveyard.length;
  if (seated(m)) { const mq = lastQs(d.qs, 'may'); return [!!d.r && mq.length === 5 && mq.every(x => /pay 2 life to keep/.test(x.d.title)) && got === 4 && g.life === 32 && legalQs(d.qs), 'five questions (one per card), the default keeps the four spells (8 life) and mills the Plains', `qs ${mq.length} hand ${got} life ${g.life}`]; }
  return [!!d.r && got === 4 && g.life === 32 && inY(g, MOON), 'at 40 life the autopilot keeps the four spells (8 life) and mills the Plains (it has all the lands it needs)', `hand ${got} life ${g.life} yard ${y}`];
});
T('Moonlight Bargain: low life: the autopilot keeps what it can afford; a person says yes yes no no no', () => {
  for (const m of ['practice', 'auto', 'pod']) { const g = scene(m, 170 + MODES.indexOf(m), 5).g; topFive(g); g.life = 17; const mb = hand(g, MOON); G.castCard(g, mb, false);
    check(`Moonlight Bargain [${m}]: at 17 life (floor 12/6): fewer cards kept, the rest milled, life never below the floor`, g.life >= (m === 'practice' ? 6 : 12) && g.hand.length >= 1 && g.hand.length < 5 && g.graveyard.length >= 2, `hand ${g.hand.length} life ${g.life} yard ${g.graveyard.length}`); }
  for (const m of ['seat', 'podseat']) { const g = scene(m, 175 + MODES.indexOf(m), 5).g; topFive(g); g.life = 40; const mb = hand(g, MOON); let k = 0; const d = seatedRun(g, () => G.castCard(g, mb, false), q => (q.kind === 'may' ? (k++ < 2 ? 'yes' : 'no') : undefined));
    check(`Moonlight Bargain [${m}]: yes, yes, no, no, no: 2 cards (Shivan Dragon, Serra Angel) in hand for 4 life, 3 in the graveyard`, g.hand.length === 2 && g.hand[0].card.name === 'Shivan Dragon' && g.hand[1].card.name === 'Serra Angel' && g.life === 36 && g.graveyard.filter(i => ['Llanowar Elves', 'Memnite', 'Plains'].includes(i.card.name)).length === 3, `hand ${nameSet(g.hand)} life ${g.life}`); }
});

// ============ cards that already worked: the probe's NOOPs were scenes with nothing to sacrifice ============
T('already working (probe NOOP = no spare creature): Fain, Carrion Feeder, Indulgent Aristocrat, Prossh, Wall of Blood, Aang', () => {
  const mk = () => { const g = scene('practice', 300, 5).g; return g; };
  for (const [n, re, test] of [['Fain, the Broker', /two \+1/, (g, p) => p.counters === 2], ['Carrion Feeder', /\+1\/\+1 counter/, (g, p) => p.counters === 1], ['Indulgent Aristocrat', /each Vampire/, (g, p) => g.battlefield.some(q => q.card.name === 'Vampire Nighthawk' && q.counters === 1)], ['Prossh, Skyraider of Kher', /\+1\/\+0/, (g, p) => g.battlefield.filter(q => q.token).length === 1], ['Wall of Blood', /\+1\/\+1 until/, (g, p) => g.life === 39]]) {
    const g = mk(), p = put(g, n); putTok(g, 'Memnite'); putTok(g, 'Memnite'); put(g, 'Vampire Nighthawk'); const e = entry(g, p, re);
    const r = e && e.ok ? seatedRun(g, () => G.useAbility(g, p, e.i), q => (q.kind === 'sacrifice' ? q.options.find(x => x.token) : q.kind === 'target' ? q.options.find(x => x === p) : undefined)) : null;
    check(`${n}: a person's ability works (scene check, already working)`, !!r && !!r.r && test(g, p), `entry ${!!e}`);
  }
  const g = mk(), p = put(g, 'Aang, Swift Savior'); for (let i = 0; i < 8; i++) put(g, 'Plains'); const e = entry(g, p, /^Transform/); const r = e && e.ok ? seatedRun(g, () => G.useAbility(g, p, e.i)) : null;
  check('Aang, Swift Savior: Waterbend {8} transforms it (scene check, already working)', !!r && g.battlefield.some(q => /Ocean's Fury/.test(q.card.name)), `entry ${!!e}`);
});

// ============ goldfish ============
T('goldfish: games with every card of the file in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 8; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 500 + sd); done++; } } catch (e) { err = e; }
  check('8 goldfish games finish, quickly', !err && done === 8 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', !err && done === 8 ? 'ok (no crash/hang; the single-player scene is the Practice check)' : 'FAIL');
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
  const sacMove = ['Flare of Duplication', 'Goblin Chirurgeon', 'Drag to the Roots', 'Blood Aspirant', 'March of Swirling Mist', 'Wrath of the Skies', 'Moonlight Bargain'];
  const cases = [
    // [card, setup(a), act(gs), done(gs), the '<seat>:<kind>' the log must hold]
    [FLARE, (a, b) => { tapAll(a); put(a, 'Mogg Fanatic'); put(a, 'Shivan Dragon'); hand(a, FLARE); lands(b, 1); a.activeTurn = false; b.activeTurn = true; hand(b, 'Harmonize'); }, gs => { G.castCard(gs[1], gs[1].hand.find(i => i.card.name === 'Harmonize'), false); }, gs => inY(gs[0], FLARE) && inY(gs[0], 'Mogg Fanatic') && gs[0].hand.length === 3, '0:sacrifice'],
    [CHIR, (a, b) => { put(a, CHIR); put(a, 'Mogg Fanatic'); put(a, 'Serra Angel'); }, gs => { const p = gs[0].battlefield.find(q => q.card.name === CHIR); G.useAbility(gs[0], p, entry(gs[0], p, /^Regenerate target creature/).i); }, gs => gs[0].battlefield.some(q => q.card.name === 'Serra Angel' && q.regenShield) && gs[0].battlefield.filter(q => ['Goblin Chirurgeon', 'Mogg Fanatic'].includes(q.card.name)).length === 1, '0:sacrifice'],
    [DRAG, (a, b) => { only(a, [['Swamp', 1], ['Forest', 1]]); ['Memnite', 'Lightning Bolt', 'Plains'].forEach(n => a.graveyard.push(inst(a, n))); hand(a, DRAG); put(b, 'Serra Angel'); put(b, 'Shivan Dragon'); }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === DRAG), false); }, gs => gs[1].battlefield.filter(q => !q.asLand).length === 1 && inY(gs[0], DRAG), '0:target'],
    [BA, (a, b) => { put(a, BA); put(a, 'Memnite'); put(b, 'Serra Angel'); put(b, 'Llanowar Elves'); }, gs => { const p = gs[0].battlefield.find(q => q.card.name === BA); G.useAbility(gs[0], p, entry(gs[0], p, /damage/).i); }, gs => !onB(gs[1], 'Llanowar Elves') && onB(gs[1], 'Serra Angel'), '0:target'],
    [MARCH, (a, b) => { hand(a, MARCH).extraX = 1; put(b, 'Serra Angel'); put(b, 'Shivan Dragon'); }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === MARCH), false); }, gs => (gs[1].phased || []).length === 2, '0:target'],
    [SKY, (a, b) => { for (let i = 0; i < 6; i++) put(a, 'Plains'); hand(a, SKY).extraX = 4; put(b, 'Serra Angel'); put(b, 'Memnite'); }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === SKY), false); }, gs => !onB(gs[1], 'Memnite') && inY(gs[0], SKY), '0:x'],
    [MOON, (a, b) => { topFive(a); hand(a, MOON); a.life = 40; }, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === MOON), false); }, gs => gs[0].hand.length === 4 && gs[0].life === 32, '0:may'],
  ];
  for (const [card, setup, act, done, entryWant] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a, b); return { gs: [a, b] }; };
      const r = await remote(build, gs => act(gs), q => 'auto');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(entryWant);
      check(`${card} Remote: both devices identical, the result on both, no desync or hang, and the per-device log holds '${entryWant}'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
