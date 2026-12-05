// BB-7 Crystal Shard (Mirrodin): "{3}, {T} or {U}, {T}: Return target creature to its owner's hand unless its controller pays {1}."
// Two costs for one ability (two menu rows: {U}, {T} and {3}, {T}). Any creature (yours too); its CONTROLLER may pay {1} to keep it (a person is asked 'tax';
// the autopilot pays with spare mana; your own creature: you do not pay). The autopilot uses it only in the Blinking Bridge plan (Esika commander):
// at the end of an opponent's turn and in response to removal on Esika, before any bounce spell (no card spent; an ability can't be countered by a counterspell).
// One check per mode: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
const X = require('./ct51-lib.js')(['Crystal Shard', 'Esika, God of the Tree // The Prismatic Bridge', 'Unsummon', 'Murder', 'Grand Abolisher']);
const { G, D, check, putOn, lands, T, duel } = X;
const ES = X.deck.unique.find(c => /^Esika/.test(c.name)); ES.commander = true;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const esikaOn = g => g.battlefield.find(p => p.card === ES), bridgeOn = g => g.battlefield.find(p => p.card.name === 'The Prismatic Bridge'), inHandE = g => g.hand.some(i => i.card === ES);
const putEsika = g => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: ES }, {}, []); p.sick = false; p.enteredTurn = 1; g.cmdrCasts[p.iid] = 1; return p; };
const five = g => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].forEach(n => putOn(g, n));
const pad = g => { g._bbN = 6; };
const solo = () => { const g = X.bare(); g.activeTurn = true; pad(g); return g; };
const duelSet = () => { const s = duel(); pad(s.a); pad(s.b); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const ab = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.cost));
const use = (g, p, re) => { const i = ab(g, p, re); return i < 0 ? null : G.useAbility(g, p, i); };
const txt = ev => (ev || []).map(e => e.text || '').join('|');

