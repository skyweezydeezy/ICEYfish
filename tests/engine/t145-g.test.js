// T-145 batch E (timed keywords) C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Thoughtseize', 'Vendilion Clique', 'Wild Magic Surge', 'Fractured Identity', 'Winds of Abandon', 'Phelia, Exuberant Shepherd', 'Sanctum of Ugin', 'Myr Battlesphere', 'Tymna the Weaver', 'Serra Angel', 'Wurmcoil Engine', 'Sol Ring', 'Forest', 'Island'];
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
const oi = (g, n) => ({ iid: g.opp.nextIid++, card: g.opp.deck.unique.find(x => x.name === n) });
{ const [g] = duel(); g.opp.hand = [oi(g, 'Forest'), oi(g, 'Wurmcoil Engine'), oi(g, 'Sol Ring')]; const l0 = g.life; G.applyEffects(g, mine(g, 'Thoughtseize').a.spellFx, null, [], null);
  check('Thoughtseize: the best nonland card is discarded and you lose 2', g.opp.hand.length === 2 && g.opp.graveyard.some(i => i.card.name === 'Wurmcoil Engine') && g.life === l0 - 2, g.opp.hand.map(i => i.card.name).join(',')); }
{ const [g] = duel(); g.opp.hand = [oi(g, 'Forest'), oi(g, 'Forest')]; G.applyEffects(g, mine(g, 'Thoughtseize').a.spellFx, null, [], null); check('Thoughtseize: only lands, nothing taken', g.opp.hand.length === 2); }
{ const [g] = duel(); const c = putIn(g, 'Vendilion Clique'); g.opp.hand = [oi(g, 'Wurmcoil Engine')]; const lib = g.opp.library.length; G.applyEffects(g, mine(g, 'Vendilion Clique').a.triggers.find(t => t.fx.some(f => f.type === 'handPick')).fx, c, [], null);
  check('Vendilion Clique: the card goes to the bottom of their library and they draw', !g.opp.hand.some(i => i.card.name === 'Wurmcoil Engine') && g.opp.library.some(i => i.card.name === 'Wurmcoil Engine') && g.opp.hand.length === 1, g.opp.hand.length + ' ' + (g.opp.library.length - lib)); }
{ const [g] = duel(); const t = G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []); g.opp.library = [oi(g, 'Island'), oi(g, 'Sol Ring'), oi(g, 'Serra Angel'), oi(g, 'Forest')];
  G.applyEffects(g, mine(g, 'Wild Magic Surge').a.spellFx, null, [], null);
  check('Wild Magic Surge: Wurmcoil dies, the first artifact or creature card (Sol Ring) comes in, the rest go to the bottom', g.opp.battlefield.some(q => q.card.name === 'Sol Ring') && !g.opp.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && g.opp.library.length === 3, g.opp.battlefield.map(q => q.card.name).join(',') + ' ' + g.opp.library.length); }
{ const [g] = duel(); G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []); G.applyEffects(g, mine(g, 'Fractured Identity').a.spellFx, null, [], null);
  check('Fractured Identity: Wurmcoil is exiled and you get a token copy', g.battlefield.some(q => q.card.name === 'Wurmcoil Engine' && q.token) && !g.opp.battlefield.some(q => q.card.name === 'Wurmcoil Engine')); }
{ const bad = by('Phelia, Exuberant Shepherd').a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check('Phelia: every line ok or neutral' + bad.map(r => ' ' + r.text.slice(0, 40)).join(''), !bad.length);
  const [g] = duel(); const ph = putIn(g, 'Phelia, Exuberant Shepherd'); const w = G.enterWithTriggers(g.opp, oi(g, 'Wurmcoil Engine'), {}, []);
  G.applyEffects(g, mine(g, 'Phelia, Exuberant Shepherd').a.triggers.find(t => t.fx.some(f => f.type === 'phelia')).fx, ph, [], null);
  check('Phelia: their Wurmcoil is exiled until the end step', !g.opp.battlefield.includes(w) && g.opp.exile.some(i => i.card.name === 'Wurmcoil Engine') && g.opp.endFlicker.length === 1); }
for (const n of ['Sanctum of Ugin', 'Myr Battlesphere']) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + bad.map(r => ' ' + r.text.slice(0, 40)).join(''), !bad.length); }
{ const [g] = duel(); const sg = putIn(g, 'Sanctum of Ugin'); g.library = [{ iid: g.nextIid++, card: mine(g, 'Serra Angel') }, { iid: g.nextIid++, card: mine(g, 'Wurmcoil Engine') }]; const h = g.hand.length;
  const t = mine(g, 'Sanctum of Ugin').a.triggers.find(t => t.fx.some(f => f.type === 'sacDo')); check('Sanctum of Ugin: only for a colorless spell of mana value 7 or more', t.filter === 'colorless' && t.minMv === 7);
  G.applyEffects(g, t.fx, sg, [], null); check('Sanctum of Ugin: sacrificed, and the colorless creature (Wurmcoil Engine) goes to your hand', !g.battlefield.includes(sg) && g.hand.length === h + 1 && g.hand.some(i => i.card.name === 'Wurmcoil Engine'), g.hand.map(i => i.card.name).join(',')); }
{ const [g] = duel(); const b = putIn(g, 'Myr Battlesphere'); g.battlefield.filter(q => q.token).forEach(q => { q.tapped = false; }); const myr = g.battlefield.filter(q => q.token && /Myr/.test(q.card.name)).length; const l0 = g.opp.life; const t = mine(g, 'Myr Battlesphere').a.triggers.find(t => t.fx.some(f => f.type === 'battlesphere'));
  G.applyEffects(g, t.fx, b, [], null); check('Myr Battlesphere: its four Myr tap, +4/+0 and 4 damage', myr === 4 && b.eotP === 4 && g.opp.life === l0 - 4 && g.battlefield.filter(q => q.token && q.tapped).length === 4, myr + ' ' + b.eotP + ' ' + (l0 - g.opp.life)); }
{ const bad = by('Tymna the Weaver').a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check('Tymna the Weaver: every line ok or neutral' + bad.map(r => ' ' + r.text.slice(0, 40)).join(''), !bad.length);
  const fx = by('Tymna the Weaver').a.triggers.find(t => t.fx.some(f => f.type === 'payXLife')).fx;
  { const [g] = duel(); const tw = putIn(g, 'Tymna the Weaver'); const h = g.hand.length, l = g.life; G.applyEffects(g, fx, tw, [], null); check('Tymna: no combat damage this turn, nothing paid', g.hand.length === h && g.life === l); }
  { const [g] = duel(); const tw = putIn(g, 'Tymna the Weaver'); g.hitTurn = g.turn; g.hitSeats = [1]; const h = g.hand.length, l = g.life; G.applyEffects(g, fx, tw, [], null); check('Tymna: one opponent was hit, pay 1 life, draw 1', g.hand.length === h + 1 && g.life === l - 1); } }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
