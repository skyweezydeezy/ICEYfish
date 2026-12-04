// R9-04 (round 9): permissions part 5. Silas Renn and Gale (tc2Gale) move off yardCastTurn onto permits (a one-card permit grant: once, Gale's exiles); the cost reducers Doc Aurlock / Bilbo (offHandLess),
// River Kelpie and Wash Away's castNotFromHand read the cast in progress (_yardCast / _topCast) or the zone, no yardCastTurn; Baral's / Rishkar's Expertise, Torrential Gearhulk, Mizzix's Mastery, Invoke Calamity and
// Isochron Scepter get a person's choice (a sheet of only the legal cards) and a check in every mode. Also: g._casting is given back when a cast fails (R8-05 known issue).
// Modes: Practice | Goldfish (G.simulate + a single-player scene) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Silas Renn, Seeker Adept', 'Gale, Waterdeep Prodigy', 'Doc Aurlock, Grizzled Genius', 'Bilbo, Thief in the Night', 'River Kelpie', 'Wash Away', "Baral's Expertise", "Rishkar's Expertise", 'Torrential Gearhulk', "Mizzix's Mastery", 'Invoke Calamity', 'Isochron Scepter',
  'Lier, Disciple of the Drowned', "Smuggler's Copter", 'Sol Ring', 'Lightning Bolt', 'Shock', 'Opt', 'Murder', 'Think Twice', 'Sleight of Hand', 'Wall of Omens', 'Memnite', 'Serra Angel', 'Shivan Dragon', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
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

// ---------------- helpers of this file ----------------
const only = (g, n) => { g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; }); g.battlefield.filter(q => q.asLand && q.card.name === 'Mountain').slice(0, n).forEach(q => { q.tapped = false; }); };          // exactly n Mountains untapped
const tapN = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const grant = (g, spec) => G.applyEffects(g, [{ type: 'permitGrant', spec: Object.assign({ zone: 'graveyard', spell: 'any' }, spec) }], null, [], null);
const trig = (card, type) => by(card).a.triggers.find(t => t.fx.some(f => f.type === type)).fx;
const lastQs = (qs, kind) => qs.filter(x => x.d.kind === kind);
const noMark = (g, i) => i.yardCastTurn !== g.turn;          // R9-04: the permission is a.permits / a permit grant, not a yardCastTurn mark
// a person: run fn with a g.ask that records every question and answers with `answer(d)` (undefined = the default)
function seatedRun(g, fn, answer) { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return answer ? answer(d) : undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; }
const doIt = (g, m, fn, answer) => seated(m) ? seatedRun(g, fn, answer) : { r: fn(), qs: [] };
const first = (g, n) => g.graveyard.find(i => i.card.name === n);

// ============ 1. Silas Renn: "choose target artifact card in your graveyard. You may cast that card this turn" is a one-card permit (once), a person chooses ============
const SILAS = 'Silas Renn, Seeker Adept';
run(SILAS, (g, os, m) => {
  const sol = inst(g, 'Sol Ring'), cop = inst(g, "Smuggler's Copter"); g.graveyard.push(sol, cop); const before = !!permit(g, cop);
  const d = doIt(g, m, () => G.applyEffects(g, trig(SILAS, 'yardCastArtifact'), null, [], null));
  const e = permit(g, cop), other = permit(g, sol), mark = noMark(g, cop) && noMark(g, sol);
  const sheet = !seated(m) || (lastQs(d.qs, 'target').length === 1 && lastQs(d.qs, 'target')[0].d.options.length === 2);
  if (before || !e || other || !mark || !sheet) return [false, 'only the chosen artifact gets the permit, nothing before the trigger, no yardCastTurn mark, a person gets one sheet with both artifacts', `before ${before} e ${!!e} other ${!!other} mark ${mark} sheet ${sheet}`];
  const p = castYard(g, m, cop), cast = bf(g, "Smuggler's Copter"), cop2 = inst(g, "Smuggler's Copter"); g.graveyard.push(cop2); nextTurn(g); const gone = !permit(g, cop2);
  return [p.offered && cast && gone && legalQs(p.qs.concat(d.qs)), 'Copter is cast from the graveyard; the permit is gone next turn', `offered ${p.offered} cast ${cast} gone ${gone}`];
});