T('Crystal Shard is read: two menu rows ({U}, {T} and {3}, {T}), the line is understood', () => {
  const a = X.by('Crystal Shard').a, g = solo(); const sh = putOn(g, 'Crystal Shard'); const m = G.abilityMenu(g, sh);
  check('Crystal Shard [practice]: the line reads ok or neutral; the menu has a {U}, {T} row and a {3}, {T} row', a.coverage.every(r => r.status === 'ok' || r.status === 'neutral') && m.length === 2 && m.some(x => /^\{U\}, \{T\}$/.test(x.cost)) && m.some(x => /^\{3\}, \{T\}$/.test(x.cost)), JSON.stringify(m.map(x => x.cost)));
});
T('Practice: a person returns their own creature with {U}; the {3} row needs three mana; the Shard taps', () => {
  const g = solo(); g.opp = null; const sh = putOn(g, 'Crystal Shard'); lands(g, 1, 'Island'); const w = X.big(g); let opts = null;
  check('Crystal Shard [practice]: with one Island the {3} row is not usable', !G.abilityMenu(g, sh)[ab(g, sh, /^\{3\}/)].ok, '');
  X.seated(g, d => { if (d.kind === 'target' && !opts) opts = (d.options || []).map(o => o.card.name); return d.kind === 'target' ? w : undefined; }, () => use(g, sh, /^\{U\}/));
  check('Crystal Shard [practice]: {U}, {T} returns your Wurmcoil to hand (you do not pay {1} for your own), the Shard is tapped', X.inHand(g, 'Wurmcoil Engine') && !g.battlefield.includes(w) && sh.tapped, X.names(g));
  check('Crystal Shard [practice]: only creatures are offered (no Island, no Shard)', opts && opts.length === 1 && opts[0] === 'Wurmcoil Engine', JSON.stringify(opts));
});
T('Goldfish: the Blinking Bridge plan uses the Shard at the end of the opponent\'s turn, then the Bridge is cast; Unsummon stays in hand', () => {
  const g = solo(); g.opp = null; putEsika(g); five(g); putOn(g, 'Island'); putOn(g, 'Crystal Shard'); const un = X.inst(g, 'Unsummon'); g.hand.push(un); g.library = g.library.filter(i => !i.card.a.isPermanent).slice(0, 20);
  let ok = true, why = ''; try { G.playTurn(g); } catch (e) { ok = false; why = String(e.stack).split('\n')[0]; }
  check('Crystal Shard [goldfish]: a goldfish turn: the Shard returned Esika, the Bridge is out, Unsummon is still in hand', ok && !!bridgeOn(g) && g.hand.includes(un) && !g.command.length, why || X.names(g));
});
T('Duel auto: the controller may pay {1}; the autopilot pays with spare mana; the plan uses the Shard at end of turn and in response to Murder; never on a whim', () => {
  const s = duelSet(); const sh = putOn(s.a, 'Crystal Shard'); lands(s.a, 1, 'Island'); const w = X.big(s.b); lands(s.b, 3, 'Forest');
  X.seated(s.a, d => d.kind === 'target' ? w : undefined, () => use(s.a, sh, /^\{U\}/));
  check('Crystal Shard [duel auto]: the opponent autopilot with spare mana pays {1}: Wurmcoil stays', s.b.battlefield.includes(w) && s.b.battlefield.filter(q => q.asLand && q.tapped).length === 1, X.names(s.b));
  const t = duelSet(); const sh2 = putOn(t.a, 'Crystal Shard'); lands(t.a, 1, 'Island'); const w2 = X.big(t.b);
  X.seated(t.a, d => d.kind === 'target' ? w2 : undefined, () => use(t.a, sh2, /^\{U\}/));
  check('Crystal Shard [duel auto]: with no mana the opponent cannot pay: Wurmcoil returns to its owner\'s hand', !t.b.battlefield.includes(w2) && X.inHand(t.b, 'Wurmcoil Engine'), X.names(t.b));
  const u = duelSet(); u.a.activeTurn = false; u.b.activeTurn = true; putEsika(u.a); five(u.a); putOn(u.a, 'Island'); putOn(u.a, 'Crystal Shard'); u.a.hand.push(X.inst(u.a, 'Unsummon')); const ev = G.endTurn(u.b);
  check('Crystal Shard [duel auto]: at the end of the opponent\'s turn the Shard returns Esika to hand (not the command zone); Unsummon kept', inHandE(u.a) && !u.a.command.length && X.inHand(u.a, 'Unsummon'), txt(ev).slice(0, 250));
  const v = duelSet(); v.a.activeTurn = false; v.b.activeTurn = true; putEsika(v.a); putOn(v.a, 'Island'); putOn(v.a, 'Crystal Shard'); lands(v.b, 3, 'Swamp'); const r = X.cast(v.b, 'Murder');
  check('Crystal Shard [duel auto]: Murder on Esika: the Shard answers, Murder does nothing', inHandE(v.a) && !v.a.command.length, txt(r.ev).slice(0, 250));
  const k = duelSet(); const sh3 = putOn(k.a, 'Crystal Shard'); lands(k.a, 4, 'Island'); X.big(k.b); G.castPhase(k.a);
  check('Crystal Shard [duel auto]: the autopilot does not use it outside the Esika plan (Wurmcoil not bounced, Shard untapped)', k.b.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && !sh3.tapped, X.names(k.b));
});
T('Duel seated: the controller of the target is asked to pay {1} (tax); taking the default plays the autopilot\'s game', () => {
  const run = person => { const s = duelSet(); const sh = putOn(s.a, 'Crystal Shard'); lands(s.a, 1, 'Island'); const w = X.big(s.b); lands(s.b, 3, 'Forest'); const qs = [];
    X.seated(s.a, d => d.kind === 'target' ? w : undefined, () => { if (person) X.seated(s.b, d => { qs.push(d.kind); return undefined; }, () => use(s.a, sh, /^\{U\}/)); else use(s.a, sh, /^\{U\}/); });
    return { qs, st: X.names(s.b) }; };
  const p = run(true), a = run(false);
  check('Crystal Shard [duel seated]: the opponent is asked tax; the default (pay with spare mana) = the autopilot\'s game', p.qs.includes('tax') && p.st === a.st, p.qs.join() + ' | ' + p.st + ' vs ' + a.st);
  const s = duelSet(); const sh = putOn(s.a, 'Crystal Shard'); lands(s.a, 1, 'Island'); const w = X.big(s.b); lands(s.b, 3, 'Forest');
  X.seated(s.a, d => d.kind === 'target' ? w : undefined, () => X.seated(s.b, d => d.kind === 'tax' ? 'allow' : undefined, () => use(s.a, sh, /^\{U\}/)));
  check('Crystal Shard [duel seated]: declining to pay: Wurmcoil returns to hand', X.inHand(s.b, 'Wurmcoil Engine'), X.names(s.b));
  const e = duelSet(); e.a.activeTurn = false; e.b.activeTurn = true; putEsika(e.a); five(e.a); putOn(e.a, 'Island'); putOn(e.a, 'Crystal Shard'); const qs = [];
  X.seated(e.a, d => { qs.push(d.kind); return undefined; }, () => G.endTurn(e.b));
  check('Crystal Shard [duel seated]: the Esika plan asks (protect) before using the Shard at end of turn, default = use it', qs.includes('protect') && inHandE(e.a), qs.join());
});
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); pad(g); g.activeTurn = false; }); p.games[0].activeTurn = true; return p.games; };
T('Pod: a creature of any seat can be targeted, and THAT seat decides on {1}; a seated person in a pod', () => {
  const [a, b, c, d] = pod(); const sh = putOn(a, 'Crystal Shard'); lands(a, 1, 'Island'); X.small(b); const w = X.big(c); lands(c, 2, 'Forest'); let opts = null; const qs = [];
  X.seated(a, dd => { if (dd.kind === 'target' && !opts) opts = (dd.options || []).map(o => o.card.name); return dd.kind === 'target' ? w : undefined; }, () => X.seated(c, dd => { qs.push(dd.kind); return dd.kind === 'tax' ? 'allow' : undefined; }, () => use(a, sh, /^\{U\}/)));
  check('Crystal Shard [pod]: B\'s Elves and C\'s Wurmcoil are both offered; C (the controller) is asked tax and declines: Wurmcoil to C\'s hand', opts && opts.includes('Llanowar Elves') && opts.includes('Wurmcoil Engine') && qs.includes('tax') && X.inHand(c, 'Wurmcoil Engine'), JSON.stringify(opts) + ' ' + qs.join());
  const [e, f, h, k] = pod(); putEsika(k); putOn(k, 'Island'); putOn(k, 'Crystal Shard'); lands(f, 3, 'Swamp'); e.activeTurn = false; f.activeTurn = true; X.cast(f, 'Murder');
  check('Crystal Shard [pod]: Murder from B on D\'s Esika: D\'s Shard answers', inHandE(k), X.names(k));
});
const remoteDev = setup => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); pad(g); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  setup(P.games[0], P.games[1]); return P; };
const remoteRun = (setup, run, seat) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.games, seat, gs => run(gs[0], gs[1]), q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.games, seat, gs => run(gs[0], gs[1]), () => sent.shift());
  return { same: D.dump(A.games) === D.dump(B.games), asked, A: A.games }; };
T('Remote: seat 0 activates on seat 1\'s creature (two targets): 0:target; seat 1 pays or not: 1:tax; both devices identical; and the other way round', () => {
  const r0 = remoteRun((g, o) => { putOn(g, 'Crystal Shard'); lands(g, 1, 'Island'); X.big(o); X.small(o); lands(o, 2, 'Forest'); }, g => { const sh = g.battlefield.find(q => q.card.name === 'Crystal Shard'); use(g, sh, /^\{U\}/); }, 0);
  check('Crystal Shard [remote]: 0:target asked, both devices identical', r0.asked.includes('0:target') && r0.same, r0.asked.join(' '));
  const r1 = remoteRun((g, o) => { putOn(g, 'Crystal Shard'); lands(g, 1, 'Island'); X.big(o); X.small(o); lands(o, 2, 'Forest'); }, g => { const sh = g.battlefield.find(q => q.card.name === 'Crystal Shard'); use(g, sh, /^\{U\}/); }, 1);
  check('Crystal Shard [remote]: 1:tax asked on seat 1\'s device (the controller), both devices identical', r1.asked.includes('1:tax') && r1.same, r1.asked.join(' '));
});
X.done();
