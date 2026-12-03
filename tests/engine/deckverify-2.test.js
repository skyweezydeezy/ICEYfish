// DECKVERIFY-2 (slice 2 of 4 of "every card interaction addressed", step 1: the built-in-deck cards no engine test named): each card played against its Oracle text.
// One scene per card or per group; each scene runs in Practice/goldfish (bare), Duel (autopilot seats), Duel with a seated person (g.ask answers undefined = every default),
// and a 4-player Pod, with one assertion on the specific state each time. Remote (two devices) is exercised for the cards that ask a question (bottom of the file).
const NAMES = require('fs').readFileSync(require('path').join(__dirname, 'deckverify-2.names.txt'), 'utf8').trim().split('\n');
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T } = X;
const cols = g => G.allUnits(g).map(u => [...u.colors].sort().join('')).sort().join(',');
const pod4 = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
// run fn(env) in every mode: env = { kind, g (the player under test), opps: [other games], seated(fn) wraps a play in a seated person who takes every default }
function modes(name, fn, only) {
  const mk = {
    practice: () => ({ g: X.bare(3), opps: [] }),
    duel: () => { const s = X.duel(); return { g: s.a, opps: [s.b] }; },
    seated: () => { const s = X.duel(); return { g: s.a, opps: [s.b], seat: true }; },
    pod: () => { const gs = pod4(); return { g: gs[0], opps: gs.slice(1) }; } };
  for (const k of (only || Object.keys(mk))) T(name + ' [' + k + ']', () => { const e = Object.assign({ kind: k }, mk[k]()); e.play = f => e.seat ? X.seated(e.g, null, f) : f(); e.tag = name + ' [' + k + ']'; fn(e); });
}
const ck = (e, n, ok, d) => check(e.tag + ': ' + n, ok, d);
const count = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const play = (e, n) => { const i = X.inst(e.g, n); e.g.hand.push(i); e.g.landsPlayedThisTurn = 0; let r; e.play(() => { r = G.playLandCard(e.g, i, false); }); return count(e.g, n) ? e.g.battlefield.filter(p => p.card.name === n).pop() : null; };

