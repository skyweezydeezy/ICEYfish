// teach-451: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/teach-451.test.js
const X = require('./ct51-lib.js')(["Salinae, the Ocean Mother", "Abyssal Lotus", "Ring of Unity", "Frost Titan", "Mystic Sanctuary", "Murder", "Counterspell", "Sol Ring"]);
const { G, D, check, putOn, lands, T } = X, isCreature = p => /Creature/.test(p.card.type_line || '');
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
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

// ---- Salinae, the Ocean Mother: probe kinds [none]; type Legendary Creature — Whale God
{
  const C = "Salinae, the Ocean Mother", Sqako = SPEC[C] = {
    // the controller has Salinae on the table first (so the card cast is the spell her trigger copies); devotion to blue 2 from her own {U}{U}
    board: (g) => { putOn(g, 'Salinae, the Ocean Mother'); },
    // the card cast in each mode is Salinae herself (a second Salinae: copied as a 1/1 Fish); then a Memnite and a Sol Ring are cast: each gets a Fish copy (artifact AND creature spells), a land and an instant do not
    expect: (g, os, mode) => {
      const fish = () => g.battlefield.filter(p => p.token && /\bFish\b/.test(p.card.type_line || '') && isCreature(p) && p.card.a.power === 1 && p.card.a.toughness === 1);
      const n0 = fish().length; cast(g, 'Memnite', true); const n1 = fish().length; cast(g, 'Sol Ring', true); const n2 = fish().length; cast(g, 'Counterspell', true);
      const art = fish().find(p => p.card.name === 'Sol Ring'), n3 = fish().length;
      return n1 === n0 + 1 && n2 === n1 + 1 && n3 === n2 && !!art && /Artifact Creature/.test(art.card.type_line) && g.battlefield.some(p => !p.token && p.card.name === 'Salinae, the Ocean Mother');
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sqako.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sqako.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sqako.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'no target and no choice at cast: her copy trigger is automatic (the only question is the legend rule when a second Salinae or her Fish copy meets the first, asked after the spell resolved, never part of the cast)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sqako.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the one question Salinae can raise: the legend rule when her own Fish copy (or a second Salinae) meets her; the seat keeps the LAST option; both devices end the same
    let opts = 0, kept = null;
    const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'legend') return 'auto'; const o = qq.options || []; opts = Math.max(opts, o.length); kept = o.length - 1; return qq.multi ? [kept] : kept; });
    const sal = d => d.gs[s].battlefield.filter(p => p.card.name === 'Salinae, the Ocean Mother').length;
    check(`${C} [Remote s${s}]: the legend-rule question reaches seat ${s} (${s}:legend) with at least two legal Salinae, both devices keep one and end identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':legend') && opts >= 2 && sal(r.devs[0]) === 1 && sal(r.devs[1]) === 1, r.log.join(' ') + ' opts ' + opts + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
  });
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Abyssal Lotus: probe kinds [none]; type Artifact
{
  const C = "Abyssal Lotus", Slt7bzf = SPEC[C] = {
    board: null,
    // enters tapped; with fewer than eight permanent cards in the yard it makes no mana; with eight it makes three mana of one color and is EXILED when spent (not sacrificed: nothing new in the yard)
    expect: (g, os, mode) => {
      const lot = () => g.battlefield.find(p => p.card.name === 'Abyssal Lotus'), mine = () => G.allUnits(g).filter(u => u.src === lot()).length;
      const tappedOnEnter = !!lot() && lot().tapped; lot().tapped = false; const none = mine();
      for (let i = 0; i < 8; i++) g.graveyard.push(X.inst(g, 'Sol Ring')); const three = mine(), y0 = g.graveyard.length, lp = lot();
      g.battlefield.filter(p => p !== lp).forEach(p => { p.tapped = true; });          // only the Lotus can pay
      const i2 = X.inst(g, 'Llanowar Elves'); g.hand.push(i2); G.castCard(g, i2, false);          // {G}: the Lotus pays it
      return tappedOnEnter && none === 0 && three === 3 && !g.battlefield.includes(lp) && g.exile.some(i => i.card.name === 'Abyssal Lotus') && g.graveyard.length === y0 && g.battlefield.some(p => p.card.name === 'Llanowar Elves' && p !== lp);
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Slt7bzf.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Slt7bzf.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Slt7bzf.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'an artifact with no cast-time choice; its mana ability is paid, never targeted');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Slt7bzf.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, 'no seat is asked anything (mana spent by the payment sheet that every cast already uses, no choice of its own)');
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Ring of Unity: probe kinds [none]; type Artifact
{
  const C = "Ring of Unity", S8kfmrv = SPEC[C] = {
    board: null,
    // every artifact taps for {C}{C}: the Ring itself, a Memnite (summoning sick: an artifact CREATURE cannot use {T}), an old one (can), Mind Stone's own {C} becomes {C}{C}; a Moxen-like colored one keeps its own; spending taps the artifact once
    expect: (g, os, mode) => {
      const per = n => G.allUnits(g).filter(u => u.src && u.src.card.name === n);
      const ring = per('Ring of Unity').length === 2;
      const m = putOn(g, 'Memnite'), stone = putOn(g, 'Mind Stone'), sick = putOn(g, 'Wurmcoil Engine'); m.sick = false; sick.sick = true;
      const ok1 = per('Memnite').length === 2 && per('Mind Stone').length === 2 && G.allUnits(g).filter(u => u.src === sick).length === 0 && per('Ring of Unity').length === 2;
      sick.sick = false; const ok2 = G.allUnits(g).filter(u => u.src === sick).length === 2 && G.allUnits(g).filter(u => u.src && u.src.card.name === 'Mind Stone').every(u => u.colors.has('C') && u.colors.size === 1);
      g.battlefield.filter(p => !['Ring of Unity', 'Memnite'].includes(p.card.name)).forEach(p => { p.tapped = true; });          // only the Ring and the Memnite: {C}{C}{C}{C}
      const i2 = X.inst(g, 'Sol Ring'); g.hand.push(i2); G.castCard(g, i2, false);          // {1}: one of them
      const ring0 = g.battlefield.find(p => p.card.name === 'Ring of Unity'), mem = g.battlefield.find(p => p.card.name === 'Memnite');
      return ring && ok1 && ok2 && g.battlefield.some(p => p.card.name === 'Sol Ring') && (ring0.tapped !== mem.tapped);          // exactly one of the two was tapped for it
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S8kfmrv.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S8kfmrv.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S8kfmrv.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'an artifact with no cast-time choice and no target');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S8kfmrv.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, 'no seat is asked anything: the artifacts\' mana is paid through the ordinary payment, no choice of its own');
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Frost Titan: probe kinds [none]; type Creature — Giant
{
  const C = "Frost Titan", S9swxkn = SPEC[C] = {
    board: null,
    // enters: tap target permanent, it does not untap during its controller's next untap step (an opponent's permanent when there is one, else one of ours); Ward {2} (counter unless its controller pays {2}) is checked on 'auto' with an opponent's Murder
    expect: (g, os, mode) => {
      const all = (os.length ? os : [g]).reduce((l, o) => l.concat(o.battlefield), []), held = all.filter(p => p.tapped && p.holdNext);
      const entered = held.length === 1 && (os.length ? os.some(o => o.battlefield.includes(held[0])) : true);
      if (mode !== 'auto') return entered;
      const o = os[0], ti = g.battlefield.find(p => p.card.name === 'Frost Titan'); o.battlefield = o.battlefield.filter(p => p.asLand); if (!ti) return false;
      const tryMurder = nSwamps => { o.battlefield = o.battlefield.filter(p => !(p.card.name === 'Swamp')); for (let i = 0; i < nSwamps; i++) putOn(o, 'Swamp'); o.battlefield.forEach(p => { p.tapped = false; }); o.graveyard = []; const m = X.inst(o, 'Murder'); o.hand.push(m); o.activeTurn = true; G.castCard(o, m, false); return g.battlefield.includes(ti); };
      const taxed = tryMurder(3);          // exactly {1}{B}{B}: the ward {2} cannot be paid: Murder is countered, the Titan lives
      return entered && taxed === true && (() => { const alive = tryMurder(5); return alive === false; })();          // {1}{B}{B} + {2}: pays the ward, the Titan dies
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S9swxkn.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S9swxkn.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S9swxkn.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the target is picked as the enters trigger goes on the stack, after the cast has resolved: nothing to back out of at cast time');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S9swxkn.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the enters trigger's target sheet (kind 'target') goes to the seat that controls the Titan; this seat picks the LAST option, the other device only sees the result
    let pickedName = null, opts = 0;
    const nm = x => String(x && x.card ? x.card.name : x && x.name || x);
    const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; const o = qq.options || []; opts = Math.max(opts, o.length); pickedName = nm(o[o.length - 1]); return qq.multi ? [o.length - 1] : o.length - 1; });
    const held = d => d.gs.reduce((l, g) => l.concat(g.battlefield.filter(p => p.tapped && p.holdNext)), []);
    check(`${C} [Remote s${s}]: a 'target' question reaches seat ${s} (${s}:target) with at least two legal permanents, the pick is tapped and held on both devices, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && opts >= 2 && held(r.devs[0]).length === 1 && held(r.devs[1]).length === 1 && held(r.devs[0])[0].card.name === pickedName && held(r.devs[1])[0].card.name === pickedName, r.log.join(' ') + ' opts ' + opts + ' picked ' + pickedName + (r.desync || '') + (r.hang ? ' HANG' : ''));
  });
}

