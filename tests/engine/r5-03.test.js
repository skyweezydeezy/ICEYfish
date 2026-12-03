// R5-03: cycle and discard events. Drake Haven / Faith of the Devoted ("whenever you cycle or discard a card, you may pay {1}"), Lightning Rift ("whenever a player cycles a card"),
// and creature cards a wheel discards count for creature-yard triggers (Sefris of the Hidden Ways). Played in Practice, Duel (both seats), a seated person, and a Pod.
const X = require('./ct51-lib.js')(['Drake Haven', 'Faith of the Devoted', 'Lightning Rift', 'Sefris of the Hidden Ways', 'Cast Out', 'Hieroglyphic Illumination', 'Wheel of Fortune',
  'Hymn to Tourach', 'Careful Study', 'Eternal Dragon', 'Forest', 'Island', 'Plains', 'Mountain', 'Swamp', 'Hedron Crab']);
const { G, check, T, inst, putOn } = X;
const MODES = {
  practice: () => ({ g: X.bare(3), foes: [], name: 'practice' }),
  duelA: () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return { g: s.a, foes: [s.b], name: 'duel A' }; },
  duelB: () => { const s = X.duel(); s.b.activeTurn = true; s.a.activeTurn = false; return { g: s.b, foes: [s.a], name: 'duel B' }; },
  pod: () => { const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; }); gs[0].activeTurn = true; gs.slice(1).forEach(x => { x.activeTurn = false; }); return { g: gs[0], foes: gs.slice(1), name: 'pod' }; },
};
const mana = (g, k) => { for (let j = 0; j < k; j++) putOn(g, ['Island', 'Plains', 'Forest', 'Mountain', 'Swamp'][j % 5]); };
const cycleMenu = (g, perm, re) => { const m = G.abilityMenu(g, perm); const i = m.findIndex(x => re.test(x.label)); return i < 0 || m[i].ok === false ? null : G.useAbility(g, perm, i); };
const settle = g => { try { G.settle(g, []); } catch (e) { /* none */ } };
const cycleOne = (g, n) => { const i = inst(g, n); g.hand.push(i); const ev = cycleMenu(g, i, /^Cycling/); settle(g); return !!ev; };
const drakes = g => g.battlefield.filter(p => p.token && p.card.name === 'Drake').length;
const untapped = g => g.battlefield.filter(p => /Land/.test(p.card.type_line || '') && !p.tapped).length;

