// r20-06: (1) the autopilot scavenges (CR 702.97a: sorcery speed, +1/+1 counters equal to the exiled card's power on a creature of its own) and a characteristic-defining power counts in the graveyard (Boneyard Mycodrax,
// Dodgy Jalopy); (2) the R19-05 Star Trek thresholds (Gaseous / Subspace Anomaly, Picard, Scott) are MEASURED on tests/fixtures/r20-06-trek-deck.json (not a built-in deck) and set by the numbers (docs/agents/R20-06.md).
// Target timing: the person's Scavenge target is picked as the ability goes on the stack (the 'scavenge' sheet; Cancel backs it out). The autopilot picks its own creature at once. Nothing else here is a target.
// Modes: Practice | goldfish | Duel auto (a / b) | Duel seated | Pod (+ a person) | Remote. Every label starts with '<card> [mode]'. Run: VERBOSE=1 node tools/matrix-check.js --strict tests/engine/r20-06.test.js
const X = require('./ct51-lib.js')(["Gaseous Anomaly", "Subspace Anomaly", "U.S.S. Stargazer, Here and There", "Captain Jean-Luc Picard", "Bannerhide Krushok", "Boneyard Mycodrax", "Dodgy Jalopy", "Chief Montgomery Scott", "Goblin Chainwhirler", "U.S.S. Enterprise-D, Galaxy-Class"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => { const r = X.cast(g, n, true); const sp = SPEC[n]; if (sp && sp.act) sp.act(g, r); return r; }, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const by = (g, n) => g.battlefield.find(p => p.card.name === n);
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(e => re.test(e.label + ' ' + e.cost) && e.ok);
const planets = g => g.battlefield.filter(p => p.card.name === 'New Planet');
const GA = 'Gaseous Anomaly', SA = 'Subspace Anomaly', STZ = 'U.S.S. Stargazer, Here and There', PIC = 'Captain Jean-Luc Picard', SCOTT = 'Chief Montgomery Scott', VOX = 'Võx, Child of the Collective';
const fresh = (g, p) => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const SPEC = {};
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
const REMOTE = [];
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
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


const ENT = 'U.S.S. Enterprise-D, Galaxy-Class', OFF = { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['R'], subtypes: ['Officer'], keywords: [], artifact: false, name: 'Officer' };
const ready = g => { g.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; }); g.combatDone = true; g.activeTurn = true; };
const picScene = (g, n) => { g.battlefield = []; lands(g, 6, 'Swamp'); const p = fresh(g, putOn(g, PIC)); for (let i = 0; i < n; i++) G.applyEffects(g, [OFF], null, [], null); g.library = [STZ, ENT, 'Island', 'Plains'].map(x => X.inst(g, x)); g.hand = []; ready(g); return p; };
const scoScene = (g, hand) => { g.battlefield = []; const p = fresh(g, putOn(g, SCOTT)); lands(g, 3, 'Swamp'); lands(g, 3, 'Island'); lands(g, 2, 'Plains'); g.hand = hand.map(x => X.inst(g, x)); ready(g); return p; };
const anoScene = (g, name, hand) => { g.battlefield = []; lands(g, 7, 'Island'); lands(g, 2, 'Plains'); putOn(g, name); g.hand = hand.map(x => X.inst(g, x)); ready(g); return by(g, name); };
const auto = g => G.useAbilities(g);
const gone = (g, n) => !by(g, n) && g.graveyard.some(i => i.card.name === n);
const SCENES = {
  [PIC]: { yes: g => { picScene(g, 6); auto(g); const e = by(g, STZ) || by(g, ENT); return !!e && e.charge === 7 && g.battlefield.filter(q => q.tapped && (q.card.name === 'Officer' || q.card.name === PIC)).length === 7; }, no: g => { picScene(g, 5); auto(g); return !by(g, STZ) && !by(g, ENT); } },
  [SCOTT]: { yes: g => { const p = scoScene(g, ['Wurmcoil Engine']); auto(g); const w = by(g, 'Wurmcoil Engine'); return !!w && w.counters === 3 && p.tapped; }, no: g => { const p = scoScene(g, ['Memnite', 'Island']); auto(g); return !by(g, 'Memnite') && !p.tapped; } },
  [GA]: { yes: g => { anoScene(g, GA, ['Island']); const h = g.hand.length; auto(g); return gone(g, GA) && g.hand.length === h + 2 && planets(g).length === 1; }, no: g => { anoScene(g, GA, ['Island', 'Island', 'Island', 'Island', 'Island', 'Island']); auto(g); return !!by(g, GA); } },
  [SA]: { yes: g => { anoScene(g, SA, []); auto(g); return gone(g, SA) && g.battlefield.filter(q => q.card.name === 'Officer').length === 2 && planets(g).length === 1; }, no: g => { anoScene(g, SA, []); g.combatDone = false; auto(g); return !!by(g, SA); } },
};
for (const C of [PIC, SCOTT, GA, SA]) {
  const S = SCENES[C];
  T(`${C} [Practice]`, () => { const g = X.bare(3); check(`${C} [Practice]: the autopilot uses it with the payoff, no throw`, S.yes(g)); const g2 = X.bare(3); check(`${C} [Practice]: and leaves it alone without the payoff`, S.no(g2)); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', STZ].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 6; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 14 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 6 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 6, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); check(`${C} [Duel auto a]: the first seat's autopilot uses it with the payoff`, S.yes(s.a)); const s2 = duel(); check(`${C} [Duel auto a]: and not without it`, S.no(s2.a)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); check(`${C} [Duel auto b]: the second seat's autopilot uses it with the payoff (the first seat's board untouched)`, S.yes(s.b) && s.a.battlefield.length === 0); const s2 = duel(); check(`${C} [Duel auto b]: and not without it`, S.no(s2.b)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); return s; };
    const p1 = mk(), p2 = mk(); S.yes(p1.a); let ok = null; const qs = X.seated(p2.a, undefined, () => { ok = S.yes(p2.a); });
    check(`${C} [Duel seated] legal options: every question it asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, ok && dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'an activated ability with no cast to back out of; its menu entry was proven in r18-02');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => putOn(gs[(i + 1) % 4], 'Serra Angel')); const before = gs.slice(1).map(o => o.battlefield.length); check(`${C} [Pod]: the autopilot uses it; the three opponents' boards are untouched`, S.yes(gs[0]) && gs.slice(1).every((o, i) => o.battlefield.length === before[i]) && gs.slice(1).every(o => !o.battlefield.some(q => q.card.name === 'New Planet' || q.card.name === 'Officer'))); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); S.yes(gs[0]); return gs; };
    const a = pod(), b = pod(); S.yes(a[0]); const qs = X.seated(b[0], undefined, () => S.yes(b[0]));
    check(`${C} [Pod with a person]: a person taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
}
// Picard and Scott ask a search sheet when a person plays; with the autopilot in the other device both seats must stay equal
REMOTE.push(async () => {
  for (const s of [0, 1]) for (const C of [PIC, SCOTT, GA, SA]) {
    const r = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; if (C === PIC) picScene(gs[s], 6); else if (C === SCOTT) scoScene(gs[s], ['Wurmcoil Engine', 'Memnite', STZ]); else anoScene(gs[s], C, ['Island']); gs[1 - s].activeTurn = false; return { gs }; }, gs => auto(gs[s]), q => 'auto');
    check(`${C} [Remote s${s}] the autopilot play is the same on both devices, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' '));
  }
});
// ==================== scavenge: the autopilot and the person's menu ====================
const KR = 'Bannerhide Krushok', MY = 'Boneyard Mycodrax', DJ = 'Dodgy Jalopy', SCV = [KR, MY, DJ];
const PW = { [KR]: 4, [MY]: 3, [DJ]: 5 };          // the power the card has in the graveyard in the scene: printed 4; 3 other creature cards; Serra Angel's mana value 5
const hasCtr = (p, n) => (p.counters || 0) === n;
const scavScene = (g, C, o) => { o = o || {}; g.battlefield = []; lands(g, 3, 'Forest'); lands(g, 4, 'Swamp'); lands(g, 2, 'Island'); const angel = o.noCreature ? null : fresh(g, putOn(g, o.small ? 'Memnite' : 'Serra Angel'));
  const it = X.inst(g, C); g.graveyard = [it]; if (C === MY) for (let k = 0; k < (o.others == null ? 3 : o.others); k++) g.graveyard.push(X.inst(g, 'Memnite'));
  g.hand = o.hand ? [X.inst(g, o.hand)] : []; g.activeTurn = o.foe ? false : true; g.combatDone = !!o.post; if (o.tapAll) g.battlefield.forEach(q => { if (q.asLand) q.tapped = true; }); return { it, angel }; };
