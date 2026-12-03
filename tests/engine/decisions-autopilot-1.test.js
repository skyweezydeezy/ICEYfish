// decisions.test.js, part 2: "a seat that can be asked, with every default taken, plays the autopilot's game", deck set 1 of 3 (the original block ran all three sets in one file, over half of that file's time).
// The header and helpers below are copied from decisions.test.js so this file runs alone. Seeds are the same as in the original block (si offset 0).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js');
const load = n => { const r = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', n + '-loaded.json'), 'utf8')); return { cards: r.cards, tokens: r.tokens, name: n }; };
const SRC = {}; for (const n of ['death-tax', 'zul-ashur', 'mermaids', 'red-rum-raiders', 'frodo', 'loyalty-program', 'veyran', 'second-breakfast']) SRC[n] = load(n);
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
// "Does it resolve?" (your own spell, or another player's that you have nothing to answer with) is passed by these wrappers: the
// scenarios of the stack itself are in stack.test.js. r.asked counts the other questions only.
const stackPass = q => q.kind === 'resolve' || (q.kind === 'counter' && !q.options.length);
const AT = (games, pid, run, answers) => { const as = []; let i = 0, passes = 0; for (;;) { const r = D.attempt(games, pid, run, as); if (r.done) { r.asked -= passes; return r; } if (stackPass(r.ask)) { passes++; as.push({ sig: r.ask.sig, pick: 'none' }); continue; } if (answers && i < answers.length) { as.push(answers[i++]); continue; } return r; } };
const RS = (games, pid, run, choose) => D.resolveSync(games, pid, run, q => stackPass(q) ? 'none' : choose(q));
// every pod gets its own decks: card instances belong to a deck, so two games in progress must not share one
const pod = (names, seed, first) => G.newPod(names.map(n => G.buildDeck(SRC[n].cards, SRC[n].tokens)), names.map(() => O), seed, names, first || 0);
// a bare table at turn 6: empty hands and battlefields, seat 0 played by a person
const table = names => { const p = pod(names, 5); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; }); D.seat(p.games[0]); return p; };
const card = (g, re) => g.deck.unique.find(c => re.test(c.name));
const putOn = (g, c) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, re) => { const c = g.deck.unique.find(x => x.a.isLand && (re || /^Basic Land/).test(re ? x.name : x.type_line)); const out = []; for (let i = 0; i < n; i++) out.push(putOn(g, c)); return out; };
const toHand = (g, re) => { const i = { iid: g.nextIid++, card: card(g, re) }; g.hand.push(i); return i; };
const creature = (g, min) => putOn(g, g.deck.unique.filter(c => c.a.isCreature && !c.a.isLegendary && !c.a.triggers.length && (c.a.power || 0) >= (min || 1)).sort((x, y) => (x.a.power || 0) - (y.a.power || 0))[0] || g.deck.unique.find(c => c.a.isCreature));
const cast = iid => gs => { const g = gs[0]; return G.castCard(g, g.hand.find(i => i.iid === iid)); };
// ask once: the question a call stops at (the real game must not have moved), then answer it and make the call
const open = (p, run, answers) => { const before = D.dump(p.games), as = (answers || []).slice(); let r; for (;;) { r = AT(p.games, 0, run, as); if (r.done || !stackPass(r.ask)) break; as.push({ sig: r.ask.sig, pick: 'none' }); } return { r, q: r.ask, still: D.dump(p.games) === before, answers: as }; };
const answer = (p, run, picks) => { const answers = []; let passes = 0; for (;;) { const r = AT(p.games, 0, run, answers); if (r.done) { r.asked -= passes; return r; } if (stackPass(r.ask)) { passes++; answers.push({ sig: r.ask.sig, pick: 'none' }); continue; } answers.push({ sig: r.ask.sig, pick: picks.length ? picks.shift()(r.ask) : 'auto' }); } };
const named = re => q => q.options.findIndex(o => re.test(o.name));
const other = q => q.options.findIndex(o => !o.def);


{ const sets = [['mermaids', 'zul-ashur', 'veyran', 'red-rum-raiders']]; let same = true, asked = 0, n = 0, mism = 0; const kinds = {};
  sets.forEach((names, si) => { si += 0; for (let s = 0; s < 4; s++) { const A = pod(names, 400 + si * 10 + s, s % names.length), B = pod(names, 400 + si * 10 + s, s % names.length); D.seat(B.games[0]);
    for (let t = 0; t < 12 && A.match.winner == null; t++) for (let k = 0; k < names.length; k++) {
      if (A.match.winner != null) break;
      G.podTurn(A.match.order[k]);
      for (const it of D.turnPlan(B.games, B.match.order[k].pid)) { if (it.step === 'declare') continue; RS(B.games, 0, gs => it.run(gs), q => { asked++; kinds[q.kind] = (kinds[q.kind] || 0) + 1; return 'auto'; }); }
      n++; if (D.dump(A.games) !== D.dump(B.games)) same = false;
    } } });
  check('with "the autopilot decides" on every question, the played game is the autopilot game, turn for turn (deck set 1 of 3)', same && asked > 10, `${n} turns, ${asked} questions: ${Object.keys(kinds).map(k => k + ' ' + kinds[k]).join(', ')}`); }

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
