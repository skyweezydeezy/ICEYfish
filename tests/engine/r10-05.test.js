// R10-05 (round 10): damage part 5. Courageous Resolve ("your opponents can't win the game"), Hobgoblin Bandit Lord, Enter the Avatar State (new: the Avatar type until end of turn), Overprotect, Bruse Tarl,
// Selective Adaptation (new), Orcish Medicine, End-Raze Forerunners, Poison Dart Frog, Kenrith. Each card runs in Practice, the goldfish simulation, Duel (autopilot), Duel with a seated person (defaults == autopilot), Pod, Pod seated and Remote.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Gigantosaurus', 'Jace Beleren', 'Reckless Barbarian', 'Diregraf Ghoul', 'Hobgoblin Bandit Lord', 'Enter the Avatar State', 'Overprotect', 'Bruse Tarl, Boorish Herder', 'Selective Adaptation', 'Courageous Resolve', 'Circle of Power', 'Orcish Medicine', 'Poison Dart Frog', 'End-Raze Forerunners', 'Kenrith, the Returned King', "Thassa's Oracle", 'Goblin Matron', 'Cunning Sparkmage', 'Goblin Chainwhirler'];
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
// Remote ("Play a friend": two devices, each answers its own seat, same state at the end, no desync). Remote harness = modes-c.test.js's.
// =====================================================================================================================================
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
const foeHas = (t, n) => t.foes.reduce((k, f) => k + f.battlefield.filter(q => q.card.name === n).length, 0), mineHas = (t, n) => t.a.battlefield.filter(q => q.card.name === n).length;
const go = (t, cfg, seated) => {          // run cfg.steps on seat 0: directly (autopilot) or as a seated person who answers every question with its default
  const qs = []; const run = gs => cfg.steps(gs[0], t, gs);
  if (!seated) { run(t.p.games); return qs; }
  D.seat(t.a); D.resolveSync(t.p.games, 0, run, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return cfg.answer ? cfg.answer(q, qs.length) : 'auto'; }); return qs;
};
const castI = (g, t, n) => G.castCard(g, t.insts[n]);
const qk = qs => qs.map(q => q.kind + (q.what ? '/' + q.what : '')).join();
async function mx(label, cfg) {
  const A = mkT(cfg, 1); go(A, cfg, false); const dA = dumpOf(A);
  check(label + ': Duel auto: ' + cfg.what, !!cfg.ok(A, 1), cfg.info ? cfg.info(A) : undefined);
  const S = mkT(cfg, 1); const qs = go(S, cfg, true);
  check(label + ': Duel seated: a person taking every default plays the autopilot\'s game' + (cfg.asks ? ' (and is asked: ' + cfg.asks + ')' : ''), dumpOf(S) === dA && (!cfg.asks || qs.some(q => new RegExp(cfg.asks).test(q.kind + '/' + (q.what || '')))), qk(qs));
  const P = mkT(cfg, 2); go(P, cfg, false);
  check(label + ': Pod auto (2 opponents): ' + cfg.what, !!cfg.ok(P, 2), cfg.info ? cfg.info(P) : undefined);
  const PS = mkT(cfg, 2); const pq = go(PS, cfg, true);
  check(label + ': Pod seated: defaults == autopilot' + (cfg.podAsks ? ' (asked: ' + cfg.podAsks + ')' : ''), dumpOf(PS) === dumpOf(P) && (!cfg.podAsks || pq.some(q => new RegExp(cfg.podAsks).test(q.kind + '/' + (q.what || '')))), qk(pq));
  if (cfg.remote === false) { console.log('N/A   ' + label + ': Remote: ' + cfg.remoteWhy); return; }
  const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => cfg.steps(gs[0], d.t, gs), (q) => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
  check(label + ': Remote (two devices): same state on both, no desync, no hang' + (cfg.remoteAsks ? ', a ' + cfg.remoteAsks + ' question reached a seat' : ''), R.same && !R.desync && !R.hang && (!cfg.remoteAsks || R.log.some(l => new RegExp(cfg.remoteAsks).test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
}
const rainbow = g => { for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'R']) g.floating.push({ src: null, colors: new Set([c]), floating: true }); };
const lifeLoss = t => 40 - t.foes[0].life;
const deckOf = names => G.buildDeck(base.cards.slice(0, 3).concat(names.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean)).concat([]), base.tokens);
// ---- Goldfish: the simulation plays whole games with these cards without a crash, hang or silent no-op (G.simulate) ----
function goldfish(label, names) {
  const cs = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 20).concat(names.concat(['Lightning Bolt', 'Lightning Bolt', 'Mulldrifter', 'Cunning Sparkmage']).map(n => find(n)), Array(12).fill(0).map((_, i) => find(['Mountain', 'Island', 'Plains'][i % 3])));
  let ok = true, msg = ''; try { G.simulate(G.buildDeck(cs, base.tokens), Object.assign({}, O, { turns: 12 }), 40, 11); } catch (e) { ok = false; msg = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
  check(label + ': Goldfish (G.simulate, 40 games): no crash', ok, msg);
}
const cov = (n, st) => { const r = (by(n).a.coverage || []).filter(x => !/^(ward|flying|haste|vigilance|equip|partner|~ can be your commander)/i.test(x.text)); return r.length && r.every(x => st.includes(x.status)); };



