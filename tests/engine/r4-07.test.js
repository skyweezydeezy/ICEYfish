// R4-07: the redirect / change-target subsystem, built on the pending spell (g.pendingSpell: ps.lock, redirectCands) that Redirect Lightning and Return the Favor use.
//  Hydroelectric Specimen (change the target of an instant or sorcery with a single target to itself), Emissary of Grudges (reveal the chosen player: choose new targets, once),
//  Wyll's Reversal (d20 + greatest power: new targets; 15+ also copy it), Sudden Substitution (split second: exchange control of a noncreature spell and a creature),
//  Radiant Performer (flash: a copy of the spell for each other permanent it could target).
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote. A spell with an ability's targets is not modelled (spells only: partial).
// Run: node tests/run.js r4-07
const X = require('./ct51-lib.js')(['Hydroelectric Specimen', 'Emissary of Grudges', 'Wyll\'s Reversal', 'Sudden Substitution', 'Radiant Performer', 'Murder', 'Serra Angel', 'Wurmcoil Engine',
  'Llanowar Elves', 'Memnite', 'Rhystic Study', 'Jace, the Mind Sculptor', 'Counterspell', 'Lightning Bolt', 'Incubation Druid']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const on = (g, n) => g.battlefield.some(p => p.card.name === n);
const cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const names = X.names;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const SP = 'Hydroelectric Specimen // Hydroelectric Laboratory';

// scene: a casts Murder; b (the responder: autopilot, or a person) has the card under test. a: Serra Angel + Llanowar Elves, b: Wurmcoil Engine (Murder's target)
const scene = (card, o) => {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  lands(s.a, 3, 'Swamp'); lands(s.b, o.lands || 0, o.land || 'Island');
  s.sa = putOn(s.a, 'Serra Angel'); s.el = putOn(s.a, o.second || 'Llanowar Elves'); s.wc = putOn(s.b, o.target || 'Wurmcoil Engine');
  if (o.emissary) { s.em = putOn(s.b, 'Emissary of Grudges'); }
  else if (card) s.b.hand.push(inst(s.b, card));
  if (o.rnd != null) s.b.rnd = () => o.rnd;
  return s;
};
const murder = s => X.cast(s.a, 'Murder', true);
const same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);

// ---------------------------------------------------------------- parse: the lines are applied, not neutral
T('coverage: every line of the five cards is read by the engine', () => {
  const bad = [];
  for (const n of [SP, 'Emissary of Grudges', 'Wyll\'s Reversal', 'Sudden Substitution', 'Radiant Performer']) for (const r of (X.by(n).a.coverage || [])) if (/neutral|ignored/.test(r.status) && !/^(Flash|Flying|Split second)/.test(r.text)) bad.push(n + ': ' + r.status + ' ' + r.text.slice(0, 40));
  check('no neutral / ignored line', bad.length === 0, bad.join(' | '));
  check('the cards have their facts', X.by('Emissary of Grudges').a.emissary && X.by('Wyll\'s Reversal').a.wyll && X.by('Radiant Performer').a.performer && X.by('Sudden Substitution').a.splitSecondSpell && X.by(SP).a.redirectSelf);
});

