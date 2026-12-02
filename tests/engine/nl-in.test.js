// NL-IN (TASK, neutral-queue lines of cards named I, K, L, M, N): each line is played in a linked 1v1 (and a seated person where a choice exists)
// and the effect is checked in the game state, not in the log text. Scenes: tests/engine/ct51-lib.js.
const X = require('./ct51-lib.js')(['Ichorclaw Myr', 'Imposter Mech', "Innkeeper's Talent", 'Inscription of Abundance', 'Ixhel, Scion of Atraxa', 'Kaya the Inexorable', "Kenrith's Transformation", 'Kismet', 'Knacksaw Clique', "Kraum, Ludevic's Opus", "Legolas's Quick Reflexes", 'Leonin Relic-Warder', 'Lethal Scheme', 'Liliana of the Veil', 'Liliana, the Last Hope', 'Maha, Its Feathers Night', 'March of Otherworldly Light', 'Merfolk Trickster', 'Mnemonic Betrayal', 'Monologue Tax', 'Mystic Confluence', 'Nicol Bolas, Dragon-God', 'Null Elemental Blast', 'Nazgûl', 'Grave Titan', 'Shivan Dragon', 'Swords to Plowshares', 'Doom Blade', 'Rhystic Study', 'Terminate', 'Kaalia of the Vast', 'Oblivion Ring']);
const { G, D, check, inst, putOn, lands, T, duel, cast, names, seated, has, inGy, inEx, inHand } = X;
const lo = (g, p, re) => G.loyaltyState(g, p).list.findIndex(x => re.test(x.label));
const tx = ev => (ev || []).map(e => e.text || '').filter(Boolean).join(' | ');

// ---- Ichorclaw Myr: +2/+2 when blocked
T('Ichorclaw Myr: blocked by a 1/1 it gets +2/+2, so the blocker dies and the Myr lives', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const m = putOn(s.a, 'Ichorclaw Myr'), m2 = putOn(s.a, 'Ichorclaw Myr'); const w = putOn(s.b, 'Memnite'); s.b.life = 1; s.a.combatDone = false;
  const ev = G.combat(s.a) || [];
  check('the Memnite blocked and died, both Myr survive (a 1/1 would have traded)', !has(s.b, w) && has(s.a, m) && has(s.a, m2) && /is blocked: \+2\/\+2/.test(tx(ev)), tx(ev).slice(0, 200));
});

// ---- Imposter Mech: enters as a copy of their creature that is a Vehicle artifact with crew 3 and loses its other types
T('Imposter Mech: enters as a Vehicle copy (crew 3, not a creature) of their best creature', () => {
  const s = duel(); lands(s.a, 4, 'Island'); putOn(s.b, 'Wurmcoil Engine'); const r = cast(s.a, 'Imposter Mech', true);
  const p = s.a.battlefield.find(q => q.card.name === 'Wurmcoil Engine' || /Imposter/.test(q.card.name));
  check('it entered as a copy of Wurmcoil Engine', !!p && p.card.name === 'Wurmcoil Engine', names(s.a));
  check('it is a Vehicle artifact and no longer a creature (until crewed)', !!p && /Vehicle/.test(p.card.type_line) && !/Creature/.test(p.card.type_line), p && p.card.type_line);
  check('crew 3 on the copy', !!p && p.card.a.crew === 3, p && String(p.card.a.crew));
});

// ---- Innkeeper's Talent: level 2 gives ward {1} to every permanent of yours with counters on it
for (const lvl of [1, 2]) T(`Innkeeper's Talent level ${lvl}: a removal spell aimed at a creature with a +1/+1 counter ${lvl === 2 ? 'is countered unless its caster pays {1}' : 'resolves (no ward yet)'}`, () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 1, 'Forest'); const k = putOn(s.a, "Innkeeper's Talent");
  if (lvl === 2) { const i = G.abilityMenu(s.a, k).findIndex(x => /level 2/i.test(x.label)); G.useAbility(s.a, k, i); check('the Talent reached level 2', k.level === 2, String(k.level)); }
  const v = putOn(s.a, 'Serra Angel'); v.counters = 1; s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 1, 'Plains');
  const w = inst(s.b, 'Swords to Plowshares'); s.b.hand.push(w); const ev = G.castCard(s.b, w) || [];
  check(lvl === 2 ? 'the Angel survives (ward {1} not paid)' : 'the Angel is exiled', has(s.a, v) === (lvl === 2), tx(ev).slice(0, 160));
});

