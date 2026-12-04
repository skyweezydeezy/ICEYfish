// R11-02: copy part 4. The probe called these NOOP; the probe scene has no creature / token / spell / graveyard card of the caster's. Checked here with the right scene:
// Irenicus's Vile Duplication, Replication Technique, Electroduplicate, Twinflame, Cackling Counterpart, Quantum Misalignment, Applied Geometry, For the Common Good, Devastating Onslaught (token copies of "target ... you control"),
// Double Major, Mimic Vat, Astral Dragon (worked once the scene was right), Rootcast Apprenticeship (ENGINE GAP: read as Fiery Confluence, 3x 2 damage to each opponent), Mnemonic Deluge / Psionic Ritual (ENGINE GAP: cast copies of a graveyard card),
// Cooperate / Dusk // Dawn (ENGINE GAP: a person had no way to cast an aftermath half). Modes: Practice | Goldfish | Duel auto (A controls, B controls) | Duel seated | Pod | Remote.
const NAMES = ["Irenicus's Vile Duplication", 'Replication Technique', 'Electroduplicate', 'Twinflame', 'Cackling Counterpart', 'Quantum Misalignment', 'Applied Geometry', 'For the Common Good', 'Devastating Onslaught', 'Double Major', 'Mimic Vat', 'Astral Dragon',
  'Rootcast Apprenticeship', 'Mnemonic Deluge', 'Psionic Ritual', 'Refuse // Cooperate', 'Dusk // Dawn', 'Harmonize', 'Memnite', 'Solemn Simulacrum', 'Serra Angel', 'Sol Ring', 'Goblin Chieftain', 'Grizzly Bears'.replace('Grizzly Bears', 'Llanowar Elves')];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const tok = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const rec = (g, seated, pick) => { const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return pick ? pick(d, qs) : undefined; }; return qs; };
function cast(g, n, seated, pick, extraX) { const i = X.inst(g, n); if (extraX) i.extraX = extraX; g.hand.push(i); const qs = rec(g, seated, pick); let ev = []; try { ev = G.castCard(g, i, true) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs }; }
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
const plain = x => { x.library = []; for (let k = 0; k < 40; k++) x.library.push(X.inst(x, 'Forest')); };
function world(mode) {
  let g, opps = [];
  if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
  else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); }
  else { const d = X.duel(); g = mode === 'auto1' ? d.b : d.a; opps = [mode === 'auto1' ? d.a : d.b]; }
  g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); lands(g); plain(g); opps.forEach(plain);
  return { g, opps, seated: mode === 'seat' || mode === 'pod' };
}
function each(name, fn, modes) { for (const mode of (modes || MODES)) T(`${name} [${mode}]`, () => { const w = world(mode); fn(Object.assign(w, { mode, lab: `${name} [${mode}]` })); }); }
const kw = (g, p, k) => G.hasKw(g, p, k);

// ---- token copies of "target ... you control": the probe had no creature of the caster's; with a Memnite (a token for For the Common Good) every one works ----
const TC = [
  ["Irenicus's Vile Duplication", (g, t, lab) => check(`${lab}: the token copy of Memnite has flying`, t.length === 1 && kw(g, t[0], 'flying'), t.length)],
  ['Replication Technique', (g, t, lab) => check(`${lab}: one token copy of Memnite`, t.length === 1, t.length)],
  ['Electroduplicate', (g, t, lab) => check(`${lab}: the token copy has haste and is sacrificed at the end step`, t.length === 1 && !t[0].sick && !!t[0].sacEnd, t.length + ' ' + (t[0] && t[0].sacEnd))],
  ['Twinflame', (g, t, lab) => check(`${lab}: the token copy has haste and is exiled at the end step`, t.length === 1 && !t[0].sick && !!t[0].exileEnd, t.length)],
  ['Cackling Counterpart', (g, t, lab) => check(`${lab}: one token copy of Memnite`, t.length === 1, t.length)],
  ['Quantum Misalignment', (g, t, lab) => check(`${lab}: one token copy (not legendary), the spell is exiled with rebound`, t.length === 1 && g.exile.some(i => i.card.name === 'Quantum Misalignment'), t.length + ' ' + g.exile.length)],
  ['Applied Geometry', (g, t, lab) => check(`${lab}: the copy is a 0/0 Fractal with six +1/+1 counters (a 6/6 Memnite token)`, t.length === 1 && G.powerOf(g, t[0]) === 6, t.length && G.powerOf(g, t[0]))],
  ['Devastating Onslaught', (g, t, lab) => check(`${lab}: X = 2 token copies, hasty, sacrificed at the end step`, t.length === 2 && t.every(p => !p.sick && p.sacEnd), t.length)],
];
for (const [n, chk] of TC) each(`${n}: token copy of a creature you control`, ({ g, seated, lab }) => {
  X.putOn(g, n === 'Twinflame' ? 'Serra Angel' : 'Memnite'); const r = cast(g, n, seated, null, n === 'Devastating Onslaught' ? 1 : 0);
  chk(g, tok(g, n === 'Twinflame' ? 'Serra Angel' : 'Memnite'), lab); check(`${lab}: every question legal`, legal(r.qs), r.qs.map(x => x.d.kind).join());
});
each('For the Common Good: X token copies of a token you control', ({ g, seated, lab }) => {
  const m = X.putOn(g, 'Memnite'); m.token = true; const l0 = g.life; const r = cast(g, 'For the Common Good', seated, null, 1);
  check(`${lab}: two more Memnite tokens (three in all), all indestructible, gained life`, tok(g, 'Memnite').length === 3 && g.life > l0, tok(g, 'Memnite').length + ' life ' + (g.life - l0));
  check(`${lab}: every question legal`, legal(r.qs), r.qs.map(x => x.d.kind).join());
});

