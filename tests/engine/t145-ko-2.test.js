// T-145 part C, CT35 batch 1b (cards K-O): copy tokens with "except" (Nightmare Shepherd, Myrkul, Molten Duplication, Mordor on the March, Mirror March) and Mission Briefing.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Nightmare Shepherd', 'Myrkul, Lord of Bones', 'Molten Duplication', 'Mordor on the March', 'Mirror March', 'Mission Briefing', 'Serra Angel', 'Forest', 'Sol Ring', 'Lightning Bolt', 'Mountain'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
for (const n of NAMES.slice(0, 6)) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no partial line', !bad.length, bad.map(r => r.text).join(' | ').slice(0, 80)); }
const dieTrig = n => by(n).a.triggers.find(t => t.kinds.includes('dies') && t.fx.some(f => f.type === 'exileSelfThen'));
// Nightmare Shepherd / Myrkul: a real death
for (const [n, ench] of [['Nightmare Shepherd', false], ['Myrkul, Lord of Bones', true]]) {
  const g = bare(); put(g, n); const s = put(g, 'Serra Angel'); const ev = []; G.sacPerm ? 0 : 0;
  g.battlefield.splice(g.battlefield.indexOf(s), 1); const si = s.inst || { iid: s.iid, card: s.card }; s.inst = si; g.graveyard.push(si);
  G.applyEffects(g, dieTrig(n).fx, g.battlefield[0], ev, s);
  const t = g.battlefield.find(q => q.token && q.card.name === 'Serra Angel');
  check(n + ': the dead Serra Angel is exiled and a token copy of it enters', !!t && g.exile.includes(si) && !g.graveyard.includes(si));
  if (!ench) check(n + ': the copy is a 1/1 Nightmare (Angel Nightmare)', t && G.powerOf && /Nightmare/.test(t.card.type_line) && String(t.card.a.power) === '1' && String(t.card.a.toughness) === '1', t && t.card.type_line);
  else check(n + ': the copy is only an enchantment (not a creature)', t && t.card.type_line === 'Enchantment' && !t.card.a.isCreature && t.card.a.isEnchantment, t && t.card.type_line); }
{ const g = bare(); put(g, 'Nightmare Shepherd'); const s = put(g, 'Serra Angel'); g.battlefield.splice(g.battlefield.indexOf(s), 1); const si = { iid: s.iid, card: s.card }; s.inst = si; /* not in the graveyard: nothing to exile */
  G.applyEffects(g, dieTrig('Nightmare Shepherd').fx, g.battlefield[0], [], s); check('Nightmare Shepherd: if the card is no longer in the graveyard, no copy is made', !g.battlefield.some(q => q.token)); }
// Molten Duplication
{ const fx = by('Molten Duplication').a.spellFx; const g = bare(); const s = put(g, 'Serra Angel'); G.applyEffects(g, fx, null, [], null);
  const t = g.battlefield.find(q => q.token && q.card.name === 'Serra Angel');
  check('Molten Duplication: a token copy that is an artifact in addition, with haste, sacrificed at the end step', !!t && t.card.a.isArtifact && /Artifact Creature/.test(t.card.type_line) && t.card.a.isCreature && t.sacEnd && !t.sick, t && t.card.type_line + ' sacEnd=' + t.sacEnd); }
// Mordor on the March
{ const fx = by('Mordor on the March').a.spellFx; const g = bare(); G.applyEffects(g, fx, null, [], null); check('Mordor on the March with no creature card in the graveyard: nothing', !g.battlefield.some(q => q.token) && !g.exile.length);
  const g2 = bare(); const sa = inst(g2, 'Serra Angel'); g2.graveyard.push(sa, inst(g2, 'Forest')); G.applyEffects(g2, fx, null, [], null); const t = g2.battlefield.find(q => q.token && q.card.name === 'Serra Angel');
  check('Mordor on the March: the creature card is exiled from the graveyard and a hasty token copy enters, exiled at the end step', !!t && g2.exile.includes(sa) && !g2.graveyard.includes(sa) && t.exileEnd && !t.sick && g2.graveyard.length === 1, g2.graveyard.length); }
// Mirror March
{ const tr = by('Mirror March').a.triggers.find(t => t.fx.some(f => f.flips)); let sum = 0; const N = 400;
  for (let i = 0; i < N; i++) { const g = bare(); g.seed = i; let k = 0; const orig = g.rnd; g.rnd = (function (r) { return () => r(); })(Math.random); const s = put(g, 'Serra Angel'); G.applyEffects(g, tr.fx, null, [], s); sum += g.battlefield.filter(q => q.token).length; }
  const mean = sum / N; check('Mirror March: the number of hasty copies is the number of won flips before the first loss (mean about 1)', mean > 0.7 && mean < 1.3, mean.toFixed(2));
  const g = bare(); g.rnd = () => 0.9; const s = put(g, 'Serra Angel'); G.applyEffects(g, tr.fx, null, [], s); check('Mirror March: a first flip lost makes no token', !g.battlefield.some(q => q.token));
  let c = 0; const g2 = bare(); g2.rnd = () => (c++ < 3 ? 0.1 : 0.9); const s2 = put(g2, 'Serra Angel'); G.applyEffects(g2, tr.fx, null, [], s2); const ts = g2.battlefield.filter(q => q.token);
  check('Mirror March: three flips won then one lost: three tokens, each with haste and exiled at the end step', ts.length === 3 && ts.every(q => q.exileEnd && !q.sick), ts.length); }
// Mission Briefing
{ const fx = by('Mission Briefing').a.spellFx; check('Mission Briefing: surveil 2 and a cast from the graveyard of an instant or sorcery only', fx.some(f => f.type === 'surveil') && fx.some(f => f.type === 'bilboCast' && f.isOnly));
  const g = bare(); for (let i = 0; i < 4; i++) put(g, 'Mountain'); const sol = inst(g, 'Sol Ring'), bolt = inst(g, 'Lightning Bolt'); g.graveyard.push(sol, bolt);
  G.applyEffects(g, fx.filter(f => f.type === 'bilboCast'), null, [], null);
  check('Mission Briefing: the instant is chosen (flagged castable this turn and exiled if it would go to the graveyard), the artifact is not', !!G.permitMatch(g, bolt, 'spell', 'graveyard') && G.permitMatch(g, bolt, 'spell', 'graveyard').spec.exile && !G.permitMatch(g, sol, 'spell', 'graveyard')); }          // R8-04: a temporary permit
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
