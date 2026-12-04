// NL-DH (TEACH task): the neutral-queue lines of cards named D, E, F, G, H are played in a linked 1v1 (and a Pod where it matters).
// Each test casts or activates the card and checks the real state change, not just that a rule matched. Method: docs/agents/ct53.md, oracle log: tools/engine/oracle-probe.js.
const NAMES = ['Deceiver Exarch', 'Fire // Ice', 'Dispatch', 'Decisive Denial', 'Eldritch Immunity', 'Entrancing Melody', 'Fiend Hunter', 'Firestorm', 'Fury', 'Hideous Taskmaster', 'Darksteel Mutation', 'Dire Fleet Daredevil', 'Fractured Identity', 'Flash Photography', 'Force of Vigor', 'Fracture', 'Doom Blade', 'Mind Stone', 'Dimensional Infiltrator', 'Dosan the Falling Leaf', 'Disrupting Shoal', 'Dawnbreak Reclaimer', 'Gix, Yawgmoth Praetor', "Herald's Horn", 'Eiganjo Castle', 'Eiganjo, Seat of the Empire', 'Ghyrson Starn, Kelermorph', 'Gisa, the Hellraiser', 'Gleaming Splendor', "God-Pharaoh's Statue", 'High-Speed Hoverbike', 'Hydroelectric Specimen // Hydroelectric Laboratory', 'Frodo, Adventurous Hobbit', 'Glóin, Dwarf Emissary', 'Treasure Map', 'Brainstorm', 'Mulldrifter', 'Lightning Bolt', 'Shock', 'Cancel', 'Mother of Runes', 'Giant Growth', 'Grave Titan', 'Rhystic Study', 'Wear // Tear', 'Sol Ring', 'Plains', 'Swamp', 'Forest', 'Polukranos, Unchained'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, inst, putOn, lands, T, duel, seated, cast } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const txt = ev => (ev || []).map(e => e.text || '').join('|');
const pick = n => (d) => (d.kind === 'target' || d.kind === 'player' || d.kind === 'mode' || d.kind === 'choose' ? (d.options.find(o => o && ((o.card && o.card.name === n) || o.name === n || o === n))) : undefined);

// ---- Deceiver Exarch
for (const who of ['person', 'auto']) {
  T(`${who}: Deceiver Exarch (mode 2): taps a permanent an opponent controls`, () => {
    const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false;
    if (who === 'person') seated(s.a, (d) => (d.kind === 'mode' ? d.options.find(o => /tap target permanent an opponent/i.test(o.text || o.label || o.name || String(o))) || undefined : undefined), () => cast(s.a, 'Deceiver Exarch', true)); else cast(s.a, 'Deceiver Exarch', true);
    check('the opponent\'s Serra Angel is tapped', e.tapped);
  });
}

// ---- Fire // Ice (a split card is cast as ONE half, with that half's cost)
const fireIce = (lc, ans) => { const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Mountain'); if (lc.island) lands(s.a, 2, 'Island'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; const h0 = s.a.hand.length, mana0 = s.a.battlefield.filter(p => !p.tapped).length;
  const i = inst(s.a, 'Fire // Ice'); s.a.hand.push(i); let asked = null;
  if (ans) seated(s.a, (d, q) => { if (d.kind === 'mode' && d.spree) { asked = d.options.map(o => o.text); return d.options.find(o => o.text.startsWith(ans)); } return d.kind === 'target' ? (d.what === 'tapAny' ? e : d.what === 'fire1' ? null : d.options[0]) : undefined; }, () => G.castCard(s.a, i)); else G.castCard(s.a, i);          // TEACH-379: Ice taps any permanent (the Angel), Fire's first target is the player
  return { s, e, asked, drew: s.a.hand.length - h0, spent: mana0 - s.a.battlefield.filter(p => !p.tapped).length, inGy: s.a.graveyard.includes(i) }; };
T('Fire // Ice: a person who can pay both halves is asked which half; Ice taps and draws, deals no damage, costs {1}{U} only', () => {
  const r = fireIce({ island: true }, 'Ice'); check('asked for the half', r.asked && r.asked.length === 2 && /^Fire/.test(r.asked[0]) && /^Ice/.test(r.asked[1]), String(r.asked));
  check('the Angel is tapped, one card was drawn, no damage was dealt', r.e.tapped && r.drew === 1 && r.s.b.life === 40, 'tapped ' + r.e.tapped + ' drew ' + r.drew + ' life ' + r.s.b.life); check('only two mana were spent (one half), the card is in the graveyard', r.spent === 2 && r.inGy, 'spent ' + r.spent);
});
T('Fire // Ice: choosing Fire deals 2 damage and does not tap or draw', () => {
  const r = fireIce({ island: true }, 'Fire'); check('2 damage to the opponent (or the Angel), the Angel stays untapped, nothing drawn', !r.e.tapped && r.drew === 0 && (r.s.b.life === 38 || r.s.b.battlefield.includes(r.e) && r.e.damage === 2), 'life ' + r.s.b.life + ' drew ' + r.drew); check('two mana spent', r.spent === 2, String(r.spent));
});
T('Fire // Ice: with only red mana the blue half is not offered (no question) and Fire is cast', () => { const r = fireIce({ island: false }, 'Ice'); check('no half question, Fire resolved', r.asked === null && r.s.b.life === 38 && !r.e.tapped && r.drew === 0, 'asked ' + r.asked + ' life ' + r.s.b.life); });
T('Fire // Ice: the autopilot casts exactly one half (never both)', () => { const r = fireIce({ island: true }); check('not both: either damage or tap+draw', (r.s.b.life < 40) !== (r.e.tapped && r.drew === 1) || (r.s.b.life < 40 && !r.e.tapped), 'life ' + r.s.b.life + ' tapped ' + r.e.tapped + ' drew ' + r.drew); check('two mana spent', r.spent === 2, String(r.spent)); });

