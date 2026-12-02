// REVIEW 325B (follow-up to PR #325, items D-H): each case reproduces the reported behaviour on a small board and checks the state.
// Method: tests/engine/ct51-lib.js. Run: node tests/run.js review325b
const X = require('./ct51-lib.js')(['Samut, Tyrant of Naktamun', 'Heroic Intervention', 'Selfless Spirit', 'Wrath of God', 'Ainok Strike Leader', "Angel's Grace", "Teferi's Protection", 'Wear // Tear', "Jeska's Will", 'Lena, Selfless Champion', 'Grave Titan', 'Shivan Dragon']);
const { G, check, putOn, lands, T, duel, cast } = X;
const seq = g => (g.match || g).seq || 0;
const notes = ev => (ev || []).map(e => e.text || '').filter(Boolean).join(' | ');

// D) protectAll honours Samut's split second like protectOne
T("D: Samut, Tyrant of Naktamun: the opponent's autopilot cannot answer a sweeper with Heroic Intervention", () => {
  for (const samut of [false, true]) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Plains'); lands(s.b, 4, 'Plains');
    if (samut) putOn(s.a, 'Samut, Tyrant of Naktamun');
    putOn(s.b, 'Memnite'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Memnite'); s.b.hand.push(X.inst(s.b, 'Heroic Intervention'));
    cast(s.a, 'Wrath of God', true);
    const left = s.b.battlefield.filter(X.isC).length, hi = X.inGy(s.b, 'Heroic Intervention');
    if (samut) check('with Samut out nothing can be cast in response: the creatures die, Heroic Intervention stays in hand', left === 0 && !hi, 'creatures left ' + left + ', cast ' + hi);
    else check('without Samut the autopilot still answers (creatures survive, Heroic Intervention cast)', left === 3 && hi, 'creatures left ' + left + ', cast ' + hi);
  }
});

// E) a lethal attack after Angel's Grace already answered this turn does not make a second protection spell
T("E: Angel's Grace already cast this turn (graceSeq): a lethal attack does not spend a second Grace or Teferi's Protection", () => {
  for (const hold of [false, true]) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; [['Grave Titan'], ['Shivan Dragon']].forEach(([n]) => { putOn(s.a, n).sick = false; });
    s.b.life = 4; lands(s.b, 3, 'Plains'); s.b.hand.push(X.inst(s.b, "Angel's Grace"), X.inst(s.b, "Angel's Grace"), X.inst(s.b, "Teferi's Protection"));
    if (hold) s.b.graceSeq = seq(s.b);          // what the answer to lethal burn leaves behind
    s.a.combatDone = false; G.combat(s.a);
    const used = s.b.graveyard.filter(i => /Grace|Teferi/.test(i.card.name)).length;
    if (hold) check('graceSeq set: no second protection spell is cast', used === 0 && !s.b.lifeLock, 'cast ' + used);
    else check('control: with no Grace yet the autopilot does cast one against lethal', used >= 1, 'cast ' + used);
  }
});

// F) Ainok Strike Leader saved the tokens: Selfless Spirit is not needlessly sacrificed on top
T('F: after Ainok Strike Leader made the tokens indestructible, Selfless Spirit is not sacrificed for them as well', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Plains');
  putOn(s.b, 'Ainok Strike Leader'); putOn(s.b, 'Selfless Spirit'); [1, 2].forEach(() => { const t = putOn(s.b, 'Memnite'); t.token = true; });
  const r = cast(s.a, 'Wrath of God', true), tx = notes(r.ev);
  check('Ainok Strike Leader is sacrificed (the tokens survive)', /Ainok Strike Leader is sacrificed/.test(tx) && s.b.battlefield.filter(q => q.token).length === 2, tx.slice(0, 200));
  check('Selfless Spirit is not sacrificed on top (its indestructible would only repeat that cover)', !/Selfless Spirit is sacrificed/.test(tx), tx.slice(0, 300));
});

// G) fuse works from hand only
T('G: Wear // Tear: fuse only from hand (a graveyard cast gets exactly one half)', () => {
  for (const from of ['hand', 'yard']) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.a, 2, 'Plains'); const art = putOn(s.b, 'Sol Ring');
    const i = X.inst(s.a, 'Wear // Tear'); if (from === 'hand') s.a.hand.push(i); else { s.a.graveyard.push(i); i.yardCastTurn = s.a.turn; i.permFrom = 'graveyard'; }
    const ev = G.castCard(s.a, i, from === 'yard') || []; G.flushLeaves(s.a, ev);
    if (from === 'hand') check('from hand the autopilot fuses both halves (Wear destroys the Sol Ring)', i.spreeModes.length === 2 && !s.b.battlefield.includes(art), JSON.stringify(i.spreeModes));
    else check('from the graveyard only the first half is cast, no fuse', i.spreeModes.length === 1 && s.b.battlefield.includes(art), JSON.stringify(i.spreeModes));
  }
});
T('G: a seated person is not offered the second fused half for a graveyard cast, and is for a cast from hand', () => {
  for (const from of ['hand', 'yard']) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.a, 2, 'Plains'); putOn(s.b, 'Sol Ring');
    const i = X.inst(s.a, 'Wear // Tear'); if (from === 'hand') s.a.hand.push(i); else { s.a.graveyard.push(i); i.yardCastTurn = s.a.turn; i.permFrom = 'graveyard'; }
    let more = 0; X.seated(s.a, (d) => { if (d.kind === 'mode' && d.spree === 'more') more++; return undefined; }, () => { G.flushLeaves(s.a, G.castCard(s.a, i, from === 'yard') || []); });
    check(from === 'hand' ? 'from hand the "more" question is asked' : 'from the graveyard it is never asked', from === 'hand' ? more > 0 : more === 0, 'asked ' + more);
  }
});

// H) Jeska's Will with no commander: choose one, one shared selection; the seated defaults are the autopilot's game
T("H: Jeska's Will without a commander: autopilot and a seated person's defaults give the same single-mode result", () => {
  const run = mode => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); for (let k = 0; k < 5; k++) s.b.hand.push(X.inst(s.b, 'Memnite'));
    const ex = s.a.hand.filter(i => i.temp != null).length, fl = s.a.floating.length, h0 = s.a.hand.length; let q = null;
    if (mode === 'auto') cast(s.a, "Jeska's Will", true); else X.seated(s.a, (d, qq) => { if (d.kind === 'mode') q = qq; return undefined; }, () => cast(s.a, "Jeska's Will", true));
    return { temp: s.a.hand.filter(i => i.temp != null).length - ex, fl: s.a.floating.length - fl, hand: s.a.hand.length - h0, q };
  };
  const au = run('auto'), pe = run('seat');
  check('autopilot: exiles three to play, no red mana (one mode only)', au.temp === 3 && au.fl === 0, JSON.stringify([au.temp, au.fl]));
  check('seated, all defaults: the same state', pe.temp === au.temp && pe.fl === au.fl && pe.hand === au.hand, JSON.stringify([pe.temp, pe.fl, pe.hand]) + ' vs ' + JSON.stringify([au.temp, au.fl, au.hand]));
  check('the seated question is "choose one" with the exile mode as default', !!pe.q && pe.q.max === 1 && pe.q.options.length === 2, pe.q && JSON.stringify([pe.q.min, pe.q.max]));
});

X.done();