// ---- Inscription of Abundance (fight mode)
T('Inscription of Abundance (fight): their Angel and my Wurmcoil fight; the Angel dies and the Wurmcoil is marked with 4 damage', () => {
  const s = duel(); lands(s.a, 4, 'Forest'); const m = putOn(s.a, 'Wurmcoil Engine'), o = putOn(s.b, 'Serra Angel'); const r = cast(s.a, 'Inscription of Abundance', true);
  check('Serra Angel died in the fight', !has(s.b, o) && inGy(s.b, 'Serra Angel'), tx(r.ev).slice(0, 200)); check('Wurmcoil Engine took 4 damage (it is still there)', has(s.a, m) && m.dmg === 4, String(m.dmg));
});

// ---- Ixhel: corrupted end step, they exile the top card face down and I may play it
T('Ixhel (corrupted): at my end step the opponent with three poison counters exiles their top card and I can cast it with any mana', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Ixhel, Scion of Atraxa'); s.b.poison = 3; s.a.poisonDealt = 3; s.b.library.unshift(inst(s.b, 'Lightning Bolt')); const n0 = s.b.library.length;
  G.endTurn(s.a); const bolt = s.a.hand.find(i => i.card.name === 'Lightning Bolt');
  check('their library is one smaller and the Bolt is playable by me (foreign, any mana)', s.b.library.length === n0 - 1 && !!bolt && bolt.foreign && bolt.anyMana, 'lib ' + n0 + '->' + s.b.library.length);
  s.a.turn += 3; G.beginTurn(s.a); check('it stays playable on later turns (for as long as it stays exiled)', s.a.hand.some(i => i.card.name === 'Lightning Bolt'));
});
T('Ixhel without the poison: nothing is exiled', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Ixhel, Scion of Atraxa'); const n0 = s.b.library.length; G.endTurn(s.a); check('their library is untouched', s.b.library.length === n0, 'lib ' + n0 + '->' + s.b.library.length);
});

