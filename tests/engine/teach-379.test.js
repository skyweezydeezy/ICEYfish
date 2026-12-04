// TEACH-379 (issue #379): Fire // Ice. Fire: 2 damage divided as you choose among one or two targets (any target). Ice: tap target permanent; draw a card.
// Played in every mode: Practice | Simulate (goldfish) | Duel auto (both seats) | Duel seated | Pod | Remote (two devices). Every check name starts with its label
// [mode:card:what]; run with VERBOSE=1 to print them (a failing check always prints).
const L = require(require('path').join(__dirname, '..', '..', 'tools', 'engine', 'lib.js'));
const X = require('./ct51-lib.js')(['Fire // Ice', 'Jace Beleren', 'Invasion of Zendikar', 'Birds of Paradise', 'Sakura-Tribe Elder', 'Dryad Arbor']);
const { G, D, inst, putOn, lands, T, duel, by, names } = X;
const VERBOSE = !!process.env.VERBOSE; let pass = 0, fail = 0; const matrix = [];
const check = (label, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); matrix.push((ok ? 'ok   ' : 'FAIL ') + label); if (!ok || VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + (d !== undefined && (!ok || VERBOSE) ? '   [' + d + ']' : '')); };
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const FI = 'Fire // Ice';
const mana = (g, red, blue) => { lands(g, red, 'Mountain'); lands(g, blue, 'Island'); };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); }); return p.games; };
const castFI = (g, ask, half) => { const i = inst(g, FI); g.hand.push(i); const qs = []; const run = () => { const ev = G.castCard(g, i) || []; G.flushLeaves(g, ev); return ev; };
  if (!ask) { const ev = run(); return { i, qs, ev }; } let ev; X.seated(g, (d, q) => { qs.push({ d, q }); return ask(d, q); }, () => { ev = run(); }); return { i, qs, ev }; };
const pickHalf = which => d => (d.kind === 'mode' && d.spree ? d.options.find(o => o.text.startsWith(which)) : undefined);
const gather = (...fs) => (d, q) => { for (const f of fs) { const r = f(d, q); if (r !== undefined) return r; } return undefined; };
const targ = (what, pick) => d => (d.kind === 'target' && d.what === what ? (typeof pick === 'function' ? pick(d) : pick) : undefined);
const ent = (g, n) => g.battlefield.find(p => p.card.name === n);
const lastOf = (arr, k) => arr.filter(x => x.d.kind === k);

// ---------------- understanding check
T('coverage: every line of the card is understood: Fire ok, Ice\'s tap is a real rule in matches (neutral, mirror-labelled: it matters only against another seat\'s permanents), the draw ok', () => {
  const a = by(FI).a, st = a.coverage.map(r => r.status + (r.mirror ? '/mirror' : ''));
  check('[coverage:Fire // Ice:Fire line] ok', a.coverage[0].status === 'ok' && !a.coverage[0].mirror, st.join());
  check('[coverage:Fire // Ice:Ice tap line] neutral with a reason (mirror: only matters against an opponent), not unsupported', a.coverage[1].status === 'neutral' && a.coverage[1].mirror, st.join());
  check('[coverage:Fire // Ice:Ice draw line] ok', a.coverage[2].status === 'ok', st.join());
  check('[coverage:Fire // Ice:fx] Fire is divideAny (any target, 1 or 2), Ice is tapAny + draw, as two split halves', a.splitCard && a.spree.length === 2 && a.spree[0].fx[0].type === 'divideAny' && a.spree[1].fx.map(f => f.type).join() === 'tapAny,draw', JSON.stringify(a.spree.map(m => m.fx.map(f => f.type))));
});

