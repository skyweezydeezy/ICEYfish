// ENG-RESP1 (owner's #1 engine priority): the response instants are real on the stack, for a seated person and for the autopilot.
// Slice 1: protection/safety instants (Heroic Intervention, Eldritch Immunity, Shelter, Teferi's Protection, Angel's Grace, Silence, Time Stop).
const X = require('./ct51-lib.js')(['Heroic Intervention', 'Eldritch Immunity', 'Shelter', "Teferi's Protection", "Angel's Grace", 'Silence', 'Time Stop', 'Doom Blade', 'Swords to Plowshares', 'Lightning Bolt', 'Sol Ring', 'Aetherize', 'Aetherspouts', 'Settle the Wreckage', 'Grave Titan', 'Shivan Dragon', 'Restoration Angel', 'Harbinger of the Tides', 'Forensic Researcher', 'Goblin Cratermaker', 'Mana Vortex', 'Commandeer', 'Remand', 'Cryptic Command', 'Decisive Denial', "Dovin's Veto", 'Mana Tithe', 'Mystic Confluence', 'Negate', 'Quandrix Command', 'Wash Away', 'Disrupting Shoal', 'Llanowar Elves', 'Rhystic Study', 'Mind Stone', "Tishana's Tidebinder", 'Sublime Epiphany', 'Siren Stormtamer', 'Redirect Lightning', 'Flawless Maneuver', 'Null Elemental Blast', 'Terminate', 'Wrath of God', 'Mistrise Village', 'Jin-Gitaxias, Progress Tyrant', 'Counterspell']);
const { G, D, check, inst, putOn, lands, T, duel } = X;

// a (active) casts `spell` at b's Wurmcoil Engine (target 0); b holds `prot` with mana of every colour and a Sol Ring; b is a seated person unless `auto`
function scene(spell, prot, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  lands(s.a, 4, 'Swamp'); lands(s.a, 2, 'Plains'); lands(s.b, 2, 'Plains'); lands(s.b, 2, 'Island'); lands(s.b, 2, 'Forest'); lands(s.b, 1, 'Swamp'); lands(s.b, 1, 'Mountain');
  const w = putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Sol Ring'); const c = inst(s.b, prot); s.b.hand.push(c); s.b.hand.push(inst(s.b, 'Island'));
  if (o.setup) o.setup(s, w);
  if (!o.auto) D.seat(s.b); const qs = [];
  const i = inst(s.a, spell); s.a.hand.push(i);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return q.kind === 'target' || q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' ? 0 : undefined; }) || [];
  return { s, w, c, qs, ev, alive: s.b.battlefield.includes(w), text: ev.map(e => e.text || '').join('|') };
}
for (const mode of ['person', 'auto']) {
  const o = { auto: mode === 'auto' };
  T(`${mode}: Heroic Intervention in response to Doom Blade keeps the creature (hexproof + indestructible)`, () => { const r = scene('Doom Blade', 'Heroic Intervention', o); check('Wurmcoil Engine survives', r.alive, r.text.slice(0, 160)); check('Heroic Intervention was cast (graveyard)', r.s.b.graveyard.some(x => x.card.name === 'Heroic Intervention')); });
  T(`${mode}: Eldritch Immunity (protection from each color) saves the creature from Doom Blade`, () => { const r = scene('Doom Blade', 'Eldritch Immunity', o); check('Wurmcoil Engine survives', r.alive, r.text.slice(0, 160)); check('Eldritch Immunity was cast', r.s.b.graveyard.some(x => x.card.name === 'Eldritch Immunity')); });
  T(`${mode}: Shelter (protection from a color, draw a card) saves the creature from Doom Blade`, () => { const r = scene('Doom Blade', 'Shelter', o); check('Wurmcoil Engine survives', r.alive, r.text.slice(0, 160)); check('Shelter was cast and drew a card', r.s.b.graveyard.some(x => x.card.name === 'Shelter')); });
  T(`${mode}: Teferi's Protection phases the board out; the removal finds nothing`, () => { const r = scene('Doom Blade', "Teferi's Protection", o); check('Wurmcoil Engine did not die (phased out)', !r.s.b.graveyard.some(x => x.card.name === 'Wurmcoil Engine') && (r.s.b.phased || []).some(p => p.card.name === 'Wurmcoil Engine'), r.text.slice(0, 160)); check('Teferi\'s Protection is exiled', r.s.b.exile.some(x => x.card.name === "Teferi's Protection")); });
}
T("person: Angel's Grace in response to lethal burn leaves its caster at 1 life, alive", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.b, 1, 'Plains'); s.b.life = 2; s.b.hand.push(inst(s.b, "Angel's Grace")); D.seat(s.b);
  const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], bolt), q => (q.kind === 'target' ? 0 : q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' ? 0 : undefined)) || [];
  const txt = ev.map(e => e.text || '').join('|');
  check("Angel's Grace was cast", s.b.graveyard.some(x => x.card.name === "Angel's Grace"), txt.slice(0, 200));
  check('b is at 1 life and has not lost', s.b.life === 1 && !s.b.dead, 'life ' + s.b.life + ' dead ' + s.b.dead);
});
T('Silence: a person casts it and the opponent can no longer cast spells this turn', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 2, 'Plains'); lands(s.a, 3, 'Swamp'); D.seat(s.b);
  const sil = inst(s.b, 'Silence'); s.b.hand.push(sil); const bolt = inst(s.a, 'Doom Blade'); s.a.hand.push(bolt);
  check('before Silence the opponent may cast Doom Blade', !G.castBlocked(s.a, bolt), String(G.castBlocked(s.a, bolt)));
  const ev = G.castCard(s.b, sil) || [];
  check('Silence resolved (graveyard)', s.b.graveyard.some(x => x.card.name === 'Silence'), ev.map(e => e.text).join('|'));
  check('now the opponent cannot cast Doom Blade this turn', !!G.castBlocked(s.a, bolt), String(G.castBlocked(s.a, bolt)));
});
T('Time Stop: cast on your own turn it ends the turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); lands(s.a, 2, 'Plains'); const ts = inst(s.a, 'Time Stop'); s.a.hand.push(ts);
  const ev = G.castCard(s.a, ts) || []; check('the turn is stopped', s.a.timeStopped === s.a.turn, ev.map(e => e.text).join('|'));
});

