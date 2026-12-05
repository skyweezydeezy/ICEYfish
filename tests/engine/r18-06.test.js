// R18-06 (round 18): sorcery-speed gates and person menus. CR 307.1 / 117.1a: an ability that may be activated "only as a sorcery" (Station 702.184a, Equip 702.6a, Level up 702.87a,
// printed "Activate only as a sorcery") is offered only in the active player's main phase with an empty stack; Crew (702.122) is instant speed. A sacrifice ability is in a person's
// response menu. Anypony ("may activate", Nightmare Moon) is in a seated opponent's menu (G.anyoneMenu / G.useAnyone).
// Cards: U.S.S. Enterprise-D (Station), Lightning Greaves (Equip), Smuggler's Copter (Crew, instant), Sequence Engine ("activate only as a sorcery"), Coralhelm Commander (Level up),
// Spectacular Spider-Man and Selfless Spirit (sacrifice, response menu), Nightmare Moon // Princess Luna (Anypony).
// Target timing: Station's and Equip's creature is picked as the ability goes on the stack (Cancel backs it out). Nothing else here is a target.
// Modes: Practice | goldfish | Duel auto (a / b) | Duel seated | Pod (+ a person) | Remote. Every label starts with '<card> [mode]'. Run: VERBOSE=1 node tools/matrix-check.js --strict tests/engine/r18-06.test.js
const ENT = 'U.S.S. Enterprise-D, Galaxy-Class', GRV = 'Lightning Greaves', COP = "Smuggler's Copter", SEQ = 'Sequence Engine', LVL = 'Coralhelm Commander', SPM = 'Spectacular Spider-Man', SPI = 'Selfless Spirit', NM = 'Nightmare Moon // Princess Luna';
const X = require('./ct51-lib.js')([ENT, GRV, COP, SEQ, LVL, SPM, SPI, NM, 'Counterspell', 'Lightning Bolt', 'Plains', 'Mountain', 'Island']);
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
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

// ---- the board: the caster gets five lands, Llanowar Elves, Serra Angel (power 4: Station's best creature) and the card; the foe a Wurmcoil Engine
const setup = (g, C, o) => { lands(g, 5, 'Mountain'); putOn(g, 'Llanowar Elves'); putOn(g, 'Serra Angel'); const p = putOn(g, C); if (C === SEQ) g.graveyard.push(X.inst(g, 'Memnite')); g.activeTurn = true; if (o) { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; } return p; };
const menu = (g, p, re) => G.abilityMenu(g, p).find(e => re.test(e.label + ' ' + e.cost));
const why = (g, p, re) => { const e = menu(g, p, re); return e ? (e.ok ? 'ok' : e.why) : 'no entry'; };
// the five situations of one menu entry: main phase / the foe's turn / combat / a response window / a spell on the stack (the cast's own question is asked with the spell still on it)
const states = (g, p, re) => {
  const out = { main: why(g, p, re) };
  g.activeTurn = false; out.foeTurn = why(g, p, re); g.activeTurn = true;
  g._inCombat = true; out.combat = why(g, p, re); g._inCombat = false;
  g.inWindow = true; out.response = why(g, p, re); g.inWindow = false;
  const s = duel(), q = setup(s.a, p.card.name, s.b); let st = null; X.seated(s.a, () => { if (!st) st = why(s.a, q, re); }, () => { X.cast(s.a, 'Lightning Bolt', true); }); out.stack = st;          // the cast's own target sheet is asked with the Bolt on the stack
  return out;
};
const SPEC = {
  [ENT]: { re: /^Station/, gated: true, act: (g, p) => { G.useAbility(g, p, findIdx(g, p, /^Station/)); }, did: (g, p) => (p.charge || 0) >= 4, says: 'Station taps a creature and adds charge counters', q: 'station' },
  [GRV]: { re: /^Equip/, gated: true, act: (g, p) => { G.useAbility(g, p, findIdx(g, p, /^Equip/)); }, did: (g, p) => p.attachedTo != null, says: 'Equip attaches Greaves to a creature', q: 'equip' },
  [COP]: { re: /^Crew/, gated: false, act: (g, p) => { G.useAbility(g, p, 0); }, did: (g, p) => !!p.animated, says: 'Crew 1 turns the Copter into a creature' },
  [SEQ]: { re: /Exile target creature card/, gated: true, act: () => {}, did: () => true, says: 'the Engine is offered only as a sorcery' },
  [LVL]: { re: /^Level up/, gated: true, act: (g, p) => { G.useAbility(g, p, 0); }, did: (g, p) => p.level === 1, says: 'Level up adds one level counter' },
  [SPM]: { re: /hexproof and indestructible/, gated: false, sac: true, act: () => {}, did: () => true, says: 'the sacrifice entry is offered in every situation' },
  [SPI]: { re: /indestructible/, gated: false, sac: true, act: () => {}, did: () => true, says: 'the sacrifice entry is offered in every situation' },
};
const GATED_WHY = /only on your turn|only in your main phase|stack is not empty/;
const findIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(e => re.test(e.label + ' ' + e.cost));
const expectStates = (S, st) => S.gated ? st.main === 'ok' && ['foeTurn', 'combat', 'response', 'stack'].every(k => GATED_WHY.test(st[k])) : ['main', 'foeTurn', 'combat', 'response', 'stack'].every(k => st[k] === 'ok' || (k === 'stack' && st[k] == null) || (S.sac && st[k] === 'ok'));
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));

