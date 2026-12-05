// r21-02: Star Trek "other" leftovers: Georgiou Terran Emperor, Kobayashi Maru Scenario, Fleet Captain Christopher Pike, Lwaxana Troi Charming Guest, Boarding Action, Transporter Malfunction, Pattern Buffer Preservation, Julian Bashir Frontier Doctor, Sins of the Father.
// Six-mode checks (tools/new-card-test.js layout): every check is labelled '<card> [mode]' (tools/matrix-check.js reads them). One table entry per card drives card7() below.
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Target timing: Kobayashi's mode and Hail's target are picked as the upkeep trigger goes on the stack (a trigger has no Cancel); Pike's two targets, Lwaxana's creature and Julian Bashir's graveyard card are picked as the ability / trigger goes on the stack (Cancel backs an activation out); Sins III's player is picked as the chapter goes on the stack; Transporter Malfunction's target and Beam me up's returned creature are picked as the spell is cast (Cancel).
const X = require('./ct51-lib.js')(["Georgiou, Terran Emperor", "Kobayashi Maru Scenario", "Fleet Captain Christopher Pike", "Lwaxana Troi, Charming Guest", "Julian Bashir, Frontier Doctor", "Sins of the Father", "Boarding Action", "Transporter Malfunction", "Pattern Buffer Preservation", "Mulldrifter"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {}, REMOTE = [];
const on = (g, n) => g.battlefield.find(p => p.card.name === n);
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const useRe = (g, p, re) => { const k = menuIdx(g, p, re); if (k < 0) return false; G.useAbility(g, p, k); return true; };
const fresh = p => { p.sick = false; p.enteredTurn = 1; return p; };
// the caster g gets ten lands (five names) and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); if (o) { putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); } if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };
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
const Q_SKIP = ['priority', 'pay', 'resolve'];

// card7(C, d): the whole matrix for one card. d = { board(g, o), play(g), expect(g, os, mode, s, step), seq: question kinds, pick(qq, s, n, step), steps: [{ step, kind, n }], podBoard(gs), podExpect(gs), cancel: [{ kind, nth, start(t) -> fn, ok(t) }], noRemote: reason, goldfishCopies }
function card7(C, d) {
  SPEC[C] = { board: d.board };
  T(`${C} [Practice]`, () => { const g = X.bare(3); board(g, null, C); d.play(g); check(`${C} [Practice]: played with no opponent, no throw, and the result (${d.practiceWhat})`, d.expect(g, [], 'practice'), 'hand ' + g.hand.length + ' bf ' + X.names(g)); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); d.play(s.a); check(`${C} [Duel auto a]: the first seat plays it against the autopilot, and the result (${d.autoWhat})`, d.expect(s.a, [s.b], 'auto'), X.names(s.a) + ' | ' + X.names(s.b)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); d.play(s.b); check(`${C} [Duel auto b]: the second seat plays it (the opponent's cards are the first seat's), and the result`, d.expect(s.b, [s.a], 'auto'), X.names(s.b) + ' | ' + X.names(s.a)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); d.play(p1.a); const qs = X.seated(p2.a, undefined, () => d.play(p2.a));
    const kinds = qs.map(x => x.d.kind).filter(k => !Q_SKIP.includes(k));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (d.seq || []).every(k => kinds.includes(k)), qs.length + ' questions');
    if (d.seq && d.seq.length) check(`${C} [Duel seated] sequence: the questions arrive in the order ${d.seq.join(' > ')}`, kinds.join('>') === d.seq.join('>'), kinds.join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    for (const c of d.cancel || []) { const t = mk(), run = c.start(t); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, run, qq => { if (Q_SKIP.includes(qq.kind)) return 'auto'; if (n++ === c.nth && qq.cancel && qq.kind === c.kind) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel ${c.label}: ${c.what}`, r === D.CANCEL && asked !== null && c.ok(t), 'asked ' + asked + ' result ' + String(r)); }
    if (d.noCancel) na(`${C} [Duel seated] Cancel`, d.noCancel);
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); if (d.podBoard) d.podBoard(gs); d.play(gs[0]); check(`${C} [Pod]: all three opponents (not only the nearest) are handled (${d.podWhat})`, (d.podExpect || (g => d.expect(g[0], g.slice(1), 'pod')))(gs), X.names(gs[0])); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); if (d.podBoard) d.podBoard(gs); return gs; };
    const a = mk(), b = mk(); d.play(a[0]); const qs = X.seated(b[0], undefined, () => d.play(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
    if (d.podOpts) check(`${C} [Pod with a person] options: ${d.podOpts.what}`, d.podOpts.ok(qs), qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
  });
  if (d.noRemote) { na(`${C} [Remote]`, d.noRemote); REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => d.play(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: ${d.noRemoteWhy || 'no question'}, both devices play the same action, no desync or hang`, r.same && !r.desync && !r.hang && d.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote', 0, 0), r.log.join(' ')); }); }
  for (const st of d.steps || []) for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s) at the step's question
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => d.play(gs[s]), qq => { if (Q_SKIP.includes(qq.kind) || qq.seat !== s) return 'auto'; return n++ === st.n ? (d.pick ? d.pick(qq, s, st) : Math.min(s, Math.max(0, (qq.options || []).length - 1))) : 'auto'; });
      const done = gs => d.expect(gs[s], [gs[1 - s]], 'remote', s, st.step);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + st.kind);
      check(`${C} [Remote s${s} step ${st.step} ${st.kind}]: a question reaches seat ${s} (${s}:${st.kind}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step ${st.step} ${st.kind}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

const isC = q => /Creature/.test(q.card.type_line || ''), foesOf = g => (g.match && g.match.pod ? g.match.players.filter(x => x !== g) : g.opp ? [g.opp] : []);
const nm = g => g.battlefield.map(p => p.card.name), offs = g => g.battlefield.filter(q => q.token && q.card.name === 'Officer').length, Gn = 'Georgiou, Terran Emperor';
// ---- Georgiou, Terran Emperor (104.3b): 0 or less life is no loss for its controller; the end step: lose 3, draw a card, then with 0 or less life ten Officers (checked after the loss and the draw)
{
  const C = Gn;
  card7(C, {
    practiceWhat: 'life 2 -> -1 with no opponent to end the game: ten Officers, one card drawn', autoWhat: 'life 2 -> -1, ten Officers, the game goes on (no winner), the opponent untouched',
    play: g => { const p = fresh(putOn(g, C)); g.life = 2; g.activeTurn = true; G.endTurn(g); },
    expect: (g, os, mode) => g.life === -1 && offs(g) === 10 && !g.dead && g.hand.length === 1 && os.every(o => offs(o) === 0 && !o.dead) && (!g.match || g.match.winner == null),
    steps: [], noRemote: 'the card asks no question (the life loss, the draw and the tokens are automatic)', noRemoteWhy: 'no question',
    noCancel: 'a static ability and a triggered ability: nothing is cast with a choice, nothing to back out of',
    podWhat: 'only Georgiou\'s controller gets Officers and survives at -1 life; no opponent is eliminated or changed', podExpect: gs => gs[0].life === -1 && offs(gs[0]) === 10 && !gs[0].dead && gs.slice(1).every(o => offs(o) === 0 && !o.dead) && gs[0].match.winner == null,
  });
  T(`${C} [Practice] life above 0`, () => { const g = X.bare(3); board(g, null, C); fresh(putOn(g, C)); g.life = 5; g.activeTurn = true; G.endTurn(g); check(`${C} [Practice] life above 0: 5 -> 2, a card drawn and NO Officers (the check comes after the loss)`, g.life === 2 && offs(g) === 0 && g.hand.length === 1); });
  T(`${C} [Duel auto a] without Georgiou 0 life loses`, () => { const s = duel(); board(s.a, s.b, C); s.a.life = 0; G.sba(s.a, []); check(`${C} [Duel auto a] without Georgiou: a player at 0 life loses the game (the opponent wins)`, s.a.match.winner === s.b.pid); });
  T(`${C} [Duel auto a] with Georgiou 0 life does not lose`, () => { const s = duel(); board(s.a, s.b, C); fresh(putOn(s.a, C)); s.a.life = -5; G.sba(s.a, []); check(`${C} [Duel auto a] with Georgiou at -5 life: the game is still on`, s.a.match.winner == null && !s.a.dead); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); fresh(putOn(s.b, C)); s.b.life = -2; s.a.life = 0; G.sba(s.a, []); check(`${C} [Duel auto b] the opponent controls it: only THEIR life total is exempt: the first seat at 0 life loses, the Georgiou player (at -2) does not`, s.a.match.winner === s.b.pid); });
  T(`${C} [Duel auto b] it leaves`, () => { const s = duel(); board(s.b, s.a, C); const p = fresh(putOn(s.b, C)); s.b.life = -1; G.sba(s.b, []); const alive = s.b.match.winner == null; G.applyEffects(s.b, [{ type: 'wrath', minPower: 0 }], null, [], null); G.sba(s.b, []); check(`${C} [Duel auto b] when it leaves the battlefield a player at -1 life loses at once (alive with it: ${alive})`, alive && s.b.match.winner === s.a.pid); });
  T(`${C} [Pod] a player without it still loses at 0`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); fresh(putOn(gs[1], C)); gs[1].life = -3; gs[2].life = 0; G.sba(gs[0], []); G.sba(gs[1], []); G.sba(gs[2], []); check(`${C} [Pod] a Pod: the Georgiou player at -3 is NOT out, the player at 0 without Georgiou is out`, !gs[1].dead && gs[2].dead); });
}

// ---- Kobayashi Maru Scenario (700.2): at your upkeep choose one that hasn't been chosen: Hail / Sensors / Transport / Abandon Ship; the mode and Hail's target are picked as the trigger goes on the stack
{
  const C = 'Kobayashi Maru Scenario', kob = g => on(g, C), small = g => ['Llanowar Elves', 'Memnite'].map(n => g.battlefield.find(q => q.card.name === n)).filter(Boolean);
  const play = g => { const k = (cast(g, C), kob(g)); k.r2102Done = ['Sensors', 'Abandon Ship']; g.hand = []; g.activeTurn = true; G.beginTurn(g); };          // Sensors and Abandon Ship already chosen: the sheet lists Hail and Transport
  card7(C, {
    board: (g, o) => { if (o) { putOn(o, 'Llanowar Elves'); putOn(o, 'Memnite'); } },
    practiceWhat: 'no opponent: Hail has no target, so the autopilot chooses Transport: two Officers', autoWhat: 'Hail: the opponent\'s best creature with mana value 3 or less goes back to its hand (Serra Angel and Wurmcoil Engine are too big)',
    play, expect: (g, os, mode, s, step) => { const k = kob(g); if (mode === 'practice') return offs(g) === 2 && k.r2102Done.includes('Transport'); if (mode === 'remote' && step === 1 && s === 1) return offs(g) === 2 && k.r2102Done.includes('Transport') && os[0].hand.length === 0; const bounced = os.reduce((n, o) => n + o.hand.length, 0); const t = mode === 'remote' ? ['Llanowar Elves', 'Memnite'][s] : null; return k.r2102Done.includes('Hail') && bounced === 1 && offs(g) === 0 && (!t || os[0].hand.some(i => i.card.name === t)); },
    seq: ['mode', 'target'], steps: [{ step: 1, kind: 'mode', n: 0 }, { step: 2, kind: 'target', n: 1 }],
    noCancel: 'a triggered ability has no Cancel (603.3): the mode and the target are chosen as it goes on the stack and cannot be backed out',
    podBoard: gs => { },
    podWhat: 'Hail reaches ONE creature of the three opponents (any of them, never the caster\'s own): exactly one card goes back to a hand', podExpect: gs => kob(gs[0]).r2102Done.includes('Hail') && gs.slice(1).reduce((n, o) => n + o.hand.length, 0) === 1 && nm(gs[0]).includes('Llanowar Elves'),
    podOpts: { what: 'Hail\'s target sheet lists the small creatures of ALL THREE opponents (Elves and Memnite of each), never the caster\'s own Elves', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2102Hail'); return !!t && (t.d.options || []).length >= 6 && (t.d.options || []).every(q => q.card.name !== 'Serra Angel' && q.card.name !== 'Wurmcoil Engine'); } },
  });
  T(`${C} [Duel auto a] every mode once`, () => { const s = duel(); board(s.a, s.b, C); putOn(s.b, 'Llanowar Elves'); cast(s.a, C); const k = kob(s.a); s.a.hand = []; const seen = []; for (let i = 0; i < 5; i++) { s.a.activeTurn = true; G.beginTurn(s.a); seen.push((k.r2102Done || []).length); } check(`${C} [Duel auto a] four upkeeps choose four DIFFERENT modes (700.2): Sensors, Hail, Transport, Abandon Ship (${(k.r2102Done || []).join()}); the fifth finds none left`, seen.join() === '1,2,3,4,4' && new Set(k.r2102Done).size === 4 && k.r2102Done[3] === 'Abandon Ship'); });
  T(`${C} [Duel auto a] Abandon Ship loses`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const k = kob(s.a); k.r2102Done = ['Hail', 'Sensors', 'Transport']; s.a.activeTurn = true; G.beginTurn(s.a); check(`${C} [Duel auto a] Abandon Ship (the last mode left): its controller loses the game, the opponent wins`, s.a.match.winner === s.b.pid); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); putOn(s.a, 'Llanowar Elves'); cast(s.b, C); const k = kob(s.b); k.r2102Done = ['Sensors', 'Abandon Ship']; s.b.hand = []; s.b.activeTurn = true; G.beginTurn(s.b); check(`${C} [Duel auto b] the second seat controls it: Hail returns the FIRST seat's Elves (never its own), Sensors is not offered again`, s.a.hand.some(i => i.card.name === 'Llanowar Elves') && s.b.hand.length === 1 && k.r2102Done.includes('Hail')); });
  T(`${C} [Duel seated] a mode already chosen is not offered`, () => { const s = duel(); board(s.a, s.b, C); putOn(s.b, 'Llanowar Elves'); cast(s.a, C); const k = kob(s.a); k.r2102Done = ['Sensors', 'Hail']; s.a.activeTurn = true; let opts = null; X.seated(s.a, dd => { if (dd.kind === 'mode' && !opts) opts = dd.options.map(o => o.mode); }, () => G.beginTurn(s.a)); check(`${C} [Duel seated] the sheet lists only the modes not chosen yet (${opts})`, opts && opts.join() === 'Transport,Abandon Ship'); });
  T(`${C} [Duel seated] Hail up to one target`, () => { const s = duel(); board(s.a, s.b, C); putOn(s.b, 'Llanowar Elves'); cast(s.a, C); const k = kob(s.a); k.r2102Done = ['Sensors', 'Transport', 'Abandon Ship']; s.a.activeTurn = true; X.seated(s.a, dd => dd.kind === 'target' && dd.what === 'r2102Hail' ? null : undefined, () => G.beginTurn(s.a)); check(`${C} [Duel seated] Hail says "up to one": choosing no target returns nothing`, s.b.hand.length === 0 && nm(s.b).includes('Llanowar Elves')); });
}

// ---- Fleet Captain Christopher Pike: Yes {1},{T}: untap two other target creatures. No {2},{T}: tap two other target creatures. Both targets are picked as the ability goes on the stack
{
  const C = 'Fleet Captain Christopher Pike', pk = g => on(g, C);
  const play = g => { cast(g, C); fresh(pk(g)); g.activeTurn = true; g.battlefield.filter(q => q.card.name === 'Llanowar Elves' || q.card.name === 'Memnite').forEach(q => { q.tapped = true; }); useRe(g, pk(g), /^Untap two other/i); };
  card7(C, {
    board: g => { fresh(putOn(g, 'Memnite', true)); },
    practiceWhat: 'Elves and Memnite (both tapped) are untapped, Pike is tapped', autoWhat: 'the two tapped creatures of its controller untap; the opponent\'s creatures are untouched',
    play, expect: (g, os, mode, s) => { const e = on(g, 'Llanowar Elves'), m = on(g, 'Memnite'), pp = pk(g); if (mode === 'remote') return pp.tapped && !m.tapped && (s === 0 ? !e.tapped : e.tapped); return !e.tapped && !m.tapped && pp.tapped && os.every(o => o.battlefield.every(q => !q.tapped)); },
    seq: ['target'], steps: [{ step: 1, kind: 'target', n: 0 }], pick: (qq, s) => [s, s + 1],
    cancel: [{ label: 'ability', nth: 0, kind: 'target', what: 'the two targets are picked as the ability goes on the stack: Cancel backs the activation out (Pike stays untapped, nothing untaps)', start: t => { cast(t.a, C); const p = fresh(pk(t.a)); t.p = p; t.a.battlefield.filter(q => q.card.name === 'Llanowar Elves' || q.card.name === 'Memnite').forEach(q => { q.tapped = true; }); t.a.activeTurn = true; return gs => useRe(gs[0], gs[0].battlefield.find(q => q.iid === p.iid), /^Untap two other/i); }, ok: t => !t.p.tapped && t.a.battlefield.filter(q => q.card.name === 'Llanowar Elves' || q.card.name === 'Memnite').every(q => q.tapped) }],
    podWhat: 'Yes untaps two of the caster\'s own tapped creatures; no opponent creature is touched', podExpect: gs => !on(gs[0], 'Llanowar Elves').tapped && !on(gs[0], 'Memnite').tapped && gs.slice(1).every(o => o.battlefield.every(q => q.card.name === 'Memnite' ? q.tapped : !q.tapped)),
    podOpts: { what: 'the target sheet lists every other creature on the table: the caster\'s Elves and Memnite plus Elves, Serra Angel and Wurmcoil Engine of each of the three opponents, never Pike himself', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2102Tap2'); return !!t && (t.d.options || []).length >= 11 && (t.d.options || []).every(q => q.card.name !== C); } },
  });
  T(`${C} [Duel auto a] No taps two creatures`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); fresh(pk(s.a)); const ts = s.b.battlefield.filter(q => q.card.name === 'Serra Angel' || q.card.name === 'Wurmcoil Engine'); useRe(s.a, pk(s.a), /^Tap two other/i); check(`${C} [Duel auto a] No ({2},{T}): the autopilot taps the opponent's two best creatures, Pike is tapped`, ts.every(q => q.tapped) && pk(s.a).tapped); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); fresh(pk(s.b)); useRe(s.b, pk(s.b), /^Tap two other/i); check(`${C} [Duel auto b] the second seat controls it: it taps the FIRST seat's two big creatures, not its own`, s.a.battlefield.filter(q => q.card.name === 'Serra Angel' || q.card.name === 'Wurmcoil Engine').every(q => q.tapped) && pk(s.b).tapped); });
  T(`${C} [Duel auto a] needs two other creatures`, () => { const s = duel(); board(s.a, s.b, C); s.a.battlefield = s.a.battlefield.filter(q => !isC(q)); s.b.battlefield = []; cast(s.a, C); const p = fresh(pk(s.a)); const k = menuIdx(s.a, p, /^Untap two other/i); check(`${C} [Duel auto a] with no other creature on the table the ability is listed but not usable`, k >= 0 && !G.abilityMenu(s.a, p)[k].ok); });
  T(`${C} [Duel seated] picks any two creatures`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); const p = fresh(pk(s.a)); const ang = s.b.battlefield.find(q => q.card.name === 'Serra Angel'), wur = s.b.battlefield.find(q => q.card.name === 'Wurmcoil Engine'); ang.tapped = true; wur.tapped = true; X.seated(s.a, dd => dd.kind === 'target' && dd.what === 'r2102Tap2' ? [ang, wur] : undefined, () => useRe(s.a, p, /^Untap two other/i)); check(`${C} [Duel seated] a person untaps two of the OPPONENT's creatures (Yes may target any other creature)`, !ang.tapped && !wur.tapped); });
}

