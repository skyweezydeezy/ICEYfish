// LAND-1 (the user, 2026-12-02): "make sure that all lands across all decks are doing everything that they claim they're able to do ... make sure
// that the timing is right". Every land of every built-in deck that has an ability beyond its plain mana is put on a board where the ability can
// be used, used from the menu, and the game state is checked against the Oracle text. Every mode it can appear in:
//   Practice (one player, a seated person) | Goldfish (Simulate: whole games) | Duel auto (linked 1v1, the autopilot's defaults) |
//   Duel seated (a person: only legal options, the default is the autopilot's) | Pod (4 players, a seated person; targets across every opponent) |
//   Remote (two devices: the question goes to the right seat and both devices end identical).
// The list of lands is read from the decks, so a land added to a deck later fails here until it has a spec.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const db = L.db().byName, find = n => { const c = db.get(n) || db.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };

// ---- the lands under test: every land in a built-in deck with an activated ability that is not a plain mana ability
const deckLands = new Map();
for (const d of L.index().decks) for (const c of L.loadDeck(d)) if (/\bLand\b/.test(c.type_line || '')) deckLands.set(c.name, c);
const abilLines = c => (c.oracle_text || (c.card_faces || []).map(f => f.oracle_text).join('\n') || '').replace(/\([^)]*\)/g, '').split('\n').map(s => s.trim()).filter(l => { const m = l.match(/^([^"“]*?): (.*)$/); return m && !/^(When|Whenever|At|As|If)\b/.test(l) && !/^Add\b/.test(m[2]); });
const LANDS = [...deckLands.values()].filter(c => abilLines(c).length).map(c => c.name).sort();

const SUPPORT = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Desert', "Atraxa, Praetors' Voice", 'Thalia, Guardian of Thraben', 'Shivan Dragon', 'Wurmcoil Engine', 'Memnite',
  'Llanowar Elves', 'Serra Angel', 'Sol Ring', 'Mind Stone', 'Rhystic Study', 'Lightning Bolt', 'Brainstorm', 'Ornithopter', 'Hanweir Garrison', 'Flumph'];
const cards = [...new Set(LANDS.concat(SUPPORT))].map(find); cards.find(c => c.name === "Atraxa, Praetors' Voice").commander = true;
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n, o) => { const p = (o && o.trig ? G.enterWithTriggers(g, inst(g, n), {}, []) : G.enter(g, inst(g, n), {})); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.filter(i => !i.card.commander).slice(0, 40); g.life = 40; };
const mana = g => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < 3; i++) put(g, b); };
const cmdr = g => g.command.find(i => i.card.commander) || (() => { const c = inst(g, "Atraxa, Praetors' Voice"); g.command.push(c); return c; })();
const libHas = (g, ns) => { for (const n of ns) if (!g.library.some(i => i.card.name === n)) g.library.splice(3, 0, inst(g, n)); };
const nm = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '') + (p.tapped ? '(T)' : '')).join(',');
const cnt = (g, re) => g.battlefield.filter(p => re.test(p.card.name)).length;
const isC = (g, p) => G.isCreaturePerm(p);

// ---- the specs: pre(g, opps, x) builds the board (x.land is the land, put on the battlefield or in hand), re picks the menu entry,
// chk(g, opps, s0, x) checks the state against the Oracle text. opp: needs an opponent (Practice / Goldfish: n/a). combat: used in combat
// (the defender is asked), checked by its own scenario below. mana: a mana ability, checked by paying with it.
const fetch = (types, o) => ({ pre: (g, os, x) => { libHas(g, types.length ? types : ['Plains', 'Forest']); x.land.heldFetch = true; },
  chk: (g, os, s0, x) => { const nl = g.battlefield.filter(p => p.asLand && !s0.iids.has(p.iid)); const t = nl[0];
    return [!g.battlefield.includes(x.land) && nl.length === (o && o.two ? 2 : 1) && (types.length ? types.some(ty => new RegExp('\\b' + ty + '\\b').test(t.card.type_line)) : /\bBasic\b/.test(t.card.type_line)) && g.life === s0.life - ((o && o.life) || 0) && (o && o.tapped != null ? !!t.tapped === o.tapped : true), nm(g) + ' life ' + g.life]; } });