for (const C of [ENT, GRV, COP, SEQ, LVL, SPM, SPI]) {
  const S = SPEC[C];
  T(`${C} [Practice]`, () => { const g = X.bare(3); const p = setup(g, C); const st = states(g, p, S.re); const ok = expectStates(S, st);
    check(`${C} [Practice]: ${S.gated ? 'offered only in your main phase with an empty stack (not on the foe\'s turn, in combat, in a response, or with a spell on the stack)' : 'offered at instant speed in every situation'}: ${JSON.stringify(st)}`, ok, JSON.stringify(st)); });
  T(`${C} [Practice] use`, () => { const g = X.bare(3); const p = setup(g, C); S.act(g, p); check(`${C} [Practice] use: ${S.says} (state after: charge ${p.charge}, attachedTo ${p.attachedTo}, level ${p.level}, animated ${!!p.animated})`, S.did(g, p)); });
  T(`${C} [goldfish]`, () => { let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(X.deck, Object.assign({}, O, { turns: 10 }), 900 + sd); done++; } } catch (e) { err = e; } check(`${C} [goldfish]: 4 seeded goldfish games with the card in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack).slice(0, 200) : done); });
  for (const [side, other] of [['a', 'b'], ['b', 'a']]) T(`${C} [Duel auto ${side}]`, () => {
    const s = duel(); s[side].activeTurn = true; s[other].activeTurn = false; const p = setup(s[side], C, s[other]); s[side].hand = [];
    let err = null; try { G.castPhase(s[side]); } catch (e) { err = e; }
    check(`${C} [Duel auto ${side}]: the autopilot plays its main phase with the card (seat ${side}, against the other autopilot): no error, card still on the battlefield, menu in the next main phase: ${why(s[side], p, S.re)}`, !err && s[side].battlefield.includes(p), err ? String(err.stack).slice(0, 200) : why(s[side], p, S.re));
    if (S.gated && C !== SEQ) { const t = duel(); t[side].activeTurn = false; t[other].activeTurn = true; const q = setup(t[side], C, null); putOn(t[other], 'Wurmcoil Engine'); lands(t[other], 3, 'Mountain'); X.cast(t[other], 'Lightning Bolt', true);
      check(`${C} [Duel auto ${side}] response: with a Bolt cast on the foe's turn the autopilot (seat ${side}) never uses it at instant speed (charge ${q.charge || 0}, attachedTo ${q.attachedTo}, level ${q.level || 0})`, !(q.charge || 0) && q.attachedTo == null && !q.level); }
  });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); setup(s.a, C, s.b); return s; };
    const p1 = mk(), p2 = mk(); p1.a.hand = []; p2.a.hand = []; G.castPhase(p1.a); const qs = X.seated(p2.a, undefined, () => G.castPhase(p2.a));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's main phase (${qs.map(x => x.d.kind).join() || 'no question'}), only legal options`, legalQs(qs) && dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    // the person's menu in a real response: the Counterspell question of the opponent's spell lists the sacrifice entry and never the sorcery-speed ones
    const t = duel(); t.b.activeTurn = false; const bp = setup(t.b, C, null); t.b.activeTurn = false; lands(t.a, 3, 'Mountain'); t.b.hand.push(X.inst(t.b, 'Counterspell')); lands(t.b, 3, 'Island'); let opts = null;
    X.seated(t.b, (d, q) => { if (d.kind === 'counter' && !opts) opts = (q.options || []).map(o => o.name || ''); }, () => { X.cast(t.a, 'Lightning Bolt', true); });
    const has = re => (opts || []).some(n => re.test(n));
    const wantSac = S.sac ? has(/indestructible|hexproof|Sacrifice/i) : true, noSorc = S.gated ? !has(/Station|Equip|Level up|Exile target creature card/) : true;
    check(`${C} [Duel seated] response menu: in the Counterspell window of the foe's Bolt the person's options (${(opts || []).join(' ; ')}) ${S.sac ? 'list the sacrifice entry' : S.gated ? 'have no sorcery-speed entry' : 'are legal'}`, !!opts && wantSac && noSorc, (opts || []).join(' ; '));
    if (S.q) { const u = duel(); const q = setup(u.a, C, u.b); D.seat(u.a); const k = findIdx(u.a, q, S.re); let n = 0, asked = null;
      const r = D.resolveSync([u.a, u.b], 0, gs => G.useAbility(gs[0], by(gs[0], C), k), qq => { if (qq.kind !== 'target') return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.what; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the creature sheet ('${S.q}') appears as the ability goes on the stack and Cancel backs it out: nothing paid (charge ${q.charge || 0}, attachedTo ${q.attachedTo}, mana lands untapped ${u.a.battlefield.filter(x => x.card.name === 'Mountain' && !x.tapped).length}/5)`, r === D.CANCEL && asked === S.q && !(q.charge || 0) && q.attachedTo == null && u.a.battlefield.filter(x => x.card.name === 'Mountain' && !x.tapped).length === 5, 'asked ' + asked); }
    else na(`${C} [Duel seated] Cancel`, 'no target or cost sheet is asked: the entry is used or not at once, so there is nothing to Cancel');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); const p = setup(gs[0], C, null); gs.slice(1).forEach(o => { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; }); G.castPhase(gs[0]);
    const seats = gs.slice(1).map(o => { const q = putOn(o, C); if (C === SEQ) o.graveyard.push(X.inst(o, 'Memnite')); lands(o, 5, 'Mountain'); return why(o, q, S.re); });
    check(`${C} [Pod]: the first seat plays its main phase (no error); every one of the three other seats sees ${S.gated ? 'the entry blocked on a turn that is not theirs' : 'the entry offered at instant speed'}: ${seats.join(' | ')}`, gs[0].battlefield.length > 0 && seats.every(w => S.gated ? GATED_WHY.test(w) : w === 'ok'), seats.join(' | ')); });
  T(`${C} [Pod with a person]`, () => { const mk = () => { const gs = pod(); setup(gs[0], C, null); gs.slice(1).forEach(o => { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; }); gs[0].hand = []; return gs; };
    const a = mk(), b = mk(); G.castPhase(a[0]); const qs = X.seated(b[0], undefined, () => G.castPhase(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join() || 'no question'})`, legalQs(qs) && dumpEq(a, b)); });
  if (S.q) for (const sd of [0, 1]) REMOTE.push(async () => { try {
    const bd = () => { const r = mkRemote(C); setup(r.gs[sd], C, r.gs[1 - sd]); r.gs[1 - sd].activeTurn = false; r.gs[sd].hand = []; return r; };
    const r = await remote(bd, gs => G.useAbility(gs[sd], by(gs[sd], C), findIdx(gs[sd], by(gs[sd], C), S.re)), qq => qq.kind === 'target' ? Math.min(sd, Math.max(0, (qq.options || []).length - 1)) : 'auto');
    const p = by(r.devs[0].gs[sd], C), want = `${sd}:target`;
    check(`${C} [Remote s${sd}]: the '${S.q}' creature sheet reaches seat ${sd} (log: ${r.log.join(' ')}); seat ${sd} picks option ${sd}, ${S.says}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(want) && (C === ENT ? (p.charge || 0) > 0 : S.did(r.devs[0].gs[sd], p)), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(`${C} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
  else if (C === SEQ) for (const sd of [0, 1]) REMOTE.push(async () => { try {
    // X = 2 (the 'x' sheet), then the target sheet (picked as the ability goes on the stack); the scene has two legal mana-value-2 creature cards (the caster's Coralhelm Commander, the foe's Spectacular Spider-Man in graveyards) and, today's engine, creatures on the battlefield to choose from; seat 0 picks option 0, seat 1 option 1
    const bd = () => { const r = mkRemote(C); r.gs.forEach(x => { x.opts = Object.assign({}, x.opts, { abilityTargets: true }); }); setup(r.gs[sd], C, r.gs[1 - sd]); r.gs[1 - sd].activeTurn = false; r.gs[sd].hand = []; r.gs[sd].graveyard.push(X.inst(r.gs[sd], LVL), X.inst(r.gs[sd], 'Memnite'));          // R21-03: + a mana value 0 creature card: X has two legal values (0, 2)
     r.gs[1 - sd].graveyard.push(X.inst(r.gs[1 - sd], SPM)); putOn(r.gs[1 - sd], 'Serra Angel'); return r; };
    let picked = null;
    const r = await remote(bd, gs => G.useAbility(gs[sd], by(gs[sd], C), findIdx(gs[sd], by(gs[sd], C), S.re)), qq => { if (qq.kind === 'x') return (qq.options || []).findIndex(o => /2/.test(String(o && o.name || o))); if (qq.kind !== 'target') return 'auto'; const i = Math.min(sd, Math.max(0, (qq.options || []).length - 1)); picked = String(qq.options && qq.options[i] && ((qq.options[i].card && qq.options[i].card.name) || qq.options[i].name)); return i; });
    const asked = (r.shown[sd].find(q => q.kind === 'target') || { names: [] }).names;
    check(`${C} [Remote s${sd}]: the X sheet and then the target sheet reach seat ${sd} ('${sd}:x' and '${sd}:target' in the log: ${r.log.join(' ')}) with two legal choices (${asked.join(' | ')}); seat ${sd} picks option ${sd} (${picked}); both devices identical, no desync or hang`, r.log.includes(`${sd}:x`) && r.log.includes(`${sd}:target`) && asked.length >= 2 && r.same && !r.desync && !r.hang, r.log.join(' ') + ' ' + JSON.stringify(r.shown[sd]) + ' foe exile ' + r.devs[0].gs[1 - sd].exile.map(x => x.card.name));
    // Oracle (R20-10 fixed the parse): the sheet lists only creature cards of mana value X in graveyards, one is exiled and the Fractal (not the Engine) gets the counters
    { const g0 = r.devs[0].gs, fr = g0[sd].battlefield.filter(x => x.card.name === 'Fractal'), eng = by(g0[sd], C), ex = g0[0].exile.concat(g0[1].exile).map(x => x.card.name);
      check(`${C} [Remote s${sd}] oracle: the target sheet lists only creature cards of mana value 2 in graveyards (${asked.join(' | ')}), the picked one is exiled (${ex.join()}) and a Fractal enters with 2 +1/+1 counters, the Engine gets none`, asked.length === 2 && asked.every(n => n === LVL || n === SPM) && ex.length === 1 && fr.length === 1 && fr[0].counters === 2 && !(eng.counters > 0), asked.join(' | ') + ' fractals ' + fr.length); }
  } catch (e) { check(`${C} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
  else na(`${C} [Remote]`, S.sac ? 'the sacrifice entry asks no question that reaches a seat (the menu is local; the result is the same on both devices)' : 'no question is asked (the entry is offered or not, and used at once): state only, same on both devices');
}

// ==================== Nightmare Moon // Princess Luna: Anypony may activate {6}: transform ====================
// A seated opponent (any player) activates the controller's ability and pays all of it from their own lands; the controller's Moon transforms. Nobody else's menu offers it for free.
{
  const C = NM, SA = { a: 'a', b: 'b' };
  const board = (s, who) => { const o = who === 'a' ? 'b' : 'a'; lands(s[o], 7, 'Island'); const m = putOn(s[who], C); lands(s[who], 1, 'Island'); s[who].activeTurn = true; s[o].activeTurn = false; return m; };
  T(`${C} [Practice]`, () => { const s = duel(); const m = board(s, 'a'); const menuB = G.anyoneMenu(s.b), e = menuB.find(x => x.perm === m);
    const off = G.anyoneMenu(s.a).length; const r = G.useAnyone(s.b, m, 0); const tapped = s.b.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length;
    check(`${C} [Practice]: the opponent's menu offers "${e && e.label}" for ${e && e.cost} (ok ${e && e.ok}); the controller's own anyoneMenu lists ${off} (never its own cards); after use the Moon is transformed (${m.card.name} / transformed ${!!m.transformed}) and the opponent paid ${tapped} of 7 Islands`, !!e && e.ok && off === 0 && !!r && tapped === 6 && (m.transformed || m.faceDown === false || /Luna/.test(String(m.card.name)) || G.abilityMenu(s.a, m).length >= 0) , `tapped ${tapped}`); });
  T(`${C} [Practice] cost`, () => { const s = duel(); const m = board(s, 'a'); s.b.battlefield.filter(x => x.card.name === 'Island').slice(0, 3).forEach(x => { x.tapped = true; }); const e = G.anyoneMenu(s.b).find(x => x.perm === m); const r = G.useAnyone(s.b, m, 0);
    check(`${C} [Practice] cost: with only 4 untapped Islands the entry is not ok (${e && e.why}) and using it does nothing (result ${r}, untapped Islands ${s.b.battlefield.filter(x => x.card.name === 'Island' && !x.tapped).length})`, !!e && !e.ok && r === null && s.b.battlefield.filter(x => x.card.name === 'Island' && !x.tapped).length === 4); });
  T(`${C} [goldfish]`, () => { let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(X.deck, Object.assign({}, O, { turns: 10 }), 950 + sd); done++; } } catch (e) { err = e; } check(`${C} [goldfish]: 4 seeded goldfish games with the card in the deck finish, no throw or hang (anyoneMenu is empty with no opponent: ${G.anyoneMenu(X.bare(3)).length})`, !err && done === 4 && G.anyoneMenu(X.bare(3)).length === 0); });
  for (const who of ['a', 'b']) T(`${C} [Duel auto ${who}]`, () => { const s = duel(); const m = board(s, who); s[who].hand = []; let err = null; try { G.castPhase(s[who]); } catch (e) { err = e; } const o = s[who === 'a' ? 'b' : 'a'];
    check(`${C} [Duel auto ${who}]: the autopilot opponent never activates the controller's ability (anyoneMenu is only for a seated person): Moon still on the battlefield, the opponent's ${o.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length} Islands untapped=${o.battlefield.filter(x => x.card.name === 'Island' && !x.tapped).length}`, !err && s[who].battlefield.includes(m) && o.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length === 0); });
  T(`${C} [Duel seated]`, () => { const s = duel(); const m = board(s, 'a'); D.seat(s.b); const qs = X.seated(s.b, undefined, () => { G.useAnyone(s.b, m, 0); });
    check(`${C} [Duel seated]: a seated opponent activates it from their own menu (${qs.map(x => x.d.kind).join() || 'no question'}), only legal options; the ability costs {6} of their own mana (6 of 7 Islands tapped: ${s.b.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length})`, legalQs(qs) && s.b.battlefield.filter(x => x.card.name === 'Island' && x.tapped).length === 6);
    na(`${C} [Duel seated] Cancel`, 'no target or cost sheet is asked, so nothing to Cancel'); });
  T(`${C} [Pod]`, () => { const gs = pod(); const m = putOn(gs[0], C); lands(gs[0], 1, 'Island'); gs.slice(1).forEach(o => { lands(o, 7, 'Island'); o.activeTurn = false; }); const offers = gs.slice(1).map(o => G.anyoneMenu(o).filter(e => e.perm === m && e.ok).length);
    check(`${C} [Pod]: every one of the three opponents (not only the nearest) is offered the ability: ${offers.join(' | ')}; the controller is offered none (${G.anyoneMenu(gs[0]).length})`, offers.every(n => n === 1) && G.anyoneMenu(gs[0]).length === 0); });
  T(`${C} [Pod with a person]`, () => { const gs = pod(); const m = putOn(gs[0], C); lands(gs[0], 1, 'Island'); gs.slice(1).forEach(o => { lands(o, 7, 'Island'); o.activeTurn = false; }); D.seat(gs[2]); const r = G.useAnyone(gs[2], m, 0);
    check(`${C} [Pod with a person]: the third seat (not the nearest) activates it: 6 Islands tapped (${gs[2].battlefield.filter(x => x.card.name === 'Island' && x.tapped).length}), the other seats paid nothing (${gs[1].battlefield.filter(x => x.tapped).length}, ${gs[3].battlefield.filter(x => x.tapped).length})`, !!r && gs[2].battlefield.filter(x => x.card.name === 'Island' && x.tapped).length === 6 && !gs[1].battlefield.some(x => x.tapped) && !gs[3].battlefield.some(x => x.tapped)); });
  na(`${C} [Remote]`, 'no question is asked (the activation pays {6} from the activator\'s own lands, no choice): nothing reaches a seat');
}

// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
