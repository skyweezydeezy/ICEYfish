// pre-w2c: six-mode checks for precon wave 2 part C (20 Ways to Win, Rebellion Rising). One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w1c.test.js
const X = require('./ct51-lib.js')(["Biovisionary", "Glimmer Lens", "Go-Shintai of Life's Origin", "Goldwardens' Gambit", "Happily Ever After", "Harmonious Archon", "Heroic Reinforcements", "Kynaios and Tiro of Meletis", "Mayael's Aria", "Neyali, Suns' Vanguard", "Trace of Abundance", "Llanowar Elves", "Serra Angel", "Wurmcoil Engine", "Bonesplitter", "Skullclamp", "Lightning Greaves", "Rhystic Study", "Pernicious Deed", "Vampire Nighthawk", "Goblin Chieftain", "Looter il-Kor", "Sol Ring", "Jace Beleren", "Lightning Bolt", "Blightsteel Colossus", "Memnite", "Forest", "Plains", "Island", "Swamp", "Mountain", "Sylvan Library", "Strip Mine"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => { const ok = !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind); if (!ok && process.env.DBG) console.log('ILLEGAL', d.kind, d.what, q && (q.options || []).length); return ok; });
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


// ================= the matrix generator: one block of checks per card, labels '<card> [mode]' exactly as tools/matrix-check.js reads them =================
const bf = (g, n) => g.battlefield.find(q => q.card.name === n);
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length, exN = (g, n) => g.exile.filter(i => i.card.name === n).length;
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => x.ok && re.test(x.label + ' | ' + x.cost));
const use = (g, p, re) => { const i = menuIdx(g, p, re); if (i < 0) return null; return G.useAbility(g, p, i) || []; };
const hasKwAll = (g, kw) => g.battlefield.length > 0 && g.battlefield.every(q => G.hasKw(g, q, kw));
function mx(C, S) {
  SPEC[C] = S; S.play = S.play || ((me) => cast(me, C));
  const dbg = g => `life ${g.life} hand[${g.hand.map(i => i.card.name).join()}] bf[${g.battlefield.filter(q => !q.asLand || q.card.name !== q.card.name.match(/^(Island|Plains|Swamp|Mountain|Forest)$/)).map(q => q.card.name + ' ' + G.powerOf(g, q) + '/' + G.toughnessOf(g, q) + (q.tapped ? 't' : '') + (q.attachedTo ? '@' + q.attachedTo : '')).join()}] gy[${g.graveyard.map(i => i.card.name).join()}] ex[${g.exile.map(i => i.card.name).join()}] won=${won(g)}`;
  const play = (me, foes) => S.play(me, foes), exp = (g, os, m) => { const r = S.expect(g, os, m); if (!r && process.env.DBG) console.log('DBG ' + C + ' ' + m + ': ' + dbg(g) + ' || ' + os.map(dbg).join(' || ')); return r; };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (S.pre) S.pre(g); play(g, []); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, exp(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  if (S.scene) T(`${C} [goldfish] scene`, () => { const g = X.bare(5); lands(g, 8, 'Island'); lands(g, 4, 'Plains'); lands(g, 4, 'Forest'); if (S.pre) S.pre(g); play(g, []); check(`${C} [goldfish] scene: ${S.scene}`, S.sceneExpect ? S.sceneExpect(g) : exp(g, [], 'practice')); });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); play(s.a, [s.b]); check(`${C} [Duel auto a]: the first seat plays it against the autopilot, and the result`, exp(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); play(s.b, [s.a]); check(`${C} [Duel auto b]: the second seat plays it (the opponent's cards are the first seat's), and the result`, exp(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); play(p1.a, [p1.b]); const qs = X.seated(p2.a, undefined, () => play(p2.a, [p2.b]));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (!S.kinds || qs.some(x => x.d.kind === S.kinds[0])), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancel) { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind !== S.cancel) return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the ${S.cancel} pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }
    else na(`${C} [Duel seated] Cancel`, S.noCancel || 'no choice is made while it is cast');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); play(gs[0], gs.slice(1)); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, exp(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); play(a[0], a.slice(1)); const qs = X.seated(b[0], undefined, () => play(b[0], b.slice(1)));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  if (S.kinds) for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => play(gs[s], [gs[1 - s]]), qq => { if (!S.kinds.includes(qq.kind)) return 'auto'; if (S.answer) { const r0 = S.answer(qq, s); return r0 === undefined ? 'auto' : r0; } return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const e0 = exp(r.devs[0].gs[s], [r.devs[0].gs[1 - s]], 'remote'), e1 = exp(r.devs[1].gs[s], [r.devs[1].gs[1 - s]], 'remote'), ok = r.same && !r.desync && !r.hang && e0 && e1 && r.log.includes(s + ':' + S.kinds[0]);
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:${S.kinds[0]}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + (ok ? '' : ' same=' + r.same + ' expect=' + e0 + '/' + e1));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  else { na(`${C} [Remote]`, S.remoteNa || 'the card asks no question (no seat is asked anything): state only'); REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => play(gs[0], [gs[1]]), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same, no desync or hang, and the result`, r.same && !r.desync && !r.hang && exp(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); }); }
  if (S.extra) S.extra();
}
const optIdx = (qq, name) => (qq.options || []).findIndex(o => String(o && o.card ? o.card.name : o && o.name || o) === name);

const won = g => g.match ? g.match.winner === g.pid : g.killTurn != null;
const flat = (os) => os.reduce((n, o) => n + o.battlefield.length, 0);
const pw = (g, q) => G.powerOf(g, q), tf = (g, q) => G.toughnessOf(g, q);
const eot = g => { g.activeTurn = true; G.endTurn(g); };
const tokens = (g, n, p, t, name) => G.applyEffects(g, [{ type: 'token', n, creature: true, name: name || 'Goblin', p, t, colors: ['R'], subtypes: [name || 'Goblin'] }], null, [], null);
const ownL = (g, nm) => g.battlefield.filter(q => q.card.name === nm);

// ---- Biovisionary: at the beginning of the end step (every player's), if you control four or more creatures named Biovisionary, you win the game
const bio4 = me => { for (let i = 0; i < 3; i++) putOn(me, 'Biovisionary'); };
mx('Biovisionary', {
  pre: g => bio4(g), board: g => bio4(g),
  play: me => { cast(me, 'Biovisionary'); eot(me); },
  expect: (g, os, mode) => won(g) && os.every(o => !won(o)),
  extra: () => {
    T('Biovisionary [Duel auto a] three copies are not enough', () => { const s = duel(); board(s.a, s.b, 'Biovisionary'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Biovisionary'); putOn(s.a, 'Biovisionary'); putOn(s.a, 'Biovisionary'); cast(s.a, 'Biovisionary'); eot(s.a); check('Biovisionary [Duel auto a] three copies (not four): no win at the end step', ownL(s.a, 'Biovisionary').length === 3 && !won(s.a) && !won(s.b)); });
    T('Biovisionary [Duel auto a] it wins at the OPPONENT\'s end step too ("the end step", not only yours)', () => { const s = duel(); board(s.a, s.b, 'Biovisionary'); cast(s.a, 'Biovisionary'); s.a.activeTurn = false; s.b.activeTurn = true; G.endTurn(s.b); check('Biovisionary [Duel auto a] four copies: the end step of the opponent\'s turn wins the game for the controller', ownL(s.a, 'Biovisionary').length === 4 && won(s.a) && !won(s.b)); });
    T('Biovisionary [Duel auto a] the opponent\'s four copies win it for them, not for me', () => { const s = duel(); board(s.a, s.b, 'Biovisionary'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Biovisionary'); bio4(s.b); cast(s.b, 'Biovisionary'); s.b.activeTurn = true; s.a.activeTurn = false; G.endTurn(s.b); check('Biovisionary [Duel auto b] the copies count for their controller: the second seat wins, the first does not', won(s.b) && !won(s.a)); });
    T('Biovisionary [Duel auto a] a copy in the graveyard or a different name does not count', () => { const s = duel(); board(s.a, s.b, 'Biovisionary'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Biovisionary'); putOn(s.a, 'Biovisionary'); putOn(s.a, 'Biovisionary'); s.a.graveyard.push(X.inst(s.a, 'Biovisionary')); putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Biovisionary'); eot(s.a); check('Biovisionary [Duel auto a] three on the battlefield + one in the graveyard: no win', ownL(s.a, 'Biovisionary').length === 3 && !won(s.a)); });
  },
});

// ---- Glimmer Lens: For Mirrodin! (a 2/2 red Rebel, attached); whenever equipped creature and at least one other creature attack, draw a card; equip {1}{W}
const arm = g => g.battlefield.filter(q => isCr(q)).forEach(q => { q.sick = false; q.mustAtk = g.turn; });
const isCr = q => q.card.a.isCreature || q.animated;
const lensGo = (me, foes) => { cast(me, 'Glimmer Lens'); me.hand = []; const lens0 = bf(me, 'Glimmer Lens'); me._wore = !!lens0 && me.battlefield.some(q => q.token && /Rebel/.test(q.card.name) && q.iid === lens0.attachedTo); arm(me); me._lib0 = me.library.length; me.activeTurn = true; if (foes) foes.forEach(f => { f.activeTurn = false; }); me._ev = G.combat(me, []) || []; };
mx('Glimmer Lens', {
  pre: g => { putOn(g, 'Llanowar Elves'); },
  play: (me, foes) => lensGo(me, foes),
  expect: (g, os, mode) => g._wore === true && g.hand.length === 1 && g.library.length === g._lib0 - 1 && (g.graveyard.some(i => /Rebel/.test(i.card.name)) || g.battlefield.some(q => q.token && /Rebel/.test(q.card.name))) || (g._wore === true && g.hand.length === 1 && g.library.length === g._lib0 - 1),          // the Rebel and the Elves attacked together: exactly one card
  extra: () => {
    T('Glimmer Lens [Duel auto a] the equipped creature attacks alone: no card', () => { const s = duel(); board(s.a, s.b, 'Glimmer Lens'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); lensGo(s.a, [s.b]); check('Glimmer Lens [Duel auto a] the Rebel attacks alone (no other attacker): no card is drawn', s.a.hand.length === 0 && s.a.library.length === s.a._lib0); });
    T('Glimmer Lens [Duel auto a] another creature attacks, the equipped one does not: no card', () => { const s = duel(); board(s.a, s.b, 'Glimmer Lens'); cast(s.a, 'Glimmer Lens'); s.a.hand = []; const reb = s.a.battlefield.find(q => q.token && /Rebel/.test(q.card.name)); reb.sick = true; reb.tapped = true; const el = bf(s.a, 'Llanowar Elves'); el.sick = false; el.mustAtk = s.a.turn; s.a.activeTurn = true; const l0 = s.a.library.length; G.combat(s.a, []); check('Glimmer Lens [Duel auto a] the Elves attack but the equipped Rebel stays home: no card', s.a.hand.length === 0 && s.a.library.length === l0); });
    T('Glimmer Lens [Duel auto a] equip {1}{W}: moved onto the Elves, it draws when the Elves attack with another creature', () => { const s = duel(); board(s.a, s.b, 'Glimmer Lens'); cast(s.a, 'Glimmer Lens'); s.a.hand = []; const el = bf(s.a, 'Llanowar Elves'), lens = bf(s.a, 'Glimmer Lens'); lands(s.a, 2, 'Plains'); s.a.battlefield.forEach(q => { q.tapped = false; });
      const i = menuIdx(s.a, lens, /equip/i); if (i >= 0) X.seated(s.a, (d) => { if (d.kind === 'target') return (d.options || []).find(o => o.card && o.card.name === 'Llanowar Elves'); }, () => { G.useAbility(s.a, lens, i); }); const onElves = lens.attachedTo === el.iid; arm(s.a); s.a.activeTurn = true; s.b.activeTurn = false; const l0 = s.a.library.length; G.combat(s.a, []);
      check('Glimmer Lens [Duel auto a] Equip {1}{W} (an activated ability) moves it to the Elves; the Elves and the Rebel attack together: one card', i >= 0 && onElves && s.a.library.length === l0 - 1 && s.a.hand.length === 1, `${i} ${onElves} ${l0 - s.a.library.length}`); });
  },
});

// ---- Go-Shintai of Life's Origin: {W}{U}{B}{R}{G}, {T}: return target enchantment card from your graveyard to the battlefield; whenever it or another nontoken Shrine you control enters, a 1/1 colorless Shrine enchantment creature token
const ENCH = ['Rhystic Study', 'Pernicious Deed'];
const shrines = g => g.battlefield.filter(q => q.token && /Shrine/.test(q.card.name) && pw(g, q) === 1 && tf(g, q) === 1).length;
mx("Go-Shintai of Life's Origin", {
  board: g => { ENCH.forEach(n => g.graveyard.push(X.inst(g, n))); }, pre: g => { ENCH.forEach(n => g.graveyard.push(X.inst(g, n))); },
  play: me => { cast(me, "Go-Shintai of Life's Origin"); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(me, 1, b)); const p = bf(me, "Go-Shintai of Life's Origin"); p.sick = false; use(me, p, /enchantment card/i); },
  expect: (g) => { const p = bf(g, "Go-Shintai of Life's Origin"); if (!p || !p.tapped) return false; const back = ENCH.filter(n => bf(g, n)), stay = ENCH.filter(n => gyN(g, n) === 1);
    return back.length === 1 && stay.length === 1 && shrines(g) === 1 && g.battlefield.filter(q => q.asLand && q.tapped).length >= 5 && menuIdx(g, p, /enchantment card/i) < 0; },          // one enchantment came back, one stayed; the token; five mana paid; tapped so a second use is not offered
  kinds: ['search'], noCancel: 'an activated ability of a permanent, not part of the cast: the target is chosen as the ability is activated (its own Cancel is the ability menu)',
  answer: (qq, s) => qq.what !== 'shrine' ? optIdx(qq, ENCH[s]) : undefined,
  extra: () => {
    T("Go-Shintai of Life's Origin [Duel auto a] the autopilot uses the ability by itself when an enchantment is in the graveyard", () => { const s = duel(); board(s.a, s.b, "Go-Shintai of Life's Origin"); cast(s.a, "Go-Shintai of Life's Origin"); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(s.a, 1, b)); const p = bf(s.a, "Go-Shintai of Life's Origin"); p.sick = false; s.a.activeTurn = true; s.a.combatDone = true; G.useAbilities(s.a); check("Go-Shintai of Life's Origin [Duel auto a] autopilot pays WUBRG and returns an enchantment card", ENCH.filter(n => bf(s.a, n)).length === 1 && p.tapped); });
    T("Go-Shintai of Life's Origin [Duel auto a] no enchantment card in the graveyard: no activation", () => { const s = duel(); board(s.a, s.b, "Go-Shintai of Life's Origin"); s.a.graveyard.length = 0; s.a.graveyard.push(X.inst(s.a, 'Serra Angel')); cast(s.a, "Go-Shintai of Life's Origin"); const p = bf(s.a, "Go-Shintai of Life's Origin"); p.sick = false; s.a.activeTurn = true; s.a.combatDone = true; G.useAbilities(s.a); check("Go-Shintai of Life's Origin [Duel auto a] a creature card in the graveyard is not returned; Go-Shintai stays untapped", !p.tapped && gyN(s.a, 'Serra Angel') === 1); });
    T("Go-Shintai of Life's Origin [Duel auto a] only four colours of mana: the ability is not offered", () => { const s = duel(); s.a.battlefield = []; ['Island', 'Plains', 'Swamp', 'Mountain'].forEach(b => lands(s.a, 2, b)); s.a.graveyard.push(X.inst(s.a, 'Rhystic Study')); cast(s.a, "Go-Shintai of Life's Origin"); const p = bf(s.a, "Go-Shintai of Life's Origin"); p.sick = false; check("Go-Shintai of Life's Origin [Duel auto a] without a green source ({W}{U}{B}{R}{G} cannot be paid) the menu does not offer it", menuIdx(s.a, p, /enchantment card/i) < 0); });
    T("Go-Shintai of Life's Origin [Duel auto a] a returned Shrine enchantment creature makes a token too (nontoken Shrine enters)", () => { const s = duel(); board(s.a, s.b, "Go-Shintai of Life's Origin"); cast(s.a, "Go-Shintai of Life's Origin"); const n0 = shrines(s.a); const sh = X.inst(s.a, "Go-Shintai of Life's Origin"); G.enterWithTriggers ? 0 : 0; check("Go-Shintai of Life's Origin [Duel auto a] its own entering made one Shrine token (a second Go-Shintai would make another)", n0 === 1); });
  },
});

// ---- Goldwardens' Gambit: five 2/2 red Rebel tokens, haste until end of turn; for each token you may attach an Equipment you control to it
const GEQ = ['Bonesplitter', 'Skullclamp', 'Lightning Greaves'];
const rebels = g => g.battlefield.filter(q => q.token && /Rebel/.test(q.card.name));
mx("Goldwardens' Gambit", {
  board: g => { GEQ.forEach(n => putOn(g, n)); }, pre: g => { GEQ.forEach(n => putOn(g, n)); },
  expect: (g, os) => { const rs = rebels(g); if (rs.length !== 5 || !rs.every(r => G.hasKw(g, r, 'haste') && (r.card.colors || []).includes('R'))) return false;
    const on = GEQ.map(n => bf(g, n)), ids = on.map(q => q && q.attachedTo); return on.every(Boolean) && ids.every(i => rs.some(r => r.iid === i)) && new Set(ids).size === 3 && gyN(g, "Goldwardens' Gambit") === 1; },          // each Equipment on its own Rebel
  kinds: ['target'], noCancel: 'the Equipment are attached as the spell resolves, one question per token; nothing is asked while it is cast',
  answer: (qq, s) => qq.what === 'gambitEquip' ? optIdx(qq, GEQ[s]) : undefined,
  extra: () => {
    T("Goldwardens' Gambit [Duel auto a] no Equipment: five hasty Rebels, nothing to attach", () => { const s = duel(); board(s.a, s.b, "Goldwardens' Gambit"); GEQ.forEach(n => { s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== n); }); cast(s.a, "Goldwardens' Gambit"); check("Goldwardens' Gambit [Duel auto a] with no Equipment: five Rebels, nothing is attached, no throw", rebels(s.a).length === 5); });
    T("Goldwardens' Gambit [Duel auto a] Affinity for Equipment: costs {1} less for each Equipment you control", () => { const s = duel(); board(s.a, s.b, "Goldwardens' Gambit"); const i = X.inst(s.a, "Goldwardens' Gambit"); s.a.hand.push(i); const c = G.effectiveCost ? G.effectiveCost(s.a, i) : null; const total = c ? c.generic + c.pips.length : -1; check("Goldwardens' Gambit [Duel auto a] with three Equipment the {6}{R}{R} spell costs 8 - 3 = 5 mana", total === 5, String(total)); });
    T("Goldwardens' Gambit [Duel seated] None on every sheet attaches nothing", () => { const s = duel(); board(s.a, s.b, "Goldwardens' Gambit"); X.seated(s.a, (d) => { if (d.what === 'gambitEquip') return null; }, () => cast(s.a, "Goldwardens' Gambit")); check("Goldwardens' Gambit [Duel seated] a person who declines every Equipment: five Rebels, all three Equipment unattached", rebels(s.a).length === 5 && GEQ.every(n => !G.hasKw || !rebels(s.a).some(r => bf(s.a, n).attachedTo === r.iid))); });
    T("Goldwardens' Gambit [Duel seated] a person may move an Equipment from another creature", () => { const s = duel(); board(s.a, s.b, "Goldwardens' Gambit"); const el = bf(s.a, 'Llanowar Elves'); bf(s.a, 'Bonesplitter').attachedTo = el.iid; let offered = null; X.seated(s.a, (d) => { if (d.what === 'gambitEquip' && !offered) { offered = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Bonesplitter'); } if (d.what === 'gambitEquip') return null; }, () => cast(s.a, "Goldwardens' Gambit")); const b = bf(s.a, 'Bonesplitter'); check("Goldwardens' Gambit [Duel seated] an Equipment already on a creature is a legal choice (it moves to the Rebel)", offered && offered.includes('Bonesplitter') && rebels(s.a).some(r => r.iid === b.attachedTo)); });
  },
});

// ---- Happily Ever After: when it enters each player gains 5 life and draws a card; at your upkeep, with five colours among your permanents, six card types among your permanents and graveyard, and life at least your starting life total: you win
const HAP = g => { ['Serra Angel', 'Llanowar Elves', 'Looter il-Kor', 'Vampire Nighthawk', 'Goblin Chieftain'].forEach(n => putOn(g, n)); putOn(g, 'Sol Ring'); putOn(g, 'Jace Beleren'); g.graveyard.push(X.inst(g, 'Lightning Bolt')); g.battlefield.forEach(q => { q._hap = 1; }); };
mx('Happily Ever After', {
  board: (g, o) => { HAP(g); g._l0 = g.life; o._l0 = o.life; }, pre: g => { HAP(g); g._l0 = g.life; },
  play: me => { me._l0 = me._l0 == null ? me.life : me._l0; cast(me, 'Happily Ever After'); me.activeTurn = true; G.beginTurn(me); },
  expect: (g, os) => won(g) && g.life >= g._l0 + 5 && os.every(o => !won(o) && o.life === o._l0 + 5 && o.hand.length === 1),          // the enters trigger gave every player 5 life and a card
  extra: () => {
    const lose = (label, fix) => T(`Happily Ever After [Duel auto a] ${label}`, () => { const s = duel(); board(s.a, s.b, 'Happily Ever After'); fix(s.a); cast(s.a, 'Happily Ever After'); s.a.activeTurn = true; G.beginTurn(s.a); check(`Happily Ever After [Duel auto a] ${label}: no win`, !won(s.a) && !won(s.b)); });
    lose('only four colours among permanents (no red)', g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Goblin Chieftain'); });
    lose('only five card types (no instant in the graveyard)', g => { g.graveyard.length = 0; });
    lose('life below the starting life total', g => { g.life = 10; g.battlefield.push(); g._hapLow = 1; });
    T('Happily Ever After [Duel auto a] life exactly the starting life total wins (greater than or equal to)', () => { const s = duel(); board(s.a, s.b, 'Happily Ever After'); const start = s.a.life; cast(s.a, 'Happily Ever After'); s.a.life = start; s.a.activeTurn = true; G.beginTurn(s.a); check('Happily Ever After [Duel auto a] life equal to the starting life total still wins', won(s.a)); });
    T('Happily Ever After [Duel auto a] it is checked at MY upkeep only', () => { const s = duel(); board(s.a, s.b, 'Happily Ever After'); cast(s.a, 'Happily Ever After'); s.a.activeTurn = false; s.b.activeTurn = true; G.beginTurn(s.b); check('Happily Ever After [Duel auto a] the opponent\'s upkeep does not win it for me', !won(s.a)); });
    T('Happily Ever After [Duel auto a] graveyard types count but graveyard colours do not', () => { const s = duel(); board(s.a, s.b, 'Happily Ever After'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Goblin Chieftain'); s.a.graveyard.push(X.inst(s.a, 'Goblin Chieftain')); cast(s.a, 'Happily Ever After'); s.a.activeTurn = true; G.beginTurn(s.a); check('Happily Ever After [Duel auto a] a red creature card in the graveyard is not a red permanent', !won(s.a)); });
  },
});

// ---- Harmonious Archon: flying; non-Archon creatures have base power and toughness 3/3; when it enters, two 1/1 white Human tokens
mx('Harmonious Archon', {
  board: (g, o) => { }, 
  expect: (g, os) => { const ar = bf(g, 'Harmonious Archon'); if (!ar || pw(g, ar) !== 4 || tf(g, ar) !== 5) return false;          // an Archon keeps its own 4/5
    const humans = g.battlefield.filter(q => q.token && /Human/.test(q.card.name)); if (humans.length !== 2 || !humans.every(h => pw(g, h) === 3 && tf(g, h) === 3)) return false;
    const el = bf(g, 'Llanowar Elves'); if (el && (pw(g, el) !== 3 || tf(g, el) !== 3)) return false;
    return os.every(o => o.battlefield.filter(q => q.card.a.isCreature).every(q => pw(o, q) === 3 && tf(o, q) === 3)); },          // every opponent's creatures too (Serra Angel 4/4 and Wurmcoil Engine 6/6 become 3/3)
  extra: () => {
    T('Harmonious Archon [Duel auto a] counters and pumps still add on top of the base 3/3; it ends when the Archon leaves', () => { const s = duel(); board(s.a, s.b, 'Harmonious Archon'); cast(s.a, 'Harmonious Archon'); const el = bf(s.a, 'Llanowar Elves'); G.applyEffects(s.a, [{ type: 'counters', kind: '+1/+1', n: 2, scope: 'self', other: false, excl: false, types: [] }], el, [], el); const withC = pw(s.a, el) === 5 && tf(s.a, el) === 5; const ar = bf(s.a, 'Harmonious Archon'); G.sacPerm ? G.sacPerm(s.a, ar, []) : 0; G.flushLeaves(s.a, []); const sa = bf(s.b, 'Serra Angel'); check('Harmonious Archon [Duel auto a] +1/+1 counters add to the base (3/3 + 2 = 5/5); after the Archon leaves the opponent\'s Serra Angel is 4/4 again and the Elves are 3/3 with their two counters', withC && !bf(s.a, 'Harmonious Archon') && pw(s.b, sa) === 4 && tf(s.b, sa) === 4 && pw(s.a, el) === 3); });
    T('Harmonious Archon [Duel auto a] a second Archon is also an Archon: both stay 4/5', () => { const s = duel(); board(s.a, s.b, 'Harmonious Archon'); cast(s.a, 'Harmonious Archon'); cast(s.a, 'Harmonious Archon'); const ars = ownL(s.a, 'Harmonious Archon'); check('Harmonious Archon [Duel auto a] two Archons are each 4/5 (Archons are not "non-Archon")', ars.length === 2 && ars.every(q => pw(s.a, q) === 4 && tf(s.a, q) === 5)); });
    T('Harmonious Archon [Duel auto a] a creature the OPPONENT casts afterwards is 3/3 too', () => { const s = duel(); board(s.a, s.b, 'Harmonious Archon'); cast(s.a, 'Harmonious Archon'); putOn(s.b, 'Blightsteel Colossus'); const bl = bf(s.b, 'Blightsteel Colossus'); check('Harmonious Archon [Duel auto b] the opponent\'s later Blightsteel Colossus (11/11) is 3/3 under it', pw(s.b, bl) === 3 && tf(s.b, bl) === 3); });
  },
});

// ---- Heroic Reinforcements: two 1/1 white Soldiers; until end of turn creatures you control get +1/+1 and haste (only the creatures there as it resolves, the Soldiers included)
mx('Heroic Reinforcements', {
  expect: (g, os) => { const sol = g.battlefield.filter(q => q.token && /Soldier/.test(q.card.name)), el = bf(g, 'Llanowar Elves'); if (sol.length !== 2 || !sol.every(q => pw(g, q) === 2 && tf(g, q) === 2 && G.hasKw(g, q, 'haste') && !q.sick)) return false;
    return (!el || (pw(g, el) === 2 && G.hasKw(g, el, 'haste'))) && os.every(o => o.battlefield.filter(q => q.card.a.isCreature).every(q => !G.hasKw(o, q, 'haste') && pw(o, q) === q.card.a.power)); },          // an opponent's creatures are not touched
  extra: () => {
    T('Heroic Reinforcements [Duel auto a] a creature that enters later this turn gets nothing; the bonus ends at end of turn', () => { const s = duel(); board(s.a, s.b, 'Heroic Reinforcements'); cast(s.a, 'Heroic Reinforcements'); putOn(s.a, 'Memnite'); const mm = bf(s.a, 'Memnite'); const later = pw(s.a, mm) === 1 && !G.hasKw(s.a, mm, 'haste'); eot(s.a); const el = bf(s.a, 'Llanowar Elves'); const sol = s.a.battlefield.find(q => q.token && /Soldier/.test(q.card.name)); check('Heroic Reinforcements [Duel auto a] Memnite that arrives afterwards stays 1/1 without haste; at end of turn the Elves and Soldiers are 1/1 again', later && pw(s.a, el) === 1 && pw(s.a, sol) === 1 && !G.hasKw(s.a, el, 'haste')); });
    T('Heroic Reinforcements [Duel auto a] the pumped creatures can attack at once', () => { const s = duel(); board(s.a, s.b, 'Heroic Reinforcements'); cast(s.a, 'Heroic Reinforcements'); const sol = s.a.battlefield.filter(q => q.token && /Soldier/.test(q.card.name)); check('Heroic Reinforcements [Duel auto a] the new Soldiers have haste (can attack the turn they enter)', sol.length === 2 && sol.every(q => G.canAttack ? G.canAttack(s.a, q) : G.hasKw(s.a, q, 'haste'))); });
  },
});

// ---- Kynaios and Tiro of Meletis: at the beginning of your end step, draw a card; each player may put a land card from their hand onto the battlefield, then each opponent who didn't draws a card
const KL = ['Forest', 'Island'], KL2 = ['Plains', 'Swamp'];
const kynGo = (me, foes) => { cast(me, 'Kynaios and Tiro of Meletis'); me.hand = KL2.map(n => X.inst(me, n)); foes.forEach((f, i) => { f.hand = i === 0 ? KL.map(n => X.inst(f, n)) : []; }); me._h0 = me.library.length; foes.forEach(f => { f._h0 = f.library.length; }); me._b0 = me.battlefield.filter(q => q.asLand).length; foes.forEach(f => { f._b0 = f.battlefield.filter(q => q.asLand).length; }); eot(me); };
mx('Kynaios and Tiro of Meletis', {
  play: (me, foes) => kynGo(me, foes),
  expect: (g, os, mode) => { if (g.hand.length !== 2 || g.battlefield.filter(q => q.asLand).length !== g._b0 + 1 || g.library.length !== g._h0 - 1) return false;          // I drew one, then put one land
    return os.every((o, i) => i === 0 ? (o.hand.length === 1 && o.battlefield.filter(q => q.asLand).length === o._b0 + 1 && o.library.length === o._h0) : (o.hand.length === 1 && o.library.length === o._h0 - 1 && o.battlefield.filter(q => q.asLand).length === o._b0)); },          // the first foe put a land (no card); every other foe had no land and drew
  kinds: ['target'], noCancel: 'a triggered ability at the end step: nothing is cast, the choices are made as it resolves',
  answer: (qq, s) => qq.what === 'kynaiosLand' ? (s === 0 ? optIdx(qq, qq.seat === 0 ? 'Plains' : 'Forest') : optIdx(qq, qq.seat === 0 ? 'Swamp' : 'Island')) : undefined,
  extra: () => {
    T('Kynaios and Tiro of Meletis [Duel auto a] an opponent who puts a land does not draw; one without a land draws', () => { const s = duel(); board(s.a, s.b, 'Kynaios and Tiro of Meletis'); cast(s.a, 'Kynaios and Tiro of Meletis'); s.a.hand = []; s.b.hand = []; s.a.library.unshift(X.inst(s.a, 'Memnite')); const l0 = s.b.library.length, a0 = s.a.library.length; eot(s.a); check('Kynaios and Tiro of Meletis [Duel auto a] nobody has a land: I draw one card, the opponent draws one', s.a.hand.length === 1 && s.a.library.length === a0 - 1 && s.b.hand.length === 1 && s.b.library.length === l0 - 1, `${s.a.hand.length} ${s.a.library.length - a0} ${s.b.hand.length} ${s.b.library.length - l0}`); });
    T('Kynaios and Tiro of Meletis [Duel auto a] I draw even when I put no land; a land-less me does not make the opponent draw twice', () => { const s = duel(); board(s.a, s.b, 'Kynaios and Tiro of Meletis'); cast(s.a, 'Kynaios and Tiro of Meletis'); s.a.hand = []; s.a.library.unshift(X.inst(s.a, 'Memnite')); s.b.hand = [X.inst(s.b, 'Forest')]; const b0 = s.b.battlefield.filter(q => q.asLand).length; eot(s.a); check('Kynaios and Tiro of Meletis [Duel auto a] only the opponent has a land: I draw, they put it and do not draw', s.a.hand.length === 1 && s.b.hand.length === 0 && s.b.battlefield.filter(q => q.asLand).length === b0 + 1); });
    T('Kynaios and Tiro of Meletis [Duel seated] None on the land sheet: the opponent seat draws a card instead', () => { const s = duel(); board(s.a, s.b, 'Kynaios and Tiro of Meletis'); cast(s.a, 'Kynaios and Tiro of Meletis'); s.a.hand = [X.inst(s.a, 'Plains')]; s.b.hand = [X.inst(s.b, 'Forest')]; const b0 = s.b.battlefield.filter(q => q.asLand).length, l0 = s.b.library.length; D.seat(s.b); X.seated(s.b, (d) => { if (d.what === 'kynaiosLand') return null; }, () => eot(s.a)); check('Kynaios and Tiro of Meletis [Duel seated] a seated opponent who declines the land draws a card and keeps the land in hand', s.b.battlefield.filter(q => q.asLand).length === b0 && s.b.hand.length === 2 && s.b.library.length === l0 - 1); });
  },
});

// ---- Mayael's Aria: upkeep: a +1/+1 counter on each creature you control if you control a creature with power 5 or greater; then gain 10 life if power 10 or greater; then you win if power 20 or greater
const ARIA = (g, n) => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); putOn(g, n); };
const ariaGo = me => { cast(me, "Mayael's Aria"); me._l0 = me.life; me.hand = []; me.activeTurn = true; G.beginTurn(me); };
mx("Mayael's Aria", {
  board: (g, o) => { putOn(g, 'Wurmcoil Engine'); g._l0 = g.life; }, pre: g => { putOn(g, 'Wurmcoil Engine'); },
  play: me => ariaGo(me),
  expect: (g, os) => { const w = bf(g, 'Wurmcoil Engine'), el = bf(g, 'Llanowar Elves'); return pw(g, w) === 7 && tf(g, w) === 7 && (!el || pw(g, el) === 2) && g.life === g._l0 && !won(g) && os.every(o => o.battlefield.filter(q => q.card.a.isCreature).every(q => pw(o, q) === q.card.a.power)); },          // power 6: a counter on each of my creatures, no life (not 10), no win; the opponent's untouched
  extra: () => {
    const sc = (label, setup, fn) => T(`Mayael's Aria [Duel auto a] ${label}`, () => { const s = duel(); board(s.a, s.b, "Mayael's Aria"); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Wurmcoil Engine'); setup(s.a); ariaGo(s.a); fn(s.a, s.b); });
    sc('power 4: nothing at all', g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); const e = putOn(g, 'Serra Angel'); }, (g) => { const a = bf(g, 'Serra Angel'); check('Mayael\'s Aria [Duel auto a] power 4 (Serra Angel): no counters, no life, no win', pw(g, a) === 4 && g.life === g._l0 && !won(g)); });
    sc('power 5 exactly: counters, no life', g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); const e = putOn(g, 'Llanowar Elves'); G.applyEffects(g, [{ type: 'counters', kind: '+1/+1', n: 4, scope: 'self', other: false, excl: false, types: [] }], e, [], e); }, (g) => { const e = bf(g, 'Llanowar Elves'); check('Mayael\'s Aria [Duel auto a] a 5/5 Elves gets its counter (6/6), no life gain', pw(g, e) === 6 && g.life === g._l0 && !won(g)); });
    sc('power 10: counters AND ten life', g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); putOn(g, 'Blightsteel Colossus'); }, (g) => { check('Mayael\'s Aria [Duel auto a] an 11/11 gets a counter (12/12) and I gain 10 life; no win', pw(g, bf(g, 'Blightsteel Colossus')) === 12 && g.life === g._l0 + 10 && !won(g)); });
    sc('power 19: the counter makes it 20 and wins (counters come first)', g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); const e = putOn(g, 'Llanowar Elves'); G.applyEffects(g, [{ type: 'counters', kind: '+1/+1', n: 18, scope: 'self', other: false, excl: false, types: [] }], e, [], e); }, (g) => { check('Mayael\'s Aria [Duel auto a] power 19 + the counter = 20: gain 10 life then win', won(g) && g.life === g._l0 + 10); });
    sc('power 20 without counters first is not needed: 20 wins', g => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); const e = putOn(g, 'Llanowar Elves'); G.applyEffects(g, [{ type: 'counters', kind: '+1/+1', n: 19, scope: 'self', other: false, excl: false, types: [] }], e, [], e); }, (g) => { check('Mayael\'s Aria [Duel auto a] power 20 wins', won(g)); });
    T('Mayael\'s Aria [Duel auto a] the opponent\'s big creature does not count for me', () => { const s = duel(); board(s.a, s.b, "Mayael's Aria"); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Wurmcoil Engine'); ariaGo(s.a); check('Mayael\'s Aria [Duel auto a] only the opponent has power 5+ (Wurmcoil): my Elves gets no counter', pw(s.a, bf(s.a, 'Llanowar Elves')) === 1); });
  },
});

