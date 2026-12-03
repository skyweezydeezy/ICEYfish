// R6-02: stack interaction part 3: Siren Stormtamer, Spellskite, Misdirection, Bolt Bend, Deflecting Swat (Ricochet Trap shares the effect) answer a SPELL or an ABILITY on the stack,
// aimed at a creature or at a player's face; Hope-Ender Coatl and Spellstutter Sprite (cast / enters counters) in every mode.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote.
// Run: node tests/run.js r6-02
const X = require('./ct51-lib.js')(['Siren Stormtamer', 'Spellskite', 'Bolt Bend', 'Deflecting Swat', 'Misdirection', 'Ricochet Trap', 'Hope-Ender Coatl', 'Spellstutter Sprite', 'Valakut Invoker',
  'Murder', 'Lightning Bolt', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite', 'Island', 'Mountain', 'Swamp', 'Mind Stone']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const names = X.names, on = (g, n) => g.battlefield.some(p => p.card.name === n), same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const act = (g, p) => { const i = G.abilityMenu(g, p).findIndex(m => m.ok); if (i < 0) throw new Error('no usable ability'); const ev = G.useAbility(g, p, i); G.flushLeaves(g, ev || []); return ev; };
const VI = 'Valakut Invoker', txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
// scene: a (active) controls Valakut Invoker + 8 lands + Swamps; b (6 life by default) holds `hand`, controls `bf` and `n` lands of kind `land`
const scene = o => { o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, o.aLands || 8, 'Mountain'); lands(s.a, 3, 'Swamp'); lands(s.b, o.lands || 0, o.land || 'Island'); s.b.life = o.life || 6;
  s.vi = putOn(s.a, VI); s.el = putOn(s.a, 'Llanowar Elves'); if (o.angel) s.sa = putOn(s.a, 'Serra Angel');
  for (const n of o.bf || []) s['p_' + n] = putOn(s.b, n); for (const n of o.hand || []) s.b.hand.push(inst(s.b, n)); return s; };
const bolt = s => X.cast(s.a, 'Lightning Bolt').ev, murder = s => X.cast(s.a, 'Murder').ev, abil = s => act(s.a, s.vi);
const seat = (h, pickName, play) => { const qs = X.seated(h, (d, q) => { if (d.kind === 'counter') return (d.options || []).find(o => o && ((o.card && o.card.name === pickName) || (o.c && o.c.card && o.c.card.name === pickName))); }, play); return qs; };
const asks = (h, play) => X.seated(h, null, play).filter(q => q.d.kind === 'counter');
const offers = (q, n) => !!q && (q.d.options || []).some(o => o && ((o.card && o.card.name === n) || (o.c && o.c.card && o.c.card.name === n)));
const pods = (o, who) => { const gs = pod(); lands(gs[0], 8, 'Mountain'); lands(gs[0], 3, 'Swamp'); const vi = putOn(gs[0], VI); putOn(gs[0], 'Llanowar Elves'); for (const g of gs.slice(1)) g.life = 20; return { gs, vi }; };

// ---------------------------------------------------------------- Siren Stormtamer
T('Stormtamer Duel auto: Valakut Invoker\'s ability at my face is countered ({U}, sacrifice); a spell at my face and at my creature too', () => {
  const s = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }), e = abil(s);
  check('the ability (lethal at my face) is countered: no damage, Stormtamer in the graveyard, the Invoker stays', s.b.life === 3 && s.b.graveyard.some(i => i.card.name === 'Siren Stormtamer') && on(s.a, VI) && /ability of Valakut Invoker is countered/.test(txt(e)), txt(e));
  const b = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }), eb = bolt(b);
  check('Lightning Bolt at my face is countered: it goes to their graveyard, my life is unchanged', b.b.life === 3 && b.a.graveyard.some(i => i.card.name === 'Lightning Bolt') && /Lightning Bolt is countered/.test(txt(eb)), txt(eb));
  const ac = scene({ lands: 2, bf: ['Siren Stormtamer'] }), eac = abil(ac);
  check('an ability aimed at the Stormtamer itself (a creature of mine): countered', /ability of Valakut Invoker is countered|the ability is countered/.test(txt(eac)) && !on(ac.b, 'Siren Stormtamer') && ac.b.life === 6, txt(eac));
  const m = scene({ lands: 2, bf: ['Siren Stormtamer', 'Wurmcoil Engine'], angel: true }); murder(m);
  check('Murder at my Wurmcoil Engine is countered', on(m.b, 'Wurmcoil Engine') && !on(m.b, 'Siren Stormtamer'), names(m.b));
  const n = scene({ lands: 0, bf: ['Siren Stormtamer'], life: 3 }), en = bolt(n);
  check('control: no {U} available: it cannot be used (nothing is countered)', !/countered/.test(txt(en)) && n.a.graveyard.some(i => i.card.name === 'Lightning Bolt'), txt(en));
});
T('Stormtamer Duel seated: offered in the answer list for an ability and a spell, the default plays the autopilot\'s game, passing lets it hit', () => {
  const s = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }), h = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }); abil(s);
  const qs = asks(h.b, () => abil(h));
  check('the answer list offers Stormtamer\'s ability (and it is the default)', offers(qs[0], 'Siren Stormtamer') && !!qs[0].d.def, qs.length);
  check('the defaults play the autopilot\'s game (D.dump)', same(s, h), names(h.b));
  const p = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }); X.seated(p.b, (d) => d.kind === 'counter' ? null : undefined, () => abil(p));
  check('a person who passes: the ability hits (lethal at 3 life), Stormtamer stays', p.b.life <= 0 && on(p.b, 'Siren Stormtamer'), p.b.life);
  const sp = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }), hp = scene({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }); bolt(sp); const q2 = asks(hp.b, () => bolt(hp));
  check('a spell at my face: the same offer, the same game', offers(q2[0], 'Siren Stormtamer') && same(sp, hp), q2.length);
  const g = scene({ lands: 2, bf: ['Siren Stormtamer'] }); const stm = G.abilityMenu(g.b, g['p_Siren Stormtamer']);
  check('outside the stack the ability is greyed out with a reason', stm.some(m => /Counter target spell or ability/.test(m.label) && !m.ok && /only while a spell or ability is on the stack/.test(m.why || '')), JSON.stringify(stm.map(m => [m.label, m.ok, m.why])));
});
T('Stormtamer Pod: any opponent\'s Stormtamer answers an ability or a spell aimed at its controller (seat 2 and seat 3, not only the next seat)', () => {
  for (const seatN of [1, 2, 3]) {
    const mk = () => { const { gs, vi } = pods(); putOn(gs[seatN], 'Siren Stormtamer'); lands(gs[seatN], 2, 'Island'); gs[seatN].life = 3; return { gs, vi }; };
    const p = mk(), e = act(p.gs[0], p.vi);
    check('seat ' + seatN + ': the ability at its face is countered', p.gs[seatN].life === 3 && /ability of Valakut Invoker is countered/.test(txt(e)), p.gs.map(g => g.life) + ' ' + txt(e));
    const q = mk(), t = X.cast(q.gs[0], 'Lightning Bolt');
    check('seat ' + seatN + ': Lightning Bolt at its face is countered', q.gs[seatN].life === 3 && /Lightning Bolt is countered/.test(txt(t.ev)) && X.inGy(q.gs[0], 'Lightning Bolt'), q.gs.map(g => g.life) + ' ' + txt(t.ev));
  }
  const mk = () => { const { gs, vi } = pods(); putOn(gs[2], 'Siren Stormtamer'); lands(gs[2], 2, 'Island'); gs[2].life = 3; return { gs, vi }; };
  const r = mk(), r2 = mk(); act(r.gs[0], r.vi); X.seated(r2.gs[1], null, () => act(r2.gs[0], r2.vi));
  check('a seated person (seat 1) in the pod taking the defaults: the same game', D.dump(r.gs) === D.dump(r2.gs), r2.gs.map(g => g.life));
  const u = mk(), qs = X.seated(u.gs[2], (d) => d.kind === 'counter' ? null : undefined, () => act(u.gs[0], u.vi));
  check('seat 2 seated and passing: the ability hits it', u.gs[2].life <= 0 || u.gs[2].dead, u.gs.map(g => g.life) + ' q ' + qs.length);
});