// ============ 2. Gale, Waterdeep Prodigy: casts a card of the other type from the graveyard through a one-card permit that exiles ============
const GALE = 'Gale, Waterdeep Prodigy';
run(GALE, (g, os, m) => {
  const gale = put(g, GALE), bolt = inst(g, 'Lightning Bolt'), sleight = inst(g, 'Sleight of Hand'); g.graveyard.push(bolt, sleight); g.lastCast = inst(g, 'Sleight of Hand');
  const d = doIt(g, m, () => G.applyEffects(g, trig(GALE, 'tc2Gale'), gale, [], null));
  const gr = (g.permitGrants || []).find(x => x.spec.inst === bolt);
  const ok = !g.graveyard.includes(bolt) && inEx(g, 'Lightning Bolt') && !!gr && gr.spec.exile && gr.spec.once && noMark(g, bolt) && g.graveyard.includes(sleight);
  const q = lastQs(d.qs, 'target')[0], sheet = !seated(m) || (!!q && q.d.options.some(i => i.card.name === 'Lightning Bolt') && !q.d.options.some(i => i.card.name === 'Sleight of Hand'));
  return [ok && legalQs(d.qs) && sheet, 'the instant (the other type) is cast from the graveyard through a once-only exile permit; no mark; the sorcery stays', `gy ${names(g.graveyard)} ex ${names(g.exile)} grant ${!!gr}`];
});
T('Gale: a spell of the other type, cast from the hand, triggers it end to end (autopilot); an instant cast makes it pick a sorcery', () => {
  const sc = scene('practice', 71, 3), g = sc.g; put(g, GALE); g.graveyard.push(inst(g, 'Lightning Bolt')); const sl = hand(g, 'Sleight of Hand'); g.activeTurn = true; G.castCard(g, sl);
  check('Gale [practice, end to end]: Sleight of Hand from the hand sends Lightning Bolt from the graveyard to exile', inEx(g, 'Lightning Bolt') && !yard(g, 'Lightning Bolt'), names(g.exile));
  const g2 = scene('practice', 72, 3).g; const gl = put(g2, GALE); g2.graveyard.push(inst(g2, 'Lightning Bolt'), inst(g2, 'Sleight of Hand')); g2.lastCast = inst(g2, 'Opt'); G.applyEffects(g2, trig(GALE, 'tc2Gale'), gl, [], null);
  check('Gale [practice]: after an instant it picks the sorcery', inEx(g2, 'Sleight of Hand') && yard(g2, 'Lightning Bolt'), names(g2.exile));
});

// ============ 3. Doc Aurlock / 4. Bilbo: cost reducers for a spell cast from the graveyard / exile / anywhere but the hand read the zone and the cast in progress, not a mark ============
const DOC = 'Doc Aurlock, Grizzled Genius', BILBO = 'Bilbo, Thief in the Night';
for (const [card, zones] of [[DOC, ['graveyard', 'exile']], [BILBO, ['graveyard', 'exile', 'library']]]) run(card, (g, os, m) => {
  put(g, card); put(g, 'Lier, Disciple of the Drowned'); const mk = z => { const i = inst(g, 'Murder'); if (z === 'hand') g.hand.push(i); else if (z === 'library') g.library.unshift(i); else g[z].push(i); return i; };
  const gen = i => G.effectiveCost(g, i).generic, hand0 = gen(mk('hand')), zs = zones.map(z => [z, gen(mk(z))]);
  const lib = card === DOC ? gen(mk('library')) : null;
  // a marked graveyard card with no permit gets no extra discount beyond the zone rule: the mark itself is not read any more
  const marked = inst(g, 'Murder'); g.hand.push(marked); marked.yardCastTurn = g.turn; const handMarked = gen(marked);
  const y = mk('graveyard'), t0 = tapN(g), r = doIt(g, m, () => G.castCard(g, y, false)), paid = tapN(g) - t0;
  const ok = hand0 === 1 && zs.every(([, v]) => v === 0) && (lib == null || lib === 1) && handMarked === 1 && paid === 2 && inEx(g, 'Murder');
  return [ok && legalQs(r.qs), 'Murder costs {1}{B}{B} in hand, {B}{B} from ' + zones.join(' / ') + (card === DOC ? ' (not the library top)' : ' (and the library top)') + '; cast from the graveyard (Lier) it taps two lands; a stale mark in hand changes nothing', `hand ${hand0} zones ${JSON.stringify(zs)} lib ${lib} marked ${handMarked} paid ${paid}`];
});

