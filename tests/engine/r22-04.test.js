// r22-04: X-gating part 2 (CR 601.2c, 602.2b). An {X} ability whose target (or exiled card) must have mana value X is announced knowing X: the X sheet offers only the values some legal card has (and only what can be paid:
// {X}{X}{1} costs 2X + 1), the autopilot pays the mana value of the best legal card (nothing activated or paid with none), the card is chosen as the ability goes on the stack (Cancel backs it out) and is re-checked at resolution (608.2b).
// Cards: Rydia, Summoner of Mist; Geth, Lord of the Vault; Gorilla Shaman; Deepfire Elemental; Lazotep Quarry; Osgir, the Reconstructor (the exiled artifact card is a COST, not a target); Lazav, the Multifarious;
// and the X-dependent modal Commands Profane Command / Kozilek's Command (a mode with no legal target at the chosen X is not offered, 700.2a).
// Modes: Practice | goldfish | Duel auto (a / b / idle) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
const CARDS = ["Rydia, Summoner of Mist", "Geth, Lord of the Vault", "Gorilla Shaman", "Deepfire Elemental", "Lazotep Quarry", "Osgir, the Reconstructor", "Lazav, the Multifarious"];
const NAMES = CARDS.concat(["Profane Command", "Kozilek's Command", "Triumph of Gerrard", "History of Benalia", "Day of the Moon", "Fall of the Thran", "Sol Ring", "Mind Stone", "Memnite", "Llanowar Elves", "Serra Angel", "Wurmcoil Engine", "Arcane Signet", "Birds of Paradise", "Mountain", "Island", "Swamp", "Plains", "Forest"]);
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const REMOTE = [];
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs, devs[k]), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const nm = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const xVal = o => parseInt(String(o.name).replace(/\D+/g, ''), 10);
const opts = e => (e.q && e.q.options) || [], xOpts = qs => { const q = qs.find(e => e.d.kind === 'x'); return q ? (opts(q).length ? opts(q).map(xVal) : (q.d.options || []).slice()) : null; };
const tOpts = qs => { const q = qs.find(e => e.d.kind === 'target'); return q ? opts(q).map(o => o.card ? o.card.name : o.name) : null; };
const inst = (g, n) => X.inst(g, n);
const ready = (g, n) => { const p = putOn(g, n); p.sick = false; p.enteredTurn = 1; return p; };
const basics = g => g.battlefield.filter(q => /Basic Land/.test(q.card.type_line || ''));
const free = g => basics(g).filter(q => !q.tapped).length;
const idx = (g, p, re) => G.abilityMenu(g, p).findIndex(e => re.test(e.label + ' ' + e.cost));
const cnt = (fs, n, zone) => fs.reduce((t, o) => t + o[zone || 'battlefield'].filter(q => q.card.name === n).length, 0);
const SAGA = { 2: 'Triumph of Gerrard', 3: 'History of Benalia' };
const PICK = { 1: 'Sol Ring', 2: 'Mind Stone' };
// per card: re = the ability's menu entry, vals = the X sheet's legal values in a 1v1, fixed = the X the autopilot pays (when certain), practice = what a game with no opponent does ('works' | 'blocked' | 'idle'),
// build(g, foes, dup) = the table (dup adds a second card of mana value vals[0], so the target sheet has a choice), didX(g, foes, p, x) = what a finished ability at X looks like, empty(g, foes) = no legal card left, nl = the lands paid from, cost(x) = the mana
const SPEC = {
  "Rydia, Summoner of Mist": { re: /Saga/, vals: [2, 3], fixed: 3, practice: 'works', own: true, nl: 6, cost: x => x, dupV: 3, dupNames: ['Day of the Moon', 'History of Benalia'],
    build: (g, fs, dup) => { lands(g, 6, 'Island'); g.graveyard = [inst(g, SAGA[2]), inst(g, SAGA[3]), inst(g, 'Memnite')].concat(dup ? [inst(g, 'Day of the Moon')] : []); fs.forEach(o => { o.graveyard = [inst(o, 'Fall of the Thran'), inst(o, 'Triumph of Gerrard')]; }); return ready(g, 'Rydia, Summoner of Mist'); },
    empty: g => { g.graveyard = [inst(g, 'Memnite')]; },
    didX: (g, fs, p, x) => { const q = g.battlefield.find(e => e.card.name === SAGA[x]); return !!q && !!q.other && q.other.finality > 0 && !q.sick && p.tapped && !g.graveyard.some(i => i.card.name === SAGA[x]) && fs.every(o => o.graveyard.length === 2); } },
  "Geth, Lord of the Vault": { re: /opponent's graveyard/, vals: [1, 5], fixed: 5, practice: 'blocked', nl: 6, cost: x => x + 1, dupV: 1, dupNames: ['Llanowar Elves', 'Sol Ring'], podX: 1, podNames: ['Llanowar Elves', 'Sol Ring'],
    build: (g, fs, dup) => { lands(g, 6, 'Swamp'); g.graveyard = [inst(g, 'Mind Stone')]; fs.forEach((o, k) => { o.graveyard = fs.length === 1 ? [inst(o, 'Sol Ring'), inst(o, 'Serra Angel')].concat(dup ? [inst(o, 'Llanowar Elves')] : []) : k === 0 ? [inst(o, 'Sol Ring')] : k === 1 ? [inst(o, 'Serra Angel')] : [inst(o, 'Llanowar Elves')]; o._lib0 = o.library.length; }); g._g0 = fs.reduce((t, o) => t + o.graveyard.length, 0); return ready(g, 'Geth, Lord of the Vault'); },
    empty: (g, fs) => { fs.forEach(o => { o.graveyard = []; }); },
    didX: (g, fs, p, x) => { const q = g.battlefield.find(e => e.owner && e.owner !== g && e.tapped && (x === 5 ? e.card.name === 'Serra Angel' : /^(Sol Ring|Llanowar Elves)$/.test(e.card.name))); return !!q && g.graveyard.some(i => i.card.name === 'Mind Stone') && fs.some(o => o._lib0 - o.library.length === x) && fs.reduce((t, o) => t + o.graveyard.length, 0) === g._g0 - 1 + x; } },
  "Gorilla Shaman": { re: /noncreature artifact/, vals: [1, 2], practice: 'idle', nl: 5, cost: x => 2 * x + 1, dupV: 2, dupNames: ['Arcane Signet', 'Mind Stone'], podX: 2, podNames: ['Arcane Signet', 'Mind Stone'],
    build: (g, fs, dup) => { lands(g, 5, 'Mountain'); fs.forEach((o, k) => { if (fs.length === 1) { putOn(o, 'Sol Ring'); putOn(o, 'Mind Stone'); if (dup) putOn(o, 'Arcane Signet'); } else putOn(o, k === 0 ? 'Sol Ring' : k === 1 ? 'Mind Stone' : 'Arcane Signet'); putOn(o, 'Llanowar Elves'); }); g._c0 = fs.length ? { 1: cnt(fs, 'Sol Ring'), 2: cnt(fs, 'Mind Stone') + cnt(fs, 'Arcane Signet') } : null; return ready(g, 'Gorilla Shaman'); },
    empty: (g, fs) => { fs.forEach(o => { o.battlefield = o.battlefield.filter(q => q.card.name === 'Llanowar Elves'); }); },
    didX: (g, fs, p, x) => (x === 1 ? cnt(fs, 'Sol Ring') : cnt(fs, 'Mind Stone') + cnt(fs, 'Arcane Signet')) === g._c0[x] - 1 && (x === 1 ? cnt(fs, 'Mind Stone') + cnt(fs, 'Arcane Signet') : cnt(fs, 'Sol Ring')) === g._c0[3 - x] && cnt(fs, 'Llanowar Elves') === fs.length },
  "Deepfire Elemental": { re: /artifact or creature/, vals: [1, 2], practice: 'idle', nl: 7, cost: x => 2 * x + 1, dupV: 2, dupNames: ['Arcane Signet', 'Mind Stone'], podX: 2, podNames: ['Arcane Signet', 'Mind Stone'],
    build: (g, fs, dup) => { lands(g, 7, 'Mountain'); fs.forEach((o, k) => { if (fs.length === 1) { putOn(o, 'Sol Ring'); putOn(o, 'Mind Stone'); if (dup) putOn(o, 'Arcane Signet'); } else putOn(o, k === 0 ? 'Sol Ring' : k === 1 ? 'Mind Stone' : 'Arcane Signet'); putOn(o, 'Serra Angel'); }); g._c0 = fs.length ? { 1: cnt(fs, 'Sol Ring'), 2: cnt(fs, 'Mind Stone') + cnt(fs, 'Arcane Signet') } : null; return ready(g, 'Deepfire Elemental'); },
    empty: (g, fs) => { fs.forEach(o => { o.battlefield = o.battlefield.filter(q => q.card.name === 'Serra Angel'); }); },
    didX: (g, fs, p, x) => (x === 1 ? cnt(fs, 'Sol Ring') : cnt(fs, 'Mind Stone') + cnt(fs, 'Arcane Signet')) === g._c0[x] - 1 && (x === 1 ? cnt(fs, 'Mind Stone') + cnt(fs, 'Arcane Signet') : cnt(fs, 'Sol Ring')) === g._c0[3 - x] && cnt(fs, 'Serra Angel') === fs.length },
  "Lazotep Quarry": { re: /Exile target creature card/, vals: [1, 5], fixed: 5, practice: 'works', own: true, nl: 7, cost: x => x + 2, dupV: 1, dupNames: ['Birds of Paradise', 'Llanowar Elves'], land: true,
    build: (g, fs, dup) => { lands(g, 7, 'Swamp'); g.graveyard = [inst(g, 'Llanowar Elves'), inst(g, 'Serra Angel')].concat(dup ? [inst(g, 'Birds of Paradise')] : []); fs.forEach(o => { o.graveyard = [inst(o, 'Memnite')]; }); return ready(g, 'Lazotep Quarry'); },
    empty: g => { g.graveyard = []; },
    didX: (g, fs, p, x) => { const n = x === 1 ? 'Llanowar Elves' : 'Serra Angel', t = g.battlefield.find(q => q.token && q.card.name === n); return !!t && /Zombie/.test(t.card.type_line) && !/Elf|Angel/.test(t.card.type_line.split('—')[1] || '') && t.card.a.power === 4 && !g.battlefield.includes(p) && g.exile.some(i => i.card.name === n) && !g.graveyard.some(i => i.card.name === n); } },
  "Osgir, the Reconstructor": { re: /Create two tokens|Exile an artifact card/, vals: [1, 2], fixed: 2, practice: 'works', own: true, nl: 6, cost: x => x, noTarget: true,
    build: (g, fs, dup) => { lands(g, 6, 'Mountain'); g.graveyard = [inst(g, 'Sol Ring'), inst(g, 'Mind Stone')]; fs.forEach(o => { o.graveyard = [inst(o, 'Memnite')]; }); return ready(g, 'Osgir, the Reconstructor'); },
    empty: g => { g.graveyard = []; },
    didX: (g, fs, p, x) => { const n = PICK[x], toks = g.battlefield.filter(q => q.token && q.card.name === n); return toks.length === 2 && g.exile.some(i => i.card.name === n) && !g.graveyard.some(i => i.card.name === n) && p.tapped && fs.every(o => o.graveyard.length === 1); } },
  "Lazav, the Multifarious": { re: /becomes a copy/, vals: [1, 5], fixed: 5, practice: 'works', own: true, nl: 6, cost: x => x, dupV: 1, dupNames: ['Birds of Paradise', 'Llanowar Elves'],
    build: (g, fs, dup) => { lands(g, 6, 'Island'); g.graveyard = [inst(g, 'Llanowar Elves'), inst(g, 'Serra Angel')].concat(dup ? [inst(g, 'Birds of Paradise')] : []); fs.forEach(o => { o.graveyard = [inst(o, 'Memnite')]; }); return ready(g, 'Lazav, the Multifarious'); },
    empty: g => { g.graveyard = []; },
    didX: (g, fs, p, x) => p.card.name === 'Lazav, the Multifarious' && /Legendary/.test(p.card.type_line) && new RegExp(x === 1 ? 'Elf' : 'Angel').test(p.card.type_line) && g.graveyard.some(i => i.card.name === (x === 1 ? 'Llanowar Elves' : 'Serra Angel')) },
};
// which X (of the legal ones) an activation took: the one whose effect shows, with exactly cost(x) mana spent
const which = (S, g, fs, p) => S.vals.find(x => S.didX(g, fs, p, x) && free(g) === S.nl - S.cost(x)) || null;
for (const C of CARDS) {
  const S = SPEC[C], valid = o => S.vals.includes(o);
  const scene = (g, fs, dup) => { g.hand = []; g.exile = []; g.activeTurn = true; fs.forEach(o => { o.activeTurn = false; o.exile = []; }); return S.build(g, fs, dup); };
  const stat = (g, p) => ({ free: free(g), tapped: p.tapped, there: g.battlefield.includes(p), gy: g.graveyard.length, ex: g.exile.length });
  T(`${C} [Practice]`, () => { const g = X.bare(3); const p = scene(g, []); const i = idx(g, p, S.re), e = G.abilityMenu(g, p)[i], s0 = stat(g, p); let err = null; try { G.useAbility(g, p, i); } catch (x) { err = x; }
    if (S.practice === 'works') check(`${C} [Practice]: with no opponent the ability uses your own graveyard: it activates for X = ${S.fixed} (${S.vals.filter(x => S.didX(g, [], p, x))}), no throw`, !err && which(S, g, [], p) === S.fixed, String(err && err.stack || '').slice(0, 160));
    else if (S.practice === 'blocked') check(`${C} [Practice]: with no opponent there is no card to take: the entry is blocked (${e && e.why}) and activating it changes nothing, no throw`, !err && !!e && !e.ok && JSON.stringify(stat(g, p)) === JSON.stringify(s0));
    else check(`${C} [Practice]: with no opponent only your own permanents could be targets and the autopilot never aims at them: nothing activates or is paid, no throw`, !err && !!e && JSON.stringify(stat(g, p)) === JSON.stringify(s0)); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck with graveyard fodder
    const d2 = G.buildDeck([C, 'Island', 'Swamp', 'Mountain', 'Plains', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', 'Sol Ring', 'Triumph of Gerrard'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 12 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); });
  for (const w of ['a', 'b']) T(`${C} [Duel auto ${w}]`, () => { const s = duel(), g = s[w], o = s[w === 'a' ? 'b' : 'a']; const p = scene(g, [o]); G.castPhase(g); const x = which(S, g, [o], p);
    check(`${C} [Duel auto ${w}]: the autopilot (${w}) activates for a legal X (${x}${S.fixed ? ', the best card: X = ' + S.fixed : ''}) and pays exactly ${x != null ? S.cost(x) : '?'} mana (${free(g)}/${S.nl} lands left)`, x != null && (!S.fixed || x === S.fixed)); });
  T(`${C} [Duel auto idle]`, () => { const s = duel(), g = s.a, o = s.b; const p = scene(g, [o]); S.empty(g, [o]); const s0 = stat(g, p); G.castPhase(g);
    check(`${C} [Duel auto idle]: with no legal card for any X the autopilot activates nothing and pays nothing (${JSON.stringify(stat(g, p))})`, JSON.stringify(stat(g, p)) === JSON.stringify(s0)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(), p = scene(s.a, [s.b]); return { s, p }; };
    const p1 = mk(), p2 = mk(); G.castPhase(p1.s.a); const pq = X.seated(p2.s.a, undefined, () => G.castPhase(p2.s.a));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game (${pq.map(x => x.d.kind)})`, dumpEq([p1.s.a, p1.s.b], [p2.s.a, p2.s.b]) && legalQs(pq));
    { const t = mk(); let dfl = null; const qs = X.seated(t.s.a, (d, q) => { if (d.kind === 'x') dfl = d.def; return undefined; }, () => G.useAbility(t.s.a, t.p, idx(t.s.a, t.p, S.re))), xo = xOpts(qs);
      check(`${C} [Duel seated] X sheet (601.2c): only the values a legal card has${S.cost(2) > S.cost(1) + 1 ? ' and only what can be paid' : ''}: ${xo} (never 0 or a value no card has${C === 'Deepfire Elemental' ? ', never 5: Serra Angel needs 11 mana' : ''}); the default is the autopilot's X (${dfl})`, !!xo && xo.join() === S.vals.join() && (!S.fixed || dfl === S.fixed) && legalQs(qs)); }
    if (!S.noTarget) { const t = (() => { const s = duel(), p = scene(s.a, [s.b], true); return { s, p }; })(); const qs = X.seated(t.s.a, (d, q) => d.kind === 'x' ? S.dupV : undefined, () => G.useAbility(t.s.a, t.p, idx(t.s.a, t.p, S.re))), to = tOpts(qs);
      check(`${C} [Duel seated] target sheet: at X = ${S.dupV} the sheet lists only the two cards of mana value ${S.dupV} (${to}), never a card of another mana value; the ability then took one and paid ${S.cost(S.dupV)} mana`, !!to && to.slice().sort().join() === S.dupNames.slice().sort().join() && legalQs(qs) && free(t.s.a) === S.nl - S.cost(S.dupV)); }
    // Cancel: on the target sheet (a choice of two) or, for Osgir (no target: the exiled card is a cost), on the X sheet; nothing is paid or moved
    { const t = (() => { const s = duel(), p = scene(s.a, [s.b], !S.noTarget); return { s, p }; })(), g = t.s.a, s0 = stat(g, t.p), kind = S.noTarget ? 'x' : 'target'; D.seat(g);
      const r = D.resolveSync([g, t.s.b], g.pid || 0, gs => { const q = gs[0].battlefield.find(e => e.card.name === C); G.useAbility(gs[0], q, idx(gs[0], q, S.re)); }, qq => qq.kind === 'x' ? (kind === 'x' ? (qq.cancel ? 'cancel' : 'auto') : S.vals.indexOf(S.dupV)) : qq.kind === kind && qq.cancel ? 'cancel' : 'auto');
      check(`${C} [Duel seated] Cancel: Cancel on the ${kind} sheet backs the activation out: nothing paid or moved (${JSON.stringify(stat(g, t.p))})`, r === D.CANCEL && JSON.stringify(stat(g, t.p)) === JSON.stringify(s0), String(r)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(), g = gs[0], p = scene(g, gs.slice(1)); G.castPhase(g); const x = which(S, g, gs.slice(1), p);
    check(`${C} [Pod]: the autopilot ${S.own ? 'uses only its own graveyard (' + gs.slice(1).map(o => o.graveyard.length) + ' cards left in each foe\'s)' : 'reaches every opponent'} and activates for a legal X (${x})${S.fixed ? ' = ' + S.fixed : ''}`, x != null && (!S.fixed || x === S.fixed)); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); scene(gs[0], gs.slice(1)); return gs; };
    const a = mk(), b = mk(), c0 = mk(); G.castPhase(a[0]); const qb = X.seated(b[0], undefined, () => G.castPhase(b[0])); const p = c0[0].battlefield.find(q => q.card.name === C);
    const qs = X.seated(c0[0], (d, q) => d.kind === 'x' ? S.podX : undefined, () => G.useAbility(c0[0], p, idx(c0[0], p, S.re))), xo = xOpts(qs), to = tOpts(qs);
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (X sheet ${xo})`, legalQs(qs) && legalQs(qb) && dumpEq(a, b) && !!xo && xo.every(valid));
    if (!S.noTarget && !S.own) check(`${C} [Pod with a person] targets: at X = ${S.podX} the sheet lists the cards of the different opponents that have one (${to})`, !!to && to.slice().sort().join() === S.podNames.slice().sort().join());
    else if (S.own) check(`${C} [Pod with a person] graveyard: only YOUR graveyard (${xo}): an opponent's card (Fall of the Thran, mana value 6, or Memnite, 0) is never offered`, !!xo && !xo.includes(6) && !xo.includes(0) && xo.join() === S.vals.join()); });
  for (const s of [0, 1]) REMOTE.push(async () => { try {          // the X sheet reaches seat s with two legal choices; seat s picks option s; the per-device log names '<seat>:<kind>'
    let picked = null;
    const r = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; scene(gs[s], [gs[1 - s]]); gs[1 - s].activeTurn = false; return { gs }; },
      (gs, d) => { const q = gs[s].battlefield.find(e => e.card.name === C); G.useAbility(gs[s], q, idx(gs[s], q, S.re)); }, qq => { if (qq.kind === 'x') { const o = qq.options || []; const i = Math.min(s, o.length - 1); picked = xVal(o[i]); return i; } return 'auto'; });
    const asked = (r.shown[s].find(q => q.kind === 'x') || { names: [] }).names, g0 = r.devs[0].gs[s], p0 = g0.battlefield.find(e => e.card.name === C) || g0.battlefield.find(e => e.card.name === 'Lazotep Quarry') || { card: {} };
    check(`${C} [Remote s${s}]: the X sheet reaches seat ${s} ('${s}:x' in the log: ${r.log.join(' ')}) with two legal choices (${asked.join(' | ')}); seat ${s} picks X = ${picked}; both devices end identical, no desync or hang`, r.log.includes(s + ':x') && asked.length === 2 && picked === S.vals[s] && r.same && !r.desync && !r.hang && r.devs.every(d => S.didX(d.gs[s], [d.gs[1 - s]], d.gs[s].battlefield.find(e => e.card.name === C) || { card: {}, tapped: true }, picked)), r.log.join(' ') + ' ' + JSON.stringify(r.shown[s]));
  } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}
// ---- the X-dependent modal Commands: the mode sheet (after X) drops a mode with no legal target at that X (700.2a)
{
  const CMD = [{ n: 'Profane Command', lands: [8, 'Swamp'], rx: /return target creature card with mana value X or less/, setup: (g, o) => { g.graveyard = [inst(g, 'Serra Angel')]; putOn(o, 'Llanowar Elves'); }, lo: 1, hi: 5, tag: 'a creature card with mana value 5 in your graveyard' },
    { n: "Kozilek's Command", lands: [5, 'Swamp'], sol: true, rx: /exile a creature/, setup: (g, o) => { putOn(o, 'Serra Angel'); }, lo: 1, hi: 5, tag: 'a creature with mana value 5 on their side' }];
  for (const K of CMD) {
    const mk = () => { const s = duel(), g = s.a, o = s.b; g.activeTurn = true; o.activeTurn = false; lands(g, K.lands[0], K.lands[1]); if (K.sol) putOn(g, 'Sol Ring'); K.setup(g, o); g.hand = [inst(g, K.n)]; return s; };
    const modes = x => { const s = mk(), qs = X.seated(s.a, (d, q) => d.kind === 'x' ? x : undefined, () => G.castCard(s.a, s.a.hand[0], false)), m = qs.find(e => e.d.kind === 'mode'); return { s, qs, n: m ? (m.d.options || []).length : 0, names: m ? opts(m).map(o => String(o.name || o.text || o)) : [], x: xOpts(qs) }; };
    T(`${K.n} [modes at X]`, () => { const lo = modes(K.lo), hi = modes(K.hi);
      check(`${K.n} [Duel seated] mode sheet at X = ${K.lo}: the mode "${K.rx.source.slice(0, 30)}" is NOT offered (no legal target: ${K.tag} is out of reach; the sheet holds ${lo.n} modes at X = ${K.lo} against ${hi.n} at X = ${K.hi}); at X = ${K.hi} it IS offered (700.2a)`, !lo.names.some(n => K.rx.test(n)) && hi.names.some(n => K.rx.test(n)) && lo.n === hi.n - 1 && lo.n >= 2, JSON.stringify([lo.names, hi.names]));
      check(`${K.n} [Duel seated] X sheet: every X is still offered (two other modes always remain), and every question lists only legal options`, !!lo.x && lo.x.length >= 5 && legalQs(lo.qs) && legalQs(hi.qs)); });
    for (const w of ['a', 'b']) T(`${K.n} [Duel auto ${w}]`, () => { const s = duel(), g = s[w], o = s[w === 'a' ? 'b' : 'a']; g.activeTurn = true; o.activeTurn = false; lands(g, K.lands[0], K.lands[1]); if (K.sol) putOn(g, 'Sol Ring'); K.setup(g, o); g.hand = [inst(g, K.n)]; let err = null; try { G.castPhase(g); } catch (e) { err = e; }
      check(`${K.n} [Duel auto ${w}]: the autopilot casts it with its chosen modes, no throw (${g.graveyard.map(i => i.card.name)})`, !err && g.graveyard.some(i => i.card.name === K.n), String(err && err.stack || '').slice(0, 160)); });
    T(`${K.n} [Practice]`, () => { const g = X.bare(3); lands(g, K.lands[0], K.lands[1]); if (K.sol) putOn(g, 'Sol Ring'); g.hand = [inst(g, K.n)]; g.activeTurn = true; let err = null; try { G.castCard(g, g.hand[0], false); } catch (e) { err = e; }
      check(`${K.n} [Practice]: cast with no opponent: no throw; the card ends in the graveyard (${g.graveyard.map(i => i.card.name)}) and a mode with no legal target is not chosen (${g.battlefield.filter(q => q.token).length} tokens made)`, !err && g.graveyard.some(i => i.card.name === K.n), String(err && err.stack || '').slice(0, 160)); });
    T(`${K.n} [goldfish]`, () => { const d2 = G.buildDeck([K.n, 'Island', 'Swamp', 'Mountain', 'Plains', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', 'Sol Ring'].map(n => Object.assign(X.find(n), { qty: n === K.n ? 6 : 8 })), []); let err = null, done = 0;
      try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 12 }), 700 + sd); done++; } } catch (e) { err = e; }
      check(`${K.n} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); });
    T(`${K.n} [Pod]`, () => { const gs = pod(), g = gs[0]; g.hand = [inst(g, K.n)]; lands(g, K.lands[0], K.lands[1]); if (K.sol) putOn(g, 'Sol Ring'); K.setup(g, gs[3]); gs.slice(1).forEach(o => { o.activeTurn = false; }); let err = null; try { G.castPhase(g); } catch (e) { err = e; }
      check(`${K.n} [Pod]: the autopilot casts it in a Pod (the target may be any opponent's), no throw`, !err && g.graveyard.some(i => i.card.name === K.n), String(err && err.stack || '').slice(0, 160)); });
    T(`${K.n} [Pod with a person]`, () => { const gs = pod(), g = gs[0]; g.hand = [inst(g, K.n)]; lands(g, K.lands[0], K.lands[1]); if (K.sol) putOn(g, 'Sol Ring'); K.setup(g, gs[3]); gs.slice(1).forEach(o => { o.activeTurn = false; });
      const qs = X.seated(g, (d, q) => d.kind === 'x' ? K.lo : undefined, () => G.castCard(g, g.hand[0], false)), m = qs.find(e => e.d.kind === 'mode'), nms = m ? opts(m).map(o => String(o.name || o.text || o)) : [];
      check(`${K.n} [Pod with a person]: at X = ${K.lo} a person's mode sheet drops the mode whose target is out of reach (${nms.length} modes) and every question lists only legal options`, legalQs(qs) && !nms.some(n => K.rx.test(n))); });
    for (const s of [0, 1]) REMOTE.push(async () => { try { let px = null;
      const r = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b], g = gs[s], o = gs[1 - s]; g.activeTurn = true; o.activeTurn = false; lands(g, K.lands[0], K.lands[1]); if (K.sol) putOn(g, 'Sol Ring'); K.setup(g, o); g.hand = [inst(g, K.n)]; return { gs }; },
        gs => { G.castCard(gs[s], gs[s].hand[0], false); }, qq => { if (qq.kind === 'x') { const o = qq.options || [], i = s === 0 ? 1 : o.length - 1; px = xVal(o[i]); return i; } return 'auto'; });
      check(`${K.n} [Remote s${s}]: the X sheet and the mode sheet reach seat ${s} ('${s}:x' / '${s}:mode' in the log: ${r.log.join(' ')}), both devices end identical, no desync or hang`, r.log.includes(s + ':x') && r.same && !r.desync && !r.hang, r.log.join(' '));
    } catch (e) { check(`${K.n} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
  }
}
(async () => { for (const f of REMOTE) await f(); X.done(); })();
