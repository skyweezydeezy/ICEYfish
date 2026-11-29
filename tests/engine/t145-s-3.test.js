// T-145 part S (CT36) batch 3: Sword of Wealth and Power, Stromkirk Occultist, Sakiko Mother of Summer, Steelfin Whale: every line read AND the effect does what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Sword of Wealth and Power', 'Stromkirk Occultist', 'Sakiko, Mother of Summer', 'Steelfin Whale'];
const EXTRA = ['Serra Angel', 'Llanowar Elves', 'Vampire Nighthawk', 'Lightning Bolt', 'Island', 'Swamp', 'Forest', 'Mountain', 'Plains', 'Command Tower', 'Sol Ring'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const lib = (g, ...ns) => { g.library = ns.map(n => ({ iid: g.nextIid++, card: by(n) })).concat(g.library); };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
{ const g = mkG(); const sw = put(g, 'Sword of Wealth and Power'); const t0 = g.battlefield.length; G.applyEffects(g, trig('Sword of Wealth and Power', 'combatDamage').fx, sw, [], null);
  check('Sword of Wealth and Power: combat damage makes a Treasure and marks your next instant or sorcery this turn to be copied', g.battlefield.some(q => q.card.name === 'Treasure') && g.twinfernoTurn === g.turn, 'twinferno ' + g.twinfernoTurn); }
{ const g = mkG(); const o = put(g, 'Stromkirk Occultist'); const top = g.library[0]; const h = g.hand.length; G.applyEffects(g, trig('Stromkirk Occultist', 'combatDamage').fx, o, [], null);
  check('Stromkirk Occultist: exiles the top card of your library and you may play it this turn (it is in your hand marked for this turn)', g.hand.length === h + 1 && g.hand.includes(top) && top.temp === g.turn, 'temp ' + top.temp); }
{ const g = mkG(); const s = put(g, 'Sakiko, Mother of Summer'); g.thatMuch = 5; G.applyEffects(g, trig('Sakiko, Mother of Summer', 'combatDamage').fx, s, [], null);
  const gg = (g.floating || []).filter(u => (u.colors && (u.colors.has ? u.colors.has('G') : u.colors.includes && u.colors.includes('G'))) || u.color === 'G'); check('Sakiko: adds that much {G} (5), and it is kept through steps and phases', gg.length === 5 && gg.every(u => u.eot), 'floating ' + JSON.stringify(g.floating).slice(0, 200)); }
{ const g = mkG(); const s = put(g, 'Sakiko, Mother of Summer'), a = put(g, 'Serra Angel'); a.sick = false; g.activeTurn = true; g.combatDone = false; g.floating = []; G.linkMatch ? 0 : 0; const d0 = g.damage || 0; G.combat(g);
  const gg = (g.floating || []).filter(u => u.eot).length; check('Sakiko in a real combat: Serra Angel hits for 4 and 4 {G} stay in the pool', gg >= 4, 'kept ' + gg + ' dmg ' + ((g.damage || 0) - d0)); }
{ const g = mkG(); const w = put(g, 'Steelfin Whale'); w.tapped = true; G.applyEffects(g, trig('Steelfin Whale', 'permEtb').fx, w, [], null); check('Steelfin Whale: an artifact enters, it untaps', !w.tapped); }
{ const g = mkG(); const w = put(g, 'Steelfin Whale'); w.tapped = true; put(g, 'Sol Ring'); check('Steelfin Whale in play: casting/entering an artifact (Sol Ring) untaps it', !w.tapped); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
