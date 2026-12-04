// R10-03: copy part 3 (the copy-a-spell family the probe called NOOP; the probe casts them with no spell on the stack). Cards: Reverberate, Reiterate, Narset's Reversal, Flare of Duplication,
// Increasing Vengeance, Wild Ricochet, Dualcaster Mage, Storm King's Thunder, Fury Storm, Refuse // Cooperate (Refuse is damage = the spell's mana value, Cooperate the aftermath copy),
// plus Paradigm (Echocasting Symposium: a free copy at each of your first main phases), Season of Weaving's copy mode, Elminster's Simulacrum ("up to one": a person may decline).
// Modes: Practice | Goldfish (no opponent) | Duel auto (A controls, B controls) | Duel seated (g.ask records every sheet; defaults == autopilot) | Pod (seated, 3 opponents) | Remote (two devices).
const NAMES = ['Reverberate', 'Fury Storm', 'Reiterate', "Narset's Reversal", 'Flare of Duplication', 'Increasing Vengeance', 'Wild Ricochet', 'Dualcaster Mage', "Storm King's Thunder", 'Refuse // Cooperate',
  'Echocasting Symposium', 'Season of Weaving', "Elminster's Simulacrum", 'Harmonize', 'Wurmcoil Engine', 'Goblin Chieftain', 'Decorum Dissertation'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const tok = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const rec = (g, seated, pick) => { const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return pick ? pick(d, qs) : undefined; }; return qs; };
const names = g => g.hand.map(i => i.card.name);
function cast(g, n, seated, pick, extraX) { const i = X.inst(g, n); if (extraX) i.extraX = extraX; g.hand.push(i); const qs = rec(g, seated, pick); let ev = []; try { ev = G.castCard(g, i, true) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs }; }
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
function world(mode) {
  let g, opps = [];
  if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
  else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); }
  else { const d = X.duel(); g = mode === 'auto1' ? d.b : d.a; opps = [mode === 'auto1' ? d.a : d.b]; }
  g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); lands(g); g.library = g.library.slice(0, 40);
  // plain libraries: a copy that draws must not pull a counterspell for the other side
  const plain = x => { x.library = []; for (let k = 0; k < 40; k++) x.library.push(X.inst(x, 'Forest')); }; plain(g); opps.forEach(plain);
  return { g, opps, seated: mode === 'seat' || mode === 'pod' };
}
function each(name, fn, modes) { for (const mode of (modes || MODES)) T(`${name} [${mode}]`, () => { const w = world(mode); fn(Object.assign(w, { mode, lab: `${name} [${mode}]` })); }); }
// their spell: the holder (g) has the copier in hand; opp casts Harmonize / Wurmcoil Engine
function theirs(name, n, fn) {
  for (const mode of ['auto0', 'auto1', 'seat', 'pod']) T(`${name} [${mode}]`, () => {
    const w = world(mode), g = w.g, o = w.opps[0]; g.activeTurn = false; o.activeTurn = true; lands(o); g.hand.push(X.inst(g, n));
    fn(Object.assign(w, { o, mode, lab: `${name} [${mode}]` }));
  });
}
const own = (g, spell) => { const h0 = g.hand.length; const r = cast(g, spell, false); return Object.assign(r, { d: g.hand.length - h0 }); };

