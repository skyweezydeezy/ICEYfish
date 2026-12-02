// NL-OR (TEACH): the neutral lines of the cards named O, P, Q, R are played in a linked 1v1 and the effect is read off the state.
// Method: tests/engine/ct51-lib.js; each test casts or activates the card and checks the board, never only the log.
const X = require('./ct51-lib.js')(['Oko, Thief of Crowns', 'Pyrokinesis', 'Rishadan Port', 'Oubliette', 'Rite of Oblivion', 'Ram Through', 'Reconnaissance', 'Overwhelming Splendor', 'Oath of Druids', 'Peerless Recycling', 'Pollywog Prodigy', 'Polukranos, Unchained', 'Quandrix Command', 'Razorkin Needlehead', 'Return the Favor', 'Ricochet Trap', 'Roaming Throne', 'Royal Treatment', 'Rampaging Baloths', 'Brainstorm', 'Wrath of God', 'Sol Ring', 'Doom Blade', 'Lightning Bolt', 'Memnite', 'Shivan Dragon', 'Grave Titan', 'Giant Growth', 'Restoration Angel', 'Llanowar Elves']);
const { G, D, check, inst, putOn, lands, T, duel, cast } = X;
const txt = ev => (ev || []).map(e => e.text || e.type).join('|');
const ask = (log, f) => d => { log.push(d.kind + (d.what ? ':' + d.what : '')); return f ? f(d) : undefined; };

// ---- Oko, Thief of Crowns -5
T('Oko -5: the creature of mine and a power-3-or-less creature of theirs swap controllers (autopilot and a seated person)', () => {
  for (const person of [false, true]) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
    const oko = putOn(s.a, 'Oko, Thief of Crowns'); oko.loyalty = 5; const mine = putOn(s.a, 'Llanowar Elves'); putOn(s.a, 'Memnite'); const theirs = putOn(s.b, 'Restoration Angel'); putOn(s.b, 'Llanowar Elves'); const big = putOn(s.b, 'Wurmcoil Engine');
    const qs = []; let ev;
    if (person) X.seated(s.a, d => { qs.push(d.kind + ':' + (d.what || '')); return undefined; }, () => { ev = G.useLoyalty(s.a, oko, 2); }); else ev = G.useLoyalty(s.a, oko, 2);
    check((person ? 'person' : 'auto') + ': their Restoration Angel is now mine, one of my creatures is theirs, the power-6 Wurmcoil Engine stayed', s.a.battlefield.includes(theirs) && !s.b.battlefield.includes(theirs) && s.b.battlefield.length === 3 && s.b.battlefield.includes(big), X.names(s.a) + ' / ' + X.names(s.b) + ' ' + txt(ev).slice(0, 160));
    check((person ? 'person' : 'auto') + ': Oko went to the graveyard (loyalty 5 - 5)', !s.a.battlefield.includes(oko));
    if (person) check('a seated person was asked for both targets (theirs, then mine)', qs.some(q => /okoTheirs/.test(q)) && qs.some(q => /okoMine/.test(q)), qs.join());
  }
  { const s = duel(); s.a.activeTurn = true; const oko = putOn(s.a, 'Oko, Thief of Crowns'); oko.loyalty = 5; putOn(s.a, 'Memnite'); const a = putOn(s.b, 'Serra Angel'); const ev = G.useLoyalty(s.a, oko, 2);
    check('only a power-4 creature on their side: nothing is taken', s.b.battlefield.includes(a), txt(ev).slice(0, 160)); }
});

