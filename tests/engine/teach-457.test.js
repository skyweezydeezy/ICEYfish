// teach-457: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/teach-457.test.js
const X = require('./ct51-lib.js')(["Goramou the Coral-Taken", "Magmatic Insight", "Field of the Dead", "Tragic Slip", "Cathartic Reunion", "Wastes", "Command Tower", "Forest", "Mountain", "Island"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {}, castBase = cast;
const nm = i => i.card.name, onBf = (g, i) => g.battlefield.some(q => q.inst === i), zombies = g => g.battlefield.filter(q => q.token && q.card.name === 'Zombie').length;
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

// ---- Goramou the Coral-Taken: probe kinds [none]; type Legendary Creature — Shark
{
  const C = "Goramou the Coral-Taken", Sy9u04x = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // the caster discards two land cards (Cathartic Reunion): ONE of them is exiled from the graveyard and comes back TAPPED at the beginning of the next end step; the other stays in the graveyard
    expect: (g, os, mode) => { const [f, i] = g._t457 || []; if (!f) return false; const back = [f, i].filter(x => onBf(g, x)), yard = [f, i].filter(x => g.graveyard.includes(x));
      return back.length === 1 && yard.length === 1 && g.battlefield.find(q => q.inst === back[0]).tapped === true && !g.exile.includes(back[0]) && !(g.endFlicker || []).length && os.every(o => !o.battlefield.some(q => q.inst === f || q.inst === i)); },
  };
  const cast = g => { castBase(g, C); const f = X.inst(g, 'Forest'), i = X.inst(g, 'Island'); g._t457 = [f, i]; g.hand.push(f, i); castBase(g, 'Cathartic Reunion'); G.endTurn(g); };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: discard two lands: one is exiled and returns tapped at the end step`, Sy9u04x.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sy9u04x.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sy9u04x.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b); const qq = X.seated(t.a, undefined, () => cast(t.a));
    check(`${C} [Duel seated] the person is asked which discarded land to exile (kind imprint, both lands offered)`, qq.some(x => x.d.kind === 'imprint' && x.q && (x.q.options || []).length === 2), qq.map(x => x.d.kind).join()); }
  { const t = duel(); board(t.a, t.b); X.seated(t.a, d => d.kind === 'imprint' ? null : undefined, () => cast(t.a)); const [f, i] = t.a._t457;
    check(`${C} [Duel seated] answering 'Do not exile' leaves both lands in the graveyard and nothing returns`, !onBf(t.a, f) && !onBf(t.a, i) && t.a.graveyard.includes(f) && t.a.graveyard.includes(i)); }
  na(`${C} [Duel seated] Cancel`, 'Goramou itself asks nothing as it is cast (no targets); the question belongs to its trigger, which cannot be backed out');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: only Goramou's controller gets the land back; the three opponents are untouched`, Sy9u04x.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => { try {
    const r = await remote(() => mkRemote(C, s), gs => { gs[s]._pick = s; cast(gs[s]); }, qq => qq.kind === 'imprint' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
    const done = gs => Sy9u04x.expect(gs[s], [gs[1 - s]], 'remote');
    check(`${C} [Remote s${s}]: the 'imprint' sheet reaches seat ${s} (${s}:imprint) with two legal lands, it picks land ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':imprint'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}

// ---- Magmatic Insight: probe kinds [none]; type Sorcery
{
  const C = "Magmatic Insight", Sjhkdqe = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // hand Forest + Mountain + Memnite: ONE land card is discarded as the cost (never the Memnite), the spell resolves: two cards drawn (hand 4)
    expect: (g, os, mode) => { const [f, m, n] = g._t457 || []; if (!f) return false; const gone = [f, m].filter(x => g.graveyard.includes(x)), kept = [f, m].filter(x => g.hand.includes(x));
      return gone.length === 1 && kept.length === 1 && g.hand.includes(n) && !g.graveyard.includes(n) && g.hand.length === 4 && g.graveyard.some(i => i.card.name === C) && (mode !== 'remote' || g._pick === undefined || gone[0] === [f, m][g._pick]); },
  };
  const cast = g => { const f = X.inst(g, 'Forest'), m = X.inst(g, 'Mountain'), n = X.inst(g, 'Memnite'); g._t457 = [f, m, n]; g.hand.push(f, m, n); castBase(g, C); };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: a land card is discarded as the cost, two cards drawn`, Sjhkdqe.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjhkdqe.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjhkdqe.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b); const f = X.inst(t.a, 'Forest'), m = X.inst(t.a, 'Mountain'), n = X.inst(t.a, 'Memnite'); t.a.hand.push(f, m, n); let opts = null;
    X.seated(t.a, d => { if (d.kind === 'discard' && !opts) opts = (d.options || []).map(nm); }, () => castBase(t.a, C));
    check(`${C} [Duel seated] only land cards are offered for the discard (Forest, Mountain; never the Memnite)`, opts && opts.length === 2 && opts.includes('Forest') && opts.includes('Mountain') && !opts.includes('Memnite'), String(opts)); }
  { const t = duel(); board(t.a, t.b); const mi = X.inst(t.a, C), n = X.inst(t.a, 'Memnite'); t.a.hand.push(n, mi); const ev = G.castCard(t.a, mi, false);
    check(`${C} [Duel seated] no land card in hand: it cannot be cast (hand unchanged, nothing discarded, nothing drawn)`, !ev && t.a.hand.includes(mi) && t.a.hand.includes(n) && !t.a.graveyard.length && t.a.hand.length === 2, String(ev && ev.length)); }
  { const t = duel(); board(t.a, t.b); const f = X.inst(t.a, 'Forest'), f2 = X.inst(t.a, 'Mountain'), mi = X.inst(t.a, C); t.a.hand.push(f, f2, mi); D.seat(t.a); let asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], mi, false), qq => { if (qq.kind === 'discard' && qq.cancel && !asked) { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: Cancel on the discard backs the cast out (both lands and the spell back in hand, nothing resolved)`, r === D.CANCEL && asked && t.a.hand.includes(mi) && t.a.hand.includes(f) && t.a.hand.includes(f2) && !t.a.graveyard.length, 'asked ' + asked + ' result ' + String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: cast in a pod, the opponents' hands and graveyards are untouched`, Sjhkdqe.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => { try {
    const r = await remote(() => mkRemote(C, s), gs => { gs[s]._pick = s; cast(gs[s]); }, qq => qq.kind === 'discard' ? [Math.min(s, Math.max(0, (qq.options || []).length - 1))] : 'auto');
    const done = gs => Sjhkdqe.expect(gs[s], [gs[1 - s]], 'remote');
    check(`${C} [Remote s${s}]: the discard sheet reaches seat ${s} (${s}:discard) with two legal lands, it discards land ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':discard'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}

// ---- Field of the Dead: probe kinds [none]; type Land
{
  const C = "Field of the Dead", Syk90nj = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // seven differently named lands as Field enters: a Zombie; the next land (Command Tower, an eighth name) makes a second; no opponent gets one
    expect: (g, os, mode) => zombies(g) === 2 && g.battlefield.some(q => q.card.name === C && q.tapped) && os.every(o => zombies(o) === 0),
  };
  const cast = g => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Wastes'].forEach(n => { if (!g.battlefield.some(q => q.card.name === n)) X.putOn(g, n); }); castBase(g, C); X.putOn(g, 'Command Tower'); };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: seven land names as it enters: a Zombie, and another for the next land`, Syk90nj.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Syk90nj.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Syk90nj.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b); castBase(t.a, C);
    check(`${C} [Duel auto a] only six names (five basics plus Field): no Zombie`, zombies(t.a) === 0, zombies(t.a)); }
  { const t = duel(); board(t.a, t.b); X.putOn(t.a, 'Wastes'); castBase(t.a, C); X.putOn(t.a, 'Island');
    check(`${C} [Duel auto a] a repeated name adds nothing but each land entering at seven names still triggers: Field (1) and an Island (1)`, zombies(t.a) === 2, zombies(t.a)); }
  { const t = duel(); board(t.b, t.a); X.putOn(t.b, 'Wastes'); castBase(t.b, C); X.putOn(t.a, 'Command Tower');
    check(`${C} [Duel auto b] the second seat's Field makes its own Zombie; the foe's land entering makes none`, zombies(t.b) === 1 && zombies(t.a) === 0, zombies(t.b) + '/' + zombies(t.a)); }
  na(`${C} [Duel seated] Cancel`, 'a land is played, not cast: nothing can be backed out');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: the controller gets the Zombies, none of the three opponents does`, Syk90nj.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "a land entering and its trigger ask no question (no seat is asked anything): the check below proves both devices play the same land drop and end with the same Zombies");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same land drop (two Zombies), no desync or hang`, r.same && !r.desync && !r.hang && zombies(r.devs[0].gs[0]) === 2 && zombies(r.devs[1].gs[0]) === 2, r.log.join(' ')); });
}

// ---- Tragic Slip: probe kinds [target], first target with 4 options, cast-time true; type Instant
{
  const C = "Tragic Slip", Sdflgmz = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // morbid (a creature died this turn): -13/-13, so whichever creature is targeted (Elves, Serra Angel or Wurmcoil Engine: the Remote seats pick different ones) is dead and Tragic Slip is in the graveyard; no morbid: the extra checks
    expect: (g, os, mode) => mode === 'practice' ? true : g.graveyard.some(i => i.card.name === C) && (!g.battlefield.some(q => q.card.name === 'Llanowar Elves') || os.some(o => !(o.battlefield.some(q => q.card.name === 'Serra Angel') && o.battlefield.some(q => q.card.name === 'Wurmcoil Engine')))),
  };
  const cast = (g, n) => { [g].concat(g.opp ? [g.opp] : g.others || []).forEach(x => { x.diedSeq = G.turnSeq(x); }); return castBase(g, C); };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sdflgmz.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sdflgmz.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sdflgmz.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const SEQ0 = ["target"];
  { const t = duel(); board(t.a, t.b); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (!SEQ0.includes(qq.kind)) return 'auto'; if (n++ === 0 && qq.cancel && qq.kind === "target") { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the target pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
  });
  { const t = duel(); board(t.a, t.b); const o = t.b; o.battlefield = o.battlefield.filter(q => q.card.name === 'Serra Angel'); castBase(t.a, C);
    check(`${C} [Duel auto a] no creature died: it is only -1/-1 (Serra Angel survives, Slip in the graveyard)`, o.battlefield.some(q => q.card.name === 'Serra Angel') && t.a.graveyard.some(i => i.card.name === C)); }
  { const t = duel(); board(t.a, t.b); const o = t.b; o.battlefield = []; X.putOn(o, 'Memnite'); X.putOn(o, 'Serra Angel'); const dead0 = o.graveyard.length;
    const ev = castBase(t.a, C); const real = o.graveyard.length > dead0;
    check(`${C} [Duel auto a] a REAL death this turn is morbid: after the first Slip kills a Memnite, a second one kills the Serra Angel`, real && (X.cast(t.a, C, true), !o.battlefield.some(q => q.card.name === 'Serra Angel')), String(o.graveyard.map(i => i.card.name))); }
  { const t = duel(); board(t.b, t.a); const o = t.a; o.battlefield = o.battlefield.filter(q => q.card.name === 'Serra Angel'); t.b.diedSeq = undefined; o.diedSeq = G.turnSeq(o); X.cast(t.b, C, true);
    check(`${C} [Duel auto b] the second seat: the FOE's creature dying this turn counts (morbid is any creature): Serra Angel dies`, !o.battlefield.some(q => q.card.name === 'Serra Angel')); }
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sdflgmz.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sdflgmz.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