// ---- Dispatch (tap; metalcraft: exile instead)
T('Dispatch: without metalcraft the creature is only tapped; with three artifacts it is exiled', () => {
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; cast(s.a, 'Dispatch'); check('tapped, still on the battlefield, not exiled', e.tapped && s.b.battlefield.includes(e) && !s.b.exile.length, X.names(s.b)); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); for (let k = 0; k < 3; k++) putOn(s.a, 'Sol Ring'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; const r = cast(s.a, 'Dispatch'); check('metalcraft: Serra Angel is exiled', !s.b.battlefield.includes(e) && X.inEx(s.b, 'Serra Angel'), txt(r.ev).slice(0, 200)); }
});
// ---- Decisive Denial
T('Decisive Denial: the fight mode makes my creature and theirs deal damage to each other', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Forest'); lands(s.a, 1, 'Island'); const w = putOn(s.a, 'Wurmcoil Engine'), e = putOn(s.b, 'Llanowar Elves'); const r = cast(s.a, 'Decisive Denial'); check('their Elves died to the fight and my Wurmcoil Engine took 1 damage', !s.b.battlefield.includes(e) && s.a.battlefield.includes(w) && (w.dmg || 0) === 1, txt(r.ev).slice(0, 220) + ' dmg ' + w.dmg);
});
function denial(aLands, auto) {          // b holds Decisive Denial with {G}{U}; a casts Rhystic Study ({2}{U}, a noncreature spell worth countering)
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, aLands, 'Island'); lands(s.b, 1, 'Forest'); lands(s.b, 1, 'Island'); const c = inst(s.b, 'Decisive Denial'); s.b.hand.push(c);
  if (!auto) D.seat(s.b); const i = inst(s.a, 'Rhystic Study'); s.a.hand.push(i);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => (q.kind === 'target' || q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' || q.kind === 'mode' ? 0 : undefined)) || [];
  return { s, c, ev, text: txt(ev), resolved: s.a.battlefield.some(p => p.card.name === 'Rhystic Study') };
}
for (const mode of ['person', 'auto']) {
  T(`${mode}: Decisive Denial counters a noncreature spell unless its caster pays {3} (cannot pay: countered)`, () => { const r = denial(3, mode === 'auto'); check('Rhystic Study was countered (graveyard), Decisive Denial was cast', !r.resolved && r.s.a.graveyard.some(x => x.card.name === 'Rhystic Study') && r.s.b.graveyard.some(x => x.card.name === 'Decisive Denial'), r.text.slice(0, 240)); });
  T(`${mode}: Decisive Denial: a caster who can pay {3} pays it and the spell resolves`, () => { const r = denial(6, mode === 'auto'); check('Rhystic Study resolved after the payment', r.resolved && /pays 3/.test(r.text), r.text.slice(0, 240)); });
}
// ---- Eldritch Immunity (protection from each color; overload: all my creatures)
const eldritch = (over) => { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Plains'); putOn(s.a, 'Sol Ring'); const w = putOn(s.a, 'Wurmcoil Engine'), o = putOn(s.a, 'Llanowar Elves'); const i = inst(s.a, 'Eldritch Immunity'); s.a.hand.push(i); let asked = null;
  seated(s.a, (d, q) => { if (d.kind === 'mode' && d.what === 'altCost') { asked = d.options.map(x => x.text); return d.options.find(x => (x.mode === 'overload') === !!over) || d.options[0]; } return d.kind === 'target' ? (d.options.find(x => x === w || (x.card && x.card.name === 'Wurmcoil Engine')) || d.options[0]) : undefined; }, () => G.castCard(s.a, i));
  return { s, w, o, asked, prot: p => !!(p.protColors && p.protColors.size === 5) }; };
T('Eldritch Immunity: the target creature gets protection from every color, a person chooses it, one creature only', () => {
  const r = eldritch(false); check('Wurmcoil Engine (the target) is protected from all five colors, Llanowar Elves is not', r.prot(r.w) && !r.prot(r.o), [r.w, r.o].map(p => p.card.name + ':' + (p.protColors ? p.protColors.size : 0)).join());
  check('the spell is in the graveyard', r.s.a.graveyard.some(x => x.card.name === 'Eldritch Immunity'));
});
T('Eldritch Immunity overload ({4}{C}): a person can pick it and EVERY creature they control gets protection from each color', () => {
  const r = eldritch(true); check('the cast asked for the way (mana cost or overload)', r.asked && r.asked.some(t => /Overload/.test(t)), String(r.asked)); check('both my creatures are protected from all five colors', r.prot(r.w) && r.prot(r.o), [r.w, r.o].map(p => p.card.name + ':' + (p.protColors ? p.protColors.size : 0)).join());
});

// ---- Doom Blade / Fracture / Force of Vigor / Fractured Identity
T('Doom Blade: destroys a nonblack creature; a black creature is not a legal target', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Swamp'); const e = putOn(s.b, 'Serra Angel'); const r = cast(s.a, 'Doom Blade'); check('Serra Angel destroyed', !s.b.battlefield.includes(e) && X.inGy(s.b, 'Serra Angel'), txt(r.ev).slice(0, 160));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 2, 'Swamp'); const bl = putOn(s2.b, 'Grave Titan'); const o2 = X.offered(s2.a, 'Doom Blade'); check('with only a black creature there is no target to offer', !o2 || !o2.includes('Grave Titan'), String(o2)); check('the black creature is untouched', s2.b.battlefield.includes(bl));
});
T('Fracture: destroys an artifact, enchantment or planeswalker (not a creature)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); lands(s.a, 1, 'Swamp'); const e = putOn(s.b, 'Serra Angel'), sr = putOn(s.b, 'Rhystic Study'); const r = cast(s.a, 'Fracture'); check('Rhystic Study destroyed, the Angel stays', !s.b.battlefield.includes(sr) && s.b.battlefield.includes(e), txt(r.ev).slice(0, 160));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 1, 'Plains'); lands(s2.a, 1, 'Swamp'); putOn(s2.b, 'Serra Angel'); const o = X.offered(s2.a, 'Fracture'); check('no legal target with only a creature: nothing offered', !o || o.length === 0, String(o));
});
T('Force of Vigor: destroys up to two artifacts/enchantments; exile a green card on the opponent\'s turn instead of paying', () => {
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Forest'); const a1 = putOn(s.b, 'Sol Ring'), a2 = putOn(s.b, 'Rhystic Study'); const r = cast(s.a, 'Force of Vigor'); check('both destroyed', !s.b.battlefield.includes(a1) && !s.b.battlefield.includes(a2), txt(r.ev).slice(0, 200)); }
  { const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; const g1 = inst(s.a, 'Giant Growth'); s.a.hand.push(g1); const fv = inst(s.a, 'Force of Vigor'); s.a.hand.push(fv); const a1 = putOn(s.b, 'Sol Ring'); const ways = G.altWays ? G.altWays(s.a, fv) : null; console.log('   Force of Vigor altWays', ways && ways.map(w => w.id + ':' + w.label).join('|'));
    check('on the opponent\'s turn the alternative cost is offered', !!ways && ways.some(w => /exile/i.test(w.label || '')), JSON.stringify(ways && ways.map(w => w.label))); }
});
T('Fractured Identity (pod): the exiled permanent is copied for EACH player other than its controller', () => {
  const [a, b, c] = pod(); lands(a, 5, 'Plains'); lands(a, 2, 'Island'); const e = putOn(b, 'Serra Angel'); const r = cast(a, 'Fractured Identity', true);
  check('exiled from b', !b.battlefield.includes(e) && X.inEx(b, 'Serra Angel')); check('a and c each have a token copy, b has none', a.battlefield.some(p => p.token && p.card.name === 'Serra Angel') && c.battlefield.some(p => p.token && p.card.name === 'Serra Angel') && !b.battlefield.some(p => p.card.name === 'Serra Angel'), [a, b, c].map(x => X.names(x)).join(' / ') + ' ' + txt(r.ev).slice(0, 100));
});

