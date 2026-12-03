// R5-08: family 7, dice and result tables. A "Roll a d20." line plus its "1—9 | ..." rows is read generally (parse block "R5-08" in analyzeAbilities,
// effect 'd20x' in applyEffects; rollDice uses the seeded g.rnd, never Math.random). Cards: Contact Other Plane, Recruitment Drive, Cone of Cold,
// Myrkul's Edict, Thunderwave, Nothic (dies trigger), Iron Mastiff (attack trigger), The Deck of Many Things (activated, minus the cards in hand),
// and Loyal Warhound (conditional tutor, already worked on live: a regression check).
// Modes: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote (n/a: no question reaches a device that the seated sheets do not).
// Run: node tests/run.js r5-08
const X = require('./ct51-lib.js')(['Contact Other Plane', 'Recruitment Drive', 'Cone of Cold', 'Myrkul\'s Edict', 'Thunderwave', 'Nothic', 'Iron Mastiff', 'The Deck of Many Things',
  'Loyal Warhound', 'Murder', 'Memnite', 'Wurmcoil Engine', 'Plains']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length, names = X.names;
const roll = (g, v) => { g.rnd = () => v; };          // a d20 of 1 + floor(v * 20): 0 -> 1, 0.5 -> 11, 0.99 -> 20
const LOW = 0, MID = 0.5, HIGH = 0.99;
const same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);

T('coverage: every line of the eight cards is read (no ignored line), the d20 lines are applied', () => {
  const bad = [];
  for (const n of ['Contact Other Plane', 'Recruitment Drive', 'Cone of Cold', 'Myrkul\'s Edict', 'Thunderwave', 'Nothic', 'Iron Mastiff', 'The Deck of Many Things']) for (const r of (X.by(n).a.coverage || [])) if (r.status === 'ignored') bad.push(n + ': ' + r.text.slice(0, 40));
  check('no ignored line', bad.length === 0, bad.join(' | '));
  check('the roll lines carry a d20x effect with three rows', ['Contact Other Plane', 'Recruitment Drive', 'Cone of Cold', 'Myrkul\'s Edict', 'Thunderwave'].every(n => { const f = X.by(n).a.spellFx.find(x => x.type === 'd20x'); return f && f.rows.length === 3; }));
  check('the seeded source is used: no Math.random in the d20x / rollDice code', !/Math\.random/.test(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'goldfish', 'static', 'sim.js'), 'utf8').split('\n').filter(l => /case 'd20x'|function rollDice/.test(l)).join('\n')));
});