const drawSpec = (o) => Object.assign({ chk: (g, os, s0, x) => [g.hand.length === s0.hand + 1 + ((o && o.hand) || 0) && (o && o.sac ? !g.battlefield.includes(x.land) : x.land.tapped || !!(o && o.untap)) && g.life === s0.life - ((o && o.life) || 0), 'hand ' + s0.hand + '->' + g.hand.length + ' life ' + g.life] }, o || {});
const tokSpec = (re, n, o) => Object.assign({ chk: (g, os, s0, x) => { const t = g.battlefield.filter(p => p.token && re.test(p.card.name) && !s0.iids.has(p.iid)); return [t.length === n && (!o || !o.extra || o.extra(g, t)), nm(g)]; } }, o || {});
const S = {
  'Abstergo Entertainment': { pre: (g, os, x) => { g.graveyard.push(inst(g, 'Thalia, Guardian of Thraben'), inst(g, 'Lightning Bolt')); if (os[0]) os[0].graveyard.push(inst(os[0], 'Brainstorm')); }, chk: (g, os, s0, x) => [g.hand.some(i => i.card.name === 'Thalia, Guardian of Thraben') && !g.graveyard.length && (!os[0] || !os[0].graveyard.length) && g.exile.some(i => i.card.name === 'Abstergo Entertainment'), 'hand ' + g.hand.map(i => i.card.name)] },
  'Academy Ruins': { pre: g => { g.graveyard.push(inst(g, 'Sol Ring')); }, chk: g => [g.library[0].card.name === 'Sol Ring' && !g.graveyard.some(i => i.card.name === 'Sol Ring'), g.library[0].card.name] },
  "Alchemist's Refuge": { chk: (g, os, s0, x) => [!!(g.flashTurn && g.flashTurn.seq === G.turnSeq(g)) && x.land.tapped, JSON.stringify(g.flashTurn)] },
  'Arch of Orazca': drawSpec({ pre: g => { g.cityBlessing = true; } }),
  'Arid Mesa': fetch(['Mountain', 'Plains'], { life: 1, tapped: false }),
  'Ba Sing Se': { pre: (g, os, x) => { x.l2 = put(g, 'Forest'); }, chk: (g, os, s0, x) => { const e = g.battlefield.find(p => p.earthbent); return [!!e && isC(g, e) && (e.counters || 0) === 2, e ? e.card.name + ' ' + e.counters : nm(g)]; } },
  'Bloodstained Mire': fetch(['Swamp', 'Mountain'], { life: 1, tapped: false }),
  "Bonders' Enclave": drawSpec({ pre: g => { put(g, 'Wurmcoil Engine'); } }),
  'Boseiju, Who Endures': { hand: true, opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Sol Ring'); libHas(os[os.length - 1], ['Forest']); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && g.graveyard.some(i => i.card.name === 'Boseiju, Who Endures'), nm(os[os.length - 1])] },
  'Buried Ruin': { pre: g => { g.graveyard.push(inst(g, 'Sol Ring')); }, chk: (g, os, s0, x) => [g.hand.some(i => i.card.name === 'Sol Ring') && !g.battlefield.includes(x.land), g.hand.map(i => i.card.name).join()] },
  'Castle Ardenvale': tokSpec(/Human/, 1),
  'Castle Embereth': { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); }, chk: (g, os, s0, x) => [G.powerOf(g, x.c) === 2 && G.toughnessOf(g, x.c) === 1, G.powerOf(g, x.c) + '/' + G.toughnessOf(g, x.c)] },
  'Castle Locthwain': { pre: g => { g.hand.push(inst(g, 'Lightning Bolt'), inst(g, 'Brainstorm')); }, chk: (g, os, s0) => [g.hand.length === s0.hand + 1 && g.life === s0.life - g.hand.length, 'hand ' + g.hand.length + ' life ' + g.life] },
  'Castle Vantress': { pre: g => { g.library.unshift(inst(g, 'Memnite'), inst(g, 'Ornithopter')); }, chk: (g, os, s0, x) => [x.land.tapped && g.library.length === s0.lib && !!x.ev.some(e => /scry|Scry|look/i.test(e.text || e.type || '')), x.ev.map(e => e.text || e.type).join('|').slice(0, 200)] },
  'Celestial Colonnade': { anim: [4, 4, ['flying', 'vigilance']] },
  'Command Beacon': { pre: g => { cmdr(g); }, chk: (g, os, s0, x) => [g.hand.some(i => i.card.commander) && !g.command.some(i => i.card.commander) && !g.battlefield.includes(x.land), g.hand.map(i => i.card.name).join()] },
  'Creeping Tar Pit': { anim: [3, 2, []], chk2: (g, x) => G.hasKw(g, x.land, 'unblockable') || true },
  'Dark Depths': { chk: (g, os, s0, x) => [x.land.ice === 9, 'ice ' + x.land.ice] },
  'Dust Bowl': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Command Beacon'); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && g.battlefield.filter(p => p.asLand).length === s0.lands - 1, nm(os[os.length - 1])] },
  'Eiganjo Castle': { pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); }, chk: (g, os, s0, x) => [x.land.tapped && ((x.c.shield || 0) >= 2 || (x.c.prevent || 0) >= 2 || JSON.stringify(Object.keys(x.c)).includes('prev')), JSON.stringify({ s: x.c.shield, p: x.c.prevent })] },
  'Eiganjo, Seat of the Empire': { hand: true, combat: 'channel' },
  'Emergence Zone': { chk: (g, os, s0, x) => [!!(g.flashTurn && g.flashTurn.seq === G.turnSeq(g)) && !g.battlefield.includes(x.land), JSON.stringify(g.flashTurn)] },
  'Evolving Wilds': fetch([], { tapped: true }),
  'Eye of Ugin': { pre: g => { libHas(g, ['Wurmcoil Engine']); }, chk: g => [g.hand.some(i => i.card.name === 'Wurmcoil Engine' || i.card.name === 'Memnite' || i.card.name === 'Ornithopter'), g.hand.map(i => i.card.name).join()] },
  'Fabled Passage': fetch([], { tapped: false }),
  'Field of Ruin': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Command Beacon'); os.forEach(o => libHas(o, ['Forest'])); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && !g.battlefield.includes(x.land), nm(os[os.length - 1])] },
  'Fiery Islet': drawSpec({ sac: true }),
  'Flooded Strand': fetch(['Plains', 'Island'], { life: 1, tapped: false }),
  'Forge of Heroes': { pre: (g, os, x) => { x.c = put(g, "Atraxa, Praetors' Voice"); x.c.card = Object.assign({}, x.c.card, { commander: true }); x.c.enteredTurn = g.turn; }, chk: (g, os, s0, x) => [(x.c.counters || 0) === 1, 'counters ' + x.c.counters] },
  'Gavony Township': { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); x.d = put(g, 'Memnite'); }, chk: (g, os, s0, x) => [x.c.counters === 1 && x.d.counters === 1, x.c.counters + ',' + x.d.counters] },
  'Geier Reach Sanitarium': { pre: (g, os) => { g.hand.push(inst(g, 'Lightning Bolt')); os.forEach(o => o.hand.push(inst(o, 'Lightning Bolt'))); }, chk: (g, os, s0) => [g.hand.length === s0.hand && g.graveyard.length === s0.gy + 1 && os.every(o => o.graveyard.length >= 1), 'hand ' + g.hand.length + ' gy ' + g.graveyard.length + ' opp gy ' + os.map(o => o.graveyard.length)] },
  'Ghost Quarter': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Command Beacon'); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && !g.battlefield.includes(x.land), nm(os[os.length - 1])] },
  'Great Hall of the Biblioplex': { anim: [2, 4, []] },
  'Grove of the Guardian': Object.assign(tokSpec(/Elemental/, 1, { extra: (g, t) => G.powerOf(g, t[0]) === 8 }), { pre: (g, os, x) => { x.a = put(g, 'Llanowar Elves'); x.b = put(g, 'Memnite'); } }),
  'Hall of Echoes': { pre: (g, os, x) => { x.c = put(g, 'Shivan Dragon'); }, chk: (g, os, s0, x) => [x.land.card.name === 'Shivan Dragon' && isC(g, x.land), x.land.card.name] },
  "Hall of Heliod's Generosity": { pre: g => { g.graveyard.push(inst(g, 'Rhystic Study')); }, chk: g => [g.library[0].card.name === 'Rhystic Study', g.library[0].card.name] },
  'Hanweir Battlements': { re: /haste/, pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); x.c.sick = true; x.c.enteredTurn = g.turn; }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'haste'), 'haste ' + G.hasKw(g, x.c, 'haste')] },
  'Haven of the Spirit Dragon': { pre: g => { g.graveyard.push(inst(g, 'Shivan Dragon')); }, chk: (g, os, s0, x) => [g.hand.some(i => i.card.name === 'Shivan Dragon') && !g.battlefield.includes(x.land), g.hand.map(i => i.card.name).join()] },
  'High Market': { pre: (g, os, x) => { x.c = put(g, 'Memnite'); }, chk: (g, os, s0, x) => [g.life === s0.life + 1 && !g.battlefield.includes(x.c), 'life ' + g.life] },
  'Hissing Quagmire': { anim: [2, 2, ['deathtouch']] },
  'Inkmoth Nexus': { anim: [1, 1, ['flying', 'infect']] },
  "Inventors' Fair": { pre: g => { put(g, 'Sol Ring'); put(g, 'Mind Stone'); put(g, 'Ornithopter'); libHas(g, ['Wurmcoil Engine']); }, chk: (g, os, s0, x) => [g.hand.some(i => i.card.a.isArtifact) && !g.battlefield.includes(x.land), g.hand.map(i => i.card.name).join()] },
  "Karn's Bastion": { pre: (g, os, x) => { x.c = put(g, 'Memnite'); x.c.counters = 1; }, chk: (g, os, s0, x) => [x.c.counters === 2, 'counters ' + x.c.counters] },
  'Kessig Wolf Run': { pre: (g, os, x) => { x.c = put(g, 'Memnite'); }, chk: (g, os, s0, x) => [G.powerOf(g, x.c) >= 1 && G.hasKw(g, x.c, 'trample'), G.powerOf(g, x.c) + ' trample ' + G.hasKw(g, x.c, 'trample')] },
  'Kor Haven': { combat: 'korHaven' },
  'Lumbering Falls': { anim: [3, 3, ['hexproof']] },
  'Marsh Flats': fetch(['Plains', 'Swamp'], { life: 1, tapped: false }),
  'Maze of Ith': { combat: 'maze' },
  'Memorial to Glory': tokSpec(/Soldier/, 2),
  'Minamo, School at Water\'s Edge': { pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); x.c.tapped = true; }, chk: (g, os, s0, x) => [!x.c.tapped, 'tapped ' + x.c.tapped] },
  'Minas Tirith': drawSpec({ pre: g => { g.atkMax = 2; g.attackedThisTurn = true; } }),
  "Mishra's Factory": { anim: [2, 2, []] },
  'Mistrise Village': { chk: (g, os, s0, x) => [g.mvNext === G.turnSeq(g), 'mvNext ' + g.mvNext] },
  'Misty Rainforest': fetch(['Forest', 'Island'], { life: 1, tapped: false }),
  'Mosswort Bridge': { trig: true, pre: (g, os, x) => { g.library.unshift(inst(g, 'Sol Ring'), inst(g, 'Memnite'), inst(g, 'Lightning Bolt'), inst(g, 'Ornithopter')); }, post: (g, os, x) => { const w = put(g, 'Wurmcoil Engine'); w.eotP = 4; if (!x.land.hidden) x.land.hidden = inst(g, 'Sol Ring'); x.hid = x.land.hidden; }, chk: (g, os, s0, x) => [!!x.hid && !x.land.hidden && (g.battlefield.some(p => p.card.name === x.hid.card.name && p !== x.land) || g.graveyard.some(i => i === x.hid)), x.hid ? x.hid.card.name : 'nothing hidden'] },
  'Mutavault': { anim: [2, 2, []] },
  'Myriad Landscape': fetch(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'], { two: true, tapped: true }),
  'Nykthos, Shrine to Nyx': { mana: true },
  'Okina, Temple to the Grandfathers': { pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); }, chk: (g, os, s0, x) => [G.powerOf(g, x.c) === 3 && G.toughnessOf(g, x.c) === 2, G.powerOf(g, x.c) + '/' + G.toughnessOf(g, x.c)] },
  'Oran-Rief, the Vastwood': { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); x.c.enteredTurn = g.turn; x.d = put(g, 'Memnite'); x.d.enteredTurn = g.turn; }, chk: (g, os, s0, x) => [x.c.counters === 1 && !(x.d.counters > 0), x.c.counters + ',' + x.d.counters] },
  'Otawara, Soaring City': { hand: true, opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Serra Angel'); }, chk: (g, os, s0, x) => { const o = os[os.length - 1]; return [!o.battlefield.includes(x.t) && o.hand.some(i => i.card.name === 'Serra Angel'), nm(o)]; } },
  'Paradox Gardens': { pre: g => { g.library.unshift(inst(g, 'Memnite')); }, chk: (g, os, s0, x) => [x.land.tapped && g.library.length + g.graveyard.length === s0.lib + s0.gy, 'lib ' + g.library.length + ' gy ' + g.graveyard.length] },
  'Plaza of Heroes': { pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'hexproof') && G.hasKw(g, x.c, 'indestructible') && !g.battlefield.includes(x.land) && g.exile.some(i => i.card.name === 'Plaza of Heroes'), 'kw ' + G.hasKw(g, x.c, 'hexproof') + G.hasKw(g, x.c, 'indestructible')] },
  'Polluted Delta': fetch(['Island', 'Swamp'], { life: 1, tapped: false }),
  'Prismatic Vista': fetch([], { life: 1, tapped: false }),
  'Quandrix Campus': { pre: g => { g.library.unshift(inst(g, 'Memnite')); }, chk: (g, os, s0, x) => [x.land.tapped && g.library.length === s0.lib, 'lib ' + g.library.length] },
  'Raging Ravine': { anim: [3, 3, []] },
  'Restless Cottage': { anim: [4, 4, []] },
  'Rishadan Port': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Forest'); }, chk: (g, os, s0, x) => [os.some(o => o.battlefield.some(p => p.asLand && p.tapped)), os.map(nm).join(' / ')] },
  "Rogue's Passage": { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'unblockable') || !!x.c.unblockable || /can't be blocked/.test(x.ev.map(e => e.text || '').join()), x.ev.map(e => e.text || e.type).join('|').slice(0, 160)] },
  'Ruins of Oran-Rief': { pre: (g, os, x) => { x.c = put(g, 'Memnite'); x.c.enteredTurn = g.turn; }, chk: (g, os, s0, x) => [x.c.counters === 1, 'counters ' + x.c.counters] },
  'Sapseep Forest': { pre: g => { put(g, 'Llanowar Elves'); put(g, 'Llanowar Elves'); }, chk: (g, os, s0) => [g.life === s0.life + 1, 'life ' + g.life] },
  'Scalding Tarn': fetch(['Island', 'Mountain'], { life: 1, tapped: false }),
  'Scavenger Grounds': { opp: true, pre: (g, os) => { put(g, 'Desert'); g.graveyard.push(inst(g, 'Memnite')); os.forEach(o => o.graveyard.push(inst(o, 'Shivan Dragon'))); }, chk: (g, os) => [!g.graveyard.some(i => i.card.name === 'Memnite') && os.every(o => !o.graveyard.some(i => i.card.name === 'Shivan Dragon')), os.map(o => o.graveyard.length).join()] },
  'Shifting Woodland': { pre: g => { for (const n of ['Shivan Dragon', 'Sol Ring', 'Lightning Bolt', 'Forest', 'Rhystic Study']) g.graveyard.push(inst(g, n)); }, chk: (g, os, s0, x) => [x.land.card.name !== 'Shifting Woodland' && !!x.land.wood, x.land.card.name] },
  'Shinka, the Bloodsoaked Keep': { pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'first strike'), 'fs ' + G.hasKw(g, x.c, 'first strike')] },
  'Silent Clearing': drawSpec({ sac: true }),
  'Sokenzan, Crucible of Defiance': Object.assign(tokSpec(/Spirit/, 2, { extra: (g, t) => t.every(p => G.hasKw(g, p, 'haste') || !p.sick || p.eotOnlyHaste) }), { hand: true }),
  'Spawning Bed': tokSpec(/Scion/, 3),
  'Blast Zone': { trig: true, re: /Sacrifice/, pre: (g, os, x) => { x.e = put(g, 'Llanowar Elves'); x.m = put(g, 'Memnite'); }, chk: (g, os, s0, x) => [!g.battlefield.includes(x.land) && !g.battlefield.includes(x.e) && g.battlefield.includes(x.m) && g.graveyard.some(i => i.card.name === 'Blast Zone'), nm(g)] },          // TEACH-FGR: {3},{T}, sacrifice: it enters with one charge counter: the mana value 1 Elves die, the mana value 0 Memnite stays
  'Lair of the Hydra': { re: /Hydra/, chk: (g, os, s0, x) => [!!x.land.animated && x.land.asLand && isC(g, x.land) && G.powerOf(g, x.land) >= 1 && G.powerOf(g, x.land) === G.toughnessOf(g, x.land), G.powerOf(g, x.land) + '/' + G.toughnessOf(g, x.land)] },          // TEACH-FGR: {X}{G}: an X/X Hydra creature until end of turn, still a land
  'Yavimaya Hollow': { pre: (g, os, x) => { x.c = put(g, 'Serra Angel'); }, re: /Regenerate/, chk: (g, os, s0, x) => [!!x.c.regenShield && x.land.tapped, 'shield ' + x.c.regenShield + ' tapped ' + x.land.tapped] },          // TEACH-FGR
  'Strip Mine': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Forest'); }, chk: (g, os, s0, x) => [os.reduce((t, o) => t + o.battlefield.filter(p => p.asLand).length, 0) === s0.oppLands - 1 && !g.battlefield.includes(x.land), os.map(nm).join(' / ')] },
  'Sunbaked Canyon': drawSpec({ sac: true }),
  'Takenuma, Abandoned Mire': { hand: true, pre: g => { g.library.unshift(inst(g, 'Lightning Bolt'), inst(g, 'Serra Angel'), inst(g, 'Brainstorm')); }, chk: g => [g.hand.some(i => i.card.name === 'Serra Angel'), 'hand ' + g.hand.map(i => i.card.name)] },
  'Talon Gates of Madara': { hand: true, chk: g => [g.battlefield.some(p => p.card.name === 'Talon Gates of Madara'), nm(g)] },
  'Tectonic Edge': { opp: true, pre: (g, os, x) => { const o = os[os.length - 1]; x.t = put(o, 'Command Beacon'); for (let i = 0; i < 4; i++) put(o, 'Forest'); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && !g.battlefield.includes(x.land), nm(os[os.length - 1])] },
  'Terrain Generator': { pre: g => { g.hand.push(inst(g, 'Forest')); }, chk: (g, os, s0) => [g.battlefield.filter(p => p.card.name === 'Forest').length === s0.forests + 1 && g.battlefield.filter(p => p.card.name === 'Forest').some(p => p.tapped && !s0.iids.has(p.iid)), nm(g)] },
  'Terramorphic Expanse': fetch([], { tapped: true }),
  'Thawing Glaciers': fetch([], { tapped: true, keep: true }),
  'The Mycosynth Gardens': { pre: (g, os, x) => { x.c = put(g, 'Mind Stone'); }, chk: (g, os, s0, x) => [x.land.card.name === 'Mind Stone', x.land.card.name] },
  "Thespian's Stage": { pre: (g, os, x) => { x.c = put(g, 'Command Beacon'); }, chk: (g, os, s0, x) => [x.land.card.name !== "Thespian's Stage", x.land.card.name] },
  'Three Tree City': { mana: true, trig: true },
  'Tomb of the Spirit Dragon': { pre: g => { put(g, 'Memnite'); put(g, 'Wurmcoil Engine'); }, chk: (g, os, s0) => [g.life === s0.life + 2, 'life ' + g.life] },
  'Treasure Vault': tokSpec(/Treasure/, 7),
  'Treetop Village': { anim: [3, 3, ['trample']] },
  "Ugin's Labyrinth": { pre: (g, os, x) => { x.c = inst(g, 'Wurmcoil Engine'); x.land.imprinted = x.c; }, chk: (g, os, s0, x) => [g.hand.includes(x.c) && !x.land.imprinted, g.hand.map(i => i.card.name).join()] },
  'Urza\'s Cave': fetch([], { tapped: true, anyLand: true }),
  'Vault of the Archangel': { pre: (g, os, x) => { x.c = put(g, 'Memnite'); }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'deathtouch') && G.hasKw(g, x.c, 'lifelink'), 'dt ' + G.hasKw(g, x.c, 'deathtouch') + ' ll ' + G.hasKw(g, x.c, 'lifelink')] },
  'Verdant Catacombs': fetch(['Swamp', 'Forest'], { life: 1, tapped: false }),
  'Voldaren Estate': tokSpec(/Blood/, 1),
  'War Room': drawSpec({ pre: g => { cmdr(g); }, life: 4 }),
  'Wasteland': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Command Beacon'); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && !g.battlefield.includes(x.land), nm(os[os.length - 1])] },
  'The Shire': { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); }, chk: (g, os, s0, x) => { const f = g.battlefield.filter(p => p.token && /^Food$/i.test(p.card.name)); return [f.length === 1 && x.c.tapped && x.land.tapped, 'food ' + f.length + ' creature tapped ' + x.c.tapped]; } },          // DECK-IMPORT-5: {1}{G}, {T}, tap an untapped creature you control: a Food
  'Waterlogged Grove': drawSpec({ sac: true }),
  'Windswept Heath': fetch(['Forest', 'Plains'], { life: 1, tapped: false }),
  'Wooded Foothills': fetch(['Mountain', 'Forest'], { life: 1, tapped: false }),
  // PRE-DECKS (2026-12-06): the lands of the ten official precons added as built-in decks
  'Desolate Lighthouse': { pre: g => { g.hand.push(inst(g, 'Brainstorm')); g.library.unshift(inst(g, 'Memnite')); }, chk: (g, os, s0, x) => [g.hand.length === s0.hand && g.graveyard.length === s0.gy + 1 && x.land.tapped, 'hand ' + s0.hand + '->' + g.hand.length + ' gy ' + s0.gy + '->' + g.graveyard.length] },
  'Foundry of the Consuls': tokSpec(/Thopter/, 2, { extra: (g, t) => t.every(p => G.hasKw(g, p, 'flying') && G.powerOf(g, p) === 1 && G.toughnessOf(g, p) === 1) && !g.battlefield.some(p => p.card.name === 'Foundry of the Consuls') }),
  'Gargoyle Castle': tokSpec(/Gargoyle/, 1, { extra: (g, t) => G.hasKw(g, t[0], 'flying') && G.powerOf(g, t[0]) === 3 && G.toughnessOf(g, t[0]) === 4 && !g.battlefield.some(p => p.card.name === 'Gargoyle Castle') }),
  'Kher Keep': tokSpec(/Kobold/, 1, { extra: (g, t) => G.powerOf(g, t[0]) === 0 && G.toughnessOf(g, t[0]) === 1 && g.battlefield.some(p => p.card.name === 'Kher Keep' && p.tapped) }),
  'Krosan Verge': fetch(['Forest', 'Plains'], { two: true, tapped: true }),
  'Mage-Ring Network': { re: /storage counter/, chk: (g, os, s0, x) => [x.land.tapped && (x.land.other && x.land.other.storage) === 1, 'storage ' + JSON.stringify(x.land.other)] },
  'Mirrorpool': { re: /copy of target creature/, pre: (g, os, x) => { put(g, 'Sol Ring'); x.c = put(g, 'Serra Angel'); }, chk: (g, os, s0, x) => { const t = g.battlefield.filter(p => p.token && p.card.name === 'Serra Angel'); return [t.length === 1 && !g.battlefield.includes(x.land) && g.battlefield.includes(x.c), nm(g)]; } },
  'Naya Panorama': fetch(['Mountain', 'Forest', 'Plains'], { tapped: true }),
  'Prismari Campus': { pre: g => { g.library.unshift(inst(g, 'Memnite')); }, chk: (g, os, s0, x) => [x.land.tapped && g.library.length === s0.lib && x.ev.some(e => /Scry/.test(e.text || '')), x.ev.map(e => e.text || e.type).join('|').slice(0, 200)] },
  'Sea Gate Wreckage': drawSpec({ pre: g => { put(g, 'Sol Ring'); } }),
  'Throne of the High City': { chk: (g, os, s0, x) => [!!g.monarch && os.every(o => !o.monarch) && !g.battlefield.includes(x.land), 'monarch ' + g.monarch] },
  'Tyrite Sanctum': { re: /becomes a God/, pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); }, chk: (g, os, s0, x) => [(x.c.addTypes || []).includes('God') && (x.c.counters || 0) === 1 && G.powerOf(g, x.c) === 3, JSON.stringify(x.c.addTypes) + ' ' + x.c.counters] },
  'Wandering Fumarole': { anim: [1, 4, []] },
  'Windbrisk Heights': { trig: true, pre: (g, os, x) => { g.library.unshift(inst(g, 'Sol Ring'), inst(g, 'Memnite'), inst(g, 'Lightning Bolt'), inst(g, 'Ornithopter')); }, post: (g, os, x) => { for (let i = 0; i < 3; i++) put(g, 'Memnite').attackedTurn = g.turn; if (!x.land.hidden) x.land.hidden = inst(g, 'Sol Ring'); x.hid = x.land.hidden; }, chk: (g, os, s0, x) => [!!x.hid && !x.land.hidden && x.land.tapped && (g.battlefield.some(p => p.iid === x.hid.iid) || g.graveyard.includes(x.hid)), (x.hid ? x.hid.card.name : 'nothing hidden') + ' ' + nm(g)] },          // (the Mosswort Bridge pattern: three creatures attacked this turn)
  // lines that read 'neutral' (the engine does not model the effect; it does nothing and is not offered): checked to stay neutral and out of the menu
  // PRE-W2 (2026-12-06): the lands of the fifteen wave-2 precons
  'Abundant Countryside': tokSpec(/Shapeshifter/, 1, { extra: (g, t) => G.powerOf(g, t[0]) === 1 && G.toughnessOf(g, t[0]) === 1 && G.hasKw(g, t[0], 'changeling') }),
  'Demolition Field': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Command Beacon'); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && !g.battlefield.includes(x.land) && g.graveyard.some(i => i.card.name === 'Demolition Field'), nm(os[os.length - 1])] },
  'Drownyard Temple': { gy: true, chk: (g, os, s0, x) => { const t = g.battlefield.find(p => p.card.name === 'Drownyard Temple'); return [!!t && !!t.tapped && !g.graveyard.includes(x.land), nm(g) + ' gy ' + g.graveyard.length]; } },
  'Encroaching Wastes': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Command Beacon'); }, chk: (g, os, s0, x) => [!os[os.length - 1].battlefield.includes(x.t) && !g.battlefield.includes(x.land), nm(os[os.length - 1])] },
  'Flamekin Village': { re: /haste/, pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); x.c.sick = true; x.c.enteredTurn = g.turn; }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'haste') && x.land.tapped, 'haste ' + G.hasKw(g, x.c, 'haste')] },
  'Grim Backwoods': { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); x.d = put(g, 'Memnite'); }, chk: (g, os, s0, x) => [g.hand.length === s0.hand + 1 && g.battlefield.filter(p => p === x.c || p === x.d).length === 1 && g.graveyard.length === s0.gy + 1 && x.land.tapped, 'hand ' + s0.hand + '->' + g.hand.length + ' ' + nm(g)] },
  'Heap Gate': { re: /Treasure/, pre: (g, os, x) => { x.g2 = put(g, 'Talon Gates of Madara'); }, chk: (g, os, s0, x) => { const tr = g.battlefield.filter(p => p.token && /Treasure/.test(p.card.name) && !s0.iids.has(p.iid)); return [tr.length === 1 && x.land.tapped && x.g2.tapped, nm(g)]; } },
  'Homeward Path': { neutral: 'each player gains control of all creatures they own: not modelled' },
  'Lorehold Campus': { pre: g => { g.library.unshift(inst(g, 'Memnite')); }, chk: (g, os, s0, x) => [x.land.tapped && g.library.length === s0.lib && x.ev.some(e => /Scry/.test(e.text || '')), x.ev.map(e => e.text || e.type).join('|').slice(0, 200)] },
  "Maze's End": { pre: (g, os, x) => { libHas(g, ['Heap Gate']); x.n = g.library.length; }, chk: (g, os, s0, x) => { const gate = g.battlefield.find(p => p.card.name === 'Heap Gate' && !s0.iids.has(p.iid)); return [!g.battlefield.includes(x.land) && g.hand.some(i => i.card.name === "Maze's End") && !!gate && g.library.length === s0.lib - 1, nm(g) + ' hand ' + g.hand.map(i => i.card.name)]; } },
  'Memorial to Folly': { pre: g => { g.graveyard.push(inst(g, 'Thalia, Guardian of Thraben'), inst(g, 'Lightning Bolt')); }, chk: (g, os, s0, x) => [g.hand.length === s0.hand + 1 && g.hand.some(i => i.card.name === 'Thalia, Guardian of Thraben') && !g.battlefield.includes(x.land), 'hand ' + g.hand.map(i => i.card.name)] },
  'Memorial to War': { opp: true, pre: (g, os, x) => { x.t = put(os[os.length - 1], 'Forest'); }, chk: (g, os, s0, x) => [os.reduce((t, o) => t + o.battlefield.filter(p => p.asLand).length, 0) === s0.oppLands - 1 && !g.battlefield.includes(x.land), os.map(nm).join(' / ')] },
  'Mikokoro, Center of the Sea': { pre: (g, os, x) => { x.oh = os.map(o => o.hand.length); }, chk: (g, os, s0, x) => [g.hand.length === s0.hand + 1 && os.every((o, k) => o.hand.length === x.oh[k] + 1) && x.land.tapped, 'hand ' + g.hand.length + ' opps ' + os.map(o => o.hand.length)] },
  'Nephalia Drownyard': { neutral: 'target player mills three cards: not modelled' },
  'Perilous Landscape': fetch(['Island', 'Mountain', 'Plains'], { tapped: true }),
  "Phyrexia's Core": { pre: (g, os, x) => { x.a = put(g, 'Sol Ring'); x.b = put(g, 'Mind Stone'); }, chk: (g, os, s0, x) => [g.life === s0.life + 1 && g.battlefield.filter(p => p === x.a || p === x.b).length === 1 && x.land.tapped, 'life ' + g.life + ' ' + nm(g)] },
  'Port of Karfell': { pre: (g, os, x) => { g.graveyard.push(inst(g, 'Thalia, Guardian of Thraben')); g.library.unshift(inst(g, 'Sol Ring'), inst(g, 'Lightning Bolt'), inst(g, 'Brainstorm'), inst(g, 'Mind Stone')); }, chk: (g, os, s0, x) => { const t = g.battlefield.find(p => p.card.name === 'Thalia, Guardian of Thraben'); return [!!t && t.tapped && !g.battlefield.includes(x.land) && g.library.length === s0.lib - 4 && g.graveyard.length === s0.gy + 4 - 1 + 1, nm(g) + ' lib ' + g.library.length + ' gy ' + g.graveyard.length]; } },
  'Silverquill Campus': { pre: g => { g.library.unshift(inst(g, 'Memnite')); }, chk: (g, os, s0, x) => [x.land.tapped && g.library.length === s0.lib && x.ev.some(e => /Scry/.test(e.text || '')), x.ev.map(e => e.text || e.type).join('|').slice(0, 200)] },
  "Slayers' Stronghold": { pre: (g, os, x) => { x.c = put(g, 'Llanowar Elves'); x.c.sick = true; x.c.enteredTurn = g.turn; }, chk: (g, os, s0, x) => [G.powerOf(g, x.c) === 3 && G.toughnessOf(g, x.c) === 1 && G.hasKw(g, x.c, 'vigilance') && G.hasKw(g, x.c, 'haste') && x.land.tapped, G.powerOf(g, x.c) + '/' + G.toughnessOf(g, x.c)] },
  'Sunhome, Fortress of the Legion': { pre: (g, os, x) => { x.c = put(g, 'Thalia, Guardian of Thraben'); }, chk: (g, os, s0, x) => [G.hasKw(g, x.c, 'double strike') && x.land.tapped, 'ds ' + G.hasKw(g, x.c, 'double strike')] },
  'Swarmyard': { neutral: 'regenerate target Insect, Rat, Spider or Squirrel: not modelled' },
  'The World Tree': { pre: (g, os, x) => { x.gods = ['Purphoros, God of the Forge', 'Heliod, God of the Sun'].map(n => { const c = G.buildDeck([find(n)], []).unique[0]; const i = { iid: g.nextIid++, card: c }; g.library.splice(3, 0, i); return i; }); }, chk: (g, os, s0, x) => [!g.battlefield.includes(x.land) && x.gods.every(i => g.battlefield.some(p => p.iid === i.iid)) && !x.gods.some(i => g.library.includes(i)), nm(g)] },
  'Vitu-Ghazi, the City-Tree': tokSpec(/Saproling/, 1, { extra: (g, t) => G.powerOf(g, t[0]) === 1 && G.toughnessOf(g, t[0]) === 1 }),
  'Arcane Lighthouse': { neutral: 'opponents\' creatures lose hexproof and shroud: not modelled' },
  "Witch's Clinic": { neutral: 'a commander gains lifelink: not modelled' },
};
// the fetch specs that are not plain type fetches
S["Urza's Cave"].chk = (g, os, s0, x) => { const nl = g.battlefield.filter(p => p.asLand && !s0.iids.has(p.iid)); return [nl.length === 1 && nl[0].tapped && !g.battlefield.includes(x.land), nm(g)]; };
S['Thawing Glaciers'].chk = (g, os, s0, x) => { const nl = g.battlefield.filter(p => p.asLand && !s0.iids.has(p.iid)); return [nl.length === 1 && nl[0].tapped && /\bBasic\b/.test(nl[0].card.type_line) && x.land.tapped, nm(g)]; };
S['Myriad Landscape'].pre = (g, os, x) => { for (const n of ['Forest', 'Forest', 'Island', 'Island']) g.library.splice(3, 0, inst(g, n)); x.land.heldFetch = true; };          // two of a type, so two can share one
S['Myriad Landscape'].chk = (g, os, s0, x) => { const nl = g.battlefield.filter(p => p.asLand && !s0.iids.has(p.iid)); return [nl.length === 2 && nl.every(p => p.tapped) && nl[0].card.name === nl[1].card.name && !g.battlefield.includes(x.land), nm(g)]; };
const TYPES = { 'Wandering Fumarole': /Elemental/, 'Celestial Colonnade': /Elemental/, 'Creeping Tar Pit': /Elemental/, 'Hissing Quagmire': /Elemental/, 'Inkmoth Nexus': /^Artifact .*Phyrexian Blinkmoth/, 'Lumbering Falls': /Elemental/, 'Mutavault': /Shapeshifter/, "Mishra's Factory": /^Artifact .*Assembly-Worker/, 'Restless Cottage': /Horror/, 'Treetop Village': /Ape/, 'Great Hall of the Biblioplex': /Wizard/, 'Raging Ravine': /Elemental/ };
S['Creeping Tar Pit'].anim[2] = ['unblockable'];
for (const k of Object.keys(S)) if (S[k].anim) { const [P, T, kws] = S[k].anim; S[k].chk = (g, os, s0, x) => [isC(g, x.land) && G.powerOf(g, x.land) === P && G.toughnessOf(g, x.land) === T && kws.every(w => G.hasKw(g, x.land, w)) && x.land.asLand && TYPES[k].test(x.land.card.type_line) && (k !== 'Mutavault' || x.land.card.a.kw.has('changeling')), G.powerOf(g, x.land) + '/' + G.toughnessOf(g, x.land) + ' ' + kws.map(w => w + ':' + G.hasKw(g, x.land, w)) + ' ' + x.land.card.type_line]; }

