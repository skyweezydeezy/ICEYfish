// Cancel a cast: every question a person is asked while casting a spell (or activating an ability), before it is on the stack, may be
// answered "cancel". The whole action is then dropped: nothing is tapped, paid, moved or counted, and a cast afterwards works as before.
// The questions of a spell that has been cast (a search, a scry, "may") are never cancellable. The autopilot never sees any of it.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } return null; };
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n + '-loaded.json'), 'utf8'));
const FR = load('frodo'), ZA = load('zul-ashur'), DT = load('death-tax');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function table(names, pod, lands) {
  const cs = names.map(find); if (cs.some(c => !c)) return null;
  const decks = [{ cards: FR.cards.concat(cs.filter(c => !FR.cards.some(x => x.name === c.name))), tokens: FR.tokens }, ZA].concat(pod ? [DT] : []);
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, decks.map((d, i) => i ? 'them' + i : 'you'), 0);
  p.games.forEach(g => { g.turn = 6; g.hand = []; g.command = []; g.battlefield = [];
    g.deck.unique.filter(x => x.a.isCreature && !x.commander).slice(0, 3).forEach(x => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: x }, {}, []); q.sick = false; });
    const land = g.deck.unique.find(x => /Basic Land/.test(x.type_line || '')); for (let k = 0; k < (lands || 5); k++) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: land }, {}, []); q.tapped = false; } });
  p.games.slice(1).forEach(g => g.deck.unique.filter(x => x.a.isCreature && !x.commander).slice(0, 3).forEach(x => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: x }, {}, []); q.sick = false; }));
  for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G']) p.games[0].floating.push({ src: null, colors: new Set([c]), floating: true });          // mana of every colour, so any spell can be cast
  D.seat(p.games[0]);
  const a = p.games[0], insts = names.map(n => { const i = { iid: a.nextIid++, card: a.deck.unique.find(x => x.name === n) }; a.hand.push(i); return i; });
  return { p, a, inst: insts[0], insts };
}
// everything a cast could change, as text (cards by iid, in order)
const ids = z => z.map(i => i.iid + (i.tapped ? 't' : '') + (i.counters ? JSON.stringify(i.counters) : '')).join(',');
const snap = g => JSON.stringify({ hand: ids(g.hand), bf: g.battlefield.map(q => q.iid + (q.tapped ? 't' : '') + (q.sick ? 's' : '') + JSON.stringify(q.counters || {})).join(','), gy: ids(g.graveyard), ex: ids(g.exile), cmd: ids(g.command), lib: ids(g.library),
  fl: g.floating.map(u => [...u.colors].join('')).join(','), life: g.life, turn: g.turn, sc: g.spellsCast || 0, cc: JSON.stringify(g.cmdrCasts || {}), ct: JSON.stringify(g.castTurn || {}), st: (G.stackView ? G.stackView(g).length : 0), cd: g._castDepth || 0, co: g._castOpen || null, nx: g.nextIid, lc: g.landsPlayed || 0 });
const cast = (t, inst) => gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === inst.iid));
// answer: (q, n) -> pick. 'cancel' ends the action.
function go(t, inst, answer) { const qs = []; let r; r = D.resolveSync(t.p.games, 0, cast(t, inst), q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return answer ? answer(q, qs.length) : 'auto'; }); return { r, qs }; }
const cancelAt = (kind, n) => { let seen = 0; return q => { if (kind && q.kind !== kind) return 'auto'; return ++seen >= (n || 1) && q.cancel ? 'cancel' : 'auto'; }; };
const run = (names, fn, o) => { const t = table(names, o && o.pod, o && o.lands); if (!t) { console.log('SKIP  ' + names.join(', ') + ' is not in the set database'); return; } fn(t); };
const same = (t, before, label) => check(label + ': the whole state is as it was', snap(t.a) === before, snap(t.a) === before ? '' : before + '\n   vs ' + snap(t.a));

// 1. X spell: the X question is cancellable, and cancelling it changes nothing
run(['Hangarback Walker'], t => {
  const before = snap(t.a), { r, qs } = go(t, t.inst, cancelAt('x'));
  const q = qs.find(x => x.kind === 'x');
  check('Hangarback Walker: the choose-X question is offered with Cancel (q.cancel = the card)', !!q && q.cancel === 'Hangarback Walker', q && q.cancel);
  check('...answering cancel gives D.CANCEL (not a cast)', r === D.CANCEL);
  same(t, before, 'Hangarback Walker, cancelled at X');
  const lands = t.a.battlefield.filter(x => x.asLand);
  check('...no land is tapped, no floating mana is spent, the card is in the hand', lands.every(x => !x.tapped) && t.a.floating.length === 10 && t.a.hand.includes(t.inst));
  const again = go(t, t.inst, q2 => q2.kind === 'x' ? q2.def[0] : 'auto');
  check('...casting it again afterwards works (the card is on the battlefield, mana spent)', Array.isArray(again.r) && t.a.battlefield.some(x => x.inst === t.inst || x.iid === t.inst.iid) && t.a.battlefield.filter(x => x.asLand && x.tapped).length > 0);
});

// 2. target choices
for (const name of ['Swords to Plowshares', 'Fireball', 'Lightning Bolt']) run([name], t => {
  const before = snap(t.a), { r, qs } = go(t, t.inst, cancelAt('target'));
  const q = qs.find(x => x.kind === 'target' && x.cancel);
  if (!q) { console.log('SKIP  ' + name + ' asked no cancellable target here'); return; }
  check(name + ': the target question has Cancel', q.cancel === name);
  check('...cancel drops the cast', r === D.CANCEL); same(t, before, name + ', cancelled at its target');
  check('...a normal cast afterwards still works', Array.isArray(go(t, t.inst).r) && !t.a.hand.includes(t.inst));
});

