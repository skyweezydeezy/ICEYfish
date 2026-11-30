// Teach ct41: Omnath, Locus of the Void. "Omnath gets +1/+1 for each unspent mana you have." (a static bonus read from the pool, g.floating, one unit per mana),
// "If you would lose unspent mana, that mana becomes colorless instead." (the pool never empties: what would be lost stays as {C}), Landfall: add {C}{C}.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const all = {}; for (const f of fs.readdirSync(D)) { if (f === 'index.json') continue; for (const c of (JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).cards || [])) if (!c.ref) all[c.name] = c; }
const find = (n, q) => { if (!all[n]) throw new Error('not in the database: ' + n); return Object.assign({}, all[n], { qty: q || 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const NM = 'Omnath, Locus of the Void';
const deck = G.buildDeck([find(NM), find('Mountain', 10), find('Forest', 10)], []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const fresh = () => { const g = G.newGame(deck, O, 3); g.turn = 5; g.hand = []; g.battlefield = []; g.command = []; g.graveyard.length = 0; g.exile = []; g.library = []; for (let k = 0; k < 12; k++) g.library.push({ iid: g.nextIid++, card: by('Mountain') }); G.touch(g); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.enteredTurn = g.turn - 1; G.flushLeaves(g, []); return p; };
const unit = cols => ({ src: null, colors: new Set(cols), floating: true });

// every line reads ok (not unread, not neutral)
{ const lines = (by(NM).a.coverage || []).map(l => l.status + ': ' + (l.text || l.line || '')); const bad = (by(NM).a.coverage || []).filter(l => l.status !== 'ok');
  check('every rules line of Omnath reads ok', (by(NM).a.coverage || []).length >= 3 && bad.length === 0, lines.join(' | ')); }
// the bonus follows the pool, in power and toughness
{ const g = fresh(); const o = put(g, NM); g.floating = [];
  const p0 = G.powerOf(g, o), t0 = G.toughnessOf(g, o);
  check('no unspent mana: a plain 6/6', p0 === 6 && t0 === 6, p0 + '/' + t0);
  g.floating = [unit(['R']), unit(['G']), unit(['C'])]; G.touch(g);
  check('three unspent mana: 9/9', G.powerOf(g, o) === 9 && G.toughnessOf(g, o) === 9, G.powerOf(g, o) + '/' + G.toughnessOf(g, o));
  g.floating.push(unit(['U'])); G.touch(g);
  check('mana added: bigger (10/10)', G.powerOf(g, o) === 10 && G.toughnessOf(g, o) === 10, G.powerOf(g, o));
  g.floating.pop(); g.floating.pop(); G.touch(g);
  check('mana spent: smaller (8/8)', G.powerOf(g, o) === 8 && G.toughnessOf(g, o) === 8, G.powerOf(g, o)); }
// the pool does not empty at the end of a step; what would be lost becomes colorless
{ const g = fresh(); const o = put(g, NM); g.floating = [unit(['R']), unit(['G']), unit(['U'])]; G.emptyPool(g);
  check('end of a step: the three mana stay', g.floating.length === 3, g.floating.length);
  check('...and they are now colorless', g.floating.every(u => u.colors.size === 1 && u.colors.has('C')), g.floating.map(u => [...u.colors].join('')).join(','));
  check('...so Omnath stays 9/9', G.powerOf(g, o) === 9 && G.toughnessOf(g, o) === 9, G.powerOf(g, o));
  g.floating.push(unit(['R'])); G.emptyPool(g, true);
  check('end of the turn too: nothing lost', g.floating.length === 4 && g.floating.every(u => u.colors.has('C')), g.floating.length);
  const fl = G.floatingLoss(g); check('floatingLoss warns of nothing', !fl || !fl.n, JSON.stringify(fl)); }
// without Omnath the pool empties as before
{ const g = fresh(); g.floating = [unit(['R']), unit(['G'])]; G.emptyPool(g); check('no Omnath: the pool empties', g.floating.length === 0); }
// state-based actions use the current value: lethal damage at 6 toughness with no mana, survives with mana, dies when it is spent
{ const g = fresh(); const o = put(g, NM); o.dmg = 7; g.floating = [unit(['C']), unit(['C']), unit(['C'])]; G.touch(g); G.sba(g, []);
  check('7 damage on a 9-toughness Omnath (3 unspent mana): it survives', g.battlefield.includes(o), g.battlefield.length);
  g.floating = []; G.touch(g); G.sba(g, []);
  check('the mana is spent: 7 damage is lethal on a 6-toughness Omnath', !g.battlefield.includes(o)); }
// Landfall adds {C}{C}, which Omnath counts at once
{ const g = fresh(); const o = put(g, NM); g.floating = []; G.touch(g); const before = g.floating.length;
  const l = { iid: g.nextIid++, card: by('Mountain') }; G.enterWithTriggers(g, l, {}, []); G.flushLeaves(g, []);
  check('landfall adds {C}{C} and Omnath grows by 2', g.floating.length - before === 2 && G.powerOf(g, o) === 8, g.floating.length + ' ' + G.powerOf(g, o)); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
