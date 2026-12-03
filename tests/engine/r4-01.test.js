// R4-01 (family 1 round 3: removal / sacrifice / destroy). One scene per rule group, one check per mode:
//   Practice | Duel auto | Duel seated | Pod | Remote (two devices) | Goldfish (G.simulate).
// Groups: flying-target burn (Sharpshooter Elf, Sunset Strikemaster, Arashi) | ...
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const SUPPORT = ['Plumecreed Escort', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Memnite', 'Wurmcoil Engine', 'Ornithopter', 'Shivan Dragon', 'Wall of Omens', 'Mind Stone', 'Plumecreed Escort'];
const UNDER = ['Sharpshooter Elf', 'Sunset Strikemaster', 'Arashi, the Sky Asunder', "Tarrian's Journal", 'Constricting Sliver', 'Harmonic Sliver', 'Lavabelly Sliver', 'Meathook Massacre II', 'Treasure Map // Treasure Cove', 'Mardu Siegebreaker', 'Blade Sliver', 'Phyrexian Arena'];
const deck = G.buildDeck([...new Set(SUPPORT.concat(UNDER))].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n, o) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = (o && o.sick) || false; p.tapped = !!(o && o.tapped); p.enteredTurn = (o && o.turn) || 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.life = 40; };
const lands = (g, k) => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < (k || 3); i++) put(g, b); };
const nm = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).sort().join(',');
const has = (g, n) => g.battlefield.some(p => p.card.name === n);
const gy = (g, n) => g.graveyard.some(i => i.card.name === n);
const cnt = (g, re) => g.battlefield.filter(p => re.test(p.card.name)).length;
// a foe's board: Wurmcoil Engine (6/6, the biggest threat, NO flying) + Serra Angel (4/4 flying) + Llanowar Elves
const foe = g => { put(g, 'Wurmcoil Engine'); put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); };
function scene(mode, seed) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g); return { g, os: [] }; }
  if (mode === 'pod') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g); os.forEach(o => lands(o)); os.forEach(foe); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a); lands(b); foe(b); return { g: a, os: [b] };
}
function cast(g, name, seated, pick, x) {
  const i = inst(g, name); g.hand.push(i); const qs = [];
  if (seated || x != null) g.ask = (gg, d) => { if (seated) qs.push({ d, q: D.question(gg, d) }); if (d.kind === 'x' && x != null) return x; return pick ? pick(d) : undefined; };
  let ev; try { ev = G.castCard(g, g.hand.find(y => y.iid === i.iid)) || []; } finally { g.ask = null; }
  return { ev, qs, i };
}
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
const snap = (g, os) => [g, ...os].map(x => nm(x) + '|' + x.graveyard.map(i => i.card.name).sort() + '|' + x.exile.map(i => i.card.name).sort() + '|' + x.life).join(' // ');
const MODES = ['practice', 'auto', 'seat', 'pod'];
const matrix = {}; const mark = (g, m, v) => { (matrix[g] = matrix[g] || {})[m] = v; };
const rows = () => (os => os)(0);

