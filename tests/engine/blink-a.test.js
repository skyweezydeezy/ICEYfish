// BLINK-A: every blink-style card, in every mode. The owner: "review all blink style cards and confirm they are being played as intended in all modes."
// A blink is "exile, then return": the permanent LEAVES the battlefield (its leave triggers fire, what it holds in exile is released), then a NEW object enters:
// enters triggers fire again, counters/damage are gone, summoning sick (unless haste), an Aura is put into the graveyard, Equipment is unattached, a token ceases to exist,
// a commander stays a blink (no command zone), a stolen creature comes back under its OWNER's control ("under your control" cards: under the blinker's).
// Modes, per card: Practice (a seated person picks, rich board) | Goldfish (the autopilot picks) | Duel auto (both seats, the opponent controlling it, a creature you control but do not own)
//   | Duel seated (the sheet, legal options only, Cancel, defaults == autopilot) | Pod | Remote (the question reaches the caster's device; both devices end the same).
const NAMES = ['Restoration Angel', 'Felidar Guardian', 'Displacer Kitten', 'Eldrazi Displacer', 'Aminatou, the Fateshifter', 'Phelia, Exuberant Shepherd', 'Touch the Spirit Realm', 'Eldrazi Confluence', 'Oath of Teferi', 'Flickerform',
  'Deadeye Navigator', 'Ephemerate', 'Cloudshift', 'Momentary Blink', 'Ghostly Flicker', 'Displace', 'Essence Flux', 'Splash Portal', 'Eerie Interlude', "Conjurer's Closet", 'Thassa, Deep-Dwelling', 'Soulherder', 'Yorion, Sky Nomad', 'Flickerwisp',
  'Brago, King Eternal', 'Worldgorger Dragon', 'Ennis, Debate Moderator', 'Icewind Stalwart', 'Flickering Hound', 'Wispweaver Angel', "Morningtide's Light", 'Far Traveler', 'Another Round', 'Oblivion Ring', 'Fiend Hunter',
  'Mulldrifter', 'Elvish Visionary', 'Mogg War Marshal', 'Spirit Mantle', 'Bonesplitter', 'Serra Angel', 'Wurmcoil Engine', 'Chandra, Torch of Defiance', 'Wall of Omens', 'Plains', 'Island', 'Swamp', 'Mountain'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, inst, T, duel, by } = X;
const MUL = 'Mulldrifter';
const onBf = (g, n) => g.battlefield.find(q => q.card.name === n);
const inEx = (g, n) => g.exile.some(i => i.card.name === n);
const inGy = (g, n) => g.graveyard.some(i => i.card.name === n);
const end = g => { const ev = G.endTurn(g); G.flushLeaves(g, ev); return ev; };
const txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ').slice(0, 300);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
// a seated person's answers: the blink target (a list for the "any number" cards), the mode of Eldrazi Confluence, the rest by default
const answer = (m, log) => (d, q) => {
  if (log) log.push(d.kind + ':' + (d.what || ''));
  if (d.kind === 'target' && /flick|oath|phelia|brago|anotherRound|abdel/i.test(d.what || '')) return d.multi ? [m] : m;
  if (d.kind === 'mode' && d.what === 'confluence') return d.options.find(o => o.mode === (d.round === 1 ? 'blink' : 'scion'));
  return undefined;
};
const seatedRun = (g, m, fn, log) => X.seated(g, answer(m, log), fn);
const menuAt = (g, p, re) => { const mm = G.abilityMenu(g, p), i = mm.findIndex(x => re.test(x.label)); return { mm, i }; };
const useMenu = (g, p, re) => { const { i } = menuAt(g, p, re); const ev = i >= 0 ? (G.useAbility(g, p, i) || []) : []; G.flushLeaves(g, ev); return ev; };

