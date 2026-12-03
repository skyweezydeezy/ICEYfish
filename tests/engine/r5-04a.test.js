// R5-04a: pod combat at several opponents. An attacker's `attackTo` names the (non-faced) player it attacks, `attackPw` a planeswalker of whoever it
// is sent at; combat0 resolves one damage group per defender (podGroups). The autopilot (podSplit) sends the smallest lethal set at an opponent the
// blocks leave in lethal range and kills a planeswalker of a non-faced opponent with the leftovers; Mardu Siegebreaker's tokens enter attacking the
// player they were made for. Duel 1v1 is unchanged. `g.podAssign` is the structure R5-04b (the seated person's choice) fills in.
// Modes: Practice + goldfish (no opponent), Duel auto, Duel seated, Pod, Remote (n/a: no question).
const assert = require('node:assert/strict');
const G = require(process.env.ICEYFISH_SIM || '../../goldfish/static/sim.js');
const L = require('../../tools/engine/lib.js');
const D = require('../../goldfish/static/decide.js');
const get = (n, q) => { const c = L.db().byName.get(n); assert(c, 'missing card ' + n); return Object.assign({}, c, { qty: q || 1 }); };
const NAMES = ['Plains', 'Mountain', 'Serra Angel', 'Shivan Dragon', 'Jace Beleren', 'Mardu Siegebreaker', 'Elvish Mystic', 'Baneslayer Angel'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Mountain|Plains)$/.test(n) ? 20 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const T = (name, run) => { try { run(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.error('FAIL ' + name + ': ' + e.message); } };
const bare = g => { g.turn = 6; for (const z of ['hand', 'library', 'battlefield', 'graveyard', 'exile', 'command']) g[z] = []; return g; };
const put = (who, n, o) => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(n) }, o || {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lib = who => { who.library = Array.from({ length: 8 }, () => ({ iid: who.nextIid++, card: by('Plains') })); };
const pod = seed => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], seed || 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); P.games.forEach(lib); P.games.forEach(x => { x.life = 40; }); return P; };
const duel = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); lib(g); lib(b); return { g, b }; };
const army = (g, n) => { const l = []; for (let i = 0; i < (n || 3); i++) l.push(put(g, 'Serra Angel')); l.push(put(g, 'Shivan Dragon')); return l; };
const names = ev => ev.filter(e => e.type === 'note').map(e => e.text).join(' | ');

// ---- A: the autopilot sends a lethal set at an opponent other than the faced one
T('A pod: the faced player (B, 40) is not in range, C (7) is: Dragon + Angel go at C, C is out, B and D take nothing from them', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1); army(g); c.life = 7;
  assert.equal(g.opp, b, 'the faced player is B'); const ev = G.combat(g, []);
  assert(c.dead && c.life <= 0, 'C is out'); assert.equal(b.life, 32, 'B took the other two Angels'); assert.equal(d.life, 40, 'D untouched'); assert.equal(g.opp, b, 'focus restored to the faced player');
  assert(/attack C \(7 life\)/.test(names(ev)), names(ev)); assert(g.battlefield.every(p => p.attackTo == null && !p.attacking), 'assignment cleared after combat');
});
T('A pod, every seat of the table can be the attacker: a split lands on the right defender', () => {
  for (const seat of [1, 2, 3]) {
    const P = pod(11 + seat), g = P.games[seat], others = P.games.filter(x => x !== g); army(g);
    const weak = others[others.length - 1]; weak.life = 6; g.opp = others[0]; others[0].opp = g; G.combat(g, []);
    assert(weak.dead, `seat ${seat}: the 6-life player is out`); assert(others.slice(0, -1).every(o => !o.dead && o.life <= 40), 'the others live');
  }
});
T('A pod: the faced player in lethal range -> everything goes at them (no split)', () => {
  const P = pod(), g = P.games[0], [b, c] = P.games.slice(1); army(g); b.life = 9; c.life = 5; G.combat(g, []);
  assert(b.dead || b.life <= 0, 'B (faced) is the one that dies'); assert(!c.dead && c.life === 5, 'C untouched');
});
T('A pod: blockers that would answer the smaller attack -> no split at that opponent', () => {
  const P = pod(), g = P.games[0], c = P.games[2]; army(g, 2); c.life = 9; put(c, 'Baneslayer Angel'); put(c, 'Baneslayer Angel'); G.combat(g, []);
  assert(!c.dead && c.life === 9, 'C took nothing: two Baneslayers stop the attack, so nothing was sent');
});