// ---------------------------------------------------------------- Emissary of Grudges
T('Emissary Duel auto: Murder at my Wurmcoil is redirected to their Serra Angel (free, once)', () => {
  const s = scene(null, { emissary: true }); check('it chose the other player', s.em.chosenPid === s.a.pid, s.em.chosenPid);
  murder(s);
  check('Wurmcoil lives, their Serra Angel dies, the Emissary is used', on(s.b, 'Wurmcoil Engine') && !on(s.a, 'Serra Angel') && on(s.a, 'Llanowar Elves') && s.em.emissaryUsed, names(s.a) + ' // ' + names(s.b));
  const t = scene(null, { emissary: true }); t.em.emissaryUsed = true; murder(t);
  check('once only: a used Emissary does nothing (Wurmcoil dies)', !on(t.b, 'Wurmcoil Engine') && on(t.a, 'Serra Angel'), names(t.a) + ' // ' + names(t.b));
  const u = scene(null, { emissary: true }); u.em.chosenPid = 99; murder(u);
  check('control: the spell is not controlled by the chosen player: nothing happens', !on(u.b, 'Wurmcoil Engine') && !u.em.emissaryUsed, names(u.b));
});
T('Emissary Duel seated: the ability is the default of the counter question; taking it plays the autopilot\'s game', () => {
  const s = scene(null, { emissary: true }), h = scene(null, { emissary: true }); murder(s);
  const qs = X.seated(h.b, null, () => murder(h));
  const c = qs.find(q => q.d.kind === 'counter');
  check('counter question default: the Emissary\'s ability', !!c && c.d.def && c.d.def.ability && c.d.def.card.name === 'Emissary of Grudges', c ? JSON.stringify(c.d.def && c.d.def.label) : 'not asked');
  check('the same game (D.dump)', same(s, h), names(h.a) + ' // ' + names(h.b));
  const m = scene(null, { emissary: true }); const q2 = X.seated(m.b, d => d.kind === 'counter' ? null : undefined, () => murder(m));
  check('a person who passes: Wurmcoil dies, the Emissary is unused', !on(m.b, 'Wurmcoil Engine') && !m.em.emissaryUsed, q2.map(q => q.d.kind).join());
  const o = scene(null, { emissary: true }); let target = null;
  X.seated(o.b, (d, q) => { if (d.kind === 'counter') return (d.options || []).find(x => x.ability); if (d.kind === 'target' && d.what === 'redirect') { target = (d.options || []).map(x => x.card.name); return (d.options || []).find(x => x.card.name === 'Llanowar Elves'); } }, () => murder(o));
  check('a person chooses the new target (the Elves) from only legal creatures', !on(o.a, 'Llanowar Elves') && on(o.a, 'Serra Angel') && on(o.b, 'Wurmcoil Engine') && target && target.includes('Llanowar Elves') && !target.includes('Wurmcoil Engine'), String(target) + ' ' + names(o.a));
});
T('Emissary Pod: only the chosen player\'s spells; the new target is on the caster\'s side', () => {
  const mk = chosen => { const gs = pod(); lands(gs[0], 3, 'Swamp'); putOn(gs[0], 'Serra Angel'); const w = putOn(gs[1], 'Wurmcoil Engine'); const em = putOn(gs[1], 'Emissary of Grudges'); em.chosenPid = gs[chosen].pid; putOn(gs[2], 'Memnite'); return { gs, w, em }; };
  const p = mk(0); X.cast(p.gs[0], 'Murder', true);
  check('chosen = the caster: Wurmcoil lives, the caster\'s Angel dies', on(p.gs[1], 'Wurmcoil Engine') && !on(p.gs[0], 'Serra Angel') && p.em.emissaryUsed, p.gs.map(names).join(' | '));
  const q = mk(2); X.cast(q.gs[0], 'Murder', true);
  check('chosen = another opponent: not used, Wurmcoil dies', !on(q.gs[1], 'Wurmcoil Engine') && !q.em.emissaryUsed, q.gs.map(names).join(' | '));
  const r = mk(0), r2 = mk(0); X.cast(r.gs[0], 'Murder', true); X.seated(r2.gs[1], null, () => X.cast(r2.gs[0], 'Murder', true));
  check('a seated person in the pod taking the defaults: the same game', D.dump(r.gs) === D.dump(r2.gs), r2.gs.map(names).join(' | '));
});
T('Emissary Practice / Goldfish: no opponent: enters without error, nothing chosen', () => {
  const g = X.bare(5); g.activeTurn = true; const e = putOn(g, 'Emissary of Grudges');
  check('on the table, no choice', on(g, 'Emissary of Grudges') && e.chosenPid == null);
});

