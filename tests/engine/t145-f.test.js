// T-145 batch E (timed keywords) C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Martial Coup', 'Well of Lost Dreams', 'Reckless Impulse', "Wrenn's Resolve", 'Portal to Phyrexia', 'Serra Angel', 'Wurmcoil Engine', 'Forest', 'Island'];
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
for (const n of NAMES.slice(0, 5)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 50)).join(' | ') : ''), !bad.length); }
{ const [g] = duel(); const old = putIn(g, 'Wurmcoil Engine'); g.xValue = 5; G.applyEffects(g, mine(g, 'Martial Coup').a.spellFx, null, [], null);
  check('Martial Coup X=5: five Soldiers stay, the other creature dies', g.battlefield.filter(q => q.token && q.card.name === 'Soldier').length === 5 && !g.battlefield.includes(old), g.battlefield.map(q => q.card.name).join(',')); }
{ const [g] = duel(); const old = putIn(g, 'Wurmcoil Engine'); g.xValue = 4; G.applyEffects(g, mine(g, 'Martial Coup').a.spellFx, null, [], null);
  check('Martial Coup X=4: four Soldiers and no sweep', g.battlefield.filter(q => q.token && q.card.name === 'Soldier').length === 4 && g.battlefield.includes(old)); }
{ const [g] = duel(); const w = putIn(g, 'Well of Lost Dreams'); for (let i = 0; i < 4; i++) putIn(g, 'Forest'); const h = g.hand.length; g.thatMuch = 3; G.applyEffects(g, mine(g, 'Well of Lost Dreams').a.triggers.find(t => t.fx.some(f => f.type === 'payXDraw')).fx, w, [], null);
  check('Well of Lost Dreams: gained 3, paid 3, drew 3', g.hand.length === h + 3 && g.battlefield.filter(q => q.tapped).length === 3, g.hand.length - h); }
{ const [g] = duel(); const w = putIn(g, 'Well of Lost Dreams'); const h = g.hand.length; g.thatMuch = 3; G.applyEffects(g, mine(g, 'Well of Lost Dreams').a.triggers.find(t => t.fx.some(f => f.type === 'payXDraw')).fx, w, [], null);
  check('Well of Lost Dreams: no mana, no cards', g.hand.length === h); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
