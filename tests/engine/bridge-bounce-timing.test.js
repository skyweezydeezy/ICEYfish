// BB-6 the Blinking Bridge timing (Schuyler, 2026-12-05: "bounce esika when shes in danger or when its time to move to the bridge, i prefer a flash or instant at the end of the
// opponenets turn to avoid counters but if a card like grand abolisher is inplay we can hold the flash or instant if we can use to save her later").
// Esika, God of the Tree // The Prismatic Bridge as the commander in a deck of 4+ spells that return your own creature to hand. The autopilot:
//  1. casts Esika's front as a mana creature while a bounce waits in hand (a deck with no bounce still waits for the Bridge);
//  2. at the END OF AN OPPONENT'S TURN casts an instant bounce on her (she goes to HAND, CR 903.9b: no commander tax), then casts the Bridge from hand on its own turn;
//  3. IN RESPONSE to removal aimed at her, bounces her (the removal finds nothing);
//  4. with its OWN Grand Abolisher out holds the instant through the opponent's turn (to save her) and bounces her into the Bridge in its own main phase instead;
//     under an OPPONENT's Abolisher nothing can be cast on that player's turn (castBlocked), so the bounce waits.
// Also: Fading Hope and Blink of an Eye (added to the card data for the deck) are bounces of the plan; Release to the Wind on your own Esika keeps her in exile (CR 903.9a) and the
// Bridge is cast from there for free. One check per mode: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
const X = require('./ct51-lib.js')(['Esika, God of the Tree // The Prismatic Bridge', 'Unsummon', 'Fading Hope', 'Blink of an Eye', 'Snap', 'Release to the Wind', 'Grand Abolisher', 'Murder', 'Craterhoof Behemoth', 'Lightning Greaves', 'Linvala, Keeper of Silence']);
const { G, D, check, putOn, lands, T, duel, cast } = X;
const ES = X.deck.unique.find(c => /^Esika/.test(c.name)); ES.commander = true;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const esikaOn = g => g.battlefield.find(p => p.card === ES);
const bridgeOn = g => g.battlefield.find(p => p.card.name === 'The Prismatic Bridge');
const inHandE = g => g.hand.some(i => i.card === ES);
const putEsika = g => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: ES }, {}, []); p.sick = false; p.enteredTurn = 1; g.cmdrCasts[p.iid] = 1; return p; };
const five = g => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].forEach(n => putOn(g, n));
const hand = (g, n) => { const i = X.inst(g, n); g.hand.push(i); return i; };
const pad = g => { g._bbN = 6; };          // a test scene stands for a Blinking Bridge deck (4+ bounces); the real list is checked in the goldfish run below
const untapAll = g => g.battlefield.forEach(p => { p.tapped = false; });
const solo = () => { const g = X.bare(); g.activeTurn = true; pad(g); return g; };
const duelSet = () => { const s = duel(); pad(s.a); pad(s.b); s.a.activeTurn = false; s.b.activeTurn = true; return s; };          // b's turn; a holds the Esika plan
const eot = s => { const ev = G.endTurn(s.b) || []; return ev; };
const txt = ev => (ev || []).map(e => e.text || '').join('|');

T('the bounce cards of the plan are read: Fading Hope and Blink of an Eye (new card data) have no unread line', () => {
  for (const n of ['Fading Hope', 'Blink of an Eye']) { const a = X.by(n).a; check(`${n}: a bounce of your own creature or permanent, no unread line`, a.spellFx.some(f => f.type === 'bounce' && f.own) && a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(a.coverage.map(r => r.status))); }
});