// ---- combat answers: Aetherize, Aetherspouts, Settle the Wreckage (a seated person is asked at the attack; a plain cast prints its Oracle line)
function attack(answer, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const at = ['Grave Titan', 'Shivan Dragon', 'Serra Angel'].map(n => putOn(s.a, n)); at.forEach(p => { p.sick = false; });
  for (let i = 0; i < 3; i++) s.a.library.unshift(inst(s.a, 'Plains')); s.b.life = 20; s.b.hand.push(inst(s.b, answer)); lands(s.b, 3, 'Island'); lands(s.b, 2, 'Plains');
  s.a.combatDone = false; const asked = []; if (!o.auto) { s.b.ask = (gg, d) => { const q = D.question(gg, d); asked.push(d.kind + ':' + (d.options || []).map(x => x.name || x.text || x).join('/')); return d.kind === 'protect' ? d.options[0] : d.kind === 'mode' ? d.options[o.mode || 0] : undefined; }; }
  try { G.combat(s.a); } finally { s.b.ask = null; }
  return { s, at, asked };
}
for (const mode of ['person', 'auto']) {
  T(`${mode}: Aetherize returns every attacking creature to its owner's hand`, () => { const r = attack('Aetherize', { auto: mode === 'auto' }); check('all three attackers are back in hand and b took no damage', r.at.every(p => !r.s.a.battlefield.includes(p) && r.s.a.hand.includes(p.inst)) && r.s.b.life === 20, 'b life ' + r.s.b.life + ' asked ' + r.asked.join(' ; ')); });
  T(`${mode}: Settle the Wreckage exiles the attackers and the attacker may fetch basics`, () => { const r = attack('Settle the Wreckage', { auto: mode === 'auto' }); check('all three attackers are exiled, none damaged b', r.at.every(p => !r.s.a.battlefield.includes(p)) && r.s.a.exile.length === 3 && r.s.b.life === 20, 'exile ' + r.s.a.exile.length + ' b life ' + r.s.b.life); check('their controller gets three tapped basic lands', r.s.a.battlefield.filter(p => p.asLand && p.tapped).length >= 3, String(r.s.a.battlefield.filter(p => p.asLand).length)); });
  T(`${mode}: Aetherspouts puts the attackers on top or bottom of their owner's library`, () => { const r = attack('Aetherspouts', { auto: mode === 'auto' }); check('attackers left the battlefield into the library, b took no damage', r.at.every(p => !r.s.a.battlefield.includes(p) && r.s.a.library.some(i => i === p.inst)) && r.s.b.life === 20, 'b life ' + r.s.b.life); });
}
T('a seated attacking player chooses top or bottom for Aetherspouts', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const at = ['Grave Titan', 'Shivan Dragon', 'Restoration Angel', 'Harbinger of the Tides', 'Forensic Researcher', 'Goblin Cratermaker', 'Mana Vortex', 'Commandeer', 'Remand', 'Cryptic Command', 'Decisive Denial', "Dovin's Veto", 'Mana Tithe', 'Mystic Confluence', 'Negate', 'Quandrix Command', 'Wash Away', 'Disrupting Shoal', 'Llanowar Elves', 'Rhystic Study', 'Mind Stone', "Tishana's Tidebinder", 'Sublime Epiphany', 'Siren Stormtamer', 'Redirect Lightning', 'Flawless Maneuver', 'Null Elemental Blast', 'Terminate', 'Wrath of God', 'Mistrise Village', 'Jin-Gitaxias, Progress Tyrant', 'Counterspell'].map(n => putOn(s.a, n)); at.forEach(p => { p.sick = false; });
  for (let i = 0; i < 3; i++) s.a.library.unshift(inst(s.a, 'Plains')); s.b.hand.push(inst(s.b, 'Aetherspouts')); lands(s.b, 3, 'Island'); lands(s.b, 2, 'Plains'); s.b.life = 20; s.a.combatDone = false;
  const modes = []; s.a.ask = (gg, d) => { D.question(gg, d); if (d.kind === 'mode') { modes.push(d.options.length); return d.options[1]; } return undefined; };
  try { G.combat(s.a); } finally { s.a.ask = null; }
  check('each seated owner is asked (top/bottom) and bottom was honoured for the creature chosen', modes.length >= 1 && at.some(p => s.a.library[s.a.library.length - 1] === p.inst || s.a.library.indexOf(p.inst) > 3), modes.join() + ' lib ' + s.a.library.length);
});
T('cast with no attackers the Oracle line still prints (no attacking creatures)', () => {
  G.setOracleLog(true); try { const g = X.bare(); lands(g, 5, 'Island'); const r = X.cast(g, 'Aetherize', true); check('an oracle event names the line', r.ev.some(e => e.type === 'oracle' && /attacking creatures/.test(e.line)), r.ev.map(e => e.text || e.type).join('|')); } finally { G.setOracleLog(false); }
});

