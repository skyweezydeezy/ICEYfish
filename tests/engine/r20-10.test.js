// r20-10: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r20-10.test.js
const X = require('./ct51-lib.js')(["Sequence Engine", "Coralhelm Commander", "Spectacular Spider-Man", "Memnite", "Llanowar Elves", "Serra Angel", "Wurmcoil Engine", "Mountain", "Island", "Plains", "Swamp", "Forest", "Lightning Bolt"]);
const { G, D, check, putOn, lands, T } = X;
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

// ---- Sequence Engine: "{X}, {T}: Exile target creature card with mana value X from a graveyard. Create a 0/0 Fractal token. Put X +1/+1 counters on it. Activate only as a sorcery."
// Target timing: the creature card is picked AS THE ABILITY GOES ON THE STACK (CAST_LOCK 'r2010Seq', needs opts.abilityTargets: Cancel backs it out) and re-checked at resolution (608.2b). X is chosen first (the 'x' sheet).
{
  const C = "Sequence Engine", COR = 'Coralhelm Commander', SPM = 'Spectacular Spider-Man';          // Coralhelm and Spider-Man are both creature cards of mana value 2; Memnite is mana value 0
  const by = (g, n) => g.battlefield.find(p => p.card.name === n), names = a => a.map(i => i.card.name).join();
  const idx = (g, p) => G.abilityMenu(g, p).findIndex(e => /Exile target creature card/.test(e.label + ' ' + e.cost));
  const fr = g => g.battlefield.filter(p => p.card.name === 'Fractal');
  // the caster: n Mountains, the Engine ready, Coralhelm Commander in its graveyard; every foe: Spectacular Spider-Man in its graveyard
  const scene = (g, foes, n) => { lands(g, n, 'Mountain'); const p = putOn(g, C); p.sick = false; p.enteredTurn = 1; g.hand = []; g.graveyard = [X.inst(g, COR)]; g.exile = []; foes.forEach(o => { o.graveyard = [X.inst(o, SPM)]; o.exile = []; o.activeTurn = false; }); g.activeTurn = true; return p; };
  // the autopilot / a seated person's default: an opponent's card first (the foe's Spider-Man), the Fractal gets 2 counters, the Engine none
  const did = (g, foes, p) => foes[0].exile.some(i => i.card.name === SPM) && !foes[0].graveyard.some(i => i.card.name === SPM) && g.graveyard.some(i => i.card.name === COR) && fr(g).length === 1 && fr(g)[0].counters === 2 && !(p.counters > 0) && p.tapped;
  T(`${C} [Practice]`, () => { const g = X.bare(3); const p = scene(g, [], 2); const r = G.useAbility(g, p, idx(g, p));          // no opponent: its own graveyard; two lands = X 2
    check(`${C} [Practice]: with no opponent X = 2 exiles your own Coralhelm Commander (mana value 2): the card is in exile (${names(g.exile)}), a 0/0 Fractal with 2 +1/+1 counters enters (${fr(g).map(q => q.counters)}), the Engine itself gets no counters (${p.counters || 0}) and is tapped`, !!r && g.exile.some(i => i.card.name === COR) && fr(g).length === 1 && fr(g)[0].counters === 2 && !(p.counters > 0) && p.tapped); });
  T(`${C} [Practice] no legal card`, () => { const g = X.bare(3); const p = scene(g, [], 3); g.graveyard = [X.inst(g, 'Memnite')]; G.useAbility(g, p, idx(g, p));
    check(`${C} [Practice] no legal card: X = 3 with only a mana value 0 creature card in the graveyard (no card of mana value 3) exiles nothing and makes no Fractal (${names(g.exile) || 'empty exile'}, ${fr(g).length} Fractals); the Memnite stays (${names(g.graveyard)})`, g.exile.length === 0 && fr(g).length === 0 && g.graveyard.some(i => i.card.name === 'Memnite')); });
  T(`${C} [Practice] sorcery`, () => { const g = X.bare(3); const p = scene(g, [], 2); g.activeTurn = false; const e = G.abilityMenu(g, p).find(q => /Exile target creature card/.test(q.label + ' ' + q.cost));
    check(`${C} [Practice] sorcery: the entry is offered only as a sorcery (blocked off your turn: ${e && e.ok ? 'OK?!' : e && e.why})`, !!e && !e.ok); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck with creatures that die
    const d2 = G.buildDeck([C, 'Island', 'Mountain', 'Plains', 'Swamp', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', COR].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 12 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); });
  for (const w of ['a', 'b']) T(`${C} [Duel auto ${w}]`, () => { const s = duel(), g = s[w], o = s[w === 'a' ? 'b' : 'a']; const p = scene(g, [o], 6); G.castPhase(g);
    check(`${C} [Duel auto ${w}]: the autopilot pays X = 2 for the best card it can reach, the opponent's Spectacular Spider-Man (mana value 2): exiled from THEIR graveyard, its own Coralhelm stays, the Fractal (not the Engine) has 2 counters (${fr(g).map(q => q.counters)}; exile ${names(o.exile)})`, did(g, [o], p)); });
  T(`${C} [Duel auto idle]`, () => { const s = duel(), g = s.a, o = s.b; const p = scene(g, [o], 6); g.graveyard = [X.inst(g, 'Memnite')]; o.graveyard = [X.inst(o, 'Memnite')]; const d0 = D.dump([g]); G.castPhase(g);
    check(`${C} [Duel auto idle]: with only mana value 0 creature cards (a 0/0 Fractal would die) the autopilot never activates it (Engine untapped ${!p.tapped}, ${fr(g).length} Fractals)`, !p.tapped && fr(g).length === 0 && o.exile.length === 0); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); const p = scene(s.a, [s.b], 6); return { s, p }; };
    const p1 = mk(), p2 = mk(); G.castPhase(p1.s.a); const qs = X.seated(p2.s.a, undefined, () => G.castPhase(p2.s.a));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join() || 'no question'})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.s.a, p1.s.b], [p2.s.a, p2.s.b]));
    // the person's own activation: the X sheet, then only mana value X creature cards from ANY graveyard (never the Memnite, never a battlefield creature); Cancel on the target sheet backs everything out
    const t = mk(); t.s.a.graveyard.push(X.inst(t.s.a, 'Memnite')); putOn(t.s.b, 'Wurmcoil Engine'); D.seat(t.s.a); let opts = null, xo = null, n = 0;
    const r = D.resolveSync([t.s.a, t.s.b], 0, gs => { const q = by(gs[0], C); G.useAbility(gs[0], q, idx(gs[0], q)); }, qq => { if (qq.kind === 'x') { xo = (qq.options || []).length; return 2; } if (qq.kind !== 'target') return 'auto'; if (!opts) opts = (qq.options || []).map(o => o.card ? o.card.name : o.name); return qq.cancel ? 'cancel' : 'auto'; });
    const untapped = t.s.a.battlefield.filter(q => q.card.name === 'Mountain' && !q.tapped).length;
    check(`${C} [Duel seated] Cancel: the target sheet lists only the two mana value 2 creature cards (${(opts || []).join(' | ')}; never the Memnite or the Wurmcoil), Cancel backs the activation out: nothing paid (${untapped}/6 Mountains untapped, Engine tapped ${t.p.tapped}), nothing exiled (${names(t.s.a.exile)}|${names(t.s.b.exile)})`, r === D.CANCEL && !!opts && opts.length === 2 && opts.includes(COR) && opts.includes(SPM) && untapped === 6 && !t.p.tapped && !t.s.a.exile.length && !t.s.b.exile.length && fr(t.s.a).length === 0, 'x options ' + xo); });
  T(`${C} [Pod]`, () => { const gs = pod(), g = gs[0], p = scene(g, gs.slice(1), 6); G.castPhase(g);
    check(`${C} [Pod]: the autopilot reaches every opponent's graveyard (not only the nearest) and takes the best card (the first opponent's Spider-Man): ${names(gs[1].exile) || 'none'}; the other two opponents' graveyards keep theirs (${gs[2].graveyard.length}, ${gs[3].graveyard.length}); one Fractal with 2 counters`, did(g, [gs[1]], p) && gs[2].graveyard.length === 1 && gs[3].graveyard.length === 1); });
  T(`${C} [Pod last foe]`, () => { const gs = pod(), g = gs[0], p = scene(g, gs.slice(1), 6); gs[1].graveyard = []; gs[2].graveyard = []; G.castPhase(g);
    check(`${C} [Pod last foe]: only the THIRD opponent has a creature card: the autopilot still finds and exiles it (${names(gs[3].exile) || 'none'})`, gs[3].exile.some(i => i.card.name === SPM) && fr(g).length === 1 && fr(g)[0].counters === 2); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); scene(gs[0], gs.slice(1), 6); return gs; };
    const a = mk(), b = mk(); G.castPhase(a[0]); const qs = X.seated(b[0], undefined, () => G.castPhase(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join() || 'no question'})`, legalQs(qs) && dumpEq(a, b));
    const c = mk(); c[3].graveyard = [X.inst(c[3], COR)]; D.seat(c[0]); let seen = null;
    D.resolveSync(c, 0, gs => { const q = by(gs[0], C); G.useAbility(gs[0], q, idx(gs[0], q)); }, qq => { if (qq.kind === 'x') return 2; if (qq.kind !== 'target') return 'auto'; seen = (qq.options || []).slice(); return seen.length - 1; });          // the last option is the third opponent's card (the options run caster, first, second, third)
    check(`${C} [Pod with a person] pick: the target sheet lists the creature cards of all four graveyards (${seen && seen.length}) and the third opponent's pick is exiled from THEIR graveyard (${names(c[3].exile) || 'none'})`, !!seen && seen.length === 4 && c[3].exile.some(i => i.card.name === COR) && c[3].graveyard.length === 0 && c[1].graveyard.length === 1 && c[2].graveyard.length === 1 && fr(c[0]).length === 1); });
  // Remote: the 'x' sheet and the 'target' sheet reach the asking seat; two legal creature cards (the caster's Coralhelm, the foe's Spider-Man); seat 0 exiles the Coralhelm (its own), seat 1 the foe's Spider-Man
  REMOTE.push(async () => { for (const sd of [0, 1]) { try {
    const want = sd === 0 ? COR : SPM;
    const bd = () => { const r = mkRemote(C, sd); const g = r.gs[sd], o = r.gs[1 - sd]; g.battlefield = []; scene(g, [o], 6); g.graveyard.push(X.inst(g, 'Memnite')); return r; };          // R21-03: a mana value 0 creature card too: X has two legal values (0, 2), so the 'x' sheet is asked
    const r = await remote(bd, gs => { const p = by(gs[sd], C); G.useAbility(gs[sd], p, idx(gs[sd], p)); }, qq => { if (qq.kind === 'x') return (qq.options || []).findIndex(o => /2/.test(String(o && o.name || o))); if (qq.kind !== 'target') return 'auto'; const i = (qq.options || []).findIndex(o => o && o.card && o.card.name === want); return i < 0 ? 'auto' : i; });
    const asked = (r.shown[sd].find(q => q.kind === 'target') || { names: [] }).names;
    const okState = r.devs.every(d => { const g = d.gs[sd], o = d.gs[1 - sd], f = fr(g); return f.length === 1 && f[0].counters === 2 && (sd === 0 ? g.exile.some(i => i.card.name === COR) && o.graveyard.some(i => i.card.name === SPM) : o.exile.some(i => i.card.name === SPM) && g.graveyard.some(i => i.card.name === COR)); });
    check(`${C} [Remote s${sd}]: the X sheet and the target sheet reach seat ${sd} ('${sd}:x', '${sd}:target' in the log: ${r.log.join(' ')}) with two legal choices (${asked.join(' | ')}); seat ${sd} picks ${want}; both devices identical, no desync or hang`, r.log.includes(`${sd}:x`) && r.log.includes(`${sd}:target`) && asked.length === 2 && okState && r.same && !r.desync && !r.hang, r.log.join(' ') + ' ' + JSON.stringify(r.shown[sd]));
  } catch (e) { check(`${C} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } } });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
