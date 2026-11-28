// T-144 group M: the autopilot's own activations (deckAbilities, preAbilities) pay their cost at once and put the effect on the stack (CR 602.2): a seated opponent holding a spell is asked at the stack step, with the cost paid and the effect not yet done.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Hullbreaker Horror', 'Redirect Lightning', 'Murder', 'Lightning Bolt', 'Wurmcoil Engine', 'Serra Angel', 'Shivan Dragon', 'Mountain', 'Swamp', 'Island', 'Sol Ring', 'Llanowar Elves', 'Young Pyromancer', 'Mikaeus, the Lunarch', 'Syr Ginger, the Meal Ender', 'Cauldron of Souls', 'Kiki-Jiki, Mirror Breaker'];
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
const on = (x, extra) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }, extra || {}); };




const scene = (name, card, setup, costSeen, effectDone, opts) => {
  T(name + ': the cost is paid when the opponent is asked, the effect comes after', () => {
    const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); a.activeTurn = true; b.activeTurn = false;
    const ctx = setup(a, b); let seen = null;
    seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = costSeen(a, b, ctx); return undefined; }, () => { G.useAbilities(a, []); });
    check(name + ': the opponent was asked at the stack step', !!seen);
    check(name + ': at that moment the cost was paid and the effect not yet done', seen && seen.ok, JSON.stringify(seen));
    check(name + ': afterwards the effect happened', effectDone(a, b, ctx));
    check(name + ': the stack is empty afterwards', (a.match.stack || []).length === 0);
  });
  T(name + ': with opts.priority off it resolves in one piece and nothing is asked', () => {
    const [a, b] = match2(); a.opts.priority = false; b.opts.priority = false; lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); a.activeTurn = true; b.activeTurn = false;
    const ctx = setup(a, b);
    const qs = seated(b, null, () => { G.useAbilities(a, []); });
    check(name + ': no priority question', qs.filter(x => x.d.kind === 'priority').length === 0);
    check(name + ': effect done', effectDone(a, b, ctx));
  });
};

// Mikaeus, the Lunarch (deckAbilities): {T}: a +1/+1 counter on itself
scene('Mikaeus', 'Mikaeus, the Lunarch', (a) => { const p = putOn(a, 'Mikaeus, the Lunarch'); p.counters = 0; return { p }; },
  (a, b, c) => ({ ok: c.p.tapped === true && (c.p.counters || 0) === 0 }), (a, b, c) => (c.p.counters || 0) === 1);
// Syr Ginger (deckAbilities): sacrifice cost, life gained by its power
scene('Syr Ginger', 'Syr Ginger, the Meal Ender', (a) => { lands(a, 4, 'Mountain'); const p = putOn(a, 'Syr Ginger, the Meal Ender'); a.life = 8; p.counters = 3; return { p, life0: a.life }; },
  (a, b, c) => ({ ok: !a.battlefield.includes(c.p) && a.life === c.life0 }), (a, b, c) => a.life > c.life0 && !a.battlefield.includes(c.p));
// Cauldron of Souls (preAbilities): tap cost, persist after
scene('Cauldron of Souls', 'Cauldron of Souls', (a) => { const p = putOn(a, 'Cauldron of Souls'); const q = putOn(a, 'Young Pyromancer'); a.combatDone = false; return { p, q }; },
  (a, b, c) => ({ ok: c.p.tapped === true && !G.hasKw(a, c.q, 'persist') }), (a, b, c) => G.hasKw(a, c.q, 'persist'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
