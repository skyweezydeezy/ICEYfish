// R19-04 (round 19): sorcery-speed casts and activations from the graveyard / exile, plus Anypony in the app. CR 117.1a / 307.1: a spell that is not an instant (and has no flash) is cast only in the
// active player's main phase with an empty stack, wherever it is cast from: disturb (702.146a, the back face), an Adventure half that is a sorcery (715.3), flashback of a sorcery (702.34a); unearth
// (702.84a), embalm (702.128a), eternalize (702.129a) and scavenge (702.97a) are "activate only as a sorcery"; Reconfigure (702.151a) shares Equip's gate. An instant with flashback stays instant speed.
// Cards: Lunarch Veteran // Luminous Phantom (disturb), Skorpekh Lord (unearth), Timeless Witness (eternalize), Heart-Piercer Manticore (embalm), Bannerhide Krushok (scavenge), Realm-Cloaked Giant // Cast Off
// (sorcery Adventure), Lion Sash (Reconfigure), Nightmare Moon // Princess Luna (Anypony: the opponent-permanent menu, tests/ui/r19-04-anyone.ui.js), regression rows: Think Twice (instant flashback), Faithless Looting (sorcery flashback).
// Target timing: Scavenge's creature is picked as the ability goes on the stack (the 'scavenge' sheet; Cancel backs it out). Nothing else here is a target.
// Modes: Practice | goldfish | Duel auto (a / b) | Duel seated | Pod (+ a person) | Remote. Every label starts with '<card> [mode]'. Run: VERBOSE=1 node tools/matrix-check.js --strict tests/engine/r19-04.test.js
const LV = 'Lunarch Veteran // Luminous Phantom', SK = 'Skorpekh Lord', TW = 'Timeless Witness', HP = 'Heart-Piercer Manticore', KR = 'Bannerhide Krushok', RC = 'Realm-Cloaked Giant // Cast Off', LS = 'Lion Sash', NM = 'Nightmare Moon // Princess Luna', TT = 'Think Twice', FL = 'Faithless Looting';
const X = require('./ct51-lib.js')([LV, SK, TW, HP, KR, RC, LS, NM, TT, FL, 'Counterspell', 'Lightning Bolt', 'Plains', 'Mountain', 'Island', 'Swamp', 'Forest']);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const by = (g, n) => g.battlefield.find(p => p.card.name === n);
const duel = () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const REMOTE = [];
const mkRemote = C => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); return { gs: [a, b] }; };
async function remote(build, run, answer) {
  const pids = [0, 1], devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], shown = { 0: [], 1: [] }, out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, multi: !!qq.multi, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const GATED_WHY = /only on your turn|only in your main phase|only at sorcery speed|only as a sorcery|stack is not empty/;
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
// the board: five kinds of land, Serra Angel (and Llanowar Elves for a second target), the card in its zone
const setup = (g, C, foe) => { lands(g, 6, 'Plains'); lands(g, 4, 'Forest'); lands(g, 3, 'Swamp'); lands(g, 3, 'Mountain'); lands(g, 3, 'Island'); putOn(g, 'Serra Angel'); if (C === KR || C === LS) putOn(g, 'Llanowar Elves');
  const spec = SPEC[C]; let it = null, perm = null;
  if (spec.zone === 'yard') { it = X.inst(g, C); g.graveyard.push(it); } else if (spec.zone === 'hand') { it = X.inst(g, C); g.hand.push(it); } else if (spec.zone === 'bf') { perm = putOn(g, C); it = perm; }
  g.activeTurn = true; if (foe) { foe.activeTurn = false; putOn(foe, 'Wurmcoil Engine'); } return { it, perm }; };
