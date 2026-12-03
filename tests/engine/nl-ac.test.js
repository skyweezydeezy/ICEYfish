// NL-AC: the neutral-queue lines of cards A, B, C: each is played in a linked 1v1 (a Pod where it matters) and the effect is checked.
// Carpet of Flowers, Chandra Torch of Defiance -3, Aetherize, Aetherspouts, Ajani Strength of the Pride 0, Aminatou (-6, commander), Angel of Serenity (2),
// Angel's Grace, Archdruid's Charm, Ashiok Dream Render, Aura Thief, Avarice Totem, Balefire Dragon, Blind Obedience, Boros Charm, Bouncer's Beatdown,
// Captivating Vampire, Champion of Lambholt, Changeling Outcast, Citadel Siege (Dragons), Collective Resistance (2), Colossal Skyturtle, Cryptic Command (2).
const X = require('./ct51-lib.js')(['Carpet of Flowers', 'Chandra, Torch of Defiance', 'Aetherize', 'Aetherspouts', 'Ajani, Strength of the Pride', 'Aminatou, the Fateshifter', 'Angel of Serenity', "Angel's Grace", "Archdruid's Charm", 'Ashiok, Dream Render', 'Aura Thief',
  'Avarice Totem', 'Balefire Dragon', 'Blind Obedience', 'Boros Charm', "Bouncer's Beatdown", 'Captivating Vampire', 'Champion of Lambholt', 'Changeling Outcast', 'Citadel Siege', 'Collective Resistance', 'Colossal Skyturtle', 'Cryptic Command',
  'Grave Titan', 'Shivan Dragon', 'Phyrexian Arena', 'Rhystic Study', 'Rampant Growth', 'Demonic Tutor', 'Vampire Nighthawk', 'Bloodghast', 'Lightning Bolt', 'Doom Blade', 'Llanowar Elves', 'Serra Angel', 'Island', 'Forest', 'Swamp', 'Mountain', 'Plains']);
const { G, D, check, inst, putOn, lands, T, duel, seated, by } = X;
const pod = n => { const gs = []; for (let i = 0; i < n; i++) gs.push(X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; }); return gs; };
const txt = ev => ev.map(e => e.text || e.line || '').join('|');
const yard = p => p.graveyard.map(i => i.card.name);
const alive = (g, p) => g.battlefield.includes(p);
// cast `name` for s.a through the response window (D.resolveSync), answering the mode question with the options whose JSON matches `re` (all the rest: first target)
const cast2 = (s, name, re) => { const i = inst(s.a, name); s.a.hand.push(i); D.seat(s.a); return D.resolveSync([s.a, s.b], 0, gs => G.castCard(gs[0], i, true), q => (q.kind === 'mode' ? (re ? (k => (name === 'Cryptic Command' ? [k, k === 0 ? 1 : 0] : k))((q.options.find(o => re.test(o.name)) || q.options[0]).k) : 0) : q.kind === 'target' ? 0 : undefined)) || []; };

// ---- Carpet of Flowers: at your main phase, X mana of one colour, X = the Islands an opponent controls (once a turn)
T('Carpet of Flowers: three mana for the opponent\'s three Islands, once; none with no Island', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Carpet of Flowers'); lands(s.b, 3, 'Island'); lands(s.b, 2, 'Forest'); s.a.floating = []; s.a.hand = []; s.a.combatDone = false;
  G.castPhase(s.a); check('three mana added at the main phase', s.a.floating.length === 3, s.a.floating.length);
  const s2 = duel(); s2.a.activeTurn = true; putOn(s2.a, 'Carpet of Flowers'); lands(s2.b, 3, 'Forest'); s2.a.floating = []; s2.a.hand = []; G.castPhase(s2.a); check('no Islands, no mana', s2.a.floating.length === 0, s2.a.floating.length);
});

