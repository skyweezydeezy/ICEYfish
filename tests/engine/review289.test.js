// PR #289 review findings (Codex, six P2s), each reproduced first and kept as a test:
//  1 scry/surveil with fewer cards than N still asks a seated person   2 Hazel cannot be paid with less life than its cost
//  3 Thieving Varmint's unused mana keeps its chosen colour and spending restriction   4 Pestermite on a tapped permanent fires no "becomes tapped" triggers
//  5 River of Tears is {U} again on the opponent's turn   6 Overwhelming Splendor removes Treasonous Ogre's mana ability
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js'), L = require('../../tools/engine/lib.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const real = n => { const c = L.db().byName.get(n); if (!c) throw new Error('no card ' + n); return Object.assign({}, c, { qty: 1 }); };
const PLAINS = { name: 'Plains', type_line: 'Basic Land — Plains', oracle_text: '{T}: Add {W}.', produced_mana: ['W'], mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], faces: [], layout: 'normal', qty: 20 };
const BEAR = { name: 'Test Bear', type_line: 'Creature — Bear', oracle_text: '', mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'], color_identity: ['G'], keywords: [], faces: [], layout: 'normal', qty: 1 };
const table = names => { const cs = names.map(real).concat([PLAINS, BEAR]), d1 = G.buildDeck(cs, []), d2 = G.buildDeck(cs, []); const p = G.newPod([d1, d2], [O, O], 5, ['a', 'b'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.floating = []; g.life = 20; g.opp.life = 20; }); return p; };
const card = (g, n) => g.deck.unique.find(c => c.name === n);
const putOn = (g, n, sick) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: card(g, n) }, {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const tokens = (g, n) => { G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: [], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' }, n, [], null); return g.battlefield.filter(q => q.token); };
const cost = (generic, pips) => ({ generic, pips: pips || [], x: 0 });
const spell = (g, n, foreign) => ({ iid: g.nextIid++, card: card(g, n), foreign: !!foreign });
const withFor = (g, inst, fn) => { g._payFor = inst; try { return fn(); } finally { g._payFor = null; } };
const seat = (g, p, fn, picks) => { D.seat(g); const as = []; let first = null; for (let guard = 0; guard < 12; guard++) { const r = D.attempt(p.games, 0, fn, as); if (r.done) return { done: true, q: first, as }; if (!first) first = r.ask; as.push({ sig: r.ask.sig, pick: picks && picks[as.length] != null ? picks[as.length] : 'auto' }); } return { done: false, q: first }; };

// ---- 1: scry / surveil with fewer cards than N
{ const SD = path.join(ROOT, 'goldfish', 'static', 'data', 'sets'), idx = {};
  for (const f of fs.readdirSync(SD)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SD, f), 'utf8')).cards || []) if (c.oracle_text !== undefined && !idx[c.name]) idx[c.name] = c; }
  const NAMES = ['Serra Angel', 'Sol Ring', 'Jace Beleren', 'Plains'], deck = G.buildDeck(NAMES.map(n => Object.assign({}, idx[n], { qty: n === 'Plains' ? 30 : 1 })), []), by = n => deck.unique.find(c => c.name === n);
  const O2 = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, policy: {} };
  const asks = (type, nLib, n) => T(`${type} ${n} with ${nLib} card(s) left`, () => {
    const g = G.newGame(deck, O2, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.graveyard = []; g.exile = []; D.seat(g);
    g.library = ['Serra Angel', 'Sol Ring', 'Jace Beleren'].slice(0, nLib).map(c => ({ iid: g.nextIid++, card: by(c) }));
    const qs = []; D.resolveSync([g], 0, gs => { const ev = []; G.applyEffects(gs[0], [{ type, n }], null, ev, null); return ev; }, q => { qs.push(q); return 'auto'; });
    const arr = qs.filter(q => q.kind === 'arrange');
    check(`${type} ${n}, ${nLib} card(s): ${nLib ? 'the person is asked once, with ' + nLib + ' options' : 'no question'}`, nLib ? arr.length === 1 && arr[0].options.length === nLib : arr.length === 0, arr.map(q => q.options.length).join() || 'no arrange question'); });
  asks('scry', 2, 3); asks('surveil', 2, 3); asks('scry', 1, 2); asks('scry', 0, 2); asks('surveil', 0, 2);
}
// ---- 2: Hazel needs the life
T('Hazel', () => {
  { const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); tokens(g, 1); g.life = 1; let n = 'x';
    seat(g, p, gs => { n = G.pay(gs[0], cost(1)); return n; }, []); check('person at 1 life: Hazel (2 life) cannot be activated', n === null && g.life === 1, n + ' life ' + g.life); }
  { const p = table(['Hazel of the Rootbloom']), g = p.games[0]; putOn(g, 'Hazel of the Rootbloom'); tokens(g, 1); g.life = 2; let n = 'x';
    seat(g, p, gs => { n = G.pay(gs[0], cost(1)); return n; }, []); check('person at exactly 2 life may pay it (down to 0)', n === 1 && g.life === 0, n + ' life ' + g.life); }
});
// ---- 3: Thieving Varmint's leftover
T('Varmint', () => {
  const p = table(['Thieving Varmint']), g = p.games[0]; putOn(g, 'Thieving Varmint'); const theirs = spell(g, 'Test Bear', true);
  const n = withFor(g, theirs, () => G.pay(g, cost(0, [['U']]))), f = g.floating[0];
  check('Varmint: {U} paid, one mana left over', n === 1 && g.floating.length === 1, n + ' floating ' + g.floating.length);
  check('...the leftover is {U} only, not any colour', f && f.colors.size === 1 && f.colors.has('U'), f && [...f.colors].join(''));
  check('...it cannot pay {R} for a spell you do not own', withFor(g, theirs, () => G.pay(g, cost(0, [['R']]))) === null);
  check('...nor anything of your own', withFor(g, spell(g, 'Test Bear'), () => G.pay(g, cost(0, [['U']]))) === null && withFor(g, spell(g, 'Test Bear'), () => G.pay(g, cost(1))) === null);
  check('...but it still pays {U} for a spell you do not own', withFor(g, theirs, () => G.pay(g, cost(0, [['U']]))) === 1 && g.floating.length === 0);
  const q = table(['Thieving Varmint']), h = q.games[0]; putOn(h, 'Thieving Varmint'); withFor(h, spell(h, 'Test Bear', true), () => G.pay(h, cost(1)));
  check('Varmint: {1} paid: the leftover may still be any one colour', h.floating.length === 1 && h.floating[0].colors.size === 5 && h.floating[0].restrict, h.floating.length && [...h.floating[0].colors].join(''));
});
// ---- 5: River of Tears on the other player's turn
T('River of Tears', () => {
  const p = table(['River of Tears']), g = p.games[0]; putOn(g, 'River of Tears');
  G.linkMatch ? 0 : 0; const m = g.match || g; m.seq = 10; g.landsPlayedThisTurn = 1; g.landSeq = 10; const mine = G.allUnits(g)[0].colors;
  m.seq = 11;          // the opponent's turn began: this player's count is stale (only reset when its own turn begins)
  const theirs = G.allUnits(g)[0].colors;
  check('River of Tears: {B} on the turn a land was played, {U} on the next player\'s turn', mine.size === 1 && mine.has('B') && theirs.size === 1 && theirs.has('U'), [...mine] + ' / ' + [...theirs]);
});
// ---- 6: Overwhelming Splendor over Treasonous Ogre
T('Treasonous Ogre', () => {
  const p = table(['Treasonous Ogre', 'Overwhelming Splendor', 'Llanowar Elves']), g = p.games[0]; putOn(g, 'Treasonous Ogre'); const el = putOn(g, 'Llanowar Elves'); g.life = 20;
  const before = G.manaUnits(g).length; putOn(g.opp, 'Overwhelming Splendor');
  const after = G.manaUnits(g).filter(u => u.src && u.src.pseudo ? u.src.lifePay : false).length;
  check('Ogre makes mana before the Splendor', before >= 6, before);
  check("Overwhelming Splendor removes the Ogre's life-payment mana (and Llanowar Elves', as before)", G.manaUnits(g).length === 0 && after === 0 && el, G.manaUnits(g).length);
});
// ---- 4: Pestermite tapping a tapped permanent
T('Pestermite', () => {
  const NAMES = ['Pestermite', 'Quest for Renewal', 'Wurmcoil Engine', 'Llanowar Elves', 'Island'];
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'frodo-loaded.json'), 'utf8'));
  const find = n => { const c = L.db().byName.get(n); return Object.assign({}, c, { qty: 1 }); };
  const deck = G.buildDeck(base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find)), base.tokens), by = n => deck.unique.find(c => c.name === n);
  const O3 = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  const bare = seed => { const g = G.newGame(deck, O3, seed); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
  const put = (g, n, tapped) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
  const run = tgtName => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
    for (let i = 0; i < 4; i++) put(a, 'Island'); const quest = put(a, 'Quest for Renewal'), wurm = put(a, 'Wurmcoil Engine', true), elves = put(a, 'Llanowar Elves'); const t = tgtName === 'wurm' ? wurm : elves;
    a.hand.push({ iid: a.nextIid++, card: by('Pestermite') }); const q0 = (quest.other && quest.other.quest) || 0;
    a.ask = (gg, d) => { const q = D.question(gg, d); if (d.kind === 'mode') return d.options.find(o => o.mode === 'tap'); if (d.kind === 'target' && d.what === 'tapUntap') return t; };
    try { const ev = G.castCard(a, a.hand.find(x => x.card.name === 'Pestermite')) || []; try { G.settle(a, ev); } catch (e) {} } finally { a.ask = null; }
    return ((quest.other && quest.other.quest) || 0) - q0; };
  check('Pestermite tapping an already tapped creature: no Quest for Renewal counter', run('wurm') === 0, run('wurm'));
  check('...tapping an untapped creature still adds one', run('elves') === 1, run('elves'));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
