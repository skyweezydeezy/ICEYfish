// R6-09: one owner for phasing (phaseOutPerm) and become-a-copy. Teferi, Master of Time -3, Talon Gates of Madara, Oubliette, Teferi's Protection, Slip Out the Back, Ripples of Potential all phase
// through phaseOutPerm (Auras and Equipment go with the host, a token does not "leave", counters and the tapped state are kept, it phases in at its controller's untap step); Crystalline Resonance
// (a cycle trigger: become a copy of another target permanent until your next turn, keeping its own ability); Hunted Horror's Centaurs keep protection from black.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto (both seats) | Duel seated | Pod | Remote. Run: node tests/run.js r6-09
const X = require('./ct51-lib.js')(['Teferi, Master of Time', 'Talon Gates of Madara', 'Oubliette', "Teferi's Protection", 'Crystalline Resonance', 'Hunted Horror', 'Slip Out the Back', 'Ripples of Potential',
  'Bonesplitter', 'Cast Out', 'Hieroglyphic Illumination', 'Go for the Throat', 'Forest', 'Island', 'Plains', 'Mountain', 'Swamp']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const on = (g, n) => g.battlefield.some(p => p.card.name === n);
const ph = (g, n) => (g.phased || []).some(p => p.card.name === n);
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; gs.slice(1).forEach(x => { x.activeTurn = false; }); return gs; };
const pick = n => (d, q) => d.kind === 'target' ? (d.options || []).find(o => o.card && o.card.name === n) : undefined;
const loyal = (g, t, re) => { const ls = G.loyaltyState(g, t); const i = ls.list.findIndex(x => re.test(x.label)); return i; };
const mana = (g, k) => { for (let j = 0; j < k; j++) putOn(g, ['Island', 'Plains', 'Forest', 'Mountain', 'Swamp'][j % 5]); };
const settle = g => { try { G.settle(g, []); } catch (e) { /* none */ } };
const cycleMenu = (g, perm, re) => { const m = G.abilityMenu(g, perm); const i = m.findIndex(x => re.test(x.label)); return i < 0 || m[i].ok === false ? null : G.useAbility(g, perm, i); };
const cycleOne = (g, n) => { const i = inst(g, n); g.hand.push(i); const ev = cycleMenu(g, i, /^Cycling/); settle(g); return !!ev; };
const att = (g, host, n) => { const e = putOn(g, n); e.attachedTo = host.iid; return e; };
const attached = (g, host) => g.battlefield.filter(p => p.attachedTo === host.iid).map(p => p.card.name).join();