// ---- Lwaxana Troi, Charming Guest: you may choose not to untap her; {2},{T}: choose another target creature you control; while she stays tapped its triggered abilities trigger an additional time
{
  const C = 'Lwaxana Troi, Charming Guest', JB = 'Julian Bashir, Frontier Doctor', lw = g => on(g, C), jb = g => on(g, JB), back = g => ['Llanowar Elves', 'Memnite'].filter(n => g.battlefield.some(q => q.card.name === n && !q.token)).length;
  const attack = g => { const j = jb(g); foesOf(g).forEach(o => { o.battlefield = o.battlefield.filter(q => !isC(q)); }); g.activeTurn = true; g.combatDone = false; g.forceAttackers = [j.iid]; G.combat(g); g.forceAttackers = null; };
  const play = g => { cast(g, C); fresh(lw(g)); g.activeTurn = true; useRe(g, lw(g), /choose another/i); attack(g); };
  card7(C, {
    board: g => { fresh(putOn(g, JB)); g.graveyard.push(X.inst(g, 'Llanowar Elves'), X.inst(g, 'Memnite')); },
    practiceWhat: 'Julian Bashir (the creature with the best triggers) is chosen; attacking, his trigger happens twice: both graveyard creatures return', autoWhat: 'Lwaxana taps, Julian Bashir attacks, his attack trigger happens twice (Elves AND Memnite return)',
    play, expect: (g, os, mode, s) => { const e = g.battlefield.find(q => q.card.name === 'Llanowar Elves' && q.iid !== undefined && !q.token); if (mode === 'remote') return lw(g).tapped && (s === 0 ? !!on(g, 'Llanowar Elves').r2102By && !jb(g).r2102By && g.graveyard.length === 1 : jb(g).r2102By.includes(lw(g)) && g.graveyard.length === 0); return lw(g).tapped && jb(g).r2102By && jb(g).r2102By.includes(lw(g)) && g.graveyard.length === 0 && g.battlefield.filter(q => q.card.name === 'Memnite').length >= 1; },
    seq: ['target', 'target', 'target'], steps: [{ step: 1, kind: 'target', n: 0 }],
    cancel: [{ label: 'ability', nth: 0, kind: 'target', what: 'the creature is picked as the ability goes on the stack: Cancel backs the activation out (Lwaxana stays untapped, nothing is chosen)', start: t => { cast(t.a, C); const p = fresh(lw(t.a)); t.p = p; t.a.activeTurn = true; return gs => useRe(gs[0], gs[0].battlefield.find(q => q.iid === p.iid), /choose another/i); }, ok: t => !t.p.tapped && !jb(t.a).r2102By }],
    podWhat: 'Lwaxana doubles ONLY her controller\'s creature: the three opponents\' graveyards and boards are untouched', podExpect: gs => jb(gs[0]).r2102By.includes(lw(gs[0])) && gs[0].graveyard.length === 0 && gs.slice(1).every(o => !o.battlefield.some(q => q.r2102By)),
    podOpts: { what: 'the creature sheet lists only creatures the caster controls (Elves, Julian Bashir, Serra Angel, Wurmcoil Engine: four), never Lwaxana herself', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'r2102Echo'); return !!t && (t.d.options || []).length === 4 && (t.d.options || []).every(q => q.card.name !== C); } },
  });
  T(`${C} [Duel auto a] without it one trigger`, () => { const s = duel(); board(s.a, s.b, C); attack(s.a); check(`${C} [Duel auto a] baseline without Lwaxana: the attack trigger happens once, one creature returns and one stays in the graveyard`, s.a.graveyard.length === 1); });
  T(`${C} [Duel auto a] untapped again`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); fresh(lw(s.a)); s.a.activeTurn = true; useRe(s.a, lw(s.a), /choose another/i); lw(s.a).tapped = false; attack(s.a); check(`${C} [Duel auto a] the doubling lasts only while she remains tapped: untapped, the trigger happens once`, s.a.graveyard.length === 1); });
  T(`${C} [Duel auto a] stays tapped`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); fresh(lw(s.a)); s.a.activeTurn = true; useRe(s.a, lw(s.a), /choose another/i); G.untapStep(s.a, []); check(`${C} [Duel auto a] "you may choose not to untap": R22-03 value bar: Julian Bashir's attack trigger has nothing to return here (no creature card in the graveyard), so the doubling is worth nothing: the autopilot untaps her (r22-03 holds the case where it keeps her tapped)`, !lw(s.a).tapped && !(jb(s.a).r2102By || []).length); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); fresh(lw(s.b)); s.b.activeTurn = true; useRe(s.b, lw(s.b), /choose another/i); attack(s.b); check(`${C} [Duel auto b] the second seat controls it: its Julian triggers twice and the first seat's creatures are never chosen`, s.b.graveyard.length === 0 && !s.a.battlefield.some(q => q.r2102By)); });
  T(`${C} [Duel seated] may choose not to untap`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); fresh(lw(s.a)); s.a.activeTurn = true; useRe(s.a, lw(s.a), /choose another/i); let asked = 0; X.seated(s.a, dd => { if (dd.kind === 'protect' && /keep .* tapped/i.test(String(dd.options[0]))) { asked++; return null; } }, () => G.untapStep(s.a, [])); check(`${C} [Duel seated] the untap step asks the person whether to keep her tapped; declining untaps her and ends the doubling (asked ${asked})`, asked === 1 && !lw(s.a).tapped && !jb(s.a).r2102By.includes(lw(s.a))); });
}

