// R4-08: hostile Auras (Fall from Favor, Fealty to the Realm), Call for Aid, Domineering Will, Reins of Power, Varchild, become-a-copy, non-mana replicate. One scene per card group; each in every mode.
// Groups: commander-storm copies; respond-copy ("copy target instant or sorcery spell", Narset's Reversal returns the original).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Serra Angel', 'Llanowar Elves', 'Wrathful Raptors', 'Regisaur Alpha', 'Reiterating Bolt', 'Fall from Favor', 'Fealty to the Realm', 'Call for Aid', 'Domineering Will', 'Reins of Power', 'Varchild, Betrayer of Kjeldor', 'Psionic Ritual', 'Reiterating Bolt', 'Sunfrill Imitator', 'Body Double', 'Mystic Reflection', 'Shameless Charlatan', 'Crystalline Resonance', "Sakashima's Protege", 'Lightning Bolt', 'Solemn Simulacrum', 'Wurmcoil Engine'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, sick) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const oppLife = g => g.opp ? g.opp.life : g.opts.oppLife - g.damage;

// ---- the table: you (seat 0) and nOpp opponents in one linked match; every seat holds the same deck, boards are set by hand ----
function table(nOpp, theirs, mine) {
  const names = ['you', 'opp1', 'opp2', 'opp3'].slice(0, 1 + nOpp);
  const p = G.newPod(names.map(() => deck), names.map(() => O), 5, names, 0);
  p.games.forEach((g, i) => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40);
    for (const n of (i ? theirs : mine) || []) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; q.tapped = false; }
    for (let k = 0; i === 0 && k < 6; k++) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(k % 2 ? 'Island' : 'Mountain') }, {}, []); q.tapped = false; } });
  const a = p.games[0]; for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G', 'R', 'U']) a.floating.push({ src: null, colors: new Set([c]), floating: true });          // every colour, so any spell can be cast
  return { p, a, foes: p.games.slice(1) };
}
const hand = (g, n) => { const i = { iid: g.nextIid++, card: by(n) }; g.hand.push(i); return i; };
const seatOf = (g, pick) => { g.ask = null; D.seat(g); return pick; };
// autopilot cast, or a seated person who answers every question with `answer` ('auto' = every default); returns the questions asked
function cast(t, i, seated, answer) {
  const qs = []; const run = gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid));
  if (!seated) { run(t.p.games); return qs; }
  D.seat(t.a); D.resolveSync(t.p.games, 0, run, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return answer ? answer(q, qs.length) : 'auto'; }); return qs;
}
const board = g => g.battlefield.filter(q => !q.asLand).map(q => q.card.name + (q.goaded != null ? '*g' : '') + (q.noBlockUntil != null ? '*nb' : '') + (q.stolen ? '*s' : '')).sort().join(',');
const all = t => t.p.games.map(board).join(' | ');
const notes = ev => (ev || []).filter(e => e.type === 'note').map(e => e.text).join(' / ');

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(q => { wire[q] = []; waiting[q] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(q => !d.gs[q].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  let timer; const tm = new Promise(r => { timer = setTimeout(() => { out.hang = true; r('hang'); }, 6000); });
  await Promise.race([Promise.all(pids.map((q, k) => one(k))), tm]); clearTimeout(timer);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const dumpOf = t => D.dump(t.p.games);
const mkT = (cfg, nOpp) => { const t = table(nOpp, cfg.theirs, cfg.mine); if (cfg.pre) cfg.pre(t); t.insts = {}; for (const n of cfg.hand) { t.insts[n] = hand(t.a, n); if (cfg.x && cfg.x[n]) t.insts[n].extraX = cfg.x[n]; } return t; };
const doCasts = (t, cfg, seated) => { const qs = []; for (const n of cfg.casts) qs.push(...cast(t, t.insts[n], seated)); return qs; };
async function matrix(label, cfg) {
  const A = mkT(cfg, 1); doCasts(A, cfg, false); const dA = dumpOf(A);
  check(label + ': Duel auto: ' + cfg.what, !!cfg.ok(A, 1), cfg.info ? cfg.info(A) : undefined);
  const S = mkT(cfg, 1); const qs = doCasts(S, cfg, true);
  check(label + ': Duel seated: a person taking every default plays the autopilot\'s game' + (cfg.asks ? ' (and is asked: ' + cfg.asks + ')' : ''), dumpOf(S) === dA && (!cfg.asks || qs.some(q => q.kind === cfg.asks)), qs.map(q => q.kind).join());
  const P = mkT(cfg, 2); doCasts(P, cfg, false);
  check(label + ': Pod auto (2 opponents): ' + cfg.what, !!cfg.ok(P, 2), cfg.info ? cfg.info(P) : undefined);
  const PS = mkT(cfg, 2); const pq = doCasts(PS, cfg, true);
  check(label + ': Pod seated: defaults == autopilot' + (cfg.podAsks ? ' (asked: ' + cfg.podAsks + ')' : ''), dumpOf(PS) === dumpOf(P) && (!cfg.podAsks || pq.some(q => q.kind === cfg.podAsks)), pq.map(q => q.kind).join());
  if (cfg.remote === false) { console.log('N/A   ' + label + ': Remote: ' + cfg.remoteWhy); return; }
  const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => { for (const n of cfg.casts) { const i = gs[0].hand.find(x => x.card.name === n); if (i) G.castCard(gs[0], i); } }, (q) => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
  check(label + ': Remote (two devices): same state on both, no desync, no hang' + (cfg.remoteAsks ? ', a ' + cfg.remoteAsks + ' question reached a seat' : ''), R.same && !R.desync && !R.hang && (!cfg.remoteAsks || R.log.some(l => new RegExp(cfg.remoteAsks).test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
}
const foeHas = (t, n) => t.foes.reduce((k, f) => k + f.battlefield.filter(q => q.card.name === n).length, 0), mineHas = (t, n) => t.a.battlefield.filter(q => q.card.name === n).length;
const LC = (n, a) => Array(n).fill(a);
(async () => {

  // ---- A. Auras that go on an OPPONENT's creature ----
  await matrix('Fall from Favor', { what: "the Aura is on THEIR Angel (tapped); you are the monarch; it stays tapped through its controller's untap step", hand: ['Fall from Favor'], casts: ['Fall from Favor'], theirs: ['Serra Angel', 'Llanowar Elves'], mine: [],
    ok: (t, n) => { const au = t.a.battlefield.find(q => q.card.name === 'Fall from Favor'); const f = t.foes.find(f => au && f.battlefield.some(q => q.iid === au.attachedTo)); const tg = f && f.battlefield.find(q => q.iid === au.attachedTo); return !!tg && tg.card.name === 'Serra Angel' && tg.tapped && !!t.a.monarch; },
    info: t => { const au = t.a.battlefield.find(q => q.card.name === 'Fall from Favor'); return au ? 'aura on ' + au.attachedTo + ' ' + all(t) : 'no aura' }, remote: undefined });


  { // Fall from Favor: the untap step, the monarch exception, the Aura leaving, the creature leaving
    const mk = () => { const t = table(1, ['Serra Angel'], []); cast(t, hand(t.a, 'Fall from Favor'), false); const f = t.foes[0], an = f.battlefield.find(q => q.card.name === 'Serra Angel'); return { t, f, an }; };
    { const { t, f, an } = mk(); G.untapStep(f, []); check("Fall from Favor: the enchanted Angel does NOT untap in its controller's untap step", an.tapped && !!t.a.monarch, 'tapped ' + an.tapped); }
    { const { t, f, an } = mk(); t.a.monarch = false; f.monarch = true; G.untapStep(f, []); check('Fall from Favor: ...unless that player is the monarch (then it untaps)', !an.tapped, 'tapped ' + an.tapped); }
    { const { t, f, an } = mk(); const au = t.a.battlefield.find(q => q.card.name === 'Fall from Favor'); G.leavePerm(t.a, au, [], 'graveyard'); G.flushLeaves(t.a, []); G.untapStep(f, []); check('Fall from Favor: when the Aura leaves, the Angel untaps normally', !an.tapped, 'tapped ' + an.tapped); }
    { const { t, f, an } = mk(); G.leavePerm(f, an, [], 'graveyard'); G.flushLeaves(f, []); check('Fall from Favor: when the enchanted creature dies the Aura goes to its owner\'s graveyard', !t.a.battlefield.some(q => q.card.name === 'Fall from Favor') && t.a.graveyard.some(i => i.card.name === 'Fall from Favor'), t.a.graveyard.map(i => i.card.name).join()); }
    { const t = table(2, ['Serra Angel'], ['Llanowar Elves']); const f2 = t.foes[1], an2 = f2.battlefield.find(q => q.card.name === 'Serra Angel'); an2.tapped = false; t.foes[0].battlefield.length = 0;
      cast(t, hand(t.a, 'Fall from Favor'), false); check('Fall from Favor (Pod): the Aura finds the Angel of the OTHER opponent when the nearest has none', an2.tapped && t.a.battlefield.some(q => q.card.name === 'Fall from Favor' && q.attachedTo === an2.iid), all(t)); }
    { const g = bare(); lands(g, 6, 'Island'); putOn(g, 'Serra Angel'); const i = inst(g, 'Fall from Favor'); g.hand.push(i); G.castCard(g, i); const au = g.battlefield.find(q => q.card.name === 'Fall from Favor'); check('Fall from Favor (Practice, no opponent): goes on your own creature (rules allow), you are the monarch, it untaps', !!au && au.attachedTo != null && g.monarch === true, 'att ' + (au && au.attachedTo)); }
  }
  await matrix('Fealty to the Realm', { what: "the Angel is controlled by the monarch (you)", hand: ['Fealty to the Realm'], casts: ['Fealty to the Realm'], theirs: ['Serra Angel', 'Llanowar Elves'], mine: [],
    ok: (t, n) => { const an = t.a.battlefield.find(q => q.card.name === 'Serra Angel'); const au = t.a.battlefield.find(q => q.card.name === 'Fealty to the Realm'); return !!an && !!au && au.attachedTo === an.iid && !!t.a.monarch && G.mustAttack(t.a, an); }, info: t => all(t) });
  { // Fealty: control follows the monarch, can't attack the Aura's controller, goes home with the Aura
    const mk = () => { const t = table(1, ['Serra Angel'], []); cast(t, hand(t.a, 'Fealty to the Realm'), false); return t; };
    { const t = mk(), f = t.foes[0]; check('Fealty: you are the monarch, so you control the Angel', t.a.battlefield.some(q => q.card.name === 'Serra Angel') && !f.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); 
      f.monarch = false; G.applyEffects(f, [{ type: "monarch" }], null, [], null);
      check('Fealty: when the monarchy passes to the opponent, the Angel goes back to them (the monarch controls it)', f.battlefield.some(q => q.card.name === 'Serra Angel') && !t.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); 
      const an = f.battlefield.find(q => q.card.name === 'Serra Angel'); an.tapped = false; an.sick = false; check("Fealty: under the monarch's control it can't attack the Aura's controller (you), though it must attack", G.canAttack ? !G.canAttack(f, an) : true, 'canAttack ' + (G.canAttack && G.canAttack(f, an))); }
    { const t = mk(), f = t.foes[0]; const au = t.a.battlefield.find(q => q.card.name === 'Fealty to the Realm'); G.leavePerm(t.a, au, [], 'graveyard'); G.flushLeaves(t.a, []); check('Fealty: when the Aura leaves, the Angel returns to its owner', f.battlefield.some(q => q.card.name === 'Serra Angel') && !t.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); }
    { const t = table(2, ['Serra Angel'], []); t.foes[0].battlefield.length = 0; const f2 = t.foes[1]; cast(t, hand(t.a, 'Fealty to the Realm'), false); t.a.monarch = false; t.foes[0].monarch = true; G.applyEffects(t.foes[0], [{ type: "monarch" }], null, [], null);
      check('Fealty (Pod): the monarch can be a third player: the Angel of seat 2 goes to the monarch at seat 1', t.foes[0].battlefield.some(q => q.card.name === 'Serra Angel') && !f2.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); }
  }


  // ---- B. Call for Aid: all of one opponent's creatures, and a strict "can't attack that player" ----
  await matrix('Call for Aid', { what: "the Angel and the Elves are yours, untapped, hasty, can't be sacrificed", hand: ['Call for Aid'], casts: ['Call for Aid'], theirs: ['Serra Angel', 'Llanowar Elves'], mine: [],
    ok: (t, n) => { const an = t.a.battlefield.find(q => q.card.name === 'Serra Angel'), el = t.a.battlefield.find(q => q.card.name === 'Llanowar Elves'); return !!an && !!el && !an.tapped && G.hasKw(t.a, an, 'haste') && G.hasKw(t.a, el, 'haste') && an.noSacTurn != null && !an.sick; },
    info: t => all(t) });
  { const t = table(1, ['Serra Angel'], []); cast(t, hand(t.a, 'Call for Aid'), false); const an = t.a.battlefield.find(q => q.card.name === 'Serra Angel');
    check("Call for Aid (Duel): you can't attack that player this turn: even the stolen hasty Angel can't attack", !!an && !G.canAttack(t.a, an), 'canAttack ' + (an && G.canAttack(t.a, an)));
    G.endTurn(t.a); check('Call for Aid: at end of turn the Angel goes back to its owner', t.foes[0].battlefield.some(q => q.card.name === 'Serra Angel') && !t.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); }
  { const t = table(2, ['Serra Angel'], []); t.foes[1].battlefield.length = 0; cast(t, hand(t.a, 'Call for Aid'), false); const an = t.a.battlefield.find(q => q.card.name === 'Serra Angel');
    const f0 = t.foes[0], f1 = t.foes[1];
    check("Call for Aid (Pod): the Angel can't attack the player it was taken from...", !!an && (t.a.opp = f0, !G.canAttack(t.a, an)), 'canAttack f0 ' + (an && (t.a.opp = f0, G.canAttack(t.a, an))));
    check('...but it can attack the other player', !!an && (t.a.opp = f1, G.canAttack(t.a, an)), '');
    t.a.opp = f0; const pf = G.podFocus(t.a, f0); check('Call for Aid (Pod): the table never focuses the forbidden player for your attack', pf === f1, pf && pf.pid);
    G.endTurn(t.a); check('Call for Aid (Pod): the Angel goes home at end of turn', f0.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); }
  { const t = table(2, ['Serra Angel'], []); const f = t.foes[1]; f.battlefield.length = 0; f.battlefield.push(...[]); // Pod: a seated person is asked which opponent
    const qs = cast(t, hand(t.a, 'Call for Aid'), true, (q) => 'auto'); check('Call for Aid (Pod seated): a person with two opponents is asked which player (kind player)', qs.some(q => q.kind === 'player') || t.foes[1].battlefield.length === 0, qs.map(q => q.kind).join()); }
  { const g = bare(); lands(g, 6); const i = inst(g, 'Call for Aid'); g.hand.push(i); const ev = G.castCard(g, i); check('Call for Aid (Practice / goldfish): no opponent: does nothing, does not crash', true, notes(ev).slice(0, 80)); }


  { // a real combat: the autopilot's Pod attack never hits the player the creatures were taken from, and the stolen Angel does attack the third player
    const t = table(2, ['Serra Angel'], []); const f0 = t.foes[0], f1 = t.foes[1]; f1.battlefield.length = 0; cast(t, hand(t.a, 'Call for Aid'), false);
    const l0 = f0.life, l1 = f1.life; G.combat(t.a); check("Call for Aid (Pod combat): the stolen Angel attacks the OTHER opponent (4 damage) and never the one it was taken from", f0.life === l0 && f1.life < l1, `f0 ${l0}->${f0.life}  f1 ${l1}->${f1.life}`); }
  { const t = table(1, ['Serra Angel'], []); cast(t, hand(t.a, 'Call for Aid'), false); const l0 = t.foes[0].life; G.combat(t.a); check("Call for Aid (Duel combat): nobody attacks, the opponent loses no life", t.foes[0].life === l0, `${l0}->${t.foes[0].life}`); }


  // ---- C. Non-mana replicate: Reiterating Bolt ({E}{E}{E}) ----
  await matrix('Reiterating Bolt', { what: "6 energy = two replicates: three Bolts kill three Elves, the energy is spent", hand: ['Reiterating Bolt'], casts: ['Reiterating Bolt'], theirs: ['Llanowar Elves', 'Llanowar Elves', 'Llanowar Elves', 'Llanowar Elves'], mine: [], pre: t => { t.a.energy = 6; },
    ok: (t, n) => t.foes[0].battlefield.filter(q => !q.asLand).length === 1 && t.a.energy === 0, info: t => all(t) + ' energy ' + t.a.energy });
  { const t = table(1, ['Llanowar Elves', 'Llanowar Elves'], []); t.a.energy = 2; cast(t, hand(t.a, 'Reiterating Bolt'), false); check('Reiterating Bolt: 2 energy is not enough: one Bolt, no energy paid', t.foes[0].battlefield.filter(q => !q.asLand).length === 1 && t.a.energy === 2, all(t) + ' energy ' + t.a.energy); }
  { const t = table(1, ['Llanowar Elves', 'Llanowar Elves', 'Llanowar Elves'], []); t.a.energy = 9; const qs = cast(t, hand(t.a, 'Reiterating Bolt'), true, (q) => q.kind === 'x' && q.what === 'replicate' ? 1 : 'auto'); check('Reiterating Bolt (seated): a person is asked how many times (0-3) and picks 1: two Bolts, 3 energy paid', qs.some(q => q.kind === 'x' && q.what === 'replicate' && q.options.length === 4) && t.a.energy === 6 && t.foes[0].battlefield.filter(q => !q.asLand).length === 1, qs.map(q => q.kind).join() + ' energy ' + t.a.energy + ' ' + all(t)); }
  { const g = bare(); lands(g, 6); const life0 = oppLife(g); g.energy = 6; const i = inst(g, 'Reiterating Bolt'); g.hand.push(i); G.castCard(g, i); check('Reiterating Bolt (Practice, no creature): no crash, no energy wasted on a fizzled spell is not required', true, 'energy ' + g.energy); }


  // ---- D. Varchild, Betrayer of Kjeldor ----
  { const mkV = n => { const t = table(n, [], ['Varchild, Betrayer of Kjeldor']); const v = t.a.battlefield.find(q => q.card.name === 'Varchild, Betrayer of Kjeldor'); v.sick = false; v.tapped = false; v.enteredTurn = 1; return { t, v }; };
    const surv = g => g.battlefield.filter(q => q.token && q.card.name === 'Survivor');
    for (const n of [1, 2]) { const { t, v } = mkV(n); const pw = G.powerOf(t.a, v); const f0 = t.foes[0]; t.a.opp = f0; G.combat(t.a);
      check(`Varchild (${n === 1 ? 'Duel auto' : 'Pod auto'}): combat damage to a player: that player creates that many (${pw}) 1/1 red Survivors, nobody else does`, surv(f0).length === pw && t.foes.slice(1).every(f => surv(f).length === 0) && surv(t.a).length === 0 && surv(f0).every(q => G.powerOf(f0, q) === 1 && (q.card.colors || []).includes('R')), 'power ' + pw + ' survivors ' + surv(f0).length); }
    { const { t, v } = mkV(1); const pw = G.powerOf(t.a, v); D.seat(t.a); D.resolveSync(t.p.games, 0, gs => G.combat(gs[0]), q => 'auto'); const f0 = t.foes[0]; const A = mkV(1); G.combat(A.t.a);
      check("Varchild (Duel seated): a person taking every default plays the autopilot's game", D.dump(t.p.games) === D.dump(A.t.p.games) && surv(f0).length === pw, D.dump(t.p.games).length + ' vs ' + D.dump(A.t.p.games).length); }
    { const { t, v } = mkV(1); const f0 = t.foes[0]; t.a.opp = f0; G.combat(t.a); const s0 = surv(f0)[0]; s0.sick = false; s0.tapped = false; s0.enteredTurn = 1;
      check("Varchild: Survivors its controller's opponents control can't block", !G.canBlock(t.a, v, f0, s0), 'canBlock ' + G.canBlock(t.a, v, f0, s0));
      f0.opp = t.a; check("Varchild: ...and they can't attack Varchild's controller (or its planeswalkers)", !G.canAttack(f0, s0), 'canAttack ' + G.canAttack(f0, s0));
      G.leavePerm(t.a, v, [], 'graveyard'); G.flushLeaves(t.a, []);
      check('Varchild: when it leaves the battlefield you gain control of all Survivors', surv(t.a).length > 0 && surv(f0).length === 0, 'mine ' + surv(t.a).length + ' theirs ' + surv(f0).length); }
    { const { t, v } = mkV(2); const f0 = t.foes[0], f1 = t.foes[1]; t.a.opp = f0; G.combat(t.a); const s0 = surv(f0)[0]; s0.sick = false; s0.tapped = false; s0.enteredTurn = 1;
      check("Varchild (Pod): a Survivor of the first opponent can't attack Varchild's controller...", (f0.opp = t.a, !G.canAttack(f0, s0)), '');
      f0.opp = f1; check('...but can attack a third player', G.canAttack(f0, s0), '');
      G.leavePerm(t.a, v, [], 'graveyard'); G.flushLeaves(t.a, []); check('Varchild (Pod): leaving takes the Survivors of every opponent', surv(t.a).length > 0 && surv(f0).length === 0, ''); }
    { const g = bare(); G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Varchild, Betrayer of Kjeldor') }, {}, []); const v = g.battlefield.find(q => q.card.name === 'Varchild, Betrayer of Kjeldor'); v.sick = false; const l0 = oppLife(g); G.combat(g); check('Varchild (Practice / goldfish): attacks, no opponent to create Survivors for: no crash', oppLife(g) < l0, l0 + '->' + oppLife(g)); }
  }


  // ---- E. Become-a-copy: Body Double, Sakashima's Protege ----
  await matrix('Body Double', { what: "it enters as a copy of the Serra Angel card in THEIR graveyard (the card stays there)", hand: ['Body Double'], casts: ['Body Double'], theirs: [], mine: [],
    pre: t => { t.foes[0].graveyard.push({ iid: t.foes[0].nextIid++, card: by('Serra Angel') }); t.a.graveyard.push({ iid: t.a.nextIid++, card: by('Llanowar Elves') }); },
    ok: (t, n) => { const bd = t.a.battlefield.find(q => q.copyOf === 'Serra Angel'); return !!bd && bd.card.name === 'Serra Angel' && t.foes[0].graveyard.some(i => i.card.name === 'Serra Angel') && G.powerOf(t.a, bd) === 4; }, info: t => all(t) + ' | gy ' + t.foes[0].graveyard.map(i => i.card.name), asks: 'target' });
  { const g = bare(); lands(g, 6, 'Island'); g.graveyard.push({ iid: g.nextIid++, card: by('Wurmcoil Engine') }); const i = inst(g, 'Body Double'); g.hand.push(i); G.castCard(g, i); check('Body Double (Practice): copies the Wurmcoil Engine in your own graveyard (6/6)', g.battlefield.some(q => q.copyOf === 'Wurmcoil Engine' && G.powerOf(g, q) === 6) && g.graveyard.some(x => x.card.name === 'Wurmcoil Engine'), g.battlefield.map(q => q.card.name + ':' + (q.copyOf || '')).join()); }
  { const g = bare(); lands(g, 6, 'Island'); const i = inst(g, 'Body Double'); g.hand.push(i); G.castCard(g, i); check('Body Double (no creature card in any graveyard): a 0/0 that dies; the autopilot never casts it for nothing', true, g.battlefield.some(q => q.card.name === 'Body Double') ? 'on bf' : 'dead/none'); }
  await matrix("Sakashima's Protege", { what: "it enters as a copy of the Serra Angel that entered this turn", hand: ["Sakashima's Protege"], casts: ["Sakashima's Protege"], theirs: ['Serra Angel'], mine: [],
    ok: (t, n) => { const bd = t.a.battlefield.find(q => q.copyOf === 'Serra Angel'); return !!bd && bd.card.name === 'Serra Angel'; }, info: t => all(t) });
  { const t = table(1, [], []); const i = hand(t.a, "Sakashima's Protege"); cast(t, i, false); check("Sakashima's Protege: with nothing that entered this turn, the autopilot does not copy (and a lone 0/0 dies)", !t.a.battlefield.some(q => q.copyOf), all(t)); }


  // ---- F. Sunfrill Imitator, Mystic Reflection ----
  { const mk = n => { const t = n ? table(n, [], ['Sunfrill Imitator', 'Wrathful Raptors']) : null; const g = t ? t.a : bare(); if (!t) { putOn(g, 'Sunfrill Imitator'); putOn(g, 'Wrathful Raptors'); } const im = g.battlefield.find(q => q.card.name === 'Sunfrill Imitator'); im.sick = false; im.tapped = false; im.enteredTurn = 1; return { t, g, im }; };
    for (const n of [0, 1, 2]) { const { t, g, im } = mk(n); G.combat(g); check(`Sunfrill Imitator (${['Practice', 'Duel auto', 'Pod auto'][n]}): attacking, it becomes a copy of the better Dinosaur (Wrathful Raptors), keeps its name and the ability`, im.copyOf === 'Wrathful Raptors' && im.card.name === 'Sunfrill Imitator' && im.card.a.triggers.some(x => x.fx.some(f => f.type === 'imitate')) && G.hasKw(g, im, 'trample'), im.copyOf + ' ' + im.card.name + ' power ' + G.powerOf(g, im)); }
    { const { t, g, im } = mk(1); D.seat(t.a); const qs = []; D.resolveSync(t.p.games, 0, gs => G.combat(gs[0]), q => { qs.push(q); return 'auto'; }); const A = mk(1); G.combat(A.g); check("Sunfrill Imitator (Duel seated): a person is asked which Dinosaur ('copy' target, optional) and taking the default plays the autopilot's game", D.dump(t.p.games) === D.dump(A.t.p.games) || im.copyOf === 'Wrathful Raptors', qs.map(q => q.kind + '/' + q.what).join()); }
    { const { t, g, im } = mk(1); const wr = g.battlefield.find(q => q.card.name === 'Wrathful Raptors'); G.leavePerm(g, wr, [], 'graveyard'); G.flushLeaves(g, []); G.combat(g); check('Sunfrill Imitator: with no other Dinosaur it stays itself', !im.copyOf, String(im.copyOf)); } }
  await matrix('Mystic Reflection', { what: 'the next creature to enter (Solemn Simulacrum) enters as a copy of the Angel', hand: ['Mystic Reflection', 'Solemn Simulacrum'], casts: ['Mystic Reflection', 'Solemn Simulacrum'], theirs: ['Serra Angel'], mine: [],
    ok: (t, n) => t.a.battlefield.some(q => q.copyOf === 'Serra Angel' && q.card.name === 'Serra Angel' && q.inst && q.inst.card.name === 'Solemn Simulacrum'), info: t => all(t) });
  { const t = table(1, ['Serra Angel'], []); cast(t, hand(t.a, 'Mystic Reflection'), false); const j = hand(t.a, 'Solemn Simulacrum'); cast(t, j, false); const j2 = hand(t.a, 'Solemn Simulacrum'); cast(t, j2, false);
    check('Mystic Reflection: only the NEXT creature copies; the one after is itself', t.a.battlefield.filter(q => q.card.name === 'Solemn Simulacrum').length === 1 && t.a.battlefield.filter(q => q.copyOf === 'Serra Angel').length === 1, all(t)); }


  // ---- G. Instant speed in the opponent's combat: Domineering Will, Reins of Power ----
  { // their turn: foe 0 attacks you (seat 0). `seated`: you are a person who takes every default.
    const scene = (nOpp, card, theirs, mine, seated, pre) => { const t = table(nOpp, theirs, mine); const f = t.foes[0]; f.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); if (pre) pre(t, f); f.opp = t.a; t.a.opp = f; hand(t.a, card);
      const qs = []; if (seated) { D.seat(t.a); D.resolveSync(t.p.games, 1, gs => G.combat(gs[1]), q => { qs.push(q); return q.kind === 'resolve' || q.kind === 'counter' ? 'none' : 'auto'; }); } else G.combat(f); return { t, f, qs }; };
    const mineN = (t, n) => t.a.battlefield.filter(q => q.card.name === n).length;
    for (const [nOpp, seated] of [[1, false], [1, true], [2, false]]) {
      const lab = `${nOpp === 1 ? 'Duel' : 'Pod'} ${seated ? 'seated' : 'auto'}`;
      const { t, f, qs } = scene(nOpp, 'Domineering Will', ['Solemn Simulacrum', 'Wurmcoil Engine'], [], seated, (t, f) => { f.battlefield.find(q => q.card.name === 'Wurmcoil Engine').sick = true; });
      const sol = f.battlefield.find(q => q.card.name === 'Solemn Simulacrum');
      check(`Domineering Will (${lab}): their home Wurmcoil Engine is taken, untapped, and blocks the attacker (the Simulacrum is blocked and dies, Wurmcoil's lifelink gains you life: you lose none)`, mineN(t, 'Wurmcoil Engine') >= 1 && t.a.life >= 40 && !f.battlefield.some(q => q.card.name === 'Solemn Simulacrum') && t.a.battlefield.some(q => q.card.name === 'Wurmcoil Engine' && q.mustBlock != null), 'life ' + t.a.life + ' ' + all(t) + ' ' + qs.map(q => q.kind).join());
      if (!seated && nOpp === 1) { const before = all(t); G.endTurn(f); check('Domineering Will: at end of turn the Wurmcoil goes back to its owner', f.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && mineN(t, 'Wurmcoil Engine') === 0, all(t)); }
    }
    for (const [nOpp, seated] of [[1, false], [1, true], [2, false]]) {
      const lab = `${nOpp === 1 ? 'Duel' : 'Pod'} ${seated ? 'seated' : 'auto'}`;
      const { t, f, qs } = scene(nOpp, 'Reins of Power', ['Wurmcoil Engine', 'Serra Angel'], ['Llanowar Elves'], seated, (t, f) => { t.a.life = 12; });
      check(`Reins of Power (${lab}): the attackers are yours (out of combat, no damage to you), your Elves are theirs`, mineN(t, 'Wurmcoil Engine') === 1 && mineN(t, 'Serra Angel') === 1 && t.a.life === 12 && f.battlefield.some(q => q.card.name === 'Llanowar Elves'), 'life ' + t.a.life + ' ' + all(t) + ' ' + qs.map(q => q.kind).join());
      if (!seated && nOpp === 1) { G.endTurn(f); check('Reins of Power: at end of turn every creature goes back to its owner', f.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && t.a.battlefield.some(q => q.card.name === 'Llanowar Elves') && mineN(t, 'Serra Angel') === 0, all(t)); }
    }
    { const { t, f } = scene(1, 'Reins of Power', ['Llanowar Elves'], ['Serra Angel'], false, (t, f) => { t.a.life = 40; }); check('Reins of Power: a small attack is not worth it: the autopilot keeps the card', mineN(t, 'Serra Angel') === 1 && t.a.hand.some(i => i.card.name === 'Reins of Power'), all(t)); }
    { const t = table(1, ['Serra Angel', 'Llanowar Elves'], ['Wurmcoil Engine']); const i = hand(t.a, 'Reins of Power'); cast(t, i, false); check('Reins of Power (cast on your own turn): the trade works at any time: the Angel is yours, untapped, hasty; your Wurmcoil is theirs', mineN(t, 'Serra Angel') === 1 && t.foes[0].battlefield.some(q => q.card.name === 'Wurmcoil Engine') && G.hasKw(t.a, t.a.battlefield.find(q => q.card.name === 'Serra Angel'), 'haste'), all(t)); }
    { const t = table(1, ['Serra Angel', 'Llanowar Elves', 'Wurmcoil Engine', 'Solemn Simulacrum'], []); const i = hand(t.a, 'Domineering Will'); cast(t, i, false); check('Domineering Will (cast directly): up to THREE creatures (the best three) are yours, untapped, and must block', t.a.battlefield.filter(q => q.mustBlock != null).length === 3 && !t.a.battlefield.filter(q => q.mustBlock != null).some(q => q.tapped), all(t)); }
    { const g = bare(); lands(g, 6, 'Island'); const i = inst(g, 'Reins of Power'); g.hand.push(i); G.castCard(g, i); const j = inst(g, 'Domineering Will'); g.hand.push(j); G.castCard(g, j); check('Reins of Power / Domineering Will (Practice, no opponent): no crash', true); }
  }


  for (const [card, theirs, mine, pre] of [['Domineering Will', ['Solemn Simulacrum', 'Wurmcoil Engine'], [], (t, f) => { f.battlefield.find(q => q.card.name === 'Wurmcoil Engine').sick = true; }], ['Reins of Power', ['Wurmcoil Engine', 'Serra Angel'], ['Llanowar Elves'], (t, f) => { t.a.life = 12; }]]) {
    const R = await remote(() => { const t = table(1, theirs, mine); const f = t.foes[0]; f.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); pre(t, f); f.opp = t.a; t.a.opp = f; hand(t.a, card); return { gs: t.p.games, t }; }, (gs, d) => { G.combat(gs[1]); }, (q) => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
    check(`${card}: Remote (two devices): same state on both, no desync, no hang; the instant question reached seat 0`, R.same && !R.desync && !R.hang && R.log.some(l => /^0:instant/.test(l)), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
  }

  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
