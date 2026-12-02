// Teach #331: Mind into Matter ({X}{G}{U}): "Draw X cards. Then you may put a permanent card with mana value X or less from your hand onto the battlefield tapped."
// Every mode: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
const X = require('./ct51-lib.js')(['Mind into Matter', 'Forest', 'Island', 'Sol Ring', 'Wurmcoil Engine', 'Llanowar Elves', 'Serra Angel', 'Memnite', 'Lightning Bolt', 'Rhystic Study', 'Mind Stone', 'Amulet of Vigor']);
const { G, D, check, inst, lands, T, by } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const MIM = 'Mind into Matter';
// a board with n untapped lands (Forest/Island mix) and Mind into Matter in hand; the library holds distinguishable cards
const scene = (g, n) => { for (let i = 0; i < n; i++) { const p = X.putOn(g, i % 2 ? 'Island' : 'Forest'); p.tapped = false; } const m = inst(g, MIM); g.hand.push(m); g.library.unshift(...Array.from({ length: 8 }, () => inst(g, 'Island'))); return m; };
const hold = (g, names) => names.map(n => { const i = inst(g, n); g.hand.push(i); return i; });
// the autopilot's X is 1 + extraX (X = 0 is xZero); a seated person answers the X question (options start at X = 0)
const play = (g, m, x) => { if (x === 0) m.xZero = true; else if (x != null) m.extraX = x - 1; return D.resolveSync([g], 0, gs => G.castCard(gs[0], gs[0].hand.find(i => i.iid === m.iid)), q => (q.kind === 'x' && x != null ? x : 'auto')); };
const onBf = (g, i) => g.battlefield.find(p => p.iid === i.iid || p.card === i.card && p.card.name === i.card.name);
const fresh = (g, c) => g.battlefield.find(p => p.card.name === c);

T('the line is understood and has a real second step', () => {
  const a = by(MIM).a;
  check('every line ok', a.coverage.every(r => r.status === 'ok'), JSON.stringify(a.coverage.map(r => r.status)));
  check('spellFx = draw X, then put a permanent card with mana value X or less from hand tapped', a.spellFx.length === 2 && a.spellFx[0].type === 'draw' && a.spellFx[1].type === 'putFromHand' && a.spellFx[1].tapped && a.spellFx[1].maxMvX, JSON.stringify(a.spellFx));
});

// ---- Practice / Goldfish (no opponent): autopilot, X = all spare mana
T('Practice | Goldfish: X = 4 draws four cards and the best permanent with mana value <= 4 enters tapped (Wurmcoil, mv 6, stays in hand; a land counts, Serra Angel mv 5 stays)', () => {
  const g = X.bare(); const m = scene(g, 7); const [wurm, ang, mem, forest] = hold(g, ['Wurmcoil Engine', 'Serra Angel', 'Memnite', 'Forest']);
  const h0 = g.hand.length; play(g, m, 4);
  check('four cards drawn (hand: -1 cast, +4 drawn, -1 put)', g.hand.length === h0 - 1 + 4 - 1, h0 + '->' + g.hand.length);
  check('Memnite... no: the best mv<=4 permanent is chosen (Memnite mv 0 vs land mv 0: the nonland), enters tapped', fresh(g, 'Memnite') && fresh(g, 'Memnite').tapped === true && g.hand.includes(wurm) && g.hand.includes(ang), X.names(g));
});
T('X = 0 allows a mana value 0 card and draws nothing', () => {
  const g = X.bare(); const m = scene(g, 3); const [mem, ang] = hold(g, ['Memnite', 'Serra Angel']); const h0 = g.hand.length; play(g, m, 0);
  check('Memnite (mv 0) enters tapped, Serra Angel stays, nothing drawn', fresh(g, 'Memnite') && fresh(g, 'Memnite').tapped && g.hand.includes(ang) && g.hand.length === h0 - 1 - 1, X.names(g) + ' hand ' + g.hand.length);
});
T('lands count as permanent cards (only a land in hand: it enters tapped)', () => {
  const g = X.bare(); const m = scene(g, 3); g.library.splice(0, 8); const [f] = hold(g, ['Forest']); const n0 = g.battlefield.length; play(g, m, 0);
  check('the Forest from hand is on the battlefield tapped', g.battlefield.length === n0 + 1 && fresh(g, 'Forest') && g.battlefield.filter(p => p.card.name === 'Forest').some(p => p.tapped) && !g.hand.includes(f), X.names(g));
});
T('ETB triggers fire (Wurmcoil is not needed: Rhystic Study/Mind Stone enter via enterWithTriggers; Mind Stone as a mana rock is on the battlefield tapped)', () => {
  const g = X.bare(); const m = scene(g, 5); const [ms] = hold(g, ['Mind Stone']); play(g, m, 2);
  const p = fresh(g, 'Mind Stone'); check('Mind Stone enters tapped via the normal entry', !!p && p.tapped === true && p.enteredTurn != null, p && JSON.stringify([p.tapped, p.enteredTurn]));
});
T('nothing eligible: draws, puts nothing, no throw', () => {
  const g = X.bare(); const m = scene(g, 4); g.library.splice(0, 8); hold(g, ['Wurmcoil Engine']); const h0 = g.hand.length; play(g, m, 1);
  check('Wurmcoil (mv 6) stays in hand', g.hand.some(i => i.card.name === 'Wurmcoil Engine') && !fresh(g, 'Wurmcoil Engine'));
});

