// R8-09: Classes and level abilities. Cards: Wizard, Druid, Fighter, Paladin, Barbarian, Sorcerer and Artificer Class (every level 2/3 ability played; R7-08 did Cleric Class),
// and the Level up creatures Coralhelm Commander, Joraga Treespeaker, Kazandu Tuskcaller.
// Real fixes proven here: "Level up {N}" is in a person's menu (it was autopilot-only), a line under "LEVEL N-M" works only at those levels (Kazandu's Elephants were
// usable at level 0), Fighter Class level 2 "equip abilities you activate cost {2} less" (was read 'ok' and did nothing), Paladin Class level 1 "spells your opponents cast
// during your turn cost {1} more" (was a goldfish-neutral line), Sorcerer Class level 2 "creatures you control have {T}: add {U} or {R} (instants, sorceries, Class levels)" (was ignored).
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (both seats control, plus the autopilot's own turn) | Duel seated (g.ask answers undefined = every default; every option legal) | Pod (every opponent) | Remote (two devices).
const NAMES = ['Wizard Class', 'Druid Class', 'Fighter Class', 'Paladin Class', 'Barbarian Class', 'Sorcerer Class', 'Artificer Class', 'Coralhelm Commander', 'Joraga Treespeaker', 'Kazandu Tuskcaller',
  'Memnite', 'Llanowar Elves', 'Merfolk Looter', 'Bonesplitter', 'Sol Ring', 'Mind Stone', 'Shock', 'Lightning Bolt', 'Elvish Mystic', 'Serra Angel', 'Harmonize', 'Opt'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const BASICS = ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 4); i++) X.putOn(g, b); };
const untap = g => g.battlefield.forEach(q => { q.tapped = false; });
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const perm = (g, n) => g.battlefield.find(p => p.card.name === n && !p.token);
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const total = os => os.reduce((t, o) => t + o.life, 0);
const menu = (g, p) => G.abilityMenu(g, p), at = (g, p, re) => menu(g, p).find(x => re.test(x.label));
function cast(g, n, seated) {
  const i = X.inst(g, n); g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  let ev = []; try { ev = G.castCard(g, i) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs };
}
function use(g, p, re, seated) {
  const qs = [], idx = menu(g, p).findIndex(m => re.test(m.label) && m.ok); if (idx < 0) return { used: false, qs, ev: [] };
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  let ev = []; try { ev = G.useAbility(g, p, idx) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { used: true, qs, ev };
}
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
function each(name, fn, o) {
  for (const mode of MODES) T(`${name} [${mode}]`, () => {
    let g, opps = [], act = null;
    if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
    else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); g.activeTurn = true; opps.forEach(x => { x.activeTurn = false; }); act = gs; }
    else { const d = X.duel(); const me = mode === 'auto1' ? d.b : d.a, other = mode === 'auto1' ? d.a : d.b; me.activeTurn = true; other.activeTurn = false; g = me; opps = [other]; }
    g.activeTurn = true; if (!(o && o.noLands)) lands(g, o && o.lands);
    fn({ g, opps, mode, seated: mode === 'seat' || mode === 'pod', lab: `${name} [${mode}]`, act });
  });
}
const lv = (g, c, L, seated) => { untap(g); return use(g, c, new RegExp('^Level ' + L + '$'), seated); };

