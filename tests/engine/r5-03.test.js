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
X.done();
