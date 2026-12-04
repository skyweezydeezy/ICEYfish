// R8-09 part 2: the Talents (Class enchantments of Bloomburrow) and Cool but Rude: every level line played in every mode.
// Cards: Artist's, Bandit's, Blacksmith's, Gossip's, Hunter's, Innkeeper's, Scavenger's, Stormchaser's, Alchemist's, Fortune Teller's Talent, Cool but Rude (Caretaker's Talent: R8-06).
// Real fixes proven here: Artist L3 (+2 noncombat damage), Bandit L2/L3 (upkeep life loss, extra draw), Blacksmith L1/L2/L3 (Sword token, attach at combat, double strike + haste),
// Gossip L2/L3 (unblockable attacker, blink after combat damage), Scavenger L2 (mill on sacrifice), Cool but Rude L3 (the random discard was dropped).
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (both seats control, plus the autopilot's own turn) | Duel seated (g.ask answers undefined = every default; every option legal) | Pod (every opponent) | Remote (two devices).
const TALENTS = ["Artist's Talent", "Bandit's Talent", "Blacksmith's Talent", "Gossip's Talent", "Hunter's Talent", "Innkeeper's Talent", "Scavenger's Talent", "Stormchaser's Talent", "Alchemist's Talent", "Fortune Teller's Talent", 'Cool but Rude'];
const NAMES = TALENTS.concat(['Memnite', 'Llanowar Elves', 'Elvish Visionary', 'Swords to Plowshares', 'Plains', 'Wurmcoil Engine', 'Serra Angel', 'Sol Ring', 'Mind Stone', 'Shock', 'Lightning Bolt', 'Harmonize', 'Opt', 'Anger of the Gods', 'Bonesplitter', 'Brainstorm']);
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

const cnt = (g, re) => g.battlefield.filter(q => q.token && re.test(q.card.name)).length;
const hands = os => os.map(o => o.hand.length).join('/');
const flush = (g, ev) => { G.sba(g, ev); G.flushLeaves(g, ev); };

// ---- Artist's Talent: noncreature spell -> may discard, then draw; L2 noncreature spells cost {1} less; L3 noncombat damage to an opponent or their permanents +2
each("Artist's Talent", ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, "Artist's Talent"); g.library = g.library.concat(g.library).slice(0, 40); g.hand = [X.inst(g, 'Island'), X.inst(g, 'Memnite')];
  const r = cast(g, 'Shock', seated), h = g.hand.length;
  check(lab + ': level 1: casting a noncreature spell: you may discard a card, then draw (an Island discarded, hand size unchanged)', X.inGy(g, 'Island') && h === 2, nm(r.ev).slice(0, 100) + ' hand ' + h);
  lv(g, c, 2, seated); const sr = X.inst(g, 'Sol Ring'), hv = X.inst(g, 'Harmonize'), me = X.inst(g, 'Memnite');
  check(lab + ': Level 2: noncreature spells cost {1} less (Sol Ring {1} -> {0}, Harmonize {2}{G}{G} -> {1}{G}{G}); a creature spell does not', G.effectiveCost(g, sr).generic === 0 && G.effectiveCost(g, hv).generic === 2 - 1 + 0 && G.effectiveCost(g, me).generic === 0, JSON.stringify(G.effectiveCost(g, hv)));
  const r3 = lv(g, c, 3, seated); const d0 = g.damage || 0;
  const before = opps.map(o => o.life); cast(g, 'Shock', seated);
  const lost = opps.length ? opps.reduce((t, o, i) => t + before[i] - o.life, 0) : (g.damage || 0) - d0;
  check(lab + ': Level 3: Shock deals 2 plus 2 = 4 noncombat damage to an opponent' + (opps.length ? '' : ' (goldfish: the one opposing life total)'), r3.used && lost === 4, 'lost ' + lost);
  if (opps.length) {
    const vs = opps.map(o => X.putOn(o, 'Serra Angel')); const ev = [];
    vs.forEach((v, i) => G.hurtCreature(opps[i], v, 2, g, c, ev)); vs.forEach((v, i) => flush(opps[i], ev));
    check(lab + ': Level 3: 2 damage to a permanent EVERY opponent controls deals 4: each Serra Angel (toughness 4) dies', vs.every((v, i) => !opps[i].battlefield.includes(v)), vs.map((v, i) => opps[i].battlefield.includes(v)).join());
    const own = X.putOn(g, 'Serra Angel'); G.hurtCreature(g, own, 2, g, c, ev);
    check(lab + ': ...but 2 damage to your own permanent stays 2', g.battlefield.includes(own), String(own.dmg));
  }
  check(lab + ': every question has legal options', legal(r.qs.concat(r3.qs)));
});