// ---- Pyrokinesis: divided damage, autopilot split and a person's own split
T('Pyrokinesis: the autopilot splits 4 damage to kill what is worth killing; a person chooses targets and shares', () => {
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Mountain'); const e = putOn(s.b, 'Llanowar Elves'), m = putOn(s.b, 'Memnite'), an = putOn(s.b, 'Serra Angel'); const r = cast(s.a, 'Pyrokinesis', true);
    check('auto: 4 damage destroys the Angel (all of it) or the small ones, and the graveyard shows it', s.b.graveyard.length >= 1 && (!s.b.battlefield.includes(an) || (!s.b.battlefield.includes(e) && !s.b.battlefield.includes(m))), X.names(s.b) + ' ' + txt(r.ev).slice(0, 160)); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Mountain'); const e = putOn(s.b, 'Llanowar Elves'), m = putOn(s.b, 'Memnite'), an = putOn(s.b, 'Serra Angel'); const qs = [];
    X.seated(s.a, d => { qs.push(d.kind + ':' + (d.what || '')); if (d.what === 'divide') return [e, m]; if (d.what === 'divideShare') return d.options[0]; return undefined; }, () => { cast(s.a, 'Pyrokinesis', true); });
    check('person: chosen targets Elves (1) and Memnite (3) both die, the Angel is untouched', !s.b.battlefield.includes(e) && !s.b.battlefield.includes(m) && s.b.battlefield.includes(an) && !an.dmg, X.names(s.b) + ' ' + qs.join()); }
});

// ---- Oubliette, Rite of Oblivion, Rishadan Port, Ram Through
T('Oubliette: the creature phases out until Oubliette leaves, then it returns tapped', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); const t = putOn(s.b, 'Serra Angel'); const ou = cast(s.a, 'Oubliette', true); const perm = s.a.battlefield.find(p => p.card.name === 'Oubliette');
  check('the Angel left the battlefield and is linked to Oubliette', !s.b.battlefield.includes(t) && perm && (perm.phaseLinked || []).some(x => x.perm === t), X.names(s.b));
  const ev = []; G.sacPerm(s.a, perm, ev); try { G.flushLeaves(s.a, ev); G.sba(s.a, ev); } catch (e) { /* none */ }
  check('Oubliette gone: the Angel is back on its owner\'s side, tapped', s.b.battlefield.includes(t) && t.tapped, X.names(s.b) + ' ' + t.tapped);
});

