// Teach #356: The Wandering Emperor. Flash; "As long as The Wandering Emperor entered this turn, you may activate her loyalty abilities any time you
// could cast an instant"; +1 (+1/+1 counter and first strike on up to one creature), -1 (2/2 white Samurai with vigilance), -2 (exile target tapped
// creature, gain 2 life). One check per mode: Practice | Goldfish | Duel auto (both seats) | Duel seated (offer, Cancel, defaults) | Pod | Remote.
const X = require('./ct51-lib.js')(['The Wandering Emperor', 'Plains', 'Wurmcoil Engine', 'Llanowar Elves', 'Serra Angel']);
const { G, D, check, putOn, lands, inst, T, duel, seated, by } = X;
const EMP = 'The Wandering Emperor';
const ab = i => by(EMP).a.pwAbilities[i];
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const keyOf = a => a.pid + ':' + a.turn;
// the Emperor's owner `d` holds her with four Plains; `a` attacks with a creature that taps
const scene = (atk) => { const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(b, 4, 'Plains'); const em = inst(b, EMP); b.hand.push(em); const c = putOn(a, atk || 'Wurmcoil Engine'); return { a, b, em, c }; };
const attack = a => { a.combatDone = false; return G.combat(a); };

T('every line of the card reads ok or neutral', () => {
  const rows = by(EMP).a.coverage;
  check('statuses ' + JSON.stringify(rows.map(r => r.status)), rows.every(r => r.status === 'ok' || r.status === 'neutral'));
  check('the instant-speed line is understood (a.emperor)', by(EMP).a.emperor === true && rows.find(r => /any time you could cast an instant/.test(r.text)).status === 'ok');
  check('Flash is read', by(EMP).keywords.includes('Flash') || by(EMP).a.keywords && by(EMP).a.keywords.includes('Flash'));
  check('the -2 line says what it needs (an opponent)', rows[4].status === 'neutral' && rows[4].tag === 'opp', JSON.stringify(rows[4]));
});