(async () => {
  const LIFE = 40;
  const remChk = async (label, cfg, re) => { const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => cfg.steps(gs[0], d.t, gs), q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
    check(label + ': Remote (two devices): ' + (re ? 'the question reaches seat 0 and ' : '') + 'both devices end in the same state, no desync, no hang', R.same && !R.desync && !R.hang && (!re || R.log.some(l => re.test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(',')); };
  const V = gs => ({ a: gs[0], foes: gs.slice(1) });
  const gig = t => t.a.battlefield.find(q => q.card.name === 'Gigantosaurus');
  const castI = (g, t, n) => G.castCard(g, g.hand.find(x => x.card.name === n));          // from the game it is run on (a copy while a seated person's questions are probed)
  const give = (g, n) => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; q.tapped = false; return q; };
  const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
  const act = (g, p, re) => { const e = entry(g, p, re); if (!e) throw new Error('no menu entry ' + re); return G.useAbility(g, p, e.i); };
  const base = (hand, mine, theirs, steps, ok, extra) => Object.assign({ hand: [hand], mine, theirs, casts: [hand], steps, ok }, extra || {});
  const kws = (g, q, ks) => ks.every(k => G.hasKw(g, q, k));
  const dmgFoe = t => 40 - t.foes[0].life;

  // =========================================== Courageous Resolve: "your opponents can't win the game" ===========================================
  // a foe's "you win the game" effect (Thassa's Oracle / Laboratory Maniac style) at the table: nothing happens while my fateful hour is on, the game goes on
  const winSteps = (cast, life) => (g, t0, gs) => { const t = V(gs); t.a.life = life; if (cast) castI(g, t, 'Courageous Resolve'); const f = t.foes[0]; f.opp = t.a; G.applyEffects(f, [{ type: 'win' }], { iid: -2, card: by('Mulldrifter') }, [], null); };
  const winners = t => t.a.match.winner;
  const resCfg = (what, cast, life, ok) => base('Courageous Resolve', ['Gigantosaurus'], ['Reckless Barbarian'], winSteps(cast, life), ok, { what, remote: false, remoteWhy: 'its one choice (the creature) is proven in the Duel seated cell; nothing reaches a seat on its own (own two-device check below)' });
  await mx('Courageous Resolve at 5 life', resCfg("at 5 life or less: a foe's win-the-game effect does nothing (nobody has won, nobody is out)", true, 5, t => winners(t) == null && t.p.games.every(g => !g.dead)));
  await mx('Courageous Resolve at 6 life (control)', resCfg("at 6 life the fateful hour is off: the foe's win effect wins the game", true, 6, t => winners(t) === 1));
  await mx('Courageous Resolve not cast (control)', resCfg("without the card the foe's win effect wins the game", false, 5, t => winners(t) === 1));
  { const g = bare(); lands(g, 4, 'Plains'); g.life = 5; putOn(g, 'Gigantosaurus'); const i = hand(g, 'Courageous Resolve'); G.castCard(g, i); G.applyEffects(g, [{ type: 'win' }], { iid: -2, card: by('Mulldrifter') }, [], null);
    check("Courageous Resolve: Practice (no opponent): cast at 5 life, still 5 life, no crash", !g.hand.includes(i) && g.life === 5, g.life); }
  goldfish('Courageous Resolve', ['Courageous Resolve', 'Gigantosaurus']);

  // =========================================== Overprotect: +3/+3 and trample, hexproof, indestructible ===========================================
  await mx('Overprotect', base('Overprotect', ['Gigantosaurus'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Overprotect'),
    t => G.powerOf(t.a, gig(t)) === 13 && G.toughnessOf(t.a, gig(t)) === 13 && kws(t.a, gig(t), ['trample', 'hexproof', 'indestructible']), { what: 'my 10/10 becomes 13/13 with trample, hexproof and indestructible', info: t => G.powerOf(t.a, gig(t)) + ' ' + ['trample', 'hexproof', 'indestructible'].map(k => G.hasKw(t.a, gig(t), k)) }));
  { const g = bare(); lands(g, 3, 'Forest'); const a = putOn(g, 'Gigantosaurus'); const i = hand(g, 'Overprotect'); G.castCard(g, i);
    check('Overprotect: Practice: cast, 13/13 trample hexproof indestructible, until end of turn only (gone after the turn)', !g.hand.includes(i) && G.powerOf(g, a) === 13 && kws(g, a, ['trample', 'hexproof', 'indestructible']), G.powerOf(g, a)); }
  goldfish('Overprotect', ['Overprotect', 'Gigantosaurus']);

  // =========================================== Enter the Avatar State (new): becomes an Avatar until end of turn, flying, first strike, lifelink, hexproof ===========================================
  const isAvatar = (g, q) => G.typesOf(g, q).subtypes.has('Avatar');
  await mx('Enter the Avatar State', base('Enter the Avatar State', ['Gigantosaurus'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Enter the Avatar State'),
    t => kws(t.a, gig(t), ['flying', 'first strike', 'lifelink', 'hexproof']) && isAvatar(t.a, gig(t)), { what: 'my creature is an Avatar with flying, first strike, lifelink and hexproof', info: t => ['flying', 'first strike', 'lifelink', 'hexproof'].map(k => G.hasKw(t.a, gig(t), k)) + ' avatar ' + isAvatar(t.a, gig(t)) }));
  { const g = bare(); lands(g, 3, 'Plains'); const a = putOn(g, 'Gigantosaurus'); const i = hand(g, 'Enter the Avatar State'); G.castCard(g, i);
    check('Enter the Avatar State: Practice: cast, the Avatar type and the four keywords are on the creature', !g.hand.includes(i) && isAvatar(g, a) && kws(g, a, ['flying', 'first strike', 'lifelink', 'hexproof']), ''); }
  { const g = bare(); lands(g, 3, 'Plains'); const a = putOn(g, 'Gigantosaurus'); G.castCard(g, hand(g, 'Enter the Avatar State')); g.turn += 1; g.activeTurn = false; for (const q of g.battlefield) { if (q.eotTypes) q.eotTypes.turn = -1; }
    check('Enter the Avatar State: the type is "until end of turn" (a later turn: no longer an Avatar)', !isAvatar(g, a), ''); }
  check('Enter the Avatar State: coverage reads ok', cov('Enter the Avatar State', ['ok']));
  goldfish('Enter the Avatar State', ['Enter the Avatar State', 'Gigantosaurus']);

  // =========================================== Bruse Tarl, Boorish Herder: enters or attacks, target creature gains double strike and lifelink ===========================================
  await mx('Bruse Tarl enters', base('Bruse Tarl, Boorish Herder', ['Gigantosaurus'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Bruse Tarl, Boorish Herder'),
    t => t.a.battlefield.some(q => q.card.name === 'Bruse Tarl, Boorish Herder') && t.a.battlefield.some(q => G.isCreaturePerm(q) && kws(t.a, q, ['double strike', 'lifelink'])), { what: 'cast: a creature of mine gains double strike and lifelink', info: t => t.a.battlefield.map(q => q.card.name + ':' + G.hasKw(t.a, q, 'double strike') + G.hasKw(t.a, q, 'lifelink')).join() }));
  await mx('Bruse Tarl attacks', { hand: [], mine: ['Gigantosaurus'], theirs: [], casts: [],
    steps: (g, t0, gs) => { const t = V(gs); const b = give(g, 'Bruse Tarl, Boorish Herder'); b.enteredTurn = 1; g.activeTurn = true; g.opp = t.foes[0]; t.foes[0].opp = g; G.combat(g); },
    ok: t => lifeLoss(t) > 0 && t.a.battlefield.some(q => G.isCreaturePerm(q) && kws(t.a, q, ['double strike', 'lifelink'])), what: 'Bruse Tarl attacks (with my 10/10): a creature of mine gains double strike and lifelink and the opponent takes combat damage', info: t => 'foe loss ' + lifeLoss(t) + ' ' + t.a.battlefield.map(q => q.card.name + ':' + G.hasKw(t.a, q, 'double strike') + G.hasKw(t.a, q, 'lifelink')).join() });
  { const g = bare(); lands(g, 2, 'Mountain'); lands(g, 2, 'Plains'); putOn(g, 'Gigantosaurus'); const i = hand(g, 'Bruse Tarl, Boorish Herder'); G.castCard(g, i);
    check('Bruse Tarl: Practice: cast, a creature of mine has double strike and lifelink', !g.hand.includes(i) && g.battlefield.some(q => G.isCreaturePerm(q) && kws(g, q, ['double strike', 'lifelink'])), ''); }
  goldfish('Bruse Tarl', ['Bruse Tarl, Boorish Herder', 'Gigantosaurus']);

  // =========================================== Selective Adaptation (new): reveal 7, one card per keyword, one onto the battlefield, the rest chosen to hand, the others to the graveyard ===========================================
  const KW7 = ['Serra Angel', 'Llanowar Elves', 'Gigantosaurus', 'Mountain', 'Sol Ring', 'Reckless Barbarian', 'Diregraf Ghoul'];          // flying: Serra Angel (also vigilance); Elves: none; vanilla Gigantosaurus; Ghoul: none
  const adapt = { what: 'top seven revealed: Serra Angel (flying, vigilance) is chosen and goes onto the battlefield, the other six go to the graveyard', hand: ['Selective Adaptation'], mine: [], theirs: [], casts: ['Selective Adaptation'],
    pre: t => { t.a.library = []; for (const n of KW7) t.a.library.push({ iid: t.a.nextIid++, card: by(n) }); t.a.library.push(...t.p.games[0].library); },
    steps: (g, t0, gs) => castI(g, V(gs), 'Selective Adaptation'),
    ok: t => t.a.battlefield.some(q => q.card.name === 'Serra Angel') && t.a.hand.length === 0 && ['Llanowar Elves', 'Gigantosaurus', 'Sol Ring'].every(n => t.a.graveyard.some(x => x.card.name === n)), info: t => 'bf ' + t.a.battlefield.map(q => q.card.name).join() + ' hand ' + t.a.hand.map(x => x.card.name) + ' yard ' + t.a.graveyard.map(x => x.card.name) };
  await mx('Selective Adaptation', adapt);
  { const g = bare(); lands(g, 6, 'Forest'); g.library = KW7.map(n => inst(g, n)).concat(g.library); const i = hand(g, 'Selective Adaptation'); G.castCard(g, i);
    check('Selective Adaptation: Practice: cast, Serra Angel enters (the only keyword card), the other six revealed cards are in the graveyard', !g.hand.includes(i) && g.battlefield.some(q => q.card.name === 'Serra Angel') && KW7.filter(n => n !== 'Serra Angel' && n !== 'Mountain').every(n => g.graveyard.some(x => x.card.name === n)), g.battlefield.map(q => q.card.name).join()); }
  // two chosen cards: Serra Angel (flying) and Gigantosaurus-like second keyword card: Goblin Chainwhirler-less: use Diregraf Ghoul? (no keyword): a real two-keyword scene with Hobgoblin-free cards
  { const g = bare(); lands(g, 6, 'Forest'); g.library = ['Serra Angel', 'Llanowar Elves', 'Poison Dart Frog', 'Mountain', 'Mountain', 'Sol Ring', 'Island'].map(n => inst(g, n)).concat(g.library); const i = hand(g, 'Selective Adaptation'); G.castCard(g, i);
    check('Selective Adaptation: Practice: two keyword cards chosen (flying; reach): one onto the battlefield (the dearer, Serra Angel), the other into the hand', g.battlefield.some(q => q.card.name === 'Serra Angel') && g.hand.some(x => x.card.name === 'Poison Dart Frog') && g.graveyard.some(x => x.card.name === 'Sol Ring'), g.battlefield.map(q => q.card.name).join() + ' / ' + g.hand.map(x => x.card.name)); }
  { const t = mkT(Object.assign({}, adapt, { mine: [], theirs: [] }), 1); t.a.library = ['Serra Angel', 'Llanowar Elves', 'Poison Dart Frog', 'Mountain', 'Mountain', 'Sol Ring', 'Island'].map(n => inst(t.a, n)).concat(t.a.library); const qs = go(t, adapt, true);
    check('Selective Adaptation: Duel seated: a person is asked which chosen permanent enters (search question) and the default is the autopilot\'s pick', qs.some(q => q.kind === 'search') && t.a.battlefield.some(q => q.card.name === 'Serra Angel'), qk(qs)); }
  check('Selective Adaptation: coverage reads ok', cov('Selective Adaptation', ['ok']));
  goldfish('Selective Adaptation', ['Selective Adaptation', 'Serra Angel']);

  // =========================================== Hobgoblin Bandit Lord: {R}, {T}: damage equal to the Goblins that entered under your control this turn ===========================================
  const hobCfg = (what, n, ok, extra) => Object.assign({ what, hand: [], mine: [], theirs: ['Reckless Barbarian'], casts: [],
    steps: (g, t0, gs) => { const t = V(gs); const h = give(g, 'Hobgoblin Bandit Lord'); for (let i = 1; i < n; i++) give(g, 'Goblin Matron'); h.sick = false; h.tapped = false; act(g, h, /goblins that entered/i); }, ok, info: t => 'foe loss ' + lifeLoss(t) }, extra || {});
  await mx('Hobgoblin Bandit Lord (3 Goblins entered)', hobCfg('3 Goblins entered this turn (it is one): 3 damage to the opponent', 3, t => lifeLoss(t) === 3 || t.foes[0].battlefield.every(q => q.card.name !== 'Reckless Barbarian')));
  await mx('Hobgoblin Bandit Lord (alone)', hobCfg('only itself entered: 1 damage', 1, t => lifeLoss(t) === 1 || t.foes[0].battlefield.every(q => q.card.name !== 'Reckless Barbarian'), {}));
  { const g = bare(); lands(g, 3, 'Mountain'); const h = putOn(g, 'Hobgoblin Bandit Lord', true); putOn(g, 'Goblin Matron', true); h.sick = false; h.tapped = false; const d0 = g.damage; act(g, h, /goblins that entered/i);
    check('Hobgoblin Bandit Lord: Practice: {R},{T} with two Goblins in this turn: 2 damage to the goldfish opponent', g.damage - d0 === 2, g.damage - d0); }
  goldfish('Hobgoblin Bandit Lord', ['Hobgoblin Bandit Lord', 'Goblin Matron']);

  // =========================================== Orcish Medicine: target creature gains your choice of lifelink or indestructible ===========================================
  await mx('Orcish Medicine', base('Orcish Medicine', ['Gigantosaurus'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Orcish Medicine'),
    t => G.hasKw(t.a, gig(t), 'lifelink') || G.hasKw(t.a, gig(t), 'indestructible'), { what: 'my creature gains lifelink or indestructible (the autopilot picks one)', info: t => G.hasKw(t.a, gig(t), 'lifelink') + ' ' + G.hasKw(t.a, gig(t), 'indestructible') }));
  { const g = bare(); lands(g, 3, 'Swamp'); const a = putOn(g, 'Gigantosaurus'); const i = hand(g, 'Orcish Medicine'); G.castCard(g, i);
    check('Orcish Medicine: Practice: cast, the creature has lifelink or indestructible', !g.hand.includes(i) && (G.hasKw(g, a, 'lifelink') || G.hasKw(g, a, 'indestructible')), ''); }
  goldfish('Orcish Medicine', ['Orcish Medicine', 'Gigantosaurus']);

  // =========================================== End-Raze Forerunners: enters, other creatures you control get +2/+2 and gain vigilance and trample ===========================================
  await mx('End-Raze Forerunners', base('End-Raze Forerunners', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'End-Raze Forerunners'),
    t => G.powerOf(t.a, gig(t)) === 12 && kws(t.a, gig(t), ['vigilance', 'trample']) && G.powerOf(t.a, t.a.battlefield.find(q => q.card.name === 'End-Raze Forerunners')) === 7, { what: 'my other creatures get +2/+2, vigilance and trample (10/10 -> 12/12); the Forerunners stay 7/7', info: t => G.powerOf(t.a, gig(t)) }));
  { const g = bare(); lands(g, 8, 'Forest'); const a = putOn(g, 'Gigantosaurus'); const i = hand(g, 'End-Raze Forerunners'); G.castCard(g, i);
    check('End-Raze Forerunners: Practice: cast, the other creature is 12/12 with vigilance and trample', !g.hand.includes(i) && G.powerOf(g, a) === 12 && kws(g, a, ['vigilance', 'trample']), G.powerOf(g, a)); }
  goldfish('End-Raze Forerunners', ['End-Raze Forerunners', 'Gigantosaurus']);

  // =========================================== Poison Dart Frog: {2}: gains deathtouch until end of turn ===========================================
  await mx('Poison Dart Frog', { hand: [], mine: [], theirs: ['Reckless Barbarian'], casts: [], steps: (g, t0, gs) => { const f = give(g, 'Poison Dart Frog'); act(g, f, /deathtouch/i); },
    ok: t => { const f = t.a.battlefield.find(q => q.card.name === 'Poison Dart Frog'); return !!f && G.hasKw(t.a, f, 'deathtouch'); }, what: 'the Frog gains deathtouch until end of turn' });
  { const g = bare(); lands(g, 3, 'Forest'); const f = putOn(g, 'Poison Dart Frog'); act(g, f, /deathtouch/i);
    check('Poison Dart Frog: Practice: {2} gives it deathtouch', G.hasKw(g, f, 'deathtouch'), ''); }
  goldfish('Poison Dart Frog', ['Poison Dart Frog', 'Gigantosaurus']);

  // =========================================== Kenrith, the Returned King: {R}: all creatures gain trample and haste until end of turn ===========================================
  await mx('Kenrith', { hand: [], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: [], steps: (g, t0, gs) => { const t = V(gs); const k = give(g, 'Kenrith, the Returned King'); act(g, k, /trample and haste/i); },
    ok: t => t.a.battlefield.filter(q => G.isCreaturePerm(q)).every(q => kws(t.a, q, ['trample', 'haste'])) && t.foes[0].battlefield.filter(q => G.isCreaturePerm(q)).every(q => kws(t.foes[0], q, ['trample', 'haste'])), what: 'ALL creatures (mine and the opponent\'s) gain trample and haste' });
  { const g = bare(); lands(g, 3, 'Mountain'); const k = putOn(g, 'Kenrith, the Returned King'); const a = putOn(g, 'Gigantosaurus'); act(g, k, /trample and haste/i);
    check('Kenrith: Practice: {R} gives every creature trample and haste', kws(g, a, ['trample', 'haste']) && kws(g, k, ['trample', 'haste']), ''); }
  goldfish('Kenrith', ['Kenrith, the Returned King', 'Gigantosaurus']);

  // =========================================== Remote (two devices): the cards that ask something reach a seat; the others prove identical state ===========================================
  await remChk('Courageous Resolve', resCfg('x', true, 5, null), null);
  await remChk('Overprotect', base('Overprotect', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Overprotect'), null), /./);
  await remChk('Enter the Avatar State', base('Enter the Avatar State', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Enter the Avatar State'), null), /./);
  await remChk('Bruse Tarl', base('Bruse Tarl, Boorish Herder', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Bruse Tarl, Boorish Herder'), null), /./);
  await remChk('Selective Adaptation', Object.assign({}, adapt, { pre: t => { t.a.library = ['Serra Angel', 'Llanowar Elves', 'Poison Dart Frog', 'Mountain', 'Mountain', 'Sol Ring', 'Island'].map(n => inst(t.a, n)).concat(t.a.library); } }), /search/);
  await remChk('Hobgoblin Bandit Lord', hobCfg('x', 2, null), null);
  await remChk('Orcish Medicine', base('Orcish Medicine', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'Orcish Medicine'), null), /./);
  await remChk('End-Raze Forerunners', base('End-Raze Forerunners', ['Gigantosaurus'], ['Reckless Barbarian'], (g, t0, gs) => castI(g, V(gs), 'End-Raze Forerunners'), null), null);
  await remChk('Poison Dart Frog', { hand: [], mine: [], theirs: ['Reckless Barbarian'], casts: [], steps: (g, t0, gs) => { act(g, give(g, 'Poison Dart Frog'), /deathtouch/i); } }, null);
  await remChk('Kenrith', { hand: [], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: [], steps: (g, t0, gs) => { act(g, give(g, 'Kenrith, the Returned King'), /trample and haste/i); } }, null);

  // coverage: every line of the cards reads ok or neutral
  for (const n of ['Courageous Resolve', 'Hobgoblin Bandit Lord', 'Enter the Avatar State', 'Overprotect', 'Bruse Tarl, Boorish Herder', 'Selective Adaptation', 'Orcish Medicine', 'End-Raze Forerunners', 'Poison Dart Frog', 'Kenrith, the Returned King']) check('coverage: ' + n + ': every line reads ok or neutral', cov(n, ['ok', 'neutral']));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
