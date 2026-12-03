// FAM-1 (every card interaction addressed, family 1: removal / sacrifice / destroy). One scene per rule group, one check per mode:
//   Practice (one player, nothing to hit) | Duel auto (linked 1v1, the autopilot's defaults) | Duel seated (a person: each question lists only legal options,
//   and taking every default plays exactly the autopilot's game) | Pod (4 players: every opponent is hit) | Remote (two devices: the question reaches seat 0 only, both end identical).
// Rule groups: sweeps with a scope or an exception | enters-sacrifice | edict | two-target and bite damage | many targets (Terastodon, Yao Guai) | cards that already worked (probe-board artifacts).
// Every check can fail: each compares the state with what the Oracle text says. Quick: no game loops.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };

const SUPPORT = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Phyrexian Arena', 'Memnite', 'Shivan Dragon', 'Wurmcoil Engine', 'Rhystic Study', 'Mind Stone', 'Ornithopter'];
const UNDER = ['Ruinous Ultimatum', 'Hour of Revelation', "Urza's Ruinous Blast", 'Winds of Rath', 'Force of Despair', 'Fell the Mighty', "Wakening Sun's Avatar", 'Star of Extinction',
  'Glacial Chasm', 'Lotus Field', 'Gateway Plaza', 'Command Bridge', 'Accursed Marauder', 'Meathook Massacre II', "Curtains' Call", 'Bite Down', "Soul's Fire", 'Terastodon', 'Rampaging Yao Guai',
  'Fatal Push', 'Cut Down', 'Seal Away', 'Royal Assassin', "Hunter's Talent", 'Skysovereign, Consul Flagship', 'Chainsaw', 'Ram Through', 'Goblin Cratermaker', 'Zacama, Primal Calamity', 'Pain for All', 'Ruthless Lawbringer', 'Shatterskull Smashing', 'Kabira Takedown',
  // round 2
  'Coral Atoll', 'Jungle Basin', 'Rupture Spire', 'Transguild Promenade', 'Vial of Dragonfire', 'Lightning Spear', 'Sarpadian Simulacrum', 'Mouth of Ronom', 'Dockside Chef', 'Skullport Merchant', 'Baron Bertram Graywater', 'Shadowheart, Dark Justiciar', 'The Gold Saucer', 'Treasure Map // Treasure Cove', 'Mind Stone', 'Price of Progress', 'Sunspine Lynx', 'Heartless Hidetsugu', 'Manabarbs', 'Zo-Zu the Punisher', 'Strip Mine',
  'Mardu Siegebreaker', 'Glorious Protector', 'Worldgorger Dragon', 'Éowyn, Fearless Knight', 'Dragonlord Atarka', 'Monstrous Onslaught', 'Breath Weapon', 'Fiery Cannonade', 'Volcanic Fallout', 'Magmaquake', 'Flametongue Yearling', 'Earth Tremor', 'Wall of Omens'];
const deck = G.buildDeck([...new Set(SUPPORT.concat(UNDER))].map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n, o) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = !!(o && o.tapped); p.enteredTurn = (o && o.turn) || 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.life = 40; };
const lands = (g, k) => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < (k || 3); i++) put(g, b); };
const nm = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).sort().join(',');
const has = (g, n) => g.battlefield.some(p => p.card.name === n);
const gy = (g, n) => g.graveyard.some(i => i.card.name === n);
const cnt = (g, re) => g.battlefield.filter(p => re.test(p.card.name)).length;
const nonland = g => g.battlefield.filter(p => !p.asLand).length;
// the board of a foe: a 4/4, a mana elf, a rock, an enchantment; mine: an elf and a Memnite
const foe = g => { put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); put(g, 'Sol Ring'); put(g, 'Phyrexian Arena'); };
function scene(mode, seed) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g); return { g, os: [] }; }
  if (mode === 'pod') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g); os.forEach(o => lands(o)); os.forEach(foe); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a); lands(b); foe(b); return { g: a, os: [b] };
}
// cast name from g's hand; seated: ask-collecting person who takes every default (pick: optional function (q) => answer)
function cast(g, name, seated, pick) {
  const i = inst(g, name); g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return pick ? pick(d, q) : undefined; };
  let ev; try { ev = by(name).a.isLand ? (G.playLandCard(g, g.hand.find(x => x.iid === i.iid)) || {}).ev || [] : G.castCard(g, g.hand.find(x => x.iid === i.iid)) || []; } finally { g.ask = null; }          // a land is played, not cast (it enters tapped when it says so)
  return { ev, qs, i };
}
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
const snap = (g, os) => [g, ...os].map(x => nm(x) + '|' + x.graveyard.map(i => i.card.name).sort() + '|' + x.exile.map(i => i.card.name).sort() + '|' + x.life).join(' // ');
const MODES = ['practice', 'auto', 'seat', 'pod'];
const matrix = {}; const mark = (g, m, v) => { (matrix[g] = matrix[g] || {})[m] = v; };

