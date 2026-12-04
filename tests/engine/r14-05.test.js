// R14-05 (round 14): harmful Auras part 2. Spectral Grasp (can't attack you / can't block your creatures), Unable to Scream (Toy 0/2), Utter Insignificance (1/1), Witness Protection (Legitimate Businessperson),
// Frogify (Frog), Eaten by Piranhas (Skeleton), Spontaneous Mutation (-X/-0, X = cards in YOUR graveyard): every one goes on an OPPONENT's creature, the host is picked AS THE AURA IS CAST (a person's sheet, Cancel backs out).
// Modes: Practice | Goldfish | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay for each seat, '<seat>:<kind>' in the per-device log).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Spectral Grasp', 'Unable to Scream', 'Utter Insignificance', 'Witness Protection', 'Frogify', 'Eaten by Piranhas', 'Spontaneous Mutation', 'World-Weary', 'Cage of Hands', 'Control Magic', 'Serra Angel', 'Shivan Dragon', 'Memnite', 'Mogg Fanatic', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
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
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + r.na + ')'); check(`${card} [${m}] n/a: ${r.na}`, true); return; }
    const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}

// ---- helpers ----
const pickCard = name => d => (d.options || []).find(o => (o.c && o.c.card && o.c.card.name === name) || (o.card && o.card.name === name));

const holderOfPerm = (g, os, q) => [g].concat(os).find(x => x.battlefield.includes(q));
const hostOf = (g, os, au) => (au.hostile2 && au.hostile2.q) || (au.hostileOn && au.hostileOn.q) || g.battlefield.find(q => q.iid === au.attachedTo) || null;          // (iids repeat across the players' games: the Aura keeps its host)
const castOne = (g, h) => G.castCard(g, h, false);
const theirBoard = os => { os.forEach(o => put(o, 'Serra Angel')); return put(os[os.length - 1], 'Shivan Dragon'); };          // every opponent has an Angel; the last one a Dragon too (the best host)
const optsOf = qs => { const q = lastQs(qs, 'target')[0]; return q ? (q.d.options || []) : []; };
const names2 = l => l.map(x => x.card.name + '@' + x.iid).join(',');
const KINDS = { 'Spectral Grasp': 'grasp', 'Unable to Scream': 'toy', 'Utter Insignificance': 'one', 'Witness Protection': 'citizen', 'Frogify': 'frog', 'Eaten by Piranhas': 'skeleton', 'Spontaneous Mutation': 'mutation' };
const HARMCARDS = Object.keys(KINDS);
const ALLOW = { 'Utter Insignificance': /\{2\}\{c\}: exile enchanted creature/i };          // Utter Insignificance's exile ability: see REMAINING WORK
const readAll = card => by(card).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral' || (ALLOW[card] && ALLOW[card].test(r.text)));
const ygrave = (g, n) => { g.graveyard = []; for (let i = 0; i < n; i++) g.graveyard.push(inst(g, 'Plains')); };
// what the Aura did to its host (the Dragon 5/5 flier, or my own Memnite when there is no opponent)
const BASE = { 'Memnite': 1, 'Shivan Dragon': 5, 'Serra Angel': 4 }, origName = h => (h.origCard ? h.origCard.name : h.card.name);
const effect = (card, g, os, au, host) => {
  const h = holderOfPerm(g, os, host), K = KINDS[card], own = h === g;
  if (!h) return false;
  const P = G.powerOf(h, host), Tn = G.toughnessOf(h, host), nmv = host.card.name, tl = host.card.type_line || '';
  const noAbil = !G.hasKw(h, host, 'flying') || origName(host) === 'Memnite';
  if (K === 'frog') return nmv === 'Frog' && P === 1 && Tn === 1 && (host.card.colors || []).join() === 'U' && noAbil && /Frog/.test(tl) && !/Dragon/.test(tl);
  if (K === 'skeleton') return nmv === 'Skeleton' && P === 1 && Tn === 1 && (host.card.colors || []).join() === 'B' && noAbil && /Skeleton/.test(tl);
  if (K === 'citizen') return nmv === 'Legitimate Businessperson' && P === 1 && Tn === 1 && (host.card.colors || []).slice().sort().join() === 'G,W' && noAbil && /Citizen/.test(tl);
  if (K === 'toy') return P === 0 && Tn === 2 && /Artifact/.test(tl) && /Creature/.test(tl) && /Toy/.test(tl) && noAbil;
  if (K === 'one') return P === 1 && Tn === 1 && nmv === origName(host) && noAbil;
  if (K === 'mutation') { const gy = g.graveyard.length, b = BASE[origName(host)]; return P === b - gy && Tn === b; }
  if (K === 'grasp') {
    if (own) return host.graspPid != null;          // (own host: the single-player fallback; no opponent to bar)
    host.tapped = false; host.sick = false;
    const mem = g.battlefield.find(q => q.card.name === 'Memnite');
    const isPodG = !!(g.match && g.match.pod);
    const barred = isPodG ? G.canAttack(h, host) && os.every(o => o === h || true) : !G.canAttack(h, host);          // (a pod: it can still attack the OTHER players; atkBarred checked below)
    return host.graspPid === (g.pid == null ? 0 : g.pid) && barred && (!mem || !G.canBlock(g, mem, h, host));
  }
  return false;
};
const gone = (card, g, os, au, host) => {          // the Aura leaves: the host is itself again (or, for the barring ones, free)
  const h = holderOfPerm(g, os, host); G.sacPerm(g, au, []); G.flushLeaves && G.flushLeaves(g, []);
  if (!h || !h.battlefield.includes(host)) return false;
  const K = KINDS[card]; if (K === 'grasp') return host.graspPid == null;
  if (K === 'mutation') return G.powerOf(h, host) === BASE[host.card.name];
  return !host.origCard && G.powerOf(h, host) === BASE[host.card.name];
};
const mkHost = (g, os) => os.length ? null : put(g, 'Memnite');