// ---- Julian Bashir, Frontier Doctor: whenever he attacks, return target creature card with mana value X or less from your graveyard to the battlefield, X = his power; the card is picked as the trigger goes on the stack (608.2b)
{
  const C = JB0(), jb = g => on(g, C);
  function JB0() { return 'Julian Bashir, Frontier Doctor'; }
  const attack = g => { const j = jb(g) || fresh(putOn(g, C)); foesOf(g).forEach(o => { o.battlefield = o.battlefield.filter(q => !isC(q)); }); g.activeTurn = true; g.combatDone = false; g.forceAttackers = [j.iid]; G.combat(g); g.forceAttackers = null; };
  card7(C, {
    board: g => { g.graveyard.push(X.inst(g, 'Llanowar Elves'), X.inst(g, 'Memnite'), X.inst(g, 'Serra Angel')); fresh(putOn(g, C)); },
    practiceWhat: 'power 1: Elves or Memnite (never the mana value 5 Serra Angel) returns from the graveyard', autoWhat: 'a creature card with mana value 1 or less returns; Serra Angel stays',
    play: g => attack(g), expect: (g, os, mode, s) => { const names = nm(g), gy = g.graveyard.map(i => i.card.name), ret = names.filter(n => n === 'Llanowar Elves' || n === 'Memnite').length === 2;
      if (mode === 'remote') return ret && gy.includes('Serra Angel') && (s === 0 ? !gy.includes('Llanowar Elves') && gy.includes('Memnite') : !gy.includes('Memnite') && gy.includes('Llanowar Elves'));
      return ret && gy.includes('Serra Angel') && gy.filter(n => n === 'Llanowar Elves' || n === 'Memnite').length === 1; },
    seq: ['target'], steps: [{ step: 1, kind: 'target', n: 0 }],
    noCancel: 'a triggered ability has no Cancel (603.3): the graveyard card is chosen as the trigger goes on the stack',
    podBoard: gs => gs.slice(1).forEach(o => o.graveyard.push(X.inst(o, 'Llanowar Elves'))),
    podWhat: 'only the attacker\'s OWN graveyard is used: every opponent\'s graveyard keeps its Elves', podExpect: gs => gs.slice(1).every(o => o.graveyard.some(i => i.card.name === 'Llanowar Elves')) && gs[0].graveyard.filter(i => i.card.name === 'Llanowar Elves' || i.card.name === 'Memnite').length === 1,
    podOpts: { what: 'the sheet lists only the creature cards of the attacker\'s own graveyard with mana value 1 or less (Elves, Memnite): two options, none of the opponents\' cards', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'graveyard'); return !!t && (t.d.options || []).length === 2; } },
  });
  T(`${C} [Duel auto a] power counts`, () => { const s = duel(); board(s.a, s.b, C); jb(s.a).counters = 4; s.a.graveyard = [X.inst(s.a, 'Serra Angel'), X.inst(s.a, 'Wurmcoil Engine')]; attack(s.a); check(`${C} [Duel auto a] X is his power: with +1/+1 counters (power 5) the mana value 5 Serra Angel can return, Wurmcoil Engine (6) cannot`, nm(s.a).includes('Serra Angel') && s.a.graveyard.some(i => i.card.name === 'Wurmcoil Engine')); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); s.a.graveyard.push(X.inst(s.a, 'Llanowar Elves')); attack(s.b); check(`${C} [Duel auto b] the second seat controls it: it returns a creature from its OWN graveyard, the first seat's graveyard keeps its Elves`, s.b.graveyard.filter(i => i.card.name === 'Llanowar Elves' || i.card.name === 'Memnite').length === 1 && s.a.graveyard.some(i => i.card.name === 'Llanowar Elves')); });
  T(`${C} [Duel seated] no legal card`, () => { const s = duel(); board(s.a, s.b, C); s.a.graveyard = [X.inst(s.a, 'Serra Angel')]; const qs = X.seated(s.a, undefined, () => attack(s.a)); check(`${C} [Duel seated] a graveyard with only a mana value 5 creature: nothing can be targeted, no question is asked and nothing returns`, !qs.some(x => x.d.kind === 'target' && x.d.what === 'graveyard') && s.a.graveyard.some(i => i.card.name === 'Serra Angel')); });
}

