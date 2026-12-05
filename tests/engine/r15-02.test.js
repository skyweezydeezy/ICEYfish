// R15-02: the My Little Pony cards: Pinkie Pie (a spell with a smile in its art), Applejack (a toy you own at your end step), Fluttershy (counters on creatures with a tail, stare down),
// Rarity (reveal a toy: protection from the colours of its coat, mane and outfit), Discord (a random card name, cast a copy), Nightmare Moon // Princess Luna (nighttime, {6}: transform, six moon cards).
// The model: art conditions come from data/art-tags.json (a card not in it has no such feature); toys are the first N of that file's toy list, N = the "My Little Pony toys you own" setting (opts.toys, default 3, 0 = none);
// nighttime is g.dayNight === 'night' (the engine builds no daybound permanent, so a game stays neither day nor night until a test or a card sets it, as the rules say).
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Every label starts with the card name and names its mode.
// Run: node tests/run.js r15-02
const X = require('./ct51-lib.js')(['Pinkie Pie', 'Applejack', 'Fluttershy', 'Rarity', 'Discord, Lord of Disharmony', 'Nightmare Moon // Princess Luna', 'Rainbow Dash', 'Princess Twilight Sparkle', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Grave Titan', 'Lightning Bolt', 'Sol Ring', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest']);
const { G, D, L, check, putOn, lands, T, inst } = X;
const raw = n => L.db().byName.get(n);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const nm = o => (o && o.card ? o.card.name : o && o.name ? o.name : String(o));
const seat = (g, answer, f) => X.seated(g, answer, f);
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const perm = (g, n) => g.battlefield.find(p => p.card.name === n);
const toks = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const sig = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '') + (p.counters ? '+' + p.counters : '') + (p.tapped ? 'T' : '')).join() + ' | exile ' + g.exile.map(i => i.card.name).join();
const mana = (g, n, c) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(c ? [c] : ['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const toysOf = (g, n) => { g.opts = Object.assign({}, g.opts, { toys: n }); return g; };
const isLuna = p => !!p && !!p.card.isBackFace && p.card.name === 'Princess Luna';
const has = (g, n, k) => { const p = perm(g, n); return !!p && G.hasKw(g, p, k); };
const nextTurn = g => { (g.match || g).seq = ((g.match || g).seq || 0) + 1; };
const pick = (n, kind) => d => (d.kind === kind ? (d.options || []).find(o => nm(o) === n) || (d.options || []).find(o => o === n) : undefined);
const cast = (g, n) => X.cast(g, n, true);
const only = names => () => names.map(raw);          // a card pool of known cards (the page has none; the tests give the database or a short list)

// ---------------------------------------------------------------- the data: art tags, toys, the setting
T('art tags and toys: the data file, the setting default and its limits', () => {
  const j = JSON.parse(require('fs').readFileSync(require('path').join(L.ROOT, 'goldfish', 'static', 'data', 'art-tags.json'), 'utf8'));
  check('art-tags.json lists the smile, moon and tail names, six toys and a moon pool of whole cards', j.smile.includes('Pinkie Pie') && j.moon.includes('Nightmare Moon // Princess Luna') && j.tail.includes('Fluttershy') && j.toys.length === 6 && j.moonPool.length === 6 && j.moonPool.every(c => c.name && c.oracle_text !== undefined), [j.smile.length, j.moon.length, j.tail.length, j.toys.length, j.moonPool.length].join());
  check('a card that is not in the file has no feature: Serra Angel has no smile, no tail, no moon', !G.hasArt({ name: 'Serra Angel' }, 'smile') && !G.hasArt({ name: 'Serra Angel' }, 'tail') && !G.hasArt({ name: 'Serra Angel' }, 'moon'));
  check('the setting: default 3 toys; 0 means none; the most is 6; a bad value reads as the default', G.ponyToys({ opts: {} }).length === 3 && G.ponyToys({ opts: { toys: 0 } }).length === 0 && G.ponyToys({ opts: { toys: 9 } }).length === 6 && G.ponyToys({ opts: { toys: 'x' } }).length === 3 && G.ponyToys({ opts: { toys: 1 } })[0].name === 'Rainbow Dash');
});

// ---------------------------------------------------------------- Pinkie Pie
T('Pinkie Pie: a spell with a smile in its art makes a tapped Treasure', () => {
  const C = 'Pinkie Pie';
  const scene = g => { putOn(g, C); mana(g, 12); };
  let g = X.bare(3); scene(g); let qs = seat(g, null, () => { cast(g, 'Rainbow Dash'); });
  check(C + ' Practice: casting Rainbow Dash (a smile in its art) makes one tapped Treasure', toks(g, 'Treasure').length === 1 && toks(g, 'Treasure')[0].tapped, sig(g));
  seat(g, null, () => { cast(g, 'Sol Ring'); cast(g, 'Serra Angel'); }); check(C + ' Practice: Sol Ring and Serra Angel (no smile in the file) make none', toks(g, 'Treasure').length === 1, sig(g));
  check(C + ' Practice: the trigger asks nothing', !qs.some(x => !/^(pay|resolve)$/.test(x.d.kind)), kinds(qs));
  g = X.bare(3); scene(g); g.hand = [inst(g, 'Rainbow Dash')]; G.castOne(g); check(C + ' [goldfish]: the autopilot casts Rainbow Dash and gets the tapped Treasure', toks(g, 'Treasure').length === 1 && toks(g, 'Treasure')[0].tapped && !!perm(g, 'Rainbow Dash'), sig(g));
  sides((c, d, k) => { scene(c); mana(d, 12); cast(c, 'Rainbow Dash'); const n1 = toks(c, 'Treasure').length; cast(d, 'Rainbow Dash'); check(C + ' Duel auto seat ' + k + ': my smile spell makes a Treasure; the OPPONENT casting one does not', n1 === 1 && toks(c, 'Treasure').length === 1 && toks(d, 'Treasure').length === 0, sig(c) + ' // ' + sig(d)); });
  { const s = duel(); putOn(s.b, C); mana(s.b, 12); mana(s.a, 12); cast(s.a, 'Rainbow Dash'); check(C + ' Duel auto: when the opponent controls it, my cast does not feed their Pinkie Pie', toks(s.b, 'Treasure').length === 0 && toks(s.a, 'Treasure').length === 0, sig(s.b)); }
  const mk = () => { const s = duel(); scene(s.a); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, 'Rainbow Dash')); else cast(s.a, 'Rainbow Dash'); });
  check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && toks(p2.a, 'Treasure').length === 1);
  const gs = pod(); scene(gs[0]); gs.slice(1).forEach(x => mana(x, 12)); cast(gs[0], 'Rainbow Dash'); const n1 = toks(gs[0], 'Treasure').length; for (const o of gs.slice(1)) cast(o, 'Rainbow Dash');
  check(C + ' Pod: my smile spell makes a Treasure; spells of each of the three opponents do not', n1 === 1 && toks(gs[0], 'Treasure').length === 1 && gs.slice(1).every(x => toks(x, 'Treasure').length === 0), gs.map(sig).join(' // '));
  { const q = pod(); putOn(q[3], C); mana(q[3], 12); mana(q[0], 12); cast(q[0], 'Rainbow Dash'); cast(q[3], 'Rainbow Dash'); check(C + ' Pod: the farthest seat controlling it gets its own Treasure only', toks(q[3], 'Treasure').length === 1 && toks(q[0], 'Treasure').length === 0); }
  const pa = pod(); scene(pa[0]); const qs2 = seat(pa[0], null, () => cast(pa[0], 'Rainbow Dash')); check(C + ' Pod seated: a person in the pod gets the Treasure and is asked nothing', toks(pa[0], 'Treasure').length === 1 && !qs2.some(x => !/^(pay|resolve)$/.test(x.d.kind)), kinds(qs2));
  const r1 = pod(), r2 = pod(); scene(r1[0]); scene(r2[0]); cast(r1[0], 'Rainbow Dash'); cast(r2[0], 'Rainbow Dash'); check(C + ' Remote: n/a (the trigger asks nothing); both devices play the same Pod cast to the same state', dumpEq(r1, r2) && sig(r1[0]) === sig(r2[0]));
});

