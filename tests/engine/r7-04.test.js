// R7-04 (round 7): the one-permission-system move, part 3. Grolnok, Evelyn, Haldan and Tinybones (cards in exile with a counter: a.permits spec.ctr), the yardCastTurn families
// (Zul Ashur, Gravecrawler, Exploration Broodship), the real owner of an opponent's card played from exile (fOwner: Court of Locthwain, Brainstealer Dragon, Evelyn), and Brazen Borrower
// (flash front + Petty Theft in the priority sheet and in the attackers / end-step window).
// Modes: Practice | Goldfish (G.simulate) | Duel auto seat 1 | Duel auto seat 2 (the opponent controls it) | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Grolnok, the Omnivore', 'Evelyn, the Covetous', 'Haldan, Avid Arcanist', 'Pako, Arcane Retriever', 'Tinybones, Bauble Burglar', 'Zul Ashur, Lich Lord', 'Gravecrawler', 'Exploration Broodship', 'Court of Locthwain', 'Brainstealer Dragon', 'Brazen Borrower // Petty Theft',
  'Rotting Regisaur', 'Hymn to Tourach', 'Grave Titan', 'Shivan Dragon', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Serra Angel', 'Lightning Bolt', 'Wall of Omens', 'Sol Ring', 'Opt', 'Shock', 'Murder', 'Counterspell', 'Llanowar Elves'];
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

// ============ 1. Grolnok, the Omnivore: cards YOU OWN in exile with croak counters (a.permits spec.ctr 'croak'); a card you don't own is not playable ============
run('Grolnok, the Omnivore', (g, os, m) => {
  const gr = put(g, 'Grolnok, the Omnivore'); g.library.unshift(inst(g, 'Wall of Omens'), inst(g, 'Plains'));
  G.applyEffects(g, [{ type: 'mill', n: 2 }], gr, [], null); const ex = g.exile.filter(i => i.exCtr === 'croak');
  const theirs = exiled(g, inst(g, 'Serra Angel'), 'croak', { foreign: true });
  const wall = ex.find(i => i.card.name === 'Wall of Omens');
  const spec = gr.card.a.permits.some(s => s.zone === 'exile' && s.ctr === 'croak');
  if (ex.length !== 2 || !wall || !spec) return [false, 'both milled permanent cards are exiled with croak counters and the permission is on a.permits', `ex ${ex.length} spec ${spec}`];
  if (!G.permitMatch(g, wall, 'spell', 'exile') || G.permitMatch(g, theirs, 'spell', 'exile') || !G.castBlocked(g, theirs)) return [false, 'permitMatch: yours yes, a card you do not own no', ''];
  const p = playIt(g, m, gr, /Cast Wall of Omens from exile \(croak counter\)/);
  return [p.ok && bf(g, 'Wall of Omens') && bf(g, 'Plains') !== undefined && inEx(g, 'Serra Angel') && (!p.qs.length || legalQs(p.qs)), 'the owner plays its own exiled cards (person: menu entry, every question legal; autopilot: its turn) and the foreign card stays', `bf ${g.battlefield.map(x => x.card.name)} ${p.why || ''}`];
});

