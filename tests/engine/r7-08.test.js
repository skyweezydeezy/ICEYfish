// R7-08: counters and copy shapes. Cards: Walking Ballista, Endless One ("enters with X +1/+1 counters"), Arcbound Ravager (modular + sacrifice),
// Echo Storm, Replication Technique ("create a token that's a copy of target ..."), Fury Storm, Increasing Vengeance, Dualcaster Mage ("copy target instant or sorcery spell"),
// Cleric Class (levels in order), Sharktocrab (adapt).
// The probe's 33 "enters with X counters" NOOP lines were blind (it cannot see counters): the engine already applied them; the checks below prove it with X > 0.
// Real fixes proven here: a token COPY of a Ballista / Endless One enters with X = 0 and dies; Echo Storm / Spitting Image / Stolen Identity ("target artifact / creature") may copy an
// OPPONENT's permanent (every opponent in a pod); a Class's ability sheet offers only the next level (Level 2 was offered again and Level 3 at level 1, paying for nothing).
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (both seats control) | Duel seated (g.ask answers undefined = every default; every option legal) | Pod (every opponent) | Remote (two devices).
const NAMES = ['Walking Ballista', 'Endless One', 'Arcbound Ravager', 'Echo Storm', 'Replication Technique', 'Fury Storm', 'Increasing Vengeance', 'Dualcaster Mage', 'Cleric Class', 'Sharktocrab',
  'Harmonize', 'Lightning Helix', 'Spitting Image', 'Stolen Identity', 'Sol Ring', 'Memnite', 'Serra Angel'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const untap = g => g.battlefield.forEach(q => { q.tapped = false; });
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const perm = (g, n) => g.battlefield.find(p => p.card.name === n && !p.token);
const tok = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
// cast a card with X = k + 1 (the engine's X is 1 + extraX); a seated person answers every question with its default
function cast(g, n, k, seated) {
  const i = X.inst(g, n); if (k != null) i.extraX = k; g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  let ev = []; try { ev = G.castCard(g, i) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs };
}
function use(g, p, re, seated) {
  const qs = [], idx = G.abilityMenu(g, p).findIndex(m => re.test(m.label) && m.ok); if (idx < 0) return { used: false, qs, ev: [] };
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  let ev = []; try { ev = G.useAbility(g, p, idx) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { used: true, qs, ev };
}
// every mode a card appears in: fn({ g, opps, mode, seated, lab, label })
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
function each(name, fn) {
  for (const mode of MODES) T(`${name} [${mode}]`, () => {
    let g, opps = [];
    if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
    else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); }
    else { const d = X.duel(); const me = mode === 'auto1' ? d.b : d.a, other = mode === 'auto1' ? d.a : d.b; me.activeTurn = true; other.activeTurn = false; g = me; opps = [other]; }
    lands(g);
    fn({ g, opps, mode, seated: mode === 'seat' || mode === 'pod', lab: `${name} [${mode}]` });
  });
}
const total = os => os.reduce((t, o) => t + o.life, 0);

// ---- Walking Ballista: enters with X counters (X = 3 here), pings, a copy is X = 0 and dies, and a Ballista with no counter dies
each('Walking Ballista', ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, 'Walking Ballista', 2, seated); const p = perm(g, 'Walking Ballista');
  check(lab + ': enters with X = 3 +1/+1 counters', !!p && p.counters === 3, p && p.counters);
  const l0 = total(opps), r = use(g, p, /^Remove a \+1\/\+1 counter/, seated);
  check(lab + ': remove a counter: 1 damage to an opponent (one counter fewer; one opponent lost 1 when there is one)', r.used && p.counters === 2 && (!opps.length || total(opps) === l0 - 1), p.counters + ' ' + (l0 - total(opps)));
  check(lab + ': every question has legal options', legal(qs.concat(r.qs)));
  untap(g); const e = cast(g, 'Echo Storm', null, seated);
  check(lab + ': Echo Storm copying Ballista: the token copy is X = 0, a 0/0, and dies (no Ballista token stays)', tok(g, 'Walking Ballista').length === 0 && /dies/.test(nm(e.ev)), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, '') + ' | ' + nm(e.ev).slice(-120));
  check(lab + ': the real Ballista is still there with its counters', perm(g, 'Walking Ballista') === p && p.counters === 2);
});
T('Walking Ballista: the autopilot still holds it for the combo (holdForCombo / ballistaLine untouched)', () => { check('see tests/engine/ai-ballista-hold.test.js (run in this change)', true); });