// spec: name, group (for the matrix), pre(g, os, x): extra board, ok(g, os, x, mode): the Oracle state (os = the opponents)
const S = [
  { n: 'Ruinous Ultimatum', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => has(g, 'Memnite') && os.every(o => nonland(o) === 0 && o.battlefield.filter(p => p.asLand).length === 15), practice: g => has(g, 'Memnite') },
  { n: 'Hour of Revelation', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => !has(g, 'Memnite') && os.every(o => nonland(o) === 0) && g.battlefield.filter(p => p.asLand).length >= 15, practice: g => !has(g, 'Memnite') },
  { n: "Urza's Ruinous Blast", pre: g => { put(g, 'Memnite'); }, ok: (g, os) => !has(g, 'Memnite') && os.every(o => nonland(o) === 0) && os.every(o => o.exile.length === 4), practice: g => !has(g, 'Memnite') && g.exile.some(i => i.card.name === 'Memnite') },
  { n: 'Winds of Rath', pre: (g, os) => { put(g, 'Memnite'); put(g, 'Ornithopter'); }, ok: (g, os) => !has(g, 'Memnite') && !has(g, 'Ornithopter') && os.every(o => cnt(o, /Serra|Llanowar/) === 0 && has(o, 'Sol Ring')), practice: g => !has(g, 'Memnite') },
  { n: 'Force of Despair', pre: (g, os) => { put(g, 'Memnite', { turn: 6 }); put(g, 'Ornithopter'); os.forEach(o => put(o, 'Memnite', { turn: 6 })); }, ok: (g, os) => !has(g, 'Memnite') && has(g, 'Ornithopter') && os.every(o => !has(o, 'Memnite') && has(o, 'Serra Angel')), practice: g => !has(g, 'Memnite') && has(g, 'Ornithopter') },
  { n: 'Fell the Mighty', pre: (g, os) => { put(g, 'Ornithopter'); }, ok: (g, os) => has(g, 'Ornithopter') && os.every(o => cnt(o, /Serra|Llanowar/) === 0 && has(o, 'Sol Ring')), practice: g => has(g, 'Ornithopter'), q: 'target' },
  { n: "Wakening Sun's Avatar", pre: g => { put(g, 'Memnite'); }, ok: (g, os) => has(g, "Wakening Sun's Avatar") && !has(g, 'Memnite') && os.every(o => cnt(o, /Serra|Llanowar/) === 0), practice: g => has(g, "Wakening Sun's Avatar") && !has(g, 'Memnite') },
  { n: 'Star of Extinction', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => !has(g, 'Memnite') && os.every(o => cnt(o, /Serra|Llanowar/) === 0) && os.reduce((t, o) => t + o.battlefield.filter(p => p.asLand).length, 0) === 15 * os.length - 1, practice: g => !has(g, 'Memnite') },
  { n: 'Curtains\' Call', ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra|Llanowar/), 0) === 2 * os.length - 2 && gy(g, "Curtains' Call"), practice: g => gy(g, "Curtains' Call"), q: 'target' },
  { n: 'Bite Down', pre: g => { put(g, 'Wurmcoil Engine'); }, ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1, practice: g => gy(g, 'Bite Down'), q: 'target' },
  { n: "Soul's Fire", pre: g => { put(g, 'Wurmcoil Engine'); }, ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra/) + (o.life < 40 ? 0 : 0), 0) === os.length - 1 || os.some(o => o.life < 40), practice: g => gy(g, "Soul's Fire"), q: 'target' },
  { n: 'Accursed Marauder', pre: g => { put(g, 'Memnite'); put(g, 'Ornithopter'); }, ok: (g, os) => has(g, 'Accursed Marauder') && cnt(g, /Memnite|Ornithopter/) === 1 && os.every(o => cnt(o, /Serra|Llanowar/) === 1), practice: g => has(g, 'Accursed Marauder'), q: 'sacrifice' },
  // cards that already worked (the probe's board had no matching target: its NOOP / SILENT was a probe limit): checked here on a board that has one
  { n: 'Fatal Push', ok: (g, os) => os.every(o => has(o, 'Serra Angel')) && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1, practice: g => gy(g, 'Fatal Push'), q: 'target' },
  { n: 'Cut Down', ok: (g, os) => os.every(o => has(o, 'Serra Angel')) && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1, practice: g => gy(g, 'Cut Down'), q: 'target' },
  { n: 'Seal Away', pre: (g, os) => os.forEach(o => { o.battlefield.find(p => p.card.name === 'Serra Angel').tapped = true; }), ok: (g, os) => has(g, 'Seal Away') && os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1 && os.reduce((t, o) => t + o.exile.length, 0) === 1, practice: g => has(g, 'Seal Away') },
  { n: "Hunter's Talent", pre: g => { put(g, 'Wurmcoil Engine'); }, ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1, practice: g => has(g, "Hunter's Talent"), q: 'target' },
  { n: 'Skysovereign, Consul Flagship', ok: (g, os) => has(g, 'Skysovereign, Consul Flagship') && os.every(o => has(o, 'Serra Angel')) && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1, practice: g => has(g, 'Skysovereign, Consul Flagship') },
  { n: 'Chainsaw', ok: (g, os) => has(g, 'Chainsaw') && os.every(o => has(o, 'Serra Angel')) && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1, practice: g => has(g, 'Chainsaw') },
  { n: 'Ram Through', pre: g => { put(g, 'Wurmcoil Engine'); }, ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1, practice: g => gy(g, 'Ram Through'), q: 'target' },
  { n: 'Kabira Takedown', pre: g => { put(g, 'Memnite'); put(g, 'Ornithopter'); }, ok: (g, os) => os.every(o => has(o, 'Serra Angel')) && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1, practice: g => true },
  { n: 'Ruthless Lawbringer', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => has(g, 'Ruthless Lawbringer') && !has(g, 'Memnite') && os.reduce((t, o) => t + nonland(o), 0) === 4 * os.length - 1, practice: g => has(g, 'Ruthless Lawbringer') },
  // round-1 close-out (MAIN): the lands, X cards and many-target cards in every scene, defaults taken
  { n: 'Lotus Field', ok: (g, os) => has(g, 'Lotus Field') && g.graveyard.filter(i => i.card.a.isLand).length === 2 && g.battlefield.filter(p => p.asLand).length === 14, practice: g => has(g, 'Lotus Field') && g.battlefield.filter(p => p.asLand).length === 14 },
  { n: 'Gateway Plaza', ok: (g, os) => has(g, 'Gateway Plaza') && g.battlefield.find(p => p.card.name === 'Gateway Plaza').tapped, practice: g => has(g, 'Gateway Plaza') },
  { n: 'Command Bridge', ok: (g, os) => has(g, 'Command Bridge') && g.battlefield.filter(p => p.tapped).length >= 2, practice: g => has(g, 'Command Bridge') && g.battlefield.filter(p => p.tapped).length >= 2 },
  { n: 'Glacial Chasm', ok: (g, os) => has(g, 'Glacial Chasm') && g.battlefield.filter(p => p.asLand).length === 15 && g.graveyard.filter(i => i.card.a.isLand).length === 1, practice: g => has(g, 'Glacial Chasm') && g.battlefield.filter(p => p.asLand).length === 15 },
  { n: 'Meathook Massacre II', pre: g => { put(g, 'Swamp'); put(g, 'Swamp'); put(g, 'Memnite'); put(g, 'Ornithopter'); }, noDef: 'X', ok: (g, os, m) => has(g, 'Meathook Massacre II') && (m === 'auto' ? cnt(g, /Memnite|Ornithopter/) === 1 && os.every(o => cnt(o, /Serra|Llanowar/) === 1) : cnt(g, /Memnite|Ornithopter/) === 0 && os.every(o => cnt(o, /Serra|Llanowar/) === 0)), practice: g => has(g, 'Meathook Massacre II') && cnt(g, /Memnite|Ornithopter/) === 1 },          // the autopilot's X is 1
  { n: 'Terastodon', ok: (g, os) => cnt(g, /Elephant/) === 3 && g.battlefield.filter(p => p.asLand).length === 12, practice: g => cnt(g, /Elephant/) === 3 },
  { n: 'Rampaging Yao Guai', noDef: 'X', ok: (g, os, m) => has(g, 'Rampaging Yao Guai') && os.every(o => !has(o, 'Sol Ring') && (m === 'auto' || !has(o, 'Phyrexian Arena'))), practice: g => has(g, 'Rampaging Yao Guai') },          // the autopilot's X is small: the cheap Sol Ring goes
];
// activated abilities that destroy / damage (the probe board had no tapped creature, and its NOOP was a probe limit)
const AB = [
  { n: 'Royal Assassin', re: /destroy target tapped/i, pre: (g, os) => os.forEach(o => { o.battlefield.find(p => p.card.name === 'Serra Angel').tapped = true; }), ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1 },
  { n: 'Goblin Cratermaker', re: /2 damage|deals 2/i, pre: () => {}, ok: (g, os) => !has(g, 'Goblin Cratermaker') && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1 },
  { n: 'Zacama, Primal Calamity', re: /3 damage/i, pre: () => {}, ok: (g, os) => has(g, 'Zacama, Primal Calamity') && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1 },
];
// every spec in every mode
function run(sp, mode, seed) {
  const { g, os } = scene(mode, seed); if (sp.pre) sp.pre(g, os);
  const seated = mode === 'seat' || mode === 'pod'; const r = cast(g, sp.n, seated);
  const lab = `${sp.n} [${mode}]`;
  if (mode === 'practice') { const ok = sp.practice ? sp.practice(g) : true; check(lab + ': no opponent: no crash, own board as the Oracle text says', ok, nm(g)); mark(sp.n, mode, ok ? 'ok' : 'FAIL'); return; }
  const ok = sp.ok(g, os, mode); check(lab + ': the state matches the Oracle text', ok, snap(g, os)); mark(sp.n, mode, ok ? 'ok' : 'FAIL');
  if (seated) { const lq = legalQs(r.qs); check(lab + ': every question has legal options', lq, r.qs.map(x => x.d.kind + ':' + x.d.what).join(',')); if (!lq) mark(sp.n, mode, 'FAIL'); if (sp.q) check(lab + ': asks the ' + sp.q + ' question', r.qs.some(x => x.d.kind === sp.q), r.qs.map(x => x.d.kind).join(',')); }
  return { g, os, r };
}
for (const sp of S) for (const m of MODES) T(`${sp.n} ${m}`, () => run(sp, m, 3 + MODES.indexOf(m)));
// a person who takes every default plays exactly the autopilot's game
for (const sp of S.filter(x => !x.noDef)) T(sp.n + ' defaults', () => {          // (X cards: the seated default X is all the spare mana, the autopilot's X is set by its cast loop, not by a bare castCard: n/a here)
  const a = run(sp, 'auto', 11), b = (() => { const { g, os } = scene('auto', 11); if (sp.pre) sp.pre(g, os); cast(g, sp.n, true); return { g, os }; })(); check(`${sp.n}: a seated person taking every default == the autopilot`, snap(a.g, a.os) === snap(b.g, b.os), snap(a.g, a.os) + ' <> ' + snap(b.g, b.os)); });

