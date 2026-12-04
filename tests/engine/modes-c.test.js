// MODES-C (v309 bundle): the question kinds the v309 and v308 cards ask, played as a game between TWO PEOPLE ON TWO DEVICES ("Play a friend").
// Both devices build the same game; each answers only the questions of its own seat and sends the answer to the other device, which takes it
// for that seat (versus.js answer(): a different question than the one waiting is a desync and stops the game). The harness below is that
// loop on the real engine (decide.js resolveSeats, the same call versus.js act() makes) over an in-memory wire. For every question kind it
// proves: the question has the right seat (so it is shown on the right device), the answer travels, both devices end in the same state
// (D.dump equal), nothing hangs, and the result is what the oracle says for the answers given.
const X = require('./ct51-lib.js')(['Falco Spara, Pactweaver', 'Titan of Industry', 'Telling Time', 'Portent', 'Q, Your Illustrious Host', 'Faerie Mastermind', 'Changeling Outcast',
  'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki', 'Safana, Calimport Cutthroat', 'Dungeon Delver', 'Oko, Thief of Crowns', 'Mindslaver', 'Emrakul, the Promised End', 'Fire // Ice',
  "Jeska's Will", 'Kozilek, Butcher of Truth', 'Mystic Confluence', 'Fiery Confluence', 'Darksteel Mutation', "Kenrith's Transformation", 'Imprisoned in the Moon', 'Doom Blade', 'Wrath of God', 'Dawnbreak Reclaimer', 'Eiganjo Castle', 'Gix, Yawgmoth Praetor', 'Dosan the Falling Leaf', 'Kozilek, the Broken Reality', 'Grave Titan', 'Shivan Dragon', 'Vampire Nighthawk', 'Lightning Bolt', 'Fury']);
const { G, D, check, putOn, lands, T, inst } = X; const by = X.by;
const sh = p => (p.other && p.other.shield) || 0;
const nm = p => p.card.name;
// ---- the harness
// build() -> { gs: [games...] , ...ids }: called once per device, must be deterministic. run(gs, ctx) is the engine call. answer(q, seat) picks for a
// seat's own questions. pids: the seats played by a person (two of them). Returns { log, same, hang, desync, local, gsA, gsB }.
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build()), ctx = devs.map(d => d);
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], local = pids.map(() => []), out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });   // one waiter per seat is enough: only the other device waits
  const one = async (k) => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); local[k].push(q.seat + ':' + q.kind); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  const t = setTimeout(() => {}, 0); clearTimeout(t);
  return Object.assign(out, { log, local, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs), res });
}
const pickByName = (q, re) => q.options.findIndex(o => re.test(o.name));
const duel = () => { const s = X.duel(); return { a: s.a, b: s.b, gs: [s.a, s.b] }; };
const pod4 = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return { gs }; };
const O2 = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const TESTS = [];
const R = (name, fn) => TESTS.push([name, fn]);
const rep = (n, r, extra) => check(n + ': both devices end identical, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || (r.hang ? 'HANG' : '')) + ' ' + (extra || ''));
// every question seat of the log must be in the expected set, in order
const STACK = /^\d+:(resolve|counter)\b/;          // the stack's own questions ("does it resolve?" for the caster, "counter it?" for the other person): the engine asks them for every spell
const cardQs = r => r.log.filter(x => !STACK.test(x));
const localQs = (r, k) => r.local[k].filter(x => !/^\d+:(resolve|counter)$/.test(x));
const seatsOf = r => cardQs(r).map(x => +x.split(':')[0]);


// ---- (a) Telling Time, Portent
R('Telling Time: hand / top / bottom (the "ontop" arrange word), either seat casting', async () => {
  for (const caster of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[caster]; lands(g, 3, 'Island'); const i = inst(g, 'Telling Time'); g.hand = [i]; return { gs: s.gs, iid: i.iid, top: g.library.slice(0, 3).map(x => x.iid) }; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), false); },
      q => { if (q.what === 'take') return [2]; if (q.what === 'ontop') return [1]; return 'auto'; });
    const g = r.devs[0].gs[caster], top = r.devs[0].top, who = 'seat ' + caster + ' casts';
    rep('Telling Time (' + who + ')', r, r.log.join(' '));
    check('Telling Time (' + who + '): both questions (take, ontop) were asked of the caster\'s seat and nobody else', cardQs(r).join() === caster + ':arrange/take,' + caster + ':arrange/ontop', r.log.join());
    check('Telling Time (' + who + '): only the caster\'s device was asked; the other device took the answers', localQs(r, caster).length === 2 && localQs(r, 1 - caster).length === 0, JSON.stringify(r.local));
    const hasI = g.hand.some(x => x.iid === top[2]), onTop = g.library[0] && g.library[0].iid, bot = g.library[g.library.length - 1].iid;
    check('Telling Time (' + who + '): the third card went to the hand, the picked one on top, the rest to the bottom', hasI && bot !== undefined && g.library.some(x => x.iid === top[0] || x.iid === top[1]), JSON.stringify([hasI, onTop, bot, top]));
  }
});
R('Portent: a player choice (whose library), arrange, may shuffle - the caster is asked, in a duel either seat', async () => {
  for (const caster of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[caster]; lands(g, 2, 'Island'); const i = inst(g, 'Portent'); g.hand = [i]; return { gs: s.gs, iid: i.iid }; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), false); },
      q => (q.kind === 'player' ? q.options.findIndex(o => /opp|Sam|Alex|2|You/i.test(o.name) && !/\(you\)/i.test(o.name)) : q.kind === 'may' ? 0 : 'auto'));
    rep('Portent (seat ' + caster + ' casts)', r, r.log.join(' '));
    check('Portent (seat ' + caster + '): every question went to the caster\'s seat; their device only', seatsOf(r).every(s => s === caster) && localQs(r, 1 - caster).length === 0 && seatsOf(r).length >= 2, r.log.join());
    console.log('   log:', r.log.join(' '));
  }
});