// ============ 5. River Kelpie: "whenever a player casts a spell from a graveyard, draw a card" reads the cast, not a mark ============
const KELPIE = 'River Kelpie';
run(KELPIE, (g, os, m) => {
  put(g, KELPIE); put(g, 'Lier, Disciple of the Drowned'); const b1 = inst(g, 'Lightning Bolt'); g.graveyard.push(b1); const h0 = g.hand.length;
  const r = doIt(g, m, () => G.castCard(g, b1, false)); const drew = g.hand.length - h0;
  const b2 = hand(g, 'Lightning Bolt'), h1 = g.hand.length; G.castCard(g, b2, false); const none = g.hand.length - h1 === -1;          // a cast from the hand: no draw (the bolt left the hand)
  const marked = inst(g, 'Lightning Bolt'); marked.yardCastTurn = g.turn; g.hand.push(marked); const h2 = g.hand.length; G.castCard(g, marked, false); const stale = g.hand.length - h2 === -1;
  let theirs = true; if (os.length) { const o = os[0], ob = inst(o, 'Lightning Bolt'); o.graveyard.push(ob); G.applyEffects(o, [{ type: 'permitGrant', spec: { zone: 'graveyard', spell: 'any', inst: ob, once: true } }], null, [], null); const h3 = g.hand.length; o.activeTurn = true; G.castCard(o, ob, false); theirs = g.hand.length - h3 === 1; }
  return [drew === 1 && none && stale && theirs && legalQs(r.qs), 'a Bolt cast from the graveyard draws one; from the hand (even marked) none; an opponent\'s graveyard cast draws one for the Kelpie\'s controller', `drew ${drew} hand ${none} stale ${stale} theirs ${theirs}`];
});

// ============ 6. Wash Away: castNotFromHand (graveyard permit) ============
const WA = 'Wash Away';
function washScene(m, how) {
  const sc = scene(m, 90 + MODES.indexOf(m), 5), g = sc.g; sc.os.forEach(o => { o.hand = []; o.battlefield = o.battlefield.filter(p => p.asLand); });
  const def = sc.os[0], wa = inst(def, WA); def.hand.push(wa); const sp = inst(g, 'Shivan Dragon');
  if (how === 'yard') { g.graveyard.push(sp); grant(g, { inst: sp, once: true }); } else g.hand.push(sp);
  const gs = [g].concat(sc.os); if (seated(m)) D.seat(def); const qs = [];
  D.resolveSync(gs, 1, x => G.castCard(x[0], sp, true), q => { qs.push(q); return q.kind === 'counter' ? q.options.findIndex(o => (o.name || (o.c && o.c.card.name)) === WA) : undefined; });
  return { g, def, sp, qs, countered: def.graveyard.some(i => i.card.name === WA) && !g.battlefield.some(p => p.card.name === 'Shivan Dragon'), cast: g.battlefield.some(p => p.card.name === 'Shivan Dragon') };
}
run(WA, (g, os, m) => {
  if (m === 'practice') return { na: 'no opponent to hold a counterspell' };
  const y = washScene(m, 'yard'), h = washScene(m, 'hand');
  const asked = !seated(m) || y.qs.some(q => q.kind === 'counter');
  return [y.countered && h.cast && asked, '{U} counters a spell cast from the graveyard through a permit and not one from the hand', `yard ${y.countered} hand cast ${h.cast} asked ${asked}`];
});

