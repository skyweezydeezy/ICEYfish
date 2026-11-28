// T-145 batch B: spells whose last sentence is their own destination (Exile ~ / Shuffle ~ into its owner's library), life that follows a drain or a reanimation.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Temporal Mastery', 'Time Spiral', 'Eldritch Evolution', "Green Sun's Zenith", "Blue Sun's Zenith", 'Exsanguinate', 'Gray Merchant of Asphodel', 'Reanimate', 'Sister Hospitaller', 'Wrath of God', 'Victimize', 'Forest', 'Island', 'Sol Ring', 'Serra Angel'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const run = (g, n, p) => { const t = by(n).a.triggers.find(t => t.fx.some(f => ['payThen', 'sacDo', 'mayDo', 'discardFor'].includes(f.type))); G.applyEffects(g, t.fx, p, [], null); };

for (const n of NAMES.slice(0, 11)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }
for (const n of ['Temporal Mastery', 'Time Spiral', 'Eldritch Evolution']) check(n + ' is exiled as it resolves', by(n).a.selfExile === true);
for (const n of ["Green Sun's Zenith", "Blue Sun's Zenith"]) check(n + ' shuffles back into the library', by(n).a.shuffleBack === true);
{ const g = bare(); const c = { iid: g.nextIid++, card: by('Serra Angel') }; g.graveyard.push(c); g.life = 20; const p = put(g, 'Sister Hospitaller'); g.graveyard.push(c); g.life = 20;
  G.applyEffects(g, by('Sister Hospitaller').a.triggers.find(t => t.fx.some(f => f.type === 'reanimate')).fx, p, [], null);
  check('Sister Hospitaller: Serra Angel returns and you gain its mana value (5)', g.life === 20 + by('Serra Angel').a.mv && g.battlefield.some(q => q.card.name === 'Serra Angel'), g.life + ' ' + by('Serra Angel').a.mv); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