const exiled = (g, C) => g.exile.some(i => i.card.name === C) && !g.graveyard.some(i => i.card.name === C);
const scavYes = (g, C, o) => { const s = scavScene(g, C, o); auto(g); return !!s.angel && hasCtr(s.angel, PW[C]) && exiled(g, C); };
const scavNo = (g, C, o) => { const s = scavScene(g, C, o); auto(g); return g.graveyard.some(i => i.card.name === C) && !g.exile.some(i => i.card.name === C) && (!s.angel || !(s.angel.counters > 0)); };
const NOS = C => [['on the foe\'s turn (sorcery speed only)', { foe: true }], ['with no creature of its own to put the counters on', { noCreature: true }], ['with a spell in hand that wants the mana', { hand: 'Wurmcoil Engine' }], ['when it cannot pay (every land tapped)', { tapAll: true }]].concat(C === MY ? [['when the power is only 1 (one other creature card)', { others: 1 }]] : C === DJ ? [['when the power is 0 (the only creature is a Memnite)', { small: true }]] : []);
const scavMenu = (g, it) => G.abilityMenu(g, it).find(e => /^Scavenge/.test(e.label));
for (const C of SCV) {
  const pw = PW[C];
  T(`${C} [Practice]`, () => { const g = X.bare(3); check(`${C} [Practice]: the autopilot scavenges before combat: ${pw} +1/+1 counters on Serra Angel and the card is exiled (power as it last existed in the graveyard)`, scavYes(g, C)); });
  T(`${C} [Practice] after combat`, () => { const g = X.bare(3); check(`${C} [Practice] after combat: still scavenges in the second main phase`, scavYes(g, C, { post: true })); });
  T(`${C} [Practice] no`, () => { const bad = NOS(C).filter(([w, o]) => !scavNo(X.bare(3), C, o)).map(x => x[0]); check(`${C} [Practice] no: it leaves the card in the graveyard ${NOS(C).map(x => x[0]).join('; ')}`, bad.length === 0, bad.join('; ')); });
  T(`${C} [Practice] menu`, () => { const g = X.bare(3); const s = scavScene(g, C); const e = scavMenu(g, s.it); check(`${C} [Practice] menu: a person's graveyard menu says "${e && e.label}" with the same ${pw} counters (a CDA power counts in the graveyard)`, !!e && e.ok && new RegExp('put ' + pw + ' \\+1/\\+1 counters').test(e.label)); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Swamp', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', 'Lightning Bolt', 'Counterspell'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : n === 'Memnite' ? 10 : 8 })), []);
    let err = null, done = 0, scav = 0; try { for (let sd = 1; sd <= 10; sd++) { const r = G.simulate(d2, Object.assign({}, O, { turns: 14 }), 900 + sd); done++; if (r.exile.some(i => i.card.name === C)) scav++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 10 seeded goldfish games with six copies finish, no throw or hang (${scav} games ended with a copy exiled)`, !err && done === 10, err ? String(err.stack || err).slice(0, 200) : done); });
  for (const side of ['a', 'b']) T(`${C} [Duel auto ${side}]`, () => { const s = duel(), o = side === 'a' ? 'b' : 'a'; putOn(s[o], 'Wurmcoil Engine'); const sc = scavScene(s[side], C); s[o].activeTurn = false; let err = null; try { G.castPhase(s[side]); } catch (e) { err = e; }
    check(`${C} [Duel auto ${side}]: seat ${side}'s autopilot scavenges in its own main phase onto its own creature (${sc.angel.counters || 0} counters), none of the opponent's permanents gets a counter (${err ? String(err.stack).slice(0, 80) : 'no error'})`, !err && hasCtr(sc.angel, pw) && exiled(s[side], C) && s[o].battlefield.every(q => !(q.counters > 0))); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); scavScene(s.a, C); putOn(s.b, 'Wurmcoil Engine'); s.b.activeTurn = false; return s; };
    const p1 = mk(), p2 = mk(); G.castPhase(p1.a); const qs = X.seated(p2.a, undefined, () => G.castPhase(p2.a));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's main phase (${qs.map(x => x.d.kind).join() || 'no question'}), only legal options`, legalQs(qs) && dumpEq([p1.a, p1.b], [p2.a, p2.b]) && exiled(p2.a, C));
    const u = duel(); const s = scavScene(u.a, C); putOn(u.a, 'Llanowar Elves'); D.seat(u.a); let n = 0, asked = null, opts = null; const idx = gs => G.abilityMenu(gs[0], gs[0].graveyard.find(i => i.card.name === C)).findIndex(e => /^Scavenge/.test(e.label));
    const r = D.resolveSync([u.a, u.b], 0, gs => G.useAbility(gs[0], gs[0].graveyard.find(i => i.card.name === C), idx(gs)), qq => { if (qq.kind !== 'target') return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.what; opts = (qq.options || []).map(o => o.card ? o.card.name : String(o)); return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the 'scavenge' creature sheet (${opts}) appears as the ability goes on the stack, lists only creatures, and Cancel backs it out: nothing paid, the card stays in the graveyard`, r === D.CANCEL && asked === 'scavenge' && !!opts && opts.every(x => x === 'Serra Angel' || x === 'Llanowar Elves') && u.a.graveyard.some(i => i.card.name === C) && u.a.battlefield.filter(x => x.tapped && x.asLand).length === 0 && !(s.angel.counters > 0)); });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.slice(1).forEach(o => { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; }); const sc = scavScene(gs[0], C); G.castPhase(gs[0]);
    check(`${C} [Pod]: the autopilot scavenges onto its own creature; none of the three opponents' boards or creatures is touched`, hasCtr(sc.angel, pw) && exiled(gs[0], C) && gs.slice(1).every(o => o.battlefield.every(q => !(q.counters > 0)))); });
  T(`${C} [Pod with a person]`, () => { const mk = () => { const gs = pod(); gs.slice(1).forEach(o => { putOn(o, 'Wurmcoil Engine'); o.activeTurn = false; }); scavScene(gs[0], C); return gs; };
    const a = mk(), b = mk(); G.castPhase(a[0]); const qs = X.seated(b[0], undefined, () => G.castPhase(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join() || 'no question'})`, legalQs(qs) && dumpEq(a, b) && exiled(b[0], C)); });
  for (const sd of [0, 1]) REMOTE.push(async () => { try {
    const bd = () => { const r = mkRemote(C, sd); const g = r.gs[sd]; scavScene(g, C); putOn(g, 'Llanowar Elves'); r.gs[1 - sd].activeTurn = false; return r; };
    const r = await remote(bd, gs => { const g = gs[sd]; return G.useAbility(g, g.graveyard.find(i => i.card.name === C), G.abilityMenu(g, g.graveyard.find(i => i.card.name === C)).findIndex(e => /^Scavenge/.test(e.label))); }, qq => qq.kind === 'target' ? Math.min(sd, Math.max(0, (qq.options || []).length - 1)) : 'auto');
    const g = r.devs[0].gs[sd], got = g.battlefield.filter(p => p.counters > 0);
    check(`${C} [Remote s${sd}]: the 'scavenge' creature sheet reaches seat ${sd} (log: ${r.log.join(' ')}); seat ${sd} picks option ${sd} (${got.map(p => p.card.name)}); both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(`${sd}:target`) && got.length === 1 && got[0].counters === pw && exiled(g, C), r.log.join(' ') + (r.desync ? ' desync ' + r.desync : '') + (r.hang ? ' HANG' : ''));
  } catch (e) { check(`${C} [Remote s${sd}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } });
}

// ==================== the measured thresholds (docs/agents/R20-06.md) ====================
{
  const fs = require('fs'), path = require('path');
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'r20-06-trek-deck.json'), 'utf8'));
  const deckT = G.buildDeck(fx.cards.map(([n, q]) => Object.assign(X.find(n), { qty: q })), []);
  const kills = (r, N) => { const out = []; for (let sd = 1; sd <= N; sd++) { const g = G.simulate(deckT, Object.assign({}, O, { turns: 12 }, r ? { r1905: r } : {}), 9000 + sd); out.push(g.killTurn == null ? 13 : g.killTurn); } return out; };
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  for (const [C, tight, why] of [[GA, { annHand: 0 }, 'never drawing (hand limit 0)'], [SA, { annCre: 4 }, 'a creature limit of 4']]) T(`${C} [goldfish] measured`, () => {
    const def = kills(null, 120), alt = kills(tight, 120), dm = mean(def), am = mean(alt);
    check(`${C} [goldfish] measured: on the fixture deck (120 paired seeds, 12 turns) the shipped thresholds (annHand 5, annCre 8, scottMv 1) kill no later than ${why}: mean kill turn ${dm.toFixed(3)} vs ${am.toFixed(3)}`, dm <= am + 1e-9, dm.toFixed(3) + ' vs ' + am.toFixed(3)); });
  T(`${PIC} [goldfish] measured`, () => { let n = 0, err = null; try { for (let sd = 1; sd <= 60; sd++) { const g = G.simulate(deckT, Object.assign({}, O, { turns: 12 }), 9500 + sd); if (g.battlefield.some(p => p.card.name === STZ || p.card.name === ENT) ) n++; } } catch (e) { err = e; }
    check(`${PIC} [goldfish] measured: 60 seeded fixture games run clean with Picard and both Spacecraft in the deck (${n} ended with a Spacecraft on the battlefield)`, !err, err ? String(err.stack).slice(0, 160) : n); });
  T(`${SCOTT} [goldfish] measured`, () => { let err = null; try { kills({ scottMv: 1 }, 60); kills({ scottMv: 99 }, 60); } catch (e) { err = e; } check(`${SCOTT} [goldfish] measured: 60 seeded fixture games at the shipped mana-value limit and at "never" run clean`, !err, err ? String(err.stack).slice(0, 160) : 'ok'); });
}
// boundaries of the shipped numbers (the measured scenes in docs/agents/R20-06.md)
T(`${GA} [Practice] boundary`, () => { const yes = (g, k) => { anoScene(g, GA, new Array(k).fill('Island')); const h = g.hand.length; auto(g); return gone(g, GA) && g.hand.length === h + 2; }; check(`${GA} [Practice] boundary: it draws with 5 cards in hand (7 after, no discard) and not with 6`, yes(X.bare(3), 5) && !yes(X.bare(3), 6)); });
T(`${SA} [Practice] boundary`, () => { const run = (g, k) => { anoScene(g, SA, []); for (let i = 0; i < k; i++) G.applyEffects(g, [OFF], null, [], null); auto(g); return gone(g, SA); }; check(`${SA} [Practice] boundary: it makes Officers with 7 creatures and not with 8`, run(X.bare(3), 7) && !run(X.bare(3), 8)); });
T(`${SCOTT} [Practice] boundary`, () => { const stuck = (g, n) => { const p = scoScene(g, [n]); auto(g); const w = by(g, n); return !!w && w.counters > 0 && p.tapped; }; check(`${SCOTT} [Practice] boundary: a colour-stuck 3-drop (Goblin Chainwhirler, no red mana) is put in with counters; a mana value 0 card is left alone`, stuck(X.bare(3), 'Goblin Chainwhirler') && !stuck(X.bare(3), 'Memnite')); });

(async () => { for (const f of REMOTE) await f(); X.done(); })();
