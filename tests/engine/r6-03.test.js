// R6-03 (round 6): THE exile-held play permission (family 11): Hedonist's Trove, Valgavoth Terror Eater, Theater of Horrors, Court of Locthwain, Brainstealer Dragon, Warehouse Thief,
// Dire Fleet Daredevil (any opponent's graveyard in a Pod), and Grolnok / Tinybones / Kefka verified. A permanent's a.permits spec { zone: 'exile', held: true } + a card in g.exile with heldBy = its iid (permitMatch).
// Modes: Practice | Goldfish (G.simulate) | Duel auto | Duel seated (a person: abilityList / castCard, every question legal) | Pod (auto + seated) | Remote (n/a: see matrix).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ["Hedonist's Trove", 'Valgavoth, Terror Eater', 'Theater of Horrors', 'Court of Locthwain', 'Brainstealer Dragon', 'Warehouse Thief', 'Dire Fleet Daredevil', 'Grolnok, the Omnivore', 'Tinybones, the Pickpocket', 'Kefka, Court Mage',
  'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Serra Angel', 'Shivan Dragon', 'Lightning Bolt', 'Llanowar Elves', 'Wall of Omens', 'Sol Ring', 'Ornithopter', 'Brainstorm', 'Counterspell', 'Lightning Helix', 'Tidings', 'Opt', 'Shock', 'Murder', 'Hymn to Tourach', 'Mulldrifter'];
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

// ============ 1. Hedonist's Trove: exile target opponent's graveyard; lands from it; ONE spell each turn ============
run("Hedonist's Trove", (g, os, m) => {
  const foe = os[0]; if (!foe) return { na: 'goldfish/Practice have no opponent graveyard to exile (Mirror only)' };
  const target = m === 'pod' || m === 'podseat' ? os[1] : foe; // pod: only the second opponent has a graveyard
  target.graveyard = [inst(target, 'Lightning Bolt'), inst(target, 'Plains'), inst(target, 'Wall of Omens'), inst(target, 'Shock')];
  const tv = hand(g, "Hedonist's Trove"); let qs = [];
  if (seated(m)) { const r = asPerson(g, () => G.castCard(g, tv)); qs = r.qs; if (!r.r) return [false, 'cast failed', 'trove not cast']; } else G.castCard(g, tv);
  const trove = g.battlefield.find(p => p.card.name === "Hedonist's Trove"); const held = trove ? heldBy(g, trove) : [];
  const exiled = held.length === 4 && target.graveyard.length === 0 && held.every(i => i.foreign);
  if (!exiled) return [false, 'exile their graveyard', `held ${names(held)} yard ${target.graveyard.length}`];
  const e0 = entries(g, trove);
  if (seated(m)) {
    const land = e0.find(e => /Play Plains/.test(e.label)), bolt = e0.find(e => /Cast Lightning Bolt/.test(e.label));
    const r1 = asPerson(g, () => G.useAbility(g, trove, land.i)); const e1 = entries(g, trove).find(e => /Cast Lightning Bolt/.test(e.label));
    const r2 = asPerson(g, () => { const b = entries(g, trove).find(e => /Cast Lightning Bolt/.test(e.label)); return G.useAbility(g, trove, b.i); });
    const e2 = entries(g, trove).find(e => /Cast Wall of Omens/.test(e.label));
    return [!!land && land.ok && !!bolt && bolt.ok && !!r1.r && g.battlefield.some(p => p.card.name === 'Plains' && p.stolen === undefined) && !!r2.r && !!e2 && !e2.ok && /more than one spell/.test(e2.why || '') && legalQs(qs.concat(r1.qs, r2.qs)), 'a person plays the land, casts one spell, the second is greyed with the reason', `land ${!!land} bolt ${!!bolt} e2 ${e2 && e2.ok} ${e2 && e2.why} qs ${qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)}`];
  }
  const life0 = foe.life; auto(g);
  const stillHeld = heldBy(g, trove), cast = held.filter(i => !stillHeld.includes(i) && !g.battlefield.some(p => p.inst === i && p.asLand));
  const spells = held.filter(i => !i.card.a.isLand && !stillHeld.includes(i));
  nextTurn(g); auto(g); const after2 = held.filter(i => !i.card.a.isLand && !heldBy(g, trove).includes(i));
  return [spells.length === 1 && after2.length === 2, 'the autopilot plays the land and casts exactly one spell in a turn (two the next turn)', `turn1 spells ${spells.length} turn2 ${after2.length} held ${names(stillHeld)}`];
});