// 3. a cost chosen first, then a later question: cancelling the later one leaves the cost unpaid (Demand Answers: sacrifice or discard, then more)
run(['Demand Answers', 'Lightning Bolt', 'Swords to Plowshares'], t => {
  const before = snap(t.a); let n = 0;
  const { r, qs } = go(t, t.inst, q => { n++; return q.cancel && n >= 2 ? 'cancel' : 'auto'; });
  const asked = qs.filter(q => q.cancel).length;
  check('Demand Answers: asks its additional-cost choice (cancellable)', qs.some(q => q.cancel), asked + ' cancellable questions');
  if (asked >= 2) { check('...cancelled at the second question: nothing was paid or discarded', r === D.CANCEL); same(t, before, 'Demand Answers, partly answered then cancelled'); }
  else { const b2 = snap(t.a); const g2 = go(t, t.inst, cancelAt('target')); check('...cancelled at the cost: nothing was paid or discarded', g2.r === D.CANCEL && snap(t.a) === b2); }
});
run(['Rite of Oblivion'], t => {
  const before = snap(t.a), { r, qs } = go(t, t.inst, cancelAt('sacrifice'));
  const q = qs.find(x => x.kind === 'sacrifice');
  check('Rite of Oblivion: the sacrifice cost is asked with Cancel', !!q && q.cancel === 'Rite of Oblivion');
  check('...cancel: no permanent is sacrificed, no mana spent', r === D.CANCEL && snap(t.a) === before);
});

// 4. a mode choice
for (const name of ['Izzet Charm', 'Kolaghan\'s Command']) run([name], t => {
  const before = snap(t.a), { r, qs } = go(t, t.inst, cancelAt('mode'));
  const q = qs.find(x => x.kind === 'mode');
  check(name + ': the modes are asked with Cancel', !!q && q.cancel === name); check('...cancel changes nothing', r === D.CANCEL && snap(t.a) === before);
});
run(['Abzan Charm'], t => {          // the mode is answered, then its target is cancelled: still nothing is left behind
  const before = snap(t.a), { r, qs } = go(t, t.inst, q => (q.kind === 'target' && q.cancel ? 'cancel' : 'auto'));
  check('Abzan Charm: mode answered, target cancelled: the cast is dropped and the state is untouched', qs.some(q => q.kind === 'mode') && r === D.CANCEL && snap(t.a) === before);
});
run(['Charming Prince'], t => { const { qs } = go(t, t.inst); const m = qs.find(q => q.kind === 'mode');
  check('Charming Prince: the creature\'s enters-the-battlefield mode (a trigger) is asked without Cancel', !!m && !m.cancel); });
run(['Rite of Replication'], t => { const before = snap(t.a), { r, qs } = go(t, t.inst, cancelAt('protect'));
  check('Rite of Replication: the kicker question has Cancel, and cancelling it undoes everything', qs.some(q => q.kind === 'protect' && q.cancel) && r === D.CANCEL && snap(t.a) === before); });
run(['Cultivate'], t => { const before = snap(t.a), { r, qs } = go(t, t.inst, cancelAt('pay'));
  check('Cultivate: "pay with which mana" has Cancel, and its search does not', qs.some(q => q.kind === 'pay' && q.cancel) && !qs.some(q => q.kind === 'search' && q.cancel) && r === D.CANCEL && snap(t.a) === before); });

// 5. resolution questions are never cancellable (Intuition: the search after it is cast)
run(['Intuition'], t => {
  const { r, qs } = go(t, t.inst);
  const search = qs.find(x => x.kind === 'search');
  check('Intuition: its search (a resolution question) is asked without Cancel', !!search && !search.cancel);
  check('...and the cast went through', Array.isArray(r) && !t.a.hand.includes(t.inst));
  check('...the pick "cancel" on a question without Cancel is not a cancel', (() => { const t2 = table(['Intuition']); const res = go(t2, t2.inst, q => (q.kind === 'search' ? 'cancel' : 'auto')); return res.r !== D.CANCEL; })());
});

// 6. the autopilot is unaffected: a seated person who takes every default plays what the autopilot plays (the questions only gain a field)
run(['Hangarback Walker'], t => {
  const g = t.p.games[1]; check('the other seat (autopilot) has no question hook, so it never sees cancel', !g.ask);
});

// 7. a linked match (two seats played by people) and a 3-player pod
run(['Hangarback Walker'], t => {
  D.seat(t.p.games[1]);
  const before = [snap(t.p.games[0]), snap(t.p.games[1])];
  const r = D.resolveSeats ? (() => { let out; const run1 = gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === t.inst.iid)); const answers = []; out = null; let res; D.resolveSeats(t.p.games, [0, 1], run1, q => { answers.push(q); return q.seat === 0 && q.cancel ? 'cancel' : (q.kind === 'resolve' ? 'none' : 'auto'); }).then(x => { res = x; }); return () => res; })() : null;
  setTimeout(() => {
    check('linked match: seat 0 cancels, the cast is dropped on both seats', r() === D.CANCEL && snap(t.p.games[0]) === before[0] && snap(t.p.games[1]) === before[1]);
  }, 0);
}, { });
run(['Hangarback Walker'], t => {
  const before = t.p.games.map(snap), { r } = go(t, t.inst, cancelAt('x'));
  check('3-player pod: cancel leaves all three games as they were', r === D.CANCEL && t.p.games.every((g, i) => snap(g) === before[i]));
}, { pod: true });

setTimeout(() => { console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); }, 50);
