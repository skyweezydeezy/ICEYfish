// T-145 batch E (timed keywords) C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Earthbender Ascension', 'Earth Rumble', "Titania's Command", 'Serra Angel', 'Wurmcoil Engine', 'Sol Ring', 'Forest', 'Island'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const run = (g, n, p) => { const t = by(n).a.triggers.find(t => t.fx.some(f => ['payThen', 'sacDo', 'mayDo', 'discardFor'].includes(f.type))); G.applyEffects(g, t.fx, p, [], null); };

const duel = () => { const pod = G.newPod([deck, G.buildDeck(cards, base.tokens)], [O, O], 5, ['you', 'them'], 0); pod.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.activeTurn = true; }); return pod.games; };
const mine = (g, n) => g.deck.unique.find(x => x.name === n);
const putIn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: mine(g, n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
for (const n of NAMES.slice(0, 3)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 50)).join(' | ') : ''), !bad.length); }
const oi = (g, n) => ({ iid: g.opp.nextIid++, card: g.opp.deck.unique.find(x => x.name === n) });
{ const [g] = duel(); const e = putIn(g, 'Earthbender Ascension'); const a = putIn(g, 'Serra Angel'); const fx = mine(g, 'Earthbender Ascension').a.triggers.find(t => t.kinds.includes('landfall') && t.fx.some(f => f.gainKw)).fx;
  e.other = {}; a.counters = 0; a.other = {}; const ctr = () => (a.counters || 0) + ((a.other && a.other['+1/+1']) || 0);
  for (let i = 0; i < 3; i++) G.applyEffects(g, fx, e, [], null); const c3 = ctr(), q3 = e.other && e.other.quest;
  G.applyEffects(g, fx, e, [], null);
  check('Earthbender Ascension: three quest counters give no +1/+1; the fourth does, with trample', q3 === 3 && c3 === 0 && ctr() === 1 && a.eotKw && a.eotKw.has('trample'), q3 + ' ' + c3 + ' ' + ctr()); }
{ const [g] = duel(); g.opp.graveyard = [oi(g, 'Forest'), oi(g, 'Forest'), oi(g, 'Sol Ring')]; const l0 = g.life; G.applyEffects(g, mine(g, "Titania's Command").a.spellFx.flatMap(f => f.type === 'modal' ? f.modes[0] : [f]), null, [], null);
  check("Titania's Command: their graveyard is exiled and you gain 3", g.opp.graveyard.length === 0 && g.life === l0 + 3, g.life - l0); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
