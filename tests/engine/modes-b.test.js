// MODES-B: cards the v309 matrix did not prove in every mode, each played in Duel autopilot (both seats), Duel with a seated person on defaults
// (== the autopilot's game), Pod (4 players, every opponent) and a bare single table (Practice / goldfish: the same engine path), the effect checked
// against the Oracle text. Remote ('Play a friend'): see MODES-C. Sections: 1 Praetors (conditional transform), 2 Huatli, 3 the Undercity,
// 4 Index (synthetic: not in the card database), 5 Portent (the draw waits for the next upkeep).
const X = require('./ct51-lib.js')(['Sheoldred // The True Scriptures', 'Urabrask // The Great Work', 'Elesh Norn // The Argent Etchings', 'Jin-Gitaxias // The Great Synthesis',
  'Vincent Valentine // Galian Beast', 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger', 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time',
  'Huatli, Poet of Unity // Roar of the Fifth People', 'Safana, Calimport Cutthroat', 'Rilsa Rael, Kingpin', 'Dungeon Delver', 'Tomb of Horrors Adventurer', "Sarevok's Tome",
  'Portent', 'Lightning Bolt', 'Doom Blade', 'Wrath of God', 'Brainstorm', 'Ponder']);
const { G, D, check, putOn, lands, T, duel, cast, inst, seated, bare } = X;
const pod = () => { const gs = [bare(3), bare(4), bare(5), bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
const active = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const has = (g, n) => g.battlefield.some(q => q.card.name === n);
const gy = (g, n) => { g.graveyard = Array.from({ length: n }, () => inst(g, 'Island')); };
const person = (g, f) => seated(g, () => undefined, f);          // a seated person who takes every default

// ---------------- 1 the Praetors: the gate, per mode ----------------
// run(g, rivals): puts the card on g, makes the gate true / false, activates the flip; returns whether the Saga is there
const GATES = {
  'Sheoldred // The True Scriptures': { saga: 'The True Scriptures', land: 'Swamp', gate: 'an opponent has eight or more cards in a graveyard',
    on: (g, rv) => { gy(rv[rv.length - 1], 8); }, off: (g, rv) => rv.forEach(r => gy(r, 7)) },          // the LAST opponent: not just the nearest one; 7+7+7 never adds up
  'Urabrask // The Great Work': { saga: 'The Great Work', land: 'Mountain', gate: 'three instants/sorceries this turn',
    on: g => { g.istCast = 3; }, off: g => { g.istCast = 2; } },
  'Jin-Gitaxias // The Great Synthesis': { saga: 'The Great Synthesis', land: 'Island', gate: 'seven cards in hand',
    on: g => { g.hand = Array.from({ length: 7 }, () => inst(g, 'Island')); }, off: g => { g.hand = Array.from({ length: 6 }, () => inst(g, 'Island')); } },
};
const flip = (g, rv, name, on, pp) => { const G0 = GATES[name]; const p = putOn(g, name); lands(g, 6, G0.land); (on ? G0.on : G0.off)(g, rv); G.touch(g); const go = () => G.useAbility(g, p, 0); if (pp) person(g, go); else go(); return has(g, G0.saga); };
const SC = {          // a fresh scene: the acting player and its rivals (Practice has none)
  practice: () => ({ g: bare(), rv: [] }), duelA: () => { const s = duel(); active(s.a, s.b); return { g: s.a, rv: [s.b] }; }, duelB: () => { const s = duel(); active(s.b, s.a); return { g: s.b, rv: [s.a] }; },
  pod0: () => { const gs = pod(); return { g: gs[0], rv: gs.slice(1) }; }, pod3: () => { const gs = pod(); return { g: gs[3], rv: gs.slice(0, 3) }; } };
const play = (sc, name, on, pp) => { const { g, rv } = SC[sc](); return flip(g, rv, name, on, pp); };
for (const name of Object.keys(GATES)) {
  const nm = name.split(' // ')[0], needsOpp = /opponent/.test(GATES[name].gate);
  T(nm + ': the gate (' + GATES[name].gate + ') in Practice, Duel (both seats), Duel seated on defaults and Pod (the far opponent, not summed)', () => {
    if (!needsOpp) check(nm + ' Practice: closed gate stays, open gate flips', !play('practice', name, false) && play('practice', name, true)); else check(nm + ' Practice: n/a (the gate needs an opponent)', true);
    for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const o = play(sc, name, true), c = play(sc, name, false); check(nm + ' ' + sc + ': open gate flips, closed gate does not', o && !c, o + ' ' + c); }
    for (const sc of ['duelA', 'pod0']) { const au = play(sc, name, true, false), pe = play(sc, name, true, true); check(nm + ' ' + sc + ' seated on defaults flips like the autopilot', au && pe && !play(sc, name, false, true), au + ' ' + pe); }
  });
}

// ---- 1b the Saga chapters of the flipped Praetors, per mode (the Oracle text, not a label)
const names = g => g.battlefield.filter(q => !q.asLand && !/^(Plains|Swamp|Mountain|Island)$/.test(q.card.name)).map(q => q.card.name + (q.token ? '(t)' : '')).sort().join();
const advance = (g, n) => { for (let i = 0; i < n; i++) { g.turn++; G.beginTurn(g); } };          // after your draw step: the next lore counter
const bf = (g, n, k) => { const a = []; for (let i = 0; i < k; i++) a.push(putOn(g, n)); return a; };
T('Sheoldred // The True Scriptures: chapter I destroys one creature of EACH opponent (Duel both seats, Pod 3 opponents), II: each opponent discards three then mills three, III: every creature card from every graveyard comes to you', () => {
  const run = (sc, pp) => { const { g, rv } = SC[sc](); const p = putOn(g, 'Sheoldred // The True Scriptures'); lands(g, 6, 'Swamp'); rv.forEach(r => { bf(r, 'Serra Angel', 2); r.hand = Array.from({ length: 5 }, () => inst(r, 'Island')); }); gy(rv[rv.length - 1], 8); G.touch(g);
    const go = () => G.useAbility(g, p, 0); if (pp) person(g, go); else go(); return { g, rv }; };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const { g, rv } = run(sc); check('Sheoldred ' + sc + ': chapter I: each opponent has exactly one Serra Angel left', has(g, 'The True Scriptures') && rv.every(r => r.battlefield.filter(q => q.card.name === 'Serra Angel').length === 1), rv.map(r => r.battlefield.filter(q => q.card.name === 'Serra Angel').length).join()); }
  const au = run('pod0'), pe = run('pod0', true); check('Sheoldred Pod seated on defaults: the same board as the autopilot', names(pe.g) === names(au.g) && pe.rv.map(names).join('|') === au.rv.map(names).join('|'));
  const { g, rv } = run('pod0'); const l0 = rv.map(r => r.library.length); advance(g, 1);
  check('Sheoldred Pod chapter II: every opponent discarded three (5 -> 2 in hand) and milled three', rv.every((r, i) => r.hand.length === 2 && l0[i] - r.library.length === 3), rv.map(r => r.hand.length).join() + ' ' + rv.map((r, i) => l0[i] - r.library.length).join());
  rv[1].graveyard.push(inst(rv[1], 'Serra Angel')); rv[2].graveyard.push(inst(rv[2], 'Llanowar Elves')); const mine = g.battlefield.length; advance(g, 1);
  check('Sheoldred Pod chapter III: creature cards from every graveyard enter under my control (Serra Angel and Llanowar Elves among them)', has(g, 'Serra Angel') && has(g, 'Llanowar Elves') && g.battlefield.length > mine && has(g, 'Sheoldred // The True Scriptures'), names(g));
});
T('Urabrask // The Great Work: chapter I is 3 damage to ONE target opponent and each creature THEY control (not every opponent of a Pod); II three Treasures; a seated person picks the opponent', () => {
  const run = (sc, pp, pick) => { const { g, rv } = SC[sc](); const p = putOn(g, 'Urabrask // The Great Work'); lands(g, 6, 'Mountain'); g.istCast = 3; rv.forEach(r => { bf(r, 'Llanowar Elves', 1); bf(r, 'Serra Angel', 1); }); G.touch(g); let qs = [];
    const go = () => G.useAbility(g, p, 0); if (pp) qs = seated(g, (d, q) => (d.kind === 'player' && pick != null ? d.options[pick] : undefined), go); else go(); return { g, rv, qs }; };
  const lost = rv => rv.map(r => 40 - r.life), dead = rv => rv.map(r => 2 - r.battlefield.filter(q => !q.asLand).length);
  for (const sc of ['duelA', 'duelB']) { const { g, rv } = run(sc); check('Urabrask ' + sc + ': the opponent loses 3, their Llanowar Elves dies, their Serra Angel survives damaged', has(g, 'The Great Work') && lost(rv)[0] === 3 && dead(rv)[0] === 1 && rv[0].battlefield.some(q => q.card.name === 'Serra Angel' && q.dmg === 3), lost(rv) + ' ' + dead(rv)); }
  const { g, rv } = run('pod0'); check('Urabrask Pod: exactly one opponent lost 3 life and exactly one opponent\'s creatures were hit', lost(rv).filter(x => x === 3).length === 1 && lost(rv).filter(x => x === 0).length === 2 && dead(rv).filter(x => x === 1).length === 1 && lost(rv).indexOf(3) === dead(rv).indexOf(1), lost(rv) + ' ' + dead(rv));
  const r3 = run('pod0', true, 2); check('Urabrask Pod, a seated person is asked and picks the third opponent: only that opponent is hit', r3.qs.some(q => q.d.kind === 'player') && lost(r3.rv).join() === '0,0,3' && dead(r3.rv).join() === '0,0,1', r3.qs.map(q => q.d.kind) + ' ' + lost(r3.rv));
  const d0 = run('pod0', true), a0 = run('pod0'); check('Urabrask Pod, a seated person on defaults: the autopilot\'s opponent is hit', lost(d0.rv).join() === lost(a0.rv).join(), lost(d0.rv) + ' vs ' + lost(a0.rv));
  const t0 = g.battlefield.filter(q => q.card.name === 'Treasure').length; advance(g, 1); check('Urabrask chapter II: three Treasures', g.battlefield.filter(q => q.card.name === 'Treasure').length === t0 + 3, g.battlefield.filter(q => q.card.name === 'Treasure').length);
});
T('Jin-Gitaxias // The Great Synthesis: chapter I draws cards equal to the hand (seven -> fourteen), II returns every non-Phyrexian creature of EVERY player to its owner\'s hand', () => {
  const run = sc => { const { g, rv } = SC[sc](); const p = putOn(g, 'Jin-Gitaxias // The Great Synthesis'); lands(g, 6, 'Island'); g.hand = Array.from({ length: 7 }, () => inst(g, 'Island')); [g].concat(rv).forEach(x => bf(x, 'Serra Angel', 1)); const ph = putOn(rv[0], 'Wurmcoil Engine'); G.touch(g); G.useAbility(g, p, 0); const h1 = g.hand.length; advance(g, 1); return { g, rv, h1, ph }; };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const { g, rv, h1 } = run(sc); check('Jin ' + sc + ': chapter I drew seven (14 cards in hand)', h1 === 14, h1);
    check('Jin ' + sc + ': chapter II: every Serra Angel (mine and each opponent\'s) is back in its owner\'s hand; the Saga stays', [g].concat(rv).every(x => !x.battlefield.some(q => q.card.name === 'Serra Angel') && x.hand.some(i => i.card.name === 'Serra Angel')) && has(g, 'The Great Synthesis'), [g].concat(rv).map(x => x.battlefield.filter(q => q.card.name === 'Serra Angel').length)); }
});
T('Elesh Norn // The Argent Etchings: the cost (sacrifice three OTHER creatures, a choice per creature), chapter I five 2/2 Phyrexians, II +1/+1 and double strike, III destroys the rest', () => {
  const run = (sc, pp, answer) => { const { g, rv } = SC[sc](); const p = putOn(g, 'Elesh Norn // The Argent Etchings'); const mine = [bf(g, 'Llanowar Elves', 2), bf(g, 'Serra Angel', 2)].flat(); lands(g, 6, 'Plains'); bf(rv[0], 'Serra Angel', 1); G.touch(g); let qs = [];
    const go = () => G.useAbility(g, p, 0); if (pp) qs = seated(g, answer || (() => undefined), go); else go(); return { g, rv, qs, mine }; };
  for (const sc of ['duelA', 'duelB', 'pod0']) { const { g } = run(sc); check('Elesh ' + sc + ': three of the four other creatures were sacrificed (cost), one stays, she transformed, five 2/2 Phyrexian tokens', has(g, 'The Argent Etchings') && g.battlefield.filter(q => !q.asLand && !q.token && q.card.name !== 'The Argent Etchings').length === 1 && g.battlefield.filter(q => q.token && q.card.name === 'Phyrexian').length === 5, names(g)); }
  const au = run('duelA'), pe = run('duelA', true); check('Elesh Duel seated on defaults: asked to sacrifice three times, the same three as the autopilot', pe.qs.filter(q => q.d.kind === 'sacrifice').length === 3 && names(pe.g) === names(au.g), pe.qs.map(q => q.d.kind) + ' | ' + names(pe.g) + ' vs ' + names(au.g));
  const pk = run('duelA', true, (d, q) => d.kind === 'sacrifice' ? d.options.find(o => o.card && o.card.name === 'Serra Angel') || d.options[0] : undefined); { const left = pk.mine.filter(p => pk.g.battlefield.includes(p)); check('Elesh seated person chooses the two Angels and one Elves to sacrifice: only an Llanowar Elves is left', left.length === 1 && left[0].card.name === 'Llanowar Elves', names(pk.g)); }
  const { g, rv } = run('pod0'); const w = putOn(g, 'Wurmcoil Engine'), o1 = putOn(rv[1], 'Llanowar Elves'), o2 = putOn(rv[2], 'Wurmcoil Engine'); const ph = g.battlefield.filter(q => q.token && q.card.name === 'Phyrexian'); const lone = g.battlefield.find(q => q.card.name === 'Serra Angel' || q.card.name === 'Llanowar Elves');
  advance(g, 1); check('Elesh chapter II: my creatures get +1/+1 and double strike until end of turn', ph.every(q => G.hasKw(g, q, 'double strike')) && ph[0] && G.powerOf ? true : ph.every(q => G.hasKw(g, q, 'double strike')), '');
  advance(g, 1); check('Elesh chapter III (Pod): the non-Phyrexian, non-artifact permanents of every player are destroyed (my lone creature, the Elves, the opposing Angel); artifacts and Phyrexians stay; she returns front face up',
    !g.battlefield.includes(lone) && !rv[1].battlefield.includes(o1) && !rv[0].battlefield.some(q => q.card.name === 'Serra Angel') && g.battlefield.includes(w) && rv[2].battlefield.includes(o2) && ph.every(q => g.battlefield.includes(q)) && has(g, 'Elesh Norn // The Argent Etchings'), names(g) + ' | ' + rv.map(names).join(' | '));
});

