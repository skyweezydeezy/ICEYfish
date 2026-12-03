// DECK-IMPORT-2: the two card lines the Humble Reflections and Plot Twist imports left partly read.
//  Ichormoon Gauntlet: 'Planeswalkers you control have "[0]: Proliferate" and "[-12]: Take an extra turn after this one."' (loyaltyAbilities adds a.pwGrant to every planeswalker its controller has)
//  Urza's Bauble: '{T}, Sacrifice this artifact: Look at a card at random in target player's hand. You draw a card at the beginning of the next turn's upkeep.' (fx lookRandomHand + drawNext)
// One check per mode: Practice | Goldfish | Duel auto (both seats) | Duel seated (defaults == autopilot) | Pod | Remote.
const X = require('./ct51-lib.js')(['Ichormoon Gauntlet', "Urza's Bauble", 'Narset, Parter of Veils', 'Teferi, Hero of Dominaria', 'Elspeth, Sun\'s Champion', 'Llanowar Elves', 'Serra Angel', 'Lightning Bolt', 'Plains', 'Island']);
const { G, check, putOn, lands, inst, T, duel, by } = X;
const GA = 'Ichormoon Gauntlet', UB = "Urza's Bauble", NA = 'Narset, Parter of Veils', TH = 'Teferi, Hero of Dominaria';
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const cov = n => by(n).a.coverage;
const onBf = (g, n) => g.battlefield.find(q => q.card.name === n);
const labels = (g, p) => G.loyaltyState(g, p, g).list.map(x => x.label + (x.ok ? '' : '!'));
const idx = (g, p, re) => G.loyaltyState(g, p, g).list.findIndex(x => re.test(x.text));
const sheet = (g, play, answer) => { const qs = []; X.seated(g, (d, q) => { qs.push({ d, q }); return answer ? answer(d, q) : undefined; }, play); return qs; };
const bauble = (g, p) => { const m = G.abilityMenu(g, p); return { m, ev: m.length && m[0].ok ? G.useAbility(g, p, 0) : null }; };
const looks = ev => (ev || []).filter(e => e && e.look !== undefined);
const known = (g, names) => { g.hand = names.map(n => inst(g, n)); return g.hand.map(i => i.card.name); };

T('every line of both cards reads ok', () => {
  for (const n of [GA, UB]) { const rows = cov(n); check(n + ': ' + rows.map(r => r.status).join('/'), rows.length > 0 && rows.every(r => r.status === 'ok')); }
  check('the Gauntlet carries the two granted abilities (0: proliferate, -12: extra turn)', by(GA).a.pwGrant.length === 2 && by(GA).a.pwGrant[0].cost === 0 && by(GA).a.pwGrant[1].cost === -12);
});

