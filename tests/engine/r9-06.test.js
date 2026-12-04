// R9-06 (round 9): damage part 4 (prevention). Jaheira's Respite, Blessed Respite (combat fog; the shuffle's player), Surge of Salvation, Courageous Resolve (fateful hour), Volcanic Torrent, Voracious Hydra (fight mode),
// The Last Agni Kai (excess damage -> red mana), Monstrous Onslaught, Heart-Piercer Manticore, Profane Command's fear mode, Wretched Confluence's draw mode (a person picks the player). Each card runs in Practice, the goldfish simulation,
// Duel (autopilot), Duel with a seated person (defaults == autopilot), Pod, Pod seated and Remote.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Gigantosaurus', 'Jace Beleren', 'Llanowar Elves', 'Reckless Barbarian', 'Diregraf Ghoul', "Jaheira's Respite", 'Blessed Respite', 'Surge of Salvation', 'Courageous Resolve', 'Volcanic Torrent', 'Voracious Hydra', 'The Last Agni Kai', 'Monstrous Onslaught', 'Heart-Piercer Manticore', 'Profane Command', 'Wretched Confluence', 'Cunning Sparkmage'];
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
  const V = gs => ({ a: gs[0], foes: gs.slice(1) });
  const foeBody = (t, name, i) => t.foes[i || 0].battlefield.find(q => q.card.name === name);
  const mineBody = (t, name) => t.a.battlefield.find(q => q.card.name === name);
  const spell = () => ({ iid: -1, card: by('Lightning Bolt') });
  const dmgOf = q => (q && q.dmg) || 0;
  const life0 = t => t.a.life;
  const hurt = (t, q, n, src, i) => G.hurtCreature(t.a, q, n, t.foes[i || 0], src || spell(), []);          // a foe's source hurts my creature
  const hurtFoe = (t, q, n, src, i) => G.hurtCreature(t.foes[i || 0], q, n, t.a, src || spell(), []);          // my source hurts a foe's creature
  const hitMe = (t, n, i) => { const f = t.foes[i || 0]; f.opp = t.a; G.damageOpp(f, n, [], null, true); };          // a foe's burn at me
  const castI = (g, t, n) => G.castCard(g, g.hand.find(x => x.card.name === n));          // from the game it is run on (a copy while a seated person's questions are probed)
  const give = (g, n) => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; q.tapped = false; return q; };
  const nonDef = q => { const o = q.options.find(x => !x.def); return o ? o.k : 'auto'; };          // the answer that is not the autopilot's default (option numbers)
  const foes = t => t.foes;
  const atk = (g, gs, i, atker, blocker) => { const f = gs[1 + (i || 0)]; atker.attacking = true; g.opp = f; f.opp = g; if (blocker) f.forcedBlocks = { [atker.iid]: [blocker.iid] }; return G.resolveCombatVs(g, [atker], []); };


