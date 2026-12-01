// Teach ct54, part D (owner: "cyclonic rift overload feature should selectable if you have enough mana"): a person chooses normal cast or overload whenever the overload cost is payable.
const X = require('./ct51-lib.js')(['Cyclonic Rift', 'Winds of Abandon', 'Electrickery', 'Vandalblast', "Mizzix's Mastery", 'Serra Angel', 'Sol Ring', 'Thalia, Guardian of Thraben']);
const { G, check, inst, putOn, lands, T, seated, duel, has, inGy, inHand, names } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const cast = (g, n, pick) => { const i = inst(g, n); g.hand.push(i); const qs = []; seated(g, (d, q) => { if (d.kind === 'mode' && d.what === 'altCost') { qs.push(d.options.map(o => o.mode + ' | ' + o.text)); return pick ? d.options.find(o => o.mode === pick) : undefined; } if (d.kind === 'target') return undefined; }, () => { const ev = G.castCard(g, i) || []; G.flushLeaves(g, ev); }); return { i, qs }; };
T('1 Cyclonic Rift: 7 mana: the cast offers two options with their mana costs; overload bounces EVERY nonland permanent the opponents control', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 7, 'Island'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Llanowar Elves');
  const r = cast(s.a, 'Cyclonic Rift', 'overload'); check('a question with both ways: mana ({1}{U}) and overload ({6}{U})', r.qs.length === 1 && /mana \| .*\{1\}\{U\}/.test(r.qs[0][0]) && /overload \| Overload \{6\}\{U\}/.test(r.qs[0][1]), JSON.stringify(r.qs));
  check('all three nonland permanents of the opponent returned to hand; the lands stay', !s.b.battlefield.some(p => !p.asLand) && s.b.hand.length >= 3, names(s.b));
  check('the 7 lands were tapped', s.a.battlefield.filter(p => p.tapped).length === 7);
  const t = duel(); t.a.activeTurn = true; lands(t.a, 7, 'Island'); putOn(t.b, 'Serra Angel'); putOn(t.b, 'Sol Ring'); const r2 = cast(t.a, 'Cyclonic Rift', 'mana'); check('choosing the normal cast bounces one permanent for {1}{U}', t.b.battlefield.filter(p => !p.asLand).length === 1 && t.a.battlefield.filter(p => p.tapped).length === 2, names(t.b));
});
T('2 with too little mana only the normal cast exists (no question); the tax counts', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); putOn(s.b, 'Serra Angel'); const r = cast(s.a, 'Cyclonic Rift'); check('6 lands: no overload question', r.qs.length === 0);
  const t = duel(); t.a.activeTurn = true; lands(t.a, 7, 'Island'); putOn(t.b, 'Thalia, Guardian of Thraben'); const i = inst(t.a, 'Cyclonic Rift'); t.a.hand.push(i); check('Thalia: overload costs {1} more: 7 lands are not enough', !G.altWays(t.a, i).some(w => w.id === 'overload'));
});
T('3 every overload card offers it: Winds of Abandon, Electrickery, Vandalblast, Mizzix\'s Mastery', () => {
  for (const [n, lc] of [['Winds of Abandon', 6], ['Electrickery', 2], ['Vandalblast', 5], ["Mizzix's Mastery", 8]]) { const s = duel(); s.a.activeTurn = true; lands(s.a, lc, 'Plains'); lands(s.a, 8, 'Mountain'); const i = inst(s.a, n); s.a.hand.push(i); check(n + ': overload is a way when payable', G.altWays(s.a, i).some(w => w.id === 'overload'), G.altWays(s.a, i).map(w => w.id).join()); const t = duel(); const j = inst(t.a, n); t.a.hand.push(j); check(n + ': not offered with no mana', !G.altWays(t.a, j).some(w => w.id === 'overload')); }
});
T('4 Electrickery overloaded damages EVERY opposing creature; the default answer of a person equals the autopilot (no question needed when it prefers the plain cast)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Mountain'); const e1 = putOn(s.b, 'Llanowar Elves'), e2 = putOn(s.b, 'Llanowar Elves'); const r = cast(s.a, 'Electrickery', 'overload'); check('both Elves took 1 and died', !has(s.b, e1) && !has(s.b, e2), names(s.b));
});
T('5 pod: Cyclonic Rift overloaded bounces the permanents of BOTH opponents', () => {
  const [a, b, c] = pod(); a.activeTurn = true; lands(a, 7, 'Island'); putOn(b, 'Serra Angel'); putOn(c, 'Sol Ring'); cast(a, 'Cyclonic Rift', 'overload'); check('B and C have no nonland permanents', !b.battlefield.some(p => !p.asLand) && !c.battlefield.some(p => !p.asLand), names(b) + ' | ' + names(c));
});
X.done();