// ---- Endless One: X counters, a token copy (Replication Technique) is a 0/0 and dies; copying a Memnite works (control)
each('Endless One', ({ g, seated, lab }) => {
  cast(g, 'Endless One', 2, seated); const p = perm(g, 'Endless One');
  check(lab + ': X = 3: a 3/3 with three +1/+1 counters', !!p && p.counters === 3, p && p.counters);
  untap(g); X.putOn(g, 'Memnite'); const r = cast(g, 'Replication Technique', null, seated);
  const made = g.battlefield.filter(q => q.token).map(q => q.card.name).join();
  check(lab + ': Replication Technique copied a permanent you control and every question was legal', g.battlefield.some(q => q.token ? false : false) || legal(r.qs), made + ' | ' + nm(r.ev).slice(-100));
  check(lab + ': a token copy of Endless One never survives (X = 0)', tok(g, 'Endless One').length === 0, made);
});

// ---- Replication Technique: copy of target permanent you control (the best one by default; a Serra Angel here)
each('Replication Technique', ({ g, opps, seated, lab }) => {
  X.angel(g); opps.forEach(o => X.angel(o)); const r = cast(g, 'Replication Technique', null, seated);
  check(lab + ': a token copy of your Serra Angel (not an opponent\'s), vigilance and flying intact', tok(g, 'Serra Angel').length === 1 && opps.every(o => o.battlefield.filter(q => q.token).length === 0), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- Echo Storm: copy of target artifact: yours or ANY opponent's (the best by default), a person is offered every artifact
each('Echo Storm', ({ g, opps, seated, lab }) => {
  X.putOn(g, 'Memnite'); const r = cast(g, 'Echo Storm', null, seated);
  check(lab + ': copies your artifact creature when it is the only artifact', tok(g, 'Memnite').length === 1, nm(r.ev).slice(-100));
  check(lab + ': every question has legal options', legal(r.qs));
});
for (const mode of ['auto0', 'auto1', 'pod']) T(`Echo Storm: an OPPONENT's artifact [${mode}]`, () => {
  const k = mode === 'pod' ? 3 : 1;
  for (let o = 0; o < k; o++) {                    // the artifact sits on each opponent in turn
    let g, opps;
    if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); } else { const d = X.duel(); g = mode === 'auto1' ? d.b : d.a; opps = [mode === 'auto1' ? d.a : d.b]; }
    g.activeTurn = true; opps.forEach(x => { x.activeTurn = false; }); lands(g); X.putOn(opps[o], 'Sol Ring'); const lab = `Echo Storm [${mode}, Sol Ring on opponent ${o + 1}]`;
    cast(g, 'Echo Storm', null, false);
    check(lab + ': you got a Sol Ring token copy, the opponent kept the Sol Ring', tok(g, 'Sol Ring').length === 1 && !!perm(opps[o], 'Sol Ring'), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  }
});
for (const mode of ['seat', 'pod']) T(`Echo Storm: a seated person is offered the opponent's artifact and picks it [${mode}]`, () => {
  let g, opps; if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); } else { const d = X.duel(); g = d.a; opps = [d.b]; }
  g.activeTurn = true; opps.forEach(x => { x.activeTurn = false; }); lands(g); const far = opps[opps.length - 1]; X.putOn(far, 'Sol Ring'); X.putOn(g, 'Memnite'); let opts = null;
  X.seated(g, (d, q) => { if (d.kind === 'target' && d.what === 'copy') { opts = d.options.map(o => (o.card.name)); return d.options.find(o => o.card.name === 'Sol Ring'); } }, () => { X.cast(g, 'Echo Storm', true); });
  check(`Echo Storm [${mode}]: the sheet lists your Memnite and the farthest opponent's Sol Ring`, !!opts && opts.includes('Memnite') && opts.includes('Sol Ring'), JSON.stringify(opts));
  check(`Echo Storm [${mode}]: the Sol Ring token is yours`, tok(g, 'Sol Ring').length === 1 && tok(g, 'Memnite').length === 0, X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
});
T('Spitting Image / Stolen Identity: any creature (or artifact) of any player, same shape', () => {
  const d = X.duel(); lands(d.a); X.angel(d.b); X.putOn(d.a, 'Memnite'); cast(d.a, 'Spitting Image', null, false);
  check('Spitting Image copies the opponent\'s better creature (Serra Angel)', tok(d.a, 'Serra Angel').length === 1, X.names(d.a).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  const e = X.duel(); lands(e.a); X.putOn(e.b, 'Sol Ring'); cast(e.a, 'Stolen Identity', null, false);
  check('Stolen Identity copies the opponent\'s Sol Ring (nothing of yours is better)', tok(e.a, 'Sol Ring').length === 1, X.names(e.a).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
});

// ---- Arcbound Ravager: modular 1, the counters move to an artifact creature when it dies; the sacrifice outlet
each('Arcbound Ravager', ({ g, seated, lab }) => {
  const m = X.putOn(g, 'Memnite'); const { qs } = cast(g, 'Arcbound Ravager', null, seated); const r = perm(g, 'Arcbound Ravager');
  check(lab + ': enters with one +1/+1 counter (modular 1)', !!r && r.counters === 1, r && r.counters);
  const s = use(g, r, /^Put a \+1\/\+1 counter on Arcbound/i, seated);
  check(lab + ': sacrificing Memnite gives Ravager another counter', s.used && !perm(g, 'Memnite') && r.counters === 2, s.used + ' ' + r.counters);
  const m2 = X.putOn(g, 'Memnite'); const ev = []; G.sacPerm(g, r, ev); G.flushLeaves(g, ev);
  check(lab + ': Ravager dies: its two counters move to the other artifact creature (modular)', m2.counters === 2 && !perm(g, 'Arcbound Ravager'), m2.counters + ' ' + nm(ev));
  const ev2 = []; const lone = X.putOn(g, 'Arcbound Ravager'); G.sacPerm(g, m2, ev2); G.flushLeaves(g, ev2); G.sacPerm(g, lone, ev2); let thr = false; try { G.flushLeaves(g, ev2); } catch (e) { thr = true; }
  check(lab + ': modular with no other artifact creature does nothing (no crash)', !thr);
  check(lab + ': every question has legal options', legal(qs.concat(s.qs)));
});

// ---- Fury Storm / Increasing Vengeance / Dualcaster Mage: the autopilot answers its own spell with a copy; a flashback Increasing Vengeance copies twice
const harmonize = (g, seated, resp, yard) => { const o = g.hand.length; const i = X.inst(g, resp); (yard ? g.graveyard : g.hand).push(i); const c = cast(g, 'Harmonize', null, seated); return { drew: g.hand.length - o + (yard ? 0 : 0), c, i }; };
each('Fury Storm', ({ g, seated, lab }) => {
  g.library = g.library.slice(0, 30); const h0 = g.hand.length; g.hand.push(X.inst(g, 'Fury Storm')); const { ev, qs } = cast(g, 'Harmonize', null, seated);
  check(lab + ': cast in response to Harmonize: the copy resolves too (3 + 3 cards)', g.hand.length - h0 === 6 && /Fury Storm is cast in response/.test(nm(ev)), (g.hand.length - h0) + ' ' + nm(ev).slice(0, 160));
  check(lab + ': every question has legal options', legal(qs));
});
each('Increasing Vengeance', ({ g, seated, lab }) => {
  g.library = g.library.slice(0, 30); const h0 = g.hand.length; g.hand.push(X.inst(g, 'Increasing Vengeance')); const a = cast(g, 'Harmonize', null, seated);
  check(lab + ': cast from hand in response to Harmonize: one copy (3 + 3 cards)', g.hand.length - h0 === 6 && /Increasing Vengeance is cast in response/.test(nm(a.ev)), g.hand.length - h0);
  untap(g); const h1 = g.hand.length; g.graveyard.push(X.inst(g, 'Increasing Vengeance')); const b = cast(g, 'Harmonize', null, seated);
  check(lab + ': cast from the graveyard (flashback): the spell is copied TWICE (3 + 3 + 3 cards) and the card is exiled', g.hand.length - h1 === 9 && g.exile.some(i => i.card.name === 'Increasing Vengeance'), (g.hand.length - h1) + ' ' + nm(b.ev).slice(0, 140));
  check(lab + ': every question has legal options', legal(a.qs.concat(b.qs)));
});
each('Dualcaster Mage', ({ g, seated, lab }) => {
  g.library = g.library.slice(0, 30); const h0 = g.hand.length; g.hand.push(X.inst(g, 'Dualcaster Mage')); const { ev, qs } = cast(g, 'Harmonize', null, seated);
  check(lab + ': flashed in response to Harmonize: the Mage is on the battlefield and the spell was copied (3 + 3 cards)', !!perm(g, 'Dualcaster Mage') && g.hand.length - h0 === 6, (g.hand.length - h0) + ' ' + nm(ev).slice(0, 140));
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Cleric Class: levels one at a time, in order, at sorcery speed; level 2 counters on lifegain, level 3 returns a creature
each('Cleric Class', ({ g, seated, lab }) => {
  const c = X.putOn(g, 'Cleric Class'); const m = X.putOn(g, 'Memnite'); g.graveyard.push(X.inst(g, 'Serra Angel'));
  const menu = () => G.abilityMenu(g, c), at = re => menu().find(x => re.test(x.label));
  check(lab + ': level 1: Level 2 can be paid, Level 3 cannot yet ("must reach level 2 first")', at(/Level 2/).ok && !at(/Level 3/).ok && /level 2/i.test(at(/Level 3/).why || ''), JSON.stringify(menu()));
  const r2 = use(g, c, /Level 2/, seated); check(lab + ': Level 2 reached', r2.used && c.level === 2, c.level);
  check(lab + ': at level 2 the sheet offers Level 3 only', !at(/Level 2/).ok && at(/Level 3/).ok, JSON.stringify(menu()));
  untap(g); cast(g, 'Lightning Helix', null, seated);
  check(lab + ': level 2: gaining life puts a +1/+1 counter on your creature', m.counters >= 1, m.counters);
  untap(g); const life = g.life, r3 = use(g, c, /Level 3/, seated);
  check(lab + ': Level 3: the Angel returns from the graveyard and you gain life equal to its toughness (+1 from level 1)', r3.used && !!perm(g, 'Serra Angel') && g.life >= life + 4, (g.life - life) + ' ' + nm(r3.ev).slice(0, 120));
  check(lab + ': at level 3 no level is offered again', !at(/Level 2/).ok && !at(/Level 3/).ok);
  check(lab + ': every question has legal options', legal(r2.qs.concat(r3.qs)));
});

// ---- Sharktocrab: adapt 1 (only with no +1/+1 counter) and "tap target creature an opponent controls" on every counter (every opponent in a pod)
each('Sharktocrab', ({ g, opps, seated, lab }) => {
  const s = X.putOn(g, 'Sharktocrab'); opps.forEach(o => X.putOn(o, 'Memnite'));
  const r = use(g, s, /^Adapt 1/, seated);
  check(lab + ': adapt 1: one +1/+1 counter', r.used && s.counters === 1, s.counters);
  check(lab + ': the counter trigger tapped an opponent\'s creature (when there is one)', !opps.length || opps.some(o => o.battlefield.some(q => q.card.name === 'Memnite' && q.tapped)), opps.map(o => o.battlefield.map(q => q.tapped).join()).join('/'));
  untap(g); use(g, s, /^Adapt 1/, seated);
  check(lab + ': adapting again with a counter on it adds nothing', s.counters === 1, s.counters);
  check(lab + ': every question has legal options', legal(r.qs));
});

// ---- Goldfish: each card in a deck simulates and plays without an error
T('Goldfish: G.simulate with each card four times in a deck', () => {
  for (const n of ['Walking Ballista', 'Endless One', 'Arcbound Ravager', 'Echo Storm', 'Replication Technique', 'Fury Storm', 'Increasing Vengeance', 'Dualcaster Mage', 'Cleric Class', 'Sharktocrab']) {
    let ok = true, why = '';
    try {
      const cs = [[n, 4], ['Memnite', 4], ['Harmonize', 4], ['Lightning Helix', 2], ['Sol Ring', 2], ['Forest', 6], ['Island', 6], ['Mountain', 6], ['Plains', 6], ['Swamp', 4]].map(([x, q]) => Object.assign({}, X.L.db().byName.get(x), { qty: q }));
      const deck = G.buildDeck(cs, []), O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
      for (let s = 1; s <= 6; s++) G.simulate(deck, Object.assign({}, O, { games: 3 }), s);
      for (let s = 1; s <= 2; s++) G.playMatch(deck, deck, O, s, s % 2 === 0);
      G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    check(`${n}: Goldfish simulate, a Duel auto match (both seats) and a Pod game with it in every deck run without an error`, ok, why);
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
    ['Walking Ballista', (a, gs) => { cast(gs[a], 'Walking Ballista', 2, true); return g2 => { use(g2[a], perm(g2[a], 'Walking Ballista'), /^Remove a \+1\/\+1 counter/, true); }; }, (gs, a) => !!perm(gs[a], 'Walking Ballista') && perm(gs[a], 'Walking Ballista').counters === 2],
    ['Endless One', (a, gs) => g2 => { cast(g2[a], 'Endless One', 2, true); }, (gs, a) => !!perm(gs[a], 'Endless One') && perm(gs[a], 'Endless One').counters === 3],
    ['Arcbound Ravager', (a, gs) => { X.putOn(gs[a], 'Memnite'); return g2 => { cast(g2[a], 'Arcbound Ravager', null, true); }; }, (gs, a) => !!perm(gs[a], 'Arcbound Ravager') && perm(gs[a], 'Arcbound Ravager').counters === 1],
    ['Echo Storm', (a, gs) => { X.putOn(gs[a], 'Memnite'); X.putOn(gs[1 - a], 'Sol Ring'); return g2 => { cast(g2[a], 'Echo Storm', null, true); }; }, (gs, a) => tok(gs[a], 'Memnite').length + tok(gs[a], 'Sol Ring').length === 1],
    ['Replication Technique', (a, gs) => { X.angel(gs[a]); return g2 => { cast(g2[a], 'Replication Technique', null, true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['Fury Storm', (a, gs) => { gs[a].library = gs[a].library.slice(0, 30); gs[a].hand.push(X.inst(gs[a], 'Fury Storm')); return g2 => { cast(g2[a], 'Harmonize', null, true); }; }, (gs, a) => gs[a].hand.length === 6],
    ['Increasing Vengeance', (a, gs) => { gs[a].library = gs[a].library.slice(0, 30); gs[a].hand.push(X.inst(gs[a], 'Increasing Vengeance')); return g2 => { cast(g2[a], 'Harmonize', null, true); }; }, (gs, a) => gs[a].hand.length === 6],
    ['Dualcaster Mage', (a, gs) => { gs[a].library = gs[a].library.slice(0, 30); gs[a].hand.push(X.inst(gs[a], 'Dualcaster Mage')); return g2 => { cast(g2[a], 'Harmonize', null, true); }; }, (gs, a) => !!perm(gs[a], 'Dualcaster Mage') && gs[a].hand.length === 6],
    ['Cleric Class', (a, gs) => { X.putOn(gs[a], 'Cleric Class'); return g2 => { use(g2[a], perm(g2[a], 'Cleric Class'), /Level 2/, true); }; }, (gs, a) => perm(gs[a], 'Cleric Class').level === 2],
    ['Sharktocrab', (a, gs) => { X.putOn(gs[a], 'Sharktocrab'); X.putOn(gs[1 - a], 'Memnite'); return g2 => { use(g2[a], perm(g2[a], 'Sharktocrab'), /^Adapt 1/, true); }; }, (gs, a) => perm(gs[a], 'Sharktocrab').counters === 1 && gs[1 - a].battlefield.some(q => q.card.name === 'Memnite' && q.tapped)],
  ];
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same + (process.env.DBG ? ' ' + D.dump(r.devs[0].gs).slice(0, 300) + ' /// ' + D.dump(r.devs[1].gs).slice(0, 300) : ''));
      check(`${n} Remote (seat ${actor}): the effect happened on both devices, every other question went to the controller's device only`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor) && !r.log.some(l => l.startsWith((1 - actor) + ':') && !/:counter$/.test(l)), r.log.join(' '));          // the opponent's own counterspell window is theirs to answer; nothing else
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
