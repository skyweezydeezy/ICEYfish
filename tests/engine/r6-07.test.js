// R6-07: dice part 2. Cone of Cold's row 20 ("creatures your opponents control enter tapped until your next turn"), Gale's Redirection (exile target spell, roll a d20 + its mana
// value: 1-14 cast it with mana of any color, 15+ free, for as long as it stays exiled), Wand of Wonder (X from the d20, each opponent exiles to an instant or sorcery, cast up to X
// free), Journey to the Lost City (upkeep: exile four, d20: land / Wolf with counters / everything exiled with it, then sacrifice). Delina (already live) is re-checked in every mode.
// Chaos Dragon is NOT done (its "can't attack those players" lives in combat0, R6-01's file): see docs/agents/R6-07.md.
// Modes: Practice | Goldfish (G.simulate) | Duel auto (both seats) | Duel seated | Pod | Remote.
// Run: node tests/run.js r6-07
const X = require('./ct51-lib.js')(['Cone of Cold', 'Gale\'s Redirection', 'Wand of Wonder', 'Journey to the Lost City', 'Delina, Wild Mage', 'Chaos Dragon', 'Memnite', 'Lightning Bolt', 'Serra Angel', 'Wurmcoil Engine',
  'Counterspell', 'Plains', 'Island', 'Mountain', 'Forest', 'Murder', 'Opt']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length, names = X.names;
const roll = (g, v) => { g.rnd = () => v; };          // a d20 of 1 + floor(v * 20): 0 -> 1, 0.5 -> 11, 0.99 -> 20
const LOW = 0, MID = 0.5, HIGH = 0.99;
const same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);
const act = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(e => e.ok && (!re || re.test(e.label))); if (i < 0) throw new Error('no usable ability: ' + JSON.stringify(m.map(e => e.label + (e.ok ? '' : ' [' + e.why + ']')))); const ev = G.useAbility(g, p, i); G.flushLeaves(g, ev || []); return ev; };
const spells = g => g.hand.concat(g.graveyard, g.exile).filter(i => i.card.name === 'Lightning Bolt' || i.card.name === 'Opt').length;

T('coverage: every line of Cone of Cold, Gale\'s Redirection, Wand of Wonder and Journey to the Lost City is read (no ignored, no partial)', () => {
  const bad = [];
  for (const n of ['Cone of Cold', 'Gale\'s Redirection', 'Wand of Wonder', 'Journey to the Lost City']) for (const r of (X.by(n).a.coverage || [])) if (r.status === 'ignored' || r.status === 'partial') bad.push(n + ': ' + r.status + ' ' + r.text.slice(0, 40));
  check('no ignored or partial line', bad.length === 0, bad.join(' | '));
  check('Delina keeps its attack trigger', X.by('Delina, Wild Mage').a.triggers.some(t => t.fx.some(f => f.type === 'delina')));
});