// ---- Sins of the Father (Saga): I each opponent sacrifices a nontoken creature of their choice; II for each opponent, you create a 2/1 haste Klingon Warrior; III exile target player's graveyard, each opponent loses life equal to the creature cards exiled this way
{
  const C = 'Sins of the Father', war = g => g.battlefield.filter(q => q.token && q.card.name === 'Klingon Warrior');
  const play = g => { cast(g, C); g.activeTurn = true; G.beginTurn(g); G.beginTurn(g); };
  card7(C, {
    board: (g, o) => { if (o) { o.graveyard.push(X.inst(o, 'Memnite'), X.inst(o, 'Llanowar Elves'), X.inst(o, 'Lightning Bolt')); } else g.graveyard.push(X.inst(g, 'Memnite')); },
    practiceWhat: 'no opponent: chapter I does nothing, chapter II makes one Warrior (the goldfish table has one opponent), chapter III exiles the only graveyard', autoWhat: 'I: the opponent sacrifices a nontoken creature; II: one Warrior; III: the opponent\'s graveyard (Memnite, Elves, Bolt, Serra Angel) is exiled and they lose 3 life (three creature cards)',
    play, expect: (g, os, mode, s) => { if (mode === 'practice') return war(g).length === 1 && !g.graveyard.some(i => i.card.name === 'Memnite') && g.exile.some(i => i.card.name === 'Memnite');
      const o = os[0]; if (mode === 'remote') return war(g).length === 1 && (s === 0 ? o.life === 40 && o.graveyard.length >= 3 : o.life < 40 && o.graveyard.length === 0);
      return war(g).length === 1 && o.graveyard.length === 0 && o.exile.length >= 4 && o.life === 37 && o.battlefield.filter(q => isC(q) && !q.token).length === 1; },
    seq: ['player'], steps: [{ step: 1, kind: 'player', n: 0 }],
    noCancel: 'a Saga chapter is a triggered ability (603.3): the player is chosen as the chapter goes on the stack and cannot be backed out',
    podWhat: 'I: every opponent sacrifices; II: three Warriors (one per opponent); III: one chosen graveyard is exiled and EACH of the three opponents loses the life',
    podBoard: gs => { },
    podExpect: gs => war(gs[0]).length === 3 && gs.slice(1).every(o => o.battlefield.filter(q => isC(q) && !q.token).length === 2 && o.life === 37) && gs.slice(1).filter(o => o.graveyard.length === 0).length === 1 && gs[0].life === 40,
    podOpts: { what: 'the chapter III sheet lists ALL FOUR players (the caster too), not only the nearest opponent', ok: qs => { const t = qs.find(x => x.d.kind === 'player' && x.d.what === 'r2102Yard'); return !!t && (t.d.options || []).length === 4; } },
  });
  T(`${C} [Duel auto a] creature cards only count`, () => { const s = duel(); board(s.a, s.b, C); s.b.battlefield = []; s.b.graveyard = [X.inst(s.b, 'Lightning Bolt'), X.inst(s.b, 'Lightning Bolt')]; cast(s.a, C); s.a.activeTurn = true; G.beginTurn(s.a); G.beginTurn(s.a); check(`${C} [Duel auto a] chapter III: two noncreature cards exiled, no life lost (the loss counts creature cards only)`, s.b.life === 40 && s.b.graveyard.length === 0 && s.b.exile.length === 2); });
  T(`${C} [Duel auto a] tokens survive chapter I`, () => { const s = duel(); board(s.a, s.b, C); s.b.battlefield = []; G.applyEffects(s.b, [{ type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['R'], subtypes: ['Officer'], keywords: [], artifact: false, name: 'Officer' }], null, [], null); putOn(s.b, 'Memnite'); cast(s.a, C); check(`${C} [Duel auto a] chapter I: "nontoken": the opponent sacrifices Memnite and keeps the Officer token`, offs(s.b) === 1 && !nm(s.b).includes('Memnite')); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); s.b.activeTurn = true; G.beginTurn(s.b); G.beginTurn(s.b); check(`${C} [Duel auto b] the second seat controls it: the first seat sacrifices, the second seat gets the Warrior and the first seat's graveyard is exiled`, war(s.b).length === 1 && war(s.a).length === 0 && s.a.graveyard.length === 0 && s.a.life === 37); });
  T(`${C} [Duel seated] may target its own graveyard`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); s.a.activeTurn = true; G.beginTurn(s.a); let opts = null; X.seated(s.a, dd => { if (dd.kind === 'player' && dd.what === 'r2102Yard') { opts = dd.options.length; return s.a; } }, () => G.beginTurn(s.a)); check(`${C} [Duel seated] a person may choose their own graveyard (${opts} players listed): then nobody loses life`, opts === 2 && s.b.life === 40 && s.b.graveyard.length >= 3); });
}

