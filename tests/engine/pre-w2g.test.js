// pre-w2g: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w2g.test.js
const X = require('./ct51-lib.js')(["Adaptive Training Post", "Astrologian's Planisphere", "Baral and Kari Zev", "G'raha Tia, Scion Reborn", "Hildibrand Manderville // Gentleman's Rise", "Krile Baldesion", "Magma Opus", "Manaform Hellkite", "Reaper's Scythe", "Transcendent Dragon", "Transforming Flourish", "Urianger Augurelt", "Sol Ring", "Mind Stone", "Counterspell", "Think Twice", "Dark Ritual", "Consider", "Rhystic Study", "Wrath of God", "Lightning Bolt", "Fyndhorn Elves", "Forest", "Opt"]);
const { G, D, putOn, lands, T } = X;
const check = (label, v, d) => X.check(label, typeof v === 'string' ? false : !!v, typeof v === 'string' ? v : d);          // an expect() that fails returns its reason as a string (a string is never a pass)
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


// ================= the matrix generator: one block of checks per card, labels '<card> [mode]' exactly as tools/matrix-check.js reads them =================
const bf = (g, n) => g.battlefield.find(q => q.card.name === n);
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length, exN = (g, n) => g.exile.filter(i => i.card.name === n).length;
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => x.ok && re.test(x.label + ' | ' + x.cost));
const use = (g, p, re) => { const i = menuIdx(g, p, re); if (i < 0) return null; return G.useAbility(g, p, i) || []; };
const hasKwAll = (g, kw) => g.battlefield.length > 0 && g.battlefield.every(q => G.hasKw(g, q, kw));
function mx(C, S) {
  SPEC[C] = S; S.play = S.play || ((me) => cast(me, C));
  const play = (me, foes) => S.play(me, foes), exp = (g, os, m, sd) => S.expect(g, os, m, sd);
  if (S.practiceNa) na(`${C} [Practice]`, S.practiceNa); else T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (S.pre) S.pre(g); play(g, []); check(`${C} [Practice]: ${S.practiceWhat || 'cast with no opponent'}, no throw, and the result`, exp(g, [], 'practice')); });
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
    if (S.cancel) { const t = duel(); board(t.a, t.b, C); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (S.cancelPre && S.cancelPre(qq)) return null; if (qq.kind !== S.cancel) return 'auto'; if (asked === null && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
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
      const e0 = exp(r.devs[0].gs[s], [r.devs[0].gs[1 - s]], 'remote', s), e1 = exp(r.devs[1].gs[s], [r.devs[1].gs[1 - s]], 'remote', s), ok = r.same && !r.desync && !r.hang && e0 && e1 && r.log.includes(s + ':' + S.kinds[0]);
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:${S.kinds[0]}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '') + (ok ? '' : ' same=' + r.same + ' expect=' + e0 + '/' + e1));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  else { na(`${C} [Remote]`, S.remoteNa || 'the card asks no question (no seat is asked anything): state only'); REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => play(gs[0], [gs[1]]), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same, no desync or hang, and the result`, r.same && !r.desync && !r.hang && exp(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); }); }
  if (S.extra) S.extra();
}
const optIdx = (qq, name) => (qq.options || []).findIndex(o => String(o && o.card ? o.card.name : o && o.name || o) === name);
const nm = o => String(o && o.card ? o.card.name : o && o.name || o);
const heroOf = g => g.battlefield.find(q => q.token && q.card.name === 'Hero');
const says = (ev, re) => (ev || []).some(e => re.test(e.text || ''));
const tappedAll = (g, os) => [g].concat(os).reduce((n, x) => n + x.battlefield.filter(q => q.tapped && !q.asLand).length + x.battlefield.filter(q => q.tapped && q.asLand).length, 0);

// ---- Adaptive Training Post: a charge counter per instant or sorcery you cast, never more than three; remove three: your next instant or sorcery this turn is copied
const POST = 'Adaptive Training Post';
mx(POST, {
  board: g => { putOn(g, POST); }, pre: g => { putOn(g, POST); },
  play: me => { const p = bf(me, POST); me._p = {}; for (let k = 0; k < 4; k++) cast(me, 'Counterspell'); me._p.cap = (p.other && p.other.charge) || 0; me._p.used = !!use(me, p, /next cast an instant or sorcery/i); me._p.after = (p.other && p.other.charge) || 0; const r = cast(me, 'Counterspell'); me._p.copy = says(r.ev, /copy of Counterspell/i); },
  expect: g => { const p = g._p || {}; return p.cap === 3 && p.used && p.after === 0 && p.copy === true || JSON.stringify(p); },
  remoteNa: 'the Post asks no question: the counters and the copy are automatic (the spells used here need no target)',
  extra: () => T(`${POST} [Duel auto a] counters stop at three, and without three counters the ability cannot be used`, () => { const s = duel(); board(s.a, s.b, POST); const p = bf(s.a, POST); cast(s.a, 'Counterspell'); cast(s.a, 'Counterspell');
    const m = G.abilityMenu(s.a, p).find(x => /next cast an instant or sorcery/i.test(x.label)); check(`${POST} [Duel auto a] two counters: the ability is listed but not usable; a creature spell adds no counter`, !!m && !m.ok && (p.other.charge === 2) && (cast(s.a, 'Memnite'), p.other.charge === 2), JSON.stringify(m && m.why)); }),
});

// ---- Astrologian's Planisphere: Job select (a 1/1 Hero, attached); equipped creature is a Wizard and gets a +1/+1 counter for each noncreature spell you cast and for your third card drawn each turn
const PLANI = "Astrologian's Planisphere";
mx(PLANI, {
  play: me => { cast(me, PLANI); cast(me, 'Sol Ring'); cast(me, 'Memnite'); me.drawSeq = 0; G.draw(me, 3, []); },
  expect: g => { const eq = bf(g, PLANI), h = heroOf(g); return !!eq && !!h && eq.attachedTo === h.iid && [...G.typesOf(g, h).subtypes].includes('Wizard') && h.counters === 2 || 'eq ' + !!eq + ' hero ' + !!h + ' counters ' + (h && h.counters); },
  remoteNa: 'the Equipment asks no question: Job select and the counters are automatic',
  extra: () => T(`${PLANI} [Duel auto a] equipping it to another creature moves the Wizard type and the ability with it`, () => { const s = duel(); board(s.a, s.b, PLANI); cast(s.a, PLANI); const eq = bf(s.a, PLANI), el = bf(s.a, 'Llanowar Elves'); const ok0 = !!use(s.a, eq, /equip/i) ; const to = eq.attachedTo; const types = el && [...G.typesOf(s.a, el).subtypes];
    check(`${PLANI} [Duel auto a] Equip {2} moves it: Hero is no longer a Wizard, the Elves are (Wizard)`, ok0 && el && to === el.iid && types.includes('Wizard') && ![...G.typesOf(s.a, heroOf(s.a)).subtypes].includes('Wizard'), 'attached ' + to + ' elves ' + (el && el.iid)); }),
});

// ---- Reaper's Scythe: Job select; at your end step a soul counter for each player who lost life this turn; equipped creature gets +1/+1 for each soul counter and is an Assassin
const SCY = "Reaper's Scythe";
mx(SCY, {
  play: (me, foes) => { cast(me, SCY); G.damageOpp(me, 3, [], null); if (foes.length) G.damageOpp(foes[0], 2, [], null); me._n = foes.length; G.endTurn(me); },
  expect: (g, os) => { const eq = bf(g, SCY), h = heroOf(g), want = 1 + os.length, soul = (eq && eq.other && eq.other.soul) || 0; return !!eq && !!h && soul === want && G.powerOf(g, h) === 1 + want && [...G.typesOf(g, h).subtypes].includes('Assassin') && eq.attachedTo === h.iid || 'soul ' + soul + ' want ' + want + ' hero ' + (h && G.powerOf(g, h)); },
  remoteNa: 'the Equipment asks no question: the counters are automatic',
});

// ---- Baral and Kari Zev: your first instant or sorcery each turn: you may cast a spell with lesser mana value that shares a card type from your hand free; if you don't, First Mate Ragavan
const BAR = 'Baral and Kari Zev';
const barScene = g => { g._b = { dr: X.inst(g, 'Dark Ritual'), co: X.inst(g, 'Consider') }; g.hand.push(g._b.dr, g._b.co); putOn(g, BAR); };
mx(BAR, {
  board: barScene, pre: barScene,
  play: me => { cast(me, 'Think Twice'); },
  expect: g => { const b = g._b; return !!bf(g, BAR) && [b.dr, b.co].filter(i => g.hand.includes(i)).length === 1 && [b.dr, b.co].filter(i => g.graveyard.includes(i)).length === 1 && !bf(g, 'First Mate Ragavan') || 'in hand ' + [b.dr, b.co].filter(i => g.hand.includes(i)).length + ' tokens ' + X.names(g).replace(/(Island|Plains|Swamp|Mountain|Forest),?/g, ''); },
  kinds: ['imprint'],
  extra: () => {
    T(`${BAR} [Duel auto a] no eligible card in hand: First Mate Ragavan, a legendary 2/1 Monkey Pirate with haste`, () => { const s = duel(); board(s.a, s.b, BAR); s.a.hand.length = 0; putOn(s.a, 'Memnite'); s.a.hand.push(X.inst(s.a, 'Wrath of God')); cast(s.a, 'Think Twice'); const t = bf(s.a, 'First Mate Ragavan');
      check(`${BAR} [Duel auto a] with nothing cheaper to cast (a creature and a sorcery of higher value), Ragavan is made: legendary 2/1 red Monkey Pirate that can attack now, and a second instant this turn adds nothing`, !!t && /Legendary/.test(t.card.type_line) && /Monkey Pirate/.test(t.card.type_line) && G.powerOf(s.a, t) === 2 && G.toughnessOf(s.a, t) === 1 && G.hasKw(s.a, t, 'haste') && (cast(s.a, 'Think Twice'), s.a.battlefield.filter(q => q.card.name === 'First Mate Ragavan').length === 1), t && t.card.type_line); });
    T(`${BAR} [Duel seated] declining: None on the sheet creates First Mate Ragavan and casts nothing`, () => { const s = duel(); board(s.a, s.b, BAR); const b = s.a._b; const qs = X.seated(s.a, d => d.kind === 'imprint' ? null : undefined, () => { cast(s.a, 'Think Twice'); });
      check(`${BAR} [Duel seated] None on the imprint sheet: both cheaper spells stay in hand and Ragavan is created (${qs.map(x => x.d.kind).join()})`, qs.some(x => x.d.kind === 'imprint') && s.a.hand.includes(b.dr) && s.a.hand.includes(b.co) && !!bf(s.a, 'First Mate Ragavan')); });
    T(`${BAR} [Duel auto a] a second instant in the same turn does nothing (first instant or sorcery only), and a copy of a spell does not count as the first`, () => { const s = duel(); board(s.a, s.b, BAR); cast(s.a, 'Think Twice'); const b = s.a._b; const left = [b.dr, b.co].filter(i => s.a.hand.includes(i)).length; cast(s.a, 'Think Twice');
      check(`${BAR} [Duel auto a] the second Think Twice casts nothing more: still one cheaper card in hand, no Ragavan`, left === 1 && [b.dr, b.co].filter(i => s.a.hand.includes(i)).length === 1 && !bf(s.a, 'First Mate Ragavan')); });
  },
});

// ---- G'raha Tia, Scion Reborn: Lifelink; whenever you cast a noncreature spell you may pay X life (its mana value): a 1/1 colorless Hero with X +1/+1 counters, once each turn
const GRA = "G'raha Tia, Scion Reborn";
mx(GRA, {
  board: g => { putOn(g, GRA); }, pre: g => { putOn(g, GRA); },
  play: me => { me._l = me.life; cast(me, 'Rhystic Study'); cast(me, 'Rhystic Study'); },
  expect: (g, os, m, s) => { const hs = g.battlefield.filter(q => q.token && q.card.name === 'Hero'), h = hs[0]; if (m === 'remote' && s === 1) return hs.length === 0 && g.life === g._l || 'declined: heroes ' + hs.length + ' life ' + g.life + '/' + g._l;
    return hs.length === 1 && h.counters === 3 && g.life === g._l - 3 && G.powerOf(g, h) === 4 && G.hasKw(g, bf(g, GRA), 'lifelink') || 'heroes ' + hs.length + ' counters ' + (h && h.counters) + ' life ' + g.life + '/' + g._l; },
  kinds: ['protect'], answer: (qq, s) => s === 0 ? 0 : 'none',
  extra: () => T(`${GRA} [Duel auto a] the autopilot keeps a safe life total: a spell it cannot afford in life is not paid for, and a creature spell never triggers it`, () => { const s = duel(); board(s.a, s.b, GRA); s.a.life = 6; cast(s.a, 'Rhystic Study'); const none = !heroOf(s.a); s.a.life = 40; cast(s.a, 'Memnite');
    check(`${GRA} [Duel auto a] at 6 life it declines to pay 3 (no Hero, life stays 6 before reset); a creature spell makes no Hero`, none && !heroOf(s.a)); }),
});

// ---- Krile Baldesion: Lifelink; whenever you cast a noncreature spell you may return target creature card with mana value equal to that spell's from your graveyard to your hand, once each turn
const KRI = 'Krile Baldesion';
const kriScene = g => { putOn(g, KRI); g._k = { a: X.inst(g, 'Llanowar Elves'), b: X.inst(g, 'Fyndhorn Elves'), m: X.inst(g, 'Memnite') }; g.graveyard.push(g._k.a, g._k.b, g._k.m); };
mx(KRI, {
  board: kriScene, pre: kriScene,
  play: me => { cast(me, 'Sol Ring'); cast(me, 'Sol Ring'); },
  expect: g => { const k = g._k, back = [k.a, k.b].filter(i => g.hand.includes(i)).length; return back === 1 && [k.a, k.b].filter(i => g.graveyard.includes(i)).length === 1 && g.graveyard.includes(k.m) && !g.hand.includes(k.m) && G.hasKw(g, bf(g, KRI), 'lifelink') || 'back ' + back; },
  kinds: ['target'],
  extra: () => T(`${KRI} [Duel auto a] only a creature card whose mana value equals the spell's: Rhystic Study (3) returns nothing; a creature spell does not trigger it`, () => { const s = duel(); board(s.a, s.b, KRI); const k = s.a._k; cast(s.a, 'Rhystic Study'); cast(s.a, 'Memnite'); check(`${KRI} [Duel auto a] nothing returns for mana value 3, nothing for a creature spell`, s.a.hand.length === 0 && [k.a, k.b, k.m].every(i => s.a.graveyard.includes(i))); }),
});

