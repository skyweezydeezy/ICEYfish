// REVIEW 325 (PR #325, Codex findings 1-7): each case reproduces the reported behaviour on a small board and checks the state, not the log.
// Method: tests/engine/ct51-lib.js. Run: node tests/run.js review325
const X = require('./ct51-lib.js')(['Primal Might', 'Goblin Electromancer', 'Fire // Ice', 'Wear // Tear', 'Lightning Strike', 'Samwise the Stouthearted', 'Evolving Wilds', 'Mystic Confluence', 'Aven Interrupter', 'Supreme Verdict', 'Wrath of God', 'Torpor Orb', 'Eldrazi Confluence', 'Grave Titan', 'Steal Enchantment', 'Rhystic Study']);
const { G, check, putOn, lands, T, duel, cast } = X;
const pw = (g, p) => G.powerOf(g, p);

// 1) Primal Might: "up to one target creature you don't control": the +X/+X is not lost when nothing is there to fight
T('Primal Might: +X/+X still goes on my creature with no creature to fight (solo and 1v1)', () => {
  for (const solo of [true, false]) {
    const g = solo ? X.bare(5) : duel().a; g.activeTurn = true; lands(g, 3, 'Forest'); const e = putOn(g, 'Llanowar Elves'); cast(g, 'Primal Might', true);
    check((solo ? 'solo goldfish' : '1v1 empty opposing board') + ': Llanowar Elves is bigger than 1/1 until end of turn', pw(g, e) > 1, 'power ' + pw(g, e));
  }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Forest'); const e = putOn(s.a, 'Llanowar Elves'); const o = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Primal Might', true);
    check('with an opposing creature it cannot kill: the pump is still applied (the fight is optional)', pw(s.a, e) > 1 && s.b.battlefield.includes(o), 'power ' + pw(s.a, e)); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Forest'); const w = putOn(s.a, 'Wurmcoil Engine'); const t = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Primal Might', true);
    check('a fight that kills still works (Wurmcoil fights the Elves)', !s.b.battlefield.includes(t) && s.a.battlefield.includes(w)); }
});

// 2) split cards and cost reducers: the reduction applies to the half that is cast
T('Split cards: Goblin Electromancer takes {1} off the cast half (Fire // Ice is {R} / {U}, like Lightning Strike)', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Goblin Electromancer'); lands(g, 1, 'Mountain'); lands(g, 1, 'Island');
  const cost = n => { const i = X.inst(g, n); g.hand.push(i); const c = G.effectiveCost(g, i); return { c, i, tot: c.generic + c.pips.length }; };
  const ls = cost('Lightning Strike'), fi = cost('Fire // Ice');
  check('Lightning Strike costs {R} (one mana)', ls.tot === 1 && ls.c.generic === 0, JSON.stringify(ls.c));
  check('Fire // Ice costs one mana, no generic left', fi.tot === 1 && fi.c.generic === 0, JSON.stringify(fi.c));
  const g2 = X.bare(5); g2.activeTurn = true; lands(g2, 1, 'Mountain'); const i2 = X.inst(g2, 'Fire // Ice'); g2.hand.push(i2); const c2 = G.effectiveCost(g2, i2);
  check('without the reducer Fire // Ice still costs {1}{R}', c2.generic === 1 && c2.pips.length === 1, JSON.stringify(c2));
  const g3 = X.bare(5); g3.activeTurn = true; g3.life = 20; putOn(g3, 'Goblin Electromancer'); lands(g3, 1, 'Mountain'); const r = cast(g3, 'Fire // Ice'); check('it can really be cast with one Mountain (the spell leaves the hand)', !g3.hand.includes(r.i), g3.hand.length + ' in hand');
  // the fused card (Wear // Tear): both halves, the reduction is taken once over the pair
  const g4 = X.bare(5); g4.activeTurn = true; putOn(g4, 'Goblin Electromancer'); lands(g4, 1, 'Mountain'); lands(g4, 1, 'Plains'); const w = X.inst(g4, 'Wear // Tear'); g4.hand.push(w); const cw = G.effectiveCost(g4, w);
  check('Wear // Tear: the cast half is reduced too (Wear {1}{R} -> {R}, or Tear {W})', cw.generic === 0 && cw.pips.length === 1, JSON.stringify(cw));
});

// 3) Samwise: a land card is a permanent card
T('Samwise the Stouthearted returns a sacrificed fetch land (a permanent card) put into the graveyard this turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); const w = putOn(s.a, 'Evolving Wilds'); const ev = [];
  G.sacPerm(s.a, w, ev); try { G.flushLeaves(s.a, ev); } catch (e) { /* none */ }
  check('the fetch land is in the graveyard', X.inGy(s.a, 'Evolving Wilds'));
  cast(s.a, 'Samwise the Stouthearted', true);
  check('Samwise brings the land back to hand', X.inHand(s.a, 'Evolving Wilds') && !X.inGy(s.a, 'Evolving Wilds'), s.a.hand.map(i => i.card.name).join());
});