// ---- Beam me up (Boarding Action {2}{R}, Transporter Malfunction {3}{R}{R}{R}, Pattern Buffer Preservation {1}{B}): cast from the graveyard if you also return a creature you control to its owner's hand; then exile the spell
// (the keyword itself was taught in TEACH-381; here each card is cast from the hand and then beamed back, and the cost line is proved by the exile, the returned creature and the second resolution)
const beamCancel = (C, kind, what) => T(`${C} [Duel seated] Cancel ${what}`, () => { const s = duel(); board(s.a, s.b, C); lands(s.a, 2, 'Mountain'); putOn(s.a, 'Memnite'); cast(s.a, C); const i = s.a.graveyard.find(x => x.card.name === C); i.fbCast = true; const before = X.names(s.a) + '|' + s.b.life + '|' + s.a.hand.length; let asked = 0;
  X.seated(s.a, d => { if (d.kind === 'target' && d.what === kind) { asked++; return D.CANCEL; } }, () => G.castCard(s.a, i));
  check(`${C} [Duel seated] Cancel ${what}: the card stays in the graveyard (not exiled), no creature returned to hand, nothing resolved`, asked === 1 && X.inGy(s.a, C) && !X.inEx(s.a, C) && X.names(s.a) + '|' + s.b.life + '|' + s.a.hand.length === before, 'asked ' + asked); });