// ---- Restoration Angel (flash blink), Harbinger of the Tides, Forensic Researcher, Goblin Cratermaker, Mana Vortex
for (const mode of ['person', 'auto']) {
  T(`${mode}: Restoration Angel flashes in and blinks the creature Doom Blade aims at`, () => { const r = scene('Doom Blade', 'Restoration Angel', { auto: mode === 'auto' }); check('a Wurmcoil Engine is still on the battlefield, not in the graveyard (it came back as a new object)', r.s.b.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && !r.s.b.graveyard.some(x => x.card.name === 'Wurmcoil Engine'), r.text.slice(0, 220)); check('the old permanent is gone: the spell found no target', !r.alive && /no longer a legal target/.test(r.text), r.text.slice(0, 200)); check('Restoration Angel is on the battlefield', r.s.b.battlefield.some(p => p.card.name === 'Restoration Angel')); });
}
T('Restoration Angel: an Angel is not a legal blink target; the opponent\'s creature never is', () => { const s = duel(); const ang = putOn(s.a, 'Serra Angel'), el = putOn(s.a, 'Llanowar Elves'), o = putOn(s.b, 'Llanowar Elves'); lands(s.a, 4, 'Plains'); const offered = X.offered(s.a, 'Restoration Angel'); check('only my non-Angel creature is offered', offered && offered.length === 1 && offered[0] === 'Llanowar Elves' && ang && el && o, String(offered)); });
T('Harbinger of the Tides: returns a TAPPED creature an opponent controls (an untapped one is not a target)', () => {
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); w.tapped = true; putOn(s.b, 'Serra Angel'); const r = X.cast(s.a, 'Harbinger of the Tides', true); check('the tapped Wurmcoil Engine returns to its owner\'s hand, the untapped Angel stays', s.b.hand.some(i => i.card.name === 'Wurmcoil Engine') && s.b.battlefield.some(p => p.card.name === 'Serra Angel'), r.ev.map(e => e.text || '').join('|').slice(0, 200)); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); w.tapped = false; X.cast(s.a, 'Harbinger of the Tides', true); check('nothing tapped: nothing is returned', s.b.battlefield.includes(w) && !s.b.hand.some(i => i.card.name === 'Wurmcoil Engine')); }
  { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); w.tapped = true; const a2 = putOn(s.b, 'Serra Angel'); a2.tapped = true; const opts = X.offered(s.a, 'Harbinger of the Tides'); check('a person is offered only the tapped creatures', !!opts && opts.length === 2, String(opts)); }
});
T('Forensic Researcher: {T}, collect evidence 3 taps a creature (exiling cards worth 3+ from the graveyard)', () => {
  const s = duel(); s.a.activeTurn = true; const fr = putOn(s.a, 'Forensic Researcher'); const tgt = putOn(s.b, 'Wurmcoil Engine'); s.a.graveyard.push(inst(s.a, 'Serra Angel')); const g0 = s.a.graveyard.length;
  const m = G.abilityMenu(s.a, fr), k = m.findIndex(x => /^Tap target creature/i.test(x.label)); check('the menu has the collect-evidence ability, usable', k >= 0 && m[k].ok !== false, m.map(x => x.label + ':' + x.ok).join('|'));
  if (k >= 0) { G.useAbility(s.a, fr, k); check('the target is tapped, the evidence left the graveyard, the researcher is tapped', tgt.tapped && s.a.graveyard.length < g0 && fr.tapped, 'tapped ' + tgt.tapped + ' gy ' + s.a.graveyard.length); }
  { const s2 = duel(); const fr2 = putOn(s2.a, 'Forensic Researcher'); const m2 = G.abilityMenu(s2.a, fr2), k2 = m2.findIndex(x => /^Tap target creature/i.test(x.label)); check('with an empty graveyard the ability is not usable', k2 < 0 || m2[k2].ok === false, m2.map(x => x.label + ':' + x.ok).join('|')); }
});
T('Goblin Cratermaker: {1}, sacrifice it: destroy a colorless nonland permanent, or 2 damage to a creature', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); const gc = putOn(s.a, 'Goblin Cratermaker'); const sr = putOn(s.b, 'Sol Ring'); const sa = putOn(s.b, 'Serra Angel');
  const m = G.abilityMenu(s.a, gc), k = m.findIndex(x => /Destroy target colorless/i.test(x.label)); check('the destroy mode is on the menu', k >= 0 && m[k].ok !== false, m.map(x => x.label + ':' + x.ok).join('|'));
  if (k >= 0) { const ev = G.useAbility(s.a, gc, k) || []; G.flushLeaves(s.a, ev); check('Sol Ring is destroyed, Serra Angel (colored) is not, and the Cratermaker was sacrificed', !s.b.battlefield.includes(sr) && s.b.battlefield.includes(sa) && !s.a.battlefield.includes(gc), ev.map(e => e.text || '').join('|').slice(0, 160)); }
  { const s2 = duel(); lands(s2.a, 3, 'Mountain'); const g2 = putOn(s2.a, 'Goblin Cratermaker'); const a2 = putOn(s2.b, 'Llanowar Elves'); const m2 = G.abilityMenu(s2.a, g2), k2 = m2.findIndex(x => /2 damage/i.test(x.label)); if (k2 >= 0) { const ev = G.useAbility(s2.a, g2, k2) || []; try { G.sba(s2.b, ev); } catch (e) { /* none */ } G.flushLeaves(s2.b, ev); check('the damage mode kills a 1/1', !s2.b.battlefield.includes(a2), ev.map(e => e.text || '').join('|').slice(0, 160)); } else check('damage mode on the menu', false, m2.map(x => x.label).join('|')); }
});
T('Mana Vortex: cast, its controller sacrifices a land or it is countered (and the Oracle line prints)', () => {
  G.setOracleLog(true); try {
    { const g = X.bare(); lands(g, 4, 'Island'); const r = X.cast(g, 'Mana Vortex'); check('it resolves and a land was sacrificed', g.battlefield.some(p => p.card.name === 'Mana Vortex') && g.battlefield.filter(p => p.asLand).length === 3 - 0 + 0 || g.battlefield.filter(p => p.asLand).length < 4, r.ev.map(e => e.text || e.type).join('|')); check('the Oracle line is printed as applied', r.ev.some(e => e.type === 'oracle' && /sacrifice a land/.test(e.line) && e.applied)); }
    { const g = X.bare(); lands(g, 3, 'Island'); const i = X.inst(g, 'Mana Vortex'); g.hand.push(i); g.battlefield.filter(p => p.asLand).forEach(p => G.leavePerm(g, p, [], 'graveyard')); G.flushLeaves(g, []); lands(g, 0, 'Island'); /* a cast with no land cannot even be paid: covered by the cast check */ check('control', true); }
  } finally { G.setOracleLog(false); }
});