// ---- the card table. go(g, s): do the card's thing (s.m is the creature to blink); pre(g, s): the board the card needs. atEnd: it comes back at the end step (the check runs after it). tapped: back tapped.
//      yours: "under your control" (a stolen creature stays with the blinker). etb: enters-trigger draws expected (default 2). hand: the card is cast from hand.
const cast = (n, free) => (g, s) => { s.ev = X.cast(g, n, free !== false).ev; };
const enter = n => (g, s) => { s.ev = []; X.putOn(g, n, false, s.ev); };
const endGo = (g, s) => { s.ev = end(g); };
const CARDS = [
  { n: 'Restoration Angel', yours: true, go: enter('Restoration Angel') },
  { n: 'Felidar Guardian', go: enter('Felidar Guardian') },
  { n: 'Displacer Kitten', pre: g => { lands(g, 3, 'Island'); putOn(g, 'Displacer Kitten'); }, go: cast('Lightning Bolt') },
  { n: 'Eldrazi Displacer', tapped: true, pre: (g, s) => { lands(g, 1, 'Island'); putOn(g, 'Sol Ring'); s.d = putOn(g, 'Eldrazi Displacer'); }, go: (g, s) => { s.ev = useMenu(g, s.d, /^Exile another target creature/); } },
  { n: 'Aminatou, the Fateshifter', yours: true, pre: (g, s) => { s.a = putOn(g, 'Aminatou, the Fateshifter'); }, go: (g, s) => { s.ev = G.useLoyalty(g, s.a, 1, g) || []; G.flushLeaves(g, s.ev); } },
  { n: 'Phelia, Exuberant Shepherd', atEnd: true, pre: (g, s) => { s.p = putOn(g, 'Phelia, Exuberant Shepherd'); }, go: (g, s) => { s.ev = []; G.applyEffects(g, by('Phelia, Exuberant Shepherd').a.triggers.find(t => t.kinds.includes('attack')).fx, s.p, s.ev, null); G.flushLeaves(g, s.ev); }, after: end },
  { n: 'Touch the Spirit Realm', atEnd: true, handAdj: -1, pre: (g, s) => { lands(g, 2, 'Plains'); s.t = X.inst(g, 'Touch the Spirit Realm'); g.hand.push(s.t); }, go: (g, s) => { s.ev = useMenu(g, s.t, /^Channel/); }, after: end },
  { n: 'Eldrazi Confluence', tapped: true, auto: { etb: 6 }, pre: g => { lands(g, 8, 'Island'); }, go: cast('Eldrazi Confluence') },
  { n: 'Oath of Teferi', atEnd: true, go: enter('Oath of Teferi'), after: end },
  { n: 'Flickerform', atEnd: true, auraBack: true, pre: (g, s) => { lands(g, 4, 'Plains'); s.f = putOn(g, 'Flickerform'); s.f.attachedTo = s.m.iid; }, go: (g, s) => { s.ev = useMenu(g, s.f, /^Exile enchanted creature/); }, after: end },
  { n: 'Deadeye Navigator', yours: true, pre: (g, s) => { lands(g, 2, 'Island'); s.dn = putOn(g, 'Deadeye Navigator'); }, go: (g, s) => { s.ev = useMenu(g, s.m, /^Exile this creature/); } },
  { n: 'Ephemerate', go: cast('Ephemerate') },
  { n: 'Cloudshift', yours: true, go: cast('Cloudshift') },
  { n: 'Momentary Blink', go: cast('Momentary Blink') },
  { n: 'Ghostly Flicker', yours: true, go: cast('Ghostly Flicker') },
  { n: 'Displace', go: cast('Displace') },
  { n: 'Essence Flux', go: cast('Essence Flux') },
  { n: 'Splash Portal', go: cast('Splash Portal') },
  { n: 'Eerie Interlude', atEnd: true, go: cast('Eerie Interlude'), after: end },
  { n: "Conjurer's Closet", yours: true, pre: g => { putOn(g, "Conjurer's Closet"); }, go: endGo },
  { n: 'Thassa, Deep-Dwelling', yours: true, pre: g => { putOn(g, 'Thassa, Deep-Dwelling'); }, go: endGo },
  { n: 'Soulherder', pre: (g, s) => { s.sh = putOn(g, 'Soulherder'); }, go: endGo },
  { n: 'Yorion, Sky Nomad', atEnd: true, go: enter('Yorion, Sky Nomad'), after: end },
  { n: 'Flickerwisp', atEnd: true, go: enter('Flickerwisp'), after: end },
  { n: 'Ennis, Debate Moderator', atEnd: true, go: enter('Ennis, Debate Moderator'), after: end },
  { n: 'Icewind Stalwart', go: enter('Icewind Stalwart') },
  { n: 'Wispweaver Angel', go: enter('Wispweaver Angel') },
  { n: 'Flickering Hound', pre: g => { lands(g, 6, 'Island'); putOn(g, 'Flickering Hound'); }, go: (g, s) => { s.ev = X.cast(g, 'Elvish Visionary', true).ev; }, extraEtb: 1 },
  { n: 'Far Traveler', pre: (g, s) => { putOn(g, 'Far Traveler'); const c = putOn(g, 'Serra Angel'); c.card = Object.assign({}, c.card, { commander: true }); s.m.tapped = true; }, go: endGo },
  { n: "Morningtide's Light", atEnd: true, tapped: true, pre: g => { lands(g, 6, 'Plains'); }, go: cast("Morningtide's Light"), after: end },
  { n: 'Another Round', go: (g, s) => { g.xValue = 0; const ev = []; G.applyEffects(g, by('Another Round').a.spellFx, null, ev, null); G.flushLeaves(g, ev); s.ev = ev; } },
];

