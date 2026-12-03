// FAM-2 (probe families 2 and 11: play / cast from the graveyard, play / cast from exile): the generic graveyard mover (famGy), the "reveal / exile until" dig (famDig),
// the free cast from a graveyard (famCastYard) and the graveyard-only activated abilities. Every case is played in the modes it can appear in:
//   practice (no opponent, = the goldfish table), duel with the autopilot in BOTH seats, duel with a seated person (legal options only; taking every default = the autopilot's game),
//   pod (4 players' graveyards), and the remote question (the choice goes to the seat that cast the spell). One scene per rule group, each check can fail.
const X = require('./ct51-lib.js')(['Disciple of the Sun', 'Wake the Dead', 'Entreat the Dead', 'Zombie Apocalypse', 'Triumphant Reckoning', 'Open the Vaults', 'Call to the Netherworld', 'Young Necromancer', 'Echoing Return', 'Puppeteer Clique',
  'Landscaper Colos', 'Purify the Grave', 'Thwart the Grave', 'Back in Town', 'Soul of Innistrad', 'Ironclad Slayer', 'Treasure Hunt', 'Venture Forth', 'Muse Vortex', 'Epic Experiment', 'Genesis Storm', 'Treasure Keeper', 'Goblin Dark-Dwellers',
  'Karador, Ghost Chieftain', 'Gravecrawler', 'Bonesplitter', 'Vampire Nighthawk', 'Shivan Dragon', 'Grave Titan', 'Fairgrounds Patrol', 'Necropotence', 'Mind Stone', 'Thalia, Guardian of Thraben', 'Masked Admirers', "Jaya's Phoenix", 'Aurora Phoenix', 'Skyfire Phoenix', 'Spit Flame', 'Silversmote Ghoul', 'Chandra, Torch of Defiance', 'Llanowar Elves', 'Muldrotha, the Gravetide', 'Sol Ring',
  // round 3: the graveyard-return activated abilities and the end-step / event variants (and what they need on the table)
  'The Sound of Drums', 'Clattering Augur', 'Sanitarium Skeleton', 'Eternal Dragon', 'Champion of Stray Souls', "Otharri, Suns' Glory", 'Sephiroth, Fallen Hero', 'Eldrazi Ravager',
  'Sneaky Snacker', 'Gate Colossus', 'Sproutback Trudge', 'Propagator Drone', 'Children of Korlis', 'Basilisk Gate']);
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

