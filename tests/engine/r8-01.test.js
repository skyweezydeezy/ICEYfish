// R8-01: Battles part 2. A defeated Siege's back face is CAST for real (cast triggers fire, it can be countered), Awakened Skyclave is a land in addition,
// a battle whose controller becomes its protector gets a new protector, the autopilot attacks a battle protected by a non-faced Pod opponent, and
// Cunning Rhetoric exiles into a real exile zone (a.permits, spec.ctr 'rhetoric').
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto (both seats) | Duel seated | Pod (every opponent, seated too) | Remote.
// Run: node tests/run.js r8-01
const IZ = 'Invasion of Zendikar // Awakened Skyclave', IK = 'Invasion of Ikoria // Zilortha, Apex of Ikoria', CR = 'Cunning Rhetoric';
const X = require('./ct51-lib.js')([IZ, IK, CR, 'Beast Whisperer', 'Counterspell', 'Armageddon', 'Jace Beleren', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves', 'Memnite', 'Plains', 'Forest', 'Mountain', 'Island']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const on = (g, n) => g.battlefield.some(p => p.card.name === n);
const txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach(x => { x.turn = 6; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const fresh = g => { g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); return g; };
const battle = (g, n) => g.battlefield.find(p => p.card.a.isBattle && p.card.name === (n || IZ));
const sceneD = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; return t; };
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const BACK = { [IZ]: 'Awakened Skyclave', [IK]: 'Zilortha, Apex of Ikoria' };
// a person answering the counter sheet with its first counterspell
const counterAsk = (g, log) => { g.ask = (gg, d) => { const q = D.question(gg, d); log.push({ d, q }); return d.kind === 'counter' ? d.options[0] : undefined; }; };

// ================================================================ 1. the back face is cast: cast triggers fire (Duel auto, both seats; both Sieges)
for (const FR of [IZ, IK]) T(`1 ${FR.split(' // ')[0]} Duel auto, both seats: defeated, the back face is CAST (the cast trigger of Beast Whisperer draws), then enters transformed`, () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; lands(a, 6, 'Forest');
    const s = putOn(a, FR); if (FR === IK) a.battlefield = a.battlefield.filter(p => p.card.name === FR || p.asLand);
    s.defense = 4; putOn(a, 'Beast Whisperer'); putOn(a, 'Serra Angel'); const h0 = a.hand.length, ev = G.combat(fresh(a), []);
    const np = a.battlefield.find(p => p.card.name === BACK[FR]);
    check(`seat ${flip ? 1 : 0}: ${BACK[FR]} entered transformed, front card kept`, !!np && np.transformed && np.frontCard && np.frontCard.name === FR && !battle(a, FR), X.names(a));
    check('it was CAST: "is cast transformed" in the log, Beast Whisperer drew a card, cast counted as a spell', /is cast transformed/.test(txt(ev)) && a.hand.length === h0 + 1 && (a.spellsCast || 0) >= 1, txt(ev).slice(0, 300) + ' hand ' + (a.hand.length - h0));
    check('no mana was paid (every land untapped that combat did not tap)', a.battlefield.filter(p => p.asLand && p.tapped).length === a.battlefield.filter(p => p.asLand && p.tapped && p.card.name !== BACK[FR]).length && !a.floating.length, '');
  }
});
// ================================================================ 2. it can be countered (seated person at the other seat; the autopilot does not hold counterspells for mana value 0)
T('2 Duel seated (the protector is the person): the cast back face gets the counter sheet; Counterspell counters it, the Siege card goes to the graveyard (not the back face), no Skyclave', () => {
  for (const FR of [IZ, IK]) {
    const t = sceneD(); lands(t.a, 6, 'Forest'); const s = putOn(t.a, FR); t.a.battlefield = t.a.battlefield.filter(p => p.card.name === FR || p.asLand); s.defense = 4; putOn(t.a, 'Serra Angel');
    lands(t.b, 3, 'Island'); t.b.hand.push(inst(t.b, 'Counterspell')); const log = []; counterAsk(t.b, log); let ev; try { ev = G.combat(fresh(t.a), []); } finally { t.b.ask = null; }
    const cq = log.find(x => x.d.kind === 'counter');
    check(`${FR.split(' // ')[0]}: a counter sheet was asked of the protector with Counterspell as the option`, !!cq && cq.d.options.length === 1 && cq.d.options[0].c.card.name === 'Counterspell', log.map(x => x.d.kind).join());
    check('countered: the back face is not on the battlefield, the front card is in the graveyard, the Counterspell is spent', !on(t.a, BACK[FR]) && !battle(t.a, FR) && X.inGy(t.a, FR) && !X.inHand(t.b, 'Counterspell') && /Counterspell counters/.test(txt(ev)), X.names(t.a) + ' | ' + txt(ev).slice(-160));
  }
  const u = sceneD(); lands(u.a, 6, 'Forest'); const s2 = putOn(u.a, IZ); s2.defense = 3; putOn(u.a, 'Serra Angel'); lands(u.b, 3, 'Island'); u.b.hand.push(inst(u.b, 'Counterspell')); const lg = []; u.b.ask = (gg, d) => { lg.push(d.kind); return d.kind === 'counter' ? null : undefined; };
  try { G.combat(fresh(u.a), []); } finally { u.b.ask = null; }
  check('declining the counter sheet: the Skyclave resolves', on(u.a, 'Awakened Skyclave') && X.inHand(u.b, 'Counterspell'), X.names(u.a));
});
T('2 Duel auto: the autopilot holds Counterspell for mana value 3 and up; the cast back face has mana value 0, so it resolves (R8-02 owns tryCounter0: any change is theirs)', () => {
  const u = sceneD(); lands(u.a, 6, 'Forest'); const s2 = putOn(u.a, IZ); s2.defense = 3; putOn(u.a, 'Serra Angel'); lands(u.b, 3, 'Island'); u.b.hand.push(inst(u.b, 'Counterspell'));
  G.combat(fresh(u.a), []); check('Skyclave resolves, Counterspell still in hand', on(u.a, 'Awakened Skyclave') && X.inHand(u.b, 'Counterspell'), X.names(u.a));
});
T('2 Pod: a far seat (not the faced opponent) that is a seated person can counter the cast back face; the autopilot seats do not', () => {
  for (const far of [2, 3]) {
    const gs = pod(), g = gs[0]; lands(g, 6, 'Forest'); const s = putOn(g, IZ); s.protector = g.opp.pid; s.defense = 3; putOn(g, 'Serra Angel');
    const f = gs[far]; lands(f, 3, 'Island'); f.hand.push(inst(f, 'Counterspell')); const log = []; counterAsk(f, log); try { G.combat(fresh(g), []); } finally { f.ask = null; }
    check(`far seat ${far}: asked the counter sheet, Skyclave countered, the Siege card is in its owner's graveyard`, log.some(x => x.d.kind === 'counter') && !on(g, 'Awakened Skyclave') && X.inGy(g, IZ) && !X.inHand(f, 'Counterspell'), log.map(x => x.d.kind).join() + ' ' + X.names(g));
  }
});
// ================================================================ 3. Practice + Goldfish: no opponent, nothing to counter, the back face is still cast (cast triggers), Skyclave is a land
T('3 Practice: a Siege with no opponent defeated by 0 defense: cast, Beast Whisperer draws, no error; Goldfish games with both Sieges and Rhetoric run to the end', () => {
  for (const FR of [IZ, IK]) {
    const g = X.bare(5); lands(g, 6, 'Forest'); const s = putOn(g, FR); g.battlefield = g.battlefield.filter(p => p.card.name === FR || p.asLand); putOn(g, 'Beast Whisperer'); const h0 = g.hand.length; s.defense = 0; const ev = []; G.sba(g, ev);
    check(`Practice ${FR.split(' // ')[0]}: ${BACK[FR]} on the battlefield, the cast trigger drew`, on(g, BACK[FR]) && !battle(g, FR) && g.hand.length === h0 + 1 && /is cast transformed/.test(txt(ev)), X.names(g) + ' ' + (g.hand.length - h0));
  }
  const deck = G.buildDeck([IZ, IK, CR, 'Beast Whisperer', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Forest', 'Mountain', 'Plains'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: /^(Forest|Mountain|Plains)$/.test(n) ? 8 : 2 })), []);
  let ok = true, why = ''; try { for (let s = 1; s <= 8; s++) G.simulate(deck, O, s); } catch (e) { ok = false; why = String(e.stack).slice(0, 300); } check('Goldfish: 8 seeded games, no error', ok, why);
});
// ================================================================ 4. Awakened Skyclave: a land in addition to its other types
T('4 Awakened Skyclave: a creature AND a land (asLand), vigilance + haste, taps for one mana of any colour; Armageddon destroys it; it counts as a land for mana (Duel auto, Practice)', () => {
  const t = sceneD(); lands(t.a, 4, 'Forest'); const s = putOn(t.a, IZ); s.defense = 0; G.sba(t.a, []); const sk = t.a.battlefield.find(p => p.card.name === 'Awakened Skyclave');
  check('Skyclave is on the battlefield as a land and a creature, tapped-for-mana source with five colours, untapped, not summoning sick (haste)', !!sk && sk.asLand && X.isC(sk) && sk.produce && sk.produce.colors.size === 5 && !sk.tapped, sk && JSON.stringify([sk.asLand, sk.produce && [...sk.produce.colors]]));
  const before = G.allUnits(t.a).length; sk.tapped = true; check('tapping it removes one mana source', G.allUnits(t.a).length === before - 1, before + '/' + G.allUnits(t.a).length); sk.tapped = false;
  t.a.hand.push(inst(t.a, 'Armageddon')); lands(t.a, 2, 'Plains'); const ev = []; t.a.battlefield.filter(p => p.card.name === 'Plains').forEach(p => { p.tapped = false; }); const c = G.castCard(t.a, t.a.hand.find(i => i.card.name === 'Armageddon'));
  G.flushLeaves(t.a, ev); check('Armageddon (destroy all lands) took the Skyclave too', !!c && !on(t.a, 'Awakened Skyclave') && !t.a.battlefield.some(p => p.asLand), X.names(t.a));
  const g = X.bare(7); lands(g, 3, 'Forest'); const s2 = putOn(g, IZ); s2.defense = 0; G.sba(g, []); const sk2 = g.battlefield.find(p => p.card.name === 'Awakened Skyclave'); check('Practice: also a land (no opponent)', !!sk2 && sk2.asLand && sk2.produce.colors.size === 5, '');
});
// ================================================================ 5. a battle whose protector becomes its controller gets a new protector
T('5 Duel auto, both seats: the opponent takes control of the Siege (its protector): the new controller chooses another opponent (the old controller); the Siege can still be attacked', () => {
  for (const flip of [false, true]) {
    const t = sceneD(), [a, d] = flip ? [t.b, t.a] : [t.a, t.b]; a.activeTurn = true; d.activeTurn = false; lands(a, 4, 'Forest'); const s = putOn(a, IZ);
    check(`seat ${flip ? 1 : 0}: protected by the opponent first`, s.protector === d.pid, s.protector);
    const ev = []; G.stealPerm(d, s, ev, false, a); G.sba(d, ev);
    check('after the steal: it is on the thief\'s side and its protector is the old controller, not the thief', d.battlefield.includes(s) && s.protector === a.pid && s.protector !== d.pid && /is now its protector/.test(txt(ev)), s.protector + ' ' + txt(ev));
    check('the Siege stays on the battlefield', !!battle(d), X.names(d));
  }
});
T('5 Pod, every seat as the thief: the new controller (autopilot) chooses an opponent that is not itself; a seated thief gets a protector sheet without itself', () => {
  for (const thief of [1, 2, 3]) {
    const gs = pod(), g = gs[0]; lands(g, 4, 'Forest'); const s = putOn(g, IZ); s.protector = gs[thief].pid; const ev = []; G.stealPerm(gs[thief], s, ev, false, g); G.sba(gs[thief], ev);
    check(`thief seat ${thief}: protected by someone else`, gs[thief].battlefield.includes(s) && s.protector !== gs[thief].pid && s.protector != null, s.protector);
  }
  const gs = pod(), g = gs[0]; lands(g, 4, 'Forest'); const s = putOn(g, IZ); s.protector = 2; let sheet = null;
  X.seated(gs[2], d => { if (d.kind === 'player' && d.what === 'protector') { sheet = d; return d.options.find(o => o.pid === 3); } }, () => { G.stealPerm(gs[2], s, [], false, g); G.sba(gs[2], []); });
  check('a seated thief: the sheet lists the 3 other players only and its pick (seat 3) protects', sheet && sheet.options.length === 3 && !sheet.options.includes(gs[2]) && s.protector === 3, sheet && sheet.options.map(o => o.pid).join());
});
T('5 Practice / Goldfish: no opponent, no protector to change (n/a): a Siege with protector null is left alone by SBA', () => {
  const g = X.bare(5); lands(g, 4, 'Forest'); const s = putOn(g, IZ); G.sba(g, []); check('stays, protector null', !!battle(g) && s.protector == null, '');
});
// ================================================================ 6. the autopilot attacks a battle protected by a non-faced Pod opponent
T('6 Pod, autopilot, every non-faced protector: one Angel goes at the Siege protected by that seat (attackTo + battle), defeats it, no one loses life', () => {
  for (const prot of [2, 3]) {
    const gs = pod(), g = gs[0]; lands(g, 4, 'Forest'); const s = putOn(g, IZ); s.protector = prot; const an = putOn(g, 'Serra Angel'); const faced = g.opp.pid;
    const ev = G.combat(fresh(g), []);
    check(`protector seat ${prot} (faced is ${faced}): defeated, Skyclave entered, nobody lost life`, on(g, 'Awakened Skyclave') && !battle(g) && gs.every(o => o.life === 40), gs.map(o => o.life).join() + ' ' + txt(ev).slice(0, 250));
    check('the Angel stayed alive', X.has(g, an), '');
  }
});
T('6 Pod: a protector with a big blocker is left alone, the faced player is hit instead; and when the faced player is in lethal range everything goes at them', () => {
  const gs = pod(), g = gs[0]; lands(g, 4, 'Forest'); const s = putOn(g, IZ); s.protector = 3; putOn(g, 'Serra Angel'); putOn(gs[3], 'Serra Angel'); G.combat(fresh(g), []);
  check('an Angel of the protector would block: the battle keeps its counters', s.defense === 3 && !on(g, 'Awakened Skyclave'), s.defense);
  const hs = pod(), h = hs[0]; lands(h, 4, 'Forest'); const s2 = putOn(h, IZ); s2.protector = 3; putOn(h, 'Serra Angel'); const fo = h.opp; fo.life = 3; G.combat(fresh(h), []); check('faced player at 3 life: Angel kills them, battle untouched', (fo.life <= 0 || fo.dead) && s2.defense === 3, fo.life + '/' + s2.defense);
});
T('6 Pod seated: a person who takes every default plays the autopilot\'s game (the battle protected by a far seat included)', () => {
  const mk = () => { const gs = pod(), g = gs[0]; lands(g, 4, 'Forest'); const s = putOn(g, IZ); s.protector = 3; putOn(g, 'Serra Angel'); return gs; };
  const a = mk(); G.combat(fresh(a[0]), []); const b = mk(); X.seated(b[0], () => undefined, () => G.combat(fresh(b[0]), []));
  check('seated defaults == autopilot (D.dump equal), the Siege defeated in both', D.dump(a) === D.dump(b) && on(b[0], 'Awakened Skyclave'), '');
});
T('6 Duel (no other opponent): the single-attacker rule is unchanged: an Angel alone still attacks the battle in a Duel; Practice has nothing to attack', () => {
  const t = sceneD(); lands(t.a, 4, 'Forest'); putOn(t.a, IZ); putOn(t.a, 'Serra Angel'); G.combat(fresh(t.a), []); check('Duel: defeated, no life lost', on(t.a, 'Awakened Skyclave') && t.b.life === 40, X.names(t.a));
});
// ================================================================ 7. Cunning Rhetoric: a real exile zone
const att = (a, d) => { const an = putOn(a, 'Serra Angel'); a.forceAttackers = [an.iid]; const top = a.library[0]; const ev = G.combat(fresh(a), []); a.forceAttackers = null; return { an, top, ev }; };
T('7 Cunning Rhetoric Duel auto, both seats: the attacker\'s top card goes to the Rhetoric controller\'s EXILE zone (exCtr rhetoric, any mana, foreign, owner remembered); the permission is on a.permits; an attack on someone else does nothing', () => {
  for (const flip of [false, true]) {
    const { a, d } = (() => { const t = sceneD(); return flip ? { a: t.b, d: t.a } : { a: t.a, d: t.b }; })(); a.activeTurn = true; d.activeTurn = false; const r = putOn(d, CR); const top = a.library[0], n0 = a.library.length;
    check('Rhetoric carries the exile permit', r.card.a.permits.some(s => s.zone === 'exile' && s.ctr === 'rhetoric' && s.anyMana && s.land && s.spell === 'any'), '');
    const an = putOn(a, 'Serra Angel'); a.forceAttackers = [an.iid]; G.combat(fresh(a), []); a.forceAttackers = null;
    check(`seat ${flip ? 1 : 0}: in the Rhetoric controller's exile zone, not its hand; the attacker's library lost it`, a.library.length === n0 - 1 && d.exile.includes(top) && !d.hand.includes(top) && top.exCtr === 'rhetoric' && top.exBy === d && top.foreign && top.fOwner === a && top.anyMana, a.library.length + ' ' + d.exile.length);
    check('permitMatch says its controller may play it (spell or land), the attacker may not', !!G.permitMatch(d, top, top.card.a.isLand ? 'land' : 'spell', 'exile') && !G.permitMatch(a, top, 'spell', 'exile'), '');
    const u = sceneD(); u.a.activeTurn = true; u.b.activeTurn = false; putOn(u.a, CR); const m0 = u.b.library.length; att(u.a, u.b); check('its own controller attacking: nothing exiled', u.b.library.length === m0 && !u.a.exile.some(i => i.exCtr === 'rhetoric') && !u.b.exile.some(i => i.exCtr === 'rhetoric'), '');
  }
});
T('7 Cunning Rhetoric: the controller plays the exiled card (autopilot: its turn, any colour mana; seated: a menu entry "from exile (rhetoric counter)", every question legal); the owner of a played land is the attacker', () => {
  const mk = (card) => { const t = sceneD(); const { a, d } = { a: t.a, b: t.b, d: t.b }; putOn(d, CR); lands(d, 2, 'Plains'); a.library.unshift(inst(a, card)); const top = a.library[0]; const an = putOn(a, 'Serra Angel'); a.forceAttackers = [an.iid]; G.combat(fresh(a), []); a.forceAttackers = null; return { a, d, top }; };
  const m = mk('Llanowar Elves'); d_turn(m.d); G.landStep(m.d); G.castPhase(m.d); check('autopilot (a green spell): cast with mana of any colour from Plains', !m.d.exile.includes(m.top) && (m.d.battlefield.some(p => p.inst === m.top) || m.d.graveyard.includes(m.top)), m.d.battlefield.map(p => p.card.name).join());
  const l = mk('Forest'); d_turn(l.d); l.d.landsPlayedThisTurn = 0; G.landStep(l.d); const lp = l.d.battlefield.find(p => p.inst === l.top); check('autopilot plays an exiled LAND; the attacker owns it (stolen)', !!lp && lp.owner === l.a && lp.stolen, lp && lp.owner && lp.owner.pid);
  const s = mk('Serra Angel'); d_turn(s.d); lands(s.d, 3, 'Plains'); s.d.battlefield.forEach(p => { p.tapped = false; });
  const menu = G.abilityMenu(s.d, s.d.battlefield.find(p => p.card.name === CR)), idx = menu.findIndex(it => /Cast Serra Angel from exile \(rhetoric counter\)/.test(it.label)); const qs = [];
  s.d.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let r = null; try { r = idx >= 0 && menu[idx].ok ? G.useAbility(s.d, s.d.battlefield.find(p => p.card.name === CR), idx) : null; } finally { s.d.ask = null; }
  check('a seated person: the menu entry exists and is usable, the Angel enters, every question had options', idx >= 0 && !!menu[idx].ok && !!r && s.d.battlefield.some(p => p.inst === s.top) && qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none), menu.map(i => i.label).join(' | ').slice(0, 200));
});
function d_turn(g) { g.activeTurn = true; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); }
T('7 Cunning Rhetoric Pod: only the attacked player\'s Rhetoric triggers, the card goes to THAT player\'s exile (also for an attack on its planeswalker); a seated person with Rhetoric asked nothing', () => {
  const gs = pod(), g = gs[0], b = gs[1], c = gs[2]; putOn(b, CR); putOn(c, CR); const w = putOn(c, 'Jace Beleren'); const nb = b.exile.length, nc = c.exile.length, an = putOn(g, 'Serra Angel');
  g.podAssign = { [an.iid]: { to: c.pid, pw: w.iid } }; g.forceAttackers = [an.iid]; G.combat(fresh(g), []); g.podAssign = null; g.forceAttackers = null;
  check('attack at C\'s walker: C exiles, B (not attacked) does not', c.exile.length === nc + 1 && b.exile.length === nb && c.exile[c.exile.length - 1].fOwner === g, (c.exile.length - nc) + '/' + (b.exile.length - nb));
  const hs = pod(), h = hs[0], q = hs[2]; putOn(q, CR); const an2 = putOn(h, 'Serra Angel'); let asked = []; X.seated(q, d => { asked.push(d.kind); }, () => { h.podAssign = { [an2.iid]: { to: q.pid } }; h.forceAttackers = [an2.iid]; G.combat(fresh(h), []); h.podAssign = null; h.forceAttackers = null; });
  check('a seated far seat with Rhetoric: the exile happened, no sheet for the trigger (one card, no choice)', q.exile.some(i => i.exCtr === 'rhetoric') && !asked.includes('search'), asked.join());
});
T('7 Cunning Rhetoric Practice / Goldfish: no opponent attacks (n/a), so nothing triggers; it sits on the table without error', () => {
  const g = X.bare(5); putOn(g, CR); putOn(g, 'Serra Angel'); let ok = true; try { G.combat(fresh(g), []); } catch (e) { ok = false; } check('Practice: combat with Rhetoric on the table, no error, nothing exiled', ok && !g.exile.length, '');
});