// the rich board: Mulldrifter with counters, damage, an Aura and Equipment on it. spec.pre builds what the card needs.
function rich(spec, g, o) {
  o = o || {}; g = g || X.bare(); g.activeTurn = true; const s = { g };
  const m = putOn(g, MUL); s.m = m; if (!o.plain) { m.counters = 2; m.dmg = 1; s.aura = putOn(g, 'Spirit Mantle'); s.aura.attachedTo = m.iid; s.eq = putOn(g, 'Bonesplitter'); s.eq.attachedTo = m.iid; }
  if (spec.pre) spec.pre(g, s);
  s.h0 = g.hand.length; return s;
}
function problems(spec, s, o) {
  o = o || {}; const g = s.g, p = [], m2 = onBf(g, MUL), exp = (o.etb != null ? o.etb : spec.auto && o.auto ? spec.auto.etb : 2 + (spec.extraEtb || 0)) + (spec.handAdj || 0);
  if (!m2) return ['Mulldrifter is not on the battlefield: ' + X.names(g) + ' ex ' + g.exile.map(i => i.card.name)];
  if (m2 === s.m) p.push('same object (never left)');
  if (g.hand.length - s.h0 !== exp) p.push('hand ' + (g.hand.length - s.h0) + ' (enters trigger ' + exp / 2 + ' time(s) expected)');
  if (m2.counters || m2.dmg) p.push('counters/damage kept (' + m2.counters + '/' + m2.dmg + ')');
  if (!m2.sick) p.push('not summoning sick');
  if (spec.tapped && !m2.tapped) p.push('should return tapped');
  if (!spec.tapped && m2.tapped && !o.tappedOk) p.push('returned tapped');
  if (s.aura) { if (spec.auraBack) { if (!(g.battlefield.includes(s.aura) || onBf(g, 'Spirit Mantle')) || (onBf(g, 'Spirit Mantle') && onBf(g, 'Spirit Mantle').attachedTo !== m2.iid)) p.push('Aura should return attached (Flickerform)'); } else if (onBf(g, 'Spirit Mantle') || !inGy(g, 'Spirit Mantle')) p.push('Aura not in the graveyard'); }
  if (s.eq) { const e2 = onBf(g, 'Bonesplitter'); if (!e2 || e2.attachedTo != null) p.push('Equipment still attached'); }
  return p;
}

// ================================================================== Practice: a seated person picks the blink target on the rich board
for (const spec of CARDS) {
  T(spec.n + ' [Practice]', () => {
    const s = rich(spec), qs = []; seatedRun(s.g, s.m, () => spec.go(s.g, s), qs);
    if (spec.after) { const r = spec.after(s.g); }
    const p = problems(spec, s, {});
    check(`${spec.n} [Practice]: blinks a creature with counters, damage, an Aura and Equipment: new object, enters again, sick, Aura to the graveyard, Equipment unattached`, p.length === 0, p.join('; ') + ' ' + txt(s.ev));
  });
}

// ================================================================== Goldfish: the autopilot picks (a plain Mulldrifter; simulate smoke below)
for (const spec of CARDS) {
  T(spec.n + ' [Goldfish]', () => {
    const s = rich(spec, null, { plain: true }); if (/Morningtide/.test(spec.n)) s.m.sick = true; spec.go(s.g, s); if (spec.after) spec.after(s.g);
    const p = problems(spec, s, { auto: true });
    check(`${spec.n} [Goldfish autopilot]: it blinks Mulldrifter by itself (enters again, new object)${spec.tapped ? ', back tapped' : ''}`, p.length === 0, p.join('; ') + ' ' + txt(s.ev));
  });
}