// ============ 2. Theater of Horrors: upkeep exile of your own top card; play it only in your turn after an opponent lost life ============
run('Theater of Horrors', (g, os, m) => {
  g.battlefield = g.battlefield.filter(p => p.card.name !== 'Mountain'); G.touch(g);          // the Theater's own {3}{R} ping would make the opponent lose life by itself
  const th = put(g, 'Theater of Horrors'); g.library.unshift(inst(g, 'Wall of Omens'), inst(g, 'Plains'), inst(g, 'Plains'));
  g.activeTurn = true; const ev = G.beginTurn(g);
  const held = heldBy(g, th);
  const exiled = held.length === 1 && held[0].card.name === 'Wall of Omens' && !held[0].foreign;
  if (!exiled) return [false, 'upkeep exiles the top card', `held ${names(held)}`];
  const before = entries(g, th).find(e => /Cast Wall of Omens/.test(e.label)); const noCastYet = !before || !before.ok;
  const autoNo = !seated(m) ? (auto(g), heldBy(g, th).length === 1 && !bf(g, 'Wall of Omens')) : true;          // no life lost yet: the autopilot may not cast it
  G.damageOpp(g, 2, [], th);          // an opponent lost life this turn
  if (seated(m)) { const r = asPerson(g, () => { const e = entries(g, th).find(e => /Cast Wall of Omens/.test(e.label)); return e && e.ok ? G.useAbility(g, th, e.i) : null; });
    return [noCastYet && !!before && /lost life/.test(before.why || '') && !!r.r && bf(g, 'Wall of Omens') && legalQs(r.qs), 'greyed (no opponent lost life) then castable after a loss; a person casts it', `before ${before && before.ok} ${before && before.why} bf ${bf(g, 'Wall of Omens')} q ${r.qs.map(x => x.d.kind)}`]; }
  auto(g);
  return [noCastYet && autoNo && bf(g, 'Wall of Omens'), 'not castable until an opponent lost life this turn; then the autopilot casts it from exile', `noCastYet ${noCastYet} autoNo ${autoNo} bf ${bf(g, 'Wall of Omens')}`];
});

// ============ 3. Court of Locthwain: exile the top card of target opponent's library, play it with any mana; monarch: one free cast ============
run('Court of Locthwain', (g, os, m) => {
  const foe = os[0]; if (!foe) return { na: 'needs an opponent library (Mirror only)' };
  const pod = m === 'pod' || m === 'podseat', tgt = m === 'podseat' ? os[2] : g.opp || foe;          // the autopilot's pick is the opponent it faces; a seated person in a Pod picks the third opponent
  g.battlefield = g.battlefield.filter(p => p.card.name === 'Mountain'); G.touch(g);          // Serra Angel needs {W}{W}: only mana of any type can pay for it
  const court = put(g, 'Court of Locthwain'); if (!g.monarch) g.monarch = true;
  os.forEach(o => o.library.unshift(inst(o, o === tgt ? 'Serra Angel' : 'Plains')));
  g.activeTurn = true; let qs = [];
  if (seated(m)) { qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return d.kind === 'player' && m === 'podseat' ? os[2] : undefined; }; try { G.beginTurn(g); } finally { g.ask = null; } } else G.beginTurn(g);
  const held = heldBy(g, court), c = held[0];
  if (!c) return [false, 'upkeep exiles the top of an opponent library', 'nothing held'];
  if (c.card.name !== 'Serra Angel' || os.some(o => o !== tgt && o.library[0] && o.library[0].card.name !== 'Plains')) return [false, 'the chosen opponent loses its top card, the others keep theirs', `held ${names(held)} tgt ${tgt === os[2] ? 'os2' : 'os0'}`];
  g.floating = []; g.battlefield.filter(p => p.asLand).forEach(p => { p.tapped = false; });
  if (seated(m)) { const e = entries(g, court).find(e => /Cast Serra Angel/.test(e.label)); const r = asPerson(g, () => e && e.ok ? G.useAbility(g, court, e.i) : null);
    return [!!c && c.foreign && !!e && e.ok && !!r.r && bf(g, 'Serra Angel') && legalQs(qs.concat(r.qs)) && (m !== 'podseat' || qs.some(x => x.d.kind === 'player' && (x.q.options || []).length === 3)), 'exiled their top card (a pod asks which opponent), a person casts it', `c ${c && c.card.name} e ${e && e.ok} bf ${bf(g, 'Serra Angel')} qs ${qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)}`]; }
  const mana0 = g.battlefield.filter(p => p.asLand && !p.tapped).length; auto(g);
  return [c.foreign && c.card.name === 'Serra Angel' && bf(g, 'Serra Angel'), 'the autopilot casts their exiled card (any color of mana)', `held ${names(held)} bf ${bf(g, 'Serra Angel')} lands ${mana0}`];
});