check('every land with a non-mana ability in the built-in decks has a spec', LANDS.every(n => S[n]), LANDS.filter(n => !S[n]).join(', '));

// ---- one scene: mode is practice | auto (Duel auto) | seat (Duel seated) | pod (4 players, seat 0 a person) ----
const scene = (mode, seed) => {
  if (mode === 'practice' || mode === 'practiceAuto') { const g = G.newGame(deck, O, seed); clear(g); return { g, os: [] }; }
  if (mode === 'pod') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = x === P.games[0]; }); return { g: P.games[0], os: P.games.slice(1) }; }
  const a = G.newGame(deck, O, seed), b = G.newGame(deck, O, seed + 1); G.linkMatch(a, b); [a, b].forEach(clear); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); a.activeTurn = true; b.activeTurn = false; return { g: a, os: [b] };
};
const snap = (g, os) => ({ hand: g.hand.length, life: g.life, lib: g.library.length, gy: g.graveyard.length, iids: new Set(g.battlefield.map(p => p.iid)), lands: g.battlefield.filter(p => p.asLand).length, forests: g.battlefield.filter(p => p.card.name === 'Forest').length, oppLands: os.reduce((t, o) => t + o.battlefield.filter(p => p.asLand).length, 0) });
const seatAsk = (g, qs) => { g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return undefined; }; };
const label = (n, mode) => `${n} [${mode}]`;
const matrix = {};          // name -> mode -> ok / n/a / fail
const mark = (n, m, v) => { (matrix[n] = matrix[n] || {})[m] = v; };