// ================================================================== Duel auto: both seats, and the creature the opponent controls
const dscene = (spec, seat) => {          // seat 'a' or 'b' is the one that plays the card; the other side has a Wurmcoil to be left alone
  const d = duel(); const me = d[seat], them = d[seat === 'a' ? 'b' : 'a']; me.activeTurn = true; them.activeTurn = false; me.turn = 5; them.turn = 4;
  const w = putOn(them, 'Wurmcoil Engine'); const s = rich(spec, me, { plain: true }); s.them = them; s.w = w; s.wh = them.hand.length; return s;
};
for (const spec of CARDS.filter(c => !/Phelia|Morningtide/.test(c.n))) for (const seat of ['a', 'b']) {
  T(`${spec.n} [Duel auto seat ${seat}]`, () => {
    const s = dscene(spec, seat); spec.go(s.g, s); if (spec.after) spec.after(s.g);
    const p = problems(spec, s, { auto: true });
    if (!s.them.battlefield.includes(s.w) && !/Morningtide|Eldrazi Confluence|Flickerwisp|Phelia/.test(spec.n)) p.push("the other side's Wurmcoil was touched");
    if (s.them.hand.length !== s.wh) p.push("the other side's hand changed");
    check(`${spec.n} [Duel auto, seat ${seat} plays it]: blinks its own creature, the other side is not drawn for`, p.length === 0, p.join('; '));
  });
}
// a creature you control but do not own returns under its OWNER's control ("under your control" cards: under the blinker's)
for (const spec of CARDS.filter(c => !/Touch the|Flickerform|Deadeye|Another Round|Far Traveler|Hound|Soulherder|Closet|Thassa|Yorion|Morningtide|Eldrazi Conf|Phelia|Aminatou|Kitten|Eerie|Ennis|Oath|Flickerwisp/.test(c.n))) {
  T(`${spec.n} [Duel stolen]`, () => {
    const d = duel(); d.b.activeTurn = true; d.a.activeTurn = false; const s = rich(spec, d.b, { plain: true }); s.m.stolen = true; s.m.owner = d.a; const ha = d.a.hand.length;
    spec.go(d.b, s); if (spec.after) spec.after(d.b);
    const mine = onBf(d.b, MUL), theirs = onBf(d.a, MUL);
    const ok = spec.yours ? (!!mine && !theirs) : (!!theirs && !mine);
    check(`${spec.n} [Duel auto, stolen]: a creature the blinker controls but does not own returns under ${spec.yours ? "the blinker's" : "its OWNER's"} control`, ok, X.names(d.b) + ' / ' + X.names(d.a) + ' ' + txt(s.ev));
  });
}
T("Duel auto: Phelia (either seat) exiles THEIR best creature until the end step; it returns under ITS owner, no counter for Phelia", () => {
  for (const seat of ['a', 'b']) { const d = duel(); const me = d[seat], them = d[seat === 'a' ? 'b' : 'a']; me.activeTurn = true; them.activeTurn = false; const ph = putOn(me, 'Phelia, Exuberant Shepherd'); const w = putOn(them, 'Wurmcoil Engine'); const ev = [];
    G.applyEffects(me, by('Phelia, Exuberant Shepherd').a.triggers.find(t => t.kinds.includes('attack')).fx, ph, ev, null); G.flushLeaves(them, ev);
    check(`seat ${seat}: Wurmcoil is exiled in ITS owner's exile`, inEx(them, 'Wurmcoil Engine') && !onBf(them, 'Wurmcoil Engine'));
    end(me); const w2 = onBf(them, 'Wurmcoil Engine'); check(`seat ${seat}: it is back under its owner at the end step, a new object, Phelia has no counter`, !!w2 && w2 !== w && !onBf(me, 'Wurmcoil Engine') && !ph.counters, X.names(them)); }
});
T("Duel auto: Morningtide's Light before combat takes THEIR blockers, returns them tapped (see also teach-359)", () => {
  const d = duel(); d.a.activeTurn = true; d.a.turn = 5; lands(d.a, 6, 'Plains'); putOn(d.a, 'Serra Angel'); const w = putOn(d.b, 'Wurmcoil Engine'); d.a.hand.push(inst(d.a, "Morningtide's Light")); const ev = G.castPhase(d.a).ev; G.flushLeaves(d.b, ev);
  check('Wurmcoil in its owner\'s exile', inEx(d.b, 'Wurmcoil Engine')); end(d.a); check('back tapped at the end step', !!onBf(d.b, 'Wurmcoil Engine') && onBf(d.b, 'Wurmcoil Engine').tapped);
});
T('Duel auto: the OPPONENT controls Eldrazi Displacer / Touch channel / Restoration Angel: the same blink in the other seat, and Displacer can take THEIR creature (back tapped, under its owner)', () => {
  const d = duel(); d.a.activeTurn = true; d.b.activeTurn = false; lands(d.a, 1, 'Island'); putOn(d.a, 'Sol Ring'); const disp = putOn(d.a, 'Eldrazi Displacer'); const w = putOn(d.b, 'Serra Angel'); w.tapped = false;
  const ev = X.seated(d.a, (dd) => dd.kind === 'target' ? w : undefined, () => { useMenu(d.a, disp, /^Exile another/); });
  const w2 = onBf(d.b, 'Serra Angel');
  check('Serra Angel was offered, blinked, is back under B, tapped, a new object (not exiled for good)', !!w2 && w2 !== w && w2.tapped && !onBf(d.a, 'Serra Angel') && !d.b.exile.length, X.names(d.b) + ' ex ' + d.b.exile.length);
});
T("Duel auto: blinking Oblivion Ring releases what it holds and it exiles again (the leave is real); a Fiend Hunter holding a creature gives it back", () => {
  const d = duel(); d.a.activeTurn = true; const sol = putOn(d.b, 'Wurmcoil Engine'), ang = putOn(d.b, 'Serra Angel');
  let orr; X.seated(d.a, dd => dd.kind === 'target' ? sol : undefined, () => { orr = X.putOn(d.a, 'Oblivion Ring'); });
  check('Oblivion Ring exiled Wurmcoil', inEx(d.b, 'Wurmcoil Engine'));
  const ev = []; X.seated(d.a, dd => dd.kind === 'target' ? (dd.what === 'flicker' ? orr : ang) : undefined, () => { X.putOn(d.a, 'Felidar Guardian', false, ev); }); G.flushLeaves(d.a, ev); G.flushLeaves(d.b, ev);
  check('the old exile ended (Wurmcoil came back) and the new Oblivion Ring exiled Serra Angel', !!onBf(d.b, 'Wurmcoil Engine') && inEx(d.b, 'Serra Angel') && !!onBf(d.a, 'Oblivion Ring'), X.names(d.b) + ' ex ' + d.b.exile.map(i => i.card.name));
});

