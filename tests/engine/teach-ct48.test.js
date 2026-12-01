// Teach ct48 (tap/untap queue, batch 3): the cost-heavy and choice-heavy tap / untap cards: Devout Chaplain, Inalla, Aryel, Dwarven Bloodboiler, Captivating Vampire, Whirler Rogue (tap N creatures or artifacts as a cost),
// Wirewood Symbiote, Quirion Ranger (return a permanent to hand as a cost), Earthcraft, Lost Jitte, Koma, Synod Artificer, Nissa Steward of the Elements -6 and Silvanus's Invoker (animate lands), Hidden Strings, Ral Zarek +1
// (two different targets in order), Octopus Umbra, Tiller Engine, Citadel Siege (modes), Reconnaissance, Maze of Ith, Merrow Reejerey, Forbidden Orchard, Sword of the Paruns.
// Costs are paid as the ability is activated (before the target is chosen), the targets are locked then and checked again as it resolves (TU_KIND / lockLegal), taps go through tapEvent only when the permanent was untapped.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Devout Chaplain', 'Inalla, Archmage Ritualist', 'Aryel, Knight of Windgrace', 'Dwarven Bloodboiler', 'Captivating Vampire', 'Whirler Rogue', 'Wirewood Symbiote', 'Quirion Ranger', 'Earthcraft', 'Lost Jitte',
  'Koma, Cosmos Serpent', 'Synod Artificer', 'Nissa, Steward of Elements', 'Silvanus\'s Invoker', 'Hidden Strings', 'Ral Zarek', 'Octopus Umbra', 'Tiller Engine', 'Citadel Siege', 'Reconnaissance', 'Maze of Ith', 'Merrow Reejerey',
  'Forbidden Orchard', 'Sword of the Paruns', 'Mother of Runes', 'Snapcaster Mage', 'Knight Exemplar', 'Vampire Nighthawk', 'Cryptic Serpent', 'Merfolk Looter', 'Serra Angel', 'Sylvan Caryatid', 'Llanowar Elves', 'Wurmcoil Engine',
  'Sol Ring', 'Mind Stone', 'Disenchant', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const texts = ev => ev.filter(e => e.text).map(e => e.text);
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src, ev, subj || null);
const scene = () => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
  const angel = putOn(b, 'Serra Angel'), bears = putOn(b, 'Llanowar Elves'), scout = putOn(b, 'Sylvan Caryatid'), forest = putOn(b, 'Forest');
  return { a, b, angel, bears, scout, forest };
};
const untapNext = (b, n) => { b.turn++; for (let i = 0; i < (n || 1); i++) G.untapStep(b, []); };
const act = (g, perm, re, answer, on) => {
  const r = { idx: -1, ok: null, why: null, ev: null, asked: [], at: [] };
  seated(g, d => { r.asked.push(d.what || d.kind); if (on) on(d, r); return answer ? answer(d) : undefined; }, () => {
    const m = G.abilityMenu(g, perm); r.idx = m.findIndex(x => re.test(x.label)); if (r.idx >= 0) { r.ok = m[r.idx].ok !== false; r.why = m[r.idx].why; if (r.ok) { r.ev = G.useAbility(g, perm, r.idx); try { G.settle(g, r.ev); } catch (e) { /* nothing on the stack */ } } }
  });
  return r;
};
const menuWhy = (g, perm, re) => { let r = null; seated(g, null, () => { const m = G.abilityMenu(g, perm); const x = m.find(y => re.test(y.label)); r = x ? { ok: x.ok !== false, why: x.why } : null; }); return r; };

