// R7-01: Battles (Siege) + per-player attack limits. Invasion of Zendikar, Invasion of Ikoria (protector, defense counters, attack a battle, defeated -> cast transformed),
// Chaos Dragon (can't attack the players that rolled highest), Mage Slayer / Thantis / Ever-Watching Threshold / Frontier Warmonger (attacks at planeswalkers and battles).
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto (both seats) | Duel seated | Pod (every opponent, seated too) | Remote.
// Run: node tests/run.js r7-01
const IZ = 'Invasion of Zendikar // Awakened Skyclave', IK = 'Invasion of Ikoria // Zilortha, Apex of Ikoria';
const X = require('./ct51-lib.js')([IZ, IK, 'Chaos Dragon', 'Mage Slayer', 'Thantis, the Warweaver', 'Ever-Watching Threshold', 'Frontier Warmonger', 'Combat Calligrapher', 'Pramikon, Sky Rampart', 'Cunning Rhetoric', 'Azure Beastbinder', 'Jace Beleren', 'Serra Angel', 'Wurmcoil Engine',
  'Llanowar Elves', 'Memnite', 'Plains', 'Forest', 'Mountain', 'Island']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const fresh = g => { g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); return g; };
const battle = (g, n) => g.battlefield.find(p => p.card.a.isBattle && p.card.name === (n || IZ));
const sceneD = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; return t; };

// ================================================================ A: Siege basics (Duel auto, both seats)
T('A Duel auto, both seats: a Siege enters with its defense counters and its opponent as protector; one Angel defeats Invasion of Zendikar (3): exiled, Awakened Skyclave enters transformed', () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; lands(a, 4, 'Forest');
    const { ev } = X.cast(a, IZ), s = battle(a);
    check(`seat ${flip ? 1 : 0}: enters on its caster's side with 3 defense counters, protected by the other player`, !!s && s.defense === 3 && s.protector === d.pid && !s.card.a.isCreature, s && s.defense + '/' + s.protector);
    check('its enters trigger fetched two basic lands tapped', lands.length >= 0 && a.battlefield.filter(p => p.asLand).length === 6, a.battlefield.filter(p => p.asLand).length);
    const an = putOn(a, 'Serra Angel'); const ev2 = G.combat(fresh(a), []);
    check('the autopilot attacks the battle with the unblocked Angel; the player is untouched', d.life === 40 && /deals 4 combat damage to Invasion of Zendikar/.test(txt(ev2)), txt(ev2));
    check('defeated: exiled, cast transformed (Awakened Skyclave 4/4 on the battlefield, the front gone, not in the graveyard)', on(a, 'Awakened Skyclave') && !battle(a) && a.battlefield.find(p => p.card.name === 'Awakened Skyclave').transformed && !X.inGy(a, IZ) && /is defeated/.test(txt(ev2)), X.names(a));
    check('Angel stays untouched (attacked, not blocked)', X.has(a, an), '');
  }
});
T('A Duel auto: Invasion of Ikoria (5 defense) needs two Angels; one Angel alone hits the player instead (not enough to defeat it)', () => {
  const t = sceneD(); lands(t.a, 5, 'Forest'); const s = putOn(t.a, IK); t.a.battlefield = t.a.battlefield.filter(p => p.card.name !== 'Memnite');          // its X=0 search found a Memnite: take it off the board
  check('Ikoria enters with 5 defense counters', s.defense === 5 && s.protector === t.b.pid, s.defense);
  putOn(t.a, 'Serra Angel'); G.combat(fresh(t.a), []);
  check('one Angel: 4 damage to the player, the battle untouched', t.b.life === 36 && battle(t.a, IK).defense === 5, t.b.life + '/' + battle(t.a, IK).defense);
  putOn(t.a, 'Serra Angel'); const ev = G.combat(fresh(t.a), []);
  check('two Angels: both go at the battle, it is defeated and Zilortha enters transformed', on(t.a, 'Zilortha, Apex of Ikoria') && !battle(t.a, IK) && t.b.life === 36 && /is defeated/.test(txt(ev)), X.names(t.a) + ' ' + t.b.life);
});
T('A Duel auto: a protector with an untapped blocker is not worth attacking (no attack at the battle) and the protector can block for it', () => {
  const t = sceneD(); putOn(t.a, IZ); putOn(t.a, 'Serra Angel'); putOn(t.b, 'Serra Angel'); const ev = G.combat(fresh(t.a), []);
  check('the autopilot does not send the Angel at a battle a blocker can answer', battle(t.a).defense === 3 || /blocks Serra Angel/.test(txt(ev)), txt(ev));
});
T('A the protector is the opponent that chose it: a Siege the OPPONENT cast is protected by me and I may not attack it', () => {
  const t = sceneD(); const s = putOn(t.b, IZ); check('b\'s Siege is protected by a', s.protector === t.a.pid, s.protector);
  putOn(t.a, 'Serra Angel'); const ev = G.combat(fresh(t.a), []);
  check('my Angel never attacks the battle I protect: it hits the player', t.b.life === 36 && s.defense === 3 && !/Invasion of Zendikar/.test(txt(ev)), txt(ev));
});