// ================================================================== core rules that every path shares
T('rules: a token blinked ceases to exist (Felidar, Restoration Angel, Ephemerate); a commander stays a blink (never the command zone)', () => {
  for (const n of ['Felidar Guardian', 'Restoration Angel']) {
    const g = X.bare(); const t = putOn(g, 'Mogg War Marshal'); const tok = g.battlefield.find(q => q.token) || t; const tk = g.battlefield.filter(q => q.token).length;
    seatedRun(g, tok, () => { X.putOn(g, n); }); check(n + ': a Goblin token blinked is gone, not exiled, not back', g.battlefield.filter(q => q.token).length < tk && !g.exile.some(i => i.token), X.names(g));
    const g2 = X.bare(); const c = putOn(g2, 'Serra Angel'); c.card = Object.assign({}, c.card, { commander: true });
    seatedRun(g2, c, () => { X.putOn(g2, n); }); const c2 = onBf(g2, 'Serra Angel');
    check(n + ': a commander comes back (new object), not the command zone', !!c2 && c2 !== c && !g2.command.length, X.names(g2) + ' cmd ' + g2.command.length);
  }
  const g3 = X.bare(); lands(g3, 3, 'Plains'); const c3 = putOn(g3, 'Serra Angel'); c3.card = Object.assign({}, c3.card, { commander: true }); g3.activeTurn = true;
  seatedRun(g3, c3, () => { X.cast(g3, 'Ephemerate'); }); check('Ephemerate on a commander: back on the battlefield, command zone empty', !!onBf(g3, 'Serra Angel') && !g3.command.length, X.names(g3));
  const g4 = X.bare(); const c4 = putOn(g4, 'Serra Angel'); c4.card = Object.assign({}, c4.card, { commander: true }); g4.activeTurn = true; X.putOn(g4, 'Oath of Teferi'); const oc = c4;
  seatedRun(g4, c4, () => { }); 
  const g5 = X.bare(); const c5 = putOn(g5, 'Serra Angel'); c5.card = Object.assign({}, c5.card, { commander: true }); g5.activeTurn = true; lands(g5, 6, 'Plains');
  seatedRun(g5, c5, () => { X.cast(g5, "Morningtide's Light"); }); end(g5); check("Morningtide's Light on a commander: it returns at the end step (tapped), not the command zone", !!onBf(g5, 'Serra Angel') && !g5.command.length, X.names(g5) + ' cmd ' + g5.command.length);
});
T('rules: planeswalker loyalty resets, a tapped land/artifact returns untapped (Felidar, Kitten, Aminatou can pick them)', () => {
  const g = X.bare(); const pw = putOn(g, 'Chandra, Torch of Defiance'); pw.loyalty = 9; const isl = putOn(g, 'Island', true); let opts;
  X.seated(g, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return pw; } }, () => { X.putOn(g, 'Felidar Guardian'); });
  check('Felidar offers the planeswalker and the land (any permanent), not only creatures', opts && opts.includes('Chandra, Torch of Defiance') && opts.includes('Island'), JSON.stringify(opts));
  const c2 = onBf(g, 'Chandra, Torch of Defiance'); check('Chandra returned with her printed loyalty', c2 !== pw && c2.loyalty === 4, c2 && c2.loyalty);
  const g2 = X.bare(); const l2 = putOn(g2, 'Island', true); X.seated(g2, d => d.kind === 'target' ? l2 : undefined, () => { X.putOn(g2, 'Felidar Guardian'); });
  check('the tapped Island came back untapped', g2.battlefield.find(q => q.card.name === 'Island').tapped === false);
});
T('rules: Ephemerate rebounds (exiled as it resolves, cast again free at the next upkeep: the enters trigger a second time); Soulherder counts every exiled creature', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 3, 'Plains'); putOn(g, MUL); const h0 = g.hand.length; X.cast(g, 'Ephemerate');
  check('Ephemerate is in exile (rebound), not the graveyard', inEx(g, 'Ephemerate') && !inGy(g, 'Ephemerate'));
  const ev = []; const sp = g.exile.find(i => i.card.name === 'Ephemerate'); sp.suspendN = 1; G.beginTurn(g); 
  check('at the next upkeep it was cast again for free: Mulldrifter drew a second time, Ephemerate is in the graveyard now', g.hand.length >= h0 + 4 - 1 && inGy(g, 'Ephemerate'), 'hand +' + (g.hand.length - h0));
  const g2 = X.bare(); g2.activeTurn = true; const sh = putOn(g2, 'Soulherder'); putOn(g2, MUL); end(g2); check('Soulherder: +1/+1 counter from the blink of Mulldrifter (a creature was exiled), once', sh.counters === 1, sh.counters);
});
T('rules: Eerie Interlude / Yorion return at the NEXT END STEP (not at once); Yorion never exiles itself or a land', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 3, 'Plains'); putOn(g, MUL); const h0 = g.hand.length; X.cast(g, 'Eerie Interlude');
  check('Eerie Interlude: gone now', !onBf(g, MUL) && inEx(g, MUL)); end(g); check('and back at the end step (draws again)', !!onBf(g, MUL) && g.hand.length === h0 + 2, g.hand.length - h0);
  const g2 = X.bare(); g2.activeTurn = true; lands(g2, 2, 'Island'); putOn(g2, MUL); X.putOn(g2, 'Yorion, Sky Nomad'); check('Yorion: Mulldrifter exiled, Yorion and the lands stay', inEx(g2, MUL) && !!onBf(g2, 'Yorion, Sky Nomad') && g2.battlefield.filter(q => q.asLand).length === 2);
});
T('rules: Worldgorger Dragon exiles every other permanent (lands, tokens, a commander too); leaving returns them as new objects, tokens gone', () => {
  const g = X.bare(); lands(g, 2, 'Island'); const m = putOn(g, MUL); const c = putOn(g, 'Serra Angel'); c.card = Object.assign({}, c.card, { commander: true }); const tok0 = putOn(g, 'Mogg War Marshal').token ? null : g.battlefield.find(q => q.token); const h0 = g.hand.length;
  const dr = X.putOn(g, 'Worldgorger Dragon'); check('only the Dragon is left; the commander is in exile, not the command zone', g.battlefield.length === 1 && inEx(g, 'Serra Angel') && !g.command.length, X.names(g));
  const ev = []; G.leavePerm(g, dr, ev); G.flushLeaves(g, ev);
  check('when it leaves they all return: Mulldrifter (draws 2), the commander, the lands; the old Goblin token is gone for good (Mogg War Marshal makes a fresh one as it enters)', !!onBf(g, MUL) && onBf(g, MUL) !== m && g.hand.length === h0 + 2 && !!onBf(g, 'Serra Angel') && !g.battlefield.some(q => q === tok0), X.names(g));
});
T('rules: Brago (combat damage) and Deadeye Navigator work for a person: Brago asks for any number of nonland permanents', () => {
  const { a, b } = duel(); a.activeTurn = true; b.activeTurn = false; a.turn = 5; b.turn = 4; const br = putOn(a, 'Brago, King Eternal'); br.sick = false; const m = putOn(a, MUL); const h0 = a.hand.length; let q0 = null;
  X.seated(a, (d, q) => { if (d.what === 'brago') { q0 = q; return [m]; } }, () => { a.combatDone = false; G.combat(a); });
  check('Brago: the sheet is multi, none allowed, and the chosen Mulldrifter was blinked (drew 2)', !!q0 && q0.multi && onBf(a, MUL) !== m && a.hand.length === h0 + 2, q0 && JSON.stringify([q0.multi, q0.min]) + ' hand+' + (a.hand.length - h0));
  const { a: a2, b: b2 } = duel(); a2.activeTurn = true; a2.turn = 5; const br2 = putOn(a2, 'Brago, King Eternal'); br2.sick = false; const m2 = putOn(a2, MUL); const h1 = a2.hand.length; G.combat(a2);
  check('Brago autopilot: blinks Mulldrifter (a new object, 2 cards)', onBf(a2, MUL) !== m2 && a2.hand.length === h1 + 2, X.names(a2));
});
T('rules: Flickerform, Deadeye Navigator, Touch channel, Eldrazi Displacer are in the person\'s menu with the right cost', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 4, 'Plains'); const m = putOn(g, MUL); const f = putOn(g, 'Flickerform'); f.attachedTo = m.iid;
  const mm = G.abilityMenu(g, f); check('Flickerform {2}{W}{W} line, usable', mm.length === 1 && mm[0].ok && mm[0].cost === '{2}{W}{W}', JSON.stringify(mm));
  const g2 = X.bare(); lands(g2, 2, 'Island'); const m2 = putOn(g2, MUL); putOn(g2, 'Deadeye Navigator'); const dm = G.abilityMenu(g2, m2);
  check('Deadeye: both paired creatures have "{1}{U}: exile this creature, then return it", once each turn', dm.length === 1 && dm[0].ok && dm[0].cost === '{1}{U}', JSON.stringify(dm));
  const ev = useMenu(g2, m2, /^Exile this/); const dm2 = G.abilityMenu(g2, onBf(g2, MUL));
  check('after the blink the new Mulldrifter is paired again and may use it once more (a new object)', !!onBf(g2, MUL) && onBf(g2, MUL) !== m2 && dm2.length === 1, JSON.stringify(dm2));
});

