// CT43: mana abilities whose cost or restriction the engine used to read as 'ok' without building it.
//   Hazel of the Rootbloom  {T}, Pay 2 life, Tap X untapped tokens you control: Add X mana in any combination of colors   (X chosen by the payment; the {T} and the life once)
//   Treasonous Ogre         Pay 3 life: Add {R}   (no {T}: as often as you like, each payment costs the life)
//   Thieving Varmint        {T}, Pay 1 life: Add two mana of any one color. Spend this mana only to cast spells you don't own.
//   Memory of Toshiro (back of Life of Toshiro Umezawa)   {T}, Pay 1 life: Add {B}. Spend this mana only to cast an instant or sorcery spell.
//   Spire of Industry       {T}: Add {C}.  {T}, Pay 1 life: Add one mana of any color. Activate only if you control an artifact.
//   Great Hall of the Biblioplex, Corrupted Crossroads   {T}: Add {C}.  {T}, Pay 1 life: any color, only for some spells: the life is paid for the colour, never for {C}
// A seated person is always asked which mana (the pain-land rule); the autopilot takes the free mana when it pays.
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js'), L = require('../../tools/engine/lib.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const real = n => { const c = L.db().byName.get(n); if (!c) throw new Error('no card ' + n); return Object.assign({}, c, { qty: 1 }); };
const PLAINS = { name: 'Plains', type_line: 'Basic Land — Plains', oracle_text: '{T}: Add {W}.', produced_mana: ['W'], mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], faces: [], layout: 'normal', qty: 20 };
const BEAR = { name: 'Test Bear', type_line: 'Creature — Bear', oracle_text: '', mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'], color_identity: ['G'], keywords: [], faces: [], layout: 'normal', qty: 1 };
const SPELL = { name: 'Test Bolt', type_line: 'Instant', oracle_text: 'Test Bolt deals 3 damage to any target.', mana_cost: '{U}', cmc: 1, colors: ['U'], color_identity: ['U'], keywords: [], faces: [], layout: 'normal', qty: 1 };
const DEVOID = { name: 'Test Devoid', type_line: 'Creature — Eldrazi', oracle_text: 'Devoid', mana_cost: '{1}{R}', cmc: 2, power: '2', toughness: '2', colors: [], color_identity: ['R'], keywords: ['Devoid'], faces: [], layout: 'normal', qty: 1 };
const ART = { name: 'Test Rock', type_line: 'Artifact', oracle_text: '', mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], faces: [], layout: 'normal', qty: 1 };
const table = names => { const cs = names.map(real).concat([PLAINS, BEAR, SPELL, DEVOID, ART]), d1 = G.buildDeck(cs, []), d2 = G.buildDeck(cs, []); const p = G.newPod([d1, d2], [O, O], 5, ['a', 'b'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.floating = []; g.life = 20; g.opp.life = 20; }); return p; };
const card = (g, n) => g.deck.unique.find(c => c.name === n);
const putOn = (g, n, sick) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: card(g, n) }, {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const tokens = (g, n) => { G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: [], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' }, n, [], null); return g.battlefield.filter(q => q.token); };
const cost = (generic, pips) => ({ generic, pips: pips || [], x: 0 });
const spell = (g, n, foreign) => ({ iid: g.nextIid++, card: card(g, n), foreign: !!foreign });
const withFor = (g, inst, fn) => { g._payFor = inst; try { return fn(); } finally { g._payFor = null; } };
const seat = (g, p, fn, picks) => { D.seat(g); const as = []; let first = null; for (let guard = 0; guard < 12; guard++) { const r = D.attempt(p.games, 0, fn, as); if (r.done) return { done: true, q: first, as }; if (!first) first = r.ask; as.push({ sig: r.ask.sig, pick: picks && picks[as.length] != null ? picks[as.length] : 'auto' }); } return { done: false, q: first }; };

// ---- Hazel
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; const h = putOn(g, 'Hazel of the Rootbloom'); const ts = tokens(g, 3);
  const n = G.pay(g, cost(2)); check('Hazel: {2} paid by tapping two of three tokens', n === 2 && ts.filter(t => t.tapped).length === 2 && h.tapped, n + ' tapped ' + ts.filter(t => t.tapped).length);
  check('Hazel: 2 life paid once, no mana left floating', g.life === 18 && g.floating.length === 0, g.life + ' floating ' + g.floating.length); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); tokens(g, 2); const n = G.pay(g, cost(0, [['W'], ['U']]));
  check('Hazel: {W}{U} (any combination of colors) from two tokens', n === 2 && g.life === 18, n + ' life ' + g.life); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); const n = G.pay(g, cost(1)); check('Hazel: no tokens, no mana (X is 0)', n === null && g.life === 20, n); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); const ts = tokens(g, 1); ts[0].tapped = true; const n = G.pay(g, cost(1)); check('Hazel: a tapped token cannot be tapped again', n === null, n); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom', true); tokens(g, 2); const n = G.pay(g, cost(1)); check('Hazel: summoning sick Hazel cannot pay its {T}', n === null, n); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); tokens(g, 2); g.life = 2; const n = G.pay(g, cost(1)); check('autopilot at 2 life does not pay its last life', n === null && g.life === 2, n + ' life ' + g.life); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); const ts = tokens(g, 3); const ev = [];
  const r = seat(g, p, gs => G.pay(gs[0], cost(2)), []); check('person: Hazel pays {2}: X = 2 tokens tapped, 2 life', r.done && ts.filter(t => t.tapped).length === 2 && g.life === 18, ts.filter(t => t.tapped).length + ' life ' + g.life); }
{ const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); const ts = tokens(g, 3), pl = putOn(g, 'Plains'); const r = seat(g, p, gs => G.pay(gs[0], cost(1)), []);
  check('person: {1} with a Plains and Hazel: asked which pays (Plains is the default)', r.done && r.q && (r.q.kind === 'pay') && g.life === 20 && pl.tapped, r.q && r.q.kind + ' life ' + g.life); }
