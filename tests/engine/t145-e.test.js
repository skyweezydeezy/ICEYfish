// T-145 batch E (timed keywords) C: Syphon Mind, Plaguecrafter's discard, Coalition Relic's charge release, Loyal Apprentice's hasty Thopter, Finale of Devastation, Expressive Iteration, Ancient Stirrings read ok.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Snakeskin Veil', 'Inspiring Call', "Tamiyo's Safekeeping", 'Felidar Retreat', 'Legion Warboss', 'Serra Angel', 'Wurmcoil Engine', 'Forest', 'Island'];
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
for (const n of NAMES.slice(0, 4)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 50)).join(' | ') : ''), !bad.length); }
{ const [g] = duel(); const m = putIn(g, 'Serra Angel'); G.applyEffects(g, mine(g, 'Snakeskin Veil').a.spellFx, null, [], null);
  check('Snakeskin Veil: the creature gets a counter and hexproof until end of turn', (m.counters || (m.other && m.other['+1/+1']) || 0) >= 1 && m.eotKw && m.eotKw.has('hexproof'), JSON.stringify([m.counters, m.other, m.eotKw && [...m.eotKw]])); }
{ const [g] = duel(); const m = putIn(g, 'Serra Angel'); const w = putIn(g, 'Wurmcoil Engine'); const l0 = g.life; G.applyEffects(g, mine(g, "Tamiyo's Safekeeping").a.spellFx, null, [], null);
  const hit = [m, w].find(q => q.eotKw && q.eotKw.has('hexproof') && q.eotKw.has('indestructible'));
  check("Tamiyo's Safekeeping: one permanent gains hexproof and indestructible, and you gain 2", !!hit && g.life === l0 + 2, g.life + ' ' + l0); }
{ const [g] = duel(); const a = putIn(g, 'Serra Angel'), b = putIn(g, 'Wurmcoil Engine'); a.other = { '+1/+1': 1 }; a.counters = 1; G.applyEffects(g, mine(g, 'Inspiring Call').a.spellFx, null, [], null);
  check('Inspiring Call: only the creature with a counter gains indestructible', a.eotKw && a.eotKw.has('indestructible') && !(b.eotKw && b.eotKw.has('indestructible')), JSON.stringify([a.eotKw && [...a.eotKw], b.eotKw && [...b.eotKw]])); }
{ const bad = by('Legion Warboss').a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check('Legion Warboss: every line ok or neutral' + bad.map(r => ' ' + r.text.slice(0, 50)).join(''), !bad.length);
  const [g] = duel(); const w = putIn(g, 'Legion Warboss'); g.battlefield = [w]; const t = mine(g, 'Legion Warboss').a.triggers.find(t => t.fx.some(f => f.type === 'token')); G.applyEffects(g, t.fx, w, [], null);
  const gob = g.battlefield.find(q => q.token && q.card.name === 'Goblin'); check('Legion Warboss: the Goblin has haste and must attack this combat', !!gob && gob.mustAtk === g.turn && G.hasKw(g, gob, 'haste')); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