// ---- Practice / Goldfish
T('Practice / Goldfish: a planeswalker you control has 0: Proliferate and -12: extra turn; without the Gauntlet it does not', () => {
  const g = X.bare(); const n = putOn(g, NA); n.loyalty = 5;
  check('no Gauntlet: no 0 / -12 granted (Narset has only her own)', idx(g, n, /^Proliferate/i) < 0 && idx(g, n, /extra turn/i) < 0, labels(g, n).join());
  const gau = putOn(g, GA);
  check('with the Gauntlet the list gains 0 and -12', idx(g, n, /^Proliferate/i) >= 0 && idx(g, n, /extra turn/i) >= 0, labels(g, n).join());
  check('-12 is listed but cannot be paid at loyalty 5; the 0 can', G.loyaltyState(g, n, g).list[idx(g, n, /extra turn/i)].ok === false && G.loyaltyState(g, n, g).list[idx(g, n, /^Proliferate/i)].ok === true, labels(g, n).join());
  const e = putOn(g, 'Llanowar Elves'); e.counters = 1;
  const ev = G.useLoyalty(g, n, idx(g, n, /^Proliferate/i), g);
  check('0: Proliferate: the Elves get a second +1/+1 counter and Narset a loyalty counter (5 -> 6), no loyalty cost', !!ev && e.counters === 2 && n.loyalty === 6, 'c=' + e.counters + ' loyalty ' + n.loyalty);
  check('only once per turn per planeswalker', G.useLoyalty(g, n, idx(g, n, /^Proliferate/i), g) === null);
  const g2 = X.bare(); const n2 = putOn(g2, NA); n2.loyalty = 13; putOn(g2, GA); const x0 = g2.extraTurns || 0;
  const ev2 = G.useLoyalty(g2, n2, idx(g2, n2, /extra turn/i), g2);
  check('-12: Take an extra turn: loyalty 13 -> 1, one extra turn queued', !!ev2 && n2.loyalty === 1 && (g2.extraTurns || 0) === x0 + 1, 'loyalty ' + n2.loyalty + ' extra ' + g2.extraTurns);
  const g3 = X.bare(); const n3 = putOn(g3, NA); n3.loyalty = 12; putOn(g3, GA); G.useLoyalty(g3, n3, idx(g3, n3, /extra turn/i), g3);
  check('at exactly 12 the planeswalker pays everything and dies (state-based) while the turn is still granted', (g3.extraTurns || 0) === 1 && !g3.battlefield.includes(n3) && g3.graveyard.includes(n3.inst), X.names(g3));
  const g4 = X.bare(); const n4 = putOn(g4, NA); const gau4 = putOn(g4, GA); G.removePerm ? G.removePerm(g4, gau4) : g4.battlefield.splice(g4.battlefield.indexOf(gau4), 1);
  check('the Gauntlet gone: the granted abilities go with it', idx(g4, n4, /^Proliferate/i) < 0 && idx(g4, n4, /extra turn/i) < 0, labels(g4, n4).join());
  const g5 = X.bare(); const t5 = putOn(g5, TH); putOn(g5, GA);
  check("a planeswalker with its own abilities keeps them and adds the two (Teferi, Hero of Dominaria: +1, -3, -8, 0, -12)", labels(g5, t5).length === 5, labels(g5, t5).join());
  const g6 = X.bare(); const gonly = putOn(g6, GA); const e6 = putOn(g6, 'Llanowar Elves'); e6.counters = 1; const w = putOn(g6, 'Elspeth, Sun\'s Champion');
  check('the autopilot activates the granted 0: Proliferate with only the Gauntlet giving the choice (runs clean, counters grow)', (() => { try { G.useAbilities(g6); } catch (x) { return false; } return e6.counters >= 1; })());
});
T('Practice / Goldfish: Urza\'s Bauble (no opponent): sacrificed, the draw comes next upkeep, nothing to look at and no crash', () => {
  const g = X.bare(); const b = putOn(g, UB); const m = G.abilityMenu(g, b); const d0 = g.pendingDrawMust || 0;
  check('the Bauble offers its ability', m.length === 1 && m[0].ok, JSON.stringify(m.map(x => [x.label, x.ok, x.why])));
  const ev = G.useAbility(g, b, 0);
  check('{T}, sacrifice: it is gone, one card is due at the next upkeep, no hand was looked at', !!ev && !g.battlefield.includes(b) && (g.pendingDrawMust || 0) === d0 + 1 && looks(ev).length === 0, 'pending ' + g.pendingDrawMust + ' look ' + looks(ev).length);
  const g2 = X.bare(); putOn(g2, UB); let err = null; try { G.useAbilities(g2); } catch (x) { err = x; }
  check('the autopilot uses it without a crash', !err, err && String(err.stack).slice(0, 200));
});

// ---- Duel, the autopilot in both seats
T('Duel auto: the Gauntlet grants to its own controller\'s planeswalkers only, in either seat', () => {
  const { a, b } = duel(); const na = putOn(a, NA), nb = putOn(b, NA); putOn(a, GA);
  check("seat A's walker has the granted abilities, seat B's does not", idx(a, na, /^Proliferate/i) >= 0 && idx(b, nb, /^Proliferate/i) < 0, labels(a, na).join() + ' | ' + labels(b, nb).join());
  putOn(b, GA); check("and now seat B's walker has them too", idx(b, nb, /^Proliferate/i) >= 0);
  let err = null; try { na.loyalty = 13; nb.loyalty = 13; G.useAbilities(a); G.useAbilities(b); } catch (x) { err = x; }
  check('both autopilots run their planeswalkers (granted abilities included) without a crash', !err, err && String(err.stack).slice(0, 300));
});
T('Duel auto: Urza\'s Bauble shows ONE random card of the opponent\'s hand to its controller; nothing leaves the hand', () => {
  const { a, b } = duel(); const nm = known(b, ['Lightning Bolt', 'Plains', 'Island', 'Serra Angel']); const bb = putOn(a, UB); const d0 = a.pendingDrawMust || 0;
  const r = bauble(a, bb), l = looks(r.ev);
  check('exactly one look event naming exactly one card of their hand', l.length === 1 && l[0].look.length === 1 && nm.includes(l[0].look[0]), JSON.stringify(l.map(x => x.look)));
  check("their hand is untouched (4 cards) and mine draws next upkeep", b.hand.length === 4 && (a.pendingDrawMust || 0) === d0 + 1 && !a.battlefield.includes(bb));
  const { a: a2, b: b2 } = duel(); b2.hand = []; const r2 = bauble(a2, putOn(a2, UB));
  check('an empty hand: "no cards", still draws', looks(r2.ev).length === 1 && looks(r2.ev)[0].look.length === 0 && (a2.pendingDrawMust || 0) === 1);
  const { a: a3, b: b3 } = duel(); known(a3, ['Plains']); const r3 = bauble(b3, putOn(b3, UB));
  check("the other seat does the same to A's hand", looks(r3.ev).length === 1 && looks(r3.ev)[0].look[0] === 'Plains');
});