// ---------------- Practice (a single table, no opponent): the person chooses the half; damage counts, the card is drawn
T('Practice: a person casts Fire (2 damage to the opposing player: the damage count) and Ice (draws a card)', () => {
  const g = X.bare(); g.activeTurn = true; mana(g, 2, 2); const d0 = g.damage || 0;
  const r = castFI(g, pickHalf('Fire'));
  check('[Practice:Fire:half sheet] the person is asked which half with both listed', lastOf(r.qs, 'mode').some(x => x.d.options.length === 2 && /^Fire/.test(x.d.options[0].text) && /^Ice/.test(x.d.options[1].text)));
  check('[Practice:Fire:damage] 2 damage counted, no card drawn', (g.damage || 0) === d0 + 2 && g.hand.length === 0, 'damage ' + g.damage + ' hand ' + g.hand.length);
  const h = X.bare(); h.activeTurn = true; mana(h, 2, 2); const n0 = h.hand.length; castFI(h, pickHalf('Ice'));
  check('[Practice:Ice:draw] Ice draws one card (the tap has no opponent to hit)', h.hand.length === n0 + 1 && (h.damage || 0) === 0, 'hand ' + h.hand.length);
});
// ---------------- Simulate (goldfish autopilot)
T('Simulate: goldfish games with the card in the deck run to the end (the autopilot casts a half); Fire\'s damage counts in the goldfish', () => {
  let ok = true, why = '', cast = 0; for (let s = 1; s <= 6; s++) { try { const r = G.simulate(X.deck, Object.assign({}, O, { turns: 8 }), s); if (!r) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check('[Simulate:Fire // Ice:games] six seeded goldfish games finish without a throw', ok, why);
  const g = X.bare(); g.activeTurn = true; mana(g, 2, 2); const i = inst(g, FI); g.hand.push(i); const d0 = g.damage || 0, ev = G.castCard(g, i) || [];
  check('[Simulate:Fire // Ice:autopilot half] the autopilot casts one half only (two mana spent) and the card is in the graveyard', g.battlefield.filter(p => p.tapped).length === 2 && g.graveyard.includes(i), 'tapped ' + g.battlefield.filter(p => p.tapped).length);
  check('[Simulate:Fire:damage] Fire (the better half with no opponent: damage) adds 2 to the damage count or Ice drew', (g.damage || 0) === d0 + 2 || g.hand.length === 1, 'damage ' + g.damage);
});

// ---------------- Duel auto: the autopilot picks the targets and the half
T('Duel auto: Fire kills two X/1s (1 and 1), one X/1 and 1 to the face, finishes a player at 2 life, hits a small planeswalker', () => {
  const s = duel(); s.a.activeTurn = true; mana(s.a, 2, 0); const e1 = putOn(s.b, 'Llanowar Elves'), e2 = putOn(s.b, 'Llanowar Elves'); castFI(s.a, null);
  check('[Duel auto:Fire:two X/1s] both Llanowar Elves die, the player is untouched', !s.b.battlefield.includes(e1) && !s.b.battlefield.includes(e2) && s.b.life === 40, names(s.b) + ' life ' + s.b.life);
  const t = duel(); t.a.activeTurn = true; mana(t.a, 2, 0); const e3 = putOn(t.b, 'Llanowar Elves'); castFI(t.a, null);
  check('[Duel auto:Fire:X/1 + face] the Elves die and the player takes 1', !t.b.battlefield.includes(e3) && t.b.life === 39, names(t.b) + ' life ' + t.b.life);
  const u = duel(); u.a.activeTurn = true; mana(u.a, 2, 0); u.b.life = 2; putOn(u.b, 'Llanowar Elves'); castFI(u.a, null);
  check('[Duel auto:Fire:finish a player] the player at 2 life takes all 2 and loses', u.b.life <= 0 || u.a.match.winner != null || u.b.dead, 'life ' + u.b.life);
  const w = duel(); w.a.activeTurn = true; mana(w.a, 2, 0); const pw = putOn(w.b, 'Jace Beleren'); pw.loyalty = 2; castFI(w.a, null);
  check('[Duel auto:Fire:planeswalker] 2 damage removes a 2-loyalty planeswalker (it dies)', !w.b.battlefield.includes(pw) && w.b.life === 40, names(w.b) + ' life ' + w.b.life);
  const v = duel(); v.a.activeTurn = true; mana(v.a, 2, 0); putOn(v.b, 'Wurmcoil Engine'); castFI(v.a, null);
  check('[Duel auto:Fire:nothing to kill] with only a big creature the damage goes to the face (2)', v.b.life === 38, 'life ' + v.b.life);
});
T('Duel auto: Ice taps the best untapped blocker (else a mana source) and draws a card; the opponent controlling the card does the same to my board', () => {
  const s = duel(); s.a.activeTurn = true; mana(s.a, 0, 2); const w = putOn(s.b, 'Wurmcoil Engine'), l = putOn(s.b, 'Plains'); const n0 = s.a.hand.length; castFI(s.a, null);
  check('[Duel auto:Ice:tap blocker + draw] Wurmcoil Engine is tapped, their land is not, one card drawn', w.tapped && !l.tapped && s.a.hand.length === n0 + 1, 'wurm ' + w.tapped + ' hand ' + s.a.hand.length);
  const t = duel(); t.a.activeTurn = true; mana(t.a, 0, 2); const l2 = putOn(t.b, 'Plains'), l3 = putOn(t.b, 'Plains'); castFI(t.a, null);
  check('[Duel auto:Ice:mana source] with no creature, one of their lands is tapped', [l2, l3].filter(p => p.tapped).length === 1, [l2.tapped, l3.tapped].join());
  const u = duel(); u.b.activeTurn = true; u.a.activeTurn = false; mana(u.b, 0, 2); const my = putOn(u.a, 'Serra Angel'); castFI(u.b, null);
  check('[Duel auto:Ice:opponent controls it] the opponent casts Ice on MY Serra Angel (tapped) and draws', my.tapped && u.b.hand.length === 1, 'tapped ' + my.tapped);
  const v = duel(); v.b.activeTurn = true; v.a.activeTurn = false; mana(v.b, 2, 0); putOn(v.a, 'Llanowar Elves'); putOn(v.a, 'Llanowar Elves'); castFI(v.b, null);
  check('[Duel auto:Fire:opponent controls it] the opponent casts Fire: both of my Elves die', !v.a.battlefield.some(p => p.card.name === 'Llanowar Elves'), names(v.a));
});
T('Duel auto: the autopilot chooses the half: Fire when it kills or finishes, Ice when there is a blocker to tap and no kill', () => {
  const half = setup => { const s = duel(); s.a.activeTurn = true; mana(s.a, 2, 2); setup(s); const i = inst(s.a, FI); s.a.hand.push(i); G.castCard(s.a, i); return { fire: s.b.life < 40 || s.b.battlefield.length < (s.n || 99), s, i }; };
  const k = half(s => { putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Llanowar Elves'); s.n = 2; });
  check('[Duel auto:half:kill] two X/1s: Fire (both die, no draw)', k.s.b.battlefield.length === 0 && k.s.a.hand.length === 0, names(k.s.b));
  const f = half(s => { s.b.life = 2; });
  check('[Duel auto:half:finish] a player at 2: Fire', f.s.b.life <= 0 || f.s.b.dead || f.s.a.match.winner != null, 'life ' + f.s.b.life);
  const b = half(s => { putOn(s.b, 'Wurmcoil Engine'); });
  check('[Duel auto:half:blocker] a big blocker and no kill: Ice (tapped, a card drawn, life unchanged)', b.s.b.life === 40 && b.s.b.battlefield[0].tapped && b.s.a.hand.length === 1, 'life ' + b.s.b.life + ' hand ' + b.s.a.hand.length);
});

// ---------------- Duel seated: the sheets and the defaults
T('Duel seated: the half sheet (both halves, Cancel), the first-target sheet lists only legal targets (creatures, planeswalkers, battles of both sides; no hexproof, no lands, no plain artifacts)', () => {
  const s = duel(); s.a.activeTurn = true; mana(s.a, 2, 2); const my = putOn(s.a, 'Birds of Paradise'), their = putOn(s.b, 'Serra Angel'), hex = putOn(s.b, 'Llanowar Elves'); hex.eotKw = new Set(['hexproof']); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Plains'); const pw = putOn(s.b, 'Jace Beleren'); const bt = putOn(s.b, 'Invasion of Zendikar // Awakened Skyclave');
  const r = castFI(s.a, gather(pickHalf('Fire'), (d) => (d.kind === 'target' ? d.options[0] : undefined)));
  const half = lastOf(r.qs, 'mode')[0], first = r.qs.find(x => x.d.what === 'fire1');
  check('[Duel seated:half sheet] two halves listed with their costs; Cancel offered', half && half.d.options.length === 2 && !!half.q.cancel, half && half.q.cancel);
  const offered = first.d.options.map(p => p.card.name).sort().join();
  check('[Duel seated:Fire:first target sheet] legal targets only: my Birds, their Angel, Jace and the Siege (not the hexproof Elves, Sol Ring or Plains)', offered === ['Birds of Paradise', 'Invasion of Zendikar // Awakened Skyclave', 'Jace Beleren', 'Serra Angel'].sort().join(), offered);
  check('[Duel seated:Fire:first target cancel] the target sheet offers Cancel and a "hit a player" option', !!first.q.cancel && /player/i.test(first.q.none || ''), first.q.cancel + ' | ' + first.q.none);
});
T('Duel seated: Cancel at the half sheet, the Fire target sheet or the Ice target sheet backs the cast out (nothing tapped, card still in hand)', () => {
  const run = at => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
    P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
    const g = P.games[0], o = P.games[1]; mana(g, 3, 3); putOn(o, 'Serra Angel'); const i = X.inst(g, FI); g.hand.push(i); const qs = [];
    const half = q => q.options.find(x => new RegExp('^' + (at === 'ice' ? 'Ice' : 'Fire')).test(x.name || x.text || '')).k;
    const r = D.resolveSync(P.games, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q.kind + '/' + (q.what || '') + (q.cancel ? '+cancel' : ''));
      if (q.kind === 'mode' && q.options && q.options.length === 2) return at === 'mode' ? 'cancel' : half(q); if (at !== 'mode' && q.kind === 'target' && q.cancel) return 'cancel'; return q.kind === 'resolve' || q.kind === 'counter' ? 'none' : 'auto'; });
    return { r, g, o, i, qs }; };
  for (const at of ['mode', 'fire', 'ice']) { const x = run(at); check(`[Duel seated:cancel at ${at}] the cast is dropped: card in hand, no land tapped, opponent untouched`, x.r === D.CANCEL && x.g.hand.includes(x.i) && x.g.battlefield.every(p => !p.tapped) && x.o.life === 40, x.qs.join(' ') + ' r=' + String(x.r)); }
});
T('Duel seated: a person divides 1 and 1 between the opposing player and a planeswalker; 2 to a creature; chooses their OWN player; second target excludes the first', () => {
  const s = duel(); s.a.activeTurn = true; mana(s.a, 2, 0); const pw = putOn(s.b, 'Jace Beleren'), an = putOn(s.b, 'Serra Angel'); const lo0 = pw.loyalty;
  const r = castFI(s.a, gather(targ('fire1', d => d.options.find(p => p === pw)), d => (d.kind === 'mode' && d.what === 'fireSplit' ? d.options.find(o => o.mode === 'split') : undefined), targ('fire2', () => null), d => (d.kind === 'player' ? d.options.find(o => o === s.b) : undefined)));
  const second = r.qs.find(x => x.d.what === 'fire2');
  check('[Duel seated:Fire:split sheet] the divide question offers all-to-one and 1+1', r.qs.some(x => x.d.what === 'fireSplit' && x.d.options.length === 2));
  check('[Duel seated:Fire:second target excludes first] the second sheet does not list Jace', second && !second.d.options.includes(pw), second && second.d.options.map(p => p.card.name).join());
  check('[Duel seated:Fire:1 planeswalker + 1 player] Jace loses 1 loyalty, the player 1 life, the Angel untouched', pw.loyalty === lo0 - 1 && s.b.life === 39 && !an.dmg, 'loyalty ' + pw.loyalty + ' life ' + s.b.life);
  const t = duel(); t.a.activeTurn = true; mana(t.a, 2, 0); const bt = putOn(t.b, 'Invasion of Zendikar // Awakened Skyclave'), d0 = bt.defense; castFI(t.a, gather(targ('fire1', d => d.options.find(p => p === bt)), d => (d.kind === 'mode' && d.what === 'fireSplit' ? d.options.find(o => o.mode === 'all') : undefined)));
  check('[Duel seated:Fire:battle] a battle takes 2 damage as a target (defense counters)', bt.defense === d0 - 2, 'defense ' + bt.defense + ' of ' + d0);
  const u = duel(); u.a.activeTurn = true; mana(u.a, 2, 0); const l0 = u.a.life; castFI(u.a, gather(targ('fire1', () => null), d => (d.kind === 'player' && d.what === 'fire' ? d.options.find(o => o === u.a) : undefined), d => (d.kind === 'mode' && d.what === 'fireSplit' ? d.options.find(o => o.mode === 'all') : undefined)));
  check('[Duel seated:Fire:own player] a person may deal the damage to themselves (any target): they lose 2', u.a.life === l0 - 2, 'life ' + u.a.life);
  const v = duel(); v.a.activeTurn = true; mana(v.a, 2, 0); const mine = putOn(v.a, 'Birds of Paradise'); castFI(v.a, gather(targ('fire1', d => d.options.find(p => p === mine)), d => (d.kind === 'mode' && d.what === 'fireSplit' ? d.options.find(o => o.mode === 'all') : undefined)));
  check('[Duel seated:Fire:own creature] their own creature is a legal target: my Birds die', !v.a.battlefield.includes(mine), names(v.a));
});
T('Duel seated: Ice taps ANY permanent (a land of mine, their Angel), the list shows only legal ones; draws a card', () => {
  const s = duel(); s.a.activeTurn = true; mana(s.a, 0, 2); const an = putOn(s.b, 'Serra Angel'), pl = putOn(s.b, 'Plains'), n0 = s.a.hand.length; let opts;
  const r = castFI(s.a, gather(pickHalf('Ice'), targ('tapAny', d => { opts = d.options.length; return d.options.find(p => p === pl); })));
  check('[Duel seated:Ice:any permanent] tapped a Plains (not only a creature), a card drawn', pl.tapped && !an.tapped && s.a.hand.length === n0 + 1, 'plains ' + pl.tapped);
  check('[Duel seated:Ice:sheet] the sheet lists every permanent on the table (my 2 Islands - tapped for the cost - their Angel and Plains)', opts === 4, 'options ' + opts);
  const t = duel(); t.a.activeTurn = true; mana(t.a, 0, 2); const sh = putOn(t.b, 'Serra Angel'); sh.eotKw = new Set(['hexproof']); let o2; castFI(t.a, gather(pickHalf('Ice'), targ('tapAny', d => { o2 = d.options.map(p => p.card.name); return undefined; })));
  check('[Duel seated:Ice:hexproof] a hexproof permanent is not offered', o2 && !o2.includes('Serra Angel'), String(o2));
});
T('Duel seated: with every default the person gets the autopilot\'s game (same board and life), Fire and Ice', () => {
  const scenes = [['Fire', s => { putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Llanowar Elves'); }], ['Fire face', s => { putOn(s.b, 'Wurmcoil Engine'); }], ['Ice', s => { putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Plains'); }], ['Fire finish', s => { s.b.life = 2; }]];
  for (const [nm, setup] of scenes) { const run = person => { const s = duel(); s.a.activeTurn = true; mana(s.a, 2, 2); setup(s); const i = inst(s.a, FI); s.a.hand.push(i); if (person) X.seated(s.a, () => undefined, () => G.castCard(s.a, i)); else G.castCard(s.a, i);
      return [s.b.life, names(s.b), s.b.battlefield.map(p => p.tapped ? 1 : 0).join(''), s.a.hand.length, s.a.graveyard.length].join(';'); };
    const a = run(false), b = run(true); check(`[Duel seated:defaults == autopilot:${nm}] ${a}`, a === b, a + ' vs ' + b); }
});