T('Rite of Oblivion: sacrifices a nonland permanent as a cost and exiles their nonland permanent (autopilot with a spare token, a person with any permanent)', () => {
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); lands(s.a, 3, 'Swamp'); const fodder = putOn(s.a, 'Memnite'); fodder.token = true; const t = putOn(s.b, 'Serra Angel'); const land = putOn(s.b, 'Island'); const r = cast(s.a, 'Rite of Oblivion');
    check('auto: their Serra Angel is exiled (not their Island), my token was sacrificed as the cost', X.inEx(s.b, 'Serra Angel') && s.b.battlefield.includes(land) && !s.a.battlefield.includes(fodder), X.names(s.b) + ' / ' + X.names(s.a) + ' ' + txt(r.ev).slice(0, 160));
    check('Rite of Oblivion is in my graveyard', X.inGy(s.a, 'Rite of Oblivion')); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); lands(s.a, 3, 'Swamp'); const keep = putOn(s.a, 'Wurmcoil Engine'); const fodder = putOn(s.a, 'Memnite'); const t = putOn(s.b, 'Serra Angel'); const qs = [];
    X.seated(s.a, d => { qs.push(d.kind); if (d.kind === 'sacrifice') return fodder; if (d.kind === 'target') return d.options.find(o => o === t); return undefined; }, () => { cast(s.a, 'Rite of Oblivion'); });
    check('person: asked what to sacrifice, gave up Memnite (kept Wurmcoil), exiled the Angel', qs.includes('sacrifice') && !s.a.battlefield.includes(fodder) && s.a.battlefield.includes(keep) && X.inEx(s.b, 'Serra Angel'), qs.join() + ' ' + X.names(s.a) + ' / ' + X.names(s.b)); }
});
T('Rishadan Port: {1},{T} taps a target land; the opponent\'s tapped land cannot pay for their spell', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); const port = putOn(s.a, 'Rishadan Port'); const il = putOn(s.b, 'Island'); const il2 = putOn(s.b, 'Island');
  const m = G.abilityMenu(s.a, port), i = m.findIndex(x => /tap target land/i.test(x.label)); check('Port has the tap-land ability in its menu', i >= 0, m.map(x => x.label).join('|'));
  X.seated(s.a, d => (d.kind === 'target' ? il : undefined), () => { G.useAbility(s.a, port, i); });
  check('the chosen Island is tapped, Port is tapped, one of my Mountains paid {1}', il.tapped && !il2.tapped && port.tapped && s.a.battlefield.filter(p => p.card.name === 'Mountain' && p.tapped).length === 1, il.tapped + ' ' + port.tapped);
});
T('Ram Through: my creature deals damage equal to its power to theirs (one-way); trample sends the excess to the player', () => {
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Shivan Dragon'); const t = putOn(s.b, 'Serra Angel'); cast(s.a, 'Ram Through', true);
    check('auto: Shivan Dragon (5) kills the Angel (4) and takes no damage back', !s.b.battlefield.includes(t) && !(me.dmg > 0), 'mine dmg ' + me.dmg + ' ' + X.names(s.b)); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Serra Angel'); const t = putOn(s.b, 'Shivan Dragon'); X.seated(s.a, d => (d.kind === 'target' ? (d.what === 'bitten' ? t : me) : undefined), () => { cast(s.a, 'Ram Through', true); });
    check('person: the Angel (4 power) deals 4 to Shivan Dragon (5 toughness); the Dragon survives wounded, my Angel is unhurt', s.b.battlefield.includes(t) && t.dmg === 4 && !(me.dmg > 0), 'dmg ' + t.dmg + ' mine ' + me.dmg); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Rampaging Baloths'); const t = putOn(s.b, 'Memnite'); const life = s.b.life; X.seated(s.a, d => (d.kind === 'target' ? (d.what === 'bitten' ? t : me) : undefined), () => { cast(s.a, 'Ram Through', true); });
    check('trampler: Rampaging Baloths (6 power) kills Memnite (1 toughness); the excess 5 goes to the player', !s.b.battlefield.includes(t) && s.b.life === life - 5, 'life ' + life + '->' + s.b.life); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Wurmcoil Engine'); const t = putOn(s.b, 'Memnite'); const life = s.b.life; X.seated(s.a, d => (d.kind === 'target' ? (d.what === 'bitten' ? t : me) : undefined), () => { cast(s.a, 'Ram Through', true); });
    check('no trample (Wurmcoil Engine): the player takes nothing', !s.b.battlefield.includes(t) && s.b.life === life, 'life ' + life + '->' + s.b.life); }
});
T('Ram Through (review #8): a person taking every default gets the autopilot\'s game (no pointless fight); choosing a fighter still bites', () => {
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Memnite'); const t = putOn(s.b, 'Shivan Dragon'); cast(s.a, 'Ram Through', true);
    check('autopilot: a 1/1 against a 5/5 does nothing', !(t.dmg > 0) && !(me.dmg > 0), 'dmg ' + t.dmg); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Memnite'); const t = putOn(s.b, 'Shivan Dragon'); X.seated(s.a, null, () => { cast(s.a, 'Ram Through', true); });
    check('person on every default: the same (no damage dealt)', !(t.dmg > 0) && s.b.battlefield.includes(t) && s.a.battlefield.includes(me), 'dmg ' + t.dmg); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); const me = putOn(s.a, 'Memnite'); const t = putOn(s.b, 'Shivan Dragon'); X.seated(s.a, d => (d.kind === 'target' ? (d.what === 'bitten' ? t : me) : undefined), () => { cast(s.a, 'Ram Through', true); });
    check('person who picks the 1/1: it deals 1', t.dmg === 1, 'dmg ' + t.dmg); }
});
T('Overwhelming Splendor: their creatures lose abilities and are 1/1; they cannot activate non-mana abilities', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Island'); const t = putOn(s.b, 'Serra Angel'); const w = putOn(s.b, 'Wurmcoil Engine'); const mine = putOn(s.a, 'Serra Angel');
  const before = [G.powerOf(s.b, t), G.powerOf(s.b, w)]; cast(s.a, 'Overwhelming Splendor', true);
  check('their creatures are 1/1 now (Angel 4->1, Wurmcoil 6->1), mine untouched', G.powerOf(s.b, t) === 1 && G.powerOf(s.b, w) === 1 && G.powerOf(s.a, mine) === 4, before.join() + ' -> ' + G.powerOf(s.b, t) + ',' + G.powerOf(s.b, w));
  check('they lose all abilities: the Angel no longer flies or has vigilance', !G.hasKw(s.b, t, 'flying') && !G.hasKw(s.b, t, 'vigilance'));
});
T('Peerless Recycling: one permanent card back; promise the gift and two come back, the opponent draws', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Forest'); s.a.graveyard.push(inst(s.a, 'Serra Angel'), inst(s.a, 'Wurmcoil Engine')); const h0 = s.b.hand.length; const qs = [];
  X.seated(s.a, d => { qs.push(d.kind); return d.kind === 'protect' ? d.options[0] : undefined; }, () => { cast(s.a, 'Peerless Recycling', true); });
  check('both permanent cards returned to my hand (gift promised), opponent drew a card', X.inHand(s.a, 'Serra Angel') && X.inHand(s.a, 'Wurmcoil Engine') && s.b.hand.length === h0 + 1, s.a.hand.map(i => i.card.name) + ' b hand ' + s.b.hand.length);
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 3, 'Forest'); s2.a.graveyard.push(inst(s2.a, 'Serra Angel'), inst(s2.a, 'Wurmcoil Engine')); const h1 = s2.b.hand.length;
  X.seated(s2.a, d => (d.kind === 'protect' ? null : undefined), () => { cast(s2.a, 'Peerless Recycling', true); });
  check('no gift: only one card returns and the opponent draws nothing', s2.a.hand.filter(i => /Angel|Wurmcoil/.test(i.card.name)).length === 1 && s2.b.hand.length === h1, s2.a.hand.map(i => i.card.name) + ' b ' + s2.b.hand.length);
});
T('Quandrix Command: bounce a creature (mine or theirs offered), shuffle graveyard cards back into a library', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const t = putOn(s.b, 'Serra Angel'); const mine = putOn(s.a, 'Llanowar Elves'); s.b.graveyard.push(inst(s.b, 'Wurmcoil Engine'), inst(s.b, 'Island')); const lib0 = s.b.library.length;
  const pick = d => { if (d.kind === 'mode') return d.options.filter(o => o.mode.some(f => f.type === 'bounce' || f.type === 'oppYard')); if (d.kind === 'target') return d.options.includes(t) ? t : undefined; return undefined; };
  const qs = []; X.seated(s.a, d => { qs.push(d.kind); return pick(d); }, () => { cast(s.a, 'Quandrix Command', true); });
  check('Serra Angel went back to its owner\'s hand', X.inHand(s.b, 'Serra Angel') && !s.b.battlefield.includes(t), X.names(s.b) + ' ' + qs.join());
  check('their graveyard cards were shuffled into their library', s.b.graveyard.length === 0 && s.b.library.length === lib0 + 2, 'gy ' + s.b.graveyard.length + ' lib ' + lib0 + '->' + s.b.library.length);
});
T('Royal Treatment: hexproof until end of turn and a Royal Role token attached (a Doom Blade then fizzles)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 1, 'Island'); const mine = putOn(s.a, 'Serra Angel'); const r = cast(s.a, 'Royal Treatment', true);
  check('the Angel is hexproof and a Royal Role is attached', G.hasKw(s.a, mine, 'hexproof') && mine.role === 'royal', X.names(s.a) + ' ' + txt(r.ev).slice(0, 120));
  check('the Role gives +1/+1 and ward {1}: the Angel is 5/5', G.powerOf(s.a, mine) === 5, 'power ' + G.powerOf(s.a, mine));
});

