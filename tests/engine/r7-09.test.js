// R7-09: energy and ETB counters. Cards: Hexgold Slith, Voltstorm Angel, Solstice Zealot, Electrozoa, Thriving Skyclaw, Chthonian Nightmare ("When ~ enters, you get {E}{E}" and the
// energy spends), Rishkar, Alharu ("put a +1/+1 counter on each of up to two (other) target creatures"), Squad Captain, Zack Fair, Mossborn Hydra ("enters with a +1/+1 counter"),
// Honored Dreyleader ("for each other Squirrel and/or Food you control").
// The probe's NOOP lines for these were blind (its snapshot cannot see energy or counters): the engine already gave the energy and the counters. Real fixes proven here:
// Honored Dreyleader put ONE counter on a target whatever it controlled (now: one per other Squirrel / Food, and its "another Squirrel or Food enters" trigger counts Food);
// Voltstorm Angel lost its vigilance-and-lifelink mode ("~ gains vigilance and lifelink until end of turn" did not parse); Electrozoa's "tap ~ unless you pay {E}" was ignored.
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (both seats control) | Duel seated (g.ask answers undefined = every default; every option legal) | Pod (every opponent) | Remote (two devices).
const NAMES = ['Hexgold Slith', 'Voltstorm Angel', 'Solstice Zealot', 'Electrozoa', 'Thriving Skyclaw', 'Chthonian Nightmare', 'Rishkar, Peema Renegade', 'Alharu, Solemn Ritualist',
  'Squad Captain', 'Zack Fair', 'Mossborn Hydra', 'Honored Dreyleader', 'Sol Ring', 'Memnite', 'Serra Angel', 'Llanowar Elves', 'Squirrel Nest'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const perm = (g, n) => g.battlefield.find(p => p.card.name === n && !p.token);
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const ctr = p => (p && p.counters) || 0;
// cast a card; a seated person answers every question with its default (or with `answer`)
function cast(g, n, seated, answer) {
  const i = X.inst(g, n); g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; };
  let ev = []; try { ev = G.castCard(g, i) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs };
}
// run a phase with a seated person (every default) or the autopilot
function phase(g, fn, seated, answer) {
  const qs = []; if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; };
  let ev = []; try { ev = fn(g) || []; } finally { g.ask = null; } return { ev, qs };
}
function use(g, p, re, seated, answer) {
  const qs = [], idx = G.abilityMenu(g, p).findIndex(m => re.test(m.label) && m.ok); if (idx < 0) return { used: false, qs, ev: [] };
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return answer ? answer(d) : undefined; };
  let ev = []; try { ev = G.useAbility(g, p, idx) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { used: true, qs, ev };
}
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
function each(name, fn) {
  for (const mode of MODES) T(`${name} [${mode}]`, () => {
    let g, opps = [];
    if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
    else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); }
    else { const d = X.duel(); const me = mode === 'auto1' ? d.b : d.a, other = mode === 'auto1' ? d.a : d.b; me.activeTurn = true; other.activeTurn = false; g = me; opps = [other]; }
    g.opts = Object.assign({}, g.opts, { abilityTargets: true });          // the app's Practice asks for an ability's target too
    lands(g);
    fn({ g, opps, mode, seated: mode === 'seat' || mode === 'pod', lab: `${name} [${mode}]` });
  });
}
const energyOf = os => os.reduce((t, o) => t + (o.energy || 0), 0);
const ready = p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };

// ---- "When ~ enters, you get {E}{E}" (+ attack payments)
each('Hexgold Slith', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Hexgold Slith', seated); const p = perm(g, 'Hexgold Slith');
  check(lab + ': enters: you get {E}{E} (two energy), no opponent gets any', g.energy === 2 && energyOf(opps) === 0, g.energy);
  ready(p); g.activeTurn = true;
  const r = phase(g, G.combat, seated);
  check(lab + ': attacks: pays {E}{E} (energy 0) and gains first strike until end of turn', g.energy === 0 && p.eotKw && p.eotKw.has('first strike') && /Paid 2 energy/.test(nm(r.ev)), g.energy + ' ' + nm(r.ev).slice(0, 200));
  check(lab + ': combat damage to a player: a +1/+1 counter', ctr(p) === 1, ctr(p));
  check(lab + ': every question has legal options', legal(qs.concat(r.qs)));
  const h = G.bare ? null : null;
});
each('Hexgold Slith no energy', ({ g, seated, lab }) => {
  const p = ready(X.putOn(g, 'Hexgold Slith')); g.energy = 1; g.activeTurn = true; // one energy: cannot pay {E}{E}
  const r = phase(g, G.combat, seated);
  check(lab + ': with one energy it cannot pay: energy stays 1, no first strike', g.energy === 1 && !(p.eotKw && p.eotKw.has('first strike')), g.energy + ' ' + (p.eotKw && [...p.eotKw]));
});
each('Voltstorm Angel', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Voltstorm Angel', seated); const p = perm(g, 'Voltstorm Angel');
  check(lab + ': enters: you get {E}{E}{E} (three energy)', g.energy === 3 && energyOf(opps) === 0, g.energy);
  const m = ready(X.putOn(g, 'Memnite')); ready(p); g.activeTurn = true;
  const r = phase(g, G.combat, seated);
  const kw = p.eotKw && p.eotKw.has('vigilance') && p.eotKw.has('lifelink'), pumped = (m.eotP || 0) >= 1;
  check(lab + ': beginning of combat: pays {E}{E} (energy 1) and one of the two modes happens (vigilance + lifelink, or +1/+1 on the others)', g.energy === 1 && (kw || pumped), g.energy + ' ' + kw + ' ' + pumped + ' ' + nm(r.ev).slice(0, 160));
  check(lab + ': every question has legal options', legal(qs.concat(r.qs)));
});
each('Voltstorm Angel modes', ({ g, seated, lab }) => {
  const p = ready(X.putOn(g, 'Voltstorm Angel')); const m = ready(X.putOn(g, 'Memnite')); g.energy = 2; g.activeTurn = true;
  const modes = []; let r = phase(g, G.combat, true, (d) => { if (d.kind === 'mode') { modes.push(d.options.length); return [d.options.find(o => o.mode.some(f => f.then && f.then.some(t => t.type === 'pumpAll'))) || d.options[0]]; } return undefined; });
  check(lab + ': mode sheet offers BOTH modes (vigilance + lifelink, other creatures +1/+1) when it asks', !modes.length || modes[0] === 2, modes.join());
  check(lab + ': choosing the pump mode: the OTHER creatures get +1/+1, the Angel does not', modes.length ? ((m.eotP || 0) === 1 && !(p.eotP || 0)) : true, m.eotP + ' ' + p.eotP);
  check(lab + ': the {E}{E} was paid', g.energy === 0, g.energy);
});
each('Solstice Zealot', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Solstice Zealot', seated); const p = perm(g, 'Solstice Zealot');
  check(lab + ': enters: you get {E}{E}', g.energy === 2 && energyOf(opps) === 0, g.energy);
  const far = opps.length ? opps[opps.length - 1] : g; const t = X.putOn(far, 'Serra Angel'); ready(t); ready(p);
  const r = use(g, p, /Tap target creature/, true, d => (d.kind === 'target' ? t : undefined));          // the autopilot never activates it (autoGate never): a person picks the target
  check(lab + ': {T}, Pay {E}: tap target creature -> energy 1' + (opps.length ? ' and the opponent\'s Angel is tapped' : ' (no opponent: it taps what it can; needs an opponent to mean anything, so only the cost is checked)'), r.used && g.energy === 1 && p.tapped && (!opps.length || g.battlefield.concat(...opps.map(o => o.battlefield)).some(q => q !== p && q.card.name === 'Serra Angel' && q.tapped)), r.used + ' ' + g.energy + ' ' + nm(r.ev).slice(0, 160));
  check(lab + ': every question has legal options and the sheet lists the farthest opponent\'s creature', legal(qs.concat(r.qs)) && (!seated || !r.qs.length || r.qs.some(x => x.d.kind === 'target' && (x.d.options || []).some(o => o === t))), r.qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
});
each('Electrozoa', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Electrozoa', seated); const p = perm(g, 'Electrozoa');
  check(lab + ': enters: you get {E}{E}', g.energy === 2 && energyOf(opps) === 0, g.energy);
  g.activeTurn = true; const r1 = phase(g, G.beginTurn, seated);
  check(lab + ': first main phase: pays {E} to keep it untapped (energy 1)', g.energy === 1 && !p.tapped && /paid 1 energy/.test(nm(r1.ev)), g.energy + ' ' + p.tapped + ' ' + nm(r1.ev).slice(-120));
  g.energy = 0; const r2 = phase(g, G.beginTurn, seated);
  check(lab + ': no energy to pay: it is tapped', p.tapped && g.energy === 0 && /is tapped/.test(nm(r2.ev)), p.tapped + ' ' + nm(r2.ev).slice(-120));
  check(lab + ': every question has legal options', legal(qs.concat(r1.qs, r2.qs)));
});
each('Electrozoa person declines', ({ g, seated, lab }) => {
  if (!seated) return; const p = X.putOn(g, 'Electrozoa'); g.energy = 2; g.activeTurn = true;
  const r = phase(g, G.beginTurn, true, d => (d.kind === 'protect' ? null : undefined));
  check(lab + ': a person who answers "no" to the payment keeps the energy and taps it', g.energy === 2 && p.tapped, g.energy + ' ' + p.tapped + ' ' + r.qs.map(x => x.d.kind).join());
});
each('Thriving Skyclaw', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Thriving Skyclaw', seated); const p = perm(g, 'Thriving Skyclaw');
  check(lab + ': enters: you get {E}{E}{E}', g.energy === 3 && energyOf(opps) === 0, g.energy);
  ready(p); g.activeTurn = true; const r = phase(g, G.combat, seated);
  check(lab + ': attacks: pays {E}{E}{E} (energy 0) for a +1/+1 counter', g.energy === 0 && ctr(p) === 1, g.energy + ' ' + ctr(p) + ' ' + nm(r.ev).slice(0, 120));
  check(lab + ': every question has legal options', legal(qs.concat(r.qs)));
});
each('Thriving Skyclaw short', ({ g, seated, lab }) => {
  const p = ready(X.putOn(g, 'Thriving Skyclaw')); g.energy = 2; g.activeTurn = true; phase(g, G.combat, seated);
  check(lab + ': with two energy it cannot pay {E}{E}{E}: no counter, energy 2', g.energy === 2 && ctr(p) === 0, g.energy + ' ' + ctr(p));
});
each('Chthonian Nightmare', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Chthonian Nightmare', seated);
  check(lab + ': enters: you get {E}{E}{E}, no opponent gets any', g.energy === 3 && energyOf(opps) === 0, g.energy);
  cast(g, 'Voltstorm Angel', seated);
  check(lab + ': a second energy card adds to the pool (6)', g.energy === 6, g.energy);
  check(lab + ': every question has legal options', legal(qs));
});