T('Practice / Goldfish: +1 puts a counter and first strike on a creature, -1 makes a 2/2 vigilance Samurai', () => {
  const g = X.bare(); const em = putOn(g, EMP); em.loyalty = 3; const el = putOn(g, 'Llanowar Elves');
  G.activateLoyalty(g, em, ab(0), [], undefined, undefined); G.flushLeaves(g, []);
  check('+1: loyalty 4, the Elves have a +1/+1 counter and first strike', em.loyalty === 4 && el.counters === 1 && G.hasKw(g, el, 'first strike'), em.loyalty + ' c=' + el.counters);
  const g2 = X.bare(); const e2 = putOn(g2, EMP); e2.loyalty = 3;
  G.activateLoyalty(g2, e2, ab(1), [], undefined, undefined); G.flushLeaves(g2, []);
  const s = g2.battlefield.find(q => q.token && /Samurai/.test(q.card.name));
  check('-1: loyalty 2 and a Samurai token, 2/2 white with vigilance', e2.loyalty === 2 && s && G.powerOf(g2, s) === 2 && G.toughnessOf(g2, s) === 2 && G.hasKw(g2, s, 'vigilance') && (s.card.colors || []).includes('W'), s && (s.card.colors + ' ' + G.powerOf(g2, s)));
});
T('Practice / Goldfish: no opponent, no hold: the autopilot casts her in its own main phase and uses her', () => {
  const g = X.bare(); lands(g, 4, 'Plains'); g.hand.push(inst(g, EMP)); g.activeTurn = true;
  for (let k = 0; k < 3; k++) { G.castPhase ? G.castPhase(g) : null; }
  const em = g.battlefield.find(q => q.card.name === EMP);
  check('she is on the battlefield after the main phase', !!em, X.names(g));
  if (em) { G.useAbilities(g); check('she used a loyalty ability this turn (once)', em.pwN === 1 && em.loyalty !== 3, 'pwN=' + em.pwN + ' loy=' + em.loyalty); }
  const r = G.simulate(G.buildDeck([Object.assign({}, X.L.db().byName.get(EMP), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Plains'), { qty: 40 })], []), { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 7);
  check('a goldfish game with 20 Emperors runs clean', !!r);
});

T('Duel auto (seat B owns her): flashed in as they attack, -2 exiles the attacker at instant speed, gain 2', () => {
  const { a, b, em, c } = scene(); const l0 = b.life;
  attack(a);
  const p = b.battlefield.find(q => q.card.name === EMP);
  check('she entered on their turn and is on the battlefield', !!p, X.names(b));
  check('the tapped attacker was exiled (not just blocked) and she used -2: loyalty 1', a.exile.some(i => i.card.name === 'Wurmcoil Engine') && p && p.loyalty === 1, X.names(a) + ' loy=' + (p && p.loyalty));
  check('she gained 2 life and took no combat damage', b.life === l0 + 2, l0 + ' -> ' + b.life);
  check('one activation recorded for that turn (CR 606.3)', p && p.pwOtherN === 1 && p.enterKey === keyOf(a));
  check('the second ability is refused the same turn', p && G.loyaltyState(b, p, a).allowed === 1 && G.loyaltyState(b, p, a).used === 1 && G.loyaltyState(b, p, a).list.every(it => !it.ok));
});
T('Duel auto (seat A owns her, B attacks): the same from the other seat', () => {
  const { a, b } = duel(); b.turn = 5; a.turn = 4; b.activeTurn = true; a.activeTurn = false; lands(a, 4, 'Plains'); a.hand.push(inst(a, EMP)); putOn(b, 'Wurmcoil Engine');
  attack(b);
  const p = a.battlefield.find(q => q.card.name === EMP);
  check('she came in, exiled the attacker', !!p && b.exile.some(i => i.card.name === 'Wurmcoil Engine') && p.loyalty === 1, X.names(a) + ' / ' + X.names(b));
});
T('Duel auto: the opponent controls her and she exiles MY creature; her owner is the caster, not the target', () => {
  const { a, b } = scene('Llanowar Elves'); const mine = putOn(a, 'Serra Angel');
  attack(a);
  check('only the tapped attacker was exiled; the untapped vigilant Angel is untouched', a.exile.some(i => i.card.name === 'Llanowar Elves') && a.battlefield.includes(mine), X.names(a));
});
T('Duel auto: no tapped creature to hit: she is not flashed into combat (she waits for the end step and makes a Samurai)', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(b, 4, 'Plains'); b.hand.push(inst(b, EMP));
  a.combatDone = false; G.combat(a);
  check('not cast during an empty combat', !b.battlefield.some(q => q.card.name === EMP) && b.hand.length === 1, X.names(b));
  const ev = []; G.instantWindow(b, ev, 'end'); G.flushLeaves(b, ev);
  const p = b.battlefield.find(q => q.card.name === EMP);
  check('at their end step she comes in and acts once (+1 or -1)', !!p && p.pwOtherN === 1 && p.loyalty !== 3, X.names(b) + ' loy=' + (p && p.loyalty));
});
T('Duel auto: she acts only the turn she entered; later turns (theirs or hers) the rule does not apply', () => {
  const { a, b, em } = scene(); attack(a);
  const p = b.battlefield.find(q => q.card.name === EMP); p.loyalty = 5;
  a.turn = 6; const st = G.loyaltyState(b, p, a);
  check('their next turn: not allowed (allowed 0, nothing ok)', st.allowed === 0 && st.list.every(it => !it.ok), st.allowed + ' ' + st.why);
  const st2 = G.loyaltyState(b, p); check('on her owner\'s own turn she has the normal one activation', st2.allowed === 1);
});
T('a Wandering Emperor cast on her owner\'s own turn gets no instant-speed activation on their turn', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; lands(b, 4, 'Plains'); const p = putOn(b, EMP);
  check('enterKey is empty and the other-turn allowance is 0', p.enterKey == null && G.loyaltyState(b, p, a).allowed === 0, String(p.enterKey));
});

T('Duel seated: she is offered at instant speed (menu) only while the condition holds; Cancel keeps her unused; defaults = autopilot', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(b, 4, 'Plains');
  const c = putOn(a, 'Wurmcoil Engine'); c.tapped = true;
  const mk = flashed => { const p = putOn(b, EMP); p.enterKey = flashed ? keyOf(a) : null; return p; };
  const p = mk(true);
  const q = D.loyaltyQuestion(b, p, a);
  check('the loyalty menu has three abilities, -2 playable, the autopilot default is -2', q && q.options.length === 3 && !q.options[2].disabled && q.options[2].def === true, q && JSON.stringify(q.options.map(o => [o.label, o.disabled, o.def])));
  check('otherTurnPw says yes on the turn she entered', G.otherTurnPw(b, p, a) === true && D.otherTurnWalkers(b, a).includes(p));
  const before = p.loyalty; let r = null; seated(b, null, () => { r = null; });
  check('Cancel: nothing is spent before an ability is chosen', p.loyalty === before && (p.pwOtherN || 0) === 0);
  const ev = G.useLoyalty(b, p, 2, a);
  check('choosing -2 exiles the tapped creature, +2 life', !!ev && a.exile.some(i => i.card.name === 'Wurmcoil Engine') && p.loyalty === before - 2, X.names(a));
  check('a second use this turn is refused', G.useLoyalty(b, p, 1, a) === null);
  const p2 = mk(false); const none = D.otherTurnWalkers(b, a);
  check('a Wandering Emperor that did NOT enter this turn is not offered', !none.includes(p2) && G.otherTurnPw(b, p2, a) === false);
});

T('Duel seated: taking every default at their attack plays the autopilot\'s game (flash in, -2 on the attacker)', () => {
  const { a, b } = scene(); const qs = [];
  seated(b, (d, q) => { qs.push(d.kind); return undefined; }, () => { attack(a); });
  const p = b.battlefield.find(q => q.card.name === EMP);
  check('same outcome as the autopilot: she is out and the attacker is exiled (questions asked: ' + qs.join(',') + ')', !!p && a.exile.some(i => i.card.name === 'Wurmcoil Engine'), X.names(b) + ' / ' + X.names(a));
});

T('Pod: she acts for her owner; -2 can pick a tapped creature of ANY opponent, not only the nearest', () => {
  const gs = pod(); const [a, d, c, e] = gs; lands(d, 4, 'Plains'); d.hand.push(inst(d, EMP));
  const far = putOn(e, 'Wurmcoil Engine'); far.tapped = true;
  const p = putOn(d, EMP); p.enterKey = keyOf(d.opp);
  const ev = []; G.applyEffects(d, ab(2).fx, p, ev, null); G.flushLeaves(d, ev); G.flushLeaves(e, ev);
  check('the far opponent\'s tapped creature is exiled', e.exile.some(i => i.card.name === 'Wurmcoil Engine') || !e.battlefield.includes(far), X.names(e));
  const gs2 = pod(); const [a2, d2] = gs2; lands(d2, 4, 'Plains'); d2.hand.push(inst(d2, EMP)); putOn(a2, 'Wurmcoil Engine'); a2.activeTurn = true; d2.activeTurn = false;
  let err = null; try { attack(a2); } catch (x) { err = x; }
  check('a pod combat with her in hand runs clean', !err, err && String(err.stack).slice(0, 200));
});

T('Remote: the loyalty question is a kind "loyalty" that carries the planeswalker and its seat, so it goes to the owner\'s device', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; lands(b, 4, 'Plains'); const p = putOn(b, EMP); p.enterKey = keyOf(a);
  const q = D.loyaltyQuestion(b, p, a);
  check('seat = the owner (' + b.pid + '), kind loyalty, optional', q.seat === b.pid && q.kind === 'loyalty' && q.optional === true, q.seat + ' ' + q.kind);
  check('the text says it is an instant-speed turn-of-another-player activation', /another player's turn/.test(q.text), q.text);
});

// Codex review on PR #358 (four findings), fixed by MAIN 8
T('Codex #358: +1 has ONE target: the counter and first strike go on the same creature', () => {
  const fx = ab(0).fx;
  check('+1 is a single counters effect with first strike attached (no separate pump)', fx.length === 1 && fx[0].type === 'counters' && (fx[0].eotKw || []).includes('first strike'), JSON.stringify(fx));
  const g = X.bare(); const em = putOn(g, EMP); em.loyalty = 3; const el = putOn(g, 'Llanowar Elves'); const wu = putOn(g, 'Wurmcoil Engine');
  G.activateLoyalty(g, em, ab(0), [], undefined, undefined); G.flushLeaves(g, []);
  const got = [el, wu].filter(c => c.counters === 1), fs = [el, wu].filter(c => G.hasKw(g, c, 'first strike') && !/Wurmcoil/.test('') );
  check('exactly one creature has the counter, and first strike is only on that one', got.length === 1 && G.hasKw(g, got[0], 'first strike') && [el, wu].filter(c => c !== got[0]).every(c => !G.hasKw(g, c, 'first strike')), [el, wu].map(c => c.card.name + ' c' + c.counters + ' fs' + G.hasKw(g, c, 'first strike')).join(', '));
});
T('Codex #358: the Temporal Archmage emblem still lets her act on later opponent turns', () => {
  const { a, b } = duel(); a.turn = 5; b.turn = 4; lands(b, 4, 'Plains'); const p = putOn(b, EMP); p.enterKey = '9:9'; b.pwAnyTurn = true;
  const st = G.loyaltyState(b, p, a);
  check('with the emblem: allowed 1 on their turn, not "only on your own turn"', st.allowed === 1 && st.why !== 'only on your own turn', st.allowed + ' ' + st.why);
});
T('Codex #358: in a pod, flashed in on a third player\'s turn records THAT player\'s turn (not the focused opponent)', () => {
  const gs = pod(); const [a, d, c, e] = gs; gs.forEach(x => { x.activeTurn = false; }); a.activeTurn = true;
  d.opp = e;          // the owner is focused on someone other than the active player
  const p = putOn(d, EMP);
  const act = gs.find(x => x.activeTurn === true);
  check('enterKey = the active player\'s turn', p.enterKey === keyOf(act), p.enterKey + ' vs ' + keyOf(act));
  check('so she may act on that turn', G.loyaltyState(d, p, act).allowed >= 1);
});
T('Codex #358: a seated owner flashing her into combat chooses among her abilities (default = the autopilot\'s)', () => {
  const { a, b } = scene(); const offered = [];
  seated(b, (d, q) => { if (d.kind === 'protect' && /Wandering Emperor entered this turn/.test(d.why || '')) { offered.push(d.options.slice()); return d.options.find(o => /−1|-1/.test(o)); } return undefined; }, () => { attack(a); });
  const p = b.battlefield.find(q => q.card.name === EMP);
  check('the choice listed her legal abilities (more than one)', offered.length === 1 && offered[0].length >= 2, JSON.stringify(offered));
  check('choosing -1 made a Samurai instead of exiling the attacker', !!p && b.battlefield.some(q => q.token && /Samurai/.test(q.card.name)) && !a.exile.some(i => i.card.name === 'Wurmcoil Engine') && p.loyalty === 2, X.names(b) + ' / ' + X.names(a));
});

X.done();