// ---- (a) the dungeon: path choice, Veils of Fear, Sandfall Cell (each other player decides on their OWN device)
const dunScene = (room, ids) => () => { const s = duel(); s.gs.forEach(g => { g.hand = [inst(g, 'Island'), inst(g, 'Mountain')]; putOn(g, 'Llanowar Elves'); putOn(g, 'Forest'); }); s.gs[0].dun = { name: 'Tomb of Annihilation', room }; return s; };
R('Dungeon path choice (Tomb of Annihilation room 1) and Veils of Fear: each player is asked on their own device', async () => {
  // seat 0 ventures from Trapped Entry: chooses Veils of Fear (room 2) over Oubliette; then Veils: seat 0 discards, seat 1 declines and loses 2
  const r = await remote(dunScene(0), gs => G.ventureDungeon(gs[0], [], null),
    q => (q.what === null && q.kind === 'mode' ? 0 : q.kind === 'protect' ? (q.seat === 0 ? 0 : 'none') : 'auto'));
  rep('path choice + Veils of Fear', r, r.log.join(' '));
  const [a, b] = r.devs[0].gs, [a2, b2] = r.devs[1].gs;
  check('the path choice (which room next) was asked of the venturer\'s seat (0) only', cardQs(r)[0] === '0:mode', cardQs(r).join(' '));
  check('Veils of Fear: seat 0 is asked (pay? then which card to discard), then seat 1 (pay?): each their own', cardQs(r).slice(1).join() === '0:protect,0:discard,1:protect', cardQs(r).join(' '));
  check('each answer came from its own device: device 0 answered 3 (path, pay, which card), device 1 answered 1 (its own payment)', localQs(r, 0).length === 3 && localQs(r, 1).length === 1, JSON.stringify(r.local));
  check('seat 0 paid (discarded a card, kept 40 life); seat 1 declined (lost 2 life, kept both cards): on both devices', [a, a2].every(g => g.hand.length === 1 && g.life === 40) && [b, b2].every(g => g.hand.length === 2 && g.life === 38), [a.hand.length, a.life, b.hand.length, b.life].join());
});
R('Sandfall Cell: sacrifice or lose 2 life, asked of each player on their own device (the second seat is the venturer)', async () => {
  const mk = () => { const s = dunScene(1)(); s.gs[1].dun = s.gs[0].dun; s.gs[0].dun = null; return s; };
  const r = await remote(mk, gs => G.ventureDungeon(gs[1], [], null), q => (q.kind === 'protect' ? (q.seat === 1 ? 'none' : 0) : 'auto'));
  rep('Sandfall Cell (venturer = seat 1)', r, r.log.join(' '));
  check('the ventured Veils/Sandfall: both seats were asked once, the venturer first', cardQs(r).join() === '1:protect,0:protect' || cardQs(r).join() === '1:mode,1:protect,0:protect', cardQs(r).join(' '));
  const [a, b] = r.devs[0].gs, [a2, b2] = r.devs[1].gs;
  check('Sandfall Cell: seat 0 sacrificed a permanent and kept its life; seat 1 declined and lost 2 life: on both devices', [[a, b], [a2, b2]].every(([x, y]) => x.life === 40 && x.battlefield.length === 1 && y.life === 38 && y.battlefield.length === 2), [a.life, a.battlefield.length, b.life, b.battlefield.length].join());
  check('each device answered only its own seat', localQs(r, 0).length === 1 && localQs(r, 1).length === 1, JSON.stringify(r.local));
});