// 4) Mystic Confluence: a seated person's defaults are the autopilot's game
T('Mystic Confluence: accepting every default equals the autopilot (it bounces an opposing Serra Angel, then draws)', () => {
  const run = seated => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Island'); const ang = putOn(s.b, 'Serra Angel'); const h0 = s.a.hand.length;
    if (seated) X.seated(s.a, () => undefined, () => cast(s.a, 'Mystic Confluence', true)); else cast(s.a, 'Mystic Confluence', true);
    return { out: !s.b.battlefield.includes(ang), back: s.b.hand.some(i => i.card.name === 'Serra Angel'), drew: s.a.hand.length - h0 };
  };
  const au = run(false), pe = run(true);
  check('autopilot: the Angel is returned to its owner\'s hand', au.out && au.back, JSON.stringify(au));
  check('seated, all defaults: the same result (Angel returned, same cards drawn)', pe.out === au.out && pe.back === au.back && pe.drew === au.drew, JSON.stringify(pe) + ' vs ' + JSON.stringify(au));
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 5, 'Island'); const h0 = s.a.hand.length; X.seated(s.a, () => undefined, () => cast(s.a, 'Mystic Confluence', true));
    check('empty opposing board: the default is to draw three', s.a.hand.length - h0 === 3, 'drew ' + (s.a.hand.length - h0)); }
});

// 5) Aven Interrupter: "when it enters, exile target spell": a real enters trigger
T('Aven Interrupter exiles an uncounterable spell (Supreme Verdict), plotted for its owner; exiling is not countering', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Plains'); lands(s.b, 3, 'Plains'); lands(s.b, 2, 'Island'); const av = X.inst(s.b, 'Aven Interrupter'); s.b.hand.push(av); const ang = putOn(s.b, 'Serra Angel');
  cast(s.a, 'Supreme Verdict', true);
  check('Supreme Verdict is exiled and plotted, not in the graveyard', X.inEx(s.a, 'Supreme Verdict') && !X.inGy(s.a, 'Supreme Verdict') && s.a.exile.some(i => i.card.name === 'Supreme Verdict' && i.plottedTurn != null));
  check('Aven Interrupter entered and the Angel survived', s.b.battlefield.some(p => p.card.name === 'Aven Interrupter') && s.b.battlefield.includes(ang));
});
T('Aven Interrupter exiles an ordinary spell (Wrath of God) as before', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Plains'); lands(s.b, 3, 'Plains'); lands(s.b, 2, 'Island'); s.b.hand.push(X.inst(s.b, 'Aven Interrupter')); const ang = putOn(s.b, 'Serra Angel');
  cast(s.a, 'Wrath of God', true);
  check('Wrath of God is exiled (plotted), the Angel lives', X.inEx(s.a, 'Wrath of God') && s.b.battlefield.includes(ang));
});
T('Torpor Orb stops Aven Interrupter\'s enters trigger: the spell resolves', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Plains'); lands(s.b, 3, 'Plains'); lands(s.b, 2, 'Island'); putOn(s.a, 'Torpor Orb'); s.b.hand.push(X.inst(s.b, 'Aven Interrupter')); const ang = putOn(s.b, 'Serra Angel');
  cast(s.a, 'Wrath of God', true);
  check('Wrath of God resolved: in my graveyard, not exiled, and the Angel died', X.inGy(s.a, 'Wrath of God') && !X.inEx(s.a, 'Wrath of God') && !s.b.battlefield.includes(ang));
});

// 6) Eldrazi Confluence: a blinked stolen permanent returns under its owner
T('Eldrazi Confluence: a stolen permanent that is blinked comes back under its owner\'s control', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); const gt = putOn(s.b, 'Grave Titan'); G.stealPerm(s.a, gt, [], false);
  check('setup: I control their Grave Titan, owner is the other player', s.a.battlefield.includes(gt) && gt.owner === s.b);
  X.seated(s.a, d => d.kind === 'mode' ? d.options.find(o => o.mode === 'blink') : d.kind === 'target' ? d.options.find(o => o === gt) : undefined, () => cast(s.a, 'Eldrazi Confluence', true));
  const mine = s.a.battlefield.filter(p => p.card.name === 'Grave Titan' && !p.token).length, theirs = s.b.battlefield.filter(p => p.card.name === 'Grave Titan' && !p.token).length;
  check('the Titan is on its owner\'s battlefield, not mine', theirs === 1 && mine === 0, 'mine ' + mine + ', theirs ' + theirs);
});

// 7) Steal Enchantment in a pod: the enchantment of a player who is not g.opp
T('Steal Enchantment in a pod: an opponent other than the next one loses the enchantment', () => {
  const gs = [X.bare(3), X.bare(4), X.bare(5)]; G.linkPod(gs); const [a, b, c] = gs; gs.forEach((x, i) => { x.turn = 6 - i; }); a.activeTurn = true;
  lands(a, 4, 'Island'); const st = putOn(c, 'Rhystic Study'); putOn(b, 'Llanowar Elves');
  check('setup: a faces b, c controls the only Rhystic Study', a.opp === b && c.battlefield.includes(st));
  cast(a, 'Steal Enchantment', true);
  check('Rhystic Study is now under a\'s control and gone from c', a.battlefield.includes(st) && !c.battlefield.includes(st), 'on a ' + a.battlefield.includes(st) + ', on c ' + c.battlefield.includes(st));
  check('the Aura is attached to it', (a.battlefield.find(p => p.card.name === 'Steal Enchantment') || {}).attachedTo === st.iid);
});
X.done();