// ---------------------------------------------------------------- Spellskite
T('Spellskite Duel auto: a spell or an ability aimed at my face or my creature now targets Spellskite (0/4 survives 3 damage; Murder kills it)', () => {
  const b = scene({ lands: 2, bf: ['Spellskite'] }), eb = bolt(b);
  check('Lightning Bolt at my face: now targets Spellskite, my life is unchanged, it survives with 3 damage', b.b.life === 6 && on(b.b, 'Spellskite') && b.p_Spellskite.dmg === 3 && /now targets Spellskite/.test(txt(eb)), b.b.life + ' ' + txt(eb));
  const a = scene({ lands: 2, bf: ['Spellskite'] }), ea = abil(a);
  check('Valakut Invoker at my face: the same (an ability)', a.b.life === 6 && on(a.b, 'Spellskite') && a.p_Spellskite.dmg === 3 && /ability of Valakut Invoker now targets Spellskite/.test(txt(ea)), a.b.life + ' ' + txt(ea));
  const m = scene({ lands: 0, bf: ['Spellskite', 'Wurmcoil Engine'], angel: true, life: 20 }), l0 = m.b.life; murder(m);
  check('Murder at my Wurmcoil Engine: Spellskite takes it (destroyed), paying 2 life (no blue mana)', on(m.b, 'Wurmcoil Engine') && !on(m.b, 'Spellskite') && m.b.life === l0 - 2, names(m.b) + ' ' + m.b.life);
  const u = scene({ lands: 1, bf: ['Spellskite'] }); bolt(u);
  check('with an Island it pays {U}, not life', u.b.life === 6 && u.b.battlefield.filter(q => q.asLand && q.tapped).length === 1, u.b.life);
  const c = scene({ lands: 2, bf: ['Spellskite'], life: 40 }); bolt(c);
  check('control: 3 damage at 40 life: it lands', c.b.life === 37, c.b.life);
});
T('Spellskite Duel seated: in the answer list; the defaults play the autopilot\'s game; passing lets it through', () => {
  const s = scene({ lands: 2, bf: ['Spellskite'] }), h = scene({ lands: 2, bf: ['Spellskite'] }); bolt(s); const qs = asks(h.b, () => bolt(h));
  check('Spellskite\'s ability is offered (and the default) for a spell at my face', offers(qs[0], 'Spellskite') && !!qs[0].d.def, qs.length);
  check('the same game', same(s, h), names(h.b) + h.b.life);
  const p = scene({ lands: 2, bf: ['Spellskite'] }); X.seated(p.b, d => d.kind === 'counter' ? null : undefined, () => bolt(p));
  check('passing: 3 damage to me', p.b.life === 3, p.b.life);
  const a = scene({ lands: 2, bf: ['Spellskite'] }), ha = scene({ lands: 2, bf: ['Spellskite'] }); abil(a); const qa = asks(ha.b, () => abil(ha));
  check('an ability: the same offer and the same game', offers(qa[0], 'Spellskite') && same(a, ha), qa.length);
});
T('Spellskite Pod: any opponent\'s Spellskite takes a spell or ability aimed at its controller, never one aimed at somebody else', () => {
  for (const seatN of [1, 2, 3]) {
    const mk = () => { const { gs, vi } = pods(); putOn(gs[seatN], 'Spellskite'); lands(gs[seatN], 2, 'Island'); gs[seatN].life = 3; return { gs, vi }; };
    const p = mk(), e = act(p.gs[0], p.vi);
    check('seat ' + seatN + ': the ability now targets Spellskite, its controller keeps 3 life', p.gs[seatN].life === 3 && /now targets Spellskite/.test(txt(e)), p.gs.map(g => g.life) + ' ' + txt(e));
    const q = mk(), t = X.cast(q.gs[0], 'Lightning Bolt');
    check('seat ' + seatN + ': Lightning Bolt now targets Spellskite', q.gs[seatN].life === 3 && /now targets Spellskite/.test(txt(t.ev)), q.gs.map(g => g.life) + ' ' + txt(t.ev));
  }
  const { gs, vi } = pods(); putOn(gs[3], 'Spellskite'); lands(gs[3], 2, 'Island'); gs[1].life = 3; const e = act(gs[0], vi);
  check('control: seat 3\'s Spellskite does not take what is aimed at seat 1', gs[1].life <= 0 && !/Spellskite/.test(txt(e)), gs.map(g => g.life) + ' ' + txt(e));
  const mk = () => { const { gs, vi } = pods(); putOn(gs[2], 'Spellskite'); lands(gs[2], 2, 'Island'); gs[2].life = 3; return { gs, vi }; };
  const r = mk(), r2 = mk(); act(r.gs[0], r.vi); X.seated(r2.gs[1], null, () => act(r2.gs[0], r2.vi));
  check('seated defaults: the same game', D.dump(r.gs) === D.dump(r2.gs), '');
});