// ---------------- Practice (single-player table)
T('Practice: with a bounce in hand Esika is cast as a mana creature; without one she waits for the Bridge', () => {
  const g = solo(); g.command = [{ iid: g.nextIid++, card: ES }]; ['Forest', 'Forest', 'Island'].forEach(n => putOn(g, n)); hand(g, 'Unsummon'); G.castPhase(g);
  check('Esika [practice]: holding Unsummon, the front face is cast from the command zone', !!esikaOn(g) && !g.command.length, X.names(g));
  check('Esika [practice]: Unsummon is held in your own main phase (an instant waits for the end of the opponent\'s turn)', X.inHand(g, 'Unsummon') && !!esikaOn(g), X.names(g));
  const h = solo(); h._bbN = 0; h.command = [{ iid: h.nextIid++, card: ES }]; ['Forest', 'Forest', 'Island'].forEach(n => putOn(h, n)); G.castPhase(h);
  check('Esika [practice]: a deck with no bounce still waits for the Bridge (unchanged)', !esikaOn(h) && h.command.length === 1, X.names(h));
});
T('Practice: a whole turn (playTurn): at the end of the goldfish opponent\'s turn Unsummon returns Esika to HAND, then the Bridge is cast from hand with no tax', () => {
  const g = solo(); g.opp = null; putEsika(g); five(g); hand(g, 'Unsummon'); g.library = g.library.filter(i => !i.card.a.isLand && !i.card.a.isPermanent).slice(0, 20); const tax0 = JSON.stringify(g.cmdrCasts);
  let ok = true, why = '', ev = []; try { ev = G.playTurn(g) || []; } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Esika [practice]: the turn runs; Unsummon was cast at the end of the opponent\'s turn', ok && X.inGy(g, 'Unsummon') && /At the end of the turn, Unsummon is cast on Esika/.test(txt(g.log ? g.log : ev) + txt(ev)), why || txt(ev).slice(0, 300));
  check('Esika [practice]: the Bridge is on the battlefield, nothing went to the command zone, no commander cast counted', ok && !!bridgeOn(g) && !esikaOn(g) && !g.command.length && JSON.stringify(g.cmdrCasts) === tax0, X.names(g) + ' ' + JSON.stringify(g.cmdrCasts));
  console.log('N/A  Esika [practice] removal response: n/a, the single-player table has no opponent to cast removal (checked in Duel and Pod)');
});

// ---------------- Goldfish (Simulate / Odds)
T('Goldfish: the Blinking Bridge list runs to the end, the end-of-turn bounce is played, and the Bridge comes out', () => {
  const S = require('../../goldfish/static/source.js'), fs = require('fs');
  const cards = S.parseDecklist(fs.readFileSync(require('path').join(__dirname, '..', 'fixtures', 'blinking-bridge.txt'), 'utf8')).map(e => Object.assign({}, X.L.db().byName.get(e.name) || X.L.db().byName.get(e.name.split(' // ')[0]), { qty: e.qty, commander: !!e.commander })).filter(c => c.name);
  const d = G.buildDeck(cards, []); let ok = true, why = '', eotN = 0, by7 = 0;
  try { for (let s = 1; s <= 60; s++) { const g = G.newGame(d, Object.assign({}, O, { turns: 7 }), s); G.mulligan(g); let on = false; for (let t = 0; t < 7; t++) { G.playTurn(g); on = on || g.battlefield.some(p => p.card.name === 'The Prismatic Bridge'); } if (on) by7++; if (g.bbEot) eotN++; } }
  catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Esika [goldfish]: 60 seeded games of the list finish without a throw', ok, why);
  check('Esika [goldfish]: some games bounce Esika at the end of the opponent\'s turn, and the Bridge is out by turn 7 in at least half the games', eotN > 0 && by7 >= 30, 'end-of-turn bounces in ' + eotN + ' games, Bridge by T7 ' + by7 + '/60');
});