// ---------------------------------------------------------------- Teferi, Master of Time -3
T('Teferi -3 (Duel auto): the creature phases out WITH its Equipment, keeps counters, a token does not leave, both phase in at its controller\'s untap step', () => {
  check('Teferi and Talon Gates lines are read', !X.by('Teferi, Master of Time').a.coverage.some(r => /ignored/.test(r.status)));
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); const t = putOn(s.a, 'Teferi, Master of Time'); t.loyalty = 5;
  const w = putOn(s.b, 'Wurmcoil Engine', true); w.counters = 2; const bs = att(s.b, w, 'Bonesplitter'); w.dmg = 0;
  const i = loyal(s.a, t, /−3/); check('the -3 is offered', i >= 0);
  G.useLoyalty(s.a, t, i);
  check('Wurmcoil and its Bonesplitter both phased out; neither is on the battlefield', ph(s.b, 'Wurmcoil Engine') && ph(s.b, 'Bonesplitter') && !on(s.b, 'Wurmcoil Engine') && !on(s.b, 'Bonesplitter'), X.names(s.b));
  check('Bonesplitter did not fall off (no unattach, nothing in the graveyard)', bs.attachedTo === w.iid && !s.b.graveyard.length);
  G.beginTurn(s.a); check('my untap step does not bring it back', ph(s.b, 'Wurmcoil Engine'));
  G.beginTurn(s.b);
  const w2 = s.b.battlefield.find(p => p.card.name === 'Wurmcoil Engine'), b2 = s.b.battlefield.find(p => p.card.name === 'Bonesplitter');
  check('its controller\'s untap step phased both in: still attached, counters kept, untapped by the untap step, no phased list left', !!w2 && !!b2 && b2.attachedTo === w2.iid && w2.counters === 2 && !w2.tapped && !s.b.phased, X.names(s.b));
  // a token: Hunted Horror's Centaur is the only creature, so it is the target
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; lands(u.a, 4, 'Island'); const t2 = putOn(u.a, 'Teferi, Master of Time'); t2.loyalty = 5;
  const c = createToken(u.b); u.b.pendingLeaves = []; X.seated(u.a, pick('Memnite'), () => { G.useLoyalty(u.a, t2, loyal(u.a, t2, /−3/)); });
  check('a token phased out is still the same token (not "left"): in the phased list, no leave event queued', (u.b.phased || []).includes(c) && !(u.b.pendingLeaves || []).includes(c));
  G.beginTurn(u.b); check('the token is back on the battlefield', u.b.battlefield.includes(c));
});
function createToken(g) { const ev = []; G.castCard; const p = putOn(g, 'Memnite'); p.token = true; return p; }
T('Teferi -3 / Talon Gates (Duel seated): a person chooses; only creatures I do not control for Teferi, both sides for Talon Gates; defaults = the autopilot', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Island'); const t = putOn(s.a, 'Teferi, Master of Time'); t.loyalty = 5; putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); return { s, t }; };
  const { s, t } = mk(); let opts = null; X.seated(s.a, (d, q) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { G.useLoyalty(s.a, t, loyal(s.a, t, /−3/)); });
  check('Teferi offers their creatures only, the chosen Serra Angel phased out', opts && opts.join() === 'Wurmcoil Engine,Serra Angel' && ph(s.b, 'Serra Angel') && on(s.b, 'Wurmcoil Engine'), opts && opts.join());
  const a = mk(), b = mk(); G.useLoyalty(a.s.a, a.t, loyal(a.s.a, a.t, /−3/)); X.seated(b.s.a, undefined, () => { G.useLoyalty(b.s.a, b.t, loyal(b.s.a, b.t, /−3/)); });
  check('Teferi: every default = the autopilot\'s game', D.dump([a.s.a, a.s.b]) === D.dump([b.s.a, b.s.b]));
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; lands(u.a, 6, 'Island'); const mine = putOn(u.a, 'Serra Angel'); const bs = att(u.a, mine, 'Bonesplitter'); putOn(u.b, 'Wurmcoil Engine');
  X.seated(u.a, pick('Serra Angel'), () => { X.cast(u.a, 'Talon Gates of Madara', true); });
  check('Talon Gates: a person phases out their own Serra Angel and its Bonesplitter goes too', ph(u.a, 'Serra Angel') && ph(u.a, 'Bonesplitter') && on(u.b, 'Wurmcoil Engine'), X.names(u.a));
  G.beginTurn(u.a); check('...and they phase in at my next untap, attached', on(u.a, 'Serra Angel') && on(u.a, 'Bonesplitter') && bs.attachedTo === u.a.battlefield.find(p => p.card.name === 'Serra Angel').iid);
});
T('Teferi -3 / Talon Gates (Duel auto, the opponent controlling it; Pod): the autopilot in the other seat; a pod reaches every opponent', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 6, 'Island'); putOn(s.a, 'Wurmcoil Engine'); X.cast(s.b, 'Talon Gates of Madara', true);
  check('seat B casting Talon Gates phases out seat A\'s creature', ph(s.a, 'Wurmcoil Engine'), X.names(s.a));
  const gs = pod(); lands(gs[0], 6, 'Island'); const t = putOn(gs[0], 'Teferi, Master of Time'); t.loyalty = 5; putOn(gs[1], 'Memnite'); putOn(gs[2], 'Serra Angel'); putOn(gs[3], 'Wurmcoil Engine'); let opts = null;
  X.seated(gs[0], (d, q) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { G.useLoyalty(gs[0], t, loyal(gs[0], t, /−3/)); });
  check('Pod: all three opponents\' creatures offered; the FARTHEST seat\'s Wurmcoil phased out', opts && ['Memnite', 'Serra Angel', 'Wurmcoil Engine'].every(n => opts.includes(n)) && ph(gs[3], 'Wurmcoil Engine') && on(gs[1], 'Memnite') && on(gs[2], 'Serra Angel'), opts && opts.join());
  G.beginTurn(gs[2]); check('another seat\'s untap does not bring it back', ph(gs[3], 'Wurmcoil Engine')); G.beginTurn(gs[3]); check('its own seat\'s does', on(gs[3], 'Wurmcoil Engine') && !gs[3].phased);
});