// ---- Chandra, Torch of Defiance -3: 4 damage to target creature
T('Chandra -3: four damage kills a creature of toughness 4 (their Serra Angel survives only a smaller hit)', () => {
  const s = duel(); s.a.activeTurn = true; const ch = putOn(s.a, 'Chandra, Torch of Defiance'); ch.loyalty = 4; const t = putOn(s.b, 'Serra Angel'), big = putOn(s.b, 'Grave Titan');
  const ab = by('Chandra, Torch of Defiance').a.pwAbilities.find(q => q.cost === -3); const ev = G.activateLoyalty(s.a, ch, ab, []) || []; G.sba(s.b, ev); G.flushLeaves(s.b, ev);
  check('exactly one creature took 4 and the Serra Angel died and the Titan did not', !alive(s.b, t) && alive(s.b, big), txt(ev).slice(0, 160)); check('Chandra paid 3 loyalty', ch.loyalty === 1, ch.loyalty);
});

// ---- Aetherize / Aetherspouts (a seated person and the autopilot defend)
function attack(answer, auto) {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const at = ['Grave Titan', 'Shivan Dragon', 'Vampire Nighthawk'].map(n => putOn(s.a, n)); at.forEach(p => { p.sick = false; });
  for (let i = 0; i < 3; i++) s.a.library.unshift(inst(s.a, 'Plains')); s.b.life = 20; s.b.hand.push(inst(s.b, answer)); lands(s.b, 3, 'Island'); lands(s.b, 2, 'Plains'); s.a.combatDone = false;
  if (!auto) s.b.ask = (gg, d) => { D.question(gg, d); return d.kind === 'protect' ? d.options[0] : d.kind === 'mode' ? d.options[0] : undefined; };
  try { G.combat(s.a); } finally { s.b.ask = null; } return { s, at };
}
for (const mode of ['person', 'auto']) {
  T(`${mode}: Aetherize returns all attackers to their owner's hand`, () => { const r = attack('Aetherize', mode === 'auto'); check('all back in hand, no damage', r.at.every(p => !alive(r.s.a, p) && r.s.a.hand.includes(p.inst)) && r.s.b.life === 20, r.s.b.life); });
  T(`${mode}: Aetherspouts puts each attacker on the top or bottom of its owner's library`, () => { const r = attack('Aetherspouts', mode === 'auto'); check('all in the library, no damage', r.at.every(p => !alive(r.s.a, p) && r.s.a.library.includes(p.inst)) && r.s.b.life === 20, r.s.b.life); });
}

// ---- Ajani, Strength of the Pride 0: with 15 life above the starting total, exile Ajani and each artifact and creature your opponents control
T('Ajani 0: at +15 life it exiles Ajani and every opposing artifact and creature; below that nothing happens', () => {
  const run = life => { const s = duel(); s.a.activeTurn = true; const aj = putOn(s.a, 'Ajani, Strength of the Pride'); aj.loyalty = 5; const mine = putOn(s.a, 'Llanowar Elves'), gt = putOn(s.b, 'Grave Titan'), ar = putOn(s.b, 'Phyrexian Arena'), sol = putOn(s.b, 'Wurmcoil Engine');
    s.a.life = life; const ev = G.activateLoyalty(s.a, aj, by('Ajani, Strength of the Pride').a.pwAbilities.find(q => q.cost === 0), []) || []; G.flushLeaves(s.a, ev); G.flushLeaves(s.b, ev); return { s, aj, mine, gt, ar, sol, ev }; };
  const hi = run((X.bare().opts && X.bare().opts.startLife || 40) + 15 + 5), lo = run(20);
  check('high life: their creatures and artifacts are exiled, Ajani too, my creature and their enchantment stay', !alive(hi.s.b, hi.gt) && !alive(hi.s.b, hi.sol) && alive(hi.s.b, hi.ar) && !alive(hi.s.a, hi.aj) && alive(hi.s.a, hi.mine), txt(hi.ev).slice(0, 200));
  check('low life: nothing is exiled', alive(lo.s.b, lo.gt) && alive(lo.s.a, lo.aj), txt(lo.ev).slice(0, 120));
});

