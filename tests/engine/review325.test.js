// REVIEW 325 (PR #325, Codex findings 1-7): each case reproduces the reported behaviour on a small board and checks the state, not the log.
// Method: tests/engine/ct51-lib.js. Run: node tests/run.js review325
const X = require('./ct51-lib.js')(['Primal Might', 'Goblin Electromancer', 'Fire // Ice', 'Wear // Tear', 'Lightning Strike', 'Samwise the Stouthearted', 'Evolving Wilds', 'Mystic Confluence', 'Aven Interrupter', 'Supreme Verdict', 'Wrath of God', 'Torpor Orb', 'Eldrazi Confluence', 'Grave Titan', 'Steal Enchantment', 'Rhystic Study', 'Mulldrifter', 'Anger of the Gods', 'Too Greedily, Too Deep', 'Singer of Swift Rivers', 'Samut, Tyrant of Naktamun', 'Heroic Intervention', "Angel's Grace", 'Ainok Strike Leader', 'Lena, Selfless Champion', 'Day of Judgment', "Jeska's Will"]);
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

// ---- second list (MAIN's pre-review): A-H
const combatOne = (att, def, shield) => {          // att (mine, attacking) is blocked by def (theirs, with `shield` shield counters)
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.turn = 6; const at = putOn(s.a, att), df = putOn(s.b, def); df.other = { shield }; s.a.life = 20;
  s.a.forceAttackers = [at.iid]; s.b.forcedBlocks = { [at.iid]: [df.iid] }; G.combat(s.a); s.a.forceAttackers = null;
  return { s, at, df, life: s.a.life };
};
// A) shield counter in combat: the damage is PREVENTED (no lifelink, no damage), the counter is removed
T('A: a shield counter prevents combat damage: no lifelink gain, nothing marked, counter spent', () => {
  const r = combatOne('Wurmcoil Engine', 'Mulldrifter', 1);
  check('lifelink attacker chump-blocked by a shielded Mulldrifter: no life gained, Mulldrifter lives undamaged, counter gone', r.life === 20 && r.s.b.battlefield.includes(r.df) && !(r.df.dmg > 0) && !(r.df.other.shield > 0), 'life ' + r.life + ' dmg ' + r.df.dmg + ' shield ' + r.df.other.shield);
  const n = combatOne('Llanowar Elves', 'Wurmcoil Engine', 1);
  check('non-lethal: a 1-power attacker into a shielded 6/6 marks no damage and the counter is spent', !(n.df.dmg > 0) && !(n.df.other.shield > 0), 'dmg ' + n.df.dmg + ' shield ' + n.df.other.shield);
  const u = combatOne('Llanowar Elves', 'Wurmcoil Engine', 0);
  check('without a counter the damage is marked as before', u.df.dmg === 1, 'dmg ' + u.df.dmg);
});
// B) sweepers
T('B: Anger of the Gods and Too Greedily, Too Deep: a shield counter prevents the damage (the creature is not exiled / destroyed)', () => {
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Mountain'); const e = putOn(s.b, 'Llanowar Elves'); e.other = { shield: 1 }; const m = putOn(s.b, 'Memnite'); cast(s.a, 'Anger of the Gods', true);
    check('Anger of the Gods: shielded Elves live and the counter is spent; the plain Memnite is exiled', s.b.battlefield.includes(e) && !(e.other.shield > 0) && !X.inEx(s.b, 'Llanowar Elves') && X.inEx(s.b, 'Memnite'), X.names(s.b) + ' shield ' + e.other.shield); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Swamp'); lands(s.a, 2, 'Mountain'); s.a.graveyard.push(X.inst(s.a, 'Grave Titan')); const e = putOn(s.b, 'Llanowar Elves'); e.other = { shield: 1 }; const m = putOn(s.b, 'Memnite'); cast(s.a, 'Too Greedily, Too Deep', true);
    check('Too Greedily, Too Deep: shielded Elves live and the counter is spent; Memnite dies', s.b.battlefield.includes(e) && !(e.other.shield > 0) && !s.b.battlefield.includes(m), X.names(s.b) + ' shield ' + e.other.shield); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Mountain'); const e = putOn(s.b, 'Llanowar Elves'); e.shield = 5; cast(s.a, 'Anger of the Gods', true);
    check('Eiganjo-style shield (prevent the next 5 damage): the Elves survive Anger of the Gods', s.b.battlefield.includes(e), X.names(s.b)); }
});
// C) a shield that absorbs all of a deathtouch source's damage leaves no deathtouch damage
T('C: damage absorbed by a shield is not deathtouch damage', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.turn = 6; const at = putOn(s.a, 'Llanowar Elves'); at.eotKw = new Set(['deathtouch']); const df = putOn(s.b, 'Wurmcoil Engine'); df.dmg = 1; df.shield = 5;
  s.a.forceAttackers = [at.iid]; s.b.forcedBlocks = { [at.iid]: [df.iid] }; G.combat(s.a); s.a.forceAttackers = null;
  check('the shielded Wurmcoil Engine (already damaged) is not killed by the fully-prevented deathtouch damage', s.b.battlefield.includes(df) && !df.dt, 'dt ' + df.dt + ' dmg ' + df.dmg);
});
// D) Samut: a sweeper cannot be answered
const prot = (spell, protName, setup) => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); lands(s.b, 3, 'Plains'); lands(s.b, 2, 'Forest'); if (setup) setup(s); s.b.hand.push(X.inst(s.b, protName)); const a1 = putOn(s.b, 'Serra Angel'), a2 = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, spell, true); return { s, a1, a2 }; };
T('D: Samut, Tyrant of Naktamun: the opponent cannot answer a Day of Judgment with Heroic Intervention', () => {
  const w = prot('Day of Judgment', 'Heroic Intervention'); check('without Samut Heroic Intervention saves the team', w.s.b.battlefield.includes(w.a1) && w.s.b.battlefield.includes(w.a2));
  const x = prot('Day of Judgment', 'Heroic Intervention', s => putOn(s.a, 'Samut, Tyrant of Naktamun')); check('with Samut out (split second) the creatures die', !x.s.b.battlefield.includes(x.a1) && !x.s.b.battlefield.includes(x.a2) && X.inHand(x.s.b, 'Heroic Intervention'), X.names(x.s.b));
});
// E) Angel's Grace is used once a turn by the autopilot
T("E: after Angel's Grace answered this turn a second one is not cast for a lethal attack", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.turn = 6; lands(s.b, 4, 'Plains'); const g1 = X.inst(s.b, "Angel's Grace"); s.b.hand.push(g1); s.b.graceSeq = G.turnSeq ? G.turnSeq(s.b) : (s.b.match || s.b).seq || 0; s.b.life = 3;
  const at = putOn(s.a, 'Wurmcoil Engine'); s.a.forceAttackers = [at.iid]; const ev = G.combat(s.a); s.a.forceAttackers = null;
  check("the second Angel's Grace stays in hand", X.inHand(s.b, "Angel's Grace") && !ev.some(e => /Angel's Grace/.test(e.text || '') && /can't lose this turn/.test(e.text || '') ), (ev.map(e => e.text || e.type).join('|')).slice(0, 160));
});
// F) the saved tokens are no longer 'lost': Lena is not sacrificed for them
T("F: Ainok Strike Leader saves the tokens; Lena is not then sacrificed for creatures that are already safe", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); lands(s.b, 3, 'Plains'); putOn(s.b, 'Ainok Strike Leader'); const lena = putOn(s.b, 'Lena, Selfless Champion'); const r = cast(s.a, 'Day of Judgment', true);
  const txt = r.ev.map(e => e.text || '').join('|');
  check('Ainok is sacrificed (tokens gain indestructible)', /Ainok Strike Leader is sacrificed/.test(txt), txt.slice(0, 200));
  check('Lena is not sacrificed on top of it', !/Lena, Selfless Champion is sacrificed/.test(txt), txt.slice(0, 200));
  check('the Soldier tokens survived the wrath', s.b.battlefield.filter(p => p.token).length >= 1, X.names(s.b));
});
// G) fuse only from hand
T('G: fuse (Wear // Tear): both halves from the hand, one half from anywhere else', () => {
  const run = fromExile => { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); lands(s.a, 2, 'Plains'); const i = X.inst(s.a, 'Wear // Tear'); s.a.hand.push(i); if (fromExile) { s.a.exile.push(i); i.temp = s.a.turn; i.permFrom = 'exile'; } G.castCard(s.a, i, true); return (i.spreeModes || []).length; };
  check('cast from the hand: both halves', run(false) === 2, 'modes ' + run(false));
  check('cast from exile: one half only', run(true) === 1, 'modes ' + run(true));
});
// H) Jeska's Will without a commander: the autopilot and a seated person's defaults are the same game (no change needed: the first mode is inert without a commander)
T("H: Jeska's Will, no commander: all defaults = the autopilot's game", () => {
  const run = seated => { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); for (let i = 0; i < 4; i++) s.b.hand.push(s.b.library.pop()); const f0 = s.a.floating.length, l0 = s.a.library.length; let r; if (seated) X.seated(s.a, () => undefined, () => { r = cast(s.a, "Jeska's Will", true); }); else r = cast(s.a, "Jeska's Will", true); return JSON.stringify([s.a.floating.length - f0, l0 - s.a.library.length, r.ev.map(e => e.text || e.type).filter(t => !/^(pay|cast)$/.test(t))]); };
  check('same floating mana, same cards exiled, same log', run(true) === run(false), run(true) + ' vs ' + run(false));
});
X.done();