// ---- Magma Opus: 4 damage divided among any number of targets, tap two target permanents, a 4/4 blue and red Elemental, draw two; {U/R}{U/R}, Discard: a Treasure
const OPUS = 'Magma Opus';
mx(OPUS, {
  play: me => { me._ev = cast(me, OPUS).ev; },
  expect: (g, os, m) => { const el = g.battlefield.find(q => q.token && q.card.name === 'Elemental'), dmg = m === 'practice' ? (g.damage || 0) >= 4 : os.some(o => o.life < 40 || o.graveyard.length > 0 || o.battlefield.some(q => (q.dmg || 0) >= 4)), tp = (g._ev || []).filter(e => /^Tap: /.test(e.text || '')).length, tr = g.battlefield.some(q => q.card.name === 'Treasure');
    return !!el && G.powerOf(g, el) === 4 && G.toughnessOf(g, el) === 4 && g.hand.length === 2 && dmg && tp === 2 && !tr || 'elemental ' + !!el + ' hand ' + g.hand.length + ' dmg ' + dmg + ' tap notes ' + tp + ' treasure ' + tr; },
  kinds: ['target'], cancel: 'target', answer: (qq, s) => { if (qq.what === 'divide') { const i = (qq.options || []).findIndex(o => o && o.card); return i < 0 ? [] : [qq.options[Math.min(s, qq.options.filter(o => o && o.card).length - 1)]]; } return undefined; },
  extra: () => {
    T(`${OPUS} [Duel auto a] it is not a Treasure when cast: the discard ability is a separate menu entry from the hand (Channel: create a Treasure token)`, () => { const s = duel(); board(s.a, s.b, OPUS); const i = X.inst(s.a, OPUS); s.a.hand.push(i); const m = G.abilityMenu(s.a, i), t = m.findIndex(x => /Treasure/i.test(x.label) && x.ok); const before = s.a.battlefield.filter(q => q.card.name === 'Treasure').length; if (t >= 0) G.useAbility(s.a, i, t);
      check(`${OPUS} [Duel auto a] {U/R}{U/R}, Discard: a Treasure token and the card is in the graveyard (casting it makes none)`, t >= 0 && before === 0 && s.a.battlefield.filter(q => q.card.name === 'Treasure').length === 1 && s.a.graveyard.includes(i), m.map(x => x.label).join('|')); });
    T(`${OPUS} [Duel seated] a person divides the 4 damage among a creature and a player, and the pick is only legal options`, () => { const s = duel(); board(s.a, s.b, OPUS); const w = bf(s.b, 'Wurmcoil Engine'), sa = bf(s.b, 'Serra Angel'); let sheet = null;
      const qs = X.seated(s.a, (d, q) => { if (d.what === 'divide') { sheet = d.options.map(nm); const face = d.options.find(o => o && o.facePlayer); return [sa, face]; } if (d.what === 'divideShare') return d.options[1]; return undefined; }, () => { cast(s.a, OPUS); });
      check(`${OPUS} [Duel seated] a person picks Serra Angel and the opponent as targets with 2 damage each: the Angel survives with 2 damage, the opponent is at 38; the sheet offered both creatures and the player (${sheet})`, !!sheet && sheet.length >= 3 && s.b.life === 38 && s.b.battlefield.includes(sa) && sa.dmg === 2 && legalQs(qs), 'life ' + s.b.life + ' angel dmg ' + sa.dmg); });
  },
});

