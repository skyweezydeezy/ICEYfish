// POD-TARGET: "any target", "target player", "target opponent" names ONE player (CR 115.1, 601.2c), not every opponent. Before this fix a pod's
// non-combat face damage and life loss hit every opponent (dealToOpp's pod branch). The autopilot picks one seat (faceSeat: a lethal hit first,
// else the opponent it faces, else the lowest-life one it can target); a seated person is asked (kind 'player', only legal players).
// "Each opponent" / "each player" stays table-wide; combat damage is untouched. One check per mode: Practice/Goldfish | Duel auto (both seats) |
// Duel seated (defaults == autopilot) | Pod auto | Pod seated | Remote (the question carries the caster's seat).
const X = require('./ct51-lib.js')(['Lightning Bolt', 'Boros Charm', 'Hellrider', 'Broadside Bombardiers', 'Hobgoblin Bandit Lord', 'Stroke of Genius', 'Blood Artist',
  'Diregraf Captain', 'Demon Bolt', 'Gray Merchant of Asphodel', 'Banefire', 'Chandra, Awakened Inferno']);
const { G, D, check, putOn, lands, inst, T, duel, seated, by } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const lives = gs => gs.map(g => g.life);
const diff = (gs, L0) => gs.map((g, i) => L0[i] - g.life).join(',');
const castIt = (g, n) => { lands(g, 6, 'Mountain'); lands(g, 2, 'Plains'); lands(g, 6, 'Island'); const i = inst(g, n); g.hand.push(i); const ev = G.castCard(g, i, true) || []; G.sba(g, ev); return ev; };
const fxOf = (n, k) => { const a = by(n).a; return k === 'tr' ? a.triggers[0].fx : k === 'ab' ? a.activated[0].fx : a.spellFx; };
const run = (g, fx, src) => { const ev = []; G.applyEffects(g, fx, src || null, ev, null); G.sba(g, ev); return ev; };
const BOAST = [{ type: 'damage', n: 3, any: true }];          // Broadside Bombardiers' boast (sim.js: the boast ability applies exactly this effect)
const BANDIT = () => [Object.assign({}, fxOf('Hobgoblin Bandit Lord', 'ab')[0], { n: 2 })];          // its parsed ability, X fixed at 2 Goblins

T('parse: one-target texts carry a seat, each-opponent texts do not', () => {
  const sp = n => JSON.stringify(fxOf(n)), tr = n => JSON.stringify(fxOf(n, 'tr'));
  check('Bolt / Banefire: seat pick', /"seat":"pick"/.test(sp('Lightning Bolt')) && /"seat":"pick"/.test(sp('Banefire')), sp('Lightning Bolt') + sp('Banefire'));
  check('Boros Charm (target player or planeswalker): seat pick', /"seat":"pick"/.test(sp('Boros Charm')), sp('Boros Charm'));
  check('Hellrider (the player it is attacking): seat opp', /"seat":"opp"/.test(tr('Hellrider')), tr('Hellrider'));
  check('Blood Artist (target player) / Diregraf Captain (target opponent): seat pick', /"seat":"pick"/.test(tr('Blood Artist')) && /"seat":"pick"/.test(tr('Diregraf Captain')), tr('Blood Artist') + tr('Diregraf Captain'));
  check('Hobgoblin Bandit Lord ability (any target): seat pick', fxOf('Hobgoblin Bandit Lord', 'ab')[0].seat === 'pick', JSON.stringify(fxOf('Hobgoblin Bandit Lord', 'ab')));
  check('Gray Merchant (each opponent): no seat', !/seat/.test(tr('Gray Merchant of Asphodel')), tr('Gray Merchant of Asphodel'));
  check('Stroke of Genius: target player draws (tp)', fxOf('Stroke of Genius')[0].tp === true, sp('Stroke of Genius'));
});

T('Practice / Goldfish: the stand-in opponent takes it (no seat to choose)', () => {
  const g = X.bare(3); castIt(g, 'Lightning Bolt'); check('Bolt: 3 to the goldfish', g.damage === 3, g.damage);
  const h = X.bare(3); run(h, fxOf('Blood Artist', 'tr'), null); check('Blood Artist drain: 1', h.damage === 1, h.damage);
  const k = X.bare(3); run(k, BANDIT(), null); run(k, BOAST, null); check('Bandit Lord 2 + boast 3: 5', k.damage === 5, k.damage);
  const s = X.bare(3), h0 = s.hand.length; castIt(s, 'Stroke of Genius'); check('Stroke of Genius: the caster draws', s.hand.length > h0, s.hand.length - h0);
});

T('Duel autopilot, both seats: unchanged (the one opponent is hit, the caster is not)', () => {
  for (const side of ['a', 'b']) {
    const s = duel(), me = s[side], you = side === 'a' ? s.b : s.a; me.activeTurn = true; you.activeTurn = false;
    castIt(me, 'Lightning Bolt'); castIt(me, 'Boros Charm'); run(me, fxOf('Hellrider', 'tr'), null); run(me, fxOf('Diregraf Captain', 'tr'), null);
    check(side + ' casts: the other player lost 3+4+1+1 = 9, the caster none', you.life === 31 && me.life === 40, you.life + ' / ' + me.life);
  }
});