// ---- Kaya the Inexorable -3 and Nicol Bolas -3 (autopilot and a seated person)
for (const [card, re] of [['Kaya the Inexorable', /−3|-3/], ['Nicol Bolas, Dragon-God', /−3|-3/]]) {
  T(`${card} -3 (autopilot): their best permanent leaves the battlefield`, () => {
    const s = duel(); const k = putOn(s.a, card); k.loyalty = 5; const w = putOn(s.b, 'Serra Angel'); G.useLoyalty(s.a, k, lo(s.a, k, re));
    check('Serra Angel is gone and the loyalty fell by 3', !has(s.b, w) && k.loyalty === 2, names(s.b) + ' loyalty ' + k.loyalty);
  });
  T(`${card} -3 (seated person): the person picks the target`, () => {
    const s = duel(); const k = putOn(s.a, card); k.loyalty = 5; const w = putOn(s.b, 'Serra Angel'), w2 = putOn(s.b, 'Llanowar Elves'); let opts = [];
    seated(s.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Llanowar Elves'); } }, () => { G.useLoyalty(s.a, k, lo(s.a, k, re)); });
    check('the person was offered the creatures and took the Elves, not the Angel', opts.includes('Serra Angel') && opts.includes('Llanowar Elves') && !has(s.b, w2) && has(s.b, w), opts.join() + ' | ' + names(s.b));
  });
}

// ---- Kenrith's Transformation: a 3/3 green Elk with no abilities
T("Kenrith's Transformation: their Wurmcoil Engine is a 3/3 Elk with no abilities (no deathtouch, no tokens when it dies) and I draw a card", () => {
  const s = duel(); lands(s.a, 4, 'Forest'); const w = putOn(s.b, 'Wurmcoil Engine'), h0 = s.a.hand.length; cast(s.a, "Kenrith's Transformation", true);
  check('it is a 3/3', G.powerOf(s.b, w) === 3 && G.toughnessOf(s.b, w) === 3, G.powerOf(s.b, w) + '/' + G.toughnessOf(s.b, w));
  check('it lost deathtouch and lifelink and is an Elk', !G.hasKw(s.b, w, 'deathtouch') && !G.hasKw(s.b, w, 'lifelink') && /Elk/.test(w.card.type_line), w.card.type_line);
  check('the enters trigger drew a card', s.a.hand.length - h0 >= 1, h0 + '->' + s.a.hand.length);
});

// ---- Kismet: artifacts, creatures and lands the opponents control enter tapped
T('Kismet: the opponent\'s creatures, artifacts and lands enter tapped, mine do not', () => {
  const s = duel(); putOn(s.a, 'Kismet'); lands(s.b, 2, 'Island'); cast(s.b, 'Llanowar Elves', true); cast(s.b, 'Sol Ring', true);
  const el = s.b.battlefield.find(p => p.card.name === 'Llanowar Elves'), sr = s.b.battlefield.find(p => p.card.name === 'Sol Ring');
  check('their Elves and Sol Ring entered tapped', el.tapped && sr.tapped);
  const l = inst(s.b, 'Island'); s.b.hand.push(l); G.playLand(s.b, l); const il = s.b.battlefield.find(p => p.inst === l); check('their land entered tapped', il && il.tapped);
  cast(s.a, 'Llanowar Elves', true); const mine = s.a.battlefield.find(p => p.card.name === 'Llanowar Elves'); check('my own Elves entered untapped', mine && !mine.tapped);
});

// ---- Knacksaw Clique: {1}{U}, {Q}: they exile the top card of their library; this turn I may play it
T('Knacksaw Clique: the top card of their library is exiled and I can cast it this turn (not later)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Island'); lands(s.a, 1, 'Mountain'); const k = putOn(s.a, 'Knacksaw Clique'); s.b.library.unshift(inst(s.b, 'Lightning Bolt')); const n0 = s.b.library.length;
  G.useAbility(s.a, k, G.abilityMenu(s.a, k).findIndex(x => /exiles the top card/i.test(x.label)));
  const bolt = s.a.hand.find(i => i.card.name === 'Lightning Bolt'); check('their library is one smaller and I hold their Bolt (temporary)', s.b.library.length === n0 - 1 && !!bolt && bolt.foreign && bolt.temp != null, 'lib ' + n0 + '->' + s.b.library.length);
  const l0 = s.b.life; G.castCard(s.a, bolt); check('I cast it: 3 damage to them', s.b.life === l0 - 3, 'life ' + l0 + '->' + s.b.life);
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 3, 'Island'); const k2 = putOn(s2.a, 'Knacksaw Clique'); s2.b.library.unshift(inst(s2.b, 'Lightning Bolt')); G.useAbility(s2.a, k2, 0); G.endTurn(s2.a);
  check('unplayed, it is gone at end of turn (back in their graveyard)', !s2.a.hand.some(i => i.card.name === 'Lightning Bolt'), s2.a.hand.map(i => i.card.name).join());
});

// ---- Kraum / Monologue Tax: an opponent's second spell each turn
T("Kraum, Ludevic's Opus: I draw when an opponent casts their second spell each turn, not the first", () => {
  const s = duel(); putOn(s.a, "Kraum, Ludevic's Opus"); lands(s.b, 4, 'Mountain'); const h = s.a.hand.length; cast(s.b, 'Lightning Bolt', true); const h1 = s.a.hand.length; cast(s.b, 'Lightning Bolt', true);
  check('no card after the first, one after the second', h1 === h && s.a.hand.length === h + 1, h + ',' + h1 + ',' + s.a.hand.length);
});
T('Monologue Tax: I create a Treasure when an opponent casts their second spell each turn, not the first', () => {
  const s = duel(); putOn(s.a, 'Monologue Tax'); const tr = () => s.a.battlefield.filter(p => p.card.name === 'Treasure').length; cast(s.b, 'Lightning Bolt', true); const t1 = tr(); cast(s.b, 'Lightning Bolt', true);
  check('no Treasure after the first spell, one after the second', t1 === 0 && tr() === 1, t1 + ',' + tr());
});

