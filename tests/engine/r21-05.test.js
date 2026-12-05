// r21-05: Hela, Mistress of Darkness // Dark Tutor (a Vengeance half: cast only from the graveyard, then exiled; Hela's Zombie trigger once each turn) and Midgar, City of Mako // Reactor Raid (a land card's Adventure half on the a.advHalf path, no a.adventure). Every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
const HC = "Hela, Mistress of Darkness // Dark Tutor", MC = "Midgar, City of Mako // Reactor Raid";
const X = require('./ct51-lib.js')([HC, MC, "Viscera Seer"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const copies = (zone, n) => zone.filter(i => i.card.name === n).length;
const REMOTE = [];
const mkRemote = (setup, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; setup(gs[s], gs[1 - s]); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; return { gs }; };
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

// the menu entry of a card (hand or graveyard) by label; uses it and settles
const useMenu = (g, i, re) => { const m = G.abilityMenu(g, i), ix = m.findIndex(e => re.test(e.label)); if (ix < 0 || m[ix].ok === false) throw new Error('no usable entry ' + re + ': ' + JSON.stringify(m.map(e => [e.label, e.ok, e.why]))); const ev = G.useAbility(g, i, ix) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const zombies = g => g.battlefield.filter(p => p.token && /Zombie/.test(p.card.name));

// ---- Hela, Mistress of Darkness // Dark Tutor
{
  const C = HC, hela = g => { lands(g, 6, 'Swamp'); const h = putOn(g, C); g.activeTurn = true; const y = X.inst(g, C); g.graveyard.push(y); return { h, y, l0: g.life, n0: g.hand.length }; };
  const tutorOk = (g, c, w) => g.life === w.l0 - 3 && zombies(g).length === 3 && zombies(g).every(z => z.tapped) && g.exile.includes(c) && !g.graveyard.includes(c) && !g.hand.includes(c) && g.hand.length === w.n0 + 1;
  const tutorGy = (g, c, w) => g.life === w.l0 - 3 && zombies(g).length === 3 && g.exile.includes(c) && g.hand.length === w.n0 && g.graveyard.length === 1;
  const vc = (g, w) => useMenu(g, w.y, /\(vengeance\)/);
  T(`${C} [Practice]`, () => {
    const g = X.bare(3), w = hela(g); const hand = X.inst(g, C); g.hand.push(hand); const hm = G.abilityMenu(g, hand);
    check(`${C} [Practice]: in the HAND the Dark Tutor entry is refused ('only from your graveyard') and the creature is the only way to cast it`, hm.some(e => /Dark Tutor/.test(e.label) && e.ok === false && /graveyard/.test(e.why)) && !hm.some(e => /\(vengeance\)/.test(e.label)), JSON.stringify(hm.map(e => [e.label, e.ok, e.why])));
    check(`${C} [Practice]: the graveyard copy offers exactly the Vengeance cast`, G.abilityMenu(g, w.y).filter(e => e.ok !== false).map(e => e.label).join() === 'Cast Dark Tutor (vengeance)');
    vc(g, w); g.hand = g.hand.filter(i => i !== hand);
    check(`${C} [Practice]: Dark Tutor from the graveyard: you lose 3 life, a card from the library is in your hand, Hela on the battlefield makes 3 tapped 2/2 Zombies (that many), the cast card is exiled`, tutorOk(g, w.y, w), 'life ' + (g.life - w.l0) + ' zombies ' + zombies(g).length + ' hand ' + (g.hand.length - w.n0));
    const ev = []; G.applyEffects(g, [{ type: 'loseLife', n: 2 }], null, ev);
    check(`${C} [Practice]: "do this only once each turn": a second life loss the same turn makes no more Zombies`, zombies(g).length === 3, zombies(g).length);
    const g2 = X.bare(3), w2 = hela(g2); g2.activeTurn = false; G.applyEffects(g2, [{ type: 'loseLife', n: 2 }], null, []);
    check(`${C} [Practice]: life lost on an opponent's turn makes no Zombies ("during your turn")`, zombies(g2).length === 0, zombies(g2).length);
  });
  T(`${C} [goldfish]`, () => {
    const g = X.bare(5), w = hela(g); vc(g, w); check(`${C} [goldfish scene]: solo (no opponent), the Vengeance cast resolves, 3 Zombies, the card is exiled`, tutorOk(g, w.y, w));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 12 }), 800 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  const duelRun = (who) => { const s = duel(), g = who === 'a' ? s.a : s.b, o = who === 'a' ? s.b : s.a; const w = hela(g); o.activeTurn = false; putOn(o, 'Serra Angel'); vc(g, w); const ev = []; G.damageOpp(g, 4, ev, null, false, true); return { s, g, o, w }; };
  for (const who of ['a', 'b']) T(`${C} [Duel auto ${who}]`, () => {
    const { g, o, w } = duelRun(who);
    check(`${C} [Duel auto ${who}]: the Vengeance cast from the graveyard (the opponent's zones are untouched), 3 Zombies for the first loss; the opponent's 4 life lost later the same turn adds none (once each turn)`, tutorOk(g, w.y, w) && zombies(o).length === 0 && !copies(o.exile, C) && o.life === 40 - 4, 'z ' + zombies(g).length);
    const s2 = duel(), g2 = who === 'a' ? s2.a : s2.b, w2 = hela(g2); (who === 'a' ? s2.b : s2.a).activeTurn = false; G.damageOpp(g2, 4, [], null, false, true);
    check(`${C} [Duel auto ${who}]: an opponent losing 4 life on your turn makes 4 tapped Zombies ("that many")`, zombies(g2).length === 4 && zombies(g2).every(z => z.tapped), zombies(g2).length);
  });
  for (const who of ['a', 'b']) T(`${C} [Duel auto ${who} self loss]`, () => {
    const s = duel(), g = who === 'a' ? s.a : s.b, o = who === 'a' ? s.b : s.a; hela(g); o.activeTurn = false; o.life -= 3;
    check(`${C} [Duel auto ${who}]: the OPPONENT's own life loss (a shock land, Phyrexian mana: not your effect) during your turn makes 3 Zombies`, zombies(g).length === 3, zombies(g).length);
    const s2 = duel(), g2 = who === 'a' ? s2.a : s2.b, o2 = who === 'a' ? s2.b : s2.a; hela(g2); o2.activeTurn = false; g2.activeTurn = false; g2.life -= 2; o2.activeTurn = true; o2.life -= 2;
    check(`${C} [Duel auto ${who}]: a loss during the OPPONENT's turn (yours or theirs) makes none`, zombies(g2).length === 0, zombies(g2).length);
  });
  T(`${C} [Duel auto c]`, () => {          // the autopilot's own choice: a Vengeance half in the graveyard is cast from there (castPhase), once, not at low life
    const mk = life => { const s = duel(), g = s.a; lands(g, 6, 'Swamp'); g.activeTurn = true; g.landsPlayedThisTurn = 1; g.life = life; const y = X.inst(g, C); g.graveyard.push(y); return { g, y }; };
    const hi = mk(30), lo = mk(5); G.castPhase(hi.g); G.castPhase(lo.g);
    check(`${C} [Duel auto c]: with enough life the autopilot casts Dark Tutor from the graveyard (card exiled, 3 life lost); at 5 life it keeps it`, hi.g.exile.includes(hi.y) && hi.g.life === 27 && lo.g.graveyard.includes(lo.y) && lo.g.life === 5, 'hi life ' + hi.g.life + ' ex ' + hi.g.exile.length);
  });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(), w = hela(s.a); s.b.activeTurn = false; putOn(s.b, 'Serra Angel'); return { s, w }; };
    const p1 = mk(), p2 = mk(); vc(p1.s.a, p1.w); const qs = X.seated(p2.s.a, undefined, () => vc(p2.s.a, p2.w));
    check(`${C} [Duel seated] legal options: the search lists library cards and the hand-or-graveyard sheet lists exactly two options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.some(x => x.d.kind === 'search') && qs.some(x => x.d.kind === 'mode' && (x.d.options || []).length === 2) && qs.some(x => x.d.kind === 'may' && (x.d.options || []).length === 2), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.s.a, p1.s.b], [p2.s.a, p2.s.b]));
    const p3 = mk(); X.seated(p3.s.a, d => (d.kind === 'mode' ? d.options.find(o => o.mode === 'graveyard') : undefined), () => vc(p3.s.a, p3.w));
    check(`${C} [Duel seated] graveyard: choosing "graveyard" puts the found card into the graveyard, not the hand (3 Zombies, 3 life lost, the cast card exiled)`, tutorGy(p3.s.a, p3.w.y, p3.w), 'hand ' + (p3.s.a.hand.length - p3.w.n0) + ' gy ' + p3.s.a.graveyard.length);
    const p4 = mk(); X.seated(p4.s.a, d => (d.kind === 'may' ? 'no' : undefined), () => vc(p4.s.a, p4.w));
    check(`${C} [Duel seated] may: answering "no" to the Zombie question makes none (the tutor and the 3 life lost still happen)`, zombies(p4.s.a).length === 0 && p4.s.a.life === p4.w.l0 - 3 && p4.s.a.exile.includes(p4.w.y));
    const p5 = mk(); let mayN = 0; X.seated(p5.s.a, d => (d.kind === 'may' ? (mayN++ === 0 ? 'no' : 'yes') : undefined), () => { vc(p5.s.a, p5.w); G.applyEffects(p5.s.a, [{ type: 'loseLife', n: 2 }], null, []); });
    check(`${C} [Duel seated] may declined then accepted: declining the first loss (3) does not spend "once each turn"; the second loss (2) makes 2 Zombies, not 3 and not 5`, zombies(p5.s.a).length === 2 && mayN === 2, 'zombies ' + zombies(p5.s.a).length + ' asked ' + mayN);
    na(`${C} [Duel seated] Cancel`, 'Dark Tutor has no target and asks nothing at cast time: the search and the hand-or-graveyard choice are made on resolution (a non-target choice), so there is no cast-time pick to back out of');
  });
  T(`${C} [Pod]`, () => {
    for (let k = 0; k < 4; k++) { const gs = pod(); gs.forEach(x => { x.activeTurn = false; }); const g = gs[k]; const w = hela(g); const o0 = gs.filter((_, i) => i !== k).map(o => zombies(o).length + copies(o.exile, C)); vc(g, w);
      check(`${C} [Pod] seat ${k}: Dark Tutor from the graveyard in a 4-player pod: 3 Zombies for the caster only, no opponent's zones change`, tutorOk(g, w.y, w) && gs.filter((_, i) => i !== k).every((o, j) => zombies(o).length + copies(o.exile, C) === o0[j])); }
    const gq = pod(); gq.forEach(x => { x.activeTurn = false; }); hela(gq[0]); gq[1].life -= 2; gq[2].life -= 5; gq[3].life -= 4;
    check(`${C} [Pod]: three opponents lose 2, 5 and 4 life separately on your turn: each loss is its own event, the first one's amount (2) is used once, the later ones make no more`, zombies(gq[0]).length === 2 && gq.slice(1).every(o => zombies(o).length === 0), zombies(gq[0]).length);
    const gs = pod(), w = hela(gs[0]); G.damageOpp(gs[0], 3, [], null, false, true);
    check(`${C} [Pod]: 3 life lost by the opponents on your turn: 3 Zombies once (not once per opponent)`, zombies(gs[0]).length === 3, zombies(gs[0]).length);
  });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(), w = hela(gs[0]); return { gs, w }; };
    const a = mk(), b = mk(); vc(a.gs[0], a.w); const qs = X.seated(b.gs[0], undefined, () => vc(b.gs[0], b.w));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a.gs, b.gs));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (index s of the hand-or-graveyard sheet)
    try {
      let w;
      const r = await remote(() => mkRemote((g, o) => { w = hela(g); putOn(o, 'Serra Angel'); }, s), gs => { const g = gs[s], y = g.graveyard.find(i => i.card.name === C && i !== g.battlefield[0]); useMenu(g, y, /\(vengeance\)/); }, qq => qq.kind === 'mode' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : qq.kind === 'may' ? (s === 0 ? 0 : 1) : 'auto');
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the search, hand-or-graveyard and Zombie questions reach seat ${s} (the log names ${s}:search, ${s}:mode and ${s}:may), both devices end the same: ${s ? 'no' : '3'} Zombies (seat ${s} said ${s ? 'no' : 'yes'}) and the card exiled`, r.same && !r.desync && !r.hang && r.log.includes(s + ':search') && r.log.includes(s + ':mode') && r.log.includes(s + ':may') && zombies(me).length === (s ? 0 : 3) && copies(me.exile, C) === 1, 'z ' + zombies(me).length + ' same ' + r.same + ' ex ' + copies(me.exile, C) + ' ' + r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Midgar, City of Mako // Reactor Raid
{
  const C = MC, setup = (g, fodder) => { lands(g, 3, 'Swamp'); const f = fodder ? putOn(g, fodder) : null; g.activeTurn = true; const m = X.inst(g, C); g.hand.push(m); return { m, f, n0: g.hand.length }; };
  const landOk = (g, m) => g.hand.includes(m) && m.temp != null && m.permFrom === 'exile' && m.onAdv && !g.exile.includes(m) && !g.graveyard.includes(m) && !g.battlefield.some(p => p.card === m.card);
  const raid = (g, m) => useMenu(g, m, /reactor raid/i), seatedRaid = (g, m, ans) => X.seated(g, ans, () => raid(g, m));
  const sacFirst = d => (d.kind === 'sacrifice' ? d.options[0] : undefined);
  const drew = (g, w) => g.hand.length === w.n0 - 1 + 1 + 2;          // the card leaves the hand, waits on an adventure (in hand with temp), two cards drawn
  check(`${C} [data]: Reactor Raid is read through a.advHalf (the older a.adventure path is gone) and the land line reads ok`, (() => { const c = X.by(C); return !!c.a.advHalf && !c.a.adventure && c.a.advHalf.a.spellFx.some(f => f.type === 'sacDo'); })());
  T(`${C} [Practice]`, () => {
    const g = X.bare(3), w = setup(g, 'Viscera Seer'); seatedRaid(g, w.m, sacFirst);
    check(`${C} [Practice]: Reactor Raid sacrificing a creature draws two; the land waits on an adventure and is played from exile`, !w.f || (!g.battlefield.includes(w.f) && drew(g, w) && landOk(g, w.m)), 'hand ' + (g.hand.length - w.n0));
    g.landsPlayedThisTurn = 0; G.landStep(g); check(`${C} [Practice]: the land is played from exile (enters tapped) and Reactor Raid is gone from its menu`, g.battlefield.some(p => p.card.name === C && p.tapped), X.names(g));
    const h = X.bare(3), w2 = setup(h, 'Viscera Seer'); seatedRaid(h, w2.m, d => (d.kind === 'sacrifice' ? null : undefined));
    check(`${C} [Practice]: declining the sacrifice draws nothing (the land still waits on an adventure)`, h.battlefield.includes(w2.f) && h.hand.length === w2.n0 - 1 + 1 && landOk(h, w2.m));
    const k = X.bare(3), w3 = setup(k, null); seatedRaid(k, w3.m, d => (d.kind === 'sacrifice' ? d.options[0] : undefined));
    check(`${C} [Practice]: with nothing to sacrifice it asks nothing and draws nothing`, k.hand.length === w3.n0 - 1 + 1 && landOk(k, w3.m));
  });
  T(`${C} [goldfish]`, () => {
    const g = X.bare(5), w = setup(g, 'Viscera Seer'); seatedRaid(g, w.m, sacFirst); check(`${C} [goldfish scene]: solo (no opponent), Reactor Raid resolves: two cards drawn, the land on an adventure`, drew(g, w) && landOk(g, w.m));
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 12 }), 900 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  const tok = g => G.applyEffects(g, [{ type: 'token', n: 1, creature: false, artifact: true, name: 'Treasure' }], null, []);
  for (const who of ['a', 'b']) T(`${C} [Duel auto ${who}]`, () => {
    const s = duel(), g = who === 'a' ? s.a : s.b, o = who === 'a' ? s.b : s.a; o.activeTurn = false; const w = setup(g, null); tok(g); const n1 = g.battlefield.length; raid(g, w.m);
    check(`${C} [Duel auto ${who}]: the autopilot sacrifices a Treasure token for Reactor Raid and draws two; the opponent's zones are untouched`, g.battlefield.length === n1 - 1 && drew(g, w) && landOk(g, w.m) && o.hand.length === 0 + o.hand.length && !copies(o.exile, C), 'bf ' + g.battlefield.length + ' hand ' + (g.hand.length - w.n0));
    const s2 = duel(), g2 = who === 'a' ? s2.a : s2.b; (who === 'a' ? s2.b : s2.a).activeTurn = false; const w2 = setup(g2, 'Memnite'); raid(g2, w2.m);
    check(`${C} [Duel auto ${who}]: with only a real creature the autopilot keeps it (no sacrifice, no draw), as the older path did`, g2.battlefield.includes(w2.f) && g2.hand.length === w2.n0 - 1 + 1 && landOk(g2, w2.m));
  });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(), w = setup(s.a, 'Viscera Seer'); putOn(s.a, 'Llanowar Elves'); s.b.activeTurn = false; return { s, w }; };
    const p1 = mk(), p2 = mk(); raid(p1.s.a, p1.w.m); const qs = X.seated(p2.s.a, undefined, () => raid(p2.s.a, p2.w.m));
    const sq = qs.find(x => x.d.kind === 'sacrifice');
    check(`${C} [Duel seated] legal options: the sacrifice sheet lists only artifacts and creatures you control and may be declined (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && sq && sq.d.optional && (sq.d.options || []).length === 2 && sq.d.options.every(p => X.isC(p) || p.card.a.isArtifact));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.s.a, p1.s.b], [p2.s.a, p2.s.b]));
    const p3 = mk(); X.seated(p3.s.a, sacFirst, () => raid(p3.s.a, p3.w.m)); check(`${C} [Duel seated] sacrifice: choosing a creature sacrifices it and draws two`, !p3.s.a.battlefield.includes(p3.w.f) && drew(p3.s.a, p3.w) && landOk(p3.s.a, p3.w.m));
    na(`${C} [Duel seated] Cancel`, 'the sacrifice is a "you may" choice on resolution (declining is the sheet\'s Cancel: checked in [Practice]); there is no target to back out of at cast time');
  });
  T(`${C} [Pod]`, () => {
    for (let k = 0; k < 4; k++) { const gs = pod(); gs.forEach(x => { x.activeTurn = false; }); const g = gs[k], w = setup(g, 'Viscera Seer'); const o0 = gs.filter((_, i) => i !== k).map(o => o.hand.length + o.battlefield.length); seatedRaid(g, w.m, sacFirst);
      check(`${C} [Pod] seat ${k}: in a 4-player pod the caster sacrifices and draws two, the land waits on its adventure, no opponent's zones change`, drew(g, w) && landOk(g, w.m) && gs.filter((_, i) => i !== k).every((o, j) => o.hand.length + o.battlefield.length === o0[j])); }
  });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(), w = setup(gs[0], 'Viscera Seer'); putOn(gs[0], 'Llanowar Elves'); return { gs, w }; };
    const a = mk(), b = mk(); raid(a.gs[0], a.w.m); const qs = X.seated(b.gs[0], undefined, () => raid(b.gs[0], b.w.m));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a.gs, b.gs));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (index s of the sacrifice sheet)
    try {
      let w;
      const r = await remote(() => mkRemote((g, o) => { w = setup(g, 'Viscera Seer'); putOn(g, 'Llanowar Elves'); }, s), gs => { const g = gs[s]; useMenu(g, g.hand.find(i => i.card.name === C), /reactor raid/i); }, qq => qq.kind === 'sacrifice' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const me = r.devs[0].gs[s];
      check(`${C} [Remote s${s}]: the sacrifice question reaches seat ${s} (the log names ${s}:sacrifice), both devices end the same: ${s ? 'the Elves' : 'Viscera Seer'} sacrificed, two cards drawn, the land on its adventure`, r.same && !r.desync && !r.hang && r.log.includes(s + ':sacrifice') && me.battlefield.some(p => p.card.name === (s ? 'Viscera Seer' : 'Llanowar Elves')) && !me.battlefield.some(p => p.card.name === (s ? 'Llanowar Elves' : 'Viscera Seer')), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  });
}

(async () => { for (const f of REMOTE) await f(); console.log(`\nr21-05: ${X.pass()} passed, ${X.fail()} failed`); process.exit(X.fail() ? 1 : 0); })();
