// BLINK-A: every blink-style card, in every mode. The owner: "review all blink style cards and confirm they are being played as intended in all modes."
// A blink is "exile, then return": the permanent LEAVES the battlefield (its leave triggers fire, what it holds in exile is released), then a NEW object enters:
// enters triggers fire again, counters/damage are gone, summoning sick (unless haste), an Aura is put into the graveyard, Equipment is unattached, a token ceases to exist,
// a commander stays a blink (no command zone), a stolen creature comes back under its OWNER's control ("under your control" cards: under the blinker's).
// Modes, per card: Practice (a seated person picks, rich board) | Goldfish (the autopilot picks) | Duel auto (both seats, the opponent controlling it, a creature you control but do not own)
//   | Duel seated (the sheet, legal options only, Cancel, defaults == autopilot) | Pod | Remote (the question reaches the caster's device; both devices end the same).
const NAMES = ['Restoration Angel', 'Felidar Guardian', 'Displacer Kitten', 'Eldrazi Displacer', 'Aminatou, the Fateshifter', 'Phelia, Exuberant Shepherd', 'Touch the Spirit Realm', 'Eldrazi Confluence', 'Oath of Teferi', 'Flickerform',
  'Deadeye Navigator', 'Ephemerate', 'Cloudshift', 'Momentary Blink', 'Ghostly Flicker', 'Displace', 'Essence Flux', 'Splash Portal', 'Eerie Interlude', "Conjurer's Closet", 'Thassa, Deep-Dwelling', 'Soulherder', 'Yorion, Sky Nomad', 'Flickerwisp',
  'Brago, King Eternal', 'Worldgorger Dragon', 'Ennis, Debate Moderator', 'Icewind Stalwart', 'Flickering Hound', 'Wispweaver Angel', "Morningtide's Light", 'Far Traveler', 'Another Round', 'Oblivion Ring', 'Fiend Hunter', 'Animate Dead',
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


module.exports = { X, G, D, check, putOn, lands, inst, T, duel, by, MUL, onBf, inEx, inGy, end, txt, pod, answer, seatedRun, menuAt, useMenu, CARDS, rich, problems };