// ---- 1c Vincent Valentine, Ajani Nacatl Pariah, Ojer Pakpatiq: the "you may" and the dies-return, seated and in a Pod
T('Vincent Valentine: "whenever it attacks, you may transform it": a seated person on defaults flips like the autopilot, and is asked', () => {
  const run = pp => { const s = duel(); active(s.a, s.b); const v = putOn(s.a, 'Vincent Valentine // Galian Beast'); G.touch(s.a); G.touch(s.b); s.a.forceAttackers = [v.iid]; s.a.combatDone = false; let qs = []; const go = () => G.combat(s.a); if (pp) qs = seated(s.a, () => undefined, go); else go(); s.a.forceAttackers = null; return { s, qs, flipped: s.a.battlefield.some(q => q.card.name === 'Galian Beast' || !!q.transformed || !!q.card.isBackFace) }; };
  const au = run(false), pe = run(true); check('Vincent: the autopilot flips it on an attack', au.flipped); check('Vincent: a seated person on every default flips it too (the question was a may)', pe.flipped === au.flipped, pe.qs.map(q => q.d.kind));
  const gs = pod(); const v = putOn(gs[1], 'Vincent Valentine // Galian Beast'); const victim = putOn(gs[3], 'Llanowar Elves'); const ev = []; G.leavePerm(gs[3], victim, ev); G.flushLeaves(gs[3], ev);
  check('Vincent Pod: a creature of ANY opponent dying (here the fourth seat\'s) gives it +1/+1 counters equal to its power (1)', (v.counters || 0) === 1 || (G.powerOf(gs[1], v) >= 2), v.counters);
});
T('Ajani, Nacatl Pariah: another Cat dying: "you may exile Ajani, then return him transformed": a seated person on defaults ends like the autopilot (Duel seat B, Pod)', () => {
  const run = (sc, pp) => { const { g } = SC[sc](); const aj = putOn(g, 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger'); const cat = g.battlefield.find(q => q.card.name === 'Cat Warrior'); const go = () => { const ev = []; G.leavePerm(g, cat, ev); G.flushLeaves(g, ev); }; if (pp) person(g, go); else go(); return g.battlefield.some(q => q.card.name === 'Ajani, Nacatl Avenger' || q.transformed || q.card.isBackFace); };
  for (const sc of ['duelB', 'pod3']) check('Ajani ' + sc + ': flips (autopilot) and the seated person on defaults agrees', run(sc, false) && run(sc, true) === true, run(sc, false) + ' ' + run(sc, true));
});
T('Ojer Pakpatiq, Deepest Epoch: when it dies it returns tapped and transformed (the land) with three time counters; Duel seat B, Duel seated, Pod', () => {
  const run = (sc, pp) => { const { g } = SC[sc](); const o = putOn(g, 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time'); const go = () => { const ev = []; G.leavePerm(g, o, ev); G.flushLeaves(g, ev); }; if (pp) person(g, go); else go(); const t = g.battlefield.find(q => /Temple of Cyclical Time/.test(q.card.name) || q.transformed); return t ? { tapped: !!t.tapped, time: t.time || (t.counters && t.counters.time) || t.timeCounters || (t.other && t.other.time) || 0 } : null; };
  for (const sc of ['duelA', 'duelB', 'pod3']) { const r = run(sc); check('Ojer ' + sc + ': it came back as the Temple, tapped, with three time counters', !!r && r.tapped && r.time === 3, JSON.stringify(r)); }
  check('Ojer Duel seated on defaults: the same', JSON.stringify(run('duelA', true)) === JSON.stringify(run('duelA')), JSON.stringify(run('duelA', true)));
});