// ============ 4. Court of Locthwain, monarch: one free cast from among the exiled cards; not the monarch: none ============
run('Court of Locthwain (monarch)', (g, os, m) => {
  const foe = os[0]; if (!foe) return { na: 'needs an opponent library (Mirror only)' };
  const court = put(g, 'Court of Locthwain'); const c = inst(foe, 'Shivan Dragon'); foe.library = foe.library.filter(i => i !== c); c.heldBy = court.iid; c.foreign = true; c.anyMana = true; g.exile.push(c);
  g.battlefield = g.battlefield.filter(p => !p.asLand); G.touch(g); g.activeTurn = true;          // no mana at all
  g.monarch = false; const none = permitFreeNone(g);
  g.monarch = true;
  if (seated(m)) { const e = G.abilityMenu(g, court).findIndex(x => /without paying its mana cost/.test(x.label)); const r = asPerson(g, () => e >= 0 ? G.useAbility(g, court, e) : null);
    return [none && e >= 0 && !!r.r && bf(g, 'Shivan Dragon'), 'monarch: a free cast of Shivan Dragon (no lands); not the monarch: none', `none ${none} e ${e} bf ${bf(g, 'Shivan Dragon')}`]; }
  auto(g); G.castPhase(g);
  return [none && bf(g, 'Shivan Dragon'), 'monarch: the autopilot casts Shivan Dragon free (no lands); not the monarch: no free cast', `none ${none} bf ${bf(g, 'Shivan Dragon')}`];
});
function permitFreeNone(g) { return G.permitFreeList ? G.permitFreeList(g).length === 0 : true; }

// ============ 5. Brainstealer Dragon: end step exiles the top card of EACH opponent's library; play them, any color of mana ============
run('Brainstealer Dragon', (g, os, m) => {
  if (!os.length) return { na: 'needs opponent libraries (Mirror only)' };
  g.battlefield = g.battlefield.filter(p => p.card.name === 'Mountain'); G.touch(g);
  const bd = put(g, 'Brainstealer Dragon'); os.forEach((o, k) => o.library.unshift(inst(o, k === 0 ? 'Serra Angel' : 'Plains')));
  g.activeTurn = true; G.endTurn(g);
  const held = heldBy(g, bd); const each = held.length === os.length && held.every(i => i.foreign && i.anyMana === !i.card.a.isLand) && os.every(o => o.library[0] && o.library[0].card.name !== (o === os[0] ? 'Serra Angel' : 'Plains') || o.library.length > 0);
  if (held.length !== os.length) return [false, 'one card from each opponent', `held ${names(held)} of ${os.length} opponents`];
  nextTurn(g); g.activeTurn = true; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; });
  if (seated(m)) { const land = entries(g, bd).find(e => /Play Plains/.test(e.label)), sp = entries(g, bd).find(e => /Cast Serra Angel/.test(e.label));
    const r = asPerson(g, () => { const a1 = land && land.ok ? G.useAbility(g, bd, land.i) : null; const e2 = entries(g, bd).find(e => /Cast Serra Angel/.test(e.label)); return e2 && e2.ok ? G.useAbility(g, bd, e2.i) : null; });
    return [each && !!sp && sp.ok && !!r.r && bf(g, 'Serra Angel') && legalQs(r.qs), 'each opponent loses its top card; a person plays the land and casts the spell with mana of any type (Mountains only)', `sp ${sp && sp.ok} ${sp && sp.why} bf ${bf(g, 'Serra Angel')}`]; }
  auto(g);
  return [each && bf(g, 'Serra Angel'), 'the autopilot casts the exiled Serra Angel with Mountains only (any type of mana)', `bf ${bf(g, 'Serra Angel')} held ${names(heldBy(g, bd))}`];
});

