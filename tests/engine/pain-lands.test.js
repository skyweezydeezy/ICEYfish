// Pain lands (Adarkar Wastes, Caves of Koilos, the Talismans, Tarnished Citadel, Hashep Oasis, Starting Town...): "{T}: Add {C}." and a second ability that adds colours and costs life or
// damage. The cost is paid only when the mana made is a colour; {C} costs nothing. The autopilot takes {C} whenever {C} pays what the source pays for; a seated person is ALWAYS asked
// which mana (decide kind 'color' with `pain`), even when only one would pay. Every card of the set data with this pattern reads 'ok' and behaves.
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js'), L = require('../../tools/engine/lib.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let uid = 0;
const mk = (name, type, cost, text, extra) => Object.assign({ uid: 'c' + (uid++), name, mana_cost: cost, cmc: (cost.match(/\{[^}]+\}/g) || []).length, type_line: type, oracle_text: text, power: null, toughness: null, colors: [], color_identity: [], keywords: [], layout: 'normal', faces: [] }, extra || {});
const CARDS = [
  mk('Plains', 'Basic Land — Plains', '', '{T}: Add {W}.', { produced_mana: ['W'] }),
  mk('Test Koilos', 'Land', '', '{T}: Add {C}.\n{T}: Add {W} or {B}. This land deals 1 damage to you.', { produced_mana: ['W', 'B', 'C'] }),
  mk('Test Reef', 'Land', '', '{T}: Add {C}.\n{T}: Add {U} or {R}. This land deals 1 damage to you.', { produced_mana: ['U', 'R', 'C'] }),
];
CARDS.push(mk('Test Bosk', 'Land — Forest', '', '({T}: Add {G}.)\n{T}: Add {W} or {B}. This land deals 1 damage to you.', { produced_mana: ['G', 'W', 'B'] }),
  mk('Test Elves', 'Creature — Elf', '{B}', '{T}: Add {B}. This creature deals 1 damage to you.', { power: '1', toughness: '1', colors: ['B'] }),
  mk('Test Convert', 'Creature — Phyrexian', '{1}', '{T}, Pay 2 life: Add one mana of any color.', { power: '1', toughness: '1' }),
  mk('Test Fragment', 'Artifact', '{2}', '{T}: Add one mana of any color. Each player loses 1 life.'),
  mk('Test Drawer', 'Artifact', '{1}', '{1}, {T}: Draw a card.'));
for (let i = 0; i < 40; i++) CARDS.push(mk('Plains' + i, 'Basic Land — Plains', '', '{T}: Add {W}.'));
const table = () => { const deck = G.buildDeck(CARDS, []), deck2 = G.buildDeck(CARDS, []); const p = G.newPod([deck, deck2], [O, O], 5, ['a', 'b'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.floating = []; }); return p; };
const card = (g, n) => g.deck.unique.find(c => c.name === n);
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: card(g, n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const cost = (generic, pips) => ({ generic, pips: pips || [], x: 0 });
// a person's call: answers is a list of picks by index into the question's options; returns { done, q (first question), result }
const person = (g, p, fn, picks) => { const as = []; let first = null; for (let guard = 0; guard < 8; guard++) { const r = D.attempt(p.games, 0, fn, as); if (r.done) return { done: true, q: first, as }; if (!first) first = r.ask; as.push({ sig: r.ask.sig, pick: picks[as.length] != null ? picks[as.length] : 'auto' }); } return { done: false, q: first }; };

// ---- 1. the autopilot
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); g.life = 20;
  const n = G.pay(g, cost(1)); check('autopilot: {1} paid with a pain land: no damage', n === 1 && g.life === 20, g.life);
}
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); g.life = 20; const n = G.pay(g, cost(0, [['W']])); check('autopilot: {W} paid with a pain land: 1 damage', n === 1 && g.life === 19, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); putOn(g, 'Plains'); g.life = 20;
  const n = G.pay(g, cost(1, [['W']])); check('autopilot: {1}{W} with a pain land and a Plains: the Plains makes {W}, the pain land {C}: no damage', n === 2 && g.life === 20, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); putOn(g, 'Test Reef'); g.life = 20;
  const n = G.pay(g, cost(0, [['W'], ['U']])); check('autopilot: {W}{U} with two pain lands: each makes its colour: 2 damage', n === 2 && g.life === 18, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); g.life = 20; const ev = [];
  // the log note comes with a cast; here the helper is run on the log pay() left
  G.pay(g, cost(1)); const log1 = (g._painLog || []).map(e => e.col + ':' + e.dmg).join(',');
  check('the log of a {C} tap reads colour C, damage 0', log1 === 'C:0', log1); }
