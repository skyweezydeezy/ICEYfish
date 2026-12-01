// Review of PR #303 (v299 bundle, CT51 batch 1): eight Codex findings, each reproduced here first.
const X = require('./ct51-lib.js')(['Electrickery', 'Tectonic Edge', 'Command Tower', 'Deafening Silence', 'Vexing Bauble', 'Hexing Squelcher', 'Smallpox', 'Mother of Runes', 'Monk Gyatso', 'Murder', 'Arcane Denial', 'Snapback', 'Thalia, Guardian of Thraben', 'Giver of Runes', 'Force of Vigor', 'Pyrokinesis']);
const { G, D, check, by, bare, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, names, small, angel } = X;
const dmg = p => (p.dmg || 0);

T('1. Electrickery overloaded: 1 damage to each of their creatures, only lethal ones die', () => {
  const s = duel(); const es = [small(s.b), small(s.b), small(s.b)], a4 = angel(s.b); const mine = putOn(s.a, 'Serra Angel');
  const i = inst(s.a, 'Electrickery'); s.a.hand.push(i); i.overloaded = true;
  s.a.lastCast = i; G.applyEffects(s.a, i.card.a.overload.fx, null, [], null); try { G.sba(s.a, []); } catch (e) { } G.flushLeaves(s.a, []);
  check('the three Elves die', es.every(e => !has(s.b, e)), names(s.b));
  check('the Serra Angel lives with 1 damage marked', has(s.b, a4) && dmg(a4) === 1, names(s.b) + ' dmg=' + dmg(a4));
  check('my own Serra Angel is untouched', has(s.a, mine) && dmg(mine) === 0);
});
T('2. Tectonic Edge as the only land: the ability is not offered and nothing is sacrificed', () => {
  const s = duel(); const te = putOn(s.a, 'Tectonic Edge'); lands(s.b, 3, 'Swamp'); const tw = putOn(s.b, 'Command Tower');
  const m = G.abilityMenu(s.a, te), i = m.findIndex(x => /destroy/i.test(x.label));
  check('the menu entry is blocked (not enough mana without the Edge itself)', i < 0 || m[i].ok === false, i >= 0 ? String(m[i].ok) + ':' + m[i].why : 'no entry');
  if (i >= 0) { try { G.useAbility(s.a, te, i); } catch (e) { } }
  check('forced anyway: Tectonic Edge is not sacrificed and Command Tower lives', has(s.a, te) && has(s.b, tw), names(s.a) + ' / ' + names(s.b));
  const s2 = duel(); const te2 = putOn(s2.a, 'Tectonic Edge'); lands(s2.a, 1, 'Swamp'); lands(s2.b, 3, 'Swamp'); const tw2 = putOn(s2.b, 'Command Tower');
  const m2 = G.abilityMenu(s2.a, te2), i2 = m2.findIndex(x => /destroy/i.test(x.label)); if (i2 >= 0) G.useAbility(s2.a, te2, i2);
  check('control: with another land to pay {1} it works', !has(s2.b, tw2) && !has(s2.a, te2), names(s2.a) + ' / ' + names(s2.b));
});
T('3. Vexing Bauble: the countered spell still counts as cast (Deafening Silence)', () => {
  const s = duel(); putOn(s.a, 'Vexing Bauble'); putOn(s.a, 'Deafening Silence'); cast(s.a, 'Sol Ring', true);
  check('Sol Ring is countered (graveyard)', inGy(s.a, 'Sol Ring') && !s.a.battlefield.some(p => p.card.name === 'Sol Ring'), names(s.a));
  check('it was still cast: the noncreature count is set', (s.a.nonCrN || 0) >= 1, String(s.a.nonCrN));
  const x = X.inst(s.a, 'Lightning Bolt'); s.a.hand.push(x); lands(s.a, 1, 'Mountain'); const ev = G.castCard(s.a, x) || []; G.flushLeaves(s.a, ev);
  check('so Deafening Silence stops a second noncreature spell this turn', s.a.hand.includes(x), names(s.a));
});
T('4. Vexing Bauble: an uncounterable spell (Hexing Squelcher) still resolves', () => {
  const s = duel(); putOn(s.a, 'Vexing Bauble'); putOn(s.a, 'Hexing Squelcher'); cast(s.a, 'Memnite', true);
  check('Memnite enters the battlefield', s.a.battlefield.some(p => p.card.name === 'Memnite'), names(s.a) + ' gy:' + s.a.graveyard.map(i => i.card.name));
  const s2 = duel(); putOn(s2.a, 'Vexing Bauble'); cast(s2.a, 'Memnite', true);
  check('control: without Squelcher Memnite is countered', !s2.a.battlefield.some(p => p.card.name === 'Memnite') && inGy(s2.a, 'Memnite'));
});
T('5. Smallpox with both players at 1 life: both lose together (a draw), nobody is declared the winner', () => {
  const s = duel(); s.a.life = 1; s.b.life = 1; cast(s.a, 'Smallpox', true);
  const m = s.a.match; check('both lost', s.a.dead === true && s.b.dead === true, 'dead ' + s.a.dead + '/' + s.b.dead + ' winner=' + m.winner);
  check('no winner is recorded', m.winner == null, String(m.winner));
  const s2 = duel(); s2.a.life = 5; s2.b.life = 1; cast(s2.a, 'Smallpox', true);
  check('control: only the opponent at 1 life loses, the caster wins', s2.a.match.winner === 0 && !s2.a.dead, String(s2.a.match.winner));
});
T('6. Mother of Runes: aiming at a creature is a becomes-the-target event (Monk Gyatso)', () => {
  let evs = []; const s = duel(); const mom = putOn(s.a, 'Mother of Runes'); const el = putOn(s.a, 'Llanowar Elves'); putOn(s.a, 'Monk Gyatso');
  const i = G.abilityMenu(s.a, mom).findIndex(x => /protection/i.test(x.label)); if (i < 0) throw new Error('no ability: ' + G.abilityMenu(s.a, mom).map(x => x.label));
  const qs6 = seated(s.a, d => d.kind === 'target' ? el : undefined, () => { var e1 = G.useAbility(s.a, mom, i) || []; try { G.settle && G.settle(s.a, e1); } catch (e) { } evs = e1; });
  check('Gyatso triggered: the person was offered the airbend choice for the targeted Elves', qs6.some(x => x.d.kind === 'protect' && /airbend/i.test(String(x.d.options && x.d.options[0]))), qs6.map(x => x.d.kind + ':' + (x.d.options && x.d.options[0])).join(' | '));
  const s2 = duel(); const m2 = putOn(s2.a, 'Mother of Runes'); const e2 = putOn(s2.a, 'Llanowar Elves'); const i2 = G.abilityMenu(s2.a, m2).findIndex(x => /protection/i.test(x.label));
  seated(s2.a, d => d.kind === 'target' ? e2 : undefined, () => { const ev2 = G.useAbility(s2.a, m2, i2) || []; try { G.settle && G.settle(s2.a, ev2); } catch (e) { } });
  check('control: without Gyatso the Elves still gain protection', e2.protColors && e2.protColors.size === 1);
});
T('7. Arcane Denial: the caster\'s draw is mandatory, the countered spell\'s controller\'s is optional', () => {
  const run = (emptyB, emptyA) => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 1, 'Mountain'); lands(s.b, 2, 'Island'); lands(s.b, 1, 'Plains');
    const c = inst(s.b, 'Arcane Denial'); s.b.hand.push(c); const i = inst(s.a, 'Sol Ring'); s.a.hand.push(i); D.seat(s.b); const qs = [];
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return q.kind === 'counter' ? q.options.findIndex(x => /Arcane/.test(x.name)) : (q.kind === 'pay' || q.kind === 'may' || q.kind === 'protect' ? 'yes' : 'none'); });
    G.flushLeaves(s.a, ev || []); return s;
  };
  const s = run(); const ok = s.b.graveyard.some(x => x.card.name === 'Arcane Denial') && !s.a.battlefield.some(p => p.card.name === 'Sol Ring'); check('Denial countered Sol Ring', ok, s.b.graveyard.map(x => x.card.name).join());
  if (!ok) return;
  s.b.library = []; s.a.ask = null; const asked = []; s.b.ask = (gg, d) => { asked.push(d.kind + ':' + (d.title || '')); return 'no'; }; s.b.dead = false;
  try { G.beginTurn(s.a); } catch (e) { check('upkeep threw', false, String(e && e.stack).split('\n')[0]); }
  check('the caster was never asked: the draw from an empty library is mandatory, so the caster loses', !asked.some(x => /Arcane/.test(x)) && (s.b.dead === true || s.a.match.winner === 0), asked.join() + ' dead=' + s.b.dead + ' winner=' + s.a.match.winner);
  const t = run(); t.a.library = t.a.library.slice(0, 5); const n0 = t.a.hand.length; t.a.ask = (gg, d) => /Arcane/.test(d.title || '') ? 'no' : undefined; t.b.ask = null;
  try { G.beginTurn(t.a); } catch (e) { }
  check('the countered spell\'s controller may decline: no extra cards drawn for it', t.a.hand.length - n0 <= 1, 'hand ' + n0 + '->' + t.a.hand.length);
});
T('8. Pitch alternative (Snapback) still pays a casting tax (Thalia {1})', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; putOn(s.b, 'Thalia, Guardian of Thraben'); const a4 = angel(s.b); const blue = inst(s.a, 'Counterspell'); s.a.hand.push(blue); const sb = inst(s.a, 'Snapback'); s.a.hand.push(sb);
  const ev = G.castCard(s.a, sb) || []; G.flushLeaves(s.a, ev);
  check('with no mana for the {1}: Snapback is not cast, Counterspell stays in hand, the Angel stays', has(s.b, a4) && s.a.hand.includes(blue) && s.a.hand.includes(sb) && !inEx(s.a, 'Counterspell'), names(s.b) + ' ex:' + s.a.exile.map(i => i.card.name));
  const t = duel(); t.a.activeTurn = false; t.b.activeTurn = true; putOn(t.b, 'Thalia, Guardian of Thraben'); const a5 = angel(t.b); lands(t.a, 1, 'Island'); const bl = inst(t.a, 'Counterspell'); t.a.hand.push(bl); const sb2 = inst(t.a, 'Snapback'); t.a.hand.push(sb2);
  const e2 = G.castCard(t.a, sb2) || []; G.flushLeaves(t.a, e2);
  check('with one land: the {1} is paid, the Counterspell is exiled, the Angel is bounced', !has(t.b, a5) && inEx(t.a, 'Counterspell'), names(t.b) + ' ex:' + t.a.exile.map(i => i.card.name));
});
X.done();