// ---------------------------------------------------------------- Cone of Cold, row 20
T('Cone of Cold Duel auto: 20 makes the opponent\'s creatures (cast or tokens) enter tapped until my next turn; 10-19 does not; it ends when my next turn begins', () => {
  for (const [v, tapped] of [[LOW, false], [MID, false], [HIGH, true]]) { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); roll(s.a, v); X.cast(s.a, 'Cone of Cold', true);
    const p = G.enterWithTriggers(s.b, X.inst(s.b, 'Memnite'), {}, []); const mine = G.enterWithTriggers(s.a, X.inst(s.a, 'Memnite'), {}, []);
    check(`roll ${1 + Math.floor(v * 20)}: their new creature ${tapped ? 'enters tapped' : 'enters untapped'}, mine is untouched`, !!p.tapped === tapped && !mine.tapped, 'tapped ' + p.tapped); }
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); roll(s.a, HIGH); X.cast(s.a, 'Cone of Cold', true);
  s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 3, 'Plains'); s.b.hand.push(X.inst(s.b, 'Serra Angel')); const r = X.cast(s.b, 'Memnite', true);
  check('a Memnite they CAST enters tapped', r && s.b.battlefield.some(q => q.card.name === 'Memnite' && q.tapped), names(s.b));
  const t = G.enterWithTriggers(s.b, X.inst(s.b, 'Memnite'), {}, []); check('still tapped on their own turn', t.tapped);
  G.beginTurn(s.a);
  const u = G.enterWithTriggers(s.b, X.inst(s.b, 'Memnite'), {}, []); check('my next turn begins: their creatures enter untapped again', !u.tapped && !s.a.coneOn);
});
T('Cone of Cold with the OPPONENT as the caster (their seat), Duel seated defaults, Pod (every opponent), Practice', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 4, 'Island'); roll(s.b, HIGH); X.cast(s.b, 'Cone of Cold', true);
  const p = G.enterWithTriggers(s.a, X.inst(s.a, 'Memnite'), {}, []), q = G.enterWithTriggers(s.b, X.inst(s.b, 'Memnite'), {}, []);
  check('their Cone: MY creature enters tapped, theirs does not', p.tapped && !q.tapped);
  const a = duel(), b = duel(); for (const x of [a, b]) { x.a.activeTurn = true; lands(x.a, 4, 'Island'); putOn(x.b, 'Wurmcoil Engine'); roll(x.a, HIGH); } X.cast(a.a, 'Cone of Cold', true); X.seated(b.a, null, () => X.cast(b.a, 'Cone of Cold', true));
  check('seated, defaults: the same game (D.dump) and the flag is set', same(a, b) && b.a.coneOn === true);
  const gs = pod(); lands(gs[0], 4, 'Island'); roll(gs[0], HIGH); X.cast(gs[0], 'Cone of Cold', true);
  check('pod: creatures entering under ALL three opponents enter tapped; mine does not', gs.slice(1).every(x => G.enterWithTriggers(x, X.inst(x, 'Memnite'), {}, []).tapped) && !G.enterWithTriggers(gs[0], X.inst(gs[0], 'Memnite'), {}, []).tapped);
  const g = X.bare(5); g.activeTurn = true; lands(g, 4, 'Island'); roll(g, HIGH); let ok = true; try { X.cast(g, 'Cone of Cold', true); } catch (e) { ok = false; } check('practice: no opponent, no error', ok);
});

