// r21-01: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/r21-01.test.js
const X = require('./ct51-lib.js')(["Gwyndala, the Progeny", "Culber and Stamets, Star-Crossed", "Photosynthetic Physician", "Starfleet Spanner Jockey", "Astute Terraformer", "Starfleet Academy", "Spot, Felis catus", "Locutus of Borg", "Ambulatory Reactor", "Bonesplitter", "Reliquary Tower", "Command Tower", "Wastes", "The Duras Sisters"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// cast = the forced cast; a card's SPEC may add pre(g) (set the scene before the cast) and after(g) (what happens next: its abilities used), so every mode plays the whole card
const cast = (g, n) => { const SP = SPEC[n] || {}; if (SP.pre) SP.pre(g); const r = X.cast(g, n, true); if (SP.after) SP.after(g); return r; };
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
const REMOTE = [];

const on = (g, n) => g.battlefield.find(p => p.card.name === n);
const foes = g => g.match && g.match.players ? g.match.players.filter(x => x !== g) : (g.opp ? [g.opp] : []);          // every opponent (a pod's three, a duel's one, none in Practice)
const tok = (g, name) => g.battlefield.filter(q => q.token && q.card.name === name);
const isCr = q => /Creature/.test(q.card.type_line || '');
const tappedLands = g => g.battlefield.filter(q => q.asLand && q.tapped).length;
const ready = (g, n) => { const p = typeof n === 'string' ? on(g, n) : n; p.sick = false; p.enteredTurn = 1; g.activeTurn = true; return p; };
const kill = (g, n) => { const p = on(g, n), ev = []; G.sacPerm(g, p, ev); G.flushLeaves(g, ev); };
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const useRe = (g, p, re) => { const k = menuIdx(g, p, re); if (k < 0) return false; G.useAbility(g, p, k); return true; };
const basics = g => { for (const b of ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest']) if (!g.battlefield.some(q => q.card.name === b)) lands(g, 2, b); };          // a Practice table has no lands: the same ten lands (five names) a duel board gets
const when = (g, play) => { const rec = []; g.ask = (gg, d) => { D.question(gg, d); rec.push({ kind: d.kind, what: d.what, nopts: (d.options || []).length, opts: (d.options || []).map(o => o && o.card ? o.card.name : o && o.text || String(o)), onStack: G.stackView(g).map(x => x.kind + ':' + (x.card && x.card.name)), bf: g.battlefield.map(q => q.card.name), ctr: g.battlefield.reduce((t, q) => t + (q.counters || 0), 0), fl: g.floating.length, cancel: !!d.cancel }); return undefined; }; try { play(); } finally { g.ask = null; } return rec; };
const JOCK = new WeakMap(), TP0 = new WeakMap();          // JOCK: canAttack readings; TP0: lands tapped before the ability (a cast really taps the card's own cost)
const typesOf = g => { const ty = new Set(); for (const q of g.battlefield) { if (!isCr(q)) continue; const tl = String(q.card.type_line || ''), i = tl.indexOf('\u2014'); if (/\bBorg\b/.test(tl.slice(0, i < 0 ? tl.length : i + 40)) && /\bBorg\b/.test(tl)) continue; if (i >= 0) tl.slice(i + 1).trim().split(/\s+/).forEach(w => ty.add(w)); } return ty.size; };
const sameColor = g => g.floating.length > 0 && g.floating.every(f => f.colors.size === 1 && [...f.colors][0] === [...g.floating[0].colors][0]);
// Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>'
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

// ---- Gwyndala, the Progeny: probe kinds [none]; type Legendary Creature — Vau-N'Akat Advisor
{
  const C = "Gwyndala, the Progeny", Svvde5x = SPEC[C] = {
    // Gwyndala enters: a colorless Equipment token "Neuroflux Heirloom" (+1/+1, equip {2}) is created and attached to her (a 2/2); then {2}: each Equipment token you control becomes a copy of target Equipment you control until end of turn
    // (the scene has a Bonesplitter: the token becomes a Bonesplitter, Gwyndala is a 3/1). The target is chosen as the ability goes on the stack (602.2b).
    pre: g => { basics(g); putOn(g, 'Bonesplitter'); },
    after: g => { ready(g, C); useRe(g, on(g, C), /becomes a copy/i); },
    expect: (g, os, mode) => { const gw = on(g, C), eq = g.battlefield.filter(q => q.token && q.card.a.isEquipment); return !!gw && eq.length === 1 && eq[0].attachedTo === gw.iid && (mode === 'remote' || (eq[0].card.name === 'Bonesplitter' && G.powerOf(g, gw) === 3 && G.toughnessOf(g, gw) === 1)) && os.every(o => !o.battlefield.some(q => q.token && q.card.a.isEquipment)); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Svvde5x.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Svvde5x.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Svvde5x.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  { const t = duel(); board(t.a, t.b, C); putOn(t.a, 'Bonesplitter'); X.cast(t.a, C, true); ready(t.a, C); D.seat(t.a); let asked = null; const tapped0 = tappedLands(t.a), before = tok(t.a, 'Neuroflux Heirloom').length;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.useAbility(gs[0], on(gs[0], C), menuIdx(gs[0], on(gs[0], C), /becomes a copy/i)), qq => { if (qq.kind === 'target' && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(`${C} [Duel seated] Cancel: the Equipment is picked as the ability goes on the stack, Cancel on it backs the activation out (no mana spent, the token unchanged)`, r === D.CANCEL && asked !== null && tappedLands(t.a) === tapped0 && tok(t.a, 'Neuroflux Heirloom').length === before && before === 1, 'asked ' + asked + ' result ' + String(r)); }
  { const t = duel(); board(t.a, t.b, C); putOn(t.a, 'Bonesplitter'); X.cast(t.a, C, true); ready(t.a, C); const rec = when(t.a, () => useRe(t.a, on(t.a, C), /becomes a copy/i)); const k = rec.findIndex(x => x.kind === 'target'), i = rec.findIndex(x => x.kind === 'resolve');
    check(`${C} [Duel seated] timing: the Equipment is chosen while the ability goes on the stack (602.2b), before it resolves, and only Equipment you control is offered (${k >= 0 ? rec[k].opts.join('/') : ''})`, k >= 0 && (i < 0 || k < i) && rec[k].opts.length === 2 && rec[k].opts.every(n => n === 'Bonesplitter' || n === 'Neuroflux Heirloom'), JSON.stringify(rec.map(x => x.kind))); }
  { const g = X.bare(3); basics(g); putOn(g, 'Bonesplitter'); cast(g, C); const gw = on(g, C); const tk = tok(g, 'Bonesplitter')[0]; check(`${C} [Practice] until end of turn: at the end step the token is the Neuroflux Heirloom again (Gwyndala 2/2)`, !!tk && (() => { G.endTurn(g); const t2 = g.battlefield.find(q => q.token && q.card.a.isEquipment); return !!t2 && t2.card.name === 'Neuroflux Heirloom' && G.powerOf(g, on(g, C)) === 2; })(), tk ? 'copy seen' : 'no copy'); }
  { const g = X.bare(3); basics(g); X.cast(g, C, true); ready(g, C); const k = menuIdx(g, on(g, C), /becomes a copy/i); G.useAbility(g, on(g, C), k); check(`${C} [Practice] target is the token itself: the only Equipment, so it "copies" itself and nothing breaks (still the Neuroflux Heirloom, attached)`, tok(g, 'Neuroflux Heirloom').length === 1 && tok(g, 'Neuroflux Heirloom')[0].attachedTo === on(g, C).iid); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Svvde5x.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the Equipment pick: each seat answers with a DIFFERENT one of its two legal Equipment (option index s)
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => qq.kind === 'target' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const done = gs => Svvde5x.expect(gs[s], [gs[1 - s]], 'remote') && tok(gs[s], s === 0 ? 'Bonesplitter' : 'Neuroflux Heirloom').length === 1;
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:target), it picks option ${s} (${s === 0 ? 'Bonesplitter: the token becomes a copy' : 'the token itself: no change'}); both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Culber and Stamets, Star-Crossed: probe kinds [mode, target], steps mode > target, hidden target, first mode with 2 options, cast-time true; type Legendary Creature — Human Doctor Artificer
{
  const C = "Culber and Stamets, Star-Crossed", Sda4l4u = SPEC[C] = {
    // When they enter, choose one: a +1/+1 counter on target creature, or two mana of any one color (ONE color for both mana, 106.1b). The mode and (mode 1) the target are chosen as the trigger goes on the stack (603.3c, 700.2).
    // The autopilot takes the counter on its own creature; a seat that picks mode 2 gets two mana of one color; in a pod and a duel nothing happens to an opponent.
    pre: g => { if (!g.battlefield.some(q => isCr(q))) putOn(g, 'Llanowar Elves'); },
    expect: (g, os, mode) => { const cs = g.battlefield.filter(q => isCr(q) && (q.counters || 0) > 0), n = cs.reduce((t, q) => t + q.counters, 0), mana = g.floating.length === 2 && sameColor(g);
      return os.every(o => o.battlefield.every(q => !(q.counters > 0)) && o.floating.length === 0) && (mode === 'remote' ? (n === 1 && g.floating.length === 0) || (n === 0 && mana) : n === 1 && g.floating.length === 0); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sda4l4u.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sda4l4u.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sda4l4u.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] sequence: the questions arrive in the order mode > target`, qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)).join('>') === "mode>target", qs.map(x => x.d.kind).join('>'));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the mode and target are chosen by an enters trigger: the creature is already on the battlefield, so a trigger has no Cancel (603.3); the picks are made as the trigger goes on the stack (the timing check below)');
  { const s = duel(); board(s.a, s.b, C); const rec = when(s.a, () => cast(s.a, C)); const m = rec.find(x => x.kind === 'mode'), t = rec.find(x => x.kind === 'target');
    check(`${C} [Duel seated] timing: the mode sheet (two modes) and the creature target are chosen as the enters trigger goes on the stack (603.3c): Culber and Stamets is already on the battlefield, and nothing of the trigger has happened yet (no counter, no mana)`, !!m && !!t && m.nopts === 2 && m.bf.includes(C) && t.bf.includes(C) && m.ctr === 0 && t.ctr === 0 && m.fl === 0 && t.fl === 0 && rec.indexOf(m) < rec.indexOf(t), JSON.stringify(rec.map(x => x.kind))); }
  { const s = duel(); board(s.a, s.b, C); let colorOpts = null; const qs = X.seated(s.a, (d, q) => { if (d.kind === 'mode') return [d.options[1]]; if (d.kind === 'color') { colorOpts = d.options.slice(); return 'B'; } }, () => cast(s.a, C));
    const f = s.a.floating;
    check(`${C} [Duel seated] mode 2: two mana of ONE color (the person names Black: {B}{B}, not any two colors), no counter, no creature target asked (${qs.map(x => x.d.kind).join()})`, f.length === 2 && f.every(u => u.colors.size === 1 && u.colors.has('B')) && !qs.some(x => x.d.kind === 'target') && colorOpts && colorOpts.join() === 'W,U,B,R,G' && s.a.battlefield.every(q => !(q.counters > 0)), JSON.stringify(f.map(u => [...u.colors]))); }
  { const s = duel(); board(s.a, s.b, C); const qs = X.seated(s.a, (d, q) => { if (d.kind === 'mode') return [d.options[0]]; }, () => cast(s.a, C)); const tq = qs.find(x => x.d.kind === 'target');
    check(`${C} [Duel seated] mode 1: the +1/+1 counter target sheet lists only creatures (every one legal) and every creature of yours; KNOWN ISSUE: the shared counters case offers no opponent creature (${tq ? (tq.d.options || []).map(o => o.card.name).join('/') : 'none'})`, !!tq && tq.d.options.every(o => isCr(o)) && ['Llanowar Elves', C].every(n => tq.d.options.some(o => o.card.name === n)) && s.a.floating.length === 0, qs.map(x => x.d.kind).join()); }
  { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const qs = X.seated(gs[0], (d, q) => { if (d.kind === 'mode') return [d.options[0]]; }, () => cast(gs[0], C)); const tq = qs.find(x => x.d.kind === 'target'), names = tq ? tq.d.options.map(o => o.card.name) : [];
    check(`${C} [Pod with a person] mode 1: a person in the pod gets the mode sheet then a creature target sheet of only legal creatures; the opponents' creatures are untouched (no counter on any of the three)`, !!tq && tq.d.options.every(o => isCr(o)) && gs.slice(1).every(o => o.battlefield.every(q => !(q.counters > 0))) && gs[0].battlefield.some(q => q.counters === 1), names.join()); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sda4l4u.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  const SEQ = ["mode","target"];          // the probed question kinds, in order
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 1 (mode): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sda4l4u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':mode');
      check(`${C} [Remote s${s} step 1 mode]: a question reaches seat ${s} (${s}:mode), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 1 mode] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // step 2 (target): the earlier steps take their defaults; this one picks option s
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (!SEQ.includes(qq.kind)) return 'auto'; return n++ === 1 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => Sda4l4u.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${C} [Remote s${s} step 2 target]: a question reaches seat ${s} (${s}:target), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} step 2 target] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // mode 2: seat s picks the mana mode, then names a DIFFERENT color (W for seat 0, U for seat 1)
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => qq.kind === 'mode' ? 1 : qq.kind === 'color' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const want = s === 0 ? 'W' : 'U', done = gs => gs[s].floating.length === 2 && gs[s].floating.every(u => u.colors.size === 1 && u.colors.has(want));
      check(`${C} [Remote s${s} mode 2 color]: a question reaches seat ${s} (${s}:color), it names ${want}; both devices hold {${want}}{${want}}, identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':color'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s} mode 2 color] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // hidden information (target): only the asking device presents the sheet
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === "target" ? 0 : 'auto'));
      const mine = r.shown[s].filter(x => x.kind === "target"), other = r.shown[1 - s].filter(x => x.kind === "target");
      check(`${C} [Remote hidden s${s}] target: the asking device shows the sheet with ${mine.length ? mine[0].names.length : 0} card names, the other device shows none (${s}:target)`, r.same && !r.desync && !r.hang && mine.length > 0 && mine[0].names.length > 0 && other.length === 0 && r.log.includes(s + ':target'), r.log.join(' ') + ' | sheet ' + mine.map(x => x.names.join(',')).join(';').slice(0, 80) + ' | other device ' + other.length);
    } catch (e) { check(`${C} [Remote hidden s${s}] target (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Photosynthetic Physician: probe kinds [none]; type Creature — Plant Doctor
{
  const C = "Photosynthetic Physician", Sv6iv1g = SPEC[C] = {
    // {G}, exile this card from your graveyard: a 1/1 red Officer creature token. Activate only as a sorcery (602.5d). The exile is the cost (601.2h); the Physician is cast, dies, then used from the graveyard.
    pre: g => { basics(g); },
    after: g => { kill(g, C); const i = g.graveyard.find(x => x.card.name === C); g.activeTurn = true; TP0.set(g, tappedLands(g)); useRe(g, i, /Officer/i); },
    expect: (g, os, mode) => { const t = tok(g, 'Officer'); return t.length === 1 && G.powerOf(g, t[0]) === 1 && G.toughnessOf(g, t[0]) === 1 && (t[0].card.colors || []).join() === 'R' && X.inEx(g, C) && !X.inGy(g, C) && !on(g, C) && tappedLands(g) === TP0.get(g) + 1 && os.every(o => tok(o, 'Officer').length === 0 && !o.exile.some(i => i.card.name === C)); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sv6iv1g.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sv6iv1g.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sv6iv1g.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the ability has no target and asks no choice as it is activated (only the {G} payment sheet), so there is nothing to Cancel but the payment itself');
  { const g = X.bare(3); basics(g); X.cast(g, C, true); kill(g, C); const i = g.graveyard.find(x => x.card.name === C); g.activeTurn = false; const m = G.abilityMenu(g, i).find(x => /Officer/.test(x.label));
    check(`${C} [Practice] sorcery speed (602.5d): on an opponent's turn the graveyard ability is listed but cannot be used (${m ? m.why : 'missing'})`, !!m && m.ok === false && /sorcery|your turn/i.test(m.why || ''), JSON.stringify(m && [m.ok, m.why])); }
  { const g = X.bare(3); lands(g, 4, 'Island'); X.cast(g, C, true); kill(g, C); const i = g.graveyard.find(x => x.card.name === C); g.activeTurn = true; const m = G.abilityMenu(g, i).find(x => /Officer/.test(x.label));
    check(`${C} [Practice] needs {G}: with only Islands the ability cannot be activated, the card stays in the graveyard (${m ? m.why : 'missing'})`, !!m && m.ok === false && X.inGy(g, C), JSON.stringify(m && [m.ok, m.why])); }
  { const g = X.bare(3); basics(g); X.cast(g, C, true); g.activeTurn = true; const m = G.abilityMenu(g, on(g, C)).filter(x => /Officer/.test(x.label));
    check(`${C} [Practice] graveyard only: on the battlefield the Officer ability is not offered (reach only)`, m.length === 0, JSON.stringify(m.map(x => x.label))); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sv6iv1g.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the {G} payment and the resolve sheet): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Starfleet Spanner Jockey: probe kinds [none]; type Creature — Human Artificer
{
  const C = "Starfleet Spanner Jockey", Sjtvm91 = SPEC[C] = {
    // Defender; as long as you've cast a noncreature spell this turn it can attack as though it didn't have defender (a creature spell does not count, an opponent's spell does not count).
    pre: g => { },
    after: g => { const p = ready(g, C); const r = [G.canAttack(g, p)]; X.cast(g, 'Memnite', true); r.push(G.canAttack(g, p)); X.cast(g, 'Sol Ring', true); JOCK.set(g, r); },
    expect: (g, os, mode) => { const p = on(g, C), r = JOCK.get(g) || []; return !!p && r[0] === false && r[1] === false && G.canAttack(g, p) === true && os.every(o => !o.battlefield.some(q => q.card.name === C)); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sjtvm91.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjtvm91.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjtvm91.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'a static condition: nothing is picked as it is cast or activated, no sheet is asked');
  { const g = X.bare(3); X.cast(g, C, true); const p = ready(g, C); X.cast(g, 'Sol Ring', true); const ok1 = G.canAttack(g, p); (g.match || g).seq = ((g.match || g).seq || 0) + 1;
    check(`${C} [Practice] this turn only: the cast of a noncreature spell lets it attack, the next turn it is a defender again (Sol Ring this turn: ${ok1}, next turn: ${G.canAttack(g, p)})`, ok1 === true && G.canAttack(g, p) === false); }
  { const s = duel(); board(s.a, s.b, C); X.cast(s.a, C, true); const p = ready(s.a, C); s.b.activeTurn = false; X.cast(s.b, 'Sol Ring', true);
    check(`${C} [Duel auto a] an opponent's noncreature spell does not count: only spells YOU cast (the opponent cast Sol Ring: it still cannot attack)`, G.canAttack(s.a, p) === false); }
  { const s = duel(); board(s.a, s.b, C); X.cast(s.a, C, true); const p = ready(s.a, C); s.b.battlefield = s.b.battlefield.filter(q => !isCr(q)); X.cast(s.a, 'Sol Ring', true); const at = G.chooseAttackers(s.a, s.a.battlefield.filter(q => isCr(q) && G.canAttack(s.a, q)));
    check(`${C} [Duel auto a] the autopilot's attack: with a noncreature spell cast and an empty opposing board the Jockey is among the creatures it can attack with (${(at || []).map(q => q.card.name).join()})`, G.canAttack(s.a, p) === true && Array.isArray(at) && at.includes(p), (at || []).map(q => q.card.name).join()); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sjtvm91.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (a static condition, the scene's casts ask only the resolve sheet): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Astute Terraformer: probe kinds [none]; type Creature — Vulcan Scientist
{
  const C = "Astute Terraformer", Sjnnib8 = SPEC[C] = {
    // {6}: +2/+2 until end of turn, costs {X} less to activate where X = the number of differently named lands you control (601.2f: generic only, never below 0); once each turn.
    // The scene has ten lands with five names, so the ability costs {1}: one land taps and the Terraformer is a 4/4.
    pre: g => { basics(g); },
    after: g => { ready(g, C); TP0.set(g, tappedLands(g)); useRe(g, on(g, C), /gets \+2\/\+2/i); },
    expect: (g, os, mode) => { const p = on(g, C); return !!p && tappedLands(g) === TP0.get(g) + 1 && G.powerOf(g, p) === 4 && G.toughnessOf(g, p) === 4 && os.every(o => !o.battlefield.some(q => q.card.name === C)); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, Sjnnib8.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, Sjnnib8.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, Sjnnib8.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the ability has no target and asks no choice as it is activated (only the payment sheet), so there is nothing to Cancel but the payment itself');
  { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 6, 'Forest'); putOn(g, C); ready(g, C); useRe(g, on(g, C), /gets \+2\/\+2/i);
    check(`${C} [Practice] two land names (Island, Forest): costs {4} (6 minus 2): four lands tap, the Terraformer is a 4/4`, tappedLands(g) === 4 && G.powerOf(g, on(g, C)) === 4, 'tapped ' + tappedLands(g)); }
  { const g = X.bare(3); lands(g, 4, 'Island'); putOn(g, C); ready(g, C); const m = G.abilityMenu(g, on(g, C))[0];
    check(`${C} [Practice] one land name (Island x4): costs {5}, four Islands cannot pay it (the ability is listed but cannot be used; the reduction is only {X} less, 601.2f)`, !!m && m.ok === false && tappedLands(g) === 0, JSON.stringify(m && [m.ok, m.why])); }
  { const g = X.bare(3); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 1, b)); lands(g, 1, 'Reliquary Tower'); lands(g, 1, 'Command Tower'); putOn(g, C); ready(g, C); useRe(g, on(g, C), /gets \+2\/\+2/i);
    check(`${C} [Practice] seven land names: the cost is {6} less = {0} (never below 0): nothing taps, the Terraformer is a 4/4`, tappedLands(g) === 0 && G.powerOf(g, on(g, C)) === 4, 'tapped ' + tappedLands(g)); }
  { const g = X.bare(3); basics(g); putOn(g, C); ready(g, C); useRe(g, on(g, C), /gets \+2\/\+2/i); const m = G.abilityMenu(g, on(g, C))[0];
    check(`${C} [Practice] once each turn: the second activation is refused (${m && m.why})`, !!m && m.ok === false && /once/i.test(m.why || '') && G.powerOf(g, on(g, C)) === 4); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, Sjnnib8.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  na(`${C} [Remote]`, "no question reaches a seat (every seated check of this card lists only the payment and the resolve sheet): state only, the scene plays the same on both devices");
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ---- Starfleet Academy: probe kinds [none]; type Legendary Land
{
  const C = "Starfleet Academy", S3gqj6p = SPEC[C] = {
    // {T}: {C}. Federation — {5}, {T}: choose a color; add that many mana of it as there are creature types among non-Borg creatures you control. The scene: Llanowar Elves (Elf Druid), Serra Angel (Angel) and an Ambulatory Reactor (Borg: not counted) = 3.
    // ONE color for all of it (106.1b). A mana ability (605.1a, no target, adds mana): it resolves at once.
    pre: g => { basics(g); if (!on(g, 'Llanowar Elves')) putOn(g, 'Llanowar Elves'); if (!on(g, 'Serra Angel')) putOn(g, 'Serra Angel'); if (!on(g, 'Ambulatory Reactor')) putOn(g, 'Ambulatory Reactor'); },
    after: g => { useRe(g, on(g, C), /choose a color/i); },
    expect: (g, os, mode) => { const f = g.floating; return !!on(g, C) && on(g, C).tapped && tappedLands(g) === 6 && f.length === typesOf(g) && f.length >= 3 && sameColor(g) && (mode === 'remote' || [...f[0].colors][0] === 'W') && os.every(o => o.floating.length === 0); },
  };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(`${C} [Practice]: cast with no opponent, no throw, and the result`, S3gqj6p.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S3gqj6p.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S3gqj6p.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  na(`${C} [Duel seated] Cancel`, 'the color is chosen while the mana ability resolves (a mana ability uses no stack, 605.3b): only the payment sheet and the color sheet, no target, nothing cast-time to back out of');
  { const s = duel(); board(s.a, s.b, C); let opts = null; const qs = X.seated(s.a, (d, q) => { if (d.kind === 'color') { opts = d.options.slice(); return 'R'; } }, () => cast(s.a, C));
    check(`${C} [Duel seated] the color sheet lists the five colors (no {C}), the person names Red: {R}{R}{R} (three creature types), all one color (${qs.map(x => x.d.kind).join()})`, !!opts && opts.join() === 'W,U,B,R,G' && s.a.floating.length === 3 && s.a.floating.every(u => u.colors.size === 1 && u.colors.has('R')), JSON.stringify(s.a.floating.map(u => [...u.colors]))); }
  { const g = X.bare(3); basics(g); putOn(g, 'Llanowar Elves'); putOn(g, 'Ambulatory Reactor'); X.cast(g, C, true); useRe(g, on(g, C), /choose a color/i);
    check(`${C} [Practice] non-Borg only: Elf and Druid (Elves) count, the Borg Ambulatory Reactor does not: two mana, not three`, g.floating.length === 2, 'floating ' + g.floating.length); }
  { const g = X.bare(3); lands(g, 4, 'Forest'); putOn(g, 'Serra Angel'); X.cast(g, C, true); const m = G.abilityMenu(g, on(g, C)).find(x => /choose a color/i.test(x.label));
    check(`${C} [Practice] needs {5} besides the {T}: with four other lands the ability cannot be used (${m && m.why})`, !!m && m.ok === false && g.floating.length === 0, JSON.stringify(m && [m.ok, m.why])); }
  { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C);
    check(`${C} [Pod] the count reads only YOUR creatures (Elf, Druid, Angel, Phyrexian, Wurm = ${typesOf(gs[0])}): the three opponents add no mana and none of their creature types count: ${gs[0].floating.length} mana, theirs ${gs.slice(1).map(o => o.floating.length).join()}`, gs[0].floating.length === typesOf(gs[0]) && gs.slice(1).every(o => o.floating.length === 0)); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, S3gqj6p.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // the color pick: each seat names a DIFFERENT color (W for seat 0, U for seat 1)
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => qq.kind === 'color' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const want = s === 0 ? 'W' : 'U', done = gs => gs[s].floating.length === 3 && gs[s].floating.every(u => u.colors.size === 1 && u.colors.has(want));
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:color), it names ${want}; both devices hold {${want}}{${want}}{${want}}, identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':color'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(`${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); });
}

// ================= stretch checks (R20-01 left them unexercised): Spot's "{4}, Sacrifice a Food: Destroy target artifact" and Locutus of Borg's lifelink. Labelled 'stretch ...' on purpose: they are extra proofs, not matrix rows (every mode word is avoided) =================
const spotScene = (me, foe) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(me, 2, b)); X.cast(me, 'Spot, Felis catus', true); ready(me, 'Spot, Felis catus'); putOn(foe, 'Wurmcoil Engine'); putOn(foe, 'Sol Ring'); me.activeTurn = true; };
const spotUse = g => G.useAbility(g, on(g, 'Spot, Felis catus'), menuIdx(g, on(g, 'Spot, Felis catus'), /destroy target artifact/i));
for (const first of [true, false]) T(`stretch Spot ${first ? 'first' : 'second'} player`, () => {
  const s = duel(), me = first ? s.a : s.b, foe = first ? s.b : s.a; spotScene(me, foe); const food = me.battlefield.filter(q => q.token && q.card.name === 'Food').length;
  const qs = X.seated(me, (d, q) => { if (d.kind === 'target') return d.options.find(o => o.card.name === 'Sol Ring'); }, () => spotUse(me));
  const tq = qs.find(x => x.d.kind === 'target');
  check(`stretch Spot, Felis catus Food ability (${first ? 'first' : 'second'} player, a person): the target sheet lists only artifacts (${tq ? tq.d.options.map(o => o.card.name).join('/') : 'none'}); the Food is sacrificed, the chosen Sol Ring is destroyed, {4} was paid`, food === 1 && !!tq && tq.d.options.every(o => o.card.a.isArtifact) && me.battlefield.filter(q => q.token && q.card.name === 'Food').length === 0 && !foe.battlefield.some(q => q.card.name === 'Sol Ring') && foe.battlefield.some(q => q.card.name === 'Wurmcoil Engine') && foe.graveyard.some(i => i.card.name === 'Sol Ring') && tappedLands(me) >= 4);
});
T('stretch Spot cancel and no Food', () => {
  const s = duel(); spotScene(s.a, s.b); D.seat(s.a); let asked = null; const tp0 = tappedLands(s.a);
  const r = D.resolveSync([s.a, s.b], s.a.pid || 0, gs => spotUse(gs[0]), qq => { if (qq.kind === 'target' && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
  check(`stretch Spot, Felis catus Food ability: Cancel on the artifact sheet backs the activation out (the Food stays, nothing destroyed, no mana spent)`, r === D.CANCEL && asked !== null && s.a.battlefield.some(q => q.token && q.card.name === 'Food') && s.b.battlefield.some(q => q.card.name === 'Sol Ring') && tappedLands(s.a) === tp0, 'asked ' + asked);
  const t = duel(); spotScene(t.a, t.b); t.a.battlefield = t.a.battlefield.filter(q => !(q.token && q.card.name === 'Food')); const m = G.abilityMenu(t.a, on(t.a, 'Spot, Felis catus')).find(x => /destroy target artifact/i.test(x.label));
  check(`stretch Spot, Felis catus Food ability: with no Food to sacrifice it is listed but cannot be used (${m && m.why})`, !!m && m.ok === false);
});
T('stretch Spot every opponent', () => {
  const gs = pod(); gs.forEach((x, i) => { if (i > 0) putOn(x, 'Sol Ring'); }); spotScene(gs[0], gs[1]); const qs = X.seated(gs[0], undefined, () => spotUse(gs[0])), tq = qs.find(x => x.d.kind === 'target');
  check(`stretch Spot, Felis catus Food ability (four players): the artifact sheet lists the artifacts of ALL THREE opponents (Sol Ring x3 + the Wurmcoil Engine: ${tq ? tq.d.options.map(o => o.card.name).join('/') : 'none'}), only artifacts`, !!tq && tq.d.options.filter(o => o.card.name === 'Sol Ring').length >= 3 && tq.d.options.every(o => o.card.a.isArtifact));
});
for (const first of [true, false]) T(`stretch Locutus ${first ? 'first' : 'second'} player`, () => {
  const s = duel(), me = first ? s.a : s.b, foe = first ? s.b : s.a; putOn(me, 'Locutus of Borg'); foe.battlefield = foe.battlefield.filter(q => !isCr(q)); ready(me, 'Locutus of Borg'); const l0 = me.life, f0 = foe.life; me.activeTurn = true; G.combat(me);
  check(`stretch Locutus of Borg lifelink (${first ? 'first' : 'second'} player): its 3 combat damage to the opponent gains its controller 3 life (${l0} to ${me.life}) and the opponent loses 3 (${f0} to ${foe.life}); the Borg token (the artifact creature that hit) is made`, me.life === l0 + 3 && foe.life === f0 - 3 && tok(me, 'Borg').length === 1, `${l0}->${me.life} ${f0}->${foe.life}`);
});
T('stretch Locutus opponent has it', () => {
  const s = duel(); putOn(s.b, 'Locutus of Borg'); s.a.battlefield = s.a.battlefield.filter(q => !isCr(q)); ready(s.b, 'Locutus of Borg'); s.b.activeTurn = true; s.a.activeTurn = false; const l0 = s.b.life, f0 = s.a.life; G.combat(s.b);
  check(`stretch Locutus of Borg lifelink (opponent controls it): the gain goes to its controller only, not to the other player (${l0} to ${s.b.life}; ${f0} to ${s.a.life})`, s.b.life === l0 + 3 && s.a.life === f0 - 3);
});

// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