// ---------------------------------------------------------------- Wyll's Reversal
const WR = 'Wyll\'s Reversal';
T('Wyll Duel auto, roll under 15: the target changes to their Serra Angel, no copy', () => {
  const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0 }); murder(s);   // d20 = 1, Wurmcoil's power 6 = 7
  check('Wurmcoil lives, Serra Angel dies, Elves live (no copy)', on(s.b, 'Wurmcoil Engine') && !on(s.a, 'Serra Angel') && on(s.a, 'Llanowar Elves') && s.b.graveyard.some(i => i.card.name === WR), names(s.a) + ' // ' + names(s.b));
});
T('Wyll Duel auto, roll 15 or more: also a copy (Murder again: their second creature dies)', () => {
  const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, second: 'Wurmcoil Engine' }); murder(s);   // d20 = 19
  check('Serra and the other Wurmcoil both dead (redirect + copy), mine lives', on(s.b, 'Wurmcoil Engine') && !on(s.a, 'Serra Angel') && !on(s.a, 'Wurmcoil Engine'), names(s.a) + ' // ' + names(s.b));
});
T('Wyll Duel seated: the card is the counter question\'s default; the defaults play the autopilot\'s game', () => {
  const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, second: 'Wurmcoil Engine' }), h = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, second: 'Wurmcoil Engine' }); murder(s);
  const qs = X.seated(h.b, null, () => murder(h)), c = qs.find(q => q.d.kind === 'counter');
  check('counter question default: Wyll\'s Reversal', !!c && c.d.def && c.d.def.c && c.d.def.c.card.name === WR, c ? JSON.stringify(c.d.def && c.d.def.c ? c.d.def.c.card.name : c.d.def) : 'not asked');
  check('the same game (D.dump)', same(s, h), names(h.a) + ' // ' + names(h.b));
  const k = scene(WR, { lands: 3, land: 'Mountain', rnd: 0 }); let opts = null;
  X.seated(k.b, (d) => { if (d.kind === 'counter') return (d.options || []).find(x => x.c && x.c.card.name === WR); if (d.kind === 'target' && d.what === 'redirect') { opts = d.options.map(x => x.card.name); return d.options.find(x => x.card.name === 'Wurmcoil Engine'); } }, () => murder(k));
  check('a person may leave the target: choosing the old one keeps it (Wurmcoil dies); options include it', !on(k.b, 'Wurmcoil Engine') && opts && opts.includes('Wurmcoil Engine'), String(opts));
});
T('Wyll Pod: the new target is on the caster\'s side; seated defaults match', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); lands(gs[1], 3, 'Mountain'); putOn(gs[0], 'Serra Angel'); putOn(gs[0], 'Wurmcoil Engine'); putOn(gs[1], 'Wurmcoil Engine'); gs[1].hand.push(inst(gs[1], WR)); gs[1].rnd = () => 0.9; return gs; };
  const gs = mk(), hs = mk(); X.cast(gs[0], 'Murder', true); X.seated(hs[1], null, () => X.cast(hs[0], 'Murder', true));
  check('autopilot: Wurmcoil lives, both of the caster\'s creatures die (redirect + copy)', on(gs[1], 'Wurmcoil Engine') && !on(gs[0], 'Serra Angel') && !on(gs[0], 'Wurmcoil Engine'), gs.map(names).join(' | '));
  check('seated defaults: the same game', D.dump(gs) === D.dump(hs), hs.map(names).join(' | '));
});
T('Wyll Practice: no spell on the stack: it does nothing and does not crash', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Mountain'); let ok = true; try { X.cast(g, WR, true); } catch (e) { ok = false; }
  check('no error', ok);
});

