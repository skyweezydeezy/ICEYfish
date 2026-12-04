// T-145 batch A: "you may pay / sacrifice / draw / discard ... If you do, ..." triggers read ok only because the cost or the choice is built (payThen, sacDo, mayDo).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Lifecrafter's Bestiary", 'Durable Handicraft', "Mind's Eye", 'Emperor Mihail II', 'Dawn of Hope', "Smuggler's Copter", 'Daring Saboteur', 'The Goose Mother', 'Formidable Speaker', 'Forest', 'Island', 'Plains', 'Sol Ring'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const i = { iid: g.nextIid++, card: by(n) }; g.lastCast = i; const p = G.enterWithTriggers(g, i, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const run = (g, n, p) => { const t = by(n).a.triggers.find(t => t.fx.some(f => ['payThen', 'sacDo', 'mayDo', 'discardFor'].includes(f.type))); G.applyEffects(g, t.fx, p, [], null); };

for (const n of NAMES.slice(0, 9)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }

{ const g = bare(); const p = put(g, "Lifecrafter's Bestiary"); const h = g.hand.length; run(g, "Lifecrafter's Bestiary", p);
  check('pay {G}: no mana, no card', g.hand.length === h, g.hand.length); }
{ const g = bare(); const p = put(g, "Lifecrafter's Bestiary"); const f = put(g, 'Forest'); const h = g.hand.length; run(g, "Lifecrafter's Bestiary", p);
  check('pay {G}: a Forest pays and a card is drawn', g.hand.length === h + 1 && f.tapped, g.hand.length + ' ' + f.tapped); }
{ const g = bare(); const p = put(g, "Dawn of Hope"); put(g, 'Forest'); const h = g.hand.length; run(g, 'Dawn of Hope', p);
  check('pay {2} with one land: nothing drawn', g.hand.length === h); }
{ const g = bare(); const p = put(g, "Daring Saboteur"); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const l = g.library.length; run(g, 'Daring Saboteur', p);
  check('loot: draws one and discards one', g.library.length === l - 1 && g.hand.length === 1 && g.graveyard.length === 1, g.library.length + ' ' + g.hand.length + ' ' + g.graveyard.length); }
{ const g = bare(); const p = put(g, 'The Goose Mother'); const h = g.hand.length; const food = () => g.battlefield.filter(q => q.card.name === 'Food').length; const f0 = food();
  run(g, 'The Goose Mother', p);
  check('Goose Mother sacrifices a Food and draws', f0 >= 1 && food() === f0 - 1 && g.hand.length === h + 1, f0 + ' ' + food() + ' ' + g.hand.length);
  while (food()) run(g, 'The Goose Mother', p); const h2 = g.hand.length; run(g, 'The Goose Mother', p);
  check('Goose Mother with no Food draws nothing', g.hand.length === h2); }
{ const g = bare(); const p = put(g, 'Formidable Speaker'); const h = g.hand.length; run(g, 'Formidable Speaker', p);
  check('Formidable Speaker with an empty hand finds nothing', g.hand.length === h); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
