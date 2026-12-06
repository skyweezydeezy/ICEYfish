// r22-03: the autopilot uses abilities that only a seated person could use before: Gwyndala's copy, Starfleet Academy's mana, Spot's Food, Photosynthetic Physician's graveyard ability,
// Lwaxana Troi's untap choice (a value bar), and it casts March of Otherworldly Light (X for the best target). One block per card; every check is labelled '<card> [mode]...' (tools/matrix-check.js reads them).
// Target timing: Gwyndala's Equipment and Spot's artifact are picked as the ability goes on the stack (a seated person is asked 'target'); March's X and target are picked as it is cast.
// The autopilot's pass is not a cast a person can back out of (no Cancel sheet), so Cancel is n/a for the passes; a person's own activation of Gwyndala / Spot / Academy / the Physician is r21-01's.
const X = require('./ct51-lib.js')(["Gwyndala, the Progeny", "Starfleet Academy", "Spot, Felis catus", "Photosynthetic Physician", "Lwaxana Troi, Charming Guest", "March of Otherworldly Light", "Julian Bashir, Frontier Doctor", "Mulldrifter", "Myr Battlesphere", "Bonesplitter", "Sol Ring", "Colossus Hammer"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const REMOTE = [];
const on = (g, n) => g.battlefield.find(p => p.card.name === n);
const tok = (g, n) => g.battlefield.filter(q => q.token && q.card.name === n);
const inGy = (g, n) => g.graveyard.some(i => i.card.name === n), inEx = (g, n) => g.exile.some(i => i.card.name === n);
const tappedLands = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const spent = g => tappedLands(g) - (g._t0 || 0);          // lands tapped since the scene was set (a forced cast of the card taps its own cost)
const mark = g => { g._t0 = tappedLands(g); };
const ready = (g, n) => { const p = on(g, n); p.sick = false; p.enteredTurn = 1; return p; };
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const last = os => os[os.length - 1];          // the opponent farthest from the caster (a Pod's third): the best target sits there, never only on the nearest one
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const mkRemote = (SP, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; SP.scene(gs[s], [gs[1 - s]]); gs[1 - s].activeTurn = false; return { gs }; };

// ---- the cards. scene(g, os): the table; run(g): what the autopilot does with it; expect(g, os, mode): what is left behind.
const SPEC = {
  'Gwyndala, the Progeny': {
    scene: g => { lands(g, 6, 'Plains'); putOn(g, 'Bonesplitter'); X.cast(g, 'Gwyndala, the Progeny', true); ready(g, 'Gwyndala, the Progeny'); mark(g); g.activeTurn = true; g.combatDone = false; },
    run: g => G.castPhase(g),
    expect: (g, os, mode) => { const gw = on(g, 'Gwyndala, the Progeny'), t = g.battlefield.filter(q => q.token && q.card.a.isEquipment); return !!gw && t.length === 1 && t[0].attachedTo === gw.iid && (mode === 'remote' || t[0].card.name === 'Bonesplitter') && spent(g) >= (mode === 'remote' ? 0 : 2); },
    say: 'before combat the Neuroflux Heirloom token (+1/+1) becomes a copy of the Bonesplitter (+2/+0) for {2}', kind: 'target', note: 'the Equipment is picked as the ability goes on the stack',
  },
  'Starfleet Academy': {
    scene: g => { lands(g, 5, 'Plains'); putOn(g, 'Starfleet Academy'); ['Wurmcoil Engine', 'Serra Angel', 'Memnite', 'Lwaxana Troi, Charming Guest', 'Julian Bashir, Frontier Doctor'].forEach(n => putOn(g, n)); g.hand.push(X.inst(g, 'Myr Battlesphere')); g.activeTurn = true; g.combatDone = true; },
    run: g => G.castPhase(g),
    expect: (g, os, mode) => { const a = on(g, 'Starfleet Academy'); return !!on(g, 'Myr Battlesphere') && tok(g, 'Myr').length === 4 && a.tapped; },
    say: 'with 8 creature types, {5},{T} nets 8 - 6 = 2 mana: Myr Battlesphere (7) is cast that 6 lands alone cannot pay for', kind: 'color', note: 'the colour is chosen as the ability resolves',
  },
  'Spot, Felis catus': {
    scene: (g, os) => { lands(g, 9, 'Plains'); X.cast(g, 'Spot, Felis catus', true); ready(g, 'Spot, Felis catus'); mark(g); g.activeTurn = true; g.combatDone = true; os.forEach(o => putOn(o, 'Llanowar Elves')); if (os.length) { putOn(last(os), 'Wurmcoil Engine'); putOn(last(os), 'Sol Ring'); } },
    run: g => G.castPhase(g),
    expect: (g, os, mode) => os.length === 0 ? tok(g, 'Food').length === 1 && spent(g) === 0 : tok(g, 'Food').length === 0 && last(os).graveyard.some(i => /Wurmcoil Engine|Sol Ring/.test(i.card.name)) && (mode === 'remote' || last(os).graveyard.some(i => i.card.name === 'Wurmcoil Engine') || tok(last(os), 'Phyrexian Wurm').length === 2) && os.slice(0, -1).every(o => o.battlefield.some(q => q.card.name === 'Llanowar Elves')),
    say: 'a Food and {4} for the best artifact on the table (an opponent\'s Wurmcoil Engine), only with a target worth more than the 3 life', kind: 'target', note: 'the artifact is picked as the ability goes on the stack',
  },
  'Photosynthetic Physician': {
    scene: g => { lands(g, 3, 'Forest'); g.graveyard.push(X.inst(g, 'Photosynthetic Physician')); g.activeTurn = true; g.combatDone = true; },
    run: g => G.castPhase(g),
    expect: (g, os, mode) => tok(g, 'Officer').length === 1 && inEx(g, 'Photosynthetic Physician') && !inGy(g, 'Photosynthetic Physician') && tappedLands(g) === 1 && os.every(o => tok(o, 'Officer').length === 0),
    say: 'after combat, with {G} left, it exiles itself from the graveyard for a 1/1 Officer (sorcery speed)', kind: null,
  },
  'Lwaxana Troi, Charming Guest': {
    // she is tapped for Mulldrifter (an enters trigger worth a second time); the untap step then keeps her tapped, because Mulldrifter's trigger is worth it
    scene: (g, os) => { lands(g, 8, 'Swamp'); const lw = putOn(g, 'Lwaxana Troi, Charming Guest'); putOn(g, 'Mulldrifter'); g.activeTurn = true; if (os.length) G.castPhase(g); else G.useAbility(g, lw, menuIdx(g, lw, /choose another/i)); },
    run: g => { G.untapStep(g, []); },
    expect: (g, os, mode) => { const lw = on(g, 'Lwaxana Troi, Charming Guest'), mu = on(g, 'Mulldrifter'); return lw.tapped && !!mu.r2102By && mu.r2102By.includes(lw); },
    say: 'tapped for Mulldrifter (draw two a second time), she stays tapped through her untap step: "you may choose not to untap"', kind: 'protect', note: 'the untap choice is a question in the untap step',
  },
  'March of Otherworldly Light': {
    scene: (g, os) => { lands(g, 7, 'Plains'); g.hand.push(X.inst(g, 'March of Otherworldly Light')); g.activeTurn = true; os.forEach(o => putOn(o, 'Memnite')); if (os.length) putOn(last(os), 'Wurmcoil Engine'); },
    run: g => G.castPhase(g),
    expect: (g, os, mode) => os.length === 0 ? g.hand.some(i => i.card.name === 'March of Otherworldly Light') && tappedLands(g) === 0 : inGy(g, 'March of Otherworldly Light') && (mode === 'remote' ? os.some(o => o.exile.length > 0) : inEx(last(os), 'Wurmcoil Engine') && tappedLands(g) === 7),
    say: 'X = 6 for the best target (Wurmcoil Engine, mana value 6): "exile target artifact, creature or enchantment with mana value X or less"', kind: 'x', note: 'X and the target are picked as the spell is cast',
  },
};

for (const C of Object.keys(SPEC)) {
  const SP = SPEC[C], hasOpp = !/Gwyndala|Academy|Physician/.test(C);
  T(`${C} [Practice]`, () => { const g = X.bare(3); SP.scene(g, []); SP.run(g); const r = SP.expect(g, [], 'practice'); check(`${C} [Practice]: no opponent, no throw, and the result (${hasOpp ? 'nothing to aim at: it is held' : SP.say})`, r, hasOpp && !/Lwaxana/.test(C) ? 'held ' + r : 'result ' + r); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); SP.scene(s.a, [s.b]); SP.run(s.a); check(`${C} [Duel auto a]: the first seat's autopilot, and the result: ${SP.say}`, SP.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); SP.scene(s.b, [s.a]); SP.run(s.b); check(`${C} [Duel auto b]: the second seat's autopilot (the opponent's cards are the first seat's), and the result`, SP.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); SP.scene(s.a, [s.b]); return s; };
    const p1 = mk(), p2 = mk(); SP.run(p1.a); const qs = X.seated(p2.a, undefined, () => SP.run(p2.a));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (!SP.kind || qs.some(x => x.d.kind === SP.kind)), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game, and the result`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && SP.expect(p2.a, [p2.b], 'auto'));
    na(`${C} [Duel seated] Cancel`, 'the autopilot\'s pass is not a cast or an activation a person starts (' + (SP.note || 'no question') + '): there is no sheet to back out of; a person\'s own use of the ability is r21-01 / r21-03');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); SP.scene(gs[0], gs.slice(1)); SP.run(gs[0]); check(`${C} [Pod]: all three opponents are weighed (the best target sits on the farthest one), and the result`, SP.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); SP.scene(gs[0], gs.slice(1)); return gs; };
    const a = mk(), b = mk(); SP.run(a[0]); const qs = X.seated(b[0], undefined, () => SP.run(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  if (!SP.kind) {
    na(`${C} [Remote]`, 'no question: the pass asks a seated seat nothing (state only)');
    REMOTE.push(async () => { const r = await remote(() => mkRemote(SP, 0), gs => SP.run(gs[0]), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same, no desync or hang`, r.same && !r.desync && !r.hang && SP.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote'), r.log.join(' ')); });
  } else for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      const r = await remote(() => mkRemote(SP, s), gs => SP.run(gs[s]), qq => {
        if (qq.kind !== SP.kind) return 'auto'; const o = qq.options || [];
        if (SP.kind === 'protect') return s === 0 ? o[0] : null;          // keep her tapped / untap her
        return o.length ? o[Math.min(s, o.length - 1)] : 'auto';
      });
      const done = gs => SP.expect(gs[s], [gs[1 - s]], 'remote') || (SP.kind === 'protect' && s === 1 && !on(gs[s], 'Lwaxana Troi, Charming Guest').tapped);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + SP.kind);
      check(`${C} [Remote s${s} ${SP.kind}]: a question reaches seat ${s} (${s}:${SP.kind}), it answers choice ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} ${SP.kind}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- value bars and edge cases (each a Duel auto check)
T('Gwyndala bar', () => { const s = duel(), g = s.a; lands(g, 6, 'Plains'); X.cast(g, 'Gwyndala, the Progeny', true); ready(g, 'Gwyndala, the Progeny'); mark(g); g.activeTurn = true; g.combatDone = false; G.castPhase(g);
  check('Gwyndala, the Progeny [Duel auto a] bar: with no better Equipment than its own token the {2} is not paid (the token stays the Neuroflux Heirloom, no land tapped)', tok(g, 'Neuroflux Heirloom').length === 1 && spent(g) === 0); });
T('Gwyndala sorcery', () => { const s = duel(), g = s.a; lands(g, 6, 'Plains'); putOn(g, 'Bonesplitter'); X.cast(g, 'Gwyndala, the Progeny', true); ready(g, 'Gwyndala, the Progeny'); mark(g); g.activeTurn = true; g.combatDone = true; G.castPhase(g);
  check('Gwyndala, the Progeny [Duel auto a] timing: after combat the copy is pointless (it ends this turn), so the autopilot does not pay for it (the token stays the Neuroflux Heirloom; the Bonesplitter is equipped instead)', tok(g, 'Neuroflux Heirloom').length === 1); });
T('Academy bar', () => { const s = duel(), g = s.a; lands(g, 5, 'Plains'); putOn(g, 'Starfleet Academy'); ['Serra Angel', 'Memnite'].forEach(n => putOn(g, n)); g.hand.push(X.inst(g, 'Myr Battlesphere')); g.activeTurn = true; g.combatDone = true; G.castPhase(g);
  check('Starfleet Academy [Duel auto a] bar: with only 3 creature types the {5},{T} would lose mana: the autopilot leaves it, Myr Battlesphere stays in hand and Academy untapped', !on(g, 'Myr Battlesphere') && !on(g, 'Starfleet Academy').tapped); });
T('Spot bar', () => { const s = duel(), g = s.a; lands(g, 9, 'Plains'); X.cast(g, 'Spot, Felis catus', true); ready(g, 'Spot, Felis catus'); mark(g); g.activeTurn = true; g.combatDone = true; putOn(s.b, 'Colossus Hammer'); G.castPhase(g);
  check('Spot, Felis catus [Duel auto a] bar: a cheap artifact (Colossus Hammer) is not worth {4} and 3 life: the Food stays, nothing destroyed', tok(g, 'Food').length === 1 && !!on(s.b, 'Colossus Hammer') && spent(g) === 0); });
T('Spot sorcery', () => { const s = duel(), g = s.a; lands(g, 6, 'Plains'); X.cast(g, 'Spot, Felis catus', true); ready(g, 'Spot, Felis catus'); mark(g); g.activeTurn = true; g.combatDone = true; putOn(s.b, 'Wurmcoil Engine'); G.castPhase(g);
  check('Spot, Felis catus [Duel auto a] cost: with only 3 untapped lands the {4} cannot be paid: the Food stays and Wurmcoil Engine stays', tok(g, 'Food').length === 1 && !!on(s.b, 'Wurmcoil Engine')); });
T('Physician early', () => { const g = duel().a; lands(g, 3, 'Forest'); g.graveyard.push(X.inst(g, 'Photosynthetic Physician')); g.activeTurn = false; g.combatDone = true; G.castPhase(g);
  check('Photosynthetic Physician [Duel auto a] timing: on the opponent\'s turn (sorcery speed only) the ability is not used: it stays in the graveyard, no Officer', inGy(g, 'Photosynthetic Physician') && tok(g, 'Officer').length === 0); });
T('Lwaxana bar', () => { const s = duel(), g = s.a; lands(g, 8, 'Swamp'); const lw = putOn(g, 'Lwaxana Troi, Charming Guest'); const el = putOn(g, 'Llanowar Elves'); g.activeTurn = true; G.useAbility(g, lw, menuIdx(g, lw, /choose another/i)); const picked = !!el.r2102By; G.untapStep(g, []);
  check('Lwaxana Troi, Charming Guest [Duel auto a] bar: tapped for a creature with no triggers (Llanowar Elves), her untap step untaps her (the doubling is worth nothing)', picked && !lw.tapped && !el.r2102By.length, 'picked ' + picked); });
T('Lwaxana none', () => { const s = duel(), g = s.a; lands(g, 3, 'Swamp'); const lw = putOn(g, 'Lwaxana Troi, Charming Guest', true); g.activeTurn = true; let asked = 0, keep = null; X.seated(g, d => { if (d.kind === 'protect' && /keep .* tapped/i.test(String(d.options[0]))) { asked++; return d.def; } }, () => G.untapStep(g, [])); keep = lw.tapped;
  check('Lwaxana Troi, Charming Guest [Duel seated] no creature chosen: "you may choose not to untap" is still a question; its default (untap) is the autopilot\'s', asked === 1 && keep === false, 'asked ' + asked + ' kept ' + keep); });
T('Lwaxana pod', () => { const gs = pod(), g = gs[0]; lands(g, 8, 'Swamp'); const lw = putOn(g, 'Lwaxana Troi, Charming Guest'); putOn(g, 'Mulldrifter'); gs.slice(1).forEach(o => putOn(o, 'Mulldrifter')); g.activeTurn = true; G.castPhase(g); G.untapStep(g, []);
  check('Lwaxana Troi, Charming Guest [Pod] doubles only her controller\'s creature: the three opponents\' Mulldrifters are untouched, hers is doubled and she stays tapped', lw.tapped && g.battlefield.find(q => q.card.name === 'Mulldrifter').r2102By.includes(lw) && gs.slice(1).every(o => !o.battlefield.find(q => q.card.name === 'Mulldrifter').r2102By)); });
T('March bar', () => { const s = duel(), g = s.a; lands(g, 7, 'Plains'); g.hand.push(X.inst(g, 'March of Otherworldly Light')); g.activeTurn = true; putOn(s.b, 'Memnite'); G.castPhase(g);
  check('March of Otherworldly Light [Duel auto a] bar: a Memnite is not worth the spell: it stays in hand, nothing paid', g.hand.some(i => i.card.name === 'March of Otherworldly Light') && tappedLands(g) === 0); });
T('March small', () => { const s = duel(), g = s.a; lands(g, 7, 'Plains'); g.hand.push(X.inst(g, 'March of Otherworldly Light')); g.activeTurn = true; putOn(s.b, 'Serra Angel'); G.castPhase(g);
  check('March of Otherworldly Light [Duel auto a] smallest X: the best target (Serra Angel, mana value 5) is reached with X = 5: six lands tapped, not seven', inEx(s.b, 'Serra Angel') && tappedLands(g) === 6, 'tapped ' + tappedLands(g)); });
T('March afford', () => { const s = duel(), g = s.a; lands(g, 4, 'Plains'); g.hand.push(X.inst(g, 'March of Otherworldly Light')); g.activeTurn = true; putOn(s.b, 'Wurmcoil Engine'); G.castPhase(g);
  check('March of Otherworldly Light [Duel auto a] mana: only 3 spare mana for X, so a mana value 6 target is out of reach: it is not cast', g.hand.some(i => i.card.name === 'March of Otherworldly Light') && !inEx(s.b, 'Wurmcoil Engine')); });

(async () => { for (const f of REMOTE) await f(); X.done(); })();