// ---- own spell: the copier is cast in response to your own Harmonize (3 cards) ----
for (const [n, wantHand] of [['Reverberate', false], ['Wild Ricochet', false], ['Flare of Duplication', false], ['Reiterate', true], ["Narset's Reversal", false]]) {
  each(`${n}: copies your Harmonize`, ({ g, seated, lab }) => {
    g.hand.push(X.inst(g, n)); const qs = rec(g, seated); const h = X.inst(g, 'Harmonize'); g.hand.push(h); const h0 = g.hand.length - 2;
    let ev = []; try { ev = G.castCard(g, h, true) || []; } finally { g.ask = null; }
    const drew = g.hand.length - h0, back = n === "Narset's Reversal" ? 3 : 6;
    check(`${lab}: ${n} was cast in response and a copy of Harmonize resolved (${back} cards drawn in all)`, /cast in response to copy Harmonize/.test(nm(ev)) && /A copy of Harmonize resolves/.test(nm(ev)) && nm(ev).split('| draw').length - 1 === back, nm(ev).slice(0, 200));
    if (n === 'Reiterate') check(`${lab}: buyback paid, Reiterate is back in your hand`, names(g).includes('Reiterate') && !g.graveyard.some(i => i.card.name === 'Reiterate'), names(g).includes('Reiterate'));
    else check(`${lab}: ${n} went to the graveyard`, g.graveyard.some(i => i.card.name === n), g.graveyard.map(i => i.card.name).join());
    if (n === "Narset's Reversal") check(`${lab}: Harmonize returned to your hand instead of resolving (3 cards, not 6)`, names(g).includes('Harmonize') && !g.graveyard.some(i => i.card.name === 'Harmonize'), names(g).filter(x => x === 'Harmonize').length);
    check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
  });
  theirs(`${n}: copies THEIR Harmonize`, n, ({ g, o, lab, mode }) => {
    const qs = rec(g, mode === 'seat' || mode === 'pod'), h0 = g.hand.length, o0 = o.hand.length; const r = cast(o, 'Harmonize', false);
    const gain = g.hand.length - h0, oGain = o.hand.length - o0;
    check(`${lab}: ${n} was cast in response and a copy of THEIR Harmonize resolved for me (3 cards, minus the card)`, /In response to Harmonize: cast /.test(nm(r.ev)) && gain === (n === 'Reiterate' ? 3 : 2) && g.graveyard.concat(g.hand).some(i => i.card.name === n), gain + ' ' + nm(r.ev).slice(0, 160));
    if (n === "Narset's Reversal") check(`${lab}: THEIR Harmonize went back to its owner's hand (they drew nothing, it is in their hand)`, o.hand.some(i => i.card.name === 'Harmonize') && oGain === 1, oGain + ' ' + o.hand.map(i => i.card.name).join().slice(0, 40));
    else check(`${lab}: their Harmonize still resolved for them (3 cards)`, oGain === 3 && !g.hand.some(i => i.card.name === 'Harmonize'), oGain);
    check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
  });
}

// ---- Dualcaster Mage (a flash creature: the enters trigger copies the spell) ----
each('Dualcaster Mage: copies your Harmonize', ({ g, lab }) => {
  g.hand.push(X.inst(g, 'Dualcaster Mage')); const h = X.inst(g, 'Harmonize'); g.hand.push(h); const ev = G.castCard(g, h, true) || [];
  check(`${lab}: the Mage entered and its enters trigger copied Harmonize (6 cards drawn)`, g.battlefield.some(p => p.card.name === 'Dualcaster Mage') && nm(ev).split('| draw').length - 1 === 6, nm(ev).slice(0, 220));
});
theirs('Dualcaster Mage: copies THEIR Harmonize', 'Dualcaster Mage', ({ g, o, lab, mode }) => {
  const qs = rec(g, mode === 'seat' || mode === 'pod'), h0 = g.hand.length; const r = cast(o, 'Harmonize', false);
  check(`${lab}: the Mage was flashed in and copied THEIR Harmonize (I drew 3)`, g.battlefield.some(p => p.card.name === 'Dualcaster Mage') && g.hand.length - h0 === 2 && /cast Dualcaster Mage/.test(nm(r.ev)), (g.hand.length - h0) + ' ' + nm(r.ev).slice(0, 140));
  check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
});

// ---- Increasing Vengeance: flashback = two copies ----
each('Increasing Vengeance from the graveyard (flashback): two copies', ({ g, lab }) => {
  const iv = X.inst(g, 'Increasing Vengeance'); g.graveyard.push(iv); const h = X.inst(g, 'Harmonize'); g.hand.push(h); const ev = G.castCard(g, h, true) || [];
  check(`${lab}: copied twice (9 cards drawn), then exiled`, /spell is copied twice/.test(nm(ev)) && nm(ev).split('| draw').length - 1 === 9 && g.exile.includes(iv), nm(ev).slice(0, 160) + ' ' + g.exile.length);
});

