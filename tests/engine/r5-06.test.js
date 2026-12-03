// R5-06 (family 15: prevent or replace NON-COMBAT damage; combat is R5-04a). One scene per card, played in Practice, the goldfish simulation, Duel (autopilot both seats),
// Duel with a seated person (defaults == autopilot), Pod (4 players, auto and seated) and Remote (two devices). Cards: Selfless Squire (ETB shield + counters), Comeuppance (damage to you; the
// planeswalker half is NOT applied: Partial), Obscuring Haze, Deflecting Palm, Mutational Advantage, Phyrexian Vindicator, Guardian Naga, The Mindskinner.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Selfless Squire', 'Comeuppance', 'Obscuring Haze', 'Deflecting Palm', 'Mutational Advantage', 'Phyrexian Vindicator', 'Guardian Naga // Banishing Coils', 'The Mindskinner', 'Mulldrifter'];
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
  const V = gs => ({ a: gs[0], foes: gs.slice(1) });          // the steps run on a clone first (the probe): they must read the games they are handed, never the test's own table
  // foe (seat 1 / the first opponent) deals NON-COMBAT damage to seat 0: through damageOpp, exactly as a burn spell or a trigger does
  const foeHit = (t, n, src, ev) => { const f = t.foes[0]; f.opp = t.a; G.damageOpp(f, n, ev || [], src || null, true); };
  const foeBody = (t, name) => t.foes[0].battlefield.find(q => q.card.name === name);
  const mineBody = (t, name) => t.a.battlefield.find(q => q.card.name === name);
  const life0 = t => t.a.life;
  const spell = () => ({ iid: -1, card: by('Lightning Bolt') });          // a spell as the damage source (hurtCreature always has one)
  const hurt = (t, q, n, src) => G.hurtCreature(t.a, q, n, t.foes[0], src || spell(), []);
  // ---------- Selfless Squire: ETB prevents all damage to you this turn; each prevented point is a +1/+1 counter ----------
  { const g = bare(); lands(g, 4); const q = putOn(g, 'Selfless Squire'); check('Selfless Squire: Practice: enters and its shield is up (no crash)', !!q && g.dmgShield != null, ''); }
  await mx('Selfless Squire', { what: 'Squire shields the controller: a 3-damage burn does nothing and puts 3 counters on it', hand: ['Selfless Squire'], mine: [], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Selfless Squire'); foeHit(t, 3); },
    ok: t => life0(t) === LIFE && (() => { const q = mineBody(t, 'Selfless Squire'); return q && (q.counters || 0) === 3; })(), info: t => 'life ' + life0(t) });
  goldfish('Selfless Squire', ['Selfless Squire']);
  // ---------- Comeuppance ----------
  { const g = bare(); lands(g, 4); rainbow(g); const c = inst(g, 'Comeuppance'); g.hand.push(c); let ok = true; try { G.castCard(g, c); } catch (e) { ok = false; } check('Comeuppance: Practice: casts without a crash (nothing to prevent without an opponent)', ok, ''); }
  await mx('Comeuppance (creature source)', { what: "a creature's damage is prevented and dealt back to that creature (Angel takes 3, lives)", hand: ['Comeuppance'], mine: [], theirs: ['Serra Angel'],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Comeuppance'); foeHit(t, 3, foeBody(t, 'Serra Angel')); },
    ok: t => life0(t) === LIFE && (foeBody(t, 'Serra Angel').dmg || 0) === 3, info: t => 'life ' + life0(t) + ' angel dmg ' + (foeBody(t, 'Serra Angel').dmg || 0) });
  await mx('Comeuppance (noncreature source)', { what: "a burn spell's damage is prevented and dealt to its controller instead", hand: ['Comeuppance'], mine: [], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Comeuppance'); foeHit(t, 3); },
    ok: t => life0(t) === LIFE && t.foes[0].life === LIFE - 3, info: t => 'mine ' + life0(t) + ' theirs ' + t.foes[0].life });
  goldfish('Comeuppance', ['Comeuppance']);
  // ---------- Obscuring Haze ----------
  { const g = bare(); lands(g, 4); rainbow(g); const c = inst(g, 'Obscuring Haze'); g.hand.push(c); let ok = true; try { G.castCard(g, c); } catch (e) { ok = false; } check('Obscuring Haze: Practice: casts without a crash', ok, ''); }
  await mx('Obscuring Haze', { what: "an opposing creature's damage (to you and to your creature) is prevented; a noncreature source still hits", hand: ['Obscuring Haze'], mine: ['Mulldrifter'], theirs: ['Serra Angel'],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Obscuring Haze'); foeHit(t, 3, foeBody(t, 'Serra Angel')); hurt(t, mineBody(t, 'Mulldrifter'), 2, foeBody(t, 'Serra Angel')); foeHit(t, 2); },
    ok: t => life0(t) === LIFE - 2 && (mineBody(t, 'Mulldrifter').dmg || 0) === 0, info: t => 'life ' + life0(t) + ' bears dmg ' + (mineBody(t, 'Mulldrifter').dmg || 0) });
  goldfish('Obscuring Haze', ['Obscuring Haze']);
  // ---------- Deflecting Palm ----------
  { const g = bare(); lands(g, 4); rainbow(g); const c = inst(g, 'Deflecting Palm'); g.hand.push(c); let ok = true; try { G.castCard(g, c); } catch (e) { ok = false; } check('Deflecting Palm: Practice: casts without a crash', ok, ''); }
  await mx('Deflecting Palm', { what: 'the NEXT damage is prevented and turned back on its controller; the second hit goes through', hand: ['Deflecting Palm'], mine: [], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Deflecting Palm'); foeHit(t, 3); foeHit(t, 2); },
    ok: t => life0(t) === LIFE - 2 && t.foes[0].life === LIFE - 3, info: t => 'mine ' + life0(t) + ' theirs ' + t.foes[0].life });
  goldfish('Deflecting Palm', ['Deflecting Palm']);
  // ---------- Mutational Advantage ----------
  await mx('Mutational Advantage', { what: 'only the permanent with a counter is protected (damage prevented, indestructible)', hand: ['Mutational Advantage'], mine: ['Mulldrifter', 'Serra Angel'], theirs: ['Serra Angel'],
    pre: t => { const q = t.a.battlefield.find(x => x.card.name === 'Serra Angel'); q.counters = 2; },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Mutational Advantage'); hurt(t, mineBody(t, 'Serra Angel'), 9, foeBody(t, 'Serra Angel')); hurt(t, mineBody(t, 'Mulldrifter'), 1, foeBody(t, 'Serra Angel')); },
    ok: t => !!mineBody(t, 'Serra Angel') && (mineBody(t, 'Serra Angel').dmg || 0) === 0 && (mineBody(t, 'Mulldrifter').dmg || 0) === 1, info: t => mineBody(t, 'Serra Angel') ? 'angel dmg ' + mineBody(t, 'Serra Angel').dmg : 'angel died' });
  goldfish('Mutational Advantage', ['Mutational Advantage']);
  // ---------- Phyrexian Vindicator ----------
  await mx('Phyrexian Vindicator', { what: 'damage to it is prevented and dealt to the opposing player instead', hand: [], mine: ['Phyrexian Vindicator'], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Phyrexian Vindicator'), 3, null); },
    ok: t => !!mineBody(t, 'Phyrexian Vindicator') && (mineBody(t, 'Phyrexian Vindicator').dmg || 0) === 0 && t.foes[0].life === LIFE - 3, info: t => 'theirs ' + t.foes[0].life });
  goldfish('Phyrexian Vindicator', ['Phyrexian Vindicator']);
  // ---------- Guardian Naga: only during your turn ----------
  await mx('Guardian Naga', { what: 'damage to it is prevented on your turn, not on theirs', hand: [], mine: ['Guardian Naga // Banishing Coils'], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); const n = mineBody(t, 'Guardian Naga // Banishing Coils') || t.a.battlefield.find(q => /Guardian Naga/.test(q.card.name)); g.activeTurn = true; G.hurtCreature(g, n, 1, t.foes[0], spell(), []); g.activeTurn = false; G.hurtCreature(g, n, 1, t.foes[0], spell(), []); g.activeTurn = true; },
    ok: t => { const n = t.a.battlefield.find(q => /Guardian Naga/.test(q.card.name)); return !!n && (n.dmg || 0) === 1; }, info: t => { const n = t.a.battlefield.find(q => /Guardian Naga/.test(q.card.name)); return n ? 'dmg ' + n.dmg : 'died'; } });
  goldfish('Guardian Naga', ['Guardian Naga // Banishing Coils']);
  // ---------- The Mindskinner: my damage to opponents becomes mill ----------
  await mx('The Mindskinner', { what: 'my damage to the opponent is prevented and they mill that many cards', hand: [], mine: ['The Mindskinner'], theirs: [],
    steps: (g, t0, gs) => { const t = V(gs); t0.l0 = t.foes.map(f => f.library.length); G.damageOpp(g, 3, [], null); },
    ok: t => t.foes.every((f, i) => f.life === LIFE && f.library.length === t.l0[i] - 3), info: t => t.foes.map(f => f.life + '/' + f.library.length).join(',') });
  goldfish('The Mindskinner', ['The Mindskinner']);
  // coverage lines: every line of the taught cards reads ok / neutral (Comeuppance: partial, the planeswalker half)
  for (const n of ['Selfless Squire', 'Obscuring Haze', 'Deflecting Palm', 'Mutational Advantage', 'Phyrexian Vindicator', 'Guardian Naga // Banishing Coils', 'The Mindskinner']) check(n + ': coverage: every line read (ok / neutral)', cov(n, ['ok', 'neutral']), JSON.stringify((by(n).a.coverage || []).map(x => x.status)));
  check('Comeuppance: coverage reads ok (R6-06 applied the planeswalker half: tests/engine/r6-06.test.js)', cov('Comeuppance', ['ok']), JSON.stringify((by('Comeuppance').a.coverage || []).map(x => x.status)));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