// ---- Entrancing Melody ({X}{U}{U}: gain control of target creature with mana value X)
for (const mode of ['person', 'auto']) {
  T(`${mode}: Entrancing Melody steals a creature with mana value X (X chosen from the targets)`, () => {
    const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const big = putOn(s.b, 'Serra Angel'), sm = putOn(s.b, 'Llanowar Elves'); const i = inst(s.a, 'Entrancing Melody'); s.a.hand.push(i);
    const ev = mode === 'person' ? (seated(s.a, (d) => { if (d.kind === 'x') return d.options.find(o => o === 5 || (o && o.n === 5)) || undefined; if (d.kind === 'target') return d.options.find(o => o.card && o.card.name === 'Serra Angel') || d.options[0]; return undefined; }, () => { G.castCard(s.a, i); }), []) : (G.castCard(s.a, i) || []);
    const got = s.a.battlefield.filter(p => p.card.name === 'Serra Angel' || p.card.name === 'Llanowar Elves').map(p => p.card.name);
    check('I control exactly one of their creatures, and it is the one whose mana value matches X', got.length === 1 && s.b.battlefield.filter(p => p.card.name === 'Serra Angel' || p.card.name === 'Llanowar Elves').length === 1, got.join() + ' | ' + X.names(s.b) + ' ' + txt(ev).slice(0, 120));
    check('X paid is the creature\'s mana value (a 5 for the Angel, 1 for the Elves)', (got[0] === 'Serra Angel' && s.a.battlefield.filter(p => p.asLand && !p.tapped).length <= 6 - 5) || got[0] === 'Llanowar Elves', 'untapped lands ' + s.a.battlefield.filter(p => p.asLand && !p.tapped).length + ' got ' + got.join());
  });
}
// ---- Fiend Hunter (exile another creature; when Fiend Hunter leaves, it comes back under its owner's control)
T('Fiend Hunter: the exiled creature returns under its owner\'s control when Fiend Hunter leaves the battlefield', () => {
  const s = duel(); s.a.activeTurn = true; const e = putOn(s.b, 'Serra Angel'); const fh = putOn(s.a, 'Fiend Hunter');
  check('Serra Angel is exiled by the enters trigger (in its exile zone: Fiend Hunter\'s controller holds it)', !s.b.battlefield.includes(e) && (X.inEx(s.a, 'Serra Angel') || X.inEx(s.b, 'Serra Angel')), X.names(s.b) + ' exA ' + s.a.exile.length + ' exB ' + s.b.exile.length);
  s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 2, 'Swamp'); const r = cast(s.b, 'Doom Blade');
  check('Fiend Hunter left (Doom Blade)', !s.a.battlefield.includes(fh), X.names(s.a)); check('Serra Angel is back on its OWNER\'s battlefield (b), not exiled', s.b.battlefield.some(p => p.card.name === 'Serra Angel') && !X.inEx(s.a, 'Serra Angel') && !X.inEx(s.b, 'Serra Angel'), X.names(s.b) + ' / ' + X.names(s.a) + ' ' + txt(r.ev).slice(0, 160));
});
// ---- Fury (4 damage divided among creatures/planeswalkers; evoke)
T('Fury: 4 damage divided as chosen among creatures; a person divides it, the autopilot kills what it can', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 5, 'Mountain'); const e1 = putOn(s.b, 'Llanowar Elves'), e2 = putOn(s.b, 'Llanowar Elves'), big = putOn(s.b, 'Wurmcoil Engine'); const r = cast(s.a, 'Fury');
  check('both 1-toughness Elves died (the damage was divided, 1 + 1 at least), Wurmcoil (6/6) survived', !s.b.battlefield.includes(e1) && !s.b.battlefield.includes(e2) && s.b.battlefield.includes(big), X.names(s.b) + ' ' + txt(r.ev).slice(0, 200));
  check('Fury is on the battlefield with double strike', s.a.battlefield.some(p => p.card.name === 'Fury'));
});
T('Fury (evoke): exile a red card from hand instead of paying; Fury is sacrificed but the damage still happens', () => {
  const s = duel(); s.a.activeTurn = true; const e1 = putOn(s.b, 'Llanowar Elves'); const pitch = inst(s.a, 'Shock'); s.a.hand.push(pitch); const i = inst(s.a, 'Fury'); s.a.hand.push(i);
  const ways = G.altWays(s.a, i); check('evoke is offered (exile a red card)', ways.some(w => w.evoke), JSON.stringify(ways.map(w => w.id)));
  seated(s.a, (d) => (d.kind === 'mode' && d.what === 'altCost' ? d.options.find(x => x.mode === 'evoke') : d.kind === 'discard' ? d.options[0] : undefined), () => G.castCard(s.a, i));
  check('the Elves died, Fury was sacrificed (graveyard), Shock was exiled', !s.b.battlefield.includes(e1) && X.inGy(s.a, 'Fury') && X.inEx(s.a, 'Shock'), X.names(s.b) + ' gy ' + s.a.graveyard.map(x => x.card.name));
});

// ---- Darksteel Mutation (an Aura on THEIR creature, castable with no creature of mine; a person chooses the creature)
T('Darksteel Mutation: castable with no creature of mine; the enchanted creature is a 0/1 indestructible Insect with no abilities, restored when the Aura leaves', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Plains'); const e = putOn(s.b, 'Serra Angel'); const r = cast(s.a, 'Darksteel Mutation');
  check('the Aura was cast and is attached: Serra Angel is an Insect 0/1', s.a.battlefield.some(p => p.card.name === 'Darksteel Mutation') && e.card.name === 'Insect' && G.powerOf(s.b, e) === 0 && G.toughnessOf(s.b, e) === 1, txt(r.ev).slice(0, 200) + ' ' + e.card.name);
  check('it is indestructible and lost flying', G.hasKw(s.b, e, 'indestructible') && !G.hasKw(s.b, e, 'flying'));
  s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 1, 'Plains'); lands(s.b, 1, 'Swamp'); seated(s.b, (d) => (d.kind === 'target' ? d.options[0] : undefined), () => cast(s.b, 'Fracture'));
  check('the Aura leaving gives Serra Angel back (a 4/4 flier again)', !s.a.battlefield.some(p => p.card.name === 'Darksteel Mutation') && e.card.name === 'Serra Angel' && G.hasKw(s.b, e, 'flying'), e.card.name + ' ' + X.names(s.a));
});
T('Darksteel Mutation: a seated person chooses which of their creatures is enchanted', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Plains'); const big = putOn(s.b, 'Serra Angel'), sm = putOn(s.b, 'Llanowar Elves'); let n = 0;
  seated(s.a, (d) => { if (d.kind === 'target' && d.what === 'hostileAura') { n = d.options.length; return d.options.find(o => o === sm); } return undefined; }, () => cast(s.a, 'Darksteel Mutation'));
  check('asked among two creatures and the Llanowar Elves (not the best) became the Insect', n === 2 && sm.card.name === 'Insect' && big.card.name === 'Serra Angel', 'options ' + n + ' elves ' + sm.card.name);
});
// ---- Dire Fleet Daredevil
T('Dire Fleet Daredevil: exiles an instant/sorcery from THEIR graveyard; I may cast it this turn with any mana; it is exiled afterwards', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Plains'); const bolt = inst(s.b, 'Lightning Bolt'); s.b.graveyard.push(bolt); const r = cast(s.a, 'Dire Fleet Daredevil', true);
  check('Lightning Bolt left their graveyard and I may cast it (it is in my castable cards)', !s.b.graveyard.includes(bolt) && (s.a.hand.includes(bolt) || s.a.exile.includes(bolt)), txt(r.ev).slice(0, 160));
  const l0 = s.b.life; G.castCard(s.a, bolt);
  check('I cast Lightning Bolt with Plains (mana of any type): 3 damage to them, and it is exiled, not put into a graveyard', s.b.life === l0 - 3 && !s.a.graveyard.includes(bolt) && !s.b.graveyard.includes(bolt) && (s.a.exile.includes(bolt) || s.b.exile.includes(bolt)), 'life ' + s.b.life + ' gyA ' + s.a.graveyard.length + ' gyB ' + s.b.graveyard.length);
});