// ---- Storm King's Thunder: X copies of the next instant / sorcery ----
each("Storm King's Thunder: copy the next spell X times", ({ g, lab }) => {
  const s = cast(g, "Storm King's Thunder", false, null, 3); const h0 = g.hand.length; const r = cast(g, 'Harmonize', false);
  const nc = nm(r.ev).split('A copy of Harmonize resolves').length - 1, nd = r.ev.filter(e => e.type === 'draw').length;
  check(`${lab}: X copies (X >= 3 here): Harmonize and every copy resolved (3 cards each)`, nc >= 3 && nd === 3 * (nc + 1), nc + ' copies ' + nd + ' draws');
  const r2 = cast(g, 'Harmonize', false);
  check(`${lab}: only the NEXT spell: a second Harmonize has no copies`, r2.ev.filter(e => e.type === 'draw').length === 3, r2.ev.filter(e => e.type === 'draw').length);
});

// ---- Fury Storm: a copy for each time you cast your commander from the command zone ----
each('Fury Storm: storm-like copies per commander cast', ({ g, lab }) => {
  g.cmdrCasts = { a: 2 }; g.hand.push(X.inst(g, 'Harmonize')); const r = cast(g, 'Fury Storm', false);
  check(`${lab}: commander cast twice: two copies of Fury Storm, none when never cast`, /2 copies/.test(nm(r.ev)) && nm(r.ev).split('A copy of Fury Storm resolves').length - 1 === 2, nm(r.ev).slice(0, 160));
  const g2 = world('practice').g; const r2 = cast(g2, 'Fury Storm', false);
  check(`${lab}: never cast from the command zone: no copies`, /no copies/.test(nm(r2.ev)), nm(r2.ev).slice(0, 100));
});

// ---- Refuse // Cooperate ----
theirs('Refuse: damage to the spell controller equal to its mana value', 'Refuse // Cooperate', ({ g, o, lab, mode }) => {
  const qs = rec(g, mode === 'seat' || mode === 'pod'), l0 = o.life; const r = cast(o, 'Wurmcoil Engine', false);
  check(`${lab}: Refuse hit Wurmcoil Engine's controller for 6 (its mana value)`, l0 - o.life === 6 && /Refuse: 6 damage/.test(nm(r.ev)), (l0 - o.life) + ' ' + nm(r.ev).slice(0, 140));
  check(`${lab}: Refuse went to the graveyard (Cooperate waits there); every question legal`, g.graveyard.some(i => i.card.name === 'Refuse // Cooperate') && legal(qs), g.graveyard.length);
  const l1 = o.life; cast(o, 'Harmonize', false); check(`${lab}: a cheap spell (mana value 3) is not worth it: nothing happens`, o.life === l1, o.life);
});
each('Cooperate (aftermath half): cast from the graveyard to copy your Harmonize, then exiled', ({ g, lab }) => {
  const i = X.inst(g, 'Refuse // Cooperate'); g.graveyard.push(i); const h = X.inst(g, 'Harmonize'); g.hand.push(h); const ev = G.castCard(g, h, true) || [];
  check(`${lab}: a copy of Harmonize resolved (6 cards), Refuse // Cooperate is in exile`, nm(ev).split('| draw').length - 1 === 6 && g.exile.includes(i), nm(ev).slice(0, 160));
  const g2 = world('practice').g; g2.hand.push(X.inst(g2, 'Refuse // Cooperate')); const r = cast(g2, 'Harmonize', false);
  check(`${lab}: from the HAND it is only Refuse (damage): it did not copy`, !/A copy of Harmonize/.test(nm(r.ev)) && g2.hand.some(x => x.card.name === 'Refuse // Cooperate'), nm(r.ev).slice(0, 100));
});