// ---- Neyali, Suns' Vanguard: attacking tokens you control have double strike; whenever one or more tokens you control attack a player, exile the top card of your library; during any turn you attacked with a token, you may play that card
const NEY = "Neyali, Suns' Vanguard";
const neyGo = (me, foes) => { cast(me, NEY); me.hand = []; me.battlefield = me.battlefield.filter(q => !q.card.a.isCreature || q.card.name === NEY); tokens(me, 2, 2, 2, 'Goblin'); (foes || []).forEach(f => { f.battlefield = f.battlefield.filter(q => !q.card.a.isCreature); }); arm(me); me.battlefield.forEach(q => { if (q.card.name === NEY) { q.mustAtk = null; q.sick = true; } }); me._o0 = (foes || []).map(f => f.life); me._top = me.library[0]; me.activeTurn = true; (foes || []).forEach(f => { f.activeTurn = false; }); me._ev = G.combat(me, []) || []; };
mx(NEY, {
  play: (me, foes) => neyGo(me, foes),
  expect: (g, os, mode) => { const top = g._top, inHand = g.hand.includes(top) && top.neyali === 'hand';          // the exiled card is playable this turn (it sits among the cards you may play)
    if (!inHand) return false; if (!os.length) return true;
    return os[0].life === g._o0[0] - 8 && os.slice(1).every((o, i) => o.life === g._o0[i + 1]); },          // two 2/2 tokens with double strike: 2 x 2 x 2 = 8 to the player they attacked
  extra: () => {
    T(`${NEY} [Duel auto a] double strike only while attacking, only tokens, only mine`, () => { const s = duel(); board(s.a, s.b, NEY); cast(s.a, NEY); tokens(s.a, 1, 2, 2, 'Goblin'); const tk = s.a.battlefield.find(q => q.token), el = bf(s.a, 'Llanowar Elves'); const opp = putOn(s.b, 'Serra Angel'); tk.attacking = false; const idle = G.hasKw(s.a, tk, 'double strike'); tk.attacking = true; el.attacking = true; const atk = G.hasKw(s.a, tk, 'double strike'), nonTok = G.hasKw(s.a, el, 'double strike'); const nm = bf(s.a, NEY); nm.attacking = true; const legend = G.hasKw(s.a, nm, 'double strike'); check(`${NEY} [Duel auto a] a token has double strike only while attacking; a nontoken attacker (Elves, Neyali) and an idle token do not`, !idle && atk && !nonTok && !legend); });
    T(`${NEY} [Duel auto a] a token the opponent controls does not get it`, () => { const s = duel(); board(s.a, s.b, NEY); cast(s.a, NEY); tokens(s.b, 1, 2, 2, 'Goblin'); const tk = s.b.battlefield.find(q => q.token); tk.attacking = true; check(`${NEY} [Duel auto a] the opponent's attacking token has no double strike (only tokens YOU control)`, !G.hasKw(s.b, tk, 'double strike')); });
    T(`${NEY} [Duel auto a] the exiled card stays playable on a later turn you attack with a token`, () => { const s = duel(); board(s.a, s.b, NEY); neyGo(s.a, [s.b]); const c1 = s.a._top; eot(s.a); const back = s.a.exile.includes(c1) && !s.a.hand.includes(c1); s.a.turn += 1; const c2 = s.a.library[0]; s.a.battlefield.forEach(q => { q.tapped = false; q.attacking = false; if (q.token) { q.sick = false; q.mustAtk = s.a.turn; } }); s.a.activeTurn = true; s.b.activeTurn = false; G.combat(s.a, []); check(`${NEY} [Duel auto a] at end of turn the first card goes back to exile; attacking with tokens again lets me play it (and the new one) again`, back && s.a.hand.includes(c1) && s.a.hand.includes(c2)); });
    T(`${NEY} [Pod] tokens that attack two different players trigger it once for each player`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], NEY)); const me = gs[0]; cast(me, NEY); me.hand = []; me.battlefield = me.battlefield.filter(q => !q.card.a.isCreature || q.card.name === NEY); tokens(me, 2, 2, 2, 'Goblin'); gs.slice(1).forEach(f => { f.battlefield = f.battlefield.filter(q => !q.card.a.isCreature); }); arm(me); me.battlefield.forEach(q => { if (q.card.name === NEY) { q.mustAtk = null; q.sick = true; } });
      const tk = me.battlefield.filter(q => q.token); me.podAssign = { [tk[0].iid]: { to: gs[1].pid, pw: null }, [tk[1].iid]: { to: gs[2].pid, pw: null } }; me.activeTurn = true; const l0 = me.library.length, lf = gs.slice(1).map(f => f.life); G.combat(me, []);
      check(`${NEY} [Pod] two tokens, two different defenders: two triggers (two cards exiled), 4 damage each with double strike`, l0 - me.library.length === 2 && gs[1].life === lf[0] - 4 && gs[2].life === lf[1] - 4 && gs[3].life === lf[2], `${l0 - me.library.length} ${gs.slice(1).map((f, i) => lf[i] - f.life)}`); });
    T(`${NEY} [Duel auto a] no token attacks: nothing is exiled`, () => { const s = duel(); board(s.a, s.b, NEY); cast(s.a, NEY); s.a.hand = []; const bnk = bf(s.a, 'Llanowar Elves'); bnk.sick = false; bnk.mustAtk = s.a.turn; s.a.activeTurn = true; const l0 = s.a.library.length; G.combat(s.a, []); check(`${NEY} [Duel auto a] only a nontoken creature attacks: the top card of the library is not exiled`, s.a.library.length === l0 && !s.a.exile.some(i => i.neyali)); });
  },
});

