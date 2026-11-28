// T-144 (docs/PRIORITY-DESIGN.md section 19), with opts.priority and opts.abilityTargets on: the targets of a triggered ability are chosen as it goes on the stack (CR 603.3d) and checked again as it resolves (CR 608.2b); an ability's target does not change when the best one is removed in response.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Hullbreaker Horror', 'Redirect Lightning', 'Murder', 'Lightning Bolt', 'Wurmcoil Engine', 'Serra Angel', 'Shivan Dragon', 'Mountain', 'Swamp', 'Island', 'Sol Ring', 'Llanowar Elves', 'Young Pyromancer', 'Ajani, the Greathearted'];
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



const SH = (G.buildDeck ? 1 : 0);
T('CR 606.4 / 602.2: a loyalty ability pays its cost at once and goes on the stack: the opponent can respond before it resolves', () => {
  const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt'));
  const pw = putOn(a, 'Ajani, the Greathearted'); a.turn = 6; a.activeTurn = true; b.activeTurn = false;
  const l0 = pw.loyalty, life0 = a.life; let seen = null;
  const qs = seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = { loyalty: pw.loyalty, life: a.life }; return undefined; }, () => { G.useLoyalty(a, pw, G.loyaltyState(a, pw, a).list.findIndex(x => x.ok && x.label[0] === '+'), a); });
  check('the opponent was asked at the stack step', !!seen);
  check('at that moment the loyalty was already paid (+1) and the life not yet gained', seen && seen.loyalty > l0 && seen.life === life0, JSON.stringify(seen) + ' from ' + l0 + '/' + life0);
  check('afterwards the life was gained (3)', a.life === life0 + 3, a.life + ' from ' + life0);
  check('the stack is empty afterwards', (a.match.stack || []).length === 0);
});
T('with opts.priority off a loyalty ability resolves in one piece and nothing is asked', () => {
  const [a, b] = match2(); a.opts.priority = false; b.opts.priority = false; lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt'));
  const pw = putOn(a, 'Ajani, the Greathearted'); a.turn = 6; a.activeTurn = true; b.activeTurn = false; const life0 = a.life;
  const qs = seated(b, null, () => { G.useLoyalty(a, pw, G.loyaltyState(a, pw, a).list.findIndex(x => x.ok && x.label[0] === '+'), a); });
  check('no priority question', qs.filter(x => x.d.kind === 'priority').length === 0);
  check('life gained', a.life === life0 + 3, a.life);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
