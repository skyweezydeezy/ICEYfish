// r21-03: X-cost legality (CR 601.2c). A target whose legality depends on X ("mana value X", "mana value X or less") is chosen knowing X, so the X sheet offers only values some legal target fits.
// Cards: Entrancing Melody, Stolen by the Fae, Repeal ("mana value X": exact), Blue Sun's Twilight, March of Otherworldly Light, Dominate ("mana value X or less"), Sequence Engine (exact, from a graveyard: its Practice / Duel / Pod / Remote matrix stays in r20-10 and r18-06; the X-sheet checks are here).
// Target timing: every target is picked as the spell is cast (CAST_LOCK / stealOne lock; Cancel on the X sheet backs the cast out before anything is paid) and re-checked at resolution (608.2b). Green Sun's Zenith-style searches and "X is its power" are not targets: not in scope.
// Modes: Practice | goldfish | Duel auto (a / b) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
const CARDS = ["Entrancing Melody", "Stolen by the Fae", "Repeal", "Blue Sun's Twilight", "March of Otherworldly Light", "Dominate"];
const X = require('./ct51-lib.js')(CARDS.concat(["Sequence Engine", "Coralhelm Commander", "Spectacular Spider-Man", "Memnite", "Llanowar Elves", "Serra Angel", "Wurmcoil Engine", "Mountain", "Island", "Plains"]));
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
// the caster: six Islands, two Plains, a Llanowar Elves (mana value 1); each foe: a Llanowar Elves (1) and a Serra Angel (5)
const board = (g, o, card) => { lands(g, 6, 'Island'); lands(g, 2, 'Plains'); putOn(g, 'Llanowar Elves'); if (o) { putOn(o, 'Llanowar Elves'); putOn(o, 'Serra Angel'); } g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };
const REMOTE = [];
// Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>'
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const nm = (g, n) => g.battlefield.filter(p => p.card.name === n).length, inHand = (g, n) => g.hand.some(i => i.card.name === n);
const xOpts = qs => { const q = qs.find(e => e.d.kind === 'x'); return q ? (q.q.options || []).map(o => parseInt(String(o.name).replace(/\D+/g, ''), 10)) : null; };
const podBoard = gs => { board(gs[0], null); gs.slice(1).forEach(o => { putOn(o, 'Llanowar Elves'); putOn(o, 'Serra Angel'); }); };
const stage = (g, C) => { const i = X.inst(g, C); g.hand = [i]; g._lib0 = g.library.length; return i; };
// per card: exact = "mana value X" (the sheet lists only the mana values some target has); did(g, foes, X) = what the cast leaves behind when the spell took the creature of mana value X (1 = Llanowar Elves, 5 = Serra Angel)
const who = x => x === 1 ? 'Llanowar Elves' : 'Serra Angel';
const SPEC = {
  "Entrancing Melody": { exact: true, did: (g, fs, x) => nm(g, who(x)) === (x === 1 ? 2 : 1) && fs.filter(o => nm(o, who(x)) === 0).length === 1 },
  "Stolen by the Fae": { exact: true, did: (g, fs, x) => nm(g, 'Faerie') === x && fs.filter(o => nm(o, who(x)) === 0 && inHand(o, who(x))).length === 1 },
  "Repeal": { exact: true, did: (g, fs, x) => g.library.length === g._lib0 - 1 && fs.filter(o => nm(o, who(x)) === 0 && inHand(o, who(x))).length === 1 },
  "Blue Sun's Twilight": { exact: false, did: (g, fs, x) => nm(g, who(x)) === (x === 1 ? 2 : 1) + (x >= 5 ? 1 : 0) - (x >= 5 && x !== 5 ? 0 : 0) && fs.filter(o => nm(o, who(x)) === 0).length === 1 },
  "March of Otherworldly Light": { exact: false, idle: true, did: (g, fs, x) => fs.filter(o => nm(o, who(x)) === 0 && o.exile.some(i => i.card.name === who(x))).length === 1 },
  "Dominate": { exact: false, did: (g, fs, x) => nm(g, who(x)) === (x === 1 ? 2 : 1) && fs.filter(o => nm(o, who(x)) === 0).length === 1 },
};
// the X the autopilot pays: exact cards: the mana value of the best creature (Serra Angel, 5); X-or-less cards: all the mana it can spare (here 7 or more, 5 or more, so the Angel is the legal best)
for (const C of CARDS) {
  const S = SPEC[C], ex = S.exact, autoX = 5, valid = o => ex ? [1, 5].includes(o) : o >= 1;          // legal X values: the mana values of the creatures (1, 5), or any X from the cheapest one up (never 0 here)
  // Practice (the single-player table: no opponent): cast, no throw; the card ends in the graveyard and nothing was taken
  T(`${C} [Practice]`, () => { const g = X.bare(3); board(g, null); const i = stage(g, C); const r = G.castCard(g, i, false); check(`${C} [Practice]: cast with no opponent: no throw; ${r === null ? 'it cannot be cast with no legal target' : 'it resolves and goes to the graveyard (' + g.graveyard.map(q => q.card.name) + ')'}; no creature changed hands (${g.battlefield.length} permanents)`, (r === null ? g.hand.includes(i) : X.inGy(g, C)) && g.battlefield.length === 9 + (C === "Stolen by the Fae" ? nm(g, 'Faerie') : 0)); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  for (const w of ['a', 'b']) T(`${C} [Duel auto ${w}]`, () => { const s = duel(), g = s[w], o = s[w === 'a' ? 'b' : 'a']; board(g, o); const i = stage(g, C); G.castPhase(g);
    if (S.idle) check(`${C} [Duel auto ${w}]: R22-03: the autopilot now casts this instant (X = the mana value of the best target, within its mana): it is in the graveyard and the foe lost a permanent to exile`, !g.hand.includes(i) && X.inGy(g, C) && o.exile.length === 1);
    else { const cast = X.inGy(g, C); check(`${C} [Duel auto ${w}]: the autopilot (${w}) pays X = ${autoX} for the Serra Angel (mana value 5, the best target it can reach): ${S.did(g, [o], autoX) && cast ? 'done' : 'NOT done'} (caster: ${g.battlefield.map(p => p.card.name).filter(n => /Angel|Faerie/.test(n))}, foe: ${o.battlefield.map(p => p.card.name)})`, cast && S.did(g, [o], autoX)); } });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b); stage(s.a, C); return s; };
    const p1 = mk(), p2 = mk(), p3 = mk(); G.castPhase(p1.a); const pq = X.seated(p2.a, undefined, () => G.castPhase(p2.a)); const qs = X.seated(p3.a, undefined, () => G.castCard(p3.a, p3.a.hand[0], false)), xo = xOpts(qs), dfl = (qq => qq ? qq.q.options.findIndex(o => o.def || o.preselected) : -1)(qs.find(e => e.d.kind === 'x'));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] X sheet: ${ex ? 'only the mana values a target has: ' + xo : 'from the cheapest target up, X = 0 is not offered: ' + xo} (601.2c)`, !!xo && xo.every(valid) && (ex ? xo.length === 2 : !xo.includes(0) && xo.includes(1) && xo.length >= 5), JSON.stringify(xo));
    if (S.idle) check(`${C} [Duel seated] defaults: R22-03: the autopilot casts this instant, and a person who takes every default (castPhase) plays exactly the same game; every question it asks lists legal options (${pq.length} questions)`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && legalQs(pq));
    else check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game (${pq.map(x => x.d.kind)})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    { const t = mk(), i = t.a.hand[0]; D.seat(t.a); let asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind === 'x' && qq.cancel && asked === null) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: Cancel on the X sheet backs the cast out (card back in hand, no mana paid, foe untouched)`, r === D.CANCEL && asked === 'x' && t.a.hand.includes(i) && !X.inGy(t.a, C) && t.a.battlefield.every(p => !p.tapped) && nm(t.b, 'Serra Angel') === 1, 'asked ' + asked + ' result ' + String(r)); }
    // X = 0: offered exactly when a creature of mana value 0 is a legal target (a Memnite)
    { const t = duel(); board(t.a, t.b); putOn(t.b, 'Memnite'); stage(t.a, C); const q0 = X.seated(t.a, undefined, () => G.castCard(t.a, t.a.hand[0], false)), x0 = xOpts(q0);
      check(`${C} [Duel seated] X zero: with a mana value 0 creature (Memnite) on the table X = 0 IS offered (${x0})`, !!x0 && x0.includes(0)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); podBoard(gs); stage(gs[0], C); G.castPhase(gs[0]); const cast = X.inGy(gs[0], C);
    if (S.idle) check(`${C} [Pod]: R22-03: the autopilot casts this instant against the best target of ANY opponent: it is in the graveyard and exactly one opponent lost a permanent to exile (Angels: ${gs.slice(1).map(o => nm(o, 'Serra Angel'))})`, X.inGy(gs[0], C) && gs.slice(1).reduce((n, o) => n + o.exile.length, 0) === 1);
    else check(`${C} [Pod]: the autopilot picks among all three opponents' creatures (Angels: ${gs.slice(1).map(o => nm(o, 'Serra Angel'))}), one of them is the target`, cast && S.did(gs[0], gs.slice(1), autoX) && gs.slice(1).filter(o => nm(o, 'Serra Angel') === 0).length === 1); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); podBoard(gs); stage(gs[0], C); return gs; };
    const a = mk(), b = mk(), c0 = mk(); G.castPhase(a[0]); const qb = X.seated(b[0], undefined, () => G.castPhase(b[0])); const qs = X.seated(c0[0], undefined, () => G.castCard(c0[0], c0[0].hand[0], false)), xo = xOpts(qs);
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()}; X sheet ${xo})`, legalQs(qs) && legalQs(qb) && dumpEq(a, b) && !!xo && xo.every(valid));
    { const c = mk(); const qt = X.seated(c[0], (d, q) => d.kind === 'x' ? 5 : undefined, () => G.castCard(c[0], c[0].hand[0], false)), tq = qt.find(e => e.d.kind === 'target'), names = tq ? tq.q.options.map(o => o.card ? o.card.name : o.name) : [];
      check(`${C} [Pod with a person] targets: at X = 5 the target sheet lists the creatures of all three opponents (${names.join('|') || 'none'})`, !!tq && names.filter(n => n === 'Serra Angel').length === 3 && (!ex || names.length === 3)); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => { try {          // the X sheet reaches seat s with two legal choices; exact cards: option s (X = 1 or 5); X-or-less cards: X = 5 then the target sheet (option s)
    let step = 0, pickedX = null, tgt = null;
    const r = await remote(() => mkRemote(C, s), gs => G.castCard(gs[s], stage(gs[s], C), false), qq => { if (qq.kind === 'x') { const o = qq.options || []; const i = ex ? Math.min(s, o.length - 1) : o.findIndex(e => /\b5$/.test(String(e.name))); pickedX = parseInt(String(o[i].name).replace(/\D+/g, ''), 10); return i; } if (qq.kind === 'target' && tgt === null) { tgt = (qq.options || []).length; return Math.min(s, Math.max(0, (qq.options || []).length - 1)); } return 'auto'; });
    const asked = (r.shown[s].find(q => q.kind === 'x') || { names: [] }).names;
    const tgtN = s === 0 ? 'Llanowar Elves' : 'Serra Angel';          // the target sheet lists Llanowar Elves then Serra Angel: option s
    const stateOk = r.devs.every(d => { const g = d.gs[s], f = d.gs[1 - s]; return X.inGy(g, C) && (ex ? S.did(g, [f], pickedX) : nm(f, tgtN) === 0 && (C === 'March of Otherworldly Light' ? f.exile.some(q => q.card.name === tgtN) : nm(g, tgtN) >= (s === 0 ? 2 : 1))); });
    check(`${C} [Remote s${s}]: the X sheet reaches seat ${s} ('${s}:x' in the log: ${r.log.join(' ')}) with ${ex ? 'two legal choices (' + asked.join(' | ') + ')' : asked.length + ' choices, none is X = 0'}; seat ${s} picks X = ${pickedX}${ex ? '' : ' and then target option ' + s + ' of ' + tgt}; both devices identical, no desync or hang`, r.log.includes(s + ':x') && (ex ? asked.length === 2 : !asked.includes('X = 0') && asked.length >= 5) && stateOk && r.same && !r.desync && !r.hang && (ex || (r.log.includes(s + ':target') && tgt === 2)), r.log.join(' ') + ' ' + JSON.stringify(r.shown[s]));
  } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}
// ---- Sequence Engine ("{X}, {T}: Exile target creature card with mana value X from a graveyard ..."): the X sheet lists only the mana values a creature card in a graveyard has (its full six-mode matrix is in r20-10 / r18-06)
{
  const C = 'Sequence Engine', COR = 'Coralhelm Commander', SPM = 'Spectacular Spider-Man';          // Coralhelm Commander and Spider-Man: mana value 2; Memnite: 0
  const idx = (g, p) => G.abilityMenu(g, p).findIndex(e => /Exile target creature card/.test(e.label + ' ' + e.cost)), fr = g => g.battlefield.filter(p => p.card.name === 'Fractal');
  const scene = g => { lands(g, 6, 'Mountain'); const p = putOn(g, C); p.sick = false; p.enteredTurn = 1; g.hand = []; g.graveyard = [X.inst(g, COR), X.inst(g, 'Memnite')]; g.exile = []; return p; };
  T(`${C} X-legality person`, () => { const s = duel(), g = s.a, o = s.b; const p = scene(g); o.graveyard = [X.inst(o, SPM)]; g.activeTurn = true; let opts = null, def = null;
    X.seated(g, (d, q) => { if (d.kind === 'x') { opts = (q.options || []).map(e => parseInt(String(e.name).replace(/\D+/g, ''), 10)); def = d.def; return undefined; } return undefined; }, () => G.useAbility(g, p, idx(g, p)));
    check(`${C} X-legality 601.2c (person's sheet): only the mana values a creature card in a graveyard has (0 Memnite, 2 Coralhelm / Spider-Man): ${opts}; the default is the autopilot's X = ${def}`, !!opts && opts.join() === '0,2' && def === 2); });
  T(`${C} X-legality one value`, () => { const s = duel(), g = s.a; const p = scene(g); g.graveyard = [X.inst(g, 'Memnite')]; g.activeTurn = true; let asked = 0;
    const qs = X.seated(g, undefined, () => G.useAbility(g, p, idx(g, p))); asked = qs.filter(e => e.d.kind === 'x').map(e => (e.d.options || []).map(o => 'X = ' + o).join());
    check(`${C} X-legality 601.2c (one legal value): with only a mana value 0 creature card the sheet offers the single legal value alone (${asked}) and the ability exiles the Memnite for a 0/0 Fractal that dies (exile: ${g.exile.map(i => i.card.name)})`, asked.length === 1 && asked[0] === 'X = 0' && g.exile.some(i => i.card.name === 'Memnite')); });
  T(`${C} X-legality back out`, () => { const s = duel(), g = s.a; const p = scene(g); g.activeTurn = true; g.graveyard.push(X.inst(g, 'Wurmcoil Engine')); D.seat(g);
    const r = D.resolveSync([g, s.b], g.pid || 0, gs => { const q = gs[0].battlefield.find(e => e.card.name === C); G.useAbility(gs[0], q, idx(gs[0], q)); }, qq => qq.kind === 'x' && qq.cancel ? 'cancel' : 'auto');
    check(`${C} X-legality 601.2c (backs out): Cancel on the X sheet backs the activation out (Engine untapped ${!p.tapped}, nothing exiled ${g.exile.length === 0}, no mana paid)`, r === D.CANCEL && !p.tapped && g.exile.length === 0 && g.battlefield.every(q => !q.tapped), String(r)); });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