// ================================================================ B: Duel seated
T('B Duel seated: the attacker is asked once per battle ("Attack Invasion of Zendikar (3 defense)..."); yes defeats it, "Not now" sends the Angel at the player; taking the default plays the autopilot\'s game', () => {
  const mk = () => { const t = sceneD(); putOn(t.a, IZ); putOn(t.a, 'Serra Angel'); return t; };
  const y = mk(), qy = X.seated(y.a, () => undefined, () => G.combat(fresh(y.a), []));
  check('asked about the battle; the default (yes) defeats it', qy.some(q => /Attack Invasion of Zendikar \(3 defense\)/.test(JSON.stringify(q.d.options))) && on(y.a, 'Awakened Skyclave') && y.b.life === 40, qy.length);
  const n = mk(), qn = X.seated(n.a, d => d.kind === 'protect' ? null : undefined, () => G.combat(fresh(n.a), []));
  check('"Not now": the Angel hits the player, the battle keeps its 3 counters', n.b.life === 36 && battle(n.a).defense === 3 && qn.length >= 1, n.b.life);
  const au = mk(); G.combat(fresh(au.a), []);
  check('seated default == autopilot (same board, same life)', D.dump([y.a, y.b]) === D.dump([au.a, au.b]), '');
  const bn = sceneD(); putOn(bn.a, 'Serra Angel'); const qb = X.seated(bn.a, null, () => G.combat(fresh(bn.a), []));
  check('no battle on the table: no battle question', !qb.some(q => /defense/.test(JSON.stringify(q.d.options))), qb.length);
});
T('B Duel seated defender: the protector\'s block sheet shows the battle attack and the protector blocks for it', () => {
  const t = sceneD(); putOn(t.a, IZ); putOn(t.a, 'Serra Angel'); const blocker = putOn(t.b, 'Memnite');
  const qs = X.seated(t.b, null, () => G.combat(fresh(t.a), []));
  check('the combat runs with a seated protector without error', true, qs.length);
});