// ---- Bandit's Talent: enters, each opponent discards two unless a nonland; L2 each opponent's upkeep with <= 1 card in hand: 2 life; L3 draw step: one more card per such opponent
each("Bandit's Talent", ({ g, opps, seated, lab }) => {
  if (!opps.length) { const r = cast(g, "Bandit's Talent", seated); check(lab + ': goldfish: enters and stays (no opponent to discard)', !!perm(g, "Bandit's Talent")); return; }
  opps.forEach(o => { o.hand = [X.inst(o, 'Island'), X.inst(o, 'Island'), X.inst(o, 'Island')]; });
  const r = cast(g, "Bandit's Talent", seated), c = perm(g, "Bandit's Talent");
  check(lab + ': enters: every opponent with only lands discards two (3 -> 1 card)', opps.every(o => o.hand.length === 1), hands(opps));
  opps.forEach(o => { o.hand = [X.inst(o, 'Memnite'), X.inst(o, 'Island')]; });
  const r1 = cast(g, "Bandit's Talent", seated);
  check(lab + ': ...with a nonland card an opponent discards at most two and at least one card', opps.every(o => o.hand.length === 0 || o.hand.length === 1), hands(opps));
  lv(g, c, 2, seated); lv(g, c, 3, seated);
  const o = opps[0]; o.hand = [X.inst(o, 'Island')]; o.library = o.library.slice(0, 20); g.activeTurn = false; o.activeTurn = true; const l0 = o.life;
  try { G.beginTurn(o); } finally { g.activeTurn = true; o.activeTurn = false; }
  check(lab + ': Level 2: at that opponent\'s upkeep with one or fewer cards in hand they lose 2 life' + (opps.length > 1 ? ' (a pod: the upkeep of seat 1)' : ''), l0 - o.life === 2, 'lost ' + (l0 - o.life));
  opps.forEach(x => { x.hand = []; }); g.library = g.library.concat(g.library).slice(0, 50); const n0 = g.hand.length; g.activeTurn = true; g.turn += 1;
  try { G.beginTurn(g); } catch (e) { check(lab + ' beginTurn threw', false, e.message); }
  check(lab + ': Level 3: your draw step draws one extra card for each opponent with one or fewer cards (1 + ' + opps.length + ')', g.hand.length - n0 >= 1 + opps.length, 'drew ' + (g.hand.length - n0));
  check(lab + ': every question has legal options', legal(r.qs.concat(r1.qs)));
});