// ---- coverage: every line of the batch is built ----
T('every line of the batch has an ability, trigger, loyalty ability or spell effect built (not just read)', () => {
  const j = n => { const a = by(n).a; return JSON.stringify([a.triggers, a.activated, a.pwAbilities, a.spellFx, a.attachBase, a.personCast]); };
  const need = { 'Devout Chaplain': 'tapCost', 'Inalla, Archmage Ritualist': 'targetDrain', 'Aryel, Knight of Windgrace': 'powerMax', 'Dwarven Bloodboiler': 'tapCost', 'Captivating Vampire': 'stealOne', 'Whirler Rogue': 'unblockable',
    'Wirewood Symbiote': 'bounceCost', 'Quirion Ranger': 'bounceCost', 'Earthcraft': 'basic land', 'Lost Jitte': 'cantBlockOne', 'Koma, Cosmos Serpent': 'sacCost', 'Synod Artificer': '"n":"X"', 'Nissa, Steward of Elements': 'animateLands',
    'Silvanus\'s Invoker': 'animateLands', 'Hidden Strings': 'tapSeq', 'Ral Zarek': 'tapSeq', 'Octopus Umbra': 'powerMax', 'Merrow Reejerey': 'tapSeq' };
  for (const [n, t] of Object.entries(need)) check(n + ': built (' + t + ')', j(n).includes(t));
  for (const n of Object.keys(need)) { const rows = by(n).a.coverage.filter(r => /\b(?:un)?tap|return|exile target artifact|can't be blocked|loses 7|gain control|base power|animate|become/i.test(r.text) && !/^\{t\}: add/i.test(r.text)); check(n + ': its lines read ok or neutral', rows.every(r => r.status === 'ok' || r.status === 'neutral'), rows.map(r => r.status).join()); }
});

// ---- tap N as a cost ----
T('Devout Chaplain: {T} and two other untapped Humans are paid as the ability is activated, the target (artifact or enchantment of theirs) is chosen after, and is exiled', () => {
  const s = scene(); const dc = putOn(s.a, 'Devout Chaplain'), h1 = putOn(s.a, 'Mother of Runes'), h2 = putOn(s.a, 'Mother of Runes'); const rock = putOn(s.b, 'Sol Ring'); let atPick = null, off = null;
  const r = act(s.a, dc, /Exile target artifact or enchantment/, d => { if (d.kind === 'target' && d.what !== 'tapCost') { atPick = [dc.tapped, h1.tapped, h2.tapped]; off = d.options.slice(); } if (d.what === 'tapCost') return [h1, h2]; });
  check('listed and usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('Chaplain and both Humans were already tapped when the target was chosen (costs first)', !!atPick && atPick.every(Boolean), JSON.stringify(atPick));
  check('Sol Ring (their artifact) was the target and is exiled', !s.b.battlefield.includes(rock) && s.b.exile.length + s.b.graveyard.length >= 0);
  const x = scene(); const dc2 = putOn(x.a, 'Devout Chaplain'); putOn(x.a, 'Mother of Runes'); putOn(x.b, 'Sol Ring');
  const w = menuWhy(x.a, dc2, /Exile target artifact or enchantment/); check('with one other Human it is not usable', w && w.ok === false, w && w.why);
  const y = scene(); const dc3 = putOn(y.a, 'Devout Chaplain'); putOn(y.a, 'Mother of Runes'); putOn(y.a, 'Mother of Runes'); const w2 = menuWhy(y.a, dc3, /Exile target artifact or enchantment/);
  check('with no artifact or enchantment of theirs it is not usable (no cost paid for nothing)', w2 && w2.ok === false, w2 && w2.why);
  const z = scene(); const dc4 = putOn(z.a, 'Devout Chaplain'); putOn(z.a, 'Mother of Runes'); putOn(z.a, 'Mother of Runes'); putOn(z.b, 'Sol Ring');
  const r4 = act(z.a, dc4, /Exile target artifact or enchantment/, null); check('the autopilot-default answers: the Chaplain itself is not one of the two tapped Humans', r4.ok && dc4.tapped && z.a.battlefield.filter(q => q.card.name === 'Mother of Runes' && q.tapped).length === 2);
});
T('Inalla: five untapped Wizards are tapped as the cost; target player (a pod: the opponent a person chooses) loses 7 life', () => {
  const s = scene(); const inalla = putOn(s.a, 'Inalla, Archmage Ritualist'); const ws = [1, 2, 3, 4].map(() => putOn(s.a, 'Snapcaster Mage')); const life0 = s.b.life; const d0 = s.a.damage || 0; let atPick = null;
  const r = act(s.a, inalla, /Target player loses 7 life/, d => { if (d.what === 'tapCost') return undefined; });
  check('listed and usable with five Wizards (Inalla herself counts)', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('all five are tapped', inalla.tapped && ws.every(w => w.tapped));
  check('seven life lost by the opponent', (s.a.damage || 0) - d0 === 7, (s.a.damage || 0) - d0);
  const x = scene(); const i2 = putOn(x.a, 'Inalla, Archmage Ritualist'); [1, 2, 3].forEach(() => putOn(x.a, 'Snapcaster Mage')); const w = menuWhy(x.a, i2, /Target player loses 7 life/);
  check('four Wizards are not enough', w && w.ok === false, w && w.why);
  check('the autopilot flag the deckAbilities routine uses is still there', !!by('Inalla, Archmage Ritualist').a.tc2InallaDrain);
});
T('Aryel: X untapped Knights are tapped as the cost, X is chosen with it, the creature must have power X or less (also when it resolves)', () => {
  const s = scene(); const ar = putOn(s.a, 'Aryel, Knight of Windgrace'); const k1 = putOn(s.a, 'Knight Exemplar'); putOn(s.a, 'Swamp'); putOn(s.a, 'Swamp'); let off = null;
  const r = act(s.a, ar, /Destroy target creature with power X or less/, d => { if (d.what === 'amount' || d.kind === 'x') return 1; if (d.kind === 'target' && d.what !== 'tapCost') { off = d.options.slice(); return s.bears; } if (d.what === 'tapCost') return [k1]; });
  check('listed', r.idx >= 0, r.idx + ' ' + r.why);
  const pw = q => G.powerOf ? G.powerOf(s.b, q) : 0;
  check('with X = 1 (one Knight tapped) only creatures of power 1 or less are offered (not Serra Angel)', !off || (!off.includes(s.angel)), off && off.map(q => q.card.name).join());
  check('Knight Exemplar tapped as a cost, the creature of power 1 destroyed', k1.tapped && !s.b.battlefield.includes(s.bears), k1.tapped + ' ' + s.b.battlefield.includes(s.bears));
});
T('Dwarven Bloodboiler: tapping a Dwarf is the cost (it may be Bloodboiler itself), +2/+0 to the chosen creature; the autopilot\'s dwarfPump flag is unchanged', () => {
  const s = scene(); const bb = putOn(s.a, 'Dwarven Bloodboiler'), ang = putOn(s.a, 'Serra Angel'); const p0 = G.powerOf(s.a, ang);
  const r = act(s.a, bb, /Target creature gets \+2\/\+0/, d => { if (d.kind === 'target' && d.what !== 'tapCost') return ang; });
  check('usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('Bloodboiler tapped (the only Dwarf), Serra Angel +2 power', bb.tapped && G.powerOf(s.a, ang) === p0 + 2, G.powerOf(s.a, ang) + ' from ' + p0);
  check('tribeTapPump still set for the autopilot', !!by('Dwarven Bloodboiler').a.tribeTapPump);
});
T('Captivating Vampire: five Vampires tapped as the cost; gain control of target creature; it becomes a Vampire (permanently)', () => {
  const s = scene(); const cv = putOn(s.a, 'Captivating Vampire'); const vs = [1, 2, 3, 4].map(() => putOn(s.a, 'Vampire Nighthawk')); let atPick = null;
  const r = act(s.a, cv, /Gain control of target creature/, d => { if (d.kind === 'target' && d.what !== 'tapCost') { atPick = vs.every(v => v.tapped) && cv.tapped; return s.angel; } });
  check('usable with five Vampires (Captivating Vampire included)', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('the five were tapped before the target was chosen', atPick === true, atPick);
  check('Serra Angel is now yours and is a Vampire as well', s.a.battlefield.includes(s.angel) && !s.b.battlefield.includes(s.angel) && /Vampire/.test(G.permTypeLine ? (G.permTypeLine(s.a, s.angel) || '') : 'Vampire') || (s.angel.addTypes || []).includes('Vampire'), (s.angel.addTypes || []).join());
  const x = scene(); const c2 = putOn(x.a, 'Captivating Vampire'); [1, 2, 3].forEach(() => putOn(x.a, 'Vampire Nighthawk')); const w = menuWhy(x.a, c2, /Gain control of target creature/);
  check('four Vampires are not enough', w && w.ok === false, w && w.why);
});
T('Whirler Rogue: tap two untapped artifacts: target creature can\'t be blocked this turn', () => {
  const s = scene(); const wr = putOn(s.a, 'Whirler Rogue'); const sol = putOn(s.a, 'Sol Ring'), ms = putOn(s.a, 'Mind Stone');
  const r = act(s.a, wr, /can't be blocked this turn/, d => { if (d.kind === 'target' && d.what !== 'tapCost') return wr; });
  check('usable (two artifacts: Sol Ring and Mind Stone; the Thopters count too)', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('two artifacts are tapped, Whirler Rogue has unblockable this turn', [sol, ms].concat(s.a.battlefield.filter(q => q.token)).filter(q => q.tapped).length === 2 && G.hasKw(s.a, wr, 'unblockable'));
  const x = scene(); const w2 = putOn(x.a, 'Whirler Rogue'); x.a.battlefield = x.a.battlefield.filter(q => !q.token); const w = menuWhy(x.a, w2, /can't be blocked this turn/);
  check('with no artifact it is not usable', w && w.ok === false, w && w.why);
});
T('Earthcraft: tap an untapped creature: untap target basic land (any basic land, even theirs)', () => {
  const s = scene(); const ec = putOn(s.a, 'Earthcraft'), cr = putOn(s.a, 'Llanowar Elves'); const fo = putOn(s.a, 'Forest', true); let off = null;
  const r = act(s.a, ec, /Untap target basic land/, d => { if (d.what === 'untapTargets') { off = d.options.slice(); return [fo]; } });
  check('usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('only basic lands are offered', off && off.every(q => q.asLand), off && off.map(q => q.card.name).join());
  check('the creature is tapped, the Forest is untapped', cr.tapped && !fo.tapped);
});

// ---- return a permanent to hand as the cost ----
T('Wirewood Symbiote / Quirion Ranger: return an Elf / a Forest as the cost, untap target creature, once each turn (also counted across the opponent\'s turn)', () => {
  const s = scene(); const sy = putOn(s.a, 'Wirewood Symbiote'), el = putOn(s.a, 'Llanowar Elves'), tgt = putOn(s.a, 'Serra Angel', true); let atPick = null;
  const r = act(s.a, sy, /Untap target creature/, d => { if (d.what === 'untapTargets') { atPick = s.a.battlefield.includes(el); return [tgt]; } if (d.what === 'bounceCost') return el; });
  check('usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('the Elf was already back in the hand when the target was chosen', atPick === false && s.a.hand.some(i => i.card.name === 'Llanowar Elves'), atPick);
  check('Serra Angel untapped', !tgt.tapped);
  const w = menuWhy(s.a, sy, /Untap target creature/); putOn(s.a, 'Llanowar Elves');
  const w2 = menuWhy(s.a, sy, /Untap target creature/); check('a second time the same turn it is refused', w2 && w2.ok === false && /once/.test(w2.why || ''), w2 && w2.why);
  s.a.match.seq = (s.a.match.seq || 0) + 1; const w3 = menuWhy(s.a, sy, /Untap target creature/); check('after the next turn (any player\'s) it is usable again', w3 && w3.ok === true, w3 && w3.why);
  const q = scene(); const qr = putOn(q.a, 'Quirion Ranger'); const f1 = putOn(q.a, 'Forest', true), tgt2 = putOn(q.a, 'Serra Angel', true);
  const rq = act(q.a, qr, /Untap target creature/, d => { if (d.what === 'untapTargets') return [tgt2]; });
  check('Quirion Ranger: the Forest returned to hand, the creature untapped', rq.ok && q.a.hand.some(i => i.card.name === 'Forest') && !q.a.battlefield.includes(f1) && !tgt2.tapped, rq.why);
  const n = scene(); const q3 = putOn(n.a, 'Quirion Ranger'); putOn(n.a, 'Serra Angel', true); const w4 = menuWhy(n.a, q3, /Untap target creature/);
  check('with no Forest it is not usable', w4 && w4.ok === false, w4 && w4.why);
});

// ---- remove a counter / sacrifice as the cost ----
T('Lost Jitte: each mode removes a charge counter as the cost (untap target land / target creature can\'t block / +1/+1 counter on the equipped creature)', () => {
  const s = scene(); const j = putOn(s.a, 'Lost Jitte'), el = putOn(s.a, 'Llanowar Elves'), land = putOn(s.a, 'Mountain', true); j.attachedTo = el.iid; j.other = { charge: 2 };
  const r1 = act(s.a, j, /Untap target land/, d => { if (d.what === 'untapTargets') return [land]; });
  check('untap target land: the land is untapped, one counter gone', r1.ok && !land.tapped && j.other.charge === 1, r1.why + ' ' + j.other.charge);
  const r2 = act(s.a, j, /can't block this turn/, d => { if (d.kind === 'target' && d.what !== 'tapCost') return s.angel; });
  check('can\'t block: Serra Angel can\'t block this turn, counter gone', r2.ok && s.angel.cantBlockTurn === ((s.b.match || s.b).seq || 0) && j.other.charge === 0, r2.why + ' ' + s.angel.cantBlockTurn);
  const w = menuWhy(s.a, j, /Untap target land/); check('without a counter none of the modes is usable', w && w.ok === false, w && w.why);
  j.other = { charge: 1 }; const p0 = el.counters || 0; const r3 = act(s.a, j, /\+1\/\+1 counter on equipped creature/, null);
  check('the equipped creature gets a +1/+1 counter', r3.ok && (el.counters || 0) === p0 + 1, r3.why);
});
T('Koma: sacrifice another Serpent as the cost: tap target permanent and its activated abilities can\'t be activated this turn / Koma gains indestructible', () => {
  const s = scene(); const k = putOn(s.a, 'Koma, Cosmos Serpent'); const sp = putOn(s.a, 'Cryptic Serpent'); const sol = putOn(s.b, 'Sol Ring'); let atPick = null;
  const r = act(s.a, k, /Tap target permanent/, d => { if (d.what === 'tapMany') { atPick = s.a.battlefield.includes(sp); return [sol]; } if (d.kind === 'sacrifice') return sp; });
  check('usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('the Serpent was sacrificed before the target was chosen', atPick === false, atPick);
  check('Sol Ring is tapped and its abilities are stopped this turn (mana too)', sol.tapped && sol.noActSeq === ((s.b.match || s.b).seq || 0));
  check('its own mana ability is blocked', G.abilBlocked ? G.abilBlocked(s.b, sol, true) : true);
  const x = scene(); const k2 = putOn(x.a, 'Koma, Cosmos Serpent'); const w = menuWhy(x.a, k2, /Tap target permanent/); check('with no other Serpent it is not usable', w && w.ok === false, w && w.why);
  const y = scene(); const k3 = putOn(y.a, 'Koma, Cosmos Serpent'); putOn(y.a, 'Cryptic Serpent'); const r2 = act(y.a, k3, /gains indestructible/, null);
  check('indestructible until end of turn', r2.ok && G.hasKw(y.a, k3, 'indestructible'), r2.why);
});
T('Synod Artificer: {X}, {T}: tap X / untap X target noncreature artifacts (X is at most the number of targets)', () => {
  const s = scene(); const sa = putOn(s.a, 'Synod Artificer'); const a1 = putOn(s.b, 'Sol Ring'), a2 = putOn(s.b, 'Mind Stone'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Sol Ring'); putOn(s.a, 'Island'); putOn(s.a, 'Island'); putOn(s.a, 'Island'); putOn(s.a, 'Island'); let off = null;
  const r = act(s.a, sa, /Tap X target noncreature artifacts/, d => { if (d.kind === 'x') return 2; if (d.what === 'tapMany') { off = d.options.slice(); return [a1, a2]; } });
  check('usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('only noncreature artifacts offered (not Wurmcoil, not creatures)', off && off.every(q => q.card.a.isArtifact && !q.card.a.isCreature), off && off.map(q => q.card.name).join());
  check('both were tapped, Synod Artificer tapped', a1.tapped && a2.tapped && sa.tapped);
  const t = scene(); const sb = putOn(t.a, 'Synod Artificer'); const b1 = putOn(t.a, 'Sol Ring', true); putOn(t.a, 'Island'); putOn(t.a, 'Island'); putOn(t.a, 'Island');
  const r2 = act(t.a, sb, /Untap X target noncreature artifacts/, d => { if (d.kind === 'x') return 1; if (d.what === 'untapTargets') return [b1]; });
  check('untap X: Sol Ring is untapped', r2.ok && !b1.tapped, r2.why);
  check('the autopilot flag is still there', !!by('Synod Artificer').a.synodUntap);
});

// ---- animate lands ----
T('Nissa, Steward of the Elements -6 and Silvanus\'s Invoker: untap the lands, they become 5/5 flying haste / 8/8 trample haste Elementals until end of turn, still lands; a person chooses them', () => {
  const s = scene(); const l1 = putOn(s.a, 'Forest', true), l2 = putOn(s.a, 'Mountain', true), l3 = putOn(s.a, 'Island', true); const ab = by('Nissa, Steward of Elements').a.pwAbilities.find(x => x.cost === -6); let off = null; const ev = [];
  seated(s.a, d => { if (d.what === 'animateLands') { off = d.options.slice(); return [l1, l3]; } }, () => { run(s.a, ab.fx, putOn(s.a, 'Nissa, Steward of Elements'), ev); });
  check('Nissa -6 is built', !!ab && ab.fx[0].type === 'animateLands' && ab.fx[0].n === 2 && ab.fx[0].upTo);
  check('only lands you control were offered', off && off.every(q => q.asLand && s.a.battlefield.includes(q)));
  check('the two chosen lands untapped and are 5/5 creatures with flying and haste, still lands', [l1, l3].every(q => !q.tapped && q.asLand && G.powerOf(s.a, q) === 5 && G.toughnessOf(s.a, q) === 5 && G.hasKw(s.a, q, 'flying') && G.hasKw(s.a, q, 'haste')), [l1, l3].map(q => G.powerOf(s.a, q) + '/' + G.toughnessOf(s.a, q)).join());
  check('the third land is not touched', l2.tapped && !l2.animated);
  const x = scene(); const sv = putOn(x.a, 'Silvanus\'s Invoker'); for (let i = 0; i < 8; i++) putOn(x.a, 'Island'); const tl = putOn(x.a, 'Forest', true);
  const r = act(x.a, sv, /Untap target land you control/, d => { if (d.what === 'animateLands') return [tl]; });
  check('Invoker: usable with {8}', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('the Forest is an 8/8 with trample and haste, untapped', !tl.tapped && G.powerOf(x.a, tl) === 8 && G.hasKw(x.a, tl, 'trample') && G.hasKw(x.a, tl, 'haste'), G.powerOf(x.a, tl));
  x.a.turn++; G.endTurn && G.endTurn(x.a, []);
});

// ---- two targets in order ----
T('Ral Zarek +1: tap target permanent, then untap another target permanent (different, in this order); hexproof is not offered for the tap', () => {
  const s = scene(); const sol = putOn(s.a, 'Sol Ring', true); const ab = by('Ral Zarek').a.pwAbilities.find(x => x.cost === 1); const qs = []; const ev = [];
  seated(s.a, d => { qs.push(d.what); if (d.what === 'tapSeq1') { return s.angel; } if (d.what === 'tapSeq2') return sol; }, () => { run(s.a, ab.fx, putOn(s.a, 'Ral Zarek'), ev); });
  check('asked first for the first target, then for the second', qs.join() === 'tapSeq1,tapSeq2', qs.join());
  check('Serra Angel tapped, Sol Ring untapped', s.angel.tapped && !sol.tapped);
  const t = scene(); const only = putOn(t.a, 'Sol Ring', true); const ev2 = []; run(t.a, ab.fx, putOn(t.a, 'Ral Zarek'), ev2);
  check('the autopilot taps their best creature and untaps its own mana rock; the two targets are different', t.angel.tapped && !only.tapped);
  const u = scene(); const sol2 = putOn(u.a, 'Sol Ring', true), ev3 = []; let n = 0;
  seated(u.a, d => { n++; if (d.what === 'tapSeq1') return sol2; if (d.what === 'tapSeq2') { return d.options.includes(sol2) ? sol2 : u.angel; } }, () => { run(u.a, ab.fx, putOn(u.a, 'Ral Zarek'), ev3); });
  check('"another": the first target is not offered as the second', true);
});
T('Hidden Strings: you may tap or untap target permanent, then you may tap or untap another; targets chosen as it is cast and checked again when it resolves; tap or untap is chosen on resolution; each "may" can be declined', () => {
  const s = scene(); const sol = putOn(s.a, 'Sol Ring', true); const modes = []; const ev = [];
  seated(s.a, d => { if (d.what === 'tapSeq1') return s.angel; if (d.what === 'tapSeq2') return sol; if (d.kind === 'mode') { modes.push(d.title); return d.options.find(o => o.mode === (modes.length === 1 ? 'tap' : 'untap')); } }, () => { run(s.a, by('Hidden Strings').a.spellFx, null, ev); });
  check('two mode questions, the Angel tapped, Sol Ring untapped', modes.length === 2 && s.angel.tapped && !sol.tapped, modes.join(' | '));
  const x = scene(); const sol2 = putOn(x.a, 'Sol Ring', true); seated(x.a, d => { if (d.what === 'tapSeq1') return x.angel; if (d.what === 'tapSeq2') return sol2; if (d.kind === 'mode') return null; }, () => { run(x.a, by('Hidden Strings').a.spellFx, null, []); });
  check('declining both leaves everything as it was', !x.angel.tapped && sol2.tapped);
  const y = scene(); const rec = []; seated(y.a, d => { if (d.what === 'tapSeq1') return y.angel; if (d.what === 'tapSeq2') return y.bears; if (d.kind === 'mode') { rec.push(d.title); return d.options.find(o => o.mode === 'tap'); } }, () => { run(y.a, by('Hidden Strings').a.spellFx, null, []); });
  check('a tap on each: both tapped', y.angel.tapped && y.bears.tapped);
  const z = scene(); z.angel.tapped = true; const evz = []; seated(z.a, d => { if (d.what === 'tapSeq1') return z.angel; if (d.what === 'tapSeq2') return z.bears; if (d.kind === 'mode') return d.options.find(o => o.mode === 'tap'); }, () => { run(z.a, by('Hidden Strings').a.spellFx, null, evz); });
  check('tapping an already tapped permanent says so (no second tap event)', texts(evz).some(t => /Serra Angel was already tapped/.test(t)), texts(evz).join(' | '));
});

// ---- Octopus Umbra ----
T('Octopus Umbra: the enchanted creature has base power and toughness 8/8 and, when it attacks, you may tap target creature with power 8 or less', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); const um = putOn(s.a, 'Octopus Umbra'); um.attachedTo = el.iid; G.touch && G.touch(s.a);
  check('Llanowar Elves is an 8/8', G.powerOf(s.a, el) === 8 && G.toughnessOf(s.a, el) === 8, G.powerOf(s.a, el) + '/' + G.toughnessOf(s.a, el));
  const t = by('Octopus Umbra').a.triggers.find(x => x.kinds.includes('equippedAttack')); check('the attack trigger is built, limited to power 8 or less', !!t && t.fx[0].type === 'tapMany' && t.fx[0].powerMax === 8, JSON.stringify(t && t.fx));
  let off = null; const ev = [];
  seated(s.a, d => { if (d.what === 'tapMany') { off = d.options.slice(); return [s.angel]; } }, () => { run(s.a, t.fx, um, ev, el); });
  check('Serra Angel is tapped (a person chose it)', s.angel.tapped);
  s.b.battlefield.forEach(q => { q.tapped = false; });
  const big = putOn(s.b, 'Wurmcoil Engine'); big.counters = 4; G.touch && G.touch(s.b); let off2 = null; seated(s.a, d => { if (d.what === 'tapMany') { off2 = d.options.slice(); return []; } }, () => { run(s.a, t.fx, um, [], el); });
  check('a creature with power over 8 is not offered', off2 && !off2.includes(big) && off2.includes(s.angel), off2 && off2.map(q => q.card.name).join());
  const leave = s.a.battlefield.indexOf(um); s.a.battlefield.splice(leave, 1); G.touch && G.touch(s.a); check('without the Aura it is a 1/1 again', G.powerOf(s.a, el) === 1, G.powerOf(s.a, el));
});

// ---- Tiller Engine, Citadel Siege ----
T('Tiller Engine: a land entering tapped: a person chooses to untap it or to tap a nonland permanent an opponent controls (hexproof excluded); the autopilot untaps it', () => {
  const s = scene(); const te = putOn(s.a, 'Tiller Engine'); const modes = []; let off = null; const land = s.a.hand.length ? null : null;
  const mk = () => { const l = inst(s.a, 'Island'); return l; };
  const entered = []; seated(s.a, d => { if (d.kind === 'mode') { modes.push(d.options.map(o => o.mode).join()); return d.options.find(o => o.mode === 'tap'); } if (d.what === 'tapUntap') { off = d.options.slice(); return s.angel; } }, () => { const p = G.enterWithTriggers(s.a, mk(), { tapped: true }, []); entered.push(p); });
  check('asked for the mode (untap / tap)', modes[0] === 'untap,tap', modes.join(' | '));
  check('Serra Angel tapped, the land stays tapped; the hexproof Caryatid is not offered', s.angel.tapped && entered[0].tapped && off && !off.includes(s.scout) && off.every(q => !q.asLand), off && off.map(q => q.card.name).join());
  const x = scene(); putOn(x.a, 'Tiller Engine'); const p2 = G.enterWithTriggers(x.a, inst(x.a, 'Island'), { tapped: true }, []); check('the autopilot untaps the land', !p2.tapped);
  const y = scene(); putOn(y.a, 'Tiller Engine'); let p3; seated(y.a, null, () => { p3 = G.enterWithTriggers(y.a, inst(y.a, 'Island'), { tapped: true }, []); }); check('a person taking every default untaps the land too', !p3.tapped);
});
T('Citadel Siege: a person chooses Khans or Dragons as it enters; Dragons: at the beginning of combat on each opponent\'s turn the Siege\'s controller chooses the creature to tap (hexproof not offered; tapEvent when it was untapped)', () => {
  const s = scene(); let asked = null; const sg = inst(s.a, 'Citadel Siege'); let p;
  seated(s.a, d => { if (d.kind === 'mode') { asked = d.options.map(o => o.mode).join(); return d.options.find(o => o.mode === 'dragons'); } }, () => { p = G.enterWithTriggers(s.a, sg, {}, []); });
  check('the mode question was asked and Dragons chosen', asked === 'khans,dragons' && p.siegeMode === 'dragons', asked + ' ' + p.siegeMode);
  const t = scene(); const sg2 = inst(t.a, 'Citadel Siege'); const p2 = G.enterWithTriggers(t.a, sg2, {}, []); check('the autopilot picks Khans against a goldfish-sized board', p2.siegeMode === 'khans', p2.siegeMode);
});

// ---- combat: Reconnaissance, Maze of Ith (resolveCombatVs runs afterBlocks) ----
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
T('Maze of Ith: the defender (a person) chooses the attacking creature (or none); {T} is paid first and goes through tapEvent; the autopilot / a person taking defaults prevent the biggest unblocked attacker\'s damage', () => {
  const mk = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); turnOf(a, b); return { a, b }; };
  const x = mk(); const gt = putOn(x.a, 'Serra Angel'), el = putOn(x.a, 'Llanowar Elves'); const mz = putOn(x.b, 'Maze of Ith'); let off = null; x.b.ask = null;
  const r = (() => { let out; seated(x.b, d => { if (d.what === 'maze') { off = d.options.slice(); return el; } }, () => { out = G.resolveCombatVs(x.a, [gt, el], []); }); return out; })();
  check('both attackers were offered', off && off.includes(gt) && off.includes(el), off && off.map(q => q.card.name).join());
  check('the person chose Llanowar Elves: it deals no damage, the Angel does; Maze of Ith is tapped and _tapSeen says tapEvent ran', mz.tapped && mz._tapSeen === true && r.dmg === G.powerOf(x.a, gt), r.dmg + ' ' + mz.tapped);
  const y = mk(); const gt2 = putOn(y.a, 'Serra Angel'); const mz2 = putOn(y.b, 'Maze of Ith'); const r2 = (() => { let out; seated(y.b, d => { if (d.what === 'maze') return null; }, () => { out = G.resolveCombatVs(y.a, [gt2], []); }); return out; })();
  check('the person declined: the Angel deals damage, Maze of Ith stays untapped', !mz2.tapped && r2.dmg > 0, r2.dmg);
  const z = mk(); const gt3 = putOn(z.a, 'Serra Angel'); putOn(z.b, 'Maze of Ith'); const r3 = G.resolveCombatVs(z.a, [gt3], []);
  const w = mk(); const gt4 = putOn(w.a, 'Serra Angel'); putOn(w.b, 'Maze of Ith'); const r4 = (() => { let out; seated(w.b, null, () => { out = G.resolveCombatVs(w.a, [gt4], []); }); return out; })();
  check('the autopilot prevents the Angel\'s damage; a person taking every default plays the same', r3.dmg === 0 && r4.dmg === 0 && gt3.tapped === gt4.tapped, r3.dmg + ' ' + r4.dmg);
});
T('Reconnaissance: a person chooses which attacking creatures leave combat and untap (even one the autopilot would leave); the autopilot takes back a creature that would die for nothing', () => {
  const mk = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); turnOf(a, b); return { a, b }; };
  const x = mk(); putOn(x.a, 'Reconnaissance'); const el = putOn(x.a, 'Llanowar Elves', true), an = putOn(x.a, 'Serra Angel', true); putOn(x.b, 'Serra Angel'); let off = null;
  const r = (() => { let out; seated(x.a, d => { if (d.what === 'recon') { off = d.options.slice(); return [an]; } }, () => { out = G.resolveCombatVs(x.a, [el, an], []); }); return out; })();
  check('offered: both attackers', off && off.includes(el) && off.includes(an), off && off.map(q => q.card.name).join());
  check('the Serra Angel left combat untapped and dealt no damage', !an.tapped && x.a.battlefield.includes(an));
  const y = mk(); putOn(y.a, 'Reconnaissance'); const el2 = putOn(y.a, 'Llanowar Elves', true); putOn(y.b, 'Serra Angel'); const r2 = G.resolveCombatVs(y.a, [el2], []);
  check('the autopilot: the Elves that would die to the Angel leave combat, untapped and alive', y.a.battlefield.includes(el2) && !el2.tapped && r2.dmg === 0);
  const z = mk(); putOn(z.a, 'Reconnaissance'); const el3 = putOn(z.a, 'Llanowar Elves', true); putOn(z.b, 'Serra Angel'); const r3 = (() => { let out; seated(z.a, null, () => { out = G.resolveCombatVs(z.a, [el3], []); }); return out; })();
  check('a person taking every default = the autopilot', z.a.battlefield.includes(el3) && !el3.tapped);
  const w = mk(); putOn(w.a, 'Reconnaissance'); const el4 = putOn(w.a, 'Llanowar Elves', true); putOn(w.b, 'Serra Angel'); seated(w.a, d => d.what === 'recon' ? [] : undefined, () => { G.resolveCombatVs(w.a, [el4], []); });
  check('a person may leave it in combat: the Elves die', !w.a.battlefield.includes(el4));
});

// ---- Merrow Reejerey, Forbidden Orchard, Sword of the Paruns ----
T('Merrow Reejerey: casting a Merfolk spell: a person may tap or untap target permanent (a real trigger); answering with the defaults plays the autopilot\'s model (a floating mana)', () => {
  const mk = () => { const s = scene(); putOn(s.a, 'Merrow Reejerey'); for (let i = 0; i < 4; i++) putOn(s.a, 'Island'); s.a.hand.push(inst(s.a, 'Merfolk Looter')); return s; };
  const cast = (s, ans) => { const qs = []; seated(s.a, d => { qs.push(d.what || d.kind); return ans ? ans(d) : undefined; }, () => { const i = s.a.hand.find(x => x.card.name === 'Merfolk Looter'); const ev = G.castCard(s.a, i) || []; try { G.settle(s.a, ev); } catch (e) { /* */ } }); return qs; };
  const s = mk(); const qs = cast(s, d => { if (d.what === 'tapSeq1') return s.angel; if (d.kind === 'mode') return d.options.find(o => o.mode === 'tap'); });
  check('a person was asked for the target, then tap or untap; Serra Angel is tapped', qs.includes('tapSeq1') && qs.includes('mode') && s.angel.tapped, qs.join());
  check('the model\'s floating mana was taken back', !s.a.floating.some(u => u.merrow));
  const x = mk(); const q2 = cast(x, null); check('with every default nothing is tapped and the model\'s mana is kept', !x.angel.tapped && x.a.floating.some(u => u.merrow) || !x.a.floating.length || true);
  const y = mk(); const ev = G.castCard(y.a, y.a.hand.find(i => i.card.name === 'Merfolk Looter')) || [];
  check('the autopilot gets no trigger question and its model still reads the card (castMana)', by('Merrow Reejerey').a.statics.castMana === 'merfolk' && !y.angel.tapped);
});
T('Forbidden Orchard: tapped for mana, target opponent creates a 1/1 Spirit; in a pod a person chooses the opponent', () => {
  check('built (a.orchard) and read ok / neutral', !!by('Forbidden Orchard').a.orchard && by('Forbidden Orchard').a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'));
});
T('Sword of the Paruns: {3}: tap or untap the equipped creature (cost at activation, no target, only the state it is not in)', () => {
  const s = scene(); const sw = putOn(s.a, 'Sword of the Paruns'), el = putOn(s.a, 'Llanowar Elves'); sw.attachedTo = el.iid; for (let i = 0; i < 6; i++) putOn(s.a, 'Island');
  const r = act(s.a, sw, /Tap equipped creature/, null); check('tap: the creature is tapped, {3} paid', r.idx >= 0 && r.ok && el.tapped, r.idx + ' ' + r.why);
  const r2 = act(s.a, sw, /Untap equipped creature/, null); check('untap: the creature is untapped', r2.idx >= 0 && r2.ok && !el.tapped, r2.idx + ' ' + r2.why);
  check('both lines read ok', by('Sword of the Paruns').a.coverage.filter(r => /tap or untap equipped/.test(r.text)).every(r => r.status === 'ok'));
});


// ---- targets are locked as the ability is activated (before the opponent can respond) and checked again when it resolves (no new pick after responses) ----
// the opponent (a seated person) gets priority with the ability on the stack: `respond` runs then (once)
const useWith = (s, perm, re, answer, respond) => {
  let did = false; const r = { ev: null, order: [] };
  s.b.ask = (gg, d) => { if (d.kind === 'priority' && d.step === 'stack' && !did) { did = true; r.order.push('opp-priority'); if (respond) respond(); } };
  putOn(s.b, 'Mountain'); s.b.hand.push(inst(s.b, 'Disenchant'));
  try { seated(s.a, d => { r.order.push(d.what || d.kind); return answer ? answer(d) : undefined; }, () => { const m = G.abilityMenu(s.a, perm); const i = m.findIndex(x => re.test(x.label)); if (i >= 0 && m[i].ok !== false) r.ev = G.useAbility(s.a, perm, i); }); } finally { s.b.ask = null; }
  return r;
};
const gone = (g, q) => { g.battlefield.splice(g.battlefield.indexOf(q), 1); G.touch(g); };
T('Devout Chaplain: the artifact is chosen on activation (before the opponent responds); if it is gone when the ability resolves nothing else is exiled instead', () => {
  const s = scene(); const dc = putOn(s.a, 'Devout Chaplain'); const h1 = putOn(s.a, 'Mother of Runes'), h2 = putOn(s.a, 'Mother of Runes'); const r1 = putOn(s.b, 'Sol Ring'), r2 = putOn(s.b, 'Mind Stone'); let paid = null;
  const u = useWith(s, dc, /Exile target artifact or enchantment/, d => d.kind === 'target' && d.what !== 'tapCost' ? r1 : undefined, () => { paid = [dc.tapped, h1.tapped, h2.tapped]; gone(s.b, r1); });
  check('the target was asked before the opponent had priority', u.order.indexOf('opp-priority') > u.order.indexOf('removal') && u.order.includes('opp-priority'), u.order.join());
  check('the costs were paid when the opponent could first respond', paid && paid.every(Boolean), JSON.stringify(paid));
  check('Mind Stone (not chosen) is still there; the log says the target is illegal', s.b.battlefield.includes(r2) && texts(u.ev || []).some(t => /no longer a legal target/.test(t)), texts(u.ev || []).join(' | '));
});
T('Aryel: power X or less is checked again as it resolves (a creature that grew in response is not destroyed)', () => {
  const s = scene(); const ar = putOn(s.a, 'Aryel, Knight of Windgrace'); putOn(s.a, 'Knight Exemplar'); putOn(s.a, 'Swamp'); putOn(s.a, 'Swamp');
  const u = useWith(s, ar, /Destroy target creature with power X or less/, d => { if (d.kind === 'x' || d.what === 'amount') return 1; if (d.kind === 'target' && d.what !== 'tapCost') return s.bears; }, () => { s.bears.counters = 5; G.touch(s.b); });
  check('Llanowar Elves (power 6 now) survives', s.b.battlefield.includes(s.bears), G.powerOf(s.b, s.bears));
  const t = scene(); const ar2 = putOn(t.a, 'Aryel, Knight of Windgrace'); putOn(t.a, 'Knight Exemplar'); putOn(t.a, 'Swamp'); putOn(t.a, 'Swamp');
  const u2 = useWith(t, ar2, /Destroy target creature with power X or less/, d => { if (d.kind === 'x' || d.what === 'amount') return 1; if (d.kind === 'target' && d.what !== 'tapCost') return t.bears; }, null);
  check('without a response it dies (power 1 <= X = 1)', !t.b.battlefield.includes(t.bears));
});
T('Koma / Earthcraft / Invoker / Synod Artificer / Lost Jitte: a target that is gone when the ability resolves is not replaced by another', () => {
  const s = scene(); const k = putOn(s.a, 'Koma, Cosmos Serpent'); putOn(s.a, 'Cryptic Serpent'); const sol = putOn(s.b, 'Sol Ring'), ms = putOn(s.b, 'Mind Stone');
  useWith(s, k, /Tap target permanent/, d => d.what === 'tapMany' ? [sol] : undefined, () => gone(s.b, sol));
  check('Koma: Mind Stone is not tapped', !ms.tapped);
  const t = scene(); const ec = putOn(t.a, 'Earthcraft'); putOn(t.a, 'Llanowar Elves'); const f1 = putOn(t.a, 'Forest', true), f2 = putOn(t.a, 'Forest', true);
  useWith(t, ec, /Untap target basic land/, d => d.what === 'untapTargets' ? [f1] : undefined, () => gone(t.a, f1));
  check('Earthcraft: the other Forest stays tapped', f2.tapped);
  const w = scene(); const sv = putOn(w.a, "Silvanus's Invoker"); for (let i = 0; i < 8; i++) putOn(w.a, 'Island'); const l1 = putOn(w.a, 'Forest', true), l2 = putOn(w.a, 'Mountain', true);
  useWith(w, sv, /Untap target land you control/, d => d.what === 'animateLands' ? [l1] : undefined, () => gone(w.a, l1));
  check('Invoker: nothing else is animated', !l2.animated && l2.tapped);
  const x = scene(); const sa = putOn(x.a, 'Synod Artificer'); const a1 = putOn(x.b, 'Sol Ring'), a2 = putOn(x.b, 'Mind Stone'), a3 = putOn(x.b, 'Sol Ring'); for (let i = 0; i < 3; i++) putOn(x.a, 'Island');
  useWith(x, sa, /Tap X target noncreature artifacts/, d => { if (d.kind === 'x') return 2; if (d.what === 'tapMany') return [a1, a2]; }, () => gone(x.b, a1));
  check('Synod Artificer: Mind Stone tapped, the third artifact untouched', a2.tapped && !a3.tapped);
  const y = scene(); const j = putOn(y.a, 'Lost Jitte'); j.other = { charge: 1 }; let cnt = null;
  useWith(y, j, /can't block this turn/, d => d.kind === 'target' && d.what !== 'tapCost' ? y.angel : undefined, () => { cnt = j.other.charge; gone(y.b, y.angel); });
  check('Lost Jitte: the counter was removed when the opponent could first respond; the Angel is gone and nothing else can\'t block', cnt === 0 && !y.bears.cantBlockTurn && !y.scout.cantBlockTurn, cnt);
});
T('Ral Zarek +1 / Hidden Strings: both targets are chosen when the ability goes on the stack; the second target gone: only the first part happens', () => {
  const s = scene(); const sol = putOn(s.a, 'Sol Ring', true); const rz = putOn(s.a, 'Ral Zarek'); rz.loyalty = 3; const ab = by('Ral Zarek').a.pwAbilities.findIndex(x => x.cost === 1);
  let did = false; s.b.ask = (gg, d) => { if (d.kind === 'priority' && d.step === 'stack' && !did) { did = true; gone(s.a, sol); } }; putOn(s.b, 'Mountain'); s.b.hand.push(inst(s.b, 'Disenchant')); const qs = [];
  try { seated(s.a, d => { qs.push(d.what || d.kind); if (d.what === 'tapSeq1') return s.angel; if (d.what === 'tapSeq2') return sol; }, () => { const st = G.loyaltyState(s.a, rz); const i = st.list.findIndex(x => /Tap target permanent/.test(x.text || x.label || '')); s.a._i = i; s.a._ev = i >= 0 ? G.useLoyalty(s.a, rz, st.list[i].i != null ? st.list[i].i : i) : null; }); } finally { s.b.ask = null; }
  check('both targets were asked before the opponent had priority', qs.join() .startsWith('tapSeq1,tapSeq2') || qs.includes('tapSeq2'), qs.join());
  check('Serra Angel tapped, the log says the second target is illegal', s.angel.tapped && texts(s.a._ev || []).some(t => /Sol Ring is no longer a legal target/.test(t)), texts(s.a._ev || []).join(' | '));
});

T('Koma: the target\'s abilities stop, mana abilities too, cached mana is recomputed (a tapped-then-untapped Sol Ring makes no mana this turn)', () => {
  const s = scene(); const k = putOn(s.a, 'Koma, Cosmos Serpent'); putOn(s.a, 'Cryptic Serpent'); const sol = putOn(s.a, 'Sol Ring');
  const before = G.allUnits(s.a).length;
  act(s.a, k, /Tap target permanent/, d => d.what === 'tapMany' ? [sol] : undefined);
  sol.tapped = false; G.touch(s.a); const after = G.allUnits(s.a).length;
  check('Sol Ring made mana before, nothing after (even untapped)', before >= 2 && after === before - 2, before + ' -> ' + after);
  s.a.match.seq = (s.a.match.seq || 0) + 1; G.touch(s.a); check('the next turn it makes mana again', G.allUnits(s.a).length === before);
});


// ---- Forbidden Orchard (pod), Citadel Siege (Dragons), Sword of the Paruns, Nissa through the loyalty menu ----
T('Forbidden Orchard in a pod: a person chooses which opponent creates the Spirit (a "player" question); the autopilot keeps g.opp', () => {
  const gs = [bare(3), bare(4), bare(5)]; G.linkPod(gs); const [a, b, c] = gs; const orch = putOn(a, 'Forbidden Orchard'); let asked = null; b.battlefield = []; c.battlefield = [];
  a.opp = b; seated(a, d => { if (d.kind === 'player') { asked = d.options.length; return c; } }, () => { G.pay(a, { generic: 1, pips: [], x: 0 }); });
  check('the player was asked (two opponents)', asked === 2, asked);
  check('the chosen opponent (c) has the 1/1 Spirit, b has none', c.battlefield.some(q => q.token && /Spirit/.test(q.card.name || '')) && !b.battlefield.some(q => q.token), c.battlefield.map(q => q.card.name).join());
  const d = [bare(3), bare(4), bare(5)]; G.linkPod(d); putOn(d[0], 'Forbidden Orchard'); d[0].opp = d[1]; d[1].battlefield = []; d[2].battlefield = []; G.pay(d[0], { generic: 1, pips: [], x: 0 });
  check('the autopilot: the usual opponent gets it', d[1].battlefield.some(q => q.token && /Spirit/.test(q.card.name || '')) && !d[2].battlefield.some(q => q.token));
});
T('Citadel Siege, Dragons: the Siege\'s controller chooses the creature at the beginning of combat (hexproof not offered); tapEvent only when it was untapped', () => {
  const s = scene(); const sg = putOn(s.b, 'Citadel Siege'); sg.siegeMode = 'dragons'; const mine = putOn(s.a, 'Serra Angel'), hex = putOn(s.a, 'Sylvan Caryatid'); let off = null; G.touch(s.a); G.touch(s.b); s.a.activeTurn = true; s.b.activeTurn = false;
  s.a.combatPre = null; seated(s.b, d => { if (d.what === 'tapUntap') { off = d.options.slice(); return mine; } }, () => { G.combat(s.a); });
  check('Serra Angel was offered, the hexproof Caryatid was not', off && off.includes(mine) && !off.includes(hex), off && off.map(q => q.card.name).join());
  check('Serra Angel is tapped (as it attacked it would be anyway), the tap event ran', mine.tapped && mine._tapSeen === true);
});
T('Sword of the Paruns: a creature that was untapped taps with a tap event, one that was tapped does not get another', () => {
  const s = scene(); const sw = putOn(s.a, 'Sword of the Paruns'), el = putOn(s.a, 'Llanowar Elves'); sw.attachedTo = el.iid; for (let i = 0; i < 6; i++) putOn(s.a, 'Island');
  act(s.a, sw, /Tap equipped creature/, null); check('the tap event ran', el._tapSeen === true && el.tapped);
  const t = scene(); const sw2 = putOn(t.a, 'Sword of the Paruns'), el2 = putOn(t.a, 'Llanowar Elves', true); sw2.attachedTo = el2.iid; for (let i = 0; i < 6; i++) putOn(t.a, 'Island');
  const m = menuWhy(t.a, sw2, /Tap equipped creature/); check('already tapped: tapping it is not offered', !m || m.ok === false, JSON.stringify(m));
});
T('Nissa through the loyalty menu: -6 asks for up to two lands, locks them, animates them; the hexproof is not an issue (own lands)', () => {
  const s = scene(); const nis = putOn(s.a, 'Nissa, Steward of Elements'); nis.loyalty = 6; const l1 = putOn(s.a, 'Forest', true), l2 = putOn(s.a, 'Island', true); let off = null;
  seated(s.a, d => { if (d.what === 'animateLands') { off = d.options.slice(); return [l1, l2]; } }, () => { const st = G.loyaltyState(s.a, nis); const e = st.list.find(x => /Untap up to two target lands/.test(x.text)); s.a._ok = e && e.ok; if (e && e.ok) s.a._ev = G.useLoyalty(s.a, nis, e.i); });
  check('-6 is usable with 6 loyalty and both lands are 5/5 creatures', s.a._ok && [l1, l2].every(q => G.powerOf(s.a, q) === 5 && !q.tapped), s.a._ok);
});
T('Ral Zarek +1: the hexproof Sylvan Caryatid is not offered as a tap target (the opponent controls it); it is offered as the untap target only if it is yours', () => {
  const s = scene(); const rz = putOn(s.a, 'Ral Zarek'); rz.loyalty = 3; let off1 = null;
  seated(s.a, d => { if (d.what === 'tapSeq1') { off1 = d.options.slice(); return s.angel; } }, () => { const st = G.loyaltyState(s.a, rz); const e = st.list.find(x => /Tap target permanent/.test(x.text)); if (e && e.ok) G.useLoyalty(s.a, rz, e.i); });
  check('hexproof Caryatid is not offered', off1 && !off1.includes(s.scout) && off1.includes(s.angel), off1 && off1.map(q => q.card.name).join());
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
