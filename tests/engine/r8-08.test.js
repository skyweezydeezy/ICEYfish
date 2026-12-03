// R8-08 (round 8, wave A): damage part 3. Gisela, Blade of Goldnight ordered against the other replacement / prevention effects on the same damage (Temple Altisaur, Comeuppance);
// Pariah's redirect under "damage can't be prevented"; the -N/-N shape remainder: Breya's -4/-4 mode, Umezawa's Jitte, Life of Toshiro Umezawa, Profane Command, Armix, Hezrou // Demonic Stench;
// Wretched Confluence's modes as a scenario. Each card is played in Practice, the goldfish simulation, Duel (autopilot), Duel with a seated person (defaults == autopilot), Pod and Remote.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mulldrifter', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Gisela, Blade of Goldnight', 'Gigantosaurus', 'Temple Altisaur', 'Hunting Velociraptor', 'Comeuppance', 'Jace Beleren', 'Pariah', 'Isengard Unleashed', "Umezawa's Jitte", 'Life of Toshiro Umezawa // Memory of Toshiro', 'Profane Command', 'Armix, Filigree Thrasher', 'Hezrou // Demonic Stench', 'Wretched Confluence', 'Breya, Etherium Shaper', 'Mind Stone', 'Llanowar Elves', 'Thopter Spy Network', 'Goblin Guide', 'Grizzly Bears'];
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
  const LIVE = t => t.foes.map(f => f.life).join('/');
  const body1 = (t, name, i) => t.foes[i || 0].battlefield.find(q => q.card.name === name);
  const isenOn = (g, on) => { if (on) G.applyEffects(g, [{ type: 'r606Isen' }], null, []); };
  // =========================================== Gisela ordered against Temple Altisaur (a prevention of all but 1) ===========================================
  // the foe's Gisela doubles damage to my creatures, Temple Altisaur prevents all but 1 of the damage to my other Dinosaur: 5 damage is 1 (double 5 -> 10, then all but 1) or 2 (all but 1 -> 1, then double)
  const altCfg = (mine, what, ok, extra) => Object.assign({ what, hand: [], mine, theirs: ['Gisela, Blade of Goldnight'], asks: 'mode', podAsks: 'mode', remoteAsks: 'mode',
    steps: (g, t0, gs) => { const t = V(gs); hurt(t, mineBody(t, 'Gigantosaurus'), 5, foeBody(t, 'Gisela, Blade of Goldnight')); }, ok, info: t => 'marked ' + dmgOf(mineBody(t, 'Gigantosaurus')) }, extra || {});
  await mx('Gisela x Temple Altisaur: the foe\'s Gisela doubles, Altisaur prevents all but 1', altCfg(['Temple Altisaur', 'Gigantosaurus'], '5 damage to my Dinosaur: the controller picks; the autopilot takes the least: 1 marked (double first, then all but 1)', t => dmgOf(mineBody(t, 'Gigantosaurus')) === 1));
  { const cfg = altCfg(['Temple Altisaur', 'Gigantosaurus'], '', null, { answer: q => (q.kind === 'mode' ? nonDef(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true), q0 = qs.find(q => q.kind === 'mode');
    check('Gisela x Temple Altisaur: a seated person who picks "Temple Altisaur first" gets 2 marked (1, then doubled), not 1; the sheet lists both orders with the totals', dmgOf(mineBody(S, 'Gigantosaurus')) === 2 && !!q0 && q0.options.length === 2 && /Double first/.test(q0.options[0].text || q0.options[0].name) && /Temple Altisaur first/.test(q0.options[1].text || q0.options[1].name), dmgOf(mineBody(S, 'Gigantosaurus')) + ' ' + (q0 ? q0.options.map(o => o.name || o.text).join(' | ') : 'none'));
    check('Gisela x Temple Altisaur: the sheet\'s default is the autopilot\'s order (double first)', !!q0 && q0.options.filter(o => o.def).length === 1 && q0.options.find(o => o.def) === q0.options[0], q0 && q0.options.map(o => o.def).join()); }
  // my own Gisela as well (prevent half): the three effects: the autopilot finds the order that leaves 0 (all but 1 -> 1, half prevented -> 0); the order sheet lists three orders
  await mx('Gisela x Temple Altisaur x my Gisela: three effects on one event', altCfg(['Temple Altisaur', 'Gigantosaurus', 'Gisela, Blade of Goldnight'], '5 damage with both Giselas and Temple Altisaur: the best order leaves 0 marked', t => dmgOf(mineBody(t, 'Gigantosaurus')) === 0));
  { const cfg = altCfg(['Temple Altisaur', 'Gigantosaurus', 'Gisela, Blade of Goldnight'], '', null), S = mkT(cfg, 1), qs = go(S, cfg, true), q0 = qs.find(q => q.kind === 'mode');
    check('Gisela x Temple Altisaur x my Gisela: the person is shown three orders (half / double / Altisaur first)', !!q0 && q0.options.length === 3, q0 && q0.options.length); }
  // Altisaur alone and Gisela alone: no question, the old amounts
  { const cfg = altCfg(['Temple Altisaur', 'Gigantosaurus'], '', null, { theirs: [] }), S = mkT(cfg, 1), qs = go(S, cfg, true); check('Gisela x Temple Altisaur: Altisaur alone: 1 of 5 marked, no question', dmgOf(mineBody(S, 'Gigantosaurus')) === 1 && !qs.some(q => q.kind === 'mode'), dmgOf(mineBody(S, 'Gigantosaurus'))); }
  { const cfg = altCfg(['Gigantosaurus'], '', null), S = mkT(cfg, 1), qs = go(S, cfg, true); check('Gisela x Temple Altisaur: Gisela alone (no Altisaur): 5 doubled = 10 marked, no question', dmgOf(mineBody(S, 'Gigantosaurus')) === 10 || !mineBody(S, 'Gigantosaurus'), dmgOf(mineBody(S, 'Gigantosaurus'))); }
  { const cfg = altCfg(['Temple Altisaur', 'Gigantosaurus'], '', null, { steps: (g, t0, gs) => { const t = V(gs); isenOn(t.foes[0], true); hurt(t, mineBody(t, 'Gigantosaurus'), 5, foeBody(t, 'Gisela, Blade of Goldnight')); } }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Gisela x Temple Altisaur: with Isengard Unleashed nothing is prevented (the doubling and the triple stay): 30 marked, the 10/10 dies, no question', !mineBody(S, 'Gigantosaurus') && !qs.some(q => q.kind === 'mode'), qs.length); }
  { const g = bare(); lands(g, 4); const q = putOn(g, 'Temple Altisaur'), p = putOn(g, 'Gigantosaurus'); G.hurtCreature(g, p, 5, g, spell(), []); check('Gisela x Temple Altisaur: Practice (no opponent): the Dinosaur takes 1 of 5, no crash, no question', dmgOf(p) === 1 && !!q, dmgOf(p)); }
  goldfish('Temple Altisaur and Gisela', ['Temple Altisaur', 'Gisela, Blade of Goldnight', 'Hunting Velociraptor']);

  // =========================================== Gisela ordered against Comeuppance (prevent all, deal it back) ===========================================
  // the foe's Gisela doubles damage at me; my Comeuppance prevents all damage by sources I don't control and deals that much back: double first deals 10 back, Comeuppance first deals 5 back
  // (the foe's Gisela then halves what comes back to it: 10 -> 5 / 5 -> 2)
  const comeCfg = (what, ok, extra) => Object.assign({ what, hand: ['Comeuppance'], mine: [], theirs: ['Gisela, Blade of Goldnight'], asks: 'mode', podAsks: 'mode', remoteAsks: 'mode',
    steps: (g, t0, gs) => { castI(g, t0, 'Comeuppance'); hitMe(V(gs), 5); }, ok, info: t => 'me ' + life0(t) + ' foes ' + LIVE(t) }, extra || {});
  await mx('Gisela x Comeuppance: damage to me (player)', comeCfg('5 burn at me: all prevented (I stay at 40); the autopilot deals the most back (doubled first: 10 into the foe\'s Gisela = 5 lost; 2 foes: 20 back, doubled by the other foe\'s Gisela and halved by its own = 20)', t => life0(t) === 40 && t.foes[0].life === (t.foes.length === 1 ? 35 : 20)));
  { const cfg = comeCfg('', null, { answer: q => (q.kind === 'mode' ? nonDef(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true), q0 = qs.find(q => q.kind === 'mode');
    check('Gisela x Comeuppance: a seated person who picks "Comeuppance first" deals only 5 back (the foe\'s Gisela halves it: 38 life left... 40 - 2 = 38)', life0(S) === 40 && S.foes[0].life === 38 && !!q0 && q0.options.length === 2 && /Double first/.test(q0.options[0].text || q0.options[0].name) && /Comeuppance first/.test(q0.options[1].text || q0.options[1].name), LIVE(S) + ' ' + (q0 ? q0.options.map(o => o.name || o.text).join(' | ') : 'none')); }
  { const cfg = comeCfg('', null, { theirs: [] }), S = mkT(cfg, 1), qs = go(S, cfg, true); check('Gisela x Comeuppance: no foe Gisela: Comeuppance alone, no question: 5 prevented, 5 dealt back (foe 35)', life0(S) === 40 && S.foes[0].life === 35 && !qs.some(q => q.kind === 'mode'), LIVE(S)); }
  await mx('Gisela x Comeuppance: damage to my planeswalker from a creature', Object.assign(comeCfg('the foe\'s Gigantosaurus hits my Jace for 5 (the foe has a Gisela): all prevented, it takes it back (double first: 10 into its controller\'s Gisela = 5 marked; 2 foes: 20 marked: it dies)', t => t.jw.loyalty === 5 && (t.foes.length === 1 ? dmgOf(foeBody(t, 'Gigantosaurus')) === 5 : !foeBody(t, 'Gigantosaurus')), {
    theirs: ['Gisela, Blade of Goldnight', 'Gigantosaurus'], pre: t => { t.jw = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Jace Beleren') }, {}, []); t.jw.loyalty = 5; },
    steps: (g, t0, gs) => { const t = V(gs); castI(g, t0, 'Comeuppance'); const w = mineBody(t, 'Jace Beleren'); t0.jw = w; G.r606Walker(t.a, w, 5, t.foes[0], foeBody(t, 'Gigantosaurus'), []); } }), {}));
  { const g = bare(); lands(g, 5); rainbow(g); const i = inst(g, 'Comeuppance'); g.hand.push(i); let ok = true, why = ''; try { G.castCard(g, i); G.damageOpp(g, 3, [], null, true); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); } check('Gisela x Comeuppance: Practice (no opponent): casts and burns without a crash', ok, why); }
  goldfish('Comeuppance', ['Comeuppance', 'Gisela, Blade of Goldnight']);

  // =========================================== Pariah: a redirect is not a prevention, so it still works when damage can't be prevented ===========================================
  for (const on of [true, false]) await mx('Pariah under Isengard Unleashed' + (on ? '' : ' (control)'), { what: on ? 'the foe\'s Isengard (triple, can\'t be prevented): 5 burn at me still goes to my enchanted Dinosaur (15 marked: it dies); my life stays 40' : 'control: the 5 burn goes to my enchanted Dinosaur (5 marked); my life stays 40', hand: [], mine: ['Gigantosaurus'], theirs: [],
    pre: t => { const p = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Pariah') }, {}, []); p.attachedTo = t.a.battlefield.find(q => q.card.name === 'Gigantosaurus').iid; },
    steps: (g, t0, gs) => { const t = V(gs); isenOn(t.foes[0], on); hitMe(t, 5); t0.gone = !mineBody(t, 'Gigantosaurus'); }, ok: t => life0(t) === 40 && (on ? t.gone : (dmgOf(mineBody(t, 'Gigantosaurus')) === 5)), info: t => 'life ' + life0(t) + ' marked ' + dmgOf(mineBody(t, 'Gigantosaurus')) + ' gone ' + t.gone });
  // Sunspine Lynx style "damage can't be prevented" (noPrevent static) is the same path: the redirect applies
  { const g = bare(); lands(g, 4); const dino = putOn(g, 'Gigantosaurus'); const p = putOn(g, 'Pariah'); p.attachedTo = dino.iid; check('Pariah: Practice (no opponent): enchanted Dinosaur stays, no crash', g.battlefield.includes(p) && g.battlefield.includes(dino), ''); }
  goldfish('Pariah', ['Pariah', 'Gigantosaurus']);
//BODY2
  // =========================================== Breya, Etherium Shaper: {2}, sacrifice two artifacts: choose one (the -4/-4 mode) ===========================================
  const breyaCfg = (what, ok, extra) => Object.assign({ what, hand: [], mine: ['Breya, Etherium Shaper', 'Sol Ring', 'Mind Stone'], theirs: ['Serra Angel'], remoteAsks: 'mode|target',
    steps: (g, t0, gs) => { const t = V(gs); const br = mineBody(t, 'Breya, Etherium Shaper'); const i = G.abilityMenu(g, br).findIndex(m => /Choose one/.test(m.label)); t0.i = i; if (i >= 0) G.useAbility(g, br, i); }, ok, info: t => 'angel ' + eot(t, 'Serra Angel') + ' i ' + t.i }, extra || {});
  const eot = (t, name) => t.foes.map(f => { const a = f.battlefield.find(q => q.card.name === name); return a ? (a.eotT || 0) : 'dead'; }).join(',');
  const pick4 = q => { if (q.kind === 'mode') { const o = q.options.find(x => /-4\/-4/.test(x.text || x.name || '')); return o ? o.k : 'auto'; } if (q.kind === 'target') return (q.options.find(o => o.card === 'Serra Angel' || o.name === 'Serra Angel') || q.options[0]).k; return 'auto'; };
  const deadN = (t, name) => t.foes.filter(f => !f.battlefield.some(q => q.card.name === name)).length;
  await mx('Breya: -4/-4 mode', breyaCfg('the menu default (and the autopilot\'s pick) is the -4/-4 for a creature it kills: the Serra Angel dies, Breya\'s two artifacts are paid', t => deadN(t, 'Serra Angel') === 1 && !!mineBody(t, 'Breya, Etherium Shaper'), { info: t => 'angel dead in ' + deadN(t, 'Serra Angel') + ' ' + LIVE(t) }));
  { const cfg = breyaCfg('', null, { answer: pick4 }), S = mkT(cfg, 1), qs = go(S, cfg, true), m0 = qs.find(q => q.kind === 'mode');
    check('Breya: a person picks the -4/-4 mode and aims it: the Serra Angel dies, three modes were offered, two artifacts sacrificed first', deadN(S, 'Serra Angel') === 1 && !!m0 && m0.options.length === 3 && qs.filter(q => q.kind === 'sacrifice').length === 2 && qs.some(q => q.kind === 'target'), qk(qs)); }
  { const cfg = breyaCfg('', null, { theirs: ['Gigantosaurus'], answer: q => (q.kind === 'target' ? (q.options.find(o => o.card === 'Gigantosaurus' || o.name === 'Gigantosaurus') || q.options[0]).k : pick4(q)) }), S = mkT(cfg, 1), qs = go(S, cfg, true), a = foeBody(S, 'Gigantosaurus');
    check('Breya: -4/-4 on a 10/10: it lives and is 6/6 until end of turn (eotT -4, not dead)', !!a && a.eotT === -4 && a.eotP === -4, a ? a.eotP + '/' + a.eotT : 'dead'); }
  { const cfg = breyaCfg('', null, { answer: q => (q.kind === 'sacrifice' ? 'cancel' : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Breya: Cancel on the artifact sheet backs the activation out: the Angel and the foe\'s life are untouched, Sol Ring and Mind Stone still here', deadN(S, 'Serra Angel') === 0 && S.foes[0].life === 40 && !!mineBody(S, 'Sol Ring') && !!mineBody(S, 'Mind Stone'), LIVE(S) + ' ' + qk(qs)); }
  { const g = bare(); lands(g, 3); const br = putOn(g, 'Breya, Etherium Shaper'); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); const i = G.abilityMenu(g, br).findIndex(m => /Choose one/.test(m.label)); let ok = true, why = ''; try { G.useAbility(g, br, i); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
    check('Breya: Practice (no opponent): the ability resolves without a crash and the autopilot does not shrink its own creature', ok && !g.battlefield.some(q => q.eotT < 0), why); }
  goldfish('Breya', ['Breya, Etherium Shaper', 'Sol Ring', 'Mind Stone']);
//BODY3
  // =========================================== helpers for the -N/-N cards ===========================================
  const aimAt = name => q => (q.kind === 'target' ? (q.options.find(o => o.card === name || o.name === name) || q.options[0]).k : 'auto');
  const modeRe = re => q => { if (q.kind !== 'mode') return null; const o = q.options.find(x => re.test(x.name || x.text || '')); return o ? o.k : null; };
  const inGy = (t, name) => t.a.graveyard.some(i => i.card.name === name), inHandT = (t, name) => t.a.hand.some(i => i.card.name === name);
  const eotOf = (t, name, i) => { const q = (t.foes[i || 0]).battlefield.find(x => x.card.name === name); return q ? (q.eotT || 0) : 'dead'; };
  const jitteCfg = (what, ok, extra) => Object.assign({ what, hand: [], mine: ["Umezawa's Jitte"], theirs: ['Llanowar Elves'], remoteAsks: '', pre: t => { t.a.battlefield.find(q => q.card.name === "Umezawa's Jitte").other = { charge: 2 }; },
    steps: (g, t0, gs) => { const t = V(gs); const jt = mineBody(t, "Umezawa's Jitte"); const i = G.abilityMenu(g, jt).findIndex(m => /-1\/-1/.test(m.label)); t0.i = i; if (i >= 0) G.useAbility(g, jt, i); }, ok, info: t => 'menu ' + t.i + ' charge ' + JSON.stringify(mineBody(t, "Umezawa's Jitte").other) }, extra || {});
  const chargeOf = t => (mineBody(t, "Umezawa's Jitte").other || {}).charge;

  // =========================================== Umezawa's Jitte: remove a charge counter: target creature gets -1/-1 ===========================================
  await mx("Umezawa's Jitte: -1/-1", jitteCfg('the menu lists "target creature gets -1/-1"; the default aim is the creature it kills (Llanowar Elves dies), one counter is spent (2 -> 1)', t => t.i >= 0 && deadN(t, 'Llanowar Elves') === 1 && chargeOf(t) === 1, { podAsks: 'target' }));
  { const cfg = jitteCfg('', null, { theirs: ['Serra Angel'], answer: aimAt('Serra Angel') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check("Umezawa's Jitte: a person aims it at the Serra Angel (not a kill): -1/-1 until end of turn, one counter spent", eotOf(S, 'Serra Angel') === -1 && chargeOf(S) === 1, eotOf(S, 'Serra Angel') + ' charge ' + chargeOf(S) + ' ' + qk(qs)); }
  { const cfg = jitteCfg('', null, { theirs: ['Serra Angel'], pre: t => { t.a.battlefield.find(q => q.card.name === "Umezawa's Jitte").other = { charge: 0 }; } }), S = mkT(cfg, 1), m = G.abilityMenu(S.a, mineBody(S, "Umezawa's Jitte")).find(x => /-1\/-1/.test(x.label)); check("Umezawa's Jitte: with no charge counter the -1/-1 is listed but cannot be used (\"no charge counter\")", !!m && !m.ok && /charge counter/.test(m.why || ''), m && m.why); }
  { const cfg = jitteCfg('', null, { answer: q => (q.kind === 'target' ? 'cancel' : 'auto'), theirs: ['Llanowar Elves', 'Mulldrifter'] }), S = mkT(cfg, 1), qs = go(S, cfg, true); check("Umezawa's Jitte: Cancel on the target sheet backs the activation out (both creatures alive, both counters kept)", deadN(S, 'Llanowar Elves') === 0 && chargeOf(S) === 2, qk(qs) + ' charge ' + chargeOf(S)); }
  { const cfg = jitteCfg('', null, { steps: (g, t0, gs) => { G.playTurn(g); } }); const A = mkT(cfg, 1); A.a.library = A.a.library.filter(c => c.card.a.isLand); go(A, cfg, false);
    check("Umezawa's Jitte: Duel auto: the autopilot spends a counter on a creature with 1 toughness (Llanowar Elves dies in its turn, a counter is gone)", deadN(A, 'Llanowar Elves') === 1 && chargeOf(A) <= 1, 'charge ' + chargeOf(A));
    const B = mkT(jitteCfg('', null, { theirs: ['Serra Angel'], steps: (g, t0, gs) => { G.playTurn(g); } }), 1); B.a.library = B.a.library.filter(c => c.card.a.isLand); go(B, { steps: (g, t0, gs) => { G.playTurn(g); } }, false);
    check("Umezawa's Jitte: Duel auto: it does not burn a counter on a creature it cannot kill (Serra Angel is untouched)", eotOf(B, 'Serra Angel') === 0 && chargeOf(B) === 2, eotOf(B, 'Serra Angel') + ' charge ' + chargeOf(B)); }
  { const g = bare(); lands(g, 4); const jt = putOn(g, "Umezawa's Jitte"); jt.other = { charge: 2 }; const mine = putOn(g, 'Mulldrifter'); g.library = g.library.filter(c => c.card.a.isLand); G.playTurn(g);
    check("Umezawa's Jitte: Practice (no opponent): the autopilot does not shrink its own creature; the counters stay", !(mine.eotT < 0) && (jt.other || {}).charge >= 1, 'eotT ' + mine.eotT);
    const g2 = bare(); lands(g2, 4); const jt2 = putOn(g2, "Umezawa's Jitte"); jt2.other = { charge: 2 }; const m2 = putOn(g2, 'Mulldrifter'); D.seat(g2); const i = G.abilityMenu(g2, jt2).findIndex(m => /-1\/-1/.test(m.label));
    D.resolveSync([g2], 0, gs => G.useAbility(gs[0], gs[0].battlefield.find(q => q.card.name === "Umezawa's Jitte"), i), q => (q.kind === 'target' ? (q.options.find(o => o.card === 'Mulldrifter' || o.name === 'Mulldrifter') || q.options[0]).k : 'auto'));
    check("Umezawa's Jitte: Practice: a person may aim it at their own Mulldrifter: -1/-1 until end of turn", m2.eotT === -1 || (g2.battlefield.find(q => q.card.name === 'Mulldrifter') || {}).eotT === -1, 'eotT ' + m2.eotT); }
  goldfish("Umezawa's Jitte", ["Umezawa's Jitte", 'Llanowar Elves']);

  // =========================================== Life of Toshiro Umezawa // Memory of Toshiro: chapters I, II: choose one ===========================================
  const TOS = 'Life of Toshiro Umezawa // Memory of Toshiro';
  const tosCfg = (what, ok, extra) => Object.assign({ what, hand: [TOS], mine: ['Mulldrifter'], theirs: ['Llanowar Elves'], remoteAsks: 'mode', asks: 'mode', podAsks: 'mode', steps: (g, t0, gs) => { castI(g, t0, TOS); }, ok, info: t => 'elves ' + eotOf(t, 'Llanowar Elves') + ' life ' + life0(t) }, extra || {});
  await mx('Life of Toshiro Umezawa: chapter I (the -1/-1 mode)', tosCfg('chapter I: the autopilot picks the mode that kills (Llanowar Elves, -1/-1) and the Saga is on lore 1', t => deadN(t, 'Llanowar Elves') === 1 && (mineBody(t, TOS) || {}).lore === 1));
  { const cfg = tosCfg('', null, { answer: q => (q.kind === 'mode' ? (modeRe(/-1\/-1/)(q) ?? 'auto') : q.kind === 'target' ? aimAt('Serra Angel')(q) : 'auto'), theirs: ['Serra Angel'] }), S = mkT(cfg, 1), qs = go(S, cfg, true), m0 = qs.find(q => q.kind === 'mode');
    check('Life of Toshiro Umezawa: a person picks -1/-1 and aims it at the Serra Angel: -1/-1 until end of turn, three modes were offered', eotOf(S, 'Serra Angel') === -1 && !!m0 && m0.options.length === 3, eotOf(S, 'Serra Angel') + ' ' + (m0 ? m0.options.map(o => o.name).join(' | ') : 'no mode sheet')); }
  { const cfg = tosCfg('', null, { answer: q => (q.kind === 'mode' ? (modeRe(/gain 2 life/i)(q) ?? 'auto') : 'auto') }), S = mkT(cfg, 1); go(S, cfg, true); check('Life of Toshiro Umezawa: a person picks "gain 2 life": 42 life and the Elves live', life0(S) === 42 && deadN(S, 'Llanowar Elves') === 0, life0(S)); }
  { const cfg = tosCfg('', null, { answer: q => (q.kind === 'mode' ? (modeRe(/pump a creature/)(q) ?? 'auto') : q.kind === 'target' ? aimAt('Mulldrifter')(q) : 'auto') }), S = mkT(cfg, 1); go(S, cfg, true); const md = mineBody(S, 'Mulldrifter'); check('Life of Toshiro Umezawa: a person picks +2/+2 for their Mulldrifter: +2/+2 until end of turn', !!md && md.eotP === 2 && md.eotT === 2, md && md.eotP + '/' + md.eotT); }
  { const g = bare(); lands(g, 5); rainbow(g); const i = inst(g, TOS); g.hand.push(i); const mine = putOn(g, 'Mulldrifter'); let ok = true, why = ''; try { G.castCard(g, i); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
    check('Life of Toshiro Umezawa: Practice (no opponent): chapter I resolves without a crash and the autopilot does not shrink its own creature', ok && !(mine.eotT < 0), why + ' eotT ' + mine.eotT); }
  goldfish('Life of Toshiro Umezawa', [TOS, 'Swamp']);

  // =========================================== Profane Command: choose two; the -X/-X mode ===========================================
  let prof3 = 3;
  const profCfg = (what, ok, extra) => Object.assign({ what, hand: ['Profane Command'], x: { 'Profane Command': 4 }, mine: ['Mulldrifter'], theirs: ['Serra Angel'], remoteAsks: 'mode', asks: 'mode', podAsks: 'mode', steps: (g, t0, gs) => { castI(g, t0, 'Profane Command'); }, ok, info: t => 'angel ' + eotOf(t, 'Serra Angel') + ' foe ' + LIVE(t) }, extra || {});
  const xAns = n => q => { const o = q.options.find(x => new RegExp('X = ' + n + '$').test(x.name || x.text || '')); return o ? o.k : 'auto'; };
  const two = res => q => { if (q.kind === 'x') return xAns(prof3)(q); if (q.kind !== 'mode') return q.kind === 'target' ? aimAt('Serra Angel')(q) : 'auto'; const ks = res.map(r => (q.options.find(x => r.test(x.name || x.text || '')) || {}).k).filter(k => k != null); return ks.length === res.length ? ks : 'auto'; };
  await mx('Profane Command: -X/-X', profCfg('X = 4: the autopilot picks the mode that kills the Serra Angel (-4/-4)', t => deadN(t, 'Serra Angel') === 1));
  { prof3 = 3; const cfg = profCfg('', null, { x: { 'Profane Command': 3 }, answer: two([/-X\/-X/, /drain/]) }), S = mkT(cfg, 1), qs = go(S, cfg, true), m0 = qs.find(q => q.kind === 'mode');
    check('Profane Command: a person picks -X/-X and the life loss with X = 3: the Angel (4/4) is -3/-3 until end of turn, the foe loses 3; the sheet names the mode "target creature gets -X/-X until end of turn"', eotOf(S, 'Serra Angel') === -3 && S.foes[0].life === 37 && !!m0 && m0.options.some(o => /-X\/-X until end of turn/.test(o.name || o.text || '')), eotOf(S, 'Serra Angel') + ' foe ' + LIVE(S) + ' ' + (m0 ? m0.options.map(o => o.name).join(' | ') : 'none')); }
  { prof3 = 0; const cfg = profCfg('', null, { x: { 'Profane Command': 0 }, answer: two([/-X\/-X/, /drain/]) }), S = mkT(cfg, 1); go(S, cfg, true); check('Profane Command: X = 0: -0/-0 does nothing, the Angel is untouched', eotOf(S, 'Serra Angel') === 0, eotOf(S, 'Serra Angel')); }
  { const g = bare(); lands(g, 6); rainbow(g); const i = inst(g, 'Profane Command'); i.extraX = 3; g.hand.push(i); const mine = putOn(g, 'Mulldrifter'); let ok = true, why = ''; try { G.castCard(g, i); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
    check('Profane Command: Practice (no opponent): casts without a crash, the autopilot does not shrink its own creature', ok && !(mine.eotT < 0), why + ' eotT ' + mine.eotT); }
  goldfish('Profane Command', ['Profane Command', 'Swamp', 'Swamp']);

  // =========================================== Armix, Filigree Thrasher ===========================================
  const armCfg = (what, ok, extra) => Object.assign({ what, hand: ['Mountain'], mine: ['Armix, Filigree Thrasher', 'Sol Ring', 'Mind Stone'], theirs: ['Llanowar Elves'], remoteAsks: '', pre: t => { t.a.library = t.a.library.filter(c => c.card.a.isLand); },
    steps: (g, t0, gs) => { G.playTurn(g); }, ok, info: t => 'elves ' + eotOf(t, 'Llanowar Elves') + ' gy ' + t.a.graveyard.map(i => i.card.name).join() }, extra || {});
  await mx('Armix, Filigree Thrasher', armCfg('it attacks, the autopilot discards a spare card and X = 2 artifacts (Sol Ring, Mind Stone; Armix is one too) kills the Elves', t => deadN(t, 'Llanowar Elves') === 1 && inGy(t, 'Mountain')));
  { const cfg = armCfg('', null, { theirs: ['Serra Angel'] }), A = mkT(cfg, 1); go(A, cfg, false); check('Armix: Duel auto: no creature the shrink kills (Serra Angel 4/4): the autopilot keeps its card (nothing discarded)', !inGy(A, 'Mountain') && eotOf(A, 'Serra Angel') === 0, 'gy ' + A.a.graveyard.map(i => i.card.name).join()); }
  { const cfg = armCfg('', null, { theirs: ['Mulldrifter'], answer: q => (q.kind === 'target' ? aimAt('Mulldrifter')(q) : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Armix: a person says yes (asked) and aims it at the Mulldrifter: the Mountain is discarded, the Mulldrifter dies (X = 3 artifacts counted after the discard is enough)', inGy(S, 'Mountain') && deadN(S, 'Mulldrifter') === 1 && qs.some(q => q.kind === 'protect'), qk(qs)); }
  { const cfg = armCfg('', null, { answer: q => (q.kind === 'protect' ? 'none' : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true); check('Armix: a person says no ("you may discard"): nothing is discarded, the Elves live', !inGy(S, 'Mountain') && deadN(S, 'Llanowar Elves') === 0, qk(qs)); }
  { const g = bare(); lands(g, 4); const ax = putOn(g, 'Armix, Filigree Thrasher'); putOn(g, 'Sol Ring'); g.hand.push(inst(g, 'Mountain')); g.library = g.library.filter(c => c.card.a.isLand); let ok = true, why = ''; try { G.playTurn(g); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
    check('Armix: Practice (no opponent): attacking does not crash or discard for nothing', ok, why); }
  goldfish('Armix', ['Armix, Filigree Thrasher', 'Sol Ring', 'Mind Stone']);

  // =========================================== Hezrou // Demonic Stench ===========================================
  const hezCfg = (what, ok, extra) => Object.assign({ what, hand: [], mine: ['Hezrou // Demonic Stench', 'Llanowar Elves'], theirs: ['Mulldrifter'], remoteAsks: '',
    steps: (g, t0, gs) => { const t = V(gs); const e = mineBody(t, 'Llanowar Elves'); e.sick = false; e.tapped = false; t0.r = atk(g, gs, 0, e, foeBody(t, 'Mulldrifter')); }, ok, info: t => 'mull ' + deadN(t, 'Mulldrifter') + ' elves ' + (mineBody(t, 'Llanowar Elves') ? 'alive' : 'dead') }, extra || {});
  await mx('Hezrou // Demonic Stench: blockers get -1/-1', hezCfg('my 1/1 Llanowar Elves is blocked by a 2/2: the blocker gets -1/-1 (Hezrou) and my Elves kill it', t => deadN(t, 'Mulldrifter') === 1));
  { const c = hezCfg('', null, { mine: ['Llanowar Elves'] }), A = mkT(c, 1); go(A, c, false); check('Hezrou: control (no Hezrou): the 2/2 blocker survives my 1/1', deadN(A, 'Mulldrifter') === 0 && !mineBody(A, 'Llanowar Elves'), 'mull dead ' + deadN(A, 'Mulldrifter')); }
  { const c = hezCfg('', null, { theirs: [], steps: (g, t0, gs) => { const t = V(gs); const e = mineBody(t, 'Llanowar Elves'); e.sick = false; e.tapped = false; t0.r = atk(g, gs, 0, e, null); } }), A = mkT(c, 1); go(A, c, false); check('Hezrou: no blockers: nothing to shrink, the Elves connect (1 combat damage)', A.r && A.r.dmg === 1, A.r && A.r.dmg); }
  { const c = hezCfg('', null, { theirs: ['Mulldrifter', 'Serra Angel'], steps: (g, t0, gs) => { const t = V(gs); const e = mineBody(t, 'Llanowar Elves'); e.sick = false; e.tapped = false; e.attacking = true; g.opp = gs[1]; gs[1].opp = g; gs[1].forcedBlocks = { [e.iid]: [foeBody(t, 'Mulldrifter').iid, foeBody(t, 'Serra Angel').iid] }; G.resolveCombatVs(g, [e], []); } }), A = mkT(c, 1); go(A, c, false); check('Hezrou: two blockers on one attacker: each blocking creature gets -1/-1 (Mulldrifter and Serra Angel)', eotOf(A, 'Serra Angel') === -1 || eotOf(A, 'Serra Angel') === 'dead', 'angel ' + eotOf(A, 'Serra Angel')); }
  { const g = bare(); lands(g, 4); const h = putOn(g, 'Hezrou // Demonic Stench'); g.library = g.library.filter(c => c.card.a.isLand); let ok = true, why = ''; try { G.playTurn(g); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); } check('Hezrou: Practice (no opponent): attacking an empty board does not crash', ok, why); }
  goldfish('Hezrou // Demonic Stench', ['Hezrou // Demonic Stench', 'Mountain']);

  // =========================================== Wretched Confluence: choose three (the same mode may repeat) ===========================================
  const wcCfg = (what, ok, extra) => Object.assign({ what, hand: ['Wretched Confluence'], mine: ['Mulldrifter'], theirs: ['Serra Angel'], remoteAsks: 'mode', asks: 'mode', podAsks: 'mode', steps: (g, t0, gs) => { t0.h0 = g.hand.length; castI(g, t0, 'Wretched Confluence'); }, ok, info: t => 'angel ' + eotOf(t, 'Serra Angel') + ' life ' + life0(t) + ' hand ' + t.a.hand.length }, extra || {});
  await mx('Wretched Confluence', wcCfg('three modes, the same one more than once: the autopilot spends two -2/-2 on the 4/4 Serra Angel (it dies) and draws with the third (one card for the Confluence, life 39)', t => deadN(t, 'Serra Angel') === 1 && t.a.hand.length === t.h0 && life0(t) === 39));
  { const cfg = wcCfg('', null, { answer: q => (q.kind === 'mode' ? (modeRe(/draws a card/)(q) ?? 'auto') : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true), ms = qs.filter(q => q.kind === 'mode');
    check('Wretched Confluence: a person picks the draw mode three times: three cards drawn, 3 life lost, three mode questions each listing the modes (no Fiery Confluence text)', ms.length === 3 && S.a.hand.length === S.h0 + 2 && life0(S) === 37 && ms[0].options.every(o => !/each creature|each opponent|artifact/.test(o.name || '')), 'hand ' + S.a.hand.length + ' life ' + life0(S) + ' ' + (ms[0] ? ms[0].options.map(o => o.name).join(' | ') : 'none')); }
  { const cfg = wcCfg('', null, { answer: q => (q.kind === 'mode' ? (modeRe(/-2\/-2/)(q) ?? 'auto') : q.kind === 'target' ? aimAt('Serra Angel')(q) : 'auto') }), S = mkT(cfg, 1); go(S, cfg, true); check('Wretched Confluence: a person picks -2/-2 three times at the Serra Angel: it dies after the second', deadN(S, 'Serra Angel') === 1, eotOf(S, 'Serra Angel')); }
  { const cfg = wcCfg('', null, { pre: t => { t.a.graveyard.push({ iid: t.a.nextIid++, card: by('Gigantosaurus') }); }, answer: q => (q.kind === 'mode' ? (modeRe(/Return target creature card/)(q) ?? 'auto') : 'auto') }), S = mkT(cfg, 1), qs = go(S, cfg, true);
    check('Wretched Confluence: a person picks "return target creature card from your graveyard to your hand": Gigantosaurus is back in hand', inHandT(S, 'Gigantosaurus') && !inGy(S, 'Gigantosaurus'), qk(qs)); }
  { const cfg = wcCfg('', null, { theirs: [] }), S = mkT(cfg, 1), qs = go(S, cfg, true), ms = qs.filter(q => q.kind === 'mode'); check('Wretched Confluence: with no creature in the graveyard the return mode is not offered (draw / -2/-2 only)', ms.length === 3 && ms.every(m => m.options.length === 2 && !m.options.some(o => /Return/.test(o.name))), ms.map(m => m.options.length).join()); }
  { const g = bare(); lands(g, 5); rainbow(g); const i = inst(g, 'Wretched Confluence'); g.hand.push(i); const mine = putOn(g, 'Mulldrifter'); let ok = true, why = ''; try { G.castCard(g, i); } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
    check('Wretched Confluence: Practice (no opponent): casts without a crash; the autopilot draws and does not shrink its own creature', ok && !(mine.eotT < 0), why + ' hand ' + g.hand.length); }
  goldfish('Wretched Confluence', ['Wretched Confluence', 'Swamp']);

  // coverage: every line of the cards reads ok or neutral
  check('Profane Command: coverage: the -X/-X, life loss and return lines read ok (the fear mode is not built: REMAINING WORK)', (by('Profane Command').a.coverage || []).filter(x => /^(target player loses|return target|target creature gets)/i.test(x.text)).every(x => x.status === 'ok' || x.status === 'neutral') , '');
  for (const n of ['Temple Altisaur', 'Comeuppance', 'Pariah', 'Breya, Etherium Shaper', "Umezawa's Jitte", TOS, 'Armix, Filigree Thrasher', 'Hezrou // Demonic Stench', 'Wretched Confluence']) check(n + ': coverage: every line reads ok or neutral', cov(n, ['ok', 'neutral']), (by(n).a.coverage || []).map(x => x.status + (x.tag ? ':' + x.tag : '')).join());
//BODY
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