// ---- Blacksmith's Talent: enters, a Sword token ({2}: equip, +1/+1); L2 beginning of combat: attach an Equipment to a creature; L3 on your turn equipped creatures have double strike and haste
each("Blacksmith's Talent", ({ g, opps, seated, lab }) => {
  const m = X.putOn(g, 'Memnite'); m.sick = true;
  const r = cast(g, "Blacksmith's Talent", seated), c = perm(g, "Blacksmith's Talent"), sw = g.battlefield.find(q => q.token && q.card.name === 'Sword');
  check(lab + ': enters: a colorless Equipment artifact token named Sword', !!sw && sw.card.a.isEquipment && sw.card.a.isArtifact, X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  const eq = sw && at(g, sw, /^Equip a creature/);
  check(lab + ': the Sword has equip {2}', !!eq && eq.cost === '{2}', JSON.stringify(eq));
  const u = use(g, sw, /^Equip a creature/, seated);
  check(lab + ': equipping gives +1/+1 (Memnite 2/2)', u.used && G.powerOf(g, m) === 2 && G.toughnessOf(g, m) === 2, G.powerOf(g, m));
  sw.attachedTo = null; m.sick = false; untap(g);
  const r2 = lv(g, c, 2, seated); const ev = []; g.combatDone = false;
  G.applyEffects(g, [{ type: 'attachEquip' }], c, ev, null);
  check(lab + ': Level 2: at the beginning of combat the Sword is attached to your creature', r2.used && sw.attachedTo === m.iid, 'attached ' + sw.attachedTo + ' ' + nm(ev).slice(0, 80));
  if (seated) { sw.attachedTo = null; const eq2 = X.putOn(g, 'Bonesplitter'), qs2 = []; g.ask = (gg, d) => { qs2.push({ d, q: D.question(gg, d) }); return undefined; };
    try { G.applyEffects(g, [{ type: 'attachEquip' }], c, [], null); } finally { g.ask = null; }
    check(lab + ': Level 2 (person): asked which Equipment and which creature (sheets "attachEq" and "attachTo", only legal options, none allowed), the default attaches', qs2.some(x => x.d.what === 'attachEq') && qs2.some(x => x.d.what === 'attachTo' && x.q.none) && legal(qs2) && (sw.attachedTo === m.iid || eq2.attachedTo === m.iid), qs2.map(x => x.d.what).join());
    g.battlefield.splice(g.battlefield.indexOf(eq2), 1); }
  sw.attachedTo = null; g.combatDone = false; G.combat(g);
  check(lab + ': Level 2: in a real combat the beginning-of-combat trigger attaches it', sw.attachedTo === m.iid, 'attached ' + sw.attachedTo);
  const r3 = lv(g, c, 3, seated); X.putOn(g, 'Llanowar Elves'); const el = perm(g, 'Llanowar Elves');
  check(lab + ': Level 3: the equipped creature has double strike and haste during your turn', r3.used && G.hasKw(g, m, 'double strike') && G.hasKw(g, m, 'haste'), String(G.hasKw(g, m, 'double strike')));
  check(lab + ': ...an unequipped creature does not', !G.hasKw(g, el, 'double strike') && !G.hasKw(g, el, 'haste'));
  g.activeTurn = false; check(lab + ': ...and not during the opponent\'s turn', !G.hasKw(g, m, 'double strike') && !G.hasKw(g, m, 'haste')); g.activeTurn = true;
  check(lab + ': every question has legal options', legal(r.qs.concat(u.qs, r2.qs, r3.qs)));
});

// ---- Gossip's Talent: creature enters -> surveil 1; L2 an attacking creature with power <= 3 can't be blocked; L3 a creature that deals combat damage to a player may be exiled and returned
each("Gossip's Talent", ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, "Gossip's Talent"), r = cast(g, 'Memnite', seated);
  check(lab + ': level 1: a creature entering surveils 1 (the trigger runs: its log line)', /surveil 1/i.test(nm(r.ev)), nm(r.ev).slice(0, 100));
  const m = perm(g, 'Memnite'); m.sick = false; const r2 = lv(g, c, 2, seated); g.combatDone = false; G.combat(g);
  check(lab + ': Level 2: whenever you attack, the attacking Memnite (power 1) can\'t be blocked this turn', r2.used && G.hasKw(g, m, 'unblockable'), String(G.hasKw(g, m, 'unblockable')));
  if (opps.length) { const an = X.putOn(opps[0], 'Serra Angel'); check(lab + ': ...so an untapped Serra Angel (flying) of an opponent cannot block it', !G.canBlock(g, m, opps[0], an), String(G.canBlock(g, m, opps[0], an))); opps[0].battlefield.splice(opps[0].battlefield.indexOf(an), 1); }
  const r3 = lv(g, c, 3, seated); untap(g);
  const vis = X.putOn(g, 'Elvish Visionary'); vis.sick = false; g.library = g.library.concat(g.library).slice(0, 40); g.combatDone = false; const h0 = g.hand.length, ev = [].concat(G.combat(g) || []);
  check(lab + ': Level 3: the Elvish Visionary that dealt combat damage may be exiled and returned: its enter trigger draws a card again (the autopilot does it for an enter trigger)', r3.used && g.hand.length >= h0 + 1 && g.battlefield.some(q => q.card.name === 'Elvish Visionary'), 'hand +' + (g.hand.length - h0) + ' ' + nm(ev).slice(-120));
  check(lab + ': every question has legal options', legal(r.qs.concat(r2.qs, r3.qs)));
});

