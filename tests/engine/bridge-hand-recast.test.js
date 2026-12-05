// BB-5 (Schuyler 2026-12-05, Blinking Bridge deck): "I had all five mana and could recast Esika as Bridge ... even the override would not work" and the log line
// "Oracle: null → undefined tokens".
// (1) Commander tax is paid only when the commander is cast from the command zone (CR 903.8). Esika returned to her owner's HAND (CR 903.9b lets the owner leave her
//     there) casts The Prismatic Bridge for {W}{U}{B}{R}{G}, with no tax; from the command zone the tax still applies. The engine added the tax in every zone.
// (2) A multikicker-token Oracle line was pushed after EVERY resolved spell (its push sat outside its if), printed as 'Oracle: null → undefined tokens'.
// One check per mode: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
const X = require('./ct51-lib.js')(['Esika, God of the Tree // The Prismatic Bridge', 'Unsummon', 'Wolfbriar Elemental']);
const { G, D, check, putOn, T, duel } = X;
const ES = X.deck.unique.find(c => /^Esika/.test(c.name)); ES.commander = true;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const five = g => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].forEach(n => putOn(g, n));
const bridgeOn = g => g.battlefield.find(p => p.card.name === 'The Prismatic Bridge');
const inHand = g => { const i = { iid: g.nextIid++, card: ES }; g.hand.push(i); g.cmdrCasts[i.iid] = 1; return i; };          // cast once already, then returned to hand
const inCommand = g => { const i = { iid: g.nextIid++, card: ES }; g.command.push(i); g.cmdrCasts[i.iid] = 1; return i; };
const nullOracle = ev => (ev || []).some(e => e && e.type === 'oracle' && (e.line == null || /undefined/.test(String(e.result))));

T('Practice: Esika in hand (cast once before) casts the Bridge with exactly WUBRG; from the command zone the {2} tax still applies', () => {
  const g = X.bare(); g.activeTurn = true; five(g); const i = inHand(g);
  check('Bridge from hand [practice]: castable with five lands', G.canCastBack(g, i) === true);
  const ev = G.castBackFace(g, i);
  check('Bridge from hand [practice]: it resolves, all five lands spent, no new commander cast counted', !!ev && !!bridgeOn(g) && g.cmdrCasts[i.iid] === 1, X.names(g));
  const h = X.bare(); h.activeTurn = true; five(h); const c = inCommand(h);
  check('Bridge from the command zone [practice]: five lands are not enough (WUBRG + {2} tax)', G.canCastBack(h, c) === false);
  putOn(h, 'Forest'); putOn(h, 'Forest');
  check('Bridge from the command zone [practice]: seven lands pay WUBRG + {2}', G.canCastBack(h, c) === true && !!G.castBackFace(h, c) && !!bridgeOn(h), X.names(h));
});
T('Goldfish: games with the Oracle log on finish, and no "Oracle: null → undefined tokens" line is written after a spell', () => {
  G.setOracleLog(true); let bad = 0, ok = true, why = '';
  try { for (let s = 1; s <= 6; s++) { const g = G.newGame(X.deck, Object.assign({}, O, { turns: 8 }), s); for (let t = 0; t < 8; t++) { const r = G.playTurn(g); const ev = Array.isArray(r) ? r : (r && r.ev) || []; if (nullOracle(ev)) bad++; } } }
  catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } finally { G.setOracleLog(false); }
  check('Bridge hand recast [goldfish]: six seeded games finish without a throw', ok, why);
  check('Oracle log [goldfish]: no null Oracle line', bad === 0, bad + ' turns had one');
  const g = X.bare(); g.activeTurn = true; G.setOracleLog(true); let ev; try { putOn(g, 'Island'); const u = X.inst(g, 'Unsummon'); g.hand.push(u); putOn(g, 'Llanowar Elves'); ev = G.castCard(g, u); } finally { G.setOracleLog(false); }
  check('Oracle log [practice]: casting a spell (Unsummon) writes no null Oracle line', !nullOracle(ev), JSON.stringify((ev || []).filter(e => e.type === 'oracle').map(e => e.line)));
});
T('Duel auto: the autopilot returns... and recasts: Esika in hand with WUBRG becomes the Bridge on its main phase', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; five(s.a); inHand(s.a); G.castPhase(s.a);
  check('Bridge from hand [duel auto]: the autopilot casts the Bridge from hand with five lands', !!bridgeOn(s.a), X.names(s.a));
});
T('Duel seated: the face question offers BOTH faces from hand with six lands (two Forests for the front) (the override works), and the default plays the autopilot\'s game', () => {
  const run = person => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; five(s.a); putOn(s.a, 'Forest'); const i = inHand(s.a); let q = null;
    if (person) X.seated(s.a, d => undefined, () => { q = D.faceQuestion(s.a, i); G.castPhase(s.a); }); else G.castPhase(s.a); return { q, st: X.names(s.a) }; };
  const p = run(true), a = run(false);
  check('Bridge from hand [duel seated]: the face question lists the front and The Prismatic Bridge', p.q && p.q.options.length === 2 && p.q.options.some(o => o.face === 1), p.q && JSON.stringify(p.q.options.map(o => o.name)));
  check('Bridge from hand [duel seated]: every default = the autopilot\'s board', p.st === a.st, p.st + ' vs ' + a.st);
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; five(s.a); putOn(s.a, 'Forest'); const c = inCommand(s.a); const q = D.faceQuestion(s.a, c);
  check('Bridge from the command zone [duel seated]: with six lands only the front is offered (the tax is due)', q && q.options.length === 1 && q.options[0].face === 0, q && JSON.stringify(q.options.map(o => o.name)));
});
T('Pod: a seat that is not the first casts the Bridge from hand for WUBRG', () => {
  const P = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); const gs = P.games;
  gs.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; });
  const c = gs[2]; five(c); const i = inHand(c);
  check('Bridge from hand [pod]: seat C can cast it with five lands and it resolves', G.canCastBack(c, i) && !!G.castBackFace(c, i) && !!bridgeOn(c), X.names(c));
});
T('Remote: seat 0 casts the Bridge from hand through the face question; both devices identical', () => {
  const dev = () => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
    P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; }); five(P.games[0]); inHand(P.games[0]); return P; };
  const A = dev(), B = dev(), sent = [], asked = [];
  const run = gs => { const i = gs[0].hand.find(x => x.card === ES); G.castBackFace(gs[0], i); };
  D.resolveSync(A.games, 0, run, q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.games, 0, run, () => sent.shift());
  check('Bridge from hand [remote]: both devices identical with the Bridge on seat 0\'s battlefield; any question went to seat 0', D.dump(A.games) === D.dump(B.games) && !!bridgeOn(A.games[0]) && asked.every(a => /^0:/.test(a)), asked.join(' '));
});
X.done();