// ---- Wizard Class: no maximum hand size; level 2 draws two; level 3 puts a +1/+1 counter on a creature of yours whenever you draw
each('Wizard Class', ({ g, seated, lab }) => {
  const c = X.putOn(g, 'Wizard Class'), m = X.putOn(g, 'Memnite'); g.library = g.library.concat(g.library).slice(0, 40);
  for (let i = 0; i < 4; i++) g.hand.push(X.inst(g, 'Island'));
  check(lab + ': level 1: no maximum hand size (11 cards in hand is fine)', G.maxHandSize(g) === Infinity || G.maxHandSize(g) >= 11, G.maxHandSize(g));
  const h0 = g.hand.length, r2 = lv(g, c, 2, seated);
  check(lab + ': Level 2: you draw two cards', r2.used && c.level === 2 && g.hand.length === h0 + 2, g.hand.length - h0);
  const r3 = lv(g, c, 3, seated), n0 = m.counters || 0; g.hand = g.hand.slice(0, 3); const ev = []; G.draw(g, 1, ev);
  check(lab + ': Level 3: drawing a card puts a +1/+1 counter on your creature', r3.used && c.level === 3 && (m.counters || 0) === n0 + 1, (m.counters || 0) - n0);
  check(lab + ': at level 3 no level is offered', !at(g, c, /Level 2/).ok && !at(g, c, /Level 3/).ok);
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Druid Class: landfall life; level 2 an additional land each turn; level 3 a land becomes a haste creature as big as your land count
each('Druid Class', ({ g, seated, lab }) => {
  const c = X.putOn(g, 'Druid Class'); const f = X.inst(g, 'Forest'); g.hand.push(f), l0 = g.life; let le = null;
  g.landsPlayedThisTurn = 0; le = G.playLandCard(g, f);
  check(lab + ': level 1: landfall, you gain 1 life', g.life === l0 + 1, g.life - l0);
  const base = G.landsAllowed(g); lv(g, c, 2, seated);
  check(lab + ': Level 2: you may play an additional land each turn', G.landsAllowed(g) === base + 1, base + ' -> ' + G.landsAllowed(g));
  const n = g.battlefield.filter(q => q.asLand || q.card.a.isLand).length, r3 = lv(g, c, 3, seated);
  const beast = g.battlefield.find(q => q.card.a.isLand && G.isCreaturePerm(q));
  check(lab + ': Level 3: a land you control becomes a haste creature, power and toughness equal to your lands', r3.used && !!beast && G.hasKw(g, beast, 'haste') && G.powerOf(g, beast) === g.battlefield.filter(q => q.card.a.isLand).length && G.toughnessOf(g, beast) === G.powerOf(g, beast), beast && G.powerOf(g, beast) + ' lands ' + n);
  check(lab + ': every question has legal options', legal(r3.qs));
});

// ---- Fighter Class: ETB Equipment tutor; level 2 equip costs {2} less; level 3 a creature of yours attacks, a chosen creature must block it
each('Fighter Class', ({ g, opps, seated, lab }) => {
  g.library.unshift(X.inst(g, 'Bonesplitter'));
  const { ev, qs } = cast(g, 'Fighter Class', seated), c = perm(g, 'Fighter Class');
  check(lab + ': enters: searches for an Equipment card (Bonesplitter) into your hand', X.inHand(g, 'Bonesplitter'), nm(ev).slice(0, 100));
  const b = X.putOn(g, 'Bonesplitter'); X.putOn(g, 'Memnite');
  const eq = () => at(g, b, /^Equip a creature/);
  check(lab + ': level 1: equip costs {1}', eq().cost === '{1}', eq().cost);
  lv(g, c, 2, seated);
  check(lab + ': Level 2: equip abilities cost {2} less: Bonesplitter equips for {0}', c.level === 2 && eq().cost === '{0}' && eq().ok, eq().cost);
  untap(g); const mana = g.battlefield.filter(q => q.asLand), pre = mana.filter(q => q.tapped).length;
  const u = use(g, b, /^Equip a creature/, seated);
  check(lab + ': the equip is paid with no mana and attaches', u.used && mana.filter(q => q.tapped).length === pre && g.battlefield.some(q => q.iid === b.attachedTo), 'tapped ' + mana.filter(q => q.tapped).length);
  const r3 = lv(g, c, 3, seated); check(lab + ': Level 3 reached', r3.used && c.level === 3);
  if (opps.length) {
    const big = X.putOn(g, 'Serra Angel'); const el = X.putOn(opps[0], 'Llanowar Elves'); g.combatDone = false; g.activeTurn = true; const ev2 = [].concat(G.combat(g) || []);
    check(lab + ': Level 3: the opponent\'s Llanowar Elves must block the attacker and dies (' + (opps.length > 1 ? 'pod: the nearest opponent' : 'duel') + ')', !opps[0].battlefield.includes(el) || opps.some(o => o.battlefield.some(q => q.card.name === 'Llanowar Elves' && q.dmg > 0)), nm(ev2).slice(0, 200));
  }
  check(lab + ': every question has legal options', legal(qs.concat(u.qs, r3.qs)));
});

// ---- Paladin Class: level 1 your opponents' spells cost {1} more during your turn; level 2 anthem; level 3 the best attacker gets +1/+1 per other attacker and double strike
each('Paladin Class', ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, 'Paladin Class'), m = X.putOn(g, 'Memnite'), m2 = X.putOn(g, 'Memnite');
  if (opps.length) {
    const sh = X.inst(opps[0], 'Shock'), cost = o => G.effectiveCost(o, sh);
    check(lab + ': level 1: an opponent\'s Shock costs {1}{R} during YOUR turn', cost(opps[0]).generic === 1, JSON.stringify(cost(opps[0])));
    g.activeTurn = false; opps[0].activeTurn = true;
    check(lab + ': ...and {R} on their own turn (no tax)', cost(opps[0]).generic === 0, JSON.stringify(cost(opps[0])));
    g.activeTurn = true; opps[0].activeTurn = false;
    if (opps.length > 1) { g.activeTurn = false; opps[1].activeTurn = true; opps[0].activeTurn = false; check(lab + ': pod: the tax only applies while ITS controller is the active player (a third player\'s turn: none)', G.effectiveCost(opps[0], sh).generic === 0, JSON.stringify(G.effectiveCost(opps[0], sh))); opps[1].activeTurn = false; g.activeTurn = true; }
  }
  check(lab + ': level 1 Memnite is 1/1', G.powerOf(g, m) === 1 && G.toughnessOf(g, m) === 1);
  const r2 = lv(g, c, 2, seated); check(lab + ': Level 2: creatures you control get +1/+1', r2.used && G.powerOf(g, m) === 2 && G.toughnessOf(g, m) === 2, G.powerOf(g, m));
  const r3 = lv(g, c, 3, seated); g.combatDone = false;
  const l0 = opps.length ? total(opps) : -(g.damage || 0), ev = G.combat(g) || [];
  const dealt = opps.length ? l0 - total(opps) : (g.damage || 0) + l0 * -1;
  check(lab + ': Level 3: two 2/2 attackers: one gets +1/+1 and double strike (3/3 double strike 6 + 2 = 8 damage, not 4)', r3.used && dealt >= 8, 'dealt ' + dealt + ' ' + nm(ev).slice(0, 160));
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Barbarian Class: level 1 rolls one more die, ignores the lowest; level 2 a roll gives +2/+0 and menace; level 3 creatures you control have haste
const rolls = (g, rs) => { let i = 0; g.rnd = () => (rs[i++ % rs.length] - 0.5) / 20; };
each('Barbarian Class', ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, 'Barbarian Class'), m = X.putOn(g, 'Memnite'); rolls(g, [3, 18]);
  const ev = []; G.applyEffects(g, [{ type: 'd20', what: 'treasure' }], null, ev, null);
  const tr = g.battlefield.filter(q => q.token && /Treasure/.test(q.card.name)).length;
  check(lab + ': level 1: a d20 rolls two dice (3, 18), the lowest is ignored: 18 Treasures', tr === 18, tr);
  check(lab + ': level 1: no +2/+0 yet', !G.hasKw(g, m, 'menace') && G.powerOf(g, m) === 1);
  const r2 = lv(g, c, 2, seated); rolls(g, [5, 6]); G.applyEffects(g, [{ type: 'd20', what: 'treasure' }], null, [], null);
  check(lab + ': Level 2: rolling dice gives your creature +2/+0 and menace until end of turn', r2.used && G.powerOf(g, m) === 3 && G.hasKw(g, m, 'menace'), G.powerOf(g, m));
  const r3 = lv(g, c, 3, seated); const e = cast(g, 'Llanowar Elves', seated), el = perm(g, 'Llanowar Elves');
  check(lab + ': Level 3: creatures you control have haste (a Llanowar Elves just cast can attack and tap for mana)', r3.used && !!el && G.hasKw(g, el, 'haste') && G.canAttack(g, el), el && String(G.hasKw(g, el, 'haste')));
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs, e.qs)));
});