// ---- Hunter's Talent: enters, your creature bites a creature you don't control; L2 an attacker gets +1/+0 and trample; L3 end step: draw if you control power 4 or greater
each("Hunter's Talent", ({ g, opps, seated, lab }) => {
  const big = X.putOn(g, 'Wurmcoil Engine'); big.sick = false; let vs = [];
  if (opps.length) { vs = opps.map(o => X.putOn(o, 'Serra Angel')); }
  const r = cast(g, "Hunter's Talent", seated), c = perm(g, "Hunter's Talent");
  if (opps.length) check(lab + ': enters: Wurmcoil Engine (6 power) deals 6 damage to a creature you don\'t control (one Serra Angel dies, ' + opps.length + ' opponent' + (opps.length > 1 ? 's' : '') + ')', vs.filter((v, i) => !opps[i].battlefield.includes(v)).length === 1, vs.map((v, i) => opps[i].battlefield.includes(v)).join());
  else check(lab + ': goldfish: enters with no creature to bite (no error, stays)', !!c);
  const r2 = lv(g, c, 2, seated); g.combatDone = false; G.combat(g);
  check(lab + ': Level 2: whenever you attack, the attacker gets +1/+0 and trample (Wurmcoil Engine has trample, power 7)', r2.used && G.hasKw(g, big, 'trample') && G.powerOf(g, big) === 7, G.powerOf(g, big));
  const r3 = lv(g, c, 3, seated); g.library = g.library.concat(g.library).slice(0, 40); g.activeTurn = true; const h0 = g.hand.length; G.endTurn(g);
  check(lab + ': Level 3: at your end step with a creature of power 4 or greater, you draw a card', r3.used && g.hand.length === h0 + 1, 'hand +' + (g.hand.length - h0));
  check(lab + ': every question has legal options', legal(r.qs.concat(r2.qs, r3.qs)));
});