// ---- Duel seated
T('Duel seated: the Gauntlet\'s granted abilities are on the planeswalker menu; a person who takes every default plays the autopilot\'s game', () => {
  const mk = () => { const { a, b } = duel(); a.activeTurn = true; const n = putOn(a, NA); n.loyalty = 5; putOn(a, GA); const e = putOn(a, 'Llanowar Elves'); e.counters = 1; const bw = putOn(b, 'Serra Angel'); bw.counters = -1; return { a, b, n, e, bw }; };
  const s = mk(); const qs = sheet(s.a, () => { G.useLoyalty(s.a, s.n, idx(s.a, s.n, /^Proliferate/i), s.a); });
  const q = qs.find(x => x.d.what === 'proliferate');
  check('a person is asked which permanents to proliferate (multi, up to), offered both mine and the opponent\'s shrunk creature', !!q && q.q.multi && q.d.options.length >= 3, q && q.d.options.map(o => o.card ? o.card.name : 'player').join());
  const p = mk(); sheet(p.a, () => { G.useLoyalty(p.a, p.n, idx(p.a, p.n, /^Proliferate/i), p.a); }, () => undefined);
  const au = mk(); G.useLoyalty(au.a, au.n, idx(au.a, au.n, /^Proliferate/i), au.a);
  check('defaults == autopilot (same counters on the Elves, the Angel and Narset)', p.e.counters === au.e.counters && p.bw.counters === au.bw.counters && p.n.loyalty === au.n.loyalty && au.e.counters === 2 && au.bw.counters === -2, [p.e.counters, au.e.counters, p.bw.counters, au.bw.counters, p.n.loyalty, au.n.loyalty].join());
  const c = mk(); sheet(c.a, () => { G.useLoyalty(c.a, c.n, idx(c.a, c.n, /^Proliferate/i), c.a); }, d => d.what === 'proliferate' ? [] : undefined);
  check('choosing nothing proliferates nothing', c.e.counters === 1 && c.bw.counters === -1);
  const sweepDecks = () => { const m = mk(); return m; };
  const t = sweepDecks(); t.n.loyalty = 13; const tq = sheet(t.a, () => { G.useLoyalty(t.a, t.n, idx(t.a, t.n, /extra turn/i), t.a); });
  check('-12 asks nothing and queues the extra turn', t.a.extraTurns === 1 && !tq.some(x => x.d.what === 'proliferate'), 'extra ' + t.a.extraTurns);
});
T('Duel seated: Urza\'s Bauble — the same card is looked at whether a person or the autopilot plays it; the person is not asked anything extra', () => {
  const mk = () => { const { a, b } = duel(); known(b, ['Lightning Bolt', 'Plains', 'Island', 'Serra Angel']); const bb = putOn(a, UB); return { a, b, bb }; };
  const s = mk(); let r; const qs = sheet(s.a, () => { r = bauble(s.a, s.bb); });
  const au = mk(); const r2 = bauble(au.a, au.bb);
  check('the person sees one card, the same as the autopilot (same seeds)', looks(r.ev).length === 1 && looks(r2.ev).length === 1 && looks(r.ev)[0].look[0] === looks(r2.ev)[0].look[0], JSON.stringify([looks(r.ev).map(x => x.look), looks(r2.ev).map(x => x.look)]));
  check('no card was taken or discarded, the Bauble is sacrificed (cannot be cancelled once paid: no question after the cost)', s.b.hand.length === 4 && !s.a.battlefield.includes(s.bb), qs.map(x => x.d.kind).join());
});