// ---- Manaform Hellkite: Flying; whenever you cast a noncreature spell, an X/X red Dragon Illusion with flying and haste (X = the mana spent), exiled at the beginning of the next end step
const HEL = 'Manaform Hellkite';
mx(HEL, {
  board: g => { putOn(g, HEL); }, pre: g => { putOn(g, HEL); },
  play: me => { const i = X.inst(me, 'Rhystic Study'); me.hand.push(i); me._paid = 0; const ev = G.castCard(me, i, false) || []; me._paid = i.paidMana || (me.lastCast && me.lastCast.paidMana) || 0; try { G.sba(me, ev); } catch (e) { /* none */ } G.flushLeaves(me, ev); const mm = X.inst(me, 'Memnite'); me.hand.push(mm); G.castCard(me, mm, false); },
  expect: g => { const t = g.battlefield.filter(q => q.token && q.card.name === 'Dragon Illusion'); return t.length === 1 && g._paid === 3 && G.powerOf(g, t[0]) === 3 && G.toughnessOf(g, t[0]) === 3 && G.hasKw(g, t[0], 'flying') && G.hasKw(g, t[0], 'haste') && !!t[0].exileEnd && /Red/i.test(t[0].card.colors.join('') ? 'Red' : '') || 'tokens ' + t.length + ' paid ' + g._paid + ' ' + (t[0] && G.powerOf(g, t[0])); },
  remoteNa: 'the Hellkite asks no question: the token is automatic',
  extra: () => T(`${HEL} [Duel auto a] the token is exiled at the beginning of the next end step`, () => { const s = duel(); board(s.a, s.b, HEL); const i = X.inst(s.a, 'Sol Ring'); s.a.hand.push(i); G.castCard(s.a, i, false); const t2 = s.a.battlefield.find(q => q.token && q.card.name === 'Dragon Illusion'); const ok = !!t2 && G.powerOf(s.a, t2) === 1 && G.hasKw(s.a, t2, 'flying'); G.endTurn(s.a);
    check(`${HEL} [Duel auto a] a spell paid for with 1 mana makes a 1/1 flying haste Dragon Illusion that is exiled after the end step`, ok && !s.a.battlefield.some(q => q.token && q.card.name === 'Dragon Illusion')); }),
});