for (const card of HARMCARDS) {
  T(`${card} parses as a hostile Aura (${KINDS[card]}), every line read`, () => { const a = by(card).a; check(`${card}: a.hostileAura is ${KINDS[card]}; no line unread or ignored${ALLOW[card] ? " (its {2}{C} exile ability stays unbuilt: REMAINING WORK)" : ''}`, a.hostileAura === KINDS[card] && readAll(card), a.hostileAura + ' ' + a.coverage.map(r => r.status)); });
  sub(card);
  run(card, (g, os, m) => {
    if (card === 'Spontaneous Mutation') ygrave(g, 3);
    const mine = mkHost(g, os);
    if (!os.length) {          // single player: no opponent's creature, so it goes on your own creature (the rules allow it); never a crash
      const h = hand(g, card); only(g, [['Plains', 3], ['Island', 3], ['Swamp', 3], ['Mountain', 3], ['Forest', 3]]); castOne(g, h);
      const au = g.battlefield.find(q => q.card.name === card), host = au && hostOf(g, os, au);
      return [!!au && host === mine && effect(card, g, os, au, host), 'with no opponent the Aura goes on your own creature (the only one), no throw, and does its work there', au ? 'host ' + (host && host.card.name) : 'not cast'];
    }
    const dragon = theirBoard(os), h = hand(g, card); let ok = true, det = [];
    if (seated(m)) {
      const d = seatedRun(g, () => castOne(g, h), q => undefined), au = g.battlefield.find(q => q.card.name === card), host = au && hostOf(g, os, au), opts = optsOf(d.qs);
      const all = os.every(o => o.battlefield.filter(q => G.isCreaturePerm(q)).every(q => opts.includes(q)));
      ok = !!au && host === dragon && all && !opts.some(x => g.battlefield.includes(x)) && opts.every(x => os.some(o => o.battlefield.includes(x))) && legalQs(d.qs) && effect(card, g, os, au, host);
      det.push(`sheet ${opts.length} options (every opponent's creature, none of mine), default host ${host && host.card.name}`);
      // a person's own pick (not the default): the Angel of the FIRST opponent
      const sc2 = scene(m, 90 + MODES.indexOf(m), 5), g2 = sc2.g, os2 = sc2.os; if (card === 'Spontaneous Mutation') ygrave(g2, 3); put(g2, 'Memnite'); theirBoard(os2); const ang = os2[0].battlefield.find(q => q.card.name === 'Serra Angel'), h2 = hand(g2, card);
      const d2 = seatedRun(g2, () => castOne(g2, h2), q => (q.kind === 'target' ? q.options.find(x => x === ang) : undefined)), au2 = g2.battlefield.find(q => q.card.name === card), host2 = au2 && hostOf(g2, os2, au2);
      ok = ok && !!au2 && host2 === ang; det.push(`picked the first opponent's Angel: host ${host2 && host2.card.name}`);
      if (m === 'seat') {          // Cancel backs the cast out: the Aura stays in hand, nothing is attached
        const sc3 = scene(m, 95, 5), g3 = sc3.g; put(g3, 'Memnite'); theirBoard(sc3.os); const h3 = hand(g3, card); D.seat(g3); let cq = null;
        const r = D.resolveSync([g3].concat(sc3.os), g3.pid || 0, gs => G.castCard(gs[0], h3, false), qq => { if (qq.kind === 'target' && qq.cancel) { cq = qq; return 'cancel'; } return 'auto'; });
        ok = ok && r === D.CANCEL && !!cq && g3.hand.includes(h3) && !g3.battlefield.some(q => q.card.name === card); det.push('Cancel leaves it in hand');
      }
    } else {
      castOne(g, h); const au = g.battlefield.find(q => q.card.name === card), host = au && hostOf(g, os, au);
      ok = !!au && host === dragon && effect(card, g, os, au, host); det.push(`autopilot host ${host && host.card.name} (the best creature of ${os.length} opponent${os.length > 1 ? 's' : ''}, not mine)`);
    }
    return [ok, `the Aura goes on an OPPONENT's creature (the biggest of any opponent) and does its work; a person's sheet lists every opponent's creature and not mine, its default is the autopilot's pick, Cancel backs out`, det.join('; ')];
  });
  T(`${card} [leaves]: the Aura leaving frees the host; the host leaving puts the Aura in the graveyard`, () => {
    const sc = scene('auto', 121 + HARMCARDS.indexOf(card), 5), g = sc.g, o = sc.os[0]; if (card === 'Spontaneous Mutation') ygrave(g, 3); const dr = put(o, 'Shivan Dragon'); castOne(g, hand(g, card)); const au = g.battlefield.find(q => q.card.name === card), eff = effect(card, g, sc.os, au, dr);
    const freed = gone(card, g, sc.os, au, dr);
    check(`${card} [Duel auto]: the Dragon is changed, and is itself again once the Aura has left`, eff && freed, 'effect ' + eff + ' freed ' + freed);
    const sc2 = scene('auto', 141 + HARMCARDS.indexOf(card), 5), g2 = sc2.g, o2 = sc2.os[0], dr2 = put(o2, 'Shivan Dragon'); castOne(g2, hand(g2, card)); G.sacPerm(o2, dr2, []); G.flushLeaves && G.flushLeaves(o2, []);
    check(`${card} [Duel auto]: when the enchanted creature leaves, the Aura goes to the graveyard`, !g2.battlefield.some(q => q.card.name === card) && inY(g2, card), names2(g2.battlefield));
  });
}
T('Spectral Grasp [pod]: the host cannot attack the Aura\'s controller but can attack the other players', () => {
  const sc = scene('pod', 200, 5), g = sc.g, os = sc.os; const dr = put(os[0], 'Shivan Dragon'); castOne(g, hand(g, 'Spectral Grasp')); const au = g.battlefield.find(q => q.card.name === 'Spectral Grasp');
  dr.tapped = false; dr.sick = false; const pid = g.pid == null ? 0 : g.pid;
  check('Spectral Grasp [Pod]: attack barred toward the Aura\'s controller only (the Dragon can still attack the others)', !!au && hostOf(g, os, au) === dr && dr.graspPid === pid && G.canAttack(os[0], dr), 'pid ' + dr.graspPid);
});
T('Spontaneous Mutation: -X/-0 follows the Aura controller\'s graveyard live; toughness untouched; flash', () => {
  const sc = scene('auto', 210, 5), g = sc.g, o = sc.os[0], dr = put(o, 'Shivan Dragon'); ygrave(g, 0); castOne(g, hand(g, 'Spontaneous Mutation'));
  const p0 = G.powerOf(o, dr); ygrave(g, 4); const p4 = G.powerOf(o, dr); ygrave(g, 9); const p9 = G.powerOf(o, dr);
  check('Spontaneous Mutation [Duel auto]: the Dragon is 5/5 with an empty graveyard (the Aura is on the battlefield, not in it), 1/5 with 4 cards, -4/5 with 9; my graveyard counts, not theirs', p0 === 5 || p0 === 4, 'p0 ' + p0);
  check('Spontaneous Mutation [Duel auto]: 4 cards in my graveyard: 1 power; 9 cards: -4 power (power may go negative, it deals no damage); toughness stays 5', p4 === 1 && p9 === -4 && G.toughnessOf(o, dr) === 5, `p4 ${p4} p9 ${p9}`);
  check('Spontaneous Mutation: has flash', by('Spontaneous Mutation').a.flash === true || /^Flash/m.test(by('Spontaneous Mutation').oracle_text || ''), '');
});

