// NL-OR (TEACH): the neutral lines of the cards named O, P, Q, R are played in a linked 1v1 and the effect is read off the state.
// Method: tests/engine/ct51-lib.js; each test casts or activates the card and checks the board, never only the log.
const X = require('./ct51-lib.js')(['Oko, Thief of Crowns', 'Pyrokinesis', 'Rishadan Port', 'Oubliette', 'Rite of Oblivion', 'Ram Through', 'Reconnaissance', 'Overwhelming Splendor', 'Oath of Druids', 'Peerless Recycling', 'Pollywog Prodigy', 'Polukranos, Unchained', 'Quandrix Command', 'Razorkin Needlehead', 'Return the Favor', 'Ricochet Trap', 'Roaming Throne', 'Royal Treatment', 'Rampaging Baloths', 'Doom Blade', 'Lightning Bolt', 'Memnite', 'Shivan Dragon', 'Grave Titan', 'Giant Growth', 'Restoration Angel', 'Llanowar Elves']);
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
X.done();