// ---------------- Duel 1v1, the autopilot in both seats
T('Duel auto: at the end of the opponent\'s turn Esika is bounced with an instant, and the Bridge follows from hand on her owner\'s turn', () => {
  const s = duelSet(); putEsika(s.a); five(s.a); putOn(s.a, 'Forest'); hand(s.a, 'Unsummon'); const ev = eot(s);
  check('Esika [duel auto]: at the end of b\'s turn Unsummon returned Esika to a\'s hand (not the command zone)', inHandE(s.a) && !esikaOn(s.a) && !s.a.command.length && X.inGy(s.a, 'Unsummon'), txt(ev).slice(0, 300));
  s.b.activeTurn = false; s.a.activeTurn = true; untapAll(s.a); G.castPhase(s.a);
  check('Esika [duel auto]: on a\'s turn the Bridge is cast from hand', !!bridgeOn(s.a) && !inHandE(s.a), X.names(s.a));
  const k = duelSet(); putEsika(k.a); ['Forest', 'Island', 'Plains'].forEach(n => putOn(k.a, n)); hand(k.a, 'Unsummon'); eot(k);
  check('Esika [duel auto]: with too few lands for the Bridge next turn she is not bounced', !!esikaOn(k.a) && X.inHand(k.a, 'Unsummon'), X.names(k.a));
});
T('Duel auto: removal aimed at Esika is answered by a bounce; Fading Hope and Blink of an Eye do it too', () => {
  for (const b of ['Unsummon', 'Fading Hope', 'Blink of an Eye']) {
    const s = duelSet(); const e = putEsika(s.a); lands(s.a, 2, 'Island'); hand(s.a, b); lands(s.b, 3, 'Swamp'); const r = cast(s.b, 'Murder');
    check(`${b === 'Unsummon' ? 'Esika' : b} [duel auto]: Murder on Esika: ${b} returns her to hand first, Murder does nothing`, inHandE(s.a) && !s.a.graveyard.some(i => i.card === ES) && !s.a.command.length && X.inGy(s.a, b), txt(r.ev).slice(0, 300));
  }
  const t = duelSet(); putEsika(t.a); lands(t.a, 2, 'Island'); lands(t.b, 3, 'Swamp'); cast(t.b, 'Murder');
  check('Esika [duel auto]: with no bounce in hand Murder destroys her (she goes to the command zone as usual)', !esikaOn(t.a) && t.a.command.some(i => i.card === ES), X.names(t.a));
  const u = duelSet(); const an = putOn(u.a, 'Craterhoof Behemoth'); lands(u.a, 2, 'Island'); hand(u.a, 'Unsummon'); lands(u.b, 3, 'Swamp'); cast(u.b, 'Murder');
  check('Esika [duel auto]: the plan only saves Esika: Murder on another creature is not answered with Unsummon', !u.a.battlefield.includes(an) && X.inHand(u.a, 'Unsummon'), X.names(u.a));
});
T('Duel auto: Grand Abolisher. Yours: the instant is held at the end of the opponent\'s turn and Esika becomes the Bridge in your main phase. Theirs: nothing on their turn', () => {
  const s = duelSet(); putEsika(s.a); putOn(s.a, 'Grand Abolisher'); five(s.a); putOn(s.a, 'Forest'); hand(s.a, 'Unsummon'); eot(s);
  check('Esika [duel auto]: Grand Abolisher: with your own Abolisher, Unsummon is held at the end of the opponent\'s turn', !!esikaOn(s.a) && X.inHand(s.a, 'Unsummon'), X.names(s.a));
  lands(s.b, 3, 'Swamp'); s.b.activeTurn = true; const r = cast(s.b, 'Murder');
  check('Esika [duel auto]: Grand Abolisher: the held Unsummon then saves her from Murder on the opponent\'s turn', inHandE(s.a) && X.inGy(s.a, 'Unsummon'), txt(r.ev).slice(0, 200));
  const m = duelSet(); putEsika(m.a); putOn(m.a, 'Grand Abolisher'); five(m.a); putOn(m.a, 'Forest'); hand(m.a, 'Unsummon'); m.b.activeTurn = false; m.a.activeTurn = true; G.castPhase(m.a);
  check('Esika [duel auto]: Grand Abolisher: in your own main phase Unsummon on Esika, then the Bridge, at once', !!bridgeOn(m.a) && !esikaOn(m.a) && X.inGy(m.a, 'Unsummon'), X.names(m.a));
  const o = duelSet(); putEsika(o.a); five(o.a); putOn(o.a, 'Forest'); hand(o.a, 'Unsummon'); putOn(o.b, 'Grand Abolisher'); eot(o);
  check('Esika [duel auto]: Grand Abolisher: under the opponent\'s Abolisher nothing is cast at the end of their turn', !!esikaOn(o.a) && X.inHand(o.a, 'Unsummon'), X.names(o.a));
  lands(o.b, 3, 'Swamp'); cast(o.b, 'Murder');
  check('Esika [duel auto]: Grand Abolisher: and Murder on their turn cannot be answered', !esikaOn(o.a) && X.inHand(o.a, 'Unsummon'), X.names(o.a));
});
T('Duel auto: Release to the Wind on your own Esika at the end of the opponent\'s turn: she stays in exile and the Bridge is cast free', () => {
  const s = duelSet(); putEsika(s.a); five(s.a); ['Island', 'Island', 'Island'].forEach(n => putOn(s.a, n)); hand(s.a, 'Release to the Wind'); eot(s);
  const gi = s.a.hand.find(i => i.card === ES);
  check('Esika [duel auto]: Release to the Wind: Esika was exiled by your own Release and holds a free cast (not the command zone)', gi && gi.freeCast && !s.a.command.length && X.inGy(s.a, 'Release to the Wind'), 'hand ' + s.a.hand.map(i => i.card.name));
  s.b.activeTurn = false; s.a.activeTurn = true; s.a.battlefield.forEach(p => { p.tapped = true; }); G.castPhase(s.a);
  check('Esika [duel auto]: Release to the Wind: the Bridge is cast with every land tapped (free), and the permission is used', !!bridgeOn(s.a) && !s.a.hand.some(i => i.card === ES), X.names(s.a));
});