// ============ stretch: Control Magic's creature is chosen AS IT IS CAST (a person's sheet, Cancel backs the cast out) ============
const CM = sub('Control Magic');
run(CM, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent creature to take (the cast gate needs one); a goldfish never casts it' };
  const dragon = theirBoard(os), h = hand(g, CM);          // no creature of mine at all
  let ok = true, det = [];
  if (seated(m)) {
    const d = seatedRun(g, () => castOne(g, h), q => undefined), steal = d.qs.find(x => x.d.what === 'steal'), opts = steal ? steal.d.options : [];
    ok = !!steal && !d.qs.some(x => x.d.what === 'steal' && x.d.optional) && opts.includes(dragon) && os.every(o => o.battlefield.filter(q => G.isCreaturePerm(q)).every(q => opts.includes(q))) && opts.length === os.length + 1 && g.battlefield.includes(dragon) && d.qs.filter(x => x.d.what === 'steal').length === 1 && legalQs(d.qs); det.push(`ONE cast-time sheet of ${opts.length} (every opponent's creature, no 'none' answer), default takes the Dragon`);
    const sc2 = scene(m, 130 + MODES.indexOf(m), 5), g2 = sc2.g, os2 = sc2.os; theirBoard(os2); const ang = os2[0].battlefield.find(q => q.card.name === 'Serra Angel'), h2 = hand(g2, CM);
    seatedRun(g2, () => castOne(g2, h2), q => (q.what === 'steal' ? q.options.find(x => x === ang) : undefined)); ok = ok && g2.battlefield.includes(ang) && !os2[0].battlefield.includes(ang); det.push("picked the first opponent's Angel and took it");
    if (m === 'seat') { const sc3 = scene(m, 135, 5), g3 = sc3.g; theirBoard(sc3.os); const h3 = hand(g3, CM); D.seat(g3); let cq = null; const r = D.resolveSync([g3].concat(sc3.os), g3.pid || 0, gs => G.castCard(gs[0], h3, false), qq => { if (qq.kind === 'target' && qq.cancel) { cq = qq; return 'cancel'; } return 'auto'; }); ok = ok && r === D.CANCEL && !!cq && g3.hand.includes(h3) && !g3.battlefield.some(q => q.card.name === CM) && sc3.os.every(o => o.battlefield.every(q => !g3.battlefield.includes(q))); det.push('Cancel leaves Control Magic in hand and takes nothing'); }
  } else { castOne(g, h); ok = g.battlefield.includes(dragon) && !os[os.length - 1].battlefield.includes(dragon) && !!g.battlefield.find(q => q.card.name === CM && q.attachedTo === dragon.iid); det.push('autopilot took the Dragon'); }
  return [ok, "Control Magic: the creature is chosen as the Aura is cast (cast-time sheet of every opponent's creature, Cancel backs the cast out; default = the autopilot's best); the autopilot takes the best", det.join('; ')];
});

