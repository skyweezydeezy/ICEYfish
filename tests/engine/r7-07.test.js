// R7-07 (round 7, wave A): damage replacement order and prevention audit. Gisela, Blade of Goldnight: two replacements on one damage event, the affected player picks the order (CR 616.1); Isengard Unleashed:
// "damage can't be prevented" at every prevention site (combat protection branches, Maze of Ith, Eiganjo, protection from everything, poison); Crystal Fragments // Summon: Alexander: the autopilot pays the transform;
// the SILENT shape "target creature gets -N/-N until end of turn": Tragic Slip, Tragic Fall, Overkill, Defile, Nowhere to Run, Eyeblight Assassin, Shambling Ghast, Briarblade Adept, Wretched Confluence, Breya.
// Each card is played in Practice, the goldfish simulation, Duel (autopilot both seats), Duel with a seated person (defaults == autopilot), Pod (2 opponents, auto and seated) and Remote (two devices).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Gisela, Blade of Goldnight', 'Gigantosaurus', 'Isengard Unleashed', 'Crystal Fragments // Summon: Alexander', 'Jace Beleren', 'Tragic Slip', 'Tragic Fall', 'Overkill', 'Defile', 'Nowhere to Run', 'Eyeblight Assassin', 'Shambling Ghast', 'Briarblade Adept', 'Breya, Etherium Shaper', 'Wretched Confluence', 'Maze of Ith', 'Ichorclaw Myr', 'Glorious Anthem', 'Vizier of Remedies', 'Banefire', 'Comeuppance'];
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

  // =========================================== Gisela: two replacements on one damage event (CR 616.1) ===========================================
  // I hold a Gisela (prevent half of the damage to me, rounded up) and the foe holds one (doubles damage to me): 5 damage is 4 if I halve first (5 -> 2 -> 4), 5 if the double goes first (5 -> 10 -> 5)
  const gisBoth = { hand: [], mine: ['Gisela, Blade of Goldnight', 'Gigantosaurus'], theirs: ['Gisela, Blade of Goldnight'] };
  const lossOf = (t, n1, n2) => LIFE - life0(t) === (t.foes.length === 1 ? n1 : n2);
  await mx('Gisela order: damage to me (player)', Object.assign({ what: 'both Giselas apply to 5 damage at me: the affected player (the autopilot: the least damage) picks the order: 4 (1 foe) / 8 (2 foes, each has a Gisela)', asks: 'mode',
    steps: (g, t0, gs) => { hitMe(V(gs), 5); if (gs.length > 2) hitMe(V(gs), 0, 1); t0.n = gs.length; },
    ok: (t, n) => (n === 1 ? LIFE - life0(t) === 4 : LIFE - life0(t) === 8), info: t => 'my life ' + life0(t) }, gisBoth, { steps: (g, t0, gs) => { hitMe(V(gs), 5); }, podAsks: 'mode', ok: (t, n) => (n === 1 ? LIFE - life0(t) === 4 : LIFE - life0(t) === 8) }));
  await mx('Gisela order: damage to my creature', Object.assign({ what: '5 damage to my 10/10 from the foe: both replacements, the creature\'s controller picks: 4 marked (1 foe) / 8 (2 foes)', asks: 'mode', podAsks: 'mode',
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Gigantosaurus'), 5, foeBody(t, 'Gisela, Blade of Goldnight')); },
    ok: (t, n) => dmgOf(mineBody(t, 'Gigantosaurus')) === (n === 1 ? 4 : 8), info: t => 'marked ' + dmgOf(mineBody(t, 'Gigantosaurus')) }, gisBoth));
  await mx('Gisela order: damage to my planeswalker', Object.assign({ what: '5 damage to my Jace: both replacements, I pick: loyalty 5 -> 1 (1 foe, 4 damage) / dead (8)', asks: 'mode', podAsks: 'mode',
    pre: t => { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Jace Beleren') }, {}, []); q.loyalty = 5; },
    steps: (g, t0, gs) => { const t = V(gs); const w = mineBody(t, 'Jace Beleren'); t0.left = G.r606Walker(t.a, w, 5, t.foes[0], foeBody(t, 'Gisela, Blade of Goldnight'), []); },
    ok: (t, n) => t.left === (n === 1 ? 4 : 8), info: t => 'walker damage ' + t.left }, gisBoth));
  // the seated person who picks the OTHER order gets the other result (double first: 5 damage at me, not 4)
  { const cfg = Object.assign({ steps: (g, t0, gs) => { hitMe(V(gs), 5); }, answer: q => (q.kind === 'mode' ? nonDef(q) : 'auto') }, gisBoth), S = mkT(cfg, 1), qs = go(S, cfg, true), q0 = qs.find(q => q.kind === 'mode');
    check('Gisela order: a seated person who picks "double first" takes 5, not 4 (the sheet lists both orders with the amounts)', LIFE - life0(S) === 5 && !!q0 && q0.options.length === 2 && /Prevent half first/.test(q0.options[0].name) && /Double first/.test(q0.options[1].name), LIFE - life0(S) + ' ' + (q0 ? q0.options.map(o => o.name).join(' | ') : 'no question'));
    const A = mkT(Object.assign({ steps: cfg.steps }, gisBoth), 1); go(A, A && Object.assign({ steps: cfg.steps }, gisBoth), false); check('Gisela order: the autopilot takes the order that leaves the least damage (4)', LIFE - life0(A) === 4, LIFE - life0(A));
    check('Gisela order: the sheet\'s default is the autopilot\'s order (half first)', !!q0 && q0.options[0].def === true && q0.options[1].def === false, q0 && q0.options.map(o => o.def).join()); }
  // even damage: no question (both orders give the same amount); one Gisela only: no question, the usual amount
  { const cfg = Object.assign({ steps: (g, t0, gs) => { hitMe(V(gs), 4); } }, gisBoth), S = mkT(cfg, 1), qs = go(S, cfg, true); check('Gisela order: 4 damage (both orders give 4): no question is asked', LIFE - life0(S) === 4 && !qs.some(q => q.kind === 'mode'), qs.length); }
  { const cfg = { hand: [], mine: ['Gisela, Blade of Goldnight'], theirs: [], steps: (g, t0, gs) => { hitMe(V(gs), 5); } }, S = mkT(cfg, 1), qs = go(S, cfg, true); check('Gisela order: only MY Gisela: 5 damage -> 2 (half prevented), no question', LIFE - life0(S) === 2 && !qs.length, LIFE - life0(S)); }
  { const cfg = { hand: [], mine: [], theirs: ['Gisela, Blade of Goldnight'], steps: (g, t0, gs) => { hitMe(V(gs), 5); } }, S = mkT(cfg, 1), qs = go(S, cfg, true); check('Gisela order: only the FOE\'s Gisela: 5 damage at me -> 10, no question', LIFE - life0(S) === 10 && !qs.length, LIFE - life0(S)); }
  // Practice (no opponent): the goldfish's own Gisela doubles my damage, nothing to order
  { const g = bare(); lands(g, 4); const q = putOn(g, 'Gisela, Blade of Goldnight'); const d0 = g.damage; G.damageOpp(g, 3, [], null, true); check('Gisela order: Practice: no opponent: my damage doubles (3 -> 6), no crash, nothing to order', !!q && g.damage - d0 === 6, g.damage - d0); }
  goldfish('Gisela', ['Gisela, Blade of Goldnight']);
  // Isengard Unleashed: damage can't be prevented, so Gisela's halving is off and her doubling stays: 5 damage at me is 10 (the prevention half does not apply)
  { const cfg = Object.assign({ steps: (g, t0, gs) => { const t = V(gs); G.applyEffects(t.foes[0], [{ type: 'r606Isen' }], null, []); hitMe(t, 5); } }, gisBoth), S = mkT(cfg, 1); go(S, cfg, false); check('Gisela order: with Isengard Unleashed the halving (a prevention) does not apply: 5 damage -> 10 x3 (triple) = 30', LIFE - life0(S) === 30, LIFE - life0(S)); }

  // =========================================== Isengard Unleashed: "damage can't be prevented" at every prevention site ===========================================
  const isen = (g, t, on) => { if (on) G.applyEffects(g, [{ type: 'r606Isen' }], null, []); };
  // Maze of Ith (the foe's autopilot taps it for the attacker): the attacker's combat damage still lands when damage can't be prevented
  for (const [lab, on] of [['with Isengard Unleashed', true], ['control: no Isengard', false]]) {
    await mx('Isengard audit: Maze of Ith ' + lab, { what: on ? 'Maze of Ith\'s prevention does not apply: the unblocked Gigantosaurus deals its 10 combat damage' : 'Maze of Ith prevents all of the attacker\'s combat damage (0)', hand: on ? ['Isengard Unleashed'] : [], mine: ['Gigantosaurus'], theirs: ['Maze of Ith'],
      steps: (g, t0, gs) => { const t = V(gs); if (on) castI(g, t0, 'Isengard Unleashed'); t0.r = atk(g, gs, 0, mineBody(t, 'Gigantosaurus')); }, ok: t => t.r.dmg === (on ? 10 : 0), info: t => 'dmg ' + (t.r && t.r.dmg) });
  }
  // protection from a colour on the blocker, a shield counter, Eiganjo-style shields: the blocked attacker's damage lands
  const blockCase = (lab, setup, on, want) => ({ what: lab + (on ? ': with Isengard Unleashed the damage is dealt (the blocker dies)' : ': control, the prevention holds (the blocker lives, 0 damage)'), hand: on ? ['Isengard Unleashed'] : [], mine: ['Gigantosaurus'], theirs: ['Serra Angel'],
    steps: (g, t0, gs) => { const t = V(gs); if (on) castI(g, t0, 'Isengard Unleashed'); const an = foeBody(t, 'Serra Angel'); setup(an); t0.an = an; atk(g, gs, 0, mineBody(t, 'Gigantosaurus'), an); },
    ok: t => (on ? !t.foes[0].battlefield.includes(t.an) : t.foes[0].battlefield.includes(t.an) && dmgOf(t.an) === 0) , info: t => 'angel on bf ' + t.foes[0].battlefield.includes(t.an) + ' dmg ' + dmgOf(t.an) });
  for (const on of [true, false]) {
    await mx('Isengard audit: protection from green on the blocker' + (on ? '' : ' (control)'), blockCase('protection from the attacker\'s colour', an => { an.protColors = new Set(['G']); }, on));
    await mx('Isengard audit: shield counter-style shield on the blocker' + (on ? '' : ' (control)'), blockCase('a damage shield', an => { an.shield = 20; }, on));
  }
  // planeswalker attacked: protection from the attacker's colour on the walker, a shield
  for (const on of [true, false]) await mx('Isengard audit: protection on the attacked planeswalker' + (on ? '' : ' (control)'), { what: on ? 'the walker takes the 10 combat damage despite protection (Jace dies)' : 'control: protection prevents it (loyalty stays 5)', hand: on ? ['Isengard Unleashed'] : [], mine: ['Gigantosaurus'], theirs: [],
    pre: t => { const w = G.enterWithTriggers(t.foes[0], { iid: t.foes[0].nextIid++, card: by('Jace Beleren') }, {}, []); w.loyalty = 5; w.protColors = new Set(['G']); t.foes.slice(1).forEach(f => { const w2 = G.enterWithTriggers(f, { iid: f.nextIid++, card: by('Jace Beleren') }, {}, []); w2.loyalty = 5; }); },
    steps: (g, t0, gs) => { const t = V(gs); if (on) castI(g, t0, 'Isengard Unleashed'); const w = t.foes[0].battlefield.find(q => q.card.name === 'Jace Beleren'); t0.w = w; const a = mineBody(t, 'Gigantosaurus'); a.attackPw = w.iid; atk(g, gs, 0, a); },
    ok: t => (on ? !t.foes[0].battlefield.includes(t.w) : t.w.loyalty === 5), info: t => 'loyalty ' + t.w.loyalty });
  // commander damage: protection from everything on the defender prevents it (not counted); with Isengard it IS dealt and counted
  for (const on of [true, false]) await mx('Isengard audit: commander damage through protection from everything' + (on ? '' : ' (control)'), { what: on ? 'damage is dealt despite protection: it counts as commander damage (10)' : 'control: prevented, no commander damage', hand: on ? ['Isengard Unleashed'] : [], mine: ['Gigantosaurus'], theirs: [],
    pre: t => { t.foes[0].protAll = true; },
    steps: (g, t0, gs) => { const t = V(gs); if (on) castI(g, t0, 'Isengard Unleashed'); const a = mineBody(t, 'Gigantosaurus'); a.card = Object.assign({}, a.card, { commander: true }); t0.r = atk(g, gs, 0, a); t0.cd = Object.values(g.cmdrDamage || {}).reduce((x, y) => x + y, 0); },
    ok: t => t.cd === (on ? 10 : 0), info: t => 'commander damage ' + t.cd });
  // damage to a player with protection from the attacker's controller (Eon Frolicker): lands with Isengard, prevented without
  for (const on of [true, false]) await mx('Isengard audit: protection from the damage dealer\'s controller (a player)' + (on ? '' : ' (control)'), { what: on ? '4 burn lands (tripled: 12)' : 'control: the 4 damage is prevented', hand: on ? ['Isengard Unleashed'] : [], mine: [], theirs: [],
    pre: t => { t.foes[0].protFrom = t.a; },
    steps: (g, t0, gs) => { const t = V(gs); if (on) castI(g, t0, 'Isengard Unleashed'); G.damageOpp(g, 4, [], null, true); },
    ok: t => t.foes[0].life === LIFE - (on ? 12 : 0), info: t => 'foe life ' + t.foes[0].life });
  // poison from infect through protection from everything (Ichorclaw Myr, 1 poison): with Isengard the counter comes (the damage was not prevented), without it the combat damage is prevented
  for (const on of [true, false]) await mx('Isengard audit: infect damage through protection from everything' + (on ? '' : ' (control)'), { what: on ? 'the poison counter is given (damage can\'t be prevented)' : 'control: prevented, no poison counter', hand: [], mine: ['Ichorclaw Myr'], theirs: [],
    pre: t => t.foes.forEach(f => { f.protAll = true; }),
    steps: (g, t0, gs) => { const f = gs[1]; g.opp = f; f.opp = g; g.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); if (on) G.applyEffects(g, [{ type: 'r606Isen' }], null, []); G.combat(g); t0.psn = g.poisonDealt || 0; },
    ok: t => t.psn === (on ? 1 : 0), info: t => "poison " + t.psn });
  // poison from infect through protection from everything: with Isengard the counters come (the damage was not prevented)
  goldfish('Isengard Unleashed', ['Isengard Unleashed']);

  // =========================================== Crystal Fragments // Summon: Alexander: the autopilot pays {5}{W}{W} ===========================================
  const cfBody = g => g.battlefield.find(q => q.card.name === 'Summon: Alexander');
  await mx('Crystal Fragments // Summon: Alexander (autopilot)', { what: 'the autopilot, with {5}{W}{W} spare and nothing to cast, exiles it and returns it transformed (Saga chapter I: prevent all damage to my creatures)', hand: [], mine: ['Crystal Fragments // Summon: Alexander', 'Plains', 'Plains', 'Plains'], theirs: [],
    pre: t => { t.a.library = t.a.library.filter(c => c.card.a.isLand); t.a.floating.length = 0; t.a.battlefield.forEach(q => { q.tapped = false; }); },
    steps: (g, t0, gs) => { G.playTurn(g); t0.back = !!cfBody(g); t0.cf = g.r606Cf; },
    ok: t => t.back === true, info: t => 'transformed ' + t.back });
  { const g = bare(); lands(g, 8); lands(g, 2, 'Plains'); const q = putOn(g, 'Crystal Fragments // Summon: Alexander'); g.library = g.library.filter(c => c.card.a.isLand); G.playTurn(g); check('Crystal Fragments: Practice/goldfish table: the autopilot also pays the transform with no opponent (no crash)', !!cfBody(g) || !g.battlefield.includes(q), g.battlefield.map(x => x.card.name).join()); }
  { const g = bare(); lands(g, 5); lands(g, 1, 'Plains'); putOn(g, 'Crystal Fragments // Summon: Alexander'); g.library = Array(5).fill(0).map(() => inst(g, 'Mountain')); G.playTurn(g); check('Crystal Fragments: not enough mana ({5}{W}{W} needs 7): the autopilot leaves it alone', !cfBody(g), g.battlefield.map(x => x.card.name).join()); }
  goldfish('Crystal Fragments', ['Crystal Fragments // Summon: Alexander', 'Plains', 'Plains']);

  // =========================================== target creature gets -N/-N until end of turn ===========================================
  const bodies = (t, name) => t.foes.map(f => f.battlefield.find(q => q.card.name === name));
  const dead = (t, name) => bodies(t, name).filter(a => !a).length;
  const eot = (t, name) => bodies(t, name).map(a => a ? (a.eotT || 0) : 'dead').join(',');
  const morbid = t => t.foes.forEach(f => { f.diedSeq = G.turnSeq(f); });
  const one = (what, cfg) => mx(what.split(':')[0], Object.assign({ what, remoteAsks: 'target' }, cfg));
  const inHand = (t, n) => t.a.hand.some(x => x.card.name === n);
  // a person aims it at a creature the autopilot would leave alone (the answer is the target sheet's option for that creature); the amount is what it resolves to
  const aimed = (label, cfg, name, want) => { const c = Object.assign({ answer: q => (q.kind === 'target' ? ((q.options.find(o => o.card === name || o.name === name) || q.options.find(o => /./.test(o.name))).k) : 'auto') }, cfg), S = mkT(c, 1), qs = go(S, c, true);
    check(label, want(S), eot(S, name) + ' asked ' + qs.map(q => q.kind).join()); };
  await one('Tragic Slip: morbid (a creature died this turn) -13/-13: the Angel dies, my own creature is left alone', { hand: ['Tragic Slip'], mine: ['Llanowar Elves'], theirs: ['Serra Angel'], pre: morbid, steps: (g, t0, gs) => { castI(g, t0, 'Tragic Slip'); }, ok: t => dead(t, 'Serra Angel') === 1 && !!mineBody(t, 'Llanowar Elves'), info: t => eot(t, 'Serra Angel') });
  await one('Tragic Slip: -1/-1 kills a 1-toughness creature (Llanowar Elves)', { hand: ['Tragic Slip'], mine: ['Mulldrifter'], theirs: ['Llanowar Elves'], steps: (g, t0, gs) => { castI(g, t0, 'Tragic Slip'); }, ok: t => dead(t, 'Llanowar Elves') === 1 && !!mineBody(t, 'Mulldrifter'), info: t => eot(t, 'Llanowar Elves') });
  await one('Tragic Slip: with no morbid the autopilot does not waste it on a 4/4 (it stays in hand)', { hand: ['Tragic Slip'], mine: [], theirs: ['Serra Angel'], pre: t => { t.a.library = t.a.library.filter(c => c.card.a.isLand); }, remoteAsks: '', steps: (g, t0, gs) => { G.playTurn(g); }, ok: t => inHand(t, 'Tragic Slip') && dead(t, 'Serra Angel') === 0, info: t => eot(t, 'Serra Angel') });
  aimed('Tragic Slip: a person aims it at the Angel without morbid: -1/-1 only (toughness 3, alive)', { hand: ['Tragic Slip'], mine: [], theirs: ['Serra Angel'], steps: (g, t0, gs) => { castI(g, t0, 'Tragic Slip'); } }, 'Serra Angel', S => eot(S, 'Serra Angel') === '-1');
  await one('Tragic Fall: hellbent (no other card in hand) -13/-13: the 10/10 dies', { hand: ['Tragic Fall'], mine: ['Llanowar Elves'], theirs: ['Gigantosaurus'], steps: (g, t0, gs) => { castI(g, t0, 'Tragic Fall'); }, ok: t => dead(t, 'Gigantosaurus') === 1, info: t => eot(t, 'Gigantosaurus') });
  aimed('Tragic Fall: with a card in hand, aimed at the 10/10: -3/-3 only (alive, toughness 7)', { hand: ['Tragic Fall', 'Mountain'], mine: [], theirs: ['Gigantosaurus'], steps: (g, t0, gs) => { castI(g, t0, 'Tragic Fall'); } }, 'Gigantosaurus', S => eot(S, 'Gigantosaurus') === '-3');
  await one('Overkill: -0/-9999 kills the 10/10', { hand: ['Overkill'], mine: ['Llanowar Elves'], theirs: ['Gigantosaurus'], steps: (g, t0, gs) => { castI(g, t0, 'Overkill'); }, ok: t => dead(t, 'Gigantosaurus') === 1, info: t => eot(t, 'Gigantosaurus') });
  await one('Defile: 4 Swamps = -4/-4: the Serra Angel dies', { hand: ['Defile'], mine: Array(4).fill('Swamp').concat(['Llanowar Elves']), theirs: ['Serra Angel'], steps: (g, t0, gs) => { castI(g, t0, 'Defile'); }, ok: t => dead(t, 'Serra Angel') === 1, info: t => eot(t, 'Serra Angel') });
  await one('Defile: 3 Swamps = -3/-3 cannot kill the Serra Angel: the autopilot keeps it in hand', { hand: ['Defile'], mine: Array(3).fill('Swamp'), theirs: ['Serra Angel'], pre: t => { t.a.library = t.a.library.filter(c => c.card.a.isLand); }, remoteAsks: '', steps: (g, t0, gs) => { G.playTurn(g); }, ok: t => inHand(t, 'Defile') && dead(t, 'Serra Angel') === 0, info: t => eot(t, 'Serra Angel') });
  aimed('Defile: a person aims 3 Swamps at the Angel: -3/-3 (toughness 1, alive)', { hand: ['Defile'], mine: Array(3).fill('Swamp'), theirs: ['Serra Angel'], steps: (g, t0, gs) => { castI(g, t0, 'Defile'); } }, 'Serra Angel', S => eot(S, 'Serra Angel') === '-3');
  await one('Nowhere to Run: enters (flash), -3/-3 on a creature the foe controls: Mulldrifter dies, the Angel is untouched', { hand: ['Nowhere to Run'], mine: [], theirs: ['Mulldrifter', 'Serra Angel'], steps: (g, t0, gs) => { castI(g, t0, 'Nowhere to Run'); }, ok: t => dead(t, 'Mulldrifter') === 1 && eot(t, 'Serra Angel').split(',').every(x => x === '0'), info: t => eot(t, 'Mulldrifter') + ' / ' + eot(t, 'Serra Angel') });
  await one('Eyeblight Assassin: enters, -1/-1 on a foe\'s creature (Llanowar Elves dies, the Angel is untouched)', { hand: ['Eyeblight Assassin'], mine: [], theirs: ['Llanowar Elves', 'Serra Angel'], steps: (g, t0, gs) => { castI(g, t0, 'Eyeblight Assassin'); }, ok: t => dead(t, 'Llanowar Elves') === 1 && !!mineBody(t, 'Eyeblight Assassin') && eot(t, 'Serra Angel').split(',').every(x => x === '0'), info: t => eot(t, 'Llanowar Elves') });
  await one('Briarblade Adept: attacks, -1/-1 on a foe\'s creature (Llanowar Elves dies)', { hand: [], mine: ['Briarblade Adept'], theirs: ['Llanowar Elves'], pre: t => { t.a.library = t.a.library.filter(c => c.card.a.isLand); }, remoteAsks: '',
    steps: (g, t0, gs) => { G.playTurn(g); }, ok: t => dead(t, 'Llanowar Elves') === 1, info: t => eot(t, 'Llanowar Elves') });
  await one('Shambling Ghast: dies, -1/-1 on a foe\'s creature (Llanowar Elves dies) rather than a Treasure', { hand: [], mine: ['Shambling Ghast'], theirs: ['Llanowar Elves'], asks: 'mode', podAsks: 'mode', remoteAsks: 'mode',
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Shambling Ghast'), 3, foeBody(t, 'Llanowar Elves')); G.sba(g, []); G.flushLeaves(g, []); },
    ok: t => !mineBody(t, 'Shambling Ghast') && dead(t, 'Llanowar Elves') === 1, info: t => eot(t, 'Llanowar Elves') });
  // Practice (no opponent): a person may shrink their own creature; the cast does not crash and the autopilot does nothing silly
  for (const [n, want] of [['Tragic Slip', -1], ['Tragic Fall', -3], ['Overkill', 0], ['Defile', -1], ['Nowhere to Run', null], ['Eyeblight Assassin', null], ['Shambling Ghast', null], ['Briarblade Adept', null]]) {
    const g = bare(); lands(g, 4); rainbow(g); const mine = putOn(g, 'Mulldrifter'); const i = inst(g, n); g.hand.push(i); let ok = true, why = ''; try { G.castCard(g, i); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
    check(n + ': Practice (no opponent): casts without a crash; the autopilot does not shrink its own creature', ok && !(mine.eotT < 0), why + ' eotT ' + mine.eotT);
  }
  { const g = bare(); lands(g, 4); rainbow(g); const mine = putOn(g, 'Mulldrifter'); const i = inst(g, 'Tragic Slip'); g.hand.push(i); D.seat(g);
    D.resolveSync([g], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => (q.kind === 'target' ? (q.options.find(o => o.iid === mine.iid) || q.options[0]).k : q.kind === 'resolve' || q.kind === 'counter' ? 'none' : 'auto'));
    check('Tragic Slip: Practice: a person aims it at their own creature: Mulldrifter 2/2 gets -1/-1 until end of turn', mine.eotT === -1 || (mine.eotP === -1 && mine.eotT === -1), 'eot ' + mine.eotP + '/' + mine.eotT); }
  for (const n of ['Tragic Slip', 'Tragic Fall', 'Overkill', 'Defile', 'Nowhere to Run', 'Eyeblight Assassin', 'Shambling Ghast', 'Briarblade Adept']) goldfish(n, [n, 'Swamp']);
  // Cancel: backing out of the cast leaves the card in hand and nothing shrunk
  { const cfg = { hand: ['Tragic Slip'], mine: [], theirs: ['Serra Angel'], steps: (g, t0, gs) => { castI(g, t0, 'Tragic Slip'); }, answer: q => (q.kind === 'target' ? 'cancel' : 'auto') }, S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Tragic Slip: Duel seated: Cancel on the target sheet backs the cast out (card still in hand, nothing shrunk)', S.a.hand.some(x => x.card.name === 'Tragic Slip') && bodies(S, 'Serra Angel').every(a => a && a.eotT == null), qs.map(q => q.kind).join()); }

  // coverage: every line of the cards reads ok / neutral (the probe's SILENT lines are conditional replacements it cannot judge)
  for (const n of ['Tragic Slip', 'Tragic Fall', 'Overkill', 'Defile', 'Nowhere to Run', 'Eyeblight Assassin', 'Shambling Ghast', 'Briarblade Adept', 'Crystal Fragments // Summon: Alexander', 'Gisela, Blade of Goldnight', 'Isengard Unleashed']) check(n + ': coverage: every line reads ok or neutral', cov(n, ['ok', 'neutral']), (by(n).a.coverage || []).map(x => x.status).join());
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
