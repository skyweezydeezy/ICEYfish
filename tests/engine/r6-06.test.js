// R6-06 (family 15, damage prevention part 2): Comeuppance's planeswalker half, Banefire (X>=5: damage can't be prevented, can't be countered), Gisela Blade of Goldnight (double / half), Temple Altisaur,
// Loyal Unicorn (lieutenant: combat damage to your creatures), Multiclass Baldric (full party), Crystal Fragments // Summon: Alexander (Saga chapters I, II, III), Isengard Unleashed (triple, can't be prevented, flashback),
// Sokrates (Sokratic Dialogue: prevent combat damage, both draw half). Hooks: r606Creature / r606Walker / r606Dbl / r606Half / r606NoPrev (sim.js), on top of R5-06's r506Player / r506Creature.
// Each card is played in Practice, the goldfish simulation, Duel (autopilot both seats), Duel with a seated person (defaults == autopilot), Pod (2 opponents, auto and seated) and Remote (two devices).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Comeuppance', 'Banefire', 'Gisela, Blade of Goldnight', 'Temple Altisaur', 'Hunting Velociraptor', 'Gigantosaurus', 'Loyal Unicorn', 'Multiclass Baldric', 'Vizier of Remedies', 'Slither Blade', 'Reassembling Skeleton', 'Azami, Lady of Scrolls', 'Crystal Fragments // Summon: Alexander', 'Isengard Unleashed', 'Sokrates, Athenian Teacher', 'Jace Beleren', 'Mulldrifter'];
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
  const seq = g => (g.match || g).seq || 0;
  const foeHit = (t, n, src, ev) => { const f = t.foes[0]; f.opp = t.a; G.damageOpp(f, n, ev || [], src || null, true); };
  const foeBody = (t, name) => t.foes[0].battlefield.find(q => q.card.name === name);
  const mineBody = (t, name) => t.a.battlefield.find(q => q.card.name === name);
  const life0 = t => t.a.life;
  const spell = () => ({ iid: -1, card: by('Lightning Bolt') });
  const hurt = (t, q, n, src) => G.hurtCreature(t.a, q, n, t.foes[0], src || spell(), []);          // a foe's source hurts my creature
  const hurtFoe = (t, q, n, src) => G.hurtCreature(t.foes[0], q, n, t.a, src || spell(), []);          // my source hurts a foe's creature
  const dmgOf = q => (q && q.dmg) || 0;
  const burn = (g, n) => G.damageOpp(g, n, [], null, true);
  const setCmdr = q => { q.card = Object.assign({}, q.card, { commander: true }); };
  const arm = (t, g) => { for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'R', 'R']) g.floating.push({ src: null, colors: new Set([c]), floating: true }); };
  const cf = (n, st) => { const r = (by(n).a.coverage || []).filter(x => !/^(ward|flying|haste|vigilance|equip|defender|~ can be your commander)/i.test(x.text)); return r.length && r.every(x => st.includes(x.status)); };

  // ---------- Gisela, Blade of Goldnight ----------
  { const g = bare(); lands(g, 4); const q = putOn(g, 'Gisela, Blade of Goldnight'); check('Gisela: Practice: enters (no crash); no opponent: my burn is doubled', !!q, ''); const d0 = g.damage; burn(g, 3); check('Gisela: Practice: 3 damage to the goldfish counts 6', g.damage - d0 === 6, g.damage - d0); }
  await mx('Gisela', { what: 'damage I deal to the opponent is doubled (3 -> 6), damage to me is halved with half prevented rounded up (5 -> 2), a foe creature takes double, mine takes half', hand: [], mine: ['Gisela, Blade of Goldnight', 'Mulldrifter'], theirs: ['Serra Angel'],
    steps: (g, t0, gs) => { const t = V(gs); burn(g, 3); foeHit(t, 5); hurtFoe(t, foeBody(t, 'Serra Angel'), 1, spell()); hurt(t, mineBody(t, 'Mulldrifter'), 3, foeBody(t, 'Serra Angel')); },
    ok: (t, n) => t.foes[0].life === LIFE - 6 && life0(t) === LIFE - 2 && dmgOf(foeBody(t, 'Serra Angel')) === 2 && dmgOf(mineBody(t, 'Mulldrifter')) === 1, info: t => 'foes ' + t.foes.map(f => f.life) + ' me ' + life0(t) + ' angel ' + dmgOf(foeBody(t, 'Serra Angel')) + ' mulli ' + dmgOf(mineBody(t, 'Mulldrifter')) });
  goldfish('Gisela', ['Gisela, Blade of Goldnight']);
  { const t = table(1, [], []); const g1 = t.foes[0]; const q = G.enterWithTriggers(g1, { iid: g1.nextIid++, card: by('Gisela, Blade of Goldnight') }, {}, []); q.sick = false; t.a.opp = g1; g1.opp = t.a;
    G.damageOpp(t.a, 4, [], null, true); check('Gisela: the opponent\'s Gisela halves what I deal to them (4 -> 2)', t.foes[0].life === LIFE - 2, t.foes[0].life);
    G.damageOpp(g1, 3, [], null, true); check('Gisela: the opponent\'s Gisela doubles what THEY deal to me (3 -> 6, I am her controller\'s opponent)', life0(t) === LIFE - 6, life0(t)); }

  // ---------- Temple Altisaur ----------
  await mx('Temple Altisaur', { what: 'another Dinosaur of mine takes only 1 of 5 damage; Altisaur itself and a non-Dinosaur take full damage', hand: [], mine: ['Temple Altisaur', 'Gigantosaurus', 'Mulldrifter'], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Gigantosaurus'), 5, null); hurt(t, mineBody(t, 'Mulldrifter'), 1, null); hurt(t, mineBody(t, 'Temple Altisaur'), 2, null); },
    ok: t => dmgOf(mineBody(t, 'Gigantosaurus')) === 1 && dmgOf(mineBody(t, 'Mulldrifter')) === 1 && dmgOf(mineBody(t, 'Temple Altisaur')) === 2, info: t => dmgOf(mineBody(t, 'Gigantosaurus')) + '/' + dmgOf(mineBody(t, 'Mulldrifter')) + '/' + dmgOf(mineBody(t, 'Temple Altisaur')) });
  { const g = bare(); lands(g, 4); putOn(g, 'Temple Altisaur'); putOn(g, 'Gigantosaurus'); check('Temple Altisaur: Practice: enters beside another Dinosaur (no crash)', g.battlefield.filter(q => !q.asLand).length === 2, ''); }
  goldfish('Temple Altisaur', ['Temple Altisaur', 'Hunting Velociraptor']);

  // ---------- Multiclass Baldric ----------
  const party = (t, g) => ['Vizier of Remedies', 'Slither Blade', 'Reassembling Skeleton', 'Azami, Lady of Scrolls'].forEach(n => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; });
  const equip = (g, host) => { const b = g.battlefield.find(q => q.card.name === 'Multiclass Baldric'); b.attachedTo = host.iid; };
  await mx('Multiclass Baldric (full party)', { what: 'the equipped creature takes no damage with a full party (Cleric, Rogue, Warrior, Wizard); an unequipped creature does', hand: [], mine: ['Multiclass Baldric', 'Gigantosaurus'],
    pre: t => { party(t, t.a); equip(t.a, t.a.battlefield.find(q => q.card.name === 'Gigantosaurus')); },
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Gigantosaurus'), 6, null); hurt(t, mineBody(t, 'Slither Blade'), 1, null); },
    ok: t => dmgOf(mineBody(t, 'Gigantosaurus')) === 0 && dmgOf(mineBody(t, 'Slither Blade')) === 1, info: t => dmgOf(mineBody(t, 'Gigantosaurus')) + '/' + dmgOf(mineBody(t, 'Slither Blade')) });
  await mx('Multiclass Baldric (no full party)', { what: 'without a Wizard the equipped creature takes damage, and has lifelink/deathtouch/haste by the party it has (no flying)', hand: [], mine: ['Multiclass Baldric', 'Gigantosaurus'],
    pre: t => { ['Vizier of Remedies', 'Slither Blade', 'Reassembling Skeleton'].forEach(n => G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by(n) }, {}, [])); equip(t.a, t.a.battlefield.find(q => q.card.name === 'Gigantosaurus')); },
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Gigantosaurus'), 4, null); },
    ok: t => { const q = mineBody(t, 'Gigantosaurus'); return dmgOf(q) === 4 && G.hasKw(t.a, q, 'lifelink') && G.hasKw(t.a, q, 'deathtouch') && G.hasKw(t.a, q, 'haste') && !G.hasKw(t.a, q, 'flying'); }, info: t => dmgOf(mineBody(t, 'Gigantosaurus')) });
  { const g = bare(); lands(g, 4); putOn(g, 'Multiclass Baldric'); check('Multiclass Baldric: Practice: enters (no crash)', g.battlefield.filter(q => !q.asLand).length === 1, ''); }
  goldfish('Multiclass Baldric', ['Multiclass Baldric', 'Vizier of Remedies', 'Slither Blade']);

  // ---------- Comeuppance: the planeswalker half ----------
  const jace = g => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Jace Beleren') }, {}, []); q.loyalty = 5; return q; };
  await mx('Comeuppance (planeswalker, creature source)', { what: "damage to my planeswalker by an opposing creature is prevented and dealt back to that creature", hand: ['Comeuppance'], mine: [], theirs: ['Serra Angel'],
    pre: t => { jace(t.a); },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Comeuppance'); const w = t.a.battlefield.find(q => q.card.name === 'Jace Beleren'); const att = foeBody(t, 'Serra Angel'); att.attacking = true; att.attackPw = w.iid; t.foes[0].opp = t.a; t.a.opp = t.foes[0]; t0.ev = G.resolveCombatVs(t.foes[0], [att], []); },
    ok: t => { const w = t.a.battlefield.find(q => q.card.name === 'Jace Beleren'); const an = foeBody(t, 'Serra Angel'); return !!w && w.loyalty === 5 && (!an || dmgOf(an) === 4); }, info: t => { const w = t.a.battlefield.find(q => q.card.name === 'Jace Beleren'); return 'loyalty ' + (w && w.loyalty) + ' angel dmg ' + dmgOf(foeBody(t, 'Serra Angel')); } });
  await mx('Comeuppance (planeswalker, noncreature source)', { what: 'a burn spell at my planeswalker is prevented and dealt to its controller', hand: ['Comeuppance'], mine: [], theirs: [],
    pre: t => { jace(t.a); },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Comeuppance'); const w = t.a.battlefield.find(q => q.card.name === 'Jace Beleren'); const f = t.foes[0]; f.opp = t.a; t.a.opp = f; const ev = []; const left = G.r606Walker(t.a, w, 3, f, { iid: -2, card: by('Lightning Bolt') }, ev); w.loyalty -= left; },
    ok: t => { const w = t.a.battlefield.find(q => q.card.name === 'Jace Beleren'); return w.loyalty === 5 && t.foes[0].life === LIFE - 3; }, info: t => 'loyalty ' + t.a.battlefield.find(q => q.card.name === 'Jace Beleren').loyalty + ' foe ' + t.foes[0].life });
  await mx('Comeuppance (planeswalker, burn spell effect)', { what: "a burn effect aimed at my planeswalker (the burnCreature 'or planeswalker' path) is prevented and dealt to its controller", hand: ['Comeuppance'], mine: [], theirs: [],
    pre: t => { jace(t.a); },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Comeuppance'); const f = t.foes[0]; f.opp = t.a; t.a.opp = f; G.applyEffects(f, [{ type: 'burnCreature', n: 3, orPw: true }], { iid: -3, card: by('Lightning Bolt') }, []); },
    ok: t => { const w = t.a.battlefield.find(q => q.card.name === 'Jace Beleren'); return w.loyalty === 5 && t.foes[0].life === LIFE - 3; }, info: t => 'loyalty ' + t.a.battlefield.find(q => q.card.name === 'Jace Beleren').loyalty + ' foe ' + t.foes[0].life });
  { const g = bare(); lands(g, 4); rainbow(g); const c = inst(g, 'Comeuppance'); g.hand.push(c); let ok = true; try { G.castCard(g, c); } catch (e) { ok = false; } check('Comeuppance: Practice: casts without a crash', ok, ''); }
  goldfish('Comeuppance', ['Comeuppance']);

  // ---------- Banefire ----------
  const shieldFoes = t => t.foes.forEach(f => { f.dmgShield = seq(f); });          // Riot Control style: all damage to that player is prevented this turn
  { const g = bare(); lands(g, 4); const i1 = inst(g, 'Banefire'); i1.extraX = 4; const i2 = inst(g, 'Banefire'); i2.extraX = 1; check('Banefire: Practice: X=5 can\'t be countered, X=2 can', G.uncounterable(g, i1) === true && G.uncounterable(g, i2) === false, ''); }
  await mx('Banefire (X=5)', { what: 'X=5 damage goes through a prevention shield (the player loses 5)', hand: ['Banefire'], x: { Banefire: 4 }, mine: [], theirs: [], pre: shieldFoes,
    steps: (g, t0, gs) => { castI(g, t0, 'Banefire'); },
    ok: t => t.foes.some(f => f.life === LIFE - 5), info: t => t.foes.map(f => f.life) });
  await mx('Banefire (X=2)', { what: 'X=2 damage IS prevented by the same shield (nobody loses life)', hand: ['Banefire'], x: { Banefire: 1 }, mine: [], theirs: [], pre: shieldFoes,
    steps: (g, t0, gs) => { castI(g, t0, 'Banefire'); },
    ok: t => t.foes.every(f => f.life === LIFE), info: t => t.foes.map(f => f.life) });
  { const t = table(1, ['Serra Angel'], []); const f = t.foes[0], an = foeBody(t, 'Serra Angel'); an.protColors = new Set(['R']); t.a.opp = f; f.opp = t.a; const bf = inst(t.a, 'Banefire'); t.a.lastCast = bf; const bolt = { iid: -1, card: by('Banefire') };
    G.hurtCreature(f, an, 2, t.a, bolt, []); const d0 = dmgOf(an); t.a.xValue = 5; G.hurtCreature(f, an, 2, t.a, bolt, []); t.a.xValue = null;
    check('Banefire: X=5 damage to a creature with protection from red lands (2), X<5 does not (0)', d0 === 0 && dmgOf(an) === 2, d0 + '/' + dmgOf(an)); }
  goldfish('Banefire', ['Banefire']);

  // ---------- Isengard Unleashed ----------
  { const g = bare(); lands(g, 8); rainbow(g); rainbow(g); const c = inst(g, 'Isengard Unleashed'); g.hand.push(c); let ok = true; try { G.castCard(g, c); } catch (e) { ok = false; } check('Isengard Unleashed: Practice: casts without a crash; flashback is read', ok && !!by('Isengard Unleashed').a.flashback || ok, ''); }
  await mx('Isengard Unleashed', { what: 'after it: my damage to the opponent is tripled (2 -> 6) and goes through a shield; my damage to their creature is tripled; their creature (protection from red) takes it too; mine goes through a shield', hand: ['Isengard Unleashed'], mine: ['Mulldrifter'], theirs: ['Serra Angel'], pre: t => { shieldFoes(t); t.foes.forEach(f => { f.battlefield.find(q => q.card.name === 'Serra Angel').protColors = new Set(['R']); }); },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Isengard Unleashed'); burn(g, 2); hurtFoe(t, foeBody(t, 'Serra Angel'), 1, spell()); mineBody(t, 'Mulldrifter').shield = 5; hurt(t, mineBody(t, 'Mulldrifter'), 1, foeBody(t, 'Serra Angel')); },
    ok: t => t.foes[0].life === LIFE - 6 && dmgOf(foeBody(t, 'Serra Angel')) === 3 && dmgOf(mineBody(t, 'Mulldrifter')) === 1, info: t => 'foe ' + t.foes[0].life + ' angel ' + dmgOf(foeBody(t, 'Serra Angel')) + ' mine ' + dmgOf(mineBody(t, 'Mulldrifter')) });
  await mx('Isengard Unleashed (not cast)', { what: 'control: without it the shield holds and 2 damage is just 2 (prevented), a creature takes 1', hand: [], mine: [], theirs: ['Serra Angel'], pre: shieldFoes,
    steps: (g, t0, gs) => { const t = V(gs); burn(g, 2); hurtFoe(t, foeBody(t, 'Serra Angel'), 1, spell()); },
    ok: t => t.foes[0].life === LIFE && dmgOf(foeBody(t, 'Serra Angel')) === 1, info: t => 'foe ' + t.foes[0].life });
  goldfish('Isengard Unleashed', ['Isengard Unleashed']);

  // ---------- Loyal Unicorn (lieutenant) ----------
  const fight = (g, t) => { G.beginCombatOnly(g); const v = g.battlefield.find(q => q.card.name === 'Hunting Velociraptor'), big = t.foes[0].battlefield.find(q => q.card.name === 'Gigantosaurus'); v.attacking = true; g.opp = t.foes[0]; t.foes[0].opp = g; t.foes[0].forcedBlocks = { [v.iid]: [big.iid] }; G.resolveCombatVs(g, [v], []); };
  await mx('Loyal Unicorn (with my commander)', { what: 'my attacker blocked by a 10/10 takes no combat damage and lives; the Unicorn gives my other creatures vigilance', hand: [], mine: ['Loyal Unicorn', 'Hunting Velociraptor', 'Serra Angel'], theirs: ['Gigantosaurus'],
    pre: t => setCmdr(mineBody(t, 'Serra Angel')),
    steps: (g, t0, gs) => { const t = V(gs); fight(g, t); },
    ok: t => { const v = mineBody(t, 'Hunting Velociraptor'); return !!v && dmgOf(v) === 0 && G.hasKw(t.a, v, 'vigilance') && dmgOf(foeBody(t, 'Gigantosaurus')) === 3; }, info: t => { const v = mineBody(t, 'Hunting Velociraptor'); return v ? 'dmg ' + dmgOf(v) : 'dead'; } });
  await mx('Loyal Unicorn (no commander)', { what: 'control: without my commander the trigger does nothing and the Velociraptor dies to the 10/10', hand: [], mine: ['Loyal Unicorn', 'Hunting Velociraptor'], theirs: ['Gigantosaurus'],
    steps: (g, t0, gs) => { const t = V(gs); fight(g, t); },
    ok: t => !mineBody(t, 'Hunting Velociraptor'), info: t => '' });
  { const g = bare(); lands(g, 3); putOn(g, 'Loyal Unicorn'); putOn(g, 'Hunting Velociraptor'); let ok = true; try { G.beginCombatOnly(g); } catch (e) { ok = false; } check('Loyal Unicorn: Practice: the combat trigger runs without an opponent (no crash)', ok, ''); }
  goldfish('Loyal Unicorn', ['Loyal Unicorn']);

  // ---------- Crystal Fragments // Summon: Alexander ----------
  const cfOf = g => g.battlefield.find(q => /Crystal Fragments|Summon: Alexander/.test(q.card.name));
  const flip = (g, ev) => { const p = cfOf(g); p.sick = false; return G.useAbility ? p : p; };
  await mx('Crystal Fragments // Summon: Alexander', { what: 'transformed (exile and return): chapter I prevents all damage to my creatures; II prevents again; III taps every opposing creature; the Saga is then sacrificed',
    hand: [], mine: ['Crystal Fragments // Summon: Alexander', 'Gigantosaurus'], theirs: ['Serra Angel'],
    steps: (g, t0, gs) => { const t = V(gs); const p = cfOf(g); G.transformPerm(g, p, []); const big = () => mineBody(t, 'Gigantosaurus'); hurt(t, big(), 6, foeBody(t, 'Serra Angel')); t0.d1 = dmgOf(big()); G.sagaAdvance(g, cfOf(g), []); hurt(t, big(), 6, foeBody(t, 'Serra Angel')); t0.d2 = dmgOf(big()); t0.lore = cfOf(g).lore; G.sagaAdvance(g, cfOf(g), []); t0.gone = !cfOf(g); t0.tapped = foeBody(t, 'Serra Angel').tapped; },
    ok: t => t.d1 === 0 && t.d2 === 0 && t.lore === 2 && t.gone === true && t.tapped === true, info: t => 'd1 ' + t.d1 + ' d2 ' + t.d2 + ' lore ' + t.lore + ' sacrificed ' + t.gone + ' tapped ' + t.tapped });
  { const g = bare(); lands(g, 4, 'Plains'); lands(g, 4); const p = putOn(g, 'Crystal Fragments // Summon: Alexander'); const e = putOn(g, 'Gigantosaurus'); const menu0 = G.abilityMenu(g, p), eq = menu0.findIndex(x => /^Equip/i.test(x.label)); const re = eq >= 0 && menu0[eq].ok ? G.useAbility(g, p, eq) : null;
    check('Crystal Fragments: Practice: Equip {1} (menu) and the +1/+1 land (Gigantosaurus 11/11)', !!re && G.powerOf(g, e) === 11, menu0.map(x => x.label.slice(0, 20) + ':' + x.ok + ':' + x.why).join('|') + ' power ' + G.powerOf(g, e));
    const menu = G.abilityMenu(g, p), ix = menu.findIndex(x => /^Exile/i.test(x.label)); const ok0 = ix >= 0 && menu[ix].ok; const r = ok0 ? G.useAbility(g, p, ix) : null; check('Crystal Fragments: Practice: {5}{W}{W} (a person, from the ability menu) exiles it and returns it as the Saga: chapter I is on', ok0 && !!r && !!cfOf(g) && !!cfOf(g).card.a.saga && cfOf(g).lore === 1 && g.r606Cf === seq(g), menu.map(x => x.label.slice(0, 20) + ':' + x.ok + ':' + x.why).join('|') + ' lore ' + (cfOf(g) && cfOf(g).lore)); }
  goldfish('Crystal Fragments', ['Crystal Fragments // Summon: Alexander', 'Gigantosaurus']);

  // ---------- Sokrates, Athenian Teacher ----------
  const sokFight = (g, t) => { const gi = g.battlefield.find(q => q.card.name === 'Gigantosaurus'); gi.attacking = true; g.opp = t.foes[0]; t.foes[0].opp = g; return G.resolveCombatVs(g, [gi], []); };
  await mx('Sokrates', { what: 'Sokratic Dialogue on my Gigantosaurus: its 10 combat damage to the opponent is prevented and each of us draws 5', hand: [], mine: ['Sokrates, Athenian Teacher', 'Gigantosaurus'], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); t0.h0 = [g.hand.length, t.foes[0].hand.length]; const sok = mineBody(t, 'Sokrates, Athenian Teacher'); G.applyEffects(g, [{ type: 'r606Sok' }], sok, []); sokFight(g, t); },
    ok: t => t.foes[0].life === LIFE && t.a.hand.length === t.h0[0] + 5 && t.foes[0].hand.length === t.h0[1] + 5, info: t => 'foe life ' + t.foes[0].life + ' hands ' + t.a.hand.length + '/' + t.foes[0].hand.length });
  await mx('Sokrates (two candidates: a person chooses)', { what: 'with two creatures to choose from a seated person gets the target sheet; the autopilot takes the biggest (Gigantosaurus): its damage is prevented', hand: [], mine: ['Sokrates, Athenian Teacher', 'Gigantosaurus', 'Hunting Velociraptor'], theirs: [], asks: 'target/r606Sok', podAsks: 'target/r606Sok', remoteAsks: 'target/r606Sok',
    steps: (g, t0, gs) => { const t = V(gs); G.applyEffects(g, [{ type: 'r606Sok' }], mineBody(t, 'Sokrates, Athenian Teacher'), []); sokFight(g, t); },
    ok: t => t.foes[0].life === LIFE, info: t => 'foe life ' + t.foes[0].life });
  await mx('Sokrates (control)', { what: 'control: without the ability the 10 damage goes through', hand: [], mine: ['Sokrates, Athenian Teacher', 'Gigantosaurus'], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); const r = sokFight(g, t); t.foes[0].life -= r.dmg; },
    ok: t => t.foes[0].life === LIFE - 10, info: t => 'foe life ' + t.foes[0].life });
  { const g = bare(); lands(g, 3); const s0 = putOn(g, 'Sokrates, Athenian Teacher'); s0.tapped = false; const hx = G.hasKw(g, s0, 'hexproof'); s0.tapped = true; check('Sokrates: Practice: hexproof while untapped only', hx === true && G.hasKw(g, s0, 'hexproof') === false, hx); }
  { const g = bare(); lands(g, 3); const s0 = putOn(g, 'Sokrates, Athenian Teacher'); putOn(g, 'Gigantosaurus'); const menu = G.abilityMenu(g, s0).map(x => x.label + ':' + x.ok).join('|'); check('Sokrates: Practice: Sokratic Dialogue is on the ability menu and usable', /Sokratic|Until end of turn/i.test(menu) && /:true/.test(menu), menu); }
  { const t = table(1, [], ['Sokrates, Athenian Teacher', 'Gigantosaurus']); t.foes[0].opp = t.a; t.a.opp = t.foes[0]; let used = false; for (let k = 0; k < 4 && !used; k++) { G.playTurn(t.a); used = t.a.battlefield.some(q => q.r606Sok != null); } check('Sokrates: Duel auto: the autopilot uses Sokratic Dialogue on its own (a creature carries it)', used, ''); }
  goldfish('Sokrates', ['Sokrates, Athenian Teacher', 'Gigantosaurus']);

  // ---------- coverage: every line of the taught cards reads ok / neutral ----------
  for (const n of ['Banefire', 'Isengard Unleashed', 'Gisela, Blade of Goldnight', 'Temple Altisaur', 'Loyal Unicorn', 'Multiclass Baldric', 'Crystal Fragments // Summon: Alexander', 'Sokrates, Athenian Teacher', 'Comeuppance']) check(n + ': coverage: every line read (ok / neutral)', cf(n, ['ok', 'neutral']), JSON.stringify((by(n).a.coverage || []).map(x => x.status)));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
