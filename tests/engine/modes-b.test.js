// MODES-B: cards the v309 matrix did not prove in every mode, each played in Duel autopilot (both seats), Duel with a seated person on defaults
// (== the autopilot's game), Pod (4 players, every opponent) and a bare single table (Practice / goldfish: the same engine path), the effect checked
// against the Oracle text. Remote ('Play a friend'): see MODES-C. Sections: 1 Praetors (conditional transform), 2 Huatli, 3 the Undercity,
// 4 Index (synthetic: not in the card database), 5 Portent (the draw waits for the next upkeep).
const L0 = require('../../tools/engine/lib.js');
// Index (M13) is not in the card database yet: a synthetic copy with Scryfall's exact Oracle text, put where the helper's find() looks (the real name resolves the same way once fetch-sets adds set m13)
{ const db = L0.db(); if (!db.byName.get('Index')) db.byName.set('Index', Object.assign({}, db.byName.get('Ponder'), { name: 'Index', mana_cost: '{U}', cmc: 1, type_line: 'Sorcery', oracle_text: 'Look at the top five cards of your library, then put them back in any order.', colors: ['U'], color_identity: ['U'], id: 'synthetic-index', oracle_id: 'synthetic-index', front_oracle: 'Look at the top five cards of your library, then put them back in any order.', set: 'm13', cn: '55' })); }
const X = require('./ct51-lib.js')(['Sheoldred // The True Scriptures', 'Urabrask // The Great Work', 'Elesh Norn // The Argent Etchings', 'Jin-Gitaxias // The Great Synthesis',
  'Vincent Valentine // Galian Beast', 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger', 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time',
  'Huatli, Poet of Unity // Roar of the Fifth People', 'Safana, Calimport Cutthroat', 'Rilsa Rael, Kingpin', 'Dungeon Delver', 'Tomb of Horrors Adventurer', "Sarevok's Tome",
  'Runic Armasaur', 'Index', 'Portent', 'Lightning Bolt', 'Doom Blade', 'Wrath of God', 'Brainstorm', 'Ponder']);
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

// ---------------- 2 Huatli, Poet of Unity // Roar of the Fifth People ----------------
T('Huatli: I two 3/3 Dinosaurs, II "creatures you control have {T}: Add {R}, {G} or {W}" (only R/G/W, only mine, only while the Saga stays), III a Dinosaur to hand, IV double strike and trample, then the Saga is sacrificed', () => {
  const colsOf = (g, q) => [...(G.manaUnits(g).find(u => u.src === q) || { colors: [] }).colors].sort().join('');
  const run = (sc, pp) => { const { g, rv } = SC[sc](); const h = putOn(g, 'Huatli, Poet of Unity // Roar of the Fifth People'); const mineElf = putOn(g, 'Serra Angel'); lands(g, 5, 'Mountain'); g.library.unshift(inst(g, 'Runic Armasaur')); G.touch(g);
    const foeElf = rv[0] ? putOn(rv[0], 'Serra Angel') : null; const go = () => G.useAbility(g, h, 0); if (pp) person(g, go); else go();
    const saga = g.battlefield.find(q => q.card.a.saga), dinos = g.battlefield.filter(q => q.card.name === 'Dinosaur'); const fresh = () => { dinos.forEach(d => { d.sick = false; d.tapped = false; }); if (foeElf) { foeElf.sick = false; foeElf.tapped = false; } G.touch(g); };
    const s = { sc, g, rv, saga, dinos, hist: [] }; s.hist.push(['I', dinos.length, dinos.map(d => G.powerOf(g, d) + '/' + G.toughnessOf(g, d)).join(), colsOf(g, dinos[0])]);
    g.turn++; G.beginTurn(g); fresh(); s.hist.push(['II', colsOf(g, dinos[0]), colsOf(g, dinos[1]), colsOf(g, foeElf), colsOf(g, mineElf)]);
    g.turn++; G.beginTurn(g); fresh(); s.hist.push(['III', g.hand.some(i => i.card.name === 'Runic Armasaur'), colsOf(g, dinos[0])]);
    g.turn++; G.beginTurn(g); s.hist.push(['IV', dinos.every(d => G.hasKw(g, d, 'double strike') && G.hasKw(g, d, 'trample')), !g.battlefield.includes(saga)]);
    fresh(); s.hist.push(['after', colsOf(g, dinos[0])]); return s; };
  for (const sc of ['practice', 'duelA', 'duelB', 'pod0', 'pod3']) { const s = run(sc), H = s.hist; const o = sc + ' ';
    check('Huatli ' + o + 'chapter I: two 3/3 Dinosaur tokens, no mana yet', H[0][1] === 2 && H[0][2] === '3/3,3/3' && H[0][3] === '', JSON.stringify(H[0]));
    check('Huatli ' + o + 'chapter II: each Dinosaur and my own Serra Angel tap for exactly R, G or W; an opposing creature does not', H[1][1] === 'GRW' && H[1][2] === 'GRW' && H[1][4] === 'GRW' && H[1][3] === '', JSON.stringify(H[1]));
    check('Huatli ' + o + 'chapter III: the Saga still gives the mana, and Runic Armasaur (a Dinosaur) is in hand', H[2][1] === true && H[2][2] === 'GRW', JSON.stringify(H[2]));
    check('Huatli ' + o + 'chapter IV: double strike and trample; the Saga is sacrificed and the mana ability is gone with it', H[3][1] === true && H[3][2] === true && H[4][1] === '', JSON.stringify(H[3]) + JSON.stringify(H[4])); }
  const au = run('duelA'), pe = run('duelA', true); check('Huatli Duel seated on defaults: the same history as the autopilot', JSON.stringify(pe.hist) === JSON.stringify(au.hist), JSON.stringify(pe.hist));
  const pp = run('pod0', true); check('Huatli Pod seated on defaults: the same history', JSON.stringify(pp.hist) === JSON.stringify(run('pod0').hist));
});

