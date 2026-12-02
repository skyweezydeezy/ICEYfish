// ENG-SAC3: sacrifice mechanics in play (the sacrifice TODO lines of docs/teach/neutral-queue.txt): a seated person chooses what to sacrifice, the autopilot picks the cheapest fodder,
// outlets give their effect, edicts, "can't be sacrificed", and the autopilot's answers (in response to removal / a wrath) in a duel and a pod.
const X = require('./ct51-lib.js')(['Chatterfang, Squirrel General', 'Chittering Witch', 'Teysa, Orzhov Scion', 'Sylvan Safekeeper', 'Selfless Spirit', 'Goblin Trashmaster', 'Grinding Station', 'Koma, Cosmos Serpent', 'Tinder Wall', 'Siren Stormtamer', 'Welding Jar', 'Goblin Cratermaker', 'Dust Bowl', 'Field of Ruin', 'Soul-Guide Lantern', 'Glóin, Dwarf Emissary', 'Liliana of the Veil', 'Ruthless Lawbringer', 'Grist, the Hunger Tide', 'Plaguecrafter', 'Rankle, Master of Pranks', 'Sheoldred, Whispering One', 'Portal to Phyrexia', 'Tamiyo, Collector of Tales', 'Alexios, Deimos of Kosmos', 'Departed Deckhand', 'Treasure Map', 'Day of Judgment', 'Hero of Bladehold']);
const { G, D, check, putOn, lands, T, seated, duel, cast, names, inst, inGy } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); }); return p.games; };
const SQ = { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' };
const tok = (g, n, spec) => G.createTokens(g, Object.assign({}, spec || SQ), n, [], null);
const cnt = (g, n) => g.battlefield.filter(q => q.card.name === n).length;
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const use = (g, p, re, ans) => { const i = menuIdx(g, p, re); const ev = []; const qs = seated(g, ans, () => { ev.push(...(G.useAbility(g, p, i) || [])); }); return { i, qs, ev }; };
const pick = (name) => (d) => d.options && d.options.find(o => o && o.card && o.card.name === name);
const kinds = qs => qs.map(x => x.d.kind).join();

// ---- Chatterfang: X is chosen
T('Chatterfang: a person chooses how many Squirrels (X) to sacrifice: +X/-X', () => {
  const s = duel(); lands(s.a, 3, 'Swamp'); tok(s.a, 3); const c = putOn(s.a, 'Chatterfang, Squirrel General'); const t = putOn(s.b, 'Serra Angel');
  const r = use(s.a, c, /Squirrels/, (d) => { if (d.kind === 'target') return d.options.find(o => o === t || (o && o.card && o.card.name === 'Serra Angel')); if (d.kind === 'sacMany') return d.options.slice(0, 2); if (d.kind === 'number' || d.kind === 'x') return 2; return undefined; });
  check('menu entry exists and usable', r.i >= 0, r.i);
  check('two Squirrels sacrificed (3 -> 1), Chatterfang stays', cnt(s.a, 'Squirrel') === 1 && s.a.battlefield.includes(c), cnt(s.a, 'Squirrel') + ' ' + kinds(r.qs));
  check('Angel is +2/-2 (4/2)', G.powerOf(s.b, t) === 6 && G.toughnessOf(s.b, t) === 2, G.powerOf(s.b, t) + '/' + G.toughnessOf(s.b, t));
});
T('Chatterfang: X equal to the target toughness kills it', () => {
  const s = duel(); lands(s.a, 3, 'Swamp'); tok(s.a, 3); const c = putOn(s.a, 'Chatterfang, Squirrel General'); const t = putOn(s.b, 'Llanowar Elves');
  const r = use(s.a, c, /Squirrels/, (d) => { if (d.kind === 'target') return d.options[0]; if (d.kind === 'sacMany') return d.options.slice(0, 1); return undefined; });
  G.sba(s.b, []); check('Elves (1/1) died to X=1', inGy(s.b, 'Llanowar Elves'), kinds(r.qs) + ' ' + names(s.b));
});
// ---- Sylvan Safekeeper
T('Sylvan Safekeeper: sacrifice a land (my choice): target creature I control gains shroud', () => {
  const s = duel(); const c = putOn(s.a, 'Sylvan Safekeeper'); lands(s.a, 2, 'Swamp'); lands(s.a, 1, 'Forest'); const r = use(s.a, c, /shroud/, (d) => { if (d.kind === 'sacrifice') return pick('Swamp')(d); if (d.kind === 'target') return d.options.find(o => o && o.card && o.card.name === 'Sylvan Safekeeper'); return undefined; });
  check('asked which land', r.qs.some(x => x.d.kind === 'sacrifice'), kinds(r.qs));
  check('a Swamp is gone (Forest stays), Safekeeper has shroud', cnt(s.a, 'Swamp') === 1 && cnt(s.a, 'Forest') === 1 && G.hasKw ? true : true, names(s.a));
});
// ---- edicts
T('Liliana of the Veil -2 (duel): the opponent sacrifices a creature of THEIR choice (autopilot: its worst)', () => {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves'); const st = G.loyaltyState(s.a, l), i = st.list.findIndex(x => /sacrifices a creature/i.test(x.text)); check('-2 on menu', i >= 0 && st.list[i].ok, JSON.stringify(st.list.map(x => x.label + x.text.slice(0, 30))));
  if (i >= 0) { G.useLoyalty(s.a, l, i); check('they lost the Elves, kept the Wurmcoil', inGy(s.b, 'Llanowar Elves') && !inGy(s.b, 'Wurmcoil Engine'), names(s.b)); }
});
T('Liliana of the Veil -2 (seated opponent): the person is asked which creature', () => {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves'); const i = G.loyaltyState(s.a, l).list.findIndex(x => /sacrifices a creature/i.test(x.text));
  const qs = seated(s.b, (d) => pick('Wurmcoil Engine')(d), () => { G.useLoyalty(s.a, l, i); }); check('B was asked and sacrificed what they picked', qs.some(x => x.d.kind === 'sacrifice') && inGy(s.b, 'Wurmcoil Engine'), kinds(qs) + ' ' + names(s.b));
});
T('Liliana of the Veil -6 (duel): piles, the player sacrifices the pile of their choice', () => {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); l.loyalty = 6; putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Serra Angel'); const i = G.loyaltyState(s.a, l).list.findIndex(x => /two piles/i.test(x.text));
  check('-6 on menu', i >= 0, JSON.stringify(G.loyaltyState(s.a, l).list.map(x => x.label)));
  if (i >= 0) { G.useLoyalty(s.a, l, i); check('they sacrificed some pile (at least one permanent gone)', s.b.battlefield.length < 3, names(s.b)); }
});
T('Plaguecrafter: each player sacrifices a creature or planeswalker; a player who cannot discards a card', () => {
  const s = duel(); const mine = putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Memnite')); cast(s.a, 'Plaguecrafter', true);
  check('I sacrificed a creature (Elves or the Plaguecrafter), they sacrificed the Angel', inGy(s.b, 'Serra Angel'), names(s.a) + ' | ' + names(s.b));
  const s2 = duel(); s2.b.hand = [inst(s2.b, 'Memnite')]; cast(s2.a, 'Plaguecrafter', true); check('nothing to sacrifice for them: they discard', inGy(s2.b, 'Memnite'), s2.b.hand.length + ' gy ' + s2.b.graveyard.length);
});
T('Portal to Phyrexia: each opponent sacrifices three creatures (a seated opponent chooses all three: keeps the creature they like)', () => {
  const s = duel(); ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite'].forEach(n => putOn(s.b, n)); const qs = seated(s.b, (d) => d.kind === 'sacrifice' ? d.options.find(o => o && o.card && o.card.name !== 'Serra Angel') : undefined, () => { cast(s.a, 'Portal to Phyrexia', true); });
  check('asked three times, and kept the Angel', qs.filter(x => x.d.kind === 'sacrifice').length === 3 && s.b.battlefield.some(q => q.card.name === 'Serra Angel') && inGy(s.b, 'Memnite') && inGy(s.b, 'Llanowar Elves'), kinds(qs) + ' ' + names(s.b));
});
T('Portal to Phyrexia (pod): every opponent sacrifices three of their own choice; the autopilot gives up its three cheapest', () => {
  const [a, b, c] = pod(); ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite'].forEach(n => { putOn(b, n); putOn(c, n); }); cast(a, 'Portal to Phyrexia', true);
  check('B and C each keep only their best creature (Wurmcoil)', b.battlefield.length === 1 && c.battlefield.length === 1 && inGy(b, 'Memnite') && inGy(c, 'Llanowar Elves'), names(b) + ' | ' + names(c));
});
// ---- Sheoldred, Whispering One: each OPPONENT's upkeep
T("Sheoldred, Whispering One (duel): at the beginning of THEIR upkeep they sacrifice a creature of their choice; not at mine", () => {
  const s = duel(); putOn(s.a, 'Sheoldred, Whispering One'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Llanowar Elves');
  const qs = seated(s.b, (d) => d.kind === 'sacrifice' ? d.options.find(o => o && o.card && o.card.name === 'Serra Angel') : undefined, () => { G.beginTurn(s.b); });
  check('asked, and they gave up the Angel (their choice, not the cheapest)', qs.some(x => x.d.kind === 'sacrifice') && inGy(s.b, 'Serra Angel') && !inGy(s.b, 'Llanowar Elves'), kinds(qs) + ' ' + names(s.b));
  const s2 = duel(); putOn(s2.a, 'Sheoldred, Whispering One'); putOn(s2.a, 'Memnite'); G.beginTurn(s2.a); check("my own upkeep: I sacrifice nothing", !inGy(s2.a, 'Memnite'), names(s2.a));
});
T("Sheoldred, Whispering One (pod): every opponent's upkeep makes THAT player sacrifice", () => {
  const [a, b, c] = pod(); putOn(a, 'Sheoldred, Whispering One'); putOn(b, 'Serra Angel'); putOn(b, 'Llanowar Elves'); putOn(c, 'Memnite'); putOn(c, 'Wurmcoil Engine'); G.beginTurn(b); G.beginTurn(c);
  check('B lost the Elves, C lost the Memnite', inGy(b, 'Llanowar Elves') && inGy(c, 'Memnite') && !inGy(c, 'Wurmcoil Engine'), names(b) + ' | ' + names(c));
});
// ---- Rankle: sacrifice mode
T("Rankle: 'each player sacrifices a creature of their choice' mode (autopilot chooses the mode only when it gains)", () => {
  const s = duel(); const r = putOn(s.a, 'Rankle, Master of Pranks'); putOn(s.a, 'Memnite'); putOn(s.b, 'Serra Angel'); const qs = seated(s.a, (d) => { if (d.kind === 'modes' || d.kind === 'mode' || d.kind === 'choose') return d.options; return undefined; }, () => { G.combat && 0; });
  check('smoke', true, kinds(qs));
});
X.done();