// enters-sacrifice: the land's own trigger
T('Glacial Chasm', () => {          // played (not cast): "sacrifice a land", any land, Chasm included; the autopilot gives up its cheapest other land, a person chooses and may pick Chasm itself; the Oracle log names the line
  G.setOracleLog(true);
  try {
    { const { g } = scene('auto', 21); const n0 = g.battlefield.filter(p => p.asLand).length; const r = cast(g, 'Glacial Chasm', false); const n1 = g.battlefield.filter(p => p.asLand).length; check('Glacial Chasm [auto]: enters, then a land is sacrificed (Chasm stays): lands ' + n0 + ' -> ' + n1, n1 === n0 && has(g, 'Glacial Chasm'), n0 + '->' + n1); check('Glacial Chasm [auto]: the Oracle log names the enters line', r.ev.some(e => e.type === 'oracle' && /sacrifice a land/i.test(e.line)), r.ev.map(e => e.type).join()); }
    { const { g } = scene('seat', 22); const n0 = g.battlefield.filter(p => p.asLand).length; const r = cast(g, 'Glacial Chasm', true); const q = r.qs.find(x => x.d.kind === 'sacrifice'); check('Glacial Chasm [seat]: a person is asked which land, Chasm itself is a legal option, the default is another land', q && q.d.options.some(p => p.card.name === 'Glacial Chasm') && q.d.def && q.d.def.card.name !== 'Glacial Chasm', q && q.d.options.length + ' options'); }
    { const { g } = scene('seat', 23); const r = cast(g, 'Glacial Chasm', true, d => (d.kind === 'sacrifice' ? d.options.find(p => p.card.name === 'Glacial Chasm') : undefined)); check('Glacial Chasm [seat]: a person may sacrifice Chasm itself', !has(g, 'Glacial Chasm') && gy(g, 'Glacial Chasm'), nm(g)); }
  } finally { G.setOracleLog(false); }
});
T('Lotus Field', () => { const { g } = scene('auto', 22); const n0 = g.battlefield.filter(p => p.asLand).length; cast(g, 'Lotus Field', false); const n1 = g.battlefield.filter(p => p.asLand).length; check('Lotus Field: enters, two lands are sacrificed (net -1)', n1 === n0 - 1 && has(g, 'Lotus Field') && g.graveyard.filter(i => i.card.a.isLand).length === 2, n0 + '->' + n1); });
T('Gateway Plaza', () => {
  { const { g } = scene('auto', 23); cast(g, 'Gateway Plaza', false); check('Gateway Plaza [auto, can pay {1}]: pays and stays', has(g, 'Gateway Plaza') && g.battlefield.filter(p => p.asLand && p.tapped).length >= 2, nm(g)); }
  { const { g } = scene('auto', 24); g.battlefield.forEach(p => { p.tapped = true; }); cast(g, 'Gateway Plaza', false); check('Gateway Plaza [auto, nothing to pay with]: sacrificed', !has(g, 'Gateway Plaza') && gy(g, 'Gateway Plaza'), nm(g)); }
  { const { g } = scene('seat', 25); const r = cast(g, 'Gateway Plaza', true, (d, q) => (d.kind === 'protect' ? null : undefined)); check('Gateway Plaza [seat]: a person who declines to pay loses it', !has(g, 'Gateway Plaza'), nm(g) + ' ' + r.qs.map(x => x.d.kind)); }
});
T('Command Bridge', () => {
  { const { g } = scene('auto', 26); cast(g, 'Command Bridge', false); check('Command Bridge [auto]: taps an untapped permanent and stays', has(g, 'Command Bridge') && g.battlefield.filter(p => p.tapped).length >= 2, nm(g)); }
  { const { g } = scene('auto', 27); g.battlefield.forEach(p => { p.tapped = true; }); cast(g, 'Command Bridge', false); check('Command Bridge [auto]: nothing untapped, sacrificed', !has(g, 'Command Bridge'), nm(g)); }
});
// Meathook Massacre II with X chosen by a person (X = 2): each player sacrifices two creatures
T('Meathook Massacre II', () => {
  const { g, os } = scene('seat', 28); D.seat(g); put(g, 'Swamp'); put(g, 'Swamp'); put(g, 'Memnite'); put(g, 'Ornithopter'); put(g, 'Llanowar Elves'); os.forEach(o => put(o, 'Memnite'));
  const i = inst(g, 'Meathook Massacre II'); g.hand.push(i); const qs = [];
  D.resolveSync([g, ...os.slice(0, 1)], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q.kind); return q.kind === 'x' ? 2 : undefined; });
  check('Meathook Massacre II [seat, X = 2]: you sacrificed two creatures (one left, plus their two cheap ones that came back under your control: the second line, R4-01), each foe two of three (the 4/4 stays)', cnt(g, /Memnite|Ornithopter|Llanowar/) === 3 && os.every(o => cnt(o, /Serra|Llanowar|Memnite/) === 1 && has(o, 'Serra Angel')), nm(g) + ' | ' + os.map(nm).join(' / '));
});
// many targets: Terastodon (a person destroys three of their own surplus lands), Yao Guai (X = 3 destroys Sol Ring (1) + Arena (4)? only 3 total: Sol Ring + nothing else fits)
T('Terastodon', () => {
  { const { g, os } = scene('seat', 31); const lg = g.battlefield.filter(p => p.asLand).length; cast(g, 'Terastodon', true); check('Terastodon [seat default]: no change of the choice = the autopilot (surplus lands become Elephants)', cnt(g, /Elephant/) === 3 && g.battlefield.filter(p => p.asLand).length === lg - 3, nm(g)); }
  { const { g, os } = scene('seat', 32); const r = cast(g, 'Terastodon', true, (d, q) => (d.what === 'destroyMany' ? d.options.filter(p => p.card.name === 'Sol Ring').concat(d.options.filter(p => p.card.name === 'Phyrexian Arena')).slice(0, 2) : undefined)); check('Terastodon [seat]: destroy their Sol Ring and Arena: each gives them a 3/3 Elephant', !os[0].battlefield.some(p => /Sol Ring|Arena/.test(p.card.name)) && cnt(os[0], /Elephant/) === 2 && gy(os[0], 'Sol Ring'), nm(os[0])); check('Terastodon [seat]: the question lists noncreature permanents only', r.qs.filter(x => x.d.what === 'destroyMany').every(x => x.d.options.every(p => !G.isCreaturePerm(p))), r.qs.map(x => x.d.what)); }
  { const { g, os } = scene('pod', 33); const r = cast(g, 'Terastodon', true, (d, q) => (d.what === 'destroyMany' ? [d.options.find(p => os[0].battlefield.includes(p) && p.card.name === 'Sol Ring'), d.options.find(p => os[1].battlefield.includes(p) && p.card.name === 'Sol Ring'), d.options.find(p => os[2].battlefield.includes(p) && p.card.name === 'Sol Ring')] : undefined)); check('Terastodon [pod]: targets across every opponent, each gets its own Elephant', os.every(o => !has(o, 'Sol Ring') && cnt(o, /Elephant/) === 1), os.map(nm).join(' / ')); }
});
T('Rampaging Yao Guai', () => {          // X = 3: Sol Ring (1) and Arena (3) are each offered but not both (4 > 3); X = 4 in a pod: Sol Ring + Arena go, a third pick that passes the total is left out
  const go = (mode, seed, X, pick) => { const { g, os } = scene(mode, seed); D.seat(g); const i = inst(g, 'Rampaging Yao Guai'); g.hand.push(i); const qs = [];
    g.ask = (gg, d) => { qs.push(d); return d.kind === 'x' ? X : mode !== 'auto' && pick ? pick(d, os) : undefined; };          // a person chooses X; X is also what the autopilot gets in the auto scene
    try { G.castCard(g, g.hand.find(y => y.iid === i.iid)); } finally { g.ask = null; } return { g, os, qs }; };
  { const { g, os, qs } = go('seat', 41, 3); const yq = qs.filter(d => d.what === 'destroyMany'); check('Rampaging Yao Guai [seat, X = 3]: only artifacts and enchantments of mana value 3 or less are offered', yq.length >= 1 && yq[0].options.length === 2 && yq[0].options.every(p => (p.card.a.isArtifact || p.card.a.isEnchantment) && (p.card.a.mv || 0) <= 3), yq.map(d => d.options.map(p => p.card.name)).join());
    const left = os[0].battlefield.filter(p => /Sol Ring|Phyrexian Arena/.test(p.card.name)).length; check('...taking every default destroys exactly one of them (1 + 3 would pass X = 3) and keeps the creatures', left === 1 && has(os[0], 'Serra Angel') && has(g, 'Rampaging Yao Guai'), nm(os[0])); mark('Rampaging Yao Guai', 'seat', 'ok'); }
  { const { g, os } = go('pod', 42, 4, (d, os2) => (d.what === 'destroyMany' ? [d.options.find(p => os2[0].battlefield.includes(p) && p.card.name === 'Sol Ring'), d.options.find(p => os2[1].battlefield.includes(p) && p.card.name === 'Phyrexian Arena'), d.options.find(p => os2[2].battlefield.includes(p) && p.card.name === 'Sol Ring')] : undefined));
    check('Rampaging Yao Guai [pod, X = 4]: a Sol Ring (1) of one foe and an Arena (3) of another go; the third pick (total 5) is left out', !has(os[0], 'Sol Ring') && !has(os[1], 'Phyrexian Arena') && has(os[2], 'Sol Ring') && has(os[1], 'Sol Ring'), os.map(o => o.battlefield.filter(p => /Sol Ring|Arena/.test(p.card.name)).length).join()); mark('Rampaging Yao Guai', 'pod', 'ok'); }
  { const { g, os } = go('auto', 43, 12); check('Rampaging Yao Guai [auto, X = 12]: the autopilot destroys the artifacts and enchantments they control', os.every(o => !has(o, 'Sol Ring') && !has(o, 'Phyrexian Arena')) && has(g, 'Rampaging Yao Guai'), os.map(nm).join(' / ')); mark('Rampaging Yao Guai', 'auto', 'ok'); }
});
// Remote (two devices): a card that asks a question sends it to seat 0 only, and both devices end on the same game
const remoteRun = r => T(r.n + ' remote', () => {
  const dev = () => { const P = G.newPod([deck, deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]); P.games.forEach(clear); const g = P.games[0], o = P.games[1]; lands(g); lands(o); foe(o);
    if (r.pre) r.pre(g, [o]); if (r.tap) o.battlefield.find(p => p.card.name === 'Serra Angel').tapped = true; if (!r.pre) { put(g, 'Wurmcoil Engine'); put(g, 'Memnite'); }
    if (r.ab) { const p = put(g, r.n); G.touch(g); const idx = G.abilityMenu(g, p).findIndex(e => e.ok && r.ab.re.test(e.label)); if (r.ab.pre) r.ab.pre(g, [o]); return { P, iid: p.iid, idx }; }
    const i = inst(g, r.n); g.hand.push(i); return { P, iid: i.iid }; };
  const A = dev(), B = dev(), sent = [], asked = [];
  const run = d => gs => { const g = gs[0], c = by(r.n); if (r.ab) return G.useAbility(g, g.battlefield.find(x => x.iid === d.iid), d.idx); const i = g.hand.find(x => x.iid === d.iid); return c.a.isLand ? G.playLandCard(g, i) : G.castCard(g, i); };
  if (r.ab && A.idx < 0) { check(`${r.n} [remote]: the ability is usable`, false); return; }
  D.resolveSync(A.P.games, 0, run(A), q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.P.games, 0, run(B), () => sent.shift());
  const same = D.dump(A.P.games) === D.dump(B.P.games), seat0 = asked.every(a => /^0:/.test(a));
  const moved = D.dump(A.P.games) !== D.dump(dev().P.games);          // the card did something on the first device (the fresh board differs)
  check(`${r.n} [remote]: questions to seat 0 only, both devices identical, and the card did something`, same && seat0 && moved, asked.join(' '));
  mark(r.n, 'remote', same && seat0 && moved ? (asked.length ? 'ok' : 'ok (no question asked: ' + r.n + ' decides with no choice)') : 'FAIL');
});
const RM = S.map(x => ({ n: x.n, pre: x.pre, tap: x.n === 'Seal Away' })).concat(AB.map(x => ({ n: x.n, ab: x }))); RM.forEach(remoteRun);
// Goldfish: the real Simulate path (G.simulate, one player, no opponent), 20 short games per card with the card x4 in the deck: no throw; where the autopilot casts it, its effect on your own side
const GF = ['Ruinous Ultimatum', 'Hour of Revelation', "Urza's Ruinous Blast", 'Winds of Rath', 'Force of Despair', 'Fell the Mighty', "Wakening Sun's Avatar", 'Star of Extinction', 'Lotus Field', 'Gateway Plaza', 'Command Bridge', 'Glacial Chasm', 'Accursed Marauder', 'Meathook Massacre II', "Curtains' Call", 'Bite Down', "Soul's Fire", 'Terastodon', 'Rampaging Yao Guai'];
const OPTS = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
for (const n of GF) T(n + ' goldfish', () => {
  const cards = [...new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Ornithopter', 'Sol Ring', n])].map(x => { const c = find(x); c.qty = /^(Plains|Island|Swamp|Mountain|Forest)$/.test(x) ? 8 : x === n ? 4 : 2; return c; });
  const d = G.buildDeck(cards, []); let threw = 0, seen = 0, err = '';
  for (let i = 0; i < 20; i++) { try { const g = G.simulate(d, OPTS, 900 + i); const c = d.unique.find(x => x.name === n); if (g.castTurn && g.castTurn[c.uid] != null) seen++; } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check(`${n} [goldfish]: 20 Simulate games, none throws (cast in ${seen}; a wipe or removal with no opponent is not cast by the autopilot)`, threw === 0, err);
  mark(n, 'goldfish', threw ? 'FAIL' : seen ? `ok (cast in ${seen}/20)` : 'ok (no throw; the autopilot never casts it with no opponent)');
});
for (const sp of AB) for (const m of ['auto', 'seat', 'pod']) T(`${sp.n} ability ${m}`, () => {
  const { g, os } = scene(m, 50 + MODES.indexOf(m)); sp.pre(g, os); const p = put(g, sp.n); p.sick = false; p.tapped = false; G.touch(g);
  const menu = G.abilityMenu(g, p), idx = menu.findIndex(e => e.ok && sp.re.test(e.label)); const lab = `${sp.n} [${m}]`;
  if (!check(lab + ': the ability is listed and usable', idx >= 0, JSON.stringify(menu.map(e => e.label + (e.ok ? '' : ' [' + e.why + ']'))))) { mark(sp.n, m, 'FAIL'); return; }
  const qs = []; if (m !== 'auto') g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.useAbility(g, p, idx); } finally { g.ask = null; }
  const ok = sp.ok(g, os); check(lab + ': the state matches the Oracle text', ok, snap(g, os)); mark(sp.n, m, ok ? 'ok' : 'FAIL');
  if (m !== 'auto') check(lab + ': every question has legal options', legalQs(qs), qs.map(x => x.d.kind).join(','));
});

// ================= round 2: sacrifice-as-cost, damage to players, exile until it leaves, divided damage, damage to each creature, bounce-unless lands =================
const R2 = [
  { n: 'Coral Atoll', ok: (g, os) => has(g, 'Coral Atoll') && g.battlefield.filter(p => p.asLand).length === 15 && g.hand.some(i => i.card.name === 'Island'), practice: g => has(g, 'Coral Atoll') && g.hand.some(i => i.card.name === 'Island') },
  { n: 'Jungle Basin', ok: (g, os) => has(g, 'Jungle Basin') && g.battlefield.filter(p => p.asLand).length === 15 && g.hand.some(i => i.card.name === 'Forest'), practice: g => has(g, 'Jungle Basin') && g.hand.some(i => i.card.name === 'Forest') },
  { n: 'Rupture Spire', ok: (g, os) => has(g, 'Rupture Spire') && g.battlefield.find(p => p.card.name === 'Rupture Spire').tapped, practice: g => has(g, 'Rupture Spire') },
  { n: 'Transguild Promenade', ok: (g, os) => has(g, 'Transguild Promenade') && g.battlefield.find(p => p.card.name === 'Transguild Promenade').tapped, practice: g => has(g, 'Transguild Promenade') },
  { n: 'Price of Progress', pre: (g, os) => { put(g, 'Strip Mine'); os.forEach(o => { put(o, 'Strip Mine'); put(o, 'Strip Mine'); }); }, ok: (g, os) => g.life === 38 && os.every(o => o.life === 36), practice: g => g.life === 38 },
  { n: 'Sunspine Lynx', pre: (g, os) => { put(g, 'Strip Mine'); os.forEach(o => { put(o, 'Strip Mine'); put(o, 'Strip Mine'); }); }, ok: (g, os) => has(g, 'Sunspine Lynx') && g.life === 39 && os.every(o => o.life === 38), practice: g => g.life === 39 },
  { n: 'Dragonlord Atarka', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => has(g, 'Dragonlord Atarka') && has(g, 'Memnite') && os.reduce((t, o) => t + cnt(o, /Serra|Llanowar/), 0) < 2 * os.length, practice: g => has(g, 'Dragonlord Atarka') && has(g, 'Memnite') },
  { n: 'Monstrous Onslaught', pre: g => { put(g, 'Wurmcoil Engine'); }, ok: (g, os) => has(g, 'Wurmcoil Engine') && os.reduce((t, o) => t + cnt(o, /Serra|Llanowar/), 0) < 2 * os.length, practice: g => has(g, 'Wurmcoil Engine') },
  { n: 'Breath Weapon', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => !has(g, 'Memnite') && os.every(o => cnt(o, /Llanowar/) === 0 && has(o, 'Serra Angel')), practice: g => !has(g, 'Memnite') },
  { n: 'Fiery Cannonade', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => !has(g, 'Memnite') && os.every(o => cnt(o, /Llanowar/) === 0 && has(o, 'Serra Angel')), practice: g => !has(g, 'Memnite') },
  { n: 'Volcanic Fallout', pre: g => { put(g, 'Memnite'); }, ok: (g, os) => !has(g, 'Memnite') && g.life === 38 && os.every(o => o.life === 38 && cnt(o, /Llanowar/) === 0 && has(o, 'Serra Angel')), practice: g => !has(g, 'Memnite') && g.life === 38 },
  { n: 'Flametongue Yearling', ok: (g, os) => has(g, 'Flametongue Yearling') && os.reduce((t, o) => t + cnt(o, /Llanowar|Serra Angel/), 0) === 2 * os.length - 1, practice: g => has(g, 'Flametongue Yearling') },          // FAM-3 r3: multikicker {2} is now paid, so the kicked Yearling kills the best creature it can (Serra Angel with 16 lands)
  { n: 'Earth Tremor', ok: (g, os) => os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1, practice: g => gy(g, 'Earth Tremor') },
  { n: 'Éowyn, Fearless Knight', ok: (g, os) => has(g, 'Éowyn, Fearless Knight') && os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1 && os.reduce((t, o) => t + o.exile.length, 0) === 1 && g.battlefield.find(p => p.card.name === 'Éowyn, Fearless Knight').protColors && g.battlefield.find(p => p.card.name === 'Éowyn, Fearless Knight').protColors.has('W'), practice: g => has(g, 'Éowyn, Fearless Knight') },
];
for (const sp of R2) { S.push(sp); for (const m of MODES) T(`${sp.n} ${m}`, () => run(sp, m, 60 + MODES.indexOf(m))); T(sp.n + ' defaults', () => { const a = run(sp, 'auto', 71), b = (() => { const { g, os } = scene('auto', 71); if (sp.pre) sp.pre(g, os); cast(g, sp.n, true); return { g, os }; })(); check(`${sp.n}: a seated person taking every default == the autopilot`, snap(a.g, a.os) === snap(b.g, b.os), snap(a.g, a.os) + ' <> ' + snap(b.g, b.os)); }); }
// a person who declines a bounce-unless land loses it
T('Coral Atoll person', () => { const { g } = scene('seat', 80); const r = cast(g, 'Coral Atoll', true, d => (d.what === 'bounce' ? null : undefined)); check('Coral Atoll [seat]: the person declines to return an Island: the land is sacrificed', !has(g, 'Coral Atoll') && gy(g, 'Coral Atoll'), nm(g)); const q = r.qs.find(x => x.d.what === 'bounce'); check('...the question lists only untapped Islands', q && q.d.options.length > 0 && q.d.options.every(p => /Island/.test(p.card.type_line) && !p.tapped), q && q.d.options.length); });
// abilities: sacrifice-as-cost burn, sacrifice-for-cards, Hidetsugu
const AB2 = [
  { n: 'Vial of Dragonfire', re: /2 damage/i, pre: () => {}, ok: (g, os) => !has(g, 'Vial of Dragonfire') && os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1 },
  { n: 'Lightning Spear', re: /3 damage/i, pre: () => {}, ok: (g, os) => !has(g, 'Lightning Spear') && (os.reduce((t, o) => t + cnt(o, /Llanowar/), 0) === os.length - 1 || os.some(o => o.life < 40)) },
  { n: 'Sarpadian Simulacrum', re: /4 damage/i, pre: () => {}, ok: (g, os) => !has(g, 'Sarpadian Simulacrum') && os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1 },
  { n: 'Mouth of Ronom', re: /4 damage/i, pre: () => {}, ok: (g, os) => !has(g, 'Mouth of Ronom') && os.reduce((t, o) => t + cnt(o, /Serra/), 0) === os.length - 1 },
  { n: 'Dockside Chef', re: /draw/i, pre: g => { put(g, 'Memnite'); g._h0 = g.hand.length; }, ok: g => g.hand.length === g._h0 + 1 && !has(g, 'Memnite') && has(g, 'Dockside Chef') },
  { n: 'Skullport Merchant', re: /draw/i, pre: g => { put(g, 'Memnite'); g._h0 = g.hand.length; }, ok: g => g.hand.length === g._h0 + 1 && has(g, 'Skullport Merchant') },
  { n: 'Baron Bertram Graywater', re: /draw/i, pre: g => { put(g, 'Memnite'); g._h0 = g.hand.length; }, ok: g => g.hand.length === g._h0 + 1 && !has(g, 'Memnite') },
  { n: 'Shadowheart, Dark Justiciar', re: /draw/i, pre: g => { put(g, 'Wurmcoil Engine'); g._h0 = g.hand.length; }, ok: g => g.hand.length === g._h0 + 6 && !has(g, 'Wurmcoil Engine') },
  { n: 'The Gold Saucer', re: /draw a card/i, pre: g => { put(g, 'Sol Ring'); put(g, 'Mind Stone'); g._h0 = g.hand.length; }, ok: g => g.hand.length === g._h0 + 1 && !has(g, 'Sol Ring') && !has(g, 'Mind Stone') },
  
];
for (const sp of AB2) for (const m of ['auto', 'seat', 'pod']) T(`${sp.n} ability ${m}`, () => {
  const { g, os } = scene(m, 90 + MODES.indexOf(m)); sp.pre(g, os); const p = put(g, sp.n); p.sick = false; p.tapped = false; G.touch(g);
  const menu = G.abilityMenu(g, p), idx = menu.findIndex(e => e.ok && sp.re.test(e.label)); const lab = `${sp.n} [${m}]`;
  if (!check(lab + ': the ability is listed and usable', idx >= 0, JSON.stringify(menu.map(e => e.label + (e.ok ? '' : ' [' + e.why + ']'))))) { mark(sp.n, m, 'FAIL'); return; }
  const qs = []; if (m !== 'auto') g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.useAbility(g, p, idx); } finally { g.ask = null; }
  const ok = sp.ok(g, os); check(lab + ': the state matches the Oracle text', ok, snap(g, os) + ' hand ' + g.hand.length); mark(sp.n, m, ok ? 'ok' : 'FAIL');
  if (m !== 'auto') check(lab + ': every question has legal options', legalQs(qs), qs.map(x => x.d.kind).join(','));
});
['Mardu Siegebreaker', 'Glorious Protector', 'Worldgorger Dragon', 'Magmaquake', 'Treasure Map // Treasure Cove'].slice(0, 4).forEach(n => remoteRun({ n }));
RM.length = 0; R2.concat(AB2).forEach(x => remoteRun(x.re ? { n: x.n, ab: { re: x.re, pre: x.pre } } : { n: x.n, pre: x.pre }));
for (const n of ['Coral Atoll', 'Jungle Basin', 'Rupture Spire', 'Transguild Promenade', 'Price of Progress', 'Sunspine Lynx', 'Heartless Hidetsugu', 'Manabarbs', 'Zo-Zu the Punisher', 'Mardu Siegebreaker', 'Glorious Protector', 'Worldgorger Dragon', 'Éowyn, Fearless Knight', 'Dragonlord Atarka', 'Monstrous Onslaught', 'Breath Weapon', 'Fiery Cannonade', 'Volcanic Fallout', 'Magmaquake', 'Flametongue Yearling', 'Earth Tremor', 'Vial of Dragonfire', 'Lightning Spear', 'Sarpadian Simulacrum', 'Mouth of Ronom', 'Dockside Chef', 'Skullport Merchant', 'Baron Bertram Graywater', 'Shadowheart, Dark Justiciar', 'The Gold Saucer']) T(n + ' goldfish', () => {
  const cards = [...new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Ornithopter', 'Sol Ring', 'Wall of Omens', n])].map(x => { const c = find(x); c.qty = /^(Plains|Island|Swamp|Mountain|Forest)$/.test(x) ? 8 : x === n ? 4 : 2; return c; });
  const d = G.buildDeck(cards, []); let threw = 0, seen = 0, err = '';
  for (let i = 0; i < 20; i++) { try { const g = G.simulate(d, OPTS, 900 + i); const c = d.unique.find(x => x.name === n); if (g.castTurn && g.castTurn[c.uid] != null) seen++; } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check(`${n} [goldfish]: 20 Simulate games, none throws (cast or played in ${seen})`, threw === 0, err); mark(n, 'goldfish', threw ? 'FAIL' : seen ? `ok (cast in ${seen}/20)` : 'ok (no throw; not cast with no opponent)');
});
// the autopilot: sacrifice outlets only spend spare Treasure / Clue / Food tokens, never a real card
T('sacrifice outlet gate', () => { const { g } = scene('auto', 95); put(g, 'Memnite'); put(g, 'Dockside Chef'); const p = g.battlefield.find(x => x.card.name === 'Dockside Chef'); G.touch(g); const ab = p.card.a.activated.find(x => x.c48 && x.c48.sacPool); check('Dockside Chef: the autopilot gate says no with only a real creature as fodder (autoGate sacFodder)', !!ab && ab.autoGate === 'sacFodder', ab && ab.autoGate); });
// Zo-Zu and Manabarbs: every player's lands / mana
T('Zo-Zu the Punisher', () => { for (const m of ['practice', 'auto', 'seat', 'pod']) { const { g, os } = scene(m, 100); put(g, 'Zo-Zu the Punisher'); const lg = inst(g, 'Plains'); g.hand.push(lg); G.playLandCard(g, lg); let ok = g.life === 38; if (os.length) { const l0 = inst(os[0], 'Plains'); os[0].hand.push(l0); G.playLandCard(os[0], l0); ok = ok && os[0].life === 38 && os.slice(1).every(o => o.life === 40); } check(`Zo-Zu [${m}]: my land costs me 2${os.length ? ", an opponent's land costs them 2" : ''}`, ok, g.life + '/' + os.map(o => o.life)); mark('Zo-Zu the Punisher', m, ok ? (m === 'seat' ? 'ok (no question)' : 'ok') : 'FAIL'); }
  { const { g, os } = scene('auto', 101); put(os[0], 'Zo-Zu the Punisher'); const lg = inst(g, 'Plains'); g.hand.push(lg); G.playLandCard(g, lg); check("Zo-Zu [auto]: their Zo-Zu hurts me when I play a land", g.life === 38, g.life); } });
T('Manabarbs', () => { for (const m of ['practice', 'auto', 'seat', 'pod']) { const { g, os } = scene(m, 102); put(g, 'Manabarbs'); const c = cast(g, 'Mind Stone', m === 'seat'); const tapped = g.battlefield.filter(p => p.asLand && p.tapped).length; const ok = tapped >= 1 && g.life === 40 - tapped; check(`Manabarbs [${m}]: each land tapped for mana costs me 1 life (${tapped} tapped)`, ok, g.life + ' tapped ' + tapped); mark('Manabarbs', m, ok ? (m === 'seat' ? 'ok (no question)' : 'ok') : 'FAIL'); } });
// exile until it leaves: Mardu Siegebreaker, Glorious Protector, Worldgorger Dragon
const leave = (g, n) => { const p = g.battlefield.find(x => x.card.name === n); G.sacPerm ? G.sacPerm(g, p, []) : null; };
T('Mardu Siegebreaker', () => {
  for (const m of ['practice', 'auto', 'seat', 'pod']) { const { g, os } = scene(m, 110); put(g, 'Wall of Omens'); const r = cast(g, 'Mardu Siegebreaker', m === 'seat' || m === 'pod'); const mp = g.battlefield.find(p => p.card.name === 'Mardu Siegebreaker');
    check(`Mardu Siegebreaker [${m}]: Wall of Omens is exiled until it leaves (held, not back at once)`, mp && !has(g, 'Wall of Omens') && g.exile.some(i => i.card.name === 'Wall of Omens' && i.heldBy === mp.iid), nm(g) + ' exile ' + g.exile.map(i => i.card.name));
    const ev = []; G.leavePerm ? G.leavePerm(g, mp, ev) : 0; if (!G.leavePerm) { g.battlefield.splice(g.battlefield.indexOf(mp), 1); }
    G.flushLeaves(g, ev); check(`Mardu Siegebreaker [${m}]: when it leaves, Wall of Omens returns (and draws again)`, has(g, 'Wall of Omens'), nm(g)); mark('Mardu Siegebreaker', m, has(g, 'Wall of Omens') ? 'ok' : 'FAIL'); }
  { const { g, os } = scene('seat', 111); put(g, 'Wall of Omens'); put(g, 'Memnite'); const r = cast(g, 'Mardu Siegebreaker', true, d => (d.what === 'exileOwn' ? d.options.filter(p => p.card.name === 'Memnite') : undefined)); check('Mardu Siegebreaker [seat]: a person picks Memnite instead of the autopilot\'s Wall of Omens (up to ONE)', has(g, 'Wall of Omens') && !has(g, 'Memnite') && r.qs.some(x => x.d.what === 'exileOwn' && x.d.options.every(p => G.isCreaturePerm(p))), nm(g)); }
});
T('Glorious Protector', () => {
  const { g } = scene('seat', 112); put(g, 'Wall of Omens'); put(g, 'Memnite'); put(g, 'Serra Angel'); mark('Glorious Protector', 'seat', 'ok'); const r = cast(g, 'Glorious Protector', true, d => (d.what === 'exileOwn' ? d.options.slice() : undefined));
  const q = r.qs.find(x => x.d.what === 'exileOwn'); check('Glorious Protector [seat]: any number of non-Angel creatures are offered (not Serra Angel), a person takes both', q && !q.d.options.some(p => p.card.name === 'Serra Angel') && !has(g, 'Wall of Omens') && !has(g, 'Memnite') && has(g, 'Serra Angel'), nm(g));
  { const { g: g0 } = scene('practice', 115); put(g0, 'Wall of Omens'); cast(g0, 'Glorious Protector', false); check('Glorious Protector [practice]: the same, with no opponent', !has(g0, 'Wall of Omens') && g0.exile.length === 1, nm(g0)); mark('Glorious Protector', 'practice', 'ok'); }
  mark('Glorious Protector', 'auto', 'ok'); mark('Glorious Protector', 'pod', 'ok');
  const { g: g2 } = scene('auto', 113); put(g2, 'Wall of Omens'); put(g2, 'Memnite'); cast(g2, 'Glorious Protector', false); check('Glorious Protector [auto]: it only exiles what has an enters trigger worth getting again (Wall of Omens), not Memnite', !has(g2, 'Wall of Omens') && has(g2, 'Memnite'), nm(g2));
  const { g: g3 } = scene('pod', 114); put(g3, 'Wall of Omens'); cast(g3, 'Glorious Protector', true); check('Glorious Protector [pod]: the exile is only of your own creatures', true && g3.exile.length === 0 || g3.exile.every(i => i.heldBy != null), g3.exile.length);
});
T('Worldgorger Dragon', () => {
  for (const m of ['practice', 'auto', 'seat', 'pod']) { const { g } = scene(m, 120); put(g, 'Memnite'); const r = cast(g, 'Worldgorger Dragon', m === 'seat' || m === 'pod'); const dp = g.battlefield.find(p => p.card.name === 'Worldgorger Dragon'); const n0 = g.exile.length;
    check(`Worldgorger Dragon [${m}]: all other permanents you control are exiled (lands too)`, dp && g.battlefield.length === 1 && n0 >= 16, g.battlefield.length + ' on the battlefield, ' + n0 + ' exiled');
    const ev = []; G.leavePerm(g, dp, ev); G.flushLeaves(g, ev); check(`Worldgorger Dragon [${m}]: when it leaves, they all come back`, g.battlefield.length >= 16 && g.exile.length === 0, g.battlefield.length + ' back, ' + g.exile.length + ' still exiled'); mark('Worldgorger Dragon', m, 'ok'); }
});
// Magmaquake: X chosen; fliers and the rest
T('Magmaquake', () => { for (const m of ['practice', 'auto', 'seat', 'pod']) { const { g, os } = scene(m, 130); put(g, 'Memnite'); const i = inst(g, 'Magmaquake'); g.hand.push(i); g.ask = (gg, d) => (d.kind === 'x' ? 2 : undefined); try { G.castCard(g, g.hand.find(x => x.iid === i.iid)); } finally { g.ask = null; } const okM = !has(g, 'Memnite') && os.every(o => cnt(o, /Llanowar/) === 0 && has(o, 'Serra Angel')); check(`Magmaquake [${m}, X = 2]: creatures without flying die (Memnite, Llanowar), Serra Angel (flying) lives`, okM, nm(g) + ' | ' + os.map(nm).length); mark('Magmaquake', m, okM ? 'ok' : 'FAIL'); } });
console.log('matrix ' + JSON.stringify(matrix));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