// ============ 7. Baral's Expertise / 8. Rishkar's Expertise: "you may cast a spell with mana value N or less from your hand without paying its mana cost" ============
for (const [card, lim, hit, stay] of [["Baral's Expertise", 4, 'Wall of Omens', 'Serra Angel'], ["Rishkar's Expertise", 5, 'Serra Angel', 'Shivan Dragon']]) run(card, (g, os, m) => {
  if (card[0] === 'B') os.forEach(o => put(o, 'Memnite')); else put(g, 'Memnite').sick = false;
  const e = hand(g, card), w = hand(g, 'Wall of Omens'), a = hand(g, 'Serra Angel'), d = hand(g, 'Shivan Dragon'); const n0 = g.battlefield.length;
  const r = doIt(g, m, () => G.castCard(g, e, false));
  const opts = seated(m) ? lastQs(r.qs, 'imprint').map(x => x.d.options.map(i => i.card.name)) : [];
  const legal = !seated(m) || (opts.length === 1 && opts[0].includes(hit) && !opts[0].includes(stay) && opts[0].every(nm => nm !== card));
  return [bf(g, hit) && g.hand.some(i => i.card.name === stay) && legal && legalQs(r.qs), `the free spell is the best one with mana value ${lim} or less (${hit}); ${stay} stays in the hand; a person gets a sheet of only those`, `bf ${names(g.battlefield.map(p => p.inst || p).filter(Boolean))} opts ${JSON.stringify(opts)}`];
});
T('Baral\'s / Rishkar\'s: a person can decline the free cast (Cast none)', () => {
  const sc = scene('seat', 95, 5), g = sc.g; const e = hand(g, "Rishkar's Expertise"); hand(g, 'Serra Angel'); put(g, 'Memnite').sick = false;
  const r = seatedRun(g, () => G.castCard(g, e, false), d => (d.kind === 'imprint' ? null : undefined));
  check("Rishkar's Expertise [Duel seated]: declining casts nothing, the Angel stays in hand", !bf(g, 'Serra Angel') && g.hand.some(i => i.card.name === 'Serra Angel') && lastQs(r.qs, 'imprint').length === 1, names(g.hand));
});

// ============ 9. Torrential Gearhulk: when it enters, cast target instant card from your graveyard without paying (exiled instead) ============
const GH = 'Torrential Gearhulk';
run(GH, (g, os, m) => {
  os.forEach(o => put(o, 'Memnite')); const bolt = inst(g, 'Lightning Bolt'), opt = inst(g, 'Opt'), sl = inst(g, 'Sleight of Hand'); g.graveyard.push(bolt, opt, sl); const gh = hand(g, GH), t0 = tapN(g);
  const r = doIt(g, m, () => G.castCard(g, gh, false)), q = lastQs(r.qs, 'target')[0], opts = q ? q.d.options.map(i => i.card.name) : [];
  const legal = !seated(m) || (q && opts.includes('Lightning Bolt') && opts.includes('Opt') && !opts.includes('Sleight of Hand'));
  const free = tapN(g) - t0 === 6;
  return [bf(g, GH) && free && (inEx(g, 'Lightning Bolt') || inEx(g, 'Opt')) && yard(g, 'Sleight of Hand') && legal && legalQs(r.qs), 'Gearhulk costs its six; an instant from the graveyard is cast free and exiled; the sorcery is untouched; a person chooses among instants only', `free ${free} ex ${names(g.exile)} opts ${JSON.stringify(opts)}`];
});