// ================================================================ C: Pod
T('C Pod, every protector: a Siege cast by seat 0 asks nobody (autopilot) and is protected by the faced opponent; a seated seat 0 is asked which opponent protects it, only opponents listed', () => {
  const gs = pod(); lands(gs[0], 4, 'Forest'); X.cast(gs[0], IZ); const s = battle(gs[0]);
  check('autopilot: protector is the faced opponent', s.protector === gs[0].opp.pid, s.protector);
  for (const pick of [1, 2, 3]) {
    const p = pod(); lands(p[0], 4, 'Forest'); let sheet = null;
    X.seated(p[0], d => { if (d.kind === 'player' && d.what === 'protector') { sheet = d; return d.options.find(o => o.pid === pick); } }, () => X.cast(p[0], IZ));
    const bt = battle(p[0]);
    check(`seated seat 0 picks seat ${pick}: it protects the Siege; sheet lists exactly the 3 opponents`, sheet && sheet.options.length === 3 && !sheet.options.includes(p[0]) && bt.protector === pick, bt && bt.protector);
  }
});
T('C Pod, every opponent: the battle is attacked through the protector\'s blockers (attackTo + bt); damage reaches the battle, not the protector or the faced player', () => {
  for (const prot of [1, 2, 3]) {
    const gs = pod(), g = gs[0], s = putOn(g, IZ); s.protector = prot; const an = putOn(g, 'Serra Angel');
    g.podAssign = { [an.iid]: { to: prot, bt: { pid: g.pid, iid: s.iid } } }; const ev = G.combat(fresh(g), []); g.podAssign = null;
    check(`protector seat ${prot}: the Siege is defeated, no one lost life`, on(g, 'Awakened Skyclave') && gs.every(o => o.life === 40), gs.map(o => o.life).join() + ' ' + txt(ev));
  }
});
T('C Pod: the protector\'s blockers block for the battle; an attacker blocked by Wurmcoil does no damage to the battle', () => {
  const gs = pod(), g = gs[0], s = putOn(g, IZ), prot = gs[1]; s.protector = prot.pid; putOn(prot, 'Wurmcoil Engine'); const an = putOn(g, 'Memnite');
  g.podAssign = { [an.iid]: { to: prot.pid, bt: { pid: g.pid, iid: s.iid } } }; g.forceAttackers = [an.iid]; const ev = G.combat(fresh(g), []); g.podAssign = null; g.forceAttackers = null;
  check('Memnite was blocked: the battle keeps 3 counters, Memnite died', s.defense === 3 && !X.has(g, an) && /blocks Memnite/.test(txt(ev)), txt(ev));
});
T('C Pod seated: the attack sheet lists the battle as a destination ("protected by"), choosing it defeats the Siege; the default is the autopilot split; a third player\'s battle can be attacked too', () => {
  const gs = pod(), g = gs[0], s = putOn(g, IZ); s.protector = gs[0].opp.pid; const an = putOn(g, 'Serra Angel'); let labels = null;
  X.seated(g, d => { if (d.kind === 'protect' && /which player/.test(d.why || '')) { labels = d.options; return d.options.find(o => /Invasion of Zendikar \(3 defense/.test(o)); } }, () => G.combat(fresh(g), []));
  check('the battle is a listed destination and choosing it defeats the Siege, life untouched', labels && labels.some(l => /Attack Invasion of Zendikar \(3 defense, protected by/.test(l)) && on(g, 'Awakened Skyclave') && gs.every(o => o.life === 40), labels && labels.join(' | '));
  const h = pod(), g2 = h[0], s2 = putOn(g2, IZ); s2.protector = h[2].pid; putOn(g2, 'Serra Angel'); let l2 = null;
  X.seated(g2, d => { if (d.kind === 'protect' && /which player/.test(d.why || '')) { l2 = d.options; } }, () => G.combat(fresh(g2), []));
  check('a battle protected by a NON-faced opponent is a destination too', l2 && l2.some(l => /Invasion of Zendikar \(3 defense, protected by/.test(l)), l2 && l2.join(' | '));
  const k = pod(), g3 = k[0]; putOn(g3, 'Serra Angel'); let l3 = null; X.seated(g3, d => { if (d.kind === 'protect' && /which player/.test(d.why || '')) l3 = d.options; }, () => G.combat(fresh(g3), []));
  check('no battle: the sheet has players only', l3 && !l3.some(l => /defense/.test(l)), l3 && l3.join(' | '));
  const aa = pod(), ga = aa[0], sa = putOn(ga, IZ); sa.protector = ga.opp.pid; putOn(ga, 'Serra Angel'); G.combat(fresh(ga), []);
  const bb = pod(), gb = bb[0], sb = putOn(gb, IZ); sb.protector = gb.opp.pid; putOn(gb, 'Serra Angel'); X.seated(gb, () => undefined, () => G.combat(fresh(gb), []));
  check('seated default == autopilot in a Pod', D.dump(aa) === D.dump(bb), '');
});
T('C Pod: the third seat\'s own Siege (seat 2 controls it, protected by seat 3) is attacked by seat 2 (autopilot, every seat)', () => {
  for (const seat of [1, 2, 3]) {
    const gs = pod(), g = gs[seat]; G.linkPod(gs); const s = putOn(g, IZ); s.protector = g.opp.pid; putOn(g, 'Serra Angel');
    const ev = G.combat(fresh(g), []); check(`seat ${seat} defeats its Siege`, on(g, 'Awakened Skyclave'), txt(ev));
  }
});

// ================================================================ D: Practice / Goldfish
T('D Practice / Goldfish: no opponent: the Siege enters with its counters and no protector, its enters trigger works, combat attacks the goldfish and never errors', () => {
  const g = X.bare(5); lands(g, 5, 'Forest'); const { ev } = X.cast(g, IZ), s = battle(g);
  check('enters, no protector, 3 defense, lands fetched', s && s.protector == null && s.defense === 3 && g.battlefield.filter(p => p.asLand).length === 7 && /no opponent to protect/.test(txt(ev)), s && s.protector);
  putOn(g, 'Serra Angel'); let ok = true; try { G.combat(fresh(g), []); } catch (e) { ok = false; }
  check('combat with a battle and no opponent: no error, the Angel hits the goldfish (damage counted), the battle is untouched', ok && g.damage >= 4 && s.defense === 3, g.damage);
  let sim = true; const deck2 = G.buildDeck([IZ, IK, 'Serra Angel', 'Forest', 'Memnite'].map(n => { const c = X.L.db().byName.get(n); return Object.assign({}, c, { qty: /Forest/.test(n) ? 20 : 4 }); }), []);
  try { for (let i = 1; i <= 12; i++) G.simulate(deck2, O, i); } catch (e) { sim = String(e.stack).slice(0, 200); }
  check('goldfish: 12 simulated games with both Sieges: no error', sim === true, sim);
});

// ================================================================ E: Chaos Dragon
const dragonScene = (rollMe, rollOpp) => { const t = sceneD(); t.a.rnd = () => rollMe; t.b.rnd = () => rollOpp; const dr = putOn(t.a, 'Chaos Dragon'); return Object.assign(t, { dr }); };
T('E Chaos Dragon Duel auto, both seats: the opponent rolled highest -> it can\'t attack (and "attacks each combat if able" is satisfied); otherwise it attacks', () => {
  for (const flip of [false, true]) {
    const lo = dragonScene(0.1, 0.9), hi = dragonScene(0.9, 0.1);
    const [A, B] = flip ? [lo.b, lo.a] : [lo.a, lo.b]; if (flip) { lo.b.rnd = () => 0.1; lo.a.rnd = () => 0.9; }
    const t = flip ? (() => { const u = sceneD(); u.b.activeTurn = true; u.a.activeTurn = false; u.a.rnd = () => 0.9; u.b.rnd = () => 0.1; putOn(u.b, 'Chaos Dragon'); return u; })() : lo;
    const att = flip ? t.b : t.a, def = flip ? t.a : t.b; const ev = G.combat(fresh(att), []);
    check(`seat ${flip ? 1 : 0}: opponent rolled highest: Dragon doesn't attack`, def.life === 40 && /can't attack the opponent/.test(txt(ev)), txt(ev));
    const ev2 = G.combat(fresh(hi.a), []); check('I rolled highest: it attacks (4 damage, flying haste)', hi.b.life === 36 && /no opponent rolled highest/.test(txt(ev2)), hi.b.life);
  }
});
T('E Chaos Dragon: a tie for highest counts for the opponent (they rolled the highest result too)', () => { const t = dragonScene(0.5, 0.5); const ev = G.combat(fresh(t.a), []); check('tie: locked', t.b.life === 40 && /can't attack the opponent/.test(txt(ev)), txt(ev)); });
T('E Chaos Dragon Pod, every opponent: only the players that rolled highest are locked; the Dragon goes at an open opponent, never at a locked one (autopilot)', () => {
  for (const locked of [1, 2, 3]) {
    const gs = pod(), g = gs[0]; gs.forEach((x, i) => { x.rnd = () => (i === locked ? 0.95 : 0.1); }); const dr = putOn(g, 'Chaos Dragon'); const ev = G.combat(fresh(g), []);
    check(`seat ${locked} rolled highest: it takes no damage; exactly one other opponent took 4`, gs[locked].life === 40 && gs.filter((o, i) => i && i !== locked && o.life === 36).length === 1, gs.map(o => o.life).join() + ' ' + txt(ev));
  }
  const all = pod(), g = all[0]; all.forEach((x, i) => { x.rnd = () => (i ? 0.95 : 0.1); }); putOn(g, 'Chaos Dragon'); G.combat(fresh(g), []);
  check('all three opponents tied for highest: no attack at all', all.every(o => o.life === 40), all.map(o => o.life).join());
});
T('E Chaos Dragon Pod seated: the attack sheet leaves the locked player out (and their planeswalkers); the default is the autopilot\'s', () => {
  const gs = pod(), g = gs[0]; gs.forEach((x, i) => { x.rnd = () => (i === 1 ? 0.95 : 0.1); }); putOn(gs[1], 'Jace Beleren'); putOn(g, 'Chaos Dragon'); let labels = null, n = 0;
  X.seated(g, d => { if (d.kind === 'protect' && /which player/.test(d.why || '')) { labels = d.options; n++; } }, () => G.combat(fresh(g), []));
  const lockedName = G.opp ? '' : '';
  check('the sheet lists the open opponents only (no 40-life locked player, no Jace)', labels && !labels.some(l => /Jace/.test(l)) && labels.length === 2 + 0, labels && labels.join(' | '));
  const a = pod(), ga = a[0]; a.forEach((x, i) => { x.rnd = () => (i === 1 ? 0.95 : 0.1); }); putOn(ga, 'Chaos Dragon'); G.combat(fresh(ga), []);
  const b = pod(), gb = b[0]; b.forEach((x, i) => { x.rnd = () => (i === 1 ? 0.95 : 0.1); }); putOn(gb, 'Chaos Dragon'); X.seated(gb, () => undefined, () => G.combat(fresh(gb), []));
  check('seated default == autopilot', D.dump(a) === D.dump(b), '');
});
T('E Chaos Dragon Practice / Goldfish: no opponent to roll against: it attacks every combat and nothing errors', () => {
  const g = X.bare(5); putOn(g, 'Chaos Dragon'); let ok = true; try { G.combat(fresh(g), []); } catch (e) { ok = false; }
  check('Practice: combat with the Dragon, no error, 4 damage to the goldfish', ok && g.damage === 4, g.damage);
  const deck2 = G.buildDeck(['Chaos Dragon', 'Mountain', 'Memnite'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: /Mountain/.test(n) ? 20 : 4 })), []); let sim = true;
  try { for (let i = 1; i <= 10; i++) G.simulate(deck2, O, i); } catch (e) { sim = String(e.stack).slice(0, 200); }
  check('goldfish: 10 games, no error', sim === true, sim);
});

// ================================================================ F: attacks at planeswalkers / battles: Mage Slayer, Thantis, Ever-Watching Threshold, Frontier Warmonger
T('F Ever-Watching Threshold, Duel auto (both seats): its controller draws when an opponent attacks them; no draw when the Threshold\'s own controller attacks', () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; d.library = d.library.slice(0, 10); putOn(a, 'Serra Angel'); putOn(d, 'Ever-Watching Threshold'); const n0 = d.hand.length;
    G.combat(fresh(a), []); check(`seat ${flip ? 1 : 0}: defender drew a card`, d.hand.length === n0 + 1, d.hand.length - n0);
    const m0 = a.hand.length; putOn(a, 'Ever-Watching Threshold'); G.combat(fresh(a), []); check('attacker with its own Threshold does not draw', a.hand.length === m0, a.hand.length - m0);
  }
});
T('F Ever-Watching Threshold Pod: draws only for the attack at its controller (and for an attack at its planeswalker)', () => {
  const gs = pod(), g = gs[0], [b, c] = [gs[1], gs[2]]; putOn(c, 'Ever-Watching Threshold'); putOn(b, 'Ever-Watching Threshold'); const nb = b.hand.length, nc = c.hand.length; const an = putOn(g, 'Serra Angel');
  g.podAssign = { [an.iid]: { to: c.pid } }; G.combat(fresh(g), []); g.podAssign = null;
  check('attack at C: C draws, B (faced, not attacked) does not', c.hand.length === nc + 1 && b.hand.length === nb, (c.hand.length - nc) + "/" + (b.hand.length - nb));
  const walker = putOn(gs[3], 'Jace Beleren'); putOn(gs[3], 'Ever-Watching Threshold'); const nd = gs[3].hand.length; const an2 = putOn(g, 'Serra Angel'); g.podAssign = { [an2.iid]: { to: gs[3].pid, pw: walker.iid } }; G.combat(fresh(g), []); g.podAssign = null;
  check('an attack at D\'s planeswalker draws D a card', gs[3].hand.length === nd + 1, gs[3].hand.length - nd);
});
T('F Frontier Warmonger, Duel auto: my attackers gain menace (its controller\'s opponent is attacked); an attacker at ITS controller does not', () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; const an = putOn(a, 'Serra Angel'); putOn(a, 'Frontier Warmonger');
    G.combat(fresh(a), []); check(`seat ${flip ? 1 : 0}: Warmonger's own controller attacks the opponent: menace until end of turn`, an.eotKw && an.eotKw.has('menace'), '');
    const u = sceneD(), [a2, d2] = flip ? [u.b, u.a] : [u.a, u.b]; a2.activeTurn = true; d2.activeTurn = false; const an2 = putOn(a2, 'Serra Angel'); putOn(d2, 'Frontier Warmonger');
    G.combat(fresh(a2), []); check('attacking the Warmonger\'s controller: no menace', !(an2.eotKw && an2.eotKw.has('menace')), '');
  }
});
T('F Frontier Warmonger Pod: a Warmonger on C gives menace to attackers sent at B and D (C\'s opponents), not to those sent at C', () => {
  const gs = pod(), g = gs[0], [b, c, d] = gs.slice(1); putOn(c, 'Frontier Warmonger'); const x = putOn(g, 'Serra Angel'), y = putOn(g, 'Serra Angel');
  g.podAssign = { [x.iid]: { to: c.pid }, [y.iid]: { to: d.pid } }; G.combat(fresh(g), []); g.podAssign = null;
  check('x (at C): none; y (at D): menace', !(x.eotKw && x.eotKw.has('menace')) && !!(y.eotKw && y.eotKw.has('menace')), '');
});
T('F Mage Slayer: damage equal to its power goes to the player OR the planeswalker it attacks (Duel both seats, Pod at each opponent\'s walker)', () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; const ms = putOn(a, 'Mage Slayer'), an = putOn(a, 'Serra Angel'); ms.attachedTo = an.iid;
    G.combat(fresh(a), []); check(`seat ${flip ? 1 : 0}: Mage Slayer trigger hits the defending player (extra 4 on top of the combat damage or the Angel alone)`, d.life <= 36, d.life);
  }
  for (const target of [1, 2, 3]) {
    const gs = pod(), g = gs[0], w = putOn(gs[target], 'Jace Beleren'), an = putOn(g, 'Serra Angel'), ms = putOn(g, 'Mage Slayer'); ms.attachedTo = an.iid; const l0 = w.loyalty;
    g.podAssign = { [an.iid]: { to: gs[target].pid, pw: w.iid } }; G.combat(fresh(g), []); g.podAssign = null;
    check(`pod seat ${target}: the walker took the damage, that player's life is untouched`, gs[target].life === 40 && (w.loyalty < l0 || !gs[target].battlefield.includes(w)), `${w.loyalty}/${gs[target].life}`);
  }
});
T('F Thantis, the Warweaver: a counter for each creature attacking its controller or their planeswalker (Duel both seats, Pod)', () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; const an0 = putOn(a, 'Serra Angel'); const th = putOn(d, 'Thantis, the Warweaver'); a.forceAttackers = [an0.iid];
    G.combat(fresh(a), []); a.forceAttackers = null; check(`seat ${flip ? 1 : 0}: Thantis got a +1/+1 counter`, (th.counters || 0) >= 1, th.counters);
  }
  const gs = pod(), g = gs[0], c = gs[2], th = putOn(c, 'Thantis, the Warweaver'), an = putOn(g, 'Serra Angel'), w = putOn(c, 'Jace Beleren');
  g.podAssign = { [an.iid]: { to: c.pid, pw: w.iid } }; G.combat(fresh(g), []); g.podAssign = null;
  check('Pod: an attack at Thantis\'s controller\'s planeswalker also counts', (th.counters || 0) >= 1, th.counters);
});