const beam = C => g => { cast(g, C); const i = g.graveyard.find(x => x.card.name === C); if (!i) return; i.fbCast = true; G.castCard(g, i); G.flushLeaves(g, []); };
const burnCancel = C => T(`${C} [Duel seated] Cancel target (the damage target is picked as the spell is cast from the graveyard)`, () => { const s = duel(); board(s.a, s.b, C); lands(s.a, 2, 'Mountain'); putOn(s.a, 'Memnite'); cast(s.a, C); const i = s.a.graveyard.find(x => x.card.name === C); i.fbCast = true; const before = X.names(s.a) + '|' + s.b.life + '|' + s.a.hand.length; D.seat(s.a); let asked = 0;
  const r = D.resolveSync([s.a, s.b], 0, gs => { G.castCard(gs[0], i); G.flushLeaves(gs[0], []); }, q => { if (q.kind === 'target' && q.what === 'burn' && q.cancel) { asked++; return 'cancel'; } return 'auto'; }); s.a.ask = null;
  check(`${C} [Duel seated] Cancel target (the damage target is picked as the spell is cast from the graveyard): the cast is backed out: the card stays in the graveyard, nothing returned to hand, no damage`, r === D.CANCEL && asked === 1 && X.inGy(s.a, C) && !X.inEx(s.a, C) && X.names(s.a) + '|' + s.b.life + '|' + s.a.hand.length === before, 'asked ' + asked); });