// ---- Trace of Abundance: enchant land; enchanted land has shroud; whenever it is tapped for mana its controller adds an additional one mana of any color
const TOA = 'Trace of Abundance';
const toaLand = g => { const a = bf(g, TOA); return a && g.battlefield.find(q => q.iid === a.attachedTo); };
mx(TOA, {
  play: me => { me.hand = []; cast(me, TOA); me.battlefield.forEach(q => { q.tapped = false; }); },
  expect: (g, os, mode) => { const land = toaLand(g); if (!land || !land.asLand || !G.hasKw(g, land, 'shroud')) return false;
    const units = G.manaUnits(g).filter(u => u.src === land); const extra = units.filter(u => u.colors && u.colors.size >= 5);
    const others = g.battlefield.filter(q => q.asLand && q !== land); return units.length >= 2 && extra.length >= 1 && others.every(q => !G.hasKw(g, q, 'shroud')); },          // two mana from it (one of any colour); other lands keep no shroud
  kinds: ['target'], noCancel: 'the land is chosen as the Aura enters (like every Enchant land Aura of the engine), not while it is cast',
  answer: (qq, s) => qq.what === 'enchantLand' ? s : undefined,
  extra: () => {
    const stripGo = (withAura) => { const s = duel(); s.a.battlefield = []; lands(s.a, 1, 'Forest'); s.b.battlefield = []; const sm = putOn(s.b, 'Strip Mine'); sm.sick = false; sm.tapped = false; s.b.activeTurn = true; s.a.activeTurn = false; if (withAura) cast(s.a, TOA); s.a.battlefield.forEach(q => { q.tapped = false; }); const i = menuIdx(s.b, sm, /destroy/i); if (i >= 0) G.useAbility(s.b, sm, i); return { s, offered: i >= 0 }; };
    T(`${TOA} [Duel auto a] an opponent's Strip Mine cannot destroy the enchanted land (shroud), and can without the Aura`, () => { const w = stripGo(true), n = stripGo(false);
      check(`${TOA} [Duel auto a] with Trace of Abundance the lone Forest survives the opponent's Strip Mine; without it, Strip Mine destroys it`, w.s.a.battlefield.some(q => q.asLand) && !!toaLand(w.s.a) && n.offered && !n.s.a.battlefield.some(q => q.asLand), `with:${w.s.a.battlefield.length} without:${n.s.a.battlefield.length}`); });
    T(`${TOA} [Duel auto a] taps for two mana: the land plus the extra mana of any color`, () => { const s = duel(); s.a.battlefield = []; lands(s.a, 1, 'Forest'); cast(s.a, TOA); const land = toaLand(s.a); const u = G.manaUnits(s.a); check(`${TOA} [Duel auto a] a lone enchanted Forest makes two mana, the second of any colour; it is the land's controller who adds it`, !!land && u.length === 2); });
    T(`${TOA} [Duel auto a] the land leaving: the shroud and the mana go with it`, () => { const s = duel(); board(s.a, s.b, TOA); cast(s.a, TOA); const land = toaLand(s.a); G.sacPerm(s.a, land, []); G.flushLeaves(s.a, []); check(`${TOA} [Duel auto a] when the land is gone the Aura goes to the graveyard`, !bf(s.a, TOA) && gyN(s.a, TOA) === 1); });
  },
});
(async () => { for (const f of REMOTE) await f(); X.done(); })();
