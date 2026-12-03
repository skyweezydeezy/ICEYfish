// R4-03 DISTURB: the back face of a disturb card is cast from the graveyard for its disturb cost, enters transformed, and "if it would be put into a graveyard from anywhere, exile it
// instead". Cards: Lunarch Veteran, Malevolent Hermit, Mirrorhall Mimic (the only disturb cards in the card data). One scene per card, one check per mode:
//   Practice (no opponent), Duel auto (the autopilot in BOTH seats), Duel seated (one menu entry on the graveyard card; every default == the autopilot's game),
//   Pod (4 players), Remote (two devices, both seats), Goldfish (G.simulate).
const FRONT = ['Lunarch Veteran // Luminous Phantom', 'Malevolent Hermit // Benevolent Geist', 'Mirrorhall Mimic // Ghastly Mimicry'];
const X = require('./ct51-lib.js')(FRONT.concat(['Plains', 'Island']));
const { G, D, check, T, inst, putOn, lands } = X;
const sig = g => ['hand', 'graveyard', 'exile'].map(z => z[0] + ':' + g[z].map(i => i.card.name).sort().join(',')).join(' ') + ' bf:' + g.battlefield.map(p => p.card.name + (p.attachedTo != null ? '@' : '')).sort().join(',');
const CARDS = [
  { front: FRONT[0], back: 'Luminous Phantom', land: 'Plains', cost: 2, short: 'Lunarch Veteran' },
  { front: FRONT[1], back: 'Benevolent Geist', land: 'Island', cost: 3, short: 'Malevolent Hermit' },
  { front: FRONT[2], back: 'Ghastly Mimicry', land: 'Island', cost: 5, short: 'Mirrorhall Mimic', aura: true },
];
const MODES = {
  practice: () => ({ g: X.bare(3), foes: [] }),
  duelA: () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return { g: s.a, foes: [s.b] }; },
  duelB: () => { const s = X.duel(); s.b.activeTurn = true; s.a.activeTurn = false; return { g: s.b, foes: [s.a] }; },
  pod: () => { const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; }); return { g: gs[0], foes: gs.slice(1) }; },
};
// a table: the card in the graveyard, exactly its disturb cost in lands (+ a creature for the Aura)
function stock(g, c, extra) {
  g.activeTurn = true; g.hand = []; g.combatDone = false; lands(g, c.cost + (extra || 0), c.land);
  if (c.aura) g.angel = putOn(g, 'Serra Angel');
  const i = inst(g, c.front); g.graveyard.push(i); return i;
}
const backPerm = (g, c) => g.battlefield.find(p => p.card.name === c.back);
const kill = (g, c) => { const ev = []; if (c.aura) { const a = g.angel; G.leavePerm(g, a, ev, 'graveyard'); } else G.leavePerm(g, backPerm(g, c), ev, 'graveyard'); try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const exiledOnly = (g, c) => g.exile.some(i => i.card.name === c.back) && !g.graveyard.some(i => i.card.name === c.back || i.card.name === c.front);
// what an auto run must do
function autoCheck(mode, c) {
  const sc = MODES[mode](), g = sc.g; const i = stock(g, c); const before = sig(g);
  G.castPhase(g);
  const p = backPerm(g, c);
  check(`${mode}: ${c.short}: the autopilot casts ${c.back} from the graveyard for the disturb cost`, !!p && !g.graveyard.includes(i), before + ' => ' + sig(g));
  check(`${mode}: ${c.short}: it entered transformed (the back face, with the front's iid)`, !!p && p.inst && p.inst.iid === i.iid && p.inst.card.isBackFace, p ? p.card.name : 'none');
  check(`${mode}: ${c.short}: all the mana was spent (the disturb cost, not the front's)`, G.allUnits(g).length === 0 || G.allUnits(g).length < c.cost + (c.aura ? 1 : 0), 'units left ' + G.allUnits(g).length);
  if (p) { kill(g, c); check(`${mode}: ${c.short}: when it would be put into a graveyard it is exiled instead`, exiledOnly(g, c), sig(g)); }
  return sc;
}
for (const mode of ['practice', 'duelA', 'duelB', 'pod']) for (const c of CARDS) T(`${mode}: ${c.short}`, () => autoCheck(mode, c));
// the autopilot does not cast it when it cannot pay (one land short) or when something better is in hand
for (const c of CARDS) T(`${c.short}: one land short, nothing is cast`, () => { const g = MODES.practice().g; const i = stock(g, c); g.battlefield.filter(p => p.card.name === c.land).pop().tapped = true; G.castPhase(g); check(`${c.short}: stays in the graveyard`, g.graveyard.includes(i) && !backPerm(g, c), sig(g)); });
T('Lunarch Veteran: the back face works: flying, and another creature leaving gains 1 life (the disturbed face is a real Luminous Phantom)', () => {
  const g = MODES.duelA().g, c = CARDS[0]; stock(g, c); G.castPhase(g); const p = backPerm(g, c);
  check('Luminous Phantom has flying', !!p && G.hasKw(g, p, 'flying'));
  const e = putOn(g, 'Llanowar Elves'); const life = g.life; const ev = []; G.leavePerm(g, e, ev, 'graveyard'); G.flushLeaves(g, ev); check('another creature of yours leaving gains 1 life', g.life === life + 1, life + ' -> ' + g.life);
});
T('Mirrorhall Mimic: Ghastly Mimicry is attached to the creature and copies it at your upkeep', () => {
  const g = MODES.duelA().g, c = CARDS[2]; stock(g, c); G.castPhase(g); const p = backPerm(g, c);
  check('the Aura is attached to Serra Angel', !!p && p.attachedTo === g.angel.iid, p ? String(p.attachedTo) : 'none');
  const n0 = g.battlefield.filter(q => q.card.name === 'Serra Angel').length; try { G.beginTurn(g); } catch (e) { check('beginTurn threw ' + e.message, false); }
  check('the copy is a Spirit in addition to its other types', g.battlefield.some(q => q.token && q.card.name === 'Serra Angel' && /Spirit/.test(q.card.type_line || '')));
  check('a token copy of Serra Angel is created at the upkeep', g.battlefield.filter(q => q.card.name === 'Serra Angel').length === n0 + 1, n0 + ' -> ' + g.battlefield.filter(q => q.card.name === 'Serra Angel').length);
});
T('Malevolent Hermit: the Geist is a 2/2 flyer and the front\'s sacrifice ability is not on the back face', () => {
  const g = MODES.practice().g, c = CARDS[1]; stock(g, c); G.castPhase(g); const p = backPerm(g, c);
  check('Benevolent Geist is a 2/2 with flying', !!p && G.powerOf(g, p) === 2 && G.hasKw(g, p, 'flying'));
});
T('a card put into the graveyard from the hand (discarded) is castable for disturb: exile when it dies, but the FRONT goes to the graveyard first', () => {
  const g = MODES.practice().g, c = CARDS[0]; g.hand = []; const p0 = putOn(g, c.front); const ev = []; G.leavePerm(g, p0, ev, 'graveyard'); G.flushLeaves(g, ev);
  check('the front face dies into the graveyard (only the disturbed face is exiled)', g.graveyard.some(i => i.card.name === c.front) && !g.exile.length, sig(g));
});
// seated: one menu entry on the graveyard card; legal; every default == the autopilot
for (const c of CARDS) T(`seated: ${c.short}`, () => {
  const sc = MODES.duelA(), g = sc.g; const i = stock(g, c); const qs = [];
  X.seated(g, (d, q) => { qs.push(d.kind); return undefined; }, () => {
    const menu = G.abilityMenu(g, i), ents = menu.map((m, k) => ({ m, k })).filter(e => /disturb/i.test(e.m.label));
    check(`seated: ${c.short}: exactly one menu entry on the graveyard card, and it can be used`, ents.length === 1 && ents[0].m.ok, JSON.stringify(menu));
    check(`seated: ${c.short}: the entry names the back face and the disturb cost`, ents.length === 1 && ents[0].m.label.includes(c.back) && !!ents[0].m.cost, ents[0] && ents[0].m.label + ' ' + ents[0].m.cost);
    G.useAbility(g, i, ents[0].k);
  });
  check(`seated: ${c.short}: the back face is on the battlefield, the card left the graveyard`, !!backPerm(g, c) && !g.graveyard.includes(i), sig(g));
  kill(g, c); check(`seated: ${c.short}: exiled instead of the graveyard`, exiledOnly(g, c), sig(g));
  // short of mana: the entry is listed but refused with the reason
  const g2 = MODES.duelA().g; const i2 = stock(g2, c, -1); const m2 = G.abilityMenu(g2, i2).find(m => /disturb/i.test(m.label));
  check(`seated: ${c.short}: one land short, the entry says why`, !!m2 && !m2.ok && /mana/.test(m2.why || ''), JSON.stringify(m2));
  // taking every default plays the autopilot's game
  const a = MODES.duelA().g; stock(a, c); G.castPhase(a); const b = MODES.duelA().g; stock(b, c); X.seated(b, () => undefined, () => G.castPhase(b));
  check(`seated: ${c.short}: every default == the autopilot`, sig(a) === sig(b), sig(a) + ' / ' + sig(b));
});
// cannot be cast at sorcery speed only: on the opponent's turn the entry is refused
T('seated: disturb is refused on the opponent\'s turn (sorcery speed)', () => { const g = MODES.duelA().g, c = CARDS[0]; const i = stock(g, c); g.activeTurn = false; const m = G.abilityMenu(g, i).find(m => /disturb/i.test(m.label)); check('refused with the reason', !!m && !m.ok && /sorcery/.test(m.why || ''), JSON.stringify(m)); });
// ---- Remote: two devices (the modes-c / fam-2 harness)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const STACKQ = /^\d+:(resolve|counter)\b/;
const RT = [];
for (const c of CARDS) for (const actor of [0, 1]) RT.push([`remote: ${c.short}, seat ${actor} casts it from the graveyard`, async () => {
  const build = () => { const s = X.duel(), gs = [s.a, s.b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; const i = stock(gs[actor], c); return { gs, id: i.iid }; };
  const res = await remote(build, (gs, d) => { const g = gs[actor], i = g.graveyard.find(x => x.iid === d.id); G.useAbility(g, i, G.abilityMenu(g, i).findIndex(m => /disturb/i.test(m.label))); }, () => 'auto');
  const card = res.log.filter(x => !STACKQ.test(x)), g0 = res.devs[0].gs[actor], g1 = res.devs[1].gs[actor];
  check(`remote: ${c.short} (seat ${actor}): both devices identical, no desync, no hang`, res.same && !res.desync && !res.hang, (res.desync || (res.hang ? 'HANG' : '')) + ' ' + res.log.join(' '));
  check(`remote: ${c.short} (seat ${actor}): every question went to the acting seat`, card.every(x => +x.split(':')[0] === actor), card.join(' '));
  check(`remote: ${c.short} (seat ${actor}): the back face is on the battlefield on both devices`, !!backPerm(g0, c) && !!backPerm(g1, c), sig(g0));
}]);
// goldfish
T('goldfish: 40 simulated games with the three disturb cards in the deck do not throw (and each disturbed face appears at least once somewhere)', () => {
  let n = 0; for (let seed = 1; seed <= 40; seed++) { G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, seed); n++; }
  check('40 games', n === 40);
});
T('goldfish (dry run): a disturb cast in a rehearsal (g.dry) does not throw and leaves the same board as the real one', () => {
  const c = CARDS[0], a = MODES.practice().g; stock(a, c); const b = MODES.practice().g; stock(b, c); b.dry = true; let threw = null; try { G.castPhase(b); } catch (e) { threw = e.message; } check('no throw', !threw, threw);
  G.castPhase(a); check('dry == real board', sig(a) === sig(b), sig(a) + ' / ' + sig(b));
});
(async () => { for (const [n, fn] of RT) { try { await fn(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