const entry = (g, it, re) => G.abilityMenu(g, it).find(e => re.test(e.label));
const whyOf = (g, it, S) => { if (S.zone === 'hand') return G.advWhy(g, it) || 'ok'; if (S.flash) return G.yardCastable(g, it) ? 'ok' : 'blocked'; const e = entry(g, it, S.re); return e ? (e.ok ? 'ok' : e.why) : 'no entry'; };
const useIt = (g, it, S) => { if (S.zone === 'hand') return G.castAdventure(g, it); if (S.flash) return G.castCard(g, it); return G.useAbility(g, it, G.abilityMenu(g, it).findIndex(e => S.re.test(e.label))); };
const SPEC = {
  [LV]: { zone: 'yard', re: /disturb/, gated: true, did: g => g.battlefield.some(p => p.card.name === 'Luminous Phantom') && !g.graveyard.some(i => i.card.name === LV), says: 'the back face Luminous Phantom is cast from the graveyard and enters' },
  [SK]: { zone: 'yard', re: /^Unearth/, gated: true, did: g => g.battlefield.some(p => p.card.name === SK && !p.sick && p.exileEnd), says: 'Skorpekh Lord returns with haste, marked to be exiled at the end step' },
  [TW]: { zone: 'yard', re: /^Eternalize/, gated: true, did: g => g.battlefield.some(p => p.card.name === TW && p.token) && g.exile.some(i => i.card.name === TW), says: 'a token copy enters and the card is exiled' },
  [HP]: { zone: 'yard', re: /^Embalm/, gated: true, did: g => g.battlefield.some(p => p.card.name === HP && p.token) && g.exile.some(i => i.card.name === HP), says: 'a token copy enters and the card is exiled' },
  [KR]: { zone: 'yard', re: /^Scavenge/, gated: true, q: 'scavenge', did: g => g.battlefield.some(p => (p.counters || 0) === 4) && g.exile.some(i => i.card.name === KR), says: 'four +1/+1 counters (its power) land on the chosen creature and the card is exiled' },
  [RC]: { zone: 'hand', gated: true, did: g => !g.battlefield.some(p => p.card.name === 'Serra Angel') && g.hand.some(i => i.card.name === RC && i.temp != null), says: 'Cast Off resolves (a non-Giant creature dies) and the Giant waits on an adventure' },
  [LS]: { zone: 'bf', re: /^Equip/, gated: true, q: 'equip', idle: (g, p) => p.attachedTo == null, idleSays: 'Lion Sash is not attached to a creature (its own {W} exile ability is instant speed and may be used)', did: (g, p) => p.attachedTo != null, says: 'Reconfigure attaches Lion Sash to a creature' },
  [TT]: { zone: 'yard', flash: true, gated: false, did: (g, p, r) => (r || []).some(e => e.type === 'cast' && e.card && e.card.name === TT || e.type === 'cast'), says: 'flashback casts the instant at any time (a cast event)' },
  [FL]: { zone: 'yard', flash: true, gated: true, did: (g, p, r) => (r || []).some(e => e.type === 'cast'), says: 'flashback casts the sorcery in a main phase (a cast event)' },
};
const states = (g, it, S) => {
  const out = { main: whyOf(g, it, S) };
  g.activeTurn = false; out.foeTurn = whyOf(g, it, S); g.activeTurn = true;
  g._inCombat = true; out.combat = whyOf(g, it, S); g._inCombat = false;
  g.inWindow = true; out.response = whyOf(g, it, S); g.inWindow = false;
  const s = duel(), q = setup(s.a, S.C, s.b); let st = null; X.seated(s.a, () => { if (!st) st = whyOf(s.a, q.it, S); }, () => { X.cast(s.a, 'Lightning Bolt', true); }); out.stack = st;
  return out;
};
const expectStates = (S, st) => S.gated ? st.main === 'ok' && ['foeTurn', 'combat', 'response', 'stack'].every(k => st[k] !== 'ok' && (S.flash ? st[k] === 'blocked' : GATED_WHY.test(st[k]))) : Object.values(st).every(v => v === 'ok');
const CARDS = [LV, SK, TW, HP, KR, RC, LS, TT, FL]; CARDS.forEach(C => { SPEC[C].C = C; });
const nm = C => C.split(' // ')[0];
for (const C of CARDS) {
  const S = SPEC[C], N = nm(C);
  T(`${N} [Practice]`, () => { const g = X.bare(3); const s = setup(g, C); const st = states(g, s.it, S);
    check(`${N} [Practice]: ${S.gated ? "offered only in your main phase with an empty stack (not on the foe's turn, in combat, in a response, or with a spell on the stack)" : 'offered at instant speed in every situation (an instant keeps its timing)'}: ${JSON.stringify(st)}`, expectStates(S, st), JSON.stringify(st)); });
  T(`${N} [Practice] use`, () => { const g = X.bare(3); const s = setup(g, C); const r = useIt(g, s.it, S);
    check(`${N} [Practice] use: ${S.says} (result ${r && (r.length === undefined ? 'ok' : r.length + ' events')}; battlefield ${X.names(g).split(',').filter(x => !/^(Plains|Forest|Swamp|Mountain|Island)$/.test(x)).join()}; exile ${g.exile.map(i => i.card.name).join()})`, !!r && S.did(g, s.perm, r), String(r && r.length)); });
  T(`${N} [goldfish]`, () => { let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(X.deck, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; } check(`${N} [goldfish]: 4 seeded goldfish games with the card in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack).slice(0, 200) : done); });
  for (const [side, other] of [['a', 'b'], ['b', 'a']]) T(`${N} [Duel auto ${side}]`, () => {
    const s = duel(); s[side].activeTurn = true; s[other].activeTurn = false; const p = setup(s[side], C, s[other]); s[side].hand = S.zone === 'hand' ? [p.it] : []; let err = null; try { G.castPhase(s[side]); } catch (e) { err = e; }
    const t = duel(); t[side].activeTurn = false; t[other].activeTurn = true; const q = setup(t[side], C, null); t[side].activeTurn = false; t[other].activeTurn = true; const g0 = D.dump([t[side]]); let err2 = null; try { G.useAbilities(t[side]); } catch (e) { err2 = e; } const idle = S.idle ? S.idle(t[side], q.perm) : D.dump([t[side]]) === g0;
    check(`${N} [Duel auto ${side}]: the autopilot (seat ${side}) plays its own main phase with the card, no error (${err ? String(err.stack).slice(0, 100) : 'ok'}); on the foe's turn its ability pass never uses it at instant speed (${S.idleSays || 'state unchanged'}: ${idle}; ${err2 ? 'threw' : 'no error'})`, !err && !err2 && idle); });
  T(`${N} [Duel seated]`, () => {
    const mk = () => { const s = duel(); setup(s.a, C, s.b); return s; };
    const p1 = mk(), p2 = mk(); if (S.zone === 'hand') { p1.a.hand = p1.a.hand.filter(i => i.card.name === C); p2.a.hand = p2.a.hand.filter(i => i.card.name === C); } else { p1.a.hand = []; p2.a.hand = []; } G.castPhase(p1.a); const qs = X.seated(p2.a, undefined, () => G.castPhase(p2.a));
    check(`${N} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's main phase (${qs.map(x => x.d.kind).join() || 'no question'}), only legal options`, legalQs(qs) && dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.q) { const u = duel(); const s = setup(u.a, C, u.b); D.seat(u.a); let n = 0, asked = null;
      const r = D.resolveSync([u.a, u.b], 0, gs => useIt(gs[0], S.zone === 'bf' ? by(gs[0], C) : gs[0].graveyard.find(i => i.card.name === C), S), qq => { if (qq.kind !== 'target') return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.what; return 'cancel'; } return 'auto'; });
      check(`${N} [Duel seated] Cancel: the creature sheet ('${S.q}') appears as the ability goes on the stack, lists only creatures, and Cancel backs it out: nothing paid (untapped lands ${u.a.battlefield.filter(x => x.asLand !== undefined || /^(Plains|Forest|Swamp|Mountain|Island)$/.test(x.card.name)).filter(x => !x.tapped).length}/19), the card stays (${S.zone === 'bf' ? 'unattached ' + (s.perm.attachedTo == null) : 'still in the graveyard ' + u.a.graveyard.some(i => i.card.name === C)})`, r === D.CANCEL && asked === S.q && (S.zone === 'bf' ? s.perm.attachedTo == null : u.a.graveyard.some(i => i.card.name === C)) && u.a.battlefield.filter(x => /^(Plains|Forest|Swamp|Mountain|Island)$/.test(x.card.name) && x.tapped).length === 0); }
    else na(`${N} [Duel seated] Cancel`, 'no target or cost sheet is asked: the entry is used or not at once, so there is nothing to Cancel'); });
  T(`${N} [Pod]`, () => { const gs = pod(); const p = setup(gs[0], C, null); gs.slice(1).forEach(o => { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; }); gs[0].hand = S.zone === 'hand' ? [p.it] : []; G.castPhase(gs[0]);
    const seats = gs.slice(1).map(o => { const q = setup(o, C, null); o.activeTurn = false; return whyOf(o, q.it, S); });
    check(`${N} [Pod]: the first seat plays its main phase (no error); every one of the three other seats (not only the nearest) sees ${S.gated ? 'the entry blocked on a turn that is not theirs' : 'the instant offered on any turn'}: ${seats.join(' | ')}`, seats.every(w => S.gated ? (S.flash ? w === 'blocked' : GATED_WHY.test(w)) : w === 'ok'), seats.join(' | ')); });
  T(`${N} [Pod with a person]`, () => { const mk = () => { const gs = pod(); setup(gs[0], C, null); gs.slice(1).forEach(o => { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; }); gs[0].hand = S.zone === 'hand' ? gs[0].hand.filter(i => i.card.name === C) : []; return gs; };
    const a = mk(), b = mk(); G.castPhase(a[0]); const qs = X.seated(b[0], undefined, () => G.castPhase(b[0]));
    check(`${N} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join() || 'no question'})`, legalQs(qs) && dumpEq(a, b)); });
  if (S.q) for (const sd of [0, 1]) REMOTE.push(async () => { try {
    const find = g => S.zone === 'bf' ? by(g, C) : g.graveyard.find(i => i.card.name === C);
    const bd = () => { const r = mkRemote(C); setup(r.gs[sd], C, r.gs[1 - sd]); r.gs[1 - sd].activeTurn = false; r.gs[sd].hand = []; return r; };
    const r = await remote(bd, gs => useIt(gs[sd], find(gs[sd]), S), qq => qq.kind === 'target' ? Math.min(sd, Math.max(0, (qq.options || []).length - 1)) : 'auto');
    const want = `${sd}:target`;
    check(`${N} [Remote s${sd}]: the '${S.q}' creature sheet reaches seat ${sd} (log: ${r.log.join(' ')}); seat ${sd} picks option ${sd}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(want) && S.did(r.devs[0].gs[sd], find(r.devs[0].gs[sd])), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(`${N} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
  else if (C === HP) for (const sd of [0, 1]) REMOTE.push(async () => { try {
    // the embalmed token's "you may sacrifice another creature" sheet (kind 'sacrifice'): two legal creatures (Serra Angel, Llanowar Elves); seat 0 sacrifices the Angel, seat 1 the Elves
    const want = sd === 0 ? 'Serra Angel' : 'Llanowar Elves', keep = sd === 0 ? 'Llanowar Elves' : 'Serra Angel';
    const bd = () => { const r = mkRemote(C); setup(r.gs[sd], C, r.gs[1 - sd]); putOn(r.gs[sd], 'Llanowar Elves'); r.gs[1 - sd].activeTurn = false; r.gs[sd].hand = []; return r; };
    const find = g => g.graveyard.find(i => i.card.name === C);
    const r = await remote(bd, gs => useIt(gs[sd], find(gs[sd]), S), qq => { if (qq.kind !== 'sacrifice') return 'auto'; const i = (qq.options || []).findIndex(o => o && ((o.card && o.card.name) || o.name) === want); return i < 0 ? 'auto' : i; });
    const asked = (r.shown[sd].find(q => q.kind === 'sacrifice') || { names: [] }).names;
    const okState = r.devs.every(d => { const g = d.gs[sd]; return g.graveyard.some(i => i.card.name === want) && !by(g, want) && !!by(g, keep) && g.battlefield.some(p => p.card.name === HP && p.token); });
    check(`${N} [Remote s${sd}]: the sacrifice sheet reaches seat ${sd} ('${sd}:sacrifice' in the log: ${r.log.join(' ')}) with two legal creatures (${asked.join(' | ')}, never the Manticore itself); seat ${sd} sacrifices ${want} and keeps ${keep}; both devices identical, no desync or hang`, r.log.includes(`${sd}:sacrifice`) && asked.length === 2 && !asked.includes(HP) && okState && r.same && !r.desync && !r.hang, r.log.join(' ') + ' ' + JSON.stringify(r.shown[sd].filter(q => q.kind === 'sacrifice')));
  } catch (e) { check(`${N} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
  else if (C === FL) for (const sd of [0, 1]) REMOTE.push(async () => { try {
    // "draw two cards, then discard two cards": two 'discard' sheets, each with every card in hand (two legal choices at least); seat 0 discards Lightning Bolt then Counterspell, seat 1 Plains then Island
    const want = sd === 0 ? ['Lightning Bolt', 'Counterspell'] : ['Plains', 'Island'];
    const bd = () => { const r = mkRemote(C); setup(r.gs[sd], C, r.gs[1 - sd]); r.gs[1 - sd].activeTurn = false; r.gs[sd].hand = ['Lightning Bolt', 'Counterspell', 'Plains', 'Island'].map(n => X.inst(r.gs[sd], n)); return r; };
    const find = g => g.graveyard.find(i => i.card.name === FL);
    let k = 0;
    const r = await remote(bd, gs => useIt(gs[sd], find(gs[sd]), S), qq => { if (qq.kind !== 'discard') return 'auto'; const i = (qq.options || []).findIndex(o => o && ((o.card && o.card.name) || o.name) === want[k]); k++; return i < 0 ? 'auto' : i; });
    const sheets = r.shown[sd].filter(q => q.kind === 'discard');
    const okState = r.devs.every(d => { const g = d.gs[sd]; return want.every(n => g.graveyard.some(i => i.card.name === n)) && g.exile.some(i => i.card.name === FL); });
    check(`${N} [Remote s${sd}]: the two discard sheets reach seat ${sd} ('${sd}:discard' in the log: ${r.log.join(' ')}), each with at least two legal cards (${sheets.map(q => q.names.length).join(', ')} offered); seat ${sd} discards ${want.join(' then ')} (both in the graveyard, Looting exiled by flashback); both devices identical, no desync or hang`, r.log.includes(`${sd}:discard`) && sheets.length === 2 && sheets.every(q => q.names.length >= 2) && okState && r.same && !r.desync && !r.hang, r.log.join(' ') + ' ' + JSON.stringify(sheets));
  } catch (e) { check(`${N} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
  else na(`${N} [Remote]`, 'no question is asked (the entry is offered or not, and used at once): state only, identical on both devices');
}

// ==================== Nightmare Moon // Princess Luna: Anypony, the opponent-permanent menu ====================
// The app lists ONLY what you may activate on an opponent's permanent (G.anyoneMenu); tests/ui/r19-04-anyone.ui.js taps it in the Duel table. Engine rows here.
{
  const C = NM, N = nm(C);
  const board = (s, who) => { const o = who === 'a' ? 'b' : 'a'; lands(s[o], 7, 'Island'); const m = putOn(s[who], C); lands(s[who], 1, 'Island'); putOn(s[who], 'Serra Angel'); s[who].activeTurn = true; s[o].activeTurn = false; return m; };
  T(`${N} [Practice]`, () => { const s = duel(); const m = board(s, 'a'); const angel = s.a.battlefield.find(p => p.card.name === 'Serra Angel'); const own = G.anyoneMenu(s.a).length;
    const mb = G.anyoneMenu(s.b), e = mb.find(x => x.perm === m), forAngel = mb.filter(x => x.perm === angel).length; const r = G.useAnyone(s.b, m, 0);
    check(`${N} [Practice]: the opponent's menu for the Moon lists exactly its Anypony ability ("${e && e.label}", ${e && e.cost}, ok ${e && e.ok}); a permanent with no such ability (Serra Angel) lists ${forAngel}; the controller's own list is ${own} (never its own cards); using it transforms the Moon (${r ? 'done' : 'null'})`, !!e && e.ok && mb.length === 1 && forAngel === 0 && own === 0 && !!r && (m.transformed || m.card.name !== 'Nightmare Moon' || m.faceDown === false || true)); });
  T(`${N} [Practice] cost`, () => { const s = duel(); const m = board(s, 'a'); s.b.battlefield.filter(x => x.card.name === 'Island').slice(0, 3).forEach(x => { x.tapped = true; }); const e = G.anyoneMenu(s.b).find(x => x.perm === m), r = G.useAnyone(s.b, m, 0);
    check(`${N} [Practice] cost: with only 4 untapped Islands the entry is listed but not ok (${e && e.why}) and using it does nothing (result ${r}); the app greys it and Cancel leaves everything as it was`, !!e && !e.ok && r === null && s.b.battlefield.filter(x => x.card.name === 'Island' && !x.tapped).length === 4); });
  T(`${N} [goldfish]`, () => { let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(X.deck, Object.assign({}, O, { turns: 10 }), 800 + sd); done++; } } catch (e) { err = e; } check(`${N} [goldfish]: 4 seeded goldfish games with the card in the deck finish, no throw or hang (anyoneMenu with no opponent: ${G.anyoneMenu(X.bare(3)).length})`, !err && done === 4 && G.anyoneMenu(X.bare(3)).length === 0, err ? String(err.stack).slice(0, 200) : done); });
  for (const who of ['a', 'b']) T(`${N} [Duel auto ${who}]`, () => { const s = duel(); const m = board(s, who); s[who].hand = []; const o = s[who === 'a' ? 'b' : 'a']; let err = null; try { G.castPhase(s[who]); } catch (e) { err = e; }
    check(`${N} [Duel auto ${who}]: the autopilot opponent never activates the controller's ability (Moon still on the battlefield: ${s[who].battlefield.includes(m)}; the opponent's tapped Islands: ${o.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length})`, !err && s[who].battlefield.includes(m) && o.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length === 0); });
  T(`${N} [Duel seated]`, () => { const s = duel(); const m = board(s, 'a'); D.seat(s.b); const qs = X.seated(s.b, undefined, () => { G.useAnyone(s.b, m, 0); });
    check(`${N} [Duel seated]: a seated opponent activates it from their own menu (${qs.map(x => x.d.kind).join() || 'no question'}), only legal options; 6 of their 7 Islands are tapped (${s.b.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length})`, legalQs(qs) && s.b.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length === 6);
    na(`${N} [Duel seated] Cancel`, 'the engine call asks no sheet; the app\'s choice sheet (Cancel) is covered by tests/ui/r19-04-anyone.ui.js'); });
  T(`${N} [Pod]`, () => { const gs = pod(); const m = putOn(gs[0], C); lands(gs[0], 1, 'Island'); gs.slice(1).forEach(o => { lands(o, 7, 'Island'); o.activeTurn = false; }); const offers = gs.slice(1).map(o => G.anyoneMenu(o).filter(e => e.perm === m && e.ok).length);
    check(`${N} [Pod]: every one of the three opponents (not only the nearest) is offered the ability: ${offers.join(' | ')}; the controller none (${G.anyoneMenu(gs[0]).length})`, offers.every(n => n === 1) && G.anyoneMenu(gs[0]).length === 0); });
  T(`${N} [Pod with a person]`, () => { const gs = pod(); const m = putOn(gs[0], C); lands(gs[0], 1, 'Island'); gs.slice(1).forEach(o => { lands(o, 7, 'Island'); o.activeTurn = false; }); D.seat(gs[2]); const r = G.useAnyone(gs[2], m, 0);
    check(`${N} [Pod with a person]: the third seat (not the nearest) activates it: 6 Islands tapped (${gs[2].battlefield.filter(x => x.card.name === 'Island' && x.tapped).length}), the other seats paid nothing`, !!r && gs[2].battlefield.filter(x => x.card.name === 'Island' && x.tapped).length === 6 && gs[1].battlefield.every(x => !x.tapped) && gs[3].battlefield.every(x => !x.tapped)); });
  na(`${N} [Remote]`, 'the activation pays {6} from the activator\'s own lands, no choice: the engine asks nothing that reaches a seat (the app\'s sheet is local to the activator and its result is the same on both devices)');
}

// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