// ---------------------------------------------------------------- Sudden Substitution
const SS = 'Sudden Substitution';
T('Sudden Substitution Duel auto: I take their Murder and give them my Elves; it resolves for me', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 4, 'Island');
  putOn(s.a, 'Serra Angel'); const el = putOn(s.b, 'Llanowar Elves'); const wc = putOn(s.b, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, SS)); s.a.hand.push(inst(s.a, 'Counterspell'));
  murder(s);
  check('their Serra Angel died, my Wurmcoil lives', !on(s.a, 'Serra Angel') && s.b.battlefield.includes(wc), names(s.a) + ' // ' + names(s.b));
  check('my Elves went to them', s.a.battlefield.includes(el) && !s.b.battlefield.includes(el), names(s.a) + ' // ' + names(s.b));
  check('Murder is in its owner\'s graveyard, Sudden Substitution in mine', s.a.graveyard.some(i => i.card.name === 'Murder') && s.b.graveyard.some(i => i.card.name === SS), s.a.graveyard.map(i => i.card.name) + ' // ' + s.b.graveyard.map(i => i.card.name));
  check('split second: their Counterspell was never asked / cast', s.a.hand.some(i => i.card.name === 'Counterspell'));
});
T('Sudden Substitution Duel auto: a planeswalker spell (Jace) is taken and enters under my control', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); lands(s.b, 4, 'Island'); const el = putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, SS));
  X.cast(s.a, 'Jace, the Mind Sculptor', true);
  check('Jace is on my side, not theirs, and not in a graveyard', on(s.b, 'Jace, the Mind Sculptor') && !on(s.a, 'Jace, the Mind Sculptor') && !s.a.graveyard.some(i => i.card.name.startsWith('Jace')), names(s.a) + ' // ' + names(s.b));
  check('their creature came from me', s.a.battlefield.includes(el), names(s.a));
});
T('Sudden Substitution Duel seated: the card is the default; a person chooses the creature; defaults = the autopilot\'s game', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 4, 'Island'); putOn(s.a, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, SS)); return s; };
  const s = mk(), h = mk(); murder(s); const qs = X.seated(h.b, null, () => murder(h)), c = qs.find(q => q.d.kind === 'counter'), t = qs.find(q => q.d.kind === 'target' && q.d.what === 'swap');
  check('counter default: Sudden Substitution; the creature question defaults to my cheapest creature', !!c && c.d.def && c.d.def.c && c.d.def.c.card.name === SS && !!t && t.d.def && t.d.def.card.name === 'Llanowar Elves', c ? '' : 'not asked');
  check('the same game', same(s, h), names(h.a) + ' // ' + names(h.b));
  const r = duel(); r.a.activeTurn = true; r.b.activeTurn = false; lands(r.a, 4, 'Island'); lands(r.b, 4, 'Island'); putOn(r.b, 'Llanowar Elves'); putOn(r.b, 'Serra Angel'); r.b.hand.push(inst(r.b, SS));
  X.seated(r.b, d => d.kind === 'counter' ? (d.options || []).find(x => x.c && x.c.card.name === SS) : d.kind === 'target' && d.what === 'swap' ? d.options.find(x => x.card.name === 'Serra Angel') : undefined, () => X.cast(r.a, 'Rhystic Study', true));
  check('a person takes Rhystic Study (a permanent spell) and gives their Angel', on(r.b, 'Rhystic Study') && !on(r.a, 'Rhystic Study') && on(r.a, 'Serra Angel'), names(r.a) + ' // ' + names(r.b));
});
T('Sudden Substitution Pod: the third seat\'s creature: the spell goes to that creature\'s controller', () => {
  const gs = pod(); lands(gs[0], 3, 'Swamp'); lands(gs[1], 4, 'Island'); putOn(gs[0], 'Serra Angel'); putOn(gs[1], 'Wurmcoil Engine'); const el = putOn(gs[1], 'Llanowar Elves'); gs[1].hand.push(inst(gs[1], SS));
  X.cast(gs[0], 'Murder', true);
  check('autopilot seat 1 takes Murder: Serra dies; Elves went to seat 0', !on(gs[0], 'Serra Angel') && gs[0].battlefield.includes(el) && on(gs[1], 'Wurmcoil Engine'), gs.map(names).join(' | '));
  const hs = pod(); lands(hs[0], 3, 'Swamp'); lands(hs[1], 4, 'Island'); putOn(hs[0], 'Serra Angel'); putOn(hs[1], 'Wurmcoil Engine'); putOn(hs[1], 'Llanowar Elves'); hs[1].hand.push(inst(hs[1], SS));
  X.seated(hs[1], null, () => X.cast(hs[0], 'Murder', true));
  check('seated defaults: the same game', D.dump(gs) === D.dump(hs), hs.map(names).join(' | '));
});
T('Sudden Substitution Practice: nothing on the stack: no crash', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 4, 'Island'); putOn(g, 'Llanowar Elves'); let ok = true; try { X.cast(g, SS, true); } catch (e) { ok = false; }
  check('no error', ok);
});