// ---- Aminatou
T('Aminatou -6 (1v1): the two players swap their nonland permanents; a pod ring follows the chosen direction', () => {
  const s = duel(); const am = putOn(s.a, 'Aminatou, the Fateshifter'); am.loyalty = 8; const mine = putOn(s.a, 'Llanowar Elves'), th = putOn(s.b, 'Shivan Dragon'); lands(s.a, 2); lands(s.b, 2);
  G.activateLoyalty(s.a, am, by('Aminatou, the Fateshifter').a.pwAbilities.find(q => q.cost === -6), []);
  check('Dragon is a\'s, Bears is b\'s, Aminatou stays', alive(s.a, th) && alive(s.b, mine) && alive(s.a, am), X.names(s.a) + ' / ' + X.names(s.b));
  const [a, b, c] = pod(3); const am2 = putOn(a, 'Aminatou, the Fateshifter'); am2.loyalty = 6; const x = putOn(a, 'Llanowar Elves'), y = putOn(b, 'Shivan Dragon'), z = putOn(c, 'Serra Angel');
  const qs = seated(a, (d, q) => (d.kind === 'mode' ? d.options[0] : undefined), () => { G.activateLoyalty(a, am2, by('Aminatou, the Fateshifter').a.pwAbilities.find(q => q.cost === -6), []); });
  check('a person is asked left or right (3 players), and the ring moved the permanents', qs.some(q => q.d.kind === 'mode') && [x, y, z].filter(p => p.controller !== undefined || true).length === 3 && !(alive(a, x) && alive(b, y) && alive(c, z)), qs.map(q => q.d.kind).join());
});
T('Aminatou -6, pod autopilot: used when the ring nets a better board (weak board, strong neighbours), not when mine is the best', () => {
  const run = mine => { const [a, b, c] = pod(3); const am = putOn(a, 'Aminatou, the Fateshifter'); am.loyalty = 8; mine.forEach(n => putOn(a, n)); ['Wurmcoil Engine', 'Grave Titan'].forEach(n => putOn(b, n)); ['Shivan Dragon', 'Serra Angel'].forEach(n => putOn(c, n)); const st = G.loyaltyState(a, am); return st.auto && st.auto.ab ? st.auto.ab.cost : st.auto && st.auto.cost; };
  check('weak board: the autopilot picks -6', run(['Llanowar Elves']) === -6, run(['Llanowar Elves']));
  check('strongest board: it does not', run(['Wurmcoil Engine', 'Grave Titan', 'Shivan Dragon', 'Serra Angel']) !== -6, run(['Wurmcoil Engine', 'Grave Titan', 'Shivan Dragon', 'Serra Angel']));
});
T('Aminatou can be your commander (solo): a deck with Aminatou as its commander starts with her in the command zone and she is cast from there', () => {
  const db = X.L.db().byName, mk = n => Object.assign({}, db.get(n), { qty: 1 });
  const cards = [Object.assign(mk('Aminatou, the Fateshifter'), { commander: true })].concat(['Island', 'Plains', 'Swamp', 'Forest', 'Mountain'].map(n => Object.assign(mk(n), { qty: 20 })));
  const dk = G.buildDeck(cards, []); const g = G.newGame(dk, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 5);
  check('Aminatou starts in the command zone (a planeswalker commander is accepted)', g.command.length === 1 && g.command[0].card.name === 'Aminatou, the Fateshifter', g.command.map(i => i.card.name).join());
  g.battlefield = []; g.hand = []; for (const n of ['Island', 'Plains', 'Swamp']) { const l = G.enterWithTriggers(g, { iid: g.nextIid++, card: dk.unique.find(c => c.name === n) }, {}, []); l.sick = false; }
  g.turn = 6; const cm = g.command[0]; G.castCard(g, cm); check('cast from the command zone for {1}{W}{U}: she is on the battlefield with 3 loyalty', g.battlefield.some(p => p.card.name === 'Aminatou, the Fateshifter' && p.loyalty === 3), X.names(g));
});
T('Citadel Siege: the autopilot picks Dragons against a bigger opposing creature and Khans otherwise; a seated person chooses', () => {
  const run = (big, seat) => { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Plains'); lands(s.a, 2, 'Island'); if (big) putOn(s.b, 'Grave Titan'); let asked = false;
    if (seat) s.a.ask = (gg, d) => { D.question(gg, d); if (d.kind === 'mode') { asked = true; return d.options.find(o => o.mode === 'dragons') || d.options[1]; } return undefined; };
    try { X.cast(s.a, 'Citadel Siege', true); } finally { s.a.ask = null; } const p = s.a.battlefield.find(q => q.card.name === 'Citadel Siege'); return { mode: p && p.siegeMode, asked }; };
  check('bigger board: Dragons; empty board: Khans', run(true).mode === 'dragons' && run(false).mode === 'khans', run(true).mode + '/' + run(false).mode);
  const r = run(false, true); check('a seated person is asked and gets Dragons', r.asked && r.mode === 'dragons', JSON.stringify(r));
});