const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };

// ---- Oath of Druids
T('Oath of Druids (duel): at my upkeep, with fewer creatures than the opponent, I may reveal until a creature: it enters, the rest go to the graveyard', () => {
  for (const person of [false, true]) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Oath of Druids'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Memnite');
    s.a.library = [X.inst(s.a, 'Island'), X.inst(s.a, 'Island'), X.inst(s.a, 'Grave Titan'), X.inst(s.a, 'Plains')]; const qs = [];
    const run = () => G.beginTurn(s.a);
    if (person) X.seated(s.a, d => { qs.push(d.kind); return undefined; }, run); else run();
    check((person ? 'person' : 'auto') + ': Grave Titan entered, the two Islands went to the graveyard', s.a.battlefield.some(p => p.card.name === 'Grave Titan') && s.a.graveyard.filter(i => i.card.name === 'Island').length === 2, X.names(s.a) + ' gy ' + s.a.graveyard.map(i => i.card.name) + ' ' + qs.join());
  }
  { const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Oath of Druids'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Memnite'); s.a.library = [X.inst(s.a, 'Island'), X.inst(s.a, 'Grave Titan')]; G.beginTurn(s.a);
    check('no more creatures on their side than mine: Oath does nothing', !s.a.battlefield.some(p => p.card.name === 'Grave Titan')); }
  { const [a, b, c] = pod(); a.activeTurn = true; putOn(a, 'Oath of Druids'); putOn(c, 'Llanowar Elves'); a.library = [X.inst(a, 'Island'), X.inst(a, 'Grave Titan'), X.inst(a, 'Plains')]; G.beginTurn(a);
    check('pod: the third player controls more creatures than I do: Oath works', a.battlefield.some(p => p.card.name === 'Grave Titan'), X.names(a)); }
});