// ---------------------------------------------------------------- Deflecting Swat, Bolt Bend, Misdirection, Ricochet Trap
const redirectCases = [['Deflecting Swat', 3, 'Mountain'], ['Bolt Bend', 4, 'Mountain'], ['Misdirection', 5, 'Island']];
for (const [card, n, land] of redirectCases) {
  T(card + ' Duel auto: Lightning Bolt at my face is redirected (the player is a target, it moves to a permanent); Murder at my creature too; cost paid once', () => {
    const b = scene({ lands: n, land, hand: [card] }), eb = bolt(b);
    check('the Bolt does not hit me, ' + card + ' is in my graveyard, it hit Valakut Invoker or Llanowar Elves (caster\'s side)', b.b.life === 6 && b.b.graveyard.some(i => i.card.name === card) && /now targets/.test(txt(eb)), txt(eb));
    check('a nonlethal control: Bolt at 40 life lands (not worth the card)', (() => { const c = scene({ lands: n, land, hand: [card], life: 40 }); bolt(c); return c.b.life === 37 && c.b.hand.some(i => i.card.name === card); })(), '');
    const m = scene({ lands: n, land, hand: [card], bf: ['Wurmcoil Engine'], angel: true }); murder(m);
    check('Murder at my Wurmcoil Engine: Serra Angel dies instead, Wurmcoil Engine lives', on(m.b, 'Wurmcoil Engine') && !on(m.a, 'Serra Angel'), names(m.b) + ' // ' + names(m.a));
    if (card !== 'Misdirection') { const a = scene({ lands: n, land, hand: [card] }), ea = abil(a);
      check('an ability (Valakut Invoker at my face) is redirected as well', a.b.life === 6 && /now targets/.test(txt(ea)), txt(ea)); }
    else { const a = scene({ lands: n, land, hand: [card] }); abil(a);
      check('an ability: Misdirection changes the target of a SPELL only: the 3 damage lands', a.b.life === 3 && a.b.hand.some(i => i.card.name === card), a.b.life); }
  });
  T(card + ' Duel seated: offered in the answer list, the new-target sheet lists players and permanents, defaults = autopilot, pass = it hits', () => {
    const s = scene({ lands: n, land, hand: [card] }), h = scene({ lands: n, land, hand: [card] }); bolt(s);
    let opts = null; const qs = X.seated(h.b, (d) => { if (d.kind === 'target' && d.what === 'redirect') opts = d.options; }, () => bolt(h)), cq = qs.find(q => q.d.kind === 'counter');
    check('the answer list offers ' + card + ' (the default)', offers(cq, card) && !!cq.d.def, cq ? 'asked' : 'no');
    check('the new-target question offers a permanent', !!opts && opts.some(o => o.card), opts ? opts.length : 'not asked');
    check('the defaults play the autopilot\'s game', same(s, h), names(h.a));
    const p = scene({ lands: n, land, hand: [card] }); X.seated(p.b, d => d.kind === 'counter' ? null : undefined, () => bolt(p));
    check('passing: the Bolt hits me', p.b.life === 3 && p.b.hand.some(i => i.card.name === card), p.b.life);
    const o = scene({ lands: n, land, hand: [card] }), la = o.a.life; X.seated(o.b, (d) => { if (d.kind === 'counter') return (d.options || []).find(x => x.c && x.c.card.name === card); if (d.kind === 'target' && d.what === 'redirect') return d.options.find(x => x.facePlayer === o.a) || undefined; }, () => bolt(o));
    check('a person may aim it at the caster\'s own face', o.a.life === la - 3 || !o.a.life, o.a.life - la);
  });
  T(card + ' Pod: a Bolt at the seat that holds ' + card + ' (seat 1, 2 or 3) is redirected; seated defaults match', () => {
    const mk = seatN => { const { gs } = pods(); putOn(gs[0], 'Wurmcoil Engine'); lands(gs[seatN], n, land); gs[seatN].hand.push(inst(gs[seatN], card)); gs[seatN].life = 3; return gs; };
    for (const seatN of [1, 2, 3]) { const gs = mk(seatN), t = X.cast(gs[0], 'Lightning Bolt');
      check('seat ' + seatN + ': its life is unchanged, ' + card + ' was cast', gs[seatN].life === 3 && gs[seatN].graveyard.some(i => i.card.name === card) && /now targets/.test(txt(t.ev)), gs.map(g => g.life) + ' ' + txt(t.ev)); }
    const a = mk(1), b = mk(1); X.cast(a[0], 'Lightning Bolt'); X.seated(b[1], null, () => X.cast(b[0], 'Lightning Bolt'));
    check('seated defaults match', D.dump(a) === D.dump(b), '');
  });
}
T('Bolt Bend costs {3} less with a creature of power 4 or more, and no longer costs the Redirect Lightning extra', () => {
  const s = scene({ lands: 4, land: 'Mountain', hand: ['Bolt Bend'] }); bolt(s);
  check('four lands paid exactly (no extra {2} or 5 life)', s.b.life === 6 && s.b.battlefield.filter(q => q.asLand && q.tapped).length === 4, s.b.battlefield.filter(q => q.tapped).length + ' ' + s.b.life);
  const c = scene({ lands: 1, land: 'Mountain', hand: ['Bolt Bend'], bf: ['Wurmcoil Engine'] }); bolt(c);
  check('with Wurmcoil Engine (power 6): {R} alone', c.b.life === 6 && c.b.graveyard.some(i => i.card.name === 'Bolt Bend'), c.b.life);
});
T('Ricochet Trap and Redirect Lightning still redirect (regression of the shared effect)', () => {
  const s = scene({ lands: 4, land: 'Mountain', hand: ['Ricochet Trap'], bf: ['Wurmcoil Engine'], angel: true }); murder(s);
  check('Ricochet Trap moves Murder', on(s.b, 'Wurmcoil Engine') && !on(s.a, 'Serra Angel'), names(s.b));
});