// ---- B: a planeswalker of a player who is not faced
T('B pod: two Angels, Jace (3) on D (not faced): one Angel kills Jace, D keeps its life, the other hits B', () => {
  const P = pod(), g = P.games[0], [b, , d] = P.games.slice(1); put(g, 'Serra Angel'); put(g, 'Serra Angel'); const jace = put(d, 'Jace Beleren');
  const ev = G.combat(g, []);
  assert(!d.battlefield.includes(jace) && d.graveyard.some(i => i.card.name === 'Jace Beleren'), 'Jace died'); assert.equal(d.life, 40, 'D itself untouched'); assert.equal(b.life, 36);
  assert(/deals 4 combat damage to Jace Beleren \(0 loyalty left\)/.test(names(ev)), names(ev));
});
T('B pod: a planeswalker nobody can kill is left alone (loyalty 3, one 2-power attacker)', () => {
  const P = pod(), g = P.games[0], d = P.games[3]; const e = put(g, 'Elvish Mystic'); e.sick = false; put(g, 'Elvish Mystic'); const jace = put(d, 'Jace Beleren'); G.combat(g, []);
  assert.equal(jace.loyalty, 3, 'untouched');
});

// ---- C: Duel 1v1 is unchanged
T('C duel 1v1: no attackTo is ever set; the old planeswalker rule still holds (Jace dies, one Angel hits the player)', () => {
  const { g, b } = duel(); put(b, 'Serra Angel'); put(b, 'Serra Angel'); const jace = put(g, 'Jace Beleren'); const ev = G.combat(b, []);
  assert(!g.battlefield.includes(jace)); assert.equal(g.life, 36); assert(b.battlefield.every(p => p.attackTo == null));
  assert(!ev.some(e => e.type === 'note' && /attack(s)? [A-D] \(/.test(e.text)));
});
T('C duel seated attacker: a person is not split across players (pod: attackTo stays null, same as before)', () => {
  const P = pod(), g = P.games[0]; army(g); P.games[2].life = 7; D.seat(g); const qs = [];
  D.resolveSync(P.games, 1, gs => G.combat(gs[0], []), q => { qs.push(q); return 'auto'; });
  assert(g.battlefield.every(p => p.attackTo == null), 'no autopilot split for a seated attacker'); assert(!P.games[2].dead, 'C is not attacked until R5-04b gives the person the choice');
});

// ---- D: the assignment structure (what R5-04b fills in)
T('D pod: g.podAssign sends chosen attackers at chosen players and planeswalkers; damage and loyalty land there', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1), as = army(g, 3); const jace = put(d, 'Jace Beleren');
  g.podAssign = { [as[0].iid]: { to: c.pid }, [as[1].iid]: { to: d.pid, pw: jace.iid }, [as[2].iid]: { to: d.pid } };
  G.combat(g, []); g.podAssign = null;
  assert.equal(c.life, 36, 'C took the first Angel'); assert.equal(d.life, 36, 'D took the third Angel; the second hit Jace'); assert(!d.battlefield.includes(jace), 'Jace died');
  assert.equal(b.life, 35, 'the faced B took the Dragon (5)');
});
T('D pod: commander damage is recorded against the defender that was hit', () => {
  const P = pod(), g = P.games[0], c = P.games[2]; const a = put(g, 'Serra Angel'); a.card = Object.assign({}, a.card, { commander: true });
  g.podAssign = { [a.iid]: { to: c.pid } }; G.combat(g, []); g.podAssign = null;
  assert.equal(g.cmdrDamage[a.iid + '>' + c.pid], 4, JSON.stringify(g.cmdrDamage));
});