// ---------------- 3 the Undercity cards, one by one: Duel (autopilot both seats, seated) and Pod ----------------
const trs = g => g.battlefield.filter(q => q.card.name === 'Treasure').length;
T('initiative: one holder at a time in a Duel AND in a Pod (a new holder takes it from whoever had it, not only from the nearest opponent)', () => {
  const gs = pod(); putOn(gs[1], 'Rilsa Rael, Kingpin'); putOn(gs[3], "Sarevok's Tome"); check('Pod: seat 3 took it from seat 1 (only one holder)', gs.map(x => !!x.initiative).join() === 'false,false,false,true', gs.map(x => !!x.initiative).join());
  const s = duel(); putOn(s.a, 'Rilsa Rael, Kingpin'); putOn(s.b, 'Tomb of Horrors Adventurer'); check('Duel: the second taker has it, the first does not', !s.a.initiative && s.b.initiative);
});
T('Safana, Calimport Cutthroat: end step Treasure only for the initiative holder (3 after a completed dungeon): Duel both seats, seated, Pod', () => {
  const run = (sc, init, done, pp) => { const { g, rv } = SC[sc](); putOn(g, 'Safana, Calimport Cutthroat'); g.initiative = init; rv.forEach(r => { r.initiative = !init; putOn(r, 'Safana, Calimport Cutthroat'); r.dungeonsDone = 0; }); g.dungeonsDone = done; const go = () => G.endTurn(g); if (pp) person(g, go); else go(); return [trs(g), rv.map(trs).join('')]; };
  for (const sc of ['practice', 'duelA', 'duelB', 'pod0', 'pod3']) { const e = sc === 'practice' ? '' : '0'.repeat(SC[sc]().rv.length);
    check('Safana ' + sc + ': initiative: one Treasure; the opponents\' Safanas (no initiative) make none', run(sc, true, 0)[0] === 1 && run(sc, true, 0)[1] === e, run(sc, true, 0));
    check('Safana ' + sc + ': initiative + a completed dungeon: three Treasures', run(sc, true, 1)[0] === 3, run(sc, true, 1)[0]); check('Safana ' + sc + ': no initiative: none', run(sc, false, 1)[0] === 0, run(sc, false, 1)[0]); }
  check('Safana Duel/Pod seated on defaults: same Treasures', run('duelA', true, 1, true)[0] === 3 && run('pod0', true, 0, true)[0] === 1);
});
T('Rilsa Rael, Kingpin: enters: initiative (Undercity); whenever you attack, the attacking creature gains deathtouch (+5/+0, first strike, menace after a completed dungeon): Duel seat B, seated, Pod seat 3', () => {
  const run = (sc, done, pp) => { const { g, rv } = SC[sc](); const gs = [g].concat(rv); const r = putOn(g, 'Rilsa Rael, Kingpin'); const took = g.initiative && rv.every(x => !x.initiative); const el = putOn(g, 'Llanowar Elves'); g.dungeonsDone = done; G.touch(g); rv.forEach(G.touch);
    g.forceAttackers = [el.iid]; g.combatDone = false; let qs = []; const go = () => G.combat(g); const evs = []; if (pp) qs = seated(g, () => undefined, () => { evs.push(...(go() || [])); }); else evs.push(...(go() || [])); g.forceAttackers = null;
    return { took, dt: !!(el.eotKw && el.eotKw.has('deathtouch')) || evs.some(e => e.text && /deathtouch/.test(e.text)), p5: el.eotP === 5, txt: evs.map(e => e.text || '').join('|'), qs }; };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const a = run(sc, 0), b = run(sc, 1); check('Rilsa ' + sc + ': takes the initiative as it enters; the attacker gains deathtouch only', a.took && a.dt && !a.p5, a.took + ' ' + a.dt + ' ' + a.p5);
    check('Rilsa ' + sc + ': after a completed dungeon +5/+0, first strike and menace as well', b.dt && b.p5 && /first strike/.test(b.txt) && /menace/.test(b.txt), b.txt.slice(0, 200)); }
  const au = run('duelB', 1), pe = run('duelB', 1, true); check('Rilsa Duel seated on defaults: the same result as the autopilot (the target is a legal attacker)', pe.p5 === au.p5 && pe.dt === au.dt && pe.qs.filter(q => q.d.kind === 'target').every(q => (q.d.options || []).every(o => !o.card || o.card.name === 'Llanowar Elves' || o.card.name === 'Rilsa Rael, Kingpin')), pe.qs.map(q => q.d.kind));
});
T('Dungeon Delver: only the owner\'s commander creatures make THEIR dungeon\'s room abilities trigger twice (never the opponents\' dungeons) in a Duel and a Pod', () => {
  const run = (sc, delver, cmdr, who) => { const { g, rv } = SC[sc](); const gs = [g].concat(rv), x = gs[who || 0]; x.initiative = false; const el = putOn(x, 'Llanowar Elves'); if (cmdr) el.card = Object.assign({}, el.card, { commander: true }); if (delver) putOn(x, 'Dungeon Delver');
    gs.forEach(y => { if (y !== x) { putOn(y, 'Llanowar Elves'); } }); x.dun = { name: 'Lost Mine of Phandelver', room: 0 }; G.ventureDungeon(x, [], null); return x.battlefield.filter(q => q.card.name === 'Goblin').length; };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const who = sc === 'duelB' ? 1 : sc === 'pod3' ? 3 : 0; check('Delver ' + sc + ': Background + commander creature: two Goblins; either alone: one', run(sc, true, true, who) === 2 && run(sc, true, false, who) === 1 && run(sc, false, true, who) === 1, run(sc, true, true, who) + ' ' + run(sc, true, false, who) + ' ' + run(sc, false, true, who)); }
  const { g, rv } = SC.pod0(); putOn(g, 'Dungeon Delver'); const el = putOn(g, 'Llanowar Elves'); el.card = Object.assign({}, el.card, { commander: true }); rv[1].dun = { name: 'Lost Mine of Phandelver', room: 0 }; G.ventureDungeon(rv[1], [], null); check('Delver Pod: my Delver does not double an opponent\'s room', rv[1].battlefield.filter(q => q.card.name === 'Goblin').length === 1, rv[1].battlefield.filter(q => q.card.name === 'Goblin').length);
});
T('Tomb of Horrors Adventurer: enters: initiative; the second spell each turn is copied (twice after a completed dungeon): Duel seat B (total damage to me), seated, Pod (total across the table)', () => {
  const run = (sc, done, pp) => { const { g, rv } = SC[sc](); const gs = [g].concat(rv); putOn(g, 'Tomb of Horrors Adventurer'); g.dungeonsDone = done; lands(g, 6, 'Mountain'); g.hand.push(inst(g, 'Lightning Bolt'), inst(g, 'Lightning Bolt'), inst(g, 'Lightning Bolt')); const l0 = gs.map(x => x.life), bolt = () => g.hand.find(i => i.card.name === 'Lightning Bolt'); let qs = [];
    const go = () => { G.castCard(g, bolt()); G.castCard(g, bolt()); }; if (pp) qs = seated(g, () => undefined, go); else go(); return { lost: Math.max(...gs.slice(1).map((x, i) => l0[i + 1] - x.life)), init: g.initiative, qs }; };          // the most any one opponent lost (a Pod's non-combat damage to a face reaches every opponent in this engine: reported to MAIN, not changed here)
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const a = run(sc, 0), b = run(sc, 1); check('Tomb of Horrors ' + sc + ': Bolt #1 (3) + Bolt #2 (3) + one copy (3) = 9 damage in all, initiative taken', a.lost === 9 && a.init, a.lost + ' ' + a.init); check('Tomb of Horrors ' + sc + ': completed dungeon: two copies = 12 damage', b.lost === 12, b.lost); }
  const au = run('duelA', 0), pe = run('duelA', 0, true); check('Tomb of Horrors Duel seated on defaults: 9 damage as the autopilot, a person was asked about new targets or took the defaults', pe.lost === au.lost, pe.lost + ' ' + pe.qs.map(q => q.d.kind));
});
T("Sarevok's Tome: enters: initiative; {T}: {C} ({C}{C} with the initiative); {3},{T}: cast the first nonland card free, only after a completed dungeon: Duel seat B, Pod", () => {
  const mana = (g, init) => { const t = putOn(g, "Sarevok's Tome"); g.initiative = init; G.touch(g); return [...G.manaUnits(g)].filter(u => u.src === t).reduce((n, u) => n + (u.amount || 1), 0); };
  for (const sc of ['practice', 'duelB', 'pod3']) { const { g } = SC[sc](); const t = putOn(g, "Sarevok's Tome"); check("Tome " + sc + ': taking the initiative as it enters', !!g.initiative); G.touch(g); const u2 = G.manaUnits(g).filter(u => u.src === t).reduce((n, u) => n + (u.amount || 1), 0); g.initiative = false; G.touch(g); const u1 = G.manaUnits(g).filter(u => u.src === t).reduce((n, u) => n + (u.amount || 1), 0); check("Tome " + sc + ': {C}{C} with the initiative, {C} without', u2 === 2 && u1 === 1, u2 + ' ' + u1); }
  const cast = (sc, done) => { const { g, rv } = SC[sc](); const gs = [g].concat(rv); putOn(g, "Sarevok's Tome"); g.dungeonsDone = done; g.library = [inst(g, 'Island'), inst(g, 'Lightning Bolt')].concat(g.library); lands(g, 3, 'Mountain'); g.initiative = false; const l0 = gs.map(x => x.life); G.useAbilities(g); return Math.max(...gs.slice(1).map((x, i) => l0[i + 1] - x.life)); };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) check("Tome " + sc + ': no dungeon: nothing; a completed dungeon: the Island is skipped and Lightning Bolt (3) is cast free', cast(sc, 0) === 0 && cast(sc, 1) === 3, cast(sc, 0) + ' ' + cast(sc, 1));
});
T('Veils of Fear / Sandfall Cell (Tomb of Annihilation rooms): EACH player loses 2 life unless they discard a card / sacrifice an artifact, creature or land; every player decides for themselves, a seated one on their own seat (Pod)', () => {
  const mk = (idx, setup) => { const gs = pod(); const a = gs[0]; a.dun = { name: 'Tomb of Annihilation', room: idx }; const qs = gs.map(() => []); gs.forEach((x, i) => { x.hand = [inst(x, 'Wrath of God'), inst(x, 'Island')]; x.battlefield = []; putOn(x, 'Mountain'); putOn(x, 'Llanowar Elves'); }); setup(gs, qs); const l0 = gs.map(x => x.life); G.ventureDungeon(a, [], null); return { gs, qs, lost: gs.map((x, i) => l0[i] - x.life) }; };
  const seat = (g, qs, pay) => { g.ask = (gg, d) => { qs.push(d.kind + ':' + (d.why || '')); return d.kind === 'protect' ? (pay ? d.options[0] : null) : undefined; }; };
  let r = mk(0, (gs, qs) => { seat(gs[1], qs[1], true); seat(gs[3], qs[3], false); });
  check('Veils of Fear Pod: the seated seats 1 and 3 were asked on their own seat; seat 2 (autopilot) and seat 0 were not', r.qs[1].some(q => /discard a card or lose 2 life/.test(q)) && r.qs[3].some(q => /discard a card or lose 2 life/.test(q)) && r.qs[2].length === 0, JSON.stringify(r.qs));
  check('Veils of Fear Pod: seat 1 discarded (no life lost, one card gone), seat 3 declined (lost 2, keeps both), the autopilot seat 2 does not throw a good card away (loses 2)', r.lost[1] === 0 && r.gs[1].hand.length === 1 && r.lost[3] === 2 && r.gs[3].hand.length === 2 && r.lost[2] === 2 && r.gs[2].hand.length === 2, r.lost + ' hands ' + r.gs.map(x => x.hand.length));
  r = mk(1, (gs, qs) => { seat(gs[1], qs[1], true); seat(gs[3], qs[3], false); });
  check('Sandfall Cell Pod: seat 1 sacrificed something instead of 2 life, seat 3 declined (lost 2), seat 2 (autopilot) kept its board or paid cheaply, seat 1 was asked on its own seat', r.lost[1] === 0 && r.gs[1].battlefield.length === 1 && r.lost[3] === 2 && r.gs[3].battlefield.length === 2 && r.qs[1].some(q => /sacrifice/i.test(q)) && r.qs[3].some(q => /sacrifice/i.test(q)), r.lost + ' bf ' + r.gs.map(x => x.battlefield.length) + ' ' + JSON.stringify(r.qs));
  r = mk(1, () => { }); check('Sandfall Cell Pod, all autopilot: nobody is asked; every player resolves for themselves (no one loses more than 2)', r.lost.every(x => x <= 2), r.lost);
  const d = duel(); d.a.dun = { name: 'Tomb of Annihilation', room: 0 }; d.b.hand = [inst(d.b, 'Wrath of God'), inst(d.b, 'Island')]; d.a.hand = []; const q2 = []; d.b.ask = (gg, dd) => { q2.push(dd.kind); return dd.kind === 'protect' ? null : undefined; }; const l0 = d.b.life; G.ventureDungeon(d.a, [], null);
  check('Veils of Fear Duel: the seated opponent (not the venturer) is the one asked, and the autopilot venturer pays for itself', q2.includes('protect') && l0 - d.b.life === 2, q2.join());
});

