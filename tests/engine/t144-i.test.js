// T-144 group I: equip, The One Ring, Necropotence, Fauna Shaman and Deathrite Shaman activate onto the stack: the cost is paid first, the effect resolves after the opponent had priority.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Skullclamp', 'The One Ring', 'Necropotence', 'Fauna Shaman', 'Deathrite Shaman', 'Forest', 'Swamp', 'Hullbreaker Horror', 'Redirect Lightning', 'Murder', 'Lightning Bolt', 'Wurmcoil Engine', 'Serra Angel', 'Shivan Dragon', 'Mountain', 'Swamp', 'Island', 'Sol Ring', 'Llanowar Elves', 'Young Pyromancer', 'Ajani, the Greathearted'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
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
const on = (x) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); };
const idxOf = (g, p, re) => G.abilityMenu(g, p).findIndex(x => x.ok && re.test(x.label));
// scene: setup(a) returns the permanent; observe(a) reads state when the opponent is asked; after(a) checks the end state
const scene = (name, re, setup, observe, before, after) => T(name, () => {
  const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); a.turn = 6; a.activeTurn = true; b.activeTurn = false;
  const p = setup(a), i = idxOf(a, p, re); check(name + ': the ability is offered', i >= 0, JSON.stringify(G.abilityMenu(a, p).map(x => x.label + '|' + x.ok)));
  if (i < 0) return; let seen = null; const b0 = before(a);
  seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = observe(a); return undefined; }, () => { G.useAbility(a, p, i); });
  check(name + ': the opponent was asked at the stack step, cost paid and effect not yet done', !!seen && seen.ok, JSON.stringify(seen));
  check(name + ': the effect happened afterwards', after(a, b0), '');
  check(name + ': the stack is empty afterwards', (a.match.stack || []).length === 0);
  // priority off: one piece
  const [a2, b2] = match2(); a2.opts.priority = false; b2.opts.priority = false; lands(b2, 3, 'Mountain'); b2.hand.push(inst(b2, 'Lightning Bolt')); a2.turn = 6; a2.activeTurn = true; b2.activeTurn = false;
  const p2 = setup(a2), j = idxOf(a2, p2, re), c0 = before(a2);
  const qs = seated(b2, null, () => { G.useAbility(a2, p2, j); });
  check(name + ' (priority off): no question, effect done', qs.filter(x => x.d.kind === 'priority').length === 0 && after(a2, c0), '');
});
const tapped = g => g.battlefield.filter(q => q.asLand && q.tapped).length;

scene('Equip (Skullclamp)', /^Equip/, a => { lands(a, 2, 'Mountain'); putOn(a, 'Serra Angel'); return putOn(a, 'Skullclamp'); },
  a => { const c = a.battlefield.find(q => q.card.name === 'Skullclamp'), cr = a.battlefield.find(q => q.card.name === 'Serra Angel'); return { ok: c.attachedTo == null && tapped(a) >= 1 }; },
  a => 0, a => { const c = a.battlefield.find(q => q.card.name === 'Skullclamp'), cr = a.battlefield.find(q => q.card.name === 'Serra Angel'); return c.attachedTo === cr.iid; });
scene('The One Ring', /burden/, a => putOn(a, 'The One Ring'),
  a => { const r = a.battlefield.find(q => q.card.name === 'The One Ring'); return { ok: r.tapped && !r.burden }; },
  a => a.hand.length, (a, h) => a.battlefield.find(q => q.card.name === 'The One Ring').burden === 1 && a.hand.length === h + 1);
scene('Necropotence', /^Pay 1 life/, a => putOn(a, 'Necropotence'),
  a => ({ ok: a.life === 39 && a.hand.length === 0 }),
  a => a.life, (a, l) => a.life === l - 1 && a.hand.length === 0 && (a.necroHold || []).length === 1);   // CT49: the card is exiled face down until the end step
scene('Fauna Shaman', /^Discard a creature card/, a => { lands(a, 1, 'Forest'); a.hand.push(inst(a, 'Shivan Dragon')); a.library.unshift(inst(a, 'Serra Angel')); return putOn(a, 'Fauna Shaman'); },
  a => ({ ok: a.hand.length === 0 && a.graveyard.length === 1 && !a.hand.some(i => i.card.name === 'Serra Angel') }),
  a => 0, a => a.hand.length === 1 && a.hand[0].card.a.isCreature);
scene('Deathrite Shaman (gain 2)', /you gain 2 life/, a => { lands(a, 1, 'Forest'); a.graveyard.push(inst(a, 'Llanowar Elves')); return putOn(a, 'Deathrite Shaman'); },
  a => ({ ok: a.graveyard.length === 1 && a.exile.length === 0 && a.life === 40 }),
  a => a.life, (a, l) => a.life === l + 2 && a.exile.length === 1);
T('Deathrite Shaman: the mana ability does not use the stack', () => {
  const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); a.graveyard.push(inst(a, 'Mountain'));
  const p = putOn(a, 'Deathrite Shaman'), i = idxOf(a, p, /add one mana/); const f0 = a.floating.length;
  const qs = seated(b, null, () => { G.useAbility(a, p, i); });
  check('mana ability: no priority question, mana added', qs.filter(x => x.d.kind === 'priority').length === 0 && a.floating.length === f0 + 1, a.floating.length);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