// ============ 2. Evelyn, the Covetous: once each turn a card exiled by YOUR ability, any color; the opponent's land played from exile is theirs ============
run('Evelyn, the Covetous', (g, os, m) => {
  const ev = put(g, 'Evelyn, the Covetous'); g.exile = []; g.library.unshift(inst(g, 'Wall of Omens')); os.forEach((o, k) => o.library.unshift(inst(o, k === os.length - 1 ? 'Plains' : 'Sol Ring')));
  G.applyEffects(g, [{ type: 'tc2Evelyn' }], ev, [], null); const col = g.exile.filter(i => i.exCtr === 'collection');
  if (col.length !== 1 + os.length) return [false, 'every player\'s top card is exiled with a collection counter', `col ${col.length}`];
  const wall = col.find(i => i.card.name === 'Wall of Omens'), land = os.length ? col.find(i => i.fOwner === os[os.length - 1]) : null;
  const other = exiled(g, inst(g, 'Serra Angel'), 'collection'); other.exBy = os[0] || g; if (!os.length) other.exBy = { not: 'you' };
  if (!G.castBlocked(g, other)) return [false, 'a card exiled by another player\'s ability is not playable', ''];
  if (seated(m)) {
    const e1 = entry(g, ev, /Cast Wall of Omens from exile \(collection counter\)/); const r = asPerson(g, () => G.useAbility(g, ev, e1.i));
    const e2 = os.length ? entry(g, ev, /Play Plains from exile \(collection counter\)/) : null;
    return [!!e1 && e1.ok && !!r.r && bf(g, 'Wall of Omens') && (os.length ? !!e2 && !e2.ok && /(more than one|already used)/.test(e2.why || '') : true) && legalQs(r.qs), 'a person: one entry used, the second greyed "already used this turn"', `e2 ${e2 && e2.ok}/${e2 && e2.why}`];
  }
  auto(g); const used = Object.keys(g.permitUsed || {}).length; const played = col.filter(i => !g.exile.includes(i));
  nextTurn(g); auto(g); const played2 = col.filter(i => !g.exile.includes(i));
  return [used === 1 && played.length === 1 && played2.length === 2 || (!os.length && played.length === 1), 'the autopilot plays exactly one per turn (two over two turns)', `used ${used} played ${played.length}/${played2.length}`];
});
run('Evelyn, the Covetous', (g, os, m) => {
  if (!os.length) return { na: 'the opponent\'s library is a Duel / Pod thing' };
  const ev = put(g, 'Evelyn, the Covetous'); g.exile = []; const own = os[os.length - 1], land = exiled(g, inst(own, 'Plains'), 'collection', { foreign: true, fOwner: own, anyMana: false });
  const p = playIt(g, m, ev, /Play Plains from exile \(collection counter\)/); const perm = g.battlefield.find(q => q.inst === land);
  if (!p.ok || !perm) return [false, 'the opponent\'s land is played', `${p.why}`];
  G.leavePerm(g, perm, [], 'graveyard'); G.flushLeaves(g, []);
  return [perm.owner === own && perm.stolen && own.graveyard.includes(land) && !g.graveyard.includes(land), 'homeOwner: the land is owned by (and dies into the graveyard of) the player it came from, in a Pod the right one of three', `owner ${perm.owner && perm.owner.pid} want ${own.pid} yard ${own.graveyard.length}`];
});

// ============ 3. Haldan, Avid Arcanist (with Pako's fetch counters): noncreature cards exiled by YOU, any color; a creature is not playable ============
run('Haldan, Avid Arcanist', (g, os, m) => {
  const hal = put(g, 'Haldan, Avid Arcanist'), pako = put(g, 'Pako, Arcane Retriever'); g.library.unshift(inst(g, 'Sol Ring')); os.forEach((o, k) => o.library.unshift(inst(o, k === 0 ? 'Memnite' : 'Plains')));
  G.applyEffects(g, [{ type: 'pakoExile' }], pako, [], null); const fe = g.exile.filter(i => i.exCtr === 'fetch'), sol = fe.find(i => i.card.name === 'Sol Ring'), mem = fe.find(i => i.card.name === 'Memnite');
  if (fe.length !== 1 + os.length) return [false, 'Pako exiles each library\'s top card with a fetch counter (all in your exile, exBy you)', `fe ${fe.length}`];
  if (mem && (!G.castBlocked(g, mem) || G.permitMatch(g, mem, 'spell', 'exile'))) return [false, 'a creature card is not playable', ''];
  const p = playIt(g, m, hal, /Cast Sol Ring from exile \(fetch counter\)/);
  return [p.ok && bf(g, 'Sol Ring') && (!mem || inEx(g, 'Memnite')) && (!p.qs.length || legalQs(p.qs)), 'Sol Ring (noncreature) is cast from exile with mana of any color; the Memnite stays', `${p.why || ''} bf ${g.battlefield.map(x => x.card.name)}`];
});