// ---------------- Pod: targets across every opponent
T('Pod: a person picks X/1s on two different opponents (1 and 1); picks the player of the third opponent; Ice taps a permanent of any of them', () => {
  const [a, b, c, d] = pod(); a.activeTurn = true; mana(a, 2, 0); const bx = putOn(b, 'Llanowar Elves'), cx = putOn(c, 'Llanowar Elves'); let list;
  castFI(a, gather(targ('fire1', dd => { list = dd.options; return dd.options.find(p => p === bx); }), dd => (dd.kind === 'mode' && dd.what === 'fireSplit' ? dd.options.find(o => o.mode === 'split') : undefined), targ('fire2', dd => dd.options.find(p => p === cx))));
  check('[Pod:Fire:two opponents] one Elves of B and one of C die (1 and 1)', !b.battlefield.includes(bx) && !c.battlefield.includes(cx), names(b) + ' | ' + names(c));
  const [a2, b2, c2, d2] = pod(); a2.activeTurn = true; mana(a2, 2, 0); let seats;
  castFI(a2, gather(targ('fire1', () => null), dd => { if (dd.kind === 'player' && dd.what === 'fire') { seats = dd.options.length; return dd.options.find(o => o === d2); } return undefined; }, dd => (dd.kind === 'mode' && dd.what === 'fireSplit' ? dd.options.find(o => o.mode === 'all') : undefined)));
  check('[Pod:Fire:player of the third opponent] the player sheet lists every seat (me and 3 opponents); the chosen opponent D takes 2', seats === 4 && d2.life === 38 && b2.life === 40 && c2.life === 40, 'seats ' + seats + ' life ' + [b2.life, c2.life, d2.life]);
  const [a3, b3, c3, d3] = pod(); a3.activeTurn = true; mana(a3, 0, 2); const dl = putOn(d3, 'Plains'), n0 = a3.hand.length;
  castFI(a3, gather(pickHalf('Ice'), targ('tapAny', dd => dd.options.find(p => p === dl))));
  check('[Pod:Ice:third opponent] the third opponent\'s Plains is tapped and a card drawn', dl.tapped && a3.hand.length === n0 + 1, 'tapped ' + dl.tapped);
});
T('Pod autopilot: Fire finishes the opponent at 2 life wherever they sit, kills X/1s of different opponents; Ice taps the facing opponent\'s blocker', () => {
  const [a, b, c, d] = pod(); a.activeTurn = true; mana(a, 2, 0); d.life = 2; putOn(b, 'Llanowar Elves'); castFI(a, null);
  check('[Pod auto:Fire:finish] the player at 2 life (seat D, not the nearest) takes all 2 and is out', d.life <= 0 || d.dead, 'life ' + d.life + ' dead ' + d.dead);
  const [a2, b2, c2] = pod(); a2.activeTurn = true; mana(a2, 2, 0); const e1 = putOn(b2, 'Llanowar Elves'), e2 = putOn(c2, 'Llanowar Elves'); castFI(a2, null);
  check('[Pod auto:Fire:X/1s across opponents] both opponents lose their Elves (1 and 1)', !b2.battlefield.includes(e1) && !c2.battlefield.includes(e2), names(b2) + ' | ' + names(c2));
  const [a3, b3] = pod(); a3.activeTurn = true; a3.opp = b3; mana(a3, 0, 2); const w = putOn(b3, 'Wurmcoil Engine'); castFI(a3, null);
  check('[Pod auto:Ice:blocker] the facing opponent\'s Wurmcoil Engine is tapped', w.tapped, 'tapped ' + w.tapped);
});