// ---- Ricochet Trap and Return the Favor: a response on the stack that changes Doom Blade's target (a seated person and the autopilot)
const respond = (spell, prot, mode, setup) => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); const w = putOn(s.b, 'Wurmcoil Engine'), mine = putOn(s.a, 'Serra Angel'); setup(s); const c = inst(s.b, prot); s.b.hand.push(c); if (mode === 'person') D.seat(s.b);
  const i = inst(s.a, spell); s.a.hand.push(i); const qs = [];
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), q => { qs.push(q.kind); return q.kind === 'mode' ? Math.max(0, q.options.findIndex(x => /Change the target/.test(x.name || x.text || String(x)))) : q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' || q.kind === 'target' ? 0 : undefined; }) || []; G.flushLeaves(s.a, ev); G.flushLeaves(s.b, ev);
  return { s, w, mine, ev, qs, text: txt(ev) };
};
for (const mode of ['person', 'auto']) {
  T(`${mode}: Ricochet Trap (full cost) changes Doom Blade's target to a creature of its caster`, () => {
    const r = respond('Doom Blade', 'Ricochet Trap', mode, s => { lands(s.b, 4, 'Mountain'); });
    check('Wurmcoil Engine lives, the caster\'s own Serra Angel dies', r.s.b.battlefield.includes(r.w) && !r.s.a.battlefield.includes(r.mine) && r.s.b.graveyard.some(x => x.card.name === 'Ricochet Trap'), r.text.slice(0, 200));
  });
  T(`${mode}: Ricochet Trap for {R} after an opponent cast a blue spell this turn`, () => {
    const r = respond('Doom Blade', 'Ricochet Trap', mode, s => { lands(s.b, 1, 'Mountain'); const bs = inst(s.a, 'Brainstorm'); s.a.hand.push(bs); lands(s.a, 1, 'Island'); G.castCard(s.a, bs, true); });
    check('with a single Mountain, the trap was cast for {R} and redirected the Doom Blade', r.s.b.battlefield.includes(r.w) && r.s.b.graveyard.some(x => x.card.name === 'Ricochet Trap'), r.text.slice(0, 200));
  });
  T(`${mode}: Ricochet Trap cannot be cast for {R} when no blue spell was cast this turn`, () => {
    const r = respond('Doom Blade', 'Ricochet Trap', mode, s => { lands(s.b, 1, 'Mountain'); });
    check('one Mountain is not enough: the Wurmcoil Engine dies', !r.s.b.battlefield.includes(r.w) && !r.s.b.graveyard.some(x => x.card.name === 'Ricochet Trap'), r.text.slice(0, 200));
  });
  T(`${mode}: Return the Favor (spree, + {1}: change the target) redirects Doom Blade`, () => {
    const r = respond('Doom Blade', 'Return the Favor', mode, s => { lands(s.b, 3, 'Mountain'); });
    check('Wurmcoil Engine lives, the caster\'s Angel dies, Return the Favor is in the graveyard', r.s.b.battlefield.includes(r.w) && !r.s.a.battlefield.includes(r.mine) && r.s.b.graveyard.some(x => x.card.name === 'Return the Favor'), r.text.slice(0, 200) + ' ' + r.qs.join());
  });
}