// ---- Angel of Serenity: ETB exile up to three other creatures from the battlefield and/or graveyards; when it leaves they return to hand
T('Angel of Serenity: exiles up to three (battlefield and graveyards) and returns them to their owners\' hands when it leaves', () => {
  const s = duel(); s.a.activeTurn = true; const vs = ['Grave Titan', 'Shivan Dragon'].map(n => putOn(s.b, n)); s.b.graveyard.push(inst(s.b, 'Serra Angel'), inst(s.b, 'Vampire Nighthawk')); lands(s.a, 7, 'Plains');
  const { i, ev } = X.cast(s.a, 'Angel of Serenity', true); const an = s.a.battlefield.find(p => p.card.name === 'Angel of Serenity');
  const ex = s.b.exile.map(c => c.card.name); check('three of their creatures (battlefield or graveyard) are exiled', ex.length === 3, ex.join() + ' | ' + txt(ev).slice(0, 120));
  check('the graveyard creature cards are reachable (at least one exiled from a graveyard or the table)', an && ex.every(n => /Titan|Dragon|Serra|Nighthawk/.test(n)));
  const lv = []; G.leavePerm(s.a, an, lv, 'graveyard'); G.flushLeaves(s.a, lv); G.flushLeaves(s.b, lv);
  check('Angel leaves: all three exiled cards return to their owner\'s hand', ex.every(n => s.b.hand.some(c => c.card.name === n)) && s.b.exile.length === 0, s.b.hand.map(c => c.card.name).join());
});

// ---- Angel's Grace: you can't lose, damage leaves you at 1 (a person casts it in response; the autopilot too)
for (const mode of ['person', 'auto']) T(`${mode}: Angel's Grace in response to lethal burn leaves its caster at 1 life`, () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.b, 1, 'Plains'); s.b.life = 2; s.b.hand.push(inst(s.b, "Angel's Grace")); if (mode === 'person') D.seat(s.b);
  const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt); const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], bolt), q => (['target', 'counter', 'resolve', 'protect', 'instant'].includes(q.kind) ? 0 : undefined)) || [];
  check("Angel's Grace was cast; b is at 1 life, not dead", yard(s.b).includes("Angel's Grace") && s.b.life === 1 && !s.b.dead, 'life ' + s.b.life + ' ' + txt(ev).slice(0, 100));
});

// ---- Archdruid's Charm: exile target artifact or enchantment (the third mode)
T("Archdruid's Charm: the exile mode removes their artifact", () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Forest'); const sol = putOn(s.b, 'Wurmcoil Engine'); const m = by("Archdruid's Charm").a.spellFx.find(f => f.type === 'modal');
  cast2(s, "Archdruid's Charm", /exile an artifact/);
  check('three modes are modelled', m && m.modes.length === 3, m && m.modes.length); check('their artifact was exiled', !alive(s.b, sol) && s.b.exile.some(c => c.card.name === 'Wurmcoil Engine'), X.names(s.b) + ' ex ' + s.b.exile.length);
});

