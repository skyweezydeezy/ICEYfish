// FOLLOW-316: three engine follow-ups after Version 316. Each case reproduces the reported behaviour on a small board and checks the state.
//  1) painPlan: a pain land or Talisman makes a colour (and deals damage) when a different assignment pays the same cost painlessly.
//  2) "entered this turn" checked off its controller's turn (the per-player turn counter): Nick Fury's power-up discount, Ruins of Oran-Rief /
//     Oran-Rief (ctrTypeOk), Hobgoblin Bandit Lord (GOBLINSIN), Forge of Heroes (gate and effect). Fixed with enteredThisTableTurn, as FIX-350B did for Force of Despair.
//  3) "target opponent": only opponents that can be targeted (no hexproof player: Shalai; no protection from everything) are offered, to the autopilot and the seated sheet alike.
// Method: tests/engine/ct51-lib.js. Run: node tests/run.js follow-316
const X = require('./ct51-lib.js')(['Adarkar Wastes', 'Tundra', 'Talisman of Progress', 'Nick Fury, Agent of S.H.I.E.L.D.', 'Ruins of Oran-Rief', 'Oran-Rief, the Vastwood',
  'Hobgoblin Bandit Lord', 'Forge of Heroes', 'Forbidden Orchard', 'Shalai, Voice of Plenty', 'Tataru Taru', 'Bojuka Bog']);
const { G, D, check, putOn, lands, T, duel } = X;
const ctr = p => p.counters || 0;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const spirits = x => x.battlefield.filter(p => p.token && p.card.name === 'Spirit').length;

// ---------------------------------------------------------------- 1) pain lands and Talismans
// {1}{W}{U} from Tundra (W/U), Plains (W) and a W/U pain source: Plains pays {W}, Tundra {U}, the pain source {1} with {C}. No damage is owed.
const painBoard = (g, src) => { putOn(g, 'Tundra'); putOn(g, 'Plains'); putOn(g, src); };
for (const src of ['Adarkar Wastes', 'Talisman of Progress']) {
  T(src + ': {1}{W}{U} with Tundra and Plains, the autopilot pays painlessly', () => {
    const g = X.bare(5); g.activeTurn = true; painBoard(g, src); const l0 = g.life;
    const r = G.pay(g, { generic: 1, pips: [['W'], ['U']], x: 0 });
    check('paid', r != null);
    check('no damage (the pain source made {C} for the {1})', g.life === l0, 'life ' + l0 + ' -> ' + g.life);
    check('all three sources tapped', g.battlefield.every(p => p.tapped), g.battlefield.map(p => p.card.name + (p.tapped ? '*' : '')).join());
  });
  T(src + ': a seated person who takes every default pays the same (no damage)', () => {
    const g = X.bare(5); g.activeTurn = true; painBoard(g, src); const l0 = g.life;
    const qs = X.seated(g, null, () => G.pay(g, { generic: 1, pips: [['W'], ['U']], x: 0 }));
    const col = qs.find(q => q.d.kind === 'color' && q.d.pain);
    check('the colour question (if asked) defaults to {C}', !col || col.d.def === 'C', col ? 'def ' + col.d.def + ' of ' + col.d.options : 'not asked');
    check('no damage', g.life === l0, 'life ' + l0 + ' -> ' + g.life);
  });
}
T('control: {W}{U} with Tundra and Adarkar Wastes: one coloured mana must come from the Wastes (1 damage)', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Tundra'); putOn(g, 'Adarkar Wastes'); const l0 = g.life;
  check('paid', G.pay(g, { generic: 0, pips: [['W'], ['U']], x: 0 }) != null);
  check('exactly 1 damage', g.life === l0 - 1, 'life ' + l0 + ' -> ' + g.life);
});
T('control: {1}{W}{U}{U} with Tundra, Plains, Adarkar Wastes, Talisman: one pain source pays {1}, the other a {U} (1 damage, not 2)', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Tundra'); putOn(g, 'Plains'); putOn(g, 'Adarkar Wastes'); putOn(g, 'Talisman of Progress'); const l0 = g.life;
  check('paid', G.pay(g, { generic: 1, pips: [['W'], ['U'], ['U']], x: 0 }) != null);
  check('exactly 1 damage', g.life === l0 - 1, 'life ' + l0 + ' -> ' + g.life);
});
T('pain lands in a duel (the autopilot in both seats): the payment is the same as in Practice', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; painBoard(s.a, 'Adarkar Wastes'); const l0 = s.a.life;
  check('paid without damage', G.pay(s.a, { generic: 1, pips: [['W'], ['U']], x: 0 }) != null && s.a.life === l0, 'life ' + l0 + ' -> ' + s.a.life);
});
T('pain lands in a pod (autopilot and a seated person who takes the defaults): no damage', () => {
  const gs = pod(); painBoard(gs[0], 'Adarkar Wastes'); const l0 = gs[0].life;
  G.pay(gs[0], { generic: 1, pips: [['W'], ['U']], x: 0 });
  check('autopilot: no damage', gs[0].life === l0, 'life ' + l0 + ' -> ' + gs[0].life);
  const hs = pod(); painBoard(hs[0], 'Talisman of Progress'); const l1 = hs[0].life;
  X.seated(hs[0], null, () => G.pay(hs[0], { generic: 1, pips: [['W'], ['U']], x: 0 }));
  check('seated: no damage', hs[0].life === l1, 'life ' + l1 + ' -> ' + hs[0].life);
});

