// r22-02 (round 22, R22-02): Star Trek leftovers of R21-01: Ambulatory Reactor, Hugh First of Many, Kai Winn Faithless Leader, Scotty Miracle Worker. Guidance Failure is proven in tests/engine/r17-01.test.js (all six modes).
// Built on r17-01's six() builder: one block per card, every check labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
const X = require('./ct51-lib.js')(["Ambulatory Reactor", "Hugh, First of Many", "Kai Winn, Faithless Leader", "Scotty, Miracle Worker", "Night's Whisper", "Troop of Ponies", "Bonesplitter", "Memnite", "Sol Ring", "Lightning Bolt", "Counterspell"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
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



// ---- shared set-up: the caster (g) gets lands and an Elves plus the card's own board; every opponent Serra Angel + Wurmcoil Engine plus the card's foe board
const casterB = (g, C) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); if (SPEC[C] && SPEC[C].board) SPEC[C].board(g); g.activeTurn = true; };
const foeB = (o, C) => { putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (SPEC[C] && SPEC[C].foe) SPEC[C].foe(o); o.activeTurn = false; };
const board = (g, o, C) => { casterB(g, C); if (o) foeB(o, C); };
const podUp = C => { const gs = pod(); casterB(gs[0], C); gs.slice(1).forEach(x => foeB(x, C)); return gs; };
const by = (g, n) => g.battlefield.find(p => p.card.name === n);
const all = (g, n) => g.battlefield.filter(p => p.card.name === n);
const nm = i => i.card.name;
const AMB = 'Ambulatory Reactor', HUGH = 'Hugh, First of Many', KAI = 'Kai Winn, Faithless Leader', SCOT = 'Scotty, Miracle Worker', ANC = "Night's Whisper";
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label) && x.ok);
const optI = (qq, s) => Math.min(s, Math.max(0, (qq.options || []).length - 1));
const tapAll = (g, keep) => g.battlefield.forEach(p => { if (!keep(p)) p.tapped = true; });
// six(C, S): the six mode rows of one card. S = { says, board(g), foe(o), play(g), expect(g, os, mode, s), q: [question kinds the card asks] | null, cancel: 'target' | reason, ans(qq, s), logs(s), extra() }
function six(C, S) {
  SPEC[C] = S; const play = g => (S.play || (gg => cast(gg, C)))(g), ex = (g, os, mode, s) => { try { return !!S.expect(g, os, mode, s); } catch (e) { return false; } };
  T(`${C} [Practice]`, () => { const g = X.bare(3); casterB(g, C); play(g); check(`${C} [Practice]: no opponent, ${S.says}`, ex(g, [], 'practice'), S.detail ? S.detail(g) : undefined); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Sol Ring', 'Memnite', 'Troop of Ponies', 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Serra Angel', 'Lightning Bolt'].filter((n, i, a) => a.indexOf(n) === i).map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies (and artifact creatures to tap) finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); play(s.a); check(`${C} [Duel auto a]: the first seat plays it against the autopilot: ${S.says}`, ex(s.a, [s.b], 'auto'), S.detail ? S.detail(s.a) : undefined); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); play(s.b); check(`${C} [Duel auto b]: the second seat plays it (the opponent's cards are the first seat's): ${S.says}`, ex(s.b, [s.a], 'auto'), S.detail ? S.detail(s.b) : undefined); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); play(p1.a); const qs = X.seated(p2.a, undefined, () => play(p2.a));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (S.legal ? S.legal(qs) : true), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancel === 'target' || S.cancel === 'mode' || S.cancel === 'x') {
      const t = mk(); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind !== S.cancel) return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the ${S.cancel} pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r));
    } else if (!S.cancelDone) na(`${C} [Duel seated] Cancel`, S.cancel);
  });
  T(`${C} [Pod]`, () => { const gs = podUp(C); play(gs[0]); check(`${C} [Pod]: all three opponents (not only the nearest) are handled: ${S.podSays || S.says}`, ex(gs[0], gs.slice(1), 'pod'), S.detail ? S.detail(gs[0]) : undefined); });
  T(`${C} [Pod with a person]`, () => {
    const a = podUp(C), b = podUp(C); play(a[0]); const qs = X.seated(b[0], undefined, () => play(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  if (!S.q) {
    na(`${C} [Remote]`, S.noQ || 'no question reaches a seat: state only');
    REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => play(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same card, no desync or hang, and the result is the same on both`, r.same && !r.desync && !r.hang && ex(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote', 0), r.log.join(' ')); });
  } else for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      const r = await remote(() => mkRemote(C, s), gs => play(gs[s]), qq => S.ans(qq, s));
      const done = gs => ex(gs[s], [gs[1 - s]], 'remote', s), want = S.logs(s);
      check(`${C} [Remote s${s}]: ${want.join(' and ')} reach${want.length === 1 ? 'es' : ''} the seats (log: ${r.log.join(' ')}); seat ${s} picks option ${s}, and ${S.says}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && want.every(k => r.log.includes(k)), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  if (S.extra) S.extra();
}

// ==================== Ambulatory Reactor: artifact creatures you control have "{T}: Add {C}. Spend this mana only to cast an artifact spell or activate an ability of an artifact source." ====================
// scene: ten lands and the Elves are tapped, two Memnites (artifact creatures) and the Reactor are the only mana left: Sol Ring ({1}, an artifact spell) is cast with their {C}; Troop of Ponies ({2}, not an artifact) cannot be paid with it
six(AMB, {
  says: 'with every other source tapped, the artifact creatures pay for the artifact spell (Sol Ring is on the battlefield, one Memnite tapped for it) and CANNOT pay for the nonartifact Troop of Ponies (not cast, the other Memnite and the Reactor still untapped)',
  podSays: 'the same in the pod: only the caster\'s artifact creatures make the restricted mana; the opponents\' boards are untouched',
  board: g => { putOn(g, 'Memnite'); putOn(g, 'Memnite'); },
  play: g => {
    cast(g, AMB); const r = by(g, AMB); r.sick = false; tapAll(g, p => p.card.a.isArtifact && p.card.a.isCreature);
    const ring = X.inst(g, 'Sol Ring'); g.hand.push(ring); G.castCard(g, ring, false); by(g, 'Sol Ring').tapped = true;          // (Sol Ring's own mana would pay for Troop of Ponies: it is tapped)
    const pony = X.inst(g, 'Troop of Ponies'); g.hand.push(pony); G.castCard(g, pony, false);
  },
  expect: g => { const r = by(g, AMB), m = all(g, 'Memnite'); return r && by(g, 'Sol Ring') && !by(g, 'Troop of Ponies') && m.length === 2 && m.filter(p => p.tapped).length + (r.tapped ? 1 : 0) === 1 && g.hand.some(i => nm(i) === 'Troop of Ponies'); },
  detail: g => X.names(g) + ' | tapped ' + g.battlefield.filter(p => p.tapped && p.card.a.isCreature).map(p => p.card.name).join(),
  cancel: 'the Reactor is a creature spell with no target and no question: nothing to Cancel (mana is paid from the sources the autopilot picks)',
  noQ: 'no question reaches a seat: the restricted mana is spent by the engine\'s own payment (state only)',
  extra: () => {
    // 106.6 / the ability half: Bonesplitter ({1} equip) is an artifact source: its equip ability may be paid with the restricted mana; a nonartifact source's ability may not (Llanowar Elves tapped, the Ponies' ability does not exist, so the nonartifact side is the Troop above)
    T(`${AMB} [Practice] ability`, () => { const g = X.bare(3); g.activeTurn = true; const r = putOn(g, AMB), m = putOn(g, 'Memnite'), b = putOn(g, 'Bonesplitter'); r.tapped = true; const k = menuIdx(g, b, /^Equip/); if (k >= 0) G.useAbility(g, b, k);
      check(`${AMB} [Practice] ability: Bonesplitter's equip {1} (an ability of an artifact source) is paid with the Memnite's restricted {C}: Memnite tapped, the Bonesplitter attached to a creature`, k >= 0 && m.tapped && !!b.attachedTo, 'menu ' + k + ' attached ' + !!b.attachedTo); });
    T(`${AMB} [Duel seated] pay sheet`, () => { const s = duel(); board(s.a, s.b, AMB); cast(s.a, AMB); const g = s.a; g.activeTurn = true; by(g, AMB).sick = false; tapAll(g, p => p.card.a.isArtifact && p.card.a.isCreature); const pony = X.inst(g, 'Troop of Ponies'); g.hand.push(pony);
      const qs = X.seated(g, undefined, () => G.castCard(g, pony, false));
      check(`${AMB} [Duel seated] pay sheet: a person casting the nonartifact Troop of Ponies with only the restricted {C} left is not offered that mana (the cast does not go through: Troop of Ponies is still in hand), every sheet lists only legal options`, g.hand.includes(pony) && !by(g, 'Troop of Ponies') && legalQs(qs), qs.map(x => x.d.kind).join()); });
  },
});

// ==================== Hugh, First of Many: artifact spells you cast have replicate {2}{U} ====================
// scene: Hugh is on the battlefield with eleven mana sources (lands + Elves): casting Memnite (an artifact creature spell) pays replicate {2}{U} as often as the autopilot can (two Islands: twice), each copy is a token and is NOT cast
six(HUGH, {
  says: 'Hugh is on the battlefield; the artifact spell Memnite is cast with replicate paid twice: three Memnites, two of them tokens (the copies are not cast: one spell cast), and the nonartifact Serra Angel gets no copy',
  podSays: 'only the caster\'s artifact spell is replicated, the three opponents have no copies',
  board: g => { putOn(g, HUGH); },
  play: g => { const m = X.inst(g, 'Memnite'); g.hand.push(m); G.castCard(g, m, false); cast(g, 'Serra Angel'); },
  expect: (g, os, mode, s) => { const m = all(g, 'Memnite'), t = m.filter(p => p.token).length, n = mode === 'remote' ? s : 2; return by(g, HUGH) && m.length === 1 + n && t === n && all(g, 'Serra Angel').length === 1; },
  detail: g => X.names(g),
  q: ['x'], ans: (qq, s) => qq.kind === 'x' && qq.what === 'replicate' ? Math.min(s, (qq.options || []).length - 1) : 'auto', logs: s => [`${s}:x`],
  legal: qs => qs.filter(x => x.d.what === 'replicate').every(x => x.d.options.length >= 2 && x.d.options.every((v, i) => v === i)),
  cancel: 'x',
  extra: () => {
    T(`${HUGH} [Duel auto] foe`, () => { const s = duel(); board(s.a, s.b, HUGH); cast(s.b, 'Memnite'); const n = all(s.b, 'Memnite').length;
      check(`${HUGH} [Duel auto] foe: Hugh is YOURS only: an artifact spell the opponent casts is not replicated (one Memnite on their side, no token)`, n === 1 && !all(s.b, 'Memnite')[0].token, n); });
    T(`${HUGH} [Duel seated] replicate sheet`, () => { const s = duel(); board(s.a, s.b, HUGH); let opts = null; const g = s.a; const i = X.inst(g, 'Memnite'); g.hand.push(i);
      X.seated(g, d => { if (d.kind === 'x' && d.what === 'replicate') { opts = d.options.slice(); return 1; } return undefined; }, () => G.castCard(g, i, false));
      check(`${HUGH} [Duel seated] replicate sheet: a person is asked how many times to pay replicate (options ${opts}) and picks 1: two Memnites, one a token`, !!opts && all(g, 'Memnite').length === 2 && all(g, 'Memnite').filter(p => p.token).length === 1); });
  },
});

// ==================== Kai Winn, Faithless Leader: as it enters choose a nonland card name; an opponent who casts a spell with that name or activates an ability of a source with that name loses 3 life ====================
const KAI_NAMES = X.deck.unique.filter(c => !c.a.isLand).map(c => c.name);
six(KAI, {
  says: 'Kai Winn enters and names a nonland card: the costliest nonland card the opponents have shown (Wurmcoil Engine), the name is on her (alone at the table there is nobody to name against: no name)',
  podSays: 'she names the costliest nonland card any opponent has shown (Wurmcoil Engine)',
  expect: (g, os, mode, s) => { const k = by(g, KAI); return !!k && (mode === 'practice' ? k.r2202Name == null : typeof k.r2202Name === 'string' && KAI_NAMES.includes(k.r2202Name) && (mode === 'remote' || k.r2202Name === 'Wurmcoil Engine')); },
  detail: g => by(g, KAI) && by(g, KAI).r2202Name,
  q: ['mode'], ans: (qq, s) => qq.kind === 'mode' && qq.what === 'r2202Kai' ? optI(qq, s) : 'auto', logs: s => [`${s}:mode`],
  legal: qs => qs.filter(x => x.d.what === 'r2202Kai').every(x => x.d.options.length >= 2 && x.d.options.every(o => KAI_NAMES.includes(o.mode))),
  cancel: 'as ~ enters is a replacement effect of the permanent entering (it is not cast-time): there is nothing to Cancel once it resolves',
  cancelDone: false,
  extra: () => {
    const named = (s, name) => { const k = putOn(s.a, KAI); k.r2202Name = name; return k; };
    T(`${KAI} [Duel auto] cast`, () => { const s = duel(); board(s.a, s.b, KAI); named(s, 'Sol Ring'); s.b.activeTurn = true; lands(s.b, 2, 'Mountain'); const l0 = s.b.life; const a0 = s.a.life; cast(s.b, 'Sol Ring'); cast(s.b, 'Memnite');
      check(`${KAI} [Duel auto] cast: the opponent casts the named Sol Ring and loses 3 life, casting Memnite (another name) costs nothing, Kai's controller loses nothing`, s.b.life === l0 - 3 && s.a.life === a0, s.b.life + ' / ' + l0); });
    T(`${KAI} [Duel auto] ability`, () => { const s = duel(); board(s.a, s.b, KAI); named(s, 'Bonesplitter'); const b = putOn(s.b, 'Bonesplitter'); s.b.activeTurn = true; lands(s.b, 2, 'Mountain'); const l0 = s.b.life; const k = menuIdx(s.b, b, /^Equip/); if (k >= 0) G.useAbility(s.b, b, k);
      check(`${KAI} [Duel auto] ability: the opponent activates Bonesplitter's equip (a source with the chosen name): they lose 3 life`, k >= 0 && s.b.life === l0 - 3, 'menu ' + k + ' life ' + s.b.life + '/' + l0); });
    T(`${KAI} [Duel auto] own`, () => { const s = duel(); board(s.a, s.b, KAI); named(s, 'Sol Ring'); lands(s.a, 2, 'Mountain'); const l0 = s.a.life; cast(s.a, 'Sol Ring');
      check(`${KAI} [Duel auto] own: Kai Winn's own controller casting the chosen name loses nothing ("an opponent")`, s.a.life === l0, s.a.life + '/' + l0); });
    T(`${KAI} [Pod] farthest`, () => { const gs = podUp(KAI); const k = putOn(gs[0], KAI); k.r2202Name = 'Sol Ring'; const L = gs.map(x => x.life); gs[2].activeTurn = true; lands(gs[2], 2, 'Mountain'); cast(gs[2], 'Sol Ring');
      check(`${KAI} [Pod] farthest: the opponent two seats away (not the nearest) casts the chosen name and loses 3 life, the other two opponents and Kai's controller lose nothing`, gs[2].life === L[2] - 3 && gs[1].life === L[1] && gs[3].life === L[3] && gs[0].life === L[0], gs.map(x => x.life).join()); });
    T(`${KAI} [Duel seated] names`, () => { const s = duel(); board(s.a, s.b, KAI); let opts = null; X.seated(s.a, d => { if (d.kind === 'mode' && d.what === 'r2202Kai') { opts = d.options.map(o => o.mode); return d.options.find(o => o.mode === 'Counterspell'); } return undefined; }, () => cast(s.a, KAI));
      check(`${KAI} [Duel seated] names: a person gets a name sheet of nonland names only (${opts && opts.length} options, no Island) and picks Counterspell: that is the name on Kai Winn`, !!opts && opts.length > 5 && opts.every(n => KAI_NAMES.includes(n)) && !opts.includes('Island') && by(s.a, KAI).r2202Name === 'Counterspell'); });
    T(`${KAI} [Duel auto] most cast`, () => { const s = duel(); board(s.a, s.b, KAI); s.b._castNames = { 'Lightning Bolt': 3, Counterspell: 1 }; cast(s.a, KAI);
      check(`${KAI} [Duel auto] most cast: when the opponent has cast cards, the autopilot names the one cast most (Lightning Bolt, three times)`, by(s.a, KAI).r2202Name === 'Lightning Bolt', by(s.a, KAI).r2202Name); });
  },
});

// ==================== Scotty, Miracle Worker: during your main phase each card in your graveyard has beam me up = its mana cost ====================
// scene: Night's Whisper ({1}{B}, draw two) is in the graveyard with the Elves and Scotty on the battlefield; the autopilot / person casts it with beam me up: the Elves go back to hand (autopilot: never Scotty), the spell is exiled, three cards drawn
const scotBoard = g => { g.graveyard = [X.inst(g, ANC)]; g.library = ['Island', 'Plains', 'Swamp', 'Forest', 'Mountain', 'Island'].map(n => X.inst(g, n)).concat(g.library); };
const scotPlay = g => { cast(g, SCOT); const y = g.graveyard.find(i => nm(i) === ANC); y.fbCast = true; G.castCard(g, y, false); };
const scotOk = (g, who) => { const e = by(g, 'Llanowar Elves'), k = by(g, SCOT); return !g.graveyard.some(i => nm(i) === ANC) && X.inEx(g, ANC) && g.hand.length === 3 && (who === 'scotty' ? !k && g.hand.some(i => nm(i) === SCOT) && !!e : !e && g.hand.some(i => nm(i) === 'Llanowar Elves') && !!k); };
six(SCOT, {
  says: 'Night\'s Whisper in the graveyard is cast with beam me up for {1}{B}: Llanowar Elves (never Scotty) returns to hand, it is exiled (not back in the graveyard), two cards drawn: Elves + two in hand',
  podSays: 'only the caster\'s graveyard and board are used; the opponents are untouched',
  board: scotBoard, play: scotPlay,
  expect: (g, os, mode, s) => scotOk(g, mode === 'remote' && s === 1 ? 'scotty' : 'elves') && os.every(o => !o.exile.length && o.hand.length === 0),
  detail: g => X.names(g) + ' | hand ' + g.hand.map(nm).join() + ' | exile ' + g.exile.map(nm).join(),
  q: ['target'], ans: (qq, s) => qq.kind === 'target' && qq.what === 'beamBack' ? optI(qq, s) : 'auto', logs: s => [`${s}:target`],
  legal: qs => qs.filter(x => x.d.what === 'beamBack').every(x => (x.d.options || []).length === 2 && x.d.options.every(p => G.isCreaturePerm(p))),
  cancel: 'checked below: [Duel seated] Cancel (the creature to return is chosen as the beam is paid)', cancelDone: true,
  extra: () => {
    T(`${SCOT} [Duel seated] Cancel`, () => { const t = duel(); board(t.a, t.b, SCOT); scotBoard(t.a); cast(t.a, SCOT); const y = t.a.graveyard.find(i => nm(i) === ANC); y.fbCast = true; const before = X.names(t.a) + '|' + t.a.hand.length; let asked = 0;
      X.seated(t.a, d => { if (d.kind === 'target' && d.what === 'beamBack') { asked++; return D.CANCEL; } }, () => G.castCard(t.a, y, false));
      check(`${SCOT} [Duel seated] Cancel: the creature to return is chosen as the beam is paid, Cancel on that sheet backs it out (${ANC} still in the graveyard, not exiled, the Elves still on the battlefield, nothing drawn)`, asked === 1 && t.a.graveyard.includes(y) && !t.a.exile.includes(y) && X.names(t.a) + '|' + t.a.hand.length === before, 'asked ' + asked); });
    T(`${SCOT} [Duel auto] castPhase`, () => { const s = duel(); board(s.a, s.b, SCOT); scotBoard(s.a); cast(s.a, SCOT); G.castPhase(s.a);
      check(`${SCOT} [Duel auto] castPhase: in the main phase the autopilot beams ${ANC} up by itself (exiled, not in the graveyard; the Elves were given back and cast again; Scotty stays on the battlefield)`, !s.a.graveyard.some(i => nm(i) === ANC) && X.inEx(s.a, ANC) && !!by(s.a, SCOT) && s.a.life === 38, X.names(s.a) + ' | ' + s.a.hand.map(nm).join()); });
    T(`${SCOT} [Duel auto] not main phase`, () => { const s = duel(); board(s.a, s.b, SCOT); scotBoard(s.a); cast(s.a, SCOT); s.a._inCombat = true; G.castPhase(s.a);
      check(`${SCOT} [Duel auto] not main phase: with the turn in combat ("during your main phase" only) the graveyard card is not cast`, s.a.graveyard.some(i => nm(i) === ANC) && !s.a.exile.length, s.a.graveyard.map(nm).join()); });
    T(`${SCOT} [Duel auto] creature card`, () => { const s = duel(); board(s.a, s.b, SCOT); s.a.graveyard = [X.inst(s.a, 'Serra Angel'), X.inst(s.a, 'Memnite')]; cast(s.a, SCOT); G.castPhase(s.a);
      check(`${SCOT} [Duel auto] creature card: only instants and sorceries can be beamed up: Serra Angel and Memnite stay in the graveyard`, s.a.graveyard.length === 2 && !s.a.exile.length, s.a.graveyard.map(nm).join()); });
    T(`${SCOT} [Duel auto] without Scotty`, () => { const s = duel(); board(s.a, s.b, SCOT); scotBoard(s.a); G.castPhase(s.a);
      check(`${SCOT} [Duel auto] without Scotty: no Scotty on the battlefield, no beam me up (Night's Whisper stays in the graveyard)`, s.a.graveyard.some(i => nm(i) === ANC) && !s.a.exile.length, s.a.graveyard.map(nm).join()); });
  },
});
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
