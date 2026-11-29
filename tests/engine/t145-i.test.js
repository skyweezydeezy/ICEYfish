// T-145 batch E (timed keywords) C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Anger of the Gods', 'Ruthless Lawbringer', 'Spawnbed Protector', 'Yennett, Cryptic Sovereign', 'Serra Angel', 'Wurmcoil Engine', 'Sol Ring', 'Forest', 'Island', 'Glaring Fleshraker'];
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
{ const [g] = duel(); const sp = putIn(g, 'Spawnbed Protector'); const u = { iid: g.nextIid++, card: mine(g, 'Glaring Fleshraker') }; g.graveyard = [u]; const h = g.hand.length;
  G.applyEffects(g, mine(g, 'Spawnbed Protector').a.triggers.find(t => t.fx.some(f => f.type === 'gyReturn')).fx, sp, [], null);
  check('Spawnbed Protector: an Eldrazi card returns from the graveyard to your hand, and two Scions come', g.hand.includes(u) && g.battlefield.filter(q => q.card.name === 'Eldrazi Scion').length >= 2, g.hand.length - h); }
{ const [g] = duel(); const lb = putIn(g, 'Ruthless Lawbringer'); const b = putIn(g, 'Serra Angel'); const w = G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []);
  G.applyEffects(g, mine(g, 'Ruthless Lawbringer').a.triggers.find(t => t.fx.some(f => f.type === 'sacDo')).fx, lb, [], null);
  check('Ruthless Lawbringer: with only a real creature to give up the autopilot declines (nothing is destroyed)', g.battlefield.includes(b) && g.opp.battlefield.includes(w)); }
{ const [g] = duel(); const lb = putIn(g, 'Ruthless Lawbringer'); G.createTokens(g, { type: 'token', n: 1, creature: true, p: 1, t: 1, name: 'Goblin', subtypes: ['Goblin'], colors: ['R'], keywords: [] }, 1, [], null); const w = G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []);
  G.applyEffects(g, mine(g, 'Ruthless Lawbringer').a.triggers.find(t => t.fx.some(f => f.type === 'sacDo')).fx, lb, [], null);
  check('Ruthless Lawbringer: sacrificing a token destroys their nonland permanent', !g.battlefield.some(q => q.token && q.card.name === 'Goblin') && !g.opp.battlefield.includes(w)); }
{ const bad = by('Yennett, Cryptic Sovereign').a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check('Yennett: every line ok or neutral' + bad.map(r => ' ' + r.text.slice(0, 40)).join(''), !bad.length);
  const fx = by('Yennett, Cryptic Sovereign').a.triggers.find(t => t.fx.some(f => f.type === 'yennett')).fx;
  { const [g] = duel(); const y = putIn(g, 'Yennett, Cryptic Sovereign'); g.library.unshift({ iid: g.nextIid++, card: mine(g, 'Forest') }); const h = g.hand.length; G.applyEffects(g, fx, y, [], null); check('Yennett: a land (even) is drawn, not cast', g.hand.length === h + 1 && g.hand[g.hand.length - 1].card.name === 'Forest'); }
  { const [g] = duel(); const y = putIn(g, 'Yennett, Cryptic Sovereign'); g.library.unshift({ iid: g.nextIid++, card: mine(g, 'Sol Ring') }); G.applyEffects(g, fx, y, [], null); check('Yennett: Sol Ring (mana value 1, odd) is cast for free', g.battlefield.some(q => q.card.name === 'Sol Ring'), g.battlefield.map(q => q.card.name).join(',')); } }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
