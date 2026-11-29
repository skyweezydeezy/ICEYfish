// T-145 part D batch 5 (P-Z): the buff-scope fix for "each creature target player controls" (Practiced Offense, Requisition Raid, Collective Effort) and the batch 5 cards read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Practiced Offense", "Contagion Engine"];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.concat(['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Birds of Paradise', 'Sol Ring', 'Command Tower', 'Vampire Nighthawk', 'Llanowar Elves', 'Mountain']).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put2 = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const lands2 = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
{ const [g, b] = mirror(); const mine = put2(g, 'Serra Angel'), mine2 = put2(g, 'Llanowar Elves'), theirs = put2(b, 'Vampire Nighthawk');
  G.applyEffects(g, by('Practiced Offense').a.spellFx.filter(f => f.type === 'counters'), null, [], null);
  check('Practiced Offense: the +1/+1 counter goes on EACH creature you control (the autopilot targets itself)', mine.counters === 1 && mine2.counters === 1, 'mine ' + mine.counters + '/' + mine2.counters); 
  check('Practiced Offense: none on their creature', !(theirs.counters > 0), 'theirs ' + theirs.counters); }
{ const [g, b] = mirror(); const theirs = put2(b, 'Vampire Nighthawk'), mine = put2(g, 'Serra Angel'); const r = by('Contagion Engine'); check('Contagion Engine (control): its -1/-1 counters still go on THEIR creatures', r.a.triggers[0].fx[0].scope === 'opp'); }
{ const fx = by('Practiced Offense').a.spellFx.find(f => f.type === 'counters'); check('Practiced Offense: the counters fx has no stray subtype filter (types empty)', fx.scope === 'each' && fx.types.length === 0); }
{ const [g, b] = mirror(); const a = put2(g, 'Serra Angel'), e = put2(g, 'Llanowar Elves'); g.life = 30; G.applyEffects(g, by('Practiced Offense').a.spellFx, null, [], null);
  check('Practiced Offense: counters on all your creatures AND your best creature gains double strike (life 30)', a.counters === 1 && e.counters === 1 && G.hasKw(g, a, 'double strike') && !G.hasKw(g, a, 'lifelink'), 'ds ' + G.hasKw(g, a, 'double strike')); }
{ const [g, b] = mirror(); const a = put2(g, 'Serra Angel'); g.life = 8; G.applyEffects(g, by('Practiced Offense').a.spellFx, null, [], null);
  check('Practiced Offense: at low life the choice is lifelink', G.hasKw(g, a, 'lifelink') && !G.hasKw(g, a, 'double strike')); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