// ---- Mystic Sanctuary: probe kinds [none]; type Land — Island
{
  const C = "Mystic Sanctuary", Scybe0i = SPEC[C] = {
    board: (g) => { lands(g, 1, 'Island'); g.graveyard.push(X.inst(g, 'Counterspell'), X.inst(g, 'Murder')); },          // three other Islands (two from the default board) and two instants in the yard: two legal choices
    // with three other Islands it enters untapped (and you may put an instant from your graveyard on top of your library); with fewer it enters tapped (no trigger): checked in the game itself and in two fresh scenes
    expect: (g, os, mode) => {
      const ms = g.battlefield.find(p => p.card.name === 'Mystic Sanctuary'), islands = g.battlefield.filter(p => p !== ms && /\bIsland\b/.test(p.card.type_line || '')).length;
      const scene = k => { const h = X.bare(5); lands(h, k, 'Island'); h.graveyard.push(X.inst(h, 'Counterspell')); const t0 = h.library[0]; cast(h, 'Mystic Sanctuary', true); return { h, t0, p: h.battlefield.find(p => p.card.name === 'Mystic Sanctuary') }; };
      const w = scene(3), n = scene(2);
      return !!ms && ms.tapped === (islands < 3) && !!w.p && !w.p.tapped && w.h.library[0] && w.h.library[0].card.name === 'Counterspell' && !w.h.graveyard.some(i => i.card.name === 'Counterspell') && !!n.p && n.p.tapped && n.h.library[0] === n.t0 && n.h.graveyard.some(i => i.card.name === 'Counterspell');
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Scybe0i.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Scybe0i.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Scybe0i.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a land is played, not cast, and its trigger\'s target is picked after it enters: nothing to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Scybe0i.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the target sheet (kind 'target') lists the instants in the yard; this seat picks the LAST (Murder, not the autopilot's Counterspell); both devices end with it on top
    let opts = 0;
    const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'target') return 'auto'; const o = qq.options || []; opts = Math.max(opts, o.length); const nm = x => String(x && x.card ? x.card.name : x && x.name || x); const want = o.findIndex(x => nm(x) === 'Murder'); return want < 0 ? o.length - 1 : want; });
    const top = d => d.gs[s].library[0] && d.gs[s].library[0].card.name;
    check(`${C} [Remote s${s}]: a 'target' question reaches seat ${s} (${s}:target) with two legal instants, the pick is on top of the library on both devices, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && opts === 2 && top(r.devs[0]) === 'Murder' && top(r.devs[1]) === 'Murder', r.log.join(' ') + ' opts ' + opts + ' top ' + top(r.devs[0]) + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