// ---- Legolas's Quick Reflexes: untap, reach, hexproof, and a tapped trigger that deals damage equal to its power
T("Legolas's Quick Reflexes: the untapped Dragon gets reach and hexproof, and when it becomes tapped (attacking) it kills their Elves", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); const c = putOn(s.a, 'Shivan Dragon'), t = putOn(s.b, 'Llanowar Elves'); c.tapped = true;
  cast(s.a, "Legolas's Quick Reflexes", true);
  check('it untapped and has reach and hexproof', !c.tapped && G.hasKw(s.a, c, 'reach') && G.hasKw(s.a, c, 'hexproof'));
  s.a.combatDone = false; G.combat(s.a); check('attacking tapped it: it dealt 5 damage to their Elves', !has(s.b, t) && c.tapped, names(s.b));
});
T("Legolas's Quick Reflexes: tapping the creature for mana (to cast a spell) triggers it too", () => {
  const s = duel(); lands(s.a, 3, 'Forest'); const c = putOn(s.a, 'Llanowar Elves'), t = putOn(s.b, 'Llanowar Elves'); s.a.battlefield.filter(p => p.asLand).forEach(p => { p.tapped = true; }); c.tapped = true; cast(s.a, "Legolas's Quick Reflexes", true);
  const e2 = inst(s.a, 'Llanowar Elves'); s.a.hand.push(e2); const ev = G.castCard(s.a, e2) || [];
  check('the first Elves tapped for mana and its trigger killed their Elves', c.tapped && !has(s.b, t), tx(ev).slice(0, 200));
});

// ---- Leonin Relic-Warder
T('Leonin Relic-Warder: exiles their artifact; when it leaves, the artifact returns', () => {
  const s = duel(); lands(s.a, 3, 'Plains'); const so = putOn(s.b, 'Sol Ring'); cast(s.a, 'Leonin Relic-Warder', true);
  check('Sol Ring is exiled', !has(s.b, so) && inEx(s.b, 'Sol Ring'), names(s.b));
  const w = s.a.battlefield.find(p => p.card.name === 'Leonin Relic-Warder'), ev = []; G.leavePerm(s.a, w, ev, 'graveyard'); G.flushLeaves(s.a, ev);
  check('after the Relic-Warder left, Sol Ring is back on their battlefield', names(s.b).includes('Sol Ring') && !inEx(s.b, 'Sol Ring'), names(s.b) + ' | ' + tx(ev));
});
T('Leonin Relic-Warder: an enchantment is a legal target too', () => {
  const s = duel(); lands(s.a, 3, 'Plains'); putOn(s.b, 'Rhystic Study'); cast(s.a, 'Leonin Relic-Warder', true); check('Rhystic Study is exiled', inEx(s.b, 'Rhystic Study'), names(s.b));
});

// ---- Lethal Scheme: convoke, destroy, each convoking creature connives
T('Lethal Scheme: two summoning-sick Memnites convoke it, it destroys their Dragon, and each connives (draw, discard, a counter for a nonland discard)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Swamp'); const c1 = putOn(s.a, 'Memnite'), c2 = putOn(s.a, 'Memnite'); c1.sick = true; c2.sick = true; const t = putOn(s.b, 'Shivan Dragon');
  s.a.library.unshift(inst(s.a, 'Plains'), inst(s.a, 'Plains')); s.a.hand = [inst(s.a, 'Lightning Bolt')]; const i = inst(s.a, 'Lethal Scheme'); s.a.hand.push(i); const ev = G.castCard(s.a, i) || [];
  check('their Dragon was destroyed', !has(s.b, t) && inGy(s.b, 'Shivan Dragon'), tx(ev).slice(0, 200));
  check('both Memnites tapped to convoke and connived: 2 cards drawn, 2 discarded, the nonland discard (Bolt) gave a +1/+1 counter', c1.tapped && c2.tapped && s.a.graveyard.filter(x => x.card.name === 'Plains' || x.card.name === 'Lightning Bolt').length === 2 && (c1.counters || 0) + (c2.counters || 0) === 1, tx(ev).slice(0, 300));
});