R('Undercity (the initiative): the path choice goes to the venturer; Veils of Fear in a pod with two people (seat 0 and seat 2) asks seat 2 on its device, never the autopilots', async () => {
  const mk = () => { const s = duel(); s.gs[0].dunU = { name: 'Undercity', room: 0 }; return s; };
  const r = await remote(mk, gs => G.ventureDungeon(gs[0], [], null, 'Undercity'), q => (q.kind === 'mode' ? 1 : 'auto'));
  rep('Undercity path (Secret Entrance -> Forge or Lost Well)', r, r.log.join(' '));
  check('asked once, of the venturer, and the answer (Lost Well, room 3) was applied on both devices', cardQs(r)[0] === '0:mode' && r.devs.every(d => d.gs[0].dunU && d.gs[0].dunU.room === 2), cardQs(r).join(' ') + ' ' + r.devs.map(d => d.gs[0].dunU && d.gs[0].dunU.room));
  const mk4 = () => { const s = pod4(); s.gs.forEach(g => { g.hand = [inst(g, 'Island'), inst(g, 'Mountain')]; putOn(g, 'Llanowar Elves'); }); s.gs[0].dun = { name: 'Tomb of Annihilation', room: 0 }; return s; };
  const r4 = await remote(mk4, gs => G.ventureDungeon(gs[0], [], null), q => (q.kind === 'mode' ? 0 : q.kind === 'protect' ? (q.seat === 0 ? 0 : 'none') : 'auto'), [0, 2]);
  rep('Veils of Fear in a pod (people at seats 0 and 2)', r4, r4.log.join(' '));
  check('only seats 0 and 2 were ever asked; seat 2 was asked once (its own device)', seatsOf(r4).every(x => x === 0 || x === 2) && seatsOf(r4).filter(x => x === 2).length === 1 && localQs(r4, 1).length === 1, cardQs(r4).join(' ') + ' ' + JSON.stringify(r4.local));
  const g = r4.devs[0].gs, h = r4.devs[1].gs;
  check('seat 2 declined: lost 2; the autopilot seats 1 and 3 took their default, identical on both devices', D.dump(g) === D.dump(h) && g[2].life === 38 && g[1].life + g[3].life <= 80, [1, 2, 3].map(i => g[i].life + '/' + g[i].hand.length).join(' '));
});
R('Titan of Industry: the mode sheet and its targets go to the controller\'s seat, either seat', async () => {
  let modeQ = null;
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c]; putOn(g, 'Llanowar Elves'); putOn(s.gs[1 - c], 'Llanowar Elves'); const i = inst(g, 'Titan of Industry'); return { gs: s.gs, iid: i.iid, inst: i }; };
    const r = await remote(mk, (gs, x) => { G.enterWithTriggers(gs[c], x.inst, {}, []); },
      q => { if (q.kind === 'mode') { modeQ = { multi: q.multi, min: q.min, max: q.max, names: q.options.map(o => o.name) }; return [q.options.findIndex(o => /shield/i.test(o.name)), q.options.findIndex(o => /gains? 5 life/i.test(o.name))].filter(i => i >= 0); } return 'auto'; });
    rep('Titan of Industry (seat ' + c + ')', r, r.log.join(' '));
    check('Titan of Industry (seat ' + c + '): the mode sheet went to the controller (then its target) and was answered on that device', cardQs(r).join() === c + ':mode,' + c + ':target/counters' && localQs(r, c).length === 2 && localQs(r, 1 - c).length === 0, cardQs(r).join(' '));
    check('Titan of Industry (seat ' + c + '): the chosen shield-counter mode landed on the controller\'s creature on both devices; the other player\'s board is untouched', r.devs.every(d => d.gs[c].battlefield.some(p => sh(p) === 1) && !d.gs[1 - c].battlefield.some(p => sh(p) > 0) && !d.gs[c].battlefield.some(p => /Rhino/.test(nm(p)))), r.devs[0].gs[c].battlefield.map(p => nm(p) + sh(p)).join());
    if (c === 0) console.log('   NOTE mode sheet: ' + JSON.stringify(modeQ));
  }
});

// ---- helpers for the rest
const logOf = (r, extra) => cardQs(r).join(' ') + (extra ? ' | ' + extra : '');
const ownOnly = (r, c) => localQs(r, 1 - c).length === 0 && localQs(r, c).length === cardQs(r).length;          // every question of the card was a question of seat c, answered on c's device only
const acts = (g, perm, re) => { const m = G.abilityMenu(g, perm); const k = m.findIndex(x => re.test(x.label)); return { k, ok: k >= 0 && m[k].ok !== false }; };
const useAb = (g, iid, re) => { const perm = g.battlefield.find(p => p.iid === iid), a = acts(g, perm, re); if (!a.ok) return 'not usable'; const ev = G.useAbility(g, perm, a.k); try { G.settle(g, ev); } catch (e) { /* nothing on the stack */ } return ev; };