// ============ 10. Mizzix's Mastery: exile target instant or sorcery from your graveyard, copy it (the copy is free); overload copies each ============
const MM = "Mizzix's Mastery";
run(MM, (g, os, m) => {
  os.forEach(o => put(o, 'Memnite')); const bolt = inst(g, 'Lightning Bolt'), sh = inst(g, 'Shock'), sl = inst(g, 'Sleight of Hand'); g.graveyard.push(bolt, sh, sl); const mm = hand(g, MM); only(g, 4);          // {3}{R} only: the overload ({5}{R}{R}{R}) cannot be paid
  const r = doIt(g, m, () => G.castCard(g, mm, false)), q = lastQs(r.qs, 'target')[0], opts = q ? q.d.options.map(i => i.card.name) : [];
  const one = g.exile.filter(i => ['Lightning Bolt', 'Shock', 'Sleight of Hand'].includes(i.card.name)).length === 1;
  const g2 = scene(m, 120 + MODES.indexOf(m), 5).g; g2.graveyard.push(inst(g2, 'Lightning Bolt'), inst(g2, 'Shock'), inst(g2, 'Sleight of Hand')); G.applyEffects(g2, by(MM).a.overload.fx, null, [], null);
  const all = g2.exile.length === 3 && g2.graveyard.length === 0;
  const legal = !seated(m) || (q && opts.length === 3);
  return [one && all && legal && legalQs(r.qs), 'one card is exiled and copied (a person chooses among the three); the overload exiles every instant and sorcery', `one ${one} all ${all} opts ${JSON.stringify(opts)}`];
});

// ============ 11. Invoke Calamity: up to two instant / sorcery spells with total mana value 6 or less from the graveyard and/or hand, free, exiled ============
const IC = 'Invoke Calamity';
run(IC, (g, os, m) => {
  os.forEach(o => put(o, 'Memnite')); g.graveyard.push(inst(g, 'Murder'), inst(g, 'Opt')); const th = hand(g, 'Think Twice'), sh = hand(g, 'Shock'), ic = hand(g, IC); const t0 = tapN(g);
  const r = doIt(g, m, () => G.castCard(g, ic, false)), qn = lastQs(r.qs, 'imprint');
  const exN = g.exile.filter(i => ['Murder', 'Think Twice', 'Shock', 'Opt'].includes(i.card.name)).length, calamity = inEx(g, IC);
  const legal = !seated(m) || (qn.length >= 1 && qn.every(x => x.d.options.every(i => (i.card.a.mv || 0) <= 6)));
  return [calamity && exN === 2 && legal && legalQs(r.qs), 'two free instants / sorceries (total 6 or less) are cast and exiled, and Invoke Calamity itself is exiled', `calamity ${calamity} ex ${names(g.exile)} q ${qn.length}`];
});

// ============ 12. Isochron Scepter: {2}, {T}: copy the exiled card and cast the copy for free ============
const SC = 'Isochron Scepter';
run(SC, (g, os, m) => {
  os.forEach(o => put(o, 'Memnite')); const bolt = hand(g, 'Lightning Bolt'), sc = hand(g, SC); const l0 = os.length ? os[0].life : null;
  const r = doIt(g, m, () => G.castCard(g, sc, false)); const p = g.battlefield.find(q => q.card.name === SC), imp = p && p.imprinted;
  if (!p || !imp) return [false, 'Scepter enters and imprints a cheap instant', `p ${!!p} imp ${!!imp}`];
  p.tapped = false; p.sick = false; p.enteredTurn = 1; const t0 = tapN(g), life0 = os.length ? os[0].life : null;
  const e = entry(g, p, /copy the exiled card/i), ok0 = !!e && e.ok;
  const u = ok0 ? doIt(g, m, () => G.useAbility(g, p, e.i)) : { r: null, qs: [] };
  const paid = tapN(g) - t0;
  const dmg = os.length ? os[0].life < life0 : true;
  return [ok0 && !!u.r && paid === 2 && dmg && legalQs(r.qs.concat(u.qs)) && g.exile.every(i => i.card.name !== 'Lightning Bolt'), 'Scepter imprints the Bolt; {2},{T} casts a free copy (two lands tapped, the damage is dealt, the exiled card stays under it)', `ok ${ok0} paid ${paid} dmg ${dmg} imp ${imp && imp.card.name}`];
});