const beamOk = (g, C) => X.inEx(g, C) && !X.inGy(g, C) && !g.graveyard.some(i => i.card.name === C);
{
  const C = 'Boarding Action', war = g => g.battlefield.filter(q => q.token && q.card.name === 'Klingon Warrior');
  card7(C, {
    practiceWhat: 'cast twice (hand, then Beam me up): two Warriors, the spell exiled, the Elves back in hand', autoWhat: 'two 2/1 haste Warriors (one per resolution), the card exiled, Elves returned to hand',
    play: beam(C), expect: (g, os, mode, s) => beamOk(g, C) && (mode === 'remote' ? (s === 0 ? war(g).length === 2 && X.inHand(g, 'Llanowar Elves') : war(g).length === 1 && !X.inHand(g, 'Llanowar Elves') && !!on(g, 'Llanowar Elves')) : war(g).length === 2 && X.inHand(g, 'Llanowar Elves')) && os.every(o => !o.battlefield.some(q => q.token)),
    seq: ['target'], steps: [{ step: 1, kind: 'target', n: 0 }],
    podWhat: 'two Warriors for the caster only; no opponent gets a token', podExpect: gs => war(gs[0]).length === 2 && beamOk(gs[0], C) && gs.slice(1).every(o => !o.battlefield.some(q => q.token)),
  });
  beamCancel(C, 'beamBack', 'beam (the creature to return is picked as the spell is cast from the graveyard)');
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); beam(C)(s.b); check(`${C} [Duel auto b] the second seat beams it: two Warriors for it, none for the first seat`, war(s.b).length === 2 && war(s.a).length === 0 && beamOk(s.b, C)); });
}
{
  const C = 'Transporter Malfunction', dmg = (g, os) => os.reduce((n, o) => n + (40 - o.life) + o.battlefield.reduce((m, q) => m + (q.damage || 0), 0), 0);
  card7(C, {
    board: g => { lands(g, 2, 'Mountain'); },
    practiceWhat: 'cast twice with no opponent: the spell is exiled and the Elves are back in hand', autoWhat: 'two 3-damage resolutions at the opponent (40 -> 34), the card exiled, Elves returned',
    play: beam(C), expect: (g, os, mode, s) => beamOk(g, C) && X.inHand(g, 'Llanowar Elves') && (mode === 'practice' || mode === 'remote' || dmg(g, os) >= 3 || os[0].battlefield.length < 2) && (mode !== 'auto' || os[0].life === 34) && (mode !== 'remote' || (s === 0 ? !nm(os[0]).includes('Serra Angel') && nm(os[0]).includes('Wurmcoil Engine') : nm(os[0]).includes('Serra Angel') && !nm(os[0]).includes('Wurmcoil Engine'))),
    seq: ['target', 'target', 'target'], steps: [{ step: 1, kind: 'target', n: 0 }],
    podWhat: 'two 3-damage resolutions land on the opponents (6 damage in all), none on the caster', podExpect: gs => beamOk(gs[0], C) && gs[0].life === 40 && gs.slice(1).reduce((n, o) => n + (40 - o.life) + o.graveyard.length * 3, 0) === 6,
    podOpts: { what: 'the damage target sheet lists every opponent and their creatures (any target), not only the nearest one', ok: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'burn'); return !!t && (t.d.options || []).length >= 3; } },
  });
  beamCancel(C, 'beamBack', 'beam (the creature to return is picked as the spell is cast from the graveyard)'); burnCancel(C);
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); lands(s.b, 2, 'Mountain'); beam(C)(s.b); check(`${C} [Duel auto b] the second seat beams it: the first seat takes 6, its own life is untouched`, s.a.life === 34 && s.b.life === 40 && beamOk(s.b, C)); });
}
{
  const C = 'Pattern Buffer Preservation';
  card7(C, {
    practiceWhat: 'cast twice: two cards taken to hand, two to the graveyard, the spell exiled', autoWhat: 'each resolution puts one of the top two cards into hand and the other into the graveyard (hand +2 and the Elves, graveyard 2)',
    play: beam(C), expect: (g, os, mode, s) => beamOk(g, C) && g.graveyard.length === 2 && X.inHand(g, 'Llanowar Elves') && g.hand.length === 3 && os.every(o => o.hand.length === 0 && o.graveyard.length === 0),
    seq: ['arrange', 'target', 'arrange'], steps: [{ step: 1, kind: 'arrange', n: 0 }],
    podWhat: 'a private look at the CASTER\'s own library: the three opponents\' hands, graveyards and libraries are untouched', podExpect: gs => beamOk(gs[0], C) && gs[0].graveyard.length === 2 && gs.slice(1).every(o => o.hand.length === 0 && o.graveyard.length === 0),
  });
  beamCancel(C, 'beamBack', 'beam (the creature to return is picked as the spell is cast from the graveyard)');
  T(`${C} [Duel auto a] no creature to return`, () => { const s = duel(); board(s.a, s.b, C); s.a.battlefield = s.a.battlefield.filter(q => !isC(q)); cast(s.a, C); const i = s.a.graveyard.find(x => x.card.name === C); i.fbCast = true; G.castCard(s.a, i); check(`${C} [Duel auto a] Beam me up needs a creature you control to return: with none the card stays in the graveyard (not exiled) and nothing resolves again`, X.inGy(s.a, C) && !X.inEx(s.a, C)); });
  T(`${C} [Duel auto b] opponent controls it`, () => { const s = duel(); board(s.b, s.a, C); const lib = s.a.library.length; beam(C)(s.b); check(`${C} [Duel auto b] the second seat beams it: its own library is used, the first seat's library is untouched`, s.a.library.length === lib && s.b.graveyard.length === 2 && beamOk(s.b, C)); });
}

(async () => { for (const f of REMOTE) await f(); X.done(); })();