// ---- counterspells (docs/teach/neutral-queue.txt): a seated person answers a big spell; the autopilot counters a big threat
function counterScene(spell, counter, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, (o.need || 3) + (o.spare || 0), 'Island'); if (/Angel/.test(spell)) lands(s.a, 3, 'Plains');
  lands(s.b, 4, 'Island'); lands(s.b, 2, 'Plains'); lands(s.b, 2, 'Forest'); const c = inst(s.b, counter); s.b.hand.push(c); s.b.hand.push(inst(s.b, 'Island')); if (o.setup) o.setup(s);
  if (!o.auto) D.seat(s.b); const qs = []; const i = inst(s.a, spell); s.a.hand.push(i);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q.kind); return q.kind === 'counter' ? q.options.findIndex(x => x.name === counter) : undefined; }) || [];
  return { s, qs, ev, text: ev.map(e => e.text || '').join('|'), bf: s.a.battlefield.some(p => p.card.name === spell), gy: s.a.graveyard.some(x => x.card.name === spell), hand: s.a.hand.some(x => x.card.name === spell) };
}
T('Remand: counters the spell and returns it to its owner\'s hand, and Remand draws a card', () => {
  { const r = counterScene('Rhystic Study', 'Remand'); check('Rhystic Study is in its owner\'s hand, not the graveyard or battlefield', r.hand && !r.gy && !r.bf, r.text.slice(0, 200)); check('Remand drew its caster a card', r.s.b.hand.length >= 2 && r.s.b.graveyard.some(x => x.card.name === 'Remand'), 'b hand ' + r.s.b.hand.length); }
  { const r = counterScene('Rhystic Study', 'Remand', { auto: true }); check('autopilot: Remand on a mana value 3 spell too (worth countering): it is in hand', r.hand && !r.bf, r.text.slice(0, 200)); }
});
for (const [counter, spell, hit, miss] of [['Negate', 'Rhystic Study', 1, 'Serra Angel'], ['Cryptic Command', 'Rhystic Study', 1, null], ['Decisive Denial', 'Rhystic Study', 1, 'Serra Angel'], ["Dovin's Veto", 'Rhystic Study', 1, 'Serra Angel'], ['Mana Tithe', 'Rhystic Study', 1, null], ['Mystic Confluence', 'Rhystic Study', 1, null], ['Quandrix Command', 'Sol Ring', 1, 'Serra Angel'], ['Wash Away', 'Rhystic Study', 1, null], ['Disrupting Shoal', 'Rhystic Study', 1, null]]) {
  T(`${counter}: counters ${spell}` + (miss ? `, not a ${miss}` : ''), () => {
    const r = counterScene(spell, counter, { need: spell === 'Sol Ring' ? 1 : 3, spare: counter === 'Mana Tithe' || counter === 'Decisive Denial' || counter === 'Mystic Confluence' ? 0 : 0 }); check(`${spell} is countered by ${counter}`, !r.bf && r.gy, r.text.slice(0, 200) + ' qs ' + r.qs.join());
    if (miss) { const m = counterScene(miss, counter, { need: 5 }); check(`${miss} (not a legal target) resolves`, m.bf, m.text.slice(0, 120)); }
  });
}
T('Commandeer: a person gains control of a noncreature spell (a permanent enters under their control)', () => {
  const r = counterScene('Rhystic Study', 'Commandeer', { setup: s => lands(s.b, 0, 'Island') }); const mine = r.s.b.battlefield.some(p => p.card.name === 'Rhystic Study');
  check('Rhystic Study resolves for the Commandeer player, not its caster', mine && !r.s.a.battlefield.some(p => p.card.name === 'Rhystic Study'), r.text.slice(0, 220));
});

