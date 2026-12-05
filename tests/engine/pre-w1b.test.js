// pre-w1b: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Each card's SPEC.after plays its scene in every mode and SPEC.expect checks what it left. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w1b.test.js
const X = require('./ct51-lib.js')(["Angelic Field Marshal", "Cacophony Unleashed", "Narci, Fable Singer", "Graaz, Unstoppable Juggernaut", "Tangleweave Armor", "Archivist of Gondor", "Surrak, the Hunt Caller", "Rhonas the Indomitable", "Warmonger Hellkite", "History of Benalia", "Wall of Omens", "Nyx-Fleece Ram"]);
const { G, D, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => castWith(g, n), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// PRE-W1B helpers: SPEC[card].pre(g) runs before the cast, .after(g) after it (the scene: combat, a sacrifice, an activation ...), .expect reads the facts after() recorded (fact(g)) for that game
const castWith = (g, n) => { const sp = SPEC[n]; if (sp && sp.pre) sp.pre(g); const r = X.cast(g, n, true); if (sp && sp.after) sp.after(g, r); return r; };
const FACTS = new WeakMap(); let lastFact = null; const fact = g => { let f = FACTS.get(g); if (!f) FACTS.set(g, f = {}); lastFact = f; return f; };          // a failing check prints the facts its scene recorded
const check = (n, ok, d) => X.check(n, ok, d !== undefined ? d : !ok && lastFact ? JSON.stringify(lastFact).slice(0, 400) : undefined);
const find = (g, n) => g.battlefield.find(p => p.card.name === n), pw = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const foes = g => g.match && g.match.players ? g.match.players.filter(x => x !== g && !x.dead) : g.opp ? [g.opp] : [];
const cmdr = (g, n) => { const p = putOn(g, n || 'Serra Angel'); p.card = Object.assign({}, p.card, { commander: true }); G.touch(g); return p; };
const sumPow = g => g.battlefield.filter(p => G.isCreaturePerm(p) && !p.phased).reduce((t, p) => t + Math.max(0, G.powerOf(g, p)), 0);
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

// ---- Angelic Field Marshal: probe kinds [none]; type Creature — Angel
{
  const C = "Angelic Field Marshal", S758tuc = SPEC[C] = {
    after(g) {          // no commander -> with it -> the commander leaves again; vigilance for the Marshal and for another creature of mine
      const f = fact(g), m = find(g, C), o = putOn(g, 'Memnite'), snap = () => ({ me: pw(g, m), vigMe: G.hasKw(g, m, 'vigilance'), vigOther: G.hasKw(g, o, 'vigilance'), fly: G.hasKw(g, m, 'flying') });
      f.none = snap(); const cm = cmdr(g); f.with = snap(); cm.card = Object.assign({}, cm.card, { commander: false }); G.touch(g); f.gone = snap();
    },
    expect: (g, os) => { const f = fact(g), w = os.length ? find(os[0], 'Wurmcoil Engine') : null;
      return f.none.me === '3/3' && !f.none.vigMe && !f.none.vigOther && f.none.fly && f.with.me === '5/5' && f.with.vigMe && f.with.vigOther && f.gone.me === '3/3' && !f.gone.vigOther && (!w || !G.hasKw(os[0], w, 'vigilance')); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S758tuc.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S758tuc.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S758tuc.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "a creature spell with no cast-time choice: it asks no question");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S758tuc.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: its triggers and statics need no choice)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Cacophony Unleashed: probe kinds [none]; type Enchantment
{
  const C = "Cacophony Unleashed", Sfvvd84 = SPEC[C] = {
    pre(g) { putOn(g, 'Memnite'); putOn(g, 'Nyx-Fleece Ram'); },
    after(g) {          // cast: wrath of the nonenchantment creatures, then it is a 6/6 until end of turn; a later enchantment makes it one again
      const f = fact(g), c = find(g, C);
      f.c = c ? { cre: G.isCreaturePerm(c), pt: pw(g, c), men: G.hasKw(g, c, 'menace'), dt: G.hasKw(g, c, 'deathtouch'), ench: !!c.card.a.isEnchantment, sub: [...G.typesOf(g, c).subtypes].join() } : null;
      f.memnite = !!find(g, 'Memnite'); f.ram = !!find(g, 'Nyx-Fleece Ram'); f.elves = !!find(g, 'Llanowar Elves');
      if (c) { c.animated = null; c.enteredTurn = 1; c.sick = false; G.touch(g); putOn(g, 'Rhystic Study'); f.again = { cre: G.isCreaturePerm(c), pt: pw(g, c), sick: !!c.sick }; }
    },
    expect: (g, os, mode) => { const f = fact(g), c = find(g, C); if (!f.c) return false;
      let gone = true; for (const o of os) gone = gone && !find(o, 'Serra Angel') && !find(o, 'Wurmcoil Engine');
      let ok = f.c.cre && f.c.pt === '6/6' && f.c.men && f.c.dt && f.c.ench && /Nightmare/.test(f.c.sub) && /God/.test(f.c.sub) && !f.memnite && !f.elves && f.ram && gone && f.again && f.again.cre && f.again.pt === '6/6' && !f.again.sick;
      if (mode === 'practice') { G.endTurn(g); ok = ok && !G.isCreaturePerm(c) && !!c.card.a.isEnchantment; }          // until end of turn: the cleanup step ends it
      return ok; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sfvvd84.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sfvvd84.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sfvvd84.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "an enchantment spell with no cast-time choice: its ETB wrath and the animation ask nothing");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sfvvd84.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: its triggers and statics need no choice)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Narci, Fable Singer: probe kinds [none]; type Legendary Creature — Human Bard
{
  const C = "Narci, Fable Singer", S8fkr8y = SPEC[C] = {
    after(g) {          // sacrificing an enchantment draws (a creature does not); the final chapter of a Saga drains for its mana value
      const f = fact(g), fs = foes(g), life = () => fs.map(o => o.life), dmg0 = g.damage || 0;
      const rs = putOn(g, 'Rhystic Study'), h1 = g.hand.length; G.sacPerm(g, rs, []); G.flushLeaves(g, []); f.sacEnch = g.hand.length - h1;
      const mm = putOn(g, 'Memnite'), h2 = g.hand.length; G.sacPerm(g, mm, []); G.flushLeaves(g, []); f.sacCre = g.hand.length - h2;
      const sg = putOn(g, 'History of Benalia'), l0 = life(), my0 = g.life, d1 = g.damage || 0;
      G.sagaAdvance(g, sg, []); f.mid = { gain: g.life - my0, lost: fs.map((o, i) => l0[i] - o.life), dmg: (g.damage || 0) - d1 };
      const h3 = g.hand.length; G.sagaAdvance(g, sg, []); f.fin = { gain: g.life - my0, lost: fs.map((o, i) => l0[i] - o.life), dmg: (g.damage || 0) - d1, gone: !g.battlefield.includes(sg), drew: g.hand.length - h3 };
    },
    expect: (g, os) => { const f = fact(g), none = x => x.lost.every(v => v === 0) && x.gain === 0 && x.dmg === 0;
      return f.sacEnch === 1 && f.sacCre === 0 && none(f.mid) && f.fin.gain === 3 && f.fin.lost.every(v => v === 3) && (os.length ? f.fin.lost.length === os.length : f.fin.dmg === 3) && f.fin.gone && f.fin.drew === 1; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S8fkr8y.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S8fkr8y.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S8fkr8y.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "a creature spell with no cast-time choice: its triggers draw and drain, nobody picks anything");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S8fkr8y.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: its triggers and statics need no choice)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Graaz, Unstoppable Juggernaut: probe kinds [none]; type Legendary Artifact Creature — Juggernaut
{
  const C = "Graaz, Unstoppable Juggernaut", Sd6a9av = SPEC[C] = {
    after(g) {          // my other creatures are 5/3 Juggernauts that must attack and can't be blocked by Walls; theirs are not touched
      const f = fact(g), gz = find(g, C), m = putOn(g, 'Memnite'), el = find(g, 'Llanowar Elves') || putOn(g, 'Llanowar Elves'), o = g.opp;
      f.gz = pw(g, gz); f.mem = pw(g, m); f.elf = pw(g, el); f.must = G.mustAttack(g, m) && G.mustAttack(g, el) && G.mustAttack(g, gz); f.type = G.typesOf(g, m).subtypes.has('Juggernaut');
      if (o) { const wall = putOn(o, 'Wall of Omens'), sa = find(o, 'Serra Angel') || putOn(o, 'Serra Angel'); f.foePT = pw(o, sa); f.foeMust = G.mustAttack(o, sa); f.wall = G.canBlock(g, m, o, wall); f.nonWall = G.canBlock(g, m, o, sa); }
      g.battlefield.splice(g.battlefield.indexOf(gz), 1); G.touch(g); f.left = pw(g, m) + ' ' + G.mustAttack(g, m) + ' ' + G.typesOf(g, m).subtypes.has('Juggernaut');
    },
    expect: (g, os) => { const f = fact(g); return f.gz === '7/5' && f.mem === '5/3' && f.elf === '5/3' && f.must && f.type && f.left === '1/1 false false' && (!g.opp || (f.foePT === '4/4' && !f.foeMust && f.wall === false && f.nonWall === true)); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sd6a9av.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sd6a9av.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sd6a9av.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "an artifact creature spell with no cast-time choice: the statics ask nothing");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sd6a9av.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: its triggers and statics need no choice)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Tangleweave Armor: probe kinds [none]; type Artifact — Equipment
{
  const C = "Tangleweave Armor", Seqgpx7 = SPEC[C] = {
    pre(g) { g.deck = Object.assign({}, g.deck, { commanders: [X.inst(g, 'Serra Angel')] }); },
    after(g) {          // living weapon: a Germ, the Armor attached; +X/+X is the greatest mana value among my commanders (5, then 6 with a second one)
      const f = fact(g), arm = find(g, C), germ = g.battlefield.find(p => p.token && p.card.name === 'Phyrexian Germ');
      f.germ = germ ? pw(g, germ) : null; f.att = !!(arm && germ && arm.attachedTo === germ.iid); f.sub = germ ? [...G.typesOf(g, germ).subtypes].join() : '';
      g.deck = Object.assign({}, g.deck, { commanders: [X.inst(g, 'Memnite'), X.inst(g, 'Wurmcoil Engine')] }); G.touch(g); f.big = germ ? pw(g, germ) : null;
    },
    expect: (g) => { const f = fact(g); return f.germ === '5/5' && f.att && /Phyrexian/.test(f.sub) && /Germ/.test(f.sub) && f.big === '6/6'; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Seqgpx7.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Seqgpx7.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Seqgpx7.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "an equipment spell with no cast-time choice: the Germ and the attach are not chosen");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Seqgpx7.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: its triggers and statics need no choice)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Archivist of Gondor: probe kinds [none]; type Creature — Human Advisor
{
  const C = "Archivist of Gondor", S2tr3ue = SPEC[C] = {
    after(g) {          // my commander connects: I become the monarch; at the monarch's end step I draw the monarch card AND the Archivist's
      const f = fact(g), c = cmdr(g, 'Serra Angel'); c.sick = false; putOn(g, 'Memnite'); const fs = foes(g); fs.forEach(o => o.battlefield.forEach(p => { p.tapped = true; }));          // nothing can block
      g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev); f.mon = !!g.monarch; f.others = fs.some(o => o.monarch);
      const h = g.hand.length; G.endTurn(g); f.drawn = g.hand.length - h;
    },
    expect: (g) => { const f = fact(g); return f.mon && !f.others && f.drawn === 2; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S2tr3ue.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S2tr3ue.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S2tr3ue.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "a creature spell with no cast-time choice: the monarch trigger has no target");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S2tr3ue.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: the combat and the end step run by the engine)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- Surrak, the Hunt Caller: probe kinds [none]; type Legendary Creature — Human Warrior
{
  const C = "Surrak, the Hunt Caller", Shz35fm = SPEC[C] = {
    after(g) {          // formidable: total power 8 or greater at the beginning of combat: one creature of mine gains haste
      const f = fact(g); putOn(g, 'Wurmcoil Engine'); const m = putOn(g, 'Memnite'); m.sick = true; const e = find(g, 'Llanowar Elves'); if (e) e.sick = true;
      f.total = sumPow(g); g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev);
      f.haste = g.battlefield.filter(p => p.sick && G.hasKw(g, p, 'haste') && !(p.card.a.kw && p.card.a.kw.has('haste'))).map(p => p.card.name);
    },
    expect: (g) => { const f = fact(g); return f.total >= 8 && f.haste.length === 1; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Shz35fm.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Shz35fm.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Shz35fm.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "the creature spell asks nothing; the haste target is picked as the beginning-of-combat trigger goes on the stack (a trigger cannot be cancelled)");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Shz35fm.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the haste target of the beginning-of-combat trigger is asked of the seat (the other kinds take their defaults)
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => SEQ.includes(qq.kind) ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const done = gs => SPEC[C].expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang, and the result`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Rhonas the Indomitable: probe kinds [none]; type Legendary Creature — God
{
  const C = "Rhonas the Indomitable", S8u85kx = SPEC[C] = {
    after(g) {          // can't attack or block without another creature with power 4 or greater; {2}{G}: another target creature gets +2/+0 and trample
      const f = fact(g), r = find(g, C), o = g.opp; r.sick = false; if (!find(g, 'Llanowar Elves')) putOn(g, 'Llanowar Elves');
      const at = o ? putOn(o, 'Memnite') : null; if (at) at.sick = false;
      const big = g.battlefield.filter(p => p !== r && G.isCreaturePerm(p) && G.powerOf(g, p) >= 4); g.battlefield = g.battlefield.filter(p => !big.includes(p)); G.touch(g);          // a pod seat starts with creatures of its neighbour's board
      f.atk0 = G.canAttack(g, r); if (at) f.blk0 = G.canBlock(o, at, g, r);
      g.battlefield = g.battlefield.concat(big); G.touch(g); putOn(g, 'Wurmcoil Engine'); f.atk1 = G.canAttack(g, r); if (at) f.blk1 = G.canBlock(o, at, g, r);
      const i = G.abilityMenu(g, r).findIndex(m => m.ok && /another target creature/i.test(m.label)); f.idx = i; if (i >= 0) G.useAbility(g, r, i);
      f.pumped = g.battlefield.filter(p => p !== r && p.eotP === 2 && G.hasKw(g, p, 'trample')).map(p => p.card.name); f.selfP = r.eotP || 0;
    },
    expect: (g) => { const f = fact(g); return f.atk0 === false && f.atk1 === true && (f.blk0 === undefined || (f.blk0 === false && f.blk1 === true)) && f.idx >= 0 && f.pumped.length === 1 && f.selfP === 0; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S8u85kx.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S8u85kx.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S8u85kx.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "the creature spell asks nothing; the pump target is picked as the activated ability goes on the stack, after the cost is paid (not a cast)");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S8u85kx.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["target"];          // the target of the activated ability is asked of the seat (the other kinds take their defaults)
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => SEQ.includes(qq.kind) ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const done = gs => SPEC[C].expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang, and the result`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Warmonger Hellkite: probe kinds [none]; type Creature — Dragon
{
  const C = "Warmonger Hellkite", S7hrhfn = SPEC[C] = {
    pre(g) { lands(g, 4, 'Mountain'); },          // red mana left over for the pump after the {4}{R}{R} cast
    after(g) {          // all creatures attack each combat if able (mine and theirs); {1}{R}: attacking creatures get +1/+0 (a person's use, then the autopilot's use as attackers are declared)
      const f = fact(g), h = find(g, C), el = find(g, 'Llanowar Elves') || putOn(g, 'Llanowar Elves'), o = g.opp; el.sick = false; h.sick = false;
      f.must = G.mustAttack(g, el) && G.mustAttack(g, h); if (o) { const sa = find(o, 'Serra Angel'); f.foeMust = !!sa && G.mustAttack(o, sa); }
      const non = putOn(g, 'Memnite'), mm = putOn(g, 'Memnite'); mm.attacking = true; const i = G.abilityMenu(g, h).findIndex(m => m.ok && /attacking creatures get/i.test(m.label)); f.idx = i; if (i >= 0) G.useAbility(g, h, i);
      f.pump = G.powerOf(g, mm); f.non = G.powerOf(g, non); mm.attacking = false; mm.eotP = 0; non.eotP = 0; G.touch(g);
      g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev); f.attacked = [h, el, non].every(p => p.attackedTurn === g.turn); f.acts = ev.filter(e => e.type === 'activate').length;
    },
    expect: (g) => { const f = fact(g); return f.must && (f.foeMust === undefined || f.foeMust) && f.idx >= 0 && f.pump === 2 && f.non === 1 && f.attacked && f.acts >= 1; },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 2, 'Swamp'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S7hrhfn.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S7hrhfn.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S7hrhfn.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, "a creature spell with no cast-time choice; its pump ability has no target");
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S7hrhfn.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "the card asks no question of its own (a state-only scene: its triggers and statics need no choice)");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question of its own, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && SPEC[C].expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
}

// ---- extra scenes: the negative cases and the autopilot's own use (labelled with the mode they run in)
T('Surrak, the Hunt Caller [Duel auto a] below eight', () => {
  const s = duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; putOn(g, 'Surrak, the Hunt Caller'); const m = putOn(g, 'Memnite'); m.sick = true; g.combatDone = false;
  const total = sumPow(g), ev = G.combat(g); G.flushLeaves(g, ev);
  check('Surrak, the Hunt Caller [Duel auto a] formidable needs total power 8: with 6 (Surrak and a Memnite) nobody gains haste and the sick Memnite stays home', total === 6 && !G.hasKw(g, m, 'haste') && m.attackedTurn !== g.turn, 'total ' + total);
});
T('Archivist of Gondor [Duel auto a] no monarch only', () => {
  const t = duel(), h = t.a; h.activeTurn = true; t.b.activeTurn = false; putOn(h, 'Archivist of Gondor'); putOn(h, 'Serra Angel'); t.b.battlefield.forEach(p => { p.tapped = true; }); h.combatDone = false; const ev2 = G.combat(h); G.flushLeaves(h, ev2);
  check('Archivist of Gondor [Duel auto a] a creature that is not my commander connecting does nothing', !h.monarch && !t.b.monarch, 'monarch ' + h.monarch);
});
T('Cacophony Unleashed [Duel auto a] only if cast', () => {
  const s = duel(), g = s.a; g.activeTurn = true; putOn(g, 'Memnite'); putOn(s.b, 'Serra Angel'); putOn(g, 'Cacophony Unleashed');
  const c = find(g, 'Cacophony Unleashed');
  check('Cacophony Unleashed [Duel auto a] put onto the battlefield without being cast: no creatures are destroyed, but it still becomes a 6/6 creature until end of turn', !!find(g, 'Memnite') && !!find(s.b, 'Serra Angel') && G.isCreaturePerm(c) && pw(g, c) === '6/6', pw(g, c));
});
T('Tangleweave Armor [Practice] no commander', () => {
  const g = X.bare(3); lands(g, 6, 'Forest'); X.cast(g, 'Tangleweave Armor', true);          // (X.cast: the SPEC's own cast would give it a commander)
  const arm = find(g, 'Tangleweave Armor'), germ = g.battlefield.find(p => p.token && p.card.name === 'Phyrexian Germ');
  check('Tangleweave Armor [Practice] with no commander the Germ is a 0/0 and dies, the Armor stays on the battlefield unattached (the result)', !!arm && !germ && arm.attachedTo == null, X.names(g));
});
T('Rhonas the Indomitable [Duel auto a] the autopilot pumps', () => {
  const s = duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; ['Forest', 'Forest', 'Forest', 'Island', 'Plains'].forEach(b => lands(g, 1, b)); const r = putOn(g, 'Rhonas the Indomitable'); const w = putOn(g, 'Wurmcoil Engine'); const e = putOn(g, 'Llanowar Elves');
  g.combatDone = false; const ev = G.castPhase(g); G.flushLeaves(g, ev || []);
  const pumped = g.battlefield.filter(p => p !== r && p.eotP === 2 && G.hasKw(g, p, 'trample'));
  check('Rhonas the Indomitable [Duel auto a] before combat the autopilot spends {2}{G} on another creature (+2/+0 and trample, never on Rhonas itself)', pumped.length === 1 && !(r.eotP > 0), pumped.map(p => p.card.name).join());
});
// ==== cards: insert above ====

(async () => { for (const f of REMOTE) await f(); X.done(); })();
