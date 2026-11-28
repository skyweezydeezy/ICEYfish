// T-145 batch C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Syphon Mind', 'Plaguecrafter', 'Coalition Relic', 'Loyal Apprentice', 'Finale of Devastation', 'Expressive Iteration', 'Ancient Stirrings', 'Fact or Fiction', 'Forest', 'Island', 'Sol Ring', 'Serra Angel'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const run = (g, n, p) => { const t = by(n).a.triggers.find(t => t.fx.some(f => ['payThen', 'sacDo', 'mayDo', 'discardFor'].includes(f.type))); G.applyEffects(g, t.fx, p, [], null); };

for (const n of NAMES.slice(0, 8)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }
{ const g = bare(); const h = g.hand.length; G.applyEffects(g, by('Syphon Mind').a.spellFx, null, [], null); check('Syphon Mind alone: one card for the one opponent', g.hand.length === h + 1, g.hand.length); }
{ const g = bare(); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const p = put(g, 'Plaguecrafter'); g.battlefield = g.battlefield.filter(q => q === p); G.applyEffects(g, by('Plaguecrafter').a.triggers.find(t => t.fx.some(f => f.type === 'sacrificeEach')).fx, p, [], null);
  check('Plaguecrafter alone sacrifices itself (the only creature)', !g.battlefield.includes(p)); }
{ const g = bare(); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const p = put(g, 'Plaguecrafter'); g.battlefield = []; g.graveyard = []; g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; G.applyEffects(g, by('Plaguecrafter').a.triggers.find(t => t.fx.some(f => f.type === 'sacrificeEach')).fx, p, [], null);
  check('Plaguecrafter with nothing to sacrifice discards a card', g.hand.length === 0 && g.graveyard.length === 1, g.hand.length + ' ' + g.graveyard.length); }
{ const g = bare(); const p = put(g, 'Coalition Relic'); p.other = { charge: 3 }; G.applyEffects(g, by('Coalition Relic').a.triggers.find(t => t.fx.some(f => f.type === 'relicRelease')).fx, p, [], null);
  check('Coalition Relic: three charge counters become three mana, none left', p.other.charge === 0 && g.floating.length === 3, p.other.charge + ' ' + g.floating.length); }
check('Loyal Apprentice: the Thopter has flying and haste', by('Loyal Apprentice').a.triggers.some(t => t.fx.some(f => f.type === 'token' && f.keywords.includes('haste') && f.keywords.includes('flying'))));
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
