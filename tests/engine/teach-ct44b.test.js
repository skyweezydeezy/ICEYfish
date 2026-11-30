// CT44b: Deathbringer Liege, "Whenever you cast a black spell, you may destroy target creature if it's tapped." An untapped creature is no legal target:
// the autopilot picks the best TAPPED creature, a person's target list shows only tapped creatures, none tapped = nothing is destroyed.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SETS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets'), real = {};
for (const f of fs.readdirSync(SETS)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SETS, f), 'utf8')).cards) if (!c.ref && c.oracle_text !== undefined && !real[c.name]) real[c.name] = c; }
const card = (name, p, t) => ({ name, type_line: 'Creature — Bear', oracle_text: '', mana_cost: '{' + (p + t) + '}', cmc: p + t, colors: [], color_identity: [], keywords: [], power: '' + p, toughness: '' + t, qty: 1, rarity: 'common' });
const cards = [Object.assign({ qty: 1 }, real['Deathbringer Liege']), card('Small', 1, 1), card('Big', 6, 6), card('Mid', 3, 3), Object.assign({}, real['Swamp'] || card('Swamp', 0, 0), { qty: 20 })];
const deck = G.buildDeck(cards, []); const by = n => deck.unique.find(c => c.name === n);
let pass = 0, fail = 0; const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const bare = s => { const g = G.newGame(deck, O, s); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = []; return g; };
const put = (g, n, tapped) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = !!tapped; return p; };
const fx = () => by('Deathbringer Liege').a.triggers.find(t => t.fx.some(f => f.type === 'removal')).fx;
const setup = (tappedNames) => { const g = bare(3), b = bare(4); G.linkMatch(g, b); g.activeTurn = true; b.activeTurn = false; const li = put(g, 'Deathbringer Liege'); const ps = {}; for (const n of ['Small', 'Big', 'Mid']) ps[n] = put(b, n, tappedNames.includes(n)); return { g, b, li, ps }; };
check('the destroy effect is marked tapped-only', fx().some(f => f.type === 'removal' && f.tapped === true), JSON.stringify(fx()));
{ const { g, b, li, ps } = setup(['Small', 'Mid']); G.applyEffects(g, fx(), li, [], null); G.flushLeaves(g, []); G.flushLeaves(b, []);
  const left = b.battlefield.map(q => q.card.name).sort().join();
  check('autopilot: the best TAPPED creature (Mid) dies, the untapped Big survives', left === 'Big,Small', left); }
{ const { g, b, li } = setup([]); G.applyEffects(g, fx(), li, [], null); G.flushLeaves(b, []);
  check('no tapped creature: nothing is destroyed', b.battlefield.length === 3, b.battlefield.length); }
{ const { g, b, li } = setup(['Small', 'Mid']); const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push(d); return undefined; };
  try { G.applyEffects(g, fx(), li, [], null); } finally { g.ask = null; } G.flushLeaves(b, []);
  const t = qs.find(d => d.kind === 'target');
  check("a person's target list shows only tapped creatures", !t || t.options.every(q => q.tapped), t && t.options.map(q => q.card.name).join());
  check('...and Big (untapped) was not destroyed', b.battlefield.some(q => q.card.name === 'Big')); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