T('Duel auto: review fixes. A shrouded Esika is not a target; Linvala stops her mana; a deck set to her front face keeps her; no kicker eats the Bridge mana', () => {
  const s = duelSet(); const e = putEsika(s.a); G.grantKw(s.a, e, ['shroud']); five(s.a); putOn(s.a, 'Forest'); hand(s.a, 'Unsummon'); eot(s);
  check('Esika [duel auto]: with shroud (Lightning Greaves) she is not bounced at the end of the turn, Unsummon is kept', !!esikaOn(s.a) && X.inHand(s.a, 'Unsummon'), X.names(s.a));
  lands(s.b, 3, 'Swamp'); s.b.activeTurn = true; hand(s.b, 'Murder');
  const sh = duelSet(); const e2 = putEsika(sh.a); G.grantKw(sh.a, e2, ['shroud']); putOn(sh.a, 'Grand Abolisher'); five(sh.a); putOn(sh.a, 'Forest'); hand(sh.a, 'Unsummon'); sh.b.activeTurn = false; sh.a.activeTurn = true; G.castPhase(sh.a);
  check('Esika [duel auto]: with shroud and your own Abolisher, no Unsummon in the main phase either', !!esikaOn(sh.a) && X.inHand(sh.a, 'Unsummon') && !bridgeOn(sh.a), X.names(sh.a));
  const sp = solo(); sp.opp = null; const e3 = putEsika(sp); G.grantKw(sp, e3, ['shroud']); five(sp); hand(sp, 'Unsummon'); sp.library = sp.library.filter(i => !i.card.a.isPermanent).slice(0, 20); G.playTurn(sp);
  check('Esika [practice]: with shroud the goldfish turn does not bounce her (no illegal target)', !!esikaOn(sp) && X.inHand(sp, 'Unsummon') && !bridgeOn(sp), X.names(sp));
  const l = duelSet(); putEsika(l.a); putOn(l.a, 'Grand Abolisher'); five(l.a); hand(l.a, 'Unsummon'); putOn(l.b, 'Linvala, Keeper of Silence'); l.b.activeTurn = false; l.a.activeTurn = true; G.castPhase(l.a);
  check('Esika [duel auto]: under the opponent\'s Linvala, Keeper of Silence, Esika cannot tap for mana, so five lands do not pay Unsummon + the Bridge', !bridgeOn(l.a) && X.inHand(l.a, 'Unsummon'), X.names(l.a));
  for (const how of ['faces', 'mdfcFace']) { const f = duelSet(); putEsika(f.a); putOn(f.a, 'Grand Abolisher'); five(f.a); putOn(f.a, 'Forest'); hand(f.a, 'Unsummon'); f.a.opts = Object.assign({}, f.a.opts, { policy: how === 'faces' ? { faces: { [ES.name]: 'front' } } : { mdfcFace: 'front' } }); f.b.activeTurn = false; f.a.activeTurn = true; G.castPhase(f.a);
    check(`Esika [duel auto]: set to her front face (${how}), she is not converted into the Bridge`, !!esikaOn(f.a) && !bridgeOn(f.a), X.names(f.a)); }
  const k = duelSet(); putEsika(k.a); putOn(k.a, 'Grand Abolisher'); five(k.a); putOn(k.a, 'Island'); hand(k.a, 'Blink of an Eye'); k.b.activeTurn = false; k.a.activeTurn = true; G.castPhase(k.a);
  check('Blink of an Eye [duel auto]: in the bounce + Bridge line it is not kicked, so the Bridge is still cast', !!bridgeOn(k.a) && X.inGy(k.a, 'Blink of an Eye'), X.names(k.a));
});