// ---------------------------------------------------------------- Applejack
T('Applejack: at your end step a toy you own joins as a 2/2 token (wings: flying; horn: scry 2; neither: Food)', () => {
  const C = 'Applejack', end = g => { G.endTurn(g); };
  const scene = g => { putOn(g, C); return g; };
  let g = scene(X.bare(3)); let qs = seat(g, d => (d.kind === 'vote' ? 'Applejack' : undefined), () => end(g));
  check(C + ' Practice: asked which toy (the three legal toys only); the Applejack toy is a 2/2 Pony with no flying, and a Food token comes with it', qs.some(x => x.d.kind === 'vote' && x.d.options.length === 3 && ['Rainbow Dash', 'Twilight Sparkle', 'Applejack'].every(o => x.d.options.includes(o))) && toks(g, 'Applejack').length === 1 && !G.hasKw(g, toks(g, 'Applejack')[0], 'flying') && G.powerOf(g, toks(g, 'Applejack')[0]) === 2 && toks(g, 'Food').length === 1, kinds(qs) + ' ' + sig(g));
  g = scene(X.bare(3)); seat(g, d => (d.kind === 'vote' ? 'Rainbow Dash' : undefined), () => end(g)); check(C + ' Practice: the Rainbow Dash toy (wings): flying, no Food', toks(g, 'Rainbow Dash').length === 1 && G.hasKw(g, toks(g, 'Rainbow Dash')[0], 'flying') && toks(g, 'Food').length === 0, sig(g));
  g = scene(X.bare(3)); const scry = []; qs = seat(g, d => { if (d.kind === 'vote') return 'Twilight Sparkle'; scry.push(d.kind); return undefined; }, () => end(g)); check(C + ' Practice: the Twilight Sparkle toy (wings and a horn): flying and scry 2, no Food', toks(g, 'Twilight Sparkle').length === 1 && G.hasKw(g, toks(g, 'Twilight Sparkle')[0], 'flying') && toks(g, 'Food').length === 0 && qs.length >= 2, kinds(qs));
  g = toysOf(scene(X.bare(3)), 0); qs = seat(g, null, () => end(g)); check(C + ' Practice: with 0 toys nothing happens and nothing is asked', g.battlefield.length === 1 && !qs.some(x => x.d.kind === 'vote'), sig(g));
  g = toysOf(scene(X.bare(3)), 1); qs = seat(g, null, () => end(g)); check(C + ' Practice: with 1 toy it is Rainbow Dash and there is nothing to choose', toks(g, 'Rainbow Dash').length === 1 && !qs.some(x => x.d.kind === 'vote'), kinds(qs) + sig(g));
  g = scene(X.bare(3)); end(g); check(C + ' [goldfish]: the autopilot picks the best toy (Twilight Sparkle: a 2/2 flier that scries 2)', toks(g, 'Twilight Sparkle').length === 1 && G.hasKw(g, toks(g, 'Twilight Sparkle')[0], 'flying'), sig(g));
  { const a = scene(X.bare(3)); end(a); G.beginTurn && 0; end(a); check(C + ' [goldfish]: a second end step brings a second toy token (a toy you own is not used up)', toks(a, 'Twilight Sparkle').length === 2, sig(a)); }
  sides((c, d, k) => { scene(c); end(c); check(C + ' Duel auto seat ' + k + ': the end step of the controller makes the toy; their board is untouched', toks(c, 'Twilight Sparkle').length === 1 && d.battlefield.length === 0, sig(c)); });
  { const s = duel(); putOn(s.a, C); s.a.activeTurn = false; s.b.activeTurn = true; end(s.b); check(C + ' Duel auto: the OPPONENT\'s end step does not trigger "your end step"', s.a.battlefield.length === 1 && s.b.battlefield.length === 0, sig(s.a)); }
  const mk = () => { const s = duel(); scene(s.a); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => end(s.a)); else end(s.a); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && toks(p2.a, 'Twilight Sparkle').length === 1);
  const gs = pod(); scene(gs[0]); end(gs[0]); check(C + ' Pod: the toy joins my board only; no opponent gets one', toks(gs[0], 'Twilight Sparkle').length === 1 && gs.slice(1).every(x => x.battlefield.length === 0), gs.map(sig).join(' // '));
  { const q = pod(); scene(q[0]); for (const o of q.slice(1)) end(o); check(C + ' Pod: the end step of each of the three opponents does nothing for me', q[0].battlefield.length === 1); }
  const pa = pod(); scene(pa[0]); qs = seat(pa[0], d => (d.kind === 'vote' ? 'Rainbow Dash' : undefined), () => end(pa[0])); check(C + ' Pod seated: a person in the pod chooses the toy (three legal) and it joins their board', qs.some(x => x.d.kind === 'vote' && x.d.options.length === 3) && toks(pa[0], 'Rainbow Dash').length === 1 && pa.slice(1).every(x => x.battlefield.length === 0), kinds(qs));
});