// ---------------------------------------------------------------- 2) "entered this turn" off the controller's turn
// a's permanent entered on a's own turn (the table's turn 9); now it is b's turn (table turn 10), a's own turn counter is unchanged.
const offTurn = () => { const s = duel(); s.a.match.seq = 10; s.a.activeTurn = false; s.b.activeTurn = true; return s; };
const lastTurn = (g, p) => { p.enteredTurn = g.turn; p.enteredSeq = 9; p.sick = false; return p; };
const thisTurn = (g, p) => { p.enteredTurn = g.turn; p.enteredSeq = 10; return p; };

T('Nick Fury: on the other player\'s turn the power-up is not {W} cheaper (he entered on my last turn)', () => {
  const s = offTurn(); for (const n of ['Island', 'Swamp', 'Mountain', 'Forest']) putOn(s.a, n);
  const f = lastTurn(s.a, putOn(s.a, 'Nick Fury, Agent of S.H.I.E.L.D.'));
  D.instantAbilities(s.a);
  check('no power-up: {W}{U}{B}{R}{G} can\'t be paid with four lands', ctr(f) === 0 && !f.exhausted, 'counters ' + ctr(f));
});
T('Nick Fury, control: he entered this turn (flash-speed, on b\'s turn): {U}{B}{R}{G} pays the power-up', () => {
  const s = offTurn(); for (const n of ['Island', 'Swamp', 'Mountain', 'Forest']) putOn(s.a, n);
  const f = thisTurn(s.a, putOn(s.a, 'Nick Fury, Agent of S.H.I.E.L.D.')); f.sick = false;
  D.instantAbilities(s.a);
  check('the power-up resolved (two counters)', ctr(f) === 2, 'counters ' + ctr(f));
});
T('Ruins of Oran-Rief on the other player\'s turn: a colorless creature from my last turn gets no counter', () => {
  const s = offTurn(); const r = putOn(s.a, 'Ruins of Oran-Rief'); const m = lastTurn(s.a, putOn(s.a, 'Memnite'));
  const ab = X.by('Ruins of Oran-Rief').a.activated.find(x => x.fx.some(f => f.type === 'counters')); check('setup: the counter ability is parsed', !!ab);
  G.applyEffects(s.a, ab.fx, r, [], null);
  check('Memnite has no counter', ctr(m) === 0, 'counters ' + ctr(m));
  D.instantAbilities(s.a);
  check('the autopilot does not use it either', ctr(m) === 0 && !r.tapped, 'counters ' + ctr(m) + ', ruins tapped ' + r.tapped);
});
T('Ruins of Oran-Rief, control: a colorless creature that entered this turn (on b\'s turn) gets the counter', () => {
  const s = offTurn(); const r = putOn(s.a, 'Ruins of Oran-Rief'); const m = thisTurn(s.a, putOn(s.a, 'Memnite'));
  const ab = X.by('Ruins of Oran-Rief').a.activated.find(x => x.fx.some(f => f.type === 'counters'));
  G.applyEffects(s.a, ab.fx, r, [], null);
  check('Memnite has a counter', ctr(m) === 1, 'counters ' + ctr(m));
});
T('Oran-Rief, the Vastwood on the other player\'s turn: green creatures from my last turn get nothing, this turn\'s do', () => {
  const s = offTurn(); const r = putOn(s.a, 'Oran-Rief, the Vastwood'); const old = lastTurn(s.a, putOn(s.a, 'Llanowar Elves')); const nw = thisTurn(s.a, putOn(s.a, 'Llanowar Elves'));
  const ab = X.by('Oran-Rief, the Vastwood').a.activated.find(x => x.fx.some(f => f.type === 'counters')); check('setup: the counter ability is parsed', !!ab);
  G.applyEffects(s.a, ab.fx, r, [], null);
  check('the old Elves: none; the new Elves: one', ctr(old) === 0 && ctr(nw) === 1, 'old ' + ctr(old) + ', new ' + ctr(nw));
});
T('Hobgoblin Bandit Lord on the other player\'s turn: Goblins from my last turn are not counted', () => {
  const s = offTurn(); const lord = lastTurn(s.a, putOn(s.a, 'Hobgoblin Bandit Lord')); const b0 = s.b.life;
  const ab = X.by('Hobgoblin Bandit Lord').a.activated.find(x => x.fx.some(f => f.n === 'GOBLINSIN')); check('setup: the damage ability is parsed', !!ab);
  G.applyEffects(s.a, ab.fx, lord, [], null);
  check('no damage to the other player', s.b.life === b0, 'life ' + b0 + ' -> ' + s.b.life);
});
T('Hobgoblin Bandit Lord, control: on my own turn, the Lord that entered this turn counts (1 damage)', () => {
  const s = duel(); s.a.match.seq = 10; s.a.activeTurn = true; s.b.activeTurn = false; const lord = thisTurn(s.a, putOn(s.a, 'Hobgoblin Bandit Lord')); const b0 = s.b.life;
  const ab = X.by('Hobgoblin Bandit Lord').a.activated.find(x => x.fx.some(f => f.n === 'GOBLINSIN'));
  G.applyEffects(s.a, ab.fx, lord, [], null);
  check('1 damage to the other player', s.b.life === b0 - 1, 'life ' + b0 + ' -> ' + s.b.life);
});
const cmdr = (g, n) => { const p = putOn(g, n); p.card = Object.assign({}, p.card, { commander: true }); p.inst.card = p.card; return p; };
T('Forge of Heroes on the other player\'s turn: my commander from my last turn gets no counter (gate and effect)', () => {
  const s = offTurn(); const fo = putOn(s.a, 'Forge of Heroes'); const c = lastTurn(s.a, cmdr(s.a, 'Serra Angel'));
  D.instantAbilities(s.a);
  check('the autopilot does not use Forge of Heroes', ctr(c) === 0 && !fo.tapped, 'counters ' + ctr(c) + ', forge tapped ' + fo.tapped);
  const ab = X.by('Forge of Heroes').a.activated.find(x => x.fx.some(f => f.type === 'forgeCmdr')); check('setup: the Forge ability is parsed', !!ab);
  G.applyEffects(s.a, ab.fx, fo, [], null);
  check('the effect finds no commander that entered this turn', ctr(c) === 0, 'counters ' + ctr(c));
});
T('Forge of Heroes, control: on my turn, the commander cast this turn gets the counter', () => {
  const s = duel(); s.a.match.seq = 10; s.a.activeTurn = true; s.b.activeTurn = false; const fo = putOn(s.a, 'Forge of Heroes'); const c = thisTurn(s.a, cmdr(s.a, 'Serra Angel'));
  const ab = X.by('Forge of Heroes').a.activated.find(x => x.fx.some(f => f.type === 'forgeCmdr'));
  G.applyEffects(s.a, ab.fx, fo, [], null);
  check('one counter', ctr(c) === 1, 'counters ' + ctr(c));
});
T('Practice (solo, no table turn): Forge of Heroes and Oran-Rief still see this turn\'s creatures', () => {
  const g = X.bare(5); g.activeTurn = true; const fo = putOn(g, 'Forge of Heroes'); const c = cmdr(g, 'Serra Angel'); c.enteredTurn = g.turn; const r = putOn(g, 'Oran-Rief, the Vastwood'); const e = putOn(g, 'Llanowar Elves'); e.enteredTurn = g.turn;
  G.applyEffects(g, X.by('Forge of Heroes').a.activated.find(x => x.fx.some(f => f.type === 'forgeCmdr')).fx, fo, [], null);
  G.applyEffects(g, X.by('Oran-Rief, the Vastwood').a.activated.find(x => x.fx.some(f => f.type === 'counters')).fx, r, [], null);
  check('commander and Elves each have a counter', ctr(c) === 1 && ctr(e) === 1, 'cmdr ' + ctr(c) + ', elves ' + ctr(e));
});
T('Ruins of Oran-Rief, a seated person on the other player\'s turn: no target is offered for my last turn\'s creature', () => {
  const s = offTurn(); const r = putOn(s.a, 'Ruins of Oran-Rief'); const m = lastTurn(s.a, putOn(s.a, 'Memnite')); const m2 = lastTurn(s.a, putOn(s.a, 'Memnite'));
  const ab = X.by('Ruins of Oran-Rief').a.activated.find(x => x.fx.some(f => f.type === 'counters'));
  const qs = X.seated(s.a, null, () => G.applyEffects(s.a, ab.fx, r, [], null));
  const t = qs.find(q => q.d.kind === 'target');
  check('no target question with either Memnite, no counter', (!t || !t.d.options.some(o => o === m || o === m2)) && ctr(m) + ctr(m2) === 0, t ? t.d.options.map(o => o.card.name).join() : 'not asked');
});
T('Forge of Heroes and Hobgoblin Bandit Lord in a pod, on another player\'s turn: nothing from my last turn counts', () => {
  const gs = pod(); gs[0].match.seq = 10; gs[0].activeTurn = false; gs[2].activeTurn = true;
  const fo = putOn(gs[0], 'Forge of Heroes'); const c = lastTurn(gs[0], cmdr(gs[0], 'Serra Angel')); const lord = lastTurn(gs[0], putOn(gs[0], 'Hobgoblin Bandit Lord'));
  const life = gs.map(x => x.life);
  D.instantAbilities(gs[0]);
  check('Forge unused, commander without a counter', !fo.tapped && ctr(c) === 0, 'counters ' + ctr(c));
  G.applyEffects(gs[0], X.by('Hobgoblin Bandit Lord').a.activated.find(x => x.fx.some(f => f.n === 'GOBLINSIN')).fx, lord, [], null);
  check('the Lord deals no damage to anyone', gs.every((x, i) => x.life === life[i]), gs.map(x => x.life).join('/'));
});