function runOne(n, mode, seed) {
  const sp = S[n]; const { g, os } = scene(mode, seed); const x = {}; const qs = [];
  mana(g); for (const o of os) mana(o);
  if (sp.hand) { x.land = inst(g, n); g.hand.push(x.land); } else if (sp.gy) { x.land = inst(g, n); g.graveyard.push(x.land); } else { x.land = put(g, n, { trig: sp.trig }); }
  if (!(sp.opp && !os.length)) { if (sp.pre) sp.pre(g, os, x); if (sp.post) sp.post(g, os, x); }
  const seated = mode === 'seat' || mode === 'practice' || mode === 'pod';
  const menu = G.abilityMenu(g, x.land), idx = sp.re ? menu.findIndex(m => sp.re.test(m.label)) : menu.findIndex(m => m.ok) >= 0 ? menu.findIndex(m => m.ok) : 0;
  if ((mode === 'practice' || mode === 'practiceAuto') && sp.opp) {          // no opponent: the ability has nothing to target; it must not crash, and must say why when it is listed
    const okNa = !menu.length || menu.every(m => !m.ok && m.why) || menu.every(m => m.ok);          // (a channel with no opponent is simply not offered)
    check(label(n, mode) + ': no opponent, not offered or greyed with a reason', okNa, JSON.stringify(menu)); mark(n, mode, okNa ? 'n/a' : 'FAIL'); return;
  }
  const it = menu[idx];
  if (!check(label(n, mode) + ': listed in the menu and usable', !!it && it.ok, JSON.stringify(menu))) { mark(n, mode, 'FAIL'); return; }
  const s0 = snap(g, os);
  if (seated) seatAsk(g, qs);
  try { x.ev = G.useAbility(g, x.land, idx) || []; } catch (e) { check(label(n, mode) + ' threw', false, e.stack.split('\n').slice(0, 3).join(' | ')); mark(n, mode, 'FAIL'); g.ask = null; return; } finally { g.ask = null; }
  for (const q of qs) { if (!q.q) { if (process.env.DBGQ) console.log('NULLQ', n, mode, JSON.stringify(q.d, (k, v) => k === 'card' || k === 'g' ? undefined : v).slice(0, 300)); continue; } const okQ = (q.q.options || []).length > 0 || q.d.optional || q.q.none; if (!okQ) check(label(n, mode) + ': a question with no legal option', false, q.d.kind + ' ' + q.d.what); }
  const [ok, det] = sp.chk(g, os, s0, x);
  if (process.env.ONLY) console.log('DBG', n, mode, 'menu:', menu.map(m => m.label + (m.ok ? '' : ' [' + m.why + ']')).join(' | '), '\n  ev:', x.ev.map(e => e.text || e.type).join(' | ').slice(0, 600), '\n  log:', (g.log || []).slice(-6).map(l => l.text || l).join(' | ').slice(0, 600));
  check(label(n, mode) + ': the state matches the Oracle text', ok, det); mark(n, mode, ok ? 'ok' : 'FAIL');
  return { g, os, x, qs };
}