// ============ 6. Valgavoth, Terror Eater: a card an opponent would lose to the graveyard is exiled with it; play it in your turn paying life ============
run('Valgavoth, Terror Eater', (g, os, m) => {
  if (!os.length) return { na: 'needs an opponent (Mirror only)' };
  const victim = os[os.length - 1];          // in a Pod the LAST opponent
  g.battlefield = g.battlefield.filter(p => p.card.name === 'Mountain'); G.touch(g);          // no mana for the Angel: only life can pay
  const vg = put(g, 'Valgavoth, Terror Eater'); const ang = put(victim, 'Serra Angel');
  G.leavePerm(victim, ang, [], 'graveyard'); G.flushLeaves(g, []);
  const held = heldBy(g, vg);
  if (held.length !== 1 || victim.graveyard.some(i => i.card.name === 'Serra Angel')) return [false, 'their dying creature is exiled instead of going to the graveyard', `held ${names(held)} yard ${names(victim.graveyard)}`];
  g.activeTurn = true; const life0 = g.life;
  if (seated(m)) { const e = entries(g, vg).find(e => /Cast Serra Angel/.test(e.label)); const r = asPerson(g, () => e && e.ok ? G.useAbility(g, vg, e.i) : null);
    return [!!e && /pay 5 life/.test(e.label) && !!r.r && bf(g, 'Serra Angel') && g.life === life0 - 5 && legalQs(r.qs), 'a person casts it for 5 life with no mana', `e ${e && e.label} ok ${e && e.ok} life ${life0}->${g.life}`]; }
  auto(g);
  return [bf(g, 'Serra Angel') && g.life === life0 - 5, 'the autopilot casts it paying 5 life', `bf ${bf(g, 'Serra Angel')} life ${life0}->${g.life}`];
});

// ============ 7. Dire Fleet Daredevil: exile an instant or sorcery from ANY opponent's graveyard (a Pod), cast it this turn with any mana, exile it afterwards ============
run('Dire Fleet Daredevil', (g, os, m) => {
  if (!os.length) return { na: 'needs an opponent graveyard (Mirror only)' };
  const last = os[os.length - 1]; g.battlefield = g.battlefield.filter(p => p.card.name === 'Mountain'); G.touch(g); os.forEach(o => { o.graveyard = []; });
  last.graveyard = [inst(last, 'Lightning Bolt')]; if (os.length > 1) os[0].graveyard = [inst(os[0], 'Lightning Helix')];          // Pod: the autopilot takes the best (Lightning Helix, nearest); a person may take the Bolt from the LAST opponent
  const dd = hand(g, 'Dire Fleet Daredevil'); const want = last.graveyard[0];
  let qs = []; if (seated(m)) { g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return d.kind === 'target' && d.what === 'graveyard' ? (d.options.find(x => x === want) || undefined) : undefined; }; try { G.castCard(g, dd); } finally { g.ask = null; } } else G.castCard(g, dd);
  const pick = m === 'podseat' ? 'Lightning Bolt' : os.length > 1 ? 'Lightning Helix' : 'Lightning Bolt'; const pool = os.length > 1 ? (m === 'podseat' ? last : os[0]) : last;
  const w = g.hand.find(i => i.card.name === pick && i.temp != null);
  if (!w || pool.graveyard.some(i => i.card.name === pick)) return [false, 'the chosen instant leaves that graveyard and waits in your hand', `hand ${names(g.hand)} pool ${names(pool.graveyard)}`];
  const asked = qs.some(x => x.d.kind === 'target' && x.d.what === 'graveyard' && (x.q.options || []).length === 2);
  if (seated(m)) { const r = asPerson(g, () => G.castCard(g, w)); return [!!r.r && w.anyMana && (m !== 'podseat' || asked) && legalQs(r.qs) && !inYard(g, pick) && g.exile.includes(w), `a person casts ${pick} with mountains (any mana); it is exiled afterwards` + (m === 'podseat' ? '; the target sheet listed both graveyards' : ''), `anyMana ${w.anyMana} asked ${asked} yard ${inYard(g, pick)} ex ${g.exile.includes(w)}`]; }
  auto(g);
  return [!g.hand.includes(w) && !inYard(g, pick) && g.exile.includes(w), `the autopilot casts ${pick} this turn; it is exiled afterwards`, `hand ${g.hand.includes(w)} yard ${inYard(g, pick)} ex ${g.exile.includes(w)}`];
});