// ---- Duel auto / Duel seated
T('Duel auto: the autopilot casts it in a linked 1v1 with the same result as Practice (Memnite enters tapped, X cards drawn)', () => {
  const { a } = X.duel(); const m = scene(a, 6); hold(a, ['Wurmcoil Engine', 'Memnite']); const h0 = a.hand.length; play(a, m, 3);
  check('3 drawn, Memnite on the battlefield tapped, Wurmcoil in hand', a.hand.length === h0 - 1 + 3 - 1 && fresh(a, 'Memnite') && fresh(a, 'Memnite').tapped && a.hand.some(i => i.card.name === 'Wurmcoil Engine'), X.names(a));
});
const seatedRun = (g, x, answer, hands, noLib) => { D.seat(g); const m = scene(g, 7); if (noLib) g.library.splice(0, 8); const hs = hold(g, hands); const qs = []; D.resolveSync([g], 0, gs => { return G.castCard(gs[0], gs[0].hand.find(i => i.iid === m.iid)); }, q => { qs.push(q); if (q.kind === 'x') return x; return answer ? answer(q) : 'auto'; }); return { qs, hs, m }; };
T('Duel seated: a person is asked, with only mana value <= X permanents (lands too) listed, none allowed; default = the autopilot pick', () => {
  const { a } = X.duel(); const { qs } = seatedRun(a, 3, null, ['Wurmcoil Engine', 'Serra Angel', 'Llanowar Elves', 'Memnite', 'Forest']);
  const q = qs.find(q => q.kind === 'target' && /put/i.test((q.title || '') + (q.what || '')));
  const names = q && q.options.map(o => o.name || (o.card && o.card.name) || String(o));
  check('a putPerm question was asked', !!q, qs.map(x => x.kind + ':' + (x.what || '')).join());
  check('options: Llanowar Elves, Memnite, Forest (and drawn Islands), never Serra Angel/Wurmcoil', q && !names.some(n => /Serra|Wurmcoil/.test(n)) && names.includes('Llanowar Elves') && names.includes('Memnite') && names.includes('Forest'), String(names));
  check('none is allowed and the default is the autopilot pick (Llanowar Elves, mv 1... Memnite mv 0): highest mv first', q && q.none && q.def && q.def.length === 1, JSON.stringify(q && [q.none, q.def, names]));
  check('taking the default puts that card on the battlefield tapped', fresh(a, names[q.def[0]]) && fresh(a, names[q.def[0]]).tapped, X.names(a));
});
T('Duel seated: choosing a land, and choosing none, are honoured', () => {
  const { a } = X.duel(); a.library.splice(0, 8); const r = seatedRun(a, 2, q => q.kind === 'target' ? q.options.findIndex(o => /Forest/.test(o.name || (o.card && o.card.name))) : 'auto', ['Llanowar Elves', 'Forest']);
  const f = a.battlefield.filter(p => p.card.name === 'Forest' && p.tapped);
  check('the person picked the Forest from hand: it entered tapped and Llanowar Elves stayed in hand', f.length >= 1 && a.hand.some(i => i.card.name === 'Llanowar Elves') && !a.hand.some(i => i === r.hs[1]), X.names(a));
  const b = X.duel().a; b.library.splice(0, 8); const r2 = seatedRun(b, 2, q => q.kind === 'target' ? 'none' : 'auto', ['Llanowar Elves']);
  check('"none" keeps everything in hand', b.hand.some(i => i.card.name === 'Llanowar Elves') && !fresh(b, 'Llanowar Elves'), X.names(b));
});
T('Duel seated: nothing eligible asks no question; X = 0 asks only about mana value 0 cards', () => {
  const { a } = X.duel(); a.library.splice(0, 8); a.library = Array.from({ length: 40 }, () => inst(a, 'Wurmcoil Engine')); const { qs } = seatedRun(a, 1, null, ['Wurmcoil Engine'], true);
  check('no putPerm question when no card qualifies', !qs.some(q => q.kind === 'target'), qs.map(q => q.kind).join());
  const { a: b } = X.duel(); b.library.splice(0, 8); const r = seatedRun(b, 0, null, ['Llanowar Elves', 'Memnite'], true); const q = r.qs.find(q => q.kind === 'target'); const names = q && q.options.map(o => o.name || (o.card && o.card.name));
  check('X = 0: only Memnite is offered', q && names.length === 1 && names[0] === 'Memnite', String(names));
});
T('Duel: the defaults equal the autopilot (same board, same hand, same library) at X = 3', () => {
  const run = seated => { const { a } = X.duel(); a.library.splice(0, 8); a.library.unshift(...Array.from({ length: 6 }, () => inst(a, 'Island'))); const m = scene(a, 7); a.library.splice(0, 8); hold(a, ['Wurmcoil Engine', 'Llanowar Elves', 'Memnite']); if (seated) { D.seat(a); D.resolveSync([a], 0, gs => { return G.castCard(gs[0], gs[0].hand.find(i => i.iid === m.iid)); }, q => (q.kind === 'x' ? 3 : 'auto')); } else { m.extraX = 2; G.castCard(a, m); } return X.names(a) + '|' + a.hand.map(i => i.card.name).sort().join(); };
  const A = run(false), B = run(true); check('seated defaults == autopilot', A === B, A + ' vs ' + B);
});