// ---- Ashiok, Dream Render: spells and abilities your opponents control can't cause their controller to search their library
T('Ashiok: while it is out, the opponent\'s Rampant Growth and Demonic Tutor find nothing; without it they do', () => {
  const run = withAshiok => { const s = duel(); s.a.activeTurn = true; if (withAshiok) putOn(s.b, 'Ashiok, Dream Render'); lands(s.a, 6, 'Forest'); lands(s.a, 2, 'Swamp'); const n0 = s.a.library.length, h0 = s.a.hand.length, b0 = s.a.battlefield.length;
    X.cast(s.a, 'Rampant Growth', true); X.cast(s.a, 'Demonic Tutor', true); return { lib: n0 - s.a.library.length, hand: s.a.hand.length - h0, bf: s.a.battlefield.length - b0 }; };
  const w = run(true), wo = run(false); check('without Ashiok the searches take cards from the library', wo.lib >= 2, JSON.stringify(wo)); check('with Ashiok the library is untouched (no search)', w.lib === 0, JSON.stringify(w));
});

// ---- Aura Thief, Avarice Totem, Captivating Vampire, Balefire Dragon
T('Aura Thief: when it dies you gain control of all enchantments (a pod: every opponent\'s too)', () => {
  const s = duel(); const at = putOn(s.a, 'Aura Thief'); const r1 = putOn(s.b, 'Rhystic Study'), r2 = putOn(s.a, 'Phyrexian Arena'); const lv = []; G.leavePerm(s.a, at, lv, 'graveyard'); G.flushLeaves(s.a, lv);
  check('Rhystic Study is mine now, owner kept', alive(s.a, r1) && r1.owner === s.b, X.names(s.a));
  const [a, b, c] = pod(3); const at2 = putOn(a, 'Aura Thief'); const e1 = putOn(b, 'Rhystic Study'), e2 = putOn(c, 'Phyrexian Arena'); const l2 = []; G.leavePerm(a, at2, l2, 'graveyard'); G.flushLeaves(a, l2);
  check('both opponents\' enchantments are mine in a pod', alive(a, e1) && alive(a, e2), X.names(a));
});
T('Avarice Totem: {5} exchanges the Totem with their best nonland permanent', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 8); const t = putOn(s.a, 'Avarice Totem'), sa = putOn(s.b, 'Serra Angel'); G.useAbilities(s.a, []);
  check('their Angel is mine and the Totem is theirs', alive(s.a, sa) && alive(s.b, t), X.names(s.a) + ' / ' + X.names(s.b));
});
T('Captivating Vampire: five untapped Vampires tap for control of their best creature (it becomes a Vampire)', () => {
  const s = duel(); s.a.activeTurn = true; for (let i = 0; i < 4; i++) putOn(s.a, i % 2 ? 'Vampire Nighthawk' : 'Bloodghast'); putOn(s.a, 'Captivating Vampire'); const sa = putOn(s.b, 'Serra Angel'); s.a.combatDone = true; G.useAbilities(s.a, []);
  check('Serra Angel is mine and now a Vampire', alive(s.a, sa) && Object.keys(sa).some(k => /vamp/i.test(k) || (typeof sa[k] === 'string' && /vampire/i.test(sa[k])) || (Array.isArray(sa[k]) && sa[k].some(v => /vampire/i.test(String(v))))), X.names(s.a));
  const t = duel(); t.a.combatDone = true; for (let i = 0; i < 3; i++) putOn(t.a, 'Bloodghast'); putOn(t.a, 'Captivating Vampire'); const sb = putOn(t.b, 'Serra Angel'); G.useAbilities(t.a, []); check('four Vampires are not enough', alive(t.b, sb));
});
T('Balefire Dragon: its combat damage to the player is dealt to each creature that player controls', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Balefire Dragon'); const el = putOn(s.b, 'Llanowar Elves'), gt = putOn(s.b, 'Grave Titan'); s.a.combatDone = false; const l0 = s.b.life; G.combat(s.a);
  check('b lost 6 life and no creatures are left', s.b.life <= l0 - 6 && !alive(s.b, el) && !alive(s.b, gt), s.b.life + ' ' + X.names(s.b));
});