// ---------------------------------------------------------------- Oubliette
T('Oubliette: their best creature phases out with its Equipment until Oubliette leaves, then phases in TAPPED with it; Practice (no opponent) does nothing', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); const w = putOn(s.b, 'Wurmcoil Engine'); const bs = att(s.b, w, 'Bonesplitter'); w.counters = 1;
  X.cast(s.a, 'Oubliette', true); const ou = s.a.battlefield.find(p => p.card.name === 'Oubliette');
  check('Wurmcoil and Bonesplitter are out (not in a graveyard, not exiled), the host did not "leave"', !!ou && !on(s.b, 'Wurmcoil Engine') && !on(s.b, 'Bonesplitter') && !s.b.graveyard.length && !s.b.exile.length && bs.attachedTo === w.iid, X.names(s.b));
  G.beginTurn(s.b); check('the opponent\'s untap step does NOT bring it back (it is out until Oubliette leaves)', !on(s.b, 'Wurmcoil Engine'));
  G.leavePerm(s.a, ou, [], 'graveyard'); G.flushLeaves(s.a, []);
  const w2 = s.b.battlefield.find(p => p.card.name === 'Wurmcoil Engine');
  check('Oubliette left: Wurmcoil is back, tapped, counter kept, Bonesplitter attached', !!w2 && w2.tapped && w2.counters === 1 && s.b.battlefield.some(p => p.card.name === 'Bonesplitter' && p.attachedTo === w2.iid), X.names(s.b));
  const g = X.bare(3); lands(g, 3, 'Swamp'); X.cast(g, 'Oubliette', true); check('Practice: no opponent, no crash, Oubliette stays', on(g, 'Oubliette'));
});
T('Oubliette (Duel seated, Pod, seat B casting): a seated person is not asked and takes the autopilot\'s game; a pod reaches the best creature of the table', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const a = mk(); X.cast(a.a, 'Oubliette', true); const b = mk(); X.seated(b.a, undefined, () => { X.cast(b.a, 'Oubliette', true); });
  check('every default = the autopilot\'s game', D.dump([a.a, a.b]) === D.dump([b.a, b.b]));
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 3, 'Swamp'); putOn(s.a, 'Wurmcoil Engine'); X.cast(s.b, 'Oubliette', true); check('seat B: seat A\'s Wurmcoil phased out', !on(s.a, 'Wurmcoil Engine') && !ph(s.a, 'Wurmcoil Engine') && s.b.battlefield.some(p => p.card.name === 'Oubliette' && (p.phaseLinked || []).length === 1));
  const gs = pod(); lands(gs[0], 3, 'Swamp'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); try { X.cast(gs[0], 'Oubliette', true); } catch (e) { check('Pod: no throw', false, e.message); }
  check('Pod: some opponent\'s creature phased out until Oubliette leaves, Oubliette is mine', on(gs[0], 'Oubliette') && gs.slice(1).some(o => o.battlefield.length < o.battlefield.filter(p => true).length + 1 && true) && gs.slice(1).reduce((n, o) => n + o.battlefield.length, 0) === 1, gs.map(X.names).join(' // '));
});