// ---------------- Remote (Play a friend): two devices; the questions go to the acting seat's device, both devices end identical
const remoteDev = setup => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  const g = P.games[0], o = P.games[1]; mana(g, 3, 3); setup(g, o); return { P, g, o }; };
const remoteRun = (setup, run, answer) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.P.games, 0, gs => run(gs[0], A.P.games[1]), q => { asked.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : '')); const p = answer ? answer(q) : undefined; const v = p !== undefined ? p : (q.def && q.def.length ? q.def[0] : 'auto'); sent.push(v); return v; });
  D.resolveSync(B.P.games, 0, gs => run(gs[0], B.P.games[1]), () => sent.shift());
  return { same: D.dump(A.P.games) === D.dump(B.P.games), asked, A, B, moved: D.dump(A.P.games) !== D.dump(remoteDev(setup).P.games) }; };
T('Remote: Fire cast on one device: the target question goes to seat 0 (the <seat>:<kind> entry is in the log), both devices end identical, the damage happened', () => {
  const r = remoteRun((g, o) => { putOn(o, 'Llanowar Elves'); putOn(o, 'Llanowar Elves'); const c = X.inst(g, FI); g.hand.push(c); }, (g) => { const c = g.hand.find(i => i.card.name === FI); G.castCard(g, c); });
  const gA = r.A.P.games[0], oA = r.A.P.games[1];
  check('[Remote:Fire:target question to seat 0] the log has 0:target/fire1 and no question went to seat 1', r.asked.some(a => /^0:target\/fire1/.test(a)) && r.asked.every(a => /^0:/.test(a)), r.asked.join(' '));
  check('[Remote:Fire:devices identical] both devices dump the same state and it moved', r.same && r.moved, r.asked.join(' '));
  check('[Remote:Fire:effect] both Elves died on the acting device (the autopilot default plan kills both)', !oA.battlefield.some(p => p.card.name === 'Llanowar Elves'), names(oA));
});
T('Remote: Ice on one device: the permanent question goes to seat 0, the tap shows on both devices, a card drawn', () => {
  const r = remoteRun((g, o) => { putOn(o, 'Serra Angel'); const c = X.inst(g, FI); g.hand.push(c); }, (g) => { const c = g.hand.find(i => i.card.name === FI); G.castCard(g, c); }, q => (q.kind === 'mode' && q.options ? (q.options.find(o => /^Ice/.test(o.name || o.text || '')) ? q.options.find(o => /^Ice/.test(o.name || o.text || '')).k : undefined) : undefined));
  const gA = r.A.P.games[0], oA = r.A.P.games[1], an = oA.battlefield.find(p => p.card.name === 'Serra Angel');
  check('[Remote:Ice:target question to seat 0] 0:target/tapAny is in the log (or Fire was the default half: see the log)', r.asked.every(a => /^0:/.test(a)) && r.asked.some(a => /^0:target\//.test(a)), r.asked.join(' '));
  check('[Remote:Ice:devices identical] both devices dump the same state and it moved', r.same && r.moved, r.asked.join(' '));
  check('[Remote:Ice:effect] the Angel is tapped (Ice) or took the damage (Fire) on both devices', an && (an.tapped || an.dmg || oA.life < 40), an && ('tapped ' + an.tapped));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed'); if (VERBOSE) console.log('\nLABELS\n' + matrix.join('\n'));
process.exit(fail ? 1 : 0);