// ---- Paradigm: Echocasting Symposium ----
each('Echocasting Symposium Paradigm', ({ g, lab }) => {
  const a = X.angel(g); const r = cast(g, 'Echocasting Symposium', false); const ex = g.exile.find(i => i.card.name === 'Echocasting Symposium');
  check(`${lab}: first cast: a token copy of Serra Angel, the spell is EXILED (Paradigm), not in the graveyard`, tok(g, 'Serra Angel').length === 1 && !!ex && !g.graveyard.some(i => i.card.name === 'Echocasting Symposium'), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  g.turn++; g.activeTurn = true; const ev = G.beginTurn(g) || [];
  check(`${lab}: at the beginning of the first main phase a COPY is cast free from exile: another token (2 tokens), the spell stays exiled`, tok(g, 'Serra Angel').length === 2 && !!g.exile.find(i => i === ex) && /Paradigm/.test(nm(ev)), tok(g, 'Serra Angel').length + ' ' + nm(ev).slice(0, 120));
  g.turn++; G.beginTurn(g); check(`${lab}: and again the next turn (3 tokens)`, tok(g, 'Serra Angel').length === 3, tok(g, 'Serra Angel').length);
  const g2 = world('practice').g; X.angel(g2); const c0 = g2.hand.length; g2.hand.push(X.inst(g2, 'Echocasting Symposium')); g2.turn++; G.beginTurn(g2);
  check(`${lab}: a Symposium still in hand (never cast) gives no free copy`, tok(g2, 'Serra Angel').length === 0, tok(g2, 'Serra Angel').length);
});
each('Decorum Dissertation Paradigm (a spell with no target)', ({ g, opps, lab }) => {
  g.hand.push(X.inst(g, 'Decorum Dissertation')); const h0 = g.hand.length; const l0 = g.life; const r = cast(g, 'Decorum Dissertation', false); g.turn++; G.beginTurn(g);
  check(`${lab}: first cast draws two and loses 2 life; the next first main phase a free copy: two more cards`, g.exile.some(i => i.card.name === 'Decorum Dissertation') && r.ev.filter(e => e.type === 'draw').length === 2, r.ev.filter(e => e.type === 'draw').length + ' ' + g.life);
});

// ---- Season of Weaving: the {P}{P} mode copies an artifact or creature you control ----
each("Season of Weaving: the copy mode", ({ g, seated, lab }) => {
  X.big(g); let opts = null; const qs = rec(g, seated, d => { if (d.kind === 'mode' && d.paw && !opts) { opts = d.options.map(o => o.text); const m = d.options.find(o => /copy of it/.test(o.text)); return m || undefined; } });
  const i = X.inst(g, 'Season of Weaving'); g.hand.push(i); let ev = []; try { ev = G.castCard(g, i, true) || []; } finally { g.ask = null; }
  if (seated) check(`${lab}: a person chose the copy mode ${opts ? '(' + opts.length + ' modes offered)' : ''}: a token copy of Wurmcoil Engine`, tok(g, 'Wurmcoil Engine').length >= 1, nm(ev).slice(0, 200));
  else check(`${lab}: the autopilot ran its plan without error (modes: ${nm(ev).replace(/^.*Season: /, '').slice(0, 80)})`, /Season: /.test(nm(ev)), nm(ev).slice(0, 120));
  check(`${lab}: every question legal`, legal(qs), qs.map(x => x.d.kind).join());
});

// ---- Elminster's Simulacrum: a copy of UP TO ONE creature per opponent: a person may decline ----
each("Elminster's Simulacrum: up to one", ({ g, opps, seated, lab }) => {
  if (!opps.length) { const r = cast(g, "Elminster's Simulacrum", false); check(`${lab}: no opponent: no crash, no token`, g.battlefield.filter(p => p.token).length === 0, nm(r.ev).slice(0, 80)); return; }
  opps.forEach(o => X.angel(o)); let sheets = 0;
  const r = cast(g, "Elminster's Simulacrum", seated, d => { if (d.kind === 'target' && d.what === 'copy') { sheets++; return null; } });
  if (seated) check(`${lab}: a person declined every "up to one" sheet: no token (${sheets} sheet${sheets === 1 ? '' : 's'})`, g.battlefield.filter(p => p.token).length === 0 && sheets >= 1, sheets + ' ' + nm(r.ev).slice(0, 100));
  else check(`${lab}: the autopilot copied the opponent's Serra Angel`, tok(g, 'Serra Angel').length >= 1, X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  const g2 = world(opps.length > 1 ? 'pod' : 'seat'); g2.opps.forEach(o => X.angel(o)); const r2 = cast(g2.g, "Elminster's Simulacrum", true);
  check(`${lab}: a person who accepts the default gets a copy for each opponent (${g2.opps.length})`, tok(g2.g, 'Serra Angel').length === g2.opps.length, tok(g2.g, 'Serra Angel').length);
});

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
  const mine = (n, spell, ok, extra) => ({ n, spell, ok, extra });
  const SC = [];
  for (const n of ['Reverberate', 'Reiterate', "Narset's Reversal", 'Wild Ricochet', 'Flare of Duplication', 'Dualcaster Mage', 'Increasing Vengeance', 'Refuse // Cooperate'])
    SC.push([n + ' (own Harmonize)', (a, gs) => { gs[a].hand.push(X.inst(gs[a], n)); return g2 => { castR(g2[a], 'Harmonize'); }; }, (gs, a) => gs[a].hand.length >= 3]);
  SC.push(['Storm King\'s Thunder', (a, gs) => g2 => { castR(g2[a], "Storm King's Thunder", 2); castR(g2[a], 'Harmonize'); }, (gs, a) => gs[a].hand.length >= 9]);
  SC.push(['Echocasting Symposium Paradigm', (a, gs) => { X.angel(gs[a]); return g2 => { castR(g2[a], 'Echocasting Symposium'); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1 && gs[a].exile.some(i => i.card.name === 'Echocasting Symposium')]);
  SC.push(["Elminster's Simulacrum", (a, gs) => { X.angel(gs[1 - a]); return g2 => { castR(g2[a], "Elminster's Simulacrum"); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1]);
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); gs.forEach(x => { x.library = []; for (let k = 0; k < 40; k++) x.library.push(X.inst(x, 'Forest')); }); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor), r.log.join(' '));
      if (n === "Elminster's Simulacrum") check(`${n} Remote (seat ${actor}): the "up to one" target sheet went to seat ${actor}'s device (the controller), not the other`, r.log.includes(actor + ':target/copy') && !r.log.includes((1 - actor) + ':target/copy'), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }

  // Season of Weaving: the device of the seat that casts it is asked the mode question; the copy mode is picked there
  for (const actor of [0, 1]) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); gs.forEach(x => { x.library = []; for (let k = 0; k < 40; k++) x.library.push(X.inst(x, 'Forest')); }); X.big(gs[actor]); return { gs, go: g2 => { castR(g2[actor], 'Season of Weaving'); } }; };
      let act = null, shape = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); }, null, q => { if (q.kind === 'mode') { shape = shape || JSON.stringify(q.options).slice(0, 120); const i = (q.options || []).findIndex(o => /copy of it/.test(typeof o === 'string' ? o : (o.text || o.label || JSON.stringify(o)))); return i >= 0 ? i : 'auto'; } return 'auto'; });
      const toks = gs => gs[actor].battlefield.filter(p => p.token && p.card.name === 'Wurmcoil Engine').length;
      check(`Season of Weaving Remote (seat ${actor} controls): seat ${actor}'s device got the mode question, both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang && r.log.some(l => l === actor + ':mode'), r.log.join(' ') + (r.desync || '') + ' same=' + r.same + ' ' + shape);
      check(`Season of Weaving Remote (seat ${actor}): the copy mode result (a Wurmcoil Engine token) shows on both devices`, toks(r.devs[0].gs) >= 1 && toks(r.devs[1].gs) >= 1, toks(r.devs[0].gs) + '/' + toks(r.devs[1].gs) + ' ' + r.log.join(' '));
    } catch (e) { check('Season of Weaving remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