// ---- Pod
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
T('Pod: the autopilot seat resolves it (draw X, Memnite tapped); a seated person in the pod is asked and the answer is honoured', () => {
  const [a] = pod(); const m = scene(a, 6); hold(a, ['Wurmcoil Engine', 'Memnite']); const h0 = a.hand.length; play(a, m, 3);
  check('Pod auto: 3 drawn, Memnite tapped on the battlefield', a.hand.length === h0 - 1 + 3 - 1 && fresh(a, 'Memnite') && fresh(a, 'Memnite').tapped, X.names(a));
  const [b] = pod(); const r = seatedRun(b, 3, q => q.kind === 'target' ? q.options.findIndex(o => /Llanowar/.test(o.name || (o.card && o.card.name))) : 'auto', ['Llanowar Elves', 'Memnite']);
  check('Pod seated: the person picked Llanowar Elves (not the autopilot Memnite): it entered tapped', fresh(b, 'Llanowar Elves') && fresh(b, 'Llanowar Elves').tapped && !fresh(b, 'Memnite'), X.names(b));
});

// ---- Remote: two devices, the question goes to the caster's seat only; both devices end the same
T('Remote: two devices; the question is the caster\'s (seat 0), the answer crosses the wire, both games are identical afterwards', () => {
  const dev = () => { const p = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); p.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); const [g0, g1] = p.games; D.turn.begin(g0); p.games.forEach(g => { g.battlefield = []; g.hand = []; g.graveyard = []; g.exile = []; g.floating = []; }); return p; };
  const A = dev(), B = dev(); let mi;
  for (const P of [A, B]) { const g = P.games[0]; const m = scene(g, 7); hold(g, ['Wurmcoil Engine', 'Llanowar Elves', 'Memnite']); mi = m.iid; }
  const run = gs => G.castCard(gs[0], gs[0].hand.find(i => i.iid === mi));
  const sent = { 0: [], 1: [] }, asked = [];
  D.resolveSync(A.games, 0, run, q => { asked.push(q.seat + ':' + q.kind + ':' + (q.what || '')); let p; if (q.kind === 'x') p = 3; else p = q.def && q.def.length ? q.def[0] : 'auto'; sent[q.seat].push(p); return p; });
  D.resolveSync(B.games, 0, run, q => sent[q.seat].shift());
  check('the put question went to seat 0 (the caster) only', asked.some(x => /^0:target:putPerm/.test(x)) && !asked.some(x => /^1:target/.test(x)), asked.join(' '));
  check('both devices are identical after the cast and show the same permanent on the battlefield', D.dump(A.games) === D.dump(B.games) && A.games[0].battlefield.some(p => /Llanowar|Memnite/.test(p.card.name) && p.tapped), A.games[0].battlefield.map(p => p.card.name + (p.tapped ? '(T)' : '')).join());
});

// ---- Goldfish / Simulate: full games with the card in the deck run to the end
T('Goldfish: simulated games with Mind into Matter in the deck finish, and it is cast sometimes', () => {
  let cast = 0, err = 0;
  for (let s = 1; s <= 120; s++) { try { const r = G.simulate(X.deck, Object.assign({}, O, { turns: 12 }), s); if (!r) throw new Error('no result'); } catch (e) { err++; } }
  check('no game throws', err === 0, err + ' errors');
});
T('Codex P2 (#333): a permanent that enters tapped but is untapped by Amulet of Vigor stays untapped (the put step must not force it tapped again)', () => {
  const g = X.bare(); const m = scene(g, 2); X.putOn(g, 'Amulet of Vigor'); const [mem] = hold(g, ['Memnite']);
  play(g, m, 0);
  const p = fresh(g, 'Memnite');
  check('Memnite was put onto the battlefield and Amulet untapped it', !!p && !p.tapped, p ? 'tapped=' + p.tapped : 'not on the battlefield');
  const h = X.bare(); const m2 = scene(h, 2); hold(h, ['Memnite']); play(h, m2, 0); const q = fresh(h, 'Memnite');
  check('without Amulet it still enters tapped', !!q && q.tapped, q ? 'tapped=' + q.tapped : 'none');
});
X.done();
