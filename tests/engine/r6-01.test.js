// R6-01: attack triggers follow the defender. Annihilator, "whenever a creature attacks you" watchers (Revenge of Ravens, Sarkhan the Masterless, Trouble in
// Pairs), Smaug and Alibou resolve against the player (or walker) an attacker actually attacks (attackTo), not g.opp; in a Pod each attacker's trigger hits its
// own defender. The block sheet lists whom each attacker attacks (versus.js). Modes: Practice + goldfish (no defender: nothing fires at anyone),
// Duel auto, Duel seated, Pod (every opponent), Remote (n/a: no question is asked).
const assert = require('node:assert/strict');
const G = require(process.env.ICEYFISH_SIM || '../../goldfish/static/sim.js');
const L = require('../../tools/engine/lib.js');
const D = require('../../goldfish/static/decide.js');
const get = (n, q) => { const c = L.db().byName.get(n); assert(c, 'missing card ' + n); return Object.assign({}, c, { qty: q || 1 }); };
const NAMES = ['Plains', 'Mountain', 'Serra Angel', 'Shivan Dragon', "Ulamog's Crusher", 'Revenge of Ravens', 'Sarkhan the Masterless', 'Alibou, Ancient Witness', 'Trouble in Pairs', 'Smaug the Magnificent', 'Elvish Mystic', 'Sol Ring', 'Treasure Map'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Mountain|Plains)$/.test(n) ? 20 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const T = (name, run) => { try { run(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.error('FAIL ' + name + ': ' + e.message + (process.env.STK ? e.stack : '')); } };
const bare = g => { g.turn = 6; for (const z of ['hand', 'library', 'battlefield', 'graveyard', 'exile', 'command']) g[z] = []; return g; };
const put = (who, n, o) => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(n) }, o || {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lib = who => { who.library = Array.from({ length: 8 }, () => ({ iid: who.nextIid++, card: by('Plains') })); };
const pod = seed => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], seed || 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); P.games.forEach(lib); P.games.forEach(x => { x.life = 40; }); return P; };
const duel = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); lib(g); lib(b); return { g, b }; };
const names = ev => ev.filter(e => e.type === 'note').map(e => e.text).join(' | ');
const fodder = (who, n) => { for (let i = 0; i < n; i++) put(who, 'Elvish Mystic').sick = true; };
const bf = (who, n) => who.battlefield.filter(p => p.card.name === n).length;

// ---- A: annihilator
T('A pod: Ulamog\'s Crusher sent at C (not faced B): C sacrifices two, B sacrifices nothing', () => {
  const P = pod(), g = P.games[0], [b, c] = P.games.slice(1), cr = put(g, "Ulamog's Crusher"); fodder(b, 4); fodder(c, 4);
  g.podAssign = { [cr.iid]: { to: c.pid } }; const ev = G.combat(g, []); g.podAssign = null;
  assert.equal(bf(c, 'Elvish Mystic'), 2, 'C lost two permanents'); assert.equal(bf(b, 'Elvish Mystic'), 4, 'B (faced) lost nothing'); assert(/Annihilator 2/.test(names(ev)), names(ev));
  assert.equal(c.life, 32, 'the Crusher (8) hit C'); assert.equal(g.opp, b, 'focus restored');
});
T('A pod, every opponent: a Crusher at each of B, C, D sacrifices from that player only', () => {
  for (const target of [1, 2, 3]) {
    const P = pod(20 + target), g = P.games[0], cr = put(g, "Ulamog's Crusher"); P.games.slice(1).forEach(o => fodder(o, 3));
    g.podAssign = { [cr.iid]: { to: P.games[target].pid } }; G.combat(g, []); g.podAssign = null;
    P.games.slice(1).forEach((o, i) => assert.equal(bf(o, 'Elvish Mystic'), i + 1 === target ? 1 : 3, `seat ${target}: ${o.pid}`));
  }
});
T('A pod: two Crushers at two different defenders each hit their own', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1), x = put(g, "Ulamog's Crusher"), y = put(g, "Ulamog's Crusher"); P.games.slice(1).forEach(o => fodder(o, 3));
  g.podAssign = { [x.iid]: { to: c.pid }, [y.iid]: { to: d.pid } }; G.combat(g, []); g.podAssign = null;
  assert.equal(bf(b, 'Elvish Mystic'), 3); assert.equal(bf(c, 'Elvish Mystic'), 1); assert.equal(bf(d, 'Elvish Mystic'), 1);
});
T('A duel auto, both seats: the opponent controlling the Crusher annihilates the other player', () => {
  for (const flip of [false, true]) { const { g, b } = duel(), [a, d] = flip ? [b, g] : [g, b]; put(a, "Ulamog's Crusher"); fodder(d, 4); G.combat(a, []); assert.equal(bf(d, 'Elvish Mystic'), 2); assert.equal(bf(a, 'Elvish Mystic'), 0); }
});