// ============ 1. flying-target burn ============
// Wurmcoil Engine (6/6, no flying) is the best target on the foe's board; only Serra Angel (flying) is a legal target.
const serras = os => os.reduce((t, o) => t + cnt(o, /Serra/), 0), wurms = os => os.reduce((t, o) => t + cnt(o, /Wurmcoil/), 0);
const FL = [
  { n: 'Sharpshooter Elf', pre: g => { put(g, 'Memnite'); put(g, 'Ornithopter'); put(g, 'Shivan Dragon'); }, ok: (g, os) => has(g, 'Sharpshooter Elf') && serras(os) === os.length - 1 && wurms(os) === os.length && os.every(o => has(o, 'Llanowar Elves')), practice: g => has(g, 'Sharpshooter Elf') },
];
const FA = [          // activated abilities
  { n: 'Sunset Strikemaster', re: /6 damage/i, ok: (g, os) => !has(g, 'Sunset Strikemaster') && serras(os) === os.length - 1 && wurms(os) === os.length },
  { n: 'Arashi, the Sky Asunder', re: /X damage to target creature with flying|deals X damage/i, x: 5, ok: (g, os) => has(g, 'Arashi, the Sky Asunder') && serras(os) === os.length - 1 && wurms(os) === os.length },
];
function runSpec(sp, mode, seed) {
  const { g, os } = scene(mode, seed); if (sp.pre) sp.pre(g, os); const seated = mode === 'seat' || mode === 'pod'; const lab = `${sp.n} [${mode}]`;
  let r;
  if (sp.re) {
    const p = put(g, sp.n); p.sick = false; p.tapped = false; G.touch(g);
    const menu = G.abilityMenu(g, p), idx = menu.findIndex(e => e.ok && sp.re.test(e.label));
    if (mode === 'practice') { check(lab + ': no opponent: the ability is listed, nothing to hit, no crash', menu.length > 0, JSON.stringify(menu.map(e => e.label))); mark(sp.n, mode, menu.length ? 'ok' : 'FAIL'); return; }
    if (!check(lab + ': the ability is listed and usable', idx >= 0, JSON.stringify(menu.map(e => e.label + (e.ok ? '' : ' [' + e.why + ']'))))) { mark(sp.n, mode, 'FAIL'); return; }
    const qs = []; if (seated || sp.x != null) g.ask = (gg, d) => { if (seated) qs.push({ d, q: D.question(gg, d) }); return d.kind === 'x' && sp.x != null ? sp.x : undefined; };
    try { G.useAbility(g, p, idx); } finally { g.ask = null; } r = { qs };
  } else r = cast(g, sp.n, seated, undefined, sp.x);
  if (mode === 'practice') { const ok = !sp.practice || sp.practice(g); check(lab + ': no opponent: no crash, own board as the Oracle text says', ok, nm(g)); mark(sp.n, mode, ok ? 'ok' : 'FAIL'); return; }
  const ok = sp.ok(g, os); check(lab + ': only a creature with flying is hit (Wurmcoil Engine is not)', ok, snap(g, os)); mark(sp.n, mode, ok ? 'ok' : 'FAIL');
  if (seated) { const lq = legalQs(r.qs); check(lab + ': every question has legal options', lq, r.qs.map(x => x.d.kind + ':' + x.d.what).join(',')); const tq = r.qs.find(x => x.d.kind === 'target'); check(lab + ': the target question lists only fliers', !tq || tq.d.options.every(p => G.hasKw(p.ctl || (os.find(o => o.battlefield.includes(p)) || g), p, 'flying') || /Serra/.test(p.card.name)), tq && tq.d.options.map(p => p.card.name)); }
  return { g, os, r };
}
for (const sp of FL.concat(FA)) for (const m of MODES) T(`${sp.n} ${m}`, () => runSpec(sp, m, 3 + MODES.indexOf(m)));
for (const sp of FL.concat(FA)) T(sp.n + ' defaults', () => { const a = runSpec(sp, 'auto', 11); if (!a) return; const { g, os } = scene('auto', 11); if (sp.pre) sp.pre(g, os); const g2 = g, os2 = os; (() => { if (sp.re) { const p = put(g2, sp.n); p.sick = false; G.touch(g2); const idx = G.abilityMenu(g2, p).findIndex(e => e.ok && sp.re.test(e.label)); g2.ask = (gg, d) => (d.kind === 'x' && sp.x != null ? sp.x : undefined); try { G.useAbility(g2, p, idx); } finally { g2.ask = null; } } else cast(g2, sp.n, true); })(); check(`${sp.n}: a seated person taking every default == the autopilot`, snap(a.g, a.os) === snap(g2, os2), snap(a.g, a.os) + ' <> ' + snap(g2, os2)); });


// Arashi's channel: {X}{G}{G}, discard it: X damage to EACH creature with flying (mine too). A person picks X; the autopilot channels when their fliers are worth more.
T('Arashi channel', () => {
  const setup = (mode, seed) => { const { g, os } = scene(mode, seed); g.battlefield = g.battlefield.filter(p => !p.asLand); for (let i = 0; i < 6; i++) put(g, 'Forest'); os.forEach(o => put(o, 'Serra Angel')); put(g, 'Serra Angel'); return { g, os }; };          // 6 Forests: X = 4, GG
  for (const m of ['practice', 'auto', 'seat', 'pod']) {
    const { g, os } = setup(m, 140 + MODES.indexOf(m)); const a = inst(g, 'Arashi, the Sky Asunder'); g.hand.push(a);
    const p0 = a; const menu = G.abilityMenu(g, a); const idx = menu.findIndex(e => /Channel/.test(e.label));
    if (!check(`Arashi [${m}]: Channel is listed in the hand and usable`, idx >= 0 && menu[idx].ok, JSON.stringify(menu.map(e => e.label + (e.ok ? '' : ' [' + e.why + ']'))))) { mark('Arashi channel', m, 'FAIL'); continue; }
    const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return d.kind === 'x' ? 4 : undefined; };
    try { G.useAbility(g, a, idx); } finally { g.ask = null; }
    const ok = !g.battlefield.some(q => q.card.name === 'Serra Angel') && os.every(o => !has(o, 'Serra Angel') && has(o, 'Wurmcoil Engine') && has(o, 'Llanowar Elves')) && gy(g, 'Arashi, the Sky Asunder') && !g.hand.includes(a);
    check(`Arashi [${m}]: X = 4 hits every flier (mine too), none of the others, and Arashi is discarded`, ok, snap(g, os)); mark('Arashi channel', m, ok ? 'ok' : 'FAIL');
    check(`Arashi [${m}]: the X question has legal options`, legalQs(qs), qs.map(x => x.d.kind).join());
  }
  { const { g, os } = scene('auto', 150); g.battlefield = g.battlefield.filter(p => !p.asLand); g.library = Array.from({ length: 12 }, () => inst(g, 'Wurmcoil Engine')); for (let i = 0; i < 4; i++) put(g, 'Forest'); os.forEach(o => { for (let i = 0; i < 4; i++) put(o, 'Plumecreed Escort'); }); g.hand.push(inst(g, 'Arashi, the Sky Asunder'));
    G.playTurn(g); check('Arashi [auto]: the autopilot (four lands, cannot cast it) channels X = 2 when four Plumecreed Escorts are theirs and none mine', gy(g, 'Arashi, the Sky Asunder') && os.every(o => cnt(o, /Plumecreed Escort/) === 0 && has(o, 'Wurmcoil Engine')), snap(g, os)); }
});