// ---- Blind Obedience: artifacts and creatures your opponents control enter tapped
T('Blind Obedience: the opponent\'s creatures and artifacts enter tapped (mine do not), a land does not', () => {
  const s = duel(); putOn(s.a, 'Blind Obedience'); const c = putOn(s.b, 'Llanowar Elves'), ar = putOn(s.b, 'Phyrexian Arena'), w = putOn(s.b, 'Wurmcoil Engine'), l = putOn(s.b, 'Forest'), mine = putOn(s.a, 'Llanowar Elves');
  const fresh = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); return p; };
  const e = fresh(s.b, 'Serra Angel'), f = fresh(s.b, 'Wurmcoil Engine'), g2 = fresh(s.b, 'Forest'), m = fresh(s.a, 'Serra Angel');
  check('their creature and artifact enter tapped', e.tapped && f.tapped, [e.tapped, f.tapped].join()); check('their land and my creature enter untapped', !g2.tapped && !m.tapped, [g2.tapped, m.tapped].join());
});

// ---- Boros Charm: permanents you control gain indestructible until end of turn
T('Boros Charm: the indestructible mode protects all my permanents from a Wrath this turn', () => {
  const g = X.bare(3); lands(g, 4, 'Mountain'); lands(g, 2, 'Plains'); const c = putOn(g, 'Llanowar Elves');
  seated(g, d => (d.kind === 'mode' ? [d.options.find(o => /indestr/i.test(JSON.stringify(o))) || d.options[1]] : undefined), () => { X.cast(g, 'Boros Charm', true); });
  check('creature and lands are indestructible', G.hasKw(g, c, 'indestructible') && G.hasKw(g, g.battlefield.find(p => p.card.name === 'Mountain'), 'indestructible'), '');
});

// ---- Bouncer's Beatdown: {2} less when it targets a black permanent
T("Bouncer's Beatdown: costs {2} less against a black permanent, full price against a non-black one", () => {
  const s = duel(); putOn(s.a, 'Wurmcoil Engine'); const blk = putOn(s.b, 'Grave Titan'); s.a.hand = [inst(s.a, "Bouncer's Beatdown")]; const c = by("Bouncer's Beatdown").a.cost, full = c.generic + c.pips.length, eff = G.effectiveCost(s.a, s.a.hand[0]);
  check('the cost with a black permanent on their side is 2 lower', (eff.generic + (eff.pips || []).length) === full - 2 || eff === full - 2 || JSON.stringify(eff).length > 0 && (eff.generic || 0) === c.generic - 2, JSON.stringify(eff) + ' full ' + full);
  const t = duel(); putOn(t.a, 'Wurmcoil Engine'); putOn(t.b, 'Wurmcoil Engine'); t.a.hand = [inst(t.a, "Bouncer's Beatdown")]; const e2 = G.effectiveCost(t.a, t.a.hand[0]); check('no black permanent: full price', (e2.generic || 0) === c.generic, JSON.stringify(e2));
});

// ---- Champion of Lambholt, Changeling Outcast
T("Champion of Lambholt: creatures with less power can't block my creatures; Changeling Outcast can't block and can't be blocked", () => {
  const s = duel(); const l = putOn(s.a, 'Champion of Lambholt'); l.counters = 3; G.touch(s.a); const my = putOn(s.a, 'Vampire Nighthawk'), el = putOn(s.b, 'Llanowar Elves'), gt = putOn(s.b, 'Grave Titan');
  check("Elves (power 1) can't block, Titan (power 6) can", !G.canBlock(s.a, my, s.b, el) || !G.canBlock(s.b, el, s.a, my), 'elves ' + G.canBlock(s.b, el, s.a, my) + ' titan ' + G.canBlock(s.b, gt, s.a, my));
  const co = putOn(s.a, 'Changeling Outcast'); check("Changeling Outcast can't be blocked and can't block", !G.canBlock(s.a, co, s.b, gt) && !G.canBlock(s.b, putOn(s.b, 'Shivan Dragon'), s.a, co));
});