// ---------------------------------------------------------------- Gale's Redirection
const galeScene = (v, seat) => { const s = duel(), me = seat === 'b' ? s.b : s.a, they = seat === 'b' ? s.a : s.b; they.activeTurn = true; me.activeTurn = false; lands(they, 5, 'Plains'); lands(me, 5, 'Island'); me.hand.push(X.inst(me, 'Gale\'s Redirection')); roll(me, v); s.me = me; s.they = they; return s; };
T('Gale\'s Redirection Duel auto (both seats): the spell is exiled; 1-14 (roll + mana value) its exiler may cast it with any mana, 15+ free; the exiler\'s hand holds it with that permission', () => {
  for (const seat of ['a', 'b']) for (const [v, free] of [[LOW, false], [0.5, true], [HIGH, true]]) { const s = galeScene(v, seat); const r = X.cast(s.they, 'Serra Angel', true);
    const c = s.me.hand.find(i => i.card.name === 'Serra Angel');
    check(`seat ${seat}, roll ${1 + Math.floor(v * 20)} + 5: Serra Angel exiled by Gale's, now castable by its exiler (${free ? 'free' : 'any mana'})`, !!c && !!c.freeCast === free && !!c.anyMana === !free && c.permUntil === 'remains' && !on(s.they, 'Serra Angel') && X.inGy(s.me, 'Gale\'s Redirection'), r.ev.map(e => e.text).filter(Boolean).slice(-2).join(' / '));
    if (c) { s.me.battlefield.forEach(q => { q.tapped = false; }); const lib0 = s.me.hand.length; const ce = G.castCard(s.me, c, false) || []; G.sba(s.me, ce); check(`seat ${seat}, roll ${1 + Math.floor(v * 20)}: the exiled Angel is cast and enters under the exiler's control`, on(s.me, 'Serra Angel') && !s.me.hand.includes(c), names(s.me) + ' hand ' + lib0); } }
});
T('Gale\'s Redirection: a spell whose roll + mana value reaches 15 is free even with a low roll (mana value counts)', () => {
  const s = galeScene(0.45, 'a'); X.cast(s.they, 'Wurmcoil Engine', true);   // roll 10 + mana value 6 = 16: free
  const c = s.me.hand.find(i => i.card.name === 'Wurmcoil Engine'); check('10 + 6 = 16: free', !!c && c.freeCast === true);
  const t = galeScene(0.2, 'a'); X.cast(t.they, 'Wurmcoil Engine', true);   // roll 5 + 6 = 11: any mana
  const d = t.me.hand.find(i => i.card.name === 'Wurmcoil Engine'); check('5 + 6 = 11: any mana, not free', !!d && d.freeCast === false && d.anyMana === true);
});
T('Gale\'s Redirection Duel seated: the counter sheet offers it (and Cancel lets the spell resolve); defaults play the autopilot\'s game; Pod (every opponent\'s spell)', () => {
  const a = galeScene(MID, 'a'), b = galeScene(MID, 'a'); X.cast(a.they, 'Serra Angel', true); const qs = X.seated(b.me, null, () => X.cast(b.they, 'Serra Angel', true));
  const q = qs.find(x => x.d.kind === 'counter');
  check('the counter sheet is asked, its options are legal ways (Gale\'s Redirection)', !!q && q.d.options.some(o => o.c && o.c.card.name === 'Gale\'s Redirection') && q.d.options.every(o => o.c && /Gale/.test(o.c.card.name) || o.how === 'respond' || o.how === 'ability'), q ? q.d.options.map(o => o.how).join() : 'not asked');
  check('defaults: the same game (D.dump)', same(a, b));
  const c = galeScene(MID, 'a'); X.seated(c.me, d => d.kind === 'counter' ? null : undefined, () => X.cast(c.they, 'Serra Angel', true));
  check('Cancel (no counter): the Angel resolves for its caster, Gale\'s stays in hand', on(c.they, 'Serra Angel') && c.me.hand.some(i => i.card.name === 'Gale\'s Redirection'), names(c.they));
  const pk = pod(); for (const k of [1, 2, 3].filter(k => pk[k].opp === pk[0])) { const gs = pod(); for (const x of gs) lands(x, 5, 'Plains'); lands(gs[0], 5, 'Island'); gs[0].hand.push(X.inst(gs[0], 'Gale\'s Redirection')); roll(gs[0], HIGH); gs[k].activeTurn = true; gs[0].activeTurn = false; X.cast(gs[k], 'Serra Angel', true);
    check(`pod: the spell of opponent ${k} is exiled and mine to cast`, !on(gs[k], 'Serra Angel') && gs[0].hand.some(i => i.card.name === 'Serra Angel' && i.freeCast), gs.map(names).join(' | ')); }
  const g = X.bare(5); g.activeTurn = true; lands(g, 5, 'Island'); let ok = true; try { X.cast(g, 'Gale\'s Redirection', true); } catch (e) { ok = false; } check('practice: no spell to exile, no error', ok);
});

// ---------------------------------------------------------------- Wand of Wonder
const wandScene = v => { const s = duel(); s.a.activeTurn = true; lands(s.a, 5, 'Mountain'); s.w = putOn(s.a, 'Wand of Wonder'); roll(s.a, v);
  s.b.library = [X.inst(s.b, 'Memnite'), X.inst(s.b, 'Memnite'), X.inst(s.b, 'Lightning Bolt')].concat(s.b.library.filter(i => !/Lightning Bolt|Opt/.test(i.card.name)).slice(0, 20)); return s; };