// ---- B: "whenever a creature attacks you": Revenge of Ravens, Sarkhan the Masterless, Trouble in Pairs
T('B pod: Revenge of Ravens on C fires only for attackers sent at C (and B\'s Ravens only for B\'s)', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1), x = put(g, 'Serra Angel'), y = put(g, 'Serra Angel'), z = put(g, 'Serra Angel'); put(c, 'Revenge of Ravens');
  g.podAssign = { [x.iid]: { to: c.pid }, [y.iid]: { to: c.pid }, [z.iid]: { to: d.pid } }; G.combat(g, []); g.podAssign = null;
  assert.equal(g.life, 38, 'two attackers at C cost A 2'); assert.equal(c.life, 40 - 8 + 2, 'C took two Angels and gained 2'); assert.equal(d.life, 36); assert.equal(b.life, 40);
});
T('B pod: Ravens on the faced B does not fire for attackers sent at C', () => {
  const P = pod(), g = P.games[0], [b, c] = P.games.slice(1), x = put(g, 'Serra Angel'); put(b, 'Revenge of Ravens');
  g.podAssign = { [x.iid]: { to: c.pid } }; G.combat(g, []); g.podAssign = null; assert.equal(g.life, 40, 'no loss'); assert.equal(b.life, 40);
});
T('B pod: Sarkhan the Masterless pings only attackers sent at its controller (C): a 1/1 sent at C dies, one sent at B (no Sarkhan) lives', () => {
  const P = pod(), g = P.games[0], [b, c] = P.games.slice(1), x = put(g, 'Elvish Mystic'), y = put(g, 'Elvish Mystic'); put(c, 'Sarkhan the Masterless'); put(c, 'Shivan Dragon');
  g.podAssign = { [x.iid]: { to: c.pid }, [y.iid]: { to: b.pid } }; G.combat(g, []); g.podAssign = null;
  assert(!g.battlefield.includes(x), 'the Mystic sent at C was pinged to death'); assert(g.battlefield.includes(y), 'the Mystic sent at B was not');
});
T('B pod: Trouble in Pairs on C draws only when two or more creatures are sent at C', () => {
  const P = pod(), g = P.games[0], [b, c] = P.games.slice(1), x = put(g, 'Serra Angel'), y = put(g, 'Serra Angel'); put(c, 'Trouble in Pairs'); const n0 = c.hand.length;
  g.podAssign = { [x.iid]: { to: c.pid }, [y.iid]: { to: b.pid } }; G.combat(g, []); assert.equal(c.hand.length, n0, 'one at C: no draw');
  const z = put(g, 'Serra Angel'); g.podAssign = { [x.iid]: { to: c.pid }, [z.iid]: { to: c.pid }, [y.iid]: { to: b.pid } }; G.combat(g, []); g.podAssign = null; assert.equal(c.hand.length, n0 + 1, 'two at C: C draws');
});
T('B duel (either seat): Ravens on the defender fires per attacker', () => {
  for (const flip of [false, true]) { const { g, b } = duel(), [a, d] = flip ? [b, g] : [g, b]; put(a, 'Serra Angel'); put(a, 'Serra Angel'); put(d, 'Revenge of Ravens'); G.combat(a, []); assert.equal(a.life, 38); }
});

// ---- C: Smaug and Alibou
T('C pod: Smaug at C hurts C (not faced B); Alibou at D hits D', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1);
  { const s = put(g, 'Smaug the Magnificent'); assert(s.card.a.smaug, 'Smaug parses'); for (let i = 0; i < 3; i++) G.createTokens(g, { type: 'token', n: 1, creature: false, artifact: true, name: 'Treasure' }, 1, [], s); g.podAssign = { [s.iid]: { to: c.pid } }; G.combat(g, []); g.podAssign = null; assert(c.life < 40 && b.life === 40 && d.life === 40, `Smaug: ${b.life}/${c.life}/${d.life}`); }
  const P2 = pod(), g2 = P2.games[0], d2 = P2.games[3], al = put(g2, 'Alibou, Ancient Witness'); put(g2, 'Sol Ring'); const sr = put(g2, 'Sol Ring'); sr.tapped = true;
  g2.podAssign = { [al.iid]: { to: d2.pid } }; G.combat(g2, []); g2.podAssign = null; assert(d2.life < 40 && P2.games[1].life === 40, `Alibou: ${d2.life}/${P2.games[1].life}`);
});