// ============ 4. Tinybones, Bauble Burglar: an opponent's discard is exiled with a stash counter; played only in YOUR turn, any mana type ============
run('Tinybones, Bauble Burglar', (g, os, m) => {
  if (!os.length) return { na: 'needs an opponent to discard' };
  const tb = put(g, 'Tinybones, Bauble Burglar'), foe = os[0]; foe.hand = [inst(foe, 'Serra Angel'), inst(foe, 'Serra Angel')]; const hy = hand(g, 'Hymn to Tourach');
  const r0 = seated(m) ? asPerson(g, () => G.castCard(g, hy)) : { r: G.castCard(g, hy), qs: [] };
  const st = g.exile.concat(foe.exile).filter(i => i.exCtr === 'stash');
  if (st.length !== 2 || foe.graveyard.some(i => i.card.name === 'Serra Angel') || !st.every(i => i.foreign && i.fOwner === foe && i.anyMana)) return [false, 'both discards are exiled with stash counters (foreign, any mana, owner kept)', `stash ${st.length} ${names(foe.graveyard)}`];
  const c = st[0], holderEx = st.every(i => G.permitMatch(g, i, 'spell', 'exile'));
  g.activeTurn = false; const off = G.castBlocked(g, c), why = G.permitWhy(g, c, 'spell'); g.activeTurn = true;
  if (!holderEx || !off || !/only during your turn/.test(why || '')) return [false, 'playable in your turn, blocked in theirs ("only during your turn")', `match ${holderEx} off ${off} why ${why}`];
  const p = playIt(g, m, tb, /Cast Serra Angel from exile \(stash counter\)/); const perm = g.battlefield.find(q => q.card.name === 'Serra Angel');
  return [p.ok && !!perm && perm.owner === foe && (!p.qs.length || legalQs(p.qs)), 'cast with any mana in your turn; the Angel is owned by the player it was discarded from', `${p.why || ''} owner ${perm && perm.owner && perm.owner.pid}`];
});

// ============ 5. Zul Ashur, Lich Lord: {T}: you may cast target Zombie creature card from your graveyard this turn (a temporary permit for THAT card) ============
run('Zul Ashur, Lich Lord', (g, os, m) => {
  const z = put(g, 'Zul Ashur, Lich Lord'); const reg = inst(g, 'Rotting Regisaur'), reg2 = inst(g, 'Rotting Regisaur'); g.graveyard.push(reg, reg2);
  const before = !!G.permitMatch(g, reg, 'spell', 'graveyard') || G.yardCastable(g, reg);
  let qs = [];
  if (seated(m)) { const e = entry(g, z, /cast target Zombie/); if (!e || !e.ok) return [false, 'the menu entry is usable', e && e.why]; const r = asPerson(g, () => G.useAbility(g, z, e.i)); qs = r.qs; } else G.useAbilities(g);
  const granted = g.graveyard.filter(i => G.permitMatch(g, i, 'spell', 'graveyard'));
  if (before || granted.length !== 1 || !z.tapped) return [false, 'Zul taps and exactly one Zombie card gets the permission', `before ${before} granted ${granted.length} tapped ${z.tapped}`];
  const ok = seated(m) ? !!asPerson(g, () => G.castCard(g, granted[0])).r : (auto(g), true);
  return [ok && g.battlefield.filter(q => q.card.name === 'Rotting Regisaur').length === 1 && g.graveyard.length === 1 && !G.permitMatch(g, g.graveyard[0], 'spell', 'graveyard') && legalQs(qs), 'one Zombie is cast from the graveyard, the other gets no permission', `bf ${g.battlefield.map(q => q.card.name)} gy ${g.graveyard.length}`];
});

// ============ 6. Gravecrawler: cast from the graveyard as long as you control a Zombie (the permission is on the card, in the graveyard) ============
run('Gravecrawler', (g, os, m) => {
  const gc = inst(g, 'Gravecrawler'); g.graveyard.push(gc);
  const none = !G.yardCastable(g, gc) && /Zombie/.test(G.permitWhy(g, gc, 'spell') || ''); auto(g); const stayed = g.graveyard.includes(gc);
  put(g, 'Rotting Regisaur'); G.touch(g); const yes = G.yardCastable(g, gc); let qs = [];
  if (seated(m)) { const r = asPerson(g, () => G.castCard(g, gc)); qs = r.qs; } else auto(g);
  return [none && stayed && yes && bf(g, 'Gravecrawler') && legalQs(qs), 'no Zombie: greyed with the reason and not cast; with a Zombie it is cast from the graveyard (person: castCard; autopilot: its turn)', `none ${none} stayed ${stayed} yes ${yes} bf ${g.battlefield.map(q => q.card.name)}`];
});