// what a seated person must be offered for each case: the legal cards only (names), or nothing to choose (all / forced)
const SEAT = { 'Disciple of the Sun': { legal: ['Llanowar Elves'] }, 'Wake the Dead': { legal: ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'], picks: ['Llanowar Elves', 'Serra Angel'], okPick: s => ['Llanowar Elves', 'Serra Angel'].every(n => s.g.battlefield.some(p => p.card.name === n)) && !s.g.battlefield.some(p => p.card.name === 'Wurmcoil Engine') },
  'Entreat the Dead': { legal: ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'], picks: ['Llanowar Elves', 'Serra Angel'], okPick: s => ['Llanowar Elves', 'Serra Angel'].every(n => s.g.battlefield.some(p => p.card.name === n)) && !s.g.battlefield.some(p => p.card.name === 'Wurmcoil Engine') },
  'Zombie Apocalypse': { noAsk: true }, 'Triumphant Reckoning': { noAsk: true }, 'Call to the Netherworld': { legal: ['Vampire Nighthawk'] }, 'Echoing Return': { legal: ['Llanowar Elves', 'Serra Angel'], picks: ['Llanowar Elves'], okPick: s => s.g.hand.filter(i => i.card.name === 'Llanowar Elves').length === 2 && !s.g.hand.some(i => i.card.name === 'Serra Angel') },
  'Young Necromancer': { legal: ['Serra Angel'] }, 'Thwart the Grave': { legal: ['Serra Angel', 'Wurmcoil Engine'], picks: ['Wurmcoil Engine'], okPick: s => s.g.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && s.g.graveyard.some(i => i.card.name === 'Serra Angel') },
  'Landscaper Colos': { legal: ['Grave Titan'] }, 'Purify the Grave': { legal: ['Grave Titan'] }, 'Treasure Hunt': { noAsk: true }, 'Venture Forth': { noAsk: true }, 'Muse Vortex': { legal: ['Lightning Bolt'], dig: true }, 'Goblin Dark-Dwellers': { legal: ['Lightning Bolt', 'Counterspell'] }, 'Open the Vaults': { noAsk: true } };
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) for (const c of CASES) {
  if (c.oppOnly && !MODES[mode]().foes.length) continue;
  T(`${mode}: ${c.card} - ${c.why}`, () => { const s = play(mode, c); check(`${mode}: ${c.card}`, !!c.ok(s) && (!c.strict || c.strict(s)), `${s.before} => ${sig(s.g)}`); });
}
// a seated person, EVERY case: only the legal cards are offered (and something is offered when there is a choice), the picks are honoured, and taking every default plays the autopilot's game
const optName = o => o && o.card ? o.card.name : o && o.name ? o.name : String(o);
for (const c of CASES) {
  const sp = SEAT[c.card] || {};
  T(`seated: ${c.card}`, () => {
    const seen = [], kinds = []; let pi = 0;
    const s = play('duelA', c, (d) => { if (!d.options) return undefined; kinds.push(d.kind); if (d.kind === 'target' && d.what === 'graveyard') { seen.push(...d.options.map(optName)); const want = sp.picks && sp.picks[pi++]; return want ? d.options.find(o => optName(o) === want) || undefined : undefined; } return undefined; });
    if (sp.noAsk) check(`${c.card}: no graveyard sheet (it takes all / nothing to choose)`, seen.length === 0, seen.join());
    else if (sp.legal) { check(`${c.card}: the sheet offers only legal cards (${[...new Set(seen)].join(',')})`, seen.length > 0 && seen.every(n => sp.legal.includes(n))); }
    if (sp.picks) { check(`${c.card}: the person's picks (${sp.picks.join(' + ')}) are honoured`, sp.okPick(s), sig(s.g)); }
    else check(`${c.card}: the default result is the expected one`, c.ok(s), sig(s.g));
    const d = play('duelA', c, () => undefined), a = play('duelA', c); check(`${c.card}: every default = the autopilot's game`, sig(d.g) === sig(a.g) && sig(d.foes[0]) === sig(a.foes[0]), sig(d.g) + ' vs ' + sig(a.g));
  });
}
// the "you may" questions of the digs: a person who says no keeps the card out of play; saying yes (the default) is the autopilot's game
T('seated: Genesis Storm asks "may put onto the battlefield"; declining puts the card at the bottom with the rest', () => {
  const run = no => { const sc = MODES.duelA(); const g = sc.g; g.library.unshift(inst(g, 'Island'), inst(g, 'Mind Stone')); const asked = []; X.seated(g, (d) => { asked.push(d.kind); return no && d.kind === 'protect' ? null : undefined; }, () => castX(g, 'Genesis Storm')); return { g, asked }; };
  const no = run(true), yes = run(false);
  check('the question was asked', no.asked.includes('protect'), no.asked.join()); check('declined: Mind Stone is not on the battlefield and went to the library bottom', !no.g.battlefield.some(p => p.card.name === 'Mind Stone') && no.g.library.slice(-2).some(i => i.card.name === 'Mind Stone'));
  check('default: Mind Stone enters', yes.g.battlefield.some(p => p.card.name === 'Mind Stone'));
});
T('seated: Muse Vortex lists only the castable instants and sorceries; declining casts nothing', () => {
  const sc = MODES.duelA(), g = sc.g; g.library.unshift(inst(g, 'Lightning Bolt'), inst(g, 'Counterspell'), inst(g, 'Bonesplitter')); const seen = [];
  X.seated(g, (d) => { if (d.kind === 'target' && d.what === 'graveyard') { seen.push(...d.options.map(optName)); return null; } return undefined; }, () => castX(g, 'Muse Vortex', 3));
  check('Lightning Bolt only (Counterspell has no spell to target, Bonesplitter is no instant or sorcery)', seen.length === 1 && seen[0] === 'Lightning Bolt', seen.join());
  check('declined: the Bolt was not cast', !g.graveyard.some(i => i.card.name === 'Lightning Bolt') || g.hand.some(i => i.card.name === 'Lightning Bolt') || g.library.some(i => i.card.name === 'Lightning Bolt'), sig(g));
});
// "cast without paying" still needs a legal target
T('Treasure Keeper: Counterspell (nothing to counter) is not cast; it goes to the bottom with the rest', () => {
  for (const seat of [false, true]) { const g = MODES.duelA().g; ['Island', 'Plains'].forEach(n => lands(g, 3, n)); const p = putOn(g, 'Treasure Keeper'); g.library.unshift(inst(g, 'Island'), inst(g, 'Counterspell'), inst(g, 'Mind Stone')); g.library.splice(2, 1); g.library.unshift(inst(g, 'Island'));
    const n0 = g.library.length, ev = []; if (seat) g.ask = (gg, d) => undefined; try { G.leavePerm(g, p, ev, 'graveyard'); G.flushLeaves(g, ev); } finally { g.ask = null; }
    check(`${seat ? 'seated' : 'auto'}: Counterspell was not cast (nothing in the graveyard from it) and is at the bottom`, !g.graveyard.some(i => i.card.name === 'Counterspell') && g.library.some(i => i.card.name === 'Counterspell') && g.library.length === n0, sig(g)); }
});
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
// Remote: one scene per question kind. The graveyard pick (Disciple of the Sun, shared by every card that uses gyAsk: Wake/Entreat the Dead, Echoing Return, Thwart, Call to the Netherworld,
// Landscaper Colos, Purify, Goblin Dark-Dwellers), the may-put question (Genesis Storm, shared with every "you may put that card" dig) and the cast pick (Muse Vortex, shared with Epic Experiment)
function remoteKinds(card, x, setup) {
  const s = MODES.duelA(); ['Island', 'Plains'].forEach(n => lands(s.g, 3, n)); setup(s.g); const i = inst(s.g, card); s.g.hand.push(i); if (x != null) i.extraX = x - 1; [s.g, s.foes[0]].forEach(q => D.seat(q));
  const run = gs => G.castCard(gs[0], gs[0].hand.find(h => h.iid === i.iid), true), answers = {}, seen = [];
  for (let k = 0; k < 10; k++) { const r = D.attemptSeats([s.g, s.foes[0]], [0, 1], run, answers); if (r.done) break; seen.push(r.ask.seat + ':' + r.ask.kind); (answers[r.ask.seat] = answers[r.ask.seat] || []).push({ sig: r.ask.sig, pick: r.ask.def === undefined ? 'none' : r.ask.def }); }
  return seen;
}
T('remote: the may-put question of Genesis Storm and the cast pick of Muse Vortex go to the caster\'s seat', () => {
  const a = remoteKinds('Genesis Storm', null, g => g.library.unshift(inst(g, 'Island'), inst(g, 'Mind Stone')));
  check('Genesis Storm: its "may" question is asked of seat 0 only', a.some(k => k === '0:protect') && !a.some(k => /^1:(protect|target)/.test(k)), a.join(' '));
  const b = remoteKinds('Muse Vortex', 3, g => g.library.unshift(inst(g, 'Lightning Bolt'), inst(g, 'Island'), inst(g, 'Bonesplitter')));
  check('Muse Vortex: the cast pick is asked of seat 0 only', b.some(k => k === '0:target') && !b.some(k => k === '1:target'), b.join(' '));
});
// Karador (and every "once each turn you may cast a creature spell from your graveyard"): played in Practice, Duel (a person and the autopilot) and a Pod
T('Karador: one creature spell a turn from the graveyard; the second attempt in the same turn is refused (practice, duel auto, duel seated, pod)', () => {
  for (const mode of ['practice', 'duelA', 'pod', 'seated']) {
    const sc = MODES[mode === 'seated' ? 'duelA' : mode](), g = sc.g; g.activeTurn = true; ['Swamp', 'Plains', 'Forest', 'Island', 'Mountain'].forEach(n => lands(g, 3, n)); putOn(g, 'Karador, Ghost Chieftain'); give(g, ['Serra Angel', 'Wurmcoil Engine']); g.hand = []; g.combatDone = false;
    if (mode === 'seated') g.ask = () => undefined; const cr = () => g.battlefield.filter(p => /Serra Angel|Wurmcoil/.test(p.card.name)).length;
    try { G.castPhase(g); const one = cr(), yard1 = g.graveyard.length; G.castPhase(g); check(`${mode}: exactly one creature came from the graveyard, and a second castPhase the same turn cast none`, one === 1 && cr() === 1 && g.graveyard.length === yard1 && yard1 === 1, one + '/' + cr() + ' yard ' + yard1 + '/' + g.graveyard.length); } finally { g.ask = null; }
  }
});
// the lines the autopilot never uses stay labelled partial ("yours"): they are in a person's menu only
T('Soul of Innistrad / Fairgrounds Patrol / Scavenged-style graveyard abilities stay partial ("yours") in their reading', () => {
  for (const n of ['Soul of Innistrad', 'Fairgrounds Patrol']) check(`${n}: its graveyard ability line is partial, tagged yours`, X.by(n).a.coverage.some(r => /exile/i.test(r.text) && /graveyard/i.test(r.text) && r.status === 'partial' && r.tag === 'yours'), JSON.stringify(X.by(n).a.coverage.map(r => r.status + '/' + r.tag)));
});
// graveyard-zone triggers ("whenever you cast / a Dragon enters / at your end step, return ~ from your graveyard"): Masked Admirers, Jaya's / Skyfire / Aurora Phoenix, Spit Flame, Silversmote Ghoul
const YT = [
  { card: 'Masked Admirers', trig: g => { const i = inst(g, 'Llanowar Elves'); g.hand.push(i); G.castCard(g, i, true); }, mana: ['Forest', 'Forest', 'Forest'], dest: 'hand', cost: true, why: 'casting a creature spell, paying {G}{G}' },
  { card: "Jaya's Phoenix", trig: g => { const i = inst(g, 'Chandra, Torch of Defiance'); g.hand.push(i); G.castCard(g, i, true); }, mana: [], dest: 'bf', why: 'casting a planeswalker spell' },
  { card: 'Aurora Phoenix', trig: g => { const c = inst(g, 'Llanowar Elves'); c.card = Object.assign({}, c.card, { oracle_text: 'Cascade', a: Object.assign({}, c.card.a, { kw: new Set(['cascade']) }) }); g.hand.push(c); G.castCard(g, c, true); }, mana: [], dest: 'hand', why: 'casting a spell with cascade' },
  { card: 'Skyfire Phoenix', trig: g => { const c = inst(g, 'Llanowar Elves'); c.card = Object.assign({}, c.card, { commander: true }); g.hand.push(c); G.castCard(g, c, true); }, mana: [], dest: 'bf', why: 'casting your commander' },
  { card: 'Spit Flame', trig: g => { putOn(g, 'Shivan Dragon'); }, mana: ['Mountain'], dest: 'hand', cost: true, why: 'a Dragon entering, paying {R}' },
  { card: 'Silversmote Ghoul', trig: g => { g.lifeGainedThisTurn = 3; G.endTurn(g); }, mana: [], dest: 'bf', why: 'your end step after gaining 3 life' },
];
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) for (const y of YT) T(`${mode}: ${y.card} returns from the graveyard on ${y.why}`, () => {
  const sc = MODES[mode](), g = sc.g; g.activeTurn = true; y.mana.forEach(n => lands(g, 1, n)); ['Island', 'Plains'].forEach(n => lands(g, 3, n)); const gi = inst(g, y.card); g.graveyard.push(gi); g.hand = []; y.trig(g);
  const back = y.dest === 'hand' ? g.hand.includes(gi) : g.battlefield.some(p => p.inst === gi || p.card === gi.card);
  check(`${mode}: ${y.card} came back to the ${y.dest === 'hand' ? 'hand' : 'battlefield'}`, back, sig(g));
  if (y.cost) { const h = MODES[mode](), g2 = h.g; ['Island', 'Plains'].forEach(n => lands(g2, 3, n)); const gj = inst(g2, y.card); g2.graveyard.push(gj); g2.hand = []; y.trig(g2); check(`${mode}: ${y.card} stays in the graveyard when the cost cannot be paid`, g2.graveyard.includes(gj)); }
});
for (const y of YT.filter(y => y.cost)) T(`seated: ${y.card} asks before paying; "no" leaves it in the graveyard, the default returns it`, () => {
  const run = no => { const g = MODES.duelA().g; g.activeTurn = true; y.mana.forEach(n => lands(g, 1, n)); ['Island', 'Plains'].forEach(n => lands(g, 3, n)); const gi = inst(g, y.card); g.graveyard.push(gi); g.hand = []; const asked = []; X.seated(g, (d) => { asked.push(d.kind); return no && d.kind === 'protect' && /return/i.test(String(d.options && d.options[0])) ? null : undefined; }, () => y.trig(g)); return { g, gi, asked }; };
  const n = run(true), d = run(false);
  check('it asks', n.asked.includes('protect')); check('declined: still in the graveyard', n.g.graveyard.includes(n.gi)); check('default: returned', y.dest === 'hand' ? d.g.hand.includes(d.gi) : d.g.battlefield.some(p => p.inst === d.gi));
});
// Muldrotha: a permanent spell of EACH permanent type from the graveyard every turn (an artifact creature spends one type: the creature, so a plain artifact is still allowed)
T('Muldrotha: one permanent spell per permanent type per turn (practice, duel auto, duel seated, pod); the second castPhase casts nothing more', () => {
  for (const mode of ['practice', 'duelA', 'pod', 'seated']) {
    const sc = MODES[mode === 'seated' ? 'duelA' : mode](), g = sc.g; g.activeTurn = true; ['Swamp', 'Plains', 'Forest', 'Island', 'Mountain'].forEach(n => lands(g, 4, n)); putOn(g, 'Muldrotha, the Gravetide'); give(g, ['Serra Angel', 'Wurmcoil Engine', 'Bonesplitter', 'Sol Ring', 'Gravecrawler']); g.hand = []; g.combatDone = false;
    if (mode === 'seated') g.ask = () => undefined; const out = () => g.battlefield.map(p => p.card.name).filter(n => /Wurmcoil|Sol Ring|Serra|Bonesplitter|Gravecrawler/.test(n)).sort().join();
    try { G.castPhase(g); const one = out(); G.castPhase(g); check(`${mode}: Wurmcoil Engine (its creature type) and Sol Ring (the artifact type) came from the graveyard, nothing else, and a second castPhase added none`, one === 'Sol Ring,Wurmcoil Engine' && out() === one, one + ' / ' + out()); } finally { g.ask = null; }
  }
});
// ---------------- ROUND 3 (FAM-2R3) ----------------
// "{cost}: Return / Put this card from your graveyard ..." (a.yardBack, famYbUse): the autopilot uses it (useAbilities) and a person has it in the graveyard card's menu, both through the same payer
const tok = (g, n, ctr) => { const p = putOn(g, n); p.token = true; if (ctr) p.counters = ctr; return p; };
const where = (g, i) => g.hand.includes(i) ? 'hand' : g.graveyard.includes(i) ? 'graveyard' : g.library[0] === i ? 'top' : g.battlefield.some(p => p.inst === i || p.card === i.card) ? (g.battlefield.find(p => p.inst === i || p.card === i.card).tapped ? 'bf tapped' : 'bf') : g.exile.includes(i) ? 'exile' : '?';
const YB = [
  { card: 'The Sound of Drums', mana: { Mountain: 6 }, setup: g => { putOn(g, 'Children of Korlis'); }, dest: 'hand', why: '{2}{R}: to the hand when it can then be cast (an Aura with a creature to enchant)' },
  { card: 'Clattering Augur', mana: { Swamp: 6 }, dest: 'hand', why: '{2}{B}{B}: to the hand, then cast' },
  { card: 'Sanitarium Skeleton', mana: { Swamp: 4 }, dest: 'hand', why: '{2}{B}: to the hand, then cast' },
  { card: 'Eldrazi Ravager', mana: { Swamp: 5, 'Mind Stone': 1 }, setup: g => { tok(g, 'Propagator Drone'); tok(g, 'Propagator Drone'); }, dest: 'hand', paid: g => !g.battlefield.some(p => p.card.name === 'Propagator Drone'), why: 'sacrifice two Eldrazi (two Eldrazi tokens): to the hand' },
  { card: "Otharri, Suns' Glory", mana: { Mountain: 2, Plains: 2 }, setup: g => { putOn(g, 'Children of Korlis'); }, dest: 'bf tapped', paid: g => g.battlefield.find(p => p.card.name === 'Children of Korlis').tapped, why: '{2}{R}{W}, tap an untapped Rebel: to the battlefield tapped' },
  { card: 'Sephiroth, Fallen Hero', mana: { Mountain: 3 }, setup: g => { tok(g, 'Children of Korlis', 1); }, dest: 'bf tapped', paid: g => !g.battlefield.some(p => p.card.name === 'Children of Korlis'), why: '{3}, sacrifice a modified creature (a token with a counter): to the battlefield tapped' },
  { card: 'Champion of Stray Souls', mana: { Swamp: 7 }, dest: 'top', why: '{5}{B}{B}: on top of the library when nothing in hand can be cast' },
];
const ybScene = (mode, y, opt) => { const sc = MODES[mode](), g = sc.g; g.activeTurn = true; g.hand = []; for (const [n, k] of Object.entries(y.mana)) for (let j = 0; j < k; j++) putOn(g, n); if (y.setup && !(opt && opt.noSetup)) y.setup(g); const i = inst(g, y.card); g.graveyard.push(i); return Object.assign(sc, { i }); };
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) for (const y of YB) T(`${mode}: ${y.card} - the autopilot activates it: ${y.why}`, () => {
  const s = ybScene(mode, y), g = s.g; G.useAbilities(g);
  check(`${mode}: ${y.card} is in ${y.dest}`, where(g, s.i) === y.dest && (!y.paid || y.paid(g)), where(g, s.i) + ' | ' + sig(g));
});
// the autopilot's limits: a valuable creature is not sacrificed, the card is not returned when it cannot then be cast, a spell in hand is cast first
T('autopilot limits: Sephiroth keeps a real modified creature; Clattering Augur waits until it can be returned AND cast; Eldrazi Ravager needs {C} to be cast afterwards', () => {
  const a = ybScene('duelA', YB[5], { noSetup: true }); const sv = putOn(a.g, 'Serra Angel'); sv.counters = 1; G.useAbilities(a.g); check('Sephiroth stays (the only modified creature is a nontoken Serra Angel)', where(a.g, a.i) === 'graveyard' && a.g.battlefield.includes(sv));
  const b = ybScene('duelA', Object.assign({}, YB[1], { mana: { Swamp: 5 } })); G.useAbilities(b.g); check('Augur with 5 mana ({2}{B}{B} + {1}{B} = 6) stays', where(b.g, b.i) === 'graveyard');
  const c = ybScene('duelA', Object.assign({}, YB[3], { mana: { Swamp: 7 } })); G.useAbilities(c.g); check('Ravager with no colorless source stays (its {C} cannot be paid)', where(c.g, c.i) === 'graveyard' && c.g.battlefield.filter(p => p.card.name === 'Propagator Drone').length === 2);
  const d = ybScene('duelA', YB[6]); d.g.hand.push(inst(d.g, 'Serra Angel')); G.useAbilities(d.g); check('Champion stays while a spell in hand can be cast', where(d.g, d.i) === 'graveyard');
});
// a seated person: the graveyard card's menu has the ability; the person's picks are honoured; Cancel pays nothing; the reason is shown when it cannot be used
const menuIdx = (g, i) => G.abilityMenu(g, i).findIndex(m => /^(?:Return|Put) /.test(m.label));
for (const y of YB) T(`seated: ${y.card} - the menu entry works and pays its cost`, () => {
  const s = ybScene('duelA', y), g = s.g, k = menuIdx(g, s.i), m = G.abilityMenu(g, s.i)[k];
  check(`${y.card}: one menu entry, usable`, k >= 0 && m.ok && G.abilityMenu(g, s.i).filter(x => /^(?:Return|Put) /.test(x.label)).length === 1, JSON.stringify(G.abilityMenu(g, s.i)));
  X.seated(g, () => undefined, () => G.useAbility(g, s.i, k)); check(`${y.card}: in ${y.dest} after the person's activation`, where(g, s.i) === y.dest && (!y.paid || y.paid(g)), sig(g));
  const n = ybScene('duelA', y, { noSetup: true }); n.g.battlefield.filter(p => p.asLand || /Mind Stone/.test(p.card.name)).slice(1).forEach(p => { p.tapped = true; });
  const m2 = G.abilityMenu(n.g, n.i)[menuIdx(n.g, n.i)]; check(`${y.card}: not usable without its cost (the reason is shown)`, m2 && !m2.ok && !!m2.why, JSON.stringify(m2));
});
T('seated: Eldrazi Ravager - the sacrifice sheet lists only Eldrazi; the picks are honoured; Cancel pays nothing', () => {
  const run = (ans) => { const s = ybScene('duelA', YB[3], { noSetup: true }), g = s.g; const d1 = tok(g, 'Propagator Drone'), d2 = tok(g, 'Propagator Drone'), d3 = putOn(g, 'Propagator Drone'); putOn(g, 'Children of Korlis'); const seen = [];
    X.seated(g, (d) => { if (d.kind === 'sacrifice') { seen.push(d.options.map(o => o.card.name)); return ans(d, { d1, d2, d3 }); } return undefined; }, () => G.useAbility(g, s.i, menuIdx(g, s.i))); return { g, i: s.i, seen, d1, d2, d3 }; };
  const p = run((d, q) => d.options.includes(q.d3) ? q.d3 : q.d1);
  check('only Eldrazi are offered (no Children of Korlis)', p.seen.length === 2 && p.seen.every(o => o.every(n => n === 'Propagator Drone')), JSON.stringify(p.seen));
  check('the picked nontoken Drone is sacrificed, Ravager in hand', !p.g.battlefield.includes(p.d3) && where(p.g, p.i) === 'hand', sig(p.g));
  const c = run(() => null); check('Cancel: Ravager stays, nothing sacrificed, no mana spent', where(c.g, c.i) === 'graveyard' && [c.d1, c.d2, c.d3].every(q => c.g.battlefield.includes(q)) && c.g.battlefield.filter(q => q.asLand).every(q => !q.tapped), sig(c.g));
});
T('seated: Otharri - the tap sheet lists only untapped Rebels; the pick is honoured', () => {
  const s = ybScene('duelA', YB[4], { noSetup: true }), g = s.g; const r1 = putOn(g, 'Children of Korlis'), r2 = putOn(g, 'Children of Korlis'); putOn(g, 'Serra Angel'); const seen = [];
  X.seated(g, (d) => { if (d.what === 'tapCost') { seen.push(...d.options.map(o => o.card.name)); return [r2]; } return undefined; }, () => G.useAbility(g, s.i, menuIdx(g, s.i)));
  check('Rebels only', seen.length === 2 && seen.every(n => n === 'Children of Korlis'), seen.join()); check('the picked Rebel is tapped, the other not; Otharri is on the battlefield tapped', r2.tapped && !r1.tapped && where(g, s.i) === 'bf tapped', sig(g));
});
T('every default: a seated person who takes every default plays the autopilot\'s game (each round-3 activated card)', () => {
  for (const y of YB) { const a = ybScene('duelA', y); G.useAbilities(a.g); const d = ybScene('duelA', y); X.seated(d.g, () => undefined, () => G.useAbilities(d.g)); check(`${y.card}: same result`, sig(a.g) === sig(d.g), sig(a.g) + ' vs ' + sig(d.g)); }
});
T('reading: the round-3 lines are ok (not "yours"), and Soul of Innistrad\'s own line is untouched', () => {
  for (const y of YB.concat([{ card: 'Eternal Dragon' }])) check(`${y.card}: its graveyard line is ok`, X.by(y.card).a.coverage.some(r => /from your graveyard/i.test(r.text) && r.status === 'ok') && !!X.by(y.card).a.yardBack);
  check('Reassembling-style lines keep their own rule (Soul of Innistrad has no yardBack)', !X.by('Soul of Innistrad').a.yardBack);
});
// Eternal Dragon: "Activate only during your upkeep": at the upkeep the autopilot uses it when it can then cast the Dragon or holds no spell; a person is asked then (the default is the autopilot's choice)
const edScene = (mode, nLands, spell) => { const sc = MODES[mode](), g = sc.g; g.hand = []; lands(g, nLands, 'Plains'); g.battlefield.forEach(p => { p.tapped = true; }); const i = inst(g, 'Eternal Dragon'); g.graveyard.push(i); if (spell) g.hand.push(inst(g, 'Serra Angel')); g.library.unshift(inst(g, 'Island')); return Object.assign(sc, { i }); };
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) T(`${mode}: Eternal Dragon returns at the upkeep (12 lands: returned and castable); 6 lands with a spell in hand: not`, () => {
  const a = edScene(mode, 12); G.beginTurn(a.g); check(`${mode}: 12 lands -> hand`, a.g.hand.includes(a.i), sig(a.g));
  const b = edScene(mode, 6, true); G.beginTurn(b.g); check(`${mode}: 6 lands + Serra Angel in hand -> stays`, b.g.graveyard.includes(b.i), sig(b.g));
  const c = edScene(mode, 6); G.beginTurn(c.g); check(`${mode}: 6 lands, no spell in hand -> hand`, c.g.hand.includes(c.i), sig(c.g));
});
T('seated: Eternal Dragon asks at the upkeep; "no" keeps it; the default follows the autopilot; the menu says "only during your upkeep" at other times', () => {
  const run = (n, spell, ans) => { const s = edScene('duelA', n, spell); const asked = []; X.seated(s.g, (d) => { if (d.kind === 'may') { asked.push(d.def); return ans; } return undefined; }, () => G.beginTurn(s.g)); return { g: s.g, i: s.i, asked }; };
  const no = run(12, false, 'no'), def = run(12, false, undefined), def2 = run(6, true, undefined);
  check('asked once, default yes (12 lands)', no.asked.length === 1 && no.asked[0] === 'yes' && def.asked[0] === 'yes', no.asked.join()); check('"no": stays', no.g.graveyard.includes(no.i)); check('default: returned', def.g.hand.includes(def.i));
  check('6 lands + a spell: the default is no, and it stays', def2.asked[0] === 'no' && def2.g.graveyard.includes(def2.i), def2.asked.join());
  const m = edScene('duelA', 12); m.g.battlefield.forEach(p => { p.tapped = false; }); const e = G.abilityMenu(m.g, m.i)[menuIdx(m.g, m.i)]; check('main phase menu: not usable, "only during your upkeep"', e && !e.ok && /upkeep/.test(e.why), JSON.stringify(e));
});
// the end-step / event variants (yardTrig): Sneaky Snacker (third card drawn in a turn, any turn), Gate Colossus (a Gate you control enters: may put on top), Sproutback Trudge (your end step after gaining life: may cast it)
const EV = [
  { card: 'Sneaky Snacker', go: g => { G.draw(g, 3, []); }, dest: 'bf tapped', why: 'the third card drawn this turn' },
  { card: 'Gate Colossus', go: g => { const l = inst(g, 'Basilisk Gate'); g.hand.push(l); G.playLandCard(g, l); }, dest: 'top', why: 'a Gate you control enters' },
  { card: 'Sproutback Trudge', go: g => { g.lifeGainedThisTurn = 2; G.endTurn(g); }, mana: 9, dest: 'bf', why: 'your end step after gaining life (cast, paying {7}{G}{G} minus 2)' },
];
const evScene = (mode, e) => { const sc = MODES[mode](), g = sc.g; g.activeTurn = true; g.hand = []; g.landsPlayed = 0; lands(g, e.mana || 0, 'Forest'); const i = inst(g, e.card); g.graveyard.push(i); return Object.assign(sc, { i }); };
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) for (const e of EV) T(`${mode}: ${e.card} - ${e.why}`, () => { const s = evScene(mode, e); e.go(s.g); check(`${mode}: ${e.card} in ${e.dest}`, where(s.g, s.i) === e.dest, where(s.g, s.i) + ' | ' + sig(s.g)); });
T('event limits: two draws do not return Sneaky Snacker; the opponent\'s Gate does not move my Gate Colossus; no life gained, no Trudge', () => {
  const a = evScene('duelA', EV[0]); G.draw(a.g, 2, []); check('two draws: Snacker stays', a.g.graveyard.includes(a.i));
  const o = evScene('duelA', EV[0]); o.g.activeTurn = false; o.foes[0].activeTurn = true; G.draw(o.g, 3, []); check('on the opponent\'s turn the third draw also returns it ("in a turn")', where(o.g, o.i) === 'bf tapped', sig(o.g));
  const b = evScene('duelA', EV[1]); b.foes[0].activeTurn = true; b.g.activeTurn = false; const l = inst(b.foes[0], 'Basilisk Gate'); b.foes[0].hand.push(l); b.foes[0].landsPlayed = 0; G.playLandCard(b.foes[0], l); check('their Gate: my Colossus stays', b.g.graveyard.includes(b.i));
  const c = evScene('duelA', EV[2]); G.endTurn(c.g); check('no life gained: Trudge stays', c.g.graveyard.includes(c.i));
});
T('seated: Gate Colossus and Sproutback Trudge ask ("no" keeps the card in the graveyard, the default does it); Sneaky Snacker asks nothing', () => {
  for (const e of EV) { const run = no => { const s = evScene('duelA', e); const asked = []; X.seated(s.g, (d) => { if (d.kind === 'protect') { asked.push(String(d.options[0])); return no ? null : undefined; } return undefined; }, () => e.go(s.g)); return { g: s.g, i: s.i, asked }; };
    const n = run(true), d = run(false);
    if (e.card === 'Sneaky Snacker') check('Snacker: no question, it returns', n.asked.length === 0 && where(n.g, n.i) === 'bf tapped', n.asked.join());
    else { check(`${e.card}: asked`, n.asked.length >= 1, n.asked.join()); check(`${e.card}: "no" keeps it`, n.g.graveyard.includes(n.i), sig(n.g)); check(`${e.card}: default = the autopilot (${e.dest})`, where(d.g, d.i) === e.dest, sig(d.g)); }
  }
});
T('pod, a seated person: Eldrazi Ravager (sacrifice pick), Eternal Dragon (upkeep question) and Gate Colossus (may) work for seat 0 of four; the other seats are untouched', () => {
  const s = ybScene('pod', YB[3], { noSetup: true }), g = s.g; tok(g, 'Propagator Drone'); tok(g, 'Propagator Drone'); const d3 = putOn(g, 'Propagator Drone'); const kinds = [];
  X.seated(g, (d) => { kinds.push(d.kind); return d.kind === 'sacrifice' && d.options.includes(d3) ? d3 : undefined; }, () => G.useAbility(g, s.i, menuIdx(g, s.i)));
  check('Ravager: asked, the pick honoured, in hand', kinds.includes('sacrifice') && !g.battlefield.includes(d3) && where(g, s.i) === 'hand', kinds.join());
  const e = edScene('pod', 12); const ek = []; X.seated(e.g, (d) => { ek.push(d.kind); return undefined; }, () => G.beginTurn(e.g)); check('Eternal Dragon: asked at the upkeep, returned', ek.includes('may') && e.g.hand.includes(e.i), ek.join());
  const c = evScene('pod', EV[1]); const ck = []; X.seated(c.g, (d) => { ck.push(d.kind); return d.kind === 'protect' ? null : undefined; }, () => EV[1].go(c.g)); check('Gate Colossus: asked, "no" keeps it', ck.includes('protect') && c.g.graveyard.includes(c.i), ck.join());
  check('the other three seats: nothing moved', c.foes.every(f => !f.graveyard.length && !f.battlefield.some(p => /Colossus|Ravager|Dragon/.test(p.card.name))));
});
// ---- Remote: two people on two devices (the modes-c harness: decide.js resolveSeats over an in-memory wire; each device answers only its own seat's questions)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const STACKQ = /^\d+:(resolve|counter)\b/;
const RT = [];
const duelOf = actor => { const s = X.duel(); const gs = [s.a, s.b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; return gs; };
// one scene per question kind of the family (and the cards the hand-over listed as never run over the wire). mk(g) stocks the actor's table and returns the iid it needs; go(g, iid) is the engine call
const RS = [
  { name: 'Disciple of the Sun (graveyard pick, shared by every gyAsk card)', mk: g => { lands(g, 3, 'Plains'); lands(g, 2, 'Island'); give(g, ['Llanowar Elves', 'Wurmcoil Engine']); const i = inst(g, 'Disciple of the Sun'); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: g => g.hand.some(i => i.card.name === 'Llanowar Elves') },
  { name: 'Genesis Storm (may put)', mk: g => { lands(g, 6, 'Forest'); g.library.unshift(inst(g, 'Island'), inst(g, 'Mind Stone')); const i = inst(g, 'Genesis Storm'); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: g => g.battlefield.some(p => p.card.name === 'Mind Stone') },
  { name: 'Muse Vortex (cast pick)', mk: g => { lands(g, 5, 'Island'); g.library.unshift(inst(g, 'Lightning Bolt'), inst(g, 'Island'), inst(g, 'Bonesplitter')); const i = inst(g, 'Muse Vortex'); i.extraX = 2; g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: g => g.graveyard.some(i => i.card.name === 'Lightning Bolt') },
  { name: 'Masked Admirers (pay {G}{G} from the graveyard)', mk: g => { lands(g, 4, 'Forest'); g.graveyard.push(inst(g, 'Masked Admirers')); const i = inst(g, 'Llanowar Elves'); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: g => g.hand.some(i => i.card.name === 'Masked Admirers') },
  { name: 'Spit Flame (a Dragon enters, pay {R})', mk: g => { lands(g, 2, 'Mountain'); g.graveyard.push(inst(g, 'Spit Flame')); return 0; }, go: g => { putOn(g, 'Shivan Dragon'); }, ok: g => g.hand.some(i => i.card.name === 'Spit Flame') },
  { name: 'Soul of Innistrad (graveyard activation)', mk: g => { lands(g, 3, 'Swamp'); lands(g, 2, 'Forest'); const i = inst(g, 'Soul of Innistrad'); g.graveyard.push(i); give(g, ['Serra Angel', 'Llanowar Elves']); return i.iid; }, go: (g, id) => { const i = g.graveyard.find(x => x.iid === id); G.useAbility(g, i, G.abilityMenu(g, i).findIndex(m => m.ok)); }, ok: g => g.exile.some(i => i.card.name === 'Soul of Innistrad') && g.hand.filter(i => i.card.a.isCreature).length === 2 },
  { name: 'Fairgrounds Patrol (graveyard activation, a token)', mk: g => { lands(g, 2, 'Plains'); const i = inst(g, 'Fairgrounds Patrol'); g.graveyard.push(i); return i.iid; }, go: (g, id) => { const i = g.graveyard.find(x => x.iid === id); G.useAbility(g, i, G.abilityMenu(g, i).findIndex(m => m.ok)); }, ok: g => g.battlefield.some(p => /Thopter/.test(p.card.name)) },
  { name: 'Goblin Dark-Dwellers (cast from the graveyard)', mk: g => { lands(g, 5, 'Mountain'); give(g, ['Lightning Bolt']); const i = inst(g, 'Goblin Dark-Dwellers'); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: g => g.exile.some(i => i.card.name === 'Lightning Bolt') },
  { name: 'Open the Vaults (each artifact to its owner)', mk: (g, gs) => { lands(g, 6, 'Plains'); give(g, ['Bonesplitter']); give(gs.find(x => x !== g), ['Mind Stone']); const i = inst(g, 'Open the Vaults'); g.hand.push(i); return i.iid; }, go: (g, id) => G.castCard(g, g.hand.find(h => h.iid === id), true), ok: (g, gs) => g.battlefield.some(p => p.card.name === 'Bonesplitter') && gs.find(x => x !== g).battlefield.some(p => p.card.name === 'Mind Stone') },
  { name: 'Treasure Keeper (dies: cast free)', mk: g => { lands(g, 2, 'Island'); const p = putOn(g, 'Treasure Keeper'); g.library.unshift(inst(g, 'Island'), inst(g, 'Mind Stone')); return p.iid; }, go: (g, id) => { const ev = []; G.leavePerm(g, g.battlefield.find(p => p.iid === id), ev, 'graveyard'); G.flushLeaves(g, ev); }, ok: g => g.battlefield.some(p => p.card.name === 'Mind Stone') },
  { name: 'Karador (a creature spell from the graveyard)', mk: g => { ['Swamp', 'Plains', 'Forest'].forEach(n => lands(g, 3, n)); putOn(g, 'Karador, Ghost Chieftain'); give(g, ['Serra Angel']); g.hand = []; g.combatDone = false; return 0; }, go: g => { G.castPhase(g); }, ok: g => g.battlefield.some(p => p.card.name === 'Serra Angel') },
  { name: 'Muldrotha (a permanent spell of each type from the graveyard)', mk: g => { ['Swamp', 'Forest', 'Island'].forEach(n => lands(g, 4, n)); putOn(g, 'Muldrotha, the Gravetide'); give(g, ['Sol Ring']); g.hand = []; g.combatDone = false; return 0; }, go: g => { G.castPhase(g); }, ok: g => g.battlefield.some(p => p.card.name === 'Sol Ring') },
  { name: 'Eldrazi Ravager (sacrifice pick, round 3)', mk: g => { lands(g, 5, 'Swamp'); putOn(g, 'Mind Stone'); tok(g, 'Propagator Drone'); tok(g, 'Propagator Drone'); putOn(g, 'Propagator Drone'); const i = inst(g, 'Eldrazi Ravager'); g.graveyard.push(i); return i.iid; }, go: (g, id) => { const i = g.graveyard.find(x => x.iid === id); G.useAbility(g, i, menuIdx(g, i)); }, ok: g => g.hand.some(i => i.card.name === 'Eldrazi Ravager'), asks: 'sacrifice' },
  { name: "Otharri (tap-a-Rebel pick, round 3)", mk: g => { lands(g, 2, 'Mountain'); lands(g, 2, 'Plains'); putOn(g, 'Children of Korlis'); putOn(g, 'Children of Korlis').counters = 1; const i = inst(g, "Otharri, Suns' Glory"); g.graveyard.push(i); return i.iid; }, go: (g, id) => { const i = g.graveyard.find(x => x.iid === id); G.useAbility(g, i, menuIdx(g, i)); }, ok: g => g.battlefield.some(p => /Otharri/.test(p.card.name) && p.tapped), asks: 'target/tapCost' },
  { name: 'Eternal Dragon (the upkeep question, round 3)', mk: g => { g.hand = []; lands(g, 12, 'Plains'); g.battlefield.forEach(p => { p.tapped = true; }); g.graveyard.push(inst(g, 'Eternal Dragon')); return 0; }, go: g => { G.beginTurn(g); }, ok: g => g.hand.some(i => i.card.name === 'Eternal Dragon'), asks: 'may' },
  { name: 'Gate Colossus (may put on top, round 3)', mk: g => { g.landsPlayed = 0; g.graveyard.push(inst(g, 'Gate Colossus')); const l = inst(g, 'Basilisk Gate'); g.hand.push(l); return l.iid; }, go: (g, id) => { G.playLandCard(g, g.hand.find(h => h.iid === id)); }, ok: g => g.library[0].card.name === 'Gate Colossus', asks: 'protect' },
  { name: 'Sproutback Trudge (may cast at the end step, round 3)', mk: g => { lands(g, 9, 'Forest'); g.graveyard.push(inst(g, 'Sproutback Trudge')); g.lifeGainedThisTurn = 2; return 0; }, go: g => { G.endTurn(g); }, ok: g => g.battlefield.some(p => p.card.name === 'Sproutback Trudge'), asks: 'protect' },
  { name: 'Sneaky Snacker (no question, round 3)', mk: g => { g.graveyard.push(inst(g, 'Sneaky Snacker')); return 0; }, go: g => { G.draw(g, 3, []); }, ok: g => g.battlefield.some(p => p.card.name === 'Sneaky Snacker') },
];
for (const r of RS) for (const actor of [0, 1]) RT.push([`remote (two devices): ${r.name}, seat ${actor} acts`, async () => {
  const build = () => { const gs = duelOf(actor), g = gs[actor]; const id = r.mk(g, gs); return { gs, id }; };
  const res = await remote(build, (gs, d) => r.go(gs[actor], d.id, gs), () => 'auto');
  const card = res.log.filter(x => !STACKQ.test(x)), g0 = res.devs[0].gs, g1 = res.devs[1].gs;
  check(`${r.name} (seat ${actor}): both devices identical, no desync, no hang`, res.same && !res.desync && !res.hang, (res.desync || (res.hang ? 'HANG' : '')) + ' ' + res.log.join(' '));
  check(`${r.name} (seat ${actor}): every question went to the acting seat`, card.every(x => +x.split(':')[0] === actor), card.join(' '));
  if (r.asks) check(`${r.name} (seat ${actor}): the ${r.asks} question was asked`, card.some(x => x === actor + ':' + r.asks), card.join(' '));
  check(`${r.name} (seat ${actor}): the result on both devices`, r.ok(g0[actor], g0) && r.ok(g1[actor], g1), sig(g0[actor]));
}]);
// the goldfish table: Simulate runs a whole game of a deck holding these cards; none of them may throw or hang
T('goldfish: 40 simulated games with every card of this file in the deck do not throw', () => {
  let n = 0; for (let seed = 1; seed <= 40; seed++) { G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, seed); n++; }
  check('40 games', n === 40);
});
(async () => { for (const [n, fn] of RT) { try { await fn(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