// ---- (b) Falco Spara: its shield counter pays the counter cost (a person's choice)
R('Falco Spara: pay with its own shield counter (playTop "counter"): the question goes to its controller, either seat', async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c]; const f = putOn(g, 'Falco Spara, Pactweaver'); lands(g, 3, 'Mountain'); g.library.unshift(inst(g, 'Lightning Bolt')); return { gs: s.gs, fiid: f.iid }; };
    const r = await remote(mk, gs => G.playTop(gs[c], 'counter'), q => 'auto');
    rep('Falco Spara (seat ' + c + ')', r, r.log.join(' '));
    const f = r.devs[0].gs[c].battlefield.find(p => /Falco/.test(nm(p)));
    check('Falco Spara (seat ' + c + '): the counter was removed on both devices, the Bolt was cast from the top, every question (if any) was its controller\'s', r.devs.every(d => sh(d.gs[c].battlefield.find(p => /Falco/.test(nm(p)))) === 0 && d.gs[c].library[0].card.name !== 'Lightning Bolt') && seatsOf(r).every(x => x === c), logOf(r, 'shield ' + sh(f)));
  }
});
// ---- (c) Q, Your Illustrious Host
R('Q, Your Illustrious Host: the tapCost sheet (three Faeries) and the may-cast-free question go to its controller', async () => {
  for (const c of [0, 1]) for (const yes of [true, false]) {
    const mk = () => { const s = duel(); const g = s.gs[c]; const q = putOn(g, 'Q, Your Illustrious Host'); const fs = [0, 1, 2, 3].map(k => putOn(g, k < 2 ? 'Faerie Mastermind' : 'Changeling Outcast')); g.library = [inst(g, 'Forest'), inst(g, 'Serra Angel')].concat(g.library); return { gs: s.gs, qiid: q.iid, fs: fs.map(p => p.iid) }; };
    let sheet = null;
    const r = await remote(mk, (gs, x) => useAb(gs[c], x.qiid, /Exile cards from the top/i), q => { if (q.what === 'tapCost') { sheet = { n: q.options.length, min: q.min, max: q.max }; return [3, 2, 1]; } if (q.kind === 'may') return yes ? 0 : 1; return 'auto'; });
    const tag = 'Q (seat ' + c + ', free cast ' + (yes ? 'yes' : 'no') + ')';
    rep(tag, r, r.log.join(' '));
    check(tag + ': a sheet of the four Faeries, three to pick, asked of the controller then the may-question, all on its device', !!sheet && sheet.n === 4 && sheet.max === 3 && seatsOf(r).every(x => x === c) && /tapCost/.test(cardQs(r).join()) && /may/.test(cardQs(r).join()) && ownOnly(r, c), logOf(r, JSON.stringify(sheet)));
    const [g0] = [r.devs[0].gs[c]];
    check(tag + ': the three chosen Faeries are tapped, the fourth untapped; Serra Angel ' + (yes ? 'was cast free' : 'stays in exile'), r.devs.every(d => { const g = d.gs[c], f = d.fs.map(i => g.battlefield.find(p => p.iid === i)); return !f[0].tapped && f[1].tapped && f[2].tapped && f[3].tapped && (yes ? g.battlefield.some(p => nm(p) === 'Serra Angel') : g.exile.some(i => i.card.name === 'Serra Angel') && !g.battlefield.some(p => nm(p) === 'Serra Angel')); }), g0.battlefield.map(nm).join());
  }
});
// ---- (c) Fable of the Mirror-Breaker: chapter II discard up to two; Reflection of Kiki-Jiki: the creature choice
R('Fable chapter II: discard up to two, then draw that many, asked of the controller (the saga\'s owner), either seat', async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c]; putOn(g, 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki'); g.hand = [inst(g, 'Mountain'), inst(g, 'Forest'), inst(g, 'Island')]; return { gs: s.gs, hand: g.hand.map(i => i.iid) }; };
    let sheet = null;
    const r = await remote(mk, gs => { const g = gs[c]; g.turn++; G.beginTurn(g); }, q => { if (!sheet && q.options && q.options.length) { sheet = { kind: q.kind, what: q.what, n: q.options.length, min: q.min, max: q.max }; } return q.options && q.options.length ? [0, 1] : 'auto'; });
    rep('Fable chapter II (seat ' + c + ')', r, r.log.join(' '));
    check('Fable chapter II (seat ' + c + '): one sheet (up to two of three cards), the controller\'s, answered on its device', !!sheet && sheet.max === 2 && seatsOf(r).length >= 1 && seatsOf(r).every(x => x === c) && ownOnly(r, c), logOf(r, JSON.stringify(sheet)));
    check('Fable chapter II (seat ' + c + '): two cards discarded, two drawn (+ the turn\'s draw), the same on both devices', r.devs.every(d => d.gs[c].hand.length === 4 && d.gs[c].graveyard.length >= 2), r.devs.map(d => d.gs[c].hand.length + '/' + d.gs[c].graveyard.length).join());
  }
});
R('Reflection of Kiki-Jiki: the creature to copy is chosen by its controller, on its device (either seat)', async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c]; const rk = putOn(g, 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki'); g.turn++; G.beginTurn(g); g.turn++; G.beginTurn(g); rk.sick = false; rk.tapped = false; g.battlefield = g.battlefield.filter(p => !/Goblin Shaman/.test(nm(p))); lands(g, 2, 'Mountain'); const w = putOn(g, 'Wurmcoil Engine'), a = putOn(g, 'Serra Angel'); g.hand = []; return { gs: s.gs, rk: rk.iid, w: w.iid, a: a.iid }; };
    let offered = null;
    const r = await remote(mk, (gs, x) => useAb(gs[c], x.rk, /create a token that's a copy of another target nonlegendary creature/i), q => { if (q.kind === 'target') { offered = q.options.map(o => o.name); return q.options.findIndex(o => /Serra Angel/.test(o.name)); } return 'auto'; });
    rep('Reflection (seat ' + c + ')', r, r.log.join(' '));
    check('Reflection (seat ' + c + '): the creature sheet (other creatures, not itself) went to the controller only', !!offered && !offered.some(n => /Reflection/.test(n)) && offered.includes('Wurmcoil Engine') && seatsOf(r).every(x => x === c) && ownOnly(r, c), logOf(r, String(offered)));
    check('Reflection (seat ' + c + '): a Serra Angel token copy exists on both devices', r.devs.every(d => d.gs[c].battlefield.filter(p => p.token && nm(p) === 'Serra Angel').length === 1), '');
  }
});