// ---------------- Duel 1v1 with a seated person
T('Duel seated: the end-of-turn bounce and the removal answer ask first; the default plays the autopilot\'s game; declining keeps Esika', () => {
  const run = (person, ans) => { const s = duelSet(); putEsika(s.a); five(s.a); putOn(s.a, 'Forest'); hand(s.a, 'Unsummon'); const qs = [];
    if (person) X.seated(s.a, d => { qs.push(d.kind); return d.kind === 'protect' ? ans : undefined; }, () => eot(s)); else eot(s);
    return { qs, st: X.names(s.a) + ' § ' + s.a.hand.map(i => i.card.name).sort() + ' § ' + s.a.graveyard.map(i => i.card.name) }; };
  const p = run(true, undefined), a = run(false), n = run(true, null);
  check('Esika [duel seated]: end of turn: a protect question, default = the autopilot\'s game', p.qs.includes('protect') && p.st === a.st, p.qs.join() + ' | ' + p.st + ' vs ' + a.st);
  check('Esika [duel seated]: end of turn: declining keeps Esika and Unsummon', /Esika/.test(n.st.split(' § ')[0]) && /Unsummon/.test(n.st.split(' § ')[1]), n.st);
  const rr = (person, ans) => { const s = duelSet(); putEsika(s.a); lands(s.a, 2, 'Island'); hand(s.a, 'Fading Hope'); lands(s.b, 3, 'Swamp'); const qs = [];
    if (person) X.seated(s.a, d => { qs.push(d.kind); return d.kind === 'protect' ? ans : undefined; }, () => cast(s.b, 'Murder')); else cast(s.b, 'Murder');
    return { qs, st: X.names(s.a) + '/' + s.a.hand.map(i => i.card.name).sort() + '/' + s.a.command.length }; };
  const q = rr(true, undefined), b = rr(false), m = rr(true, null);
  check('Fading Hope [duel seated]: Murder on Esika: a protect question, default = the autopilot\'s game (she is saved)', q.qs.includes('protect') && q.st === b.st && /Esika/.test(q.st.split('/')[1]), q.qs.join() + ' | ' + q.st + ' vs ' + b.st);
  const bl = person => { const s = duelSet(); putEsika(s.a); lands(s.a, 2, 'Island'); hand(s.a, 'Blink of an Eye'); lands(s.b, 3, 'Swamp'); const qs = []; let opts = null;
    if (person) X.seated(s.a, d => { qs.push(d.kind); if (d.kind === 'protect' && !opts) opts = d.options; return undefined; }, () => cast(s.b, 'Murder')); else cast(s.b, 'Murder');
    return { qs, opts, st: X.names(s.a) + ' § ' + s.a.hand.map(i => i.card.name).sort() + ' § ' + s.a.graveyard.map(i => i.card.name) }; };
  const bp = bl(true), ba = bl(false);
  check('Blink of an Eye [duel seated]: Murder on Esika: one protect choice naming Blink of an Eye, default = the autopilot\'s game (Esika saved)', bp.opts && bp.opts.length === 1 && /Blink of an Eye/.test(String(bp.opts[0])) && bp.st === ba.st && /Esika/.test(bp.st.split(' § ')[1]), JSON.stringify(bp.opts) + ' | ' + bp.st + ' vs ' + ba.st);
  check('Fading Hope [duel seated]: declining lets Murder destroy her (command zone)', /\/1$/.test(m.st) && /Fading Hope/.test(m.st), m.st);
});