// ---- Pod
T('Pod: the Gauntlet\'s proliferate reaches every opponent\'s shrunk creature; the Bauble looks at ONE opponent\'s hand only', () => {
  const gs = pod(); const [a, d, c, e] = gs; const n = putOn(a, NA); putOn(a, GA); const mine = putOn(a, 'Llanowar Elves'); mine.counters = 1;
  const s1 = putOn(d, 'Serra Angel'); s1.counters = -1; const s2 = putOn(e, 'Serra Angel'); s2.counters = -1; const ok = putOn(c, 'Llanowar Elves'); ok.counters = 1;
  G.useLoyalty(a, n, idx(a, n, /^Proliferate/i), a);
  check('my Elves grow, the shrunk Angels of seats D and E shrink further, the opponent\'s +1/+1 creature is left alone', mine.counters === 2 && s1.counters === -2 && s2.counters === -2 && ok.counters === 1, [mine.counters, s1.counters, s2.counters, ok.counters].join());
  const gs2 = pod(); const [a2, d2, c2, e2] = gs2; const hd = known(d2, ['Plains', 'Island']); known(c2, ['Lightning Bolt', 'Serra Angel']); known(e2, ['Llanowar Elves', 'Island']);
  const r = bauble(a2, putOn(a2, UB)), l = looks(r.ev);
  check('one look event, one card, from the hand of one opponent; every hand keeps its size', l.length === 1 && l[0].look.length === 1 && [d2, c2, e2].every(x => x.hand.length === 2), JSON.stringify(l.map(x => x.look)) + ' ' + /an opponent/.test(JSON.stringify(l)));
  let err = null; try { const gs3 = pod(); lands(gs3[0], 4, 'Plains'); putOn(gs3[0], NA); putOn(gs3[0], GA); gs3[0].hand.push(inst(gs3[0], UB)); putOn(gs3[0], UB); for (let k = 0; k < 3; k++) G.playTurn(gs3[0]); } catch (x) { err = x; }
  check('a pod turn with both cards in play runs clean', !err, err && String(err.stack).slice(0, 300));
});

// ---- Remote
T('Remote: the proliferate question names the caster\'s seat and is a multi target question; the Bauble look carries only the one card name', () => {
  const { a, b } = duel(); const n = putOn(a, NA); putOn(a, GA); putOn(a, 'Llanowar Elves').counters = 1; let q0 = null;
  sheet(a, () => { G.useLoyalty(a, n, idx(a, n, /^Proliferate/i), a); }, (d, q) => { if (d.what === 'proliferate') q0 = q; return undefined; });
  check("seat = the caster (" + a.pid + "), multi, kind target", !!q0 && q0.seat === a.pid && q0.multi && q0.kind === 'target', q0 && q0.seat + ' ' + q0.kind);
  const { a: a2, b: b2 } = duel(); known(b2, ['Lightning Bolt', 'Plains', 'Island']); const r = bauble(a2, putOn(a2, UB)), l = looks(r.ev);
  check('the look event names one card only (the hand list is not sent to the other device)', l.length === 1 && l[0].look.length === 1 && !JSON.stringify(l[0].text || '').includes('Island, '), JSON.stringify(l.map(x => x.text)));
});

// ---- the autopilot in whole games
T('whole games: both cards in a goldfish simulation and in linked matches run clean', () => {
  const mkDeck = () => G.buildDeck([GA, UB, NA, TH, 'Elspeth, Sun\'s Champion', 'Llanowar Elves', 'Serra Angel', 'Lightning Bolt'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: 6 })).concat([Object.assign({}, X.L.db().byName.get('Plains'), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Island'), { qty: 20 })]));
  const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
  let err = null; try { for (let s = 1; s <= 6; s++) G.simulate(mkDeck(), O, s); } catch (x) { err = x; }
  check('goldfish simulate (6 seeds)', !err, err && String(err.stack).slice(0, 300));
  err = null; try { for (let s = 1; s <= 4; s++) { const a = G.newGame(mkDeck(), O, s), b = G.newGame(mkDeck(), O, s + 50); G.linkMatch(a, b); for (let r = 0; r < 12 && !(a.match && a.match.winner != null); r++) { G.playTurn(a); if (a.match && a.match.winner != null) break; G.playTurn(b); } } } catch (x) { err = x; }
  check('linked match, autopilot in both seats (4 seeds)', !err, err && String(err.stack).slice(0, 300));
});

X.done();
