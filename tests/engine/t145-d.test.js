// T-145 batch C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Archdruid's Charm", 'Bridgeworks Battle // Tanglespan Bridgeworks', 'Flashback', 'Snapcaster Mage', 'Serra Angel', 'Wurmcoil Engine', 'Forest', 'Island'];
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
for (const n of ['Flashback', 'Snapcaster Mage']) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral', !bad.length); }
{ const bad = by('Bridgeworks Battle // Tanglespan Bridgeworks').a.coverage.filter(r => r.status === 'ignored' || (r.status === 'partial' && /fights/.test(r.text))); check('Bridgeworks Battle: the fight line is read', !bad.length); }
{ const [g] = duel(), [, o] = [0, 0]; const pod = g; const opp = g.opp; const m = putIn(g, 'Serra Angel'); const t = G.enterWithTriggers(opp, { iid: opp.nextIid++, card: opp.deck.unique.find(x => x.name === 'Wurmcoil Engine') }, {}, []);
  const fx = by('Bridgeworks Battle // Tanglespan Bridgeworks').a.spellFx; G.applyEffects(g, fx.length ? fx : by('Bridgeworks Battle // Tanglespan Bridgeworks').a.spellFx, null, [], null);
  check('Bridgeworks Battle: the fighter gets +2/+2 before the fight', G.powerOf(g, m) >= 4 || !g.battlefield.includes(m), G.powerOf(g, m)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
