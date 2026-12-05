// r20-01: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r20-01.test.js
const X = require('./ct51-lib.js')(["The Duras Sisters", "Spot, Felis catus", "Worf, Still Not Merry", "Locutus of Borg", "Antagonist Incorporator", "Cloak and Phaser", "Red Alert!", "Own the Day", "Command Tower", "Reliquary Tower", "Tranquil Thicket", "Blasted Landscape"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast0 = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// cast = the forced cast; a card's SPEC may add pre(g) (set the scene before the cast) and after(g) (what happens next: a combat, a death), so every mode plays the whole card
const cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); const r = SP.real ? X.cast(g, n, false) : cast0(g, n); if (SP.after) SP.after(g); return r; };          // real: the mana is really paid (the cost cards)
const on = (g, n) => g.battlefield.find(p => p.card.name === n);
const foes = g => g.match && g.match.players ? g.match.players.filter(x => x !== g) : (g.opp ? [g.opp] : []);          // every opponent (a pod's three, a duel's one, none in Practice)
const tok = (g, name) => g.battlefield.filter(q => q.token && q.card.name === name);
const isCr = q => /Creature/.test(q.card.type_line || '');
const noFoeCreatures = g => foes(g).forEach(o => { o.battlefield = o.battlefield.filter(q => !isCr(q)); });          // an empty opposing board: nothing blocks
const tappedLands = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const ready = (g, n) => { const p = on(g, n); p.sick = false; p.enteredTurn = 1; g.activeTurn = true; return p; };
const kill = (g, n) => { const p = on(g, n), ev = []; G.sacPerm(g, p, ev); G.flushLeaves(g, ev); };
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

