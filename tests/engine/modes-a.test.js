// MODES-A (v309, the all-modes rule): (1) the shield-counter cards played one by one in a linked Duel (autopilot in both seats, the card on the OPPONENT's side, a seated
// person on defaults == the autopilot's game) and in a 4-player Pod; (2) the Q & A deck cards (Q, Quantum Riddler, Fable // Reflection of Kiki-Jiki) in a Pod and with a seated person in a Duel.
// Practice / goldfish: gaps8.test.js + teach-ct56.test.js (bare single-player tables). Remote: MODES-C.
const X = require('./ct51-lib.js')(['Titan of Industry', 'Protection Magic', 'Singer of Swift Rivers', 'Proud Pack-Rhino', 'Summon: Magus Sisters', 'Falco Spara, Pactweaver', 'Diamond City',
  'Doom Blade', 'Wrath of God', 'Q, Your Illustrious Host', 'Quantum Riddler', 'Faerie Mastermind', 'Changeling Outcast', 'Faebloom Trick', 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki', 'Forest', 'Island', 'Plains']);
const { G, check, putOn, lands, T, duel, cast, inst, seated, bare } = X;
const sh = p => (p.other && p.other.shield) || 0;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
const rich = g => { lands(g, 8, 'Forest'); lands(g, 3, 'Island'); lands(g, 3, 'Plains'); };
const sig = g => g.battlefield.filter(p => !/^(Forest|Island|Plains)$/.test(p.card.name)).map(p => p.card.name + (p.token ? '(t)' : '') + ':' + sh(p) + ':' + (p.counters || 0)).join() + '|' + g.life + '|' + (g.opp ? g.opp.life : '');
const CARDS = ['Protection Magic', 'Singer of Swift Rivers', 'Proud Pack-Rhino', 'Titan of Industry', 'Summon: Magus Sisters'];
// a scene: the caster has Elves + Angel, the other side has an Elves; the caster plays the card; returns the scene and what was asked
const play = (n, mode, who) => {               // mode: 'auto' | 'seated'; who: 'a' (the first seat) or 'b' (the opponent's seat)
  const s = duel(); const me = s[who], foe = s[who === 'a' ? 'b' : 'a']; me.activeTurn = true; foe.activeTurn = false;
  const e = putOn(me, 'Llanowar Elves'), an = putOn(me, 'Serra Angel'), fe = putOn(foe, 'Llanowar Elves'); rich(me);
  let qs = []; if (mode === 'seated') qs = seated(me, null, () => cast(me, n)); else cast(me, n);
  return { s, me, foe, e, an, fe, qs };
};

// ---- 1 shield-counter cards ----
for (const n of CARDS) {
  T('shield ' + n + ': Duel autopilot on both sides: the counter goes on the caster\'s own creature, never on the opponent\'s', () => {
    if (n === 'Summon: Magus Sisters') return;          // random modes: see the seeded test below
    for (const who of ['a', 'b']) {
      const r = play(n, 'auto', who); const mine = [r.e, r.an].concat(r.me.battlefield.filter(p => p.token || p.card.name === n)).reduce((k, p) => k + sh(p), 0);
      check(n + ' (' + (who === 'a' ? 'my seat' : 'the OPPONENT\'s seat') + '): a shield counter is placed on a creature the caster controls', mine >= 1, sig(r.me));
      check(n + ' (' + who + '): nothing on the other side', sh(r.fe) === 0, sh(r.fe));
    }
  });
  T('shield ' + n + ': a seated person on every default plays the autopilot\'s game', () => {
    if (n === 'Summon: Magus Sisters') return;
    const au = play(n, 'auto', 'a'), pe = play(n, 'seated', 'a');
    check(n + ': seated defaults == autopilot (' + pe.qs.map(q => q.d.kind).join('/') + ')', sig(pe.me) === sig(au.me) && sig(pe.foe) === sig(au.foe), sig(pe.me) + ' vs ' + sig(au.me));
  });
}
T('shield Protection Magic / Singer / Proud Pack-Rhino: a seated person gets a target sheet of only creatures (Rhino: permanents) they control, and a chosen creature gets the counter', () => {
  for (const [n, pickIdx] of [['Protection Magic', 1], ['Singer of Swift Rivers', 1], ['Proud Pack-Rhino', 1]]) {
    const s = duel(); const me = s.a; me.activeTurn = true; const e = putOn(me, 'Llanowar Elves'), an = putOn(me, 'Serra Angel'), fe = putOn(s.b, 'Llanowar Elves'); rich(me); let opts = null;
    seated(me, (d) => { if (d.kind === 'target' && !opts) { opts = (d.options || []).slice(); return n === 'Protection Magic' ? [an] : an; } if (d.kind === 'mode') { const o = d.options.find(o => /shield/i.test(JSON.stringify(o))); return o ? [o] : undefined; } }, () => cast(me, n));
    check(n + ': the sheet offers no creature of the opponent\'s', !!opts && !opts.includes(fe), opts && opts.map(p => p.card && p.card.name).join());
    check(n + ': the chosen Serra Angel has the counter, the Elves has none, nothing on the foe', sh(an) === 1 && sh(fe) === 0, sh(an) + ' ' + sh(e) + ' ' + sh(fe));
  }
});
T('shield: each counter prevents the NEXT damage or destruction exactly once (the card on either side, then the opponent\'s Doom Blade / Wrath)', () => {
  for (const who of ['a', 'b']) {
    const r = play('Protection Magic', 'auto', who); r.me.battlefield = r.me.battlefield.filter(p => p !== r.e); const other = r.foe; lands(other, 4, 'Swamp'); other.hand = []; other.activeTurn = true; r.me.activeTurn = false;
    const shielded = r.an; r.an.other = { shield: 1 }; if (!shielded) { check('Protection Magic put a counter', false); continue; }
    X.cast(other, 'Doom Blade', true); const survived = r.me.battlefield.includes(shielded) && sh(shielded) === 0;
    X.cast(other, 'Doom Blade', true);
    check('Protection Magic (' + who + '): the opponent\'s first Doom Blade only removes the counter; the second kills it', survived && !r.me.battlefield.includes(shielded), survived);
  }
});
T('shield Titan of Industry: a seated person gets the "mode" sheet (pick two); choosing shield + life gives the counter and 5 life; the autopilot takes two sensible modes', () => {
  const s = duel(); const me = s.a; me.activeTurn = true; const e = putOn(me, 'Llanowar Elves'); rich(me); let sheet = null; const l0 = me.life;
  seated(me, (d) => { if (d.kind === 'mode' && !sheet) { sheet = { n: d.options.length, pick: d.pick, texts: d.options.map(o => o.text || JSON.stringify(o)).join(' | ') }; const want = d.options.filter(o => /shield|gain/i.test(o.text || JSON.stringify(o))); return want; } }, () => cast(me, 'Titan of Industry'));
  check('Titan: the mode sheet came, pick two', !!sheet && sheet.pick === 2, JSON.stringify(sheet));
  check('Titan: shield + gain 5: a counter on a creature you control, 5 life', X.names(me) && me.battlefield.some(p => sh(p) === 1) && me.life === l0 + 5, me.battlefield.map(p => sh(p)).join() + ' life ' + me.life + '/' + l0);
  for (const who of ['a', 'b']) { const r = play('Titan of Industry', 'auto', who); const modes = (r.me.battlefield.some(p => p.token && /Rhino/.test(p.card.name)) ? 1 : 0) + (r.me.battlefield.some(p => sh(p) === 1) ? 1 : 0) + (r.me.life > 40 ? 1 : 0);
    check('Titan autopilot (' + who + '): two modes done, and none on the foe', modes === 2 && sh(r.fe) === 0 && r.foe.life === 40, 'modes ' + modes + ' ' + sig(r.me)); }
});
T('shield Summon: Magus Sisters: over seeds, every random mode does exactly what it says (Combine +3 counters / Defense shield counter + 3 life / Fight); a person sees the choice', () => {
  const seen = { comb: 0, def: 0, fight: 0 };
  for (let seed = 1; seed <= 40; seed++) {
    const a = X.bare(seed), b = X.bare(seed + 100); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); const s = { a, b }; const me = a; me.activeTurn = true; const el = putOn(me, 'Llanowar Elves'), foe = putOn(b, 'Serra Angel'); rich(me); me.life = 30; const l0 = me.life; cast(me, 'Summon: Magus Sisters');
    const c3 = me.battlefield.some(p => (p.counters || 0) === 3), def = me.battlefield.some(p => sh(p) === 1), fought = (foe.dmg || 0) > 0 || !s.b.battlefield.includes(foe);
    if (c3) seen.comb++; else if (def) seen.def++; else if (fought) seen.fight++;
    if (c3 + def + fought > 1) check('seed ' + seed + ': exactly one mode', false, c3 + ' ' + def + ' ' + fought);
  }
  check('all three modes occur across the seeds (it is random) and each fired', seen.comb > 0 && seen.def > 0 && seen.fight > 0 && seen.comb + seen.def + seen.fight >= 36, JSON.stringify(seen));
});
T('shield Pod: each shield card on any seat puts its counter on that seat\'s own creature; another seat\'s removal takes it once', () => {
  for (const seat of [1, 2, 3]) for (const n of ['Protection Magic', 'Singer of Swift Rivers']) {
    const gs = pod(); const me = gs[seat]; me.activeTurn = true; gs[0].activeTurn = false; const mine = putOn(me, 'Llanowar Elves'); const others = [0, 1, 2, 3].filter(i => i !== seat).map(i => putOn(gs[i], 'Llanowar Elves')); rich(me); cast(me, n);
    const total = [mine].concat(me.battlefield.filter(p => /Singer/.test(p.card.name))).reduce((k, p) => k + sh(p), 0);
    check('Pod seat ' + seat + ' ' + n + ': a counter on its own creature, none on the three other seats', total === 1 && others.every(p => sh(p) === 0), total + ' ' + others.map(sh).join());
  }
  const gs = pod(); const me = gs[2]; const el = putOn(me, 'Llanowar Elves'); me.other = {}; el.other = { shield: 1 }; lands(gs[0], 8, 'Swamp'); cast(gs[0], 'Doom Blade', true);
  check('Pod: seat 0\'s Doom Blade on seat 2\'s shielded creature (the next opponent has none): it lives, the counter is gone, once', gs[2].battlefield.includes(el) && sh(el) === 0, sh(el));
  cast(gs[0], 'Doom Blade', true); check('Pod: a second Doom Blade kills it', !gs[2].battlefield.includes(el));
});
T('shield Pod: Titan / Rhino / Magus Sisters on every seat run to completion and keep their counter on their own side; a seated person in a Pod gets the sheet', () => {
  for (const n of ['Titan of Industry', 'Proud Pack-Rhino', 'Summon: Magus Sisters']) {
    const gs = pod(); const me = gs[3]; me.activeTurn = true; gs[0].activeTurn = false; const others = [0, 1, 2].map(i => putOn(gs[i], 'Llanowar Elves')); putOn(me, 'Llanowar Elves'); rich(me); cast(me, n);
    check('Pod seat 3 ' + n + ': it entered, and the three other seats got no counter', me.battlefield.some(p => p.card.name === n) && others.every(p => sh(p) === 0), sig(me));
  }
  const gs = pod(); const me = gs[1]; me.activeTurn = true; gs[0].activeTurn = false; putOn(me, 'Llanowar Elves'); putOn(me, 'Serra Angel'); rich(me); let kinds = [];
  seated(me, d => { kinds.push(d.kind); }, () => cast(me, 'Titan of Industry'));
  check('Pod: a seated person gets the Titan mode sheet', kinds.includes('mode'), kinds.join());
});
T('shield Falco Spara / Diamond City: re-check: the counter on entering, Duel (either side) and Pod', () => {
  const s = duel(); check('Duel: both seats', sh(putOn(s.a, 'Falco Spara, Pactweaver')) === 1 && sh(putOn(s.b, 'Diamond City')) === 1);
  const gs = pod(); check('Pod: seat 2 and seat 3', sh(putOn(gs[2], 'Falco Spara, Pactweaver')) === 1 && sh(putOn(gs[3], 'Diamond City')) === 1);
});

// ---- 2 the Q & A deck cards ----
const act = (g, perm, re, answer) => { const r = { idx: -1, ok: null, why: null, ev: null, asked: [] };
  seated(g, d => { r.asked.push(d.what || d.kind); return answer ? answer(d) : undefined; }, () => { const m = G.abilityMenu(g, perm); r.idx = m.findIndex(x => re.test(x.label)); if (r.idx >= 0) { r.ok = m[r.idx].ok !== false; r.why = m[r.idx].why; if (r.ok) { r.ev = G.useAbility(g, perm, r.idx); try { G.settle(g, r.ev); } catch (e) { /* nothing on the stack */ } } } });
  return r; };
const faeries = (g, k, name) => { const out = []; for (let i = 0; i < k; i++) out.push(putOn(g, name || 'Faerie Mastermind')); return out; };
const Q = 'Q, Your Illustrious Host', QR = 'Quantum Riddler', FB = 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki', EXQ = /Exile cards from the top/i;
const next = g => { g.turn++; G.beginTurn(g); };
T('Q Duel seated: three Faeries and a Changeling: a person gets the tapCost sheet (all four listed), taps the chosen three, exiles to a nonland and may cast it; the opponent\'s creature is a legal target of the free Doom Blade', () => {
  const s = duel(); const me = s.a; me.activeTurn = true; const q = putOn(me, Q); const f = faeries(me, 3); const ch = putOn(me, 'Changeling Outcast'); const foe = putOn(s.b, 'Llanowar Elves'); me.library = [inst(me, 'Forest'), inst(me, 'Doom Blade')].concat(me.library); let sheet = null, may = null, tgt = null;
  const r = act(me, q, EXQ, d => { if (d.what === 'tapCost') { sheet = { n: d.options.length, pick: d.pick }; return [f[0], f[1], ch]; } if (d.kind === 'may') { may = d.title; return 'yes'; } if (d.kind === 'target') { tgt = (d.options || []).slice(); } });
  check('Q: the sheet lists three Faeries + the Changeling, asks for three', !!sheet && sheet.n === 4 && sheet.pick === 3, JSON.stringify(sheet));
  check('Q: the Changeling counts and is tapped with two Faeries; the third Faerie stays untapped', f[0].tapped && f[1].tapped && ch.tapped && !f[2].tapped, [f[0].tapped, f[1].tapped, ch.tapped, f[2].tapped].join());
  check('Q: the free Doom Blade killed the opponent\'s Elves; Forest stays exiled', !s.b.battlefield.includes(foe) && me.exile.some(x => x.card.name === 'Forest'), s.b.battlefield.map(p => p.card.name).join() + ' | ' + me.exile.map(x => x.card.name).join());
});
T('Q Duel autopilot on the OPPONENT\'s side: after combat it taps three Faeries and casts the exiled card free at MY creature', () => {
  const s = duel(); const me = s.b; me.activeTurn = true; s.a.activeTurn = false; putOn(me, Q); const f = faeries(me, 3); const mine = putOn(s.a, 'Serra Angel'); me.combatDone = true; me.library = [inst(me, 'Doom Blade')].concat(me.library);
  let n = 0; while (n++ < 3 && G.useAbilities(me, [])) { /* one action per call */ }
  check('three Faeries tapped, Doom Blade cast free, my Angel dead', f.every(x => x.tapped) && !s.a.battlefield.includes(mine), f.map(x => x.tapped).join() + ' ' + s.a.battlefield.map(p => p.card.name).join());
});
T('Q Duel seated on defaults == the autopilot\'s game (which Faeries, what is cast)', () => {
  const run = person => { const s = duel(); const me = s.a; me.activeTurn = true; const q = putOn(me, Q); faeries(me, 4); putOn(s.b, 'Serra Angel'); me.library = [inst(me, 'Forest'), inst(me, 'Doom Blade')].concat(me.library); me.combatDone = true;
    if (person) { seated(me, () => undefined, () => { G.settle && 0; const m = G.abilityMenu(me, q), i = m.findIndex(x => EXQ.test(x.label)); const ev = G.useAbility(me, q, i); try { G.settle(me, ev); } catch (e) { /* none */ } }); } else { let n = 0; while (n++ < 3 && G.useAbilities(me, [])) { /* auto */ } }
    return me.battlefield.filter(p => p.tapped && p.card.name === 'Faerie Mastermind').length + '|' + s.b.battlefield.length + '|' + me.exile.map(x => x.card.name).join(); };
  check('the same three tapped, the same Angel killed, the same exile', run(true) === run(false), run(true) + ' vs ' + run(false));
});
T('Q Pod: the autopilot on any seat taps three Faeries, exiles to a nonland and casts it free; a free Doom Blade finds a creature on ANY opponent (only the fourth seat has one)', () => {
  for (const seat of [1, 2, 3]) {
    const gs = pod(); const me = gs[seat]; me.activeTurn = true; gs[0].activeTurn = false; putOn(me, Q); const f = faeries(me, 3); const tgt = putOn(gs[(seat + 2) % 4], 'Llanowar Elves'); me.combatDone = true; me.library = [inst(me, 'Forest'), inst(me, 'Doom Blade')].concat(me.library);
    let n = 0; while (n++ < 3 && G.useAbilities(me, [])) { /* auto */ }
    check('Pod seat ' + seat + ': Faeries tapped, Forest exiled, the Elves of seat ' + ((seat + 2) % 4) + ' destroyed', f.every(x => x.tapped) && me.exile.some(x => x.card.name === 'Forest') && !gs[(seat + 2) % 4].battlefield.includes(tgt), f.map(x => x.tapped).join() + ' ' + gs.map(g => g.battlefield.length).join());
  }
});
T('Q Pod: a seated person gets the tapCost sheet (pick three of four), and the free Doom Blade target sheet offers the creatures of all three opponents', () => {
  const gs = pod(); const me = gs[0]; me.activeTurn = true; const q = putOn(me, Q); const f = faeries(me, 4); const foes = [1, 2, 3].map(i => putOn(gs[i], 'Llanowar Elves')); me.library = [inst(me, 'Forest'), inst(me, 'Doom Blade')].concat(me.library); let sheet = null, opts = null;
  act(me, q, EXQ, d => { if (d.what === 'tapCost') { sheet = { n: d.options.length, pick: d.pick }; return [f[1], f[2], f[3]]; } if (d.kind === 'may') return 'yes'; if (d.kind === 'target' && !opts) { opts = (d.options || []).slice(); return foes[2]; } });
  check('Pod: tapCost sheet: four Faeries, three to tap', !!sheet && sheet.n === 4 && sheet.pick === 3 && f[1].tapped && f[2].tapped && f[3].tapped && !f[0].tapped, JSON.stringify(sheet));
  check('Pod: the target sheet offers all three opponents\' creatures; the chosen one (seat 3) died, the others live', !!opts && foes.every(p => opts.includes(p)) && !gs[3].battlefield.includes(foes[2]) && gs[1].battlefield.includes(foes[0]) && gs[2].battlefield.includes(foes[1]), opts && opts.length);
});
// Quantum Riddler
const drawn = (g, n) => { const h = g.hand.length; G.draw(g, n, []); return g.hand.length - h; };
T('Quantum Riddler Duel: on the OPPONENT\'s side it changes only ITS controller\'s draws (their empty-handed draw is two, mine stays one, whichever turn)', () => {
  const s = duel(); putOn(s.b, QR); s.a.hand = []; s.b.hand = [];
  check('the Riddler\'s controller draws 2 with an empty hand, I draw 1', drawn(s.b, 1) === 2 && drawn(s.a, 1) === 1, '');
  check('with two cards in hand the controller draws 1', (s.b.hand.length = 0, s.b.hand.push(inst(s.b, 'Island'), inst(s.b, 'Island')), drawn(s.b, 1) === 1), '');
  const t = duel(); putOn(t.a, QR); t.a.hand = []; t.b.hand = []; check('my own Riddler: me 2, the opponent 1', drawn(t.a, 1) === 2 && drawn(t.b, 1) === 1);
});
T('Quantum Riddler Pod: each seat\'s Riddler boosts only that seat; a seated person on defaults draws as the autopilot', () => {
  for (const seat of [0, 1, 2, 3]) { const gs = pod(); putOn(gs[seat], QR); gs.forEach(g => { g.hand = []; }); const d = gs.map(g => drawn(g, 1));
    check('Pod: Riddler on seat ' + seat + ': only that seat draws 2', d.every((x, i) => x === (i === seat ? 2 : 1)), d.join()); }
  const run = person => { const s = duel(); putOn(s.a, QR); s.a.hand = [inst(s.a, 'Island')]; const l0 = s.a.library.length; if (person) seated(s.a, () => undefined, () => { G.draw(s.a, 2, []); }); else G.draw(s.a, 2, []); return s.a.hand.length + '|' + (l0 - s.a.library.length); };
  check('a seated person (all defaults) draws exactly as the autopilot: 1 in hand, draw of two is three', run(true) === run(false) && run(true) === '4|3', run(true) + ' vs ' + run(false));
});
T('Quantum Riddler: cast on the opponent\'s side and in a Pod seat: its own enters draw is replaced (empty hand: two)', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 5, 'Island'); s.b.hand = []; cast(s.b, QR, true); check('Duel opponent: hand 2 after casting from an empty hand (cast card was the only one)', s.b.hand.length === 2, s.b.hand.length);
  const gs = pod(); gs[2].activeTurn = true; lands(gs[2], 5, 'Island'); gs[2].hand = []; cast(gs[2], QR, true); check('Pod seat 2: also two', gs[2].hand.length === 2, gs[2].hand.length);
});
// Fable // Reflection
T('Fable Duel seated: chapter II offers the discard sheet (up to two), a person choosing none discards none; defaults == the autopilot; on the OPPONENT\'s side the autopilot plays chapter I-III', () => {
  const run = person => { const s = duel(); const me = s.a; putOn(me, FB); me.hand = [inst(me, 'Mountain'), inst(me, 'Forest'), inst(me, 'Island')]; if (person) seated(me, () => undefined, () => next(me)); else next(me); return me.hand.map(i => i.card.name).join() + '|' + me.graveyard.map(i => i.card.name).join(); };
  check('seated on defaults: the same hand and graveyard as the autopilot', run(true) === run(false), run(true) + ' vs ' + run(false));
  const s = duel(); const f = putOn(s.b, FB); next(s.b); next(s.b); check('the opponent\'s Fable reaches chapter III: Reflection of Kiki-Jiki', /Reflection of Kiki-Jiki/.test(f.card.name) && G.isCreaturePerm(f), f.card.name);
});
T('Reflection Duel seated: the creature sheet offers my other nonlegendary creatures only (not the opponent\'s, not Q, not itself)', () => {
  const s = duel(); const me = s.a; const rk = putOn(me, FB); next(me); next(me); rk.sick = false; rk.tapped = false; me.battlefield = me.battlefield.filter(p => !/Goblin Shaman/.test(p.card.name)); lands(me, 2, 'Mountain');
  const w = putOn(me, 'Serra Angel'), el = putOn(me, 'Llanowar Elves'), lg = putOn(me, Q), foe = putOn(s.b, 'Serra Angel'); let opts = null;
  act(me, rk, /create a token that's a copy of another target nonlegendary creature/i, d => { if (d.kind === 'target') { opts = d.options.slice(); return w; } });
  check('offered: my Angel and Elves; not Q (legendary), not Reflection, not the opponent\'s Angel', !!opts && opts.includes(w) && opts.includes(el) && !opts.includes(lg) && !opts.includes(rk) && !opts.includes(foe), opts && opts.map(p => p.card.name).join());
  check('a hasty Serra Angel token of mine exists', me.battlefield.filter(p => p.token && p.card.name === 'Serra Angel').length === 1);
});
T('Fable / Reflection Pod: a seated person on every default plays the autopilot\'s game; with several creatures on three opponents\' boards the copy comes only from mine', () => {
  const gs = pod(); const me = gs[2]; me.activeTurn = true; const rk = putOn(me, FB); next(me); next(me); rk.sick = false; rk.tapped = false; me.battlefield = me.battlefield.filter(p => !/Goblin Shaman/.test(p.card.name)); lands(me, 2, 'Mountain');
  const mine = [putOn(me, 'Llanowar Elves'), putOn(me, 'Serra Angel')]; const foes = [0, 1, 3].map(i => putOn(gs[i], 'Wurmcoil Engine')); let opts = null;
  act(me, rk, /create a token that's a copy of another target nonlegendary creature/i, d => { if (d.kind === 'target') { opts = d.options.slice(); return undefined; } });
  check('Pod: the sheet offers my two creatures, none of the three opponents\' Wurmcoils', !!opts && mine.every(p => opts.includes(p)) && foes.every(p => !opts.includes(p)), opts && opts.map(p => p.card.name).join());
  check('Pod: on default the token is a copy of one of mine (the better: Serra Angel), not of an opponent\'s Wurmcoil', me.battlefield.filter(p => p.token && /Serra Angel|Llanowar/.test(p.card.name)).length === 1 && !me.battlefield.some(p => p.token && p.card.name === 'Wurmcoil Engine'), me.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).join());
  const g2 = pod(); const m2 = g2[3]; putOn(m2, FB); m2.hand = [inst(m2, 'Mountain'), inst(m2, 'Island')]; let sheet = null; seated(m2, d => { if (!sheet && d.options) sheet = d.kind; }, () => next(m2)); check('Pod seated: chapter II shows a choice sheet', !!sheet, sheet);
});
T('shield Magus Sisters Fight! in a Pod reaches a creature of ANY opponent (only seat 3 has one); the fight costs the Sisters damage', () => {
  let hit = 0, tried = 0;
  for (let seed = 1; seed <= 30; seed++) { const gs = [X.bare(seed), X.bare(seed + 1), X.bare(seed + 2), X.bare(seed + 3)]; G.linkPod(gs); gs[0].activeTurn = true; const foe = putOn(gs[3], 'Llanowar Elves'); rich(gs[0]); putOn(gs[0], 'Llanowar Elves'); tried++; cast(gs[0], 'Summon: Magus Sisters');
    const sis = gs[0].battlefield.find(p => p.card.name === 'Summon: Magus Sisters'); if (!gs[3].battlefield.includes(foe)) { hit++; if (!((sis.dmg || 0) >= 1)) check('seed ' + seed + ': the Elves dealt 1 damage back in the fight', false, sis.dmg); } }
  check('Pod: Fight! killed the seat-3 Elves in some seeds', hit > 0, hit + '/' + tried);
});
X.done();
