// T-145 batch E (timed keywords) C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Zealous Conscripts', 'Clown Car', 'Torment of Hailfire', 'Expropriate', 'Serra Angel', 'Wurmcoil Engine', 'Sol Ring', 'Forest', 'Island'];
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
{ const [g] = duel(); const z = putIn(g, 'Zealous Conscripts'); const w = G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []); g.combatDone = false;
  G.applyEffects(g, mine(g, 'Zealous Conscripts').a.triggers.find(t => t.fx.some(f => f.type === 'threaten')).fx, z, [], null);
  check('Zealous Conscripts: gains control of their Wurmcoil Engine, untapped, with haste until end of turn', g.battlefield.includes(w) && !w.tapped && w.eotKw && w.eotKw.has('haste') && w.returnEot === true); }
{ const [g] = duel(); const car = putIn(g, 'Clown Car'); g.xValue = 10; G.applyEffects(g, mine(g, 'Clown Car').a.triggers.find(t => t.fx.some(f => f.type === 'clownDice')).fx, car, [], null);
  const robots = g.battlefield.filter(q => q.token && q.card.name === 'Clown Robot').length; const ctr = (car.counters || 0) + ((car.other && car.other['+1/+1']) || 0);
  check('Clown Car X=10: every die gives a Clown Robot or a counter (10 in all)', robots + ctr >= 10 && robots > 0, robots + ' robots, ' + ctr + ' counters'); }
{ const [g] = duel(); g.opp.hand = []; g.opp.battlefield = []; const l0 = g.opp.life; g.xValue = 2; G.applyEffects(g, mine(g, 'Torment of Hailfire').a.spellFx, null, [], null);
  check('Torment of Hailfire X=2, nothing to give up: they lose 6', g.opp.life === l0 - 6, g.opp.life); }
{ const [g] = duel(); g.opp.hand = [oi(g, 'Forest'), oi(g, 'Forest')]; g.opp.battlefield = []; const l0 = g.opp.life; g.xValue = 2; G.applyEffects(g, mine(g, 'Torment of Hailfire').a.spellFx, null, [], null);
  check('Torment of Hailfire X=2 with two cards in hand: they discard both and lose no life', g.opp.hand.length === 0 && g.opp.life === l0, g.opp.hand.length + ' ' + g.opp.life); }
{ const bad = by('Expropriate').a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check('Expropriate: every line ok or neutral' + bad.map(r => ' ' + r.text.slice(0, 40)).join(''), !bad.length && by('Expropriate').a.selfExile === true);
  const [g] = duel(); G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []); G.applyEffects(g, mine(g, 'Expropriate').a.spellFx, null, [], null);
  check('Expropriate: two time votes (you and the opponent with a nonland permanent) = two extra turns', g.extraTurns === 2, g.extraTurns); }
{ const [g] = duel(); g.opp.battlefield = []; G.enterWithTriggers(g.opp, { iid: g.opp.nextIid++, card: g.opp.deck.unique.find(x => x.name === 'Forest') }, {}, []); G.applyEffects(g, mine(g, 'Expropriate').a.spellFx, null, [], null);
  check('Expropriate: an opponent with only a land votes money, and you gain control of it', g.extraTurns === 1 && g.battlefield.some(q => q.card.name === 'Forest') && !g.opp.battlefield.length, g.extraTurns); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