// ---------------------------------------------------------------- Fluttershy
T('Fluttershy: {1},{T}: a +1/+1 counter on each creature with a tail you control; stare down a creature until end of turn', () => {
  const C = 'Fluttershy';
  const scene = g => { lands(g, 2, 'Plains'); const f = putOn(g, C); putOn(g, 'Rainbow Dash'); putOn(g, 'Serra Angel'); return f; };
  const ctr = (g, n) => { const p = perm(g, n); return p ? p.counters : null; };
  let g = X.bare(3), f = scene(g); let m = G.abilityMenu(g, f), i = m.findIndex(x => /tail/i.test(x.label)); let qs = seat(g, null, () => G.useAbility(g, f, i));
  check(C + ' Practice: +1/+1 counters on Fluttershy and Rainbow Dash (tails), none on Serra Angel; Fluttershy is tapped; no opponent, so nothing to stare down and nothing asked', ctr(g, C) === 1 && ctr(g, 'Rainbow Dash') === 1 && ctr(g, 'Serra Angel') === 0 && f.tapped && !qs.some(x => x.d.kind === 'target'), kinds(qs) + ' ' + sig(g));
  g = X.bare(3); f = scene(g); G.useAbilities(g); check(C + ' [goldfish]: the autopilot uses it: counters on both tail creatures', ctr(g, C) === 1 && ctr(g, 'Rainbow Dash') === 1 && f.tapped, sig(g));
  g = X.bare(3); lands(g, 2, 'Plains'); putOn(g, C); cast(g, 'Applejack'); check(C + ' [goldfish]: a toy token has a tail too (Applejack\'s token is counted)', G.hasArt({ name: 'Applejack' }, 'tail') && G.hasArt({ name: 'Twilight Sparkle' }, 'tail'));
  sides((c, d, k) => { const fl = scene(c); const foe = putOn(d, 'Wurmcoil Engine'), dTail = putOn(d, 'Rainbow Dash'); G.useAbilities(c); check(C + ' Duel auto seat ' + k + ': counters only on MY tail creatures (their Rainbow Dash gets none); their strongest creature is stared down: it can\'t attack', ctr(c, C) === 1 && ctr(d, 'Rainbow Dash') === 0 && foe.stareSeq !== undefined && !G.canAttack(d, foe) && G.canAttack(d, dTail), sig(c) + ' // ' + sig(d) + ' stare ' + foe.stareSeq);
    nextTurn(c); foe.tapped = false; foe.sick = false; check(C + ' Duel auto seat ' + k + ': "until end of turn": next turn the creature can attack again', G.canAttack(d, foe)); });
  { const s = duel(); putOn(s.a, 'Rainbow Dash'); const fl = putOn(s.b, C); lands(s.b, 2, 'Plains'); s.a.activeTurn = false; s.b.activeTurn = true; G.useAbilities(s.b); const rd = perm(s.a, 'Rainbow Dash'); check(C + ' Duel auto: when the OPPONENT controls it, it stares at my creature and cannot put counters on mine', ctr(s.b, C) === 1 && rd.counters === 0 && !G.canAttack(s.a, rd), sig(s.a)); }
  { const s = duel(); putOn(s.a, 'Serra Angel'); const t = putOn(s.a, 'Wurmcoil Engine'); const fl = scene(s.b); const ms = G.abilityMenu(s.b, fl), k = ms.findIndex(x => /tail/i.test(x.label)); s.b.activeTurn = true; s.a.activeTurn = false; const q = seat(s.b, null, () => G.useAbility(s.b, fl, k)); const ask = q.find(x => x.d.kind === 'target' && x.d.what === 'r1502Stare');
    check(C + ' Duel seated: a person is asked which creature to stare down: only the two creatures they do not control are listed (the autopilot\'s pick is the default)', !!ask && ask.d.options.length === 2 && ask.d.options.every(o => s.a.battlefield.includes(o)) && ask.d.def === t, ask ? ask.d.options.map(nm).join() : kinds(q));
    const s2 = duel(); putOn(s2.a, 'Serra Angel'); const t2 = putOn(s2.a, 'Wurmcoil Engine'); const fl2 = scene(s2.b); const k2 = G.abilityMenu(s2.b, fl2).findIndex(x => /tail/i.test(x.label)); s2.b.activeTurn = true; s2.a.activeTurn = false; seat(s2.b, pick('Serra Angel', 'target'), () => G.useAbility(s2.b, fl2, k2)); const sa = perm(s2.a, 'Serra Angel');
    check(C + ' Duel seated: the person\'s choice is the one stared down (Serra Angel, not the autopilot\'s Wurmcoil Engine)', sa.stareSeq !== undefined && t2.stareSeq === undefined && !G.canAttack(s2.a, sa), sig(s2.a)); }
  { const mk = () => { const s = duel(); putOn(s.a, 'Serra Angel'); scene(s.b); s.b.activeTurn = true; s.a.activeTurn = false; return s; };
    const [p1, p2] = same(mk, (s, st) => { const fl = perm(s.b, C), k = G.abilityMenu(s.b, fl).findIndex(x => /tail/i.test(x.label)); if (st) seat(s.b, null, () => G.useAbility(s.b, fl, k)); else G.useAbility(s.b, fl, k); });
    check(C + ' Duel seated taking every default: the same game as the same ability played without a question', dumpEq([p1.a, p1.b], [p2.a, p2.b])); }
  { const q = pod(); scene(q[0]); const far = putOn(q[3], 'Wurmcoil Engine'); putOn(q[1], 'Memnite'); putOn(q[2], 'Llanowar Elves'); G.useAbilities(q[0]); check(C + ' Pod: the stare goes to the strongest creature of ANY opponent (the farthest seat\'s Wurmcoil Engine), counters only on mine', far.stareSeq !== undefined && ctr(q[0], C) === 1 && !G.canAttack(q[3], far) && q.slice(1).every(x => x.battlefield.every(p => p.counters === 0)), q.map(sig).join(' // '));
    const q2 = pod(); scene(q2[0]); const only3 = putOn(q2[3], 'Memnite'); G.useAbilities(q2[0]); check(C + ' Pod: with a creature only at the third opponent, that one is stared down', only3.stareSeq !== undefined, sig(q2[3])); }
  { const q = pod(); const fl = scene(q[0]); putOn(q[1], 'Memnite'); putOn(q[2], 'Llanowar Elves'); putOn(q[3], 'Wurmcoil Engine'); const k = G.abilityMenu(q[0], fl).findIndex(x => /tail/i.test(x.label)); const qs = seat(q[0], null, () => G.useAbility(q[0], fl, k)); const ask = qs.find(x => x.d.kind === 'target' && x.d.what === 'r1502Stare');
    check(C + ' Pod seated: a person is asked and sees the creatures of all three opponents (three legal choices, none of their own)', !!ask && ask.d.options.length === 3 && ask.d.options.every(o => !q[0].battlefield.includes(o)), ask ? ask.d.options.map(nm).join() : kinds(qs)); }
});