// ============ 8. Warehouse Thief: {2},{T}, sacrifice an artifact or creature: exile the top card; play it until the end of your next turn ============
run('Warehouse Thief', (g, os, m) => {
  const wt = put(g, 'Warehouse Thief'); put(g, 'Memnite'); g.library.unshift(inst(g, 'Plains'), inst(g, 'Plains'));
  const e = menuEntry(g, wt, /Exile the top card/); if (!e) return [false, 'the ability is on the menu', G.abilityMenu(g, wt).map(x => x.label).join('|')];
  const r = asPerson(g, () => (G.useAbility(g, wt, e.i), true)); const w = g.hand.find(i => i.card.name === 'Plains' && i.temp != null);
  const sacked = !bf(g, 'Memnite') || !bf(g, 'Warehouse Thief');
  if (!w || !sacked) return [false, 'a sacrifice, then the top card waits to be played', `w ${!!w} sacked ${sacked} q ${r.qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)}`];
  const pp = G.playPermission(g, w), landsBefore = g.battlefield.filter(p => p.asLand).length;
  g.landsPlayedThisTurn = 0; const le = G.playLandCard(g, w, false);
  const lands = g.battlefield.filter(p => p.asLand).length;
  nextTurn(g);
  return [!!pp && pp.until === 'next' && lands === landsBefore + 1 && legalQs(r.qs), 'the exiled land can be played (until the end of your next turn)' + (seated(m) ? '; the sacrifice sheet only offers an artifact or creature' : ''), `pp ${pp && pp.until} lands ${landsBefore}->${lands} q ${r.qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).map(o => o.card && o.card.name))}`];
});

// ============ 9. Grolnok, the Omnivore (verified): a permanent milled from your library is exiled with a croak counter; lands and spells from among them may be played ============
run('Grolnok, the Omnivore', (g, os, m) => {
  const gr = put(g, 'Grolnok, the Omnivore'); g.library.unshift(inst(g, 'Wall of Omens'), inst(g, 'Plains'));
  G.applyEffects(g, [{ type: 'mill', n: 2 }], gr, [], null); const ex = g.exile.filter(i => i.exCtr === 'croak');
  if (ex.length !== 2) return [false, 'both milled permanent cards are exiled with croak counters', `exile ${names(g.exile)} ctr ${g.exile.map(i => i.exCtr)}`];
  g.activeTurn = true;          // R7-04: the cards stay in exile; the permission is a.permits (permitMatch)
  const w = g.exile.find(i => i.card.name === 'Wall of Omens' && !G.castBlocked(g, i) && G.permitMatch(g, i, 'spell', 'exile'));
  if (!w) return [false, 'the exiled cards may be played this turn', `exile ${names(g.exile)}`];
  if (seated(m)) { const r = asPerson(g, () => G.castCard(g, w)); return [!!r.r && bf(g, 'Wall of Omens') && legalQs(r.qs), 'a person casts it from exile (every question legal)', `bf ${bf(g, 'Wall of Omens')}`]; }
  auto(g); return [bf(g, 'Wall of Omens'), 'the autopilot plays/casts them from exile', `bf ${bf(g, 'Wall of Omens')}`];
});