// ---- Liliana, the Last Hope +1
T('Liliana, the Last Hope +1: -2/-1 until my next turn on a creature that survives it; ends when my turn begins', () => {
  const s = duel(); const k = putOn(s.a, 'Liliana, the Last Hope'), e = putOn(s.b, 'Serra Angel'); G.useLoyalty(s.a, k, lo(s.a, k, /\+1/));
  check('Serra Angel is a 2/3 now', G.powerOf(s.b, e) === 2 && G.toughnessOf(s.b, e) === 3, G.powerOf(s.b, e) + '/' + G.toughnessOf(s.b, e));
  G.endTurn(s.a); check('still 2/3 through end of turn (not just until end of turn)', G.powerOf(s.b, e) === 2, String(G.powerOf(s.b, e)));
  s.a.turn++; G.beginTurn(s.a); check('back to 4/4 as my next turn begins', G.powerOf(s.b, e) === 4 && G.toughnessOf(s.b, e) === 4, G.powerOf(s.b, e) + '/' + G.toughnessOf(s.b, e));
});
T('Liliana, the Last Hope +1: kills an x/1 outright (their Elves)', () => {
  const s = duel(); const k = putOn(s.a, 'Liliana, the Last Hope'), e = putOn(s.b, 'Llanowar Elves'); G.useLoyalty(s.a, k, lo(s.a, k, /\+1/)); check('the Elves died', !has(s.b, e) && inGy(s.b, 'Llanowar Elves'), names(s.b));
});
T('Liliana, the Last Hope +1 (seated person): the person chooses the creature, or none', () => {
  const s = duel(); const k = putOn(s.a, 'Liliana, the Last Hope'), a = putOn(s.b, 'Serra Angel'), e = putOn(s.b, 'Llanowar Elves'); let opts = [];
  seated(s.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { G.useLoyalty(s.a, k, lo(s.a, k, /\+1/)); });
  check('both were offered; the person shrank the Angel and left the Elves', opts.includes('Llanowar Elves') && G.powerOf(s.b, a) === 2 && has(s.b, e), opts.join() + ' | ' + G.powerOf(s.b, a));
});

// ---- Maha, Its Feathers Night: creatures your opponents control have base toughness 1
T('Maha, Its Feathers Night: their Wurmcoil Engine has toughness 1 while mine is untouched; gone with Maha', () => {
  const s = duel(); const m = putOn(s.a, 'Maha, Its Feathers Night'), mine = putOn(s.a, 'Wurmcoil Engine'), w = putOn(s.b, 'Wurmcoil Engine');
  check('their 6/6 is a 6/1, mine is a 6/6', G.toughnessOf(s.b, w) === 1 && G.powerOf(s.b, w) === 6 && G.toughnessOf(s.a, mine) === 6, G.toughnessOf(s.b, w) + ' / ' + G.toughnessOf(s.a, mine));
  const ev = []; G.leavePerm(s.a, m, ev, 'graveyard'); G.flushLeaves(s.a, ev); check('without Maha their toughness is 6 again', G.toughnessOf(s.b, w) === 6, String(G.toughnessOf(s.b, w)));
});

// ---- March of Otherworldly Light: X is the mana value ceiling; artifact, creature or enchantment
for (const [n, ex, tgt, gone] of [[3, 1, 'Serra Angel', false], [6, 4, 'Serra Angel', true]]) T(`March of Otherworldly Light with X = ${ex + 1}: ${tgt} (mana value 5) ${gone ? 'is exiled' : 'is not a legal target'}`, () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, n, 'Plains'); const t = putOn(s.b, tgt); const i = inst(s.a, 'March of Otherworldly Light'); i.extraX = ex; s.a.hand.push(i); G.castCard(s.a, i);
  check(gone ? 'exiled' : 'untouched', gone ? (!has(s.b, t) && inEx(s.b, tgt)) : has(s.b, t), names(s.b));
});
T('March of Otherworldly Light: pitching a white card from hand makes it {2} cheaper, and an enchantment (Rhystic Study) is a legal target', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Plains'); const rs = putOn(s.b, 'Rhystic Study'); s.a.hand.push(inst(s.a, 'Serra Angel')); const i = inst(s.a, 'March of Otherworldly Light'); i.extraX = 2; s.a.hand.push(i); const ev = G.castCard(s.a, i) || [];
  check('Serra Angel (white) was exiled from my hand to pay {2} less', inEx(s.a, 'Serra Angel'), tx(ev).slice(0, 160)); check('Rhystic Study (mana value 3, X = 3) was exiled', !has(s.b, rs) && inEx(s.b, 'Rhystic Study'), names(s.b));
});
T('March of Otherworldly Light (seated person): only permanents with mana value X or less are offered', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Plains'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Sol Ring'); const i = inst(s.a, 'March of Otherworldly Light'); i.extraX = 1; s.a.hand.push(i); let opts = null;
  seated(s.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Llanowar Elves'); } }, () => { G.castCard(s.a, i); });
  check('the Angel (5) is not offered at X = 2; Elves and Sol Ring are', opts && !opts.includes('Serra Angel') && opts.includes('Llanowar Elves') && opts.includes('Sol Ring'), String(opts));
});

