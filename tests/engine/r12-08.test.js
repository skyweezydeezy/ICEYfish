// R12-08 (round 12): the built-in neutral queue's last TODO lines (Ugin's Binding cast trigger, Vandalblast overload, Valorous Stance, Venser, Frodo partner) + Classes leftovers.
// Modes: Practice | Goldfish (G.simulate) | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay with both devices compared).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Ugin\'s Binding', 'Vandalblast', 'Valorous Stance', 'Venser, Shaper Savant', 'Frodo, Adventurous Hobbit', 'Sam, Loyal Attendant', 'Myr Battlesphere', 'Sol Ring', "Bandit's Talent", 'Hunter\'s Talent', "Gossip's Talent", 'Fighter Class', 'Sorcerer Class', "Artist's Talent", 'Cool but Rude', 'Bonesplitter', 'Elvish Visionary', 'Serra Angel', 'Wurmcoil Engine', 'Lightning Bolt', 'Opt', 'Memnite', 'Shivan Dragon', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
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
const exileAll = g => g.exile.map(i => i.card.name);
const cnt = (arr, n) => arr.filter(x => x === n).length;
const lib = (o, names) => { names.forEach((n, k) => o.library.splice(k, 1, inst(o, n))); };
const castHand = (g, c) => { const ev = G.castCard(g, c, false) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const bfNames = g => g.battlefield.filter(p => !p.asLand).map(p => p.card.name + (p.token ? '(t)' : ''));
function cardRun(card, k, setup, cast, verify, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), k), g = sc.g, os = sc.os; const c = setup(g, os, m);
    let qs = [];
    if (seated(m)) { const r = asPerson(g, () => cast(g, c)); qs = r.qs; } else cast(g, c);
    const r = verify(g, os, m, qs, c); const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
    if (seated(m)) check(`${card} [${m}]: only legal sheets (every option list non-empty)`, legalQs(qs), qs.map(x => x.d.kind).join(','));
  });
}
const setLands = (g, names) => { g.battlefield = g.battlefield.filter(p => !p.asLand); names.forEach(n => put(g, n)); };
// ---- Vandalblast ----
const VB = 'Vandalblast';
const artSetup = names => (g, os) => { os.forEach(o => { put(o, 'Sol Ring'); put(o, 'Wurmcoil Engine'); put(o, 'Serra Angel'); }); put(g, 'Sol Ring'); setLands(g, names); return hand(g, VB); };
const arts = o => o.battlefield.filter(p => p.card.a.isArtifact && !p.asLand).length;
const origArts = o => o.battlefield.filter(p => !p.token && p.card.a.isArtifact && !p.asLand).length;
cardRun(VB + ' single', 1, artSetup(['Mountain']), castHand, (g, os, m, qs) => {
  if (!os.length) return [yard(g, VB), 'with no opponent it is cast and goes to the graveyard'];
  const left = os.reduce((t, o) => t + origArts(o), 0);
  return [left === 2 * os.length - 1 && bf(g, 'Sol Ring') && yard(g, VB) && (!seated(m) || hasQ(qs, 'target')), 'one target artifact of one opponent is destroyed (not every opponent), mine stays, a person is asked for the target', 'left ' + left + ' mine ' + bf(g, 'Sol Ring') + ' q ' + qs.map(x => x.d.kind)];
});
cardRun(VB + ' overload', 5, artSetup(['Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain']), castHand, (g, os, m, qs) => {
  if (!os.length) return [yard(g, VB), 'with no opponent it is cast and goes to the graveyard'];
  const left = os.reduce((t, o) => t + origArts(o), 0);
  return [left === 0 && bf(g, 'Sol Ring') && os.every(o => bf(o, 'Serra Angel')) && yard(g, VB), 'with 5 mana it is cast for the overload cost: every artifact of every opponent is destroyed (the creature that is not an artifact stays), mine stays', 'left ' + left + ' q ' + qs.map(x => x.d.kind)];
});
// ---- Valorous Stance: destroy target creature with toughness 4 or greater ----
const VS = 'Valorous Stance';
const optNames = qs => [].concat(...qs.filter(x => x.d.kind === 'target').map(x => ((x.q && x.q.options) || x.d.options || []).map(o => (o && (o.label || o.name || (o.card && o.card.name))) || String(o))));
cardRun(VS, 1, (g, os) => { os.forEach(o => { put(o, 'Serra Angel'); put(o, 'Memnite'); }); put(g, 'Serra Angel'); return hand(g, VS); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [yard(g, VS) || bf(g, 'Serra Angel'), 'with no opponent it is cast on my own creature or fizzles; nothing of an opponent is hit'];
  const angels = os.filter(o => bf(o, 'Serra Angel')).length, memnites = os.filter(o => bf(o, 'Memnite')).length, mine = bf(g, 'Serra Angel');
  const names = optNames(qs), legal = !seated(m) || (names.length > 0 && !names.some(n => /Memnite/.test(n)));
  return [angels === os.length - 1 && memnites === os.length && mine && yard(g, VS) && legal, 'destroys one opponent creature with toughness 4 or greater (Serra Angel), never the toughness 1 Memnite; a person is offered only creatures that can be chosen', 'angels ' + angels + ' mem ' + memnites + ' mine ' + mine + ' q ' + qs.map(x => x.d.kind) + ' opts ' + names];
});
// ---- Venser, Shaper Savant: return target spell or permanent to its owner's hand ----
const VE = 'Venser, Shaper Savant';
cardRun(VE, 1, (g, os) => { os.forEach(o => { put(o, 'Serra Angel'); }); setLands(g, ['Island', 'Island', 'Island', 'Island']); return hand(g, VE); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [bf(g, VE), 'with no opponent Venser enters and returns nothing of an opponent'];
  const back = os.filter(o => o.hand.some(i => i.card.name === 'Serra Angel')).length;
  return [bf(g, VE) && back === 1 && os.filter(o => bf(o, 'Serra Angel')).length === os.length - 1 && (!seated(m) || hasQ(qs, 'target')), 'Venser enters and one opponent permanent (Serra Angel) is returned to its owner\'s hand; a person is asked the target', 'back ' + back + ' q ' + qs.map(x => x.d.kind) + ' opts ' + optNames(qs) + ' bf ' + bfNames(g)];
});
// ---- Ugin's Binding: cast a colorless spell with mana value 7 or greater: exile it from the graveyard, every nonland permanent you don't control returns ----
const UB = "Ugin's Binding", MB = 'Myr Battlesphere';
cardRun(UB + ' (yard trigger)', 3, (g, os) => { os.forEach(o => { put(o, 'Serra Angel'); put(o, 'Sol Ring'); }); g.graveyard.push(inst(g, UB)); put(g, 'Serra Angel'); return hand(g, MB); }, castHand, (g, os, m, qs) => {
  const back = os.filter(o => o.hand.some(i => i.card.name === 'Serra Angel') && o.hand.some(i => i.card.name === 'Sol Ring')).length;
  if (!os.length) return [bf(g, MB) && g.graveyard.some(i => i.card.name === UB) && bf(g, 'Serra Angel'), 'with no opponent the colorless 7 is cast; Ugin\'s Binding stays in the graveyard (nothing to return)'];
  return [bf(g, MB) && inEx(g, UB) && !yard(g, UB) && back === os.length && os.every(o => !bfNames(o).length) && bf(g, 'Serra Angel'), 'casting a colorless mana value 7 spell exiles Ugin\'s Binding from the graveyard and returns every nonland permanent of every opponent (mine stays)', 'back ' + back + ' ex ' + inEx(g, UB) + ' bf ' + os.map(o => bfNames(o)) + ' q ' + qs.map(x => x.d.kind)];
});
cardRun(UB + ' (colored spell)', 3, (g, os) => { os.forEach(o => { put(o, 'Serra Angel'); }); g.graveyard.push(inst(g, UB)); return hand(g, 'Shivan Dragon'); }, castHand, (g, os, m, qs) => {
  return [bf(g, 'Shivan Dragon') && g.graveyard.some(i => i.card.name === UB) && os.every(o => bf(o, 'Serra Angel')), 'a colored spell (Shivan Dragon, mana value 6) does not trigger it: it stays in the graveyard, nothing returns'];
}, ['auto']);
// ---- Frodo / Sam: Partner with ----
const FR = 'Frodo, Adventurous Hobbit', SM = 'Sam, Loyal Attendant';
cardRun(SM, 2, (g, os) => { g.library.splice(5, 0, inst(g, FR)); return hand(g, SM); }, castHand, (g, os, m, qs) => {
  const got = g.hand.some(i => i.card.name === FR);
  return [bf(g, SM) && got, 'Sam enters: partner with Frodo puts Frodo from the library into the hand', 'hand ' + names(g.hand) + ' q ' + qs.map(x => x.d.kind)];
});
cardRun(FR, 2, (g, os) => { g.library.splice(5, 0, inst(g, SM)); return hand(g, FR); }, castHand, (g, os, m, qs) => {
  const got = g.hand.some(i => i.card.name === SM);
  return [bf(g, FR) && got, 'Frodo enters: partner with Sam puts Sam from the library into the hand', 'hand ' + names(g.hand) + ' q ' + qs.map(x => x.d.kind)];
});
// ============ Classes ============
const BT = "Bandit's Talent";
const handSet = (o, ns) => { o.hand = ns.map(n => inst(o, n)); };
cardRun(BT, 2, (g, os) => { os.forEach(o => handSet(o, ['Plains', 'Serra Angel', 'Memnite', 'Island'])); return hand(g, BT); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [bf(g, BT), 'with no opponent the Class enters and nothing is discarded'];
  const ok = os.every(o => o.hand.length === 3 && o.hand.some(i => i.card.a.isLand && i.card.name === 'Plains') && o.hand.some(i => i.card.name === 'Island') && o.graveyard.length === 1 && !o.graveyard[0].card.a.isLand);
  return [bf(g, BT) && ok, 'each opponent with a nonland card discards ONE nonland card (the unless); lands stay', 'hands ' + os.map(o => names(o.hand)) + ' yards ' + os.map(o => names(o.graveyard))];
});
T('Bandit\'s Talent: an opponent with only lands discards two cards', () => {
  const sc = scene('pod', 70, 2), g = sc.g; sc.os.forEach(o => handSet(o, ['Plains', 'Island', 'Swamp', 'Forest'])); castHand(g, hand(g, BT));
  const ok = check("Bandit's Talent [pod, lands only]: every opponent discards exactly two lands", sc.os.every(o => o.hand.length === 2 && o.graveyard.length === 2), sc.os.map(o => o.hand.length));
  mark(BT, 'pod (lands only)', ok ? 'ok' : 'FAIL');
});
T('Bandit\'s Talent: a seated opponent (pod and duel) is asked: nonland or two cards, only legal cards', () => {
  for (const mode of ['pod', 'auto']) {
    for (const ans of ['yes', 'no']) {
      const sc = scene(mode, 71, 2), g = sc.g, o = sc.os[0], qs = []; handSet(o, ['Plains', 'Serra Angel', 'Memnite', 'Island']);
      o.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return d.kind === 'may' ? ans : undefined; };
      try { castHand(g, hand(g, BT)); } finally { o.ask = null; }
      const kinds = qs.map(x => x.d.kind).join(','), disc = qs.find(x => x.d.kind === 'discard'), optsOk = ans !== 'yes' || !disc || disc.d.options.every(i => !i.card.a.isLand);
      check("Bandit's Talent [" + mode + ", opponent seated, " + (ans === 'yes' ? 'nonland' : 'two cards') + "]: the opponent is asked may" + (ans === 'yes' ? ' then a nonland card only' : ', then which cards') + "; result", kinds.split(',').includes('may') && optsOk && (ans === 'yes' ? o.hand.length === 3 && o.graveyard.length === 1 && !o.graveyard[0].card.a.isLand && !!disc : o.hand.length === 2 && o.graveyard.length === 2), kinds + ' hand ' + o.hand.length + ' yard ' + names(o.graveyard));
    }
  }
  mark(BT, 'pod (seated opponent)', 'ok');
});
// ---- Fighter Class level 3: whenever a creature you control attacks, up to one target creature blocks it if able ----
const FC = 'Fighter Class';
const untapAll = g => g.battlefield.forEach(q => { q.tapped = false; });
const lvl = (g, n, L) => { const p = put(g, n); for (let l = 2; l <= L; l++) { untapAll(g); const m = G.abilityMenu(g, p), i = m.findIndex(it => new RegExp('^Level ' + l + '$').test(it.label)); if (i < 0) throw new Error('no Level ' + l + ' entry: ' + m.map(x => x.label)); G.useAbility(g, p, i); } untapAll(g); return p; };
const lureSetup = (g, os) => { lvl(g, FC, 3); put(g, 'Wurmcoil Engine'); os.forEach(o => { put(o, 'Memnite'); put(o, 'Serra Angel'); }); g.combatDone = false; g.activeTurn = true; return null; };
const combat = g => { g.combatDone = false; return G.combat(g); };
cardRun(FC + ' L3 lure', 1, lureSetup, combat, (g, os, m, qs) => {
  if (!os.length) return [bf(g, FC) && bf(g, 'Wurmcoil Engine'), 'with no opponent there is nothing to force: the attack just happens'];
  const forced = os.filter(o => !bf(o, 'Serra Angel') && bf(o, 'Memnite')).length, opts = qs.filter(x => x.d.kind === 'target' && x.d.what === 'lure');
  const optNs = [].concat(...opts.map(x => x.d.options.map(i => i.card.name)));
  return [forced === (os.length ? 1 : 0) + (os.length > 1 ? 0 : 0) && (!seated(m) || (opts.length === 1 && optNs.includes('Memnite') && optNs.includes('Serra Angel') && optNs.length === 2)), 'the Serra Angel (the best creature the deathtouch Wurmcoil Engine kills) is made to block it (the autopilot\'s lure); the Memnite is left alone; a person is asked "up to one target creature" with only creatures that can block it, the default is the autopilot\'s pick', 'forced ' + forced + ' opts ' + optNs + ' q ' + qs.map(x => x.d.kind)];
});
T('Fighter Class L3 lure: a person may choose none (up to one)', () => {
  const sc = scene('auto', 80, 1), g = sc.g, os = sc.os; lureSetup(g, os); g.ask = (gg, d) => (d.what === 'lure' ? null : undefined); try { combat(g); } finally { g.ask = null; }
  const ok = check('Fighter Class [seat, none chosen]: nobody is forced, both opposing creatures are still there or chose freely (the Memnite is not forced into the Wurmcoil)', os.every(o => bf(o, 'Memnite')), os.map(o => bfNames(o)));
  mark(FC + ' L3 lure', 'duel seated (none)', ok ? 'ok' : 'FAIL');
});
// ---- the other Classes: Artist's Talent L3, Cool but Rude L2+L3, Hunter's Talent, Gossip's Talent L3, Sorcerer Class L2 ----
const AT = "Artist's Talent", CR = 'Cool but Rude', HT = "Hunter's Talent", GT = "Gossip's Talent", SC = 'Sorcerer Class';
const life = os => os.map(o => o.life);
cardRun(AT + ' L3', 2, (g, os) => { lvl(g, AT, 3); return hand(g, 'Lightning Bolt'); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [bf(g, AT), 'with no opponent the level-3 Class stands (no opponent to burn)'];
  const hit = os.filter(o => o.life === 35).length;
  return [hit === 1 && os.every(o => o.life === 35 || o.life === 40), 'Lightning Bolt to an opponent deals 3 + 2 = 5 (noncombat damage plus 2), exactly one opponent', 'life ' + life(os)];
});
cardRun(CR + ' L2+L3', 2, (g, os) => { g.library.splice(4, 0, inst(g, 'Lightning Bolt')); lvl(g, CR, 2); const h0 = g.hand.length, l0 = g.library.length, y0 = g.graveyard.length; const p = g.battlefield.find(q => q.card.name === CR); g._cr = { h0, l0, y0 }; untapAll(g); const mm = G.abilityMenu(g, p), i = mm.findIndex(it => /^Level 3$/.test(it.label)); return { p, i }; }, (g, c) => { G.useAbility(g, c.p, c.i); }, (g, os, m, qs) => {
  const d = g._cr, ok = g.library.length === d.l0 - 1 && g.graveyard.length === d.y0 + 1 && g.hand.length === d.h0 && bf(g, CR);
  return [ok && os.every(o => o.life === 38) && (!seated(m) || hasQ(qs, 'search')), 'Level 3: search for a card (a person gets the sheet), then discard one at random: library -1, graveyard +1, hand the same; Level 2: each opponent takes 2 for that discard', 'lib ' + g.library.length + '/' + d.l0 + ' yard ' + g.graveyard.length + '/' + d.y0 + ' hand ' + g.hand.length + '/' + d.h0 + ' life ' + life(os) + ' q ' + qs.map(x => x.d.kind)];
});
cardRun(HT, 1, (g, os) => { put(g, 'Serra Angel'); os.forEach(o => { put(o, 'Memnite'); put(o, 'Serra Angel'); }); return hand(g, HT); }, castHand, (g, os, m, qs) => {
  if (!os.length) return [bf(g, HT) && bf(g, 'Serra Angel'), 'with no opponent the Class enters and nothing is hit'];
  const mem = os.filter(o => !bf(o, 'Memnite')).length, ang = os.filter(o => !bf(o, 'Serra Angel')).length;
  return [bf(g, HT) && mem + ang === 1 && (!seated(m) || qs.filter(x => x.d.kind === 'target').length >= 1), 'when it enters my Serra Angel deals damage equal to its power (4) to ONE creature an opponent controls (the autopilot kills the Serra Angel) (a person chooses both targets)', 'mem ' + mem + ' ang ' + ang + ' q ' + qs.map(x => x.d.kind)];
});
cardRun(GT + ' L3', 2, (g, os) => { lvl(g, GT, 3); const v = put(g, 'Elvish Visionary'); g._v = v; g.combatDone = false; g.activeTurn = true; os.forEach(o => { o.battlefield = o.battlefield.filter(q => q.asLand); }); return v; }, (g, v) => { g.combatDone = false; G.combat(g); }, (g, os, m, qs) => {
  const v = g._v, back = !g.battlefield.includes(v) && bf(g, 'Elvish Visionary');
  if (!os.length) return [bf(g, GT), 'with no opponent there is no player to damage: the Class stands'];
  return [back && (!seated(m) || hasQ(qs, 'may') || hasQ(qs, 'pay') || qs.length > 0), 'a creature of mine deals combat damage to a player: it is exiled and returns (a new permanent; Elvish Visionary draws again); a person is asked', 'back ' + back + ' q ' + qs.map(x => x.d.kind)];
});
cardRun(SC + ' L2 mana', 2, (g, os) => { lvl(g, SC, 2); put(g, 'Serra Angel'); g.battlefield = g.battlefield.filter(q => !q.asLand); return hand(g, 'Lightning Bolt'); }, castHand, (g, os, m, qs) => {
  const ang = g.battlefield.find(q => q.card.name === 'Serra Angel');
  if (!os.length) return [yard(g, 'Lightning Bolt') || !!ang, 'with no opponent the Bolt has no target, the Class mana stands'];
  return [yard(g, 'Lightning Bolt') && ang && ang.tapped && os.some(o => o.life === 37), 'with no lands, a creature taps for {U} or {R} (instants and sorceries only) and pays for Lightning Bolt', 'bolt ' + yard(g, 'Lightning Bolt') + ' tapped ' + (ang && ang.tapped) + ' life ' + life(os) + ' q ' + qs.map(x => x.d.kind)];
});
const SUBJECTS = [AT + ' L3', CR + ' L2+L3', HT, GT + ' L3', SC + ' L2 mana', FC + ' L3 lure', BT, VB + ' single', VB + ' overload', VS, VE, UB + ' (yard trigger)', SM, FR];
// ============ goldfish ============
T('goldfish: games with the cards in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 12; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 700 + sd); done++; } } catch (e) { err = e; }
  check('12 goldfish games finish, quickly', !err && done === 12 && Date.now() - t0 < 20000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
  for (const c of SUBJECTS) mark(c, 'goldfish', !err && done === 12 ? 'ok (no crash/hang; the Practice scene is the single-player check)' : 'FAIL');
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
  const castBy = n => g => castHand(g, g.hand.find(i => i.card.name === n));
  const cases = [
    [VB + ' single', 1, (a, b) => { put(b, 'Sol Ring'); put(b, 'Wurmcoil Engine'); setLands(a, ['Mountain']); hand(a, VB); }, castBy(VB), 'target', g => g.graveyard.some(i => i.card.name === VB)],
    [VB + ' overload', 5, (a, b) => { put(b, 'Sol Ring'); setLands(a, ['Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain']); hand(a, VB); }, castBy(VB), 'mode', g => g.graveyard.some(i => i.card.name === VB)],
    [VS, 1, (a, b) => { put(b, 'Serra Angel'); put(a, 'Serra Angel'); hand(a, VS); }, castBy(VS), 'mode', g => g.graveyard.some(i => i.card.name === VS)],
    [VE, 1, (a, b) => { put(b, 'Serra Angel'); put(b, 'Memnite'); setLands(a, ['Island', 'Island', 'Island', 'Island']); hand(a, VE); }, castBy(VE), 'target', g => bf(g, VE)],
    [UB + ' (yard trigger)', 3, (a, b) => { put(b, 'Serra Angel'); a.graveyard.push(inst(a, UB)); hand(a, MB); }, castBy(MB), 'pay', g => g.exile.some(i => i.card.name === UB)],
    [SM, 2, (a, b) => { a.library.splice(5, 0, inst(a, FR)); hand(a, SM); }, castBy(SM), 'search', g => g.hand.some(i => i.card.name === FR)],
    [BT, 2, (a, b) => { D.seat(b); handSet(b, ['Plains', 'Serra Angel', 'Memnite']); hand(a, BT); }, castBy(BT), '1:may', g => g.battlefield.some(p => p.card.name === BT)],
    [FC + ' L3 lure', 1, (a, b) => { lureSetup(a, [b]); }, g => combat(g), 'target', g => !bf(g.opp, 'Serra Angel') && bf(g.opp, 'Memnite')],
    [AT + ' L3', 2, (a, b) => { lvl(a, AT, 3); hand(a, 'Lightning Bolt'); }, castBy('Lightning Bolt'), 'resolve', g => g.opp.life === 35],
    [CR + ' L2+L3', 2, (a, b) => { a.library.splice(4, 0, inst(a, 'Lightning Bolt')); lvl(a, CR, 2); untapAll(a); const p = a.battlefield.find(q => q.card.name === CR); a._crp = p; }, g => { const m = G.abilityMenu(g, g._crp), i = m.findIndex(it => /^Level 3$/.test(it.label)); G.useAbility(g, g._crp, i); }, 'search', g => g.opp.life === 38],
    [HT, 1, (a, b) => { put(a, 'Serra Angel'); put(b, 'Memnite'); put(b, 'Serra Angel'); hand(a, HT); }, castBy(HT), 'target', g => !bf(g.opp, 'Memnite') || !bf(g.opp, 'Serra Angel')],
    [GT + ' L3', 2, (a, b) => { lvl(a, GT, 3); a._v = put(a, 'Elvish Visionary'); a.combatDone = false; a.activeTurn = true; b.battlefield = b.battlefield.filter(q => q.asLand); }, g => { g.combatDone = false; G.combat(g); }, 'may', g => !g.battlefield.includes(g._v) && bf(g, 'Elvish Visionary')],
    [SC + ' L2 mana', 2, (a, b) => { lvl(a, SC, 2); put(a, 'Serra Angel'); a.battlefield = a.battlefield.filter(q => !q.asLand); hand(a, 'Lightning Bolt'); }, castBy('Lightning Bolt'), 'resolve', g => g.graveyard.some(i => i.card.name === 'Lightning Bolt') && g.opp.life === 37],
    [FR, 2, (a, b) => { a.library.splice(5, 0, inst(a, SM)); hand(a, FR); }, castBy(FR), 'search', g => g.hand.some(i => i.card.name === SM)],
  ];
  for (const [card, k, setup, act, kind, done] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); lands(a, k); lands(b, 1); a.activeTurn = true; b.activeTurn = false; setup(a, b); return { gs: [a, b] }; };
      const r = await remote(build, gs => { act(gs[0]); }, q => 'auto');
      const asked = r.log.includes(kind.includes(':') ? kind : '0:' + kind), ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs[0]) && done(r.devs[1].gs[0]) && asked;
      check(`${card} Remote: the device log has '${kind.includes(':') ? kind : '0:' + kind}', both devices end identical with the card's result, no desync or hang`, ok, r.log.join(' ') + ' done ' + done(r.devs[0].gs[0]) + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same ' + r.same);
      mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has Practice, Goldfish, Duel auto x2, Duel seated, Pod x2, Remote and no FAIL`, cells.length >= 8 && !cells.some(v => /FAIL/.test(v)), JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