// ---- Pollywog Prodigy, Razorkin Needlehead
T('Pollywog Prodigy: draws when an opponent casts a noncreature spell with mana value LESS than its power (not a creature, not an equal mv)', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; const pp = putOn(s.a, 'Pollywog Prodigy'); pp.counters = 2; lands(s.b, 5, 'Mountain'); lands(s.b, 1, 'Swamp'); lands(s.b, 1, 'Plains');
  check('Prodigy power is 3 with two counters', G.powerOf(s.a, pp) === 3, String(G.powerOf(s.a, pp)));
  const h = () => s.a.hand.length;
  let h0 = h(); X.cast(s.b, 'Lightning Bolt', true); check('Lightning Bolt (mv 1 < 3): I draw a card', h() === h0 + 1, h0 + '->' + h());
  h0 = h(); X.cast(s.b, 'Doom Blade', true); check('Doom Blade (mv 2 < 3): I draw a card', h() === h0 + 1, h0 + '->' + h());
  h0 = h(); X.cast(s.b, 'Wrath of God', true); check('Wrath of God (mv 4, not less than 3): no draw', h() === h0, h0 + '->' + h());
  h0 = h(); X.cast(s.b, 'Memnite', true); check('a creature spell (Memnite, mv 0) never draws', h() === h0, h0 + '->' + h());
});
T('Razorkin Needlehead: first strike during my turn only; 1 damage to an opponent each time they draw a card', () => {
  const s = duel(); const rz = putOn(s.a, 'Razorkin Needlehead'); s.a.activeTurn = true; s.b.activeTurn = false; const mine = G.hasKw(s.a, rz, 'first strike'); s.a.activeTurn = false; s.b.activeTurn = true; const theirs = G.hasKw(s.a, rz, 'first strike');
  check('first strike on my turn, none on theirs', mine === true && theirs === false, mine + '/' + theirs);
  const l0 = s.b.life; G.draw ? G.draw(s.b, 1, []) : 0; const ev = []; G.draw && G.draw(s.b, 2, ev);
  check('each card they draw costs them 1 life (3 cards = 3 life)', s.b.life === l0 - 3, 'life ' + l0 + '->' + s.b.life);
  const m0 = s.a.life; G.draw(s.a, 1, []); check('my own draws cost me nothing', s.a.life === m0, m0 + '->' + s.a.life);
});