// ================================================================ follow-up (INT-R8): the three matrix gaps
T('4 Skyclave Pod: in every Pod seat (the Siege defeated by each seat) it is a land and a creature; an opponent\'s Armageddon in the Pod destroys it', () => {
  for (const seat of [0, 1, 2, 3]) {
    const gs = pod(), g = gs[seat]; lands(g, 4, 'Forest'); const s = putOn(g, IZ); s.defense = 0; G.sba(g, []); const sk = g.battlefield.find(p => p.card.name === 'Awakened Skyclave');
    check(`Pod seat ${seat}: Skyclave asLand, a creature, five colours`, !!sk && sk.asLand && X.isC(sk) && sk.produce && sk.produce.colors.size === 5, sk && sk.asLand);
  }
  const gs = pod(), g = gs[0]; lands(g, 3, 'Forest'); const s = putOn(g, IZ); s.defense = 0; G.sba(g, []);
  const o = gs[2]; lands(o, 5, 'Plains'); o.activeTurn = true; g.activeTurn = false; o.hand.push(inst(o, 'Armageddon')); o.battlefield.forEach(p => { p.tapped = false; });
  const c = G.castCard(o, o.hand.find(i => i.card.name === 'Armageddon')); G.flushLeaves(g, []); G.flushLeaves(o, []);
  check('seat 2\'s Armageddon took seat 0\'s Skyclave and every land, not only the nearest opponent\'s', !!c && !on(g, 'Awakened Skyclave') && !g.battlefield.some(p => p.asLand), X.names(g));
});
T('4 Skyclave Goldfish: in a goldfish game (G.simulate state, no opponent) a Siege defeated by SBA leaves a Skyclave with the land flag', () => {
  const deck = G.buildDeck([IZ, 'Forest', 'Mountain'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: n === IZ ? 4 : 20 })), []);
  let found = null; for (let sd = 1; sd <= 12 && !found; sd++) { const g = G.newGame(deck, O, sd); g.turn = 6; g.hand = []; g.battlefield = []; lands(g, 4, 'Forest'); const s = putOn(g, IZ); if (!s) continue; s.defense = 0; G.sba(g, []); found = g.battlefield.find(p => p.card.name === 'Awakened Skyclave'); if (found && !(g.opp == null)) found = null; }
  check('goldfish game (no opponent): Skyclave on the battlefield with asLand and produce', !!found && found.asLand && found.produce && found.produce.colors.size === 5, found && found.asLand);
});
T('5 Duel seated: a seated person in a 1v1 Duel who takes control of the Siege is asked nothing (the old controller is the only legal protector) and it protects', () => {
  const t = sceneD(); lands(t.a, 4, 'Forest'); const s = putOn(t.a, IZ); let sheet = null;
  X.seated(t.b, d => { if (d.kind === 'player' && d.what === 'protector') { sheet = d; return d.options.find(o => o === t.a) || d.options[0]; } }, () => { G.stealPerm(t.b, s, [], false, t.a); G.sba(t.b, []); });
  check('Duel seated: no protector sheet (one legal option), the old controller now protects, the Siege is on the thief\'s side', !sheet && s.protector === t.a.pid && t.b.battlefield.includes(s), sheet && sheet.options.length);
  const u = sceneD(); lands(u.a, 4, 'Forest'); const s2 = putOn(u.a, IZ); const a0 = D.dump([u.a, u.b]); G.stealPerm(u.b, s2, [], false, u.a); G.sba(u.b, []);
  const v = sceneD(); lands(v.a, 4, 'Forest'); const s3 = putOn(v.a, IZ); X.seated(v.b, () => undefined, () => { G.stealPerm(v.b, s3, [], false, v.a); G.sba(v.b, []); });
  check('Duel seated: taking the default plays the autopilot\'s game (same protector, same state)', s3.protector === s2.protector && D.dump([u.a, u.b]) === D.dump([v.a, v.b]), s2.protector + '/' + s3.protector);
});
// ================================================================ G: seeded Duel auto / Pod matches with all of them
T('G Duel auto / Pod: a deck of these cards plays seeded matches and pods to the end', () => {
  const deck = G.buildDeck([IZ, IK, CR, 'Beast Whisperer', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Llanowar Elves', 'Counterspell', 'Forest', 'Mountain', 'Plains', 'Island']
    .map(n => Object.assign({}, X.L.db().byName.get(n), { qty: /^(Forest|Mountain|Plains|Island)$/.test(n) ? 8 : 2 })), []); let ok = true, why = '';
  try { for (let s = 1; s <= 6; s++) G.playMatch(deck, deck, O, s, s % 2 === 0); for (let s = 1; s <= 4; s++) G.playPod([deck, deck, deck, deck], [O, O, O, O], s, ['a', 'b', 'c', 'd'], s % 4); } catch (e) { ok = false; why = String(e.stack).slice(0, 300); }
  check('no engine error', ok, why);
});
// ================================================================ H: Remote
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
    ['Cast back face, counter sheet to the protector (seat 1 answers Counterspell)', () => { const t = sceneD(); lands(t.a, 6, 'Forest'); const s = putOn(t.a, IZ); s.defense = 3; putOn(t.a, 'Serra Angel'); lands(t.b, 3, 'Island'); t.b.hand.push(inst(t.b, 'Counterspell')); return { gs: [t.a, t.b] }; },
      gs => { G.combat(fresh(gs[0]), []); }, g => !on(g[0], 'Awakened Skyclave') && X.inGy(g[0], IZ), q => q.kind === 'counter' ? 0 : 'auto', 'counter'],
    ['Cast back face, nobody answers (Duel)', () => { const t = sceneD(); lands(t.a, 6, 'Forest'); const s = putOn(t.a, IZ); s.defense = 3; putOn(t.a, 'Serra Angel'); return { gs: [t.a, t.b] }; }, gs => { G.combat(fresh(gs[0]), []); }, g => on(g[0], 'Awakened Skyclave') && battle(g[0]) === undefined],
    ['Control change: the thief\'s protector sheet goes to the thief\'s device', () => { const t = sceneD(); lands(t.a, 4, 'Forest'); putOn(t.a, IZ); return { gs: [t.a, t.b] }; }, gs => { const s = battle(gs[0]); G.stealPerm(gs[1], s, [], false, gs[0]); G.sba(gs[1], []); }, g => g[1].battlefield.some(p => p.card.a.isBattle && p.protector === 0)],
    ['Cunning Rhetoric trigger (no question: both devices end identical)', () => { const t = sceneD(); putOn(t.b, CR); putOn(t.a, 'Serra Angel'); return { gs: [t.a, t.b] }; }, gs => { const an = gs[0].battlefield.find(p => p.card.name === 'Serra Angel'); gs[0].forceAttackers = [an.iid]; G.combat(fresh(gs[0]), []); gs[0].forceAttackers = null; }, g => g[1].exile.some(i => i.exCtr === 'rhetoric')],
  ];
  for (const [n, build, run, ok, ans, need] of cases) {
    try {
      const r = await remote(build, run, ans || (() => 'auto')), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices' + (need ? ` (a "${need}" sheet reached the answering seat)` : ''), ok(g) && ok(r.devs[1].gs) && (!need || r.log.some(l => l.endsWith(':' + need))), g.map(g1 => g1.life + ' ' + X.names(g1)).join(' // ') + ' | ' + r.log.join(' '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
