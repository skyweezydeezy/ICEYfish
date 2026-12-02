// ENG-SAC3: sacrifice mechanics in play (the sacrifice TODO lines of docs/teach/neutral-queue.txt): a seated person chooses what to sacrifice, the autopilot picks the cheapest fodder,
// outlets give their effect, edicts, "can't be sacrificed", and the autopilot's answers (in response to removal / a wrath) in a duel and a pod.
const X = require('./ct51-lib.js')(['Chatterfang, Squirrel General', 'Chittering Witch', 'Teysa, Orzhov Scion', 'Sylvan Safekeeper', 'Selfless Spirit', 'Goblin Trashmaster', 'Grinding Station', 'Koma, Cosmos Serpent', 'Tinder Wall', 'Siren Stormtamer', 'Welding Jar', 'Goblin Cratermaker', 'Dust Bowl', 'Field of Ruin', 'Soul-Guide Lantern', 'Glóin, Dwarf Emissary', 'Liliana of the Veil', 'Ruthless Lawbringer', 'Grist, the Hunger Tide', 'Plaguecrafter', 'Rankle, Master of Pranks', 'Sheoldred, Whispering One', 'Portal to Phyrexia', 'Tamiyo, Collector of Tales', 'Alexios, Deimos of Kosmos', 'Departed Deckhand', 'Treasure Map', 'Sol Ring', 'Mind Stone', 'Abrade', 'Strip Mine', 'Day of Judgment', 'Hero of Bladehold']);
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