// ---------------------------------------------------------------- 3) "target opponent": only legal players
T('Forbidden Orchard in a duel: the other player has hexproof (Shalai): no one gets a Spirit', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Forbidden Orchard'); putOn(s.b, 'Shalai, Voice of Plenty');
  check('paid', G.pay(s.a, { generic: 1, pips: [], x: 0 }) != null);
  check('no Spirit for the hexproof player', spirits(s.b) === 0 && spirits(s.a) === 0, 'b ' + spirits(s.b) + ', a ' + spirits(s.a));
});
T('Forbidden Orchard in a duel, seated: no player question, no Spirit for the hexproof player (as the autopilot)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Forbidden Orchard'); putOn(s.b, 'Shalai, Voice of Plenty');
  const qs = X.seated(s.a, null, () => G.pay(s.a, { generic: 1, pips: [], x: 0 }));
  check('no player question, no Spirit', !qs.some(q => q.d.kind === 'player') && spirits(s.b) === 0, qs.map(q => q.d.kind).join());
});
T('Forbidden Orchard, control: without Shalai the other player gets the Spirit', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Forbidden Orchard');
  G.pay(s.a, { generic: 1, pips: [], x: 0 });
  check('one Spirit', spirits(s.b) === 1, 'b ' + spirits(s.b));
});
T('Forbidden Orchard in a pod: the focused opponent has hexproof: the autopilot gives the Spirit to a legal opponent', () => {
  const gs = pod(); putOn(gs[0], 'Forbidden Orchard'); putOn(gs[1], 'Shalai, Voice of Plenty');
  G.pay(gs[0], { generic: 1, pips: [], x: 0 });
  check('the hexproof player gets none, one other opponent gets one', spirits(gs[1]) === 0 && spirits(gs[2]) + spirits(gs[3]) === 1, gs.map(spirits).join('/'));
});
T('Forbidden Orchard in a pod, a seated person: the sheet offers only the legal opponents; the default is the autopilot\'s pick', () => {
  const gs = pod(); putOn(gs[0], 'Forbidden Orchard'); putOn(gs[1], 'Shalai, Voice of Plenty');
  const qs = X.seated(gs[0], null, () => G.pay(gs[0], { generic: 1, pips: [], x: 0 }));
  const q = qs.find(x => x.d.kind === 'player');
  check('asked, without the hexproof player', !!q && !q.d.options.includes(gs[1]) && q.d.options.length === 2, q ? q.d.options.map(o => o.pid).join() : 'not asked');
  check('the default got the Spirit (the same as the autopilot)', spirits(gs[1]) === 0 && spirits(gs[2]) + spirits(gs[3]) === 1, gs.map(spirits).join('/'));
});
T('Forbidden Orchard in a pod, every opponent has hexproof: no Spirit, no question', () => {
  const gs = pod(); putOn(gs[0], 'Forbidden Orchard'); for (const k of [1, 2, 3]) putOn(gs[k], 'Shalai, Voice of Plenty');
  const qs = X.seated(gs[0], null, () => G.pay(gs[0], { generic: 1, pips: [], x: 0 }));
  check('nobody asked, no Spirit', !qs.some(x => x.d.kind === 'player') && gs.every(x => spirits(x) === 0), gs.map(spirits).join('/'));
});
T('Tataru Taru in a pod: "target opponent may draw": the hexproof focused opponent is not the target', () => {
  const gs = pod(); putOn(gs[1], 'Shalai, Voice of Plenty'); gs.forEach(x => { x.library = x.library.slice(0, 10); });
  const h = gs.map(x => x.hand.length);
  X.cast(gs[0], 'Tataru Taru', true);
  check('the hexproof player drew nothing; another opponent drew one', gs[1].hand.length === h[1] && (gs[2].hand.length - h[2]) + (gs[3].hand.length - h[3]) === 1, gs.map((x, i) => x.hand.length - h[i]).join('/'));
});
T('Tataru Taru in a pod, seated: the player sheet leaves out the hexproof opponent', () => {
  const gs = pod(); putOn(gs[1], 'Shalai, Voice of Plenty');
  const qs = X.seated(gs[0], null, () => X.cast(gs[0], 'Tataru Taru', true));
  const ps = qs.filter(x => x.d.kind === 'player');
  check('every player question leaves out the hexproof player', ps.length > 0 && ps.every(x => !x.d.options.includes(gs[1])), ps.map(x => x.d.options.map(o => o.pid).join()).join(' | ') || 'not asked');
  check('asked once (the trigger\'s target, not again by its effect)', ps.length === 1, ps.length + ' questions');
});
T('Tataru Taru in a duel, the other player has hexproof: they don\'t draw (no legal target)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.b, 'Shalai, Voice of Plenty'); const h = s.b.hand.length, ha = s.a.hand.length;
  X.cast(s.a, 'Tataru Taru', true);
  check('the other player drew nothing', s.b.hand.length === h, 'b drew ' + (s.b.hand.length - h) + ', a drew ' + (s.a.hand.length - ha));
});
X.done();