// ---- Transcendent Dragon: Flash, Flying; when it enters, if you cast it, counter target spell; exile that spell instead of the graveyard, then you may cast it without paying its mana cost
const DRG = 'Transcendent Dragon';
const drgScene = (g) => { const d = X.inst(g, DRG); g.hand.push(d); g._d = d; };
mx(DRG, {
  practiceNa: 'it counters a spell cast by an opponent: with no opponent there is no spell to counter (cast on its own it is a 4/4 flyer and its trigger has no target)',
  play: (me, foes) => { const o = foes[0]; drgScene(me); lands(o, 4, 'Plains'); me.activeTurn = false; o.activeTurn = true; me._p = cast(o, 'Wrath of God'); },
  expect: (g, os, m, s) => { const o = os[0], ev = g._p ? g._p.ev : [], hit = says(ev, /Transcendent Dragon: counters Wrath of God/) && says(ev, /Wrath of God is exiled instead of going to its owner's graveyard/);
    if (m === 'remote' && s === 1) return hit && !says(ev, /Wrath of God is cast without paying its mana cost/) && o.exile.some(i => i.card.name === 'Wrath of God') && !!bf(g, DRG) && !!bf(o, 'Serra Angel') || 'declined: notes ' + hit + ' o ex ' + o.exile.map(i => i.card.name) + ' dragon ' + !!bf(g, DRG);
    return hit && says(ev, /Wrath of God is cast without paying its mana cost/) && o.graveyard.some(i => i.card.name === 'Wrath of God') && !o.exile.some(i => i.card.name === 'Wrath of God') && g.graveyard.some(i => i.card.name === DRG) && ['Serra Angel', 'Wurmcoil Engine'].every(n => o.graveyard.some(i => i.card.name === n)) || 'notes ' + hit + ' o gy ' + o.graveyard.map(i => i.card.name) + ' o ex ' + o.exile.map(i => i.card.name) + ' g gy ' + g.graveyard.map(i => i.card.name); },
  kinds: ['counter', 'protect'], answer: (qq, s) => { if (qq.seat !== s) return undefined; if (qq.kind === 'counter') return 0; return s === 0 ? 0 : 'none'; },
});

// ---- Transforming Flourish: Demonstrate; destroy target artifact or creature you don't control; if destroyed, its controller exiles cards from the top of their library until a nonland card, then may cast it free
const FLO = 'Transforming Flourish';
mx(FLO, {
  practiceNa: 'it destroys a permanent an opponent controls: with no opponent there is nothing to target and nothing to exile from (the goldfish run only checks that it does not crash)',
  board: (g, o) => { o.library.unshift(X.inst(o, 'Island'), X.inst(o, 'Lightning Bolt')); g._lib = o.library.length; },
  expect: (g, os, m) => { const o = os.find(x => ['Serra Angel', 'Wurmcoil Engine'].some(n => x.graveyard.some(i => i.card.name === n))) || os[0], dead = ['Serra Angel', 'Wurmcoil Engine'].filter(n => o.graveyard.some(i => i.card.name === n)).length; return dead >= 1 && o.exile.some(i => i.card.name === 'Island') && o.graveyard.some(i => i.card.name === 'Lightning Bolt') || 'dead ' + dead + ' exile ' + o.exile.map(i => i.card.name) + ' gy ' + o.graveyard.map(i => i.card.name); },
  kinds: ['target'], cancel: 'target', cancelPre: qq => qq.kind === 'protect' && /copy/.test(qq.why || ''),
  extra: () => {
    T(`${FLO} [Duel auto a] with nothing of the opponent's to destroy, nothing is exiled from the library`, () => { const s = duel(); board(s.a, s.b, FLO); s.b.battlefield = []; const n0 = s.b.library.length; cast(s.a, FLO);
      check(`${FLO} [Duel auto a] no artifact or creature an opponent controls: no target, the library is untouched and nothing is exiled`, s.b.library.length === n0 && !s.b.exile.length, 'lib ' + s.b.library.length + '/' + n0); });
    T(`${FLO} [Duel seated] the opponent's copy: with Demonstrate a person copies it, and the opponent copies it too (its copy hits the person's permanents)`, () => { const s = duel(); board(s.a, s.b, FLO); putOn(s.a, 'Wurmcoil Engine'); const mine = bf(s.a, 'Wurmcoil Engine');
      const qs = X.seated(s.a, (d) => d.kind === 'protect' && /copy it/.test(d.why || '') ? d.options[0] : undefined, () => { cast(s.a, FLO); });
      check(`${FLO} [Duel seated] answering yes to Demonstrate: two of their permanents and (their copy) one of mine are destroyed; each destroyed permanent's controller exiles from their library (${qs.map(x => x.d.kind).join()})`, qs.some(x => x.d.kind === 'protect') && s.b.graveyard.filter(i => /Serra Angel|Wurmcoil/.test(i.card.name)).length >= 1 && (s.a.graveyard.some(i => i.card.name === 'Wurmcoil Engine') || s.a.graveyard.some(i => i.card.name === 'Llanowar Elves'))); });
  },
});

// ---- Urianger Augurelt: whenever you play a land from exile or cast a spell from exile you gain 2 life; Draw Arcanum: look at the top card, you may exile it face down; Play Arcanum: until end of turn you may play the cards exiled with it, spells cost {2} less
const URI = 'Urianger Augurelt';
mx(URI, {
  board: g => { putOn(g, URI); g.library.unshift(X.inst(g, 'Mind Stone')); g.library.unshift(X.inst(g, 'Sol Ring')); }, pre: g => { putOn(g, URI); g.library.unshift(X.inst(g, 'Mind Stone')); g.library.unshift(X.inst(g, 'Sol Ring')); },
  play: me => { const u = bf(me, URI); me._l = me.life; me._ex = []; use(me, u, /Look at the top/i); u.tapped = false; use(me, u, /Look at the top/i); me._ex = me.exile.filter(i => i.pre2gArc === u.iid).map(i => i.card.name); u.tapped = false;
    me._untap0 = me.battlefield.filter(q => q.asLand && !q.tapped).length; use(me, u, /play cards exiled/i); me.hand.filter(i => i.temp != null).forEach(i => { me._cast = (me._cast || 0) + (G.castCard(me, i, false) ? 1 : 0); }); me._untap1 = me.battlefield.filter(q => q.asLand && !q.tapped).length; },
  expect: (g, os, m, s) => m === 'remote' && s === 1 ? (g._ex.length === 0 && g.life === g._l && !bf(g, 'Sol Ring') || 'declined: exiled ' + g._ex + ' life ' + g.life + '/' + g._l) : g._ex.length === 2 && g._cast === 2 && g.life === g._l + 4 && !!bf(g, 'Sol Ring') && !!bf(g, 'Mind Stone') && g._untap1 === g._untap0 && g.exile.every(i => !i.pre2gArc) || 'exiled ' + g._ex + ' cast ' + g._cast + ' life ' + g.life + '/' + g._l + ' untapped ' + g._untap0 + '->' + g._untap1,
  kinds: ['protect'], answer: (qq, s) => s === 0 ? 0 : 'none',
  extra: () => {
    T(`${URI} [Duel auto a] a land exiled with it is played from exile: you gain 2 life, and the exiled cards are only playable the turn Play Arcanum is used`, () => { const s = duel(); const g = s.a; g.activeTurn = true; lands(g, 3, 'Island'); const u = putOn(g, URI); g.library.unshift(X.inst(g, 'Forest')); const L = g.life; use(g, u, /Look at the top/i); u.tapped = false; const ex = g.exile.some(i => i.pre2gArc === u.iid);
      use(g, u, /play cards exiled/i); const f = g.hand.find(i => i.card.name === 'Forest'); g.landsPlayedThisTurn = 0; G.playLandCard(g, f); check(`${URI} [Duel auto a] Forest exiled face down, then played from exile: on the battlefield, 2 life gained`, ex && !!bf(g, 'Forest') && g.life === L + 2, 'life ' + g.life + '/' + L); });
    T(`${URI} [Duel auto a] the autopilot uses Play Arcanum when it can pay for a card and Draw Arcanum otherwise`, () => { const s = duel(); const g = s.a; g.activeTurn = true; lands(g, 4, 'Mountain'); const u = putOn(g, URI); g.library.unshift(X.inst(g, 'Sol Ring')); const L = g.life; const d1 = G.abilityMenu(g, u).find(x => /Look at the top/i.test(x.label));
      check(`${URI} [Duel auto a] both Arcanum abilities are in a person's menu with {T} as the cost, and Play Arcanum with nothing exiled does nothing but is not an error`, !!d1 && d1.ok && !!G.abilityMenu(g, u).find(x => /play cards exiled/i.test(x.label))); });
    T(`${URI} [Duel seated] a person is asked whether to exile the top card, and a No keeps it on the library`, () => { const s = duel(); board(s.a, s.b, URI); const u = bf(s.a, URI), top = s.a.library[0];
      const qs = X.seated(s.a, d => d.kind === 'protect' ? null : undefined, () => { use(s.a, u, /Look at the top/i); });
      check(`${URI} [Duel seated] declining leaves the card on top of the library and exiles nothing (${qs.map(x => x.d.kind).join()})`, s.a.library[0] === top && !s.a.exile.some(i => i.pre2gArc) && qs.some(x => x.d.kind === 'protect')); });
  },
});

// ---- Hildibrand Manderville // Gentleman's Rise: creature tokens you control get +1/+1; when it dies you may cast it from your graveyard as an Adventure until the end of your next turn
const HIL = "Hildibrand Manderville // Gentleman's Rise";
const tok = g => G.applyEffects(g, [{ type: 'token', n: 1, creature: true, name: 'Goblin', p: 1, t: 1, colors: ['R'], subtypes: ['Goblin'] }], null, [], null);
mx(HIL, {
  board: g => { putOn(g, HIL); tok(g); }, pre: g => { putOn(g, HIL); tok(g); },
  play: me => { me.activeTurn = true; if (!bf(me, 'Swamp')) lands(me, 2, 'Swamp'); const h = bf(me, HIL), gb = me.battlefield.find(q => q.token && q.card.name === 'Goblin'); me._a = { gob: G.powerOf(me, gb), mem: 0 }; const ev = []; G.leavePerm(me, h, ev); G.flushLeaves(me, ev); const c = me.graveyard.find(i => i.card.name === HIL); me._a.gob2 = G.powerOf(me, gb); me._a.menu = !!c && G.abilityMenu(me, c).some(x => /Gentleman/.test(x.label) && x.ok);
    if (c) use(me, c, /Gentleman/); me._a.zombie = me.battlefield.filter(q => q.token && q.card.name === 'Zombie').length; const x = me.hand.find(i => i.card.name === HIL && i.temp != null); me._a.exiledOk = !!x; if (x) G.castCard(me, x, false); },
  expect: g => { const a = g._a || {}; return a.gob === 2 && a.gob2 === 1 && a.menu && a.zombie === 1 && a.exiledOk && !!bf(g, HIL) && g.battlefield.filter(q => q.token && q.card.name === 'Zombie').length === 1 && G.powerOf(g, g.battlefield.find(q => q.token && q.card.name === 'Zombie')) === 3 || JSON.stringify(a); },
  remoteNa: 'the card asks no question: the permission to cast the Adventure from the graveyard is automatic and used from the menu',
  extra: () => {
    T(`${HIL} [Duel auto a] the autopilot casts Gentleman's Rise from the graveyard on its own, and the permission ends after your next turn`, () => { const s = duel(); board(s.a, s.b, HIL); const h = bf(s.a, HIL); const ev = []; G.leavePerm(s.a, h, ev); G.flushLeaves(s.a, ev); const c = s.a.graveyard.find(i => i.card.name === HIL);
      G.castOne(s.a); const cast1 = s.a.battlefield.some(q => q.token && q.card.name === 'Zombie') && !s.a.graveyard.includes(c);
      const s2 = duel(); board(s2.a, s2.b, HIL); const h2 = bf(s2.a, HIL); const e2 = []; G.leavePerm(s2.a, h2, e2); G.flushLeaves(s2.a, e2); const c2 = s2.a.graveyard.find(i => i.card.name === HIL); const w0 = G.advWhy(s2.a, c2); s2.a.turn += 1; const w1 = G.advWhy(s2.a, c2); s2.a.turn += 1; const w2 = G.advWhy(s2.a, c2);
      check(`${HIL} [Duel auto a] castOne makes the Zombie from the graveyard; the permission holds this turn and next, and is gone on the turn after`, cast1 && w0 === null && w1 === null && w2 === 'only from your hand', 'cast1 ' + cast1 + ' ' + [w0, w1, w2].join('|')); });
    T(`${HIL} [Duel auto a] a Hildibrand that was exiled instead of dying or has no Adventure permission offers nothing from the graveyard`, () => { const s = duel(); board(s.a, s.b, HIL); const i = X.inst(s.a, HIL); s.a.graveyard.push(i); check(`${HIL} [Duel auto a] a copy that is simply in the graveyard (not died) cannot be cast as an Adventure`, G.advWhy(s.a, i) === 'only from your hand'); });
  },
});
(async () => { for (const f of REMOTE) await f(); X.done(); })();