// ---------------------------------------------------------------- Hope-Ender Coatl, Spellstutter Sprite
T('Hope-Ender Coatl Duel auto: cast in response, it counters a spell unless they pay {1}; tapped out they lose it', () => {
  const s = scene({ lands: 3, hand: ['Hope-Ender Coatl'], aLands: 8 }), e = X.cast(s.a, 'Wurmcoil Engine').ev;
  check('Wurmcoil Engine\'s controller had spare mana: pays {1}, both resolve', /unless its controller pays/.test(txt(e)) && on(s.a, 'Wurmcoil Engine') && on(s.b, 'Hope-Ender Coatl'), txt(e));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 6, 'Mountain'); lands(t.b, 3, 'Island'); t.b.hand.push(inst(t.b, 'Hope-Ender Coatl')); const et = X.cast(t.a, 'Wurmcoil Engine').ev;
  check('tapped out: Wurmcoil Engine is countered, the Coatl stays', !on(t.a, 'Wurmcoil Engine') && X.inGy(t.a, 'Wurmcoil Engine') && on(t.b, 'Hope-Ender Coatl'), txt(et));
});
T('Hope-Ender Coatl Duel seated: in the answer list; cast with nothing on the stack it only enters; pod: any opponent\'s', () => {
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 6, 'Mountain'); lands(t.b, 3, 'Island'); t.b.hand.push(inst(t.b, 'Hope-Ender Coatl'));
  const qs = seat(t.b, 'Hope-Ender Coatl', () => X.cast(t.a, 'Wurmcoil Engine'));
  check('the person casts it from the answer list: Wurmcoil Engine is countered', X.inGy(t.a, 'Wurmcoil Engine') && on(t.b, 'Hope-Ender Coatl'), qs.length);
  const u = duel(); u.b.activeTurn = true; u.a.activeTurn = false; lands(u.b, 3, 'Island'); const h = X.inst(u.b, 'Hope-Ender Coatl'); u.b.hand.push(h); let ok = true; try { G.castCard(u.b, h); } catch (e) { ok = false; }
  check('Practice: cast with nothing to counter: no error, it enters', ok && on(u.b, 'Hope-Ender Coatl'), '');
  const gs = pod(); lands(gs[0], 6, 'Mountain'); lands(gs[2], 3, 'Island'); gs[2].hand.push(inst(gs[2], 'Hope-Ender Coatl'));
  const q = X.seated(gs[2], (d) => d.kind === 'counter' ? (d.options || []).find(o => o.c && o.c.card.name === 'Hope-Ender Coatl') : undefined, () => X.cast(gs[0], 'Wurmcoil Engine'));
  check('Pod: a seated person at seat 2 counters seat 0\'s spell', X.inGy(gs[0], 'Wurmcoil Engine') || !on(gs[0], 'Wurmcoil Engine'), q.length);
});
T('Spellstutter Sprite: the answer list offers it only for a spell with mana value X or less (X = Faeries, itself included)', () => {
  const mk = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 4, 'Mountain'); lands(t.a, 1, 'Forest'); lands(t.b, 2, 'Island'); t.b.hand.push(inst(t.b, 'Spellstutter Sprite')); return t; };
  const u = mk(), qs = X.seated(u.b, d => d.kind === 'counter' ? (d.options || []).find(o => o.c && o.c.card.name === 'Spellstutter Sprite') : undefined, () => X.cast(u.a, 'Llanowar Elves'));
  check('Llanowar Elves (mana value 1): the Sprite is offered, picked, the Elves are countered', X.inGy(u.a, 'Llanowar Elves') && on(u.b, 'Spellstutter Sprite'), qs.length);
  const v = mk(), vq = asks(v.b, () => X.cast(v.a, 'Mind Stone'));
  check('Mind Stone (mana value 2): the Sprite is not an answer (X = 1)', !vq.some(q => offers(q, 'Spellstutter Sprite')) && on(v.a, 'Mind Stone'), vq.length);
  const w = mk(); putOn(w.b, 'Spellstutter Sprite'); const wq = X.seated(w.b, d => d.kind === 'counter' ? (d.options || []).find(o => o.c && o.c.card.name === 'Spellstutter Sprite') : undefined, () => X.cast(w.a, 'Mind Stone'));
  check('with a second Faerie on the table, X = 2: Mind Stone is countered', X.inGy(w.a, 'Mind Stone'), wq.length);
  const a = mk(); X.cast(a.a, 'Llanowar Elves');
  check('Duel auto: the autopilot does not waste it on a mana dork', on(a.a, 'Llanowar Elves') && X.inHand(a.b, 'Spellstutter Sprite'), '');
});