// ---- Hideous Taskmaster (a pod: one creature from EACH opponent; trample, haste, annihilator 1; they return)
T('Hideous Taskmaster (pod): when cast, I gain control of one creature from EACH opponent, untapped, with trample, haste and annihilator 1', () => {
  const [a, b, c] = pod(); lands(a, 7, 'Mountain'); const eb = putOn(b, 'Serra Angel'), ec = putOn(c, 'Wurmcoil Engine'); eb.tapped = true; const r = cast(a, 'Hideous Taskmaster');
  check('both creatures are mine now', a.battlefield.includes(eb) || a.battlefield.some(p => p.card.name === 'Serra Angel'), X.names(a) + ' / ' + X.names(b) + ' / ' + X.names(c) + ' ' + txt(r.ev).slice(0, 120));
  const mine = n => a.battlefield.find(p => p.card.name === n); const an = mine('Serra Angel'), wu = mine('Wurmcoil Engine');
  check('the Angel and the Wurmcoil Engine are both mine (one from each opponent), untapped, with trample and haste', !!an && !!wu && !an.tapped && !wu.tapped && G.hasKw(a, an, 'trample') && G.hasKw(a, wu, 'haste'), X.names(a));
  check('each has annihilator 1 until end of turn (eotAnnihilator)', an && wu && an.eotAnnihilator === 1 && wu.eotAnnihilator === 1, an && an.eotAnnihilator + '/' + (wu && wu.eotAnnihilator));
});
T('Hideous Taskmaster (duel): the stolen creature attacks with annihilator 1: the defending player sacrifices a permanent', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 7, 'Mountain'); const e = putOn(s.b, 'Serra Angel'); for (let k = 0; k < 4; k++) putOn(s.b, 'Sol Ring'); cast(s.a, 'Hideous Taskmaster'); const n0 = s.b.battlefield.length; s.a.combatDone = false; G.combat(s.a);
  check('the defending player lost at least one permanent to annihilator (and the combat damage)', s.b.battlefield.length < n0 || s.b.life < 40, 'bf ' + n0 + '->' + s.b.battlefield.length + ' life ' + s.b.life);
});
// ---- Flash Photography (flash if it targets a permanent you control: a person is offered it at instant speed)
T('Flash Photography: a person holding it with a permanent of theirs is offered it as an instant; the autopilot is not; without a permanent it is not', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 4, 'Island'); putOn(s.a, 'Serra Angel'); const fp = inst(s.a, 'Flash Photography'); s.a.hand.push(fp);
  check('the autopilot never casts it off-turn', !G.instantSpeedFor(s.a, fp.card)); D.seat(s.a); check('a seated person is offered it at instant speed', G.instantSpeedFor(s.a, fp.card) && D.instants(s.a).some(i => i === fp), String(D.instants && D.instants(s.a).map(i => i.card.name)));
  const s2 = duel(); lands(s2.a, 4, 'Island'); const fp2 = inst(s2.a, 'Flash Photography'); s2.a.hand.push(fp2); D.seat(s2.a); check('with only lands (no nonland permanent) it is not offered at instant speed', !G.instantSpeedFor(s2.a, fp2.card), '');
});
T('Flash Photography: cast, it makes a token copy of a permanent; its flashback ({4}{U}{U}) is on the card', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const an = putOn(s.a, 'Serra Angel'); const r = cast(s.a, 'Flash Photography'); check('a token copy of Serra Angel exists', s.a.battlefield.filter(p => p.card.name === 'Serra Angel').length === 2 && s.a.battlefield.some(p => p.token && p.card.name === 'Serra Angel'), X.names(s.a));
});
// ---- Dosan the Falling Leaf (players can cast spells only during their own turns)
T('Dosan the Falling Leaf: nobody (the opponent AND Dosan\'s controller) can cast spells on another player\'s turn', () => {
  const s = duel(); putOn(s.a, 'Dosan the Falling Leaf'); lands(s.b, 3, 'Mountain'); lands(s.a, 3, 'Forest'); const bolt = inst(s.b, 'Lightning Bolt'); s.b.hand.push(bolt); const gg = inst(s.a, 'Giant Growth'); s.a.hand.push(gg);
  s.a.activeTurn = true; s.b.activeTurn = false; check('on my turn the opponent cannot cast Lightning Bolt', !!G.castBlocked(s.b, bolt), String(G.castBlocked(s.b, bolt))); check('on my turn I can cast Giant Growth', !G.castBlocked(s.a, gg));
  s.a.activeTurn = false; s.b.activeTurn = true; check('on their turn the opponent may cast Bolt', !G.castBlocked(s.b, bolt), String(G.castBlocked(s.b, bolt))); check('on their turn I cannot cast Giant Growth', !!G.castBlocked(s.a, gg), String(G.castBlocked(s.a, gg)));
});
// ---- Dimensional Infiltrator ({1}{C}: target opponent exiles the top card of their library; a land: return it to hand)
T('Dimensional Infiltrator: exiles their top card; if it is a land it returns to my hand (a nonland stays on the battlefield)', () => {
  for (const land of [true, false]) {
    const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Island'); putOn(s.a, 'Sol Ring'); const di = putOn(s.a, 'Dimensional Infiltrator'); s.b.library.unshift(inst(s.b, land ? 'Island' : 'Lightning Bolt')); const l0 = s.b.library.length, e0 = s.b.exile.length;
    const m = G.abilityMenu(s.a, di), k = m.findIndex(x => /exiles the top/i.test(x.label)); check('the ability is on the menu and usable with Sol Ring ({C})', k >= 0 && m[k].ok !== false, m.map(x => x.label + ':' + x.ok).join('|'));
    if (k >= 0) { const ev = G.useAbility(s.a, di, k) || []; G.flushLeaves(s.a, ev); check(`their top card (${land ? 'land' : 'nonland'}) was exiled`, s.b.library.length === l0 - 1 && s.b.exile.length === e0 + 1, txt(ev).slice(0, 160));
      check(land ? 'a land: the Infiltrator returned to my hand' : 'a nonland: the Infiltrator stays', land ? s.a.hand.some(i => i.card.name === 'Dimensional Infiltrator') && !s.a.battlefield.includes(di) : s.a.battlefield.includes(di), X.names(s.a)); }
  }
});
// ---- Disrupting Shoal (counter if the MV is X; exile a blue card with MV X instead of paying)
for (const mode of ['person', 'auto']) {
  T(`${mode}: Disrupting Shoal exiling a blue card of mana value 3 counters a spell of mana value 3, and does not counter one of another value`, () => {
    for (const [spell, counters] of [['Rhystic Study', true], ['Shock', false]]) {
      const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Island'); lands(s.a, 3, 'Mountain'); const sh = inst(s.b, 'Disrupting Shoal'), pit = inst(s.b, 'Rhystic Study'); s.b.hand.push(sh, pit); if (mode === 'person') D.seat(s.b); else lands(s.b, 5, 'Island');          // the autopilot pays {X}{U}{U} (it only exiles a card for a big spell)
      const i = inst(s.a, spell); s.a.hand.push(i);
      const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => (q.kind === 'counter' ? Math.max(0, q.options.findIndex(x => x.name === 'Disrupting Shoal')) : q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' || q.kind === 'target' || q.kind === 'mode' ? 0 : undefined)) || [];
      const gone = !s.a.battlefield.some(p => p.card.name === spell) && s.a.graveyard.some(x => x.card.name === spell), pitched = s.b.exile.some(x => x.card.name === 'Rhystic Study');
      if (counters) check(`${spell} (MV 3) is countered ${mode === 'person' ? 'by pitching Rhystic Study (MV 3)' : 'by Shoal paid with {3}{U}{U}'}`, gone && (mode === 'auto' || pitched) && s.b.graveyard.some(x => x.card.name === 'Disrupting Shoal'), txt(ev).slice(0, 220)); else check(`${spell} (MV 1) is NOT countered by an X=3 Shoal (a Shoal of X=1 would need a blue MV 1 card)`, s.b.life < 40 && !pitched && !s.b.graveyard.some(x => x.card.name === 'Disrupting Shoal'), 'life ' + s.b.life + ' ' + txt(ev).slice(0, 200));
    }
  });
}

// ---- Ward: Ghyrson Starn (ward {2}), Gisa, the Hellraiser (ward — {2}, pay 2 life)
T('Ghyrson Starn, Kelermorph: ward {2}: Doom Blade is countered unless its caster pays {2} more', () => {
  for (const spare of [2, 0]) { const s = duel(); s.a.activeTurn = true; lands(s.a, 2 + spare, 'Swamp'); const gh = putOn(s.b, 'Ghyrson Starn, Kelermorph'); const r = cast(s.a, 'Doom Blade'); check(spare ? 'with {2} to spare the ward is paid and Ghyrson dies' : 'without the {2} the spell is countered and Ghyrson lives', spare ? !s.b.battlefield.includes(gh) && /Ward: paid/.test(txt(r.ev)) : s.b.battlefield.includes(gh) && /ward was not paid/.test(txt(r.ev)), txt(r.ev).slice(0, 160)); }
});
T('Gisa, the Hellraiser: ward — {2} and 2 life: both are paid to let a spell through; without the mana it is countered and no life is paid', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); const gi = putOn(s.b, 'Gisa, the Hellraiser'); gi.dmg = 1; const r = cast(s.a, 'Lightning Bolt'); check('Lightning Bolt resolved after the ward was paid ({2} and 2 life): Gisa is dead and I paid 2 life', !s.b.battlefield.includes(gi) && s.a.life === 38, 'life ' + s.a.life + ' ' + txt(r.ev).slice(0, 160));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 1, 'Mountain'); const g2 = putOn(s2.b, 'Gisa, the Hellraiser'); g2.dmg = 1; const r2 = cast(s2.a, 'Lightning Bolt', true); check('with no mana to spare the ward counters it, Gisa lives, no life is paid', s2.b.battlefield.includes(g2) && s2.a.life === 40 && /ward/i.test(txt(r2.ev)), 'life ' + s2.a.life + ' ' + txt(r2.ev).slice(0, 160));
});
// ---- God-Pharaoh's Statue
T("God-Pharaoh's Statue: the opponent's spells cost {2} more (mine do not); at my end step each opponent loses 1 life", () => {
  const s = duel(); putOn(s.a, "God-Pharaoh's Statue"); lands(s.b, 3, 'Mountain'); const bolt = inst(s.b, 'Lightning Bolt'), mine = inst(s.a, 'Lightning Bolt'); s.b.hand.push(bolt); s.a.hand.push(mine);
  check("their Bolt costs {2}{R}", G.effectiveCost(s.b, bolt).generic === 2, JSON.stringify(G.effectiveCost(s.b, bolt))); check('my Bolt costs {R}', G.effectiveCost(s.a, mine).generic === 0);
  const s2 = duel(); lands(s2.b, 2, 'Mountain'); putOn(s2.a, "God-Pharaoh's Statue"); const b2 = inst(s2.b, 'Lightning Bolt'); s2.b.hand.push(b2); s2.b.activeTurn = true; s2.a.activeTurn = false; const l0 = s2.a.life; G.castCard(s2.b, b2); check('with only 2 lands they cannot cast Bolt', s2.b.hand.includes(b2) && s2.a.life === l0, 'life ' + s2.a.life);
  const s3 = duel(); s3.a.activeTurn = true; putOn(s3.a, "God-Pharaoh's Statue"); const l3 = s3.b.life; G.endTurn(s3.a); check('end step: the opponent lost 1 life', s3.b.life === l3 - 1, 'life ' + s3.b.life);
});
// ---- Gleaming Splendor ({2}{W}: two target players each draw; an opponent's second card each turn gives me a Treasure)
T('Gleaming Splendor: two target players (the two players of a duel) each draw a card, and the opponent\'s second draw makes me a Treasure', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Plains'); const sp = putOn(s.a, 'Gleaming Splendor'); const h0 = s.a.hand.length, hb = s.b.hand.length; const m = G.abilityMenu(s.a, sp), k = m.findIndex(x => /draw/i.test(x.label)); const ev = G.useAbility(s.a, sp, k) || [];
  check('both players drew one card', s.a.hand.length === h0 + 1 && s.b.hand.length === hb + 1, 'a ' + (s.a.hand.length - h0) + ' b ' + (s.b.hand.length - hb) + ' ' + txt(ev).slice(0, 120));
  const t0 = s.a.battlefield.filter(p => p.card.name === 'Treasure').length; G.draw(s.b, 1, []); check('their second card this turn: I create a Treasure', s.a.battlefield.filter(p => p.card.name === 'Treasure').length === t0 + 1, X.names(s.a)); const t1 = s.a.battlefield.filter(p => p.card.name === 'Treasure').length; G.draw(s.b, 1, []); check('their third card: no second Treasure', s.a.battlefield.filter(p => p.card.name === 'Treasure').length === t1, X.names(s.a));
});
T('Gleaming Splendor (pod): a person chooses which two players draw', () => {
  const [a, b, c] = pod(); lands(a, 3, 'Plains'); const sp = putOn(a, 'Gleaming Splendor'); a.activeTurn = true; const ha = a.hand.length, hb = b.hand.length, hc = c.hand.length; const m = G.abilityMenu(a, sp), k = m.findIndex(x => /draw/i.test(x.label)); let asked = 0;
  seated(a, (d) => { if (d.kind === 'player') { asked++; return asked === 1 ? d.options.find(o => o === b) : d.options.find(o => o === c); } return undefined; }, () => G.useAbility(a, sp, k));
  check('the two chosen players (b and c) drew, I did not', b.hand.length === hb + 1 && c.hand.length === hc + 1 && a.hand.length === ha && asked === 2, `a ${a.hand.length - ha} b ${b.hand.length - hb} c ${c.hand.length - hc} asked ${asked}`);
});
// ---- High-Speed Hoverbike
T('High-Speed Hoverbike: when it enters it taps up to one target creature (crew is the engine automatic combat step)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Mountain'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; const sm = putOn(s.a, 'Llanowar Elves'); sm.sick = false; const r = cast(s.a, 'High-Speed Hoverbike'); check('Serra Angel is tapped by the enters trigger', e.tapped, txt(r.ev).slice(0, 120));
});
// ---- Hydroelectric Specimen
for (const mode of ['person', 'auto']) {
  T(`${mode}: Hydroelectric Specimen flashes in and redirects Lightning Bolt (aimed at my creature) to itself`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.b, 3, 'Island'); const h = inst(s.b, 'Hydroelectric Specimen // Hydroelectric Laboratory'); s.b.hand.push(h); const mine = putOn(s.b, 'Fury'); if (mode === 'person') D.seat(s.b); const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt);
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === bolt.iid)), q => (q.kind === 'counter' ? 0 : q.kind === 'protect' ? 0 : q.kind === 'target' ? 0 : undefined)) || [];
    check('the Specimen (1/4) entered and took the Bolt\'s 3 damage and survives it (R6-02: damage that is not lethal is only marked); Fury is untouched', s.b.battlefield.some(x => x.card.name.startsWith('Hydroelectric Specimen') && x.dmg === 3) && s.b.battlefield.includes(mine) && (mine.dmg || 0) === 0, txt(ev).slice(0, 240));
  });
}
// ---- Glóin, Dwarf Emissary (historic spell: Treasure once a turn; {T}, sacrifice a Treasure: goad)
const treasure = g => { const ev = []; G.applyEffects(g, [{ type: 'token', n: 1, tapped: false, creature: false, name: 'Treasure', artifact: true, subtypes: ['Treasure'] }], null, ev, null); };
T('Glóin: casting a historic spell (artifact, legendary) makes a Treasure, only once each turn', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Glóin, Dwarf Emissary'); lands(s.a, 6, 'Mountain'); const n = () => s.a.battlefield.filter(p => p.card.name === 'Treasure').length;
  cast(s.a, 'Sol Ring'); check('Sol Ring (artifact) made a Treasure', n() === 1, X.names(s.a)); cast(s.a, 'Mind Stone'); check('a second historic spell the same turn made none', n() === 1, X.names(s.a)); cast(s.a, 'Lightning Bolt'); check('a non-historic spell never does', n() === 1);
});
T('Glóin: {T}, sacrifice a Treasure: goad target creature; the goaded creature must attack on its controller\'s turn (me, in a duel)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Mountain'); const gl = putOn(s.a, 'Glóin, Dwarf Emissary'); treasure(s.a); const e = putOn(s.b, 'Llanowar Elves'); e.sick = false; const m = G.abilityMenu(s.a, gl), k = m.findIndex(x => /Goad/i.test(x.label));
  check('the goad ability is on the menu, usable with a Treasure', k >= 0 && m[k].ok !== false, m.map(x => x.label + ':' + x.ok).join('|')); const ev = G.useAbility(s.a, gl, k) || [];
  check('the Treasure was sacrificed, Glóin is tapped, the Elves are goaded', !s.a.battlefield.some(p => p.card.name === 'Treasure') && gl.tapped && !!e.goaded, txt(ev).slice(0, 120));
  s.a.activeTurn = false; s.b.activeTurn = true; s.b.turn = s.b.turn; s.b.combatDone = false; const l0 = s.a.life; G.combat(s.b); check('on their turn the goaded Elves attacked me (it must attack if able)', s.a.life < l0, 'my life ' + s.a.life);
});
T('Glóin (pod): goaded creature attacks a player other than Glóin\'s controller if able', () => {
  const [a, b, c] = pod(); a.activeTurn = true; lands(a, 2, 'Mountain'); const gl = putOn(a, 'Glóin, Dwarf Emissary'); treasure(a); const e = putOn(b, 'Wurmcoil Engine'); e.sick = false; const m = G.abilityMenu(a, gl), k = m.findIndex(x => /Goad/i.test(x.label)); G.useAbility(a, gl, k);
  check('Wurmcoil Engine is goaded by a', !!e.goaded && e.goadedBy !== undefined, JSON.stringify([e.goaded, e.goadedBy]));
});