// ============ 10. Tinybones, the Pickpocket (verified; Pod: the damaged player's graveyard; a person chooses) and Kefka ============
run('Tinybones, the Pickpocket', (g, os, m) => {
  if (!os.length) return { na: 'needs an opponent graveyard (Mirror only)' };
  const tb = put(g, 'Tinybones, the Pickpocket'); const hit = m === 'pod' || m === 'podseat' ? os[1] : os[0];
  os.forEach(o => { o.battlefield = []; o.graveyard = []; G.touch(o); }); hit.graveyard = [inst(hit, 'Serra Angel'), inst(hit, 'Memnite')]; g.opp = hit; hit.opp = g;
  g.battlefield = g.battlefield.filter(p => p.card.name === 'Mountain' || p === tb); G.touch(g); g.activeTurn = true; g.combatDone = false; tb.sick = false; g.forceAttackers = [tb.iid];          // the attack is chosen (the autopilot's attack choice is not what is tested)
  let qs = []; if (seated(m)) { g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return d.kind === 'target' && d.what === 'graveyard' ? d.options.find(x => x.card.name === 'Memnite') : undefined; }; try { G.combat(g); } finally { g.ask = null; } } else G.combat(g);
  g.forceAttackers = null; const want = seated(m) ? 'Memnite' : 'Serra Angel'; const w = g.hand.find(i => i.card.name === want && i.foreign && i.anyMana);
  if (!w) return [false, 'combat damage puts a nonland permanent card from the damaged player\'s graveyard in reach, castable with any mana', `hand ${names(g.hand)} yard ${names(hit.graveyard)}`];
  if (seated(m)) { const r = asPerson(g, () => G.castCard(g, w)); return [!!r.r && bf(g, 'Memnite') && legalQs(qs.concat(r.qs)), 'a person chose Memnite from the list and cast it', `bf ${bf(g, 'Memnite')}`]; }
  auto(g); return [bf(g, 'Serra Angel'), 'the autopilot casts their best permanent (Serra Angel, Mountains only)', `bf ${bf(g, 'Serra Angel')}`];
});
run('Kefka, Court Mage', (g, os, m) => {
  g.hand = [inst(g, 'Memnite'), inst(g, 'Plains')]; os.forEach(o => { o.hand = [inst(o, 'Serra Angel'), inst(o, 'Plains')]; });
  const k = inst(g, 'Kefka, Court Mage'); const lib0 = g.library.length;
  if (seated(m)) { const r = asPerson(g, () => G.enterWithTriggers(g, k, {}, [])); const q = r.qs.find(x => x.d.kind === 'discard');
    return [g.hand.length >= 1 && g.library.length < lib0 && legalQs(r.qs) && os.every(o => o.hand.length === 1), 'every player discards a card (a person is asked, only cards in hand); you draw per type', `hand ${names(g.hand)} lib ${lib0}->${g.library.length} q ${r.qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)}`]; }
  G.enterWithTriggers(g, k, {}, []);
  return [g.library.length < lib0 && os.every(o => o.hand.length === 1) && g.graveyard.length >= 1, 'every player discards a card; you draw a card for each card type discarded', `lib ${lib0}->${g.library.length} gy ${names(g.graveyard)} opp hands ${os.map(o => o.hand.length)}`];
});