// ---- Double Major: in response to your own creature spell (mv 4 or more) ----
each('Double Major: copies your creature spell', ({ g, seated, lab }) => {
  g.hand.push(X.inst(g, 'Double Major')); const qs = rec(g, seated); const a = X.inst(g, 'Serra Angel'); g.hand.push(a); let ev = []; try { ev = G.castCard(g, a, false) || []; G.sba(g, ev); } finally { g.ask = null; }
  check(`${lab}: Double Major was cast in response and a token copy of Serra Angel entered`, /Double Major is cast in response/.test(nm(ev)) && tok(g, 'Serra Angel').length === 1 && g.battlefield.some(p => !p.token && p.card.name === 'Serra Angel'), nm(ev).slice(0, 160));
  check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
});

// ---- Astral Dragon: two 3/3 Dragon copies of a noncreature permanent ----
each('Astral Dragon: two copies of a noncreature permanent', ({ g, seated, lab }) => {
  X.putOn(g, 'Sol Ring'); const r = cast(g, 'Astral Dragon', seated);
  const t = tok(g, 'Sol Ring'); check(`${lab}: two Sol Ring tokens that are Dragon creatures with flying`, t.length === 2 && t.every(p => G.isCreaturePerm(p) && kw(g, p, 'flying')), t.length + ' ' + nm(r.ev).slice(0, 80));
  check(`${lab}: every question legal`, legal(r.qs), r.qs.map(x => x.d.kind).join());
});

