// FIX350A (Codex review of PR #350, v316 bundle). Four findings, one scene each, checked in every mode it applies to:
//   1 Terastodon: a chosen indestructible (or regenerating) permanent is not destroyed and gives no Elephant.
//   2 Soul's Fire: in a pod, damage to a player hits ONE player (POD-TARGET), not every opponent.
//   3 Worldgorger Dragon: your tokens are exiled too (they cease to exist and do not come back); Glorious Protector may pick tokens.
//   4 Wrong Turn: in a pod any player's creature may be given to a chosen opponent.
// Every check compares the state with the Oracle text. Quick: no game loops (the goldfish runs are 10 short Simulate games).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && (!ok || process.env.VERBOSE) ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };

const NAMES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Phyrexian Arena', 'Memnite', 'Wurmcoil Engine', 'Darksteel Ingot',
  'Terastodon', "Soul's Fire", 'Worldgorger Dragon', 'Glorious Protector', 'Wrong Turn'];
const deck = G.buildDeck(NAMES.map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n, o) => { const p = G.enterWithTriggers(g, inst(g, n), o && o.token ? { token: true } : {}, []); if (o && o.token) p.token = true; p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.life = 40; };
const lands = g => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < 3; i++) put(g, b); };
const nm = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).sort().join(',');
const has = (g, n) => g.battlefield.some(p => p.card.name === n);
const cnt = (g, re) => g.battlefield.filter(p => re.test(p.card.name)).length;
const foe = g => { put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); put(g, 'Sol Ring'); put(g, 'Darksteel Ingot'); };
function scene(mode, seed) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g); return { g, os: [] }; }
  if (mode === 'pod') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g); os.forEach(o => { lands(o); foe(o); }); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a); lands(b); foe(b); return { g: a, os: [b] };
}
// cast `name` from g's hand; seated: a person (D.question for every decision; pick(d, q) answers, undefined = the default)
function cast(g, name, seated, pick) {
  const i = inst(g, name); g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return pick ? pick(d, q) : undefined; };
  let ev; try { ev = G.castCard(g, g.hand.find(x => x.iid === i.iid)) || []; } finally { g.ask = null; }
  return { ev, qs, i };
}
const snap = (g, os) => [g, ...os].map(x => nm(x) + '|' + x.graveyard.map(i => i.card.name).sort() + '|' + x.exile.map(i => i.card.name).sort() + '|' + x.life).join(' // ');
// remote: two devices of one linked match; questions go to seat 0 only, both devices end identical
function remote(n, setup) {
  const dev = () => { const P = G.newPod([deck, deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]); P.games.forEach(clear); const g = P.games[0], o = P.games[1]; lands(g); lands(o); foe(o); setup(g, o); const i = inst(g, n); g.hand.push(i); return { P, iid: i.iid }; };
  const A = dev(), B = dev(), sent = [], asked = [];
  const run = d => gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === d.iid));
  D.resolveSync(A.P.games, 0, run(A), q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.P.games, 0, run(B), () => sent.shift());
  return { same: D.dump(A.P.games) === D.dump(B.P.games), seat0: asked.every(a => /^0:/.test(a)), asked, moved: D.dump(A.P.games) !== D.dump(dev().P.games), A };
}
const goldfish = n => { const cards = [...new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Sol Ring', 'Darksteel Ingot', n])].map(x => { const c = find(x); c.qty = /^(Plains|Island|Swamp|Mountain|Forest)$/.test(x) ? 8 : x === n ? 4 : 2; return c; });
  const d = G.buildDeck(cards, []); let threw = 0, err = ''; for (let i = 0; i < 10; i++) { try { G.simulate(d, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 700 + i); } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check(`${n} [goldfish]: 10 Simulate games, none throws`, threw === 0, err); };

// ---- 1 Terastodon: indestructible / regeneration ----
T('Terastodon', () => {
  { const { g } = scene('practice', 11); const ing = put(g, 'Darksteel Ingot'); cast(g, 'Terastodon', true, d => d.what === 'destroyMany' ? [ing] : undefined);
    check('Terastodon [practice seated]: your Darksteel Ingot (indestructible) survives and makes no Elephant', has(g, 'Darksteel Ingot') && cnt(g, /Elephant/) === 0, nm(g)); }
  { const { g } = scene('practice', 12); const sr = put(g, 'Sol Ring'); sr.regenShield = true; cast(g, 'Terastodon', true, d => d.what === 'destroyMany' ? [sr] : undefined);
    check('Terastodon [practice seated]: a Sol Ring with a regeneration shield regenerates (tapped), no Elephant', has(g, 'Sol Ring') && sr.tapped && !sr.regenShield && cnt(g, /Elephant/) === 0, nm(g)); }
  { const { g, os } = scene('seat', 13); cast(g, 'Terastodon', true, d => d.what === 'destroyMany' ? d.options.filter(p => os[0].battlefield.includes(p) && /Darksteel Ingot|Sol Ring/.test(p.card.name)) : undefined);
    check('Terastodon [duel seated]: their Ingot survives, their Sol Ring dies: exactly one Elephant for them', has(os[0], 'Darksteel Ingot') && !has(os[0], 'Sol Ring') && cnt(os[0], /Elephant/) === 1, nm(os[0])); }
  { const { g, os } = scene('pod', 14); cast(g, 'Terastodon', true, d => d.what === 'destroyMany' ? os.map(o => d.options.find(p => o.battlefield.includes(p) && p.card.name === 'Darksteel Ingot')) : undefined);
    check('Terastodon [pod seated]: the Ingot of every opponent survives, no Elephants', os.every(o => has(o, 'Darksteel Ingot') && cnt(o, /Elephant/) === 0), os.map(nm).join(' / ')); }
  { const { g, os } = scene('auto', 15); const s = snap(g, os); const A = scene('auto', 15); cast(A.g, 'Terastodon', false); const B = scene('seat', 15); cast(B.g, 'Terastodon', true);
    check('Terastodon [duel auto vs seated defaults]: the same game (3 surplus lands become Elephants)', snap(A.g, A.os) === snap(B.g, B.os) && cnt(A.g, /Elephant/) === 3, snap(A.g, A.os) + ' vs ' + s.slice(0, 0)); }
  { const R = remote('Terastodon', () => {}); check('Terastodon [remote]: questions to seat 0 only, both devices identical', R.same && R.seat0 && R.moved, R.asked.join(' ')); }
  goldfish('Terastodon');
});

// ---- 2 Soul's Fire: one player in a pod ----
const bare = os => os.forEach(o => { o.battlefield = o.battlefield.filter(p => p.asLand); });
T("Soul's Fire", () => {
  { const { g, os } = scene('pod', 21); bare(os); put(g, 'Wurmcoil Engine'); cast(g, "Soul's Fire", false);
    const hit = os.filter(o => o.life < 40); check("Soul's Fire [pod auto]: no creature to hit: Wurmcoil's 6 damage goes to ONE opponent", hit.length === 1 && hit[0].life === 34, os.map(o => o.life).join('/')); }
  { const { g, os } = scene('pod', 22); bare(os); put(g, 'Wurmcoil Engine'); const r = cast(g, "Soul's Fire", true, (d) => d.kind === 'player' ? os[2] : undefined);
    const pq = r.qs.filter(x => x.d.kind === 'player');
    check("Soul's Fire [pod seated]: asked which player, only the opponents listed; the chosen one (D) takes 6, nobody else", pq.length === 1 && pq[0].d.options.length === 3 && pq[0].d.options.every(o => os.includes(o)) && os[2].life === 34 && os[0].life === 40 && os[1].life === 40, os.map(o => o.life).join('/') + ' q ' + pq.length); }
  { const A = scene('pod', 23); bare(A.os); put(A.g, 'Wurmcoil Engine'); cast(A.g, "Soul's Fire", false); const B = scene('pod', 23); bare(B.os); put(B.g, 'Wurmcoil Engine'); cast(B.g, "Soul's Fire", true);
    check("Soul's Fire [pod seated defaults]: the autopilot's game", snap(A.g, A.os) === snap(B.g, B.os), snap(B.g, B.os)); }
  { const { g, os } = scene('pod', 24); bare(os); put(g, 'Wurmcoil Engine'); cast(g, "Soul's Fire", true, d => d.what === 'bitten' ? null : undefined);
    check("Soul's Fire [pod seated]: choosing the face hits one player only", os.filter(o => o.life < 40).length === 1, os.map(o => o.life).join('/')); }
  { const { g, os } = scene('auto', 25); bare(os); put(g, 'Wurmcoil Engine'); cast(g, "Soul's Fire", false);
    check("Soul's Fire [duel auto]: 6 to the opponent", os[0].life === 34, os[0].life); }
  { const { g, os } = scene('seat', 26); bare(os); put(g, 'Wurmcoil Engine'); const r = cast(g, "Soul's Fire", true);
    check("Soul's Fire [duel seated]: 6 to the opponent, no player sheet in a duel", os[0].life === 34 && !r.qs.some(x => x.d.kind === 'player'), os[0].life); }
  { const { g } = scene('practice', 27); put(g, 'Wurmcoil Engine'); const r = cast(g, "Soul's Fire", true); check("Soul's Fire [practice]: no opponent: the practice opponent's face takes 6 from Wurmcoil Engine (damage 6 recorded; its lifelink gains 6: life 46), no crash (R16-05: was a silent no-op)", g.damage === 6 && g.life === 46, g.damage + ' ' + g.life); }
  { const R = remote("Soul's Fire", (g, o) => { put(g, 'Wurmcoil Engine'); o.battlefield = o.battlefield.filter(p => p.asLand); }); check("Soul's Fire [remote]: questions to seat 0 only, both identical, the opponent takes 6", R.same && R.seat0 && R.A.P.games[1].life === 34, R.asked.join(' ') + ' life ' + R.A.P.games[1].life); }
  goldfish("Soul's Fire");
});

// ---- 3 Worldgorger Dragon: tokens are exiled too and do not come back ----
T('Worldgorger Dragon', () => {
  for (const m of ['practice', 'auto', 'seat', 'pod']) {
    const { g, os } = scene(m, 31); put(g, 'Memnite'); put(g, 'Serra Angel', { token: true }); const s0 = os.map(nm).join('/');
    cast(g, 'Worldgorger Dragon', m === 'seat' || m === 'pod'); const dp = g.battlefield.find(p => p.card.name === 'Worldgorger Dragon');
    check(`Worldgorger Dragon [${m}]: every other permanent you control, the token included, is exiled; the token is not in exile (it ceased to exist)`, dp && g.battlefield.length === 1 && !g.exile.some(i => i.card.name === 'Serra Angel'), nm(g));
    const ev = []; G.leavePerm(g, dp, ev); G.flushLeaves(g, ev);
    check(`Worldgorger Dragon [${m}]: when it leaves, the cards come back, the token does not; the opponents are untouched`, has(g, 'Memnite') && !has(g, 'Serra Angel') && g.battlefield.length === 16 && g.exile.length === 0 && os.map(nm).join('/') === s0, nm(g));
  }
  { const { g } = scene('seat', 32); put(g, 'Memnite'); const tk = put(g, 'Llanowar Elves', { token: true }); const r = cast(g, 'Glorious Protector', true);
    const q = r.qs.find(x => x.d.what === 'exileOwn'); check('Glorious Protector [seated]: a creature token you control is a legal choice', q && q.d.options.includes(tk), q ? q.d.options.map(p => p.card.name) : 'no question'); }
  { const R = remote('Worldgorger Dragon', g => { put(g, 'Memnite'); put(g, 'Serra Angel', { token: true }); }); check('Worldgorger Dragon [remote]: both identical, the token is gone on both devices', R.same && R.seat0 && !R.A.P.games[0].battlefield.some(p => p.token), R.asked.join(' ')); }
  goldfish('Worldgorger Dragon');
});

// ---- 4 Wrong Turn: any player's creature, to a chosen opponent ----
T('Wrong Turn', () => {
  { const { g, os } = scene('pod', 41); put(g, 'Llanowar Elves'); put(g, 'Serra Angel'); const s = cast(g, 'Wrong Turn', false);
    check('Wrong Turn [pod auto]: your least useful creature (the Elves) goes to the opponent you face, the Angel stays', has(g.opp, 'Llanowar Elves') && cnt(g.opp, /Llanowar/) === 2 && has(g, 'Serra Angel') && !has(g, 'Llanowar Elves'), os.map(nm).join(' / ')); }
  { const { g, os } = scene('pod', 42); put(g, 'Llanowar Elves'); const ang = os[0].battlefield.find(p => p.card.name === 'Serra Angel');
    const r = cast(g, 'Wrong Turn', true, d => d.what === 'give' && d.kind === 'target' ? ang : d.kind === 'player' ? os[2] : undefined);
    const tq = r.qs.find(x => x.d.what === 'give' && x.d.kind === 'target'), pq = r.qs.find(x => x.d.kind === 'player');
    check('Wrong Turn [pod seated]: the creature list holds every player\'s creatures', tq && tq.d.options.includes(ang) && tq.d.options.some(p => g.battlefield.includes(p)), tq ? tq.d.options.length : 'no question');
    check('Wrong Turn [pod seated]: the recipient is asked, only opponents listed', pq && pq.d.options.length === 3 && pq.d.options.every(o => os.includes(o)), pq ? pq.d.options.length : 'no player question');
    check("Wrong Turn [pod seated]: B's Serra Angel goes to D", !has(os[0], 'Serra Angel') && has(os[2], 'Serra Angel') && cnt(os[2], /Serra/) === 2, os.map(nm).join(' / ')); }
  { const A = scene('pod', 43); put(A.g, 'Llanowar Elves'); put(A.g, 'Serra Angel'); cast(A.g, 'Wrong Turn', false); const B = scene('pod', 43); put(B.g, 'Llanowar Elves'); put(B.g, 'Serra Angel'); cast(B.g, 'Wrong Turn', true);
    check("Wrong Turn [pod seated defaults]: the autopilot's game", snap(A.g, A.os) === snap(B.g, B.os), snap(B.g, B.os)); }
  { const A = scene('auto', 44); put(A.g, 'Llanowar Elves'); put(A.g, 'Serra Angel'); cast(A.g, 'Wrong Turn', false); const B = scene('seat', 44); put(B.g, 'Llanowar Elves'); put(B.g, 'Serra Angel'); const r = cast(B.g, 'Wrong Turn', true);
    check('Wrong Turn [duel auto]: the Elves go to the opponent', has(A.os[0], 'Llanowar Elves') && cnt(A.os[0], /Llanowar/) === 2 && !has(A.g, 'Llanowar Elves'), nm(A.os[0]));
    check("Wrong Turn [duel seated defaults]: the autopilot's game, no player sheet (one opponent)", snap(A.g, A.os) === snap(B.g, B.os) && !r.qs.some(x => x.d.kind === 'player'), snap(B.g, B.os)); }
  { const R = remote('Wrong Turn', g => { put(g, 'Llanowar Elves'); put(g, 'Serra Angel'); }); check('Wrong Turn [remote]: questions to seat 0 only, both identical', R.same && R.seat0 && R.moved, R.asked.join(' ')); }
  { const { g } = scene('practice', 45); put(g, 'Llanowar Elves'); cast(g, 'Wrong Turn', false); check('Wrong Turn [practice]: no opponent: nothing changes hands, no crash', has(g, 'Llanowar Elves'), nm(g)); }
  goldfish('Wrong Turn');
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
