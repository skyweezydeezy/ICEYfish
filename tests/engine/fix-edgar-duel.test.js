// Owner bug: "There is no check for Eminence from the command zone in duel. Edgar Markov does not produce vampires unless he's on the battlefield."
// The engine, built exactly as versus.js builds a Duel (G.newPod, D.seat for the person, the person's cast replayed through D.resolveSync like D.resolve),
// with Edgar Markov (Blood Bank) in the command zone: every Vampire spell makes one 1/1 Vampire token, for a person and for the autopilot,
// with priority on or off, for any answer to the questions, after Edgar died and came back, and the log says so.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js')), Source = require(path.join(ROOT, 'goldfish', 'static', 'source.js'));
const find = n => L.db().byName.get(n) || L.db().byName.get(n.split(' // ')[0]);
const cards = []; for (const e of Source.parseDecklist(fs.readFileSync(path.join(ROOT, 'goldfish', 'static', 'decks', 'blood-bank.txt'), 'utf8'))) { const c = find(e.name); const h = cards.find(x => x.name === c.name); if (h) h.qty += e.qty; else cards.push(Object.assign({}, c, { qty: e.qty, commander: e.commander })); }
const deck = G.buildDeck(cards, []);
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const table = (human, priority, seed) => {
  const O = { turns: 25, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, startLife: 40, prioritizeCommander: true, policy: {}, priority };
  const pod = G.newPod([deck, deck], [O, O], seed || 3, ['You', 'Opp'], 0, human ? [0] : null); if (human) D.seat(pod.games[0]);
  const g = pod.games[0]; g.turn = 6; g.hand = []; g.battlefield = [];
  for (const n of ['Mountain', 'Plains', ...Array(16).fill('Swamp')]) { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: deck.unique.find(x => x.name === n) }, {}, []); p.sick = false; }
  return { pod, g };
};
const cast = (pod, g, human, name, pick) => {
  const i = g.command.find(x => x.card.name === name) || { iid: g.nextIid++, card: deck.unique.find(x => x.name === name) }; if (!g.command.includes(i)) g.hand.push(i);
  const run = gs => G.castCard(gs[0], gs[0].hand.concat(gs[0].command).find(x => x.iid === i.iid));
  return human ? D.resolveSync(pod.games, 0, run, pick || (() => 'auto')) : run(pod.games);
};
const toks = g => g.battlefield.filter(p => p.token && p.card.name === 'Vampire').length;
for (const human of [false, true]) for (const priority of [false, true]) {
  const tag = (human ? 'a seated person' : 'the autopilot') + ', priority ' + (priority ? 'on' : 'off');
  { const { pod, g } = table(human, priority); const ev = cast(pod, g, human, 'Bloodghast');
    check(tag + ': a Vampire spell cast with Edgar in the command zone makes a token', toks(g) === 1 && !g.battlefield.some(p => p.card.name === 'Edgar Markov') && g.command.length === 1, toks(g));
    check(tag + ': the Duel log names the Eminence', D.summary(g, ev, 0).some(l => /Edgar Markov's Eminence triggers from the command zone/.test(l)), D.summary(g, ev, 0).join(' | ')); }
  { const { pod, g } = table(human, priority); cast(pod, g, human, 'Edgar Markov'); const ed = g.battlefield.find(p => p.card.name === 'Edgar Markov'); G.leavePerm(g, ed, [], 'graveyard'); G.flushLeaves(g, []);
    const back = g.command.length === 1; cast(pod, g, human, 'Bloodghast'); check(tag + ': after Edgar died and returned to the command zone a Vampire spell still makes a token', back && toks(g) === 1, back + ' ' + toks(g)); }
}
{ let bad = 0, n = 0; for (const mode of ['none', 'rand']) for (let seed = 1; seed <= 6; seed++) for (const nm of ['Bloodghast', 'Blood Artist', 'Cruel Celebrant', 'Welcoming Vampire']) {
    const { pod, g } = table(true, true, seed); let r = seed; const pick = q => { if (mode === 'none') return 'none'; r = (r * 1103515245 + 12345) & 0x7fffffff; return q.options && q.options.length ? (r >> 8) % q.options.length : 'auto'; };
    try { cast(pod, g, true, nm, pick); } catch (e) { console.log('threw', mode, seed, nm, e.message); bad++; continue; } n++; if (toks(g) < 1) bad++; }
  check('a seated person answering "none" or at random to every question: the token is always made (' + n + ' casts)', bad === 0, bad); }
console.log(fail ? 'FAILED ' + fail : 'ALL PASSED ' + pass); process.exit(fail ? 1 : 0);