// ---- Merfolk Trickster: tap, and lose all abilities until end of turn
T('Merfolk Trickster: their Serra Angel is tapped and loses flying and vigilance until end of turn', () => {
  const s = duel(); lands(s.a, 3, 'Island'); const w = putOn(s.b, 'Serra Angel'); cast(s.a, 'Merfolk Trickster', true);
  check('tapped and without flying / vigilance', w.tapped && !G.hasKw(s.b, w, 'flying') && !G.hasKw(s.b, w, 'vigilance'));
  G.endTurn(s.a); check('abilities are back after the turn', G.hasKw(s.b, w, 'flying'));
});

// ---- Mnemonic Betrayal
T('Mnemonic Betrayal: their graveyard is exiled and I cast a card from it with any mana; at the end step what remains goes back', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Swamp'); lands(s.a, 2, 'Plains'); s.b.graveyard.push(inst(s.b, 'Lightning Bolt'), inst(s.b, 'Serra Angel')); const l0 = s.b.life;
  cast(s.a, 'Mnemonic Betrayal', true); check('their graveyard is empty and I hold both (foreign, any mana)', s.b.graveyard.length === 0 && s.a.hand.filter(i => i.foreign && i.anyMana).length === 2, s.b.graveyard.length + ' ' + s.a.hand.length);
  const bolt = s.a.hand.find(i => i.card.name === 'Lightning Bolt'); G.castCard(s.a, bolt); check('I cast their Bolt with Plains (not red mana)', s.b.life === l0 - 3 || !s.a.hand.includes(bolt), 'life ' + l0 + '->' + s.b.life);
  G.endTurn(s.a); check('the Angel I did not cast is back in their graveyard', s.b.graveyard.some(i => i.card.name === 'Serra Angel') && !s.a.hand.some(i => i.card.name === 'Serra Angel'), s.b.graveyard.map(i => i.card.name).join());
});

// ---- Null Elemental Blast: destroy target multicolored permanent
T('Null Elemental Blast (second mode): destroys Kaalia of the Vast (R/W/B), not a mono-colored Serra Angel', () => {
  const s = duel(); lands(s.a, 1, 'Mountain'); const k = putOn(s.b, 'Kaalia of the Vast'), a = putOn(s.b, 'Serra Angel'); cast(s.a, 'Null Elemental Blast', true);
  check('Kaalia died, the Angel did not', !has(s.b, k) && has(s.b, a), names(s.b));
});
T('Null Elemental Blast (seated person): only multicolored permanents are offered', () => {
  const s = duel(); lands(s.a, 1, 'Mountain'); putOn(s.b, 'Kaalia of the Vast'); putOn(s.b, 'Serra Angel'); let opts = null;
  seated(s.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options[0]; } }, () => { cast(s.a, 'Null Elemental Blast', true); });
  check('only Kaalia is offered', opts && opts.length === 1 && opts[0] === 'Kaalia of the Vast', String(opts));
});