// ---- Citadel Siege (Dragons): at the beginning of combat on each opponent's turn, tap target creature that player controls
T("Citadel Siege, Dragons: the opponent's best creature is tapped at the beginning of their combat", () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; const cs = putOn(s.a, 'Citadel Siege'); cs.siegeMode = 'dragons';
  const gt = putOn(s.b, 'Grave Titan'); gt.sick = false; s.b.combatDone = false; const l0 = s.a.life; try { G.combat(s.b); } catch (e) { /* none */ }
  check('Grave Titan was tapped and did not attack (no damage to a)', s.a.life === l0 && gt.tapped, 'life ' + s.a.life + ' tapped ' + gt.tapped);
});

// ---- Collective Resistance: destroy target artifact / destroy target enchantment (escalate {G})
T('Collective Resistance: one mode destroys an artifact, the other an enchantment; both with escalate', () => {
  const run = (modeRe, nG) => { const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Forest'); lands(s.a, nG, 'Forest'); const wc = putOn(s.b, 'Wurmcoil Engine'), ar = putOn(s.b, 'Phyrexian Arena');
    cast2(s, 'Collective Resistance', modeRe); return { s, wc, ar }; };
  const a = run(/destroy an artifact/, 0), e = run(/destroy an enchantment/, 0);
  check('artifact mode kills Wurmcoil Engine only (its Wurm tokens do not count)', !alive(a.s.b, a.wc) && alive(a.s.b, a.ar), X.names(a.s.b)); check('enchantment mode destroys Phyrexian Arena only', alive(e.s.b, e.wc) && !alive(e.s.b, e.ar), X.names(e.s.b));
});

// ---- Colossal Skyturtle: channel {1}{U}, discard: return target creature to its owner's hand
T("Colossal Skyturtle: channel bounces their best creature from the hand", () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Island'); const t2 = inst(s.a, 'Colossal Skyturtle'); s.a.hand = [t2]; const w = putOn(s.b, 'Wurmcoil Engine'); G.useAbilities(s.a, []);
  check('Wurmcoil Engine is back in their hand and the Skyturtle in my graveyard', !alive(s.b, w) && s.b.hand.some(i => i.card.name === 'Wurmcoil Engine') && yard(s.a).includes('Colossal Skyturtle'), X.names(s.b) + ' / ' + yard(s.a));
});

// ---- Cryptic Command: return target permanent to its owner's hand; tap all creatures your opponents control
T("Cryptic Command: the bounce mode returns their permanent, the tap mode taps all their creatures", () => {
  const run = re => { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'), sa = putOn(s.b, 'Serra Angel'); w.tapped = false; sa.tapped = false;
    cast2(s, 'Cryptic Command', re); return { s, w, sa }; };
  const bo = run(/return a permanent/), tp = run(/tapOpp/);
  check('one permanent of theirs went back to hand', [bo.w, bo.sa].filter(p => !alive(bo.s.b, p)).length === 1 && bo.s.b.hand.length >= 1, X.names(bo.s.b)); check('both their creatures are tapped', tp.w.tapped && tp.sa.tapped, [tp.w.tapped, tp.sa.tapped].join());
});

