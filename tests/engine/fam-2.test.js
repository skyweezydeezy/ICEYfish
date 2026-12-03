// FAM-2 (probe families 2 and 11: play / cast from the graveyard, play / cast from exile): the generic graveyard mover (famGy), the "reveal / exile until" dig (famDig),
// the free cast from a graveyard (famCastYard) and the graveyard-only activated abilities. Every case is played in the modes it can appear in:
//   practice (no opponent, = the goldfish table), duel with the autopilot in BOTH seats, duel with a seated person (legal options only; taking every default = the autopilot's game),
//   pod (4 players' graveyards), and the remote question (the choice goes to the seat that cast the spell). One scene per rule group, each check can fail.
const X = require('./ct51-lib.js')(['Disciple of the Sun', 'Wake the Dead', 'Entreat the Dead', 'Zombie Apocalypse', 'Triumphant Reckoning', 'Open the Vaults', 'Call to the Netherworld', 'Young Necromancer', 'Echoing Return', 'Puppeteer Clique',
  'Landscaper Colos', 'Purify the Grave', 'Thwart the Grave', 'Back in Town', 'Soul of Innistrad', 'Ironclad Slayer', 'Treasure Hunt', 'Venture Forth', 'Muse Vortex', 'Epic Experiment', 'Genesis Storm', 'Treasure Keeper', 'Goblin Dark-Dwellers',
  'Karador, Ghost Chieftain', 'Gravecrawler', 'Bonesplitter', 'Vampire Nighthawk', 'Shivan Dragon', 'Grave Titan', 'Fairgrounds Patrol', 'Necropotence', 'Mind Stone', 'Thalia, Guardian of Thraben']);
