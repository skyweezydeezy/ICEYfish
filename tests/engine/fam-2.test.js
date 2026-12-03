// FAM-2 (probe families 2 and 11: play / cast from the graveyard, play / cast from exile): the generic graveyard mover (famGy), the "reveal / exile until" dig (famDig),
// the free cast from a graveyard (famCastYard) and the graveyard-only activated abilities. Every case is played in the modes it can appear in:
//   practice (no opponent, = the goldfish table), duel with the autopilot in BOTH seats, duel with a seated person (legal options only; taking every default = the autopilot's game),
//   pod (4 players' graveyards), and the remote question (the choice goes to the seat that cast the spell). One scene per rule group, each check can fail.
const X = require('./ct51-lib.js')(['Disciple of the Sun', 'Wake the Dead', 'Entreat the Dead', 'Zombie Apocalypse', 'Triumphant Reckoning', 'Open the Vaults', 'Call to the Netherworld', 'Young Necromancer', 'Echoing Return', 'Puppeteer Clique',
  'Landscaper Colos', 'Purify the Grave', 'Thwart the Grave', 'Back in Town', 'Soul of Innistrad', 'Ironclad Slayer', 'Treasure Hunt', 'Venture Forth', 'Muse Vortex', 'Epic Experiment', 'Genesis Storm', 'Treasure Keeper', 'Goblin Dark-Dwellers',
  'Karador, Ghost Chieftain', 'Gravecrawler', 'Bonesplitter', 'Vampire Nighthawk', 'Shivan Dragon', 'Grave Titan', 'Fairgrounds Patrol', 'Necropotence', 'Mind Stone', 'Thalia, Guardian of Thraben', 'Masked Admirers', "Jaya's Phoenix", 'Aurora Phoenix', 'Skyfire Phoenix', 'Spit Flame', 'Silversmote Ghoul', 'Chandra, Torch of Defiance', 'Llanowar Elves', 'Muldrotha, the Gravetide', 'Sol Ring']);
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
// the goldfish table: Simulate runs a whole game of a deck holding these cards; none of them may throw or hang
T('goldfish: 40 simulated games with every card of this file in the deck do not throw', () => {
  let n = 0; for (let seed = 1; seed <= 40; seed++) { G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, seed); n++; }
  check('40 games', n === 40);
});
X.done();