// ============ 7. Exploration Broodship (8+ charge): once a turn a permanent spell from the graveyard, sacrificing a land ============
run('Exploration Broodship', (g, os, m) => {
  const s = put(g, 'Exploration Broodship'); G.addCounters(g, s, 'charge', 8, [], s); const t = inst(g, 'Grave Titan'), d2 = inst(g, 'Shivan Dragon'); g.graveyard.push(t, d2);
  const n0 = g.battlefield.filter(p => p.asLand).length; let qs = [];
  if (seated(m)) { const ok1 = G.yardCastable(g, t); const r = asPerson(g, () => G.castCard(g, t)); qs = r.qs; if (!ok1 || !r.r) return [false, 'a person can cast it from the graveyard', `ok1 ${ok1}`]; } else auto(g);
  const second = G.yardCastable(g, d2), why = G.permitWhy(g, d2, 'spell');
  return [bf(g, 'Grave Titan') && g.battlefield.filter(p => p.asLand).length === n0 - 1 && !second && (!seated(m) ? true : /already used this turn/.test(why || '')) && legalQs(qs), 'the Titan is cast from the graveyard, a land is sacrificed, a second spell is refused ("already used this turn")', `lands ${n0}->${g.battlefield.filter(p => p.asLand).length} second ${second} ${why}`];
});
run('Exploration Broodship', (g, os, m) => {
  const s = put(g, 'Exploration Broodship'); const t = inst(g, 'Grave Titan'); g.graveyard.push(t);
  return [!G.yardCastable(g, t), 'below 8 charge counters the permission is not there (the static is level-gated)', ''];
}, ['practice']);

// ============ 8. homeOwner: Court of Locthwain / Brainstealer Dragon: an opponent's land played from exile belongs to that opponent ============
for (const [card, from] of [['Court of Locthwain', 'oppTop'], ['Brainstealer Dragon', 'eachOppTop']]) run(card, (g, os, m) => {
  if (!os.length) return { na: 'needs an opponent library' };
  const h = put(g, card); os.forEach(o => o.library.unshift(inst(o, 'Plains')));
  const ev = []; if (seated(m)) asPerson(g, () => G.applyEffects(g, [{ type: 'heldExile', from, anyMana: true }], h, ev, null)); else G.applyEffects(g, [{ type: 'heldExile', from, anyMana: true }], h, ev, null);
  const held = g.exile.filter(i => i.heldBy === h.iid && i.card.a.isLand); if (!held.length) return [false, 'the land is exiled with it', ''];
  const c = held[0], own = c.fOwner; const p = playIt(g, m, h, new RegExp('Play Plains from among the cards exiled with ' + card)); const perm = g.battlefield.find(q => q.inst === c);
  if (!p.ok || !perm) return [false, 'the land is played', p.why];
  G.leavePerm(g, perm, [], 'graveyard'); G.flushLeaves(g, []);
  return [!!own && perm.owner === own && own.graveyard.includes(c) && !g.graveyard.includes(c), 'the land is owned by its real owner (a Pod\'s third opponent too) and goes to that graveyard', `owner ${perm.owner && perm.owner.pid} want ${own && own.pid}`];
});

// ============ 9. Brazen Borrower: the priority sheet lists the flash creature and Petty Theft once each (distinct names); the attackers / end-step window offers both ============
run('Brazen Borrower', (g, os, m) => {
  if (!os.length) return { na: 'an opponent\'s turn needs an opponent' };
  const c = hand(g, 'Brazen Borrower'); const foe = os[0]; g.activeTurn = false; foe.activeTurn = true; put(foe, 'Serra Angel'); G.touch(foe);
  g.opts = Object.assign({}, g.opts, { priority: true, autoPass: 'never' });
  if (!seated(m)) { const open = G.instantWindow(g, [], 'end'); return [open >= 0, 'the autopilot runs the end-step window without a sheet (no crash, no double cast)', `cast ${open}`]; }
  let sheet = null; g.ask = (gg, d) => { if (d.kind === 'priority') { sheet = sheet || d.options.map(o => D.question(gg, d).options[d.options.indexOf(o)].name); return undefined; } return undefined; };
  try { G.priorityRound(g, 'end', []); } finally { g.ask = null; }
  const fronts = (sheet || []).filter(n => /^Brazen Borrower( \/\/ Petty Theft)?$/.test(n)), advs = (sheet || []).filter(n => /Cast Petty Theft \(adventure\)/.test(n));
  // the instant window sheet
  let win = null; const ev = []; g.ask = (gg, d) => { if (d.kind === 'instant') { win = win || { d, names: D.question(gg, d).options.map(o => o.name) }; const pick = d.options.find(o => o.ability && /Petty Theft/.test(o.label)); return pick; } return undefined; };
  let cast; try { cast = G.instantWindow(g, ev, 'end'); } finally { g.ask = null; }
  const adv = g.hand.find(i => i === c && i.temp != null && i.permFrom === 'exile');
  return [!!sheet && fronts.length === 1 && advs.length === 1 && !!win && win.names.some(n => /Cast Petty Theft \(adventure\)/.test(n)) && win.names.filter(n => /^Brazen Borrower( \/\/ Petty Theft)?$/.test(n)).length === 1 && !!adv && cast >= 1,
    'priority sheet: the creature once and "Cast Petty Theft (adventure)" once; the end-step window offers both and picking the Adventure casts it (the card waits in exile)', `sheet ${sheet} win ${win && win.names} adv ${!!adv} cast ${cast}`];
}, ['auto', 'autob', 'seat', 'pod', 'podseat']);