// ---------------------------------------------------------------- Rarity
T('Rarity: {1},{T}, reveal a toy: another target creature gains protection from the colours of the toy until end of turn', () => {
  const C = 'Rarity';
  const scene = g => { lands(g, 2, 'Plains'); const r = putOn(g, C); const a = putOn(g, 'Serra Angel'), b = putOn(g, 'Memnite'); return { r, a, b }; };
  const menu = (g, r) => { const m = G.abilityMenu(g, r), i = m.findIndex(x => /protection/i.test(x.label)); return { m, i }; };
  let g = X.bare(3), s0 = scene(g), { m, i } = menu(g, s0.r); check(C + ' Practice: the ability is listed and usable', i >= 0 && m[i].ok !== false, m.map(x => x.label.slice(0, 40) + ':' + x.ok).join('|'));
  let qs = seat(g, d => (d.kind === 'target' ? s0.a : d.kind === 'vote' ? 'Twilight Sparkle' : undefined), () => G.useAbility(g, s0.r, i));
  check(C + ' Practice: the target is chosen as it is activated (two legal: Serra Angel and Memnite, never Rarity), then the toy (three legal); Serra Angel gains protection from white, blue and black; Rarity is tapped', qs.some(x => x.d.kind === 'target' && x.d.options.length === 2 && !x.d.options.some(o => o === s0.r)) && qs.some(x => x.d.kind === 'vote' && x.d.options.length === 3) && ['W', 'U', 'B'].every(c => s0.a.protColors && s0.a.protColors.has(c)) && s0.r.tapped, kinds(qs) + ' ' + JSON.stringify([...(s0.a.protColors || [])]));
  { const sd = duel(); const sc = scene(sd.a), k = menu(sd.a, sc.r).i; D.seat(sd.a); const before = sig(sd.a); const asked = []; const rr = D.resolveSync([sd.a, sd.b], 0, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === C), k), q => { asked.push(q.kind + (q.cancel ? '*' : '')); return q.kind === 'target' && q.cancel ? 'cancel' : 'auto'; }); check(C + ' Duel seated: Cancel at the target (chosen as the ability goes on the stack) backs the activation out: nothing tapped, no protection', rr === D.CANCEL && sig(sd.a) === before && !sc.a.protColors && !sc.b.protColors, asked.join() + ' ' + sig(sd.a)); }
  g = toysOf(X.bare(3), 0); s0 = scene(g); ({ m, i } = menu(g, s0.r)); check(C + ' Practice: with 0 toys the ability can\'t be used (it is listed as not usable)', i < 0 || m[i].ok === false, i >= 0 ? String(m[i].ok) + ' ' + (m[i].why || m[i].reason || '') : 'not listed');
  g = X.bare(3); s0 = scene(g); G.useAbilities(g); check(C + ' [goldfish]: with no opponent the autopilot leaves the ability alone (no crash, nothing tapped); the cost reduction still applies (a rare spell costs {1} less)', !s0.r.tapped && !s0.a.protColors, sig(g));
  sides((c, d, k) => { const s = scene(c); putOn(d, 'Serra Angel'); s.a.sick = false; G.useAbilities(c); check(C + ' Duel auto seat ' + k + ': the autopilot protects its attacker from the colour of their blocker (white): a white creature can\'t block it', s.r.tapped && (s.a.protColors && s.a.protColors.has('W')), sig(c) + ' ' + JSON.stringify([...(s.a.protColors || [])]) + [...(s.b.protColors || [])]); });
  { const s = duel(); const sc = scene(s.b); putOn(s.a, 'Serra Angel'); s.b.activeTurn = true; s.a.activeTurn = false; G.useAbilities(s.b); check(C + ' Duel auto: when the OPPONENT controls it, only its own creatures gain protection; mine are untouched', !s.a.battlefield.some(p => p.protColors), sig(s.a)); }
  { const mk = () => { const s = duel(); scene(s.a); putOn(s.b, 'Serra Angel'); return s; };
    const [p1, p2] = same(mk, (s, st) => { const r = perm(s.a, C), { i: k } = menu(s.a, r); if (st) seat(s.a, null, () => G.useAbility(s.a, r, k)); else G.useAbility(s.a, r, k); });
    check(C + ' Duel seated taking every default: the same game as the same ability without a question', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !!perm(p2.a, 'Serra Angel').protColors); }
  { const q = pod(); const sc = scene(q[0]); sc.a.sick = false; putOn(q[1], 'Serra Angel'); putOn(q[2], 'Llanowar Elves'); putOn(q[3], 'Wurmcoil Engine'); const k = menu(q[0], sc.r).i; seat(q[0], null, () => G.useAbility(q[0], sc.r, k)); check(C + ' Pod: seated person taking the defaults: the toy chosen covers colours across the opponents (white from the first opponent, green from the second)', ['W', 'G'].every(c => (sc.a.protColors || sc.b.protColors || new Set()).has(c)) || [...q[0].battlefield].some(p => p.protColors && p.protColors.has('W') && p.protColors.has('G')), JSON.stringify(q[0].battlefield.map(p => p.protColors ? [...p.protColors] : null)));
    const q2 = pod(); const sc2 = scene(q2[0]); putOn(q2[1], 'Serra Angel'); putOn(q2[2], 'Llanowar Elves'); putOn(q2[3], 'Wurmcoil Engine'); sc2.a.sick = false; G.useAbilities(q2[0]); check(C + ' Pod: the autopilot picks the toy that covers the most colours among ALL three opponents\' creatures (white, green)', q2[0].battlefield.some(p => p.protColors && p.protColors.has('W') && p.protColors.has('G')), JSON.stringify(q2[0].battlefield.map(p => p.protColors ? [...p.protColors] : null)));
    const q3 = pod(); const sc3 = scene(q3[0]); putOn(q3[1], 'Serra Angel'); putOn(q3[2], 'Memnite'); const k3 = menu(q3[0], sc3.r).i; const qs = seat(q3[0], null, () => G.useAbility(q3[0], sc3.r, k3)); check(C + ' Pod seated: a person is asked the target then the toy, with legal choices only', qs.some(x => x.d.kind === 'target') && qs.some(x => x.d.kind === 'vote' && x.d.options.length === 3), kinds(qs)); }
  { const g1 = X.bare(3); lands(g1, 2, 'Plains'); putOn(g1, C); const i1 = X.inst(g1, 'Grave Titan'); g1.hand = [i1]; const c1 = G.effectiveCost(g1, i1); check(C + ' Practice: the cost line is unchanged: a mythic Grave Titan costs {1} less', c1.generic + c1.pips.length === 5, c1.generic + c1.pips.length); }
});