// ---- 2. the log lines of a cast (the note event style)
{ const p = table(), g = p.games[0]; const sp = { iid: g.nextIid++, card: card(g, 'Plains') }; putOn(g, 'Test Koilos'); G.pay(g, cost(1)); const ev = []; G.painNotes(g, ev);
  check("log: 'tapped for {C}: no damage'", ev.length === 1 && /Test Koilos tapped for \{C\}: no damage/.test(ev[0].text), ev.map(e => e.text).join('|')); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); g.life = 20; G.pay(g, cost(0, [['W']])); const ev = []; G.painNotes(g, ev);
  check("log: 'tapped for {W}: 1 damage to you'", ev.length === 1 && /Test Koilos tapped for \{W\}: 1 damage to you/.test(ev[0].text), ev.map(e => e.text).join('|')); }
// ---- 3. a seated person: always asked, even with one legal mana
{ const p = table(), g = p.games[0]; D.seat(g); putOn(g, 'Test Koilos'); g.life = 20;
  const r = person(g, p, gs => G.pay(gs[0], cost(0, [['W']])), []);
  check('person: {W} with a pain land (only {W} pays): still asked', r.done && r.q && r.q.kind === 'color' && r.q.options.length === 1, r.q && r.q.options.map(o => o.name).join('|'));
  check('...the coloured option shows the damage', r.q && /1 damage/.test(r.q.options[0].note || ''), r.q && r.q.options[0].note);
  check('...and a {W} tap costs 1 life', g.life === 19, g.life); }
{ const p = table(), g = p.games[0]; D.seat(g); putOn(g, 'Test Koilos'); g.life = 20;
  const r = person(g, p, gs => G.pay(gs[0], cost(1)), []);
  check('person: {1}: asked, {C} and both colours offered, {C} first (the autopilot\'s pick)', r.q && r.q.kind === 'color' && r.q.options.length === 3 && /Colorless/.test(r.q.options[0].name) && r.q.def[0] === 0, r.q && r.q.options.map(o => o.name + '/' + o.note).join(' | '));
  check('...the default is {C}: no damage (a person answering with the default plays the autopilot\'s game)', g.life === 20, g.life); }
{ const p = table(), g = p.games[0]; D.seat(g); putOn(g, 'Test Koilos'); g.life = 20;
  person(g, p, gs => G.pay(gs[0], cost(1)), [1]); check('person: {1} paid with the coloured option: 1 damage', g.life === 19, g.life); }
{ const p = table(), g = p.games[0]; D.seat(g); putOn(g, 'Test Koilos'); g.life = 20;
  person(g, p, gs => G.pay(gs[0], cost(1)), [0]); check('person: {1} paid choosing {C}: no damage', g.life === 20, g.life); }
// ---- 4. life and lethal damage
{ const p = table(), g = p.games[0]; D.seat(g); putOn(g, 'Test Koilos'); g.life = 1;
  person(g, p, gs => G.pay(gs[0], cost(1)), [0]); check('a person at 1 life tapping for {C}: still alive, 1 life', g.life === 1 && !g.dead, g.life + ' dead=' + g.dead); }
{ const p = table(), g = p.games[0]; D.seat(g); putOn(g, 'Test Koilos'); g.life = 1;
  person(g, p, gs => G.pay(gs[0], cost(1)), [1]); check('a person at 1 life tapping for a colour: possible, and it kills them (the normal rules)', g.life === 0 && g.dead, g.life + ' dead=' + g.dead); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); g.life = 1; G.pay(g, cost(1)); check('autopilot at 1 life: {C} for a generic cost, stays alive', g.life === 1 && !g.dead, g.life); }
// ---- 4b. the autopilot does not kill itself with a coloured tap when something else can pay
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); putOn(g, 'Plains'); g.life = 1;
  const n = G.pay(g, cost(0, [['W']])); check('autopilot at 1 life, {W}: the Plains pays, the pain land stays untapped', n === 1 && g.life === 1 && !g.dead && g.battlefield.find(q => q.card.name === 'Test Koilos').tapped === false, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); g.life = 1;
  const n = G.pay(g, cost(0, [['W']])); check('autopilot at 1 life, {W}, nothing else can pay: taps it (and dies: the normal rules)', n === 1 && g.life === 0, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); putOn(g, 'Test Reef'); g.life = 1;
  const n = G.pay(g, cost(1, [['W']])); check('autopilot at 1 life, {1}{W}: Koilos for {W} would kill, nothing else makes {W}: dies', n === 2 && g.life <= 0, g.life); }