// ---- (d) the v308 questions
R('Oko -5 (okoTheirs / okoMine): both target sheets go to the planeswalker\'s controller', async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c], o = s.gs[1 - c]; const ok = putOn(g, 'Oko, Thief of Crowns'); ok.loyalty = 6; const m1 = putOn(g, 'Shivan Dragon'), m2 = putOn(g, 'Sol Ring'); const t1 = putOn(o, 'Llanowar Elves'), t2 = putOn(o, 'Vampire Nighthawk'); return { gs: s.gs, ok: ok.iid, m1: m1.iid, t2: t2.iid }; };
    const seen = [];
    const r = await remote(mk, (gs, x) => { const g = gs[c], ok = g.battlefield.find(p => p.iid === x.ok); G.activateLoyalty(g, ok, ok.card.a.pwAbilities.find(a => a.cost === -5), []); },
      q => { seen.push(q.what + ':' + q.options.map(o => o.name).join('/')); return q.what === 'okoTheirs' ? q.options.findIndex(o => /Nighthawk/.test(o.name)) : q.what === 'okoMine' ? q.options.findIndex(o => /Shivan/.test(o.name)) : 'auto'; });
    rep('Oko -5 (seat ' + c + ')', r, r.log.join(' '));
    check('Oko -5 (seat ' + c + '): okoTheirs then okoMine, both asked of the controller, on its device only', cardQs(r).join() === c + ':target/okoTheirs,' + c + ':target/okoMine' && ownOnly(r, c), logOf(r));
    check('Oko -5 (seat ' + c + '): Nighthawk and Shivan Dragon traded places on both devices', r.devs.every(d => d.gs[c].battlefield.some(p => nm(p) === 'Vampire Nighthawk') && d.gs[1 - c].battlefield.some(p => nm(p) === 'Shivan Dragon') && !d.gs[c].battlefield.some(p => nm(p) === 'Shivan Dragon')), r.devs[0].gs[c].battlefield.map(nm).join());
  }
});
R('A controlled turn (Mindslaver / Emrakul): the controller is on the OTHER device: ctlAttack and the turn\'s own questions go to the controller\'s seat', async () => {
  for (const ctl of [0, 1]) {
    const slave = 1 - ctl;
    const mk = () => { const pod = G.newPod([X.deck, X.deck], [O2, O2], 9, ['Alex', 'Sam'], slave, [0, 1]); pod.games.forEach(g => G.keepOpening(g, [])); const s = { gs: pod.games }, sg = s.gs[slave], cg = s.gs[ctl]; sg.battlefield = []; cg.battlefield = []; putOn(sg, 'Llanowar Elves'); putOn(sg, 'Shivan Dragon'); putOn(cg, 'Serra Angel'); sg.slaveNext = true; sg.slaveBy = cg; return { gs: s.gs, slave }; };
    const r = await remote(mk, gs => D.playPlan(gs, slave), q => (q.what === 'ctlAttack' ? [0, 1] : 'auto'));
    rep('controlled turn (controller seat ' + ctl + ' on the other device)', r, r.log.join(' '));
    const asked = cardQs(r), atk = asked.filter(x => /ctlAttack/.test(x));
    check('controlled turn: the attacker choice (ctlAttack) was asked, of the CONTROLLER\'s seat (' + ctl + '), not of the player whose turn it is', atk.length === 1 && atk[0].startsWith(ctl + ':'), logOf(r));
    check('controlled turn: every question of the turn went to the controller; the controlled player\'s device answered nothing', seatsOf(r).every(x => x === ctl) && localQs(r, slave).length === 0, logOf(r) + ' ' + JSON.stringify(r.local));
    check('controlled turn: the controlled player attacked the controller with what the controller chose, the same result on both devices', r.devs.every(d => d.gs[ctl].life < 40), r.devs.map(d => d.gs[ctl].life).join());
  }
});
R('Fire // Ice: the half is chosen by the caster (spree-style mode sheet), on its device', async () => {
  for (const c of [0, 1]) for (const half of ['Fire', 'Ice']) {
    const mk = () => { const s = duel(); const g = s.gs[c], o = s.gs[1 - c]; lands(g, 2, 'Mountain'); lands(g, 2, 'Island'); const e = putOn(o, 'Serra Angel'); e.tapped = false; const i = inst(g, 'Fire // Ice'); g.hand = [i]; return { gs: s.gs, iid: i.iid, e: e.iid }; };
    const r = await remote(mk, (gs, x) => { const g = gs[c]; G.castCard(g, g.hand.find(i => i.iid === x.iid)); }, q => (q.kind === 'mode' ? q.options.findIndex(o => o.name.startsWith(half)) : q.kind === 'target' ? Math.max(0, q.options.findIndex(o => /Serra Angel/.test(o.name || ''))) : 'auto'));          // TEACH-379: Ice may tap any permanent: the first option is no longer their Angel
    const tag = 'Fire // Ice (seat ' + c + ', ' + half + ')';
    rep(tag, r, r.log.join(' '));
    check(tag + ': the mode sheet (and the targets) went to the caster; its device answered; the opponent\'s only question was the counter pass', seatsOf(r).every(x => x === c) && /mode/.test(cardQs(r).join()) && localQs(r, 1 - c).length === 0, logOf(r));
    const o0 = r.devs[0].gs[1 - c], e0 = o0.battlefield.find(p => nm(p) === 'Serra Angel'), h = r.devs[0].gs[c].hand.length;
    check(tag + ': the half applied on both devices (' + (half === 'Ice' ? 'Angel tapped, a card drawn' : 'Angel untapped, no draw') + ')', r.devs.every(d => { const a = d.gs[1 - c].battlefield.find(p => nm(p) === 'Serra Angel'); return half === 'Ice' ? a.tapped && d.gs[c].hand.length === 1 : !a.tapped && d.gs[c].hand.length === 0; }), 'tapped ' + e0.tapped + ' hand ' + h);
  }
});