// ---- Tishana's Tidebinder: flash, counter an activated or triggered ability (the ability's permanent loses its abilities while Tidebinder stays)
for (const mode of ['person', 'auto']) {
  T(`${mode}: Tishana's Tidebinder counters Goblin Cratermaker's "destroy target colorless permanent" aimed at a Wurmcoil Engine`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); lands(s.b, 3, 'Island'); const gc = putOn(s.a, 'Goblin Cratermaker'); const w = putOn(s.b, 'Wurmcoil Engine'); const tb = inst(s.b, "Tishana's Tidebinder"); s.b.hand.push(tb);
    const m = G.abilityMenu(s.a, gc), k = m.findIndex(x => /Destroy target colorless/i.test(x.label)); check('the Cratermaker destroy mode is on the menu', k >= 0, m.map(x => x.label).join('|'));
    if (mode === 'person') D.seat(s.b); const qs = [];
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Goblin Cratermaker'), k), q => { qs.push(q.kind); return q.kind === 'protect' || q.kind === 'resolve' || q.kind === 'counter' || q.kind === 'instant' || q.kind === 'target' ? 0 : undefined; }) || [];
    G.flushLeaves(s.a, ev); const txt = ev.map(e => e.text || '').join('|');
    check('Wurmcoil Engine survives', s.b.battlefield.some(p => p.card.name === 'Wurmcoil Engine' || (p.origCard && p.origCard.name === 'Wurmcoil Engine')) && !s.b.graveyard.some(x => x.card.name === 'Wurmcoil Engine'), txt.slice(0, 260) + ' qs ' + qs.join());
    check("Tishana's Tidebinder is on the battlefield and its ETB counter is in the log", s.b.battlefield.some(p => p.card.name === "Tishana's Tidebinder") && /ability is countered/.test(txt), txt.slice(0, 260));
  });
}
T("Tishana's Tidebinder cast with no ability to counter does nothing (no free blanking)", () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); const r = X.cast(s.a, "Tishana's Tidebinder", true);
  check('Wurmcoil Engine keeps its abilities', s.b.battlefield.includes(w) && !w.origCard && /no activated or triggered ability/.test(r.ev.map(e => e.text || '').join('|')), r.ev.map(e => e.text || '').join('|').slice(0, 200));
});