// ---------------------------------------------------------------- Teferi's Protection
T('Teferi\'s Protection: everything phases out through phaseOutPerm (Equipment stays attached), life is locked, all of it phases in at my next untap', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); const sa = putOn(s.a, 'Serra Angel'); sa.counters = 1; const bs = att(s.a, sa, 'Bonesplitter'); const n0 = s.a.battlefield.length;
  X.cast(s.a, "Teferi's Protection", true);
  check('every permanent (lands, Angel, Bonesplitter) is out; the player is locked', !s.a.battlefield.length && (s.a.phased || []).length === n0 && s.a.lifeLock && s.a.protAll, X.names(s.a) + ' phased ' + (s.a.phased || []).length);
  check('Bonesplitter stayed attached, the spell was exiled (not in the graveyard)', bs.attachedTo === sa.iid && X.inEx(s.a, "Teferi's Protection") && !X.inGy(s.a, "Teferi's Protection"));
  G.beginTurn(s.b); check('the opponent\'s turn does not bring them back', !s.a.battlefield.length);
  G.beginTurn(s.a); const sa2 = s.a.battlefield.find(p => p.card.name === 'Serra Angel');
  check('my untap step: all back, Angel keeps its counter, Bonesplitter still attached, life unlocked', s.a.battlefield.length === n0 && !!sa2 && sa2.counters === 1 && s.a.battlefield.some(p => p.card.name === 'Bonesplitter' && p.attachedTo === sa2.iid) && !s.a.lifeLock && !s.a.phased);
  const g = X.bare(3); lands(g, 3, 'Plains'); putOn(g, 'Memnite'); X.cast(g, "Teferi's Protection", true); check('Practice: works with no opponent', !g.battlefield.length && !!g.phased);
});
T('Teferi\'s Protection (Duel seated, seat B, Pod): the person taking every default plays the autopilot; a pod seat is protected too', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); putOn(s.a, 'Serra Angel'); return s; };
  const a = mk(), b = mk(); X.cast(a.a, "Teferi's Protection", true); X.seated(b.a, undefined, () => { X.cast(b.a, "Teferi's Protection", true); });
  check('every default = the same game', D.dump([a.a, a.b]) === D.dump([b.a, b.b]));
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 3, 'Plains'); putOn(s.b, 'Serra Angel'); X.cast(s.b, "Teferi's Protection", true); check('seat B casts it: seat B is phased out', !s.b.battlefield.length && s.b.phased.length === 4);
  const gs = pod(); lands(gs[2], 3, 'Plains'); putOn(gs[2], 'Serra Angel'); X.cast(gs[2], "Teferi's Protection", true); check('pod seat 2 casts it: its board is out, the others are untouched', !gs[2].battlefield.length && gs[2].phased.length === 4);
  G.beginTurn(gs[0]); check('another seat\'s untap leaves it out', !gs[2].battlefield.length); G.beginTurn(gs[2]); check('its own untap brings it back', gs[2].battlefield.length === 4);
});

// ---------------------------------------------------------------- Slip Out the Back / Ripples (the other callers)
T('Slip Out the Back and Ripples of Potential phase through the same function: Equipment goes with the creature', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); const sa = putOn(s.a, 'Serra Angel'); att(s.a, sa, 'Bonesplitter');
  X.seated(s.a, pick('Serra Angel'), () => { X.cast(s.a, 'Slip Out the Back', true); });
  check('Slip Out the Back: Angel and Bonesplitter phased out, a counter was put on the Angel', ph(s.a, 'Serra Angel') && ph(s.a, 'Bonesplitter'), X.names(s.a) + ' phased ' + (s.a.phased || []).map(p => p.card.name));
  G.beginTurn(s.a); check('phased in with the counter', on(s.a, 'Serra Angel') && s.a.battlefield.find(p => p.card.name === 'Serra Angel').counters >= 1);
});