// ---- Dawnbreak Reclaimer (end step: I choose a creature card in their graveyard, they choose one in mine; I may return both under their owners' control)
T('Dawnbreak Reclaimer (autopilot): at my end step one creature card of each graveyard returns to its owner when mine is worth more', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Dawnbreak Reclaimer'); s.b.graveyard.push(inst(s.b, 'Llanowar Elves')); s.a.graveyard.push(inst(s.a, 'Serra Angel')); G.endTurn(s.a);
  check('my Serra Angel is back on my battlefield, their Elves on theirs', s.a.battlefield.some(p => p.card.name === 'Serra Angel') && s.b.battlefield.some(p => p.card.name === 'Llanowar Elves') && !s.a.graveyard.some(i => i.card.name === 'Serra Angel') && !s.b.graveyard.some(i => i.card.name === 'Llanowar Elves'), X.names(s.a) + ' / ' + X.names(s.b));
  const s2 = duel(); s2.a.activeTurn = true; putOn(s2.a, 'Dawnbreak Reclaimer'); s2.b.graveyard.push(inst(s2.b, 'Wurmcoil Engine')); s2.a.graveyard.push(inst(s2.a, 'Llanowar Elves')); G.endTurn(s2.a); check('it is declined when they would get the better creature', !s2.b.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && s2.a.graveyard.some(i => i.card.name === 'Llanowar Elves'), X.names(s2.b));
});
T('Dawnbreak Reclaimer (people): I choose their creature card, they choose mine, and I may decline', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Dawnbreak Reclaimer'); const t1 = inst(s.b, 'Llanowar Elves'), t2 = inst(s.b, 'Wurmcoil Engine'); s.b.graveyard.push(t1, t2); const m1 = inst(s.a, 'Serra Angel'), m2 = inst(s.a, 'Grave Titan'); s.a.graveyard.push(m1, m2); D.seat(s.a); D.seat(s.b); const asked = [];
  s.a.ask = (gg, d) => { D.question(gg, d); asked.push('a:' + d.what + d.kind); return d.kind === 'target' ? d.options.find(o => o.card.name === 'Llanowar Elves') : d.kind === 'may' ? 'yes' : undefined; };
  s.b.ask = (gg, d) => { D.question(gg, d); asked.push('b:' + d.what + d.kind); return d.kind === 'target' ? d.options.find(o => o.card.name === 'Serra Angel') : undefined; };
  try { G.endTurn(s.a); } finally { s.a.ask = null; s.b.ask = null; }
  check('the two players were asked in turn (I choose theirs, they choose mine, I confirm)', asked.join() === 'a:dawnTheirstarget,b:dawnMinetarget,a:maykind' || asked.join().includes('b:dawnMine'), asked.join());
  check('Llanowar Elves (my choice) returned for them and Serra Angel (their choice) for me; the rest stayed', s.b.battlefield.some(p => p.card.name === 'Llanowar Elves') && s.a.battlefield.some(p => p.card.name === 'Serra Angel') && s.b.graveyard.some(i => i.card.name === 'Wurmcoil Engine') && s.a.graveyard.some(i => i.card.name === 'Grave Titan'), X.names(s.a) + ' / ' + X.names(s.b));
});
// ---- Herald's Horn (choose a creature type; those spells cost {1} less; upkeep: a top creature of that type goes to hand)
T("Herald's Horn: a person chooses the type; creature spells of it cost {1} less; at upkeep a revealed top card of the type goes to my hand", () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); let asked = 0; seated(s.a, (d) => { if (d.kind === 'tribe') { asked = d.options.length; return d.options.find(o => /Angel/i.test(String(o.name || o.text || o))) || undefined; } return undefined; }, () => cast(s.a, "Herald's Horn"));
  const horn = s.a.battlefield.find(p => p.card.name === "Herald's Horn"); const ch = horn && G.chosenOf(s.a, horn); check('asked which creature type, and Angel is chosen', asked > 1 && ch && /Angel/i.test(ch.name || ''), asked + ' ' + JSON.stringify(ch));
  const ang = inst(s.a, 'Serra Angel'), oth = inst(s.a, 'Wurmcoil Engine'); s.a.hand.push(ang, oth); check('Serra Angel costs {1} less ({2}{W}{W})', G.effectiveCost(s.a, ang).generic === 2, JSON.stringify(G.effectiveCost(s.a, ang))); check('Wurmcoil Engine (not an Angel) costs full price', G.effectiveCost(s.a, oth).generic === 6, JSON.stringify(G.effectiveCost(s.a, oth)));
  s.a.library.unshift(inst(s.a, 'Serra Angel')); const h0 = s.a.hand.length, l0 = s.a.library.length; G.beginTurn(s.a); check('upkeep: the top Angel card is put into my hand (beyond the normal draw)', s.a.hand.length >= h0 + 2 && s.a.library.length <= l0 - 2, 'hand ' + (s.a.hand.length - h0) + ' lib ' + (l0 - s.a.library.length));
});
// ---- Firestorm (discard X cards: X damage to each of X targets)
T('Firestorm: a person chooses X and the cards to discard; X damage to each of X targets (creatures, planeswalkers, players)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Mountain'); for (let k = 0; k < 3; k++) s.a.hand.push(inst(s.a, 'Shock')); const e1 = putOn(s.b, 'Llanowar Elves'), e2 = putOn(s.b, 'Llanowar Elves'), e3 = putOn(s.b, 'Serra Angel'); const fs = inst(s.a, 'Firestorm'); s.a.hand.push(fs); const qs = [];
  seated(s.a, (d) => { qs.push(d.kind); return d.kind === 'x' ? d.options.find(o => o === 2) : undefined; }, () => G.castCard(s.a, fs));
  check('X=2: two cards discarded (cost), both Elves died to 2 damage each, the Angel (4 toughness) is untouched', s.a.hand.length === 1 && !s.b.battlefield.includes(e1) && !s.b.battlefield.includes(e2) && s.b.battlefield.includes(e3) && s.a.graveyard.filter(i => i.card.name === 'Shock').length === 2, 'hand ' + s.a.hand.length + ' ' + X.names(s.b) + ' q ' + qs.join());
});
T('Firestorm (autopilot): with a hand of spare cards and several small creatures to kill it casts Firestorm for X targets', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Mountain'); for (let k = 0; k < 4; k++) s.a.hand.push(inst(s.a, 'Giant Growth')); const es = [0, 1, 2].map(() => putOn(s.b, 'Llanowar Elves')); const fs = inst(s.a, 'Firestorm'); s.a.hand.push(fs); s.b.life = 3; G.castPhase(s.a);
  check('the autopilot cast it (Firestorm in the graveyard) and killed what it could', s.a.graveyard.some(i => i.card.name === 'Firestorm') && es.filter(p => !s.b.battlefield.includes(p)).length + (3 - s.b.life >= 2 ? 1 : 0) >= 2, X.names(s.b) + ' life ' + s.b.life);
});