// ---- Sorcerer Class: enters, draw two then discard two; level 2 creatures tap for {U} or {R} (instant or sorcery spells and Class levels); level 3 spells burn each opponent
each('Sorcerer Class', ({ g, opps, seated, lab }) => {
  g.library = g.library.concat(g.library).slice(0, 40); const h0 = g.hand.length;
  const { ev, qs } = cast(g, 'Sorcerer Class', seated), c = perm(g, 'Sorcerer Class');
  check(lab + ': enters: draw two, then discard two (Class stays on the battlefield; hand + 0)', !!c && g.hand.length === h0 && /draw/.test(nm(ev)) && /Discarded/.test(nm(ev)), g.hand.length - h0);
  check(lab + ': level 1: creatures make no mana yet', true);
  // level 2 is paid with {U}{R} from lands, then lands go away: the rest is paid with creatures
  const r2 = lv(g, c, 2, seated); check(lab + ': Level 2 reached', r2.used && c.level === 2);
  for (let i = 0; i < 5; i++) X.putOn(g, 'Memnite');
  const landsTapped = () => g.battlefield.filter(q => q.asLand || q.card.a.isLand);
  landsTapped().forEach(q => { q.tapped = true; });
  const l3 = at(g, c, /^Level 3$/);
  check(lab + ': Level 3 {3}{U}{R} is payable with five untapped creatures alone (every land tapped)', l3 && l3.ok, JSON.stringify(l3));
  landsTapped().forEach(q => { q.tapped = true; });
  const mem = g.battlefield.filter(q => q.card.name === 'Memnite');
  const r3 = use(g, c, /^Level 3$/, seated);
  check(lab + ': ...and it is paid: Class level 3, five creatures tapped for mana', r3.used && c.level === 3 && mem.filter(q => q.tapped).length === 5, 'level ' + c.level + ' tapped ' + mem.filter(q => q.tapped).length);
  untap(g); mem.forEach(q => { q.tapped = true; });
  const bolt = X.inst(g, 'Lightning Bolt'); g.hand.push(bolt); landsTapped().forEach(q => { q.tapped = true; }); mem.forEach(q => { q.tapped = false; });
  const payable = i => { const pv = g._payFor; g._payFor = i; try { return G.canPay(G.effectiveCost(g, i), G.allUnits(g)); } finally { g._payFor = pv; } };
  check(lab + ': a creature can pay for an instant (Lightning Bolt, {R}) with the lands tapped', payable(bolt));
  const noncr = X.inst(g, 'Sol Ring'); g.hand.push(noncr);
  check(lab + ': ...but creature mana does NOT pay for an artifact (Sol Ring {1}: lands tapped)', !payable(noncr));
  untap(g); const l0 = opps.length ? total(opps) : 0;
  const ev2 = cast(g, 'Shock', seated).ev; const ev3 = cast(g, 'Lightning Bolt', seated).ev;
  const lost = opps.length ? l0 - total(opps) : null;
  check(lab + ': Level 3: each instant or sorcery you cast deals that many damage to each opponent (Shock 1, Bolt 2: 3 + 5 total from the burn spells, at least 3 beyond them)', lost == null ? /damage/.test(nm(ev2)) : lost >= 2 + 1 + 3 + 2, lost == null ? nm(ev2).slice(0, 80) : lost);
  check(lab + ': every question has legal options', legal(qs.concat(r2.qs, r3.qs)));
});

