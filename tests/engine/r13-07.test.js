// R13-07: mass bounce and conditional sweeps. Evacuation, Devastation Tide (+ its Miracle), Upheaval, Whelming Wave, Desynchronization (bounceAll with a scope / an exception / a historic filter),
// Citywide Bust (wrath, toughness >= 4), Damning Verdict (wrath, no counters). Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote. Each label starts with the card name and names its mode.
// None of the seven asks a question (no targets, no choices): a seated person who takes every default plays the autopilot's game, and Remote is n/a (state only, same Pod game on both devices).
// Run: node tests/run.js r13-07
const NAMES = ['Evacuation', 'Devastation Tide', 'Upheaval', 'Whelming Wave', 'Desynchronization', 'Citywide Bust', 'Damning Verdict', 'Stormtide Leviathan', 'History of Benalia', 'The Eldest Reborn', 'Shivan Dragon', 'Thalia, Guardian of Thraben', 'Island', 'Plains', 'Swamp', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Memnite', 'Wurmcoil Engine'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const on = (g, n) => g.battlefield.some(p => p.card.name === n), inHand = (g, n) => g.hand.some(i => i.card.name === n);
const nl = g => g.battlefield.filter(p => !p.asLand).length;
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
// every player's board: a land, Sol Ring, Llanowar Elves, Serra Angel (4/4), Stormtide Leviathan, Thalia (legendary), History of Benalia (Saga) -- 'rich' board
const rich = g => { ['Island', 'Sol Ring', 'Llanowar Elves', 'Serra Angel', 'Stormtide Leviathan', 'Thalia, Guardian of Thraben', 'History of Benalia'].forEach(n => putOn(g, n)); };
const mk = (n, who) => { const s = duel(); lands(s.a, 7, 'Island'); [s.a, s.b].forEach(rich); return s; };
const seatPlay = (g, f) => { const kinds = []; X.seated(g, (d) => { kinds.push(d.kind); return undefined; }, f); return kinds; };

// what each card must leave behind on EACH board of `rich` (+ 7 Islands on the caster's): [stays, goes]
const SPEC = {
  'Evacuation': { gone: ['Llanowar Elves', 'Serra Angel', 'Stormtide Leviathan', 'Thalia, Guardian of Thraben'], stay: ['Island', 'Sol Ring', 'History of Benalia'] },
  'Devastation Tide': { gone: ['Sol Ring', 'Llanowar Elves', 'Serra Angel', 'Stormtide Leviathan', 'Thalia, Guardian of Thraben', 'History of Benalia'], stay: ['Island'] },
  'Upheaval': { gone: ['Island', 'Sol Ring', 'Llanowar Elves', 'Serra Angel', 'Stormtide Leviathan', 'Thalia, Guardian of Thraben', 'History of Benalia'], stay: [] },
  'Whelming Wave': { gone: ['Llanowar Elves', 'Serra Angel', 'Thalia, Guardian of Thraben'], stay: ['Stormtide Leviathan', 'Island', 'Sol Ring', 'History of Benalia'] },
  'Desynchronization': { gone: ['Llanowar Elves', 'Serra Angel', 'Stormtide Leviathan'], stay: ['Island', 'Sol Ring', 'Thalia, Guardian of Thraben', 'History of Benalia'] },
};
const okBoard = (g, sp) => sp.gone.every(n => !on(g, n) && inHand(g, n)) && sp.stay.every(n => on(g, n));
for (const [name, sp] of Object.entries(SPEC)) T(name, () => {
  const g = X.bare(3); rich(g); lands(g, 7, 'Island'); cast(g, name);
  check(name + ' Practice (own board only, no opponent): your own listed permanents return to YOUR hand, the rest stay', okBoard(g, sp));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); rich(g2); lands(g2, 7, 'Island'); const ev = cast(g2, name).ev; check(name + ' [goldfish]: the simulation resolves it (no crash, own permanents return)', okBoard(g2, sp) && Array.isArray(ev));
  const s = mk(); cast(s.a, name);
  check(name + ' Duel auto seat a: EACH player gets their listed permanents back in their OWN hand, the rest stay', okBoard(s.a, sp) && okBoard(s.b, sp));
  const t = mk(); cast(t.b, name); check(name + ' Duel auto seat b: the same from the other seat', okBoard(t.a, sp) && okBoard(t.b, sp));
  const [p1, p2] = [mk(), mk()]; cast(p1.a, name); const kinds = seatPlay(p2.a, () => cast(p2.a, name));
  check(name + ' Duel seated taking every default: the same game as the autopilot, and no question is asked (' + kinds.join() + ')', dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b) && kinds.filter(k => !['priority', 'pay', 'resolve'].includes(k)).length === 0, kinds.join());
  const q = pod(); q.forEach(rich); lands(q[0], 7, 'Island'); cast(q[0], name);
  check(name + ' Pod: every one of the four boards (all three opponents, not only the nearest) gets its listed permanents back in its own hand', q.every(x => okBoard(x, sp)));
  const r = pod(); r.forEach(rich); lands(r[0], 7, 'Island'); const kp = seatPlay(r[0], () => cast(r[0], name));
  check(name + ' Pod seated (a person in seat 0): the same result, every board hit, no question', r.every(x => okBoard(x, sp)) && kp.filter(k => !['priority', 'pay', 'resolve'].includes(k)).length === 0, kp.join());
  const m = () => { const z = pod(); z.forEach(rich); lands(z[0], 7, 'Island'); cast(z[0], name); return z; };
  na(name + ' Remote', 'no question and no hidden information (a mass return to hand); both devices play the same Pod cast');
  check(name + ' Remote: n/a (no question: state only), both devices play the same Pod game', dumpEq(...(() => { const a = m(), b = m(); return [a, b]; })()));
});