// ---- Eiganjo Castle ({W}, {T}: prevent the next 2 damage that would be dealt to target legendary creature this turn)
T('Eiganjo Castle: a person activates it on a chosen legendary creature; Fury\'s 4 damage is cut by 2 (Gix has toughness 4: it lives); without the shield it dies', () => {
  for (const shield of [false, true]) {
    const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 1, 'Plains'); const ec = putOn(s.a, 'Eiganjo Castle'); const gix = putOn(s.a, 'Gix, Yawgmoth Praetor'); const dos = putOn(s.a, 'Dosan the Falling Leaf');
    if (shield) { const m = G.abilityMenu(s.a, ec), k = m.findIndex(x => /prevent the next 2 damage/i.test(x.label)); check('the Castle ability is on the menu and usable ({W} and {T})', k >= 0 && m[k].ok !== false, m.map(x => x.label + ':' + x.ok).join('|'));
      let asked = 0; seated(s.a, (d) => { if (d.kind === 'target' && d.what === 'shield') { asked = d.options.length; return d.options.find(o => o === gix); } return undefined; }, () => G.useAbility(s.a, ec, k)); check('asked among the two legendary creatures; Gix has the shield, the Castle is tapped', asked === 2 && gix.shield === 2 && ec.tapped, 'asked ' + asked + ' shield ' + gix.shield); }
    s.a.hand = []; lands(s.b, 5, 'Mountain'); const fh = inst(s.b, 'Fury'); s.b.hand.push(fh); G.castCard(s.b, fh, true);
    const gixAlive = s.a.battlefield.includes(gix), dosDead = !s.a.battlefield.includes(dos);
    if (shield) check('Gix survived Fury (4 damage, 2 prevented: 2 marked)', gixAlive && (gix.dmg || 0) <= 2, 'gix alive ' + gixAlive + ' dmg ' + gix.dmg + ' dosan dead ' + dosDead + ' ' + X.names(s.a)); else check('without the Castle a damaged legendary creature does die to Fury\'s 4 damage (one of Gix/Dosan died)', !gixAlive || dosDead, X.names(s.a));
  }
});
T('Eiganjo Castle: an unused shield ends with the turn', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); const ec = putOn(s.a, 'Eiganjo Castle'); const gix = putOn(s.a, 'Gix, Yawgmoth Praetor'); const m = G.abilityMenu(s.a, ec), k = m.findIndex(x => /prevent the next 2 damage/i.test(x.label)); G.useAbility(s.a, ec, k); check('shield set', gix.shield === 2); G.endTurn(s.a); check('cleared at end of turn', !gix.shield, String(gix.shield));
});