// ---- Mystic Confluence: three modes of bounce / draw (it used to read Fiery Confluence's "2 damage to each opponent")
T('Mystic Confluence (cast): modes return their creatures or draw, and deal no damage', () => {
  const s = duel(); lands(s.a, 5, 'Island'); const w = putOn(s.b, 'Serra Angel'), l0 = s.b.life, h0 = s.a.hand.length;
  const r = cast(s.a, 'Mystic Confluence', true);
  check('their Serra Angel went back to their hand', !has(s.b, w) && inHand(s.b, 'Serra Angel'), names(s.b));
  check('the unused modes drew cards (three modes in all)', s.a.hand.length - h0 >= 2, 'hand ' + h0 + '->' + s.a.hand.length);
  check('no damage to the opponent (it is not Fiery Confluence)', s.b.life === l0, 'life ' + l0 + '->' + s.b.life + ' ' + tx(r.ev));
});
T('Mystic Confluence (seated person): three mode questions, the person bounces two creatures and draws one', () => {
  const s = duel(); lands(s.a, 5, 'Island'); const w1 = putOn(s.b, 'Serra Angel'), w2 = putOn(s.b, 'Wurmcoil Engine'), h0 = s.a.hand.length; let n = 0;
  const qs = seated(s.a, (d) => { if (d.kind === 'mode') { n++; return n <= 2 ? d.options.find(o => o.mode === 'bounce') : d.options.find(o => o.mode === 'draw'); } if (d.kind === 'target') return d.options.find(o => o.card && o.card === (n === 1 ? w1.card : w2.card)) || d.options[0]; }, () => { cast(s.a, 'Mystic Confluence', true); });
  check('asked the mode three times', qs.filter(q => q.d.kind === 'mode').length === 3, qs.map(q => q.d.kind).join());
  check('both creatures are back in their hand and exactly one card was drawn', !has(s.b, w1) && !has(s.b, w2) && inHand(s.b, 'Serra Angel') && inHand(s.b, 'Wurmcoil Engine') && s.a.hand.length - h0 === 1, names(s.b) + ' hand ' + h0 + '->' + s.a.hand.length);
});

// ---- Liliana of the Veil -6: the caster separates, the target player chooses the pile (both seats: autopilot or a seated person)
function piles(o) {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); l.loyalty = 6; const ps = ['Shivan Dragon', 'Serra Angel', 'Llanowar Elves', 'Memnite'].map(n => putOn(s.b, n));
  const i = G.loyaltyState(s.a, l).list.findIndex(x => /two piles/i.test(x.text)); const asked = [];
  const run = () => G.useLoyalty(s.a, l, i);
  const hook = (g, fn) => { g.ask = (gg, d) => { const q = D.question(gg, d); asked.push(d.kind + ':' + d.what); return fn(d, q); }; };
  if (o.caster) hook(s.a, o.caster); if (o.target) hook(s.b, o.target);
  try { run(); } finally { s.a.ask = null; s.b.ask = null; }
  return { s, ps, asked, left: s.b.battlefield.map(p => p.card.name) };
}
T('Liliana of the Veil -6 (autopilots both seats): one pile of their permanents is sacrificed, nobody is asked', () => {
  const r = piles({}); check('some permanents but not all are gone', r.left.length > 0 && r.left.length < 4, r.left.join()); check('nobody was asked', r.asked.length === 0);
});
T('Liliana of the Veil -6 (seated caster): the caster splits the piles, the autopilot target gives up one whole pile', () => {
  const r = piles({ caster: (d) => (d.kind === 'sacrifice' && d.what === 'pile' ? d.options.filter(o => /Shivan/.test(o.card.name)) : undefined) });
  check('the caster was asked to separate', r.asked.includes('sacrifice:pile'), r.asked.join());
  check('exactly one of the caster\'s piles was sacrificed: either the Dragon alone or the other three', (r.left.length === 1 && r.left[0] === 'Shivan Dragon') || (r.left.length === 3 && !r.left.includes('Shivan Dragon')), r.left.join());
});
T('Liliana of the Veil -6 (seated target): the target player chooses which pile to sacrifice', () => {
  let offered = null; const r = piles({ target: (d) => { if (d.kind === 'mode' && d.what === 'piles') { offered = d.options.map(o => o.text); return d.options[0]; } } });
  check('the target was offered two piles', offered && offered.length === 2, String(offered));
  check('the pile they picked (pile 1) is gone, the other stays', r.left.length > 0 && r.left.length < 4 && !offered[0].split(': ')[1].split(', ').some(n => r.left.includes(n)), offered && offered[0] + ' | left ' + r.left.join());
});

X.done();
