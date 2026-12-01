// Teach ct52 (owner: "Cards with neutral lines need to be tested and implemented correctly"), batch 2 of docs/teach/neutral-queue.txt, part B.
const BI = 'Birgi, God of Storytelling // Harnfel, Horn of Bounty', V = 'Syr Vondam, Sunstar Exemplar', SW = 'Sword of Hearth and Home';
const X = require('./ct51-lib.js')([BI, V, SW, 'Powerbalance', 'Winota, Joiner of Forces', 'Deeproot Pilgrimage', 'Banishing Knack', 'Fearless Liberator', 'Merfolk Sovereign', 'Lord of Atlantis', 'Mulldrifter', 'Mother of Runes', 'Thalia, Guardian of Thraben', 'Swords to Plowshares', 'Doom Blade', 'Lightning Bolt', 'Counterspell', 'Shalai, Voice of Plenty', 'Forest']);
const { G, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;

T('Syr Vondam: another creature of mine dying OR being exiled gives it a +1/+1 counter and 1 life; at power 4+ its own death/exile destroys a nonland permanent (not below 4)', () => {
  const s = duel(); const v = putOn(s.a, V); const e1 = putOn(s.a, 'Memnite'), e2 = putOn(s.a, 'Llanowar Elves'); lands(s.b, 2, 'Swamp'); const l = s.a.life;
  G.leavePerm(s.a, e1, [], 'exile'); G.flushLeaves(s.a, []); check('a creature of mine put into EXILE: counter and 1 life', v.counters === 1 && s.a.life === l + 1, v.counters + ' ' + (s.a.life - l));
  s.a.graveyard.push(e2.inst); G.leavePerm(s.a, e2, [], null); G.flushLeaves(s.a, []); check('a creature of mine that DIES: another counter and life', v.counters === 2 && s.a.life === l + 2, v.counters + ' ' + (s.a.life - l));
  check('Vondam is 4/4 now', G.powerOf(s.a, v) === 4, G.powerOf(s.a, v));
  const big = putOn(s.b, 'Wurmcoil Engine'); const small = putOn(s.b, 'Llanowar Elves'); G.leavePerm(s.a, v, [], 'exile'); G.flushLeaves(s.a, []); G.flushLeaves(s.b, []);
  check('Vondam put into exile with power 4: it destroys one nonland permanent of theirs (their best one, Wurmcoil Engine)', !has(s.b, big) && has(s.b, small), names(s.b));
  const s2 = duel(); const v2 = putOn(s2.a, V); const t2 = putOn(s2.b, 'Serra Angel'); lands(s2.b, 2, 'Mountain'); cast(s2.b, 'Lightning Bolt', true); G.flushLeaves(s2.a, []);
  check('Vondam dying with power 2 (below 4): no destroy, their Serra Angel stays', has(s2.b, t2) && inGy(s2.a, V), names(s2.b));
  const s3 = duel(); const v3 = putOn(s3.a, V); v3.counters = 2; const big3 = putOn(s3.b, 'Wurmcoil Engine'); const qs = seated(s3.a, (d) => d.kind === 'target' && d.options ? d.options.find(o => o && o.card && o.card.name === 'Wurmcoil Engine') : undefined, () => { G.leavePerm(s3.a, v3, [], null); G.flushLeaves(s3.a, []); G.flushLeaves(s3.b, []); });
  check('a person is offered targets for the destroy (only their permanents: opponent side)', !has(s3.b, big3), names(s3.b) + ' asked ' + qs.map(x => x.d.kind + ':' + (x.d.what || '')).join());
});
T('Sword of Hearth and Home: on combat damage to a player it blinks a creature of MINE (never an opposing one) and puts a basic land onto the battlefield', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const e = putOn(s.a, 'Llanowar Elves'), m = putOn(s.a, 'Mulldrifter'), foe = putOn(s.b, 'Serra Angel'); foe.tapped = true; const sw = putOn(s.a, SW); sw.attachedTo = e.iid; s.a.library.unshift(inst(s.a, 'Forest')); const h = s.a.hand.length, bn = s.a.battlefield.filter(p => p.card.name === 'Forest').length;
  s.a.forceAttackers = [e.iid]; G.combat(s.a);
  check("Mulldrifter (mine) was blinked: its enter trigger drew two cards", s.a.hand.length === h + 2, s.a.hand.length - h);
  check('their Serra Angel was NOT exiled (a creature "you own")', has(s.b, foe) && !inEx(s.b, 'Serra Angel'), names(s.b));
  check('a basic land (Forest) came onto the battlefield, the equipped creature was not the one blinked', s.a.battlefield.filter(p => p.card.name === 'Forest').length === bn + 1 && has(s.a, e), names(s.a));
});
T('Powerbalance: when an opponent casts a spell, the top card of my library is revealed; the same mana value = cast free; a land or a different value does nothing', () => {
  const s = duel(); putOn(s.a, 'Powerbalance'); s.a.library.unshift(inst(s.a, 'Lightning Bolt')); const lb = s.b.life; cast(s.b, 'Sol Ring', true);
  check('their Sol Ring (mana value 1) vs my Lightning Bolt (1): I cast Bolt free, it hit them for 3', inGy(s.a, 'Lightning Bolt') && s.b.life === lb - 3, 'life ' + (s.b.life - lb));
  const s2 = duel(); putOn(s2.a, 'Powerbalance'); s2.a.library.unshift(inst(s2.a, 'Lightning Bolt')); const lb2 = s2.b.life; cast(s2.b, 'Serra Angel', true);
  check('a different mana value (Serra Angel 4): the Bolt stays on top of my library', s2.a.library[0].card.name === 'Lightning Bolt' && s2.b.life === lb2, s2.a.library[0].card.name);
  const s3 = duel(); putOn(s3.a, 'Powerbalance'); s3.a.library.unshift(inst(s3.a, 'Forest')); cast(s3.b, 'Memnite', true); check('a land on top (mana value 0) vs Memnite (0): a land cannot be cast, it stays', s3.a.library[0].card.name === 'Forest' && !s3.a.battlefield.some(p => p.card.name === 'Forest'), s3.a.library[0].card.name);
  const s4 = duel(); putOn(s4.a, 'Powerbalance'); s4.a.library.unshift(inst(s4.a, 'Lightning Bolt')); const lb4 = s4.b.life; cast(s4.a, 'Sol Ring', true); check("my own spell does not trigger my Powerbalance (opponents' spells only)", s4.b.life === lb4 && !inGy(s4.a, 'Lightning Bolt'), 'life ' + (s4.b.life - lb4));
  const s5 = duel(); putOn(s5.a, 'Powerbalance'); s5.a.library.unshift(inst(s5.a, 'Lightning Bolt')); const lb5 = s5.b.life; const qs = seated(s5.a, (d) => d.kind === 'protect' ? (/reveal/.test(d.why) ? undefined : null) : undefined, () => { cast(s5.b, 'Sol Ring', true); });
  check('a seated person is asked (reveal / cast it free) and can decline the free cast', qs.some(x => x.d.kind === 'protect') && s5.b.life === lb5 && s5.a.library[0].card.name === 'Lightning Bolt', qs.map(x => x.d.kind + ':' + (x.d.why || '').slice(0, 30)).join('|') + ' life ' + (s5.b.life - lb5));
});
T('Winota: each non-Human creature of mine that attacks looks at six cards; a Human creature among them enters tapped and attacking, indestructible; the rest go to the bottom', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Winota, Joiner of Forces'); const m = putOn(s.a, 'Mulldrifter'); s.a.library = [inst(s.a, 'Mother of Runes'), inst(s.a, 'Thalia, Guardian of Thraben')].concat(s.a.library); const n0 = s.a.library.length; s.a.forceAttackers = [m.iid]; const lb = s.b.life; G.combat(s.a);
  const th = s.a.battlefield.find(p => p.card.name === 'Thalia, Guardian of Thraben');
  check('the best Human (Thalia) entered, attacking, and dealt combat damage with Mulldrifter', !!th && s.b.life === lb - 4, names(s.a) + ' life ' + (s.b.life - lb));
  check('Thalia is indestructible until end of turn', !!th && G.hasKw(s.a, th, 'indestructible'), String(th && th.eotKw && [...th.eotKw]));
  check('the other five cards went to the bottom (library down by exactly the one Human)', s.a.library.length === n0 - 1 && s.a.library.some(i => i.card.name === 'Mother of Runes'), s.a.library.length + ' vs ' + n0);
  const s2 = duel(); s2.a.activeTurn = true; s2.b.activeTurn = false; const w = putOn(s2.a, 'Winota, Joiner of Forces'), t2 = putOn(s2.a, 'Thalia, Guardian of Thraben'); s2.a.library = [inst(s2.a, 'Mother of Runes')].concat(s2.a.library); s2.a.forceAttackers = [t2.iid]; G.combat(s2.a); check('a HUMAN attacker (Thalia) does not trigger Winota', !s2.a.battlefield.some(p => p.card.name === 'Mother of Runes'), names(s2.a));
  const s3 = duel(); s3.a.activeTurn = true; s3.b.activeTurn = false; putOn(s3.a, 'Winota, Joiner of Forces'); const mm = putOn(s3.a, 'Mulldrifter'); s3.a.library = [inst(s3.a, 'Mother of Runes'), inst(s3.a, 'Thalia, Guardian of Thraben')].concat(s3.a.library); s3.a.forceAttackers = [mm.iid];
  const qs = seated(s3.a, (d) => d.kind === 'search' ? d.options.find(o => o.card.name === 'Mother of Runes') : undefined, () => { G.combat(s3.a); }); check('a person chooses WHICH Human (Mother of Runes instead of the default Thalia)', s3.a.battlefield.some(p => p.card.name === 'Mother of Runes') && !s3.a.battlefield.some(p => p.card.name === 'Thalia, Guardian of Thraben'), names(s3.a) + ' asked ' + qs.map(x => x.d.kind));
});
T('Deeproot Pilgrimage: a nontoken Merfolk of mine becoming tapped makes a 1/1 hexproof Merfolk; several tapped together make ONE; the token itself does not', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Deeproot Pilgrimage'); const m1 = putOn(s.a, 'Merfolk Sovereign'), m2 = putOn(s.a, 'Lord of Atlantis'); s.a.forceAttackers = [m1.iid, m2.iid]; G.combat(s.a);
  const toks = s.a.battlefield.filter(p => p.token && p.card.name === 'Merfolk');
  check('two Merfolk attacking (tapped together) make exactly one 1/1 blue hexproof Merfolk token', toks.length === 1 && G.hasKw(s.a, toks[0], 'hexproof') && (toks[0].card.colors || []).includes('U'), names(s.a));
  const s2 = duel(); putOn(s2.a, 'Deeproot Pilgrimage'); const m = putOn(s2.a, 'Merfolk Sovereign'); const i = G.abilityMenu(s2.a, m).findIndex(x => /can't be blocked/i.test(x.label)); G.useAbility(s2.a, m, i);
  check('tapping a Merfolk for an ability ({T}: Merfolk Sovereign) also makes one token', s2.a.battlefield.filter(p => p.token).length === 1, names(s2.a));
  const s3 = duel(); putOn(s3.a, 'Deeproot Pilgrimage'); const tk = putOn(s3.a, 'Merfolk Sovereign'); tk.token = true; tk.tapped = false; const i3 = G.abilityMenu(s3.a, tk).findIndex(x => /can't be blocked/i.test(x.label)); G.useAbility(s3.a, tk, i3);
  check('a TOKEN Merfolk becoming tapped makes nothing ("nontoken")', s3.a.battlefield.filter(p => p.token).length === 1 /* only the one we flagged */, names(s3.a));
});
T('Banishing Knack: the creature gains "{T}: return target nonland permanent" until end of turn (summoning sickness applies; the target is announced when cast; gone at end of turn)', () => {
  const s = duel(); const e = putOn(s.a, 'Serra Angel'), sick = putOn(s.a, 'Memnite'); sick.sick = true; const foe = putOn(s.b, 'Wurmcoil Engine'); check('before the spell, no ability on the Angel', G.abilityMenu(s.a, e).length === 0);
  cast(s.a, 'Banishing Knack', true); const m = G.abilityMenu(s.a, e), i = m.findIndex(x => /Return target nonland permanent/i.test(x.label)); check('the Angel (chosen by the autopilot: can tap now) has the ability', i >= 0 && m[i].ok, m.map(x => x.label)); 
  if (i >= 0) { G.useAbility(s.a, e, i); check('using it taps the Angel and returns their Wurmcoil Engine to their hand', e.tapped && !has(s.b, foe) && inHand(s.b, 'Wurmcoil Engine'), names(s.b) + ' hand ' + s.b.hand.map(x => x.card.name)); const m2 = G.abilityMenu(s.a, e); check('tapped: it cannot be used a second time', !m2.some(x => x.ok && /Return target nonland/i.test(x.label))); }
  const s2 = duel(); const sk = putOn(s2.a, 'Memnite'); sk.sick = true; const e2 = putOn(s2.a, 'Serra Angel'); const qs = seated(s2.a, (d) => d.kind === 'target' && d.what === 'knack' ? d.options.find(o => o === sk) : undefined, () => { cast(s2.a, 'Banishing Knack', true); });
  check('a person chooses the creature (a summoning-sick one): the ability is on it but unusable (summoning sickness)', qs.some(x => x.d.what === 'knack') && !G.abilityMenu(s2.a, sk).some(x => x.ok && /Return target nonland/i.test(x.label)), qs.map(x => x.d.what) + ' ' + G.abilityMenu(s2.a, sk).map(x => x.label + x.ok));
  const s3 = duel(); const e3 = putOn(s3.a, 'Serra Angel'); cast(s3.a, 'Banishing Knack', true); G.endTurn(s3.a); G.beginTurn(s3.a); check('the granted ability ends with the turn', !G.abilityMenu(s3.a, e3).some(x => /Return target nonland/i.test(x.label)), G.abilityMenu(s3.a, e3).map(x => x.label));
  const s4 = duel(); const hx = putOn(s4.a, 'Shalai, Voice of Plenty'); const tw = putOn(s4.b, 'Serra Angel'); const mine = putOn(s4.a, 'Memnite'); const offered = X.offered(s4.a, 'Banishing Knack'); check('a person is offered my creatures (my own hexproof does not stop it)', Array.isArray(offered) && offered.includes('Memnite') && offered.includes('Shalai, Voice of Plenty'), String(offered));
});
T('Birgi, God of Storytelling: boast abilities (only after attacking, once a turn) can be used twice each turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const f = putOn(s.a, 'Fearless Liberator'); lands(s.a, 6, 'Mountain'); check('boast is not available before the creature attacks', !G.abilityMenu(s.a, f).some(x => x.ok));
  s.a.forceAttackers = [f.iid]; G.combat(s.a); G.useAbility(s.a, f, 0); check('without Birgi: after one boast it cannot boast again this turn', !G.abilityMenu(s.a, f).some(x => x.ok), G.abilityMenu(s.a, f).map(x => x.ok + ':' + x.why));
  const s2 = duel(); s2.a.activeTurn = true; s2.b.activeTurn = false; putOn(s2.a, BI); const f2 = putOn(s2.a, 'Fearless Liberator'); lands(s2.a, 6, 'Mountain'); s2.a.forceAttackers = [f2.iid]; G.combat(s2.a); const dw = () => s2.a.battlefield.filter(p => p.token && /Dwarf/.test(p.card.name)).length;
  G.useAbility(s2.a, f2, 0); check('with Birgi: the first boast works and the second is still offered', dw() === 1 && G.abilityMenu(s2.a, f2).some(x => x.ok), String(dw())); G.useAbility(s2.a, f2, 0); check('the second boast works; a third is refused', dw() === 2 && !G.abilityMenu(s2.a, f2).some(x => x.ok), String(dw()));
});
X.done();