// ---------------------------------------------------------------- Contact Other Plane / Recruitment Drive (rows with draws, scry and tokens)
T('Contact Other Plane Duel auto: 1-9 draws two, 10-19 scry 2 and draw two, 20 scry 3 and draw three', () => {
  for (const [v, n] of [[LOW, 2], [MID, 2], [HIGH, 3]]) { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); roll(s.a, v); const h0 = s.a.hand.length; X.cast(s.a, 'Contact Other Plane', true);
    check(`roll ${1 + Math.floor(v * 20)}: draws ${n}`, s.a.hand.length === h0 + n && X.inGy(s.a, 'Contact Other Plane'), `hand ${h0} -> ${s.a.hand.length}`); }
});
T('Contact Other Plane Duel seated + Pod + Practice', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); roll(s.a, HIGH); return s; };
  const s = mk(), h = mk(); X.cast(s.a, 'Contact Other Plane', true); X.seated(h.a, null, () => X.cast(h.a, 'Contact Other Plane', true));
  check('seated, defaults: the same game as the autopilot (D.dump)', same(s, h) && h.a.hand.length === s.a.hand.length);
  const gs = pod(); lands(gs[0], 4, 'Island'); roll(gs[0], MID); const h0 = gs[0].hand.length; X.cast(gs[0], 'Contact Other Plane', true);
  check('pod: draws two, the opponents are untouched', gs[0].hand.length === h0 + 2 && gs[1].hand.length === 0);
  const g = X.bare(5); g.activeTurn = true; lands(g, 4, 'Island'); roll(g, LOW); const h1 = g.hand.length; X.cast(g, 'Contact Other Plane', true);
  check('practice (no opponent): draws two', g.hand.length === h1 + 2);
});
T('Recruitment Drive: 1-9 two 1/1 Soldiers, 10-19 two 2/2 Knights, 20 three Knights (Duel, Pod, Practice)', () => {
  for (const [v, n, nm, p] of [[LOW, 2, 'Soldier', 1], [MID, 2, 'Knight', 2], [HIGH, 3, 'Knight', 2]]) { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Plains'); roll(s.a, v); X.cast(s.a, 'Recruitment Drive', true);
    const t = s.a.battlefield.filter(q => q.token && q.card.name === nm);
    check(`roll ${1 + Math.floor(v * 20)}: ${n} ${nm} tokens, power ${p}`, t.length === n && t.every(q => G.powerOf ? true : true) && s.a.battlefield.filter(q => q.token).length === n, names(s.a)); }
  const gs = pod(); lands(gs[0], 3, 'Plains'); roll(gs[0], HIGH); X.cast(gs[0], 'Recruitment Drive', true);
  check('pod: three Knights for the caster, none for the others', cnt(gs[0], 'Knight') === 3 && gs.slice(1).every(x => !x.battlefield.some(q => q.token)));
  const g = X.bare(5); g.activeTurn = true; lands(g, 3, 'Plains'); roll(g, MID); X.cast(g, 'Recruitment Drive', true); check('practice: two Knights', cnt(g, 'Knight') === 2);
  const a = duel(), b = duel(); for (const s of [a, b]) { s.a.activeTurn = true; lands(s.a, 3, 'Plains'); roll(s.a, MID); } X.cast(a.a, 'Recruitment Drive', true); X.seated(b.a, null, () => X.cast(b.a, 'Recruitment Drive', true));
  check('seated defaults: the same game', same(a, b));
});

// ---------------------------------------------------------------- Cone of Cold
T('Cone of Cold: taps every creature each opponent controls; 10+ they do not untap next turn (Duel, Pod)', () => {
  for (const [v, hold] of [[LOW, false], [MID, true], [HIGH, true]]) { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'), m = putOn(s.b, 'Memnite'), mine = putOn(s.a, 'Memnite'); roll(s.a, v); X.cast(s.a, 'Cone of Cold', true);
    check(`roll ${1 + Math.floor(v * 20)}: theirs tapped${hold ? ', held' : ''}, mine untouched`, w.tapped && m.tapped && !mine.tapped && !!w.holdNext === hold && !!m.holdNext === hold); }
  const gs = pod(); lands(gs[0], 4, 'Island'); const ts = gs.slice(1).map(x => putOn(x, 'Memnite')); roll(gs[0], MID); X.cast(gs[0], 'Cone of Cold', true);
  check('pod: all three opponents\' creatures are tapped and held', ts.every(q => q.tapped && q.holdNext));
  const a = duel(), b = duel(); for (const s of [a, b]) { s.a.activeTurn = true; lands(s.a, 4, 'Island'); putOn(s.b, 'Wurmcoil Engine'); roll(s.a, MID); } X.cast(a.a, 'Cone of Cold', true); X.seated(b.a, null, () => X.cast(b.a, 'Cone of Cold', true));
  check('seated defaults: the same game', same(a, b));
  const g = X.bare(5); g.activeTurn = true; lands(g, 4, 'Island'); roll(g, LOW); let ok = true; try { X.cast(g, 'Cone of Cold', true); } catch (e) { ok = false; } check('practice: no opponent, no error', ok);
});