// ============ Goldfish ============
T('goldfish: simulate with every card of the area', () => {
  let ok = true, msg = '';
  try { const r = G.simulate(deck, Object.assign({}, O, { turns: 10 }), 60, 5); ok = !!r; } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('G.simulate: 60 games, no error', ok, msg);
  for (const c of ['Grolnok, the Omnivore', 'Evelyn, the Covetous', 'Haldan, Avid Arcanist', 'Tinybones, Bauble Burglar', 'Zul Ashur, Lich Lord', 'Gravecrawler', 'Exploration Broodship', 'Court of Locthwain', 'Brainstealer Dragon', 'Brazen Borrower']) mark(c, 'goldfish', ok ? 'ok (no crash/hang)' : 'FAIL');
});
T('goldfish scene: Gravecrawler and Grolnok in a single-player game', () => {
  const g = G.newGame(deck, O, 77); clear(g); lands(g, 5); g.activeTurn = true; put(g, 'Rotting Regisaur'); g.graveyard.push(inst(g, 'Gravecrawler'));
  const gr = put(g, 'Grolnok, the Omnivore'); exiled(g, inst(g, 'Wall of Omens'), 'croak'); auto(g);
  check('goldfish: Gravecrawler is cast from the graveyard and Wall of Omens from exile', bf(g, 'Gravecrawler') && bf(g, 'Wall of Omens'), g.battlefield.map(q => q.card.name).join());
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
const remoteDone = (async () => {
  const cases = [
    ['Grolnok, the Omnivore', g => { put(g, 'Grolnok, the Omnivore'); exiled(g, inst(g, 'Wall of Omens'), 'croak'); }, (g, h) => { const e = entry(g, h, /Cast Wall of Omens from exile/); G.useAbility(g, h, e.i); }, 'Grolnok, the Omnivore', g => bf(g, 'Wall of Omens')],
    ['Evelyn, the Covetous', g => { put(g, 'Evelyn, the Covetous'); exiled(g, inst(g, 'Wall of Omens'), 'collection'); }, (g, h) => { const e = entry(g, h, /Cast Wall of Omens from exile/); G.useAbility(g, h, e.i); }, 'Evelyn, the Covetous', g => bf(g, 'Wall of Omens')],
    ['Haldan, Avid Arcanist', g => { put(g, 'Haldan, Avid Arcanist'); exiled(g, inst(g, 'Sol Ring'), 'fetch'); }, (g, h) => { const e = entry(g, h, /Cast Sol Ring from exile/); G.useAbility(g, h, e.i); }, 'Haldan, Avid Arcanist', g => bf(g, 'Sol Ring')],
    ['Zul Ashur, Lich Lord', g => { put(g, 'Zul Ashur, Lich Lord'); g.graveyard.push(inst(g, 'Rotting Regisaur')); }, (g, h) => { const e = entry(g, h, /cast target Zombie/); G.useAbility(g, h, e.i); G.castCard(g, g.graveyard[0]); }, 'Zul Ashur, Lich Lord', g => bf(g, 'Rotting Regisaur')],
    ['Tinybones, Bauble Burglar', g => { const t = put(g, 'Tinybones, Bauble Burglar'); exiled(g, inst(g, 'Serra Angel'), 'stash', { foreign: true, fOwner: null, anyMana: true }); }, (g, h) => { const e = entry(g, h, /Cast Serra Angel from exile \(stash counter\)/); G.useAbility(g, h, e.i); }, 'Tinybones, Bauble Burglar', g => bf(g, 'Serra Angel')],
    ['Court of Locthwain', g => { const h = put(g, 'Court of Locthwain'); const c = inst(g, 'Serra Angel'); c.heldBy = h.iid; c.foreign = true; c.anyMana = true; g.exile.push(c); }, (g, h) => { const e = entry(g, h, /Cast Serra Angel from among the cards exiled with Court of Locthwain/); G.useAbility(g, h, e.i); }, 'Court of Locthwain', g => bf(g, 'Serra Angel')],
    ['Brainstealer Dragon', g => { const h = put(g, 'Brainstealer Dragon'); const c = inst(g, 'Serra Angel'); c.heldBy = h.iid; c.foreign = true; c.anyMana = true; g.exile.push(c); }, (g, h) => { const e = entry(g, h, /Cast Serra Angel from among the cards exiled with Brainstealer Dragon/); G.useAbility(g, h, e.i); }, 'Brainstealer Dragon', g => bf(g, 'Serra Angel')],
    ['Gravecrawler', g => { put(g, 'Rotting Regisaur'); g.graveyard.push(inst(g, 'Gravecrawler')); }, (g, h) => { G.castCard(g, g.graveyard[0]); }, null, g => bf(g, 'Gravecrawler')],
    ['Exploration Broodship', g => { const s = put(g, 'Exploration Broodship'); G.addCounters(g, s, 'charge', 8, [], s); g.graveyard.push(inst(g, 'Grave Titan')); }, (g, h) => { G.castCard(g, g.graveyard[0]); }, null, g => bf(g, 'Grave Titan')],
  ];
  for (const [card, setup, act, holderName, done] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 5); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a); return { gs: [a, b] }; };
      const r = await remote(build, gs => { const g = gs[0], h = holderName ? g.battlefield.find(p => p.card.name === holderName) : null; act(g, h); }, q => 'auto');
      check(`${card} Remote: both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' d0 ' + done(r.devs[0].gs[0]) + ' d1 ' + done(r.devs[1].gs[0]));
      mark(card, 'remote', r.same && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]) ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const [card, half] of [['Brazen Borrower', 'Petty Theft']]) {
    try {
      let seenOpt = null, asked = null, seenInst = null;
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, 2); lands(b, 1); a.activeTurn = false; b.activeTurn = true; hand(a, card); a.opts = Object.assign({}, a.opts, { priority: true, autoPass: 'never' }); put(b, 'Serra Angel'); return { gs: [a, b] }; };
      const answer = q => { const lab = o => (o && (o.name || o.label || (o.card && o.card.name))) || ''; const opts = q.options || []; if (q.kind === 'instant') { asked = q.seat; seenInst = seenInst || opts.map(lab); const o = opts.find(x => /Cast Petty Theft/.test(lab(x))); return o ? (o.k !== undefined ? o.k : o) : 'auto'; } if (q.kind === 'priority') seenOpt = seenOpt || opts.map(lab); return 'auto'; };
      const r = await remote(build, gs => { G.instantWindow(gs[0], [], 'end'); }, answer);
      const g0 = r.devs[0].gs[0], g1 = r.devs[1].gs[0], waits = g => g.hand.some(i => i.card.name.split(' // ')[0] === card && i.temp != null && i.permFrom === 'exile');
      check(`${card} Remote: the end-step window question goes to seat 0's device with both entries; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && asked === 0 && !!seenInst && seenInst.some(l => /Petty Theft \(adventure\)/.test(l)) && seenInst.some(l => /^Brazen Borrower( \/\/ Petty Theft)?$/.test(l)), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' opts ' + seenInst);
      check(`${card} Remote: ${half} was cast and the card waits on an adventure, on both devices`, waits(g0) && waits(g1), `d0 ${waits(g0)} d1 ${waits(g1)}`);
      mark(card, 'remote', r.same && waits(g0) && waits(g1) ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