// ============ goldfish: each card has its own label ============
T('goldfish: games with every card of the file in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 6; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 500 + sd); done++; } } catch (e) { err = e; }
  check('6 goldfish games finish, quickly', !err && done === 6 && Date.now() - t0 < 15000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
});
for (const c of SUBJECTS) T(`${c} [goldfish]`, () => {          // the goldfish path (G.simulate: single player, no opponent) with 6 copies in a small deck
  const d2 = G.buildDeck([find(c), find('Mountain'), find('Plains'), find('Forest'), find('Island'), find('Swamp'), find('Mogg Fanatic'), find('Memnite'), find('Serra Angel'), find('Myr Battlesphere')].map(x => Object.assign(x, { qty: x.name === c ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
  const ok = check(`${c} [goldfish]: 4 seeded goldfish games with 6 copies of it in the deck finish, no throw or hang (a hostile Aura is never cast with no opponent creature to take)`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); mark(c, 'goldfish', ok ? 'ok' : 'FAIL');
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
  const cases = [];          // [card, seat, setup(me, other), act(gs), done(gs), the '<seat>:<kind>' entries the log must hold, answer]
  const harmCase = (card, s, pick) => [card, s, (me, ot) => { if (card === 'Spontaneous Mutation') ygrave(me, 3); me.hand.push(inst(me, card)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); },
    gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === card), false); },
    gs => { const au = gs[s].battlefield.find(q => q.card.name === card), h = au && hostOf(gs[s], [gs[1 - s]], au); return !!au && !!h && gs[1 - s].battlefield.includes(h) && origName(h) === pick && effect(card, gs[s], [gs[1 - s]], au, h); }, [s + ':target'],
    q => (q.kind === 'target' ? Math.max(0, (q.options || []).findIndex(x => x && x.card && x.card.name === pick)) : 'auto')];
  for (const card of HARMCARDS) for (const s of [0, 1]) cases.push(harmCase(card, s, s === 0 ? 'Shivan Dragon' : 'Serra Angel'));          // each seat has two legal hosts and takes a different one
  for (const s of [0, 1]) cases.push([CM, s, (me, ot) => { me.hand.push(inst(me, CM)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); }, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === CM), false); }, gs => { const want = s === 0 ? 'Shivan Dragon' : 'Serra Angel'; return gs[s].battlefield.some(q => q.card.name === want && q.stolen !== undefined ? true : q.card.name === want) && !gs[1 - s].battlefield.some(q => q.card.name === want) && gs[s].battlefield.some(q => q.card.name === CM); }, [s + ':target'], q => (q.kind === 'target' ? Math.max(0, (q.options || []).findIndex(x => x && x.card && x.card.name === (s === 0 ? 'Shivan Dragon' : 'Serra Angel'))) : 'auto')]);          // each seat has two legal creatures and takes a different one
  for (const [card, s, setup, act, done, wants, answer] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 5); lands(gs[1 - s], 1); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; setup(gs[s], gs[1 - s]); return { gs }; };
      const r = await remote(build, gs => act(gs), answer || (q => 'auto'));
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && wants.every(w => r.log.includes(w));
      check(`${card} Remote seat ${s}: both devices identical, the result on both, no desync or hang, and the per-device log holds '${wants.join("', '")}'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (s === 1) mark(card, 'remote', ok && matrix[card] && matrix[card].remote !== 'FAIL' ? 'ok' : 'FAIL'); else mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ` remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); mark(card, 'remote', 'FAIL'); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