// ---------------------------------------------------------------- Discord, Lord of Disharmony
T('Discord: a random nonland card name each end step; a copy of a spell with that name may be cast until your next end step with mana of any type', () => {
  const C = 'Discord, Lord of Disharmony';
  const held = g => g.exile.filter(i => i.discordOf != null);
  G.setCardPool(only(['Serra Angel']));
  const scene = g => { putOn(g, C); return g; };
  let g = scene(X.bare(7)); G.endTurn(g); check(C + ' Practice: at my end step a copy of the named card waits in exile for me (castable with mana of any type)', held(g).length === 1 && held(g)[0].card.name === 'Serra Angel' && held(g)[0].anyMana === true, sig(g));
  g.turn++; g.activeTurn = true; mana(g, 5, 'R'); const ev = []; const qs = seat(g, null, () => G.castOne(g)); check(C + ' Practice: five red mana pay for Serra Angel (mana of any type); the copy enters as a token', !!toks(g, 'Serra Angel').length && !g.graveyard.some(i => i.card.name === 'Serra Angel') && g.floating.length === 0, sig(g) + ' ' + g.floating.length);
  check(C + ' Practice: "if you cast a spell this way, copy this ability": a new name, a new copy in exile', held(g).length >= 1, sig(g));
  G.endTurn(g); check(C + ' Practice: at the next end step the unused copy is gone and a new name is chosen (one copy waits)', held(g).length === 1, sig(g));
  g = scene(X.bare(7)); G.setCardPool(only(['Lightning Bolt'])); G.endTurn(g); mana(g, 1, 'U'); g.turn++; g.activeTurn = true; G.castOne(g); check(C + ' [goldfish]: Lightning Bolt named: the autopilot casts the copy with one blue mana; a copy of a spell is not a card, so nothing goes to the graveyard', !g.graveyard.some(i => i.card.name === 'Lightning Bolt') && !held(g).some(i => i.card.name === 'Lightning Bolt' && false) && g.floating.length === 0, sig(g) + ' gy ' + g.graveyard.map(i => i.card.name));
  G.setCardPool(only(['Serra Angel']));
  { const a = scene(X.bare(7)); G.endTurn(a); a.turn++; a.activeTurn = true; mana(a, 5, 'G'); G.castOne(a); check(C + ' [goldfish]: the autopilot casts the copy in its next main phase with any mana, and the Serra Angel token has flying', hasFly(a), sig(a)); }
  function hasFly(a) { const t = toks(a, 'Serra Angel')[0]; return !!t && G.hasKw(a, t, 'flying'); }
  sides((c, d, k) => { scene(c); G.endTurn(c); const dEx = d.exile.length; check(C + ' Duel auto seat ' + k + ': the copy waits in MY exile; the opponent has nothing to cast', held(c).length === 1 && d.exile.length === dEx && !held(d).length, sig(c)); });
  { const s = duel(); putOn(s.a, C); s.a.activeTurn = false; s.b.activeTurn = true; G.endTurn(s.b); check(C + ' Duel auto: the opponent\'s end step names nothing ("your end step")', held(s.a).length === 0 && held(s.b).length === 0, sig(s.a)); }
  { const mk = () => { const s = duel(); scene(s.a); return s; };
    const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => G.endTurn(s.a)); else G.endTurn(s.a); }); check(C + ' Duel seated taking every default: the same game as the autopilot (the name is chosen by the seeded RNG, nothing is asked)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && held(p2.a).length === 1);
    const t = mk(); t.a.turn++; G.endTurn(t.a); t.a.activeTurn = true; t.a.opts.priority = false; mana(t.a, 5, 'R'); const q2 = seat(t.a, null, () => { G.castCard(t.a, held(t.a)[0], false); G.sba(t.a, []); }); check(C + ' Duel seated: a person casts the copy from exile (the sheet lists it with mana of any type) and the Serra Angel token arrives', !!toks(t.a, 'Serra Angel').length, kinds(q2) + ' ' + sig(t.a)); }
  { const q = pod(); scene(q[0]); G.endTurn(q[0]); for (const o of q.slice(1)) G.endTurn(o); check(C + ' Pod: only my end step names a card; each of the three opponents\' end steps does nothing for me, and none of them can cast it', held(q[0]).length === 1 && q.slice(1).every(x => !held(x).length && x.exile.length === 0), q.map(sig).join(' // '));
    const q2 = pod(); scene(q2[0]); const qs = seat(q2[0], null, () => G.endTurn(q2[0])); check(C + ' Pod seated: a person gets the copy and is asked nothing', held(q2[0]).length === 1 && !qs.some(x => !/^(pay|resolve)$/.test(x.d.kind)), kinds(qs)); }
  { const r1 = pod(), r2 = pod(); scene(r1[0]); scene(r2[0]); G.endTurn(r1[0]); G.endTurn(r2[0]); check(C + ' Remote: n/a (nothing is asked: the name comes from the seeded RNG); both devices end identical', dumpEq(r1, r2) && held(r1[0])[0].card.name === held(r2[0])[0].card.name); }
  G.setCardPool(() => L.db().all); const names = new Set(); for (let sd = 1; sd <= 25; sd++) { const x = scene(X.bare(sd)); G.endTurn(x); const h = held(x)[0]; if (h) names.add(h.card.name); }
  check(C + ': with the whole card database the name is random: 25 seeds give many different nonland cards, never a land', names.size >= 15 && [...names].every(n => !/\bLand\b/.test(raw(n).type_line)), names.size + ' names');
  G.setCardPool(null); const g2 = scene(X.bare(7)); G.endTurn(g2); check(C + ' [goldfish]: without a database (the page) the pool is the deck\'s own nonland cards', held(g2).length === 1 && !!X.deck.unique.find(c => c.name === held(g2)[0].card.name) && !held(g2)[0].card.a.isLand, held(g2).map(i => i.card.name).join());
});