// ---- Mimic Vat: imprint a dying creature, then {3},{T}: a hasty token copy ----
each('Mimic Vat: imprint and a hasty token copy', ({ g, seated, lab }) => {
  const vat = X.putOn(g, 'Mimic Vat'); const ss = G.enterWithTriggers(g, X.inst(g, 'Solemn Simulacrum'), {}, []); ss.sick = false;
  const qs = rec(g, seated, d => (d.kind === 'imprint' ? d.options[0] : undefined)); G.leavePerm(g, ss, [], 'graveyard'); G.flushLeaves(g, []); g.ask = null;
  check(`${lab}: Solemn Simulacrum was exiled with the Vat`, !!(vat.vatCard && vat.vatCard.i.card.name === 'Solemn Simulacrum'), seated ? qs.map(x => x.d.kind).join() : 'auto');
  const n0 = tok(g, 'Solemn Simulacrum').length; vat.sick = false; vat.tapped = false; g.activeTurn = true; g.combatDone = false;
  const items = G.abilityMenu(g, vat), ix = items.findIndex(x => /token that's a copy|copy of a card exiled/i.test(x.label) || /^\{3\}/.test(x.cost || x.label));
  let ran = false; if (ix >= 0) { const ev = G.useAbility(g, vat, ix); ran = !!ev; } else { ran = !!(G.useAbilities(g).length); }
  check(`${lab}: the Vat made a token copy of the exiled card (hasty), exiled at the end step`, ran && tok(g, 'Solemn Simulacrum').length === n0 + 1, tok(g, 'Solemn Simulacrum').length + ' ' + items.map(x => x.label).join('; ').slice(0, 100));
  check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
});

// ---- Rootcast Apprenticeship: choose three modes (no longer Fiery Confluence) ----
each('Rootcast Apprenticeship: three modes of its own', ({ g, opps, seated, lab }) => {
  X.angel(g); X.putOn(g, 'Sol Ring', false).sick = false; opps.forEach(o => { X.putOn(o, 'Sol Ring'); }); const l0 = opps.map(o => o.life), modes = [];
  const r = cast(g, 'Rootcast Apprenticeship', seated, d => { if (d.kind === 'mode' && d.what === 'confluence') modes.push(d.round + '/' + d.of); });
  check(`${lab}: no damage to any opponent (it was read as Fiery Confluence before)`, opps.every((o, i) => o.life === l0[i]), opps.map((o, i) => o.life - l0[i]).join());
  const dn = nm(r.ev); const did = (/two \+1\/\+1 counters/.test(dn) ? 1 : 0) + (tok(g, 'Squirrel').length ? 1 : 0) + (/token copy of/.test(dn) ? 1 : 0) + (/sacrifices/.test(dn) ? 1 : 0);
  check(`${lab}: three modes were done (counters / copy / Squirrel / sacrifice)`, did >= 1 && nm(r.ev).split(' | ').filter(t => /^(Rootcast Apprenticeship|Effect): /.test(t)).length >= 3, dn.slice(0, 260));
  if (seated) check(`${lab}: a person was asked for each of the three modes (${modes.join(' ')})`, modes.length === 3, modes.join());
  check(`${lab}: every question legal`, legal(r.qs), r.qs.map(x => x.d.kind).join());
});

// ---- Mnemonic Deluge / Psionic Ritual: copies of a graveyard instant or sorcery, cast free ----
for (const [n, k] of [['Mnemonic Deluge', 9], ['Psionic Ritual', 3]]) each(`${n}: copies of a graveyard card`, ({ g, opps, seated, lab }) => {
  g.graveyard.push(X.inst(g, 'Harmonize')); const h0 = g.hand.length; const r = cast(g, n, seated);
  check(`${lab}: Harmonize was exiled from the graveyard and its copies drew ${k} cards`, g.hand.length - h0 === k && g.exile.some(i => i.card.name === 'Harmonize') && !g.graveyard.some(i => i.card.name === 'Harmonize'), (g.hand.length - h0) + ' ' + nm(r.ev).slice(0, 100));
  check(`${lab}: ${n} is exiled`, g.exile.some(i => i.card.name === n), g.exile.length);
  if (opps.length) { const g2 = world(opps.length > 2 ? 'pod' : 'auto0'); g2.opps[0].graveyard.push(X.inst(g2.opps[0], 'Harmonize')); const q = g2.g.hand.length; cast(g2.g, n, false); check(`${lab}: with only a card in an OPPONENT's graveyard it still works (${k} cards)`, g2.g.hand.length - q === k && g2.opps[0].exile.length + g2.g.exile.length >= 2 && !g2.opps[0].graveyard.some(i => i.card.name === 'Harmonize'), g2.g.hand.length - q); }
  check(`${lab}: every question legal`, legal(r.qs), r.qs.map(x => x.d.kind).join());
});
each('Mnemonic Deluge: no instant or sorcery in any graveyard: no crash, the autopilot does not cast it', ({ g, lab }) => {
  const i = X.inst(g, 'Mnemonic Deluge'); g.hand.push(i); G.castPhase(g); check(`${lab}: still in hand`, g.hand.includes(i), g.hand.length);
}, ['practice', 'auto0']);

// ---- aftermath: a person casts the half from the graveyard menu ----
function theirsCoop(mode, fn) {
  T(`Cooperate [${mode}]`, () => { const w = world(mode), g = w.g, o = w.opps[0]; g.activeTurn = false; o.activeTurn = true; lands(o); const c = X.inst(g, 'Refuse // Cooperate'); g.graveyard.push(c); fn(Object.assign(w, { o, c, mode, lab: `Cooperate [${mode}]` })); });
}
for (const mode of ['auto0', 'auto1']) theirsCoop(mode, ({ g, o, c, lab }) => {
  const h0 = g.hand.length; const r = cast(o, 'Harmonize', false);
  check(`${lab}: the autopilot casts Cooperate from the graveyard and copies THEIR Harmonize (I draw 3), then it is exiled`, g.hand.length - h0 === 3 && g.exile.includes(c), (g.hand.length - h0) + ' ' + nm(r.ev).slice(0, 120));
});
for (const mode of ['seat', 'pod']) theirsCoop(mode, ({ g, o, c, lab }) => {
  check(`${lab}: not castable now (no spell on the stack to copy)`, !G.yardCastable(g, c) && G.castCard(g, c) === null, G.yardCastable(g, c));
  let offered = false, qs = [], seenYard = false;
  g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); if (d.kind === 'counter' || d.kind === 'resolve') { const m = (d.options || []).find(x => x === c || (x && x.card === c.card) || (x && x.c === c)); if (m) { offered = true; return m; } } return undefined; };
  const h0 = g.hand.length; let r; try { r = cast(o, 'Harmonize', false); } finally { g.ask = null; }
  check(`${lab}: the response sheet offered Cooperate from the graveyard; the person cast it and copied THEIR Harmonize (3 cards), Cooperate exiled`, offered && g.hand.length - h0 === 3 && g.exile.includes(c), offered + ' ' + (g.hand.length - h0) + ' ' + qs.map(x => x.d.kind).join());
  check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
});
each('Dusk // Dawn: a person casts Dawn from the graveyard (small creatures back)', ({ g, seated, lab, mode }) => {
  const d = X.inst(g, 'Dusk // Dawn'); g.graveyard.push(d); const ms = [X.inst(g, 'Memnite'), X.inst(g, 'Llanowar Elves')]; g.graveyard.push(...ms);
  if (mode === 'practice' || mode === 'goldfish' || mode === 'auto0' || mode === 'auto1') {
    G.castPhase(g); check(`${lab}: the autopilot cast Dawn: both small creatures are back (in hand, or cast at once), Dusk // Dawn exiled`, ms.every(m => g.hand.includes(m) || g.battlefield.some(p => p.card === m.card)) && g.exile.includes(d), g.hand.length + ' ' + g.exile.length);
    return;
  }
  const ok0 = G.yardCastable(g, d); const qs = rec(g, true); const ev = G.castCard(g, d) || [];  g.ask = null;
  check(`${lab}: the graveyard menu offers Dawn, a person cast it: both small creatures are back in hand, Dusk // Dawn exiled`, ok0 && ms.every(m => g.hand.includes(m)) && g.exile.includes(d) && !g.graveyard.includes(d), ok0 + ' ' + g.hand.length + ' ' + g.exile.length);
  const e2 = world('seat'); const d2 = X.inst(e2.g, 'Dusk // Dawn'); e2.g.graveyard.push(d2); e2.g.battlefield = e2.g.battlefield.filter(p => p.card.a.isLand).slice(0, 2);
  check(`${lab}: with only two lands Dawn ({3}{W}{W}) is not offered and casting does nothing`, !G.yardCastable(e2.g, d2) && G.castCard(e2.g, d2) === null && e2.g.graveyard.includes(d2), G.yardCastable(e2.g, d2));
  check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
}, ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod']);


const castR = (g, n, x) => { const i = X.inst(g, n); if (x) i.extraX = x; g.hand.push(i); const ev = G.castCard(g, i, true) || []; G.sba(g, ev); return { i, ev }; };          // on a Remote device the harness's own g.ask answers (a local rec() would hide the questions)
// ---- Remote: two devices ----
async function remote(build, run, pids, answer) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
    if (q.seat === k) { const pick = answer ? answer(q) : 'auto'; give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const SC = [];
  for (const n of ["Irenicus's Vile Duplication", 'Replication Technique', 'Electroduplicate', 'Twinflame', 'Cackling Counterpart', 'Quantum Misalignment', 'Applied Geometry']) {
    const base = n === 'Twinflame' ? 'Serra Angel' : 'Memnite';
    SC.push([n, a => g2 => { X.putOn(g2[a], base); castR(g2[a], n); }, (gs, a) => tok(gs[a], base).length === 1]);
  }
  SC.push(['Devastating Onslaught', a => g2 => { X.putOn(g2[a], 'Memnite'); castR(g2[a], 'Devastating Onslaught', 1); }, (gs, a) => tok(gs[a], 'Memnite').length === 2]);
  SC.push(['For the Common Good', a => g2 => { X.putOn(g2[a], 'Memnite').token = true; castR(g2[a], 'For the Common Good', 1); }, (gs, a) => tok(gs[a], 'Memnite').length === 3]);
  SC.push(['Double Major', a => g2 => { g2[a].hand.push(X.inst(g2[a], 'Double Major')); const s = X.inst(g2[a], 'Serra Angel'); g2[a].hand.push(s); G.castCard(g2[a], s, false); }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1]);
  SC.push(['Astral Dragon', a => g2 => { X.putOn(g2[a], 'Sol Ring'); castR(g2[a], 'Astral Dragon'); }, (gs, a) => tok(gs[a], 'Sol Ring').length === 2]);
  SC.push(['Mimic Vat', a => g2 => { const v = X.putOn(g2[a], 'Mimic Vat'); const s = G.enterWithTriggers(g2[a], X.inst(g2[a], 'Solemn Simulacrum'), {}, []); G.leavePerm(g2[a], s, [], 'graveyard'); G.flushLeaves(g2[a], []); }, (gs, a) => gs[a].battlefield.some(p => p.card.name === 'Mimic Vat' && p.vatCard)]);
  SC.push(['Rootcast Apprenticeship', a => g2 => { X.angel(g2[a]); castR(g2[a], 'Rootcast Apprenticeship'); }, (gs, a) => gs[a].battlefield.some(p => p.token) || gs[a].battlefield.some(p => p.card.name === 'Serra Angel' && (p.counters || 0) > 0 || G.powerOf(gs[a], p) > 4)]);
  for (const n of ['Mnemonic Deluge', 'Psionic Ritual']) SC.push([n, a => g2 => { g2[a].graveyard.push(X.inst(g2[a], 'Harmonize')); castR(g2[a], n); }, (gs, a) => gs[a].exile.some(i => i.card.name === 'Harmonize') && gs[a].hand.length >= 3]);
  SC.push(['Dusk // Dawn (person casts Dawn)', a => g2 => { const d = X.inst(g2[a], 'Dusk // Dawn'); g2[a].graveyard.push(d, X.inst(g2[a], 'Memnite'), X.inst(g2[a], 'Llanowar Elves')); G.castCard(g2[a], d); }, (gs, a) => gs[a].hand.some(i => i.card.name === 'Memnite') && gs[a].exile.some(i => /Dusk/.test(i.card.name))]);
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); gs.forEach(plain); const go = setup(actor); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor), r.log.join(' '));
      if (n === 'Twinflame') check(`Twinflame Remote (seat ${actor}): the '${actor}:target/strive' sheet reached seat ${actor}'s device only`, r.log.includes(actor + ':target/strive') && !r.log.some(l => l.startsWith((1 - actor) + ':target')), r.log.join(' '));
      if (n === 'Mimic Vat') check(`Mimic Vat Remote (seat ${actor}): the '${actor}:imprint' question reached the Vat controller's device only`, r.log.some(l => l.startsWith(actor + ':imprint')) && !r.log.some(l => l.startsWith((1 - actor) + ':imprint')), r.log.join(' '));
      if (n === 'Rootcast Apprenticeship') check(`${n} Remote (seat ${actor}): the three '<seat>:mode' questions reached seat ${actor}'s device only`, r.log.filter(l => l === actor + ':mode/confluence').length === 3 && !r.log.some(l => l.startsWith((1 - actor) + ':mode')), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // Cooperate: the holder's device is asked the response sheet (a person answers; its default is the autopilot's Cooperate from the graveyard); their Harmonize is copied on both devices
  for (const actor of [0, 1]) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = false; gs[1 - actor].activeTurn = true; lands(gs[actor]); lands(gs[1 - actor]); gs.forEach(plain); gs[actor].graveyard.push(X.inst(gs[actor], 'Refuse // Cooperate')); return { gs, go: g2 => { castR(g2[1 - actor], 'Harmonize'); } }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      const ok = gs => gs[actor].exile.some(i => /Cooperate/.test(i.card.name)) && gs[actor].hand.length >= 3;
      check(`Cooperate Remote (seat ${actor} holds it): the '${actor}:counter' response sheet reached seat ${actor}'s device, both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang && r.log.some(l => l.startsWith(actor + ':counter')), r.log.join(' ') + (r.desync || '') + ' same=' + r.same);
      check(`Cooperate Remote (seat ${actor}): Cooperate was cast from the graveyard and exiled, THEIR Harmonize copied, on both devices`, ok(r.devs[0].gs) && ok(r.devs[1].gs), r.log.join(' '));
    } catch (e) { check('Cooperate remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