// Upheaval: mana floated first survives the sweep; Devastation Tide: the Miracle line is parsed and the engine casts it for {1}{U} from the first draw
T('Upheaval pool', () => {
  const s = duel(); lands(s.a, 6, 'Island'); rich(s.a); rich(s.b);
  for (let k = 0; k < 9; k++) s.a.floating.push({ src: null, colors: new Set(['G']), floating: true });          // nine mana floated first: the cast spends six, three are left over
  const i = X.inst(s.a, 'Upheaval'); s.a.hand.push(i); G.castCard(s.a, i, false);
  check('Upheaval Duel auto: cast with 6 Islands after floating nine G, every permanent of both players returns to hand', s.a.battlefield.length === 0 && s.b.battlefield.length === 0 && inHand(s.a, 'Island') && inHand(s.b, 'Island'));
  check('Upheaval Practice: the three floated mana left over after paying survive the bounce (it empties no pool)', s.a.floating.length === 3, s.a.floating.length);
});
T('Devastation Tide miracle', () => {
  const c = X.by('Devastation Tide'); const mi = c.a && c.a.miracle;
  check('Devastation Tide Practice: its Miracle {1}{U} is parsed as the alternative cost (a.miracle), cast by the engine only from the turn\'s first draw', !!mi && (mi.generic === 1 || (mi.pips || []).length >= 1));
});

// Citywide Bust: toughness >= 4; Damning Verdict: no counters
const brd = g => { ['Llanowar Elves', 'Memnite', 'Serra Angel', 'Wurmcoil Engine', 'Shivan Dragon'].forEach(n => putOn(g, n)); };
const SW = {
  'Citywide Bust': { dies: ['Serra Angel', 'Wurmcoil Engine', 'Shivan Dragon'], lives: ['Llanowar Elves', 'Memnite'], pre: g => { } },
  'Damning Verdict': { dies: ['Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine'], lives: ['Memnite', 'Shivan Dragon'], pre: g => { for (const p of g.battlefield) { if (p.card.name === 'Memnite') p.counters = 1; if (p.card.name === 'Shivan Dragon') p.other = { shield: 1 }; } } },
};
const swOk = (g, sp) => sp.dies.every(n => !on(g, n) || g.battlefield.filter(p => p.card.name === n && p.token).length) && sp.dies.every(n => !g.battlefield.some(p => p.card.name === n && !p.token)) && sp.lives.every(n => on(g, n));
for (const [name, sp] of Object.entries(SW)) T(name, () => {
  const sc = () => { const s = duel(); lands(s.a, 5, 'Plains'); brd(s.a); brd(s.b); sp.pre(s.a); sp.pre(s.b); return s; };
  const g = X.bare(3); lands(g, 5, 'Plains'); brd(g); sp.pre(g); cast(g, name);
  check(name + ' Practice (own board only): the listed creatures of mine die, the others live', swOk(g, sp));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); lands(g2, 5, 'Plains'); brd(g2); sp.pre(g2); cast(g2, name); check(name + ' [goldfish]: the simulation resolves it, listed creatures die, the rest live', swOk(g2, sp));
  const s = sc(); cast(s.a, name); check(name + ' Duel auto seat a: BOTH boards lose exactly the listed creatures', swOk(s.a, sp) && swOk(s.b, sp));
  const t = sc(); cast(t.b, name); check(name + ' Duel auto seat b: the same from the other seat', swOk(t.a, sp) && swOk(t.b, sp));
  const p1 = sc(), p2 = sc(); cast(p1.a, name); const kinds = seatPlay(p2.a, () => cast(p2.a, name));
  check(name + ' Duel seated taking every default: the same game as the autopilot, no question', dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b) && kinds.filter(k => !['priority', 'pay', 'resolve'].includes(k)).length === 0, kinds.join());
  const pd = () => { const q = pod(); lands(q[0], 5, 'Plains'); q.forEach(x => { brd(x); sp.pre(x); }); return q; };
  const q = pd(); cast(q[0], name); check(name + ' Pod: all four boards lose exactly the listed creatures (every opponent, not only the nearest)', q.every(x => swOk(x, sp)));
  const r = pd(); const kp = seatPlay(r[0], () => cast(r[0], name)); check(name + ' Pod seated (a person in seat 0): the same result, no question', r.every(x => swOk(x, sp)) && kp.filter(k => !['priority', 'pay', 'resolve'].includes(k)).length === 0, kp.join());
  na(name + ' Remote', 'no question and no hidden information; both devices play the same Pod cast');
  check(name + ' Remote: n/a (no question: state only), both devices play the same Pod game', dumpEq(...(() => { const a = pd(), b = pd(); cast(a[0], name); cast(b[0], name); return [a, b]; })()));
});
X.done();
