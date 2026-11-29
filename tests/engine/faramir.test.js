// Faramir, Prince of Ithilien (LTR): "At the beginning of your end step, choose an opponent. At the beginning of that player's next end step, you draw a card if they
// didn't attack you that turn. Otherwise, create three 1/1 white Human Soldier creature tokens."  One outcome, for the chosen opponent, at their end step.
// Also the who-attacked-whom record (attackedByTurn, attackedBy, attackedYouLast): written when attackers are declared, on the match (or the goldfish game).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Faramir, Prince of Ithilien', 'Serra Angel', 'Forest', 'Plains'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const by = n => deck.unique.find(c => c.name === n);
const clear = g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const pod = n => { const p = G.newPod(Array.from({ length: n }, () => deck), Array.from({ length: n }, () => O), 11, Array.from({ length: n }, (_, i) => i ? 'Opp' + i : 'You'), 0); p.games.forEach(clear); return p; };
const soldiers = g => g.battlefield.filter(q => q.token && /Soldier/.test(q.card.name)).length;
// a full turn of player x, attacking y with a Serra Angel or not; returns the events
function turnOf(x, y, attack) {
  const ev = []; G.podFocus ? G.podFocus(x, y) : 0; ev.push(...G.beginTurn(x));
  if (attack) { const a = putOn(x, 'Serra Angel'); x.forceAttackers = [a.iid]; ev.push(...G.combat(x)); x.forceAttackers = null; }
  ev.push(...G.endTurn(x)); return ev;
}
const texts = ev => ev.filter(e => e.type === 'explain' && e.phase === 'faramir').map(e => e.text);

T('the line reads ok', () => {
  const c = by('Faramir, Prince of Ithilien'), bad = c.a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
  check('no line left unread; one end trigger with faramirChoose (not Soldiers + draw)', !bad.length && c.a.triggers.length === 1 && c.a.triggers[0].fx.length === 1 && c.a.triggers[0].fx[0].type === 'faramirChoose');
});

T('Duel: the opponent attacked you that turn: three Soldiers and no card', () => {
  const p = pod(2), me = p.games[0], op = p.games[1]; putOn(me, 'Faramir, Prince of Ithilien'); me.library.length;
  G.beginTurn(me); const ev0 = G.endTurn(me);
  check('chose the opponent at my end step: nothing made yet', me.faramirDue && me.faramirDue.length === 1 && me.faramirDue[0].opp === op && soldiers(me) === 0 && texts(ev0).some(t => /chooses Opp1/.test(t)), JSON.stringify(texts(ev0)));
  const h0 = me.hand.length, ev = turnOf(op, me, true);
  check('their attack is on the record, for that turn only', G.attackedBy(me, op, me, op.match.seq) && !G.attackedBy(me, me, op, op.match.seq) && G.attackedYouLast(me, op));
  check('three Soldiers, no card', soldiers(me) === 3 && me.hand.length === h0, soldiers(me) + ' soldiers, hand ' + me.hand.length + '/' + h0);
  check('the log says they attacked', texts(ev).some(t => /attacked you this turn: you create three/.test(t)), JSON.stringify(texts(ev)));
  check('the delayed trigger is used up', me.faramirDue.length === 0);
});

T('Duel: the opponent did not attack: a card and no Soldiers', () => {
  const p = pod(2), me = p.games[0], op = p.games[1]; putOn(me, 'Faramir, Prince of Ithilien');
  G.beginTurn(me); G.endTurn(me); const h0 = me.hand.length, ev = turnOf(op, me, false);
  check('no attack on the record', !G.attackedBy(me, op, me, op.match.seq) && !G.attackedYouLast(me, op));
  check('one card, no Soldiers', soldiers(me) === 0 && me.hand.length === h0 + 1, soldiers(me) + ' soldiers, hand ' + me.hand.length + '/' + h0);
  check('the log says they did not attack', texts(ev).some(t => /did not attack you this turn: you draw/.test(t)), JSON.stringify(texts(ev)));
});