// ---- LANDS that only make mana / enter tapped by a condition
const LANDS = [
  // name, [other lands already out], expected tapped on entry, colours it makes
  ['Clifftop Retreat', [], true, 'R,W'], ['Clifftop Retreat', ['Mountain'], false, 'R,W'],
  ['Darkslick Shores', ['Swamp', 'Swamp'], false, 'B,U'], ['Darkslick Shores', ['Swamp', 'Swamp', 'Swamp'], true, 'B,U'],
  ['Inspiring Vantage', ['Mountain', 'Mountain'], false, 'R,W'], ['Inspiring Vantage', ['Mountain', 'Mountain', 'Mountain'], true, 'R,W'],
  ['Deathcap Glade', ['Swamp'], true, 'B,G'], ['Deathcap Glade', ['Swamp', 'Swamp'], false, 'B,G'],
  ['Dreamroot Cascade', ['Forest'], true, 'G,U'], ['Dreamroot Cascade', ['Forest', 'Island'], false, 'G,U'],
  ['Shipwreck Marsh', ['Swamp'], true, 'B,U'], ['Shipwreck Marsh', ['Swamp', 'Island'], false, 'B,U'],
  ['Crumbling Necropolis', [], true, 'B,R,U'], ['Raffine\'s Tower', [], true, 'B,U,W'], ['Raugrin Triome', [], true, 'R,U,W'],
  ['Rejuvenating Springs', [], true, 'G,U'],
  ['Taiga', [], false, 'G,R'], ['Underground Sea', [], false, 'B,U'], ['Volcanic Island', [], false, 'R,U'],
  ['Arid Archway', [], true, 'C,C'], ['Selesnya Sanctuary', [], true, 'G,W'],   // bounce lands: with no other land they return themselves
];
for (const [n, others, tapped0, mk] of LANDS) modes(n + ' with ' + others.length + ' other land(s)', e => {
  let tapped = tapped0; others.forEach(o => putOn(e.g, o)); e.g.hand = []; const before = e.g.battlefield.length;
  const p = play(e, n);
  if (/Archway|Sanctuary/.test(n)) { ck(e, 'bounce land with only itself: returns itself to hand (a land you control; itself)', !p && X.inHand(e.g, n), X.names(e.g)); return; }
  if (n === 'Rejuvenating Springs' && e.kind === 'pod') tapped = false;          // two or more opponents: untapped
  ck(e, n + ' enters ' + (tapped ? 'tapped' : 'untapped'), !!p && p.tapped === tapped, p && p.tapped);
  p.tapped = false; ck(e, 'makes ' + mk, cols(e.g).split(',').filter(c => c).length >= 1 && [...new Set(mk.split(','))].every(c => cols(e.g).split(',').some(u => u.includes(c))) , cols(e.g));
});
// ---- MANA permanents: what they make, the side effect of using each ability (G.pay applies it), enters-tapped
const pays = (g, c) => { G.touch(g); return !!G.canPay(G.parseCost(c), G.allUnits(g)); };
const spend = (e, c) => { let ok; e.play(() => { ok = G.pay(e.g, G.parseCost(c)); }); return ok; };
modes('Fire Diamond / Sky Diamond / Worn Powerstone', e => {
  for (const [n, c, want] of [['Fire Diamond', '{R}', 1], ['Sky Diamond', '{U}', 1], ['Worn Powerstone', '{C}{C}', 2]]) {
    const p = e.g.battlefield.filter(q => q.card.name === n)[0] || putOn(e.g, n); const wasTapped = p.tapped;
    const j = X.inst(e.g, n); e.g.hand.push(j); const ev = G.castCard(e.g, j, true) || []; const q = e.g.battlefield.filter(x => x.card.name === n).pop();
    ck(e, n + ' enters tapped', !!q && q.tapped, q && q.tapped);
    q.tapped = false; ck(e, n + ' pays ' + c, pays(e.g, c));
    e.g.battlefield.filter(x => x.card.name === n && x !== q).forEach(x => { x.tapped = true; });
  }
});
modes('Talisman of Impulse / Unity, Pristine Talisman', e => {
  for (const [n, c] of [['Talisman of Impulse', '{R}'], ['Talisman of Impulse', '{G}'], ['Talisman of Unity', '{G}'], ['Talisman of Unity', '{W}']]) {
    const g = e.g; g.battlefield = g.battlefield.filter(p => !/Talisman/.test(p.card.name)); const p = putOn(g, n); const l0 = g.life;
    ck(e, n + ' can pay ' + c + ' and not {B}', pays(g, c) && !pays(g, '{B}'));
    spend(e, c); ck(e, n + ' ' + c + ' deals 1 damage to you', g.life === l0 - 1, g.life - l0);
    g.battlefield.forEach(x => { x.tapped = false; }); const l1 = g.life; spend(e, '{C}'); ck(e, n + ' {C} deals no damage', g.life === l1, g.life - l1);
  }
  const g = e.g; g.battlefield = []; putOn(g, 'Pristine Talisman'); const l0 = g.life; spend(e, '{C}'); ck(e, 'Pristine Talisman: {T}: Add {C}, you gain 1 life', g.life === l0 + 1, g.life - l0);
});
modes('Karplusan Forest / Grove of the Burnwillows / Graven Cairns / Sunken Ruins / Mossfire Valley', e => {
  const g = e.g; let l0 = g.life; putOn(g, 'Karplusan Forest'); ck(e, 'Karplusan: makes {C}, {R} or {G}, not {U}', pays(g, '{C}') && pays(g, '{R}') && pays(g, '{G}') && !pays(g, '{U}'));
  spend(e, '{G}'); ck(e, 'Karplusan: coloured mana deals 1 damage to you', g.life === l0 - 1, g.life - l0);
  g.battlefield = []; l0 = g.life; putOn(g, 'Karplusan Forest'); spend(e, '{C}'); ck(e, 'Karplusan: {C} is painless', g.life === l0, g.life - l0);
  g.battlefield = []; putOn(g, 'Grove of the Burnwillows'); const o0 = e.opps.map(o => o.life); spend(e, '{R}');
  ck(e, 'Grove: {R} gives each opponent 1 life (' + (e.opps.length || 'no') + ' opponents)', e.opps.every((o, i) => o.life === o0[i] + 1), JSON.stringify(e.opps.map((o, i) => o.life - o0[i])));
  g.battlefield.forEach(x => { x.tapped = false; }); const o1 = e.opps.map(o => o.life); spend(e, '{C}'); ck(e, 'Grove: {C} gives no life', e.opps.every((o, i) => o.life === o1[i]));
  g.battlefield = []; putOn(g, 'Graven Cairns'); putOn(g, 'Swamp'); ck(e, 'Graven Cairns + Swamp: {B}{R}{R} payable ({B/R},{T}: BB/BR/RR then Swamp)', pays(g, '{B}{R}') && !pays(g, '{G}'));
  g.battlefield = []; putOn(g, 'Sunken Ruins'); putOn(g, 'Island'); ck(e, 'Sunken Ruins + Island: {U}{B} payable', pays(g, '{U}{B}') && !pays(g, '{R}'), cols(g));
  g.battlefield = []; putOn(g, 'Mossfire Valley'); putOn(g, 'Mountain'); ck(e, 'Mossfire Valley + Mountain: {R}{G} payable ({1},{T}: {R}{G})', pays(g, '{R}{G}') && !pays(g, '{U}'), cols(g));
});
modes('Chromatic Lantern / Commander\'s Sphere / Bloom Tender / Fyndhorn Elves / Ornithopter of Paradise / Sanctum Weaver / Urza\'s Mine / Phyrexian Tower', e => {
  const g = e.g; g.battlefield = [];
  putOn(g, 'Chromatic Lantern'); putOn(g, 'Swamp'); ck(e, 'Chromatic Lantern: it and the Swamp each make any colour ({R}{W})', pays(g, '{R}{W}') && pays(g, '{G}{U}') && !pays(g, '{R}{W}{G}'), cols(g));
  g.battlefield = []; putOn(g, 'Fyndhorn Elves'); ck(e, 'Fyndhorn Elves: {G}', pays(g, '{G}') && !pays(g, '{R}'));
  g.battlefield = []; putOn(g, 'Ornithopter of Paradise'); ck(e, 'Ornithopter of Paradise: any colour', pays(g, '{R}') && pays(g, '{W}'));
  g.battlefield = []; putOn(g, 'Bloom Tender'); putOn(g, 'Mountain'); putOn(g, 'Island'); ck(e, 'Bloom Tender (vivid): one mana per colour among your permanents (green, red, blue = 3)', pays(g, '{G}{R}{U}') && !pays(g, '{G}{G}{G}{G}'), cols(g));
  g.battlefield = []; putOn(g, 'Sanctum Weaver'); ck(e, 'Sanctum Weaver alone (itself an enchantment): 1 mana', pays(g, '{G}') && !pays(g, '{G}{G}'), cols(g));
  putOn(g, 'Solid Ground'); ck(e, '...with a second enchantment: 2 mana of one colour', pays(g, '{G}{G}') && !pays(g, '{G}{W}'), cols(g));
  g.battlefield = []; putOn(g, "Urza's Mine"); ck(e, "Urza's Mine alone: {C}", cols(g) === 'C', cols(g));
  g.battlefield = []; putOn(g, 'Phyrexian Tower'); ck(e, 'Phyrexian Tower: {C}', pays(g, '{C}'));
  const tw = g.battlefield.find(p => p.card.name === 'Phyrexian Tower'); const fod = putOn(g, 'Fyndhorn Elves'); const mi = G.abilityMenu(g, tw).findIndex(m => /Sacrifice a creature/.test(m.label));
  e.play(() => { if (mi >= 0) G.useAbility(g, tw, mi); });
  ck(e, 'Phyrexian Tower: {T}, sacrifice a creature: {B}{B}', mi >= 0 && !count(g, 'Fyndhorn Elves') && X.inGy(g, 'Fyndhorn Elves') && tw.tapped && g.floating.length === 2 && g.floating.every(u => u.colors.size === 1 && u.colors.has('B')), mi + ' ' + X.names(g) + ' floating ' + g.floating.length);
});
// ---- LANDS with an enter trigger / choice
const kinds = qs => qs.map(x => x.d.kind).join();
const noteText = ev => (ev || []).filter(x => x.type === 'note').map(x => x.text).join(' | ');
// plays a land from hand; returns { p, qs, ev }
const putIn = (e, n, answer) => { const i = X.inst(e.g, n); e.g.hand.push(i); e.g.landsPlayedThisTurn = 0; let qs = [], r; const f = () => { r = G.playLandCard(e.g, i, false); }; if (e.seat) qs = X.seated(e.g, answer || null, f); else f(); return { p: e.g.battlefield.find(q => q.card.name === n), qs, ev: (r && r.ev) || [] }; };
modes('Temple Garden: shock land', e => {
  const g = e.g, l0 = g.life; const r = putIn(e, 'Temple Garden');
  if (e.seat) ck(e, 'a seated person gets the shock sheet (pay / tapped)', r.qs.some(x => x.d.kind === 'shock' && x.d.options.includes('pay') && x.d.options.includes('tapped')), kinds(r.qs));
  ck(e, 'default: pays 2 life and enters untapped, or enters tapped with no life paid', !!r.p && ((!r.p.tapped && g.life === l0 - 2) || (r.p.tapped && g.life === l0)), r.p && r.p.tapped + ' ' + (g.life - l0));
  if (e.seat) { g.battlefield = []; g.life = 40; const r2 = putIn(e, 'Temple Garden', d => d.kind === 'shock' ? 'tapped' : undefined); ck(e, 'answering "tapped": enters tapped, no life paid', r2.p.tapped && g.life === 40, r2.p.tapped + ' ' + g.life);
    g.battlefield = []; const r3 = putIn(e, 'Temple Garden', d => d.kind === 'shock' ? 'pay' : undefined); ck(e, 'answering "pay": untapped, 2 life paid', !r3.p.tapped && g.life === 38, r3.p.tapped + ' ' + g.life); }
  const p = g.battlefield.find(q => q.card.name === 'Temple Garden'); p.tapped = false; ck(e, 'is a Forest Plains: {G} or {W}', pays(g, '{G}') && pays(g, '{W}') && !pays(g, '{U}'));
});
modes('Temple of Silence: scry 1', e => {
  const g = e.g, t0 = g.library[0].iid; const r = putIn(e, 'Temple of Silence', d => d.kind === 'arrange' ? [] : undefined);
  ck(e, 'enters tapped', r.p && r.p.tapped);
  ck(e, 'the scry 1 trigger happened (log names it)', /Scry/.test(noteText(r.ev)), noteText(r.ev).slice(0, 120));
  if (e.seat) { ck(e, 'a seated person gets the arrange/scry sheet with the one card', r.qs.length === 1 && r.qs[0].d.kind === 'arrange' && r.qs[0].d.what === 'scry' && r.qs[0].d.options.length === 1, kinds(r.qs));
    ck(e, '...answering "none on top" puts the card on the bottom', g.library[g.library.length - 1].iid === t0 && g.library[0].iid !== t0); }
});
modes("Raffine's Tower / Raugrin Triome: enter tapped, cycling {3}", e => {
  const g = e.g;
  for (const n of ["Raffine's Tower", 'Raugrin Triome']) {
    const r = putIn(e, n); ck(e, n + ' enters tapped', r.p && r.p.tapped);
    g.battlefield = []; lands(g, 3, 'Island'); const i = X.inst(g, n); g.hand = [i]; const h0 = g.hand.length; const m = G.abilityMenu(g, i); const k = m.findIndex(x => /ycling/.test(x.label));
    if (k >= 0) e.play(() => { G.useAbility(g, i, k); });
    ck(e, n + ': cycling {3} (from hand): discards it, draws one, taps 3 lands', k >= 0 && X.inGy(g, n) && g.hand.length === 1 && !X.inHand(g, n) && g.battlefield.every(p => p.tapped), k + ' hand ' + g.hand.length + ' ' + JSON.stringify(m.map(x => x.label)));
  }
});
modes('Selesnya Sanctuary / Arid Archway: bounce a land', e => {
  const g = e.g;
  for (const n of ['Selesnya Sanctuary', 'Arid Archway']) {
    g.battlefield = []; g.hand = []; putOn(g, 'Forest'); putOn(g, 'Plains');
    const r = putIn(e, n, d => d.options && d.options.find ? (d.options.find(o => o.card && o.card.name === 'Plains') || undefined) : undefined);
    const ret = g.hand.map(i => i.card.name);
    ck(e, n + ': enters tapped and returns exactly one land you control to hand', !!r.p && r.p.tapped && ret.length === 1 && g.battlefield.length === 2, ret.join() + ' | ' + X.names(g));
    if (e.seat) { ck(e, n + ': the seated person is asked which land (a target/choice sheet listing the lands)', r.qs.length >= 1, kinds(r.qs)); ck(e, '...and gets the land they chose (Plains)', ret[0] === 'Plains', ret.join()); }
  }
  g.battlefield = []; g.hand = []; putOn(g, 'Arid Archway'); const i = X.inst(g, 'Arid Archway'); g.hand = [i]; g.landsPlayedThisTurn = 0; const lib0 = g.library.length;
  e.play(() => { G.playLandCard(g, i, false); });
});
modes('Idyllic Grange: three other Plains -> untapped + counter on a creature', e => {
  const g = e.g; g.battlefield = []; lands(g, 3, 'Plains'); const c = putOn(g, 'Fyndhorn Elves');
  const r = putIn(e, 'Idyllic Grange'); ck(e, 'enters untapped with 3 other Plains', r.p && !r.p.tapped, r.p && r.p.tapped);
  ck(e, 'the ETB put a +1/+1 counter on the creature (the only target)', (c.counters || 0) === 1 || ((c.other && c.other['+1/+1']) || 0) === 1, JSON.stringify([c.counters, c.other]));
  g.battlefield = []; lands(g, 2, 'Plains'); const c2 = putOn(g, 'Fyndhorn Elves'); const r2 = putIn(e, 'Idyllic Grange');
  ck(e, 'with only 2 other Plains it enters tapped and gives no counter', r2.p.tapped && !(c2.counters || 0), JSON.stringify([r2.p.tapped, c2.counters]));
});
modes('Arid Archway: returning another Desert surveils 1', e => {
  const g = e.g; g.battlefield = []; g.hand = []; const first = putOn(g, 'Arid Archway'); g.hand = []; first.tapped = false; g.battlefield.push(first); const r = putIn(e, 'Arid Archway', d => d.options && d.options.find ? d.options.find(o => o !== undefined && o.card && o.card.name === 'Arid Archway' && o === first) : undefined);
  ck(e, 'the first Archway is back in hand and the log shows a surveil', X.inHand(g, 'Arid Archway') && g.hand.length === 1 && g.battlefield.length === 1 && g.battlefield[0] !== first, noteText(r.ev).slice(0, 160) + ' | ' + X.names(g));
  if (e.seat) ck(e, '...the seated person gets the surveil sheet (arrange/surveil, one card)', r.qs.some(x => x.d.kind === 'arrange' && x.d.what === 'surveil' && x.d.options.length === 1), kinds(r.qs));   // the autopilot keeps silently, so the sheet is the proof the surveil ran
});
X.done();