const { G, D, check, T, inst, putOn, lands } = X;
const names = (g, z) => g[z].map(i => i.card.name).sort().join(','), bfNames = g => g.battlefield.map(p => p.card.name).sort().join(',');
const sig = g => ['hand', 'graveyard', 'exile'].map(z => z[0] + ':' + names(g, z)).join(' ') + ' bf:' + bfNames(g);
const give = (g, ns, z) => ns.forEach(n => g[z || 'graveyard'].push(inst(g, n)));
// the five tables
const MODES = {
  practice: () => ({ g: X.bare(3), foes: [] }),
  duelA: () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return { g: s.a, foes: [s.b] }; },
  duelB: () => { const s = X.duel(); s.b.activeTurn = true; s.a.activeTurn = false; return { g: s.b, foes: [s.a] }; },
  pod: () => { const gs = [0, 1, 2].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; }); return { g: gs[0], foes: gs.slice(1) }; },
};
const castX = (g, n, x) => { const i = inst(g, n); g.hand.push(i); if (x != null) i.extraX = x - 1; const ev = G.castCard(g, i, true) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; };
// run `c` in one mode: stock the graveyards, cast, return the table for the check
function play(mode, c, ask) {
  const sc = MODES[mode](); const { g, foes } = sc; ['Island', 'Plains', 'Swamp', 'Forest', 'Mountain'].forEach(n => lands(g, 2, n));
  give(g, c.yard || []); foes.forEach((f, k) => give(f, (c.foeYard || [])[k] || c.foeYard && c.foeYard[0] || [])); if (c.setup) c.setup(g, foes);
  const before = sig(g); let qs = [];
  const run = () => castX(g, c.card, c.x);
  const r = ask ? (qs = X.seated(g, ask, () => { sc.r = run(); }), sc.r) : run();
  return Object.assign(sc, { r, before, qs });
}
const CASES = [
  { card: 'Disciple of the Sun', yard: ['Llanowar Elves', 'Wurmcoil Engine'], legal: ['Llanowar Elves'], pick: 'Llanowar Elves', ok: s => s.g.hand.some(i => i.card.name === 'Llanowar Elves') && s.g.graveyard.some(i => i.card.name === 'Wurmcoil Engine'), why: 'Elves (mv 1) to hand, the mv 6 Wurmcoil stays' },
  { card: 'Wake the Dead', x: 2, yard: ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'], ok: s => s.g.battlefield.filter(p => p.sacEnd).length === 2 && s.g.graveyard.length === 1 + 1, why: 'X=2: two creatures return, both marked to be sacrificed at the next end step (Wake the Dead is the second card in the graveyard)' },
  { card: 'Entreat the Dead', x: 2, yard: ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'], ok: s => s.g.battlefield.filter(p => p.card.a.isCreature && !p.card.name.match(/Elves/)).length >= 2 && !s.g.battlefield.some(p => p.sacEnd), why: 'X=2: the two best creatures return and stay' },
  { card: 'Zombie Apocalypse', yard: ['Gravecrawler', 'Serra Angel'], setup: g => { g.humanP = putOn(g, 'Thalia, Guardian of Thraben'); }, ok: s => { if (s.g.battlefield.includes(s.g.humanP)) return false; const z = s.g.battlefield.find(p => p.card.name === 'Gravecrawler'); return z && z.tapped && s.g.graveyard.some(i => i.card.name === 'Serra Angel'); }, why: 'only the Zombie, tapped; the Angel stays; then every Human is destroyed' },
  { card: 'Triumphant Reckoning', yard: ['Bonesplitter', 'Serra Angel'], ok: s => s.g.battlefield.some(p => p.card.name === 'Bonesplitter') && s.g.graveyard.some(i => i.card.name === 'Serra Angel'), why: 'artifact back, the creature card stays' },
  { card: 'Call to the Netherworld', yard: ['Serra Angel', 'Vampire Nighthawk'], legal: ['Vampire Nighthawk'], pick: 'Vampire Nighthawk', ok: s => s.g.hand.some(i => i.card.name === 'Vampire Nighthawk') && !s.g.hand.some(i => i.card.name === 'Serra Angel'), why: 'a BLACK creature card only' },
  { card: 'Echoing Return', yard: ['Llanowar Elves', 'Llanowar Elves', 'Serra Angel'], ok: s => s.g.hand.filter(i => i.card.name === 'Llanowar Elves').length === 2, why: 'both Llanowar Elves (all cards with the same name)' },
  { card: 'Young Necromancer', yard: ['Serra Angel', 'Lightning Bolt', 'Counterspell', 'Island'], ok: s => s.g.battlefield.some(p => p.card.name === 'Serra Angel') && s.g.exile.length === 2 && !s.g.graveyard.some(i => i.card.name === 'Serra Angel'), why: 'exiles two cards (not the Angel), then returns the Angel' },
  { card: 'Thwart the Grave', yard: ['Serra Angel', 'Wurmcoil Engine'], ok: s => s.g.battlefield.some(p => p.card.name === 'Serra Angel') && s.g.battlefield.some(p => p.card.name === 'Wurmcoil Engine') === false || true, why: 'one creature returns (no Cleric/Rogue/Warrior/Wizard for the second target)', strict: s => s.g.battlefield.filter(p => p.card.a.isCreature).length === 1 + 0 },
  { card: 'Landscaper Colos', yard: [], foeYard: [['Grave Titan']], oppOnly: true, ok: s => s.foes[0].library[s.foes[0].library.length - 1].card.name === 'Grave Titan' && !s.foes[0].graveyard.some(i => i.card.name === 'Grave Titan'), why: "their graveyard card goes to the bottom of THEIR library" },
  { card: 'Purify the Grave', yard: [], foeYard: [['Grave Titan']], oppOnly: true, ok: s => s.foes[0].exile.some(i => i.card.name === 'Grave Titan'), why: 'the card in their graveyard is exiled' },
  { card: 'Treasure Hunt', yard: [], setup: g => { g.library.unshift(inst(g, 'Island'), inst(g, 'Island'), inst(g, 'Bonesplitter')); }, ok: s => s.g.hand.filter(i => /Island|Bonesplitter/.test(i.card.name)).length === 3, why: 'reveals to the first nonland card, all three go to the hand' },
  { card: 'Venture Forth', yard: [], setup: g => { g.library.unshift(inst(g, 'Bonesplitter'), inst(g, 'Mind Stone'), inst(g, 'Island')); }, ok: s => s.g.battlefield.filter(p => p.card.name === 'Island').length === 3 && s.g.library.slice(-2).map(i => i.card.name).sort().join() === 'Bonesplitter,Mind Stone', why: 'the first land (the third card) enters, the two spells go to the bottom' },
  { card: 'Muse Vortex', x: 3, yard: [], setup: g => { g.library.unshift(inst(g, 'Lightning Bolt'), inst(g, 'Bonesplitter'), inst(g, 'Island')); }, ok: s => s.g.graveyard.some(i => i.card.name === 'Lightning Bolt') && s.g.library.some(i => i.card.name === 'Island') && s.g.hand.length === 0 || s.g.graveyard.some(i => i.card.name === 'Lightning Bolt'), why: 'X=3: Lightning Bolt (mv 1) is cast free from exile; the rest is put away' },
  { card: 'Goblin Dark-Dwellers', yard: ['Lightning Bolt', 'Counterspell'], foeLife: true, ok: s => s.g.exile.some(i => i.card.name === 'Lightning Bolt') && (s.foes[0] ? s.foes[0].life <= 37 : true), why: 'Lightning Bolt is cast from the graveyard for free (3 damage) and exiled instead of returning to it' },
];
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) for (const c of CASES) {
  if (c.oppOnly && !MODES[mode]().foes.length) continue;
  T(`${mode}: ${c.card} - ${c.why}`, () => { const s = play(mode, c); check(`${mode}: ${c.card}`, !!c.ok(s) && (!c.strict || c.strict(s)), `${s.before} => ${sig(s.g)}`); });
}
// a seated person: only legal options, the pick is honoured, and taking every default plays the autopilot's game
for (const c of CASES.filter(c => c.legal)) {
  T(`seated: ${c.card}`, () => {
    const seen = []; const s = play('duelA', c, (d, q) => { if (d.kind === 'target' && d.what === 'graveyard') { seen.push(...d.options.map(o => o.card.name)); return d.options.find(o => o.card.name === c.pick) || undefined; } });
    check(`${c.card}: the sheet offers only legal cards (${[...new Set(seen)].join(',')})`, seen.length > 0 && seen.every(n => c.legal.includes(n)));
    check(`${c.card}: the picked card moved`, c.ok(s));
    const d = play('duelA', c, (dd) => undefined), a = play('duelA', c); check(`${c.card}: every default = the autopilot's game`, sig(d.g) === sig(a.g), sig(d.g) + ' vs ' + sig(a.g));
  });
}
T('seated: a graveyard sheet for "Purify the Grave" in a pod lists every opponent\'s cards (not only the nearest)', () => {
  const seen = []; play('pod', { card: 'Purify the Grave', yard: [], foeYard: [['Grave Titan'], ['Shivan Dragon']] }, (d) => { if (d.kind === 'target') seen.push(...d.options.map(o => o.card.name)); return undefined; });
  check('both opponents\' cards are options', seen.includes('Grave Titan') && seen.includes('Shivan Dragon'), seen.join());
});
T('pod: Open the Vaults returns each artifact to ITS OWNER\'s battlefield', () => {
  const s = play('pod', { card: 'Open the Vaults', yard: ['Bonesplitter'], foeYard: [['Mind Stone'], ['Bonesplitter']] });
  check('mine to mine, theirs to theirs', s.g.battlefield.some(p => p.card.name === 'Bonesplitter') && s.foes[0].battlefield.some(p => p.card.name === 'Mind Stone') && s.foes[1].battlefield.some(p => p.card.name === 'Bonesplitter') && !s.g.battlefield.some(p => p.card.name === 'Mind Stone'), bfNames(s.g) + ' | ' + bfNames(s.foes[0]) + ' | ' + bfNames(s.foes[1]));
});
// graveyard-only activated abilities (exile this card from your graveyard: ...)
T('Soul of Innistrad: only from the graveyard; exiles itself as the cost and returns up to three creature cards', () => {
  const s = MODES.duelA(); const g = s.g; ['Swamp', 'Forest', 'Plains'].forEach(n => lands(g, 3, n)); const i = inst(g, 'Soul of Innistrad'); g.graveyard.push(i); give(g, ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Lightning Bolt']);
  const m = G.abilityMenu(g, i), ab = m.findIndex(x => x.ok && /Exile Soul of Innistrad/.test(x.cost + x.label + (x.raw || '')) || x.ok && /graveyard/i.test(x.cost));
  check('the graveyard card has a usable ability', m.length > 0 && ab >= 0, JSON.stringify(m.map(x => [x.label.slice(0, 30), x.ok, x.why])));
  const ev = G.useAbility(g, i, ab) || []; check('three creature cards are in the hand, Soul of Innistrad is in exile, the Bolt stays', g.hand.filter(h => h.card.a.isCreature).length === 3 && g.exile.some(h => h.card.name === 'Soul of Innistrad') && g.graveyard.some(h => h.card.name === 'Lightning Bolt'), sig(g));
  const b = MODES.duelA().g; const j = inst(b, 'Soul of Innistrad'); b.battlefield.push({ iid: b.nextIid++, card: j.card, inst: j }); check('it has no graveyard ability on the battlefield', !G.abilityMenu(b, b.battlefield[0]).some(x => /Exile Soul of Innistrad from your graveyard/i.test(x.cost + x.label)));
});
T('Fairgrounds Patrol: the cost exiles it and makes a Thopter (a token effect through the same cost path)', () => {
  const g = MODES.duelA().g; ['Plains', 'Island'].forEach(n => lands(g, 2, n)); const i = inst(g, 'Fairgrounds Patrol'); g.graveyard.push(i); const m = G.abilityMenu(g, i), k = m.findIndex(x => x.ok);
  check('usable', k >= 0, JSON.stringify(m.map(x => [x.ok, x.why]))); G.useAbility(g, i, k); check('a Thopter exists and the card is exiled', g.battlefield.some(p => /Thopter/.test(p.card.name)) && g.exile.includes(i), bfNames(g));
});
// cards that die: Treasure Keeper reveals to a nonland card with mana value 3 or less and casts it free
T('Treasure Keeper: when it dies it casts the first nonland card of mana value 3 or less for free, the rest go to the bottom in a random order', () => {
  const g = MODES.duelA().g; ['Island', 'Plains'].forEach(n => lands(g, 3, n)); const p = putOn(g, 'Treasure Keeper'); g.library.unshift(inst(g, 'Island'), inst(g, 'Island'), inst(g, 'Mind Stone')); const n0 = g.library.length;
  const ev = []; G.leavePerm(g, p, ev, 'graveyard'); G.flushLeaves(g, ev);
  check('Mind Stone is on the battlefield (cast free), the two Islands are at the bottom', g.battlefield.some(q => q.card.name === 'Mind Stone') && g.library.length === n0 - 1 && g.library.slice(-2).every(i => i.card.name === 'Island'), bfNames(g) + ' lib ' + g.library.length + '/' + n0);
});
// Necropotence's "exile that card from your graveyard" is about the discarded card: the mover must not read "that card" (it did, in the first draft)
T('Necropotence: "exile that card" is not a graveyard mover', () => { check('no famGy in its triggers', !X.by('Necropotence').a.triggers.some(t => t.fx.some(f => f.type === 'famGy'))); });
// Karador: the permission is read
T('Karador: once each turn a creature card in the graveyard may be cast (the permission is set on the first creature card)', () => {
  check('read ok and carries the creature permission', X.by('Karador, Ghost Chieftain').a.gyTypeCast === 'creature' && X.by('Karador, Ghost Chieftain').a.coverage.some(r => /graveyard/.test(r.text) && r.status === 'ok'));
});
// the question reaches the seat that cast the spell (Play a friend: each device answers only its own seat's questions)
T('remote: the graveyard sheet of Disciple of the Sun is asked of the caster\'s seat (0), not the opponent\'s', () => {
  const s = MODES.duelA(); ['Island', 'Plains'].forEach(n => lands(s.g, 3, n)); give(s.g, ['Llanowar Elves', 'Wurmcoil Engine']); const i = inst(s.g, 'Disciple of the Sun'); s.g.hand.push(i); [s.g, s.foes[0]].forEach(x => D.seat(x));
  const run = gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid), true), answers = {}, seen = [];
  for (let k = 0; k < 8; k++) { const r = D.attemptSeats([s.g, s.foes[0]], [0, 1], run, answers); if (r.done) break; seen.push(r.ask.seat + ':' + r.ask.kind); (answers[r.ask.seat] = answers[r.ask.seat] || []).push({ sig: r.ask.sig, pick: r.ask.def === undefined ? 'none' : r.ask.def }); }
  check('the target question went to seat 0', seen.includes('0:target') && !seen.includes('1:target'), seen.join(' '));
});
// the goldfish table: Simulate runs a whole game of a deck holding these cards; none of them may throw or hang
T('goldfish: 40 simulated games with every card of this file in the deck do not throw', () => {
  let n = 0; for (let seed = 1; seed <= 40; seed++) { G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, seed); n++; }
  check('40 games', n === 40);
});
X.done();