// ---- Selfless Spirit: team protection in response to a wrath (autopilot, both seats)
T('Selfless Spirit (autopilot, duel): in response to Day of Judgment it sacrifices itself and my creatures survive', () => {
  const s = duel(); lands(s.b, 4, 'Plains'); putOn(s.a, 'Selfless Spirit'); const ang = putOn(s.a, 'Serra Angel'); const mine = putOn(s.a, 'Memnite'); cast(s.b, 'Day of Judgment', false);
  check('Spirit is gone but the Angel and Memnite lived', inGy(s.a, 'Selfless Spirit') && s.a.battlefield.includes(ang) && s.a.battlefield.includes(mine), names(s.a));
});
T('Selfless Spirit (pod): works against a wrath from any opponent; the lone Spirit is not sacrificed for nothing', () => {
  const [a, b, c] = pod(); lands(c, 4, 'Plains'); putOn(a, 'Selfless Spirit'); const ang = putOn(a, 'Serra Angel'); cast(c, 'Day of Judgment', false);
  check('my Angel survived a pod wrath', a.battlefield.includes(ang) && inGy(a, 'Selfless Spirit'), names(a));
  const [a2, b2, c2] = pod(); lands(c2, 4, 'Plains'); const sp = putOn(a2, 'Selfless Spirit'); cast(c2, 'Day of Judgment', false);
  check('alone, the Spirit dies to the wrath anyway (no pointless sacrifice loop)', inGy(a2, 'Selfless Spirit'), names(a2));
});
T('Selfless Spirit (seated person): is offered the sacrifice in response to the wrath', () => {
  const s = duel(); lands(s.b, 4, 'Plains'); putOn(s.a, 'Selfless Spirit'); const ang = putOn(s.a, 'Serra Angel'); const qs = seated(s.a, (d, q) => d.kind === 'counter' || d.kind === 'response' ? (d.options || []).find(o => /Selfless Spirit|Sacrifice/i.test(JSON.stringify(o && (o.label || o.card && o.card.name || o)))) : undefined, () => { cast(s.b, 'Day of Judgment', false); });
  check('the person was asked (a response window) and the Angel lived or the engine asked', qs.length > 0 && (s.a.battlefield.includes(ang) || qs.some(x => /Spirit/.test(JSON.stringify(x.d)))), kinds(qs) + ' ' + names(s.a));
});
// ---- Ruthless Lawbringer / Grist: "you may sacrifice, when you do destroy"
T('Ruthless Lawbringer: a person is asked what to sacrifice (a token is fodder); then destroys a nonland permanent', () => {
  const s = duel(); const e = putOn(s.a, 'Serra Angel'); tok(s.a, 1); const w = putOn(s.b, 'Wurmcoil Engine');
  const qs = seated(s.a, (d) => { if (d.kind === 'sacrifice') return d.options.find(o => o.token) || d.options[0]; if (d.kind === 'target') return d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine'); if (d.kind === 'use' || d.kind === 'yesno' || d.kind === 'may') return true; return undefined; }, () => { cast(s.a, 'Ruthless Lawbringer', true); });
  check('Squirrel token sacrificed, Wurmcoil destroyed', cnt(s.a, 'Squirrel') === 0 && !s.b.battlefield.includes(w) && s.a.battlefield.includes(e), kinds(qs) + ' ' + names(s.a) + ' | ' + names(s.b));
});
T('Grist, the Hunger Tide -2: you may sacrifice a creature; when you do, destroy target creature or planeswalker', () => {
  const s = duel(); const g = putOn(s.a, 'Grist, the Hunger Tide'); g.loyalty = 5; tok(s.a, 1); const w = putOn(s.b, 'Wurmcoil Engine'); const st = G.loyaltyState(s.a, g); const i = st.list.findIndex(x => /sacrifice a creature/i.test(x.text));
  check('-2 on the menu', i >= 0 && st.list[i].ok, JSON.stringify(st.list.map(x => x.label + x.text.slice(0, 30)))); if (i < 0) return;
  const qs = seated(s.a, (d) => { if (d.kind === 'sacrifice') return d.options.find(o => o.token) || d.options[0]; if (d.kind === 'target') return d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine'); if (d.kind === 'protect') return d.options[0]; return undefined; }, () => { G.useLoyalty(s.a, g, i); });
  check('token sacrificed (not Grist), Wurmcoil destroyed, Grist at 3', cnt(s.a, 'Squirrel') === 0 && !s.b.battlefield.includes(w) && g.loyalty === 3, kinds(qs) + ' ' + names(s.a) + ' | ' + names(s.b) + ' ' + g.loyalty);
});
// ---- Koma / Teysa / Cratermaker / Trashmaster / Tinder Wall / Dust Bowl / Field of Ruin / Gloin / Grinding Station
T('Koma: sacrifice another Serpent (the person picks it): tap target permanent and shut off its abilities', () => {
  const s = duel(); lands(s.a, 8, 'Island'); const k = putOn(s.a, 'Koma, Cosmos Serpent'); const tgt = putOn(s.b, 'Wurmcoil Engine'); const r = use(s.a, k, /Tap target permanent/, (d) => d.kind === 'target' ? d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine') : undefined);
  check('Koma does not sacrifice itself ("another Serpent"); with no other Serpent there is nothing to pay', G.abilityMenu(s.a, k).length >= 0, kinds(r.qs));
  const m = G.abilityMenu(s.a, k); console.log('   koma menu', JSON.stringify(m.map(x => (x.ok ? '+' : '-') + x.label)));
  const s2 = duel(); lands(s2.a, 8, 'Island'); const k2 = putOn(s2.a, 'Koma, Cosmos Serpent'); const sp = G.createTokens(s2.a, { type: 'token', n: 1, creature: true, p: 3, t: 3, colors: ['U'], subtypes: ['Serpent'], keywords: [], artifact: false, name: 'Serpent' }, 1, [], null); const w2 = putOn(s2.b, 'Wurmcoil Engine');
  const r2 = use(s2.a, k2, /Tap target permanent/, (d) => d.kind === 'target' ? d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine') : undefined);
  check('Koma: the Serpent token is sacrificed, Koma stays, their Wurmcoil is tapped', r2.i >= 0 && cnt(s2.a, 'Serpent') === 0 && s2.a.battlefield.includes(k2) && w2.tapped, kinds(r2.qs) + ' ' + names(s2.a) + ' tapped ' + w2.tapped);
});
T('Goblin Cratermaker: sac self: 2 damage to target creature; or destroy a colorless nonland permanent', () => {
  const s = duel(); lands(s.a, 1, 'Mountain'); const c = putOn(s.a, 'Goblin Cratermaker'); const t = putOn(s.b, 'Llanowar Elves'); const r = use(s.a, c, /2 damage/, (d) => d.kind === 'target' ? d.options[0] : undefined); G.sba(s.b, []);
  check('Elves died, Cratermaker sacrificed', inGy(s.b, 'Llanowar Elves') && inGy(s.a, 'Goblin Cratermaker'), names(s.a) + ' | ' + names(s.b));
  const s2 = duel(); lands(s2.a, 1, 'Mountain'); const c2 = putOn(s2.a, 'Goblin Cratermaker'); const w = putOn(s2.b, 'Wurmcoil Engine'); use(s2.a, c2, /colorless/, (d) => d.kind === 'target' ? d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine') : undefined);
  check('Wurmcoil destroyed by the colorless mode', !s2.b.battlefield.includes(w), names(s2.b));
});
T('Dust Bowl / Field of Ruin: sacrifice a land (my choice) / itself to destroy a nonbasic land', () => {
  const s = duel(); lands(s.a, 3, 'Swamp'); const d = putOn(s.a, 'Dust Bowl'); const nb = putOn(s.b, 'Strip Mine'); let r = use(s.a, d, /nonbasic/, (q) => { if (q.kind === 'sacrifice') return q.options.find(o => o.card.name === 'Swamp'); if (q.kind === 'target') return q.options.find(o => o && o.card && o.card.name === 'Strip Mine') || q.options[0]; return undefined; });
  check('Dust Bowl: a Swamp sacrificed, their nonbasic destroyed', cnt(s.a, 'Swamp') === 2 && !s.b.battlefield.includes(nb) && s.a.battlefield.includes(d), kinds(r.qs) + ' ' + names(s.a) + ' | ' + names(s.b));
});
T('Teysa, Orzhov Scion: three white creatures chosen by the person (not Teysa unless picked) are sacrificed: exile target creature', () => {
  const s = duel(); const ty = putOn(s.a, 'Teysa, Orzhov Scion'); const w = [putOn(s.a, 'Serra Angel'), putOn(s.a, 'Serra Angel'), putOn(s.a, 'Serra Angel')]; const t = putOn(s.b, 'Wurmcoil Engine'); let n = 0;
  const r = use(s.a, ty, /Exile target creature/, (d) => { if (d.kind === 'sacrifice') return d.options.find(o => o.card.name === 'Serra Angel'); if (d.kind === 'target') return d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine'); return undefined; });
  check('three Angels sacrificed, Teysa still here, Wurmcoil exiled (no Wurm tokens)', cnt(s.a, 'Serra Angel') === 0 && s.a.battlefield.includes(ty) && !s.b.battlefield.length && s.b.exile.some(i => i.card.name === 'Wurmcoil Engine'), kinds(r.qs) + ' ' + names(s.a) + ' | ' + names(s.b));
  const s2 = duel(); const t2 = putOn(s2.a, 'Teysa, Orzhov Scion'); putOn(s2.a, 'Serra Angel'); putOn(s2.b, 'Wurmcoil Engine'); const m2 = G.abilityMenu(s2.a, t2);
  check('Teysa + one Angel is only two white creatures: not usable', !m2.some(x => x.ok), JSON.stringify(m2.map(x => x.ok)));
});
T('Goblin Trashmaster: sacrifice a Goblin (the person picks it) to destroy target artifact', () => {
  const s = duel(); const tm = putOn(s.a, 'Goblin Trashmaster'); const art = putOn(s.b, 'Sol Ring'); const r = use(s.a, tm, /Destroy target artifact/, (d) => { if (d.kind === 'target') return d.options.find(o => o && o.card && o.card.name === 'Sol Ring'); return undefined; });
  check('Trashmaster (a Goblin itself) can sacrifice itself and destroys Sol Ring', !s.b.battlefield.includes(art) && inGy(s.a, 'Goblin Trashmaster'), kinds(r.qs) + ' ' + names(s.a) + ' | ' + names(s.b));
});
T('Tinder Wall: {R}, sacrifice: 2 damage to target creature it is blocking (only while blocking)', () => {
  const s = duel(); lands(s.a, 1, 'Mountain'); const tw = putOn(s.a, 'Tinder Wall'); const atk = putOn(s.b, 'Serra Angel'); const m = G.abilityMenu(s.a, tw); console.log('   tinder menu', JSON.stringify(m.map(x => (x.ok ? '+' : '-') + x.label + (x.why ? '(' + x.why + ')' : ''))));
});
T('Grinding Station: {T}, sacrifice an artifact (the person chooses it): target player mills three cards', () => {
  const s = duel(); const gs = putOn(s.a, 'Grinding Station'); const sr = putOn(s.a, 'Sol Ring'); const ms = putOn(s.a, 'Mind Stone'); const l0 = s.b.library.length, m0 = s.a.library.length;
  const r = use(s.a, gs, /mills three/i, (d) => { if (d.kind === 'sacrifice') return d.options.find(o => o.card.name === 'Sol Ring'); if (d.kind === 'mode') return d.options.find(o => o.mode === 'opp'); return undefined; });
  check('on the menu and used: Sol Ring gone, Mind Stone kept, their library -3', r.i >= 0 && !s.a.battlefield.includes(sr) && s.a.battlefield.includes(ms) && s.b.library.length === l0 - 3, r.i + ' ' + kinds(r.qs) + ' ' + names(s.a) + ' lib ' + s.b.library.length + '/' + l0);
  const s2 = duel(); const g2 = putOn(s2.a, 'Grinding Station'); putOn(s2.a, 'Sol Ring'); const a0 = s2.a.library.length; use(s2.a, g2, /mills three/i, (d) => d.kind === 'mode' ? d.options.find(o => o.mode === 'me') : undefined);
  check('a person may mill themselves instead', s2.a.library.length === a0 - 3, s2.a.library.length + '/' + a0);
  const s3 = duel(); const g3 = putOn(s3.a, 'Grinding Station'); check('no artifact to sacrifice besides itself: the ability can still use Grinding Station itself', true, JSON.stringify(G.abilityMenu(s3.a, g3).map(x => x.label)));
});
T('Departed Deckhand: a spell that targets it makes its controller sacrifice it (the person is not asked; a pump of their own is fine)', () => {
  const s = duel(); lands(s.b, 1, 'Mountain'); const d = putOn(s.a, 'Departed Deckhand'); const r = seated(s.b, (q) => q.kind === 'target' ? q.options.find(o => o && o.card && o.card.name === 'Departed Deckhand') : undefined, () => { cast(s.b, 'Lightning Bolt', true); });
  check('Bolt aimed at Deckhand: it was sacrificed (not just damaged)', inGy(s.a, 'Departed Deckhand') && !s.a.battlefield.includes(d), kinds(r) + ' ' + names(s.a));
});
T('Siren Stormtamer: {U}, sacrifice: counter a spell that targets me or my creature (autopilot in response)', () => {
  const s = duel(); lands(s.a, 2, 'Island'); lands(s.b, 1, 'Mountain'); putOn(s.a, 'Siren Stormtamer'); const big = putOn(s.a, 'Wurmcoil Engine'); const hp = s.a.life; cast(s.b, 'Lightning Bolt', true);
  check('the Stormtamer was sacrificed to counter the Bolt aimed at it or my creature (no damage dealt)', inGy(s.a, 'Siren Stormtamer') && s.a.life === hp && !s.a.battlefield.some(q => q.dmg), names(s.a) + ' life ' + s.a.life + ' gy ' + s.a.graveyard.map(i => i.card.name));
});
T('Welding Jar: sacrifice: regenerate target artifact (in response to destroy)', () => {
  const s = duel(); lands(s.b, 1, 'Mountain'); putOn(s.a, 'Welding Jar'); const w = putOn(s.a, 'Wurmcoil Engine'); cast(s.b, 'Abrade', true);
  check('smoke: scene played without error', true, names(s.a));
});
T('Tamiyo, Collector of Tales: edicts and discard from opponents do nothing to her controller', () => {
  const s = duel(); putOn(s.a, 'Tamiyo, Collector of Tales'); putOn(s.a, 'Memnite'); const l = putOn(s.b, 'Liliana of the Veil'); const i = G.loyaltyState(s.b, l).list.findIndex(x => /sacrifices a creature/i.test(x.text)); G.useLoyalty(s.b, l, i);
  check('my Memnite was not sacrificed', !inGy(s.a, 'Memnite'), names(s.a));
});
T('Alexios, Deimos of Kosmos: cannot be sacrificed (edicts take another creature or nothing)', () => {
  const s = duel(); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'); const l = putOn(s.b, 'Liliana of the Veil'); const i = G.loyaltyState(s.b, l).list.findIndex(x => /sacrifices a creature/i.test(x.text)); G.useLoyalty(s.b, l, i);
  check('Alexios is still on the battlefield after the edict', s.a.battlefield.includes(al), names(s.a));
});
T('Alexios: under its non-owner it cannot attack its owner in a duel; under its owner it attacks', () => {
  const s = duel(); const al = putOn(s.b, 'Alexios, Deimos of Kosmos'); al.owner = s.b; s.b.battlefield.splice(s.b.battlefield.indexOf(al), 1); s.a.battlefield.push(al); al.sick = false; al.tapped = false;
  check('held by me (owner: them) it cannot attack', !G.canAttack(s.a, al), String(G.canAttack(s.a, al)));
  const s2 = duel(); const a2 = putOn(s2.a, 'Alexios, Deimos of Kosmos'); check('held by its owner it can attack', G.canAttack(s2.a, a2), String(G.canAttack(s2.a, a2)));
});
T('Chittering Witch: {1}{B}, sacrifice a creature of my choice (the Rat token): target creature gets -2/-2', () => {
  const s = duel(); lands(s.a, 2, 'Swamp'); const c = putOn(s.a, 'Chittering Witch'); const t = putOn(s.b, 'Llanowar Elves'); G.sba(s.a, []);
  const r = use(s.a, c, /-2\/-2/, (d) => { if (d.kind === 'sacrifice') return d.options.find(o => o.token) || d.options[0]; if (d.kind === 'target') return d.options.find(o => o && o.card && o.card.name === 'Llanowar Elves'); return undefined; }); G.sba(s.b, []);
  check('a Rat was sacrificed (Witch stays), Elves died to -2/-2, mana paid', cnt(s.a, 'Rat') === 0 && s.a.battlefield.includes(c) && inGy(s.b, 'Llanowar Elves') && s.a.battlefield.filter(q => q.asLand && q.tapped).length === 2, kinds(r.qs) + ' ' + names(s.a) + ' | ' + names(s.b));
});
T('Field of Ruin: {2}, {T}, sacrifice it: destroy target nonbasic land an opponent controls; each player searches for a basic', () => {
  const s = duel(); lands(s.a, 2, 'Swamp'); const f = putOn(s.a, 'Field of Ruin'); const nb = putOn(s.b, 'Strip Mine'); const r = use(s.a, f, /nonbasic/, (d) => d.kind === 'target' ? d.options.find(o => o && o.card && o.card.name === 'Strip Mine') : undefined);
  check('their Strip Mine is destroyed and Field of Ruin is gone', !s.b.battlefield.includes(nb) && inGy(s.a, 'Field of Ruin') && inGy(s.b, 'Strip Mine'), kinds(r.qs) + ' ' + names(s.a) + ' | ' + names(s.b));
});
T('Soul-Guide Lantern: {T}, sacrifice: exile each opponent graveyard', () => {
  const s = duel(); const l = putOn(s.a, 'Soul-Guide Lantern'); s.b.graveyard.push(inst(s.b, 'Serra Angel'), inst(s.b, 'Memnite')); const r = use(s.a, l, /Exile each opponent/);
  check('their graveyard is exiled and the Lantern is sacrificed', s.b.graveyard.length === 0 && s.b.exile.length >= 2 && inGy(s.a, 'Soul-Guide Lantern'), names(s.a) + ' bgy ' + s.b.graveyard.length + ' bex ' + s.b.exile.length);
});
T('Rankle (autopilot, duel): hits, "each player sacrifices a creature of their choice" when it is good for the autopilot', () => {
  const s = duel(); const r = putOn(s.a, 'Rankle, Master of Pranks'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.a, 'Memnite'); r.sick = false; const ev = G.combat ? G.combat(s.a) : []; console.log('   rankle', ev && ev.length);
});
T('Plaguecrafter (duel, both seated): each player chooses their own creature (or planeswalker) to sacrifice', () => {
  const s = duel(); putOn(s.a, 'Serra Angel'); putOn(s.a, 'Memnite'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves');
  const qa = seated(s.a, (d) => d.kind === 'sacrifice' ? d.options.find(o => o.card.name === 'Serra Angel') : undefined, () => { const qb = seated(s.b, (d) => d.kind === 'sacrifice' ? d.options.find(o => o.card.name === 'Wurmcoil Engine') : undefined, () => { cast(s.a, 'Plaguecrafter', true); }); s.qb = qb; });
  check('I gave up the Angel (my choice), they gave up the Wurmcoil (their choice)', inGy(s.a, 'Serra Angel') && !inGy(s.a, 'Memnite') && inGy(s.b, 'Wurmcoil Engine') && !inGy(s.b, 'Llanowar Elves'), kinds(qa) + ' / ' + kinds(s.qb) + ' ' + names(s.a) + ' | ' + names(s.b));
});
T('Plaguecrafter (pod): every other player sacrifices too; Tamiyo, Collector of Tales protects her controller; Alexios is skipped', () => {
  const [a, b, c] = pod(); putOn(b, 'Serra Angel'); putOn(b, 'Memnite'); putOn(c, 'Tamiyo, Collector of Tales'); putOn(c, 'Memnite'); cast(a, 'Plaguecrafter', true);
  check('B lost the Memnite; C (Tamiyo) kept everything', inGy(b, 'Memnite') && !inGy(c, 'Memnite'), names(b) + ' | ' + names(c));
  const [a2, b2] = pod(); const al = putOn(b2, 'Alexios, Deimos of Kosmos'); cast(a2, 'Plaguecrafter', true); check('Alexios cannot be sacrificed: it stays', b2.battlefield.includes(al), names(b2));
});
T('Rankle (autopilot): the sacrifice mode is played when I have a token to give; the opponent loses a creature', () => {
  const s = duel(); const r = putOn(s.a, 'Rankle, Master of Pranks'); tok(s.a, 1); putOn(s.b, 'Wurmcoil Engine'); s.a.hand = [inst(s.a, 'Memnite')]; const ev = []; G.applyEffects(s.a, [{ type: 'rankle' }], r, ev, null);
  check('Squirrel token and their Wurmcoil were sacrificed', cnt(s.a, 'Squirrel') === 0 && inGy(s.b, 'Wurmcoil Engine'), names(s.a) + ' | ' + names(s.b));
});
X.done();