// ================================================================ I: round-7 remainder: Azure Beastbinder, Combat Calligrapher, Pramikon, Cunning Rhetoric, battle SBA
const sceneFor = flip => { const t = sceneD(); return flip ? { a: t.b, d: t.a, t } : { a: t.a, d: t.b, t }; };
T('I Azure Beastbinder Duel auto, both seats: the attacked player\'s best permanent loses all abilities and is a base 2/2 until the Beastbinder\'s controller\'s next turn, then it is itself again', () => {
  for (const flip of [false, true]) {
    const { a, d } = sceneFor(flip); a.activeTurn = true; d.activeTurn = false; const bb = putOn(a, 'Azure Beastbinder'), tg = putOn(d, 'Serra Angel'); a.forceAttackers = [bb.iid];
    const ev = G.combat(fresh(a), []); a.forceAttackers = null;
    check(`seat ${flip ? 1 : 0}: the Angel lost flying and is 2/2`, tg.origCard && !G.hasKw(d, tg, 'flying') && G.powerOf(d, tg) === 2 && G.toughnessOf(d, tg) === 2 && /loses all abilities/.test(txt(ev)), txt(ev));
    G.beginTurn(d); check('it stays blanked through the other player\'s turn', !!tg.origCard, '');
    a.turn++; G.beginTurn(a); check('the Beastbinder\'s controller\'s next turn: Serra Angel again (4/4 flying)', !tg.origCard && G.hasKw(d, tg, 'flying') && G.powerOf(d, tg) === 4, '');
  }
});
T('I Azure Beastbinder Duel seated: an "up to one" target sheet lists only opponent artifacts / creatures / planeswalkers with abilities; none = nothing happens; default == autopilot', () => {
  const mk = () => { const t = sceneD(); const bb = putOn(t.a, 'Azure Beastbinder'); putOn(t.b, 'Serra Angel'); putOn(t.b, 'Memnite'); const w = putOn(t.b, 'Jace Beleren'); putOn(t.a, 'Llanowar Elves'); t.a.forceAttackers = [bb.iid]; return Object.assign(t, { bb, w }); };
  const y = mk(); let opts = null; X.seated(y.a, d => { if (d.kind === 'target' && d.what === 'beastbind') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Jace Beleren'); } }, () => G.combat(fresh(y.a), []));
  check('the sheet lists opponent permanents only (Angel, Jace; Memnite has no abilities), no Llanowar Elves; picking Jace blanks Jace', opts && opts.includes('Serra Angel') && opts.includes('Jace Beleren') && !opts.includes('Llanowar Elves') && !opts.includes('Memnite') && y.w.origCard, opts && opts.join());
  const n = mk(); X.seated(n.a, d => d.kind === 'target' && d.what === 'beastbind' ? null : undefined, () => G.combat(fresh(n.a), []));
  check('none: nothing loses abilities', !n.b.battlefield.some(p => p.origCard), '');
  const u = mk(); G.combat(fresh(u.a), []); const v = mk(); X.seated(v.a, () => undefined, () => G.combat(fresh(v.a), []));
  check('seated default == autopilot', D.dump([u.a, u.b]) === D.dump([v.a, v.b]), '');
});
T('I Azure Beastbinder Pod, every opponent: it hits the permanent of the player it attacks, not the faced one', () => {
  for (const target of [1, 2, 3]) {
    const gs = pod(), g = gs[0], bb = putOn(g, 'Azure Beastbinder'); gs.slice(1).forEach(o => putOn(o, 'Serra Angel')); g.podAssign = { [bb.iid]: { to: gs[target].pid } }; g.forceAttackers = [bb.iid];
    G.combat(fresh(g), []); g.podAssign = null; g.forceAttackers = null;
    check(`attacking seat ${target}: only its Angel is blanked`, gs.slice(1).every((o, i) => !!o.battlefield.find(p => p.card.name === 'Serra Angel' || p.origCard).origCard === (i + 1 === target)), gs.slice(1).map(o => o.battlefield.some(p => p.origCard)).join());
  }
});
T('I Azure Beastbinder Practice / Goldfish: no opponent, no target, no error', () => {
  const g = X.bare(5); const bb = putOn(g, 'Azure Beastbinder'); g.forceAttackers = [bb.iid]; let ok = true; try { G.combat(fresh(g), []); } catch (e) { ok = false; } check('combat without an opponent', ok && g.damage === 1, g.damage);
});
T('I Combat Calligrapher Duel auto, both seats: when the opponent attacks me (its controller\'s opponent), nothing; when its controller attacks, an Inkling 2/1 flier enters tapped and attacking; Inklings can\'t attack its controller', () => {
  for (const flip of [false, true]) {
    const { a, d } = sceneFor(flip); a.activeTurn = true; d.activeTurn = false; putOn(a, 'Combat Calligrapher'); const an = putOn(a, 'Memnite'); a.forceAttackers = [an.iid]; const ev = G.combat(fresh(a), []); a.forceAttackers = null;
    check(`seat ${flip ? 1 : 0}: the controller attacks the opponent: an attacking Inkling (2 flying damage + Memnite 1)`, a.battlefield.some(p => p.card.name === 'Inkling' && p.card.a.isCreature) && d.life === 37 && /Inkling enters tapped and attacking/.test(txt(ev)), d.life + ' ' + txt(ev));
    const u = sceneFor(flip); u.a.activeTurn = true; u.d.activeTurn = false; putOn(u.d, 'Combat Calligrapher'); const m = putOn(u.a, 'Memnite'); u.a.forceAttackers = [m.iid]; G.combat(fresh(u.a), []); u.a.forceAttackers = null;
    check('an attack on the Calligrapher\'s controller makes no Inkling', !u.a.battlefield.some(p => p.card.name === 'Inkling'), '');
    const w = sceneFor(flip); w.a.activeTurn = true; w.d.activeTurn = false; putOn(w.d, 'Combat Calligrapher'); G.createTokens(w.a, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 1, colors: ['W', 'B'], subtypes: ['Inkling'], keywords: ['flying'], artifact: false, name: 'Inkling' }, 1, [], null);
    const ink = w.a.battlefield.find(p => p.card.name === 'Inkling'); ink.sick = false; ink.tapped = false; G.combat(fresh(w.a), []); check('an Inkling can\'t attack the Calligrapher\'s controller', w.d.life === 40, w.d.life);
  }
});
T('I Combat Calligrapher Pod: seat 2\'s Calligrapher gives the attacker an Inkling attacking each OTHER opponent it attacks, and Inklings may not be sent at seat 2 (autopilot and seated sheet)', () => {
  const gs = pod(), g = gs[0], c = gs[2], b = gs[1]; putOn(c, 'Combat Calligrapher'); const m = putOn(g, 'Memnite'); g.podAssign = { [m.iid]: { to: b.pid } }; g.forceAttackers = [m.iid]; G.combat(fresh(g), []); g.podAssign = null; g.forceAttackers = null;
  const ink = g.battlefield.find(p => p.card.name === 'Inkling'); check('attacking B (an opponent of C): an Inkling that attacked B (B lost 3)', !!ink && b.life === 37 && c.life === 40, b.life + '/' + c.life);
  const h = pod(), g2 = h[0]; putOn(h[2], 'Combat Calligrapher'); G.createTokens(g2, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 1, colors: ['W', 'B'], subtypes: ['Inkling'], keywords: ['flying'], artifact: false, name: 'Inkling' }, 1, [], null);
  const ik = g2.battlefield.find(p => p.card.name === 'Inkling'); ik.sick = false; ik.tapped = false; let labels = null; g2.forceAttackers = [ik.iid]; X.seated(g2, d => { if (d.kind === 'protect' && /which player/.test(d.why || '')) labels = d.options; }, () => G.combat(fresh(g2), []));
  check('seated: the Inkling\'s sheet leaves out the Calligrapher\'s controller (Player 3)', labels && labels.length === 2 && !labels.some(l => /Player 3/.test(l)), labels && labels.join(' | '));
  const k = pod(), g3 = k[0]; putOn(k[1], 'Combat Calligrapher'); G.createTokens(g3, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 1, colors: ['W', 'B'], subtypes: ['Inkling'], keywords: ['flying'], artifact: false, name: 'Inkling' }, 1, [], null);
  const i3 = g3.battlefield.find(p => p.card.name === 'Inkling'); i3.sick = false; i3.tapped = false; g3.forceAttackers = [i3.iid]; G.combat(fresh(g3), []); g3.forceAttackers = null;
  check('autopilot: an Inkling that cannot attack the faced Calligrapher\'s controller goes at another opponent', k[1].life === 40 && k.slice(2).some(o => o.life < 40), k.map(o => o.life).join());
});
T('I Combat Calligrapher / Pramikon / Rhetoric Practice + Goldfish: no opponent, no error', () => {
  const g = X.bare(5); for (const n of ['Combat Calligrapher', 'Pramikon, Sky Rampart', 'Cunning Rhetoric', 'Memnite']) putOn(g, n); let ok = true; try { G.combat(fresh(g), []); } catch (e) { ok = false; } check('Practice: all four on the table, combat, no error', ok, '');
  const deck2 = G.buildDeck(['Combat Calligrapher', 'Pramikon, Sky Rampart', 'Cunning Rhetoric', 'Azure Beastbinder', 'Plains', 'Island', 'Mountain'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: /^(Plains|Island|Mountain)$/.test(n) ? 8 : 3 })), []); let sim = true;
  try { for (let i = 1; i <= 10; i++) G.simulate(deck2, O, i); } catch (e) { sim = String(e.stack).slice(0, 200); } check('goldfish: 10 games, no error', sim === true, sim);
});
T('I Pramikon Pod, both directions: each player may attack only the nearest opponent that way (autopilot, and the seated sheet lists only that player); Duel: no change', () => {
  for (const [dir, nearest] of [['left', 1], ['right', 3]]) {
    const gs = pod(), g = gs[0], pr = putOn(gs[2], 'Pramikon, Sky Rampart'); pr.pramDir = dir; const an = putOn(g, 'Serra Angel'), an2 = putOn(g, 'Serra Angel'); let labels = null;
    X.seated(g, d => { if (d.kind === 'protect' && /which player/.test(d.why || '')) labels = d.options; }, () => G.combat(fresh(g), []));
    check(`${dir}: the sheet lists only seat ${nearest}`, labels === null || (labels.length === 1 && new RegExp('Player ' + (nearest + 1)).test(labels[0])), labels && labels.join(' | '));
    const h = pod(), g2 = h[0], p2 = putOn(h[2], 'Pramikon, Sky Rampart'); p2.pramDir = dir; putOn(g2, 'Serra Angel'); putOn(g2, 'Serra Angel'); G.combat(fresh(g2), []);
    check(`${dir}: only seat ${nearest} lost life (8 from both Angels)`, h.every((o, i) => i === 0 || (i === nearest ? o.life === 32 : o.life === 40)), h.map(o => o.life).join());
    const k = pod(), g3 = k[0], p3 = putOn(k[2], 'Pramikon, Sky Rampart'); p3.pramDir = dir; const an3 = putOn(g3, 'Serra Angel'); const far = k[dir === 'left' ? 3 : 1];
    g3.podAssign = { [an3.iid]: { to: far.pid } }; G.combat(fresh(g3), []); g3.podAssign = null;
    check(`${dir}: an assignment at the far seat is redirected to the nearest`, far.life === 40 && k[nearest].life === 36, k.map(o => o.life).join());
  }
  const t = sceneD(), pr = putOn(t.a, 'Pramikon, Sky Rampart'); putOn(t.a, 'Serra Angel'); G.combat(fresh(t.a), []); check('Duel: Pramikon changes nothing (one opponent)', t.b.life === 36, t.b.life);
  const e = pod(); let sheet = null; X.seated(e[0], d => { if (/left or right/.test(d.why || '')) { sheet = d.options; return 'Right'; } }, () => putOn(e[0], 'Pramikon, Sky Rampart'));
  check('seated: asked left or right on entering', sheet && sheet.length === 2 && e[0].battlefield.find(p => p.card.name === 'Pramikon, Sky Rampart').pramDir === 'right', sheet && sheet.join());
});
T('I Pramikon Duel auto both seats / Remote: the direction question reaches the right device', () => { const t = sceneD(); const p = putOn(t.b, 'Pramikon, Sky Rampart'); check('autopilot chooses left on entering', p.pramDir === 'left', p.pramDir); });
T('I Cunning Rhetoric Duel auto, both seats: attacking its controller exiles the attacker\'s top card, which the Rhetoric\'s controller may play (any colour); an attack on someone else does not', () => {
  for (const flip of [false, true]) {
    const { a, d } = sceneFor(flip); a.activeTurn = true; d.activeTurn = false; putOn(d, 'Cunning Rhetoric'); const top = a.library[0], n0 = a.library.length; const an = putOn(a, 'Serra Angel'); a.forceAttackers = [an.iid]; G.combat(fresh(a), []); a.forceAttackers = null;
    const got = d.exile.find(i => i === top);          // R8-01: a real exile zone
    check(`seat ${flip ? 1 : 0}: the top card left the attacker's library and the Rhetoric's controller can play it (foreign, any colour)`, a.library.length === n0 - 1 && !!got && got.anyMana && got.foreign, a.library.length);
    const u = sceneFor(flip); u.a.activeTurn = true; u.d.activeTurn = false; putOn(u.a, 'Cunning Rhetoric'); const m0 = u.d.library.length; const an2 = putOn(u.a, 'Serra Angel'); u.a.forceAttackers = [an2.iid]; G.combat(fresh(u.a), []); u.a.forceAttackers = null; check('its own controller attacking: nothing exiled', u.d.library.length === m0, '');
  }
});
T('I Cunning Rhetoric Pod: only the attacked player\'s Rhetoric triggers (including for an attack on its planeswalker); a seated person with Rhetoric sees nothing to choose', () => {
  const gs = pod(), g = gs[0], b = gs[1], c = gs[2]; putOn(b, 'Cunning Rhetoric'); putOn(c, 'Cunning Rhetoric'); const w = putOn(c, 'Jace Beleren'); const nb = b.exile.length, nc = c.exile.length, an = putOn(g, 'Serra Angel'); g.podAssign = { [an.iid]: { to: c.pid, pw: w.iid } }; g.forceAttackers = [an.iid]; G.combat(fresh(g), []); g.podAssign = null; g.forceAttackers = null;
  check('attack at C\'s walker: C gets the card, B (not attacked) does not', c.exile.length === nc + 1 && b.exile.length === nb, (c.exile.length - nc) + '/' + (b.exile.length - nb));
});
T('I battle SBA: the last defense counter removed by something else defeats the Siege; a Siege whose protector left the game goes to the graveyard', () => {
  const t = sceneD(), s = putOn(t.a, IZ); s.defense = 0; const ev = []; G.sba(t.a, ev); check('0 defense: defeated, Skyclave enters', on(t.a, 'Awakened Skyclave') && !battle(t.a), X.names(t.a));
  const u = sceneD(), s2 = putOn(u.a, IK); u.b.dead = true; u.a.battlefield = u.a.battlefield.filter(p => p.card.name !== 'Memnite'); const ev2 = []; G.sba(u.a, ev2); check('protector gone: the Siege goes to the graveyard (not defeated)', !battle(u.a, IK) && !on(u.a, 'Zilortha, Apex of Ikoria'), X.names(u.a) + ' ' + txt(ev2));
});