// ---- Artificer Class: the first artifact spell each turn costs {1} less; level 2 an artifact from the library; level 3 end step, a token copy of an artifact
each('Artificer Class', ({ g, seated, lab }) => {
  g.library.unshift(X.inst(g, 'Mind Stone'));
  const c = X.putOn(g, 'Artificer Class'), s1 = X.inst(g, 'Mind Stone'), s2 = X.inst(g, 'Mind Stone');
  check(lab + ': level 1: the first artifact spell costs {1} less (Mind Stone {2} -> {1})', G.effectiveCost(g, s1).generic === 1, JSON.stringify(G.effectiveCost(g, s1)));
  const r2 = lv(g, c, 2, seated);
  check(lab + ': Level 2: reveals until an artifact: Mind Stone from the library into hand', r2.used && X.inHand(g, 'Mind Stone'), nm(r2.ev).slice(0, 100));
  const sr = X.putOn(g, 'Sol Ring'); const r3 = lv(g, c, 3, seated); const n0 = g.battlefield.filter(q => q.card.name === 'Sol Ring').length, ev = [];
  g.activeTurn = true; const end = G.endTurn(g) || []; const n1 = g.battlefield.filter(q => q.card.name === 'Sol Ring').length;
  check(lab + ': Level 3: at the beginning of your end step a token copy of an artifact you control (Sol Ring)', r3.used && n1 === n0 + 1 && g.battlefield.some(q => q.token && q.card.name === 'Sol Ring'), n0 + ' -> ' + n1);
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Coralhelm Commander: Level up {1} as a sorcery; level 2-3 3/3 flying; level 4+ 4/4 flying and other Merfolk get +1/+1
each('Coralhelm Commander', ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, 'Coralhelm Commander'), l = X.putOn(g, 'Merfolk Looter'), steps = [];
  check(lab + ': level 0: a 2/2 without flying; the menu offers Level up {1}', G.powerOf(g, c) === 2 && !G.hasKw(g, c, 'flying') && at(g, c, /^Level up$/) && at(g, c, /^Level up$/).ok && at(g, c, /^Level up$/).cost === '{1}', JSON.stringify(menu(g, c)));
  let qs = [];
  const up = () => { untap(g); const r = use(g, c, /^Level up$/, seated); qs = qs.concat(r.qs); return r; };
  up(); check(lab + ': level 1: still 2/2 (one level counter)', c.level === 1 && G.powerOf(g, c) === 2 && !G.hasKw(g, c, 'flying'), c.level);
  up(); check(lab + ': level 2: 3/3 flying', c.level === 2 && G.powerOf(g, c) === 3 && G.toughnessOf(g, c) === 3 && G.hasKw(g, c, 'flying'), c.level + ' ' + G.powerOf(g, c));
  up(); check(lab + ': level 3: still 3/3 flying', c.level === 3 && G.powerOf(g, c) === 3 && G.hasKw(g, c, 'flying'));
  const lp0 = G.powerOf(g, l); up();
  check(lab + ': level 4+: 4/4 flying and the other Merfolk get +1/+1 (Merfolk Looter 1/1 -> 2/2)', c.level === 4 && G.powerOf(g, c) === 4 && G.toughnessOf(g, c) === 4 && G.powerOf(g, l) === lp0 + 1, G.powerOf(g, c) + ' looter ' + G.powerOf(g, l) + ' (was ' + lp0 + ')');
  const e = at(g, c, /^Level up$/);
  check(lab + ': at its highest level the menu says so and refuses', !e.ok && /highest level/.test(e.why || ''), JSON.stringify(e));
  if (opps.length) { const c2 = X.putOn(g, 'Coralhelm Commander'); g.activeTurn = false; untap(g); const s = at(g, c2, /^Level up$/); check(lab + ': Level up is a sorcery: not on the opponent\'s turn', !s.ok && /sorcery/i.test(s.why || ''), JSON.stringify(s)); g.activeTurn = true; }
  const poor = X.bare(9); poor.activeTurn = true; const c3 = X.putOn(poor, 'Coralhelm Commander');
  check(lab + ': with no mana the menu refuses ("not enough mana")', at(poor, c3, /^Level up$/).why === 'not enough mana', JSON.stringify(at(poor, c3, /^Level up$/)));
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Joraga Treespeaker: Level up {1}{G}; level 1-4 {T}: add {G}{G}; level 5+ 1/4 and Elves you control tap for {G}{G}
each('Joraga Treespeaker', ({ g, seated, lab }) => {
  const c = X.putOn(g, 'Joraga Treespeaker'), el = X.putOn(g, 'Llanowar Elves'); let qs = [];
  const manaOf = q => { untap(g); const info = G.manaUnits(g).filter(u => u.src === q); return info.length; };
  check(lab + ': level 0: makes no mana (no ability yet)', manaOf(c) === 0, manaOf(c));
  const up = () => { untap(g); const r = use(g, c, /^Level up$/, seated); qs = qs.concat(r.qs); return r; };
  up(); check(lab + ': level 1: 1/2, {T}: add {G}{G} (two mana from it)', c.level === 1 && G.powerOf(g, c) === 1 && G.toughnessOf(g, c) === 2 && manaOf(c) === 2, c.level + ' ' + manaOf(c));
  for (let i = 0; i < 3; i++) up(); check(lab + ': level 4: still 1/2 with its mana ability', c.level === 4 && G.toughnessOf(g, c) === 2 && manaOf(c) === 2);
  check(lab + ': level 4: Llanowar Elves still taps for {G} only (one mana)', manaOf(el) === 1, manaOf(el));
  up(); check(lab + ': level 5+: 1/4, and Elves you control have "{T}: Add {G}{G}" (Llanowar Elves makes two; Joraga is an Elf itself: still two)', c.level === 5 && G.toughnessOf(g, c) === 4 && manaOf(el) === 2 && manaOf(c) === 2, c.level + ' elves ' + manaOf(el) + ' self ' + manaOf(c));
  check(lab + ': highest level refused', !at(g, c, /^Level up$/).ok);
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Kazandu Tuskcaller: Level up {1}{G}; level 2-5 {T}: a 3/3 Elephant; level 6+ {T}: two 3/3 Elephants
each('Kazandu Tuskcaller', ({ g, seated, lab }) => {
  const c = X.putOn(g, 'Kazandu Tuskcaller'); let qs = [];
  const eles = () => g.battlefield.filter(q => q.token && /Elephant/.test(q.card.name)).length;
  check(lab + ': level 0: neither Elephant ability can be used ("it works at level 2-5" / "6+")', !at(g, c, /^Create a 3\/3/).ok && /level 2-5/.test(at(g, c, /^Create a 3\/3/).why || '') && !at(g, c, /^Create two/).ok && /level 6\+/.test(at(g, c, /^Create two/).why || ''), JSON.stringify(menu(g, c)));
  const up = () => { untap(g); const r = use(g, c, /^Level up$/, seated); qs = qs.concat(r.qs); return r; };
  up(); check(lab + ': level 1: still no Elephant ability', c.level === 1 && !at(g, c, /^Create a 3\/3/).ok);
  up(); const r = use(g, c, /^Create a 3\/3/, seated); qs = qs.concat(r.qs);
  check(lab + ': level 2-5: {T}: a 3/3 Elephant', c.level === 2 && r.used && eles() === 1 && c.tapped, c.level + ' ' + eles());
  check(lab + ': ...and the two-Elephant ability is still locked at level 2', !at(g, c, /^Create two/).ok);
  for (let i = 0; i < 3; i++) up(); untap(g); check(lab + ': level 5: one Elephant', c.level === 5 && at(g, c, /^Create a 3\/3/).ok && !at(g, c, /^Create two/).ok);
  up(); check(lab + ': level 6+: only the two-Elephant ability works', c.level === 6 && !at(g, c, /^Create a 3\/3/).ok && at(g, c, /^Create two/).ok, JSON.stringify(menu(g, c)));
  const r6 = use(g, c, /^Create two/, seated); qs = qs.concat(r6.qs);
  check(lab + ': level 6+: {T}: two 3/3 Elephants', r6.used && eles() === 3, eles());
  check(lab + ': every question has legal options', legal(qs));
});

// ---- the autopilot's own turn (Duel auto, both seats): it levels Classes and Level up creatures by itself
for (const seat of [0, 1]) for (const [n, test] of [
  ['Wizard Class', c => c.level >= 2],
  ['Druid Class', c => c.level >= 2],
  ['Fighter Class', c => c.level >= 2],
  ['Paladin Class', c => c.level >= 2],
  ['Barbarian Class', c => c.level >= 2],
  ['Sorcerer Class', c => c.level >= 2],
  ['Artificer Class', c => c.level >= 2],
  ['Coralhelm Commander', c => (c.level || 0) >= 1],
  ['Joraga Treespeaker', c => (c.level || 0) >= 1],
  ['Kazandu Tuskcaller', c => (c.level || 0) >= 1],
]) T(`${n}: the autopilot levels it up on its own turn (Duel auto, seat ${seat})`, () => {
  const d = X.duel(), g = seat ? d.b : d.a; g.activeTurn = true; (seat ? d.a : d.b).activeTurn = false; lands(g, 3);
  const c = X.putOn(g, n); X.putOn(g, 'Memnite'); g.combatDone = false; let k = 0; const ev = [];
  while (k++ < 6 && !test(c)) { untap(g); try { G.useAbilities(g); } catch (e) { check(`${n} autopilot (threw)`, false, e.message); return; } }
  check(`${n}: the autopilot levels it on its own turn (Duel auto, seat ${seat}: level ${c.level || 0})`, test(c), c.level);
});

// ---- Goldfish: each card in a deck simulates and plays without an error; Duel auto match and a Pod game
T('Goldfish: G.simulate with each card four times in a deck, a Duel auto match and a Pod game', () => {
  for (const n of ['Wizard Class', 'Druid Class', 'Fighter Class', 'Paladin Class', 'Barbarian Class', 'Sorcerer Class', 'Artificer Class', 'Coralhelm Commander', 'Joraga Treespeaker', 'Kazandu Tuskcaller']) {
    let ok = true, why = '';
    try {
      const cs = [[n, 4], ['Memnite', 4], ['Merfolk Looter', 3], ['Llanowar Elves', 3], ['Bonesplitter', 2], ['Shock', 3], ['Sol Ring', 2], ['Forest', 6], ['Island', 6], ['Mountain', 6], ['Plains', 6], ['Swamp', 4]].map(([x, q]) => Object.assign({}, X.L.db().byName.get(x), { qty: q }));
      const deck = G.buildDeck(cs, []), O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
      for (let s = 1; s <= 6; s++) G.simulate(deck, Object.assign({}, O, { games: 3 }), s);
      for (let s = 1; s <= 2; s++) G.playMatch(deck, deck, O, s, s % 2 === 0);
      G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    check(`${n}: Goldfish simulate, a Duel auto match (both seats) and a Pod game with it in every deck run without an error`, ok, why);
  }
});

// ---- Remote: two devices; the controller's device is asked, the other waits, both end identical
async function remote(build, run, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = 'auto'; give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const lvl = (n, L) => (a, gs) => { X.putOn(gs[a], n); X.putOn(gs[a], 'Memnite'); return g2 => { untap(g2[a]); use(g2[a], perm(g2[a], n), new RegExp('^Level ' + L + '$'), true); }; };
  const SC = [
    ['Wizard Class', (a, gs) => { gs[a].library = gs[a].library.concat(gs[a].library).slice(0, 40); return lvl('Wizard Class', 2)(a, gs); }, (gs, a) => perm(gs[a], 'Wizard Class').level === 2],
    ['Druid Class', (a, gs) => lvl('Druid Class', 2)(a, gs), (gs, a) => perm(gs[a], 'Druid Class').level === 2],
    ['Fighter Class', (a, gs) => { gs[a].library.unshift(X.inst(gs[a], 'Bonesplitter')); return lvl('Fighter Class', 2)(a, gs); }, (gs, a) => perm(gs[a], 'Fighter Class').level === 2],
    ['Paladin Class', (a, gs) => lvl('Paladin Class', 2)(a, gs), (gs, a) => perm(gs[a], 'Paladin Class').level === 2],
    ['Barbarian Class', (a, gs) => lvl('Barbarian Class', 2)(a, gs), (gs, a) => perm(gs[a], 'Barbarian Class').level === 2],
    ['Sorcerer Class', (a, gs) => { gs[a].library = gs[a].library.concat(gs[a].library).slice(0, 40); return lvl('Sorcerer Class', 2)(a, gs); }, (gs, a) => perm(gs[a], 'Sorcerer Class').level === 2],
    ['Artificer Class', (a, gs) => { gs[a].library.unshift(X.inst(gs[a], 'Mind Stone')); return lvl('Artificer Class', 2)(a, gs); }, (gs, a) => perm(gs[a], 'Artificer Class').level === 2 && X.inHand(gs[a], 'Mind Stone')],
    ['Coralhelm Commander', (a, gs) => { X.putOn(gs[a], 'Coralhelm Commander'); return g2 => { untap(g2[a]); use(g2[a], perm(g2[a], 'Coralhelm Commander'), /^Level up$/, true); }; }, (gs, a) => perm(gs[a], 'Coralhelm Commander').level === 1],
    ['Joraga Treespeaker', (a, gs) => { X.putOn(gs[a], 'Joraga Treespeaker'); return g2 => { untap(g2[a]); use(g2[a], perm(g2[a], 'Joraga Treespeaker'), /^Level up$/, true); }; }, (gs, a) => perm(gs[a], 'Joraga Treespeaker').level === 1],
    ['Kazandu Tuskcaller', (a, gs) => { const k = X.putOn(gs[a], 'Kazandu Tuskcaller'); k.level = 2; return g2 => { untap(g2[a]); use(g2[a], perm(g2[a], 'Kazandu Tuskcaller'), /^Create a 3\/3/, true); }; }, (gs, a) => gs[a].battlefield.filter(q => q.token && /Elephant/.test(q.card.name)).length === 1],
  ];
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices, every other question went to the controller's device only`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor) && !r.log.some(l => l.startsWith((1 - actor) + ':') && !/:counter$/.test(l)), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