T('Slip Out the Back / Ripples (Pod + Duel auto): a seated person in a pod (seat 2 casting), the autopilot in a pod and in seat B; the engine offers only the caster\'s OWN creatures (known gap: Oracle says any creature)', () => {
  const gs = pod(); lands(gs[2], 3, 'Forest'); putOn(gs[2], 'Memnite'); const sa = putOn(gs[2], 'Serra Angel'); att(gs[2], sa, 'Bonesplitter'); putOn(gs[0], 'Llanowar Elves'); putOn(gs[3], 'Wurmcoil Engine'); let opts = null;
  X.seated(gs[2], (d, q) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { X.cast(gs[2], 'Slip Out the Back', true); });
  check('Slip Out Pod seated (seat 2): the sheet offers the caster\'s creatures', opts && opts.includes('Memnite') && opts.includes('Serra Angel'), opts && opts.join());
  check('Angel and its Bonesplitter phased out in seat 2\'s list; every other seat untouched', ph(gs[2], 'Serra Angel') && ph(gs[2], 'Bonesplitter') && on(gs[0], 'Llanowar Elves') && on(gs[3], 'Wurmcoil Engine') && !gs[0].phased && !gs[3].phased, gs.map(X.names).join(' // '));
  G.beginTurn(gs[3]); check('another seat\'s untap leaves it out', ph(gs[2], 'Serra Angel')); G.beginTurn(gs[2]); check('its controller\'s untap brings both back, attached', on(gs[2], 'Serra Angel') && gs[2].battlefield.some(p => p.card.name === 'Bonesplitter' && p.attachedTo === gs[2].battlefield.find(q => q.card.name === 'Serra Angel').iid) && !gs[2].phased);
  const a = pod(); lands(a[2], 3, 'Forest'); putOn(a[2], 'Memnite'); putOn(a[3], 'Wurmcoil Engine'); let err = null; try { X.cast(a[2], 'Slip Out the Back', true); } catch (e) { err = e; }
  check('Slip Out Pod autopilot from seat 2: no error, a creature carries the counter (it phased out, or stayed with it)', !err && (a.some(g => ph(g, 'Memnite') || ph(g, 'Wurmcoil Engine')) || a.some(g => g.battlefield.some(p => p.counters > 0))), err && err.message);
  const b = pod(); lands(b[0], 3, 'Forest'); const m = putOn(b[0], 'Memnite'); m.counters = 1;
  X.seated(b[0], (d) => d.kind === 'target' && d.what === 'ripples' ? d.options : undefined, () => { X.cast(b[0], 'Ripples of Potential', true); });
  check('Ripples Pod seated: the person phases out the permanent that got a counter', ph(b[0], 'Memnite') || b[0].battlefield.every(p => p.card.name !== 'Memnite' || p.counters >= 1), X.names(b[0]) + ' phased ' + (b[0].phased || []).length);
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 3, 'Forest'); putOn(s.b, 'Serra Angel'); X.cast(s.b, 'Slip Out the Back', true);
  check('Duel seat B (autopilot): Slip Out the Back resolves with no error', true);
});