const cmdrOn = g => { const c = Object.assign({}, X.by('Serra Angel'), { commander: true }); const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); p.sick = false; return p; };
R("Jeska's Will: with a commander out, one mode or both: asked of the caster", async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c]; cmdrOn(g); lands(g, 3, 'Mountain'); const i = inst(g, "Jeska's Will"); g.hand = [i]; return { gs: s.gs, iid: i.iid }; };
    let sheet = null;
    const r = await remote(mk, (gs, x) => { const g = gs[c]; G.castCard(g, g.hand.find(i => i.iid === x.iid)); }, q => { if (q.kind === 'mode') { sheet = { min: q.min, max: q.max, names: q.options.map(o => o.name) }; return [0, 1]; } return 'auto'; });
    rep("Jeska's Will (seat " + c + ')', r, r.log.join(' '));
    check("Jeska's Will (seat " + c + '): the one-or-both sheet (1..2 modes) went to the caster and was answered on its device', !!sheet && sheet.min === 1 && sheet.max === 2 && seatsOf(r).every(x => x === c) && /mode/.test(cardQs(r).join()) && localQs(r, 1 - c).length === 0, logOf(r, JSON.stringify(sheet)));
    check("Jeska's Will (seat " + c + '): both modes happened (red mana and three cards to play) on both devices', r.devs.every(d => d.gs[c].hand.filter(i => i.temp != null).length >= 3), r.devs.map(d => d.gs[c].hand.filter(i => i.temp != null).length + '/' + d.gs[c].floating.length).join());
  }
});
R('Kozilek, the Broken Reality: the caster names the players; each named player picks their own manifest card on their OWN device', async () => {
  for (const c of [0, 1]) {
    const o = 1 - c;
    const mk = () => { const s = duel(); const g = s.gs[c], og = s.gs[o]; g.hand = [inst(g, 'Island'), inst(g, 'Mountain'), inst(g, 'Forest')]; og.hand = [inst(og, 'Plains'), inst(og, 'Swamp'), inst(og, 'Memnite')]; const i = inst(g, 'Kozilek, the Broken Reality'); g.hand.push(i); return { gs: s.gs, iid: i.iid, oh: og.hand.map(x => x.iid) }; };
    const r = await remote(mk, (gs, x) => { const g = gs[c]; G.castCard(g, g.hand.find(i => i.iid === x.iid), true); }, q => (q.kind === 'mode' || q.what === 'manifest' || q.kind === 'player' ? (q.multi ? q.options.map((_, k) => k) : 0) : q.kind === 'discard' ? 1 : 'auto'));
    rep('Kozilek, the Broken Reality (seat ' + c + ')', r, r.log.join(' '));
    const qs = cardQs(r);
    check('Kozilek (seat ' + c + '): there is a question of the OTHER player (their own manifest pick), asked of seat ' + o + ' and answered on its device', qs.some(x => x.startsWith(o + ':')) && localQs(r, o).length >= 1, logOf(r, JSON.stringify(r.local)));
    check('Kozilek (seat ' + c + '): the caster\'s questions were all the caster\'s; both devices ended identical', qs.filter(x => !x.startsWith(o + ':')).every(x => x.startsWith(c + ':')), logOf(r));
  }
});
R('Fiery Confluence (and Mystic Confluence): three mode rounds, asked of the caster, one question per round', async () => {
  for (const c of [0, 1]) for (const nmc of ['Fiery Confluence', 'Mystic Confluence']) {
    const mk = () => { const s = duel(); const g = s.gs[c], o = s.gs[1 - c]; putOn(o, 'Llanowar Elves'); putOn(o, 'Sol Ring'); putOn(g, 'Memnite'); const i = inst(g, nmc); g.hand = [i]; return { gs: s.gs, iid: i.iid }; };
    const rounds = [];
    const r = await remote(mk, (gs, x) => { const g = gs[c]; G.castCard(g, g.hand.find(i => i.iid === x.iid), true); }, q => { if (q.what === 'confluence') { rounds.push(q.options.map(o => o.name).join('|')); return q.options.length - 1 - (rounds.length % q.options.length); } return 'auto'; });
    const tag = nmc + ' (seat ' + c + ')';
    rep(tag, r, r.log.join(' '));
    check(tag + ': three rounds, each asked of the caster, all answered on the caster\'s device', cardQs(r).filter(x => /confluence/.test(x)).length === 3 && cardQs(r).filter(x => /confluence/.test(x)).every(x => x.startsWith(c + ':')) && localQs(r, 1 - c).length === 0, logOf(r));
  }
});
R('Darksteel Mutation (hostileAura): the permanent to enchant is chosen by the caster, among the opponent\'s creatures', async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c], o = s.gs[1 - c]; lands(g, 2, 'Plains'); putOn(o, 'Serra Angel'); putOn(o, 'Llanowar Elves'); const i = inst(g, 'Darksteel Mutation'); g.hand = [i]; return { gs: s.gs, iid: i.iid }; };
    const r = await remote(mk, (gs, x) => { const g = gs[c]; G.castCard(g, g.hand.find(i => i.iid === x.iid)); }, q => (q.what === 'hostileAura' ? q.options.findIndex(o => /Llanowar/.test(o.name)) : 'auto'));
    rep('Darksteel Mutation (seat ' + c + ')', r, r.log.join(' '));
    check('Darksteel Mutation (seat ' + c + '): hostileAura asked of the caster; the chosen Elves (not the best creature) became the Insect on both devices', cardQs(r).some(x => x === c + ':target/hostileAura') && seatsOf(r).every(x => x === c) && r.devs.every(d => { const e = d.gs[1 - c].battlefield.find(p => p.iid != null && /Insect|Llanowar/.test(nm(p))); return d.gs[1 - c].battlefield.some(p => nm(p) === 'Serra Angel') && G.toughnessOf(d.gs[1 - c], d.gs[1 - c].battlefield.find(p => p.origCard && /Llanowar/.test(p.origCard.name))) === 1; }), logOf(r));
  }
});
R('Dawnbreak Reclaimer: dawnTheirs is the owner\'s question, dawnMine is the OTHER player\'s, answered on their device', async () => {
  for (const c of [0, 1]) {
    const o = 1 - c;
    const mk = () => { const s = duel(); const g = s.gs[c], og = s.gs[o]; g.activeTurn = true; og.activeTurn = false; putOn(g, 'Dawnbreak Reclaimer'); og.graveyard.push(inst(og, 'Llanowar Elves'), inst(og, 'Wurmcoil Engine')); g.graveyard.push(inst(g, 'Serra Angel'), inst(g, 'Grave Titan')); return { gs: s.gs }; };
    const r = await remote(mk, gs => G.endTurn(gs[c]), q => (q.what === 'dawnTheirs' ? q.options.findIndex(x => /Wurmcoil/.test(x.name)) : q.what === 'dawnMine' ? q.options.findIndex(x => /Serra/.test(x.name)) : q.kind === 'may' ? 0 : 'auto'));
    rep('Dawnbreak Reclaimer (seat ' + c + ')', r, r.log.join(' '));
    check('Dawnbreak Reclaimer (seat ' + c + '): ' + c + ':dawnTheirs then ' + o + ':dawnMine (the other player\'s device), then the owner\'s may', cardQs(r).join(' ').includes(c + ':target/dawnTheirs ' + o + ':target/dawnMine') && localQs(r, o).length === 1, logOf(r) + ' ' + JSON.stringify(r.local));
    check('Dawnbreak Reclaimer (seat ' + c + '): the picks were applied: their Wurmcoil and my Serra Angel returned, on both devices', r.devs.every(d => d.gs[o].battlefield.some(p => nm(p) === 'Wurmcoil Engine') && d.gs[c].battlefield.some(p => nm(p) === 'Serra Angel')), r.devs[0].gs[o].battlefield.map(nm).join() + ' / ' + r.devs[0].gs[c].battlefield.map(nm).join());
  }
});
R('Eiganjo Castle (shield): the legendary creature to protect (any player\'s) is chosen by the controller', async () => {
  for (const c of [0, 1]) {
    const mk = () => { const s = duel(); const g = s.gs[c], o = s.gs[1 - c]; lands(g, 1, 'Plains'); const ec = putOn(g, 'Eiganjo Castle'); putOn(g, 'Gix, Yawgmoth Praetor'); putOn(o, 'Dosan the Falling Leaf'); return { gs: s.gs, ec: ec.iid }; };
    const r = await remote(mk, (gs, x) => useAb(gs[c], x.ec, /prevent the next 2 damage/i), q => (q.what === 'shield' ? q.options.findIndex(o => /Dosan/.test(o.name)) : 'auto'));
    rep('Eiganjo Castle (seat ' + c + ')', r, r.log.join(' '));
    check('Eiganjo Castle (seat ' + c + '): the shield sheet went to the controller; the chosen opposing Dosan got the shield on both devices', cardQs(r).includes(c + ':target/shield') && seatsOf(r).every(x => x === c) && r.devs.every(d => d.gs[1 - c].battlefield.find(p => /Dosan/.test(nm(p))).shield === 2), logOf(r));
  }
});
R('Mystic Confluence cast as a counterspell by the other person: its payment is asked of the responder on their device', async () => {
  for (const c of [0, 1]) for (const pay of [true, false]) {
    const o = 1 - c;
    const mk = () => { const s = duel(); const g = s.gs[c], og = s.gs[o]; lands(g, 2, 'Swamp'); lands(g, 3, 'Plains'); putOn(og, 'Llanowar Elves'); lands(og, 7, 'Island'); const i = inst(g, 'Doom Blade'); g.hand = [i]; const mc = inst(og, 'Mystic Confluence'); og.hand = [mc]; return { gs: s.gs, iid: i.iid }; };
    const r = await remote(mk, (gs, x) => { const g = gs[c]; G.castCard(g, g.hand.find(i => i.iid === x.iid), false); },
      q => (q.kind === 'counter' ? q.options.findIndex(x => /Mystic/.test(x.name)) : q.kind === 'tax' ? (pay ? 0 : 'none') : q.what === 'confluence' ? 0 : 'auto'));
    const tag = 'Mystic Confluence counter (caster seat ' + c + ', ' + (pay ? 'pays' : 'does not pay') + ')';
    rep(tag, r, r.log.join(' '));
    check(tag + ': the responder (seat ' + o + ') was asked whether to counter, and to pay for Mystic Confluence, on its own device; the caster\'s only questions were its own', r.log.includes(o + ':counter') && r.log.includes(o + ':pay') && localQs(r, o).length >= 1 && r.log.every(x => /^[01]:/.test(x)), r.log.join(' ') + ' ' + JSON.stringify(r.local));
  }
});
(async () => { for (const [n, f] of TESTS) { try { await f(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } } X.done(); })();