// ============ g._casting: a cast that fails gives the field back (R8-05 known issue) ============
T('g._casting is cleared after a failed cast (it stayed set to the spell)', () => {
  const g = scene('practice', 130, 1).g; g.battlefield.filter(q => q.asLand).forEach((q, k) => { q.tapped = k > 1; }); const ang = hand(g, 'Serra Angel'), key0 = '_casting' in g;
  const r = G.castCard(g, ang, false);
  check('a cast that cannot be paid returns nothing', !r, String(r));
  check('g._casting is not left naming the failed spell', g._casting !== ang && !(g._casting && g._casting.card && g._casting.card.name === 'Serra Angel'), String(g._casting && g._casting.card.name));
  check('the field is absent again, as before the cast (a state dump is unchanged)', key0 === ('_casting' in g), String('_casting' in g));
  // a nested failure gives the OUTER cast its field back
  const outer = hand(g, 'Opt'); g.battlefield.forEach(q => { q.tapped = true; }); g._casting = outer; G.castCard(g, hand(g, 'Shivan Dragon'), false);
  check('a failed cast inside another cast restores the outer spell', g._casting === outer, String(g._casting && g._casting.card.name));
  g.battlefield.forEach(q => { q.tapped = false; }); g._casting = undefined; const ok = hand(g, 'Opt'), ro = G.castCard(g, ok, false);
  check('a good cast still works (and names the spell for the effects during it)', !!ro, '');
});
T('g._casting after a failed cast, in a linked duel, a pod and for a person (state equality with the autopilot)', () => {
  for (const m of ['auto', 'autob', 'seat', 'pod', 'podseat']) {
    const sc = scene(m, 140 + MODES.indexOf(m), 1), g = sc.g; g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; }); const ang = hand(g, 'Shivan Dragon');
    const r = seated(m) ? seatedRun(g, () => G.castCard(g, ang, false)).r : G.castCard(g, ang, false);
    check(`g._casting after a failed cast [${m}]`, !r && !g._casting, String(g._casting && g._casting.card.name));
  }
});

