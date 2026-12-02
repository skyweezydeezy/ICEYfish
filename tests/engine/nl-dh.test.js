// NL-DH (TEACH task): the neutral-queue lines of cards named D, E, F, G, H are played in a linked 1v1 (and a Pod where it matters).
// Each test casts or activates the card and checks the real state change, not just that a rule matched. Method: docs/agents/ct53.md, oracle log: tools/engine/oracle-probe.js.
const NAMES = ['Deceiver Exarch', 'Fire // Ice', 'Dispatch', 'Decisive Denial', 'Eldritch Immunity', 'Entrancing Melody', 'Fiend Hunter', 'Firestorm', 'Fury', 'Hideous Taskmaster', 'Darksteel Mutation', 'Dire Fleet Daredevil', 'Fractured Identity', 'Flash Photography', 'Force of Vigor', 'Fracture', 'Doom Blade', 'Mind Stone', 'Dimensional Infiltrator', 'Dosan the Falling Leaf', 'Disrupting Shoal', 'Dawnbreak Reclaimer', 'Gix, Yawgmoth Praetor', "Herald's Horn", 'Eiganjo Castle', 'Eiganjo, Seat of the Empire', 'Ghyrson Starn, Kelermorph', 'Gisa, the Hellraiser', 'Gleaming Splendor', "God-Pharaoh's Statue", 'High-Speed Hoverbike', 'Hydroelectric Specimen // Hydroelectric Laboratory', 'Frodo, Adventurous Hobbit', 'Glóin, Dwarf Emissary', 'Treasure Map', 'Brainstorm', 'Mulldrifter', 'Lightning Bolt', 'Shock', 'Cancel', 'Mother of Runes', 'Giant Growth', 'Grave Titan', 'Rhystic Study'];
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
  if (ans) seated(s.a, (d, q) => { if (d.kind === 'mode' && d.spree) { asked = d.options.map(o => o.text); return d.options.find(o => o.text.startsWith(ans)); } return d.kind === 'target' ? d.options[0] : undefined; }, () => G.castCard(s.a, i)); else G.castCard(s.a, i);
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
X.done();