T('Wand of Wonder Duel auto: exiles to the first instant or sorcery, shuffles the rest back, casts it free (X is one on a low roll)', () => {
  const s = wandScene(LOW), n0 = s.b.library.length, l0 = s.b.life; act(s.a, s.w);
  check('the Bolt was cast free (their life 40 -> 37), and sits in its owner\'s graveyard', s.b.life === l0 - 3 && X.inGy(s.b, 'Lightning Bolt'), 'life ' + s.b.life);
  check('the two Memnites were shuffled back: their library lost only the Bolt', s.b.library.length === n0 - 1 && s.b.exile.length === 0 && s.a.battlefield.filter(q => q.asLand && q.tapped).length === 4, `lib ${n0} -> ${s.b.library.length}, exile ${s.b.exile.length}`);
  check('the wand is tapped and {4} was paid', s.w.tapped);
});
T('Wand of Wonder with the OPPONENT controlling it (their seat), Duel seated (asked, Cancel declines), defaults, Practice', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 5, 'Mountain'); const w = putOn(s.b, 'Wand of Wonder'); roll(s.b, HIGH); s.a.library.unshift(X.inst(s.a, 'Lightning Bolt')); const l0 = s.a.life; act(s.b, w);
  check('their Wand: my library was exiled from, the Bolt hit ME', s.a.life === l0 - 3 && X.inGy(s.a, 'Lightning Bolt'), 'life ' + s.a.life);
  const a = wandScene(MID), b = wandScene(MID); act(a.a, a.w); const qs = X.seated(b.a, null, () => act(b.a, b.w));
  const q = qs.find(x => x.d.kind === 'protect');
  check('a person is asked whether to cast the exiled spell (a yes/no sheet naming it)', !!q && /Lightning Bolt/.test(JSON.stringify(q.d.why || q.d.options || q.d)), q ? JSON.stringify(q.d.options) : 'not asked');
  check('defaults: the same game (D.dump)', same(a, b));
  const c = wandScene(MID), c0 = c.b.life; X.seated(c.a, d => d.kind === 'protect' ? null : undefined, () => act(c.a, c.w));
  check('declined: the Bolt stays exiled (not cast), their life is untouched, the rest was shuffled back', c.b.life === c0 && c.b.exile.some(i => i.card.name === 'Lightning Bolt') && c.b.library.every(i => i.card.name !== 'Lightning Bolt'), 'life ' + c.b.life);
  const g = X.bare(5); g.activeTurn = true; lands(g, 5, 'Mountain'); const q2 = putOn(g, 'Wand of Wonder'); roll(g, MID); let ok = true; try { act(g, q2); } catch (e) { ok = false; } check('practice: no opponent, no error', ok);
});
T('Wand of Wonder Pod: every opponent exiles (X = 1, 2, 3 on rolls 1-9, 10-19, 20): up to X free spells from among them', () => {
  for (const [v, x] of [[LOW, 1], [MID, 2], [HIGH, 3]]) { const gs = pod(); lands(gs[0], 5, 'Mountain'); const w = putOn(gs[0], 'Wand of Wonder'); roll(gs[0], v);
    gs.slice(1).forEach(o => { o.library = [X.inst(o, 'Memnite'), X.inst(o, 'Lightning Bolt')].concat(o.library.filter(i => !/Lightning Bolt|Opt/.test(i.card.name)).slice(0, 15)); });
    const lives = gs.slice(1).map(o => o.life); act(gs[0], w);
    const cast = gs.slice(1).filter((o, i) => X.inGy(o, 'Lightning Bolt')).length, left = gs.slice(1).filter(o => o.exile.some(i => i.card.name === 'Lightning Bolt')).length;
    check(`roll ${1 + Math.floor(v * 20)}: all three exiled a Bolt; ${x} cast, ${3 - x} stay exiled`, cast === x && left === 3 - x && gs.slice(1).every(o => !o.library.some(i => i.card.name === 'Lightning Bolt')), `cast ${cast} left ${left} lives ${gs.slice(1).map(o => o.life)} from ${lives}`); }
});