// ---- Innkeeper's Talent: beginning of combat +1/+1 counter; L2 permanents with counters have ward {1}; L3 counters are doubled
each("Innkeeper's Talent", ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, "Innkeeper's Talent"), m = X.putOn(g, 'Memnite'); m.sick = false; g.combatDone = false; G.combat(g);
  check(lab + ': level 1: at the beginning of combat a +1/+1 counter on your creature', m.counters === 1, m.counters);
  const r2 = lv(g, c, 2, seated);
  check(lab + ': Level 2 reached (permanents with counters have ward {1}: the Class itself has none)', r2.used && c.level === 2);
  if (opps.length) {
    const o = opps[0], sw = () => { const i = X.inst(o, 'Swords to Plowshares'); o.hand.push(i); const ev = G.castCard(o, i) || []; G.sba(g, ev); G.flushLeaves(g, ev); return ev; };
    X.putOn(o, 'Plains'); untap(o); sw();
    check(lab + ': Level 2: an opponent with ONE land casts Swords to Plowshares ({W}) on the creature with a counter: it cannot pay ward {1}, the creature stays', g.battlefield.includes(m), nm(g.battlefield.map(q => ({ text: q.card.name }))).slice(0, 60));
    X.putOn(o, 'Plains'); X.putOn(o, 'Plains'); untap(o); sw();
    check(lab + ': ...with spare mana for the ward it pays and the creature is exiled', !g.battlefield.includes(m), 'creature still there: ' + g.battlefield.includes(m));
    X.putOn(g, 'Memnite'); const m5 = g.battlefield.filter(q => q.card.name === 'Memnite').pop(); m.counters = 0;
  }
  const r3 = lv(g, c, 3, seated); const m2 = X.putOn(g, 'Memnite'); G.addCounters(g, m2, '+1/+1', 1, [], null);
  check(lab + ': Level 3: putting one +1/+1 counter puts two', r3.used && m2.counters === 2, m2.counters);
  g.combatDone = false; const n0 = m.counters; G.combat(g);
  check(lab + ': ...the beginning-of-combat counter is doubled too (+2)', m.counters >= n0 + 2 || m2.counters >= 4, m.counters + ' ' + m2.counters);
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Scavenger's Talent: a creature dies -> Food (once each turn); L2 sacrifice a permanent -> target player mills two; L3 end step sacrifice three other nonland permanents, return a creature with a finality counter
each("Scavenger's Talent", ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, "Scavenger's Talent"), a = X.putOn(g, 'Memnite'), b = X.putOn(g, 'Memnite'); const ev = [];
  G.sacPerm(g, a, ev); G.sacPerm(g, b, ev); flush(g, ev);
  check(lab + ': level 1: creatures dying create ONE Food each turn (two creatures sacrificed: one Food)', cnt(g, /Food/) === 1, cnt(g, /Food/));
  const r2 = lv(g, c, 2, seated); const sac = X.putOn(g, 'Memnite'); const tg = opps.length ? opps[0] : g, l0 = tg.library.length, ev2 = [];
  G.sacPerm(g, sac, ev2); flush(g, ev2);
  if (opps.length) check(lab + ': Level 2: whenever you sacrifice a permanent, target player mills two cards (an opponent' + (opps.length > 1 ? ' of the pod' : '') + ')', r2.used && l0 - tg.library.length === 2, 'milled ' + (l0 - tg.library.length));
  else check(lab + ': goldfish: level 2 reached; "target player mills" has no opponent here (labelled Mirror matches only)', r2.used && c.level === 2);
  const r3 = lv(g, c, 3, seated); g.graveyard.push(X.inst(g, 'Serra Angel')); for (let i = 0; i < 3; i++) X.putOn(g, 'Sol Ring'); g.activeTurn = true; G.endTurn(g);
  check(lab + ': Level 3: at your end step you may sacrifice three other nonland permanents to return a creature card from your graveyard (Serra Angel back)', r3.used && !!perm(g, 'Serra Angel'), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Stormchaser's Talent: enters, an Otter with prowess; L2 returns an instant or sorcery; L3 each instant or sorcery you cast makes an Otter
each("Stormchaser's Talent", ({ g, opps, seated, lab }) => {
  g.graveyard.push(X.inst(g, 'Shock'));
  const r = cast(g, "Stormchaser's Talent", seated), c = perm(g, "Stormchaser's Talent");
  check(lab + ': enters: a 1/1 Otter token with prowess', cnt(g, /Otter/) === 1 && G.hasKw(g, g.battlefield.find(q => q.token && /Otter/.test(q.card.name)), 'prowess'), cnt(g, /Otter/));
  const r2 = lv(g, c, 2, seated);
  check(lab + ': Level 2: when it becomes level 2, return an instant or sorcery card from your graveyard to your hand (Shock)', r2.used && X.inHand(g, 'Shock') && !X.inGy(g, 'Shock'), nm(r2.ev).slice(0, 80));
  const r3 = lv(g, c, 3, seated), n0 = cnt(g, /Otter/); cast(g, 'Shock', seated);
  check(lab + ': Level 3: casting an instant makes an Otter token', r3.used && cnt(g, /Otter/) === n0 + 1, n0 + ' -> ' + cnt(g, /Otter/));
  check(lab + ': every question has legal options', legal(r.qs.concat(r2.qs, r3.qs)));
});

// ---- Alchemist's Talent: enters, two tapped Treasures; L2 Treasures make two mana; L3 a spell cast with Treasure mana deals its mana value to each opponent
each("Alchemist's Talent", ({ g, opps, seated, lab }) => {
  const r = cast(g, "Alchemist's Talent", seated), c = perm(g, "Alchemist's Talent"), tr = () => g.battlefield.filter(q => q.token && /Treasure/.test(q.card.name));
  check(lab + ': enters: two tapped Treasure tokens', tr().length === 2 && tr().every(t => t.tapped), tr().map(t => t.tapped).join());
  untap(g); const one = () => G.manaUnits(g).filter(u => u.src === tr()[0]).length;
  check(lab + ': level 1: a Treasure makes one mana', one() === 1, one());
  const r2 = lv(g, c, 2, seated); untap(g);
  check(lab + ': Level 2: Treasures have "{T}, Sacrifice: Add two mana of any one color" (two mana from one Treasure)', r2.used && one() === 2, one());
  const r3 = lv(g, c, 3, seated); untap(g); g.battlefield.filter(q => q.card.a.isLand || q.asLand).forEach(q => { q.tapped = true; });
  const l0 = opps.length ? total(opps) : 0, before = opps.map(o => o.life); const w = X.inst(g, 'Harmonize'); g.hand.push(w); const ev = [];
  let ok = true; try { G.castCard(g, w); } catch (e) { ok = false; }
  const lost = opps.length ? opps.reduce((t, o, i) => t + before[i] - o.life, 0) : 0;
  check(lab + ': Level 3: Harmonize ({2}{G}{G}, mana value 4) paid with Treasure mana deals 4 damage to each opponent' + (opps.length ? '' : ' (goldfish: no opponent, cast ok)'), r3.used && ok && (!opps.length || lost === 4 * opps.length), 'lost ' + lost + ' treasures left ' + tr().length);
  check(lab + ': every question has legal options', legal(r.qs.concat(r2.qs, r3.qs)));
});

// ---- Fortune Teller's Talent: look at the top card any time; L2 after casting a spell play from the top; L3 spells cast from anywhere other than your hand cost {2} less
each("Fortune Teller's Talent", ({ g, seated, lab }) => {
  const c = X.putOn(g, "Fortune Teller's Talent"), tight = n => { untap(g); const ls = g.battlefield.filter(q => q.asLand || q.card.a.isLand); ls.forEach((q, i) => { q.tapped = i >= n; }); };
  check(lab + ': level 1: you may look at the top card of your library any time (topLook)', c.card.a.topLook === true, String(c.card.a.topLook));
  const top = () => { g.library.unshift(X.inst(g, 'Wurmcoil Engine')); }; top();
  const m = X.inst(g, 'Memnite'); g.hand.push(m); G.castCard(g, m); tight(8); const t1 = G.topPlay(g);
  check(lab + ': level 1: even after casting a spell nothing can be played from the top (Wurmcoil Engine on top, 8 lands)', !(t1 && t1.options.some(o => o.ok)), JSON.stringify(t1 && t1.options.map(o => o.ok)));
  const r2 = lv(g, c, 2, seated); g.library.shift(); top(); tight(8); const t2 = G.topPlay(g);
  check(lab + ': Level 2: after casting a spell this turn Wurmcoil Engine ({6}) can be cast from the top with 8 lands', r2.used && !!(t2 && t2.options.some(o => o.ok)), JSON.stringify(t2 && t2.options.map(o => o.ok)));
  tight(5); const t2b = G.topPlay(g);
  check(lab + ': ...but not with only 5 lands (before level 3 it still costs {6})', !(t2b && t2b.options.some(o => o.ok)), JSON.stringify(t2b && t2b.options.map(o => o.ok)));
  const r3 = lv(g, c, 3, seated); g.library.shift(); top(); tight(5); const t3 = G.topPlay(g);
  check(lab + ': Level 3: a spell cast from the top costs {2} less: Wurmcoil Engine castable with 5 lands ({4})', r3.used && !!(t3 && t3.options.some(o => o.ok)), JSON.stringify(t3 && t3.options.map(o => o.ok)));
  const hand = X.inst(g, 'Wurmcoil Engine'); check(lab + ': ...a spell cast from your hand still costs full {6}', G.effectiveCost(g, hand).generic === 6, JSON.stringify(G.effectiveCost(g, hand)));
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Cool but Rude: attack -> may discard then draw; L2 discarding deals 2 to each opponent; L3 tutor, then discard at random
each('Cool but Rude', ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, 'Cool but Rude'), m = X.putOn(g, 'Memnite'); m.sick = false; g.hand = [X.inst(g, 'Island')]; g.library = g.library.concat(g.library).slice(0, 40); g.combatDone = false;
  const gy = g.graveyard.length; G.combat(g);
  check(lab + ': level 1: whenever you attack you may discard a card, then draw (Island discarded)', g.graveyard.length === gy + 1 && X.inGy(g, 'Island'), g.graveyard.length - gy);
  const r2 = lv(g, c, 2, seated); const before = opps.map(o => o.life); g.hand = [X.inst(g, 'Island')]; g.combatDone = false; G.combat(g);
  const lost = opps.length ? opps.reduce((t, o, i) => t + before[i] - o.life, 0) : 0;
  check(lab + ': Level 2: discarding deals 2 damage to each opponent (loot discard 2 + Memnite 1 = 3 each' + (opps.length > 1 ? ', a pod: every opponent' : '') + ')', r2.used && (!opps.length || lost >= 2 * opps.length), 'lost ' + lost);
  g.hand = [X.inst(g, 'Island')]; g.library = g.library.concat(g.library).slice(0, 40); const h0 = g.hand.length, y0 = g.graveyard.length, r3 = lv(g, c, 3, seated);
  check(lab + ': Level 3: tutor a card to hand, then discard a card at random (hand size unchanged, one card to the graveyard)', r3.used && g.hand.length === h0 && g.graveyard.length === y0 + 1, g.hand.length - h0 + ' / gy +' + (g.graveyard.length - y0));
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- the autopilot's own turn (Duel auto, both seats): it levels each Talent by itself
for (const seat of [0, 1]) for (const n of TALENTS) T(`${n}: the autopilot levels it up on its own turn (Duel auto, seat ${seat})`, () => {
  const d = X.duel(), g = seat ? d.b : d.a; g.activeTurn = true; (seat ? d.a : d.b).activeTurn = false; lands(g, 3);
  const c = X.putOn(g, n); X.putOn(g, 'Memnite'); g.combatDone = false; let k = 0;
  while (k++ < 6 && (c.level || 1) < 2) { untap(g); try { G.useAbilities(g); } catch (e) { check(`${n} autopilot (threw)`, false, e.message); return; } }
  check(`${n}: the autopilot levels it on its own turn (Duel auto, seat ${seat}: level ${c.level || 1})`, (c.level || 1) >= 2, c.level);
});

// ---- Goldfish: each card in a deck simulates and plays without an error; Duel auto match and a Pod game
T('Goldfish: G.simulate with each Talent four times in a deck, a Duel auto match and a Pod game', () => {
  for (const n of TALENTS) {
    let ok = true, why = '';
    try {
      const cs = [[n, 4], ['Memnite', 4], ['Elvish Visionary', 3], ['Llanowar Elves', 3], ['Shock', 3], ['Sol Ring', 2], ['Forest', 6], ['Island', 6], ['Mountain', 6], ['Plains', 6], ['Swamp', 4]].map(([x, q]) => Object.assign({}, X.L.db().byName.get(x), { qty: q }));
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
  const lvl = (n, L, pre) => (a, gs) => { X.putOn(gs[a], n); X.putOn(gs[a], 'Memnite'); gs[a].library = gs[a].library.concat(gs[a].library).slice(0, 40); if (pre) pre(gs[a], gs[1 - a]); return g2 => { untap(g2[a]); use(g2[a], perm(g2[a], n), new RegExp('^Level ' + L + '$'), true); }; };
  const SC = [
    ["Artist's Talent", lvl("Artist's Talent", 2), (gs, a) => perm(gs[a], "Artist's Talent").level === 2],
    ["Bandit's Talent", (a, gs) => { gs[1 - a].hand = [X.inst(gs[1 - a], 'Island'), X.inst(gs[1 - a], 'Island'), X.inst(gs[1 - a], 'Island')]; return g2 => { cast(g2[a], "Bandit's Talent", true); }; }, (gs, a) => gs[1 - a].hand.length === 1],
    ["Blacksmith's Talent", lvl("Blacksmith's Talent", 2), (gs, a) => perm(gs[a], "Blacksmith's Talent").level === 2],
    ["Gossip's Talent", lvl("Gossip's Talent", 2), (gs, a) => perm(gs[a], "Gossip's Talent").level === 2],
    ["Hunter's Talent", (a, gs) => { X.putOn(gs[a], 'Wurmcoil Engine'); X.putOn(gs[1 - a], 'Serra Angel'); return g2 => { cast(g2[a], "Hunter's Talent", true); }; }, (gs, a) => !gs[1 - a].battlefield.some(q => q.card.name === 'Serra Angel')],
    ["Innkeeper's Talent", lvl("Innkeeper's Talent", 2), (gs, a) => perm(gs[a], "Innkeeper's Talent").level === 2],
    ["Scavenger's Talent", lvl("Scavenger's Talent", 2), (gs, a) => perm(gs[a], "Scavenger's Talent").level === 2],
    ["Stormchaser's Talent", (a, gs) => { gs[a].graveyard.push(X.inst(gs[a], 'Shock')); X.putOn(gs[a], "Stormchaser's Talent"); return g2 => { untap(g2[a]); use(g2[a], perm(g2[a], "Stormchaser's Talent"), /^Level 2$/, true); }; }, (gs, a) => X.inHand(gs[a], 'Shock')],
    ["Alchemist's Talent", (a, gs) => g2 => { cast(g2[a], "Alchemist's Talent", true); }, (gs, a) => gs[a].battlefield.filter(q => q.token && /Treasure/.test(q.card.name)).length === 2],
    ["Fortune Teller's Talent", lvl("Fortune Teller's Talent", 2), (gs, a) => perm(gs[a], "Fortune Teller's Talent").level === 2],
    ['Cool but Rude', lvl('Cool but Rude', 2), (gs, a) => perm(gs[a], 'Cool but Rude').level === 2],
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