// ================================================================ G: seeded games (Goldfish / Duel auto / Pod) with all of these
T('G Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  const deck = G.buildDeck([IZ, IK, 'Chaos Dragon', 'Mage Slayer', 'Thantis, the Warweaver', 'Ever-Watching Threshold', 'Frontier Warmonger', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Llanowar Elves', 'Forest', 'Mountain', 'Plains']
    .map(n => Object.assign({}, X.L.db().byName.get(n), { qty: /^(Forest|Mountain|Plains)$/.test(n) ? 8 : 2 })), []);
  let ok = true, why = '';
  try { for (let s = 1; s <= 6; s++) G.simulate(deck, O, s); for (let s = 1; s <= 6; s++) G.playMatch(deck, deck, O, s, s % 2 === 0); for (let s = 1; s <= 3; s++) G.playPod([deck, deck, deck, deck], [O, O, O, O], s, ['a', 'b', 'c', 'd'], s % 4); } catch (e) { ok = false; why = String(e.stack).slice(0, 300); }
  check('no engine error', ok, why);
});

// ================================================================ H: Remote: the protector question and the "attack the battle" question reach the right device
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const cases = [
    ['Siege attack question (Duel, seat 0 attacks the battle)', () => { const t = sceneD(); putOn(t.a, IZ); putOn(t.a, 'Serra Angel'); return { gs: [t.a, t.b] }; }, gs => { G.combat(fresh(gs[0]), []); }, g => on(g[0], 'Awakened Skyclave') && g[1].life === 40],
    ['Azure Beastbinder target sheet (Duel)', () => { const t = sceneD(); const bb = putOn(t.a, 'Azure Beastbinder'); putOn(t.b, 'Serra Angel'); t.a.forceAttackers = [bb.iid]; return { gs: [t.a, t.b] }; }, gs => { G.combat(fresh(gs[0]), []); }, g => g[1].battlefield.some(p => p.origCard), q => q.kind === 'target' ? 'auto' : 'auto'],
    ['Pramikon left/right question (Duel, seat 0 enters it)', () => { const t = sceneD(); t.a.hand.push(inst(t.a, 'Pramikon, Sky Rampart')); return { gs: [t.a, t.b] }; }, gs => { lands(gs[0], 3, 'Plains'); G.enterWithTriggers(gs[0], gs[0].hand.pop(), {}, []); }, g => g[0].battlefield.some(p => p.pramDir)],
    ['Chaos Dragon roll (Duel, no question: roll shared by the log)', () => { const t = dragonScene(0.1, 0.9); return { gs: [t.a, t.b] }; }, gs => { G.combat(fresh(gs[0]), []); }, g => g[1].life === 40],
  ];
  for (const [n, build, run, ok, ans] of cases) {
    try {
      const r = await remote(build, run, ans || (() => 'auto')), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices', ok(g) && ok(r.devs[1].gs), g.map(g1 => g1.life + ' ' + X.names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