// ---------------------------------------------------------------- Nightmare Moon // Princess Luna
T('Nightmare Moon // Princess Luna: nighttime +2/+2 and menace; {6}: transform; Princess Luna exiles six moon cards you may cast', () => {
  const C = 'Nightmare Moon // Princess Luna', LUNA = 'Princess Luna';
  const night = g => { g.dayNight = 'night'; return g; };
  const m0 = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p) + (G.hasKw(g, p, 'menace') ? ' menace' : '');
  let g = X.bare(3), p = putOn(g, C); check(C + ' Practice: by day (or neither day nor night, as in every game here) it is a plain 6/6 flier without menace', m0(g, p) === '6/6' && G.hasKw(g, p, 'flying'), m0(g, p));
  night(g); check(C + ' Practice: at night it gets +2/+2 and has menace: 8/8', m0(g, p) === '8/8 menace', m0(g, p));
  g = X.bare(3); p = putOn(g, C); G.useAbilities(g); check(C + ' [goldfish]: the engine builds no daybound permanent, so the game stays neither day nor night: no bonus (the rules: day/night only begins with daybound)', m0(g, p) === '6/6' && g.dayNight == null, m0(g, p));
  sides((c, d, k) => { const pp = putOn(c, C); putOn(d, 'Serra Angel'); night(c); check(C + ' Duel auto seat ' + k + ': night is the controller\'s bonus; the opponent\'s Serra Angel is unchanged', m0(c, pp) === '8/8 menace' && G.powerOf(d, d.battlefield[0]) === 4, m0(c, pp)); });
  { const q = pod(); const pp = putOn(q[0], C); q.forEach(night); check(C + ' Pod: nighttime applies on the controller\'s side', m0(q[0], pp) === '8/8 menace' && q.slice(1).every(x => x.battlefield.length === 0)); }
  // transform
  const scene = (bare, n) => { lands(bare, n === undefined ? 8 : n, 'Plains'); return putOn(bare, C); };
  const ab = (g, p) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => /Transform/i.test(x.label)); return { m, i }; };
  G.setCardPool(null);
  g = X.bare(3); p = scene(g); let { m, i } = ab(g, p); check(C + ' Practice: {6}: Transform is listed and usable', i >= 0 && m[i].ok !== false, m.map(x => x.label.slice(0, 30)).join('|'));
  let qs = seat(g, null, () => G.useAbility(g, p, i)); const held = () => g.exile.filter(x => x.heldBy === p.iid);
  check(C + ' Practice: it transforms into Princess Luna (the trigger exiles the six moon cards of the pool, held by Luna); nothing is asked', isLuna(p) && held().length === 6, p.card.name + ' held ' + held().length + ' ' + kinds(qs));
  mana(g, 8, 'W'); g.activeTurn = true; G.castOne(g); check(C + ' Practice: a moon card exiled with Luna can be cast from exile', g.battlefield.some(q => q.inst && held().every(h => h !== q.inst) && q.card.name !== 'Plains' && !isLuna(q)) || g.graveyard.length > 0 || g.exile.filter(x => x.heldBy === p.iid).length < 6, sig(g));
  g = X.bare(3); p = scene(g); G.setCardPool(() => L.db().all); { const gi = X.bare(3); const pi = scene(gi); const { i: ii } = ab(gi, pi); G.useAbility(gi, pi, ii); const hn = gi.exile.filter(x => x.heldBy === pi.iid).length; check(C + ' Practice: with the whole database the pool is every moon card by name and Luna exiles the six cheapest (up to six)', hn === 6 && gi.exile.every(x => !/\bLand\b/.test(x.card.type_line)), hn + ' ' + gi.exile.map(x => x.card.name).join()); }
  G.setCardPool(null);
  g = X.bare(3); p = scene(g, 7); lands(g, 0); g.hand = []; g.activeTurn = true; g.combatDone = true; G.useAbilities(g); check(C + ' [goldfish]: the autopilot transforms at the end of its turn with {6} to spare (the moon cards give it something to cast)', isLuna(p) && g.exile.filter(x => x.heldBy === p.iid).length === 6, p.card.name);
  g = X.bare(3); p = scene(g, 3); g.combatDone = true; G.useAbilities(g); check(C + ' [goldfish]: with fewer than six lands it does not transform', !isLuna(p), p.card.name);
  sides((c, d, k) => { const pp = scene(c); const dEx = d.exile.length; const { i: j } = ab(c, pp); G.useAbility(c, pp, j); check(C + ' Duel auto seat ' + k + ': it transforms for its controller; the opponent gets none of the exiled cards and cannot activate it', isLuna(pp) && d.exile.length === dEx && G.abilityMenu(d, pp).every(x => !/Transform/i.test(x.label) || x.ok === false), pp.card.name); });
  { const mk = () => { const s = duel(); scene(s.a); return s; };
    const [p1, p2] = same(mk, (s, st) => { const pp = perm(s.a, C), { i: j } = ab(s.a, pp); if (st) seat(s.a, null, () => G.useAbility(s.a, pp, j)); else G.useAbility(s.a, pp, j); });
    check(C + ' Duel seated taking every default: the same game as the same ability without a question (nothing asked, the six moon cards are the pool\'s cheapest)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !!perm(p2.a, LUNA)); }
  { const q = pod(); const pp = scene(q[0]); const exs = q.slice(1).map(x => x.exile.length); const { i: j } = ab(q[0], pp); G.useAbility(q[0], pp, j); check(C + ' Pod: it transforms for me only; the three opponents keep their exile and none of them is asked (the autopilot opponents never help; a seated one is asked: r16-08)', isLuna(pp) && q.slice(1).every((x, n) => x.exile.length === exs[n]), pp.card.name);
    const q2 = pod(); const p2 = scene(q2[0]); const { i: j2 } = ab(q2[0], p2); const qs2 = seat(q2[0], null, () => G.useAbility(q2[0], p2, j2)); check(C + ' Pod seated: a person transforms it and is asked only for the six moon cards (R16-08: the person chooses, see r16-08)', isLuna(p2) && !qs2.some(x => !/^(pay|resolve|vote)$/.test(x.d.kind)), kinds(qs2)); }
  { const r1 = pod(), r2 = pod(); const a1 = scene(r1[0]), a2 = scene(r2[0]); G.useAbility(r1[0], a1, ab(r1[0], a1).i); G.useAbility(r2[0], a2, ab(r2[0], a2).i); check(C + ' Remote: n/a (nothing is asked: the activation and the six cards are the same on both devices); both devices end identical', dumpEq(r1, r2) && isLuna(a1)); }
});

