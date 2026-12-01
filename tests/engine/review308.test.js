// Review 308 (Codex, five P2 findings on the v303 bundle): each one reproduced first.
const X = require('./ct51-lib.js')(['Merfolk Looter', 'Royal Assassin', 'Pyrokinesis', 'Fury', 'Thalia, Guardian of Thraben', 'Foil', 'The Gitrog Monster', 'Marauding Mako', "K'rrik, Son of Yawgmoth", 'Snuff Out', 'Lightning Bolt', 'Island', 'Swamp', 'Mountain', 'Serra Angel', 'Cyclonic Rift']);
const { G, D, check, inst, putOn, lands, T, seated, duel, has, inGy, inEx, inHand } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const castP = (g, n, ans) => { const py = inst(g, n); g.hand.push(py); let ev = []; const qs = seated(g, ans, () => { ev = G.castCard(g, py) || []; G.flushLeaves(g, ev); }); return { py, ev, qs }; };

// cancellation goes through the clone-and-replay of D.resolveSync (a cancel drops the clone): run an action that way, answering each question with ans(q)
const sync = (s, run, ans) => { D.seat(s.a); const qs = []; const r = D.resolveSync([s.a, s.b], 0, run, q => { qs.push(q); return ans(q); }); return { r, qs }; };
const looterScene = () => { const s = duel(); s.a.activeTurn = true; const l = putOn(s.a, 'Merfolk Looter'); ['Lightning Bolt', 'Island', 'Swamp'].forEach(n => s.a.hand.push(inst(s.a, n))); return { s, l }; };
T('1 Merfolk Looter: the loot discard (resolution) is asked WITHOUT Cancel; the draw is kept, the Looter tapped', () => {
  const { s, l } = looterScene(); const lib0 = s.a.library.map(i => i.iid).join();
  const { r, qs } = sync(s, gs => { const p = gs[0].battlefield.find(x => x.iid === l.iid); return G.useAbility(gs[0], p, 0); }, q => (q.kind === 'discard' && q.cancel ? 'cancel' : 'auto'));
  const dq = qs.find(q => q.kind === 'discard');
  check('the discard of the loot is asked', !!dq, qs.map(q => q.kind).join());
  check('...with no Cancel (it is resolution, not a cost)', !!dq && !dq.cancel, dq && dq.cancel);
  check('...so the ability was used (not D.CANCEL): Looter tapped, library one shorter', r !== D.CANCEL && l.tapped && s.a.library.map(i => i.iid).join() !== lib0, String(r === D.CANCEL) + '/' + l.tapped);
});
T('1b a target question of an activation is still cancellable, and cancelling changes nothing (Royal Assassin)', () => {
  const s = duel(); s.a.activeTurn = true; const l = putOn(s.a, 'Royal Assassin'); const ang = putOn(s.b, 'Serra Angel'); ang.tapped = true; putOn(s.b, 'Wurmcoil Engine'); s.b.battlefield.forEach(p => { p.tapped = true; });
  const { r, qs } = sync(s, gs => G.useAbility(gs[0], gs[0].battlefield.find(x => x.iid === l.iid), 0), q => (q.cancel ? 'cancel' : 'auto'));
  check('a question with Cancel is asked at activation', qs.some(q => q.cancel), qs.map(q => q.kind + ':' + q.cancel).join());
  check('...cancel gives D.CANCEL; the real game is untouched (Assassin untapped, Angel alive)', r === D.CANCEL && !l.tapped && has(s.b, ang));
});
T('2 Pyrokinesis: more creatures selected than damage (4): at most 4 are selectable and the shares are positive and sum to 4', () => {
  const s = duel(); s.a.activeTurn = true; const angels = []; for (let k = 0; k < 6; k++) angels.push(putOn(s.b, 'Serra Angel')); s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  let popt = null, shareQs = 0; const { py } = castP(s.a, 'Pyrokinesis', (d, q) => { if (d.kind === 'target' && d.what === 'divide') { popt = d.pick; return angels.slice(); } if (d.kind === 'mode' && d.what === 'divideShare') { shareQs++; return d.options[0]; } });
  const marked = angels.map(a => a.dmg || 0), total = marked.reduce((t, x) => t + x, 0);
  check('the question lets pick at most 4 (the damage), not 6', popt === 4, String(popt));
  check('the damage marked in all is exactly 4 (not 5, no negative share)', total === 4 && marked.every(x => x >= 0), marked.join());
  check('...four creatures got 1 each (each share at least 1)', marked.filter(x => x === 1).length === 4, marked.join());
});
T('3 a 3-seat pod: Thalia on the THIRD seat taxes the alternative cost of seat A, whoever its current opponent is', () => {
  const [A, B, C] = pod(); A.activeTurn = true; putOn(C, 'Thalia, Guardian of Thraben'); A.hand.push(inst(A, 'Lightning Bolt')); const py = inst(A, 'Pyrokinesis'); A.hand.push(py);
  const ways = () => G.altWays(A, py);
  check('(setup) A\'s opponent is not C', A.opp !== C);
  check('no mana: the exile way is NOT offered (it costs {1} more)', ways().length === 0, ways().map(w => w.id + ':' + w.tax).join());
  lands(A, 1, 'Mountain'); const w = ways(); check('with one land it is offered with tax 1', w.length === 1 && w[0].tax === 1, w.map(x => x.id + ':' + x.tax).join());
  const castR = castP(A, 'Pyrokinesis', undefined); const tapped = A.battlefield.filter(p => p.asLand && p.tapped).length;
  check('...casting it pays the {1}: the land is tapped', tapped === 1, String(tapped));
});
// the responder's (seated person) response to a spell cast by the other side: `card` is in hand, the answer picks it
const respond = (resp, caster, card, spell) => { const c = inst(resp, card); resp.hand.push(c); seated(resp, (d, q) => { if (d.kind === 'counter') return d.options.find(o => o.c === c); }, () => { X.cast(caster, spell, true); }); return c; };
T('4 Foil: the two discarded cards go through the discard path: madness/discard triggers (Gitrog draws, Mako counters)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const gt = putOn(s.b, 'The Gitrog Monster'), mk = putOn(s.b, 'Marauding Mako'); const isl = inst(s.b, 'Island'); s.b.hand.push(isl, inst(s.b, 'Lightning Bolt'));
  const cnt = () => typeof mk.counters === 'number' ? mk.counters : ((mk.counters && mk.counters['+1/+1']) || 0), c0 = cnt(), lib0 = s.b.library.length;
  respond(s.b, s.a, 'Foil', 'Sol Ring');
  check('the spell is countered and both cards are in the graveyard', !s.a.battlefield.some(p => p.card.name === 'Sol Ring') && inGy(s.b, 'Island') && inGy(s.b, 'Lightning Bolt'), s.b.graveyard.map(i => i.card.name) + '');
  check('Marauding Mako got 2 counters (one per card discarded)', cnt() - c0 === 2, JSON.stringify(mk.counters));
  check('The Gitrog Monster drew a card (a land card went to the graveyard)', s.b.library.length === lib0 - 1, lib0 + ' -> ' + s.b.library.length);
});
T("5 K'rrik + Snuff Out's 4-life alternative: only 4 life is paid (no stale {B} -> 2 life)", () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, "K'rrik, Son of Yawgmoth"); lands(s.a, 1, 'Swamp'); const ang = putOn(s.b, 'Serra Angel'); s.a.life = 20;
  const { py } = castP(s.a, 'Snuff Out', (d, q) => { if (d.kind === 'mode' && d.what === 'altCost') return d.options.find(o => o.mode === 'life'); });
  check('Snuff Out was cast for its alternative cost (the Angel is destroyed)', !has(s.b, ang) && inGy(s.a, 'Snuff Out'), 'angel ' + has(s.b, ang));
  check('exactly 4 life was paid (20 -> 16)', s.a.life === 16, String(s.a.life));
  check('...and the Swamp was not tapped (no mana was paid)', !s.a.battlefield.some(p => p.asLand && p.tapped));
});
X.done();