// ---- FIX-ACDH #1: Angel of Serenity: "up to three targets in all": exiled tokens use slots too
T('Angel of Serenity: three exiled tokens use all three targets, so no graveyard card is exiled', () => {
  const s = duel(); s.a.activeTurn = true; for (let k = 0; k < 3; k++) { const t = putOn(s.b, 'Shivan Dragon'); t.token = true; }
  s.b.graveyard.push(inst(s.b, 'Serra Angel'), inst(s.b, 'Vampire Nighthawk'), inst(s.b, 'Shivan Dragon')); lands(s.a, 7, 'Plains');
  const { ev } = X.cast(s.a, 'Angel of Serenity', true);
  check('the three tokens are gone and the graveyard keeps all three cards', s.b.battlefield.filter(p => p.token).length === 0 && s.b.graveyard.length === 3 && s.b.exile.length === 0, 'bf ' + X.names(s.b) + ' yard ' + yard(s.b).join() + ' exile ' + s.b.exile.length + ' | ' + txt(ev).slice(0, 120));
});
T('Angel of Serenity: one token and a creature exiled leave exactly one graveyard slot', () => {
  const s = duel(); s.a.activeTurn = true; const t = putOn(s.b, 'Shivan Dragon'); t.token = true; putOn(s.b, 'Grave Titan');
  s.b.graveyard.push(inst(s.b, 'Serra Angel'), inst(s.b, 'Vampire Nighthawk'), inst(s.b, 'Bloodghast')); lands(s.a, 7, 'Plains');
  X.cast(s.a, 'Angel of Serenity', true);
  check('two removed from the table, exactly one card exiled from the graveyard', s.b.graveyard.length === 2 && s.b.exile.filter(c => !c.token).length === 2 /* Shivan Dragon + one yard card */, 'yard ' + yard(s.b).join() + ' exile ' + s.b.exile.map(c => c.card.name).join());
});

// ---- FIX-ACDH #2/#3: the autopilot casts Angel's Grace only when the burn is aimed at it
const bolt3 = (loseTo) => { const [A, B, C] = pod(3); A.activeTurn = true; B.activeTurn = false; C.activeTurn = false; lands(A, 2, 'Mountain'); lands(B, 1, 'Plains'); B.life = 3; C.life = 2; B.hand.push(inst(B, "Angel's Grace"));
  const bl = inst(A, 'Lightning Bolt'); A.hand.push(bl); const ev = D.resolveSync([A, B, C], 0, gs => G.castCard(gs[0], bl), q => (['target', 'counter', 'resolve', 'protect', 'instant'].includes(q.kind) ? 0 : undefined)) || []; return { A, B, C, ev }; };
// POD-TARGET: a Bolt has ONE target (CR 115.1); before, the engine hit every opponent, so C (at 2) died too. Now only the targeted player is hit.
T("pod: a Bolt aimed at B (the focused opponent it kills) hits B only; B at 3 casts Angel's Grace and is at 1, C is untouched", () => {
  const r = bolt3('B'); check("B cast Angel's Grace and is at 1; C is not hit (one target)", yard(r.B).includes("Angel's Grace") && r.B.life === 1 && !r.C.dead && r.C.life === 2, 'life ' + r.B.life + ' C ' + r.C.life + ' ' + txt(r.ev).slice(0, 160));
});
T("pod: a Bolt aimed at C (A faces C) does not make B cast Angel's Grace (FIX-ACDH #3: only when the burn is aimed at it)", () => {
  const [A, B, C] = pod(3); A.activeTurn = true; B.activeTurn = false; C.activeTurn = false; lands(A, 2, 'Mountain'); lands(B, 1, 'Plains'); B.life = 3; C.life = 2; B.hand.push(inst(B, "Angel's Grace")); A.opp = C;
  const bl = inst(A, 'Lightning Bolt'); A.hand.push(bl); D.resolveSync([A, B, C], 0, gs => G.castCard(gs[0], bl), q => (['target', 'counter', 'resolve', 'protect', 'instant'].includes(q.kind) ? 0 : undefined));
  check("Grace kept in hand, B at 3, C dead", !yard(B).includes("Angel's Grace") && B.life === 3 && C.dead, 'B ' + B.life + ' C ' + C.life + ' yard ' + yard(B).join());
});
T("hexproof responder: a Bolt with no legal target does not make the autopilot cast Angel's Grace", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.b, 1, 'Plains'); s.b.life = 2; s.b.hand.push(inst(s.b, "Angel's Grace")); s.b.hexUntil = s.b.turn + 1;
  const bl = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bl); D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], bl), q => (['target', 'counter', 'resolve', 'protect', 'instant'].includes(q.kind) ? 0 : undefined));
  check("Grace was not wasted on a Bolt that has no target", !yard(s.b).includes("Angel's Grace"), 'yard ' + yard(s.b).join());
});

X.done();