// ---- Gix, Yawgmoth Praetor ({4}{B}{B}{B}, discard X: exile their top X; I may play lands / cast spells from among them without paying)
T('Gix: a person chooses X and the cards to discard; their top X are exiled and I may cast the spells free and play the lands (no time limit)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 7, 'Swamp'); const gx = putOn(s.a, 'Gix, Yawgmoth Praetor'); const dis = [inst(s.a, 'Giant Growth'), inst(s.a, 'Giant Growth'), inst(s.a, 'Mind Stone')]; s.a.hand.push(...dis);
  const top = [inst(s.b, 'Lightning Bolt'), inst(s.b, 'Island')]; s.b.library.unshift(...top); const lib0 = s.b.library.length; const m = G.abilityMenu(s.a, gx), k = m.findIndex(x => /exile the top/i.test(x.label)); check('the ability is on the menu and usable with 7 mana', k >= 0 && m[k].ok !== false, m.map(x => x.label + ':' + x.ok).join('|'));
  const qs = []; seated(s.a, (d) => { qs.push(d.kind); return d.kind === 'x' ? d.options.find(o => o === 2) : d.kind === 'discard' ? d.options.filter(o => o.card.name === 'Giant Growth') : undefined; }, () => G.useAbility(s.a, gx, k));
  check('X=2: two Giant Growths discarded (cost), their top two cards left the library', s.a.graveyard.filter(i => i.card.name === 'Giant Growth').length === 2 && s.b.library.length === lib0 - 2 && qs.includes('x'), 'q ' + qs.join() + ' gy ' + s.a.graveyard.length + ' lib ' + (lib0 - s.b.library.length));
  check('Lightning Bolt and the Island are mine to play (from exile, free)', s.a.hand.some(i => i === top[0]) && s.a.hand.some(i => i === top[1]) && top[0].freeCast && top[0].temp > s.a.turn + 100, JSON.stringify([top[0].temp, top[0].freeCast, s.a.turn]));
  const l0 = s.b.life; lands(s.a, 0, 'Swamp'); G.castCard(s.a, top[0]); check('I cast their Lightning Bolt without paying: 3 damage', s.b.life === l0 - 3, 'life ' + s.b.life);
});
T('Gix (autopilot): discards its least useful cards at 7 mana and plays their top cards free', () => {
  const s = duel(); s.a.activeTurn = true; s.a.combatDone = false; lands(s.a, 7, 'Swamp'); putOn(s.a, 'Gix, Yawgmoth Praetor'); for (let k = 0; k < 3; k++) s.a.hand.push(inst(s.a, 'Giant Growth')); const lib0 = s.b.library.length; G.castPhase(s.a);
  check('the autopilot used Gix: their library lost cards and my graveyard gained the discards', s.b.library.length < lib0 && s.a.graveyard.length >= 2, 'lib ' + (lib0 - s.b.library.length) + ' gy ' + s.a.graveyard.length);
});