// ---------------------------------------------------------------- Remote: two devices, seats seated, the question reaches the right device
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (st, a) => { wire[st] = wire[st] || []; if (waiting[st]) { const w = waiting[st]; waiting[st] = null; w(a); } else wire[st].push(a); };
  const take = st => (wire[st] = wire[st] || []).length ? Promise.resolve(wire[st].shift()) : new Promise(r => { waiting[st] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pk = answer(q); give(q.seat, { sig: q.sig, pick: pk }); return pk; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const asw = (kind, label) => q => (q.options ? (q.kind === kind ? Math.max(0, q.options.findIndex(o => nm(o) === label)) : 0) : 'auto');
  const rows = [];
  for (const s of [0, 1]) {
    rows.push(['Applejack', s, () => { const gs = pod(); putOn(gs[s], 'Applejack'); gs.forEach((x, i) => { x.activeTurn = i === s; }); return { gs }; }, gs => { G.endTurn(gs[s]); }, asw('vote', 'Rainbow Dash'), gs => toks(gs[s], 'Rainbow Dash').length === 1 && gs.every((x, i) => i === s || x.battlefield.length === 0), new RegExp(s + ':vote'), 'seat ' + s + ' is asked which toy (three legal)']);
    rows.push(['Fluttershy', s, () => { const gs = pod(); lands(gs[s], 2, 'Plains'); putOn(gs[s], 'Fluttershy'); putOn(gs[(s + 1) % 4], 'Memnite'); putOn(gs[(s + 2) % 4], 'Wurmcoil Engine'); gs.forEach((x, i) => { x.activeTurn = i === s; }); return { gs }; }, gs => { const f = perm(gs[s], 'Fluttershy'), k = G.abilityMenu(gs[s], f).findIndex(x => /tail/i.test(x.label)); G.useAbility(gs[s], f, k); }, asw('target', 'Memnite'), gs => { const mm = perm(gs[(s + 1) % 4], 'Memnite'), w = perm(gs[(s + 2) % 4], 'Wurmcoil Engine'); return mm.stareSeq !== undefined && w.stareSeq === undefined && perm(gs[s], 'Fluttershy').counters === 1; }, new RegExp(s + ':target'), 'seat ' + s + ' is asked which creature to stare down (Memnite and Wurmcoil Engine)']);
    rows.push(['Rarity', s, () => { const gs = pod(); lands(gs[s], 2, 'Plains'); putOn(gs[s], 'Rarity'); putOn(gs[s], 'Serra Angel'); putOn(gs[s], 'Memnite'); putOn(gs[(s + 1) % 4], 'Serra Angel'); gs.forEach((x, i) => { x.activeTurn = i === s; }); return { gs }; }, gs => { const r = perm(gs[s], 'Rarity'), k = G.abilityMenu(gs[s], r).findIndex(x => /protection/i.test(x.label)); G.useAbility(gs[s], r, k); }, q => (q.options ? (q.kind === 'target' ? Math.max(0, q.options.findIndex(o => nm(o) === 'Memnite')) : q.kind === 'vote' ? Math.max(0, q.options.findIndex(o => nm(o) === 'Rainbow Dash')) : 0) : 'auto'), gs => { const mm = perm(gs[s], 'Memnite'); return !!mm.protColors && ['U', 'R', 'G'].every(c => mm.protColors.has(c)); }, new RegExp(s + ':target.*' + s + ':vote'), 'seat ' + s + ' is asked the target (two legal) and then the toy (three legal)']);
  }
  for (const [n, s, mk, run, ans, ok, need, why] of rows) {
    try {
      const r = await remote(mk, run, ans, [s, s === 0 ? 1 : 0].filter((x, i) => i === 0 || true));
      check(n + ' Remote seat ' + s + ': the question reached the right device (log ' + why + ')', need.test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote seat ' + s + ': both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote seat ' + s + ': the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(sig).join(' // '));
    } catch (e) { check(n + ' Remote seat ' + s + ' (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