// ---- Treasonous Ogre
{ const p = table(['Treasonous Ogre']), g = p.games[0]; const o = putOn(g, 'Treasonous Ogre', true); const n = G.pay(g, cost(0, [['R']])); check('Ogre: {R} for 3 life, not tapped (summoning sick is fine)', n === 1 && g.life === 17 && !o.tapped, n + ' life ' + g.life); }
{ const p = table(['Treasonous Ogre']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); const n = G.pay(g, cost(0, [['R'], ['R']])); check('Ogre: {R}{R} for 6 life (as often as you like)', n === 2 && g.life === 14, n + ' life ' + g.life); }
{ const p = table(['Treasonous Ogre']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); const n = G.pay(g, cost(0, [['G']])); check('Ogre: makes no {G}', n === null && g.life === 20, n); }
{ const p = table(['Treasonous Ogre']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); g.life = 3; const n = G.pay(g, cost(1)); check('autopilot at 3 life does not pay 3 life', n === null && g.life === 3, n + ' life ' + g.life); }
{ const p = table(['Treasonous Ogre']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); g.life = 3; const r = seat(g, p, gs => G.pay(gs[0], cost(1)), []); check('a person at 3 life may pay it (and dies: the normal rules)', r.done && g.life === 0, 'life ' + g.life); }
{ const p = table(['Treasonous Ogre']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); const pl = putOn(g, 'Plains'); const n = G.pay(g, cost(0, [['R']])); const n2 = G.pay(g, cost(1)); check('Ogre is the last resort: {1} is paid by the Plains first', n === 1 && n2 === 1 && g.life === 17 && pl.tapped, 'life ' + g.life); }
{ const p = table(['Treasonous Ogre']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); G.pay(g, cost(0, [['R']])); const ev = []; G.painNotes(g, ev); check("log: 'Treasonous Ogre: paid 3 life for {R}'", ev.length === 1 && /Treasonous Ogre: paid 3 life for \{R\}/.test(ev[0].text), ev.map(e => e.text).join('|')); }
// ---- Thieving Varmint
{ const p = table(['Thieving Varmint']), g = p.games[0]; putOn(g, 'Thieving Varmint'); const mine = spell(g, 'Test Bear');
  check('Varmint: no mana for a spell you own', withFor(g, mine, () => G.pay(g, cost(1))) === null && g.life === 20); }
{ const p = table(['Thieving Varmint']), g = p.games[0]; putOn(g, 'Thieving Varmint'); const theirs = spell(g, 'Test Bear', true);
  const n = withFor(g, theirs, () => G.pay(g, cost(0, [['G'], ['G']]))); check('Varmint: {G}{G} for a spell you do not own: 1 life', n === 2 && g.life === 19, n + ' life ' + g.life); }
{ const p = table(['Thieving Varmint']), g = p.games[0]; putOn(g, 'Thieving Varmint'); const theirs = spell(g, 'Test Bear', true);
  const n = withFor(g, theirs, () => G.pay(g, cost(0, [['W'], ['U']]))); check('Varmint: two mana of ONE colour: {W}{U} cannot be paid with it', n === null && g.life === 20, n); }
{ const p = table(['Thieving Varmint']), g = p.games[0]; putOn(g, 'Thieving Varmint'); const theirs = spell(g, 'Test Bear', true);
  const n = withFor(g, theirs, () => G.pay(g, cost(0, [['W']]))); check('Varmint: {W} leaves the other mana floating', n === 1 && g.life === 19 && g.floating.length === 1, n + ' floating ' + g.floating.length); }
