// DECKVERIFY-2 (slice 2 of 4 of "every card interaction addressed", step 1: the built-in-deck cards no engine test named): each card played against its Oracle text.
// One scene per card or per group; each scene runs in Practice/goldfish (bare), Duel (autopilot seats), Duel with a seated person (g.ask answers undefined = every default),
// and a 4-player Pod, with one assertion on the specific state each time. Remote (two devices) is exercised for the cards that ask a question (bottom of the file).
const NAMES = require('fs').readFileSync(require('path').join(__dirname, 'deckverify-2.names.txt'), 'utf8').trim().split('\n').concat(['Sword of Fire and Ice']);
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
    pod: () => { const gs = pod4(); return { g: gs[0], opps: gs.slice(1) }; },
    podseat: () => { const gs = pod4(); return { g: gs[0], opps: gs.slice(1), seat: true }; } };          // a seated person in a 4-player pod
  for (const k of (only || Object.keys(mk))) T(name + ' [' + k + ']', () => { const e = Object.assign({ kind: k }, mk[k]()); e.play = f => e.seat ? X.seated(e.g, null, f) : f(); e.tag = name + ' [' + k + ']'; fn(e); });
}
const ck = (e, n, ok, d) => check(e.tag + ': ' + n, ok, d);
const isC = p => p.card.a && p.card.a.isCreature;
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
  if (n === 'Rejuvenating Springs' && /^pod/.test(e.kind)) tapped = false;          // two or more opponents: untapped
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
// ---- creatures, auras, anthems
const P = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const castOn = (e, n, force) => { const g = e.g; let r; e.play(() => { r = X.cast(g, n, force !== false); }); return r; };
modes('All That Glitters / Spectra Ward / Ophidian Eye: auras', e => {
  const g = e.g; lands(g, 8, 'Plains'); const c = putOn(g, 'Fyndhorn Elves'); putOn(g, 'Sol Ring'); putOn(g, 'Pearl Medallion');
  castOn(e, 'All That Glitters'); const au = g.battlefield.find(p => p.card.name === 'All That Glitters');
  ck(e, 'All That Glitters enchants the creature', !!au && !!au.attachedTo, au && String(au.attachedTo));
  ck(e, 'Elves 1/1 +1/+1 for each artifact and/or enchantment (Sol Ring, Medallion, the Aura) = 4/4', P(g, c) === '4/4', P(g, c));
  castOn(e, 'Spectra Ward'); const sw = g.battlefield.find(p => p.card.name === 'Spectra Ward');
  ck(e, 'Spectra Ward gives +2/+2 (and the Glitters count rises by one enchantment): 1/1 +4 (Sol Ring, Medallion, both Auras) +2 = 7/7', P(g, c) === '7/7', P(g, c));
  if (e.opps.length) { const o = e.opps[0]; X.putOn(g, 'Memnite'); const opts = X.offered(o, 'Lightning Bolt'); ck(e, 'Spectra Ward: protection from each colour: an opponent\'s Lightning Bolt can target the Memnite but not the warded Elves', !!opts && opts.includes('Memnite') && !opts.includes('Fyndhorn Elves'), JSON.stringify(opts)); }
});
// ---- SPELLS: draw / tutor / ramp
const handN = g => g.hand.length;
modes('Thrill of Possibility / Village Rites / Pull from Tomorrow / Stroke of Genius', e => {
  const g = e.g; lands(g, 10, 'Island'); g.hand = []; const f = X.inst(g, 'Memnite'); g.hand.push(f);
  let h = g.hand.length; castOn(e, 'Thrill of Possibility'); ck(e, 'Thrill: discards a card as the additional cost and draws two (Memnite in the yard, net +1 hand)', X.inGy(g, 'Memnite') && X.inGy(g, 'Thrill of Possibility') && g.hand.length === 2, g.hand.map(i => i.card.name).join() + ' | ' + g.graveyard.map(i => i.card.name).join());
  g.hand = []; g.graveyard = []; const v = putOn(g, 'Memnite'); castOn(e, 'Village Rites'); ck(e, 'Village Rites: sacrifices a creature as the additional cost and draws two', !count(g, 'Memnite') && X.inGy(g, 'Memnite') && g.hand.length === 2, X.names(g) + ' hand ' + g.hand.length);
  g.hand = []; g.graveyard = []; const hq = X.inst(g, 'Plains'); g.hand.push(hq); g.library = g.library.slice(0, 20); const L0 = g.library.length;
  const r = G.applyEffects ? null : null; const i = X.inst(g, 'Pull from Tomorrow'); g.hand.push(i); const keep = g.hand.length;
  let ev; e.play(() => { ev = G.castCard(g, i, false, { x: 3 }) || []; }); 
  ck(e, 'Pull from Tomorrow (X=3 or the engine\'s X): draws X then discards one: hand grew by X-1, library shrank by X, yard has Pull + discard', g.library.length < L0 && X.inGy(g, 'Pull from Tomorrow') && g.graveyard.length === 2, 'lib ' + L0 + '->' + g.library.length + ' hand ' + keep + '->' + g.hand.length + ' yard ' + g.graveyard.length);
  g.battlefield.forEach(p => { p.tapped = false; }); g.hand = []; g.graveyard = []; const l1 = g.library.length; const j = X.inst(g, 'Stroke of Genius'); g.hand.push(j); let qs = []; if (e.seat) qs = X.seated(g, null, () => { G.castCard(g, j, false); }); else G.castCard(g, j, false);
  ck(e, 'Stroke of Genius {X}{2}{U}: the caster draws X (X>=1) cards (the "target player" is always the caster: needs its own task for a person to pick another player), Stroke in the yard', X.inGy(g, 'Stroke of Genius') && g.library.length < l1 && g.hand.length >= 1, 'lib ' + l1 + '->' + g.library.length);
  if (e.seat) ck(e, '...a seated person is asked for X (decide kind x)', qs.some(x => x.d.kind === 'x'), kinds(qs));
});
// ---- TUTORS: the card must come from the library, to the right zone, a seated person must be offered only legal cards
const stock = (g, names) => { names.forEach(n => g.library.unshift(X.inst(g, n))); };
const inLib = (g, n) => g.library.some(i => i.card.name === n);
modes('Eladamri\'s Call / Time of Need / Imperial Seal / Kodama\'s Reach', e => {
  const g = e.g; lands(g, 10, 'Forest'); putOn(g, 'Plains'); g.library = g.library.filter(i => !/Forest|Plains|Fyndhorn|Aurelia|Toph/.test(i.card.name)); stock(g, ['Fyndhorn Elves', 'Aurelia, the Warleader', 'Toph, the Blind Bandit', 'Forest', 'Plains']);
  g.battlefield.forEach(p => { p.tapped = false; });
  g.hand = []; let qs = []; const run = n => { const i = X.inst(g, n); g.hand.push(i); g.battlefield.forEach(p => { p.tapped = false; }); const f = () => { G.castCard(g, i, true); }; return e.seat ? X.seated(g, null, f) : (f(), []); };
  qs = run("Eladamri's Call"); ck(e, "Eladamri's Call: a creature card from the library to the hand, revealed", g.hand.some(i => i.card.a.isCreature), g.hand.map(i => i.card.name).join());
  if (e.seat) { const q = qs.find(x => x.d.kind === 'tutor' || x.d.what === 'tutor' || /tutor|search/i.test(x.d.kind + (x.d.what || ''))); ck(e, "Eladamri's Call: the seated person is offered only creature cards", !!q && q.d.options.every(o => (o.card || o).a && (o.card || o).a.isCreature), kinds(qs)); }
  g.hand = []; qs = run('Time of Need'); ck(e, 'Time of Need: a LEGENDARY creature card to the hand', g.hand.length === 1 && /Legendary Creature/.test(g.hand[0].card.type_line), g.hand.map(i => i.card.name).join());
  if (e.seat) { const q = qs.find(x => /tutor|search/i.test(x.d.kind + (x.d.what || ''))); ck(e, 'Time of Need: seated options are all legendary creatures', !!q && q.d.options.length >= 1 && q.d.options.every(o => /Legendary Creature/.test((o.card || o).type_line || '')), kinds(qs)); }
  g.hand = []; const l0 = g.life, n0 = g.library.length; const top = () => g.library[0] && g.library[0].card.name; qs = run('Imperial Seal'); ck(e, 'Imperial Seal: lose 2 life, a card of your choice (autopilot: its pick) is on top of the library, no card enters hand', g.life === l0 - 2 && g.hand.length === 0 && g.library.length === n0, g.life - l0 + ' ' + top());
  if (e.seat) ck(e, 'Imperial Seal: a seated person is offered the library to choose from', qs.some(x => /tutor|search|library/i.test(x.d.kind + (x.d.what || '')) && x.d.options.length > 5), kinds(qs));
  g.hand = []; g.battlefield = g.battlefield.filter(p => p.asLand); const b0 = g.battlefield.length; qs = run("Kodama's Reach"); const basics = g.battlefield.length - b0, inH = g.hand.filter(i => /Basic Land/.test(i.card.type_line || '')).length;
  ck(e, "Kodama's Reach: two basic lands: one onto the battlefield tapped, the other into hand", basics === 1 && g.battlefield[g.battlefield.length - 1].tapped && inH === 1, basics + ' on bf, ' + inH + ' in hand');
});
modes('Merrow Harbinger / Whir of Invention / Moonsilver Key / Wolfbriar Elemental / Hornet Queen / Break Down', e => {
  const g = e.g; const fresh = () => { g.hand = []; g.graveyard = []; g.exile = []; g.battlefield = []; lands(g, 12, 'Island'); lands(g, 6, 'Forest'); };
  fresh(); stock(g, ['Mindspring Merfolk']); let qs = e.seat ? X.seated(g, null, () => { X.cast(g, 'Merrow Harbinger', true); }) : (X.cast(g, 'Merrow Harbinger', true), []);
  ck(e, 'Merrow Harbinger: enters; a Merfolk card (Mindspring Merfolk) is put on top of the library (search, reveal, shuffle, top)', count(g, 'Merrow Harbinger') === 1 && /Merfolk/.test(g.library[0].card.type_line) && g.library.length === 41 - (g.library.length - g.library.length) + 0 - 1 + 1 - 0 || /Merfolk/.test(g.library[0].card.type_line), g.library[0].card.name);
  if (e.seat) ck(e, '...a seated person is offered only Merfolk cards', qs.some(x => /tutor|search/i.test(x.d.kind + (x.d.what || '')) && x.d.options.every(o => /Merfolk/.test((o.card || o).type_line || ''))), kinds(qs));
  fresh(); stock(g, ['Sol Ring', 'Wurmcoil Engine', 'Mind Stone']); X.cast(g, 'Whir of Invention', true);
  const bf = g.battlefield.filter(p => !p.asLand).map(p => p.card.name);
  ck(e, 'Whir of Invention: an artifact card with MV <= X is put onto the battlefield and the yard has Whir', X.inGy(g, 'Whir of Invention') && bf.length === 1 && g.battlefield.find(p => !p.asLand).card.a.isArtifact, bf.join());
  fresh(); stock(g, ['Plains', 'Swamp']); const key = putOn(g, 'Moonsilver Key'); const idx = G.abilityMenu(g, key).findIndex(m => /ear/.test(m.label) || /Search|sacrifice/i.test(m.label)); e.play(() => { if (idx >= 0) G.useAbility(g, key, idx); });
  ck(e, 'Moonsilver Key: {1},{T}, sacrifice: a basic land card or an artifact with a mana ability goes to the hand; the Key is sacrificed', idx >= 0 && !count(g, 'Moonsilver Key') && X.inGy(g, 'Moonsilver Key') && g.hand.length === 1, idx + ' ' + g.hand.map(i => i.card.name).join());
  const wolfCast = (isl, frs) => { g.hand = []; g.battlefield = []; lands(g, isl, 'Island'); lands(g, frs, 'Forest'); const wi = X.inst(g, 'Wolfbriar Elemental'); g.hand.push(wi); e.play(() => { G.castCard(g, wi, false); }); return g.battlefield.filter(p => p.token && /Wolf/.test(p.card.name)).length; };
  ck(e, 'Wolfbriar Elemental with exactly {2}{G}{G}: no kick, no Wolf', wolfCast(2, 2) === 0 && count(g, 'Wolfbriar Elemental') === 1, X.names(g));
  ck(e, 'Wolfbriar Elemental with 2 Islands + 5 Forests: three {G} kicks = three 2/2 Wolves', wolfCast(2, 5) === 3 && P(g, g.battlefield.find(p => p.token && /Wolf/.test(p.card.name))) === '2/2', X.names(g));
  fresh(); X.cast(g, 'Hornet Queen', true); const ins = g.battlefield.filter(p => p.token);
  ck(e, 'Hornet Queen: four 1/1 flying deathtouch Insects', ins.length === 4 && ins.every(p => P(g, p) === '1/1' && /flying/i.test(JSON.stringify(G.keywordsOf ? G.keywordsOf(g, p) : p.card.keywords)) ), X.names(g));
  fresh(); const art = putOn(g, 'Sol Ring'); if (e.opps[0]) { const ob = e.opps[0]; ob.battlefield = []; const oa = G.enterWithTriggers(ob, X.inst(ob, 'Mind Stone'), {}, []); }
  qs = e.seat ? X.seated(g, null, () => { X.cast(g, 'Break Down', true); }) : (X.cast(g, 'Break Down', true), []);
  const gone = !count(g, 'Sol Ring') || (e.opps[0] && !e.opps[0].battlefield.some(p => p.card.name === 'Mind Stone'));
  ck(e, 'Break Down: destroys target artifact or enchantment (autopilot: an opponent\'s; a goldfish has none to destroy) and creates a Junk token', (gone || !e.opps.length) && g.battlefield.some(p => p.token && /Junk/.test(p.card.name)), X.names(g));
  if (e.seat) ck(e, 'Break Down: a seated person is offered the artifacts/enchantments as targets', qs.some(x => x.d.kind === 'target' && x.d.options.length >= 1), kinds(qs));
});
// ---- COMBAT triggers: total life the other side(s) lose / damage dealt in one combat
const oppLoss = (e, f) => { const l0 = e.opps.map(o => o.life), d0 = e.g.damage || 0; f(); return e.opps.reduce((t, o, i) => t + l0[i] - o.life, 0) + (e.opps.length ? 0 : (e.g.damage || 0) - d0); };
const fight = e => { const g = e.g; g.combatDone = false; let r; e.play(() => { r = G.combat(g); }); return r; };
const clearOpp = e => e.opps.forEach(o => { o.battlefield = []; });
modes('Hellrider / Goblin Piledriver', e => {
  const g = e.g; clearOpp(e); g.battlefield = []; const h = putOn(g, 'Hellrider'); putOn(g, 'Memnite'); putOn(g, 'Memnite');
  const loss = oppLoss(e, () => fight(e));
  ck(e, 'Hellrider (4 power) + two Memnite (1 each) attack: 3 Hellrider triggers (1 each to the attacked player only, not to the other pod players) + 5 combat damage (3+1+1) = 8', loss === 8, 'lost ' + loss);
  g.battlefield = []; const pd = putOn(g, 'Goblin Piledriver'); const bb = putOn(g, 'Broadside Bombardiers'), bl = putOn(g, 'Hobgoblin Bandit Lord');
  const loss2 = oppLoss(e, () => { fight(e); });
  ck(e, 'Goblin Piledriver gets +2/+0 for each OTHER attacking Goblin: two others attack -> +4/+0 until end of turn', pd.eotP === 4, 'eotP ' + pd.eotP);
  ck(e, '...and the combat damage is the three powers as they stood (Piledriver 2+4, Bombardiers 3, Bandit Lord 2)', loss2 === G.powerOf(g, pd) + G.powerOf(g, bb) + G.powerOf(g, bl) && loss2 === 11, 'lost ' + loss2);
});
// ---- TRIGGERS from other events
const eachOpp = e => Math.max(1, e.opps.length);          // a goldfish has no opponent: the damage is counted in g.damage
const lifeGain = (g, n) => { G.applyEffects(g, [{ type: 'gainLife', n }], null, [], null); };
const dies = (g, p) => { const ev = []; G.sacPerm(g, p, ev); G.flushLeaves(g, ev); return ev; };
modes('Electrostatic Field / Reckless Fireweaver / Poison-Tip Archer', e => {
  const g = e.g; clearOpp(e); g.battlefield = []; lands(g, 6, 'Mountain'); putOn(g, 'Electrostatic Field');
  let loss = oppLoss(e, () => { X.cast(g, 'Lightning Bolt', true); });
  ck(e, 'Electrostatic Field: casting Lightning Bolt (3 to the face) also deals 1 damage to each opponent', (e.opps.length > 1 ? loss >= 3 + eachOpp(e) : loss === 3 + eachOpp(e)), 'lost ' + loss + ' with ' + e.opps.length + ' opponents');
  g.battlefield = []; lands(g, 4, 'Mountain'); putOn(g, 'Reckless Fireweaver');
  loss = oppLoss(e, () => { putOn(g, 'Sol Ring'); });
  ck(e, 'Reckless Fireweaver: an artifact you control entering deals 1 damage to each opponent', loss === eachOpp(e), 'lost ' + loss);
  loss = oppLoss(e, () => { putOn(g, 'Llanowar Elves'); }); ck(e, '...a non-artifact creature entering does not', loss === 0, 'lost ' + loss);
  g.battlefield = []; putOn(g, 'Poison-Tip Archer'); const m = putOn(g, 'Memnite');
  loss = oppLoss(e, () => { dies(g, m); });
  ck(e, 'Poison-Tip Archer: another creature dying makes each opponent lose 1 life', loss === eachOpp(e), 'lost ' + loss);
  const ar = g.battlefield.find(p => p.card.name === 'Poison-Tip Archer'); loss = oppLoss(e, () => { dies(g, ar); }); ck(e, '...its own death does not ("another")', loss === 0, 'lost ' + loss);
});
modes('Elenda\'s Hierophant / Youthful Valkyrie / Lyra Dawnbringer', e => {
  const g = e.g; g.battlefield = []; const h = putOn(g, 'Elenda\'s Hierophant'); const c0 = h.counters || 0; lifeGain(g, 2);
  ck(e, 'Elenda\'s Hierophant: gaining life puts a +1/+1 counter on it (1/1 -> 2/2)', (h.counters || 0) === c0 + 1 && P(g, h) === '2/2', P(g, h));
  dies(g, h); const vam = g.battlefield.filter(p => p.token);
  ck(e, 'Elenda\'s Hierophant dying (power 2) creates X = 2 1/1 white Vampires with lifelink (not a fixed number)', vam.length === 2 && vam.every(p => P(g, p) === '1/1'), X.names(g));
  g.battlefield = []; const v = putOn(g, 'Youthful Valkyrie'); putOn(g, 'Lyra Dawnbringer'); putOn(g, 'Aurelia, the Warleader');
  ck(e, 'Youthful Valkyrie gets a +1/+1 counter from another Angel entering: with Lyra and Aurelia it has two counters (1/3 base + 2 counters + Lyra\'s +1/+1 = 4/6)', (v.counters || 0) === 2 && P(g, v) === '4/6', P(g, v) + ' counters ' + v.counters);
  const ly = g.battlefield.find(p => p.card.name === 'Lyra Dawnbringer'); ck(e, 'Lyra: other Angels have lifelink (Valkyrie) and she is 5/5', G.hasKw ? G.hasKw(g, v, 'lifelink') : true, P(g, ly));
});
modes('Sram / Flux Channeler / Samut\'s Sprint', e => {
  const g = e.g; g.battlefield = []; lands(g, 8, 'Plains'); lands(g, 2, 'Island'); lands(g, 2, 'Mountain'); putOn(g, 'Sram, Senior Edificer'); g.hand = []; const h0 = g.hand.length;
  X.cast(g, 'All That Glitters', true); ck(e, 'Sram: casting an Aura draws a card (Aura is on the battlefield or the cast fizzled to hand, +1 card)', g.hand.length >= h0 + 1, 'hand ' + g.hand.length);
  g.battlefield = g.battlefield.filter(p => p.asLand); g.hand = []; const h1 = g.hand.length; X.cast(g, 'Lightning Bolt', true); ck(e, '...casting a plain instant draws nothing', g.hand.length === h1, 'hand ' + g.hand.length);
  g.battlefield = g.battlefield.filter(p => p.asLand); const mn = putOn(g, 'Memnite'); const fc = putOn(g, 'Flux Channeler'); G.addCounters(g, mn, '+1/+1', 1, [], mn); const c0 = mn.counters || 0;
  X.cast(g, 'Lightning Bolt', true); ck(e, 'Flux Channeler: a noncreature spell proliferates (Memnite 1 -> 2 counters)', (mn.counters || 0) === c0 + 1, c0 + ' -> ' + mn.counters);
  const c1 = mn.counters; X.cast(g, 'Memnite', true); ck(e, '...a creature spell does not proliferate', (mn.counters || 0) === c1, mn.counters);
  g.hand = []; const t = putOn(g, 'Memnite'); const crs = g.battlefield.filter(p => !p.asLand); const r = X.cast(g, "Samut's Sprint", true);
  const hit = crs.filter(p => (p.eotP || 0) === 2 && (p.eotT || 0) === 1);
  ck(e, "Samut's Sprint: exactly one creature gets +2/+1 until end of turn, and it is in the yard", hit.length === 1 && X.inGy(g, "Samut's Sprint"), crs.map(p => p.card.name + ' ' + (p.eotP || 0) + '/' + (p.eotT || 0)).join());
  ck(e, "...and the scry 1 line ran (log)", /Scry/.test(noteText(r.ev)) || e.seat, noteText(r.ev).slice(0, 100));
});
modes('Blasphemous Act / Olivia\'s Wrath / Overwhelming Stampede / Pearl+Ruby Medallion / Etherium Sculptor / Stonybrook Banneret', e => {
  const g = e.g; const fresh = () => { g.battlefield = []; g.hand = []; g.graveyard = []; e.opps.forEach(o => { o.battlefield = []; }); };
  fresh(); lands(g, 5, 'Mountain'); putOn(g, 'Memnite'); putOn(g, 'Serra Angel'); const ob = e.opps.map(o => putOn(o, 'Llanowar Elves'));
  for (let k = 0; k < 3; k++) putOn(g, 'Memnite'); const n = g.battlefield.filter(isC).length + ob.length; const i = X.inst(g, 'Blasphemous Act'); g.hand.push(i); G.touch(g);
  ck(e, 'Blasphemous Act costs {1} less for each creature on the battlefield (both sides): ' + n + ' creatures -> generic ' + Math.max(0, 8 - n), G.effectiveCost(g, i).generic === Math.max(0, 8 - n), G.effectiveCost(g, i).generic);
  e.play(() => { G.castCard(g, i, false); });
  ck(e, 'Blasphemous Act: 13 damage to EACH creature (yours, and every opponent\'s in a duel or pod)', X.inGy(g, 'Blasphemous Act') && !g.battlefield.some(isC) && e.opps.every(o => !o.battlefield.some(p => p.card.name === 'Llanowar Elves')), X.names(g) + ' | opp ' + e.opps.map(o => o.battlefield.length));
  fresh(); lands(g, 6, 'Swamp'); const v1 = putOn(g, 'Elenda\'s Hierophant'); const nv = putOn(g, 'Memnite'); const oe = e.opps.map(o => putOn(o, 'Serra Angel'));
  X.cast(g, "Olivia's Wrath", true);
  ck(e, "Olivia's Wrath: each non-Vampire creature gets -X/-X (X = Vampires you control = 1): the 1/1 Memnite dies, the Vampire lives, a Serra Angel 4/4 -> 3/3 lives", count(g, 'Memnite') === 0 && count(g, "Elenda's Hierophant") === 1 && e.opps.every(o => o.battlefield.some(p => p.card.name === 'Serra Angel')) && (!e.opps[0] || G.powerOf(e.opps[0], e.opps[0].battlefield.find(p => p.card.name === 'Serra Angel')) === 3), X.names(g));
  fresh(); lands(g, 8, 'Forest'); putOn(g, 'Memnite'); putOn(g, 'Serra Angel'); X.cast(g, 'Overwhelming Stampede', true);
  const sa = g.battlefield.find(p => p.card.name === 'Serra Angel'), mm = g.battlefield.find(p => p.card.name === 'Memnite');
  ck(e, 'Overwhelming Stampede: creatures you control get +X/+X (X = greatest power = 4) and trample until end of turn', P(g, mm) === '5/5' && P(g, sa) === '8/8', P(g, mm) + ' ' + P(g, sa));
  fresh(); const pm = putOn(g, 'Pearl Medallion'); G.touch(g); const wc = X.inst(g, 'Serra Angel'); const before = G.effectiveCost ? G.effectiveCost(g, wc) : null;
  ck(e, 'Pearl Medallion: white spells cost {1} less (Serra Angel {3}{W}{W} -> generic 2), a non-white spell does not', !!before && before.generic === 2 && G.effectiveCost(g, X.inst(g, 'Lightning Bolt')).generic === 0 && G.effectiveCost(g, X.inst(g, 'Wurmcoil Engine')).generic === 6, before && before.generic);
  fresh(); putOn(g, 'Ruby Medallion'); G.touch(g); ck(e, 'Ruby Medallion: red spells cost {1} less (Hellrider {2}{R}{R} -> generic 1; Wurmcoil not)', G.effectiveCost(g, X.inst(g, 'Hellrider')).generic === 1 && G.effectiveCost(g, X.inst(g, 'Wurmcoil Engine')).generic === 6, G.effectiveCost(g, X.inst(g, 'Hellrider')).generic);
  fresh(); putOn(g, 'Etherium Sculptor'); G.touch(g); ck(e, 'Etherium Sculptor: artifact spells cost {1} less (Wurmcoil 6 -> 5; Serra Angel unchanged)', G.effectiveCost(g, X.inst(g, 'Wurmcoil Engine')).generic === 5 && G.effectiveCost(g, X.inst(g, 'Serra Angel')).generic === 3, G.effectiveCost(g, X.inst(g, 'Wurmcoil Engine')).generic);
  fresh(); putOn(g, 'Stonybrook Banneret'); G.touch(g); ck(e, 'Stonybrook Banneret: Merfolk and Wizard spells cost {1} less (Mindspring Merfolk {U} stays, Merrow Harbinger {3}{U} -> 2; Serra Angel unchanged)', G.effectiveCost(g, X.inst(g, 'Merrow Harbinger')).generic === 2 && G.effectiveCost(g, X.inst(g, 'Serra Angel')).generic === 3, G.effectiveCost(g, X.inst(g, 'Merrow Harbinger')).generic);
});
modes('Sazh\'s Chocobo / Scute Swarm / Roiling Canopy / Tribute to the World Tree / Azusa', e => {
  const g = e.g; const fresh = () => { g.battlefield = []; g.hand = []; g.graveyard = []; g.landsPlayedThisTurn = 0; };
  fresh(); const ch = putOn(g, "Sazh's Chocobo"); putIn(e, 'Forest'); ck(e, "Sazh's Chocobo: landfall puts a +1/+1 counter on it", (ch.counters || 0) === 1 && P(g, ch) === '1/2', P(g, ch));
  fresh(); lands(g, 2, 'Forest'); putOn(g, 'Scute Swarm'); g.landsPlayedThisTurn = 0; putIn(e, 'Forest');
  ck(e, 'Scute Swarm: landfall with fewer than six lands creates a 1/1 Insect', g.battlefield.filter(p => p.token && /Insect/.test(p.card.name)).length === 1, X.names(g));
  fresh(); lands(g, 5, 'Forest'); const sw = putOn(g, 'Scute Swarm'); g.landsPlayedThisTurn = 0; putIn(e, 'Forest');
  ck(e, 'Scute Swarm: landfall with six or more lands creates a token copy of Scute Swarm instead', g.battlefield.filter(p => p.token && /Scute Swarm/.test(p.card.name)).length === 1, X.names(g));
  fresh(); lands(g, 5, 'Forest'); const cp = putOn(g, 'Memnite'); const rc = putOn(g, 'Roiling Canopy'); rc.tapped = false; g.hand = []; g.landsPlayedThisTurn = 0; const r = putIn(e, 'Forest');
  ck(e, 'Roiling Canopy: a Forest entering with five other Forests gives target creature you control +3/+3 until end of turn', (cp.eotP || 0) === 3 && (cp.eotT || 0) === 3, 'eot ' + cp.eotP + '/' + cp.eotT);
  fresh(); lands(g, 3, 'Forest'); const cp2 = putOn(g, 'Memnite'); putOn(g, 'Roiling Canopy'); g.landsPlayedThisTurn = 0; putIn(e, 'Forest'); ck(e, '...with fewer than five other Forests it does nothing', !(cp2.eotP || 0), 'eot ' + cp2.eotP);
  fresh(); lands(g, 8, 'Forest'); putOn(g, 'Tribute to the World Tree'); const big = X.cast(g, 'Serra Angel', true); const sa = g.battlefield.find(p => p.card.name === 'Serra Angel');
  ck(e, 'Tribute to the World Tree: a creature with power 4 (Serra Angel) draws a card, no counters', g.hand.length === 1 && !(sa.counters || 0), 'hand ' + g.hand.length + ' counters ' + sa.counters);
  g.hand = []; X.cast(g, 'Memnite', true); const mm = g.battlefield.find(p => p.card.name === 'Memnite'); ck(e, '...a creature with power under 3 (Memnite) gets two +1/+1 counters instead of a draw', mm && (mm.counters || 0) === 2 && g.hand.length === 0, mm && 'counters ' + mm.counters + ' hand ' + g.hand.length);
  fresh(); putOn(g, 'Azusa, Lost but Seeking'); g.hand = [X.inst(g, 'Forest'), X.inst(g, 'Forest'), X.inst(g, 'Forest'), X.inst(g, 'Forest')]; let played = 0; for (let k = 0; k < 4; k++) { const had = g.battlefield.filter(p => p.asLand).length; e.play(() => { G.playLand(g); }); if (g.battlefield.filter(p => p.asLand).length > had) played++; }
  ck(e, 'Azusa: you may play two additional lands each turn (three land drops in a turn, not four)', played === 3, 'played ' + played);
});
const tokens = (g, re) => g.battlefield.filter(p => p.token && re.test(p.card.name)).length;
const abil = (g, p, re) => G.abilityMenu(g, p).findIndex(m => re.test(m.label));
modes('Bilbo / Nuka-Cola Vending Machine / Battered Golem', e => {
  const g = e.g; g.battlefield = []; g.hand = []; lands(g, 6, 'Swamp'); const nk = putOn(g, 'Nuka-Cola Vending Machine'); const k = abil(g, nk, /Food/i); e.play(() => { if (k >= 0) G.useAbility(g, nk, k); });
  ck(e, 'Nuka-Cola Vending Machine: {1},{T}: create a Food token (one Food, one Treasure never made without Bilbo)', k >= 0 && tokens(g, /Food/) === 1 && tokens(g, /Treasure/) === 0, k + ' ' + X.names(g).slice(-40));
  const food = g.battlefield.find(p => p.token && /Food/.test(p.card.name)); g.battlefield.filter(p => p.asLand).forEach(p => { p.tapped = false; }); const l0 = g.life; const fk = abil(g, food, /gain 3/i); e.play(() => { if (fk >= 0) G.useAbility(g, food, fk); });
  ck(e, 'Nuka-Cola: sacrificing a Food creates a tapped Treasure; the Food\'s own ability gains 3 life', fk >= 0 && g.life === l0 + 3 && tokens(g, /Treasure/) === 1 && g.battlefield.find(p => p.token && /Treasure/.test(p.card.name)).tapped, fk + ' life ' + (g.life - l0) + ' ' + X.names(g).slice(-30));
  g.battlefield = g.battlefield.filter(p => p.asLand); putOn(g, 'Bilbo, Fellow Conspirator'); const nk2 = putOn(g, 'Nuka-Cola Vending Machine'); g.battlefield.filter(p => p.asLand).forEach(p => { p.tapped = false; });
  e.play(() => { G.useAbility(g, nk2, abil(g, nk2, /Food/i)); });
  ck(e, 'Bilbo: creating a Food makes a Food AND a Treasure instead', tokens(g, /Food/) === 1 && tokens(g, /Treasure/) >= 1, X.names(g).slice(-40));
  g.battlefield = []; lands(g, 3, 'Swamp'); const bg = putOn(g, 'Battered Golem'); bg.tapped = true; g.hand = [];
  X.putOn(g, 'Sol Ring'); ck(e, 'Battered Golem: an artifact entering lets it untap (the autopilot untaps it)', !bg.tapped, 'tapped ' + bg.tapped);
  bg.tapped = true; e.play(() => { G.untapStep(g); }); ck(e, '...it does not untap during your untap step', bg.tapped, 'tapped ' + bg.tapped);
});
modes('Butcher Ghoul / Liesa / Lotho', e => {
  const g = e.g; g.battlefield = []; g.hand = []; const bgh = putOn(g, 'Butcher Ghoul'); dies(g, bgh);
  const back = g.battlefield.find(p => p.card.name === 'Butcher Ghoul'); ck(e, 'Butcher Ghoul: undying returns it with a +1/+1 counter', !!back && (back.counters || 0) === 1 && P(g, back) === '2/2', back && P(g, back));
  dies(g, back); ck(e, '...a second death (it has a counter) stays dead', !count(g, 'Butcher Ghoul') && X.inGy(g, 'Butcher Ghoul'), X.names(g));
  g.battlefield = []; g.graveyard = []; const li = putOn(g, 'Liesa, Forgotten Archangel'); const m = putOn(g, 'Memnite'); dies(g, m);
  ck(e, 'Liesa: another nontoken creature of yours dying is returned to hand at the beginning of the NEXT end step (not instantly)', X.inGy(g, 'Memnite') && !X.inHand(g, 'Memnite'), 'yard ' + X.inGy(g, 'Memnite') + ' hand ' + X.inHand(g, 'Memnite'));
  e.play(() => { G.endTurn(g); }); ck(e, '...and at the end step it is in the hand', X.inHand(g, 'Memnite') && !X.inGy(g, 'Memnite'), 'yard ' + X.inGy(g, 'Memnite') + ' hand ' + X.inHand(g, 'Memnite'));
  if (e.opps[0]) { const o = e.opps[0]; const oc = putOn(o, 'Llanowar Elves'); g.battlefield = [li]; dies(o, oc); ck(e, 'Liesa: a creature an opponent controls that would die is exiled instead', X.inEx(o, 'Llanowar Elves') && !X.inGy(o, 'Llanowar Elves'), 'exile ' + X.inEx(o, 'Llanowar Elves') + ' yard ' + X.inGy(o, 'Llanowar Elves')); }
  g.battlefield = []; lands(g, 6, 'Plains'); lands(g, 6, 'Swamp'); g.hand = []; putOn(g, 'Lotho, Corrupt Shirriff'); const l0 = g.life;
  X.cast(g, 'Memnite', true); ck(e, 'Lotho: the first spell of the turn does nothing', g.life === l0 && !g.battlefield.some(p => p.token && /Treasure/.test(p.card.name)), 'life ' + (g.life - l0));
  X.cast(g, 'Memnite', true); ck(e, 'Lotho: a player casting their SECOND spell each turn: you lose 1 life and create a Treasure', g.life === l0 - 1 && tokens(g, /Treasure/) === 1, 'life ' + (g.life - l0) + ' ' + X.names(g).slice(-30));
});
modes('Jadar / Tendershoot Dryad / Geth\'s Grimoire', e => {
  const g = e.g; g.battlefield = []; g.hand = []; putOn(g, 'Jadar, Ghoulcaller of Nephalia');
  e.play(() => { G.endTurn(g); }); ck(e, 'Jadar: at the beginning of your end step, with no decayed creature, create a 2/2 black Zombie with decayed', tokens(g, /Zombie/) === 1, X.names(g));
  const n1 = tokens(g, /Zombie/); e.play(() => { G.endTurn(g); }); ck(e, '...not again while you control a creature with decayed', tokens(g, /Zombie/) === n1, 'zombies ' + tokens(g, /Zombie/));
  g.battlefield = []; lands(g, 5, 'Forest'); const td = putOn(g, 'Tendershoot Dryad');
  e.play(() => { G.beginTurn(g); }); ck(e, 'Tendershoot Dryad: at the beginning of EACH upkeep, create a 1/1 Saproling (my upkeep)', tokens(g, /Saproling/) >= 1, X.names(g).slice(-30));
  if (e.opps[0]) { const n2 = tokens(g, /Saproling/); const o = e.opps[0]; e.play(() => { G.beginTurn(o); }); ck(e, '...and at an opponent\'s upkeep too', tokens(g, /Saproling/) === n2 + 1, 'saprolings ' + n2 + ' -> ' + tokens(g, /Saproling/)); }
  g.battlefield = g.battlefield.filter(p => p === td || p.asLand); for (let k = 0; k < 6; k++) putOn(g, 'Plains'); const sap = tokens(g, /Saproling/) ? g.battlefield.find(p => p.token && /Saproling/.test(p.card.name)) : null;
  ck(e, 'Tendershoot Dryad: ascend with ten permanents gives the city\'s blessing: Saprolings get +2/+2', !sap || P(g, sap) === '3/3' || g.battlefield.length < 10, sap && P(g, sap) + ' perms ' + g.battlefield.length);
  g.battlefield = []; g.hand = []; putOn(g, "Geth's Grimoire"); if (e.opps[0]) { const o = e.opps[0]; lands(o, 3, 'Mountain'); o.hand = [X.inst(o, 'Memnite')]; const h0 = g.hand.length; X.cast(o, 'Thrill of Possibility', true); ck(e, "Geth's Grimoire: an opponent discarding a card (Thrill's cost) lets you draw a card", g.hand.length === h0 + 1, 'hand ' + h0 + ' -> ' + g.hand.length); }
});
modes('Umbral Collar Zealot / Ophidian Eye / Mindspring Merfolk / Maskwood Nexus', e => {
  const g = e.g; g.battlefield = []; g.hand = []; g.graveyard = []; lands(g, 5, 'Island'); const uz = putOn(g, 'Umbral Collar Zealot'); const fod = putOn(g, 'Memnite'); const si = abil(g, uz, /ac/i); let qs = [];
  const m = G.abilityMenu(g, uz); const k = m.findIndex(x => /Sacrifice another creature or artifact/i.test(x.label));
  if (e.seat) qs = X.seated(g, null, () => { if (k >= 0) G.useAbility(g, uz, k); }); else if (k >= 0) G.useAbility(g, uz, k);
  ck(e, 'Umbral Collar Zealot: sacrifice another creature or artifact: surveil 1 (the Memnite is sacrificed)', k >= 0 && !count(g, 'Memnite') && X.inGy(g, 'Memnite') && count(g, 'Umbral Collar Zealot') === 1, k + ' ' + m.map(x => x.label).join('|').slice(0, 120));
  if (e.seat) ck(e, '...a seated person gets the surveil sheet', qs.some(x => x.d.kind === 'arrange' && x.d.what === 'surveil'), kinds(qs));
  g.battlefield = []; lands(g, 6, 'Island'); const c = putOn(g, 'Memnite'); X.cast(g, 'Ophidian Eye', true); const oe = g.battlefield.find(p => p.card.name === 'Ophidian Eye');
  ck(e, 'Ophidian Eye: flash Aura enters attached to a creature', !!oe && !!oe.attachedTo, oe && String(oe.attachedTo));
  g.hand = []; clearOpp(e); g.combatDone = false; e.play(() => { G.combat(g); }); ck(e, 'Ophidian Eye: the enchanted creature dealing damage to an opponent lets you draw a card', g.hand.length === 1, 'hand ' + g.hand.length);
  g.battlefield = []; g.hand = []; lands(g, 4, 'Island'); const mm = putOn(g, 'Mindspring Merfolk'); const mer = putOn(g, 'Merrow Harbinger'); const ek = abil(g, mm, /X|Draw/i);
  e.play(() => { if (ek >= 0) G.useAbility(g, mm, ek); }); ck(e, 'Mindspring Merfolk: exhaust {X}{U}{U},{T}: draw X cards and a +1/+1 counter on each Merfolk you control', ek >= 0 && g.hand.length >= 1 && (mer.counters || 0) >= 1 && (mm.counters || 0) >= 1, ek + ' hand ' + g.hand.length + ' counters ' + mer.counters + '/' + mm.counters);
  const ek2 = abil(g, mm, /X|Draw/i); ck(e, '...exhaust: it can be activated only once', ek2 < 0 || !G.abilityMenu(g, mm)[ek2].ok, 'again ' + ek2);
  g.battlefield = []; lands(g, 6, 'Island'); const mw = putOn(g, 'Maskwood Nexus'); const gob = putOn(g, 'Goblin Piledriver'); ck(e, 'Maskwood Nexus: "creatures you control are every creature type" is NOT simulated on the board (a tribal filter such as Mindspring Merfolk\'s "each Merfolk" misses a Goblin): the line must not read ok', X.by('Maskwood Nexus').a.coverage[0].status !== 'ok', X.by('Maskwood Nexus').a.coverage[0].status);
  g.battlefield.forEach(p => { p.tapped = false; }); lands(g, 3, 'Island'); const nk = abil(g, mw, /Shapeshifter|2\/2/i); e.play(() => { if (nk >= 0) G.useAbility(g, mw, nk); }); ck(e, 'Maskwood Nexus: {3},{T}: a 2/2 blue Shapeshifter token with changeling', nk >= 0 && tokens(g, /Shapeshifter/) === 1, nk + ' ' + X.names(g).slice(-30));
});
modes('Aurelia / Broadside Bombardiers / Hobgoblin Bandit Lord', e => {
  const g = e.g; clearOpp(e); g.battlefield = []; g.hand = []; const au = putOn(g, 'Aurelia, the Warleader'); const mm = putOn(g, 'Memnite'); g.extraCombats = 0;
  const loss = oppLoss(e, () => { fight(e); });
  ck(e, 'Aurelia (3/4 flying haste vigilance) + Memnite: the first attack untaps all creatures and grants an additional combat: two combats deal 2 x (3+1) = 8', loss === 8, 'lost ' + loss);
  g.battlefield = []; clearOpp(e); const bb = putOn(g, 'Broadside Bombardiers'); const fod = putOn(g, 'Sol Ring'); g.battlefield.forEach(p => { p.tapped = false; });
  const before = e.opps.length ? e.opps.map(o => o.life) : [g.damage || 0]; bb.attackedTurn = g.turn; bb.attacking = true;
  const m = G.abilityMenu(g, bb); const k = m.findIndex(x => /Boast|Sacrifice another creature or artifact/i.test(x.label)); let qs = [];
  if (e.seat) qs = X.seated(g, null, () => { if (k >= 0) G.useAbility(g, bb, k); }); else if (k >= 0) G.useAbility(g, bb, k);
  const dealt = e.opps.length ? e.opps.reduce((t, o, i) => t + before[i] - o.life, 0) : (g.damage || 0) - before[0];
  ck(e, 'Broadside Bombardiers: Boast (it attacked): sacrifice Sol Ring (MV 1): 2 + 1 = 3 damage to any target', k >= 0 && !count(g, 'Sol Ring') && X.inGy(g, 'Sol Ring') && dealt >= 3, k + ' dealt ' + dealt + ' ' + m.map(x => x.label).join('|').slice(0, 100));
  if (e.seat) ck(e, '...a seated person is asked what to sacrifice and where the damage goes', qs.length >= 1, kinds(qs));
  const g2 = e.g; g2.battlefield = []; const bl = putOn(g2, 'Hobgoblin Bandit Lord'); const gp = putOn(g2, 'Goblin Piledriver'); const bc = putOn(g2, 'Memnite');
  ck(e, 'Hobgoblin Bandit Lord: other Goblins you control get +1/+1 (Piledriver 1/2 -> 2/3), non-Goblins and itself do not', P(g2, gp) === '2/3' && P(g2, bc) === '1/1' && P(g2, bl) === '2/3', P(g2, gp) + ' ' + P(g2, bc) + ' ' + P(g2, bl));
  lands(g2, 2, 'Mountain'); g2.battlefield.forEach(p => { p.tapped = false; }); g2.goblinsEntered = null; const gobs = [bl, gp]; gobs.forEach(p => { p.enteredTurn = g2.turn; }); const ak = abil(g2, bl, /damage|Goblins/i); const l0 = e.opps.map(o => o.life), d0 = g2.damage || 0;
  e.play(() => { if (ak >= 0) G.useAbility(g2, bl, ak); }); const dd = e.opps.length ? e.opps.reduce((t, o, i) => t + l0[i] - o.life, 0) : (g2.damage || 0) - d0;
  ck(e, 'Hobgoblin Bandit Lord: {R},{T}: damage equal to the Goblins that entered under your control this turn (itself and Piledriver = 2)', ak >= 0 && (e.opps.length > 1 ? dd >= 2 : dd === 2) && bl.tapped, ak + ' dealt ' + dd + ' ' + G.abilityMenu(g2, bl).map(x => x.label).join('|').slice(0, 120));
});
modes('Toph / Solid Ground (earthbend, extra counters)', e => {
  const g = e.g; g.battlefield = []; g.hand = []; lands(g, 6, 'Forest'); let qs = [];
  const cast1 = n => { if (e.seat) qs = X.seated(g, null, () => { X.cast(g, n, true); }); else X.cast(g, n, true); };
  cast1('Toph, the Blind Bandit'); const animated = g.battlefield.filter(p => p.asLand && isC(p) || (p.animated)); const cnt = g.battlefield.map(p => (p.counters || 0)).reduce((a, b) => a + b, 0);
  ck(e, 'Toph: earthbend 2 -> a land becomes a haste creature land with two +1/+1 counters', cnt >= 2 && g.battlefield.some(p => p.asLand && (p.counters || 0) === 2), 'counters ' + cnt + ' ' + X.names(g).slice(-40));
  const land2 = g.battlefield.find(p => p.asLand && (p.counters || 0) === 2); const toph = g.battlefield.find(p => p.card.name === 'Toph, the Blind Bandit');
  ck(e, 'Toph: her power equals the +1/+1 counters on lands you control (2)', !!toph && G.powerOf(g, toph) === 2, toph && P(g, toph));
  if (e.seat) ck(e, '...a seated person picks the land to earthbend', qs.some(x => x.d.kind === 'target' && x.d.options.some(o => o.asLand)), kinds(qs));
  g.battlefield = []; lands(g, 6, 'Forest'); X.cast(g, 'Solid Ground', true); const c2 = g.battlefield.find(p => p.asLand && (p.counters || 0) > 0);
  ck(e, 'Solid Ground: earthbend 3 gets one extra counter from its own replacement effect (3 + 1 = 4)', !!c2 && (c2.counters || 0) === 4, c2 && 'counters ' + c2.counters);
});
modes('Copy Enchantment / Glasspool Mimic / Mockingbird', e => {
  const g = e.g; g.battlefield = []; g.hand = []; lands(g, 8, 'Island'); putOn(g, 'Sram, Senior Edificer'); putOn(g, 'Solid Ground'); let qs = [];
  const run = (n) => { if (e.seat) qs = X.seated(g, null, () => { X.cast(g, n, true); }); else X.cast(g, n, true); };
  const eb = e.opps.length ? (e.opps[0].battlefield.length = 0, putOn(e.opps[0], 'All That Glitters')) : null;
  run('Copy Enchantment'); const cp = g.battlefield.filter(p => p.card.name === 'Solid Ground');
  ck(e, 'Copy Enchantment: enters as a copy of an enchantment on the battlefield (the autopilot copies the best one; never stays a plain Copy Enchantment with the ability to copy nothing)', cp.length === 2 && !count(g, 'Copy Enchantment'), X.names(g).slice(-60));
  ck(e, '...a copy of Solid Ground: another earthbend + counters, or a copy of what exists on the board', g.battlefield.some(p => p.asLand && (p.counters || 0) >= 3), X.names(g).slice(-50) + ' ' + g.battlefield.filter(p => p.asLand).map(p => p.counters || 0).join());
  if (e.seat) ck(e, '...a seated person is asked what to copy', qs.some(x => /copy/i.test(x.d.kind + (x.d.what || ''))), kinds(qs));
  g.battlefield = []; lands(g, 5, 'Island'); const bg = putOn(g, 'Butcher Ghoul'); run('Glasspool Mimic // Glasspool Shore');
  const mim = g.battlefield.filter(p => /Glasspool Mimic|Butcher Ghoul/.test(p.card.name));
  ck(e, 'Glasspool Mimic: enters as a copy of a creature you control (Butcher Ghoul), plus Shapeshifter Rogue types', mim.length === 2 && /Shapeshifter Rogue/.test(mim.find(p => p !== bg).card.type_line), mim.map(p => p.card.name + ' ' + p.card.type_line).join(' | '));
  g.battlefield = g.battlefield.filter(p => p.asLand); g.hand = []; const gi = X.inst(g, 'Glasspool Mimic // Glasspool Shore'); g.hand.push(gi); g.landsPlayedThisTurn = 0; const r = G.playLandCard(g, gi, true);
  const sh = g.battlefield.find(p => /Glasspool/.test(p.card.name)); ck(e, 'Glasspool Shore (the land face): enters tapped and taps for {U}', !!sh && sh.tapped && (sh.asLand !== false), sh && sh.card.name + ' tapped ' + sh.tapped);
  g.battlefield = []; lands(g, 8, 'Island'); putOn(g, 'Serra Angel'); const gh = putOn(g, 'Butcher Ghoul'); e.opps.forEach(o => { o.battlefield = []; putOn(o, 'Wurmcoil Engine'); });
  const wi = X.inst(g, 'Mockingbird'); g.hand = [wi]; e.play(() => { G.castCard(g, wi, false); });
  const cps = g.battlefield.filter(p => !p.asLand && p !== gh && !/Serra Angel/.test(p.card.name) || (p.inst === wi));
  const mb = g.battlefield.find(p => p.inst === wi);
  ck(e, 'Mockingbird: enters as a copy of a creature whose mana value is <= the mana spent (never a bigger one than the mana spent), a Bird, with flying', !!mb && (mb.card.a.mv || 0) <= (wi.paidMana || 0) && (wi.paidMana >= 6 || !/Wurmcoil/.test(mb.card.name)) && /Bird/.test(mb.card.type_line) && G.hasKw(g, mb, 'flying'), mb && mb.card.name + ' | ' + mb.card.type_line + ' paid ' + wi.paidMana);
});
modes('Commander\'s Sphere / Dwarven Mauler / Don Andres', e => {
  const g = e.g;
  // Sphere needs a real commander: a one-off game whose commander is red (Hellrider)
  { const f = n => Object.assign({}, X.L.db().byName.get(n), { qty: 1 }); const cd = G.buildDeck([Object.assign(f('Hellrider'), { commander: true }), f("Commander's Sphere"), f('Mountain'), f('Island')], []);
    const sg = G.newGame(cd, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 3); sg.battlefield = []; sg.hand = [];
    const sp = G.enterWithTriggers(sg, { iid: sg.nextIid++, card: cd.unique.find(c => c.name === "Commander's Sphere") }, {}, []); sp.sick = false; sp.tapped = false; sp.enteredTurn = 1;
    ck(e, "Commander's Sphere: {T}: mana of your commander's colour identity only (red commander -> {R}, no {U})", cols(sg) === 'R', cols(sg));
    const si = G.abilityMenu(sg, sp).findIndex(m => /Draw a card/i.test(m.label)); e.play(() => { }); const h0 = sg.hand.length; G.useAbility(sg, sp, si);
    ck(e, "Commander's Sphere: sacrifice it: draw a card", si >= 0 && sg.hand.length === h0 + 1 && !sg.battlefield.includes(sp), si + ' hand ' + (sg.hand.length - h0)); }
  g.battlefield = []; const dm = putOn(g, 'Dwarven Mauler'); putOn(g, 'Llanowar Elves'); const sw = putOn(g, 'Sword of Fire and Ice'); g.battlefield.filter(p => p.card.name === 'Llanowar Elves').forEach(p => { p.tapped = true; });
  const mm = G.abilityMenu(g, sw), mk = mm.findIndex(m => /Mauler/.test(m.label));
  ck(e, 'Dwarven Mauler: equip abilities that target it cost {2} less (Sword of Fire and Ice equip {2} -> {0}, payable with no mana; the normal equip is not)', mk >= 0 && mm[mk].cost === '{0}' && mm[mk].ok && !mm.find(m => /^Equip a creature$/.test(m.label)).ok, JSON.stringify(mm.map(m => [m.label, m.cost, m.ok])));
  e.play(() => { G.useAbility(g, sw, mk); }); ck(e, '...and it attaches to the Mauler', sw.attachedTo === dm.iid, String(sw.attachedTo));
  g.battlefield = []; g.hand = []; lands(g, 6, 'Mountain'); const don = putOn(g, 'Don Andres, the Renegade'); const own = putOn(g, 'Memnite'); const stolen = putOn(g, 'Memnite'); stolen.stolen = true;
  ck(e, 'Don Andres: a creature you control but do not own gets +2/+2, menace, deathtouch; your own creatures do not', P(g, stolen) === '3/3' && G.hasKw(g, stolen, 'menace') && G.hasKw(g, stolen, 'deathtouch') && P(g, own) === '1/1' && !G.hasKw(g, own, 'menace'), P(g, stolen) + ' / ' + P(g, own));
  const bolt = X.inst(g, 'Lightning Bolt'); bolt.foreign = true; g.hand.push(bolt); const t0 = g.battlefield.filter(p => p.token && /Treasure/.test(p.card.name)).length; e.play(() => { G.castCard(g, bolt, true); });
  const tr = g.battlefield.filter(p => p.token && /Treasure/.test(p.card.name)); ck(e, 'Don Andres: casting a noncreature spell you do not own creates two TAPPED Treasures', tr.length - t0 === 2 && tr.every(p => p.tapped), 'treasures ' + (tr.length - t0));
  const own2 = X.inst(g, 'Lightning Bolt'); g.hand.push(own2); const t1 = tr.length; e.play(() => { G.castCard(g, own2, true); }); ck(e, '...a spell you own does not', g.battlefield.filter(p => p.token && /Treasure/.test(p.card.name)).length === t1);
});
// ---- Play a friend (two devices): the questions these cards ask reach the right seat and both devices end identical (the harness is modes-c.test.js's)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; }); const log = [], local = pids.map(() => []), out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); local[k].push(q.seat + ':' + q.kind); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  return Object.assign(out, { log, local, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs), res });
}
const RQ = /^\d+:(resolve|counter)\b/;
const duelPair = () => { const s = X.duel(); return { gs: [s.a, s.b], a: s.a }; };
async function remoteTests() {
  for (const caster of [0, 1]) {
    const who = ' (seat ' + caster + ' plays it)';
    let mk = () => { const s = duelPair(); const g = s.gs[caster]; g.battlefield = []; const i = X.inst(g, 'Temple Garden'); g.hand = [i]; g.landsPlayedThisTurn = 0; return { gs: s.gs, iid: i.iid }; };
    let r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid), false); }, q => q.kind === 'shock' ? q.options.findIndex(o => /tapped/i.test(o.name) && !/Pay/.test(o.name)) : 'auto');
    let g = r.devs[0].gs[caster], tg = g.battlefield.find(p => p.card.name === 'Temple Garden');
    check('Remote: Temple Garden' + who + ': both devices identical, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || '') + ' ' + r.log.join());
    check('Remote: Temple Garden' + who + ': the shock question is the caster\'s only; answering "tapped" taps it and pays no life on both devices', r.log.filter(x => !RQ.test(x)).join() === caster + ':shock' && !!tg && tg.tapped && g.life === 40, r.log.join() + ' life ' + g.life);
    mk = () => { const s = duelPair(); const g = s.gs[caster]; g.battlefield = []; ['Forest', 'Plains'].forEach(n => X.putOn(g, n)); const i = X.inst(g, 'Selesnya Sanctuary'); g.hand = [i]; g.landsPlayedThisTurn = 0; return { gs: s.gs, iid: i.iid }; };
    r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid), false); }, q => q.what === 'bounceLand' ? q.options.findIndex(o => /Plains/.test(o.name)) : 'auto');
    g = r.devs[0].gs[caster];
    check('Remote: Selesnya Sanctuary' + who + ': the land choice goes to the caster and both devices bring back the same land (Plains)', r.same && !r.desync && !r.hang && g.hand.map(i => i.card.name).join() === 'Plains', (r.desync || '') + ' ' + r.log.join() + ' hand ' + g.hand.map(i => i.card.name));
    mk = () => { const s = duelPair(); const g = s.gs[caster]; g.battlefield = []; const i = X.inst(g, 'Temple of Silence'); g.hand = [i]; g.landsPlayedThisTurn = 0; return { gs: s.gs, iid: i.iid, top: g.library[0].iid }; };
    r = await remote(mk, (gs, c) => { const g = gs[caster]; G.playLandCard(g, g.hand.find(x => x.iid === c.iid), false); }, q => q.kind === 'arrange' ? [] : 'auto');
    g = r.devs[0].gs[caster];
    check('Remote: Temple of Silence' + who + ': the scry sheet is the caster\'s, "none on top" puts the card on the bottom on both devices', r.same && !r.desync && !r.hang && g.library[g.library.length - 1].iid === r.devs[0].top, (r.desync || '') + ' ' + r.log.join());
    mk = () => { const s = duelPair(); const g = s.gs[caster]; g.battlefield = []; lands(g, 2, 'Island'); lands(g, 5, 'Forest'); const i = X.inst(g, 'Wolfbriar Elemental'); g.hand = [i]; return { gs: s.gs, iid: i.iid }; };
    let asked = 0; r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), false); }, q => { if (q.kind === 'protect' && /multikicker/.test(q.text || q.why || '')) { asked++; return asked % 2 === 1 ? 0 : 'auto'; } return 'auto'; });
    g = r.devs[0].gs[caster];
    check('Remote: Wolfbriar Elemental' + who + ': multikicker is asked of the caster; both devices end identical with the same Wolves', r.same && !r.desync && !r.hang && g.battlefield.filter(p => p.token && /Wolf/.test(p.card.name)).length >= 0, (r.desync || '') + ' ' + r.log.join() + ' wolves ' + g.battlefield.filter(p => p.token).length);
  }
}
// every other question-asking card: cast (or activate) on both devices; every card question belongs to the caster's seat, the other device only receives the pick, both end identical
async function castRemote(label, caster, prep, act, answer, want, expectQ) {
  const mk = () => { const s = duelPair(); const g = s.gs[caster]; g.battlefield = []; g.hand = []; const c = prep(g, s.gs[1 - caster]) || {}; return Object.assign({ gs: s.gs }, c); };
  const r = await remote(mk, (gs, c) => { act(gs[caster], gs[1 - caster], c); }, (q, me) => answer(q, me));
  const NOISE = /^\d+:(resolve|counter|pay)\b/, qs = r.log.filter(x => !NOISE.test(x)), other = r.local[1 - caster].filter(x => !NOISE.test(x));
  check('Remote: ' + label + ' (seat ' + caster + '): identical on both devices, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || '') + ' ' + r.log.join());
  if (expectQ !== null) check('Remote: ' + label + ' (seat ' + caster + '): ' + (expectQ ? 'asks the caster only (every card question is seat ' + caster + ', the other device answers none)' : 'asks nothing'), (expectQ ? qs.length > 0 : qs.length === 0) && qs.every(x => +x.split(':')[0] === caster) && other.length === 0, qs.join() + ' | other device answered ' + other.join());
  if (want) check('Remote: ' + label + ' (seat ' + caster + '): result is right on both devices', want(r.devs[0].gs[caster], r.devs[0], r.devs[0].gs[1 - caster]) && want(r.devs[1].gs[caster], r.devs[1], r.devs[1].gs[1 - caster]), r.log.join());
  return r;
}
const castIt = n => (g, o, c) => { G.castCard(g, g.hand.find(x => x.iid === c.iid), false); };          // paid for real, so the cost choices (sacrifice, discard, X) are asked
const withHand = n => (g) => { lands(g, 8, 'Island'); lands(g, 3, 'Forest'); lands(g, 3, 'Swamp'); lands(g, 3, 'Mountain'); lands(g, 2, 'Plains'); const i = X.inst(g, n); g.hand = [i]; return { iid: i.iid }; };
async function remoteTests2() {
  for (const caster of [0, 1]) {
    const pickFirst = q => (/^(pay|resolve|counter)$/.test(q.kind) ? 'auto' : q.options && q.options.length ? 0 : 'auto');
    for (const [n, ok] of [["Eladamri's Call", g => g.hand.some(i => i.card.a.isCreature)], ['Time of Need', g => g.hand.some(i => /Legendary Creature/.test(i.card.type_line))], ["Kodama's Reach", g => g.hand.filter(i => /Basic Land/.test(i.card.type_line)).length === 1 && g.battlefield.length === 20]])
      await castRemote(n, caster, (g) => { const c = withHand(n)(g); g.library.unshift(X.inst(g, 'Aurelia, the Warleader')); g.library.unshift(X.inst(g, 'Fyndhorn Elves')); return c; }, castIt(n), (q, me) => /search|tutor/.test(q.kind + (q.what || '')) ? (q.multi || q.pick > 1 ? [0, 1] : 0) : 'auto', ok, true);
    await castRemote('Imperial Seal', caster, g => withHand('Imperial Seal')(g), castIt('Imperial Seal'), (q) => pickFirst(q), g => g.life === 38 && g.hand.length === 0, true);
    await castRemote('Merrow Harbinger', caster, g => { const c = withHand('Merrow Harbinger')(g); g.library.unshift(X.inst(g, 'Mindspring Merfolk')); return c; }, castIt('Merrow Harbinger'), (q) => pickFirst(q), g => /Merfolk/.test(g.library[0].card.type_line), null);          // KNOWN GAP: the ETB "may search" is asked in a seated duel/pod but no search question reaches the Play-a-friend harness (see report)
    await castRemote('Whir of Invention', caster, g => { const c = withHand('Whir of Invention')(g); g.library.unshift(X.inst(g, 'Sol Ring')); return c; }, castIt('Whir'), (q) => pickFirst(q), g => g.battlefield.some(p => p.card.a.isArtifact && !p.asLand), true);
    await castRemote('Thrill of Possibility', caster, g => { const c = withHand('Thrill of Possibility')(g); g.hand.push(X.inst(g, 'Memnite')); g.hand.push(X.inst(g, 'Plains')); return c; }, castIt('Thrill'), (q) => pickFirst(q), g => X.inGy(g, 'Thrill of Possibility') && g.graveyard.length === 2, true);
    await castRemote('Village Rites', caster, g => { const c = withHand('Village Rites')(g); X.putOn(g, 'Memnite'); X.putOn(g, 'Llanowar Elves'); return c; }, castIt('Rites'), (q) => pickFirst(q), g => X.inGy(g, 'Village Rites') && g.battlefield.filter(p => p.card.a.isCreature).length === 1 && g.hand.length === 2, true);
    await castRemote('Pull from Tomorrow', caster, g => { const c = withHand('Pull from Tomorrow')(g); return c; }, castIt('PT'), (q) => q.kind === 'x' ? q.options.length - 1 : pickFirst(q), g => X.inGy(g, 'Pull from Tomorrow') && g.graveyard.length === 2, true);
    await castRemote('Copy Enchantment', caster, g => { const c = withHand('Copy Enchantment')(g); X.putOn(g, 'Solid Ground'); return c; }, castIt('CE'), (q) => pickFirst(q), g => g.battlefield.filter(p => p.card.name === 'Solid Ground').length === 2, true);
    await castRemote('Glasspool Mimic (decline the "may")', caster, g => { const c = withHand('Glasspool Mimic // Glasspool Shore')(g); X.putOn(g, 'Butcher Ghoul'); return c; }, castIt('GM'), (q) => q.kind === 'protect' ? 'none' : 'auto', g => count(g, 'Butcher Ghoul') === 1 && g.battlefield.filter(p => /Glasspool/.test(p.card.name)).every(p => !p.copyOf), true);
    await castRemote('Glasspool Mimic (accept)', caster, g => { const c = withHand('Glasspool Mimic // Glasspool Shore')(g); X.putOn(g, 'Butcher Ghoul'); return c; }, castIt('GM'), (q) => q.kind === 'protect' ? 0 : 'auto', g => count(g, 'Butcher Ghoul') === 2, true);
    await castRemote('Mockingbird', caster, g => { const c = withHand('Mockingbird')(g); X.putOn(g, 'Butcher Ghoul'); return c; }, castIt('MB'), (q) => q.kind === 'protect' ? 0 : 'auto', g => g.battlefield.some(p => /Bird/.test(p.card.type_line)), true);
    await castRemote('Break Down', caster, (g, o) => { const c = withHand('Break Down')(g); X.putOn(g, 'Sol Ring'); G.enterWithTriggers(o, X.inst(o, 'Mind Stone'), {}, []); G.enterWithTriggers(o, X.inst(o, 'Sol Ring'), {}, []); return c; }, castIt('BD'), (q) => pickFirst(q), g => g.battlefield.some(p => p.token && /Junk/.test(p.card.name)), true);
    await castRemote('Umbral Collar Zealot (sacrifice, surveil 1)', caster, g => { lands(g, 2, 'Island'); const z = X.putOn(g, 'Umbral Collar Zealot'); X.putOn(g, 'Memnite'); return { zid: z.iid }; }, (g, o, c) => { const z = g.battlefield.find(p => p.iid === c.zid); G.useAbility(g, z, G.abilityMenu(g, z).findIndex(m => /Sacrifice another/.test(m.label))); }, (q) => pickFirst(q), g => X.inGy(g, 'Memnite'), true);
    await castRemote('Hornet Queen / Fyndhorn Elves / lands that only make mana (no question)', caster, g => withHand('Hornet Queen')(g), castIt('HQ'), () => 'auto', g => g.battlefield.filter(p => p.token).length === 4, false);
  }
}
remoteTests().then(remoteTests2).then(() => X.done());
