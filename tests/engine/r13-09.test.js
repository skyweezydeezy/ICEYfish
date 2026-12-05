// R13-09: until-end-of-turn pump, keywords, -N/-N and prevention. Armor of Shadows, Artful Dodge (+ flashback), Arms of Hadar (the chosen player only), Eyeblight Massacre (non-Elf, every seat),
// Everybody Lives! (all creatures and players), Flare of Fortitude (your permanents, your life total; sacrifice alternative cost), Dizzy Spell (-3/-0, any creature; + transmute).
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Every label starts with the card name and names its mode. Until-end-of-turn effects are checked to END at cleanup (G.endTurn).
// Run: node tests/run.js r13-09
const X = require('./ct51-lib.js')(['Armor of Shadows', 'Artful Dodge', 'Arms of Hadar', 'Eyeblight Massacre', 'Everybody Lives!', 'Flare of Fortitude', 'Dizzy Spell', 'Revitalize', 'Mother of Runes', 'Lightning Bolt', 'Island', 'Swamp', 'Plains', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Mind Stone', 'Wrap in Vigor', "Dawn's Truce", 'Forest']);
const { G, D, check, putOn, lands, T, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(a) === D.dump(b);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d, k]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const nm = o => (o && o.card ? o.card.name : o && o.name ? o.name : String(o));
const perm = (g, n) => g.battlefield.find(p => p.card.name === n);
const pt = (g, n) => { const p = perm(g, n); return p ? G.powerOf(g, p) + '/' + G.toughnessOf(g, p) : 'dead'; };
const has = (g, n, k) => { const p = perm(g, n); return !!p && G.hasKw(g, p, k); };
const sig = g => g.battlefield.map(p => p.card.name + ' ' + (/Creature/.test(p.card.type_line || '') ? G.powerOf(g, p) + '/' + G.toughnessOf(g, p) : '-') + (G.hasKw(g, p, 'indestructible') ? 'I' : '') + (G.hasKw(g, p, 'hexproof') ? 'H' : '') + (G.hasKw(g, p, 'unblockable') ? 'U' : '')).join();
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const asks = qs => qs.some(x => !/^(pay|resolve)$/.test(x.d.kind));          // a choice sheet (target, player, search...) as opposed to the pay / pass-priority prompts
const seat = (g, answer, f) => X.seated(g, answer, f);
const seq = g => (g.match || g).seq || 0;
const nextTurn = g => { (g.match || g).seq = seq(g) + 1; };          // a new turn: "this turn" effects (turn-sequence based) are over
const pickName = (n, kind) => d => (d.kind === kind ? (d.options || []).find(o => nm(o) === n) : undefined);
const fill = (g, ns) => { for (const n of ns) putOn(g, n); };
const FL = 'Flare of Fortitude';

// ---------------------------------------------------------------- Armor of Shadows
T('Armor of Shadows: until end of turn, target creature gets +1/+0 and gains indestructible', () => {
  const C = 'Armor of Shadows', mine = g => { lands(g, 1, 'Swamp'); fill(g, ['Serra Angel', 'Memnite']); }, fine = g => pt(g, 'Serra Angel') === '5/4' && has(g, 'Serra Angel', 'indestructible') && pt(g, 'Memnite') === '1/1' && !has(g, 'Memnite', 'indestructible');
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): the Angel gets +1/+0 and indestructible, the Memnite does not', fine(g), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot aims at the Angel: 5/4 indestructible', fine(g), sig(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: at end of turn the +1/+0 and indestructible are gone', pt(g, 'Serra Angel') === '4/4' && !has(g, 'Serra Angel', 'indestructible'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); check(C + ' Duel auto seat ' + k + ': my Angel 5/4 indestructible, their Wurmcoil untouched', fine(c) && pt(d, 'Wurmcoil Engine') === '6/6' && !has(d, 'Wurmcoil Engine', 'indestructible'), sig(c) + ' | ' + sig(d)); G.endTurn(c); check(C + ' Duel auto seat ' + k + ' cleanup: both gone at end of turn', pt(c, 'Serra Angel') === '4/4' && !has(c, 'Serra Angel', 'indestructible')); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && fine(p2.a));
  let t = mk(); let qs = seat(t.a, pickName('Memnite', 'target'), () => cast(t.a, C)); const sh = qs.find(x => x.d.kind === 'target'); check(C + ' Duel seated: a target sheet lists only creatures; choosing the Memnite pumps it (2/1 indestructible), the Angel stays 4/4', sh && sh.d.options.every(o => /Creature/.test(o.card.type_line || '')) && pt(t.a, 'Memnite') === '2/1' && has(t.a, 'Memnite', 'indestructible') && pt(t.a, 'Serra Angel') === '4/4', kinds(qs) + ' ' + sig(t.a));
  t = mk(); const cn = seat(t.a, d => (d.kind === 'target' ? null : undefined), () => cast(t.a, C)); check(C + ' Duel seated: Cancel on the target sheet (the target is chosen as it resolves) leaves the spell without a target: nothing is pumped, no crash', pt(t.a, 'Serra Angel') === '4/4' && !has(t.a, 'Serra Angel', 'indestructible') && pt(t.a, 'Memnite') === '1/1', kinds(cn) + ' ' + sig(t.a));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: my Angel 5/4 indestructible; the Wurmcoil at all three opponent seats is untouched', fine(gs[0]) && gs.slice(1).every(x => pt(x, 'Wurmcoil Engine') === '6/6' && !has(x, 'Wurmcoil Engine', 'indestructible')), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); qs = seat(gs[0], pickName('Memnite', 'target'), () => cast(gs[0], C)); check(C + ' Pod seated: the person picks the Memnite (2/1 indestructible); the other seats are untouched', pt(gs[0], 'Memnite') === '2/1' && gs.slice(1).every(x => pt(x, 'Wurmcoil Engine') === '6/6'), kinds(qs));
});

// ---------------------------------------------------------------- Artful Dodge
T("Artful Dodge: target creature can't be blocked this turn (+ flashback {U})", () => {
  const C = 'Artful Dodge', mine = g => { lands(g, 1, 'Island'); fill(g, ['Serra Angel', 'Memnite']); }, fine = g => has(g, 'Serra Angel', 'unblockable') && !has(g, 'Memnite', 'unblockable');
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): the Angel is unblockable, the Memnite is not', fine(g), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot makes the Angel unblockable', fine(g), sig(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: unblockable ends with the turn', !has(g, 'Serra Angel', 'unblockable'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); check(C + ' Duel auto seat ' + k + ': my Angel is unblockable, their Wurmcoil is not', fine(c) && !has(d, 'Wurmcoil Engine', 'unblockable'), sig(c)); G.endTurn(c); check(C + ' Duel auto seat ' + k + ' cleanup: unblockable ends', !has(c, 'Serra Angel', 'unblockable')); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && fine(p2.a));
  let t = mk(); let qs = seat(t.a, pickName('Memnite', 'target'), () => cast(t.a, C)); check(C + ' Duel seated: choosing the Memnite makes it (not the Angel) unblockable', qs.some(x => x.d.kind === 'target') && has(t.a, 'Memnite', 'unblockable') && !has(t.a, 'Serra Angel', 'unblockable'), kinds(qs));
  t = mk(); const cn = seat(t.a, d => (d.kind === 'target' ? null : undefined), () => cast(t.a, C)); check(C + ' Duel seated: Cancel on the target sheet (chosen as it resolves) leaves the spell without a target: nobody is unblockable, no crash', !has(t.a, 'Serra Angel', 'unblockable') && !has(t.a, 'Memnite', 'unblockable'), kinds(cn));
  t = mk(); const fb = inst(t.a, C); t.a.graveyard.push(fb); const fq = seat(t.a, pickName('Memnite', 'target'), () => G.castCard(t.a, fb)); check(C + ' Duel seated: cast from the graveyard (flashback {U}) it works and is exiled', has(t.a, 'Memnite', 'unblockable') && t.a.exile.some(i => i.card.name === C) && !t.a.graveyard.some(i => i.card.name === C), kinds(fq) + ' ' + t.a.exile.length);
  g = X.bare(3); mine(g); const fb2 = inst(g, C); g.graveyard.push(fb2); seat(g, null, () => G.castCard(g, fb2)); check(C + ' Practice flashback: cast from the graveyard for {U}, exiled afterwards, the Angel is unblockable', has(g, 'Serra Angel', 'unblockable') && g.exile.some(i => i.card.name === C), sig(g));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: my Angel is unblockable; no opponent seat gains anything', fine(gs[0]) && gs.slice(1).every(x => !has(x, 'Wurmcoil Engine', 'unblockable')), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); qs = seat(gs[0], pickName('Memnite', 'target'), () => cast(gs[0], C)); check(C + ' Pod seated: the person picks the Memnite', has(gs[0], 'Memnite', 'unblockable') && !has(gs[0], 'Serra Angel', 'unblockable'), kinds(qs));
});

// ---------------------------------------------------------------- Arms of Hadar
T('Arms of Hadar: creatures target player controls get -2/-2 until end of turn (a Pod: the chosen player only)', () => {
  const C = 'Arms of Hadar', foe = d => fill(d, ['Llanowar Elves', 'Wurmcoil Engine']), mine = g => { lands(g, 4, 'Swamp'); fill(g, ['Serra Angel']); };
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): there is no one to target; the spell is cast (graveyard holds Arms of Hadar, hand empty), my Angel stays 4/4 and alive, life 40', g.graveyard.some(i => i.card.name === C) && g.hand.length === 0 && pt(g, 'Serra Angel') === '4/4' && g.life === 40, 'graveyard ' + g.graveyard.map(i => i.card.name) + ' angel ' + pt(g, 'Serra Angel') + ' life ' + g.life);
  g = X.bare(3); mine(g); const ev0 = cast(g, C).ev; check(C + ' [goldfish]: no opponent, my own creatures are NOT shrunk and the log says so', pt(g, 'Serra Angel') === '4/4' && ev0.some(e => /No opponent/.test(e.text || '')), pt(g, 'Serra Angel'));
  sides((c, d, k) => { mine(c); foe(d); cast(c, C); check(C + ' Duel auto seat ' + k + ': their Elves die, their Wurmcoil is 4/4, my Angel is untouched', !perm(d, 'Llanowar Elves') && pt(d, 'Wurmcoil Engine') === '4/4' && pt(c, 'Serra Angel') === '4/4', sig(d)); G.endTurn(c); check(C + ' Duel auto seat ' + k + ' cleanup: their Wurmcoil is 6/6 again at end of turn', pt(d, 'Wurmcoil Engine') === '6/6', sig(d)); });
  const mk = () => { const s = duel(); mine(s.a); foe(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && pt(p2.b, 'Wurmcoil Engine') === '4/4');
  const t = mk(); const qs = seat(t.a, d => (d.kind === 'player' ? d.options.find(o => o === t.a) : undefined), () => cast(t.a, C)); const ps = qs.find(x => x.d.kind === 'player'); check(C + ' Duel seated: a player sheet (me, the opponent); choosing myself shrinks my Angel to 2/2 and leaves their board alone', ps && ps.d.options.length === 2 && pt(t.a, 'Serra Angel') === '2/2' && pt(t.b, 'Wurmcoil Engine') === '6/6', kinds(qs));
  const mp = () => { const q = pod(); mine(q[0]); fill(q[1], ['Llanowar Elves', 'Wurmcoil Engine']); fill(q[2], ['Memnite', 'Serra Angel']); fill(q[3], ['Llanowar Elves']); return q; };
  let gs = mp(); const s0 = gs.map(sig); cast(gs[0], C); const ch = gs.map((x, i) => sig(x) !== s0[i] ? i : -1).filter(i => i >= 0); check(C + ' Pod: exactly ONE opponent seat is shrunk (the chosen player), my board and the other two seats are untouched', ch.length === 1 && ch[0] !== 0, ch.join() + ' ' + gs.map(sig).join(' // '));
  gs = mp(); gs[1].hexUntil = gs[1].turn + 5; const s1 = gs.map(sig); const qh = seat(gs[0], d => (d.kind === 'player' ? d.options[d.options.length - 1] : undefined), () => cast(gs[0], C)); const sh = qh.find(x => x.d.kind === 'player'); check(C + ' Pod seated: a player with hexproof is not offered (3 players: me and seats 2, 3); the person picks the last, seat 3: only its Elves die', sh && sh.d.options.length === 3 && !sh.d.options.includes(gs[1]) && !perm(gs[3], 'Llanowar Elves') && sig(gs[1]) === s1[1] && sig(gs[2]) === s1[2], kinds(qh) + ' ' + gs.map(sig).join(' // '));
  gs = mp(); const qp = seat(gs[0], d => (d.kind === 'player' ? d.options[3] : undefined), () => cast(gs[0], C)); check(C + ' Pod seated: all four players are offered; the person picks FAR seat 3: its Elves die, seats 1 and 2 are untouched', qp.find(x => x.d.kind === 'player').d.options.length === 4 && !perm(gs[3], 'Llanowar Elves') && pt(gs[1], 'Wurmcoil Engine') === '6/6' && pt(gs[2], 'Serra Angel') === '4/4', kinds(qp));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Eyeblight Massacre
T('Eyeblight Massacre: non-Elf creatures get -2/-2 until end of turn', () => {
  const C = 'Eyeblight Massacre', board = g => { lands(g, 4, 'Swamp'); fill(g, ['Llanowar Elves', 'Memnite', 'Serra Angel']); }, fb = d => fill(d, ['Wurmcoil Engine', 'Llanowar Elves', 'Memnite']);
  const fine = g => !!perm(g, 'Llanowar Elves') && pt(g, 'Llanowar Elves') === '1/1' && !perm(g, 'Memnite') && pt(g, 'Serra Angel') === '2/2';
  let g = X.bare(3); board(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): my Elf lives at 1/1, the Memnite dies, the Angel is 2/2', fine(g), sig(g));
  g = X.bare(3); board(g); cast(g, C); check(C + ' [goldfish]: the same: non-Elves of mine shrink, the Elf is untouched', fine(g), sig(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: the Angel is 4/4 again at end of turn', pt(g, 'Serra Angel') === '4/4', sig(g));
  sides((c, d, k) => { board(c); fb(d); cast(c, C); check(C + ' Duel auto seat ' + k + ': every non-Elf at BOTH seats gets -2/-2 (their Wurmcoil 4/4, their Memnite dead, their Elf and mine untouched)', fine(c) && pt(d, 'Wurmcoil Engine') === '4/4' && !perm(d, 'Memnite') && pt(d, 'Llanowar Elves') === '1/1', sig(c) + ' | ' + sig(d)); G.endTurn(c); check(C + ' Duel auto seat ' + k + ' cleanup: their Wurmcoil is 6/6 again', pt(d, 'Wurmcoil Engine') === '6/6' && pt(c, 'Serra Angel') === '4/4'); });
  const mk = () => { const s = duel(); board(s.a); fb(s.b); return s; };
  let qs; const [p1, p2] = same(mk, (s, st) => { if (st) qs = seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: asks nothing (no target) and plays the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !asks(qs) && pt(p2.b, 'Wurmcoil Engine') === '4/4', kinds(qs));
  const mp = () => { const q = pod(); board(q[0]); q.slice(1).forEach(fb); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: every opponent seat is hit (Wurmcoil 4/4 and Memnite dead at seats 1, 2 and 3), the Elves survive everywhere', fine(gs[0]) && gs.slice(1).every(x => pt(x, 'Wurmcoil Engine') === '4/4' && !perm(x, 'Memnite') && pt(x, 'Llanowar Elves') === '1/1'), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Everybody Lives!
T('Everybody Lives!: all creatures gain hexproof and indestructible until end of turn; players gain hexproof; nobody can lose life or the game this turn', () => {
  const C = 'Everybody Lives!', mine = g => { lands(g, 2, 'Plains'); fill(g, ['Serra Angel']); }, kws = g => has(g, 'Serra Angel', 'hexproof') && has(g, 'Serra Angel', 'indestructible');
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): my Angel has hexproof and indestructible, I cannot lose life or the game', kws(g) && g.r906Fate === seq(g) && g.r906Hex === seq(g), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot casts it: hexproof, indestructible, the life lock', kws(g) && g.r906Fate === seq(g), sig(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: the keywords are gone at end of turn', !has(g, 'Serra Angel', 'hexproof') && !has(g, 'Serra Angel', 'indestructible'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); G.damageOpp(c, 5, [], null); G.damageOpp(d, 5, [], null); check(C + ' Duel auto seat ' + k + ': ALL creatures (theirs too) gain both keywords, damage to either player changes nothing, both players have hexproof', kws(c) && has(d, 'Wurmcoil Engine', 'hexproof') && has(d, 'Wurmcoil Engine', 'indestructible') && c.life === 40 && d.life === 40 && c.r906Hex === seq(c) && d.r906Hex === seq(d), sig(c) + ' | ' + sig(d) + ' ' + c.life + '/' + d.life); G.endTurn(c); nextTurn(c); G.damageOpp(c, 5, [], null); check(C + ' Duel auto seat ' + k + ' cleanup: the keywords end with the turn, and on the next turn life can be lost again', !has(d, 'Wurmcoil Engine', 'hexproof') && !has(d, 'Wurmcoil Engine', 'indestructible') && d.life === 35, sig(d) + ' ' + d.life); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  let qs; const [p1, p2] = same(mk, (s, st) => { if (st) qs = seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: asks nothing and plays the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !asks(qs) && kws(p2.a), kinds(qs));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  const gs = mp(); cast(gs[0], C); G.damageOpp(gs[0], 5, [], null); check(C + ' Pod: every seat\'s creatures have both keywords and all four players have hexproof and cannot lose life (damage to the target opponent does nothing)', kws(gs[0]) && gs.slice(1).every(x => has(x, 'Wurmcoil Engine', 'hexproof') && has(x, 'Wurmcoil Engine', 'indestructible')) && gs.every(x => x.r906Hex === seq(x) && x.r906Fate === seq(x)) && gs.every(x => x.life === 40), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Flare of Fortitude
T('Flare of Fortitude: you may sacrifice a nontoken white creature rather than pay; until end of turn your life total can\'t change and permanents you control gain hexproof and indestructible', () => {
  const C = FL, mine = g => { lands(g, 4, 'Plains'); fill(g, ['Serra Angel', 'Sol Ring']); }, fine = g => has(g, 'Serra Angel', 'hexproof') && has(g, 'Serra Angel', 'indestructible') && has(g, 'Sol Ring', 'hexproof') && has(g, 'Sol Ring', 'indestructible');
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): my Angel AND my Sol Ring gain hexproof and indestructible, my life total is locked', fine(g) && g.r13Freeze === seq(g), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot casts it: every permanent of mine gains both keywords', fine(g), sig(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: the keywords are gone at end of turn', !has(g, 'Serra Angel', 'hexproof') && !has(g, 'Sol Ring', 'indestructible'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); G.damageOpp(d, 5, [], null); G.damageOpp(c, 5, [], null); check(C + ' Duel auto seat ' + k + ': my permanents gain both keywords, theirs do not; damage to me changes nothing (40), damage to them still works (35)', fine(c) && !has(d, 'Wurmcoil Engine', 'hexproof') && !has(d, 'Wurmcoil Engine', 'indestructible') && c.life === 40 && d.life === 35, sig(c) + ' | ' + sig(d) + ' ' + c.life + '/' + d.life); G.endTurn(c); nextTurn(c); G.damageOpp(d, 5, [], null); check(C + ' Duel auto seat ' + k + ' cleanup: the life lock ends with the turn (damage to me works again on the next turn)', c.life === 35 && !has(c, 'Serra Angel', 'hexproof'), c.life + ' ' + sig(c)); });
  { const s = duel(); mine(s.a); const i = inst(s.a, 'Revitalize'); s.a.hand.push(i); lands(s.a, 0); G.castCard(s.a, i); check(C + ' Duel auto: (control) Revitalize gains 7 life without Flare', s.a.life === 43, s.a.life); const s2 = duel(); mine(s2.a); cast(s2.a, C); const j = inst(s2.a, 'Revitalize'); s2.a.hand.push(j); G.castCard(s2.a, j, true); check(C + ' Duel auto: with Flare in force the life GAIN (Revitalize) changes nothing: still 40', s2.a.life === 40, s2.a.life); }
  const alt = g => { fill(g, ['Mother of Runes', 'Serra Angel', 'Memnite']); const i = inst(g, C); g.hand.push(i); return i; };
  g = X.bare(3); let i0 = alt(g); G.castCard(g, i0); check(C + ' Goldfish (no mana): the autopilot sacrifices its cheapest nontoken white creature (Mother of Runes) rather than pay; the Angel and Memnite stay; Angel gains the keywords', !perm(g, 'Mother of Runes') && !!perm(g, 'Memnite') && has(g, 'Serra Angel', 'hexproof') && g.graveyard.some(x => x.card.name === C), sig(g));
  const mk = () => { const s = duel(); const i = alt(s.a); s.i = i; return s; };
  let t = mk(); const qs = seat(t.a, pickName('Serra Angel', 'sacrifice'), () => G.castCard(t.a, t.i)); const sh = qs.find(x => x.d.kind === 'sacrifice'); check(C + ' Duel seated: a sacrifice sheet lists only the nontoken WHITE creatures (Mother of Runes, Serra Angel; not the Memnite); sacrificing the Angel pays, the spell resolves', sh && sh.d.options.map(nm).sort().join() === 'Mother of Runes,Serra Angel' && !perm(t.a, 'Serra Angel') && t.a.graveyard.some(x => x.card.name === C), kinds(qs) + ' ' + sig(t.a));
  t = mk(); const cn = seat(t.a, d => (d.kind === 'sacrifice' ? null : undefined), () => G.castCard(t.a, t.i)); check(C + ' Duel seated: Cancel on the sacrifice sheet backs the cast out (Flare stays in hand, no creature sacrificed)', t.a.hand.some(x => x.card.name === C) && !!perm(t.a, 'Mother of Runes') && !!perm(t.a, 'Serra Angel'), kinds(cn) + ' ' + t.a.hand.length);
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => G.castCard(s.a, s.i)); else G.castCard(s.a, s.i); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !perm(p2.a, 'Mother of Runes'));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: only MY permanents gain the keywords (the Wurmcoil at all three opponent seats gains nothing) and only my life is locked', fine(gs[0]) && gs.slice(1).every(x => !has(x, 'Wurmcoil Engine', 'hexproof') && x.r13Freeze == null) && gs[0].r13Freeze === seq(gs[0]), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = pod(); gs[0].battlefield = []; const ia = alt(gs[0]); const pq = seat(gs[0], pickName('Mother of Runes', 'sacrifice'), () => G.castCard(gs[0], ia)); check(C + ' Pod seated: the person pays by sacrificing (a sacrifice sheet in a Pod too); the other seats are untouched', pq.some(x => x.d.kind === 'sacrifice') && !perm(gs[0], 'Mother of Runes') && gs.slice(1).every(x => !x.battlefield.length), kinds(pq));
});

// ---------------------------------------------------------------- Dizzy Spell
T('Dizzy Spell: target creature gets -3/-0 until end of turn (+ transmute {1}{U}{U})', () => {
  const C = 'Dizzy Spell', mine = g => { lands(g, 1, 'Island'); fill(g, ['Serra Angel', 'Memnite']); }, foe = d => fill(d, ['Wurmcoil Engine', 'Llanowar Elves']);
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): no creature of theirs to target, nothing of mine is shrunk (the person may choose one), no crash', pt(g, 'Serra Angel') === '4/4' && pt(g, 'Memnite') === '1/1', sig(g));
  g = X.bare(3); mine(g); const ev0 = cast(g, C).ev; check(C + ' [goldfish]: no opponent creature: the autopilot shrinks nothing and the log says so', pt(g, 'Serra Angel') === '4/4' && ev0.some(e => /No creature to target/.test(e.text || '')), sig(g));
  sides((c, d, k) => { mine(c); foe(d); cast(c, C); check(C + ' Duel auto seat ' + k + ': their biggest threat (Wurmcoil) gets -3/-0 (3/6); toughness, their Elves and my creatures are untouched', pt(d, 'Wurmcoil Engine') === '3/6' && pt(d, 'Llanowar Elves') === '1/1' && pt(c, 'Serra Angel') === '4/4', sig(d)); G.endTurn(c); check(C + ' Duel auto seat ' + k + ' cleanup: the Wurmcoil is 6/6 again at end of turn', pt(d, 'Wurmcoil Engine') === '6/6', sig(d)); });
  const mk = () => { const s = duel(); mine(s.a); foe(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && pt(p2.b, 'Wurmcoil Engine') === '3/6');
  let t = mk(); let qs = seat(t.a, pickName('Serra Angel', 'target'), () => cast(t.a, C)); const sh = qs.find(x => x.d.kind === 'target'); check(C + ' Duel seated: ANY creature is offered (my two and their two); the person shrinks their own Angel to 1/4, their Wurmcoil stays 6/6', sh && sh.d.options.length === 4 && pt(t.a, 'Serra Angel') === '1/4' && pt(t.b, 'Wurmcoil Engine') === '6/6', kinds(qs));
  t = mk(); const cn = seat(t.a, d => (d.kind === 'target' ? null : undefined), () => cast(t.a, C)); check(C + ' Duel seated: Cancel on the target sheet (chosen as it resolves) leaves the spell without a target: nothing is shrunk, no crash', pt(t.b, 'Wurmcoil Engine') === '6/6' && pt(t.a, 'Serra Angel') === '4/4', kinds(cn));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => { putOn(x, 'Llanowar Elves'); }); putOn(q[3], 'Wurmcoil Engine'); return q; };
  let gs = mp(); const before = gs.map(sig); cast(gs[0], C); const ch = gs.map((x, i) => sig(x) !== before[i] ? i : -1).filter(i => i >= 0); check(C + ' Pod: exactly ONE creature at one opponent seat is shrunk (their biggest threat, the Wurmcoil at seat 3), my board is untouched', ch.length === 1 && ch[0] === 3 && pt(gs[3], 'Wurmcoil Engine') === '3/6', ch.join() + ' ' + gs.map(sig).join(' // '));
  gs = mp(); qs = seat(gs[0], d => (d.kind === 'target' ? d.options.find(o => nm(o) === 'Llanowar Elves' && gs[1].battlefield.includes(o)) : undefined), () => cast(gs[0], C)); check(C + ' Pod seated: creatures of every seat are offered (2 mine + 3 Elves + Wurmcoil = 6); the person picks the NEAR Elves (seat 1): -3/-0 makes it -2/1; seat 3 untouched', qs.find(x => x.d.kind === 'target').d.options.length === 6 && pt(gs[1], 'Llanowar Elves') === '-2/1' && pt(gs[3], 'Wurmcoil Engine') === '6/6', kinds(qs));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  // transmute: discard it ({1}{U}{U}) for a card with the same mana value (1)
  const tm = () => { const s = duel(); lands(s.a, 3, 'Island'); s.a.library = ['Lightning Bolt', 'Mother of Runes', 'Wurmcoil Engine'].map(n => inst(s.a, n)).concat(s.a.library.slice(0, 20)); const i = inst(s.a, C); s.a.hand.push(i); s.i = i; return s; };
  let u = tm(); G.transmuteCard(u.a, u.i, []); check(C + ' Duel auto transmute: discarded for a card of mana value 1 (Lightning Bolt or Mother of Runes), library shuffled', u.a.graveyard.some(i => i.card.name === C) && u.a.hand.some(i => (i.card.a.mv || 0) === 1 && i.card.name !== C), u.a.hand.map(nm).join());
  u = tm(); qs = seat(u.a, pickName('Mother of Runes', 'search'), () => G.transmuteCard(u.a, u.i, [])); const ss = qs.find(x => x.d.kind === 'search'); check(C + ' Duel seated transmute: a search sheet lists only mana value 1 cards (Bolt and Mother among them); the choice comes to hand', ss && ss.d.options.every(o => (o.card.a.mv || 0) === 1) && ss.d.options.map(nm).includes('Lightning Bolt') && u.a.hand.some(i => i.card.name === 'Mother of Runes'), kinds(qs));
  g = X.bare(3); lands(g, 3, 'Island'); g.library = ['Lightning Bolt', 'Wurmcoil Engine'].map(n => inst(g, n)).concat(g.library.slice(0, 20)); const ig = inst(g, C); g.hand.push(ig); G.transmuteCard(g, ig, []); check(C + ' Practice/Goldfish transmute (no opponent): the autopilot fetches the mana value 1 card', g.hand.some(i => (i.card.a.mv || 0) === 1 && i.card.name !== C), g.hand.map(nm).join());
});


// ---------------------------------------------------------------- stretch: Wrap in Vigor (regenerate each creature you control), Dawn's Truce (hexproof; the gift adds indestructible)
T('Wrap in Vigor: regenerate each creature you control (until end of turn)', () => {
  const C = 'Wrap in Vigor', mine = g => { lands(g, 2, 'Forest'); fill(g, ['Serra Angel', 'Memnite']); }, fine = g => g.battlefield.filter(p => /Creature/.test(p.card.type_line || '')).every(p => p.regenShield);
  const lethal = (g, n) => { const p = perm(g, n); p.dmg = 5; G.sba(g, []); return !!perm(g, n) && perm(g, n).tapped && !perm(g, n).dmg; };          // it would die: it regenerates instead (tapped, damage removed)
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): every creature of mine has a regeneration shield and one lethally damaged survives, tapped', fine(g) && lethal(g, 'Memnite'), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot shields every creature', fine(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: the shields are gone at end of turn (lethal damage kills)', g.battlefield.every(p => !p.regenShield), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); check(C + ' Duel auto seat ' + k + ': my creatures are shielded (a lethally damaged Memnite survives), their Wurmcoil is not', fine(c) && lethal(c, 'Memnite') && !perm(d, 'Wurmcoil Engine').regenShield, sig(c)); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  let qs; const [p1, p2] = same(mk, (s, st) => { if (st) qs = seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: asks no choice and plays the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !asks(qs) && fine(p2.a), kinds(qs));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  const gs = mp(); cast(gs[0], C); check(C + ' Pod: only my creatures are shielded, no opponent seat gets a shield', fine(gs[0]) && gs.slice(1).every(x => !perm(x, 'Wurmcoil Engine').regenShield));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const r1 = mp(), r2 = mp(); cast(r1[0], C); cast(r2[0], C); check(C + ' Remote: n/a (the spell asks nothing); both devices play the same Pod cast to the same state', dumpEq(r1, r2));
});
T("Dawn's Truce: you and permanents you control gain hexproof until end of turn; if the gift was promised they also gain indestructible", () => {
  const C = "Dawn's Truce", mine = g => { lands(g, 2, 'Plains'); fill(g, ['Serra Angel']); }, yes = g => has(g, 'Serra Angel', 'hexproof') && has(g, 'Serra Angel', 'indestructible'), no = g => has(g, 'Serra Angel', 'hexproof') && !has(g, 'Serra Angel', 'indestructible');
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): hexproof and indestructible (the gift is promised by default; nobody to give it to)', yes(g) && g.r906Hex === seq(g), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot promises the gift (no opponent: nobody draws): hexproof and indestructible', yes(g), sig(g)); G.endTurn(g); check(C + ' [goldfish] cleanup: both keywords are gone at end of turn', !has(g, 'Serra Angel', 'hexproof') && !has(g, 'Serra Angel', 'indestructible'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Serra Angel'); const h0 = d.hand.length; cast(c, C); check(C + ' Duel auto seat ' + k + ': the gift is promised: the opponent draws a card, my Angel is hexproof and indestructible, theirs is not', yes(c) && d.hand.length === h0 + 1 && !has(d, 'Serra Angel', 'hexproof'), sig(c) + ' ' + (d.hand.length - h0)); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Serra Angel'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot (gift promised)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && yes(p2.a));
  let t = mk(); const h0 = t.b.hand.length; let qs = seat(t.a, d => (d.kind === 'protect' ? null : undefined), () => cast(t.a, C)); check(C + ' Duel seated: declining the gift (Cancel on the gift sheet) = hexproof only, the opponent draws nothing', qs.some(x => x.d.kind === 'protect') && no(t.a) && t.b.hand.length === h0, kinds(qs) + ' ' + sig(t.a));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Serra Angel')); return q; };
  let gs = mp(); const hs = gs.map(x => x.hand.length); cast(gs[0], C); check(C + ' Pod: only my permanents gain the keywords, exactly ONE opponent draws the gift card', yes(gs[0]) && gs.slice(1).every(x => !has(x, 'Serra Angel', 'hexproof')) && gs.slice(1).filter((x, i) => x.hand.length === hs[i + 1] + 1).length === 1, gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); qs = seat(gs[0], d => (d.kind === 'protect' ? null : undefined), () => cast(gs[0], C)); check(C + ' Pod seated: declining the gift = hexproof only and no opponent draws', no(gs[0]) && gs.slice(1).every((x, i) => x.hand.length === hs[i + 1]), kinds(qs));
});

// ---------------------------------------------------------------- Remote: two devices, seats seated, the question reaches the right device
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (st, a) => { wire[st] = wire[st] || []; if (waiting[st]) { const w = waiting[st]; waiting[st] = null; w(a); } else wire[st].push(a); };
  const take = st => (wire[st] = wire[st] || []).length ? Promise.resolve(wire[st].shift()) : new Promise(r => { waiting[st] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  const idx = (kind, i) => q => (q.options ? (q.kind === kind ? i : 0) : 'auto');          // a non-multi sheet is answered with the index (0), never [0] (R13-05)
  const flareCast = gs => { const i = inst(gs[0], FL); gs[0].hand.push(i); G.castCard(gs[0], i); };
  for (const [n, mk, run, ok, pids, ans, need] of [
    ['Armor of Shadows', podB(gs => { lands(gs[0], 1, 'Swamp'); fill(gs[0], ['Serra Angel', 'Memnite']); }), gs => cast(gs[0], 'Armor of Shadows'), gs => [gs[0]].every(g => has(g, 'Memnite', 'indestructible') && !has(g, 'Serra Angel', 'indestructible')), [0, 1], idx('target', 1), [/0:target/, 'seat 0 is asked which creature (two legal choices)']],
    ['Artful Dodge', podB(gs => { lands(gs[0], 1, 'Island'); fill(gs[0], ['Serra Angel', 'Memnite']); }), gs => cast(gs[0], 'Artful Dodge'), gs => has(gs[0], 'Memnite', 'unblockable') && !has(gs[0], 'Serra Angel', 'unblockable'), [0, 1], idx('target', 1), [/0:target/, 'seat 0 is asked which creature']],
    ['Arms of Hadar', podB(gs => { lands(gs[0], 4, 'Swamp'); fill(gs[0], ['Serra Angel']); gs.slice(1).forEach(x => fill(x, ['Wurmcoil Engine'])); }), gs => cast(gs[0], 'Arms of Hadar'), gs => pt(gs[3], 'Wurmcoil Engine') === '4/4' && pt(gs[1], 'Wurmcoil Engine') === '6/6' && pt(gs[2], 'Wurmcoil Engine') === '6/6', [0, 1], idx('player', 3), [/0:player/, 'seat 0 is asked which player (four legal choices)']],
    [FL, podB(gs => { fill(gs[0], ['Mother of Runes', 'Serra Angel']); }), flareCast, gs => !perm(gs[0], 'Serra Angel') && has(gs[0], 'Mother of Runes', 'hexproof') && gs[0].r13Freeze === seq(gs[0]), [0, 1], idx('sacrifice', 1), [/0:sacrifice/, 'seat 0 is asked which white creature to sacrifice (two legal choices)']],
    ['Dizzy Spell', podB(gs => { lands(gs[0], 1, 'Island'); fill(gs[0], ['Memnite']); gs.slice(1).forEach(x => fill(x, ['Wurmcoil Engine'])); }), gs => cast(gs[0], 'Dizzy Spell'), gs => gs.slice(1).filter(x => pt(x, 'Wurmcoil Engine') === '3/6').length === 1 && pt(gs[0], 'Memnite') === '1/1', [0, 1], q => (q.options ? Math.max(0, q.options.findIndex(o => nm(o) === 'Wurmcoil Engine')) : 'auto'), [/0:target/, 'seat 0 is asked which creature (any seat)']],
    ["Dawn's Truce", podB(gs => { lands(gs[0], 2, 'Plains'); fill(gs[0], ['Serra Angel']); gs.slice(1).forEach(x => fill(x, ['Serra Angel'])); }), gs => cast(gs[0], "Dawn's Truce"), gs => has(gs[0], 'Serra Angel', 'hexproof') && has(gs[0], 'Serra Angel', 'indestructible'), [0, 1], q => (q.options ? 0 : 'auto'), [/0:protect/, 'seat 0 is asked whether to promise the gift (accept or decline)']],
    ['Dizzy Spell transmute', podB(gs => { lands(gs[0], 3, 'Island'); gs[0].library = ['Lightning Bolt', 'Mother of Runes'].map(n => inst(gs[0], n)).concat(gs[0].library.slice(0, 20)); const i = inst(gs[0], 'Dizzy Spell'); gs[0].hand.push(i); gs.i = i; }), gs => G.transmuteCard(gs[0], gs[0].hand.find(i => i.card.name === 'Dizzy Spell'), []), gs => gs[0].hand.some(i => i.card.name === 'Mother of Runes'), [0, 1], idx('search', 1), [/0:search/, 'seat 0 is asked which card to fetch (two legal choices)']],
  ]) {
    try {
      const r = await remote(mk, run, ans, pids);
      check(n + ' Remote: the question reached the right device (log ' + need[1] + ')', need[0].test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(sig).join(' // '));
    } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const [n, c, land, nl, setup] of [['Eyeblight Massacre', 'Eyeblight Massacre', 'Swamp', 4, q => { fill(q[0], ['Llanowar Elves', 'Memnite', 'Serra Angel']); q.slice(1).forEach(x => fill(x, ['Wurmcoil Engine'])); }], ['Everybody Lives!', 'Everybody Lives!', 'Plains', 2, q => { fill(q[0], ['Serra Angel']); q.slice(1).forEach(x => fill(x, ['Wurmcoil Engine'])); }]]) {
    const mk = () => { const q = pod(); lands(q[0], nl, land); setup(q); return q; }, a = mk(), b = mk(); cast(a[0], c); cast(b[0], c);
    check(n + ' Remote: n/a (the spell asks nothing: no target, no choice); both devices play the same Pod cast to the same state', dumpEq(a, b) && a.every((x, i) => sig(x) === sig(b[i])), a.map(sig).join(' // '));
  }
  X.done();
})();