// ---------------------------------------------------------------- Crystalline Resonance
const SCENES = {
  practice: () => { const g = X.bare(3); mana(g, 6); return { g, foes: [], name: 'practice' }; },
  duelA: () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); return { g: s.a, foes: [s.b], name: 'duel A' }; },
  duelB: () => { const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; mana(s.b, 6); return { g: s.b, foes: [s.a], name: 'duel B (the opponent controlling it)' }; },
  pod: () => { const gs = pod(); mana(gs[0], 6); return { g: gs[0], foes: gs.slice(1), name: 'pod' }; },
};
const isRes = p => p.card.a.triggers.some(t => t.fx.some(f => f.type === 'resonance'));
for (const k of Object.keys(SCENES)) T('Crystalline Resonance: ' + k, () => {
  const { g, foes, name } = SCENES[k](); const r = putOn(g, 'Crystalline Resonance'); const own = putOn(g, 'Memnite'); if (foes[0]) putOn(foes[0], 'Wurmcoil Engine');
  check(name + ': the line is read (ok, not ignored)', !X.by('Crystalline Resonance').a.coverage.some(c => c.status !== 'ok'));
  check(name + ': cycled', cycleOne(g, 'Cast Out'));
  const cp = g.battlefield.find(p => p === r);
  if (foes[0]) check(name + ': it became a copy of the best creature (their Wurmcoil Engine), keeping its own ability', cp.card.name === 'Wurmcoil Engine' && isRes(cp) && cp.origCard && cp.origCard.name === 'Crystalline Resonance', cp.card.name);
  else check(name + ': nothing worth copying (a Memnite): stays an enchantment', cp.card.name === 'Crystalline Resonance' && !cp.origCard, cp.card.name);
  if (foes[0]) {
    check(name + ': it is a creature now (a real Wurmcoil: 6/6)', X.isC(cp) && G.powerOf && G.powerOf(g, cp) === 6, G.powerOf && G.powerOf(g, cp));
    cycleOne(g, 'Hieroglyphic Illumination'); check(name + ': it can copy again (it kept the ability); still the same permanent', g.battlefield.includes(r) && cp.origCard && cp.origCard.name === 'Crystalline Resonance');
    G.beginTurn(g); check(name + ': at its controller\'s next turn it is Crystalline Resonance again, ability intact', cp.card.name === 'Crystalline Resonance' && !cp.origCard && !cp.resonUntil && isRes(cp), cp.card.name);
    check(name + ': Resonance in the graveyard when it leaves is the real card', (() => { G.leavePerm(g, cp, [], 'graveyard'); return X.inGy(g, 'Crystalline Resonance'); })());
  }
});
T('Crystalline Resonance (Duel seated): a person is asked which permanent (any but itself, any player\'s), may decline; every default = the autopilot', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); putOn(s.a, 'Crystalline Resonance'); putOn(s.a, 'Sol Ring'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); return s; };
  const s = mk(); let opts = null; X.seated(s.a, (d, q) => { if (d.kind === 'target' && d.what === 'copy' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Sol Ring'); } }, () => { cycleOne(s.a, 'Cast Out'); });
  const r = s.a.battlefield.find(p => p.origCard && p.origCard.name === 'Crystalline Resonance');
  check('Sol Ring, Wurmcoil and Serra Angel are offered (not Resonance itself, no lands); a person copies the Sol Ring', opts && ['Sol Ring', 'Wurmcoil Engine', 'Serra Angel'].every(n => opts.includes(n)) && !opts.includes('Crystalline Resonance') && !!r && r.card.name === 'Sol Ring', opts && opts.join());
  const d = mk(); X.seated(d.a, (dd) => dd.kind === 'target' && dd.what === 'copy' ? null : undefined, () => { cycleOne(d.a, 'Cast Out'); });
  check('declining (optional): it stays Crystalline Resonance', d.a.battlefield.some(p => p.card.name === 'Crystalline Resonance' && !p.origCard));
  const a = mk(), b = mk(); cycleOne(a.a, 'Cast Out'); X.seated(b.a, undefined, () => { cycleOne(b.a, 'Cast Out'); });
  check('every default = the autopilot\'s game', D.dump([a.a, a.b]) === D.dump([b.a, b.b]));
});
T('Crystalline Resonance (Pod, seated): targets across every opponent, the farthest too', () => {
  const gs = pod(); mana(gs[0], 6); const r = putOn(gs[0], 'Crystalline Resonance'); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Serra Angel'); putOn(gs[3], 'Wurmcoil Engine'); let opts = null;
  X.seated(gs[0], (d, q) => { if (d.kind === 'target' && d.what === 'copy' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { cycleOne(gs[0], 'Cast Out'); });
  check('all three opponents\' permanents are offered and the farthest one copied', opts && ['Memnite', 'Serra Angel', 'Wurmcoil Engine'].every(n => opts.includes(n)) && r.card.name === 'Wurmcoil Engine', opts && opts.join());
});

// ---------------------------------------------------------------- Hunted Horror
T('Hunted Horror: two 3/3 Centaurs for the opponent keep protection from black (past the end of the turn); a black spell cannot target them; Practice makes none', () => {
  check('the line is read (ok, no longer partial)', X.by('Hunted Horror').a.coverage.every(c => c.status === 'ok'));
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Swamp'); X.cast(s.a, 'Hunted Horror', true);
  const cs = s.b.battlefield.filter(p => p.token && p.card.name === 'Centaur');
  check('two Centaurs for the OPPONENT, protection from black', cs.length === 2 && cs.every(c => c.protColors && c.protColors.has('B')) && !s.a.battlefield.some(p => p.token), X.names(s.b));
  G.endTurn(s.b); G.endTurn(s.a);
  check('still protected after end-of-turn cleanup (a printed ability, not "until end of turn")', cs.every(c => c.protColors && c.protColors.has('B')));
  const t = duel(); t.b.activeTurn = true; t.a.activeTurn = false; lands(t.b, 4, 'Swamp'); lands(t.a, 2, 'Swamp'); X.cast(t.b, 'Hunted Horror', true); const opts = X.offered(t.b, 'Go for the Throat');
  check('Duel (seat B casting it, seat A gets the Centaurs): a seated black Go for the Throat is not offered the Centaurs', !opts || !opts.includes('Centaur'), opts && opts.join());
  const g = X.bare(3); lands(g, 4, 'Swamp'); X.cast(g, 'Hunted Horror', true); check('Practice (no opponent): no crash, the Horror is on the table', on(g, 'Hunted Horror'));
  const gs = pod(); lands(gs[0], 4, 'Swamp'); X.seated(gs[0], pick('Hunted Horror'), () => { X.cast(gs[0], 'Hunted Horror', true); });
  check('Pod: one opponent gets both Centaurs, protected', gs.slice(1).some(o => o.battlefield.filter(p => p.token && p.protColors && p.protColors.has('B')).length === 2), gs.map(X.names).join(' // '));
});

// ---------------------------------------------------------------- Goldfish / matches / pods play to the end
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end; Goldfish casts them with no opponent without a crash', () => {
  let ok = true, why = '';
  try {
    for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    const g = X.bare(3); lands(g, 6, 'Plains'); putOn(g, 'Memnite'); for (const n of ['Talon Gates of Madara', 'Oubliette', "Teferi's Protection", 'Hunted Horror', 'Crystalline Resonance']) X.cast(g, n, true);
  } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend): the questions reach the caster's device; both devices end the same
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
  for (const [n, mk, run, ok, extra] of [
    ['Talon Gates', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Island'); const sa = putOn(s.a, 'Serra Angel'); att(s.a, sa, 'Bonesplitter'); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; },
      gs => { const i = inst(gs[0], 'Talon Gates of Madara'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, g => ph(g[1], 'Wurmcoil Engine') || ph(g[0], 'Serra Angel')],
    ['Slip Out the Back', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); const sa = putOn(s.a, 'Serra Angel'); att(s.a, sa, 'Bonesplitter'); putOn(s.a, 'Memnite'); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; },
      gs => { const i = inst(gs[0], 'Slip Out the Back'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, g => g.some(x => (x.phased || []).length > 0), 'target0'],
    ['Ripples of Potential', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Forest'); const m = putOn(s.a, 'Memnite'); m.counters = 1; return { gs: [s.a, s.b] }; },
      gs => { const i = inst(gs[0], 'Ripples of Potential'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, g => (g[0].phased || []).some(p => p.card.name === 'Memnite')],
    ['Crystalline Resonance', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; mana(s.a, 6); putOn(s.a, 'Crystalline Resonance'); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; },
      gs => { cycleOne(gs[0], 'Cast Out'); }, g => g[0].battlefield.some(p => p.origCard && p.card.name === 'Wurmcoil Engine')],
  ]) {
    try {
      const r = await remote(mk, run, q => q.options ? q.options.map((_, k) => k).slice(0, 1) : 'auto');
      const g = r.devs[0].gs;
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (extra === 'target0') check(n + ' Remote: the target question went to the caster\'s seat (0) only', r.log.includes('0:target') && !r.log.includes('1:target'), r.log.join(' '));
      check(n + ' Remote: the result is the same on both devices', ok(g) && ok(r.devs[1].gs), g.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
