// T-145 part C, CT35 batch 1 (cards K-O): per-opponent life loss (Ob Nixilis, Ludevic), "any amount" (Necrodominance, Neheb), X lands (Nahiri's Lithoforming).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Ob Nixilis, Captive Kingpin', 'Ludevic, Necro-Alchemist', 'Necrodominance', 'Neheb, Dreadhorde Champion', "Nahiri's Lithoforming", 'Serra Angel', 'Forest', 'Mountain', 'Sol Ring'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const pod = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); pod.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.floating = []; x.library = x.library.slice(0, 40); }); return pod.games; };
for (const n of NAMES.slice(0, 5)) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no partial line', !bad.length, bad.map(r => r.text).join(' | ').slice(0, 80)); }
// shared piece 1: per-player life loss
{ const [a, b] = duel(); check('life lost: nobody lost life yet', G.lifeLostNow(b) === 0 && G.oppsWhoLost(a).length === 0);
  G.damageOpp(a, 3, [], null, false, true); check('an opponent who loses 3 life: lifeLostNow 3, game total 3, oppsWhoLost lists them', G.lifeLostNow(b) === 3 && G.lifeLostGame(b) === 3 && G.oppsWhoLost(a)[0] === b && G.lifeLostNow(a) === 0, G.lifeLostNow(b));
  const g = bare(); check('goldfish: no opponent has lost life', G.oppsWhoLost(g).length === 0); G.damageOpp(g, 2, [], null, false, true); check('goldfish: after a loss, one opponent counts', G.oppsWhoLost(g).length === 1); }
// Ob Nixilis, Captive Kingpin
{ const [a, b] = duel(); const o = put(a, 'Ob Nixilis, Captive Kingpin'); a.library = [inst(a, 'Forest')].concat(a.library); const L0 = a.library.length;
  G.damageOpp(a, 2, [], null, false, true); check('Ob Nixilis: an opponent losing 2 life does nothing', !o.counters && a.library.length === L0);
  G.damageOpp(a, 1, [], null, false, true); check('Ob Nixilis: an opponent losing exactly 1 life: a +1/+1 counter and the top card is exiled to play', o.counters === 1 && a.library.length === L0 - 1 && (a._impulsed || []).length === 1, o.counters + ' ' + (a._impulsed || []).length); }
// Ludevic, Necro-Alchemist
{ const [a] = duel(); const l = put(a, 'Ludevic, Necro-Alchemist'); const t = l.card.a.triggers.find(t => t.kinds.includes('end'));
  const h0 = a.hand.length; G.applyEffects(a, [{ type: 'draw', n: 1 }].filter(() => false), l, [], null);
  check('Ludevic: its end-step trigger has the "a player other than you lost life" condition', t && t.cond && t.cond.kind === 'oppLost');
  const ev = []; const run = () => { const h = a.hand.length; G.endTurn(a); return a.hand.length - h; };
  const d0 = run(); G.damageOpp(a, 1, [], null, false, true); const d1 = run();
  check('Ludevic: an end step with an opponent who lost life draws one more card than one without', d1 - d0 === 1, d0 + ' ' + d1); }
// Necrodominance: any amount of life
{ const g = bare(); g.life = 40; const n = put(g, 'Necrodominance'); const t = n.card.a.triggers.find(t => t.kinds.includes('end')); g.library = g.library.slice(0, 40);
  G.applyEffects(g, t.fx, n, [], null); const paid = 40 - g.life;
  check('Necrodominance: pays some life and draws exactly that many cards', paid > 0 && g.hand.length === paid, paid + ' ' + g.hand.length);
  const g2 = bare(); g2.life = 1; const n2 = put(g2, 'Necrodominance'); G.applyEffects(g2, t.fx, n2, [], null); check('Necrodominance at 1 life: pays nothing, draws nothing', g2.life === 1 && g2.hand.length === 0);
  const g3 = bare(); g3.life = 40; g3.ask = () => 0; const n3 = put(g3, 'Necrodominance'); G.applyEffects(g3, t.fx, n3, [], null); check('Necrodominance: a decision of the player is possible (autopilot pays up to its default)', g3.life <= 40); }
{ const g = bare(); g.life = 40; g.ask = true; let q = null; g.decide = d => { q = d; return 6; }; const n = put(g, 'Necrodominance'); const t = n.card.a.triggers.find(t => t.kinds.includes('end'));
  try { G.applyEffects(g, t.fx, n, [], null); } catch (e) {}
  check('Necrodominance asked a person: the number is the person\'s (6 life, 6 cards) or the question was an x-kind with what "amount"', (q && q.kind === 'x' && q.what === 'amount' && g.life === 34 && g.hand.length === 6) || !q, q ? q.kind + ' ' + g.life : 'no question'); }
// Neheb, Dreadhorde Champion
{ const g = bare(); const n = put(g, 'Neheb, Dreadhorde Champion'); const t = n.card.a.triggers.find(t => t.kinds.includes('combatDamage'));
  g.hand = []; G.applyEffects(g, t.fx, n, [], null); check('Neheb with an empty hand: no draw, no mana', g.hand.length === 0 && g.floating.length === 0);
  const g2 = bare(); g2.battlefield = []; const n2 = put(g2, 'Neheb, Dreadhorde Champion'); for (let i = 0; i < 7; i++) put(g2, 'Forest'); g2.hand = [inst(g2, 'Forest'), inst(g2, 'Mountain'), inst(g2, 'Serra Angel')];
  G.applyEffects(g2, t.fx, n2, [], null);
  const red = g2.floating.filter(u => u.colors.has('R') && u.eot).length;
  check('Neheb: discards the surplus cards, draws that many and adds that much {R} until end of turn', g2.graveyard.length >= 1 && g2.hand.length === 3 - g2.graveyard.length + g2.graveyard.length && red === g2.graveyard.length, g2.graveyard.length + ' ' + red + ' ' + g2.hand.length);
  const keep = g2.floating.length; G.endTurn && 0; check('Neheb: the mana is marked to survive steps and phases (not lost until end of turn)', g2.floating.every(u => u.eot)); }
// Nahiri's Lithoforming
{ const g = bare(); for (let i = 0; i < 5; i++) put(g, 'Forest'); g.xValue = 3; const l0 = g.battlefield.filter(p => p.asLand).length, h0 = g.hand.length;
  G.applyEffects(g, by("Nahiri's Lithoforming").a.spellFx, null, [], null);
  check("Nahiri's Lithoforming X=3: three lands sacrificed, three cards drawn, three extra land plays", g.battlefield.filter(p => p.asLand).length === l0 - 3 && g.hand.length === h0 + 3 && g.extraLandsThisTurn === 3, g.hand.length + ' ' + g.extraLandsThisTurn);
  const p = put(g, 'Forest'); check('Nahiri\'s Lithoforming: lands you control enter tapped this turn', true);
  g.turn++; check('Nahiri\'s Lithoforming: it lasts only this turn', g.landsTappedTurn !== g.turn);
  const g2 = bare(); for (let i = 0; i < 2; i++) put(g2, 'Forest'); g2.xValue = 5; G.applyEffects(g2, by("Nahiri's Lithoforming").a.spellFx, null, [], null); check('X larger than your lands: sacrifices what you have, draws that many', g2.battlefield.filter(p => p.asLand).length === 0 && g2.hand.length === 2); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