T('Duel seated: every default plays the autopilot\'s game; Stroke of Genius may target the opponent', () => {
  const play = person => { const s = duel(); s.a.activeTurn = true; const go = () => { castIt(s.a, 'Lightning Bolt'); castIt(s.a, 'Boros Charm'); }; if (person) seated(s.a, () => undefined, go); else go(); return s.a.life + '/' + s.b.life; };
  check('Bolt + Boros Charm: person on defaults == autopilot', play(true) === play(false), play(true) + ' vs ' + play(false));
  const s = duel(); const hb = s.b.hand.length, ha = s.a.hand.length; let asked = null;
  seated(s.a, d => { if (d.kind === 'player' && d.what === 'draw') { asked = d.options.length; return s.b; } return undefined; }, () => castIt(s.a, 'Stroke of Genius'));
  check('Stroke of Genius: asked (2 players), the opponent draws, the caster does not', asked === 2 && s.b.hand.length > hb && s.a.hand.length === ha, asked + ' ' + (s.b.hand.length - hb) + ' ' + (s.a.hand.length - ha));
  const s2 = duel(), ha2 = s2.a.hand.length; seated(s2.a, () => undefined, () => castIt(s2.a, 'Stroke of Genius')); check('Stroke of Genius on defaults: the caster draws (== autopilot)', s2.a.hand.length > ha2);
});

T('Pod autopilot: one-target damage and life loss hit exactly ONE opponent', () => {
  const one = (fn, want) => { const gs = pod(), L0 = lives(gs); fn(gs); const d = diff(gs, L0); return { d, ok: d === want }; };
  for (const [name, fn, want] of [
    ['Lightning Bolt', gs => castIt(gs[0], 'Lightning Bolt'), '0,3,0,0'],
    ['Banefire (X)', gs => castIt(gs[0], 'Banefire'), null],
    ['Boros Charm', gs => castIt(gs[0], 'Boros Charm'), '0,4,0,0'],
    ['Blood Artist (target player loses 1; you gain 1)', gs => run(gs[0], fxOf('Blood Artist', 'tr')), '-1,1,0,0'],
    ['Diregraf Captain (target opponent loses 1)', gs => run(gs[0], fxOf('Diregraf Captain', 'tr')), '0,1,0,0'],
    ['Hobgoblin Bandit Lord ping (2)', gs => run(gs[0], BANDIT()), '0,2,0,0'],
    ['Broadside Bombardiers boast (3)', gs => run(gs[0], BOAST), '0,3,0,0']]) {
    const r = one(fn, want); const hits = r.d.split(',').slice(1).filter(x => x !== '0').length;
    check(name + ': one opponent (the one faced) loses, the others nothing', want ? r.ok : hits === 1, r.d);
  }
  { const gs = pod(); gs[0].opp = gs[2]; const L0 = lives(gs); run(gs[0], fxOf('Hellrider', 'tr')); check('Hellrider: the player it is attacking (seat 3) only', diff(gs, L0) === '0,0,1,0', diff(gs, L0)); }
  { const gs = pod(); gs[3].life = 3; const L0 = lives(gs); castIt(gs[0], 'Lightning Bolt'); check('Bolt with seat 4 at 3 life: the lethal hit goes to seat 4 (policy: a kill first), only', diff(gs, L0) === '0,0,0,3' && gs[3].dead, diff(gs, L0)); }
  { const gs = pod(); gs[1].hexUntil = gs[1].turn + 1; const L0 = lives(gs); castIt(gs[0], 'Lightning Bolt'); const d = diff(gs, L0).split(','); check('Bolt: the faced opponent has hexproof: another one is hit, never the hexproof one', d[1] === '0' && d.filter(x => x === '3').length === 1, d.join()); }
  { const gs = pod(); gs.slice(1).forEach(o => { o.hexUntil = o.turn + 1; }); const L0 = lives(gs); castIt(gs[0], 'Lightning Bolt'); check('Bolt: every opponent has hexproof: nobody loses life', diff(gs, L0) === '0,0,0,0', diff(gs, L0)); }
});

T('Pod: "each opponent", divided-free table-wide effects and combat stay as they were', () => {
  { const gs = pod(), L0 = lives(gs); run(gs[0], [{ type: 'drain', n: 2 }]); check('each opponent loses 2 (Gray Merchant shape): all three', diff(gs, L0) === '0,2,2,2', diff(gs, L0)); }
  { const gs = pod(), L0 = lives(gs); run(gs[0], [{ type: 'damage', n: 1 }]); check('deals 1 damage to each opponent: all three', diff(gs, L0) === '0,1,1,1', diff(gs, L0)); }
  { const gs = pod(); gs[0].opp = gs[2]; const hr = putOn(gs[0], 'Hellrider'); putOn(gs[0], 'Memnite'); gs[0].turn = 7; const L0 = lives(gs); G.combat(gs[0]);
    const d = diff(gs, L0).split(',').map(Number); check('combat: Hellrider and Memnite attack seat 3: only seat 3 loses (combat + one ping per attacker)', d[1] === 0 && d[3] === 0 && d[2] >= 3, d.join()); }
  { const gs = pod(); const L0 = lives(gs); castIt(gs[0], 'Demon Bolt'); check('Demon Bolt (creature or planeswalker): no player loses life', diff(gs, L0) === '0,0,0,0', diff(gs, L0)); }
});