// Arashi's own ability {X}{G},{T}: X damage to target creature with flying (X large: the 6/6 Wurmcoil is still not a legal target)
// ============ 2. Treasure Map // Treasure Cove ============
// Front: {1},{T}: Scry 1, a landmark counter; at three counters remove them, transform it and create three Treasures. Back: {T}: {C}; {T}, sacrifice a Treasure: draw.
const mapAct = (g, p, re, seated, qs) => { const menu = G.abilityMenu(g, p), idx = menu.findIndex(e => e.ok && re.test(e.label)); if (idx < 0) return { menu, idx }; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; try { G.useAbility(g, p, idx); } finally { g.ask = null; } return { menu, idx }; };
T('Treasure Map', () => {
  for (const m of MODES) {
    const { g, os } = scene(m, 160 + MODES.indexOf(m)); const seated = m === 'seat' || m === 'pod', qs = []; const p = put(g, 'Treasure Map'); G.touch(g);
    const front = G.abilityMenu(g, p); check(`Treasure Map [${m}]: the front lists only its front ability (no "sacrifice a Treasure: draw", that is the back face)`, front.length === 1 && /landmark/.test(front[0].label), JSON.stringify(front.map(e => e.label.slice(0, 40))));
    const h0 = g.hand.length; mapAct(g, p, /landmark/, seated, qs); const one = /^Treasure Map/.test(p.card.name) && p.other && p.other.landmark === 1 && cnt(g, /^Treasure$/) === 0 && !p.card.isBackFace;
    check(`Treasure Map [${m}]: after one use: a landmark counter, still the front, no Treasures`, one, p.card.name + ' ' + JSON.stringify(p.other) + ' ' + nm(g));
    for (let k = 0; k < 2; k++) { p.tapped = false; g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = false; }); G.touch(g); mapAct(g, p, /landmark/, seated, qs); }
    const three = p.card.isBackFace && /Treasure Cove/.test(p.card.name) && cnt(g, /^Treasure$/) === 3 && !(p.other && p.other.landmark);
    check(`Treasure Map [${m}]: at the third counter they are removed, it transforms into Treasure Cove and makes three Treasures`, three, p.card.name + ' ' + JSON.stringify(p.other) + ' ' + nm(g));
    p.tapped = false; G.touch(g); const back = G.abilityMenu(g, p); const hh = g.hand.length; g.library = g.library.slice(0, 20); const tr0 = cnt(g, /^Treasure$/);
    mapAct(g, p, /Draw a card/, seated, qs);
    const drew = g.hand.length === hh + 1 && cnt(g, /^Treasure$/) === tr0 - 1 && p.tapped;
    check(`Treasure Map [${m}]: Treasure Cove: tap and sacrifice a Treasure to draw a card`, drew, 'hand ' + hh + ' -> ' + g.hand.length + ' ' + nm(g));
    check(`Treasure Map [${m}]: every question has legal options`, legalQs(qs), qs.map(x => x.d.kind).join());
    const ok = one && three && drew; mark('Treasure Map', m, ok ? 'ok' : 'FAIL');
  }
});
// ============ 3. Meathook Massacre II: "Whenever a creature an opponent controls dies, they may pay 3 life. If they don't, return that card under your control with a finality counter on it." ============
const killTheirs = (g, o, name) => { const q = o.battlefield.find(x => x.card.name === name), ev = []; G.leavePerm(o, q, ev); G.flushLeaves(o, ev); return ev; };
T('Meathook Massacre II (their creature dies)', () => {
  for (const m of ['auto', 'seat', 'pod']) {
    // 1. they cannot pay (life 10): the card returns under my control with a finality counter, and it is exiled when it dies again
    { const { g, os } = scene(m, 170 + MODES.indexOf(m)); put(g, 'Meathook Massacre II'); os[0].life = 10; if (m !== 'auto') os[0].ask = () => undefined;
      killTheirs(g, os[0], 'Serra Angel'); const sa = g.battlefield.find(q => q.card.name === 'Serra Angel');
      check(`Meathook II [${m}]: they decline (a person's default at 10 life) or cannot afford it: their Serra Angel returns under MY control with a finality counter`, sa && sa.other && sa.other.finality === 1 && !gy(os[0], 'Serra Angel') && os[0].life === 10, nm(g) + ' | ' + os[0].graveyard.map(i => i.card.name));
      if (sa) { const ev = []; G.leavePerm(g, sa, ev); G.flushLeaves(g, ev); check(`Meathook II [${m}]: when it dies again it is exiled instead, in its owner's exile (finality)`, os[0].exile.some(i => i.card.name === 'Serra Angel') && !gy(g, 'Serra Angel') && !gy(os[0], 'Serra Angel'), 'exile ' + g.exile.map(i => i.card.name) + ' | my gy ' + g.graveyard.map(i => i.card.name) + ' | their gy ' + os[0].graveyard.map(i => i.card.name) + ' | their exile ' + os[0].exile.map(i => i.card.name)); } }
    // 2. they pay 3 life: it stays in their graveyard
    { const { g, os } = scene(m, 175 + MODES.indexOf(m)); put(g, 'Meathook Massacre II'); const qs = []; if (m !== 'auto') os[0].ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
      killTheirs(g, os[0], 'Serra Angel');
      check(`Meathook II [${m}]: at 40 life they pay 3 (the autopilot's and a person's default): Serra Angel stays in their graveyard, life 37`, os[0].life === 37 && gy(os[0], 'Serra Angel') && !has(g, 'Serra Angel'), nm(g) + ' life ' + os[0].life);
      if (m !== 'auto') { check(`Meathook II [${m}]: the question goes to the player whose creature died, with legal options`, qs.length === 1 && legalQs(qs), qs.map(x => x.d.kind)); } }
    // 3. a person declines at 40 life
    if (m !== 'auto') { const { g, os } = scene(m, 180 + MODES.indexOf(m)); put(g, 'Meathook Massacre II'); os[0].ask = (gg, d) => (d.kind === 'protect' ? null : undefined); killTheirs(g, os[0], 'Serra Angel');
      check(`Meathook II [${m}]: a person who will not pay loses the card: it is mine, with a finality counter, and their life is 40`, has(g, 'Serra Angel') && os[0].life === 40 && !gy(os[0], 'Serra Angel'), nm(g) + ' life ' + os[0].life); }
    // 4. a token cannot return
    { const { g, os } = scene(m, 185 + MODES.indexOf(m)); put(g, 'Meathook Massacre II'); os[0].life = 10; const tk = G.enterWithTriggers(os[0], { iid: os[0].nextIid++, card: by('Memnite') }, {}, []); tk.token = true; const ev = []; G.leavePerm(os[0], tk, ev); G.flushLeaves(os[0], ev);
      check(`Meathook II [${m}]: a token that dies does not return`, !g.battlefield.some(q => q.card.name === 'Memnite'), nm(g)); }
    mark('Meathook Massacre II (their creature)', m, 'ok');
  }
  mark('Meathook Massacre II (their creature)', 'practice', 'n/a (needs an opponent: labelled Mirror matches only)');
});
// ============ 4. Slivers' granted abilities ============
// Constricting Sliver: Sliver creatures you control have "When this creature enters, you may exile target creature an opponent controls until this creature leaves the battlefield."
// Lavabelly Sliver: ... "it deals 1 damage to target player or planeswalker and you gain 1 life."  Harmonic Sliver: ALL Slivers have "When this permanent enters, destroy target artifact or enchantment."
T('Slivers', () => {
  for (const m of MODES) {
    const seated = m === 'seat' || m === 'pod', hasFoe = m !== 'practice';
    // Lavabelly: itself, then another Sliver entering; a second Lavabelly doubles it
    { const { g, os } = scene(m, 190 + MODES.indexOf(m)); const r = cast(g, 'Lavabelly Sliver', seated);
      const ok1 = g.life === 41 && (!hasFoe || os.reduce((t, o) => t + (40 - o.life), 0) === 1);
      check(`Lavabelly Sliver [${m}]: it is a Sliver itself, so it triggers on entering: 1 damage to a player (${hasFoe ? 'one opponent' : 'none to hit'}), you gain 1`, ok1, 'life ' + g.life + (hasFoe ? ' foes ' + os.map(o => o.life) : ''));
      const r2 = cast(g, 'Blade Sliver', seated); const ok2 = g.life === 42 && (!hasFoe || os.reduce((t, o) => t + (40 - o.life), 0) === 2);
      check(`Lavabelly Sliver [${m}]: another Sliver entering has it too (1 more damage, 1 more life)`, ok2, 'life ' + g.life);
      put(g, 'Lavabelly Sliver'); g.life = 40; os.forEach(o => { o.life = 40; }); const l0 = g.life; cast(g, 'Blade Sliver', seated);
      check(`Lavabelly Sliver [${m}]: with two Lavabelly Slivers, an entering Sliver triggers twice (2 life)`, g.life === l0 + 2 && (!hasFoe || os.reduce((t, o) => t + (40 - o.life), 0) === 2), 'life ' + g.life);
      check(`Lavabelly Sliver [${m}]: every question has legal options`, legalQs(r.qs) && legalQs(r2.qs), r.qs.concat(r2.qs).map(x => x.d.kind + ':' + x.d.what));
      mark('Lavabelly Sliver', m, ok1 && ok2 ? 'ok' : 'FAIL'); }
    // Constricting: exile their best creature until it leaves; a second Sliver entering exiles another
    { const { g, os } = scene(m, 195 + MODES.indexOf(m)); const r = cast(g, 'Constricting Sliver', seated); const cs = g.battlefield.find(p => p.card.name === 'Constricting Sliver');
      const okC = !hasFoe || (os.reduce((t, o) => t + cnt(o, /Wurmcoil/), 0) === os.length - 1 && os.reduce((t, o) => t + o.exile.filter(i => /Wurmcoil/.test(i.card.name)).length, 0) === 1 && os.every(o => has(o, 'Serra Angel')));
      check(`Constricting Sliver [${m}]: exiles ${hasFoe ? "an opponent's best creature (Wurmcoil Engine, not the Serra Angel)" : 'nothing (no opponent)'}`, okC, snap(g, os));
      if (hasFoe) { const ex = os.find(o => o.exile.some(i => /Wurmcoil/.test(i.card.name))); const r2 = cast(g, 'Blade Sliver', seated); const second = os.reduce((t, o) => t + o.exile.length, 0) === 2;
        check(`Constricting Sliver [${m}]: another Sliver entering exiles another creature too`, second, snap(g, os));
        const ev = []; G.leavePerm(g, cs, ev); G.flushLeaves(g, ev); const back = ex.battlefield.some(p => /Wurmcoil/.test(p.card.name));
        check(`Constricting Sliver [${m}]: when Constricting Sliver leaves, its exiled creature returns (the other stays until Blade Sliver leaves)`, back && os.reduce((t, o) => t + o.exile.length, 0) === 1, snap(g, os));
        check(`Constricting Sliver [${m}]: every question has legal options`, legalQs(r.qs), r.qs.map(x => x.d.kind + ':' + x.d.what)); }
      mark('Constricting Sliver', m, okC ? 'ok' : 'FAIL'); }
    // Harmonic: destroys an artifact or enchantment when ANY Sliver enters (theirs too)
    { const { g, os } = scene(m, 200 + MODES.indexOf(m)); os.forEach(o => { put(o, 'Sol Ring'); put(o, 'Phyrexian Arena'); }); put(g, 'Sol Ring'); const tgt = x => x.battlefield.filter(p => /^(Sol Ring|Phyrexian Arena|Wurmcoil Engine)$/.test(p.card.name)).length;
      const t0 = os.reduce((t, o) => t + tgt(o), 0), mine0 = tgt(g); const r = cast(g, 'Harmonic Sliver', seated);
      const okH = !hasFoe ? tgt(g) === mine0 : os.reduce((t, o) => t + tgt(o), 0) === t0 - 1 && tgt(g) === mine0;
      check(`Harmonic Sliver [${m}]: ${hasFoe ? "it destroys one target artifact or enchantment of an opponent when it enters (Harmonic is itself a Sliver)" : 'no opponent: nothing of theirs to destroy, no crash'}`, okH, snap(g, os));
      if (hasFoe) { const tq = r.qs.find(x => x.d.kind === 'target'); check(`Harmonic Sliver [${m}]: the target question lists artifacts and enchantments only`, !tq || tq.d.options.every(p => p.card.a.isArtifact || p.card.a.isEnchantment), tq && tq.d.options.map(p => p.card.name));
        const o0 = os[0], all = () => [g].concat(os).reduce((t, x) => t + tgt(x), 0), a0 = all(); G.enterWithTriggers(o0, { iid: o0.nextIid++, card: by('Blade Sliver') }, {}, []);
        const okT = all() === a0 - 1 && (m === 'pod' || !has(g, 'Sol Ring'));
        check(`Harmonic Sliver [${m}]: ALL Slivers have it: when THEIR Sliver enters, it destroys one artifact or enchantment (in a duel my Sol Ring; in a pod its controller picks any opponent's)`, okT, nm(g)); mark('Harmonic Sliver', m, okH && okT ? 'ok' : 'FAIL'); }
      else mark('Harmonic Sliver', m, okH ? 'ok' : 'FAIL'); }
  }
});
T('Constricting Sliver (may)', () => { for (const m of ['seat', 'pod']) { const { g, os } = scene(m, 210); const r = cast(g, 'Constricting Sliver', true, d => (d.kind === 'protect' ? null : undefined)); check(`Constricting Sliver [${m}]: "you may": a person who declines exiles nothing`, os.every(o => has(o, 'Wurmcoil Engine') && o.exile.length === 0), snap(g, os) + ' ' + r.qs.map(x => x.d.kind)); check(`Constricting Sliver [${m}]: it asked (a protect/yes-no question) with legal options`, r.qs.some(x => x.d.kind === 'protect') && legalQs(r.qs), r.qs.map(x => x.d.kind)); } });
// ============ 5. Mardu Siegebreaker: "Whenever this creature attacks, for each opponent, create a tapped token that's a copy of the exiled card attacking that opponent. At the beginning of your next end step, sacrifice those tokens." ============
T('Mardu Siegebreaker attack', () => {
  for (const m of MODES) {
    const { g, os } = scene(m, 220 + MODES.indexOf(m)); const seated = m === 'seat' || m === 'pod'; put(g, 'Wall of Omens'); cast(g, 'Mardu Siegebreaker', seated, d => (d.what === 'exileOwn' ? d.options.filter(p => p.card.name === 'Wall of Omens') : undefined));
    os.forEach(o => { o.battlefield = o.battlefield.filter(p => p.asLand); });          // no blockers: nothing dies in combat
    const ms = g.battlefield.find(p => p.card.name === 'Mardu Siegebreaker'); const held = g.exile.some(i => i.card.name === 'Wall of Omens' && i.heldBy === ms.iid); const h0 = g.hand.length;
    g.ask = null; G.combat(g);
    const toks = g.battlefield.filter(p => p.token && p.card.name === 'Wall of Omens');
    const want = m === 'practice' ? 0 : os.length;          // practice: no opponent, so "for each opponent" makes none
    const ok = held && toks.length === want && toks.every(p => p.tapped) && (m === 'practice' || g.hand.length === h0 + want) && (m === 'practice' || toks.filter(p => p.attackedTurn === g.turn).length === want);          // R5-04a: each token enters attacking its own opponent (one per opponent)
    check(`Mardu Siegebreaker [${m}]: attacking makes one tapped token copy of the exiled Wall of Omens per opponent (${want}), they enter (draw from Wall of Omens), each attacks its own opponent`, ok, `held ${held} tokens ${toks.length} (attacked ${toks.filter(p => p.attackedTurn === g.turn).length}) hand ${h0} -> ${g.hand.length}`);
    G.endTurn(g); const gone = !g.battlefield.some(p => p.token && p.card.name === 'Wall of Omens');
    check(`Mardu Siegebreaker [${m}]: at your next end step the tokens are sacrificed`, gone, nm(g));
    mark('Mardu Siegebreaker (attack)', m, ok && gone ? 'ok' : 'FAIL'); }
});
// ============ 6. Tarrian's Journal ============
T("Tarrian's Journal", () => {
  const JN = "Tarrian's Journal";
  const ccard = by(JN); check("Tarrian's Journal: all four lines (front and back face) are read: coverage ok", ccard.a.coverageLevel === 'ok' && ccard.a.coverage.every(c => c.status === 'ok'), JSON.stringify(ccard.a.coverage.map(c => c.status + (c.tag ? '/' + c.tag : ''))));
  for (const m of MODES) {
    const seated = m === 'seat' || m === 'pod', qs = [];
    // sorcery speed: draw by sacrificing another artifact or creature
    { const { g, os } = scene(m, 230 + MODES.indexOf(m)); const jp = put(g, JN); put(g, 'Memnite'); put(g, 'Sol Ring'); G.touch(g); g.library = g.library.slice(0, 20);
      g.activeTurn = false; const off = G.abilityMenu(g, jp).find(e => /^Draw a card/.test(e.label)); g.activeTurn = m === 'practice' ? true : true;
      check(`Journal [${m}]: "Activate only as a sorcery": not on an opponent's turn`, off && !off.ok && /your turn/.test(off.why || ''), JSON.stringify(off));
      const h0 = g.hand.length; mapAct(g, jp, /^Draw a card/, seated, qs);
      const okD = g.hand.length === h0 + 1 && jp.tapped && (has(g, 'Memnite') !== has(g, 'Sol Ring')) && cnt(g, /^Tarrian/) === 1;
      check(`Journal [${m}]: on your turn: tap, sacrifice another artifact or creature (never itself), draw a card`, okD, 'hand ' + h0 + ' -> ' + g.hand.length + ' ' + nm(g));
      const sq = qs.find(x => x.d.kind === 'sacrifice'); check(`Journal [${m}]: the sacrifice question lists only other artifacts and creatures`, !seated || (sq && sq.d.options.every(p => p !== jp && (p.card.a.isArtifact || G.isCreaturePerm(p)))), sq && sq.d.options.map(p => p.card.name));
      mark(JN, m, okD ? 'ok' : 'FAIL'); }
    // transform: {2}, {T}, discard your hand
    { const { g, os } = scene(m, 235 + MODES.indexOf(m)); const jp = put(g, JN); g.hand.push(inst(g, 'Memnite'), inst(g, 'Ornithopter'), inst(g, 'Plains')); G.touch(g);
      mapAct(g, jp, /^Transform/, seated, qs);
      const okT = /Tomb of Aclazotz/.test(jp.card.name) && jp.card.isBackFace && g.hand.length === 0 && g.graveyard.length === 3 && jp.tapped;
      check(`Journal [${m}]: {2}, {T}, discard your hand: it transforms into The Tomb of Aclazotz (the hand goes to the graveyard, it stays tapped)`, okT, jp.card.name + ' hand ' + g.hand.length + ' gy ' + g.graveyard.length + ' tapped ' + jp.tapped);
      mark(JN + ' (transform)', m, okT ? 'ok' : 'FAIL'); }
    // back face: {T}: cast a creature spell from your graveyard; finality counter and Vampire
    { const { g, os } = scene(m, 240 + MODES.indexOf(m)); const jp = put(g, JN); G.transformPerm(g, jp, [], true); jp.tapped = false; g.graveyard.push(inst(g, 'Serra Angel'), inst(g, 'Memnite')); G.touch(g);
      const bm = G.abilityMenu(g, jp), cast0 = bm.find(e => /cast a creature spell from your graveyard/i.test(e.label));
      check(`Journal [${m}]: the back face lists "cast a creature spell from your graveyard"`, !!cast0 && cast0.ok, JSON.stringify(bm.map(e => e.label.slice(0, 50) + (e.ok ? '' : ' [' + e.why + ']'))));
      mapAct(g, jp, /cast a creature spell from your graveyard/i, seated, qs);
      const sa = g.battlefield.find(q => q.card.name === 'Serra Angel'); const okC = !!sa && sa.other && sa.other.finality === 1 && /Vampire/.test(sa.card.type_line) && jp.tapped && !gy(g, 'Serra Angel');
      check(`Journal [${m}]: the best creature (Serra Angel) is cast from the graveyard: it enters with a finality counter and is a Vampire too`, okC, nm(g) + ' ' + (sa && sa.card.type_line));
      if (sa) { const ev = []; G.leavePerm(g, sa, ev); G.flushLeaves(g, ev); check(`Journal [${m}]: when it dies it is exiled instead (finality)`, g.exile.some(i => i.card.name === 'Serra Angel') && !gy(g, 'Serra Angel'), 'exile ' + g.exile.map(i => i.card.name)); }
      check(`Journal [${m}]: every question has legal options`, legalQs(qs), qs.map(x => x.d.kind + ':' + x.d.what));
      mark(JN + ' (back face)', m, okC ? 'ok' : 'FAIL'); }
  }
});
// Goldfish: the real Simulate path, 20 short games per card with the card x4 in the deck: nothing throws
const OPTS = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
for (const n of ['Sharpshooter Elf', 'Sunset Strikemaster', 'Arashi, the Sky Asunder', 'Treasure Map // Treasure Cove', 'Meathook Massacre II', 'Constricting Sliver', 'Harmonic Sliver', 'Lavabelly Sliver', "Tarrian's Journal", 'Mardu Siegebreaker']) T(n + ' goldfish', () => {
  const cards = [...new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Ornithopter', 'Sol Ring', 'Wall of Omens', n])].map(x => { const c = find(x); c.qty = /^(Plains|Island|Swamp|Mountain|Forest)$/.test(x) ? 8 : x === n ? 4 : 2; return c; });
  const d = G.buildDeck(cards, []); let threw = 0, seen = 0, err = '';
  for (let i = 0; i < 20; i++) { try { const g = G.simulate(d, OPTS, 900 + i); const c = d.unique.find(x => x.name === n || x.name.split(' // ')[0] === n); if (g.castTurn && g.castTurn[c.uid] != null) seen++; } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check(`${n} [goldfish]: 20 Simulate games, none throws (cast in ${seen})`, threw === 0, err); mark(n, 'goldfish', threw ? 'FAIL' : seen ? `ok (cast in ${seen}/20)` : 'ok (no throw)');
});
// Remote (two devices): a question goes to seat 0 only, both devices end identical
const remoteRun = r => T(r.n + ' remote', () => {
  const dev = () => { const P = G.newPod([deck, deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]); P.games.forEach(clear); const g = P.games[0], o = P.games[1]; lands(g); lands(o); foe(o);
    if (r.pre) r.pre(g, [o]);
    if (r.re) { const p = put(g, r.n); G.touch(g); const idx = G.abilityMenu(g, p).findIndex(e => e.ok && r.re.test(e.label)); return { P, iid: p.iid, idx }; }
    const i = inst(g, r.n); g.hand.push(i); return { P, iid: i.iid }; };
  const A = dev(), B = dev(), sent = [], asked = [];
  const run = d => gs => { const g = gs[0]; if (r.re) return G.useAbility(g, g.battlefield.find(x => x.iid === d.iid), d.idx); return G.castCard(g, g.hand.find(x => x.iid === d.iid)); };
  if (r.re && A.idx < 0) { check(`${r.n} [remote]: the ability is usable`, false); return; }
  D.resolveSync(A.P.games, 0, run(A), q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.P.games, 0, run(B), () => sent.shift());
  const same = D.dump(A.P.games) === D.dump(B.P.games), seat0 = asked.every(a => /^0:/.test(a)), moved = D.dump(A.P.games) !== D.dump(dev().P.games);
  check(`${r.n} [remote]: questions to seat 0 only, both devices identical, and the card did something`, same && seat0 && moved, asked.join(' ')); mark(r.n, 'remote', same && seat0 && moved ? 'ok' : 'FAIL');
});
remoteRun({ n: 'Treasure Map // Treasure Cove', re: /landmark/ });
remoteRun({ n: "Tarrian's Journal", re: /^Draw a card/, pre: g => { put(g, 'Memnite'); } });
remoteRun({ n: 'Mardu Siegebreaker', pre: g => { put(g, 'Wall of Omens'); } });
for (const n of ['Constricting Sliver', 'Lavabelly Sliver']) remoteRun({ n });
remoteRun({ n: 'Harmonic Sliver', pre: (g, os) => os.forEach(o => put(o, 'Sol Ring')) });
for (const sp of FL.concat(FA)) remoteRun({ n: sp.n, pre: sp.pre, re: sp.re });
// Meathook II, remote: the question goes to the seat whose creature died (seat 1), both devices end identical
T('Meathook Massacre II remote', () => {
  const dev = () => { const P = G.newPod([deck, deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]); P.games.forEach(clear); const g = P.games[0], o = P.games[1]; lands(g); lands(o); foe(o); put(g, 'Meathook Massacre II'); return P; };
  const A = dev(), B = dev(), sent = {}, asked = [];
  const run = gs => { const o = gs[1]; const q = o.battlefield.find(x => x.card.name === 'Serra Angel'), ev = []; G.leavePerm(o, q, ev); G.flushLeaves(o, ev); return ev; };
  const both = (games, choose) => { const answers = {}; for (;;) { const r = D.attemptSeats(games, [0, 1], run, answers); if (r.done) return r; const pick = choose(r.ask); (answers[r.ask.seat] = answers[r.ask.seat] || []).push({ sig: r.ask.sig, pick }); } };
  both(A.games, q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; (sent[q.seat] = sent[q.seat] || []).push(p); return p; });
  both(B.games, q => sent[q.seat].shift());
  const same = D.dump(A.games) === D.dump(B.games);
  check('Meathook Massacre II [remote]: the pay-3-life question goes to seat 1 (the owner of the creature that died) only, both devices identical', same && asked.length >= 1 && asked.every(a => /^1:/.test(a)), asked.join(' ') + ' same=' + same);
  mark('Meathook Massacre II (their creature)', 'remote', same && asked.every(a => /^1:/.test(a)) ? 'ok' : 'FAIL');
});
console.log('matrix ' + JSON.stringify(matrix));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