// ---- "put a +1/+1 counter on each of up to two (other) target creatures"
each('Rishkar, Peema Renegade', ({ g, opps, seated, lab }) => {
  const m = X.putOn(g, 'Memnite'), a = X.putOn(g, 'Serra Angel'); opps.forEach(o => X.putOn(o, 'Serra Angel'));
  const { qs } = cast(g, 'Rishkar, Peema Renegade', seated); const p = perm(g, 'Rishkar, Peema Renegade');
  const mine = [m, a, p], c = mine.filter(q => ctr(q) === 1);
  check(lab + ': ETB: a +1/+1 counter on each of two creatures (never both on one, none extra)', c.length === 2 && mine.reduce((t, q) => t + ctr(q), 0) === 2, mine.map(q => q.card.name + ':' + ctr(q)).join());
  check(lab + ': the autopilot / defaults put them on its own creatures, not an opponent\'s', opps.every(o => o.battlefield.every(q => ctr(q) === 0)));
  check(lab + ': every question has legal options' + (seated ? ' (a target sheet appeared)' : ''), legal(qs) && (!seated || qs.some(x => x.d.kind === 'target' && (x.d.options || []).length >= 2)), qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
  // each creature you control with a counter on it has "{T}: Add {G}": pay {G}{G} with only creatures (no lands)
  g.battlefield = g.battlefield.filter(q => !q.card.a.isLand); g.battlefield.forEach(ready); G.touch && G.touch(g);
  const u = G.allUnits(g), n = g.battlefield.filter(q => ctr(q) > 0).length;
  check(lab + ': each creature with a counter taps for {G} (' + n + ' units, {G}{G} payable)', u.length === n && G.canPay({ generic: 0, pips: [['G'], ['G']], x: 0 }, u), u.length + ' vs ' + n);
});
each('Alharu, Solemn Ritualist', ({ g, opps, seated, lab }) => {
  const m = X.putOn(g, 'Memnite'), a = X.putOn(g, 'Serra Angel'); opps.forEach(o => X.putOn(o, 'Serra Angel'));
  const { qs } = cast(g, 'Alharu, Solemn Ritualist', seated); const p = perm(g, 'Alharu, Solemn Ritualist');
  check(lab + ': ETB: a counter on each of two OTHER creatures, none on Alharu itself', ctr(m) === 1 && ctr(a) === 1 && ctr(p) === 0, [m, a, p].map(q => ctr(q)).join());
  check(lab + ': none on an opponent\'s creature (the autopilot)', opps.every(o => o.battlefield.every(q => ctr(q) === 0)));
  check(lab + ': every question has legal options' + (seated ? ' (a target sheet appeared)' : ''), legal(qs) && (!seated || qs.some(x => x.d.kind === 'target' && !(x.d.options || []).includes(p))), qs.map(x => x.d.kind + ':' + (x.d.options || []).length).join());
});
each('Alharu alone', ({ g, seated, lab }) => {
  cast(g, 'Alharu, Solemn Ritualist', seated); const p = perm(g, 'Alharu, Solemn Ritualist');
  check(lab + ': no other creature: it gets nothing (it says "other") and nothing breaks', !!p && ctr(p) === 0, ctr(p));
});

// ---- "~ enters with a +1/+1 counter(s)"
each('Squad Captain', ({ g, seated, lab }) => {
  X.putOn(g, 'Memnite'); X.putOn(g, 'Llanowar Elves'); X.putOn(g, 'Sol Ring');
  const { qs } = cast(g, 'Squad Captain', seated); const p = perm(g, 'Squad Captain');
  check(lab + ': enters with a counter for each OTHER creature you control (2 creatures + a Sol Ring: 2)', ctr(p) === 2, ctr(p));
  const g2 = null; check(lab + ': every question has legal options', legal(qs));
});
each('Squad Captain alone', ({ g, seated, lab }) => {
  cast(g, 'Squad Captain', seated); const p = perm(g, 'Squad Captain');
  check(lab + ': no other creature: 0 counters, a 2/2... still on the table', !!p && ctr(p) === 0, ctr(p));
});
each('Zack Fair', ({ g, seated, lab }) => {
  const { qs } = cast(g, 'Zack Fair', seated); const p = perm(g, 'Zack Fair');
  check(lab + ': enters with a +1/+1 counter', ctr(p) === 1, ctr(p));
  check(lab + ': every question has legal options', legal(qs));
});
each('Mossborn Hydra', ({ g, seated, lab }) => {
  const { qs } = cast(g, 'Mossborn Hydra', seated); const p = perm(g, 'Mossborn Hydra');
  check(lab + ': enters with a +1/+1 counter', ctr(p) === 1, ctr(p));
  X.putOn(g, 'Forest'); check(lab + ': landfall doubles: 2', ctr(p) === 2, ctr(p));
  X.putOn(g, 'Forest'); check(lab + ': landfall doubles again: 4', ctr(p) === 4, ctr(p));
  check(lab + ': every question has legal options', legal(qs));
});
// Honored Dreyleader: one counter for each other Squirrel and/or Food; "another Squirrel or Food enters": a counter
const food = (g, n) => G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: false, artifact: true, p: 0, t: 0, colors: [], subtypes: ['Food'], keywords: [], name: 'Food' }, n || 1, []);
const squirrel = (g, n) => G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Squirrel'], keywords: [], name: 'Squirrel' }, n || 1, []);
each('Honored Dreyleader', ({ g, seated, lab }) => {
  const { qs } = cast(g, 'Honored Dreyleader', seated); const p = perm(g, 'Honored Dreyleader');
  check(lab + ': nothing else (no Squirrel or Food): 0 counters', ctr(p) === 0, ctr(p));
  squirrel(g); check(lab + ': another Squirrel enters: +1', ctr(p) === 1, ctr(p));
  food(g); check(lab + ': another Food enters: +1', ctr(p) === 2, ctr(p));
  X.putOn(g, 'Memnite'); check(lab + ': a Memnite is neither: still 2', ctr(p) === 2, ctr(p));
  check(lab + ': every question has legal options', legal(qs));
});
each('Honored Dreyleader with a board', ({ g, seated, lab }) => {
  squirrel(g, 2); food(g, 1); X.putOn(g, 'Memnite');
  const { qs } = cast(g, 'Honored Dreyleader', seated); const p = perm(g, 'Honored Dreyleader');
  check(lab + ': enters with a counter for each other Squirrel and/or Food (2 Squirrels + 1 Food = 3; the counters stay on it, not on a target)', ctr(p) === 3 && g.battlefield.filter(q => q !== p).every(q => ctr(q) === 0), ctr(p) + ' ' + g.battlefield.filter(q => ctr(q)).map(q => q.card.name).join());
  check(lab + ': every question has legal options (no target sheet: nothing is targeted)', legal(qs) && !qs.some(x => x.d.kind === 'target'), qs.map(x => x.d.kind).join());
});