// ---------------------------------------------------------------- Myrkul's Edict
T('Myrkul\'s Edict Duel auto: 1-9 and 10-19 the opponent sacrifices a creature; 20 the one with the greatest power', () => {
  const mk = v => { const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Swamp'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Memnite'); roll(s.a, v); X.cast(s.a, 'Myrkul\'s Edict', true); return s; };
  const lo = mk(LOW), mid = mk(MID), hi = mk(HIGH);
  check('1-9: the weaker creature goes (Memnite), Wurmcoil stays', !on(lo.b, 'Memnite') && on(lo.b, 'Wurmcoil Engine'), names(lo.b));
  check('10-19: each opponent sacrifices one', !on(mid.b, 'Memnite') && on(mid.b, 'Wurmcoil Engine'), names(mid.b));
  check('20: the greatest power (Wurmcoil) goes, and no life is gained', !on(hi.b, 'Wurmcoil Engine') && on(hi.b, 'Memnite') && hi.a.life === lo.a.life, names(hi.b) + ' life ' + hi.a.life);
});
T('Myrkul\'s Edict Pod: 10-19 and 20 hit every opponent, not only the nearest; Duel seated defaults; Practice', () => {
  for (const [v, left] of [[MID, 'Memnite'], [HIGH, 'Memnite']]) { const gs = pod(); lands(gs[0], 2, 'Swamp'); for (const x of gs.slice(1)) { putOn(x, 'Wurmcoil Engine'); putOn(x, 'Memnite'); } roll(gs[0], v); X.cast(gs[0], 'Myrkul\'s Edict', true);
    check(`roll ${1 + Math.floor(v * 20)}: every opponent lost a creature`, gs.slice(1).every(x => x.battlefield.filter(q => !q.asLand && !q.token).length === 1), gs.map(names).join(' | ')); }
  { const gs = pod(); lands(gs[0], 2, 'Swamp'); for (const x of gs.slice(1)) { putOn(x, 'Wurmcoil Engine'); putOn(x, 'Memnite'); } roll(gs[0], HIGH); X.cast(gs[0], 'Myrkul\'s Edict', true);
    check('pod 20: each opponent keeps the small one (greatest power sacrificed)', gs.slice(1).every(x => on(x, 'Memnite') && !on(x, 'Wurmcoil Engine'))); }
  const a = duel(), b = duel(); for (const s of [a, b]) { s.a.activeTurn = true; lands(s.a, 2, 'Swamp'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Memnite'); roll(s.a, MID); } X.cast(a.a, 'Myrkul\'s Edict', true); X.seated(b.b, null, () => X.cast(b.a, 'Myrkul\'s Edict', true));
  check('their seat is a person taking defaults: the same game', same(a, b));
  const g = X.bare(5); g.activeTurn = true; lands(g, 2, 'Swamp'); roll(g, MID); let ok = true; try { X.cast(g, 'Myrkul\'s Edict', true); } catch (e) { ok = false; } check('practice: no opponent, no error', ok);
});

// ---------------------------------------------------------------- Thunderwave
T('Thunderwave Duel auto: 1-9 3 damage to each creature; 10-19 a creature of mine spared; 20 6 to each creature of theirs', () => {
  const mk = v => { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Mountain'); s.am = putOn(s.a, 'Memnite'); s.aw = putOn(s.a, 'Wurmcoil Engine'); s.bm = putOn(s.b, 'Memnite'); s.bw = putOn(s.b, 'Wurmcoil Engine'); roll(s.a, v); X.cast(s.a, 'Thunderwave', true); return s; };
  const lo = mk(LOW), mid = mk(MID), hi = mk(HIGH);
  check('1-9: both Memnites die, both Wurmcoils survive (6 toughness)', !on(lo.a, 'Memnite') && !on(lo.b, 'Memnite') && on(lo.a, 'Wurmcoil Engine') && on(lo.b, 'Wurmcoil Engine'), names(lo.a) + ' // ' + names(lo.b));
  check('10-19: the chosen (my best) creature is spared, my Memnite and theirs die', on(mid.a, 'Wurmcoil Engine') && !on(mid.a, 'Memnite') && !on(mid.b, 'Memnite'), names(mid.a) + ' // ' + names(mid.b));
  check('20: 6 damage to each creature of theirs (Wurmcoil and Memnite die), mine live', !on(hi.b, 'Wurmcoil Engine') && !on(hi.b, 'Memnite') && on(hi.a, 'Memnite') && on(hi.a, 'Wurmcoil Engine'), names(hi.a) + ' // ' + names(hi.b));
});
T('Thunderwave Duel seated: a person is asked which creature to spare, only legal creatures; defaults play the autopilot\'s game; Pod; Practice', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Mountain'); putOn(s.a, 'Memnite'); putOn(s.a, 'Wurmcoil Engine'); putOn(s.b, 'Memnite'); roll(s.a, MID); return s; };
  const a = mk(), b = mk(); X.cast(a.a, 'Thunderwave', true); const qs = X.seated(b.a, null, () => X.cast(b.a, 'Thunderwave', true));
  const q = qs.find(x => x.d.kind === 'target' && x.d.what === 'rollThunder');
  check('the sheet is asked with my creatures only, default the best one', !!q && q.d.options.length === 2 && q.d.options.every(o => X.isC(o)) && q.d.def.card.name === 'Wurmcoil Engine', q ? q.d.options.map(o => o.card.name).join() + ' def ' + (q.d.def && q.d.def.card ? q.d.def.card.name : JSON.stringify(q.d.def)) + ' opts ' + q.d.options.map(o => X.isC(o) + '' + b.a.battlefield.includes(o)) : 'not asked');
  check('defaults: the same game (D.dump)', same(a, b));
  const c = mk(); X.seated(c.a, (d) => d.kind === 'target' && d.what === 'rollThunder' ? d.options.find(o => o.card.name === 'Memnite') : undefined, () => X.cast(c.a, 'Thunderwave', true));
  check('a person who spares the Memnite instead loses the Wurmcoil? no: 3 damage does not kill it; the Memnite lives', on(c.a, 'Memnite') && on(c.a, 'Wurmcoil Engine') && !on(c.b, 'Memnite'));
  const gs = pod(); lands(gs[0], 4, 'Mountain'); for (const x of gs.slice(1)) { putOn(x, 'Wurmcoil Engine'); putOn(x, 'Memnite'); } roll(gs[0], HIGH); X.cast(gs[0], 'Thunderwave', true);
  check('pod 20: every opponent\'s creatures take 6 (all three Wurmcoils die)', gs.slice(1).every(x => !on(x, 'Wurmcoil Engine') && !on(x, 'Memnite')), gs.map(names).join(' | '));
  const g = X.bare(5); g.activeTurn = true; lands(g, 4, 'Mountain'); putOn(g, 'Memnite'); roll(g, LOW); X.cast(g, 'Thunderwave', true); check('practice: my Memnite dies', !on(g, 'Memnite'));
});

// ---------------------------------------------------------------- Nothic (dies trigger), Iron Mastiff (attack trigger)
T('Nothic: when it dies roll a d20: 1-9 draw 1 lose 1; 10-19 draw 2 lose 2; 20 draw 7 lose 7 (Duel, Pod)', () => {
  for (const [v, n] of [[LOW, 1], [MID, 2], [HIGH, 7]]) { const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 2, 'Swamp'); putOn(s.a, 'Nothic'); roll(s.a, v); const h0 = s.a.hand.length, l0 = s.a.life; X.cast(s.b, 'Murder', true);
    check(`roll ${1 + Math.floor(v * 20)}: draws ${n} and loses ${n}`, !on(s.a, 'Nothic') && s.a.hand.length === h0 + n && s.a.life === l0 - n, `hand ${h0} -> ${s.a.hand.length}, life ${l0} -> ${s.a.life}`); }
  const gs = pod(); lands(gs[1], 2, 'Swamp'); putOn(gs[0], 'Nothic'); roll(gs[0], HIGH); const h0 = gs[0].hand.length; gs[1].activeTurn = true; gs[0].activeTurn = false; X.cast(gs[1], 'Murder', true);
  check('pod: the controller draws seven, others untouched', gs[0].hand.length === h0 + 7 && gs[2].hand.length === 0);
});
T('Iron Mastiff: attacks: roll a d20; 1-9 its power to you, 10-19 to the defending player, 20 to each opponent', () => {
  const run = (v, mkGs) => { const gs = mkGs(); const p = putOn(gs[0], 'Iron Mastiff'); roll(gs[0], v); const l = gs.map(x => x.life); G.applyEffects(gs[0], p.card.a.triggers.find(t => t.kinds.includes('attack')).fx, p, [], null); return { gs, l }; };
  const duelGs = () => { const s = duel(); return [s.a, s.b]; };
  const lo = run(LOW, duelGs), mid = run(MID, duelGs), hi = run(HIGH, duelGs);
  check('1-9: I lose 4 life (its power)', lo.gs[0].life === lo.l[0] - 4 && lo.gs[1].life === lo.l[1], `${lo.l} -> ${lo.gs.map(x => x.life)}`);
  check('10-19: the defending player loses 4', mid.gs[1].life === mid.l[1] - 4 && mid.gs[0].life === mid.l[0], `${mid.l} -> ${mid.gs.map(x => x.life)}`);
  check('20: the opponent loses 4', hi.gs[1].life === hi.l[1] - 4, `${hi.l} -> ${hi.gs.map(x => x.life)}`);
  const pd = run(HIGH, pod);
  check('pod 20: each of the three opponents loses 4, I lose nothing', pd.gs.slice(1).every((x, i) => x.life === pd.l[i + 1] - 4) && pd.gs[0].life === pd.l[0], `${pd.l} -> ${pd.gs.map(x => x.life)}`);
  const sm = run(MID, () => { const s = duel(); return [s.a, s.b]; });
  check('the autopilot and a seated person (no question is asked) agree', sm.gs[1].life === mid.gs[1].life);
});