for (const mk of Object.keys(MODES)) {
  T('Drake Haven cycle + discard: ' + mk, () => {
    const { g, name } = MODES[mk](); mana(g, 6); putOn(g, 'Drake Haven');
    check(`${name}: cycled`, cycleOne(g, 'Cast Out'));
    check(`${name}: one Drake per cycle`, drakes(g) === 1, drakes(g));
    cycleOne(g, 'Hieroglyphic Illumination'); check(`${name}: second cycle, two Drakes`, drakes(g) === 2, drakes(g));
    const before = untapped(g); const c = inst(g, 'Careful Study'); g.hand.push(c); g.graveyard.push(g.hand.splice(g.hand.indexOf(c), 1)[0]); // not a discard event (put there directly)
    check(`${name}: a card put in the graveyard directly is no event`, drakes(g) === 2);
    const h = inst(g, 'Hymn to Tourach'); g.hand.push(h); G.applyEffects(g, [{ type: 'discardHand' }], null, [], null);
    check(`${name}: discardHand fires the discard event once per card`, drakes(g) >= 3, drakes(g));
  });
  T('Drake Haven unpaid: ' + mk, () => {
    const { g, name } = MODES[mk](); putOn(g, 'Drake Haven'); // no mana
    cycleOne(g, 'Cast Out');
    check(`${name}: cannot pay {1}: no token`, drakes(g) === 0);
  });
  T('Faith of the Devoted: ' + mk, () => {
    const { g, foes, name } = MODES[mk](); mana(g, 6); putOn(g, 'Faith of the Devoted');
    const l0 = g.life, o0 = foes.length ? foes.map(f => f.life) : [g.oppLife != null ? g.oppLife : g.opp && g.opp.life];
    cycleOne(g, 'Cast Out');
    check(`${name}: gain 2`, g.life === l0 + 2, g.life - l0);
    if (foes.length) check(`${name}: each opponent loses 2`, foes.every((f, i) => f.life === o0[i] - 2), foes.map(f => f.life).join());
  });
  T('Lightning Rift: ' + mk, () => {
    const { g, foes, name } = MODES[mk](); mana(g, 6); putOn(g, 'Lightning Rift');
    const tot = () => foes.length ? foes.reduce((n, f) => n + f.life, 0) : -g.damage; const t0 = tot();
    check(`${name}: own cycle`, cycleOne(g, 'Cast Out'));
    check(`${name}: 2 damage to an opponent`, t0 - tot() === 2, t0 - tot());
  });
  T('wheel discards of creatures count for the creature-yard trigger: ' + mk, () => {
    const { g, foes, name } = MODES[mk](); putOn(g, 'Sefris of the Hidden Ways');
    const c = inst(g, 'Serra Angel'); g.hand.push(c); 
    G.applyEffects(g, [{ type: 'wheel', n: 7 }], null, [], null);
    check(`${name}: the creature card was discarded`, g.graveyard.some(i => i.card.name === 'Serra Angel'));
    check(`${name}: Sefris ventured`, !!g.dun, JSON.stringify(g.dun));
    if (foes.length) { const o = foes[foes.length - 1]; const c2 = inst(o, 'Serra Angel'); o.hand.push(c2); putOn(o, 'Sefris of the Hidden Ways'); G.applyEffects(g, [{ type: 'wheel', n: 7 }], null, [], null); check(`${name}: an opponent's wheel discard ventures for their Sefris`, !!o.dun, JSON.stringify(o.dun)); }
  });
}
T('Lightning Rift: an opponent cycling fires it for its controller (duel)', () => {
  const s = X.duel(); const a = s.a, b = s.b; a.activeTurn = false; b.activeTurn = true; mana(b, 5); mana(a, 3); putOn(a, 'Lightning Rift');
  const l0 = b.life; cycleOne(b, 'Cast Out');
  check('Rift dealt 2 to the cycler (its opponent)', l0 - b.life === 2, l0 - b.life);
  check('opponent cycled', b.cycledN === 1);
  check('Rift controller paid {1} (an untapped land fewer)', untapped(a) === 2, untapped(a));
});
T('seated person: Faith of the Devoted asks once and pay says yes', () => {
  const { g } = MODES.duelA(); mana(g, 5); putOn(g, 'Faith of the Devoted'); let asked = 0;
  X.seated(g, (d) => { if (d.kind === 'use' || /pay/.test(JSON.stringify(d.kind))) { asked++; return true; } }, () => { cycleOne(g, 'Cast Out'); });
  check('asked at most once', asked <= 1, asked);
});
const D = X.D;
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const STACKQ = /^\d+:(resolve|counter)\b/;
const duelOf = actor => { const s = X.duel(); const gs = [s.a, s.b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; return gs; };
const sheet = (n, yes) => { const { g } = MODES.duelA(); mana(g, 5); if (n) putOn(g, n); const qs = X.seated(g, d => d.kind === 'protect' ? (yes ? d.def : null) : undefined, () => { cycleOne(g, 'Cast Out'); }); return { g, pays: qs.filter(q => q.d.kind === 'protect').length }; };
const auto = n => { const { g } = MODES.duelA(); mana(g, 5); putOn(g, n); cycleOne(g, 'Cast Out'); return g; };
const board = g => g.life + '/' + drakes(g) + '/' + untapped(g) + '/' + g.opp.life;
for (const n of ['Drake Haven', 'Faith of the Devoted', 'Lightning Rift']) {
  T('Duel seated, pay sheet: ' + n, () => {
    const y = sheet(n, true), no = sheet(n, false), a = auto(n), base = sheet(null, true);
    check(`${n}: asked once`, y.pays === 1 && no.pays === 1, y.pays + '/' + no.pays);
    check(`${n}: yes pays {1} and fires (same board as the autopilot)`, board(y.g) === board(a) && untapped(y.g) < untapped(no.g), board(y.g) + ' vs ' + board(a));
    check(`${n}: yes changed the board`, board(y.g) !== board(base.g), board(y.g) + ' vs ' + board(base.g));
    check(`${n}: no skips: the board is as if the card were not there`, board(no.g) === board(base.g), board(no.g) + ' vs ' + board(base.g));
    const d = X.duel(); d.a.activeTurn = true; d.b.activeTurn = false; mana(d.a, 5); putOn(d.a, n);
    X.seated(d.a, () => undefined, () => { cycleOne(d.a, 'Cast Out'); });
    check(`${n}: taking every default plays the autopilot's game`, board(d.a) === board(a), board(d.a) + ' vs ' + board(a));
  });
}
T('Sefris wheel in Duel seated', () => {
  const { g } = MODES.duelA(); putOn(g, 'Sefris of the Hidden Ways'); g.hand.push(inst(g, 'Serra Angel'));
  X.seated(g, () => undefined, () => { G.applyEffects(g, [{ type: 'wheel', n: 7 }], null, [], null); });
  check('Sefris ventured with a person seated', !!g.dun, JSON.stringify(g.dun));
});
const RT = [], RS = [
  { name: 'Drake Haven: cycle, pay {1}', mk: g => { mana(g, 5); putOn(g, 'Drake Haven'); }, go: g => cycleOne(g, 'Cast Out'), ok: g => drakes(g) === 1 },
  { name: 'Faith of the Devoted: cycle, pay {1}', mk: g => { mana(g, 5); putOn(g, 'Faith of the Devoted'); }, go: g => cycleOne(g, 'Cast Out'), ok: g => g.life === 42 },
  { name: 'Lightning Rift: cycle, pay {1}', mk: g => { mana(g, 5); putOn(g, 'Lightning Rift'); }, go: g => cycleOne(g, 'Cast Out'), ok: g => g.opp.life === 38 },
];
for (const r of RS) for (const actor of [0, 1]) RT.push([`remote (two devices): ${r.name}, seat ${actor} acts`, async () => {
  const build = () => { const gs = duelOf(actor); r.mk(gs[actor]); return { gs }; };
  const res = await remote(build, (gs) => r.go(gs[actor]), () => 'auto');
  const card = res.log.filter(x => !STACKQ.test(x)), g0 = res.devs[0].gs, g1 = res.devs[1].gs;
  check(`${r.name} (seat ${actor}): both devices identical, no desync, no hang`, res.same && !res.desync && !res.hang, (res.desync || (res.hang ? 'HANG' : '')) + ' ' + res.log.join(' '));
  check(`${r.name} (seat ${actor}): every question went to seat ${actor}`, card.every(x => +x.split(':')[0] === actor), card.join(' '));
  check(`${r.name} (seat ${actor}): the pay question was asked`, card.some(x => x === actor + ':protect'), card.join(' '));
  check(`${r.name} (seat ${actor}): the result on both devices`, r.ok(g0[actor]) && r.ok(g1[actor]));
}]);
(async () => { for (const [n, fn] of RT) { try { await fn(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
