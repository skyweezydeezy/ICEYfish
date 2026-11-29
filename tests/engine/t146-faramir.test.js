// T-146 (engine fixes 2, task B): Faramir, Prince of Ithilien. At your end step you choose an opponent; at the beginning of THAT player's next end step you draw a card if they
// did not attack you that turn, otherwise you create three 1/1 white Human Soldier tokens. It is one or the other, never both, and never at your own end step.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Faramir, Prince of Ithilien', 'Llanowar Elves', 'Forest'];
const find = n => Object.assign({}, L.db().byName.get(n), { qty: 1 });
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const clean = g => { g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const soldiers = g => g.battlefield.filter(q => q.token && /Soldier/.test(q.card.name || '')).length;
const mirror = () => { const g = clean(G.newGame(deck, O, 3)), b = clean(G.newGame(deck, O, 4)); G.linkMatch(g, b); return [g, b]; };
const trig = by('Faramir, Prince of Ithilien').a.triggers[0];
check('Faramir reads as one choose-an-opponent effect, not tokens plus a draw', trig.fx.length === 1 && trig.fx[0].type === 'faramirChoose' && by('Faramir, Prince of Ithilien').a.coverage.every(r => r.status === 'ok'));
// 1v1
{ const [g, b] = mirror(); put(g, 'Faramir, Prince of Ithilien'); const h = g.hand.length, lib = g.library.length; G.endTurn(g);
  check('your own end step: nothing yet (no tokens, no card)', soldiers(g) === 0 && g.hand.length === h && g.library.length === lib && g.faramirDue && g.faramirDue.length === 1); }
{ const [g, b] = mirror(); put(g, 'Faramir, Prince of Ithilien'); G.endTurn(g); const h = g.hand.length; G.endTurn(b);
  check('the opponent did not attack: at THEIR end step you draw one card and make no Soldiers', g.hand.length === h + 1 && soldiers(g) === 0, 'hand ' + (g.hand.length - h) + ' soldiers ' + soldiers(g)); }
{ const [g, b] = mirror(); put(g, 'Faramir, Prince of Ithilien'); G.endTurn(g); const el = put(b, 'Llanowar Elves'); b.forceAttackers = [el.iid]; const h = g.hand.length; G.combat(b); b.forceAttackers = null;
  check('(the attack happened and is on record)', !!b.attackedByTurn && b.attackedByTurn.get(b.turn) && b.attackedByTurn.get(b.turn).has(g));
  G.endTurn(b);
  check('the opponent attacked you: three Soldiers and no card', soldiers(g) === 3 && g.hand.length === h, 'hand ' + (g.hand.length - h) + ' soldiers ' + soldiers(g)); }
{ const [g, b] = mirror(); put(g, 'Faramir, Prince of Ithilien'); G.endTurn(g); G.endTurn(b); const h = g.hand.length; G.endTurn(b);
  check('it happens once: a second end step of theirs does nothing', g.hand.length === h && soldiers(g) === 0); }
// a pod of three: chosen at the end step, only that player's turn counts
{ const p = G.newPod([deck, deck, deck], [O, O, O], 5, ['you', 'b', 'c'], 0), [a, b, c] = p.games; [a, b, c].forEach(clean); a.opp = b; b.opp = a; c.opp = a;
  put(a, 'Faramir, Prince of Ithilien'); const ec = put(c, 'Llanowar Elves'); G.endTurn(a);
  check('pod: the chosen opponent is the one the autopilot is facing', a.faramirDue.length === 1 && a.faramirDue[0].who === b);
  c.forceAttackers = [ec.iid]; G.podFocus(c, a); G.combat(c); c.forceAttackers = null; const h = a.hand.length; G.endTurn(c);
  check('pod: another opponent attacking you and ending their turn does nothing', a.hand.length === h && soldiers(a) === 0 && a.faramirDue.length === 1);
  const el = put(b, 'Llanowar Elves'); b.forceAttackers = [el.iid]; G.podFocus(b, c); G.combat(b); b.forceAttackers = null; G.endTurn(b);
  check('pod: the chosen one attacked someone else, not you: you draw', a.hand.length === h + 1 && soldiers(a) === 0, 'hand ' + (a.hand.length - h) + ' soldiers ' + soldiers(a)); }
{ const p = G.newPod([deck, deck, deck], [O, O, O], 5, ['you', 'b', 'c'], 0), [a, b, c] = p.games; [a, b, c].forEach(clean); a.opp = b; b.opp = a; c.opp = a;
  put(a, 'Faramir, Prince of Ithilien'); G.endTurn(a); const el = put(b, 'Llanowar Elves'); b.forceAttackers = [el.iid]; G.podFocus(b, a); G.combat(b); b.forceAttackers = null; const h = a.hand.length; G.endTurn(b);
  check('pod: the chosen one attacked you: three Soldiers and no card', soldiers(a) === 3 && a.hand.length === h); }
// a goldfish has no opponent: nothing is chosen
{ const g = clean(G.newGame(deck, O, 3)); put(g, 'Faramir, Prince of Ithilien'); const h = g.hand.length; G.endTurn(g); check('goldfish: no opponent to choose, no tokens, no card', soldiers(g) === 0 && g.hand.length === h); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