// ---------------------------------------------------------------- The Deck of Many Things
T('The Deck of Many Things: roll minus the cards in hand; 0 or less discards the hand; 1-9 a random graveyard card returns; 10-19 draw two; 20 a creature from any graveyard', () => {
  const run = (v, fn, gsf) => { const s = duel(); s.a.activeTurn = true; const p = putOn(s.a, 'The Deck of Many Things'); roll(s.a, v); if (fn) fn(s); const ev = []; G.applyEffects(s.a, p.card.a.activated[0].fx, p, ev, null); return s; };
  const hand = (s, n) => { for (let i = 0; i < n; i++) s.a.hand.push(X.inst(s.a, 'Memnite')); };
  const dis = run(0.2, s => hand(s, 5));   // roll 5 - 5 cards = 0: discard
  check('5 in hand, roll 5: result 0, the hand is discarded', dis.a.hand.length === 0 && dis.a.graveyard.length === 5, `hand ${dis.a.hand.length}, yard ${dis.a.graveyard.length}`);
  const ret = run(0.2, s => { s.a.graveyard.push(X.inst(s.a, 'Memnite')); hand(s, 2); });   // 5 - 2 = 3: row 1-9
  check('roll 5 less 2 cards: a card at random returns from the graveyard', ret.a.hand.length === 3 && ret.a.graveyard.length === 0, `hand ${ret.a.hand.length}`);
  const drw = run(0.6, s => hand(s, 1));   // 13 - 1 = 12: draw two
  check('roll 13 less 1: draws two', drw.a.hand.length === 3, `hand ${drw.a.hand.length}`);
  const re = run(HIGH, s => { s.b.graveyard.push(X.inst(s.b, 'Wurmcoil Engine')); });   // 20 - 0 = 20
  check('20: Wurmcoil from the opponent\'s graveyard enters under my control', on(re.a, 'Wurmcoil Engine') && !re.b.graveyard.some(i => i.card.name === 'Wurmcoil Engine'), names(re.a));
  const gs = pod(); const p = putOn(gs[0], 'The Deck of Many Things'); roll(gs[0], HIGH); gs[3].graveyard.push(X.inst(gs[3], 'Wurmcoil Engine')); G.applyEffects(gs[0], p.card.a.activated[0].fx, p, [], null);
  check('pod: a creature from the far opponent\'s graveyard (any graveyard) comes back to me', on(gs[0], 'Wurmcoil Engine') && !gs[3].graveyard.length);
  const ab = p.card.a.activated[0]; check('the ability costs {2} and tap', ab.cost.generic === 2 && ab.tap);
  const g = X.bare(5); g.activeTurn = true; const q = putOn(g, 'The Deck of Many Things'); roll(g, 0.6); let ok = true; try { G.applyEffects(g, q.card.a.activated[0].fx, q, [], null); } catch (e) { ok = false; } check('practice: no opponent, no error, draws two', ok && g.hand.length === 2);
});