T('C duel auto, both seats: Smaug (3 Treasures) and Alibou (a tapped artifact) hurt the one defender; seated attacker taking every default == autopilot', () => {
  const setup = (flip, card) => { const { g, b } = duel(), [a, d] = flip ? [b, g] : [g, b]; const x = put(a, card);
    if (card === 'Alibou, Ancient Witness') put(a, 'Sol Ring').tapped = true; else for (let i = 0; i < 3; i++) G.createTokens(a, { type: 'token', n: 1, creature: false, artifact: true, name: 'Treasure' }, 1, [], x);
    return { a, d, g, b }; };
  for (const card of ['Smaug the Magnificent', 'Alibou, Ancient Witness']) {
    for (const flip of [false, true]) { const { a, d } = setup(flip, card); G.combat(a, []); assert(d.life < 40 - 3, `${card} flip=${flip}: ${d.life}`); }
    const run = seat => { const { a, d, g } = setup(false, card); if (seat) { D.seat(a); const qs = []; D.resolveSync([g, d], 0, gs => G.combat(gs[0], []), q => { qs.push(q); return 'auto'; }); } else G.combat(a, []); return [a.life, d.life, !!d.dead]; };
    assert.deepEqual(run(true), run(false), card + ' seated defaults == autopilot');
  }
});
// ---- D: Duel seated, Practice/goldfish, block sheet text
T('D goldfish / Practice: no defender, nothing fires and nothing throws; whole games play', () => {
  const gf = bare(G.newGame(deck, O, 5)); put(gf, "Ulamog's Crusher"); put(gf, 'Smaug the Magnificent'); G.combat(gf, []); assert(gf.battlefield.every(p => p.attackTo == null));
  assert(G.simulate(deck, Object.assign({}, O, { games: 20 }), 3), 'simulate returned');
});
T('D duel seated defender takes every default = the autopilot (Crusher annihilates the same permanents)', () => {
  const run = seat => { const { g, b } = duel(); put(b, "Ulamog's Crusher"); fodder(g, 4); if (seat) { D.seat(g); D.resolveSync([g, b], 0, gs => G.combat(gs[1], []), () => 'auto'); } else G.combat(b, []); return [g.life, bf(g, 'Elvish Mystic')]; };
  assert.deepEqual(run(true), run(false));
});
T('D pod seated attacker picks C on the attack sheet: annihilator and damage hit C only, and the sheet offers only legal targets', () => {
  const P = pod(), g = P.games[0], [b, c] = P.games.slice(1); put(g, "Ulamog's Crusher"); fodder(b, 4); fodder(c, 4); D.seat(g); const seen = [];
  D.resolveSync(P.games, 0, gs => G.combat(gs[0], []), q => { if (q.kind === 'protect') { seen.push(q.options.map(o => o.name != null ? o.name : o)); return q.options.find(o => /Attack C/.test(o.name != null ? o.name : o)).k; } return 'auto'; });
  assert(seen.length && seen[0].length === 3 && seen[0].every(o => /^Attack [BCD] /.test(o)), JSON.stringify(seen)); assert.equal(bf(c, 'Elvish Mystic'), 2, 'C annihilated'); assert.equal(bf(b, 'Elvish Mystic'), 4, 'B untouched'); assert.equal(c.life, 32);
});
T('E block sheet text (versus.js): names the defender of each attacker, not counted as damage to the faced player', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../goldfish/static/versus.js'), 'utf8');
  assert(/const elsewhere = a => a\.attackTo != null && a\.attackTo !== g\.pid/.test(src)); assert(/elsewhere\(a\) \? ' → '/.test(src)); assert(/!pwOf\(a\) && !elsewhere\(a\)/.test(src));
});
T('F pod whole games (seeded): no errors with attack-trigger cards', () => {
  const dk = G.buildDeck(NAMES.map(n => get(n, /^(Mountain|Plains)$/.test(n) ? 16 : 3)), []); const O2 = Object.assign({}, O, { turns: 12 });
  for (let seed = 1; seed <= 12; seed++) { const pd = G.playPod([dk, dk, dk, dk], [O2, O2, O2, O2], seed * 17, ['A', 'B', 'C', 'D'], seed % 4); assert(pd.games.every(x => Number.isFinite(x.life))); }
});
// ---- G: Remote: n/a (the triggers ask no question; the defender's block sheet already travels as blocks/<attackers>)
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