// ---------------------------------------------------------------- Radiant Performer
const RP = 'Radiant Performer';
T('Radiant Performer Duel auto: Murder at my Wurmcoil: a copy for each other creature (their Angel and Elves, and the Performer)', () => {
  const s = scene(RP, { lands: 5, land: 'Mountain' }); murder(s);
  check('their Serra Angel and Elves are dead, my Wurmcoil too (the original)', !on(s.a, 'Serra Angel') && !on(s.a, 'Llanowar Elves') && !on(s.b, 'Wurmcoil Engine'), names(s.a) + ' // ' + names(s.b));
  check('the Performer is a legal target too: it died', !on(s.b, RP) && s.b.graveyard.some(i => i.card.name === RP), names(s.b));
});
T('Radiant Performer Duel auto, control: with nothing of theirs to take it is not cast', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 5, 'Mountain'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); s.b.hand.push(inst(s.b, RP)); putOn(s.a, 'Llanowar Elves');
  murder(s);
  check('the Performer stays in hand', s.b.hand.some(i => i.card.name === RP), names(s.b));
});
T('Radiant Performer Duel seated: the card is the default; taking it plays the autopilot\'s game', () => {
  const s = scene(RP, { lands: 5, land: 'Mountain' }), h = scene(RP, { lands: 5, land: 'Mountain' }); murder(s);
  const qs = X.seated(h.b, null, () => murder(h)), c = qs.find(q => q.d.kind === 'counter');
  check('counter default: Radiant Performer', !!c && c.d.def && c.d.def.c && c.d.def.c.card.name === RP, c ? '' : 'not asked');
  check('the same game', same(s, h), names(h.a) + ' // ' + names(h.b));
});
T('Radiant Performer Pod: every opponent\'s creature is a copy target', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); lands(gs[1], 5, 'Mountain'); putOn(gs[0], 'Serra Angel'); putOn(gs[2], 'Serra Angel'); putOn(gs[3], 'Llanowar Elves'); putOn(gs[1], 'Wurmcoil Engine'); gs[1].hand.push(inst(gs[1], RP)); return gs; };
  const gs = mk(), hs = mk(); X.cast(gs[0], 'Murder', true); X.seated(hs[1], null, () => X.cast(hs[0], 'Murder', true));
  check('autopilot: every other creature of every seat died (and the Wurmcoil, the original)', gs.every((x, i) => i === 1 ? !on(x, 'Wurmcoil Engine') && !on(x, RP) : x.battlefield.filter(q => X.isC(q)).length === 0), gs.map(names).join(' | '));
  check('seated defaults: the same game', D.dump(gs) === D.dump(hs), hs.map(names).join(' | '));
});
T('Radiant Performer Practice: cast with no spell on the stack: no crash', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 5, 'Mountain'); let ok = true; try { X.cast(g, RP, true); } catch (e) { ok = false; }
  check('no error, the creature is on the table', ok && on(g, RP));
});