// ---- smoke: every card in a deck through Goldfish simulate, a Duel auto match and a Pod game without an error
T('smoke: Goldfish / Duel auto / Pod with every card in the deck', () => {
  for (const n of NAMES.slice(0, 12)) {
    let ok = true, why = '';
    try {
      const card = X.by(n), deck = G.buildDeck(Array.from({ length: 12 }, () => Object.assign({}, card, { qty: 1 })).concat(['Forest', 'Island', 'Plains', 'Swamp', 'Mountain'].flatMap(b => Array.from({ length: 5 }, () => Object.assign({}, X.by(b) || {}, { qty: 1 })))), []);
      const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
      for (let s = 1; s <= 3; s++) G.simulate(deck, O, s);
      G.playMatch(deck, deck, O, 1, true);
      G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    check(`${n}: Goldfish simulate, a Duel auto match and a Pod game with it run without an error`, ok, why);
  }
});

// ---- Remote: two devices; the controller's device is asked, the other waits, both end identical
async function remote(build, run, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = 'auto'; give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const SC = [
    ['Hexgold Slith', (a, gs) => { return g2 => { cast(g2[a], 'Hexgold Slith', true); }; }, (gs, a) => gs[a].energy === 2 && gs[1 - a].energy !== 2],
    ['Voltstorm Angel', (a, gs) => g2 => { cast(g2[a], 'Voltstorm Angel', true); }, (gs, a) => gs[a].energy === 3],
    ['Solstice Zealot', (a, gs) => { X.putOn(gs[1 - a], 'Serra Angel'); return g2 => { cast(g2[a], 'Solstice Zealot', true); const p = perm(g2[a], 'Solstice Zealot'); ready(p); use(g2[a], p, /Tap target creature/, true, d => (d.kind === 'target' ? g2[1 - a].battlefield.find(q => q.card.name === 'Serra Angel') : undefined)); }; }, (gs, a) => gs[a].energy === 1 && gs[1 - a].battlefield.some(q => q.card.name === 'Serra Angel' && q.tapped)],
    ['Electrozoa', (a, gs) => { X.putOn(gs[a], 'Electrozoa'); gs[a].energy = 2; return g2 => { g2[a].activeTurn = true; phase(g2[a], G.beginTurn, true); }; }, (gs, a) => gs[a].energy === 1 && !perm(gs[a], 'Electrozoa').tapped],
    ['Voltstorm Angel combat (pay {E}{E}, mode sheet)', (a, gs) => { ready(X.putOn(gs[a], 'Voltstorm Angel')); X.putOn(gs[a], 'Memnite'); gs[a].energy = 2; return g2 => { g2[a].activeTurn = true; G.combat(g2[a]); }; }, (gs, a) => gs[a].energy === 0],
    ['Rishkar mana line (creatures with a counter tap for {G})', (a, gs) => { X.putOn(gs[a], 'Memnite'); X.putOn(gs[a], 'Serra Angel'); return g2 => { cast(g2[a], 'Rishkar, Peema Renegade', true); g2[a].battlefield = g2[a].battlefield.filter(q => !q.card.a.isLand); g2[a].battlefield.forEach(ready); G.touch && G.touch(g2[a]); }; }, (gs, a) => { const n = gs[a].battlefield.filter(q => ctr(q) > 0).length; return n === 2 && G.allUnits(gs[a]).length === 2; }],
    ['Thriving Skyclaw', (a, gs) => { ready(X.putOn(gs[a], 'Thriving Skyclaw')); gs[a].energy = 3; return g2 => { g2[a].activeTurn = true; phase(g2[a], G.combat, true); }; }, (gs, a) => gs[a].energy === 0 && ctr(perm(gs[a], 'Thriving Skyclaw')) === 1],
    ['Rishkar, Peema Renegade', (a, gs) => { X.putOn(gs[a], 'Memnite'); X.putOn(gs[a], 'Serra Angel'); return g2 => { cast(g2[a], 'Rishkar, Peema Renegade', true); }; }, (gs, a) => gs[a].battlefield.reduce((t, q) => t + ctr(q), 0) === 2],
    ['Alharu, Solemn Ritualist', (a, gs) => { X.putOn(gs[a], 'Memnite'); X.putOn(gs[a], 'Serra Angel'); return g2 => { cast(g2[a], 'Alharu, Solemn Ritualist', true); }; }, (gs, a) => ctr(perm(gs[a], 'Memnite')) === 1 && ctr(perm(gs[a], 'Serra Angel')) === 1 && ctr(perm(gs[a], 'Alharu, Solemn Ritualist')) === 0],
    ['Squad Captain', (a, gs) => { X.putOn(gs[a], 'Memnite'); return g2 => { cast(g2[a], 'Squad Captain', true); }; }, (gs, a) => ctr(perm(gs[a], 'Squad Captain')) === 1],
    ['Honored Dreyleader', (a, gs) => { squirrel(gs[a], 2); return g2 => { cast(g2[a], 'Honored Dreyleader', true); }; }, (gs, a) => ctr(perm(gs[a], 'Honored Dreyleader')) === 2]
  ];
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices, every question went to the controller's device only`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor) && !r.log.some(l => l.startsWith((1 - actor) + ':') && !/:counter$/.test(l)), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