// ---- Memory of Toshiro (the back face)
{ const p = table(['Life of Toshiro Umezawa']), g = p.games[0]; const back = g.deck.unique.find(c => /^Life of Toshiro/.test(c.name)).a.backCard; const sp = G.enterWithTriggers(g, { iid: g.nextIid++, card: back }, {}, []); sp.sick = false; sp.tapped = false;
  const n = withFor(g, spell(g, 'Test Bolt'), () => G.pay(g, cost(0, [['B']]))); check('Memory of Toshiro: {B} for an instant: 1 life', n === 1 && g.life === 19, n + ' life ' + g.life);
  sp.tapped = false; const n2 = withFor(g, spell(g, 'Test Bear'), () => G.pay(g, cost(0, [['B']]))); check('Memory of Toshiro: no mana for a creature spell', n2 === null, n2); }
// ---- Spire of Industry
{ const p = table(['Spire of Industry']), g = p.games[0]; putOn(g, 'Spire of Industry'); const n = G.pay(g, cost(0, [['W']])); check('Spire: {W} with no artifact: impossible', n === null && g.life === 20, n); }
{ const p = table(['Spire of Industry']), g = p.games[0]; putOn(g, 'Spire of Industry'); const n = G.pay(g, cost(1)); check('Spire: {1} with no artifact: {C}, no life', n === 1 && g.life === 20, g.life); }
{ const p = table(['Spire of Industry']), g = p.games[0]; putOn(g, 'Spire of Industry'); putOn(g, 'Test Rock'); const n = G.pay(g, cost(0, [['W']])); check('Spire: {W} with an artifact: 1 life', n === 1 && g.life === 19, n + ' life ' + g.life); }
{ const p = table(['Spire of Industry']), g = p.games[0]; putOn(g, 'Spire of Industry'); putOn(g, 'Test Rock'); const n = G.pay(g, cost(1)); check('Spire: {1} with an artifact: the autopilot takes {C}, no life', n === 1 && g.life === 20, g.life); }
{ const p = table(['Spire of Industry']), g = p.games[0]; putOn(g, 'Spire of Industry'); putOn(g, 'Test Rock'); const r = seat(g, p, gs => G.pay(gs[0], cost(1)), []);
  check('person: Spire with an artifact is asked which mana, default {C}', r.done && r.q && r.q.kind === 'color' && g.life === 20, r.q && r.q.kind); }
{ const p = table(['Spire of Industry']), g = p.games[0]; putOn(g, 'Spire of Industry'); const r = seat(g, p, gs => G.pay(gs[0], cost(1)), []); check('person: Spire with no artifact: only {C}, forced, no life', r.done && g.life === 20 && !(r.q && r.q.kind === 'color' && r.q.options.length > 1), r.q && r.q.kind); }
// ---- Great Hall of the Biblioplex, Corrupted Crossroads
{ const p = table(['Great Hall of the Biblioplex']), g = p.games[0]; putOn(g, 'Great Hall of the Biblioplex'); const n = withFor(g, spell(g, 'Test Bear'), () => G.pay(g, cost(1))); check('Great Hall: {1} for a creature: {C}, no life', n === 1 && g.life === 20, g.life); }
{ const p = table(['Great Hall of the Biblioplex']), g = p.games[0]; putOn(g, 'Great Hall of the Biblioplex'); const n = withFor(g, spell(g, 'Test Bolt'), () => G.pay(g, cost(1))); check('Great Hall: {1} for an instant: the autopilot takes {C}, no life', n === 1 && g.life === 20, g.life); }
{ const p = table(['Great Hall of the Biblioplex']), g = p.games[0]; putOn(g, 'Great Hall of the Biblioplex'); const n = withFor(g, spell(g, 'Test Bolt'), () => G.pay(g, cost(0, [['U']]))); check('Great Hall: {U} for an instant: 1 life', n === 1 && g.life === 19, n + ' life ' + g.life); }
{ const p = table(['Great Hall of the Biblioplex']), g = p.games[0]; putOn(g, 'Great Hall of the Biblioplex'); const n = withFor(g, spell(g, 'Test Bear'), () => G.pay(g, cost(0, [['G']]))); check('Great Hall: no {G} for a creature spell', n === null && g.life === 20, n); }
{ const p = table(['Great Hall of the Biblioplex']), g = p.games[0]; putOn(g, 'Great Hall of the Biblioplex'); const r = seat(g, p, gs => withFor(gs[0], spell(gs[0], 'Test Bolt'), () => G.pay(gs[0], cost(1))), []);
  check('person: Great Hall with an instant is asked which mana (default {C})', r.done && r.q && r.q.kind === 'color' && g.life === 20, r.q && r.q.kind); }
{ const p = table(['Great Hall of the Biblioplex']), g = p.games[0]; putOn(g, 'Great Hall of the Biblioplex'); seat(g, p, gs => withFor(gs[0], spell(gs[0], 'Test Bolt'), () => G.pay(gs[0], cost(1))), [1]); check('person: choosing a colour costs the life', g.life === 19, g.life); }
{ const p = table(['Corrupted Crossroads']), g = p.games[0]; putOn(g, 'Corrupted Crossroads'); const n = withFor(g, spell(g, 'Test Devoid'), () => G.pay(g, cost(1))); check('Crossroads: {1} for a devoid spell: {C}, no life', n === 1 && g.life === 20, g.life); }
{ const p = table(['Corrupted Crossroads']), g = p.games[0]; putOn(g, 'Corrupted Crossroads'); const n = withFor(g, spell(g, 'Test Devoid'), () => G.pay(g, cost(0, [['R']]))); check('Crossroads: {R} for a devoid spell: 1 life', n === 1 && g.life === 19, n + ' life ' + g.life); }
{ const p = table(['Corrupted Crossroads']), g = p.games[0]; putOn(g, 'Corrupted Crossroads'); const n = withFor(g, spell(g, 'Test Bear'), () => G.pay(g, cost(0, [['G']]))); check('Crossroads: no {G} for a non-devoid spell', n === null && g.life === 20, n); }
{ const p = table(['Corrupted Crossroads']), g = p.games[0]; putOn(g, 'Corrupted Crossroads'); const n = G.pay(g, cost(1)); check('Crossroads: {C} with no spell in mind (an ability): free', n === 1 && g.life === 20, g.life); }
// ---- amount or colour that depends on the game (the audit's AMOUNT list): Sarevok's Tome, Muraganda Raceway, River of Tears
{ const p = table(["Sarevok's Tome"]), g = p.games[0]; putOn(g, "Sarevok's Tome"); g.initiative = false; const a0 = G.allUnits(g).length; g.initiative = true; const a1 = G.allUnits(g).length;
  check("Sarevok's Tome: {C} without the initiative, {C}{C} with it", a0 === 1 && a1 === 2, a0 + ' / ' + a1); }
{ const p = table(['Muraganda Raceway']), g = p.games[0]; putOn(g, 'Muraganda Raceway'); g.speed = 3; const a0 = G.allUnits(g).length; g.speed = 4; const a1 = G.allUnits(g).length;
  check('Muraganda Raceway: {C} below max speed, {C}{C} at max speed', a0 === 1 && a1 === 2, a0 + ' / ' + a1); }
{ const p = table(['River of Tears']), g = p.games[0]; putOn(g, 'River of Tears'); g.landsPlayedThisTurn = 0; const u0 = G.allUnits(g)[0].colors; g.landsPlayedThisTurn = 1; g.landSeq = (g.match || g).seq || 0; const u1 = G.allUnits(g)[0].colors;
  check('River of Tears: only {U} before a land is played this turn, only {B} after', u0.size === 1 && u0.has('U') && u1.size === 1 && u1.has('B'), [...u0] + ' / ' + [...u1]);
  g.landsPlayedThisTurn = 0; check('...and {B} is not available while no land was played', G.pay(g, cost(0, [['B']])) === null); }
{ const p = table(['Yuna, Grand Summoner']), g = p.games[0]; putOn(g, 'Yuna, Grand Summoner'); const n = G.pay(g, cost(0, [['G']])); const bear = putOn(g, 'Test Bear');
  check('Yuna: {T}: one mana of any color, and the next creature to enter this turn gets two additional +1/+1 counters', n === 1 && bear.counters === 2, n + ' counters ' + bear.counters);
  const b2 = putOn(g, 'Test Bear'); check('...only the next one', !b2.counters, b2.counters); }
// ---- coverage: every line of the seven cards reads ok
for (const n of ['Yuna, Grand Summoner', 'Hazel of the Rootbloom', 'Thieving Varmint', 'Treasonous Ogre', 'Spire of Industry', 'Great Hall of the Biblioplex', 'Corrupted Crossroads']) {
  const p = table([n]), g = p.games[0], c = card(g, n); const bad = c.a.coverage.filter(l => l.status !== 'ok' && /add/i.test(l.text)); check(n + ': its mana line reads ok', !bad.length, bad.map(l => l.status + ' ' + l.text).join('|')); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