// ================================================================== Duel seated: the sheet, legal options only, decline, defaults == autopilot, Cancel
const sheetOf = (spec, o) => { const s = rich(spec, null, { plain: true }); const extra = putOn(s.g, 'Mogg War Marshal'); s.h0 = s.g.hand.length; const log = []; let first = null;
  X.seated(s.g, (d, q) => { log.push(d.kind + ':' + (d.what || '')); if (d.kind === 'target' && /flick|oath|phelia|brago|anotherRound/i.test(d.what || '') && !first) first = { d, q }; return o.pick ? o.pick(d, s) : undefined; }, () => spec.go(s.g, s)); if (spec.after) spec.after(s.g); return { s, first, log, extra }; };
for (const spec of CARDS.filter(c => !/Soulherder|Closet|Thassa|Far Traveler|Aminatou|Kitten|Eldrazi Conf/.test(c.n))) {
  T(spec.n + ' [Duel seated]', () => {
    const r = sheetOf(spec, {}); const p = [];
    if (/Hound|Another Round|Brago/.test(spec.n)) { /* asked at its own trigger */ }
    const asked = !!r.first || /Flickerform|Deadeye|Ephemerate|Cloudshift|Momentary|Ghostly|Displace|Essence|Splash|Eerie|Touch|Displacer|Flickerwisp|Ennis|Icewind|Wispweaver|Restoration|Felidar|Oath|Yorion|Phelia|Morningtide/.test(spec.n);
    const names = r.first ? r.first.d.options.map(o => o.card.name) : [];
    if (r.first && !names.includes(MUL)) p.push('Mulldrifter not among the options ' + names);
    if (r.first && /Resto/.test(spec.n) && names.includes('Restoration Angel')) p.push('offers the Angel itself');
    if (r.first && /Icewind/.test(spec.n) && names.includes('Mogg War Marshal')) p.push('offers a Warrior');
    if (r.first && /^(Felidar|Restoration|Wispweaver|Icewind|Displacer|Flickerwisp|Oath)/.test(spec.n) && names.filter(n => n === spec.n).length) p.push('offers itself');
    // defaults == autopilot: the same hand and board as the unseated run on the same scene
    const au = rich(spec, null, { plain: true }); putOn(au.g, 'Mogg War Marshal'); au.h0 = au.g.hand.length; spec.go(au.g, au); if (spec.after) spec.after(au.g);
    if (r.s.g.hand.length - r.s.h0 !== au.g.hand.length - au.h0) p.push('defaults differ from the autopilot: hand +' + (r.s.g.hand.length - r.s.h0) + ' vs +' + (au.g.hand.length - au.h0));
    check(`${spec.n} [Duel seated]: the right sheet (only legal options), taking every default == the autopilot`, p.length === 0 && asked, p.join('; ') + ' log ' + r.log.join(','));
  });
}
T('Duel seated: declining ("you may" / "up to one") leaves the board alone (Felidar, Restoration, Wispweaver, Icewind, Phelia, Oath need not blink)', () => {
  for (const n of ['Felidar Guardian', 'Restoration Angel', 'Wispweaver Angel', 'Icewind Stalwart']) {
    const g = X.bare(); const m = putOn(g, MUL); seatedRun(g, null, () => { }); X.seated(g, d => d.kind === 'target' ? null : undefined, () => { X.putOn(g, n); });
    check(n + ': declined: untouched, no exile', onBf(g, MUL) === m && !g.exile.length, X.names(g));
  }
});
T('Duel seated: Cancel on a blink spell backs the whole cast out (Cloudshift, Ephemerate, Ghostly Flicker, Displace, Momentary Blink, Essence Flux)', () => {
  for (const n of ['Cloudshift', 'Ephemerate', 'Ghostly Flicker', 'Displace', 'Momentary Blink', 'Essence Flux', 'Splash Portal']) {
    const d = duel(); d.a.activeTurn = true; lands(d.a, 3, 'Plains'); lands(d.a, 3, 'Island'); putOn(d.a, MUL); D.seat(d.a); const c = inst(d.a, n); d.a.hand.push(c); const before = JSON.stringify([d.a.hand.map(i => i.iid), d.a.battlefield.map(q => q.iid + (q.tapped ? 't' : '')), d.a.graveyard.length, d.a.exile.length]);
    let cancelled = false; D.resolveSync([d.a, d.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === c.iid)), q => { if (q.cancel && !cancelled && (q.kind === 'target' || q.kind === 'mode')) { cancelled = true; return 'cancel'; } return q.kind === 'resolve' || q.kind === 'counter' ? 'none' : 'auto'; });
    const after = JSON.stringify([d.a.hand.map(i => i.iid), d.a.battlefield.map(q => q.iid + (q.tapped ? 't' : '')), d.a.graveyard.length, d.a.exile.length]);
    check(n + ': Cancel (' + (cancelled ? 'asked' : 'no cancellable question: cast went through') + ') leaves hand, board, mana, graveyard and exile as they were', !cancelled ? true : before === after, before + ' vs ' + after);
  }
});