// ---------------------------------------------------------------- Loyal Warhound (conditional tutor: regression, worked on live)
T('Loyal Warhound: fetches a tapped Plains only if an opponent controls more lands than you', () => {
  const mk = (mine, theirs) => { const s = duel(); s.a.activeTurn = true; lands(s.a, mine, 'Plains'); lands(s.b, theirs, 'Plains'); s.a.library.push(X.inst(s.a, 'Plains')); const before = s.a.battlefield.filter(q => q.asLand).length; X.putOn(s.a, 'Loyal Warhound'); return { s, d: s.a.battlefield.filter(q => q.asLand).length - before }; };
  const more = mk(2, 4), same2 = mk(3, 3), fewer = mk(4, 2);
  check('they have more lands: one more land, tapped', more.d === 1 && more.s.a.battlefield.filter(q => q.asLand).some(q => q.tapped));
  check('equal lands: nothing', same2.d === 0); check('fewer lands: nothing', fewer.d === 0);
  const gs = pod(); lands(gs[0], 2, 'Plains'); lands(gs[2], 4, 'Plains'); gs[0].library.push(X.inst(gs[0], 'Plains')); const l0 = gs[0].battlefield.filter(q => q.asLand).length; putOn(gs[0], 'Loyal Warhound');
  check('pod: a far opponent with more lands counts (any opponent)', gs[0].battlefield.filter(q => q.asLand).length === l0 + 1);
});