// ============ goldfish: no opponent (the single-player game) ============
const SUBJECTS = ['Silas Renn, Seeker Adept', 'Gale, Waterdeep Prodigy', 'Doc Aurlock, Grizzled Genius', 'Bilbo, Thief in the Night', 'River Kelpie', 'Wash Away', "Baral's Expertise", "Rishkar's Expertise", 'Torrential Gearhulk', "Mizzix's Mastery", 'Invoke Calamity', 'Isochron Scepter'];
T('goldfish: games with every card of the file in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 8; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 300 + sd); done++; } } catch (e) { err = e; }
  check('8 goldfish games finish, quickly', !err && done === 8 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', !err && done === 8 ? 'ok (no crash/hang; the single-player scene is the Practice check; Wash Away needs an opponent)' : 'FAIL');
});
T('goldfish: a failed cast with no opponent leaves g._casting clear', () => {
  const g = G.newGame(deck, O, 77); clear(g); lands(g, 1); g.activeTurn = true; g.battlefield.forEach(q => { q.tapped = true; }); const d = hand(g, 'Shivan Dragon'); G.castCard(g, d, false);
  check('goldfish: g._casting is not left set', !g._casting, String(g._casting && g._casting.card.name));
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
const castHand = (g, n) => G.castCard(g, g.hand.find(i => i.card.name === n), false);
const remoteDone = (async () => {
  const cases = [
    [SILAS, g => { g.graveyard.push(inst(g, 'Sol Ring'), inst(g, "Smuggler's Copter")); }, g => { G.applyEffects(g, trig(SILAS, 'yardCastArtifact'), null, [], null); castFirst(g, "Smuggler's Copter"); }, null, g => bf(g, "Smuggler's Copter")],
    [GALE, g => { put(g, GALE); g.graveyard.push(inst(g, 'Lightning Bolt')); }, (g, h) => { g.lastCast = inst(g, 'Sleight of Hand'); G.applyEffects(g, trig(GALE, 'tc2Gale'), h, [], null); }, GALE, g => inEx(g, 'Lightning Bolt')],
    [DOC, g => { put(g, DOC); put(g, 'Lier, Disciple of the Drowned'); g.graveyard.push(inst(g, 'Murder')); }, g => { castFirst(g, 'Murder'); }, null, g => inEx(g, 'Murder') && tapN(g) === 2],
    [BILBO, g => { put(g, BILBO); put(g, 'Lier, Disciple of the Drowned'); g.graveyard.push(inst(g, 'Murder')); }, g => { castFirst(g, 'Murder'); }, null, g => inEx(g, 'Murder') && tapN(g) === 2],
    [KELPIE, g => { put(g, KELPIE); put(g, 'Lier, Disciple of the Drowned'); g.graveyard.push(inst(g, 'Lightning Bolt')); }, g => { castFirst(g, 'Lightning Bolt'); }, null, g => inEx(g, 'Lightning Bolt') && g.hand.length === 1],
    ["Baral's Expertise", g => { hand(g, "Baral's Expertise"); hand(g, 'Wall of Omens'); hand(g, 'Serra Angel'); }, g => { castHand(g, "Baral's Expertise"); }, null, g => bf(g, 'Wall of Omens') && g.hand.some(i => i.card.name === 'Serra Angel')],
    ["Rishkar's Expertise", g => { put(g, 'Memnite'); hand(g, "Rishkar's Expertise"); hand(g, 'Serra Angel'); hand(g, 'Shivan Dragon'); }, g => { castHand(g, "Rishkar's Expertise"); }, null, g => bf(g, 'Serra Angel')],
    [GH, g => { g.graveyard.push(inst(g, 'Lightning Bolt'), inst(g, 'Opt')); hand(g, GH); }, g => { castHand(g, GH); }, null, g => bf(g, GH) && g.exile.length === 1],
    [MM, g => { g.graveyard.push(inst(g, 'Lightning Bolt'), inst(g, 'Shock')); hand(g, MM); only(g, 4); }, g => { castHand(g, MM); }, null, g => g.exile.length === 2 && g.exile.some(i => i.card.name === MM)],          // R12-02: Mizzix's Mastery now exiles itself too ("Exile ~.")
    [IC, g => { g.graveyard.push(inst(g, 'Murder'), inst(g, 'Opt')); hand(g, 'Think Twice'); hand(g, 'Shock'); hand(g, IC); }, g => { castHand(g, IC); }, null, g => inEx(g, IC) && g.exile.length === 3],
    [SC, g => { hand(g, 'Lightning Bolt'); hand(g, SC); }, g => { castHand(g, SC); const p = g.battlefield.find(q => q.card.name === SC); p.tapped = false; p.sick = false; const e = entry(g, p, /copy the exiled card/i); G.useAbility(g, p, e.i); }, null, g => g.battlefield.some(q => q.card.name === SC && q.tapped)],
  ];
  for (const [card, setup, act, holderName, done] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a); return { gs: [a, b] }; };
      const r = await remote(build, gs => { const g = gs[0], h = holderName ? g.battlefield.find(p => p.card.name === holderName) : null; act(g, h); }, q => 'auto');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]);
      check(`${card} Remote: both devices identical, the card's result on both, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' d0 ' + done(r.devs[0].gs[0]) + ' d1 ' + done(r.devs[1].gs[0]));
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // Wash Away over the wire: the defender's device answers the 'counter' question
  try {
    const build = () => { const a = G.newGame(deck, O, 63), b = G.newGame(deck, O, 64); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; const sp = inst(a, 'Shivan Dragon'); a.graveyard.push(sp); grant(a, { inst: sp, once: true }); b.hand.push(inst(b, WA)); return { gs: [a, b] }; };
    const r = await remote(build, gs => { const g = gs[0]; G.castCard(g, g.graveyard.find(i => i.card.name === 'Shivan Dragon'), true); }, q => (q.kind === 'counter' ? q.options.findIndex(o => (o.name || (o.c && o.c.card.name)) === WA) : 'auto'), [1]);
    const done = gs => gs[1].graveyard.some(i => i.card.name === WA) && !gs[0].battlefield.some(p => p.card.name === 'Shivan Dragon');
    const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.some(l => /counter/.test(l));
    check("Wash Away Remote: the defender's device is asked the counter question and counters the graveyard cast on both devices", ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    mark(WA, 'remote', ok ? 'ok' : 'FAIL');
  } catch (e) { check('Wash Away remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  // the matrix is complete: every card has all eight cells and none failed
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has Practice, Goldfish, Duel auto x2, Duel seated, Pod x2, Remote and no FAIL`, cells.length === 8 && !cells.some(v => /FAIL/.test(v)), JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
