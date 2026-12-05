// pre-w1c: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w1c.test.js
const X = require('./ct51-lib.js')(["Wandering Fumarole", "Bygone Marvels", "Ghired's Belligerence", "Soul Foundry", "Soul of Zendikar", "Lost to Legend", "Desecrate Reality", "Soul of New Phyrexia", "Misleading Signpost", "Gisela, the Broken Blade", "Bruna, the Fading Light", "Wrath of God", "Jace Beleren", "Gideon Jura", "Sol Ring", "Mind Stone"]);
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


// ================= the matrix generator: one block of checks per card, labels '<card> [mode]' exactly as tools/matrix-check.js reads them =================
const bf = (g, n) => g.battlefield.find(q => q.card.name === n);
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length, exN = (g, n) => g.exile.filter(i => i.card.name === n).length;
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => x.ok && re.test(x.label + ' | ' + x.cost));
const use = (g, p, re) => { const i = menuIdx(g, p, re); if (i < 0) return null; return G.useAbility(g, p, i) || []; };
const hasKwAll = (g, kw) => g.battlefield.length > 0 && g.battlefield.every(q => G.hasKw(g, q, kw));
function mx(C, S) {
  SPEC[C] = S; S.play = S.play || ((me) => cast(me, C));
  const play = (me, foes) => S.play(me, foes), exp = (g, os, m) => S.expect(g, os, m);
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
const HIST = ['Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Sol Ring', 'Mind Stone', 'Memnite', 'Rhystic Study', 'Island'];

// ---- Wandering Fumarole: enters tapped, {T}: {U} or {R}, {2}{U}{R}: until end of turn a 1/4 blue and red Elemental creature, still a land, with "{0}: switch power and toughness"
mx('Wandering Fumarole', {
  expect: (g) => { const C = 'Wandering Fumarole', p = bf(g, C); if (!p || !p.tapped) return false;          // enters tapped
    lands(g, 1, 'Mountain'); lands(g, 1, 'Island'); p.tapped = false; p.sick = false; p.enteredTurn = 1;
    if (!use(g, p, /becomes a 1\/4/i)) return false;
    const land = /\bLand\b/.test(p.card.type_line) && /Elemental/.test(p.card.type_line) && !!p.animated && ['U', 'R'].every(c => (p.card.colors || []).includes(c)) && p.card.colors.length === 2;
    const st1 = G.powerOf(g, p) === 1 && G.toughnessOf(g, p) === 4; if (!use(g, p, /switch/i)) return false;
    const st2 = G.powerOf(g, p) === 4 && G.toughnessOf(g, p) === 1; if (!use(g, p, /switch/i)) return false;
    return land && st1 && st2 && G.powerOf(g, p) === 1 && G.toughnessOf(g, p) === 4; },
});

// ---- Bygone Marvels: return a permanent card from your graveyard to your hand, exile it; Descend 8: with eight or more permanent cards in your graveyard as it is cast, copy it twice
mx('Bygone Marvels', {
  board: g => { HIST.forEach(n => g.graveyard.push(X.inst(g, n))); },
  pre: g => { HIST.forEach(n => g.graveyard.push(X.inst(g, n))); },
  expect: (g) => g.hand.length === 3 && exN(g, 'Bygone Marvels') === 1 && g.graveyard.filter(i => i.card.a.isPermanent).length === 5 && gyN(g, 'Bygone Marvels') === 0,
  kinds: ['target'], cancel: 'target',
  extra: () => T('Bygone Marvels [Duel auto a] seven permanent cards: no copies, one card back', () => { const s = duel(); board(s.a, s.b, 'Bygone Marvels'); s.a.graveyard.length = 0; HIST.slice(0, 7).forEach(n => s.a.graveyard.push(X.inst(s.a, n))); cast(s.a, 'Bygone Marvels'); check('Bygone Marvels [Duel auto a] seven permanent cards in the graveyard: Descend 8 is not met, one card returns, no copies', s.a.hand.length === 1 && s.a.graveyard.length === 6 && exN(s.a, 'Bygone Marvels') === 1); }),
});

// ---- Ghired's Belligerence: X damage divided among any number of target creatures; whenever a creature dealt damage this way dies this turn, populate
const castX = (me, n, x) => { const i = X.inst(me, n); i.extraX = x; me.hand.push(i); const ev = G.castCard(me, i, true) || []; try { G.sba(me, ev); } catch (e) { /* none */ } G.flushLeaves(me, ev); return ev; };
const goblins = g => g.battlefield.filter(q => q.token && /Goblin/.test(q.card.name)).length;
mx("Ghired's Belligerence", {
  board: g => { G.applyEffects(g, [{ type: 'token', n: 1, creature: true, name: 'Goblin', p: 1, t: 1, colors: ['R'], subtypes: ['Goblin'] }], null, [], null); },
  pre: g => { G.applyEffects(g, [{ type: 'token', n: 1, creature: true, name: 'Goblin', p: 1, t: 1, colors: ['R'], subtypes: ['Goblin'] }], null, [], null); },
  play: me => castX(me, "Ghired's Belligerence", 4),          // X = 5 (the helper's own +1): Serra Angel (4) dies, 1 damage is left over
  expect: (g, os, mode) => { const C = "Ghired's Belligerence", dead = os.reduce((n, o) => n + o.graveyard.filter(i => i.card.a.isCreature).length, 0);
    if (mode === 'practice') return gyN(g, C) === 1 && goblins(g) === 1 && dead === 0;          // no opponent: the spell does nothing but resolve
    return gyN(g, C) === 1 && (mode === 'remote' || dead >= 1) && goblins(g) === 1 + dead && g.battlefield.filter(q => q.card.name === 'Llanowar Elves').length === 1; },          // each death populates once; my own Elves took no damage
  kinds: ['target'], cancel: 'x', answer: (qq, s) => qq.what === 'divide' ? optIdx(qq, s === 0 ? 'Serra Angel' : 'Wurmcoil Engine') : undefined,          // seat 0 sends the damage at Serra Angel (dies, populate), seat 1 at the Wurmcoil Engine (survives)
});

// ---- Soul Foundry: imprint a creature card from your hand; {X}, {T}: a token copy of it, X = its mana value
mx('Soul Foundry', {
  board: g => { g.hand.push(X.inst(g, 'Serra Angel'), X.inst(g, 'Wurmcoil Engine')); },
  pre: g => { g.hand.push(X.inst(g, 'Serra Angel'), X.inst(g, 'Wurmcoil Engine')); },
  expect: (g) => { const sf = bf(g, 'Soul Foundry'); if (!sf || !sf.imprinted) return false; const im = sf.imprinted;
    if (!g.exile.includes(im) || g.hand.includes(im) || !['Serra Angel', 'Wurmcoil Engine'].includes(im.card.name)) return false;
    lands(g, 14, 'Plains'); sf.tapped = false; const un0 = g.battlefield.filter(q => q.asLand && !q.tapped).length;
    if (!use(g, sf, /token that's a copy/i)) return false; const un1 = g.battlefield.filter(q => q.asLand && !q.tapped).length;
    const tok = g.battlefield.find(q => q.token && q.card.name === im.card.name);
    return !!tok && sf.tapped && un0 - un1 === (im.card.a.mv || 0) && !use(g, sf, /token that's a copy/i); },          // X paid = the mana value; tapped, so no second copy
  kinds: ['imprint'], noCancel: 'the imprint is an enters trigger: it is chosen after the spell resolved, nothing to cancel',
  extra: () => T('Soul Foundry [Duel auto a] no creature card in hand: nothing is imprinted, no copy', () => { const s = duel(); board(s.a, s.b, 'Soul Foundry'); s.a.hand.length = 0; cast(s.a, 'Soul Foundry'); const sf = bf(s.a, 'Soul Foundry'); check('Soul Foundry [Duel auto a] no creature card in hand: nothing is imprinted, no copy is offered', !!sf && !sf.imprinted && menuIdx(s.a, sf, /token that's a copy/i) < 0); }),
});

// ---- Soul of Zendikar: reach; {3}{G}{G}: a 3/3 Beast; {3}{G}{G}, exile it from your graveyard: a 3/3 Beast
const yardPlay = C => me => { cast(me, C); me.graveyard.push(X.inst(me, C)); };
const beasts = g => g.battlefield.filter(q => q.token && /Beast/.test(q.card.name) && G.powerOf(g, q) === 3 && G.toughnessOf(g, q) === 3 && (q.card.colors || []).includes('G')).length;
mx('Soul of Zendikar', {
  play: yardPlay('Soul of Zendikar'),
  expect: (g, os, mode) => { const C = 'Soul of Zendikar', p = bf(g, C), yi = g.graveyard.find(i => i.card.name === C); if (!p || !yi) return false;
    if (!(p.card.a.kw && [...p.card.a.kw].includes('reach')) && !G.hasKw(g, p, 'reach')) return false;
    lands(g, 5, 'Forest'); if (mode === 'auto') { g.activeTurn = true; g.combatDone = true; G.useAbilities(g); if (!(beasts(g) === 1 && exN(g, C) === 1 && !g.graveyard.includes(yi))) return false; }          // the autopilot spends the mana after combat on the graveyard ability
    else { if (!use(g, yi, /Beast/i) || beasts(g) !== 1 || exN(g, C) !== 1 || g.graveyard.includes(yi)) return false; }
    lands(g, 5, 'Forest'); if (!use(g, p, /3\/3 green Beast/i)) return false; return beasts(g) === 2 && g.battlefield.includes(p) && menuIdx(g, p, /graveyard/) < 0; },          // its battlefield line leaves it in play; the graveyard line is not offered on the battlefield
});

// ---- Soul of New Phyrexia: trample; {5}: permanents you control gain indestructible until end of turn; {5}, exile it from your graveyard: the same
mx('Soul of New Phyrexia', {
  play: yardPlay('Soul of New Phyrexia'),
  expect: (g) => { const C = 'Soul of New Phyrexia', p = bf(g, C), yi = g.graveyard.find(i => i.card.name === C); if (!p || !yi || !G.hasKw(g, p, 'trample')) return false;
    lands(g, 6, 'Island'); if (hasKwAll(g, 'indestructible')) return false;
    if (!use(g, p, /indestructible/i) || !hasKwAll(g, 'indestructible')) return false;          // every permanent you control, lands and the Soul itself included
    g.battlefield.forEach(q => { q.eotKw = new Set(); q.kwFx = []; }); if (hasKwAll(g, 'indestructible')) return false;
    lands(g, 6, 'Island'); if (!use(g, yi, /indestructible/i) || !hasKwAll(g, 'indestructible') || exN(g, C) !== 1 || g.graveyard.includes(yi)) return false;
    return g.battlefield.includes(p); },
  extra: () => { for (const zone of ['battlefield', 'graveyard']) T(`Soul of New Phyrexia [Duel auto a] ${zone}: the autopilot pays {5} when a wipe is coming`, () => {
    const s = duel(); lands(s.a, 6, 'Island'); const i = zone === 'battlefield' ? putOn(s.a, 'Soul of New Phyrexia') : X.inst(s.a, 'Soul of New Phyrexia'); if (zone === 'graveyard') s.a.graveyard.push(i);
    putOn(s.a, 'Serra Angel'); putOn(s.a, 'Llanowar Elves'); lands(s.b, 4, 'Plains'); s.b.activeTurn = true; s.a.activeTurn = false; cast(s.b, 'Wrath of God');
    check(`Soul of New Phyrexia [Duel auto a] ${zone}: the autopilot pays {5} (${zone === 'graveyard' ? 'and exiles it from the graveyard ' : ''}) in response to Wrath of God: its creatures survive`, !!bf(s.a, 'Serra Angel') && !!bf(s.a, 'Llanowar Elves') && (zone === 'battlefield' ? !!bf(s.a, 'Soul of New Phyrexia') : exN(s.a, 'Soul of New Phyrexia') === 1)); }); },
});

// ---- Lost to Legend: put target nonland historic permanent into its owner's library fourth from the top
const isHist = q => q.card.a.isArtifact || q.card.a.isLegendary || /\bSaga\b/.test(q.card.type_line || '');
mx('Lost to Legend', {
  board: (g, o) => { putOn(o, 'Sol Ring'); },
  expect: (g, os, mode) => { const C = 'Lost to Legend';
    if (mode === 'practice') return gyN(g, C) === 1;          // no opponent, no historic permanent of mine: nothing to put away
    const left = os.reduce((n, o) => n + o.battlefield.filter(isHist).length, 0);
    const tucked = os.filter(o => o.battlefield.filter(isHist).length === 1 && o.library[3] && ['Wurmcoil Engine', 'Sol Ring'].includes(o.library[3].card.name) && !bf(o, o.library[3].card.name));
    return gyN(g, C) === 1 && left === 2 * os.length - 1 && tucked.length === 1 && os.every(o => !!bf(o, 'Serra Angel')); },          // exactly one historic permanent went, fourth from the top of its owner's library; the Angel (not historic) stayed
  kinds: ['target'], cancel: 'target',
});

// ---- Desecrate Reality: for each opponent exile up to one target permanent with an even mana value; Adamant: three colorless mana spent: return a permanent card with an odd mana value from your graveyard to the battlefield
const seedYard = g => ['Llanowar Elves', 'Rhystic Study', 'Memnite', 'Island'].forEach(n => g.graveyard.push(X.inst(g, n)));
const adamantPlay = (n3) => me => { me.battlefield.length = 0; if (n3) { putOn(me, 'Sol Ring'); putOn(me, 'Mind Stone'); lands(me, 4, 'Plains'); } else lands(me, 7, 'Plains'); cast(me, 'Desecrate Reality'); };          // seven mana exactly: 3 colorless (Sol Ring {C}{C}, Mind Stone {C}) and four Plains, or seven Plains
mx('Desecrate Reality', {
  board: (g, o) => { seedYard(g); putOn(o, 'Memnite'); }, pre: g => seedYard(g),
  play: adamantPlay(true),
  expect: (g, os, mode) => { const back = ['Llanowar Elves', 'Rhystic Study'].filter(n => bf(g, n)), stay = ['Llanowar Elves', 'Rhystic Study'].filter(n => gyN(g, n) === 1);
    const mine = back.length === 1 && stay.length === 1 && gyN(g, 'Memnite') === 1 && gyN(g, 'Island') === 1 && gyN(g, 'Desecrate Reality') === 1;          // exactly one odd-mana-value permanent card came back; even ones (0) stayed
    return mine && os.every(o => o.exile.length === 1 && (o.exile[0].card.a.mv || 0) % 2 === 0 && (mode !== 'auto' || !bf(o, 'Wurmcoil Engine'))); },          // each opponent lost one even-mana-value permanent (the autopilot takes the Wurmcoil Engine)
  kinds: ['target'], cancel: null, noCancel: 'the per-opponent targets are chosen as the spell resolves (like Riptide Gearhulk): a known target-timing issue, nothing is asked while it is cast',
  extra: () => { T('Desecrate Reality [Duel auto a] adamant not met (seven Plains: no colorless mana spent): nothing returns', () => { const s = duel(); board(s.a, s.b, 'Desecrate Reality'); adamantPlay(false)(s.a); check('Desecrate Reality [Duel auto a] adamant not met (seven Plains): the opponent still loses its even permanent, nothing returns from the graveyard', s.b.exile.length === 1 && gyN(s.a, 'Llanowar Elves') === 1 && gyN(s.a, 'Rhystic Study') === 1 && !bf(s.a, 'Llanowar Elves') && !bf(s.a, 'Rhystic Study')); });
    T('Desecrate Reality [Duel auto a] only two colorless mana (Sol Ring): adamant not met', () => { const s = duel(); board(s.a, s.b, 'Desecrate Reality'); s.a.battlefield.length = 0; putOn(s.a, 'Sol Ring'); lands(s.a, 5, 'Plains'); cast(s.a, 'Desecrate Reality'); check('Desecrate Reality [Duel auto a] two colorless mana only (Sol Ring): adamant not met, nothing returns', !bf(s.a, 'Llanowar Elves') && !bf(s.a, 'Rhystic Study') && s.b.exile.length === 1); }); },
});

// ---- Gisela, the Broken Blade: flying, first strike, lifelink; at the beginning of your end step, if you both own and control it and a creature named Bruna, the Fading Light, exile them, then meld them into Brisela, Voice of Nightmares
const brisela = g => g.battlefield.filter(q => q.card.name === 'Brisela, Voice of Nightmares' && G.powerOf(g, q) === 9 && G.toughnessOf(g, q) === 10).length;
mx('Gisela, the Broken Blade', {
  board: g => { putOn(g, 'Bruna, the Fading Light'); }, pre: g => { putOn(g, 'Bruna, the Fading Light'); },
  expect: (g) => { const gi = bf(g, 'Gisela, the Broken Blade'); if (!gi || !bf(g, 'Bruna, the Fading Light')) return false; gi.sick = false; if (!['flying', 'first strike', 'lifelink'].every(k => G.hasKw(g, gi, k))) return false;
    g.activeTurn = true; G.endTurn(g); return brisela(g) === 1 && !bf(g, 'Gisela, the Broken Blade') && !bf(g, 'Bruna, the Fading Light') && exN(g, 'Gisela, the Broken Blade') === 1 && exN(g, 'Bruna, the Fading Light') === 1; },
  extra: () => { T('Gisela, the Broken Blade [Duel auto a] no Bruna: nothing melds', () => { const s = duel(); board(s.a, s.b, 'Gisela, the Broken Blade'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Bruna, the Fading Light'); cast(s.a, 'Gisela, the Broken Blade'); s.a.activeTurn = true; G.endTurn(s.a); check('Gisela, the Broken Blade [Duel auto a] with no Bruna on the battlefield nothing melds (Gisela stays)', !!bf(s.a, 'Gisela, the Broken Blade') && brisela(s.a) === 0); });
    T('Gisela, the Broken Blade [Duel auto a] a Bruna the opponent owns: nothing melds', () => { const s = duel(); board(s.a, s.b, 'Gisela, the Broken Blade'); s.a.battlefield = s.a.battlefield.filter(q => q.card.name !== 'Bruna, the Fading Light'); const br = putOn(s.a, 'Bruna, the Fading Light'); br.owner = s.b; cast(s.a, 'Gisela, the Broken Blade'); s.a.activeTurn = true; G.endTurn(s.a); check('Gisela, the Broken Blade [Duel auto a] you control but do not own Bruna: it does not meld (you must both own and control both halves)', !!bf(s.a, 'Gisela, the Broken Blade') && brisela(s.a) === 0); }); },
});

// ---- Misleading Signpost: flash; when it enters during the declare attackers step you may reselect which player or permanent target attacking creature is attacking (never its controller or their permanents); {T}: add {U}
// me = the defender who holds the Signpost (two planeswalkers on board so a duel has two legal places to send an attacker), the first foe attacks; Practice and goldfish have no attacker: it is just cast
const SIGN = 'Misleading Signpost', signNote = g => (g._pre1cEv || []).some(e => /now attacks/.test(e.text || '')), signPw = g => (g._pre1cEv || []).some(e => /now attacks (?:Jace Beleren|Gideon Jura)/.test(e.text || ''));
const signCombat = (me, foes) => { const A = foes.find(f => f.opp === me) || foes[0]; me.hand.push(X.inst(me, SIGN)); me.activeTurn = false; foes.forEach(f => { f.activeTurn = false; }); A.activeTurn = true; me._pre1cEv = G.combat(A, []) || []; };
mx(SIGN, {
  board: (g) => { g.battlefield = g.battlefield.filter(q => q.card.name !== 'Llanowar Elves'); [putOn(g, 'Jace Beleren'), putOn(g, 'Gideon Jura')].forEach(q => { q._l0 = q.loyalty; }); },
  play: (me, foes) => foes.length ? signCombat(me, foes) : cast(me, SIGN),
  expect: (g, os, mode) => { const p = bf(g, SIGN);
    if (mode === 'practice') return !!p && G.manaUnits(g).some(u => u.src === p && u.colors && u.colors.has('U'));          // a mana rock: taps for {U}
    if (mode === 'auto') return !p && g.hand.some(i => i.card.name === SIGN) && !signNote(g);          // against ONE opponent the attacker can only be sent at me (or my planeswalkers): the autopilot keeps it
    if (mode === 'pod') return !!p && signNote(g) && !g.hand.some(i => i.card.name === SIGN);          // cast at the declare attackers step, the biggest attacker is sent at another player
    return !!p && signPw(g); },          // remote: a seated defender cast it and sent an attacker at one of ITS planeswalkers
  kinds: ['instant', 'target'], answer: (qq, s) => qq.kind === 'instant' ? optIdx(qq, SIGN) : qq.what === 'signpostAtk' ? s : qq.what === 'signpostPw' ? s : undefined,
  noCancel: 'a flash cast in the combat window: the choices (which attacker, where) are made after it enters, as its enters trigger resolves',
  scene: 'cast on its own it is a mana rock that taps for {U} (no attacker: the enters trigger has nothing to reselect)',
  sceneExpect: g => { const p = bf(g, SIGN); return !!p && G.manaUnits(g).some(u => u.src === p); },
  extra: () => {
    T(`${SIGN} [Duel seated] a person casts it at the declare attackers step and sends an attacker at a planeswalker`, () => { const s = duel(); board(s.a, s.b, SIGN);
      const kinds = [], qs = X.seated(s.a, (d, q) => { kinds.push(d.kind + (d.what ? ':' + d.what : '')); if (d.kind === 'instant') return d.options.find(o => o.card && o.card.name === SIGN); if (d.what === 'signpostAtk') return d.options[0]; if (d.what === 'signpostPw') return d.options[0]; }, () => signCombat(s.a, [s.b]));
            check(`${SIGN} [Duel seated] a person casts it in the combat window (instant), picks the attacker (signpostAtk) and a planeswalker (signpostPw), only legal options; the chosen attacker now attacks a planeswalker (${kinds.join(',')})`, legalQs(qs) && kinds.includes('instant') && kinds.includes('target:signpostAtk') && kinds.includes('target:signpostPw') && !!bf(s.a, SIGN) && signPw(s.a), kinds.join()); });
    T(`${SIGN} [Duel seated] declining: the person passes (None on the attacker sheet): nothing is reselected`, () => { const s = duel(); board(s.a, s.b, SIGN);
      const qs = X.seated(s.a, (d) => { if (d.kind === 'instant') return d.options.find(o => o.card && o.card.name === SIGN); if (d.what === 'signpostAtk') return null; }, () => signCombat(s.a, [s.b]));
      check(`${SIGN} [Duel seated] None on the attacker sheet reselects nothing: it stays on the table as a mana rock and every planeswalker is untouched or attacked as before`, !!bf(s.a, SIGN) && !signNote(s.a) && legalQs(qs)); });
    T(`${SIGN} [Pod with a person] a seated defender casts it, names the attacker and the player it now attacks`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], SIGN));
      const kinds = [], qs = X.seated(gs[0], (d, q) => { kinds.push(d.kind + (d.what ? ':' + d.what : '')); if (d.kind === 'instant') return d.options.find(o => o.card && o.card.name === SIGN); if (d.what === 'signpostAtk') return d.options[0]; if (d.what === 'signpostDef') return d.options.find(o => o !== gs[0] && o !== gs[1]) || d.options[d.options.length - 1]; if (d.what === 'signpostPw') return null; }, () => signCombat(gs[0], gs.slice(1)));
      check(`${SIGN} [Pod with a person] a seated defender in a pod casts it, picks the attacker and the player (signpostDef, never the attacker's controller); only legal options (${kinds.join(',')})`, legalQs(qs) && kinds.includes('player:signpostDef') && !!bf(gs[0], SIGN) && signNote(gs[0]), kinds.join()); });
  },
});
(async () => { for (const f of REMOTE) await f(); X.done(); })();