// ---------------------------------------------------------------- Journey to the Lost City
const journey = (v, lib, mk) => { const s = duel(); s.a.activeTurn = true; const j = putOn(s.a, 'Journey to the Lost City'); roll(s.a, v); s.a.library = lib.map(n => X.inst(s.a, n)).concat(s.a.library.slice(0, 20)); s.j = j; if (mk) mk(s); return s; };
const upkeep = g => { const ev = G.beginTurn(g) || []; return ev; };
T('Journey to the Lost City Duel auto: 1-9 a land from among the four enters; 10-19 a 2/2 Wolf with a +1/+1 counter per creature card; 20 everything exiled with it enters and it is sacrificed', () => {
  const lo = journey(LOW, ['Island', 'Memnite', 'Serra Angel', 'Plains']); upkeep(lo.a);
  check('1-9: a land entered (one of them), the other three stay exiled', lo.a.battlefield.filter(q => q.asLand).length === 1 && lo.a.exile.length === 3 && on(lo.a, 'Journey to the Lost City'), names(lo.a) + ' exile ' + lo.a.exile.length);
  const mid = journey(MID, ['Island', 'Memnite', 'Serra Angel', 'Plains']); upkeep(mid.a); const w = mid.a.battlefield.find(q => q.card.name === 'Wolf');
  check('10-19: a Wolf token with two +1/+1 counters (Memnite and Serra Angel are creature cards)', !!w && w.token && w.counters === 2 && mid.a.exile.length === 4, w ? 'counters ' + w.counters : names(mid.a));
  const hi = journey(HIGH, ['Island', 'Memnite', 'Serra Angel', 'Plains']); upkeep(hi.a);
  check('20: all four permanent cards entered, Journey is sacrificed (gone), nothing is left exiled', ['Island', 'Memnite', 'Serra Angel', 'Plains'].every(n => on(hi.a, n)) && !on(hi.a, 'Journey to the Lost City') && hi.a.exile.length === 0, names(hi.a));
  const none = journey(LOW, ['Memnite', 'Serra Angel', 'Murder', 'Opt']); upkeep(none.a);
  check('1-9 with no land among them: nothing enters, the cards stay exiled', none.a.battlefield.filter(q => q.asLand).length === 0 && none.a.exile.length === 4);
  const keep = journey(HIGH, ['Island', 'Memnite', 'Murder', 'Opt'], s => { const c = X.inst(s.a, 'Plains'); c.exiledWith = s.j.iid; s.a.exile.push(c); }); upkeep(keep.a);
  check('20: a card exiled with it by an EARLIER upkeep also enters; non-permanent cards stay exiled', on(keep.a, 'Plains') && keep.a.exile.map(i => i.card.name).sort().join() === 'Murder,Opt', names(keep.a) + ' / ' + keep.a.exile.map(i => i.card.name));
});
T('Journey to the Lost City: the opponent\'s Journey (their seat), Duel seated (land sheet, legal options, defaults), Pod, Practice', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; putOn(s.b, 'Journey to the Lost City'); roll(s.b, MID); s.b.library = ['Memnite', 'Island'].map(n => X.inst(s.b, n)).concat(s.b.library.slice(0, 10)); upkeep(s.b);
  check('their Journey (10-19): THEY get the Wolf with one counter, I get nothing', s.b.battlefield.some(q => q.card.name === 'Wolf' && q.counters === 1) && !s.a.battlefield.some(q => q.token));
  const mk = () => journey(LOW, ['Island', 'Plains', 'Memnite', 'Murder']), a = mk(), b = mk(); upkeep(a.a); const qs = X.seated(b.a, null, () => upkeep(b.a));
  const q = qs.find(x => x.d.kind === 'target' && x.d.dest === 'battlefield');
  check('two lands among them: a person is asked, only the two land cards', !!q && q.d.options.length === 2 && q.d.options.every(o => o.card.a.isLand), q ? q.d.options.map(o => o.card.name).join() : 'not asked');
  check('defaults: the same game (D.dump)', same(a, b));
  const c = mk(); X.seated(c.a, d => d.kind === 'target' && d.dest === 'battlefield' ? d.options.find(o => o.card.name === 'Plains') : undefined, () => upkeep(c.a));
  check('a person who takes the Plains gets the Plains', on(c.a, 'Plains') && !on(c.a, 'Island'));
  const gs = pod(); gs.forEach((x, i) => { x.turn = 6 - i; }); putOn(gs[0], 'Journey to the Lost City'); roll(gs[0], HIGH); gs[0].library = ['Island', 'Memnite'].map(n => X.inst(gs[0], n)).concat(gs[0].library.slice(0, 10)); const lib1 = gs[1].library.length; upkeep(gs[0]);
  check('pod: all my exiled permanents entered, the opponents\' libraries are untouched', on(gs[0], 'Island') && on(gs[0], 'Memnite') && gs[1].library.length === lib1 && !on(gs[0], 'Journey to the Lost City'));
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Journey to the Lost City'); roll(g, MID); g.library = ['Memnite', 'Island'].map(n => X.inst(g, n)).concat(g.library.slice(0, 10)); let ok = true; try { upkeep(g); } catch (e) { ok = false; }
  check('practice: no opponent needed, the Wolf comes', ok && g.battlefield.some(q => q.card.name === 'Wolf'));
});