// ---------------------------------------------------------------- Practice / Goldfish: no opponent, nothing to answer
T('Practice / Goldfish: no opponent, no error (Stormtamer, Spellskite, the redirect cards, Hope-Ender, the Sprite)', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 6, 'Island'); lands(g, 3, 'Mountain'); let ok = true;
  try { for (const n of ['Siren Stormtamer', 'Spellskite', 'Bolt Bend', 'Deflecting Swat', 'Misdirection', 'Hope-Ender Coatl', 'Spellstutter Sprite']) { const i = X.inst(g, n); g.hand.push(i); G.castCard(g, i); } for (const p of g.battlefield) if (!p.asLand) G.abilityMenu(g, p); } catch (e) { ok = false; console.log(String(e && e.stack).slice(0, 300)); }
  check('every card cast and listed with no opponent: no error', ok, '');
  let sim = null; try { const cards = ['Siren Stormtamer', 'Spellskite', 'Bolt Bend', 'Deflecting Swat', 'Misdirection', 'Hope-Ender Coatl', 'Spellstutter Sprite'].map(n => X.by(n)); sim = !!X.deck; } catch (e) { sim = false; }
  check('goldfish: the cards build into a deck', sim, '');
});

// ---------------------------------------------------------------- Goldfish / Duel auto / Pod: seeded games with these cards play to the end
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend): the question reaches the right device; both devices end the same
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const runAb = gs => { act(gs[0], gs[0].battlefield.find(p => p.card.name === VI)); }, runBolt = gs => { X.cast(gs[0], 'Lightning Bolt'); }, runMurder = gs => { X.cast(gs[0], 'Murder'); };
  const mk = o => () => { const s = scene(o); return { gs: [s.a, s.b] }; };
  const cases = [
    ['Stormtamer (ability at my face)', mk({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }), runAb, g => g[1].life === 3 && g[1].graveyard.some(i => i.card.name === 'Siren Stormtamer')],
    ['Stormtamer (spell at my face)', mk({ lands: 2, bf: ['Siren Stormtamer'], life: 3 }), runBolt, g => g[1].life === 3 && g[0].graveyard.some(i => i.card.name === 'Lightning Bolt')],
    ['Spellskite (ability)', mk({ lands: 2, bf: ['Spellskite'] }), runAb, g => g[1].life === 6 && g[1].battlefield.some(p => p.card.name === 'Spellskite')],
    ['Spellskite (spell)', mk({ lands: 2, bf: ['Spellskite'] }), runBolt, g => g[1].life === 6],
    ['Deflecting Swat (ability)', mk({ lands: 3, land: 'Mountain', hand: ['Deflecting Swat'] }), runAb, g => g[1].life === 6 && g[1].graveyard.some(i => i.card.name === 'Deflecting Swat')],
    ['Bolt Bend (spell)', mk({ lands: 4, land: 'Mountain', hand: ['Bolt Bend'] }), runBolt, g => g[1].life === 6 && g[1].graveyard.some(i => i.card.name === 'Bolt Bend')],
    ['Misdirection (spell)', mk({ lands: 5, hand: ['Misdirection'] }), runBolt, g => g[1].life === 6 && g[1].graveyard.some(i => i.card.name === 'Misdirection')],
    ['Misdirection (Murder at my creature)', mk({ lands: 5, hand: ['Misdirection'], bf: ['Wurmcoil Engine'], angel: true }), runMurder, g => g[1].battlefield.some(p => p.card.name === 'Wurmcoil Engine') && !g[0].battlefield.some(p => p.card.name === 'Serra Angel')],
    ['Hope-Ender Coatl', () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 6, 'Mountain'); lands(t.b, 3, 'Island'); t.b.hand.push(inst(t.b, 'Hope-Ender Coatl')); return { gs: [t.a, t.b] }; }, gs => { X.cast(gs[0], 'Wurmcoil Engine'); }, g => g[1].battlefield.some(p => p.card.name === 'Hope-Ender Coatl') && g[0].graveyard.some(i => i.card.name === 'Wurmcoil Engine'),
      q => q.kind === 'counter' ? ((q.options || []).findIndex ? (q.options.find(o => o.c && o.c.card.name === 'Hope-Ender Coatl') ? q.options.find(o => o.c && o.c.card.name === 'Hope-Ender Coatl').k : 'auto') : 'auto') : 'auto'],
  ];
  for (const [n, build, run, ok, ans] of cases) {
    try {
      const r = await remote(build, run, ans || (() => 'auto')), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices', ok(g) && ok(r.devs[1].gs), g.map(g1 => g1.life + ' ' + names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