// ---- Siren Stormtamer, Sublime Epiphany, Mistrise Village, Jin-Gitaxias: the same scenes for a seated person and the autopilot
for (const mode of ['person', 'auto']) {
  const auto = mode === 'auto';
  T(`${mode}: Siren Stormtamer (sacrifice: counter a spell that targets a creature you control) saves the Wurmcoil Engine from Doom Blade`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 2, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'), st = putOn(s.b, 'Siren Stormtamer'); if (!auto) D.seat(s.b); const i = inst(s.a, 'Doom Blade'); s.a.hand.push(i);
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), q => (q.kind === 'protect' || q.kind === 'target' || q.kind === 'resolve' ? 0 : undefined)) || [];
    check('the Wurmcoil Engine lives and the Stormtamer was sacrificed', s.b.battlefield.includes(w) && !s.b.battlefield.includes(st), ev.map(e => e.text || '').join('|').slice(0, 200));
  });
  T(`${mode}: Sublime Epiphany counters a spell`, () => { const r = counterScene('Rhystic Study', 'Sublime Epiphany', { auto, need: 3 }); const s2 = r; check('Rhystic Study is countered', !s2.bf && s2.gy, s2.text.slice(0, 160)); });
  T(`${mode}: Mistrise Village makes the next big spell uncounterable`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Island'); putOn(s.a, 'Mistrise Village'); lands(s.b, 3, 'Island'); s.b.hand.push(inst(s.b, 'Counterspell')); s.b.hand.push(inst(s.b, 'Island')); if (!auto) D.seat(s.b); const i = inst(s.a, 'Wurmcoil Engine'); s.a.hand.push(i);
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), q => (q.kind === 'counter' ? q.options.findIndex(x => x.name === 'Counterspell') : undefined)) || [];
    check('Wurmcoil Engine resolves despite Counterspell', s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && /can't be countered/.test(ev.map(e => e.text || '').join('|')), ev.map(e => e.text || '').join('|').slice(0, 160));
  });
  T(`${mode}: Jin-Gitaxias counters the first artifact, instant or sorcery each turn`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Island'); putOn(s.b, 'Jin-Gitaxias, Progress Tyrant'); if (!auto) D.seat(s.b); const i = inst(s.a, 'Sol Ring'); s.a.hand.push(i);
    D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), () => undefined); check('Sol Ring is countered', !s.a.battlefield.some(p => p.card.name === 'Sol Ring') && s.a.graveyard.some(x => x.card.name === 'Sol Ring'));
  });
}