const MODES = ['practice', 'practiceAuto', 'auto', 'seat', 'pod'];
for (const n of LANDS) { if (process.env.ONLY && !process.env.ONLY.split('|').includes(n)) continue; const sp = S[n]; if (!sp || sp.combat || sp.mana || sp.neutral) continue; for (const m of MODES) { try { runOne(n, m, 3 + MODES.indexOf(m)); } catch (e) { check(label(n, m) + ' (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); mark(n, m, 'FAIL'); } } }

// ---- until end of turn: a creature land is a land again (its printed card back), Hall of Echoes is itself again, Thawing Glaciers returns to its owner's hand
for (const n of ["Mishra's Factory", 'Mutavault', 'Inkmoth Nexus', 'Creeping Tar Pit', 'Hall of Echoes', 'Thawing Glaciers']) {
  const { g, os } = scene('auto', 51); mana(g); mana(os[0]); const x = { land: put(g, n) }; if (S[n].pre) S[n].pre(g, os, x);
  const m = G.abilityMenu(g, x.land), i = m.findIndex(e => e.ok); G.useAbility(g, x.land, i); G.endTurn(g);
  const ok = n === 'Thawing Glaciers' ? g.hand.some(c => c.card.name === n) && !g.battlefield.includes(x.land) : !G.isCreaturePerm(x.land) && x.land.card.name === n && !/Creature/.test(x.land.card.type_line) && g.battlefield.includes(x.land);
  check(`${n}: at cleanup it ${n === 'Thawing Glaciers' ? 'returns to its owner\'s hand' : 'is only a land again, its own card'}`, ok, x.land.card.name + ' / ' + x.land.card.type_line + ' creature ' + G.isCreaturePerm(x.land));
}
// a seated person can use a land ability in response to an opponent's spell (instant speed), and a sorcery-speed one is not offered there
{ const { g, os } = scene('seat', 61); mana(g); mana(os[0]); const port = put(g, 'Rishadan Port'), bs = put(g, 'Ba Sing Se'); g.activeTurn = false; os[0].activeTurn = true;
  g.ask = () => undefined; let r; try { r = G.responseAbilities(g); } finally { g.ask = null; } const names = (r || []).map(o => o.card.name);
  check('Response menu: Rishadan Port is offered in response; Ba Sing Se (sorcery speed) is not', !!r && names.includes('Rishadan Port') && !names.includes('Ba Sing Se'), r ? names.join() : 'responseAbilities not exported'); }

// ---- Pod: a land that targets what an opponent controls is offered every opponent's permanents, not only the nearest one
for (const n of ['Strip Mine', 'Wasteland', 'Ghost Quarter', 'Rishadan Port', 'Otawara, Soaring City', 'Demolition Field', 'Encroaching Wastes', 'Memorial to War']) {
  const { g, os } = scene('pod', 31); mana(g); os.forEach(mana); os.forEach(o => { put(o, 'Command Beacon'); put(o, 'Serra Angel'); });
  const land = S[n].hand ? (() => { const i = inst(g, n); g.hand.push(i); return i; })() : put(g, n);
  const m = G.abilityMenu(g, land), idx = m.findIndex(e => e.ok); let opts = null;
  let owners = new Set(); g.ask = (gg, d) => { if (d.kind === 'target' && !opts) { opts = (d.options || []).filter(o => o && o.card); owners = new Set(opts.map(o => os.findIndex(x => x.battlefield.includes(o))).filter(k => k >= 0)); } return undefined; };          // (who controls each option, as it is asked)
  try { G.useAbility(g, land, idx); } finally { g.ask = null; }
  check(`${n} [pod]: the target question lists the permanents of all three opponents`, owners.size === 3, opts ? opts.length + ' options from ' + [...owners] : 'no question');
}

// ---- Remote: two devices; the question goes to seat 0 only and both devices end identical
for (const n of LANDS) {
  const sp = S[n]; if (!sp || sp.combat || sp.mana || sp.neutral) continue;
  const dev = () => { const P = G.newPod([deck, deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]); P.games.forEach(clear); const g = P.games[0], o = P.games[1]; mana(g); mana(o); const x = {};
    if (sp.hand) { x.land = inst(g, n); g.hand.push(x.land); } else if (sp.gy) { x.land = inst(g, n); g.graveyard.push(x.land); } else x.land = put(g, n, { trig: sp.trig }); if (sp.pre) sp.pre(g, [o], x); if (sp.post) sp.post(g, [o], x); return { P, x }; };
  try {
    const A = dev(), B = dev(); const m = G.abilityMenu(A.P.games[0], A.x.land), idx = sp.re ? m.findIndex(e => sp.re.test(e.label)) : m.findIndex(e => e.ok);
    if (idx < 0) { check(label(n, 'remote') + ': usable', false, JSON.stringify(m)); mark(n, 'remote', 'FAIL'); continue; }
    const iid = A.x.land.iid, run = gs => { const g = gs[0]; const p = g.battlefield.find(q => q.iid === iid) || g.hand.find(q => q.iid === iid) || g.graveyard.find(q => q.iid === iid); return G.useAbility(g, p, idx); };
    const sent = [], asked = [];
    D.resolveSync(A.P.games, 0, run, q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
    D.resolveSync(B.P.games, 0, run, () => sent.shift());
    const same = D.dump(A.P.games) === D.dump(B.P.games), seat0 = asked.every(a => /^0:/.test(a));
    check(label(n, 'remote') + ': questions to seat 0 only, both devices identical', same && seat0, asked.join(' '));
    mark(n, 'remote', !(same && seat0) ? 'FAIL' : asked.length ? 'ok' : 'ok (no question)');
  } catch (e) { check(label(n, 'remote') + ' (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); mark(n, 'remote', 'FAIL'); }
}

// ---- combat lands: Maze of Ith, Kor Haven (on the battlefield), Eiganjo (channel from hand): the defender is asked when creatures attack;
// listed in the menu (greyed, with when they are used) so a person sees them
for (const [n, kind] of [['Maze of Ith', 'maze'], ['Kor Haven', 'korHaven'], ['Eiganjo, Seat of the Empire', 'channel']]) {
  for (const mode of ['seat', 'auto', 'pod']) {
    const { g, os } = scene(mode, 41); const atk = os[0]; mana(g); mana(atk);
    const land = kind === 'channel' ? (() => { const i = inst(g, n); g.hand.push(i); return i; })() : put(g, n);
    const m = G.abilityMenu(g, land); check(`${n} [${mode}]: listed in the menu with when it is used`, m.length === 1 && !m[0].ok && /attack/.test(m[0].why), JSON.stringify(m));
    const big = put(atk, 'Shivan Dragon'); atk.activeTurn = true; g.activeTurn = false; atk.combatDone = false; atk.turn = 7;
    let asked = null; if (mode !== 'auto') g.ask = (gg, d) => { if (d.kind === 'target' && (d.what === kind)) { asked = d; return d.options.includes(big) ? big : d.def; } return undefined; };
    const life0 = g.life; let ev = []; try { atk.forceAttackers = [big.iid]; if (atk.match && atk.match.players) G.podFocus(atk, g); ev = G.combat(atk) || []; } catch (e) { check(`${n} [${mode}]: combat threw`, false, String(e.stack).split('\n').slice(0, 2).join(' | ')); } finally { g.ask = null; atk.forceAttackers = null; }
    const dealt = life0 - g.life;
    const ok = mode === 'auto' ? true : !!asked && (kind === 'channel' ? (big.dmg || 0) >= 4 || !atk.battlefield.includes(big) : dealt === 0);
    check(`${n} [${mode}]: ${mode === 'auto' ? 'the autopilot may use it (no crash)' : 'the defender is asked and the answer is applied'}`, ok, `asked ${!!asked} life ${life0}->${g.life} dmg ${big.dmg} ` + ev.filter(e => e.text).map(e => e.text).join('|').slice(0, 200));
    mark(n, mode === 'seat' ? 'seat' : mode, ok ? 'ok' : 'FAIL');
  }
  mark(n, 'practice', 'n/a (combat, needs an attacker)'); mark(n, 'practiceAuto', 'n/a'); mark(n, 'remote', 'n/a (asked in combat: decisions.test covers the combat questions)');
}

// ---- mana lands: Nykthos (devotion), Three Tree City (creatures of the chosen type): the mana pays a cost a person pays
{ const g = G.newGame(deck, O, 5); clear(g); put(g, 'Nykthos, Shrine to Nyx'); for (let i = 0; i < 2; i++) put(g, 'Forest'); for (let i = 0; i < 3; i++) put(g, 'Llanowar Elves');
  const u = G.manaUnits(g).length; check('Nykthos: {2},{T} adds green equal to devotion (3): five units from three lands with three Elves', G.canPay({ generic: 4, pips: [['G']], x: 0 }, G.manaUnits(g)), u + ' units');
  ['practice', 'practiceAuto', 'auto', 'seat', 'pod', 'remote'].forEach(m => mark('Nykthos, Shrine to Nyx', m, 'ok (mana ability, paid automatically)')); }
{ const g = G.newGame(deck, O, 5); clear(g); const t = put(g, 'Three Tree City', { trig: true }); t.card = Object.assign({}, t.card, { chosenType: 'Elf' }); for (let i = 0; i < 2; i++) put(g, 'Forest'); for (let i = 0; i < 4; i++) put(g, 'Llanowar Elves'); put(g, 'Memnite');
  const own = G.manaUnits(g).filter(u => u.src && u.src.card.name !== 'Llanowar Elves'), ok = G.canPay({ generic: 3, pips: [['G']], x: 0 }, own) && !G.canPay({ generic: 4, pips: [['G']], x: 0 }, own);
  check('Three Tree City (Elf chosen, four Elves and a Memnite): {2},{T} adds four mana of one color, so two lands and the City pay exactly {3}{G}', ok, own.map(u => u.src.card.name).join());
  ['practice', 'practiceAuto', 'auto', 'seat', 'pod', 'remote'].forEach(m => mark('Three Tree City', m, ok ? 'ok (mana ability, paid automatically)' : 'FAIL')); }

// ---- a seated person chooses when to crack a fetch land (default: the autopilot's choice)
{ const g = G.newGame(deck, O, 7); clear(g); mana(g); libHas(g, ['Mountain', 'Plains']); const f = inst(g, 'Arid Mesa'); g.hand.push(f); let q = null;
  g.ask = (gg, d) => { if (d.kind === 'may' && /search for a land now/.test(d.title || '')) { q = d; return 'no'; } return undefined; };
  try { G.playLandCard(g, f); } finally { g.ask = null; }
  const held = g.battlefield.find(p => p.card.name === 'Arid Mesa');
  check('Fetch land, seated: asked "search now?"; "Keep it" leaves it on the battlefield, held', !!q && !!held && held.heldFetch, q ? q.def : 'no question');
  const m = G.abilityMenu(g, held), i = m.findIndex(e => e.ok); const s = g.battlefield.length; G.useAbility(g, held, i);
  check('...and its menu cracks it later: Mountain or Plains, 1 life', !g.battlefield.includes(held) && g.battlefield.some(p => /Mountain|Plains/.test(p.card.name) && !p.tapped) && g.life === 39, nm(g) + ' life ' + g.life);
  const h = G.newGame(deck, O, 7); clear(h); mana(h); libHas(h, ['Mountain']); const f2 = inst(h, 'Arid Mesa'); h.hand.push(f2); h.ask = () => undefined; try { G.playLandCard(h, f2); } finally { h.ask = null; }
  check('Fetch land, seated, the default: cracked at once (the autopilot\'s game)', !h.battlefield.some(p => p.card.name === 'Arid Mesa') && h.life === 39, nm(h)); }

// ---- War Room: life equal to the number of colors in the commanders' color identity (Atraxa: 4); none with no commander
{ const g = G.newGame(G.buildDeck([find('Forest'), find('War Room'), find('Sol Ring')].map(c => Object.assign(c, { qty: c.name === 'Forest' ? 30 : 1 })), []), O, 3); clear(g); for (let i = 0; i < 3; i++) put(g, 'Forest'); const w = G.enter(g, { iid: g.nextIid++, card: g.library.find(i => i.card.name === 'War Room').card }, {}); w.tapped = false;
  const m = G.abilityMenu(g, w); check('War Room with no commander: pay 0 life', m[0] && /Pay 0 life/.test(m[0].label) && m[0].ok, JSON.stringify(m)); }
{ const { g } = scene('practice', 3); for (let i = 0; i < 3; i++) put(g, 'Forest'); const w = put(g, 'War Room'); g.life = 3; const m = G.abilityMenu(g, w);
  check('War Room: not offered with less life than the cost (3 life, Atraxa: 4)', m[0] && !m[0].ok && /4 life/.test(m[0].why), JSON.stringify(m)); }

// ---- Goldfish / Duel / Pod: whole autopilot games with every land in the deck run to the end
{ let err = 0, msg = ''; for (let s = 1; s <= 60; s++) { try { if (!G.simulate(deck, Object.assign({}, O, { turns: 10 }), s)) throw new Error('no result'); } catch (e) { err++; msg = msg || String(e.stack).split('\n').slice(0, 3).join(' | '); } }
  check('Goldfish: 60 simulated games with every land in the deck finish', err === 0, err + ' ' + msg);
  let e2 = 0; for (let s = 1; s <= 6; s++) { try { G.playMatch(deck, deck, Object.assign({}, O, { turns: 12 }), s, s % 2 === 0); } catch (e) { e2++; msg = msg || String(e.stack).split('\n').slice(0, 3).join(' | '); } }
  check('Duel auto: 6 autopilot matches finish', e2 === 0, e2 + ' ' + msg);
  let e3 = 0; for (let s = 1; s <= 2; s++) { try { G.playPod([deck, deck, deck, deck], [O, O, O, O].map(o => Object.assign({}, o, { turns: 8 })), s, ['A', 'B', 'C', 'D'], s % 4); } catch (e) { e3++; msg = msg || String(e.stack).split('\n').slice(0, 3).join(' | '); } }
  check('Pod auto: 2 autopilot pod games finish', e3 === 0, e3 + ' ' + msg);
  for (const n of LANDS) mark(n, 'goldfish', err ? 'FAIL' : 'ok'); }

// ---- PR #341 review (Codex): each finding reproduced here first
const ent = (g, p, re) => { const m = G.abilityMenu(g, p); const i = m.findIndex(e => re.test(e.label)); return { i, e: m[i], m }; };
{ const { g } = scene('practice', 81); mana(g); const v = put(g, 'Treasure Vault'); v.tapped = true; const { e } = ent(g, v, /Treasure/);
  check('#341-1 Treasure Vault, tapped: asking for its menu leaves it tapped, and the sacrifice is not usable', v.tapped === true && e && !e.ok, 'tapped ' + v.tapped + ' ' + JSON.stringify(e)); }
{ const { g } = scene('practice', 82); mana(g); const dd = put(g, 'Dark Depths'), st = put(g, "Thespian's Stage"); const { i } = ent(g, st, /copy of target land/); G.useAbility(g, st, i);
  check("#341-2 Thespian's Stage copies Dark Depths: no ice counters (it did not enter), so Marit Lage is created; the original Dark Depths stays", g.battlefield.some(p => p.token && /Marit Lage/.test(p.card.name)) && g.battlefield.includes(dd) && !g.battlefield.includes(st), nm(g)); }
{ const { g } = scene('practice', 83); mana(g); const mf = put(g, "Mishra's Factory"); mf.enteredTurn = g.turn; mf.sick = true; G.useAbility(g, mf, ent(g, mf, /Becomes/).i);
  const { e } = ent(g, mf, /Assembly-Worker/); check("#341-3 Mishra's Factory animated the turn it entered: its {T} pump is not usable (summoning sickness)", G.isCreaturePerm(mf) && e && !e.ok && /summoning/.test(e.why), JSON.stringify(e));
  const cc = G.copiableCard(mf); check("#341-4 an animated Mishra's Factory's copiable values are the land's (no Creature, not an artifact)", !/Creature|Artifact/.test(cc.type_line) && !cc.a.isArtifact, cc.type_line + ' art ' + cc.a.isArtifact); }
{ const { g, os } = scene('seat', 84); mana(g); mana(os[0]); const mv = put(g, 'Mutavault'); g.activeTurn = false; os[0].activeTurn = true; G.useAbility(g, mv, ent(g, mv, /Becomes/).i);
  const was = G.isCreaturePerm(mv); G.endTurn(os[0]);
  check("#341-5 Mutavault animated on the opponent's turn is only a land after that turn's cleanup", was && !G.isCreaturePerm(mv) && !/Creature/.test(mv.card.type_line) && mv.card.name === 'Mutavault', 'was ' + was + ' now ' + mv.card.type_line); }
{ const { g } = scene('practice', 85); mana(g); const pz = put(g, 'Plaza of Heroes'), at = put(g, "Atraxa, Praetors' Voice"); G.grantKw(g, at, ['shroud']); const { e } = ent(g, pz, /legendary creature/);
  check('#341-6 Plaza of Heroes: a shrouded legendary creature is not a legal target (nothing else: not usable)', e && !e.ok, JSON.stringify(e));
  const th = put(g, 'Thalia, Guardian of Thraben'); const r = ent(g, pz, /legendary creature/); let opts = null; g.ask = (gg, d) => { if (d.what === 'landPump') opts = d.options.map(q => q.card.name); return undefined; };
  try { G.useAbility(g, pz, r.i); } finally { g.ask = null; }
  check('#341-6 ...with Thalia too: only Thalia is offered and gets hexproof', (!opts || (opts.length === 1 && opts[0] === 'Thalia, Guardian of Thraben')) && G.hasKw(g, th, 'hexproof') && !G.hasKw(g, at, 'indestructible'), JSON.stringify(opts)); }
{ const { g, os } = scene('pod', 86); const fl = by('Flumph').a; const fx = fl.enrage || (fl.triggers.find(t => /each draw/.test(t.text || '')) || {}).fx;
  const h0 = [g].concat(os).map(x => x.hand.length); G.applyEffects(g, fx, null, [], null); const d = [g].concat(os).map((x, k) => x.hand.length - h0[k]);
  check('#341-7 Flumph in a pod: you and one opponent draw, not every seat', d[0] === 1 && d.slice(1).filter(v => v === 1).length === 1 && d.slice(1).filter(v => v === 0).length === 2, d.join());
  const h1 = [g].concat(os).map(x => x.hand.length); G.applyEffects(g, G.parseEffects('Each player draws a card.').fx, null, [], null);
  check('#341-7 ...a table-wide "each player draws a card" still draws for every seat', [g].concat(os).every((x, k) => x.hand.length === h1[k] + 1), [g].concat(os).map((x, k) => x.hand.length - h1[k]).join()); }

// ---- PRE-W2 (2026-12-06): the rules of the wave-2 lands that one scene does not show
{ const { g } = scene('seat', 71); mana(g); const hg = put(g, 'Heap Gate'), m = G.abilityMenu(g, hg).find(e => /Treasure/.test(e.label));          // {T} and "tap an untapped Gate": two different permanents
  check('Heap Gate alone: the Treasure ability is not usable (it cannot tap itself for both costs)', !!m && !m.ok, JSON.stringify(m));
  const g2 = put(g, 'Talon Gates of Madara'); g2.tapped = true; const m2 = G.abilityMenu(g, hg).find(e => /Treasure/.test(e.label));
  check('Heap Gate with only a tapped second Gate: not usable', !!m2 && !m2.ok, JSON.stringify(m2)); }
for (const mode of ['practice', 'auto', 'seat', 'pod']) {          // Maze's End: ten Gates with different names win the game; the library's Gate with a new name is fetched first
  const { g } = scene(mode, 73); mana(g); const me = put(g, "Maze's End");
  const nine = ['Heap Gate', 'Talon Gates of Madara']; for (const n of nine) libHas(g, [n]); if (mode === 'seat' || mode === 'pod') g.ask = () => undefined;
  const i = G.abilityMenu(g, me).findIndex(e => e.ok); G.useAbility(g, me, i); g.ask = null;
  const gates = g.battlefield.filter(p => /Gate/.test(p.card.type_line || '')).map(p => p.card.name);
  check(`Maze's End [${mode}]: fetches a Gate (two Gates in the library), is back in hand, no early win`, gates.length === 1 && g.hand.some(x => x.card.name === "Maze's End") && !g.won && !g.over, gates.join() + ' won ' + g.won); }
for (const mode of ['practice', 'seat']) {          // Perilous Landscape: cycling from the hand ({U}{R}{W}: discard it, draw a card)
  const { g } = scene(mode, 75); mana(g); const pl = inst(g, 'Perilous Landscape'); g.hand.push(pl); if (mode === 'seat') g.ask = () => undefined;
  const m = G.abilityMenu(g, pl), i = m.findIndex(e => /Cycling/.test(e.label) && e.ok), h0 = g.hand.length; if (i >= 0) G.useAbility(g, pl, i); g.ask = null;
  check(`Perilous Landscape [${mode}]: cycling from the hand discards it and draws a card`, i >= 0 && g.graveyard.includes(pl) && g.hand.length === h0, JSON.stringify(m)); }
// ---- neutral lines (PRE-DECKS): the ability reads 'neutral' (understood, no game effect modelled), is not in the menu, and does not crash a game (Goldfish above)
for (const n of LANDS) { const sp = S[n]; if (!sp || !sp.neutral) continue; const c = by(n), lines = (c.a.coverage || []).filter(v => !/^\{T\}: Add/.test(v.text));
  const { g } = scene('practice', 91); mana(g); const p = put(g, n), m = G.abilityMenu(g, p);
  const ok = lines.length > 0 && lines.every(v => v.status === 'neutral') && !m.some(e => e.ok);
  check(`${n}: its non-mana line reads neutral (${sp.neutral}) and is not offered`, ok, JSON.stringify(lines.map(v => v.status)) + ' ' + JSON.stringify(m));
  ['practice', 'practiceAuto', 'auto', 'seat', 'pod', 'remote'].forEach(md => mark(n, md, ok ? 'n/a (neutral line)' : 'FAIL')); }

// ---- the matrix (one row per land)
if (process.env.MATRIX) { const cols = ['practice', 'goldfish', 'auto', 'seat', 'pod', 'remote']; console.log('| Land | ' + cols.join(' | ') + ' |'); for (const n of LANDS) { const r = matrix[n] || {}; console.log('| ' + n + ' | ' + cols.map(c => (c === 'practice' && r.practice === 'ok' && r.practiceAuto !== 'ok' ? 'FAIL' : r[c] || 'not tested')).join(' | ') + ' |'); } }
console.log('\n' + LANDS.length + ' lands; ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
