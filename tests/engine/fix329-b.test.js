// FIX329-B: three Codex P2 findings on PR #329, each reproduced first, then fixed, per mode.
//  1 Dungeon Delver: every commander creature you own has "room abilities ... trigger an additional time", so N Delvers x M commander creatures = N*M extra resolutions
//  2 Urabrask // The Great Work: the "three instant/sorcery spells this turn" gate counts spells CAST (countered ones too, free casts too, copies never)
//  3 "Transform ~" on one's own permanent (Vincent Valentine, Temple of Cyclical Time, Legion's Landing) is the SAME permanent: counters, attachments and summoning sickness stay, no enter watchers
const X = require('./ct51-lib.js')(['Dungeon Delver', 'Urabrask // The Great Work', 'Vincent Valentine // Galian Beast', 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time', "Legion's Landing // Adanto, the First Fort",
  'Lightning Bolt', 'Wrath of God', 'Counterspell', 'Llanowar Elves', 'Serra Angel', 'Lotus Cobra', 'Brainstorm', 'Ponder', 'Bonesplitter']);
const { G, D, check, putOn, lands, T, duel, cast, inst, seated, bare } = X;
const pod = () => { const gs = [bare(3), bare(4), bare(5), bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
const active = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const SC = {
  practice: () => ({ g: bare(), rv: [] }), duelA: () => { const s = duel(); active(s.a, s.b); return { g: s.a, rv: [s.b] }; }, duelB: () => { const s = duel(); active(s.b, s.a); return { g: s.b, rv: [s.a] }; },
  pod0: () => { const gs = pod(); return { g: gs[0], rv: gs.slice(1) }; }, pod3: () => { const gs = pod(); return { g: gs[3], rv: gs.slice(0, 3) }; } };
const SCENES = ['practice', 'duelA', 'duelB', 'pod0', 'pod3'];
const person = (g, f) => seated(g, () => undefined, f);          // a seated person who takes every default

// ---------------- 1 Dungeon Delver ----------------
T('1 Dungeon Delver: each commander creature gets the ability, so each room resolves 1 + (Delvers x commander creatures) times (Practice, Duel both seats, seated, Pod)', () => {
  const goblins = (sc, delvers, cmdrs, pp) => { const { g } = SC[sc](); g.initiative = false;
    for (let i = 0; i < cmdrs; i++) { const el = putOn(g, 'Llanowar Elves'); el.card = Object.assign({}, el.card, { commander: true }); }
    for (let i = 0; i < delvers; i++) putOn(g, 'Dungeon Delver');
    g.dun = { name: 'Lost Mine of Phandelver', room: 0 }; const go = () => G.ventureDungeon(g, [], null); if (pp) person(g, go); else go();          // room 2: Goblin Lair (a Goblin token)
    return g.battlefield.filter(q => q.card.name === 'Goblin').length; };
  for (const sc of SCENES) {
    const r = [goblins(sc, 0, 2), goblins(sc, 1, 0), goblins(sc, 1, 1), goblins(sc, 1, 2), goblins(sc, 2, 1), goblins(sc, 2, 2)];
    check('Delver ' + sc + ': none/no commander/one/two commanders/two Delvers+one/two+two = 1/1/2/3/3/5 Goblins', r.join() === '1,1,2,3,3,5', r.join());
  }
  for (const sc of ['duelA', 'pod0']) { const au = goblins(sc, 1, 2), pe = goblins(sc, 1, 2, true); check('Delver ' + sc + ' seated on defaults: the same three Goblins as the autopilot', au === 3 && pe === 3, au + ' ' + pe); }
  // the rival's board is never counted: a Delver and commanders on THEIR side do nothing for me
  { const { g, rv } = SC.pod0(); g.initiative = false; const el = putOn(rv[2], 'Llanowar Elves'); el.card = Object.assign({}, el.card, { commander: true }); putOn(rv[2], 'Dungeon Delver'); g.dun = { name: 'Lost Mine of Phandelver', room: 0 }; G.ventureDungeon(g, [], null);
    check('Delver Pod: an opponent\'s Delver and commander do not double MY rooms', g.battlefield.filter(q => q.card.name === 'Goblin').length === 1, g.battlefield.filter(q => q.card.name === 'Goblin').length); }
});

// ---------------- 2 Urabrask: spells CAST ----------------
// b holds Counterspell with blue open; the cast of a's spell is countered (the autopilot counters whatever it can) or not; a then casts two Lightning Bolts
const istRun = (sc, countered, pp) => { const { g, rv } = SC[sc](); const p = putOn(g, 'Urabrask // The Great Work'); lands(g, 8, 'Mountain'); g.hand = [];
  if (countered) { const r = rv[0]; r.hand.push(inst(r, 'Counterspell')); for (let i = 0; i < 3; i++) putOn(r, 'Island'); } else if (rv[0]) rv[0].hand = [];
  const go = () => { cast(g, 'Wrath of God', true); cast(g, 'Lightning Bolt'); cast(g, 'Lightning Bolt'); }; if (pp) person(g, go); else go();
  return { g, p, rv, cast: g.istCast }; };
T('2 Urabrask: a countered instant/sorcery still counts as cast (Wrath into Counterspell, then two Bolts = 3)', () => {
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const r = istRun(sc, true); check('Urabrask ' + sc + ': the Counterspell did counter the Wrath (test sanity)', r.rv[0].graveyard.some(i => i.card.name === 'Counterspell') || r.rv.some(x => x.graveyard.some(i => i.card.name === 'Counterspell')), r.rv.map(x => x.graveyard.map(i => i.card.name).join()).join('|'));
    check('Urabrask ' + sc + ': istCast is 3 although the first spell was countered', r.cast === 3, r.cast); G.touch(r.g); G.useAbility(r.g, r.p, 0); check('Urabrask ' + sc + ': the flip is allowed', r.g.battlefield.some(q => q.card.name === 'The Great Work'), r.g.battlefield.map(q => q.card.name).join()); }
  const pr = istRun('practice', false); check('Urabrask Practice: Wrath + two Bolts = 3, no opponent to counter', pr.cast === 3, pr.cast);
  for (const sc of ['duelA', 'pod0']) { const au = istRun(sc, true), pe = istRun(sc, true, true); check('Urabrask ' + sc + ' seated on defaults: the same count as the autopilot', au.cast === pe.cast && pe.cast === 3, au.cast + ' ' + pe.cast); }
});
T('2 Urabrask: creature spells do not count; a copy is not a cast; a free cast and a flashback cast do count', () => {
  const { g } = SC.duelA(); lands(g, 8, 'Mountain'); cast(g, 'Llanowar Elves'); cast(g, 'Serra Angel', true); check('creature spells: 0', (g.istCast || 0) === 0, g.istCast);
  cast(g, 'Lightning Bolt'); check('one Bolt: 1', g.istCast === 1, g.istCast);
  const i = inst(g, 'Lightning Bolt'); g.hand.push(i); G.castCard(g, i, true); check('a cast for free (force) counts: 2', g.istCast === 2, g.istCast);
  const ev = []; G.copySpell && G.copySpell(g, inst(g, 'Lightning Bolt'), ev, 2); check('copies of a spell are not casts: still 2', g.istCast === 2, g.istCast);
  const fb = inst(g, 'Lightning Bolt'); g.graveyard.push(fb); lands(g, 2, 'Mountain'); G.touch(g); G.applyEffects(g, [{ type: 'flashbackBest' }], null, [], null); check('a flashback cast from the graveyard counts when it is paid (3), never double-counted', g.istCast === 3, g.istCast);
});

// ---------------- 3 transform ~ is the same permanent ----------------
const VIN = 'Vincent Valentine // Galian Beast';
T('3 Vincent Valentine: attacking transforms the SAME permanent: +1/+1 counters, Equipment and "tapped, attacking" stay; no enter watchers fire (Practice n/a: needs an opponent)', () => {
  const run = (sc, pp) => { const { g, rv } = SC[sc](); active(g, rv[0]); const v = putOn(g, VIN); v.counters = 2; const eq = putOn(g, 'Bonesplitter'); eq.attachedTo = v.iid; const lc = putOn(g, 'Lotus Cobra'); const n0 = g.battlefield.length; const seq0 = v.enteredSeq;
    rv.forEach(r => { r.battlefield = []; }); G.touch(g); G.touch(rv[0]); g.forceAttackers = [v.iid]; g.combatDone = false; const go = () => G.combat(g); if (pp) person(g, go); else go(); g.forceAttackers = null;
    return { g, v, eq, n0, seq0, now: g.battlefield.find(q => q.iid === v.iid) }; };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const r = run(sc); const q = r.now;
    check('Vincent ' + sc + ': it is Galian Beast now', q && /Galian Beast/.test(q.card.name), q && q.card.name);
    check('Vincent ' + sc + ': both +1/+1 counters are still on it', q && q.counters === 2, q && q.counters);
    check('Vincent ' + sc + ': the Equipment is still attached', r.eq.attachedTo === r.v.iid && r.g.battlefield.includes(r.eq), r.eq.attachedTo);
    check('Vincent ' + sc + ': it stays tapped and is not summoning sick (it did not re-enter)', q && q.tapped === true && !q.sick && q.enteredSeq === r.seq0, q && (q.tapped + ' ' + q.sick + ' ' + q.enteredSeq + ' vs ' + r.seq0)); }
  for (const sc of ['duelA', 'pod0']) { const au = run(sc), pe = run(sc, true), f = r => r.now && r.now.card.name + ':' + r.now.counters + ':' + r.now.tapped; check('Vincent ' + sc + ' seated on defaults: the same board as the autopilot', f(au) === f(pe), f(au) + ' ' + f(pe)); }
});
T('3 Temple of Cyclical Time ({2}{U},{T}: transform) keeps its counters and does not re-enter', () => {
  const run = sc => { const { g } = SC[sc](); const p = putOn(g, 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time'); G.transformPerm(g, p, [], true); p.counters = 2; p.other = { time: 0 }; p.tapped = false; p.sick = false; lands(g, 4, 'Island'); G.touch(g);
    const idx = p.card.a.activated.findIndex(x => /transform/i.test(x.text)); const seq0 = p.enteredSeq; G.useAbility(g, p, idx); const q = g.battlefield.find(x => x.iid === p.iid); return { q, seq0, idx }; };
  for (const sc of SCENES) { const { q, seq0, idx } = run(sc); check('Temple ' + sc + ': it is Ojer Pakpatiq again with its two counters and no new entry', idx >= 0 && q && /^Ojer Pakpatiq/.test(q.card.name) && q.counters === 2 && q.enteredSeq === seq0, q && (q.card.name + ' ' + q.counters + ' ' + q.enteredSeq + ' vs ' + seq0)); }
});
T("3 Legion's Landing: three attackers transform the SAME enchantment into the land (counters and entry kept)", () => {
  const run = sc => { const { g, rv } = SC[sc](); active(g, rv[0]); const l = putOn(g, "Legion's Landing // Adanto, the First Fort"); l.counters = 1; const seq0 = l.enteredSeq; const els = [0, 1, 2].map(() => putOn(g, 'Llanowar Elves')); rv.forEach(r => { r.battlefield = []; }); G.touch(g); g.forceAttackers = els.map(e => e.iid); g.combatDone = false; G.combat(g); g.forceAttackers = null;
    const q = g.battlefield.find(x => x.iid === l.iid); return { q, seq0 }; };
  for (const sc of ['duelA', 'duelB', 'pod0', 'pod3']) { const { q, seq0 } = run(sc); check("Legion's Landing " + sc + ': it became Adanto, the First Fort keeping its counter and its entry', q && /Adanto/.test(q.card.name) && q.counters === 1 && q.enteredSeq === seq0, q && (q.card.name + ' ' + q.counters + ' ' + q.enteredSeq + ' vs ' + seq0)); }
});
X.done();