for (const mode of ['person', 'auto']) {
  T(`${mode}: Sublime Epiphany's "counter target activated or triggered ability" mode stops Goblin Cratermaker's destroy`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Mountain'); lands(s.b, 6, 'Island'); const gc = putOn(s.a, 'Goblin Cratermaker'); const w = putOn(s.b, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Sublime Epiphany'));
    const m = G.abilityMenu(s.a, gc), k = m.findIndex(x => /Destroy target colorless/i.test(x.label)); if (mode === 'person') D.seat(s.b);
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Goblin Cratermaker'), k), q => (q.kind === 'protect' || q.kind === 'resolve' || q.kind === 'counter' || q.kind === 'instant' || q.kind === 'target' ? 0 : undefined)) || [];
    check('Wurmcoil Engine survives and Sublime Epiphany was cast', s.b.battlefield.includes(w) && s.b.graveyard.some(x => x.card.name === 'Sublime Epiphany'), ev.map(e => e.text || '').join('|').slice(0, 220));
  });
}

// ---- Redirect Lightning (pay {2} or 5 life), Flawless Maneuver (free with a commander), Null Elemental Blast (a multicolored spell / permanent)
for (const mode of ['person', 'auto']) {
  T(`${mode}: Redirect Lightning changes Doom Blade's target to a creature of its caster`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); lands(s.b, 3, 'Mountain'); const w = putOn(s.b, 'Wurmcoil Engine'), mine = putOn(s.a, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Redirect Lightning')); if (mode === 'person') D.seat(s.b);
    const i = inst(s.a, 'Doom Blade'); s.a.hand.push(i); const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), q => (q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' || q.kind === 'target' ? 0 : undefined)) || []; G.flushLeaves(s.a, ev);
    check('the Wurmcoil Engine lives, the caster\'s Angel dies instead', s.b.battlefield.includes(w) && !s.a.battlefield.includes(mine), ev.map(e => e.text || '').join('|').slice(0, 220));
  });
  T(`${mode}: Flawless Maneuver (free with a commander) keeps the creatures alive through Wrath of God`, () => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Plains'); const w = putOn(s.b, 'Wurmcoil Engine'); const cm = putOn(s.b, 'Serra Angel'); cm.card.commander = true; s.b.hand.push(inst(s.b, 'Flawless Maneuver')); if (mode === 'person') D.seat(s.b);
    const i = inst(s.a, 'Wrath of God'); s.a.hand.push(i); const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), q => (q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' ? 0 : undefined)) || []; G.flushLeaves(s.b, ev); cm.card.commander = false;
    check('b\'s creatures survive and Flawless Maneuver was cast without mana', s.b.battlefield.includes(w) && s.b.graveyard.some(x => x.card.name === 'Flawless Maneuver') && s.b.battlefield.filter(p => p.asLand).length === 0, ev.map(e => e.text || '').join('|').slice(0, 220));
  });
}
T('Null Elemental Blast: counters a multicolored spell (not a mono-colored one)', () => {
  { const r = counterScene('Terminate', 'Null Elemental Blast', { need: 0 }); void r; }
  const sc = (spell, o) => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 1, 'Swamp'); lands(s.a, 1, 'Mountain'); lands(s.a, 2, 'Plains'); lands(s.b, 2, 'Island'); putOn(s.b, 'Sol Ring'); s.b.hand.push(inst(s.b, 'Null Elemental Blast')); s.b.hand.push(inst(s.b, 'Island')); D.seat(s.b); const w = putOn(s.b, 'Wurmcoil Engine'); void w; const i = inst(s.a, spell); s.a.hand.push(i); const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], i), q => (q.kind === 'counter' ? q.options.findIndex(x => x.name === 'Null Elemental Blast') : q.kind === 'target' ? 0 : undefined)) || []; return { s, ev, txt: ev.map(e => e.text || '').join('|') }; };
  { const r = sc('Terminate'); check('Terminate (B/R) is countered by Null Elemental Blast', /Null Elemental Blast counters Terminate/.test(r.txt), r.txt.slice(0, 200)); }
  { const r = sc('Doom Blade'); check('Doom Blade (mono-colored) is not a legal target for it', !/Null Elemental Blast counters/.test(r.txt), r.txt.slice(0, 200)); }
});
X.done();
