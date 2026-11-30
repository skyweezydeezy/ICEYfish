// T-TGT (eng-target, 2026-11-30): the "becomes the target" event. targeted() in sim.js is the one place where a permanent becomes the target of a spell or ability; it fires the 'becomesTarget' triggers (and Venerated Rotpriest's older 'ownTargeted') and logs "X becomes the target of Y".
// Monk Gyatso (TLE 173) is the first card on it: "Whenever another creature you control becomes the target of a spell or ability, you may airbend that creature."
// Set SIM=<path to another sim.js> to run the same checks against an older engine (the checks that wire a call site fail there).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const GY = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'monk-gyatso.json'), 'utf8'));          // not in the card data until the Teach commanders slice 3 lands
const find = n => { if (n === 'Monk Gyatso') return Object.assign({}, GY, { qty: 1 }); for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Monk Gyatso', 'Murder', 'Giant Growth', 'Unsummon', 'Venerated Rotpriest', 'Ravenous Chupacabra', 'Serra Angel', 'Llanowar Elves', 'Lightning Bolt', 'Mountain', 'Swamp', 'Plains', 'Forest', 'Island', 'Wurmcoil Engine', 'Swords to Plowshares', 'Act of Treason', 'Dispatch', 'Cloudshift', "Tamiyo's Safekeeping", 'Ram Through', 'Lightning Greaves', 'Rancor', 'Goldspan Dragon', 'Battle Mammoth', 'Bonecrusher Giant // Stomp', 'Thunderbreak Regent', 'Giggling Skitterspike'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const on = (x, extra) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }, extra || {}); };
const log = [];
const cast = (g, n) => { const i = g.hand.find(x => x.card.name === n); const ev = G.castCard(g, i) || []; return ev; };
const notes = (ev, re) => ev.filter(e => e.text && re.test(e.text));

T('Monk Gyatso is read ok', () => {
  const c = by('Monk Gyatso'), cov = (c.a.coverage || []).map(r => r.status);
  check('its one line reads ok and carries a becomesTarget trigger', cov.length === 1 && cov[0] === 'ok' && c.a.triggers.some(t => t.kinds.includes('becomesTarget')), cov.join(','));
});

// the table: a has Monk Gyatso and Serra Angel (worth keeping); b is the other player
const scene = (extra, victim) => {
  const [a, b] = match2(); on(a, extra); on(b, extra);
  const gy = putOn(a, 'Monk Gyatso'), angel = putOn(a, victim || 'Serra Angel'); lands(a, 4, 'Plains'); lands(a, 2, 'Forest'); lands(b, 6, 'Swamp');
  return { a, b, gy, angel };
};
const airbent = (g, p) => g.exile.some(i => i.card.name === p.card.name && i.airbent);
T('an opponent\'s Murder on your creature (locked as it is cast): the autopilot airbends Serra Angel, Murder does nothing', () => {
  const { a, b, angel } = scene(); b.hand.push(inst(b, 'Murder'));
  const ev = cast(b, 'Murder');
  check('Serra Angel is exiled (airbent), its owner may cast it for {2}', airbent(a, angel) && !a.battlefield.includes(angel));
  check('it was not destroyed', !a.graveyard.some(i => i.card.name === 'Serra Angel'));
  check('the record says it became the target and Monk Gyatso triggered', notes(ev, /Serra Angel becomes the target of Murder: Monk Gyatso triggers/).length === 1, ev.filter(e => e.text).map(e => e.text).join(' | '));
});
T('the same with the ability-targets rule and the priority rule off (the pick is made as Murder resolves)', () => {
  const { a, b, angel } = scene({ priority: false, abilityTargets: false }); b.hand.push(inst(b, 'Murder'));
  cast(b, 'Murder');
  check('Serra Angel is airbent, not destroyed', airbent(a, angel) && !a.graveyard.some(i => i.card.name === 'Serra Angel'));
});
T('an opponent\'s triggered ability (Ravenous Chupacabra) aimed at your creature', () => {
  const { a, b, angel } = scene(); b.hand.push(inst(b, 'Ravenous Chupacabra'));
  const ev = cast(b, 'Ravenous Chupacabra'); if (b.match) { try { G.settle(b, ev); } catch (e) {} }
  check('Serra Angel is airbent, not destroyed', airbent(a, angel) && !a.graveyard.some(i => i.card.name === 'Serra Angel'), a.battlefield.map(x => x.card.name).join(',') + ' / ' + a.graveyard.map(x => x.card.name).join(','));
});
T('the same with the ability-targets rule off (ability picks go through answered())', () => {
  const { a, b, angel } = scene({ priority: false, abilityTargets: false }); b.hand.push(inst(b, 'Ravenous Chupacabra'));
  cast(b, 'Ravenous Chupacabra');
  check('Serra Angel is airbent, not destroyed', airbent(a, angel) && !a.graveyard.some(i => i.card.name === 'Serra Angel'), a.battlefield.map(x => x.card.name).join(',') + ' / ' + a.graveyard.map(x => x.card.name).join(','));
});
T('your own pump spell: the autopilot keeps its own spell (no airbend); a seated person who says yes airbends and Giant Growth does nothing', () => {
  let t = scene(); t.a.hand.push(inst(t.a, 'Giant Growth')); t.a.battlefield.splice(t.a.battlefield.indexOf(t.angel), 1); const bear = putOn(t.a, 'Wurmcoil Engine');
  cast(t.a, 'Giant Growth');
  check('autopilot: nothing is airbent, the creature is pumped', !t.a.exile.some(i => i.airbent) && t.a.battlefield.includes(bear));
  t = scene(); t.a.hand.push(inst(t.a, 'Giant Growth')); t.a.battlefield.splice(t.a.battlefield.indexOf(t.angel), 1); const bear2 = putOn(t.a, 'Wurmcoil Engine');
  const qs = seated(t.a, (d, q) => d.kind === 'protect' ? d.options[0] : undefined, () => { cast(t.a, 'Giant Growth'); });
  check('the person was asked whether to airbend', qs.some(x => x.d.kind === 'protect' && /airbend/.test(x.d.options[0])), qs.map(x => x.d.kind).join(','));
  check('the target is airbent', airbent(t.a, bear2) && !t.a.battlefield.includes(bear2));
});
T('Gyatso never airbends itself: "another creature"', () => {
  const { a, b, gy } = scene(); b.hand.push(inst(b, 'Murder')); a.battlefield.splice(a.battlefield.findIndex(x => x.card.name === 'Serra Angel'), 1);
  cast(b, 'Murder');
  check('Monk Gyatso is the only target Murder can pick, and is destroyed', !a.battlefield.includes(gy) && a.graveyard.some(i => i.card.name === 'Monk Gyatso'));
});
T('Venerated Rotpriest (the older ownTargeted trigger) still fires for your own spell, and now also for an opponent\'s spell', () => {
  const [a, b] = match2(); on(a); on(b); const rp = putOn(a, 'Venerated Rotpriest'), el = putOn(a, 'Llanowar Elves'); lands(a, 3, 'Forest'); lands(b, 6, 'Swamp');
  a.hand.push(inst(a, 'Giant Growth')); const p0 = a.poisonDealt || 0;
  cast(a, 'Giant Growth');
  check('own Giant Growth: the opponent gets a poison counter', (a.poisonDealt || 0) === p0 + 1, String(a.poisonDealt));
  b.hand.push(inst(b, 'Murder')); const p1 = a.poisonDealt || 0;
  cast(b, 'Murder');
  check('their Murder aimed at your creature also triggers Rotpriest', (a.poisonDealt || 0) === p1 + 1, String(a.poisonDealt));
});

// one check per call site: the other player's spell aimed at Serra Angel (hostile), and your own spell or ability aimed at your creature (a seated person answers yes)
const hostile = (name, extra, victim) => T(`hostile ${name}: Monk Gyatso's trigger takes Serra Angel away and the effect does nothing`, () => {
  const { a, b, angel } = scene(extra, victim); b.hand.push(inst(b, name)); lands(b, 3, 'Mountain'); lands(b, 2, 'Plains'); lands(b, 2, 'Island');
  const ev = cast(b, name);
  check(`${name}: ${angel.card.name} is airbent`, airbent(a, angel) && !a.battlefield.includes(angel), a.battlefield.map(x => x.card.name).join(',') + ' | ' + ev.filter(e => e.text).map(e => e.text).join(' | ').slice(0, 300));
  check(`${name}: the record says it became the target`, notes(ev, new RegExp(angel.card.name + ' becomes the target of ' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).length === 1);
});
for (const n of ['Murder', 'Swords to Plowshares', 'Unsummon', 'Dispatch']) { hostile(n); }
hostile('Act of Treason', undefined, 'Wurmcoil Engine');
hostile('Murder', { priority: false, abilityTargets: false });
const own = (name, setup) => T(`your own ${name}: a seated person who says yes airbends the creature it targets`, () => {
  const { a, b, angel } = scene(); a.hand.push(inst(a, name)); lands(a, 3, 'Mountain'); lands(a, 2, 'Island'); if (setup) setup(a);
  const qs = seated(a, (d) => d.kind === 'protect' && /airbend/.test(d.options[0]) ? d.options[0] : d.kind === 'target' && d.options ? d.options.find(o => o && o.card && o.card.name === 'Serra Angel') : undefined, () => { cast(a, name); });
  check(`${name}: the person was asked`, qs.some(x => x.d.kind === 'protect' && /airbend/.test(x.d.options[0])), qs.map(x => x.d.kind).join(','));
  check(`${name}: Serra Angel is airbent`, airbent(a, angel) && !a.battlefield.includes(angel), a.battlefield.map(x => x.card.name).join(','));
});
for (const n of ['Giant Growth', 'Cloudshift', "Tamiyo's Safekeeping"]) own(n);
T('Ram Through: both creatures are targets (your own, and theirs)', () => {
  const { a, b, angel } = scene(); a.hand.push(inst(a, 'Ram Through')); lands(a, 2, 'Forest'); const bear = putOn(b, 'Llanowar Elves');
  const qs = seated(a, (d) => d.kind === 'protect' && /airbend/.test(d.options[0]) ? d.options[0] : d.kind === 'target' && d.options ? d.options.find(o => o && o.card && o.card.name === 'Serra Angel') : undefined, () => { cast(a, 'Ram Through'); });
  check('Gyatso was asked about your creature', qs.some(x => x.d.kind === 'protect' && /airbend Serra Angel/.test(x.d.options[0])), qs.map(x => x.d.kind + ':' + (x.d.options && x.d.options[0])).join(','));
});
T('equip (the autopilot\'s own pass): the equip ability targets your creature; a person says yes and it is airbent instead of equipped', () => {
  const { a, angel } = scene(); const gr = putOn(a, 'Lightning Greaves');
  seated(a, (d) => d.kind === 'protect' && /airbend/.test(d.options[0]) ? d.options[0] : d.kind === 'target' && d.options ? d.options.find(o => o && o.card && o.card.name === 'Serra Angel') : undefined, () => { G.useAbilities(a); });
  check('Serra Angel was airbent by the equip', airbent(a, angel) || a.battlefield.some(x => x.card.name === 'Monk Gyatso' && a.exile.some(i => i.airbent)), a.battlefield.map(x => x.card.name + (x.attachedTo != null ? '*' : '')).join(',') + ' | ' + a.exile.map(i => i.card.name + (i.airbent ? '!' : '')).join(','));
  check('Lightning Greaves is not attached to an airbent creature', !a.battlefield.some(x => x.card.name === 'Lightning Greaves' && x.attachedTo != null && !a.battlefield.some(c => c.iid === x.attachedTo)));
});
T('an Aura spell (Rancor) targets the creature it enchants: airbent in response, the Aura goes to the graveyard', () => {
  const { a, angel } = scene(); a.hand.push(inst(a, 'Rancor')); lands(a, 2, 'Forest');
  seated(a, (d) => d.kind === 'protect' && /airbend/.test(d.options[0]) ? d.options[0] : d.kind === 'target' && d.options ? d.options.find(o => o && o.card && o.card.name === 'Serra Angel') : undefined, () => { cast(a, 'Rancor'); });
  check('Serra Angel is airbent', airbent(a, angel) && !a.battlefield.includes(angel));
  check('Rancor is not on the battlefield', !a.battlefield.some(x => x.card.name === 'Rancor'));
});
// the cards read through the event (a spell or ability an opponent controls, or any spell)
const two = (extra) => { const [a, b] = match2(); on(a, extra); on(b, extra); lands(b, 6, 'Swamp'); return { a, b }; };
T('Goldspan Dragon: "attacks or becomes the target of a spell": the Treasure comes when an opponent\'s spell targets it (it is still destroyed)', () => {
  const { a, b } = two(); const d = putOn(a, 'Goldspan Dragon'); b.hand.push(inst(b, 'Murder')); const tr0 = a.battlefield.filter(x => /Treasure/.test(x.card.name)).length;
  cast(b, 'Murder');
  check('a Treasure token was created', a.battlefield.filter(x => /Treasure/.test(x.card.name)).length === tr0 + 1, a.battlefield.map(x => x.card.name).join(','));
  check('Murder still destroyed the Dragon', !a.battlefield.includes(d) && a.graveyard.some(i => i.card.name === 'Goldspan Dragon'));
});
T('Giggling Skitterspike: targeted by a spell it deals damage equal to its power to each opponent', () => {
  const { a, b } = two(); putOn(a, 'Giggling Skitterspike'); lands(b, 3, 'Plains'); b.hand.push(inst(b, 'Swords to Plowshares')); const l0 = b.life;
  cast(b, 'Swords to Plowshares');
  check('the opponent lost 1 life (its power) as Swords targeted it', b.life === l0 - 1, `life ${l0} -> ${b.life}`);
});
T('Battle Mammoth: a permanent you control becomes the target of an opponent\'s spell: you draw a card (not for your own spell)', () => {
  const { a, b } = two(); putOn(a, 'Battle Mammoth'); const el = putOn(a, 'Llanowar Elves'); b.hand.push(inst(b, 'Murder')); a.library.unshift(inst(a, 'Mountain'), inst(a, 'Mountain')); const h0 = a.hand.length;
  cast(b, 'Murder');
  check('you drew a card', a.hand.length === h0 + 1, `${h0} -> ${a.hand.length}`);
  a.hand.push(inst(a, 'Giant Growth')); lands(a, 2, 'Forest'); const el2 = putOn(a, 'Llanowar Elves'); const h1 = a.hand.length;
  cast(a, 'Giant Growth');
  check('your own Giant Growth does not draw (the card is cast: -1)', a.hand.length === h1 - 1, `${h1} -> ${a.hand.length}`);
});
T('Bonecrusher Giant: targeted by a spell, it deals 2 damage to that spell\'s controller', () => {
  const { a, b } = two(); putOn(a, 'Bonecrusher Giant // Stomp'); b.hand.push(inst(b, 'Murder')); const l0 = b.life;
  cast(b, 'Murder');
  check('the caster took 2', b.life === l0 - 2, `${l0} -> ${b.life}`);
});
T('Thunderbreak Regent: a Dragon you control becomes the target of an opponent\'s spell: 3 damage to that player', () => {
  const { a, b } = two(); putOn(a, 'Thunderbreak Regent'); const gd = putOn(a, 'Goldspan Dragon'); b.hand.push(inst(b, 'Murder')); const l0 = b.life;
  const ev = cast(b, 'Murder');
  check('the caster took 3 (or 6 when it was Thunderbreak Regent itself: it is a Dragon too)', b.life === l0 - 3 || b.life === l0 - 6, `${l0} -> ${b.life}`);
});
T('in a pod (three players) the watcher of the player being targeted still sees it (podAlive leaves the player out)', () => {
  const a = bare(3), b = bare(4), c = bare(5); G.linkPod([a, b, c]); on(a); on(b); on(c);
  const gy = putOn(a, 'Monk Gyatso'), angel = putOn(a, 'Serra Angel'); lands(a, 4, 'Plains'); lands(b, 6, 'Swamp'); b.hand.push(inst(b, 'Murder')); G.podFocus(b, a);
  const ev = cast(b, 'Murder');
  check('Serra Angel is airbent in a pod too', airbent(a, angel) && !a.battlefield.includes(angel), a.battlefield.map(x => x.card.name).join(','));
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