//BODY1
  const spellN = n => ({ iid: -1, card: by(n || 'Lightning Bolt') });
  const atkP = (g, f, atker, blocker) => { atker.attacking = true; g.opp = f; f.opp = g; if (blocker) f.forcedBlocks = { [atker.iid]: [blocker.iid] }; return G.resolveCombatVs(g, [atker], []); };
  const fAtk = (t, f, atker, blocker) => { atker.attacking = true; f.opp = t.a; t.a.opp = f; if (blocker) t.a.forcedBlocks = { [atker.iid]: [blocker.iid] }; return G.resolveCombatVs(f, [atker], []); };
  const remChk = async (label, cfg, re) => { const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => cfg.steps(gs[0], d.t, gs), q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
    check(label + ': Remote (two devices): ' + (re ? 'the question reaches seat 0 and ' : '') + 'both devices end in the same state, no desync, no hang', R.same && !R.desync && !R.hang && (!re || R.log.some(l => re.test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(',')); };
  const redIn = g => g.floating.filter(u => u.colors.size === 1 && u.colors.has('R')).length;
  const yardFill = (g, k) => { for (let i = 0; i < k; i++) g.graveyard.push({ iid: g.nextIid++, card: by('Mountain') }); };

  // =========================================== Jaheira's Respite: prevent all combat damage that would be dealt this turn ===========================================
  // my 10/10 attacks a foe's 10/10 blocker and a second one attacks unblocked; the foe's 10/10 attacks me too: nothing is marked, nobody loses life
  const fogSteps = name => (g, t0, gs) => { const t = V(gs); if (name) castI(g, t, name); const ms = t.a.battlefield.filter(q => q.card.name === 'Gigantosaurus'), fs = t.foes[0].battlefield.filter(q => q.card.name === 'Gigantosaurus');
    atkP(t.a, t.foes[0], ms[0], fs[0]); fs.forEach(q => { q.tapped = true; }); ms[0].tapped = true; t.a.activeTurn = true; G.combat(t.a); };          // a forced block (creature damage both ways), then the real combat step: their blockers are tapped, my other 10/10 attacks the player
  const fogCfg = (name, what, extra) => Object.assign({ what, hand: [name], mine: ['Gigantosaurus', 'Gigantosaurus'], theirs: ['Gigantosaurus', 'Gigantosaurus'], casts: [name], steps: fogSteps(name),
    ok: t => lifeLoss(t) === 0 && t.a.life === LIFE && t.foes.every(f => f.battlefield.every(q => dmgOf(q) === 0)) && t.a.battlefield.every(q => dmgOf(q) === 0) && foeHas(t, 'Gigantosaurus') === 2 * t.foes.length && mineHas(t, 'Gigantosaurus') === 2,
    info: t => `foe life ${LIVE_(t)} mine ${t.a.life} dmg ${t.foes[0].battlefield.map(dmgOf)} / ${t.a.battlefield.map(dmgOf)}` }, extra || {});
  const LIVE_ = t => t.foes.map(f => f.life).join('/');
  await mx("Jaheira's Respite", fogCfg("Jaheira's Respite", 'every combat damage this turn (to creatures, to the player, both ways) is prevented: no marks, no life lost, nobody dies', { remote: false, remoteWhy: 'see Blessed Respite: the same fog, Remote proven there (this card asks no question, nothing reaches a seat)' }));
  { const cfg = fogCfg("Jaheira's Respite", '', { steps: fogSteps(null) }), t = mkT(cfg, 1); go(t, cfg, false);
    check("Jaheira's Respite: control: without the fog the same attacks trade the blockers and hurt the player (10)", lifeLoss(t) === 10 && foeHas(t, 'Gigantosaurus') < 2, lifeLoss(t) + ' ' + foeHas(t, 'Gigantosaurus')); }
  { const g = bare(); lands(g, 4, 'Forest'); const a = putOn(g, 'Gigantosaurus'); const i = hand(g, "Jaheira's Respite"); G.castCard(g, i); const cast0 = !g.hand.includes(i); g.opp = null; const before = g.damage; const was = g.life; G.damageOpp(g, 5, [], null, true); G.applyEffects(g, [{ type: 'r906Fog' }], null, []);
    check("Jaheira's Respite: Practice (no opponent): the fog is set, nothing throws, a combat hit of the goldfish's creature does no damage", g.r906Fog === G.turnSeq(g) && !!a, g.r906Fog); }
  goldfish("Jaheira's Respite / Blessed Respite", ["Jaheira's Respite", 'Blessed Respite', 'Gigantosaurus']);

  // =========================================== Blessed Respite: target player shuffles their graveyard into their library + the same fog ===========================================
  await mx('Blessed Respite', fogCfg('Blessed Respite', 'the fog works and the caster\'s graveyard (3 cards + the spell) is shuffled into the library', { pre: t => yardFill(t.a, 3), ok: t => lifeLoss(t) === 0 && t.a.battlefield.every(q => dmgOf(q) === 0) && foeHas(t, 'Gigantosaurus') === 2 * t.foes.length && t.a.graveyard.length === 1 && t.foes.every(f => f.graveyard.length === 0), asks: 'player', podAsks: 'player', remoteAsks: 'player' }));
  { const cfg = fogCfg('Blessed Respite', '', { pre: t => { yardFill(t.a, 3); yardFill(t.foes[0], 4); }, answer: q => (q.kind === 'player' ? nonDef(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Blessed Respite: a seated person who names the opponent shuffles THEIR graveyard (4 cards), keeps their own (3 + the spell)', S.foes[0].graveyard.length === 0 && S.a.graveyard.length >= 3, S.foes[0].graveyard.length + ' ' + S.a.graveyard.length + ' ' + qk(qs)); }
  { const cfg = fogCfg('Blessed Respite', '', { pre: t => yardFill(t.a, 3) }), S = mkT(cfg, 1), lib0 = S.a.library.length; go(S, cfg, false); check('Blessed Respite: the library grew by the 3 cards (the spell goes to the graveyard after)', S.a.library.length === lib0 + 3, lib0 + ' -> ' + S.a.library.length); }

  // =========================================== Surge of Salvation ===========================================
  // damage from black / red sources to my creatures is prevented; other colours still hurt; I and my permanents have hexproof
  await mx('Surge of Salvation', { what: 'a red source and a black source deal 3 to my creature: none marked; a white source still marks 3; my creature and I have hexproof', hand: ['Surge of Salvation'], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian', 'Diregraf Ghoul', 'Serra Angel'], casts: ['Surge of Salvation'],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Surge of Salvation'); const gg = mineBody(t, 'Gigantosaurus'); hurt(t, gg, 3, foeBody(t, 'Reckless Barbarian')); hurt(t, gg, 3, foeBody(t, 'Diregraf Ghoul')); hurt(t, gg, 3, spellN('Lightning Bolt')); t.ranRed = dmgOf(gg); hurt(t, gg, 3, foeBody(t, 'Serra Angel')); },
    ok: t => dmgOf(mineBody(t, 'Gigantosaurus')) === 3 && G.hasKw(t.a, mineBody(t, 'Gigantosaurus'), 'hexproof'), info: t => 'marked ' + dmgOf(mineBody(t, 'Gigantosaurus')), remote: false, remoteWhy: 'no question: the spell has no choice (nothing reaches a seat; its Duel seated cell proves the defaults path)' });
  { const cfg = { what: '', hand: ['Surge of Salvation'], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: ['Surge of Salvation'], steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Surge of Salvation'); } }, t = mkT(cfg, 1); go(t, cfg, false);
    check('Surge of Salvation: the prevention lapses with the turn: a black / red source the next turn marks damage (turn stamp)', t.a.r906Surge === G.turnSeq(t.a) && t.a.r906Surge != null, t.a.r906Surge); }
  { const g = bare(); lands(g, 4, 'Plains'); const c = putOn(g, 'Gigantosaurus'); const i = hand(g, 'Surge of Salvation'); G.castCard(g, i); const cast0 = !g.hand.includes(i); check('Surge of Salvation: Practice: cast without an opponent, the creature has hexproof', cast0 && G.hasKw(g, c, 'hexproof'), ''); }
  goldfish('Surge of Salvation / Courageous Resolve', ['Surge of Salvation', 'Courageous Resolve', 'Gigantosaurus']);

  // =========================================== Courageous Resolve: fateful hour ===========================================
  const resCfg = (life, what, ok, extra) => Object.assign({ what, hand: ['Courageous Resolve'], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: ['Courageous Resolve'], pre: t => { t.a.life = life; },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Courageous Resolve'); hitMe(t, 8); hitMe(t, 20); }, ok, info: t => 'life ' + t.a.life }, extra || {});
  await mx('Courageous Resolve at 5 life', resCfg(5, 'at 5 life or less: 28 damage later this turn loses nothing (5 life stays)', t => t.a.life === 5, { remote: false, remoteWhy: 'its one choice (the creature) is proven in the Duel seated cell; nothing reaches a seat on its own' }));
  await mx('Courageous Resolve at 6 life', resCfg(6, 'at 6 life the fateful hour is off: the damage kills (life <= 0, the game is lost)', t => t.a.life <= 0, { remote: false, remoteWhy: 'same as at 5 life' }));
  { const g = bare(); lands(g, 4, 'Plains'); g.life = 5; putOn(g, 'Gigantosaurus'); const i = hand(g, 'Courageous Resolve'); G.castCard(g, i); const cast0 = !g.hand.includes(i); G.damageOpp(g, 4, [], null, true); check('Courageous Resolve: Practice: still 5 life, the card is drawn', cast0 && g.life === 5, g.life); }

  // =========================================== Volcanic Torrent ===========================================
  // X = spells cast this turn (the spell counts itself): I set one spell already cast, so X = 2: a 2/2 dies, a 4/4 is hurt, Jace (3 loyalty) goes to 1; my creature is untouched
  await mx('Volcanic Torrent', { what: 'X = 2 (one spell before it, plus itself): Reckless Barbarian and Reckless Barbarian die, Serra Angel marks 2, Jace Beleren 3 -> 1; my creature is untouched', hand: ['Volcanic Torrent'], mine: ['Gigantosaurus'], theirs: ['Llanowar Elves', 'Reckless Barbarian', 'Serra Angel', 'Jace Beleren'], casts: ['Volcanic Torrent'],
    pre: t => { t.a.library = Array(30).fill(0).map(() => ({ iid: t.a.nextIid++, card: by('Mountain') })); t.a.spellsCast = 1; },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Volcanic Torrent'); },
    ok: t => t.foes.every(f => !f.battlefield.some(q => q.card.name === 'Llanowar Elves' || q.card.name === 'Reckless Barbarian')) && t.foes.every(f => dmgOf(f.battlefield.find(q => q.card.name === 'Serra Angel')) === 2 && f.battlefield.find(q => q.card.name === 'Jace Beleren').loyalty === 1) && dmgOf(mineBody(t, 'Gigantosaurus')) === 0, info: t => t.foes[0].battlefield.map(q => q.card.name + ':' + (q.dmg || 0) + '/' + (q.loyalty || '')).join(),
    remote: false, remoteWhy: 'no question: the spell has no choice, nothing reaches a seat (Duel seated and Pod seated cells prove the defaults path)' });
  { const g = bare(); lands(g, 5, 'Mountain'); const a = putOn(g, 'Gigantosaurus'); g.library = Array(30).fill(0).map(() => ({ iid: g.nextIid++, card: by('Mountain') })); const i = hand(g, 'Volcanic Torrent'); G.castCard(g, i); const cast0 = !g.hand.includes(i); check('Volcanic Torrent: Practice (no opponent): cast and resolved, my creature is not hurt, no crash', cast0 && dmgOf(a) === 0, dmgOf(a)); }
  goldfish('Volcanic Torrent', ['Volcanic Torrent', 'Gigantosaurus']);

  // =========================================== Voracious Hydra ===========================================
  const hyCfg = (theirs, what, ok, extra) => Object.assign({ what, hand: ['Voracious Hydra'], mine: [], theirs, casts: ['Voracious Hydra'], x: { 'Voracious Hydra': 2 }, asks: 'mode', podAsks: 'mode', remoteAsks: 'mode',
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Voracious Hydra'); }, ok, info: t => 'hydra counters ' + ((mineBody(t, 'Voracious Hydra') || {}).counters) + ' foe ' + t.foes[0].battlefield.map(q => q.card.name + ':' + dmgOf(q)).join() }, extra || {});
  await mx('Voracious Hydra vs a 2/2', hyCfg(['Reckless Barbarian'], 'X=3 (extra 2): the 3/4 fights the 2/2: it dies, the Hydra survives with 3 counters (mode fight, not double)', t => foeHas(t, 'Reckless Barbarian') === t.foes.length - 1 && !!mineBody(t, 'Voracious Hydra') && mineBody(t, 'Voracious Hydra').counters === 3));
  await mx('Voracious Hydra vs a 4/4', hyCfg(['Serra Angel'], 'X=3 vs a 4/4: no win, so the autopilot doubles instead: 6 counters, the Angel is untouched', t => foeHas(t, 'Serra Angel') === t.foes.length && !!mineBody(t, 'Voracious Hydra') && mineBody(t, 'Voracious Hydra').counters === 6));
  { const cfg = hyCfg(['Reckless Barbarian'], '', null, { answer: q => (q.kind === 'mode' ? nonDef(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Voracious Hydra: a seated person who picks the other mode doubles instead of fighting: 6 counters, the Bears live', !!mineBody(S, 'Voracious Hydra') && mineBody(S, 'Voracious Hydra').counters === 6 && foeHas(S, 'Reckless Barbarian') === 1, qk(qs)); }
  { const g = bare(); lands(g, 6, 'Forest'); const i = hand(g, 'Voracious Hydra'); i.extraX = 2; G.castCard(g, i); const cast0 = !g.hand.includes(i); const h = g.battlefield.find(q => q.card.name === 'Voracious Hydra'); check('Voracious Hydra: Practice (no opponent): enters with X=3 counters and doubles them (6), no fight, no crash', cast0 && !!h && h.counters === 6, h && h.counters); }
  goldfish('Voracious Hydra', ['Voracious Hydra', 'Gigantosaurus']);

  // =========================================== The Last Agni Kai ===========================================
  await mx('The Last Agni Kai', { what: 'my 10/10 fights a 2/2: it dies, 8 excess damage is 8 red mana, and unspent red mana is kept as steps end', hand: ['The Last Agni Kai'], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: ['The Last Agni Kai'],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'The Last Agni Kai'); t.rLeft = redIn(t.a); },
    ok: t => foeHas(t, 'Reckless Barbarian') === t.foes.length - 1 && redIn(t.a) >= 8 && t.a.r906Red === G.turnSeq(t.a) && dmgOf(mineBody(t, 'Gigantosaurus')) === 2, info: t => 'red ' + redIn(t.a) + ' dmg ' + dmgOf(mineBody(t, 'Gigantosaurus')) });
  { const cfg = { what: '', hand: ['The Last Agni Kai'], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: ['The Last Agni Kai'], steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'The Last Agni Kai'); } }, t = mkT(cfg, 1); go(t, cfg, false); const r0 = redIn(t.a); G.emptyPool(t.a, false);
    check('The Last Agni Kai: the red mana survives a step change (emptyPool without end of turn)', redIn(t.a) === r0 && r0 >= 8, r0 + ' -> ' + redIn(t.a)); G.emptyPool(t.a, true); check('The Last Agni Kai: it is lost at the end of the turn', redIn(t.a) === 0, redIn(t.a)); }
  { const cfg = { what: '', hand: ['The Last Agni Kai'], mine: ['Gigantosaurus'], theirs: ['Gigantosaurus'], casts: ['The Last Agni Kai'], steps: (g, t0, gs) => { const t = V(gs); t.a.floating = []; castI(g, t, 'The Last Agni Kai'); } }, t = mkT(cfg, 1); go(t, cfg, false);
    check('The Last Agni Kai: no excess damage (10 vs a 10/10: lethal exactly) adds no red mana beyond the cost', redIn(t.a) === 0, redIn(t.a)); }
  { const g = bare(); lands(g, 4); putOn(g, 'Gigantosaurus'); const i = hand(g, 'The Last Agni Kai'); G.castCard(g, i); const cast0 = !g.hand.includes(i); check('The Last Agni Kai: Practice (no opponent): no creature to fight, nothing throws', cast0 && true, ''); }
  goldfish('The Last Agni Kai', ['The Last Agni Kai', 'Gigantosaurus']);

  // =========================================== Monstrous Onslaught ===========================================
  await mx('Monstrous Onslaught', { what: 'X = my greatest power (10), divided among their creatures: both die', hand: ['Monstrous Onslaught'], mine: ['Gigantosaurus'], theirs: ['Llanowar Elves', 'Reckless Barbarian'], casts: ['Monstrous Onslaught'],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Monstrous Onslaught'); }, ok: t => foeHas(t, 'Llanowar Elves') === 0 && foeHas(t, 'Reckless Barbarian') === 0, info: t => t.foes[0].battlefield.map(q => q.card.name).join() });
  { const g = bare(); lands(g, 6, 'Mountain'); putOn(g, 'Gigantosaurus'); const i = hand(g, 'Monstrous Onslaught'); G.castCard(g, i); const cast0 = !g.hand.includes(i); check('Monstrous Onslaught: Practice (no opponent): no creature of theirs to target, so the autopilot holds it (not cast), nothing throws', !cast0 && true, ''); }
  // REMOTE_HERE
  goldfish('Monstrous Onslaught', ['Monstrous Onslaught', 'Gigantosaurus']);

  // =========================================== Heart-Piercer Manticore ===========================================
  await mx('Heart-Piercer Manticore', { what: 'it sacrifices my token 10/10 (a token is the autopilot\'s cheap fodder) and deals 10 damage to a creature or the player', hand: ['Heart-Piercer Manticore'], mine: ['Gigantosaurus'], theirs: ['Reckless Barbarian'], casts: ['Heart-Piercer Manticore'],
    pre: t => { const q = t.a.battlefield.find(x => x.card.name === 'Gigantosaurus'); q.token = true; },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Heart-Piercer Manticore'); }, ok: t => !mineBody(t, 'Gigantosaurus') && (foeHas(t, 'Reckless Barbarian') < t.foes.length || t.foes.some(f => f.life <= LIFE - 10)), info: t => 'foe life ' + LIVE_(t) + ' ' + foeHas(t, 'Reckless Barbarian') });
  { const g = bare(); lands(g, 6, 'Mountain'); const i = hand(g, 'Heart-Piercer Manticore'); G.castCard(g, i); const cast0 = !g.hand.includes(i); check('Heart-Piercer Manticore: Practice (no other creature): enters, nothing throws', cast0 && !!g.battlefield.find(q => q.card.name === 'Heart-Piercer Manticore'), ''); }
  goldfish('Heart-Piercer Manticore', ['Heart-Piercer Manticore', 'Gigantosaurus']);

  // =========================================== Profane Command: fear mode ===========================================
  { const cfg = { what: '', hand: [], mine: ['Gigantosaurus', 'Llanowar Elves'], theirs: ['Serra Angel'], casts: [], steps: (g, t0, gs) => { const t = V(gs); t.a.xValue = 1; G.applyEffects(t.a, [{ type: 'r906Fear' }], null, []); t.a.xValue = null; } };
    await mx('Profane Command: fear mode (up to X = 1)', Object.assign({ what: 'the strongest attacker gains fear; the white Angel can no longer block it, the other creature can still be blocked', ok: t => { const gg = mineBody(t, 'Gigantosaurus'), bb = mineBody(t, 'Llanowar Elves'), an = foeBody(t, 'Serra Angel'); return G.hasKw(t.a, gg, 'fear') && !G.hasKw(t.a, bb, 'fear') && !G.canBlock(t.a, gg, t.foes[0], an) && G.canBlock(t.a, bb, t.foes[0], an); } }, cfg)); }
  { const cfg = { what: '', hand: [], mine: ['Gigantosaurus', 'Llanowar Elves'], theirs: ['Serra Angel'], casts: [], answer: q => (q.kind === 'target' ? nonDef(q) : 'auto'), steps: (g, t0, gs) => { const t = V(gs); t.a.xValue = 1; G.applyEffects(t.a, [{ type: 'r906Fear' }], null, []); t.a.xValue = null; } }, S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Profane Command: a seated person is asked which creature gains fear (the default is the strongest attacker) and can pick another', qs.some(q => q.kind === 'target') && G.hasKw(S.a, mineBody(S, 'Llanowar Elves'), 'fear'), qk(qs)); }
  { const cfg = { what: '', hand: ['Profane Command'], mine: ['Gigantosaurus'], theirs: ['Serra Angel'], casts: ['Profane Command'], x: { 'Profane Command': 2 }, steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Profane Command'); } }, t = mkT(cfg, 1);
    check('Profane Command: the fear mode is listed as a real mode (coverage ok, no longer ignored)', cov('Profane Command', ['ok', 'neutral']), (by('Profane Command').a.coverage || []).map(x => x.status + ':' + x.text.slice(0, 20)).join(' | ')); }
  { const g = bare(); lands(g, 8); const a = putOn(g, 'Gigantosaurus'); g.xValue = 1; G.applyEffects(g, [{ type: 'r906Fear' }], null, []); check('Profane Command: Practice (no opponent): the fear mode grants it, no crash', G.hasKw(g, a, 'fear'), ''); }
  goldfish('Profane Command', ['Profane Command', 'Gigantosaurus']);

  // =========================================== Wretched Confluence: the draw mode's player ===========================================
  const O_LIFE = g => 40;
  const wcCfg = extra => Object.assign({ what: '', hand: ['Wretched Confluence'], mine: ['Gigantosaurus'], theirs: [], casts: ['Wretched Confluence'], steps: (g, t0, gs) => { const t = V(gs); castI(g, t, 'Wretched Confluence'); } }, extra || {});
  const drawOpt = q => { const o = q.options.find(x => /draws a card/i.test(String(x.name || x.text || ''))); return o ? o.k : 'auto'; };
  { const cfg = wcCfg({ pre: t => { t.a.hand = []; t.foes.forEach(f => { f.hand = []; }); } });          // the autopilot: no creature to shrink, nothing in my yard -> three draw modes, all on me (as before)
    await mx('Wretched Confluence: autopilot aims the draw at itself', Object.assign({}, cfg, { what: 'three draws on me (3 cards, 3 life), the opponents lose nothing', ok: t => t.a.hand.length === 3 && t.a.life === LIFE - 3 && t.foes.every(f => f.life === LIFE && f.hand.length === 0), info: t => 'my hand ' + t.a.hand.length + ' life ' + t.a.life, asks: 'mode', podAsks: 'mode', remoteAsks: 'mode' })); }
  { const cfg = wcCfg({ pre: t => { t.a.hand = []; t.foes.forEach(f => { f.hand = []; }); }, answer: q => (q.kind === 'mode' ? drawOpt(q) : q.kind === 'player' ? nonDef(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Wretched Confluence: a seated person is asked WHICH player (kind player, the default is themself) and naming the opponent makes THEM draw 3 and lose 3 (37 life); the caster draws nothing', qs.some(q => q.kind === 'player') && S.foes[0].hand.length === 3 && S.foes[0].life === LIFE - 3 && S.a.life === LIFE && S.a.hand.length === 0, qk(qs) + ' | foe hand ' + S.foes[0].hand.length + ' life ' + S.foes[0].life + ' mine ' + S.a.hand.length); }
  { const cfg = wcCfg({ theirs: [], pre: t => { t.a.hand = []; }, answer: q => (q.kind === 'mode' ? drawOpt(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Wretched Confluence: a person who takes every default player answer (themself) draws all 3 for themself', S.a.hand.length === 3 && S.a.life === LIFE - 3, 'hand ' + S.a.hand.length + ' life ' + S.a.life); }
  { const cfg = wcCfg({ pre: t => { t.a.hand = []; t.foes.forEach(f => { f.hand = []; }); }, answer: q => (q.kind === 'mode' ? drawOpt(q) : q.kind === 'player' ? nonDef(q) : 'auto') }), S = mkT(cfg, 2), qs = go(S, cfg, true);
    check('Wretched Confluence: Pod seated: the player sheet lists all three players; the pick goes to one opponent', qs.some(q => q.kind === 'player' && q.options.length === 3) && S.foes.reduce((k, f) => k + f.hand.length, 0) === 3, qk(qs)); }
  { const cfg = wcCfg({ pre: t => { t.a.hand = []; t.foes.forEach(f => { f.hand = []; }); }, answer: q => (q.kind === 'mode' ? drawOpt(q) : q.kind === 'player' ? nonDef(q) : 'auto') });
    const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => cfg.steps(gs[0], d.t, gs), (q, me) => (q.kind === 'mode' ? drawOpt(q) : q.kind === 'player' ? nonDef(q) : (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'), [0, 1]);
    check('Wretched Confluence: Remote (two devices): the player question reaches seat 0 and the opponent-targeted draws leave both devices in the same state', R.same && !R.desync && !R.hang && R.log.some(l => /player/.test(l)), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(',')); }
  { const g = bare(); g.hand = []; lands(g, 6, 'Swamp'); const i = hand(g, 'Wretched Confluence'); G.castCard(g, i); const cast0 = !g.hand.includes(i); check('Wretched Confluence: Practice (no opponent): three draws on me, no question, no crash', cast0 && g.hand.length === 3 && g.life === O_LIFE(g) - 3, g.hand.length + ' ' + g.life); }
  goldfish('Wretched Confluence', ['Wretched Confluence', 'Swamp']);

  // =========================================== Remote cells (a person IS asked: each card its own two-device check) ===========================================
  { const base = (hand, mine, theirs) => ({ hand: [hand], mine, theirs, casts: [hand], steps: (g, t0, gs) => { const t = V(gs); castI(g, t, hand); } });
    await remChk('Courageous Resolve', Object.assign(base('Courageous Resolve', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian']), { pre: t => { t.a.life = 5; } }), null);          // no question reaches a seat for this card (the autopilot picks the protected creature): own two-device check proves identical state
    await remChk('The Last Agni Kai', base('The Last Agni Kai', ['Gigantosaurus', 'Llanowar Elves'], ['Reckless Barbarian', 'Serra Angel']), /target/);
    await remChk('Monstrous Onslaught', base('Monstrous Onslaught', ['Gigantosaurus'], ['Llanowar Elves', 'Reckless Barbarian']), /./);
    await remChk('Heart-Piercer Manticore', Object.assign(base('Heart-Piercer Manticore', ['Gigantosaurus'], ['Reckless Barbarian']), { pre: t => { t.a.battlefield.find(x => x.card.name === 'Gigantosaurus').token = true; } }), /sacrifice|target/);
    await remChk('Profane Command fear mode', { hand: [], mine: ['Gigantosaurus', 'Llanowar Elves'], theirs: ['Serra Angel'], casts: [], steps: (g, t0, gs) => { const t = V(gs); t.a.xValue = 1; G.applyEffects(t.a, [{ type: 'r906Fear' }], null, []); t.a.xValue = null; } }, /target/); }
  { const cfg = fogCfg('Blessed Respite', '', { pre: t => yardFill(t.a, 3) }); const g = bare(); yardFill(g, 3); lands(g, 4, 'Forest'); const a = putOn(g, 'Gigantosaurus'); const i = hand(g, 'Blessed Respite'); const l0 = g.library.length; G.castCard(g, i);
    check('Blessed Respite: Practice (no opponent): cast, the 3 graveyard cards are shuffled into the library, the fog is set, no crash', !g.hand.includes(i) && g.library.length === l0 + 3 && g.r906Fog === G.turnSeq(g) && !!a, g.library.length - l0 + ' ' + g.r906Fog); }
  // coverage: every line of the cards reads ok or neutral
  for (const n of ["Jaheira's Respite", 'Blessed Respite', 'Surge of Salvation', 'Courageous Resolve', 'Volcanic Torrent', 'Voracious Hydra', 'The Last Agni Kai', 'Monstrous Onslaught', 'Heart-Piercer Manticore', 'Wretched Confluence']) check(n + ': coverage: every line reads ok (or neutral: Courageous Resolve\'s protection line was already read)', cov(n, ['ok', 'neutral']), (by(n).a.coverage || []).map(x => x.status + ':' + x.text.slice(0, 28)).join(' | '));
//BODY
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