// ---- 4c. a land with a free coloured mana (Murmuring Bosk), other sources with a cost on every tap
{ const p = table(), g = p.games[0]; putOn(g, 'Test Bosk'); g.life = 20; G.pay(g, cost(0, [['G']])); check('Bosk: {G} is free', g.life === 20, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Bosk'); g.life = 20; G.pay(g, cost(0, [['W']])); check('Bosk: {W} costs 1', g.life === 19, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Bosk'); g.life = 20; G.pay(g, cost(1)); check('Bosk: a generic cost is paid with {G}: free', g.life === 20, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Elves'); g.life = 20; G.pay(g, cost(0, [['B']])); check('Elves of Deep Shadow style: 1 damage on every tap', g.life === 19, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Convert'); g.life = 20; const n = G.pay(g, cost(0, [['R']])); check('Myr Convert style: makes any colour, pays 2 life', n === 1 && g.life === 18, g.life); }
{ const p = table(), g = p.games[0]; putOn(g, 'Test Fragment'); g.life = 20; g.opp.life = 20; const n = G.pay(g, cost(0, [['R']])); check('Cryptolith style: each player loses 1 life', n === 1 && g.life === 19 && g.opp.life === 19, g.life + '/' + g.opp.life); }
// ---- 4d. the log of a tap made by an ability
{ const p = table(), g = p.games[0]; putOn(g, 'Test Koilos'); const dr = putOn(g, 'Test Drawer'); g.library = g.deck.unique.slice(0, 5).map(c => ({ iid: g.nextIid++, card: c })); G.touch(g);
  const ev = G.useAbility(g, dr, 0); check("an ability's payment is logged: 'tapped for {C}: no damage'", !!ev && ev.some(e => /Test Koilos tapped for \{C\}: no damage/.test(e.text || '')), ev && ev.map(e => e.text).filter(Boolean).join('|').slice(0, 200)); }
// ---- 5. every card of the set data with the pattern
const all = L.db().all, hits = [];
const PAT = /(?:^|\n)\{T\}: Add \{C\}\.?(?: \([^)]*\))?(?:\n|$)/;
for (const c of all) { const t = c.oracle_text || ''; if (PAT.test(t) && /(?:^|\n)\{T\}(?:, Pay \d+ life)?: Add [^\n]*?(?:deals \d+ damage to you|Pay \d+ life)/i.test(t.replace(/(?:^|\n)\{T\}, Pay \d+ life: Add[^\n]*(?:Spend this mana only|Activate only)[^\n]*/gi, '')) && !/Spend this mana only|Activate only if/i.test(t.split('\n').filter(l => /^\{T\}[^:]*: Add/.test(l)).join('\n'))) hits.push(c); }
const seen = new Set(), bad = [];
for (const c of hits) { if (seen.has(c.name)) continue; seen.add(c.name);
  try {
    const deck = G.buildDeck([c, { name: 'Plains', type_line: 'Basic Land — Plains', oracle_text: '{T}: Add {W}.', produced_mana: ['W'], mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], faces: [], layout: 'normal' }].map(x => Object.assign({}, x, { qty: 1 })), []);
    const cc = deck.unique.find(x => x.name === c.name), pm = cc.a.painMode;
    if (!pm || !cc.a.produce.colors.has('C') || cc.a.tapPain) { bad.push(c.name + ': no painMode'); continue; }
    if (cc.a.coverage.some(l => l.status !== 'ok' && /\{T\}/.test(l.text) && /Add/.test(l.text))) bad.push(c.name + ': a mana line is not ok');
    const colour = [...pm.cols][0], mkG = () => { const p = G.newPod([deck, deck], [O, O], 5, ['a', 'b'], 0), g = p.games[0]; g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.floating = []; g.life = 20; const pp = G.enterWithTriggers(g, { iid: g.nextIid++, card: cc }, {}, []); pp.sick = false; pp.tapped = false; pp.enteredTurn = 1; return g; };
    const g1 = mkG(); if (G.pay(g1, cost(1)) !== 1 || g1.life !== 20) bad.push(c.name + ': {C} cost life ' + g1.life);
    const g2 = mkG(); if (G.pay(g2, cost(0, [[colour]])) !== 1 || g2.life !== 20 - pm.dmg) bad.push(c.name + ': {' + colour + '} left life ' + g2.life + ' (want ' + (20 - pm.dmg) + ')');
  } catch (e) { bad.push(c.name + ' threw ' + e.message); } }
check(`${seen.size} cards in the set data match the pain-land pattern (${[...seen].slice(0, 6).join(', ')}...): each is a pain mode, reads ok, {C} costs nothing, a colour costs its damage`, seen.size >= 20 && !bad.length, bad.join(' | '));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