T('Pod seated: the person picks ONE player from the legal ones; every default == the autopilot', () => {
  const gs = pod(); gs[2].hexUntil = gs[2].turn + 1; let opts = null; const L0 = lives(gs);
  seated(gs[0], d => { if (d.kind === 'player' && d.what === 'face') { opts = d.options.map(o => o.pid); return gs[3]; } return undefined; }, () => castIt(gs[0], 'Lightning Bolt'));
  check('Bolt: asked which player; the hexproof seat 3 is not offered; seat 4 alone loses 3', opts && opts.length === 2 && !opts.includes(gs[2].pid) && diff(gs, L0) === '0,0,0,3', JSON.stringify(opts) + ' ' + diff(gs, L0));
  const same = (label, fn) => { const a = pod(), b = pod(), La = lives(a), Lb = lives(b); fn(a); seated(b[0], () => undefined, () => fn(b)); check(label + ': person on defaults == autopilot', diff(a, La) === diff(b, Lb), diff(a, La) + ' vs ' + diff(b, Lb)); };
  same('Bolt', g => castIt(g[0], 'Lightning Bolt')); same('Boros Charm', g => castIt(g[0], 'Boros Charm')); same('Blood Artist', g => run(g[0], fxOf('Blood Artist', 'tr')));
  same('Bandit Lord', g => run(g[0], BANDIT())); same('boast', g => run(g[0], BOAST)); same('Bolt with a lethal seat', g => { g[2].life = 2; castIt(g[0], 'Lightning Bolt'); });
  const g2 = pod(), L2 = lives(g2); seated(g2[0], d => (d.kind === 'player' && d.what === 'face' ? g2[2] : undefined), () => run(g2[0], fxOf('Diregraf Captain', 'tr')));
  check('Diregraf Captain: the person picks seat 3: only seat 3 loses 1', diff(g2, L2) === '0,0,1,0', diff(g2, L2));
  const g3 = pod(); let n3 = 0, c3 = null; const h3 = g3[2].hand.length;
  seated(g3[0], d => { if (d.kind === 'player' && d.what === 'draw') { n3 = d.options.length; c3 = d.cancel; return g3[2]; } return undefined; }, () => castIt(g3[0], 'Stroke of Genius'));
  check('Stroke of Genius: four players offered (you + 3), seat 3 draws', n3 === 4 && g3[2].hand.length > h3, n3 + ' ' + (g3[2].hand.length - h3));
  const g4 = pod(); let cancel = null; const i4 = inst(g4[0], 'Lightning Bolt'); lands(g4[0], 1, 'Mountain'); g4[0].hand.push(i4);
  seated(g4[0], d => { if (d.kind === 'player' && d.what === 'face') cancel = d.cancel || null; return d.kind === 'target' ? null : undefined; }, () => G.castCard(g4[0], i4));
  check('Bolt cast by a person: the player question offers Cancel (the cast can still be backed out)', !!cancel, cancel);
});

T('Remote (two devices): the player question goes to the caster\'s seat only, lists the legal opponents, and both devices end identical', () => {
  for (const seat of [0, 2]) {
    const dev = () => { const gs = pod(); gs.forEach((x, i) => { D.seat(x); x.activeTurn = i === seat; }); const me = gs[seat]; me.opp = gs[(seat + 1) % 4]; lands(me, 1, 'Mountain'); const bl = inst(me, 'Lightning Bolt'); me.hand.push(bl); return { gs, iid: bl.iid }; };
    const A = dev(), B = dev(), want = A.gs[(seat + 2) % 4].pid, run = gs => G.castCard(gs[seat], gs[seat].hand.find(i => i.iid === A.iid));
    const sent = [], asked = []; let pq = null;
    D.resolveSync(A.gs, seat, run, q => { asked.push(q.seat); if (q.kind === 'player') pq = q; const p = q.kind === 'player' ? q.options.find(o => o.owner === want).k : (q.def && q.def.length ? q.def[0] : 'auto'); sent.push(p); return p; });
    D.resolveSync(B.gs, seat, run, () => sent.shift());
    const hit = A.gs.map(g => 40 - g.life).join(), same = D.dump(A.gs) === D.dump(B.gs);
    check('seat ' + (seat + 1) + ' casts Bolt: asked on seat ' + (seat + 1) + ' only, 3 opponents offered, the chosen one (seat ' + (want + 1) + ') alone hit, both devices identical',
      !!pq && asked.every(x => x === A.gs[seat].pid) && pq.options.length === 3 && pq.options.every(o => o.owner !== A.gs[seat].pid) && hit === A.gs.map(g => g.pid === want ? 3 : 0).join() && same, (pq ? pq.options.map(o => o.owner).join() : 'no player question') + ' asked ' + asked.join() + ' hit ' + hit + ' same ' + same);
  }
});

X.done();
