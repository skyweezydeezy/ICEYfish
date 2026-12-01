// Teach ct54 (Teach #305 Pyrokinesis), part A: the exile-a-card alternative cost for a PERSON, and the divided damage (any number of targets, each share locked at cast, damage marked then state-based actions).
const X = require('./ct51-lib.js')(['Pyrokinesis', 'Snapback', 'Force of Vigor', 'Thalia, Guardian of Thraben', 'Young Pyromancer', 'Counterspell', 'Lightning Bolt', 'Giant Growth', 'Blossoming Defense', 'Sol Ring', 'Mother of Runes']);
const { G, D, check, by, inst, putOn, lands, T, seated, duel, has, inGy, inEx, inHand, names, isC } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const big = (g, n) => { const p = putOn(g, 'Serra Angel'); return p; };
const ways = (g, i) => G.altWays(g, i).map(w => w.id);
// cast Pyrokinesis as a person; ans(d) answers the questions (undefined = the default)
const castP = (g, ans) => { const py = inst(g, 'Pyrokinesis'); g.hand.push(py); let ev = []; const qs = seated(g, ans, () => { ev = G.castCard(g, py) || []; G.flushLeaves(g, ev); }); return { py, ev, qs }; };

T('1 the hand menu offers Pyrokinesis with NO mana when there is a red card to exile (and not without one)', () => {
  const s = duel(); s.a.activeTurn = true; const py = inst(s.a, 'Pyrokinesis'); s.a.hand.push(py);
  check('no red card: the alternative cost is not offered', ways(s.a, py).length === 0, ways(s.a, py).join());
  s.a.hand.push(inst(s.a, 'Giant Growth')); check('a green card is not red: still not offered', ways(s.a, py).length === 0);
  s.a.hand.push(inst(s.a, 'Lightning Bolt')); check('a red card in hand: offered', ways(s.a, py).join() === 'pitch', ways(s.a, py).join());
  check('...and the card is not payable with mana (no lands)', !G.canPay(G.effectiveCost(s.a, py), G.allUnits(s.a)));
  const bolt = s.a.hand.find(i => i.card.name === 'Lightning Bolt'); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  check('the card itself is never its own pitch card', G.altWays(s.a, py)[0].cands.every(c => c !== py));
});
T('2 casting asks WHICH red card to exile (a normal cast-time question); the chosen card is exiled, the other stays', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.b, 'Serra Angel'); const b1 = inst(s.a, 'Lightning Bolt'), b2 = inst(s.a, 'Lightning Bolt'); s.a.hand.push(b1, b2); b2.tag = 'second';
  const { qs } = castP(s.a, (d, q) => { if (d.kind === 'discard' && d.pitchAlt) return b2; });
  const pq = qs.find(x => x.d.kind === 'discard' && x.d.pitchAlt);
  check('a question asks which red card to exile', !!pq && pq.q.options.length === 2, qs.map(x => x.d.kind).join());
  check('...with a title naming Pyrokinesis', !!pq && /Pyrokinesis/.test(pq.q.title) && /exile/i.test(pq.q.title), pq && pq.q.title);
  check('the chosen Bolt is exiled, the other stays in hand', s.a.exile.includes(b2) && s.a.hand.includes(b1) && !s.a.exile.includes(b1), s.a.exile.length + '/' + s.a.hand.length);
  check('Pyrokinesis is cast (in the graveyard) with no mana paid', inGy(s.a, 'Pyrokinesis'));
});
T('3 with mana AND a red card the person chooses: pay mana, or exile', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Mountain'); const e = putOn(s.b, 'Serra Angel'); const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt);
  let way = null; const r = castP(s.a, (d, q) => { if (d.kind === 'mode' && d.what === 'altCost') { way = d.options.map(o => o.mode).join(); return d.options.find(o => o.mode === 'mana'); } });
  check('the question offers mana and the exile', way === 'mana,pitch', way);
  check('paying mana: the Bolt stays, the lands are tapped', s.a.hand.includes(bolt) && s.a.battlefield.filter(p => p.asLand && p.tapped).length === 6, s.a.battlefield.filter(p => p.tapped).length + '');
});
T('4 default answers = what the autopilot does: payable -> mana; not payable -> the exile', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Mountain'); putOn(s.b, 'Serra Angel'); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  castP(s.a, undefined); check('payable: the default pays mana (the Bolt is kept)', s.a.hand.some(i => i.card.name === 'Lightning Bolt') && s.a.exile.length === 0, s.a.exile.length + '');
  const t = duel(); t.a.activeTurn = true; putOn(t.b, 'Serra Angel'); t.a.hand.push(inst(t.a, 'Lightning Bolt')); castP(t.a, undefined); check('not payable: the default exiles the red card', t.a.exile.some(i => i.card.name === 'Lightning Bolt') && inGy(t.a, 'Pyrokinesis'));
});
T('5 the casting-cost increase (Thalia) is still paid on top of the exile: not offered with no mana, paid with one land', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.b, 'Thalia, Guardian of Thraben'); s.a.hand.push(inst(s.a, 'Lightning Bolt')); const py = inst(s.a, 'Pyrokinesis'); s.a.hand.push(py);
  check('Thalia: no mana, so the exile is not offered', ways(s.a, py).length === 0 && !G.castBlocked(s.a, py) || ways(s.a, py).length === 0, ways(s.a, py).join());
  const e = putOn(s.b, 'Serra Angel'); lands(s.a, 1, 'Mountain'); check('with one land it is offered', ways(s.a, py).join() === 'pitch', ways(s.a, py).join());
  castP(s.a, undefined); const used = s.a.battlefield.filter(p => p.asLand && p.tapped).length; check('...and the {1} of Thalia was paid (the land is tapped)', used === 1, used + '');
});
T('6 cast bookkeeping: counts as a spell cast, cast triggers fire (Young Pyromancer), Counterspell can counter it', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Young Pyromancer'); putOn(s.b, 'Serra Angel'); s.a.hand.push(inst(s.a, 'Lightning Bolt')); const sc = s.a.spellsCast || 0;
  castP(s.a, undefined); check('Young Pyromancer made an Elemental', s.a.battlefield.some(p => p.token && /Elemental/.test(p.card.name)), names(s.a)); check('the cast was counted', (s.a.spellsCast || 0) === sc + 1, String(s.a.spellsCast));
  const t = duel(); t.a.activeTurn = true; const ang = putOn(t.b, 'Serra Angel'); t.a.hand.push(inst(t.a, 'Lightning Bolt')); lands(t.b, 2, 'Island'); t.b.hand.push(inst(t.b, 'Counterspell'));
  castP(t.a, undefined); check('the opponent counters the free Pyrokinesis: the Angel is untouched, the Bolt is gone', has(t.b, ang) && !(ang.dmg > 0) && inEx(t.a, 'Lightning Bolt'), names(t.b));
});
T('7 divided damage: a person chooses the targets AND the split; the damage is MARKED (a survivor keeps it), what is lethal dies', () => {
  const s = duel(); s.a.activeTurn = true; const ang = putOn(s.b, 'Serra Angel'), el = putOn(s.b, 'Llanowar Elves'); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  const { qs } = castP(s.a, (d, q) => { if (d.kind === 'target' && d.what === 'divide') return [ang, el]; if (d.kind === 'mode' && d.what === 'divideShare') return d.options.find(o => o.mode === '3'); });
  check('asked for the targets with options listing the creatures', qs.some(x => x.d.what === 'divide' && x.q.options.length === 2), qs.map(x => x.d.kind + ':' + x.d.what).join());
  check('asked for the Angel\'s share', qs.some(x => x.d.what === 'divideShare'), qs.map(x => x.d.what).join());
  check('the Angel (4/4) took 3 and lives with 3 damage marked', has(s.b, ang) && ang.dmg === 3, 'dmg ' + ang.dmg);
  check('the Elves got the last 1 and died', !has(s.b, el) && s.b.graveyard.some(i => i.card.name === 'Llanowar Elves'), names(s.b));
});
T('8 divided damage on a creature of mine is legal (a person may choose it); the autopilot default never does', () => {
  const s = duel(); s.a.activeTurn = true; const mine = putOn(s.a, 'Llanowar Elves'), ang = putOn(s.b, 'Serra Angel'); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  let offered = null; castP(s.a, (d) => { if (d.kind === 'target' && d.what === 'divide') { offered = d.options.map(o => o.card.name + (s.a.battlefield.includes(o) ? '(mine)' : '')).join(); return undefined; } });
  check('my own creature is among the choices', /Llanowar Elves\(mine\)/.test(offered || ''), offered);
  check('...but the default (the autopilot) leaves it alone', has(s.a, mine) && ang.dmg === 4 || !has(s.b, ang), names(s.a) + ' | ' + names(s.b));
});
T('9 indestructible / protection: the damage is marked but the creature is not removed unconditionally', () => {
  const s = duel(); s.a.activeTurn = true; const ang = putOn(s.b, 'Serra Angel'); G.grantKw(s.b, ang, ['indestructible']); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  castP(s.a, (d) => { if (d.kind === 'target' && d.what === 'divide') return [ang]; });
  check('an indestructible Angel survives 4 damage (damage marked, not destroyed)', has(s.b, ang) && ang.dmg === 4, 'dmg ' + ang.dmg);
  const t = duel(); t.a.activeTurn = true; const a2 = putOn(t.b, 'Serra Angel'); a2.protColors = new Set(['R']); t.a.hand.push(inst(t.a, 'Lightning Bolt'));
  castP(t.a, (d) => { if (d.kind === 'target' && d.what === 'divide') return [a2]; }); check('protection from red: it is not even offered or takes no damage', !(a2.dmg > 0) && has(t.b, a2), 'dmg ' + a2.dmg);
});
T('10 the targets are announced as the spell is cast (a Mother of Runes sees it), and re-checked on resolution: an illegal target\'s share is lost, not redistributed', () => {
  const s = duel(); s.a.activeTurn = true; const ang = putOn(s.b, 'Serra Angel'), el = putOn(s.b, 'Llanowar Elves'); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  const { qs } = castP(s.a, (d, q) => { if (d.kind === 'target' && d.what === 'divide') return [ang, el]; if (d.kind === 'mode' && d.what === 'divideShare') return d.options.find(o => o.mode === '2'); if (d.kind === 'resolve') { const k = s.b.battlefield.indexOf(el); if (k >= 0) { s.b.battlefield.splice(k, 1); s.b.graveyard.push({ iid: 999, card: el.card }); } } });
  check('the Elves left in response: the Angel took only ITS 2 (the Elves\' share is lost, not given to the Angel)', has(s.b, ang) && ang.dmg === 2, 'Angel dmg ' + ang.dmg);
});
T('11 a 3-player pod: the person may split the damage across creatures of TWO different opponents, each takes its own share', () => {
  const [a, b, c] = pod(); a.activeTurn = true; const ab = putOn(b, 'Llanowar Elves'), ac = putOn(c, 'Llanowar Elves'), bb = putOn(b, 'Serra Angel'); a.hand.push(inst(a, 'Lightning Bolt'));
  const { qs } = castP(a, (d) => { if (d.kind === 'target' && d.what === 'divide') { check('the pod offers creatures of both opponents', d.options.some(o => b.battlefield.includes(o)) && d.options.some(o => c.battlefield.includes(o))); return [ab, ac, bb]; } if (d.kind === 'mode' && d.what === 'divideShare') return d.options.find(o => o.mode === '1'); });
  check('each Elves took lethal damage and died (one of B, one of C)', !has(b, ab) && !has(c, ac), names(b) + ' | ' + names(c));
  check('the Angel of B took the remaining 2 and lives', has(b, bb) && bb.dmg === 2, 'dmg ' + bb.dmg);
});
T('12 pod autopilot default: kills what is worth killing among ALL opponents, never my own creatures', () => {
  const [a, b, c] = pod(); a.activeTurn = true; const mine = putOn(a, 'Serra Angel'); const eb = putOn(b, 'Young Pyromancer'), ec = putOn(c, 'Young Pyromancer'); a.hand.push(inst(a, 'Lightning Bolt'));
  castP(a, undefined); check('my creature is untouched', has(a, mine) && !(mine.dmg > 0)); check('at least one Pyromancer died (4 damage: toughness 2 each, both lethal)', !has(b, eb) && !has(c, ec), names(b) + ' | ' + names(c));
});
X.done();