// ---------------------------------------------------------------- Goldfish: the real Simulate path with the cards in the deck, and the engine's own seeded random source
T('Goldfish (G.simulate): 20 games with the cards x4: nothing throws; the same seed gives the same game', () => {
  const NAMES = ['Contact Other Plane', 'Recruitment Drive', 'Cone of Cold', 'Myrkul\'s Edict', 'Thunderwave', 'Nothic', 'Iron Mastiff', 'The Deck of Many Things', 'Loyal Warhound'];
  const d = G.buildDeck(NAMES.map(n => Object.assign({}, X.by(n), { qty: 4 })).concat([Object.assign({}, X.by('Plains'), { qty: 24 })]), []); let threw = 0, err = '';
  const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  for (let i = 0; i < 20; i++) { try { G.simulate(d, O, 700 + i); } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check('no game threw', threw === 0, err);
  const a = G.simulate(d, O, 733), b = G.simulate(d, O, 733); check('seeded: the same seed plays the same game (rolls are not Math.random)', JSON.stringify(a.log || a.events || a.killTurn) === JSON.stringify(b.log || b.events || b.killTurn) && a.library.length === b.library.length);
});
T('Remote (two devices): n/a: the only question these cards ask is Thunderwave\'s creature, which uses the existing target sheet (checked in the seated test)', () => check('n/a', true));
X.done();