// ---------------------------------------------------------------- Delina (already live): a copy of my best other creature attacks; 15-20 rolls again
T('Delina: the attack trigger makes a tapped, attacking token copy that is exiled at end of combat (Duel, Pod, Practice)', () => {
  const run = gs => { const d = putOn(gs[0], 'Delina, Wild Mage'); putOn(gs[0], 'Wurmcoil Engine'); roll(gs[0], LOW); G.applyEffects(gs[0], d.card.a.triggers.find(t => t.kinds.includes('attack')).fx, d, [], null); return gs; };
  const s = duel(); s.a.activeTurn = true; run([s.a, s.b]); const t = s.a.battlefield.filter(q => q.token && q.card.name === 'Wurmcoil Engine');
  check('Duel: one token copy of the Wurmcoil, attacking, exiled at end of combat', t.length === 1 && t[0].attacking && t[0].exileEoc, names(s.a));
  const h = duel(); h.a.activeTurn = true; const d2 = putOn(h.a, 'Delina, Wild Mage'); putOn(h.a, 'Wurmcoil Engine'); roll(h.a, HIGH); G.applyEffects(h.a, d2.card.a.triggers.find(t => t.kinds.includes('attack')).fx, d2, [], null);
  check('15-20: rolls again (up to five tokens with a fixed 20)', h.a.battlefield.filter(q => q.token && q.card.name === 'Wurmcoil Engine').length >= 2);
  const gs = run(pod()); check('Pod: the token attacks', gs[0].battlefield.some(q => q.token && q.attacking));
  const g = X.bare(5); g.activeTurn = true; run([g]); check('Practice: no error, a token', g.battlefield.some(q => q.token));
});

// ---------------------------------------------------------------- Goldfish, Duel auto and Pod games with the cards in the deck
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 3; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const cases = [
    ['Wand of Wonder', () => { const s = wandScene(MID); return { gs: [s.a, s.b], w: s.w }; }, gs => { act(gs[0], gs[0].battlefield.find(p => p.card.name === 'Wand of Wonder')); }, g => g[1].life === 37, () => 'auto'],
    ['Gale\'s Redirection', () => { const s = galeScene(MID, 'a'); return { gs: [s.a, s.b] }; }, gs => { X.cast(gs[1], 'Serra Angel', true); }, g => g[0].hand.some(i => i.card.name === 'Serra Angel') && !g[1].battlefield.some(p => p.card.name === 'Serra Angel'), () => 'auto'],
    ['Journey to the Lost City', () => { const s = journey(LOW, ['Island', 'Plains', 'Memnite', 'Murder']); return { gs: [s.a, s.b] }; }, gs => { G.beginTurn(gs[0]); }, g => g[0].battlefield.filter(p => p.asLand).length === 1, q => q.kind === 'target' && q.options && q.options.length ? q.options[0] : 'auto'],
  ];
  for (const [n, mk, run, ok, ans] of cases) {
    try {
      const r = await remote(mk, run, ans);
      const g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices', ok(g) && ok(r.devs[1].gs), g.map(g1 => g1.life + ' ' + names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