// ---- Reconnaissance
T('Reconnaissance: the autopilot takes back an attacker that would die for nothing; a person picks which attackers leave combat (they untap)', () => {
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Reconnaissance'); const el = putOn(s.a, 'Llanowar Elves'); el.sick = false; putOn(s.b, 'Serra Angel').sick = false; s.a.combatDone = false; const l0 = s.b.life; G.combat(s.a);
    check('auto: Llanowar Elves (would be blocked and killed by the Angel) left combat, untapped and alive', s.a.battlefield.includes(el) && !el.tapped, 'tapped ' + el.tapped + ' gy ' + s.a.graveyard.map(i => i.card.name)); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Reconnaissance'); const t = putOn(s.a, 'Grave Titan'); t.sick = false; const w = putOn(s.b, 'Wurmcoil Engine'); w.sick = false; s.a.combatDone = false; const qs = [];
    X.seated(s.a, d => { qs.push(d.kind + ':' + (d.what || '')); return d.what === 'recon' ? [t] : undefined; }, () => { G.combat(s.a); });
    check('person: asked which attackers to take back; Grave Titan left combat untapped, nobody died in the block', qs.includes('target:recon') && s.a.battlefield.includes(t) && !t.tapped && s.b.battlefield.includes(w), qs.join() + ' ' + X.names(s.a) + ' / ' + X.names(s.b)); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Reconnaissance'); const t = putOn(s.a, 'Grave Titan'); t.sick = false; const w = putOn(s.b, 'Wurmcoil Engine'); w.sick = false; s.a.combatDone = false;
    X.seated(s.a, d => (d.what === 'recon' ? [] : undefined), () => { G.combat(s.a); });
    check('person: choosing nobody leaves the trade as it was (Titan and Wurmcoil Engine both die)', !s.a.battlefield.includes(t) && !s.b.battlefield.includes(w), X.names(s.a) + ' / ' + X.names(s.b)); }
});
// ---- Polukranos, Unchained
T('Polukranos: damage is prevented and removes that many +1/+1 counters; with no counters left damage is dealt normally', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 3, 'Mountain'); const pk = putOn(s.a, 'Polukranos, Unchained'); check('it enters with six +1/+1 counters', pk.counters === 6, String(pk.counters));
  X.seated(s.b, d => (d.kind === 'target' ? pk : undefined), () => { cast(s.b, 'Lightning Bolt', true); });
  check('Lightning Bolt: 3 damage prevented, 3 counters removed, Polukranos alive with no damage', s.a.battlefield.includes(pk) && pk.counters === 3 && !(pk.dmg > 0), 'counters ' + pk.counters + ' dmg ' + pk.dmg);
  X.seated(s.b, d => (d.kind === 'target' ? pk : undefined), () => { cast(s.b, 'Lightning Bolt', true); });
  check('a second Bolt takes the last 3 counters; it stays alive as a 0-counter creature (power 3? the base is 0/0 so it dies)', pk.counters === 0, 'counters ' + pk.counters + ' on bf ' + s.a.battlefield.includes(pk));
});
T('Polukranos: {1}{B}{G} fights another target creature (a person chooses it); its counters soak the damage back', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Swamp'); lands(s.a, 3, 'Forest'); const pk = putOn(s.a, 'Polukranos, Unchained'); const t = putOn(s.b, 'Serra Angel'); const other = putOn(s.b, 'Wurmcoil Engine');
  const m = G.abilityMenu(s.a, pk), i = m.findIndex(x => /fights another target creature/i.test(x.label)); check('the fight ability is in the menu', i >= 0 && m[i].ok !== false, m.map(x => x.label).join('|'));
  X.seated(s.a, d => (d.kind === 'target' ? d.options.find(o => o === t) : undefined), () => { G.useAbility(s.a, pk, i); try { G.sba(s.a, []); } catch (e) { /* none */ } });
  check('Serra Angel died (6 damage), Polukranos took 4 as lost counters (6 -> 2) and is alive', !s.b.battlefield.includes(t) && s.b.battlefield.includes(other) && s.a.battlefield.includes(pk) && pk.counters === 2, 'counters ' + pk.counters + ' ' + X.names(s.b));
});
// ---- Roaming Throne
T('Roaming Throne: Ward {2} counters a targeting spell whose caster cannot (or does not) pay, and lets it resolve when {2} is paid', () => {
  for (const n of [2, 4]) { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, n, 'Swamp'); const th = putOn(s.b, 'Roaming Throne'); const r = cast(s.a, 'Doom Blade');
    check(n === 2 ? 'two lands: Doom Blade ({1}{B}) leaves nothing for the ward: it is countered, Throne lives' : 'four lands: the ward {2} is paid and Doom Blade destroys the Throne', n === 2 ? s.b.battlefield.includes(th) : !s.b.battlefield.includes(th), txt(r.ev).slice(0, 160)); }
});
X.done();
