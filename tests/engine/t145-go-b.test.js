// T-145 part C, batch B (Card teaching 18): costs paid for real (life, mana, a counter), exile-it-then, loot unless new, untap, reveal-and-draw.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mask of Griselbrand', 'Miara, Thorn of the Glade', 'Nevinyrral, Urborg Tyrant', 'Greenwarden of Murasa', 'Ingenious Prodigy', 'Moon-Circuit Hacker', 'Jeskai Ascendancy', 'Halana and Alena, Partners', 'Interpret the Signs', 'Light Up the Stage', 'Inspired Tinkering', 'Serra Angel', 'Forest', 'Sol Ring', 'Wrath of God', 'Heart-Piercer Manticore'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const trig = (n, type) => by(n).a.triggers.find(t => t.fx.some(f => f.type === type));
const lands = (g, k) => { for (let i = 0; i < k; i++) put(g, 'Forest'); };

for (const n of NAMES.slice(0, 11).concat(['Heart-Piercer Manticore'])) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }
{ const g = bare(); g.life = 20; const dead = put(g, 'Serra Angel'); const m = put(g, 'Mask of Griselbrand'); const h0 = g.hand.length; G.applyEffects(g, trig('Mask of Griselbrand', 'payThen').fx, m, [], dead);
  check('Mask of Griselbrand: pays life equal to the power (4) and draws that many', g.life === 16 && g.hand.length === h0 + 4, g.life + ' ' + (g.hand.length - h0)); }
{ const g = bare(); g.life = 3; const dead = put(g, 'Serra Angel'); const m = put(g, 'Mask of Griselbrand'); const h0 = g.hand.length; G.applyEffects(g, trig('Mask of Griselbrand', 'payThen').fx, m, [], dead);
  check('Mask of Griselbrand: cannot pay more life than you have (3 life, power 4): nothing', g.life === 3 && g.hand.length === h0); }
{ const g = bare(); g.life = 20; const m = put(g, 'Miara, Thorn of the Glade'); const h0 = g.hand.length; G.applyEffects(g, trig('Miara, Thorn of the Glade', 'payThen').fx, m, [], m);
  check('Miara with no mana: pays nothing and draws nothing', g.life === 20 && g.hand.length === h0);
  lands(g, 2); G.applyEffects(g, trig('Miara, Thorn of the Glade', 'payThen').fx, m, [], m);
  check('Miara with mana: pays {1} and 1 life, draws a card', g.life === 19 && g.hand.length === h0 + 1, g.life + ' ' + (g.hand.length - h0)); }
{ const g = bare(); const n = put(g, 'Nevinyrral, Urborg Tyrant'); put(g, 'Serra Angel'); G.applyEffects(g, trig('Nevinyrral, Urborg Tyrant', 'payThen').fx, n, [], n);
  check('Nevinyrral with no mana: nothing is destroyed', g.battlefield.some(q => q.card.name === 'Serra Angel'));
  put(g, 'Sol Ring'); lands(g, 1); G.applyEffects(g, trig('Nevinyrral, Urborg Tyrant', 'payThen').fx, n, [], n);
  check('Nevinyrral paid {1}: the Angel and the Sol Ring are destroyed, the Forest stays', !g.battlefield.some(q => q.card.name === 'Serra Angel' || q.card.name === 'Sol Ring') && g.battlefield.some(q => q.card.name === 'Forest')); }
{ const g = bare(); const gw = put(g, 'Greenwarden of Murasa'); const inst = gw.inst; g.battlefield.splice(g.battlefield.indexOf(gw), 1); g.graveyard.push(inst); g.graveyard.push({ iid: g.nextIid++, card: by('Mask of Griselbrand') });
  G.applyEffects(g, by('Greenwarden of Murasa').a.triggers.filter(t => t.kinds.includes('dies'))[0].fx, gw, [], gw);
  check('Greenwarden dies: it is exiled and a card returns', g.exile.includes(inst) && !g.graveyard.includes(inst) && g.hand.length === 1, g.exile.length + ' ' + g.hand.length); }
{ const g = bare(); const p = put(g, 'Ingenious Prodigy'); p.counters = 2; const h0 = g.hand.length; G.applyEffects(g, trig('Ingenious Prodigy', 'payThen').fx, p, [], p);
  check('Ingenious Prodigy: removes a counter and draws', p.counters === 1 && g.hand.length === h0 + 1);
  p.counters = 0; G.applyEffects(g, trig('Ingenious Prodigy', 'payThen').fx, p, [], p); check('Ingenious Prodigy without a counter: nothing', g.hand.length === h0 + 1 && p.counters === 0); }
{ const g = bare(); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const p = put(g, 'Moon-Circuit Hacker'); p.enteredTurn = g.turn; const h0 = g.hand.length; G.applyEffects(g, trig('Moon-Circuit Hacker', 'mayDo').fx, p, [], null);
  check('Moon-Circuit Hacker entered this turn: draws, no discard', g.hand.length === h0 + 1 && g.graveyard.length === 0, g.hand.length + ' ' + g.graveyard.length);
  p.enteredTurn = 1; G.applyEffects(g, trig('Moon-Circuit Hacker', 'mayDo').fx, p, [], null);
  check('Moon-Circuit Hacker from an earlier turn: draws and discards', g.hand.length === h0 + 1 && g.graveyard.length === 1, g.hand.length + ' ' + g.graveyard.length); }
{ const g = bare(); const a = put(g, 'Serra Angel'); a.tapped = true; const t = by('Jeskai Ascendancy').a.triggers.find(t => t.fx.some(f => f.type === 'pumpAll')); G.applyEffects(g, t.fx, put(g, 'Jeskai Ascendancy'), [], null);
  check('Jeskai Ascendancy: untaps your creatures', a.tapped === false); }
{ const g = bare(); const h = put(g, 'Halana and Alena, Partners'); const a = put(g, 'Serra Angel'); G.applyEffects(g, trig('Halana and Alena, Partners', 'counters').fx, h, [], null);
  check('Halana and Alena: the other creature gets counters and haste until end of turn', a.counters >= 1 && a.eotKw && a.eotKw.has('haste'), a.counters + ' ' + (a.eotKw && [...a.eotKw])); }
{ const g = bare(); const top = g.library[0], mv = top.card.a.mv || 0, h0 = g.hand.length; G.applyEffects(g, by('Interpret the Signs').a.spellFx.filter(f => f.type === 'revealDrawMv'), null, [], null);
  check('Interpret the Signs: draws as many cards as the top card\'s mana value (' + mv + ')', g.hand.length - h0 === Math.min(mv, 30) && by('Interpret the Signs').a.spellFx.some(f => f.type === 'scry'), g.hand.length - h0); }
{ const g = bare(); const m = put(g, 'Heart-Piercer Manticore'); G.applyEffects(g, [{ type: 'token', n: 1, tapped: false, creature: true, p: 3, t: 3, colors: ['R'], subtypes: ['Beast'], keywords: [], artifact: false, name: 'Beast' }], null, [], null);
  const l0 = g.damage || 0; G.applyEffects(g, by('Heart-Piercer Manticore').a.triggers.find(t => t.fx.some(f => f.type === 'sacDo')).fx, m, [], null);
  const l1 = g.damage || 0;
  check('Heart-Piercer Manticore: sacrifices the Beast (power 3) and deals 3 damage', !g.battlefield.some(q => q.card.name === 'Beast') && l1 - l0 === 3, l0 + ' -> ' + l1); }
for (const n of ['Light Up the Stage', 'Inspired Tinkering']) check(n + ': exile the top cards, play them until the end of your next turn', by(n).a.spellFx.some(f => f.type === 'impulseOwn' && f.next));
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