// ---- E: Mardu Siegebreaker: the tokens enter attacking the player they were made for
T('E pod: Siegebreaker attacks; the Serra Angel token for each opponent enters attacking that opponent and is sacrificed at the end step', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1), sb = put(g, 'Mardu Siegebreaker');
  g.exile.push({ iid: g.nextIid++, card: by('Serra Angel'), heldBy: sb.iid, homeOwn: true });
  const ev = G.combat(g, []);
  assert(/Serra Angel enters attacking C/.test(names(ev)) && /Serra Angel enters attacking D/.test(names(ev)), names(ev));
  assert(!P.games[1].dead); assert.equal(c.life, 36, 'C took its token'); assert.equal(d.life, 36, 'D took its token');
  assert(g.battlefield.filter(p => p.token && p.card.name === 'Serra Angel').length === 3, 'three tokens (one per opponent)');
  assert(g.battlefield.every(p => p.attackTo == null && !p.attacking), 'cleared');
});

// ---- F: Practice + goldfish: no opponent, nothing to split; the autopilot plays whole games without errors
T('F goldfish / Practice: G.simulate with Siegebreaker and attackers plays whole games without errors', () => {
  const r = G.simulate(deck, Object.assign({}, O, { games: 20 }), 3); assert(r, 'simulate returned');
  const gf = bare(G.newGame(deck, O, 5)); put(gf, 'Serra Angel'); put(gf, 'Serra Angel'); G.combat(gf, []); assert(gf.battlefield.every(p => p.attackTo == null));
});
// ---- G: a seated person defends against a split attack (C is not the faced player); the defaults == the autopilot's game
T('G pod, C seated and attacked by the split: C answers its own block sheet (every default == autopilot) and ends in the same state', () => {
  const run = seat => { const P = pod(), g = P.games[0], c = P.games[2]; army(g); c.life = 7; put(c, 'Elvish Mystic'); if (seat) { D.seat(c); const qs = []; D.resolveSync(P.games, 2, gs => G.combat(gs[0], []), q => { qs.push(q); return 'auto'; }); return { P, qs }; } G.combat(g, []); return { P, qs: [] }; };
  const a = run(false), b = run(true);
  assert.deepEqual(a.P.games.map(x => [x.life, !!x.dead]), b.P.games.map(x => [x.life, !!x.dead]), 'seated defaults == autopilot');
  assert(b.P.games[2].life !== 7 || b.P.games[2].dead, 'C was attacked');
});
// ---- H: whole pod games: no errors, and across seeds an attacker's table attacks more than one opponent in a turn when it is better
T('H pod games (seeded, 4 players): whole games run without errors (organic splits are counted, not required)', () => {
  const dk = G.buildDeck(['Plains', 'Mountain', 'Serra Angel', 'Shivan Dragon', 'Baneslayer Angel', 'Elvish Mystic', 'Jace Beleren'].map(n => get(n, /^(Mountain|Plains)$/.test(n) ? 16 : 3)), []);
  const O2 = Object.assign({}, O, { turns: 14 }); let multi = 0, games = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const pd = G.playPod([dk, dk, dk, dk], [O2, O2, O2, O2], seed * 31, ['A', 'B', 'C', 'D'], seed % 4); games++;
    const rec = pd.match.attackedByTurn || {}; for (const k of Object.keys(rec)) { const by = {}; for (const [me, to] of rec[k]) (by[me] = by[me] || new Set()).add(to); if (Object.values(by).some(x => x.size > 1)) multi++; }
    assert(pd.games.every(x => Number.isFinite(x.life)), 'lives are numbers');
  }
  console.log('  (multi-opponent attack turns across ' + games + ' games: ' + multi + ')'); /* organic splits are rare: pickTarget already faces the player in range; the scripted cases above prove the split */
});
// ---- I: Remote: n/a (a split attack asks no question: the autopilot decides; the seated person's choice is R5-04b)
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