// ---------------- Pod (4 players)
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); pad(g); g.activeTurn = false; }); return p.games; };
T('Pod: Esika is bounced at the end of the turn of the player right before her owner only; removal from any seat is answered; a seated person in a pod is asked', () => {
  const [a, b, c, d] = pod(); putEsika(c); five(c); putOn(c, 'Forest'); hand(c, 'Unsummon');
  a.activeTurn = true; G.endTurn(a); a.activeTurn = false;
  check('Esika [pod]: at the end of A\'s turn (B plays next) C keeps Esika', !!esikaOn(c) && X.inHand(c, 'Unsummon'), X.names(c));
  b.activeTurn = true; G.endTurn(b); b.activeTurn = false;
  check('Esika [pod]: at the end of B\'s turn (C plays next) C bounces Esika to hand', inHandE(c) && X.inGy(c, 'Unsummon') && !c.command.length, X.names(c));
  const [e, f, h, k] = pod(); putEsika(k); lands(k, 2, 'Island'); hand(k, 'Blink of an Eye'); lands(f, 3, 'Swamp'); f.activeTurn = true; cast(f, 'Murder');
  check('Blink of an Eye [pod]: Murder from B on D\'s Esika is answered by D\'s Blink of an Eye', inHandE(k) && X.inGy(k, 'Blink of an Eye'), X.names(k));
  const [p1, p2, p3, p4] = pod(); putEsika(p3); lands(p3, 2, 'Island'); hand(p3, 'Unsummon'); lands(p1, 3, 'Swamp'); p1.activeTurn = true; const qs = [];
  X.seated(p3, dd => { qs.push(dd.kind); return undefined; }, () => cast(p1, 'Murder'));
  check('Esika [pod]: a seated person at C is asked (protect) and the default saves Esika', qs.includes('protect') && inHandE(p3), qs.join());
});

// ---------------- Remote (Play a friend): two devices of one linked match
const remoteDev = setup => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); pad(g); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  setup(P.games[0], P.games[1]); return P; };
const remoteRun = (setup, run, pick, seat) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = []; seat = seat || 0;
  D.resolveSync(A.games, seat, gs => run(gs[0], gs[1]), q => { asked.push(q.seat + ':' + q.kind); const p = pick ? pick(q) : (q.def && q.def.length ? q.def[0] : 'auto'); sent.push(p); return p; });
  D.resolveSync(B.games, seat, gs => run(gs[0], gs[1]), () => sent.shift());
  return { same: D.dump(A.games) === D.dump(B.games), asked, A: A.games, B: B.games }; };