// ---------------------------------------------------------------- Hydroelectric Specimen: every mode
const hyd = () => scene(SP, { lands: 3, land: 'Island' });
T('Hydroelectric Specimen Duel auto: Murder at my Wurmcoil: the Specimen takes it and dies instead', () => {
  const s = hyd(); murder(s);
  check('Wurmcoil lives, the Specimen died to Murder', on(s.b, 'Wurmcoil Engine') && !on(s.b, SP) && s.b.graveyard.some(i => i.card.name === SP), names(s.b));
});
T('Hydroelectric Specimen Duel seated: the default is the card; the question to change the target is asked; defaults = autopilot', () => {
  const s = hyd(), h = hyd(); murder(s); const qs = X.seated(h.b, null, () => murder(h)), c = qs.find(q => q.d.kind === 'counter');
  check('counter default: the Specimen', !!c && c.d.def && c.d.def.c && c.d.def.c.card.name.startsWith(SP), c ? '' : 'not asked');
  check('the same game', same(s, h), names(h.a) + ' // ' + names(h.b));
  const k = hyd(); X.seated(k.b, d => d.kind === 'counter' ? (d.options || []).find(x => x.c && x.c.card.name.startsWith(SP)) : d.kind === 'protect' ? null : undefined, () => murder(k));
  check('a person who declines the change: Wurmcoil dies, the Specimen lives', !on(k.b, 'Wurmcoil Engine') && on(k.b, SP), names(k.b));
});
T('Hydroelectric Specimen Pod: the next opponent\'s Specimen takes the spell; seated defaults match', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); lands(gs[1], 3, 'Island'); putOn(gs[0], 'Serra Angel'); putOn(gs[1], 'Wurmcoil Engine'); gs[1].hand.push(inst(gs[1], SP)); return gs; };
  const gs = mk(), hs = mk(); X.cast(gs[0], 'Murder', true); X.seated(hs[1], null, () => X.cast(hs[0], 'Murder', true));
  check('autopilot: Wurmcoil lives, the Specimen died', on(gs[1], 'Wurmcoil Engine') && !on(gs[1], SP), gs.map(names).join(' | '));
  check('seated defaults: the same game', D.dump(gs) === D.dump(hs), hs.map(names).join(' | '));
});
T('Hydroelectric Specimen Practice: cast with no spell on the stack: it enters, nothing changes', () => {
  const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Island'); let ok = true; try { X.cast(g, SP, true); } catch (e) { ok = false; }
  check('no error, on the table', ok && on(g, SP));
});

// ---------------------------------------------------------------- Goldfish and matches: decks of these cards play to the end
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend): the questions reach the right device; both devices end the same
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
  const cases = [
    ['Emissary', () => { const s = scene(null, { emissary: true }); return { gs: [s.a, s.b] }; }, g => /Grudges/.test(g[1].battlefield.map(p => p.card.name).join()) && on(g[1], 'Wurmcoil Engine') && !on(g[0], 'Serra Angel')],
    ['Wyll', () => { const s = scene(WR, { lands: 3, land: 'Mountain', rnd: 0.9, second: 'Wurmcoil Engine' }); return { gs: [s.a, s.b] }; }, g => on(g[1], 'Wurmcoil Engine') && !on(g[0], 'Serra Angel') && !on(g[0], 'Wurmcoil Engine')],
    ['Sudden Substitution', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 4, 'Island'); putOn(s.a, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, SS)); return { gs: [s.a, s.b] }; }, g => !on(g[0], 'Serra Angel') && on(g[0], 'Llanowar Elves') && on(g[1], 'Wurmcoil Engine')],
    ['Radiant Performer', () => { const s = scene(RP, { lands: 5, land: 'Mountain' }); return { gs: [s.a, s.b] }; }, g => !on(g[0], 'Serra Angel') && !on(g[0], 'Llanowar Elves') && !on(g[1], RP)],
    ['Hydroelectric Specimen', () => { const s = hyd(); return { gs: [s.a, s.b] }; }, g => on(g[1], 'Wurmcoil Engine') && !on(g[1], SP)],
  ];
  for (const [n, mk, ok] of cases) {
    try {
      const r = await remote(mk, gs => { G.castCard(gs[0], (() => { const i = inst(gs[0], 'Murder'); gs[0].hand.push(i); return i; })(), true); }, () => 'auto');
      const g = r.devs[0].gs;
      check(n + ' Remote: the counter question is on seat 1; both devices identical, no desync or hang', r.log.includes('1:counter') && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the same result on both devices', ok(g) && ok(r.devs[1].gs), g.map(names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