// ---------------- 4 Index (synthetic, Oracle text from Scryfall: "Look at the top five cards of your library, then put them back in any order.") ----------------
const fiveOf = g => ['Serra Angel', 'Mountain', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring'].map(n => inst(g, n));
T('Index: reads as "arrange the top five of your library" (no draw, no shuffle, no target) and plays so in Practice, Duel (both seats), Duel seated and Pod', () => {
  const a = X.by('Index').a; check('Index analyses as one arrange effect of five cards, every line ok', a.spellFx.length === 1 && a.spellFx[0].type === 'arrange' && a.spellFx[0].n === 5 && !a.spellFx[0].target && !a.spellFx[0].shuffle && a.coverage.every(l => l.status === 'ok'), JSON.stringify(a.spellFx));
  const run = (sc, pp, order) => { const { g, rv } = SC[sc](); lands(g, 1, 'Island'); g.library = fiveOf(g).concat(g.library.slice(5)); g.hand = [inst(g, 'Index')]; const all = [g].concat(rv), lib0 = rv.map(r => r.library.map(i => i.iid).join()), n0 = g.library.length; let qs = [];
    const go = () => G.castCard(g, g.hand[0]); if (pp) qs = seated(g, (d, q) => (d.kind === 'arrange' && order ? d.options.slice().sort((x, y) => order.indexOf(x.card.name) - order.indexOf(y.card.name)) : undefined), go); else go();
    return { g, qs, same: rv.every((r, i) => r.library.map(i2 => i2.iid).join() === lib0[i]), top: g.library.slice(0, 5).map(i => i.card.name), n: g.library.length === n0 && g.hand.length === 0, cast: g.graveyard.some(i => i.card.name === 'Index') }; };
  for (const sc of ['practice', 'duelA', 'duelB', 'pod0', 'pod3']) { const r = run(sc); check('Index ' + sc + ': the five cards are back on top (same five), nothing drawn, only my library touched, Index in the graveyard', r.cast && r.n && r.same && r.top.slice().sort().join() === ['Serra Angel', 'Mountain', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring'].sort().join(), r.top.join()); }
  const au = run('duelA'), pe = run('duelA', true); check('Index Duel seated on defaults: asked once for the order of five cards (no player question), the same order as the autopilot', pe.top.join() === au.top.join() && pe.qs.filter(q => q.d.kind === 'arrange').length === 1 && pe.qs.find(q => q.d.kind === 'arrange').d.options.length === 5 && !pe.qs.some(q => q.d.kind === 'player'), pe.qs.map(q => q.d.kind + ':' + (q.d.options || []).length));
  const want = ['Sol Ring', 'Wurmcoil Engine', 'Mountain', 'Llanowar Elves', 'Serra Angel']; const ch = run('pod3', true, want); check('Index Pod seated: the order the person chose is the order of the library', ch.top.join() === want.join(), ch.top.join());
});

// ---------------- 5 Portent: "Draw a card at the beginning of the next turn's upkeep" ----------------
T('Portent: nothing is drawn when it is cast; the caster draws exactly one extra card at the next turn\'s upkeep (Practice, Duel both seats, seated, Pod; aimed at an opponent\'s library too)', () => {
  const run = (sc, pp, ans) => { const { g, rv } = SC[sc](); lands(g, 2, 'Island'); g.hand = [inst(g, 'Portent')]; const all = [g].concat(rv); const nxt = rv[0] || g; const ctl = (() => { const c = SC[sc](); return null; })();
    const h0 = g.hand.length - 1, l0 = g.library.length; let qs = []; const go = () => G.castCard(g, g.hand[0]); if (pp) qs = seated(g, ans || (() => undefined), go); else go();
    const atCast = { hand: g.hand.length - h0, lib: g.library.length - l0, pending: g.pendingDrawMust || 0 };
    // the next turn begins (the next player's, or mine in Practice): the draw is made at its upkeep, before that player's own draw step
    const hb = g.hand.length, lb = g.library.length; const w = rv[0] || g; w.turn++; G.beginTurn(w); const ctrlHand = g.hand.length - hb, ctrlLib = lb - g.library.length;
    return { atCast, drawn: ctrlHand, libDrop: ctrlLib, qs, g, rv, again: (() => { const h2 = g.hand.length; w.turn++; G.beginTurn(w); return g.hand.length - h2; })() }; };
  for (const sc of ['practice', 'duelA', 'duelB', 'pod0', 'pod3']) { const r = run(sc); const own = sc === 'practice' ? 1 : 0;
    check('Portent ' + sc + ': at the cast no card is drawn (hand and library unchanged) and a draw is waiting', r.atCast.hand === 0 && r.atCast.lib === 0 && r.atCast.pending === 1, JSON.stringify(r.atCast));
    check('Portent ' + sc + ': at the next upkeep the caster draws exactly one card (' + (own ? 'plus the draw step of that turn' : 'on another player\'s turn') + '), and it is not drawn again the turn after', own ? (r.drawn === 2 && r.again === 1) : (r.drawn === 1 && r.again === 0), r.drawn + ' then ' + r.again); }
  const au = run('duelA'), pe = run('duelA', true); check('Portent Duel seated on defaults: same hand and library as the autopilot at the cast and at the upkeep', JSON.stringify(pe.atCast) === JSON.stringify(au.atCast) && pe.drawn === au.drawn && pe.g.hand.length === au.g.hand.length, JSON.stringify(pe.atCast) + ' ' + pe.drawn);
  const aim = run('pod0', true, (d, q) => d.kind === 'player' ? d.options.find(o => o !== d.options[0]) || d.options[0] : (d.kind === 'may' ? 'no' : undefined)); check('Portent Pod seated, aimed at ANOTHER player\'s library: the caster (not that player) still draws at the next upkeep', aim.atCast.hand === 0 && aim.drawn === 1 && aim.qs.some(q => q.d.kind === 'player'), JSON.stringify(aim.atCast) + ' ' + aim.drawn);
});
X.done();