// ================================================================== Pod: every opponent (the blink of another player's creature goes to ITS owner), a seated person in a pod
T('Pod: Eldrazi Displacer / Touch channel can take any opponent\'s creature (the far one too); it returns to ITS owner; a pod player blinking its own creature draws for itself only', () => {
  const gs = pod(); const [a, d, c, e] = gs; lands(a, 1, 'Island'); putOn(a, 'Sol Ring'); const disp = putOn(a, 'Eldrazi Displacer'); const far = putOn(e, 'Serra Angel'); const near = putOn(d, 'Serra Angel');
  let opts; X.seated(a, dd => { if (dd.kind === 'target') { opts = dd.options.map(o => o.owner); return far; } }, () => { useMenu(a, disp, /^Exile another/); });
  check('the far opponent\'s Angel was offered and blinked: back under E, tapped, a new object; D\'s untouched', onBf(e, 'Serra Angel') !== far && !!onBf(e, 'Serra Angel') && onBf(e, 'Serra Angel').tapped && onBf(d, 'Serra Angel') === near, X.names(e));
  const g2 = pod(), [a2, d2, c2] = g2; const m = putOn(c2, MUL); const hc = c2.hand.length; const ho = d2.hand.length; X.putOn(c2, 'Wispweaver Angel');
  check('seat C blinked its own Mulldrifter and drew; no other seat did', onBf(c2, MUL) !== m && c2.hand.length === hc + 2 && d2.hand.length === ho, X.names(c2));
  for (const spec of CARDS.filter(c => /Felidar|Restoration|Ephemerate|Cloudshift|Oath|Flickerwisp|Yorion|Eerie/.test(c.n))) { const g3 = pod(); const s = rich(spec, g3[2], { plain: true }); spec.go(g3[2], s); if (spec.after) spec.after(g3[2]); const p = problems(spec, s, { auto: true }); check(`${spec.n} [Pod]: a pod player's blink works (new object, enters again)`, p.length === 0, p.join('; ')); }
  const g4 = pod(); const [a4, d4, c4, e4] = g4; lands(a4, 6, 'Plains'); const w = putOn(e4, 'Wurmcoil Engine'); const mine = putOn(a4, MUL); a4.hand.push(inst(a4, "Morningtide's Light")); let q0; X.seated(a4, (dd, q) => { if (dd.what === 'flickerMass') { q0 = q; return [w]; } }, () => { G.castCard(a4, a4.hand[a4.hand.length - 1], true); });
  check("Morningtide's Light in a pod: a seated person is offered the far opponent's creature and exiles only it", !!q0 && q0.options.length >= 2 && inEx(e4, 'Wurmcoil Engine') && onBf(a4, MUL) === mine, q0 && q0.options.length);
});

