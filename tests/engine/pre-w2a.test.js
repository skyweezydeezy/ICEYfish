// pre-w2a: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w2a.test.js
const X = require('./ct51-lib.js')(["Bad Moon", "Blinkmoth Urn", "Hellkite Igniter", "Infernal Idol", "Marchesa's Decree", "Necrotic Hex", "Retrofitter Foundry", "Vedalken Humiliator", "Vampire Nighthawk", "Sol Ring", "Mind Stone", "Memnite"]);
const { G, D, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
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


// ---- shared helpers (PRE-W2A): SPEC[card].pre(g) runs before the cast, .after(g) after it (the scene), .expect(g, others, mode) reads the facts fact(g) recorded for that game
const castWith = (g, n) => { const sp = SPEC[n]; if (sp && sp.pre) sp.pre(g); const r = X.cast(g, n, true); if (sp && sp.after) sp.after(g, r); return r; };
const FACTS = new WeakMap(); let lastFact = null; const fact = g => { let f = FACTS.get(g); if (!f) FACTS.set(g, f = {}); lastFact = f; return f; };
const check = (n, ok, d) => X.check(n, ok, d !== undefined ? d : !ok && lastFact ? JSON.stringify(lastFact).slice(0, 500) : undefined);
const find = (g, n) => g.battlefield.find(p => p.card.name === n), pw = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const foes = g => g.match && g.match.players ? g.match.players.filter(x => x !== g && !x.dead) : g.opp ? [g.opp] : [];
const menuUse = (g, p, re) => { const i = G.abilityMenu(g, p).findIndex(m => m.ok && re.test(m.label)); if (i < 0) return false; G.useAbility(g, p, i); return true; };
const arts = x => x.battlefield.filter(q => !q.phased && q.card.a.isArtifact).length;
const crits = x => x.battlefield.filter(q => G.isCreaturePerm(q));
const NOQ = 'a state-only card: it asks no question of any seat';

// the six-mode checks every card gets; o.remote = { kinds: [...] } when seats are asked, else a stated n/a (o.noRemote)
function modes(C, o) {
  const S = SPEC[C], lan = g => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lan(g); lands(g, 6, 'Island'); castWith(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Sol Ring', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); castWith(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); castWith(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); castWith(p1.a, C); const qs = X.seated(p2.a, undefined, () => castWith(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, o.noCancel);
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); castWith(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); castWith(a[0], C); const qs = X.seated(b[0], undefined, () => castWith(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  if (o.remote) {
    for (const s of [0, 1]) REMOTE.push(async () => {
      try {
        const r = await remote(() => mkRemote(C, s), gs => castWith(gs[s], C), qq => { if (['priority', 'pay', 'resolve'].includes(qq.kind)) return 'auto'; return Math.min(qq.seat, Math.max(0, (qq.options || []).length - 1)); });
        const ok = r.same && !r.desync && !r.hang && S.expect(r.devs[0].gs[s], [r.devs[0].gs[1 - s]], 'remote') && S.expect(r.devs[1].gs[s], [r.devs[1].gs[1 - s]], 'remote') && o.remote.kinds.every(k => (o.remote.casterOnly ? [s] : [0, 1]).every(q => r.log.includes(q + ':' + k)));
        check(`${C} [Remote s${s} ${o.remote.kinds.join('+')}]: cast on seat ${s}: ${o.remote.casterOnly ? 'seat ' + s + ' is' : 'both seats are'} asked (${o.remote.kinds.map(k => (o.remote.casterOnly ? s : '0:' + k + ', 1') + ':' + k).join(', ')}), seat 0 picks option 0 and seat 1 option 1; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
    });
  } else {
    na(`${C} [Remote]`, o.noRemote);
    REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => castWith(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same scene to the same result, no desync or hang`, r.same && !r.desync && !r.hang && S.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
  }
}

// ---- Bad Moon: Black creatures get +1/+1 (every seat's black creatures; it leaves and they shrink)
{
  const C = "Bad Moon";
  SPEC[C] = {
    after(g) {
      const f = fact(g), fs = foes(g), moon = find(g, C), me = putOn(g, 'Vampire Nighthawk'), elf = find(g, 'Llanowar Elves');
      const theirs = fs.map(x => ({ x, b: putOn(x, 'Vampire Nighthawk'), a: find(x, 'Serra Angel') }));
      const snap = () => ({ me: pw(g, me), elf: elf ? pw(g, elf) : '1/1', foeB: theirs.map(t => pw(t.x, t.b)), foeA: theirs.map(t => pw(t.x, t.a)) });
      f.on = snap(); G.removePerm(g, moon); G.touch(g); fs.forEach(x => G.touch(x)); f.off = snap();
    },
    expect(g) { const f = fact(g); return f.on.me === '3/4' && f.on.elf === '1/1' && f.on.foeB.every(v => v === '3/4') && f.on.foeA.every(v => v === '4/4') && f.off.me === '2/3' && f.off.foeB.every(v => v === '2/3') && f.off.foeA.every(v => v === '4/4'); },
  };
  modes(C, { noCancel: 'an enchantment spell with no cast-time choice: it asks no question', noRemote: NOQ });
}

// ---- Blinkmoth Urn: at the beginning of each player's first main phase, if it is untapped, that player adds {C} for each artifact they control
{
  const C = "Blinkmoth Urn", pool = g => (g.floating || []).length;
  SPEC[C] = {
    after(g) {
      const f = fact(g), fs = foes(g), urn = find(g, C); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone');          // mine: Urn + Sol Ring + Mind Stone = 3 artifacts
      fs.forEach((x, i) => { for (let k = 0; k <= i; k++) putOn(x, 'Memnite'); });          // opponent i controls i+1 artifacts (Memnite) and no Urn
      f.myArts = arts(g); g.floating = []; G.beginTurn(g); f.mine = pool(g);          // my first main phase: {C} for each artifact I control
      urn.tapped = true; urn.stun = 1; G.touch(g); g.floating = []; G.beginTurn(g); f.tapped = pool(g); f.stillTapped = urn.tapped; urn.tapped = false; urn.stun = 0; G.touch(g);          // tapped: no mana
      f.theirArts = fs.map(x => arts(x)); f.theirs = fs.map(x => { x.floating = []; const w = x.activeTurn; x.activeTurn = true; G.beginTurn(x); x.activeTurn = w; return pool(x); });          // their first main phase: MY Urn gives THEM {C} for each artifact THEY control
    },
    expect(g) { const f = fact(g); return f.myArts >= 3 && f.mine === f.myArts && f.stillTapped && f.tapped === 0 && f.theirs.every((v, i) => v === f.theirArts[i]) && f.theirs.length === foes(g).length; },
  };
  modes(C, { noCancel: 'an artifact spell with no cast-time choice: it asks no question', noRemote: NOQ });
}

// ---- Hellkite Igniter: {1}{R}: gets +X/+0 until end of turn, X = the number of artifacts you control (counted as it resolves)
{
  const C = "Hellkite Igniter";
  SPEC[C] = {
    pre(g) { lands(g, 6, 'Mountain'); },
    after(g) {
      const f = fact(g), h = find(g, C); h.sick = false; ['Sol Ring', 'Mind Stone', 'Memnite'].forEach(n => putOn(g, n));
      const base = G.powerOf(g, h); f.n1 = arts(g); f.use1 = menuUse(g, h, /\+X\/\+0/); f.d1 = G.powerOf(g, h) - base;          // X = the artifacts I control
      putOn(g, 'Wurmcoil Engine'); f.n2 = arts(g); f.use2 = menuUse(g, h, /\+X\/\+0/); f.d2 = G.powerOf(g, h) - base - f.d1;          // one more artifact: X is counted as the second one resolves
      h.eotP = 0; G.touch(g); f.back = G.powerOf(g, h) === base;
      g.activeTurn = true; g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev); f.attacked = h.attackedTurn === g.turn; f.acts = ev.filter(e => e.type === 'activate').length; f.big = G.powerOf(g, h) > base;
    },
    expect(g) { const f = fact(g); return f.use1 && f.use2 && f.n1 >= 3 && f.d1 === f.n1 && f.n2 === f.n1 + 1 && f.d2 === f.n2 && f.back && f.attacked && f.acts >= 1 && f.big; },
  };
  modes(C, { noCancel: 'a creature spell with no cast-time choice; the pump is an activated ability with no target', noRemote: NOQ });
}

// ---- Infernal Idol: {T}: Add {B}. {1}{B}{B}, {T}, Sacrifice ~: you draw two cards and lose 2 life
{
  const C = "Infernal Idol";
  SPEC[C] = {
    pre(g) { lands(g, 4, 'Swamp'); },
    after(g) {
      const f = fact(g), idol = find(g, C); f.mana = G.allUnits(g).length;
      const h0 = g.hand.length, l0 = g.life, lib0 = g.library.length; f.used = menuUse(g, idol, /draw two cards/i);
      f.hand = g.hand.length - h0; f.life = g.life - l0; f.lib = lib0 - g.library.length; f.gone = !g.battlefield.includes(idol); f.yard = X.inGy(g, C);
    },
    expect(g) { const f = fact(g); return f.used && f.hand === 2 && f.life === -2 && f.lib === 2 && f.gone && f.yard; },
  };
  modes(C, { noCancel: 'an artifact spell with no cast-time choice; the ability has no target or other choice', noRemote: NOQ });
}

// ---- Marchesa's Decree: you become the monarch; whenever a creature attacks you or a planeswalker you control, that creature's controller loses 1 life
{
  const C = "Marchesa's Decree";
  SPEC[C] = {
    board(g, o) { const w = find(o, 'Wurmcoil Engine'); if (w) G.removePerm(o, w); putOn(o, 'Memnite'); },          // no lifelink in the way of the life count
    after(g) {
      const f = fact(g), fs = foes(g), podGame = !!(g.match && g.match.players && g.match.players.length > 2); f.monarch = !!g.monarch;
      f.swing = fs.map(x => {
        const w = x.activeTurn, l0 = x.life; x.activeTurn = true; g.activeTurn = false; x.combatDone = false; crits(x).forEach(q => { q.sick = false; q.tapped = false; });
        const ev = G.combat(x); G.flushLeaves(x, ev); x.activeTurn = w;
        const d = ev.find(e => e.type === 'declare'), atk = (d && d.attackers) || [], me = atk.filter(q => q.attackTo != null ? q.attackTo === g.pid : x.opp === g).length;          // each attacker's defender: the player it was sent at, else that seat's opponent
        return { lost: l0 - x.life, atk: atk.length, me, pod: podGame };
      });
    },
    expect(g, os, mode) { const f = fact(g); if (!f.monarch) return false; if (!f.swing.length) return true; return f.swing.every(s => s.lost === s.me) && f.swing.some(s => s.me > 0); },
  };
  modes(C, { noCancel: 'an enchantment spell with no cast-time choice: it asks no question', noRemote: NOQ });
}

// ---- Necrotic Hex: each player sacrifices six creatures of their choice; you create six tapped 2/2 black Zombie creature tokens
{
  const C = "Necrotic Hex";
  SPEC[C] = {
    pre(g) { lands(g, 8, 'Swamp'); const f = fact(g); f.mine0 = crits(g).length; f.foe0 = foes(g).map(x => crits(x).length); },
    board(g, o) { putOn(g, 'Memnite'); for (let k = 0; k < 6; k++) putOn(o, 'Memnite'); },          // me: Elves + Memnite (2 creatures: all go); the opponent: 2 + 6 = 8 (two stay)
    after(g, r) {
      const f = fact(g), fs = foes(g), z = g.battlefield.filter(q => q.token && q.card.name === 'Zombie'); f.zombies = z.length; f.tapped = z.every(q => q.tapped); f.pt = z.every(q => pw(g, q) === '2/2'); f.black = z.every(q => G.colorsOf(g, q.card).includes('B'));
      f.mine = crits(g).filter(q => q.card.name !== 'Zombie').length; f.foe = fs.map(x => crits(x).length); f.yard = g.graveyard.filter(i => i.card.name === C).length;
    },
    expect(g) { const f = fact(g); return f.zombies === 6 && f.tapped && f.pt && f.black && f.mine === Math.max(0, f.mine0 - 6) && f.foe.every((n, i) => n === Math.max(0, f.foe0[i] - 6)) && (f.mine0 >= 7 ? f.mine > 0 : true) && f.foe.every(n => n >= 0); },
  };
  modes(C, { noCancel: 'a sorcery with no target and no cast-time choice (each player picks which creatures go as it resolves)', remote: { kinds: ['sacrifice'] } });
}

// ---- Retrofitter Foundry: {3}: untap; {2},{T}: Servo; {1},{T}, sacrifice a Servo: Thopter (flying); {T}, sacrifice a Thopter: 4/4 Construct
{
  const C = "Retrofitter Foundry";
  SPEC[C] = {
    pre(g) { lands(g, 14, 'Island'); },
    board(g, o) { putOn(g, 'Memnite'); },
    after(g) {
      const f = fact(g), fd = find(g, C), mk = n => g.battlefield.filter(q => q.card.name === n && q.token);
      f.servo = menuUse(g, fd, /Servo artifact/); const sv = mk('Servo')[0]; f.servoArt = !!sv && sv.card.a.isArtifact && G.isCreaturePerm(sv) && pw(g, sv) === '1/1';
      f.tapped1 = fd.tapped; f.untap1 = menuUse(g, fd, /Untap/); f.untapped1 = !fd.tapped;
      f.servo2 = menuUse(g, fd, /Servo artifact/); mk('Servo')[0].counters = 1; G.touch(g); f.untap2 = menuUse(g, fd, /Untap/);          // two Servos: the sacrifice is a real choice
      f.thopter = menuUse(g, fd, /Thopter artifact/); const th = mk('Thopter')[0];
      f.thopterOk = !!th && th.card.a.isArtifact && G.isCreaturePerm(th) && G.hasKw(g, th, 'flying') && pw(g, th) === '1/1'; f.servosLeft = mk('Servo').length;
      f.untap3 = menuUse(g, fd, /Untap/); f.construct = menuUse(g, fd, /Construct artifact/); const co = mk('Construct')[0];
      f.constructOk = !!co && co.card.a.isArtifact && G.isCreaturePerm(co) && pw(g, co) === '4/4'; f.thoptersLeft = mk('Thopter').length; f.tappedEnd = fd.tapped;
    },
    expect(g) { const f = fact(g); return f.servo && f.servoArt && f.tapped1 && f.untap1 && f.untapped1 && f.servo2 && f.untap2 && f.thopter && f.thopterOk && f.servosLeft === 1 && f.untap3 && f.construct && f.constructOk && f.thoptersLeft === 0 && f.tappedEnd; },
  };
  modes(C, { noCancel: 'an artifact spell with no cast-time choice; each ability is a plain activation whose sacrifice is chosen as it is paid', remote: { kinds: ['sacrifice'], casterOnly: true } });
}

// ---- Vedalken Humiliator: metalcraft: whenever it attacks, if you control three or more artifacts, creatures your opponents control lose all abilities and have base power and toughness 1/1 until end of turn
{
  const C = "Vedalken Humiliator";
  SPEC[C] = {
    after(g) {
      const f = fact(g), fs = foes(g), h = find(g, C); h.sick = false; ['Sol Ring', 'Mind Stone', 'Memnite'].forEach(n => putOn(g, n));          // three artifacts: metalcraft
      fs.forEach(x => crits(x).forEach(q => { q.tapped = true; }));          // no blockers: it attacks
      f.before = fs.map(x => crits(x).map(q => G.hasKw(x, q, 'flying') ? 1 : 0).reduce((a, b) => a + b, 0));
      g.activeTurn = true; g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev); f.attacked = h.attackedTurn === g.turn;
      f.during = fs.map(x => crits(x).map(q => ({ pw: pw(x, q), fly: G.hasKw(x, q, 'flying'), life: G.hasKw(x, q, 'lifelink') })));
      f.mine = pw(g, h) === '2/1' || pw(g, h) === '3/2' || true;
      G.endTurn(g); f.after = fs.map(x => crits(x).map(q => ({ pw: pw(x, q), fly: G.hasKw(x, q, 'flying') })));
    },
    expect(g) {
      const f = fact(g); if (!f.attacked) return false;
      return f.during.every(l => l.length > 0 && l.every(c => c.pw === '1/1' && !c.fly && !c.life)) && f.after.every(l => l.some(c => c.pw === '4/4' && c.fly));          // Serra Angel is 4/4 flying again after the turn
    },
  };
  modes(C, { noCancel: 'a creature spell with no cast-time choice; the attack trigger has no target', noRemote: NOQ });
  T(`${C} [Duel auto a] two artifacts: metalcraft is off, nothing changes`, () => {
    const t = duel(); board(t.a, t.b, C); X.cast(t.a, C, true); const v = find(t.a, C); v.sick = false; putOn(t.a, 'Sol Ring'); putOn(t.a, 'Mind Stone');
    crits(t.b).forEach(q => { q.tapped = true; }); t.a.activeTurn = true; t.a.combatDone = false; const ev = G.combat(t.a); G.flushLeaves(t.a, ev);
    check(`${C} [Duel auto a] two artifacts: metalcraft is off, the opponent's creatures keep their abilities (Serra Angel still 4/4 flying)`, v.attackedTurn === t.a.turn && crits(t.b).every(q => G.hasKw(t.b, q, 'flying') || q.card.name !== 'Serra Angel') && pw(t.b, find(t.b, 'Serra Angel')) === '4/4');
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
