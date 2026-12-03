// R5-04b: a seated person in a pod chooses, per attacker, the opponent or planeswalker it attacks (podSeat fills g.podAssign, podSplit applies it,
// combat clears it). The default of every sheet is the autopilot's split. Modes: see the matrix in docs/agents/r5-04b.md.
const assert = require('node:assert/strict');
const G = require(process.env.ICEYFISH_SIM || '../../goldfish/static/sim.js');
const L = require('../../tools/engine/lib.js');
const D = require('../../goldfish/static/decide.js');
const get = (n, q) => { const c = L.db().byName.get(n); assert(c, 'missing card ' + n); return Object.assign({}, c, { qty: q || 1 }); };
const NAMES = ['Plains', 'Mountain', 'Serra Angel', 'Shivan Dragon', 'Jace Beleren', 'Elvish Mystic', 'Baneslayer Angel'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Mountain|Plains)$/.test(n) ? 20 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const T = (name, run) => { try { run(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.error('FAIL ' + name + ': ' + e.message); } };
const bare = g => { g.turn = 6; for (const z of ['hand', 'library', 'battlefield', 'graveyard', 'exile', 'command']) g[z] = []; return g; };
const put = (who, n, o) => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(n) }, o || {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lib = who => { who.library = Array.from({ length: 8 }, () => ({ iid: who.nextIid++, card: by('Plains') })); };
const pod = seed => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], seed || 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); P.games.forEach(lib); P.games.forEach(x => { x.life = 40; }); return P; };
const duel = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); lib(g); lib(b); return { g, b }; };
const army = (g, n) => { const l = []; for (let i = 0; i < (n || 3); i++) l.push(put(g, 'Serra Angel')); l.push(put(g, 'Shivan Dragon')); return l; };
const names = ev => ev.filter(e => e.type === 'note').map(e => e.text).join(' | ');
// seat g with a scripted answerer: answer(q) -> option label | 'auto' | null
const seatRun = (P, g, answer) => { D.seat(g); const qs = []; let ev; D.resolveSync(P.games, P.games.indexOf(g), gs => { ev = G.combat(gs[P.games.indexOf(g)], []); }, q => { qs.push(q); return answer(q); }); return { qs, ev }; };
const nm = o => (o && o.name != null ? o.name : o);
const atk = q => q.kind === 'protect' && (q.options || []).length > 1 && q.options.every(o => /^Attack /.test(nm(o)));
const opt = (q, re) => { const o = q.options.find(x => re.test(nm(x))); return o == null ? 'auto' : o.k; };
const pick = re => q => atk(q) ? opt(q, re) : 'auto';

T('A pod seated: every default == the autopilot (same lives, deaths) with a split available (C 7 life)', () => {
  const run = seat => { const P = pod(), g = P.games[0]; army(g); P.games[2].life = 7; if (seat) seatRun(P, g, () => 'auto'); else G.combat(g, []); return P.games.map(x => [x.life, !!x.dead]); };
  assert.deepEqual(run(true), run(false));
});
T('B pod seated: the person sends one Angel at D and the rest at the faced player; D loses exactly that Angel\'s power', () => {
  const P = pod(), g = P.games[0], [b, c, d] = P.games.slice(1); const as = army(g, 2); let n = 0;
  const { qs } = seatRun(P, g, q => { if (!atk(q)) return 'auto'; return opt(q, n++ === 0 ? /^Attack D/ : /^Attack B/); });
  assert.equal(qs.filter(atk).length, 3, 'one sheet per attacker'); assert(qs.filter(atk).every(q => q.options.length >= 3), 'options: the three opponents');
  assert.equal(d.life, 40 - 4, 'D took one Angel'); assert.equal(c.life, 40); assert.equal(b.life, 40 - (4 + 5));
});
T('C pod seated: a planeswalker of a NON-faced player can be chosen; loyalty drops, the player is untouched', () => {
  const P = pod(), g = P.games[0], [b, , d] = P.games.slice(1); put(g, 'Serra Angel'); const jace = put(d, 'Jace Beleren');
  const { qs, ev } = seatRun(P, g, pick(/Jace/));
  assert(qs.filter(atk)[0].options.some(x => /Jace Beleren \(3 loyalty/.test(nm(x))), 'the sheet offers D\'s walker'); assert(!d.battlefield.includes(jace), 'Jace died'); assert.equal(d.life, 40); assert.equal(b.life, 40);
  const dec = ev.find(e => e.type === 'declare'); assert(dec && dec.pws.length === 1 && dec.pws[0].pid === d.pid, 'declare lists the other defender\'s walker');
});
T('D pod seated: "Not now" (cancel) keeps the default; the assignment is cleared after combat', () => {
  const P = pod(), g = P.games[0]; army(g, 1); seatRun(P, g, q => atk(q) ? null : 'auto');
  assert(P.games[1].life < 40, 'faced player hit by default'); assert.equal(g.podAssign, null); assert(g.battlefield.every(p => p.attackTo == null && p.attackPw == null));
});
T('E pod seated: the person may also attack a faced-player planeswalker through the same sheet (no second yes/no sheet)', () => {
  const P = pod(), g = P.games[0], b = P.games[1]; put(g, 'Serra Angel'); const jace = put(b, 'Jace Beleren');
  const { qs } = seatRun(P, g, pick(/Jace/)); assert(!qs.some(q => q.kind === 'protect' && /^Attack Jace/.test(nm((q.options || [])[0]) || '') && !atk(q)), 'only the per-attacker sheet'); assert(!b.battlefield.includes(jace)); assert.equal(b.life, 40);
});
T('F pod seated: a dead/can\'t-attack opponent is not offered; only one opponent left -> no sheet at all', () => {
  const P = pod(), g = P.games[0]; army(g, 1); P.games[2].dead = true; P.games[3].dead = true; const { qs } = seatRun(P, g, () => 'auto'); assert.equal(qs.filter(atk).length, 0);
});
T('G Duel 1v1 seated: unchanged (no per-attacker sheet, podAssign never set)', () => {
  const { g, b } = duel(); put(g, 'Serra Angel'); put(g, 'Serra Angel'); const P = { games: [g, b], match: g.match }; D.seat(g); const qs = [];
  D.resolveSync([g, b], 0, gs => G.combat(gs[0], []), q => { qs.push(q); return 'auto'; }); assert(!qs.some(atk)); assert.equal(g.podAssign || null, null); assert(b.life < 40);
});
T('H Duel 1v1 + goldfish + practice: autopilot unaffected', () => {
  const { g, b } = duel(); put(g, 'Serra Angel'); G.combat(g, []); assert.equal(b.life, 36);
  const gf = bare(G.newGame(deck, O, 5)); put(gf, 'Serra Angel'); G.combat(gf, []); assert(gf.battlefield.every(p => p.attackTo == null));
});
T('I pod: two seated seats (A and C) each choose their own split in their own turn', () => {
  const P = pod(), c = P.games[2]; army(c, 1); seatRun(P, c, pick(/^Attack D/)); assert(P.games[3].life < 40); assert.equal(P.games[0].life, 40);
});
T('J remote: the sheet is a normal decide() to the attacker\'s own seat (g.ask of the attacking game)', () => {
  const P = pod(), g = P.games[0]; army(g, 1); let who = null; g.ask = (gg, d) => { if (atk(d)) who = gg; return undefined; }; G.combat(g, []); assert.equal(who, g);
});
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