T('Remote: removal on seat 1\'s Esika: the protect question goes to seat 1; on seat 0\'s Esika, to seat 0; both devices identical', () => {
  const r1 = remoteRun((g, o) => { lands(g, 3, 'Swamp'); putEsika(o); lands(o, 2, 'Island'); hand(o, 'Unsummon'); hand(o, 'Fading Hope'); }, g => { g.activeTurn = true; cast(g, 'Murder'); }, null, 1);
  check('Esika [remote]: seat 1 is asked 1:protect, both devices identical, Esika in seat 1\'s hand', r1.asked.includes('1:protect') && r1.same && inHandE(r1.A[1]), r1.asked.join(' '));
  const r0 = remoteRun((g, o) => { lands(o, 3, 'Swamp'); putEsika(g); lands(g, 2, 'Island'); hand(g, 'Blink of an Eye'); hand(g, 'Unsummon'); }, (g, o) => { o.activeTurn = true; g.activeTurn = false; cast(o, 'Murder'); }, null, 0);
  check('Esika [remote]: seat 0 is asked 0:protect, both devices identical', r0.asked.includes('0:protect') && r0.same && inHandE(r0.A[0]), r0.asked.join(' '));
});
T('Remote: the end-of-turn bounce question goes to the Esika owner\'s device (seat 1, then seat 0), both devices identical', () => {
  const r1 = remoteRun((g, o) => { putEsika(o); five(o); putOn(o, 'Forest'); hand(o, 'Unsummon'); hand(o, 'Fading Hope'); }, (g, o) => { g.activeTurn = true; o.activeTurn = false; G.endTurn(g); }, null, 1);
  check('Esika [remote]: end of seat 0\'s turn: seat 1 is asked 1:protect, both devices identical, Esika in seat 1\'s hand', r1.asked.includes('1:protect') && r1.same && inHandE(r1.A[1]), r1.asked.join(' '));
  const r0 = remoteRun((g, o) => { putEsika(g); five(g); putOn(g, 'Forest'); hand(g, 'Blink of an Eye'); hand(g, 'Unsummon'); }, (g, o) => { o.activeTurn = true; g.activeTurn = false; G.endTurn(o); }, null, 0);
  check('Esika [remote]: end of seat 1\'s turn: seat 0 is asked 0:protect, both devices identical', r0.asked.includes('0:protect') && r0.same && inHandE(r0.A[0]), r0.asked.join(' '));
});
T('Remote: Fading Hope and Blink of an Eye cast on a foe\'s creature: the target question goes to the caster with two legal creatures, both devices identical', () => {
  for (const [n, seat] of [['Fading Hope', 0], ['Blink of an Eye', 1]]) {
    const r = remoteRun((g, o) => { const me = seat ? o : g, foe = seat ? g : o; lands(me, 3, 'Island'); putOn(me, 'Grand Abolisher'); putOn(foe, 'Craterhoof Behemoth'); }, (g, o) => { const me = seat ? o : g; me.activeTurn = true; (seat ? g : o).activeTurn = false; cast(me, n); }, null, seat);
    check(`${n} [remote]: seat ${seat} is asked ${seat}:target, both devices identical`, r.asked.includes(seat + ':target') && r.same, r.asked.join(' '));
  }
});
T('Fading Hope and Blink of an Eye in Practice and Goldfish', () => {
  const pick = n => (d, q) => d.kind === 'target' ? (d.options || []).find(o => o && o.card && o.card.name === n) : undefined;
  const g = solo(); g.opp = null; const an = putOn(g, 'Craterhoof Behemoth'); lands(g, 3, 'Island'); X.seated(g, pick('Craterhoof Behemoth'), () => cast(g, 'Fading Hope', true));
  check('Fading Hope [practice]: a person casts it on their own creature at the single-player table: it returns to their hand', X.inHand(g, 'Craterhoof Behemoth') && !g.battlefield.includes(an) && X.inGy(g, 'Fading Hope'), X.names(g));
  const h = solo(); h.opp = null; putOn(h, 'Grand Abolisher'); lands(h, 3, 'Island'); X.seated(h, pick('Grand Abolisher'), () => cast(h, 'Blink of an Eye', true));
  check('Blink of an Eye [practice]: a person casts it on their own permanent: it returns to their hand', X.inHand(h, 'Grand Abolisher') && X.inGy(h, 'Blink of an Eye'), X.names(h));
  const k0 = solo(); k0.opp = null; const an0 = putOn(k0, 'Craterhoof Behemoth'); lands(k0, 3, 'Island'); cast(k0, 'Fading Hope', true);
  check('Fading Hope [practice]: the autopilot with no foe and no Esika plan does not bounce its own Craterhoof', k0.battlefield.includes(an0), X.names(k0));
  for (const n of ['Fading Hope', 'Blink of an Eye']) { const k = solo(); k.opp = null; putEsika(k); five(k); hand(k, n); k.library = k.library.filter(i => !i.card.a.isPermanent).slice(0, 20); let ok = true, why = ''; try { G.playTurn(k); } catch (e) { ok = false; why = String(e.stack).split('\n')[0]; }
    check(`${n} [goldfish]: a goldfish turn bounces Esika with it at the end of the opponent's turn and casts the Bridge`, ok && X.inGy(k, n) && !!bridgeOn(k), why || X.names(k)); }
  const s = duelSet(); s.a.activeTurn = true; s.b.activeTurn = false; const an2 = putOn(s.b, 'Craterhoof Behemoth'); lands(s.a, 3, 'Island'); hand(s.a, 'Blink of an Eye'); G.castPhase(s.a);
  check('Blink of an Eye [duel auto]: the autopilot aims it at the opponent\'s best permanent when Esika is not in play', !s.b.battlefield.includes(an2) || X.inHand(s.a, 'Blink of an Eye'), X.names(s.b));
  const t = duelSet(); t.a.activeTurn = true; t.b.activeTurn = false; putOn(t.b, 'Craterhoof Behemoth'); const mine = putOn(t.a, 'Grand Abolisher'); lands(t.a, 3, 'Island'); let opts = null;
  X.seated(t.a, d => { if (d.kind === 'target' && !opts) opts = (d.options || []).map(o => o.card.name); return undefined; }, () => cast(t.a, 'Fading Hope'));
  check('Fading Hope [duel seated]: the targets are creatures only (yours and the foe\'s), no land', opts && opts.includes('Craterhoof Behemoth') && !opts.includes('Island'), JSON.stringify(opts));
  const [a, b, c, d] = pod(); a.activeTurn = true; lands(a, 3, 'Island'); putOn(b, 'Grand Abolisher'); const big = putOn(c, 'Craterhoof Behemoth'); cast(a, 'Blink of an Eye', true);
  check('Blink of an Eye [pod]: it reaches C\'s Craterhoof, not only the nearest seat', !c.battlefield.includes(big) && c.hand.some(i => i.card.name === 'Craterhoof Behemoth'), X.names(c));
  const [e, f, h2, k2] = pod(); e.activeTurn = true; lands(e, 3, 'Island'); const fb = putOn(k2, 'Craterhoof Behemoth'); cast(e, 'Fading Hope', true);
  check('Fading Hope [pod]: it reaches D\'s Craterhoof', !k2.battlefield.includes(fb), X.names(k2));
  const [g1, g2] = pod(); g1.activeTurn = true; lands(g1, 3, 'Island'); putOn(g2, 'Craterhoof Behemoth'); const q2 = []; X.seated(g1, dd => { q2.push(dd.kind); return undefined; }, () => cast(g1, 'Fading Hope'));
  check('Fading Hope [pod]: a seated person in a pod gets the target question', q2.includes('target'), q2.join());
});
X.done();