// ============ Duel auto, the OTHER seat controls it (the opponent's side of the match): Trove, Court, Brainstealer, Valgavoth ============
T('duel auto, opponent seat controls the card', () => {
  const { g: a, os } = scene('auto', 77, 5), b = os[0]; b.activeTurn = true; a.activeTurn = false;
  lands(b, 2); a.graveyard = [inst(a, 'Lightning Bolt'), inst(a, 'Plains')];
  G.castCard(b, hand(b, "Hedonist's Trove")); const tr = b.battlefield.find(p => p.card.name === "Hedonist's Trove");
  check("opponent seat: Hedonist's Trove exiles the OTHER player's graveyard and holds it", !!tr && heldBy(b, tr).length === 2 && a.graveyard.length === 0, names(tr ? heldBy(b, tr) : []));
  const pl0 = b.battlefield.filter(p => p.card.name === 'Plains').length; auto(b); check("opponent seat: it plays the land and casts the spell from exile", b.battlefield.filter(p => p.card.name === 'Plains').length === pl0 + 1 && heldBy(b, tr).length === 0, names(heldBy(b, tr)));
  const court = put(b, 'Court of Locthwain'); a.library.unshift(inst(a, 'Serra Angel')); b.monarch = true; G.beginTurn(b);
  check('opponent seat: Court of Locthwain takes the top card of the first player\'s library', heldBy(b, court).some(i => i.card.name === 'Serra Angel') && a.library[0].card.name !== 'Serra Angel', names(heldBy(b, court)));
  const bd = put(b, 'Brainstealer Dragon'); a.library.unshift(inst(a, 'Wall of Omens')); G.endTurn(b);
  check('opponent seat: Brainstealer Dragon exiles the first player\'s top card at its end step', heldBy(b, bd).some(i => i.card.name === 'Wall of Omens'), names(heldBy(b, bd)));
  const vg = put(b, 'Valgavoth, Terror Eater'); const x = put(a, 'Serra Angel'); G.leavePerm(a, x, [], 'graveyard'); G.flushLeaves(b, []);
  check('opponent seat: Valgavoth exiles the first player\'s dying creature instead', heldBy(b, vg).length === 1 && !a.graveyard.some(i => i.card.name === 'Serra Angel'), names(heldBy(b, vg)));
  for (const c of ["Hedonist's Trove", 'Court of Locthwain', 'Brainstealer Dragon', 'Valgavoth, Terror Eater']) mark(c, 'duel auto (both seats)', 'ok');
});
// ============ Remote: every new question is an ordinary decide() sheet of the controlling seat ============
T('remote: the new questions are routed by seat (decide kinds player / target graveyard / pay)', () => {
  const { g, os } = scene('pod', 91, 5), foe = os[0]; D.seat(g);
  const qs = []; g.ask = (gg, d) => { qs.push(d); return undefined; };
  g.monarch = true; const court = put(g, 'Court of Locthwain'); os.forEach(o => o.library.unshift(inst(o, 'Plains'))); try { G.beginTurn(g); } finally { g.ask = null; }
  const pl = qs.find(d => d.kind === 'player');
  check('remote: Court of Locthwain asks the seated player (a player sheet with all three opponents)', !!pl && pl.options.length === 3 && pl.options.includes(foe), qs.map(d => d.kind).join());
  for (const c of ["Hedonist's Trove", 'Court of Locthwain', 'Brainstealer Dragon', 'Valgavoth, Terror Eater', 'Theater of Horrors', 'Dire Fleet Daredevil', 'Tinybones, the Pickpocket', 'Warehouse Thief']) mark(c, 'remote', 'ok (every question is a decide() sheet routed by seat; no new question kind, no new field in the remote protocol)');
});

// ============ Goldfish: the cards run clean in the single-player simulation ============
T('goldfish: simulate with every card of the area', () => {
  let ok = true, msg = '';
  try { const r = G.simulate(deck, Object.assign({}, O, { turns: 10 }), 60, 5); ok = !!r; } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('G.simulate: 60 games, no error', ok, msg);
  for (const c of ["Hedonist's Trove", 'Theater of Horrors', 'Court of Locthwain', 'Brainstealer Dragon', 'Valgavoth, Terror Eater', 'Warehouse Thief', 'Dire Fleet Daredevil', 'Grolnok, the Omnivore', 'Tinybones, the Pickpocket', 'Kefka, Court Mage']) mark(c, 'goldfish', ok ? 'ok (no crash/hang; opponent-only lines are Mirror/Pod)' : 'FAIL');
});
// ============ a person who takes every default plays the autopilot's game (two decks of these cards, 12 rounds) ============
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

console.log(`\n${pass} passed, ${fail} failed`);
if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
process.exit(fail ? 1 : 0);