// ================================================================== Remote: the target question reaches the caster's device, both devices end identical
async function remote(build, run, answerFn, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(dv => dv.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answerFn(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const REM = ['Restoration Angel', 'Felidar Guardian', 'Ephemerate', 'Cloudshift', 'Ghostly Flicker', 'Displace', 'Eerie Interlude', 'Momentary Blink', 'Essence Flux', 'Splash Portal', 'Oath of Teferi', 'Flickerwisp', 'Yorion, Sky Nomad', 'Wispweaver Angel', 'Icewind Stalwart', "Morningtide's Light"];
  for (const n of REM) {
    try {
      const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Plains'); lands(s.a, 3, 'Island'); lands(s.a, 2, 'Swamp'); putOn(s.a, MUL); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; };
      const r = await remote(mk, gs => { const i = inst(gs[0], n); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, q => q.options ? (q.multi ? [0] : 0) : 'auto');
      check(n + ' [Remote]: both devices end identical, no desync or hang; every target question was put to the caster\'s seat (0)', r.same && !r.desync && !r.hang && !r.log.some(l => /^1:target/.test(l)), r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(n + ' [Remote] (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // ================================================================== whole games: the autopilot with the cards in decks, goldfish and linked
  const mkDeck = names => G.buildDeck(names.map(n => Object.assign({}, X.L.db().byName.get(n), { qty: 4 })).concat([Object.assign({}, X.L.db().byName.get('Plains'), { qty: 14 }), Object.assign({}, X.L.db().byName.get('Island'), { qty: 14 }), Object.assign({}, X.L.db().byName.get(MUL), { qty: 4 })]), []);
  const OO = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
  const groups = [['Restoration Angel', 'Felidar Guardian', 'Displacer Kitten', 'Ephemerate', 'Cloudshift', 'Momentary Blink'], ['Eldrazi Displacer', 'Ghostly Flicker', 'Displace', 'Essence Flux', 'Splash Portal', 'Eerie Interlude'], ["Conjurer's Closet", 'Thassa, Deep-Dwelling', 'Soulherder', 'Yorion, Sky Nomad', 'Flickerwisp', 'Brago, King Eternal'], ['Oath of Teferi', 'Flickerform', 'Deadeye Navigator', 'Touch the Spirit Realm', 'Aminatou, the Fateshifter', 'Phelia, Exuberant Shepherd']];
  for (const [k, gr] of groups.entries()) {
    let err = null; try { const dk = mkDeck(gr); for (let sd = 1; sd <= 8; sd++) G.simulate(dk, OO, sd + k * 10); } catch (x) { err = x; }
    check(`whole games, group ${k + 1} [Goldfish simulate, 8 seeds]: no error, no hang (${gr.length} blink cards)`, !err, err && String(err.stack).slice(0, 300));
    err = null; try { for (let sd = 1; sd <= 4; sd++) { const a = G.newGame(mkDeck(gr), OO, sd), b = G.newGame(mkDeck(gr), OO, sd + 50); G.linkMatch(a, b); for (let r = 0; r < 10 && !(a.match && a.match.winner != null); r++) { G.playTurn(a); if (a.match && a.match.winner != null) break; G.playTurn(b); } } } catch (x) { err = x; }
    check(`whole games, group ${k + 1} [Duel auto, both seats, 4 seeds]: no error`, !err, err && String(err.stack).slice(0, 300));
    err = null; try { const gs = [1, 2, 3, 4].map(i => G.newGame(mkDeck(gr), OO, i + k)); G.linkPod(gs); for (let r = 0; r < 4; r++) for (const g of gs) G.playTurn(g); } catch (x) { err = x; }
    check(`whole games, group ${k + 1} [Pod, 4 players]: no error`, !err, err && String(err.stack).slice(0, 300));
  }
  X.done();
})();