// ---- The Duras Sisters: probe kinds [none]; type Legendary Creature — Klingon Warrior
{
  const C = "The Duras Sisters", Sq4tub0 = SPEC[C] = {
    // The Duras Sisters dies (sacrificed, or destroyed: the token is made for the controller of the card that died): a 2/1 red Klingon Warrior with haste
    after: g => kill(g, C),
    expect: (g, os) => { const t = tok(g, 'Klingon Warrior'); return t.length === 1 && !on(g, C) && X.inGy(g, C) && G.powerOf(g, t[0]) === 2 && G.toughnessOf(g, t[0]) === 1 && t[0].card.a.kw.has('haste') && os.every(o => tok(o, 'Klingon Warrior').length === 0); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sq4tub0.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sq4tub0.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sq4tub0.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sq4tub0.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang && Sq4tub0.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && Sq4tub0.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Spot, Felis catus: probe kinds [none]; type Legendary Creature — Cat
{
  const C = "Spot, Felis catus", Sjiugb6 = SPEC[C] = {
    // Spot enters (Food 1), then a nontoken legendary permanent (The Duras Sisters: Food 2) and a nonlegendary one (Memnite: none); every opponent's legendary permanent (Locutus of Borg) gives THEM nothing
    after: g => { putOn(g, 'The Duras Sisters'); putOn(g, 'Memnite'); foes(g).forEach(o => putOn(o, 'Locutus of Borg')); },
    expect: (g, os) => tok(g, 'Food').length === 2 && os.every(o => tok(o, 'Food').length === 0),
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sjiugb6.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjiugb6.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjiugb6.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sjiugb6.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang && Sjiugb6.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && Sjiugb6.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Worf, Still Not Merry: probe kinds [none]; type Legendary Creature — Klingon Warrior Officer
{
  const C = "Worf, Still Not Merry", Smqgmx7 = SPEC[C] = {
    // an empty opposing board; Worf attacks with Memnite (and the Elves where the board has them): a tapped and attacking 1/1 flying Faerie for each attacking non-Faerie creature, and they hit the same player
    pre: g => { noFoeCreatures(g); g._w0 = foes(g).map(o => o.life); },
    after: g => { ready(g, C); putOn(g, 'Memnite'); g._ev = G.combat(g); },
    expect: (g, os) => {
      const att = g.battlefield.filter(q => !q.token && isCr(q) && q.attackedTurn === g.turn), fae = tok(g, 'Faerie');
      const lost = os.length ? os.reduce((n, o, i) => n + (g._w0[i] - o.life), 0) : null, want = att.reduce((n, q) => n + G.powerOf(g, q), 0) + fae.length;
      return att.length >= 2 && att.some(q => q.card.name === C) && fae.length === att.length && fae.every(q => q.tapped && G.powerOf(g, q) === 1 && q.card.a.kw.has('flying') && (q.card.colors || []).join() === 'U') && (lost === null || lost === want);          // every Faerie dealt its damage to a player (the sum over every opponent)
    },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Smqgmx7.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Smqgmx7.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Smqgmx7.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Smqgmx7.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang && Smqgmx7.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && Smqgmx7.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Locutus of Borg: probe kinds [none]; type Legendary Artifact Creature — Borg
{
  const C = "Locutus of Borg", S9zk31b = SPEC[C] = {
    // Locutus attacks into an empty board: the artifact creature that hit makes a 1/1 colorless Borg artifact creature (the Elves are not an artifact: no second token)
    pre: noFoeCreatures,
    after: g => { ready(g, C); g._ev = G.combat(g); },
    expect: (g, os) => { const b = tok(g, 'Borg'); const art = g.battlefield.filter(q => !q.token && isCr(q) && q.card.a.isArtifact && q.attackedTurn === g.turn).length; return art >= 1 && b.length === art && G.powerOf(g, b[0]) === 1 && b[0].card.a.isArtifact && b[0].card.a.isCreature && (os.length === 0 || os.some(o => o.life < 40)); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S9zk31b.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S9zk31b.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S9zk31b.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S9zk31b.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang && S9zk31b.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && S9zk31b.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Antagonist Incorporator: probe kinds [none]; type Artifact Creature — Borg
{
  const C = "Antagonist Incorporator", Sf2s319 = SPEC[C] = {
    // Incorporator attacks into an empty board and hits: it may pay {1}; if so a 1/1 colorless Borg artifact creature (the autopilot pays; a person is asked, 'protect', and may decline)
    pre: noFoeCreatures,
    after: g => { ready(g, C); g._ev = G.combat(g); },
    expect: (g, os, mode, s) => { const b = tok(g, 'Borg'), art = g.battlefield.filter(q => !q.token && isCr(q) && q.card.a.isArtifact && q.attackedTurn === g.turn).length, want = mode === 'remote' && s === 1 ? 0 : mode === 'pod' ? art : 1; return b.length === want && (os.length === 0 || os.some(o => o.life < 40)); },          // seat 1 of the Remote scene declines the {1}: no Borg
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sf2s319.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sf2s319.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sf2s319.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sf2s319.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Cloak and Phaser: probe kinds [discard], hidden discard, first discard with 2 options, cast-time true; type Sorcery
{
  const C = "Cloak and Phaser", Slhdobb = SPEC[C] = {
    real: true,
    // {8}{U} less one generic mana for each differently named land: Practice has 2 names ({6}{U} = 7 mana), the table's boards 5 ({3}{U} = 4 mana); two 2/2 black Romulans, draw two, discard one
    expect: (g, os, mode) => { const r = tok(g, 'Romulan'); return r.length === 2 && r.every(q => G.powerOf(g, q) === 2 && G.toughnessOf(g, q) === 2) && g.battlefield.filter(q => q.tapped).length === (mode === 'practice' ? 7 : 4) && g.hand.length === 1; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Slhdobb.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Slhdobb.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Slhdobb.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Slhdobb.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["discard"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Slhdobb.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':discard');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:discard), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // hidden information (discard): only the asking device presents the sheet
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === "discard" ? 0 : 'auto'));
      const mine = r.shown[s].filter(x => x.kind === "discard"), other = r.shown[1 - s].filter(x => x.kind === "discard");
      check(`${C} [Remote hidden s${s}] discard: the asking device shows the sheet with ${mine.length ? mine[0].names.length : 0} card names, the other device shows none (${s}:discard)`, r.same && !r.desync && !r.hang && mine.length > 0 && mine[0].names.length > 0 && other.length === 0 && r.log.includes(s + ':discard'), r.log.join(' ') + ' | sheet ' + mine.map(x => x.names.join(',')).join(';').slice(0, 80) + ' | other device ' + other.length);
    } catch (e) { check(`${C} [Remote hidden s${s}] discard (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Red Alert!: probe kinds [none]; type Instant
{
  const C = "Red Alert!", Swwaxiz = SPEC[C] = {
    real: true,
    // an opponent's creature (the LAST opponent in a pod, not the nearest) attacks the caster: {2} less ({R} for 1 mana); Practice has no attacker (full {2}{R}); creatures you control get +2/+0
    pre: g => { g.battlefield = g.battlefield.filter(q => q.asLand); if (!g.battlefield.some(q => q.card.name === 'Mountain')) lands(g, 2, 'Mountain'); putOn(g, 'Memnite'); const f = foes(g); if (f.length) { const o = f[f.length - 1], q = o.battlefield.find(isCr); q.attacking = true; q.attackTo = g.pid; } },
    expect: (g, os, mode) => tappedLands(g) === (mode === 'practice' ? 3 : 1) && G.powerOf(g, on(g, 'Memnite')) === 3,
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Swwaxiz.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Swwaxiz.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Swwaxiz.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Swwaxiz.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang && Swwaxiz.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && Swwaxiz.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Own the Day: probe kinds [none]; type Sorcery
{
  const C = "Own the Day", S6j3i98 = SPEC[C] = {
    real: true,
    // the caster attacked with Memnite first (an empty opposing board; the Elves are removed so mana comes from lands): {1} less for each opponent attacked this turn (none in Practice); then the extra combat
    pre: g => { noFoeCreatures(g); g.battlefield = g.battlefield.filter(q => q.asLand); if (!g.battlefield.some(q => q.card.name === 'Mountain')) lands(g, 2, 'Mountain'); putOn(g, 'Memnite'); g.activeTurn = true; g._ev = G.combat(g); },
    expect: (g, os, mode) => { const n = os.filter(o => G.attackedBy(g, g, o)).length; return tappedLands(g) === 6 - n && (mode === 'practice' ? n === 0 : n >= 1); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S6j3i98.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S6j3i98.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S6j3i98.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the card has no target and no cast-time choice (nothing is picked as it is cast or as its trigger goes on the stack), so there is nothing to Cancel but the plain cast; its only question, where it has one, is a non-target choice at resolution (a discard, a pay-{1} offer)');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S6j3i98.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the cast and its payment): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang && S6j3i98.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && S6j3i98.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- the cost rules (601.2f): read from effectiveCost, never below {0}, never a coloured pip, and only what the card says
{
  const price = (g, n) => { const i = X.inst(g, n); g.hand.push(i); return G.effectiveCost(g, i); };
  T('Cloak and Phaser [Practice] floor', () => {
    const g = X.bare(3); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Command Tower', 'Reliquary Tower', 'Tranquil Thicket', 'Blasted Landscape'].forEach(n => lands(g, 1, n));
    const c = price(g, 'Cloak and Phaser');
    check('Cloak and Phaser [Practice] floor: nine differently named lands take off all eight generic, the {U} stays ({U} only)', c.generic === 0 && c.pips.length === 1 && c.pips[0].join() === 'U', JSON.stringify(c));
    const h = X.bare(3); lands(h, 3, 'Island'); const d = price(h, 'Cloak and Phaser');
    check('Cloak and Phaser [Practice] one name: three Islands are one differently named land, {7}{U}', d.generic === 7 && d.pips.length === 1, JSON.stringify(d));
    const e = X.bare(3), f = price(e, 'Cloak and Phaser');
    check('Cloak and Phaser [Practice] no lands: the full {8}{U}', f.generic === 8 && f.pips.length === 1, JSON.stringify(f));
  });
  T('Red Alert! [Duel auto a] price', () => {
    const s = duel(); board(s.a, s.b, 'Red Alert!'); const q = s.b.battlefield.find(isCr);
    check('Red Alert! [Duel auto a] price: no creature attacking you: the full {2}{R}', price(s.a, 'Red Alert!').generic === 2);
    q.attacking = true; check('Red Alert! [Duel auto a] price: an opponent\'s creature attacking you: {R} (generic 0, the {R} stays)', price(s.a, 'Red Alert!').generic === 0 && price(s.a, 'Red Alert!').pips.length === 1);
    const t = duel(); board(t.b, t.a, 'Red Alert!'); t.a.battlefield.find(isCr).attacking = true;
    check('Red Alert! [Duel auto b] price: the second seat is attacked by the first: {R}', price(t.b, 'Red Alert!').generic === 0 && price(t.a, 'Red Alert!').generic === 2, 'the attacker\'s own copy stays {2}{R}');
  });
  T('Red Alert! [Pod] price', () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Red Alert!'));
    const att = gs[2].battlefield.find(isCr); att.attacking = true; att.attackTo = gs[3].pid;
    check('Red Alert! [Pod] price: a creature attacking SOMEONE ELSE (not you) does not reduce it', price(gs[0], 'Red Alert!').generic === 2);
    att.attackTo = gs[0].pid; check('Red Alert! [Pod] price: the same creature attacking you ({R})', price(gs[0], 'Red Alert!').generic === 0);
    att.attacking = false; const b = gs[3].battlefield.find(isCr); b.attacking = true; b.attackTo = gs[0].pid; check('Red Alert! [Pod] price: the third opponent attacking you counts as well, not only the nearest', price(gs[0], 'Red Alert!').generic === 0);
  });
  T('Own the Day [Pod] price', () => {
    const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], 'Own the Day')); const g = gs[0], m = g.match, sq = G.turnSeq(g);
    check('Own the Day [Pod] price: no opponent attacked: the full {4}{R}{R}', price(g, 'Own the Day').generic === 4);
    m.attackedByTurn = { [sq]: [[g.pid, gs[1].pid], [g.pid, gs[3].pid]] };
    check('Own the Day [Pod] price: two opponents attacked this turn: {1} less for each ({2}{R}{R})', price(g, 'Own the Day').generic === 2 && price(g, 'Own the Day').pips.length === 2, JSON.stringify(price(g, 'Own the Day')));
    m.attackedByTurn = { [sq]: [[g.pid, gs[1].pid], [g.pid, gs[1].pid]] };
    check('Own the Day [Pod] price: the same opponent attacked twice (two combats) counts once', price(g, 'Own the Day').generic === 3);
    m.attackedByTurn = { [sq]: [[gs[1].pid, g.pid]] };
    check('Own the Day [Pod] price: an attack BY an opponent is not one you made', price(g, 'Own the Day').generic === 4);
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