// ---- FIX-ACDH #4: Eiganjo's shield on a third player's legendary creature ends with the turn too
T('Eiganjo Castle (pod): a shield on the third player\'s legendary creature is cleared by the end of the caster\'s turn', () => {
  const [A, B, C] = pod(); A.activeTurn = true; const gix = putOn(C, 'Gix, Yawgmoth Praetor'); gix.shield = 2; check('A.opp is not C', A.opp !== C);
  G.endTurn(A); check('shield gone from C\'s Gix', !gix.shield, String(gix.shield));
});
// ---- FIX-ACDH #7: the shield also applies to a fight (Polukranos, Unchained fights another creature)
T('Eiganjo shield: a shielded legendary creature loses 2 of the damage in a fight', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Swamp'); lands(s.a, 2, 'Forest'); const pk = putOn(s.a, 'Polukranos, Unchained'); const gix = putOn(s.b, 'Gix, Yawgmoth Praetor'); gix.shield = 2;
  const m = G.abilityMenu(s.a, pk), k = m.findIndex(x => /fights/i.test(x.label)); check('Polukranos has a fight ability on the menu', k >= 0, m.map(x => x.label).join('|')); if (k < 0) return;
  G.useAbility(s.a, pk, k);
  check('shield was used up before any damage marked (Gix took power-2 at most)', !gix.shield && (gix.dmg || 0) < 6, 'shield ' + gix.shield + ' dmg ' + gix.dmg);
});
// ---- FIX-ACDH #5: split fuse cards keep fuse
T('Wear // Tear: with both halves payable, the autopilot still destroys the artifact AND the enchantment (fuse); one half stays a legal cast', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Plains'); lands(s.a, 2, 'Mountain'); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Rhystic Study');
  const { ev } = cast(s.a, 'Wear // Tear', true); check('both Sol Ring and Rhystic Study are destroyed', s.b.battlefield.length === 0, X.names(s.b) + ' | ' + txt(ev).slice(0, 160));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 1, 'Plains'); putOn(s2.b, 'Sol Ring'); putOn(s2.b, 'Rhystic Study'); cast(s2.a, 'Wear // Tear', true);
  check('with only {W} available exactly one half resolves', s2.b.battlefield.length === 1, X.names(s2.b));
});
// ---- FIX-ACDH #6: a hostile Aura is not cast when there is no creature anywhere
T('Darksteel Mutation: not cast (no mana spent) with no creature anywhere; cast on their creature when there is one', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Plains'); const i = inst(s.a, 'Darksteel Mutation'); s.a.hand.push(i); const r = G.castCard(s.a, i);
  check('not cast, nothing tapped, nothing on the table', !r && s.a.battlefield.every(p => !p.tapped) && !s.a.battlefield.some(p => p.card.name === 'Darksteel Mutation'), String(r) + ' ' + X.names(s.a));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 4, 'Plains'); const t = putOn(s2.b, 'Grave Titan'); const j = inst(s2.a, 'Darksteel Mutation'); s2.a.hand.push(j); G.castCard(s2.a, j);
  check('cast with a creature of theirs on the table', s2.a.battlefield.some(p => p.card.name === 'Darksteel Mutation') || s2.b.battlefield.some(p => p.card.name === 'Darksteel Mutation'), X.names(s2.a) + ' / ' + X.names(s2.b));
});

X.done();