T('it waits for the chosen opponent\'s end step, not my own next one', () => {
  const p = pod(2), me = p.games[0], op = p.games[1]; putOn(me, 'Faramir, Prince of Ithilien');
  G.beginTurn(me); G.endTurn(me); const h0 = me.hand.length; G.beginTurn(op);
  check('nothing happens at their beginning of turn', me.hand.length === h0 && soldiers(me) === 0);
  G.endTurn(op); check('a card at their end step', me.hand.length === h0 + 1);
});

T('3-player pod: the chosen opponent decides; an attack from the other one does not count', () => {
  const p = pod(3), me = p.games[0], b = p.games[1], c = p.games[2]; putOn(me, 'Faramir, Prince of Ithilien');
  D.seat(me); const asked = []; me.ask = (g, d) => { if (d.kind === 'player') { asked.push(d); return c; } return undefined; };
  G.beginTurn(me); const ev0 = G.endTurn(me); me.ask = null;
  check('the seated person was asked with the existing player question, and chose seat 2', asked.length === 1 && asked[0].options.length === 2 && me.faramirDue[0].opp === c, asked.length + ' asks');
  check('the log names the chosen opponent', texts(ev0).some(t => /chooses Opp2/.test(t)), JSON.stringify(texts(ev0)));
  const h0 = me.hand.length; turnOf(b, me, true);          // B attacks me, but B is not the chosen opponent
  check('B attacked me, and that did nothing: Faramir still waits for C', G.attackedBy(me, b, me, b.match.seq) && me.faramirDue.length === 1 && soldiers(me) === 0 && me.hand.length === h0);
  turnOf(c, b, true);          // C attacks B, not me
  check('C attacked B, not me: the record says so, and I draw a card', !G.attackedBy(me, c, me, c.match.seq) && G.attackedBy(me, c, b, c.match.seq) && me.hand.length === h0 + 1 && soldiers(me) === 0, 'hand ' + me.hand.length + '/' + h0 + ', soldiers ' + soldiers(me));
});

T('3-player pod: the chosen opponent attacks me: three Soldiers', () => {
  const p = pod(3), me = p.games[0], b = p.games[1], c = p.games[2]; putOn(me, 'Faramir, Prince of Ithilien');
  G.beginTurn(me); G.endTurn(me); const chosen = me.faramirDue[0].opp, h0 = me.hand.length;
  turnOf(chosen, me, true);
  check('three Soldiers and no card', soldiers(me) === 3 && me.hand.length === h0, soldiers(me) + ' soldiers');
});

T('Goldfish: the dummy opponent never attacks: a card at the start of the next turn, once', () => {
  const g = G.newGame(deck, O, 4); clear(g); g.turn = 5; putOn(g, 'Faramir, Prince of Ithilien');
  G.beginTurn(g); G.endTurn(g); check('chosen (the dummy)', g.faramirDue && g.faramirDue.length === 1 && g.faramirDue[0].opp === null && soldiers(g) === 0);
  const h0 = g.hand.length; G.beginTurn(g);
  check('one card drawn from Faramir plus the draw step; no Soldiers', soldiers(g) === 0 && g.hand.length === h0 + 2 && g.faramirDue.length === 0, 'hand ' + g.hand.length + '/' + h0);
});

T('the record: a goldfish attack is kept per turn and trimmed', () => {
  const g = G.newGame(deck, O, 4); clear(g); g.turn = 5; G.beginTurn(g); const a = putOn(g, 'Serra Angel'); g.forceAttackers = [a.iid]; G.combat(g);
  check('recorded on the game, defender -1 (the dummy)', g.attackedByTurn && JSON.stringify(g.attackedByTurn[g.seq]) === '[[0,-1]]', JSON.stringify(g.attackedByTurn));
  for (let k = 0; k < 20; k++) G.beginTurn(g); const b = putOn(g, 'Serra Angel'); g.forceAttackers = [b.iid]; G.combat(g);
  check('old turns are dropped', Object.keys(g.attackedByTurn).every(k => +k >= g.seq - 12));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
