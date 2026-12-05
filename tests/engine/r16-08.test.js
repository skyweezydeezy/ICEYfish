// R16-08 (round 16, A8): round-15 card leftovers. Wear Down (the gift and the opponent who gets it are chosen as it is cast, before the targets),
// Marionette Master (a Master that dies in the same sweep sees the artifacts go, CR 603.10a), Spectacular Spider-Man ({1}, sacrifice: the autopilot answers a wipe),
// Nightmare Moon // Princess Luna (a person chooses Luna's six; Anypony: a seated opponent may help pay {6}), Discord, Lord of Disharmony (the log names the pool of the random name).
// Modes: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod | Remote. Each label starts with the card name and names its mode.
// Target timing: Wear Down's two targets are chosen AT CAST (Cancel backs the cast out); the gift question and the opponent sheet come before them. Marionette Master's drain target, Luna's six, Anypony's help
// and Spider-Man's answer are not targets of a spell: they are asked as the trigger / ability / response happens.
// Run: node tests/run.js r16-08
const WD = 'Wear Down', MM = 'Marionette Master', SP = 'Spectacular Spider-Man', NM = 'Nightmare Moon // Princess Luna', DL = 'Discord, Lord of Disharmony';
const NAMES = [WD, MM, SP, NM, DL, 'Wrath of God', 'Plains', 'Mountain', 'Forest', 'Swamp', 'Island', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Sol Ring', 'Mind Stone', 'Propaganda', 'Shivan Dragon'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, L, check, putOn, lands, T } = X;
const remoteCases = [];
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const cast = (g, n) => X.cast(g, n, true);
const dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const seatPlay = (g, f, ans) => { const kinds = []; X.seated(g, d => { kinds.push(d.kind + (d.what ? ':' + d.what : '')); return ans ? ans(d) : undefined; }, f); return kinds; };
const names = o => (o || []).map(x => x && x.card ? x.card.name : x && x.pid != null ? 'seat' + x.pid : String(x));
const goldfish = (n, setup) => { const g = X.bare(5); g.opts = Object.assign({}, g.opts, { goldfish: true }); if (setup) setup(g); const r = cast(g, n); return { g, ev: r.ev }; };
const simOk = (name, label) => { let ok = true, why = ''; try { for (let s = 1; s <= 6; s++) G.simulate(X.deck, Object.assign({}, O, { turns: 8 }), s); } catch (e) { ok = false; why = String(e.stack).slice(0, 300); } check(`${name} [goldfish] ${label || 'six seeded simulate games, no error'}`, ok, why); };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const declineGift = d => (d.kind === 'protect' && /gift/i.test(String(d.why || d.options))) ? null : undefined;
const mana = (g, n, c) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(c ? [c] : ['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const optIdx = (q, name) => { const k = (q.options || []).findIndex(o => JSON.stringify(o && (o.label || o.name || o.text || (o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o)).includes(name)); return k >= 0 ? k : 'auto'; };

// ================= Wear Down: gift a card; destroy target artifact or enchantment (two if the gift was promised) =================
// the gift is promised as the spell is cast (CR 702.174a): the question, then (Pod) which opponent, then the targets. Cancel at any of them backs the cast out.
const wdBoard = g => { putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); putOn(g, 'Propaganda'); putOn(g, 'Serra Angel'); };
const wdPod = () => { const q = pod(); lands(q[0], 2, 'Forest'); q.slice(1).forEach(wdBoard); return q; };
T(WD, () => {
  const g = X.bare(3); lands(g, 2, 'Forest'); wdBoard(g); cast(g, WD); check(`${WD} Practice (no opponent): the cast does not crash and no creature of yours is hit`, on(g, 'Serra Angel'));
  const gf = goldfish(WD, g2 => { lands(g2, 2, 'Forest'); wdBoard(g2); }); check(`${WD} [goldfish]: the cast resolves with no crash`, Array.isArray(gf.ev));
  simOk(WD);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; lands(a, 2, 'Forest'); wdBoard(b); const h0 = b.hand.length; cast(a, WD);
    check(`${WD} Duel auto seat ${flip ? 'b' : 'a'}: two opposing artifacts/enchantments: the gift is promised (the opponent draws) and BOTH chosen are destroyed`, [on(b, 'Sol Ring'), on(b, 'Mind Stone'), on(b, 'Propaganda')].filter(x => !x).length === 2 && b.hand.length === h0 + 1); }
  const mk = () => { const t = duel(); lands(t.a, 2, 'Forest'); wdBoard(t.b); return t; };
  { const p1 = mk(), p2 = mk(); cast(p1.a, WD); const kinds = seatPlay(p2.a, () => cast(p2.a, WD)); check(`${WD} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]), kinds.join()); }
  { const t = mk(); const kp = seatPlay(t.a, () => cast(t.a, WD)); const fi = kp.indexOf('protect'), ti = kp.indexOf('target:removal');
    check(`${WD} Duel seated: the gift question comes BEFORE the target sheets (${kp.join()}), and a duel asks no opponent sheet`, fi >= 0 && ti > fi && !kp.includes('player:gift'), kp.join()); }
  { const t = mk(); const h0 = t.b.hand.length; const kp = seatPlay(t.a, () => cast(t.a, WD), declineGift); check(`${WD} Duel seated declines the gift: only ONE target sheet is asked (the second target needs the gift), the opponent draws nothing (${kp.join()})`, kp.filter(k => k === 'target:removal').length === 1 && t.b.hand.length === h0 && [on(t.b, 'Sol Ring'), on(t.b, 'Mind Stone'), on(t.b, 'Propaganda')].filter(x => !x).length === 1, kp.join()); }
  { const t = mk(); let opts = null; seatPlay(t.a, () => cast(t.a, WD), d => { if (d.kind === 'target' && !opts) opts = names(d.options); return undefined; }); check(`${WD} Duel seated: the target sheets list only artifacts and enchantments (${opts})`, !!opts && opts.every(n => ['Sol Ring', 'Mind Stone', 'Propaganda'].includes(n))); }
  { const t = mk(); const i0 = X.inst(t.a, WD); t.a.hand.push(i0); D.seat(t.a); let asked = null; const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = d.kind + (d.what ? ':' + d.what : ''); return 'cancel'; } return 'auto'; });
    check(`${WD} Duel seated Cancel at the first question of the cast (${asked}): backed out, the card stays in hand, nothing destroyed, the opponent draws nothing`, asked === 'protect' && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && on(t.b, 'Sol Ring') && on(t.b, 'Mind Stone') && on(t.b, 'Propaganda')); }
  { const q = wdPod(); const h0 = q.map(x => x.hand.length); cast(q[0], WD); const drew = [1, 2, 3].filter(i => q[i].hand.length === h0[i] + 1);
    check(`${WD} Pod: the autopilot promises the gift to its nearest opponent (seat 1 draws, seats 2 and 3 do not) and destroys two of the nine artifacts and enchantments`, drew.length === 1 && drew[0] === 1 && [1, 2, 3].reduce((n, i) => n + [on(q[i], 'Sol Ring'), on(q[i], 'Mind Stone'), on(q[i], 'Propaganda')].filter(x => !x).length, 0) === 2); }
  for (const want of [2, 3]) { const q = wdPod(); const h0 = q.map(x => x.hand.length); let who = null, opts = null, order = []; const kp = seatPlay(q[0], () => cast(q[0], WD), d => { order.push(d.kind + (d.what ? ':' + d.what : '')); if (d.kind === 'player' && d.what === 'gift') { opts = names(d.options); return d.options.find(o => o.pid === want); } return undefined; });
    const drew = [1, 2, 3].filter(i => q[i].hand.length === h0[i] + 1); const first = kp.indexOf('player:gift'), t1 = kp.indexOf('target:removal');
    check(`${WD} Pod seated (a person in seat 0) chooses seat ${want} to get the gift: the sheet lists the three opponents (${opts}), only seat ${want} draws, and the second-target sheet comes after the opponent sheet (${kp.join()})`, !!opts && opts.length === 3 && drew.length === 1 && drew[0] === want && first >= 0 && t1 > first && kp.filter(k => k === 'target:removal').length === 2, kp.join()); }
  { const q = wdPod(); let opts = null; seatPlay(q[0], () => cast(q[0], WD), d => { if (d.kind === 'target' && !opts) opts = (d.options || []).length; return undefined; }); check(`${WD} Pod seated: the target sheet reaches every opponent's artifacts and enchantments (${opts} options: nine from three boards)`, opts === 9, String(opts)); }
  { const q = wdPod(); const i0 = X.inst(q[0], WD); q[0].hand.push(i0); D.seat(q[0]); let asked = null; const r0 = D.resolveSync(q, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.kind === 'player' && d.what === 'gift') { asked = true; return 'cancel'; } return 'auto'; });
    check(`${WD} Pod seated Cancel at the opponent sheet: backed out, nothing destroyed, no opponent drew`, asked === true && r0 === D.CANCEL && q[0].hand.some(x => x.iid === i0.iid) && [1, 2, 3].every(i => on(q[i], 'Sol Ring') && on(q[i], 'Mind Stone') && on(q[i], 'Propaganda'))); }
  // Remote: the gift question (two seats x promised / declined) in a duel, and the opponent sheet (two seats x two opponents) in a 3-seat pod
  const rc = async (seat, gift) => { const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[seat], 2, 'Forest'); wdBoard(gs[1 - seat]); gs[seat].hand.push({ iid: gs[seat].nextIid++, card: X.by(WD) }); gs[seat].activeTurn = true; gs[1 - seat].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { G.castCard(gs[seat], gs[seat].hand.find(i => i.card.name === WD), false); }, q => q.kind === 'protect' ? (gift ? 0 : 'none') : 'auto');
    const done = gs => { const o = gs[1 - seat]; const gone = [on(o, 'Sol Ring'), on(o, 'Mind Stone'), on(o, 'Propaganda')].filter(x => !x).length; return gift ? gone === 2 : gone === 1; };
    check(`${WD} Remote seat ${seat}: the gift question reaches the seat (${seat}:protect), ${gift ? 'promised: two destroyed' : 'declined: one destroyed'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(seat + ':protect') && done(r.devs[0].gs) && done(r.devs[1].gs), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); };
  remoteCases.push(...[0, 1].flatMap(sd => [true, false].map(gf2 => () => rc(sd, gf2))));
  const rp = async (sd, k) => { const build = () => { const gs = [0, 1, 2].map(n => { const g = G.newGame(X.deck, O, 71 + n); g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); return g; }); G.linkPod(gs); gs.forEach((g, i) => { g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; g.life = 40; g.activeTurn = i === sd; }); lands(gs[sd], 2, 'Forest'); gs.forEach((g, i) => { if (i !== sd) wdBoard(g); }); gs[sd].hand.push({ iid: gs[sd].nextIid++, card: X.by(WD) }); return { gs }; };
    const opp = [0, 1, 2].filter(i => i !== sd), tgt = opp[k]; let h0 = null;
    const r = await remote(build, gs => { if (!h0) h0 = gs.map(g => g.hand.length); G.castCard(gs[sd], gs[sd].hand.find(i => i.card.name === WD), false); }, q => q.kind === 'player' && q.what === 'gift' ? k : q.kind === 'protect' ? 0 : 'auto', [sd]);
    const drew = gs => opp.map(i => gs[i].hand.length); const dr0 = drew(r.devs[0].gs), dr1 = drew(r.devs[1].gs), base = gs => gs[0].hand.length;
    check(`${WD} Remote seat ${sd} (a 3-seat pod): the opponent sheet reaches the seat (${sd}:player), it picks opponent seat ${tgt}: that seat alone draws the gift; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':player') && r.devs[0].gs[tgt].hand.length === r.devs[1].gs[tgt].hand.length && r.devs[0].gs[tgt].hand.length === 1 && r.devs[0].gs[opp[1 - k]].hand.length === 0, r.log.join(' ') + ' drew=' + dr0 + '/' + dr1 + ' same=' + r.same); };
  remoteCases.push(...[0, 1].flatMap(sd => [0, 1].map(k => () => rp(sd, k))));
});

// ================= Marionette Master: whenever an artifact you control is put into a graveyard, target opponent loses life equal to Master's power =================
// Master is a creature, not an artifact. In one sweep it sees the artifacts go even when it leaves first (look-back, CR 603.10a).
const mmBoard = (g, first) => { let m; if (first) { m = putOn(g, MM); m.counters = 3; } putOn(g, 'Wurmcoil Engine'); putOn(g, 'Memnite'); if (!first) { m = putOn(g, MM); m.counters = 3; } lands(g, 4, 'Plains'); return m; };
T(MM, () => {
  const g = X.bare(3); mmBoard(g, true); cast(g, 'Wrath of God'); check(`${MM} Practice (no opponent): the sweep destroys Master and the artifact creatures, nothing crashes`, !on(g, MM) && !on(g, 'Wurmcoil Engine') && !on(g, 'Memnite'));
  const gf = goldfish('Wrath of God', g2 => mmBoard(g2, true)); check(`${MM} [goldfish]: the sweep with Master resolves with no crash`, Array.isArray(gf.ev) && !on(gf.g, MM));
  simOk(MM);
  for (const first of [true, false]) for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; const m = mmBoard(a, first); const P = G.powerOf(a, m), l0 = b.life; cast(a, 'Wrath of God');
    check(`${MM} Duel auto seat ${flip ? 'b' : 'a'} (Master ${first ? 'first' : 'last'} on the battlefield): Master dies in the same sweep as Wurmcoil Engine and Memnite and still triggers for both: the opponent loses ${P} + ${P}`, !on(a, MM) && l0 - b.life === 2 * P && P === 4, `life ${l0} -> ${b.life}`); }
  { const t = duel(); const m = mmBoard(t.a, true); putOn(t.b, 'Wurmcoil Engine'); const l0 = t.b.life; cast(t.a, 'Wrath of God'); check(`${MM} Duel auto: an artifact of the OPPONENT dying in the same sweep does not drain (only artifacts you control)`, l0 - t.b.life === 2 * 4, `life ${l0} -> ${t.b.life}`); }
  const mk = () => { const t = duel(); mmBoard(t.a, true); return t; };
  { const p1 = mk(), p2 = mk(); cast(p1.a, 'Wrath of God'); const kinds = seatPlay(p2.a, () => cast(p2.a, 'Wrath of God')); check(`${MM} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]), kinds.join()); }
  { const q = pod(); mmBoard(q[0], true); cast(q[0], 'Wrath of God'); const lost = [1, 2, 3].map(i => 40 - q[i].life); check(`${MM} Pod: both artifacts drain with Master gone from the battlefield: ${lost.reduce((a, b) => a + b, 0)} life lost in all (4 + 4)`, lost.reduce((a, b) => a + b, 0) === 8); }
  for (const [x, y] of [[1, 2], [2, 3]]) { const q = pod(); mmBoard(q[0], true); let n = 0; const kp = seatPlay(q[0], () => cast(q[0], 'Wrath of God'), d => { if (d.kind === 'player') { const want = n++ === 0 ? x : y; return d.options.find(o => o.pid === want); } return undefined; }); const lost = [1, 2, 3].map(i => 40 - q[i].life);
    check(`${MM} Pod seated (a person in seat 0) drains seat ${x} for the first artifact and seat ${y} for the second: they lose 4 each, the other opponent loses nothing (${kp.join()})`, lost[x - 1] === 4 && lost[y - 1] === 4 && lost.reduce((a, b) => a + b, 0) === 8, kp.join() + ' lost=' + lost); }
  const rm = async (sd, k) => { const build = () => { const gs = [0, 1, 2].map(n => { const g = G.newGame(X.deck, O, 71 + n); g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); return g; }); G.linkPod(gs); gs.forEach((g, i) => { g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; g.life = 40; g.activeTurn = i === sd; }); const m = putOn(gs[sd], MM); m.counters = 3; putOn(gs[sd], 'Wurmcoil Engine'); lands(gs[sd], 4, 'Plains'); gs[sd].hand.push({ iid: gs[sd].nextIid++, card: X.by('Wrath of God') }); return { gs }; };
    const opp = [0, 1, 2].filter(i => i !== sd), tgt = opp[k];
    const r = await remote(build, gs => { G.castCard(gs[sd], gs[sd].hand.find(i => i.card.name === 'Wrath of God'), false); }, q => q.kind === 'player' ? k : 'auto', [sd]);
    const lost = gs => gs.map(g => 40 - g.life);
    check(`${MM} Remote seat ${sd} (a 3-seat pod, Master dies in the sweep): the drain question reaches the seat (${sd}:player), it picks opponent seat ${tgt}: only that seat loses 4; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':player') && lost(r.devs[0].gs)[tgt] === 4 && lost(r.devs[1].gs)[tgt] === 4 && lost(r.devs[0].gs)[opp[1 - k]] === 0, r.log.join(' ') + ' lost=' + lost(r.devs[0].gs) + ' same=' + r.same); };
  remoteCases.push(...[0, 1].flatMap(sd => [0, 1].map(k => () => rm(sd, k))));
});

// ================= Spectacular Spider-Man: {1}, sacrifice: creatures you control gain hexproof and indestructible until end of turn =================
// A response, not a target: the autopilot sacrifices it (and pays {1}) when a wipe or removal spell would cost it creatures worth keeping; a seated person gets the 'protect' question.
const spBoard = g => { putOn(g, SP); putOn(g, 'Serra Angel'); putOn(g, 'Shivan Dragon'); lands(g, 2, 'Plains'); };
T(SP, () => {
  const ab = X.by(SP).a;
  check(`${SP} Practice: the sacrifice line is read (selfless, hexproof too, costs {1}): ${ab.selfless}/${ab.selflessHex}/${JSON.stringify(ab.selflessPay)}`, ab.selfless === true && ab.selflessHex === true && ab.selflessPay && ab.selflessPay.generic === 1);
  const g = X.bare(3); spBoard(g); cast(g, 'Wrath of God'); check(`${SP} Practice (no opponent): your own Wrath kills them all (nobody answers it for you), no crash`, !on(g, SP) && !on(g, 'Serra Angel'));
  const gf = goldfish('Wrath of God', g2 => spBoard(g2)); check(`${SP} [goldfish]: the cast resolves with no crash`, Array.isArray(gf.ev));
  simOk(SP);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; spBoard(a); lands(b, 4, 'Plains'); cast(b, 'Wrath of God');
    check(`${SP} Duel auto seat ${flip ? 'b' : 'a'}: the opponent's Wrath: Spider-Man is sacrificed ({1} paid), the Angel and the Dragon survive`, !on(a, SP) && on(a, 'Serra Angel') && on(a, 'Shivan Dragon') && a.graveyard.some(i => i.card.name === SP) && a.battlefield.filter(p => p.asLand && p.tapped).length === 1); }
  { const t = duel(); putOn(t.a, SP); lands(t.a, 2, 'Plains'); lands(t.b, 4, 'Plains'); cast(t.b, 'Wrath of God'); check(`${SP} Duel auto: with only Spider-Man to lose (nothing worth saving) it is not sacrificed for nothing: it simply dies to the Wrath`, !on(t.a, SP) && t.a.battlefield.filter(p => p.asLand && p.tapped).length === 0); }
  { const t = duel(); spBoard(t.a); t.a.battlefield.filter(p => p.asLand).forEach(p => { p.tapped = true; }); lands(t.b, 4, 'Plains'); cast(t.b, 'Wrath of God'); check(`${SP} Duel auto: with no mana for the {1} it cannot answer, and is not sacrificed (everything dies)`, !on(t.a, 'Serra Angel') && !on(t.a, SP)); }
  const mk = () => { const t = duel(); spBoard(t.a); lands(t.b, 4, 'Plains'); return t; };
  { const p1 = mk(), p2 = mk(); cast(p1.b, 'Wrath of God'); const kinds = seatPlay(p2.a, () => cast(p2.b, 'Wrath of God')); check(`${SP} Duel seated taking every default: the same game as the autopilot (${kinds.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && on(p2.a, 'Serra Angel'), kinds.join()); }
  { const t = mk(); const kp = seatPlay(t.a, () => cast(t.b, 'Wrath of God'), d => d.kind === 'protect' && /Sacrifice/i.test(String(d.options)) ? null : undefined); check(`${SP} Duel seated declines the answer ("Not now"): everything dies, Spider-Man stays sacrificed-free in the graveyard and no mana is spent (${kp.join()})`, kp.includes('protect') && !on(t.a, 'Serra Angel') && t.a.battlefield.filter(p => p.asLand && p.tapped).length === 0, kp.join()); }
  { const q = pod(); spBoard(q[0]); lands(q[1], 4, 'Plains'); cast(q[1], 'Wrath of God'); check(`${SP} Pod: seat 1's Wrath: seat 0's Spider-Man answers it; the Angel and the Dragon survive`, on(q[0], 'Serra Angel') && on(q[0], 'Shivan Dragon') && !on(q[0], SP)); }
  { const q = pod(); spBoard(q[0]); lands(q[3], 4, 'Plains'); cast(q[3], 'Wrath of God'); check(`${SP} Pod: the Wrath of the FARTHEST opponent (seat 3) is answered too`, on(q[0], 'Serra Angel') && on(q[0], 'Shivan Dragon')); }
  { const q = pod(); spBoard(q[2]); lands(q[1], 4, 'Plains'); const kp = seatPlay(q[2], () => cast(q[1], 'Wrath of God')); check(`${SP} Pod seated (a person in seat 2, not the caster's neighbour): the 'protect' question reaches them and the default saves the board (${kp.join()})`, kp.includes('protect') && on(q[2], 'Serra Angel'), kp.join()); }
  const rs = async (sd, save) => { const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; spBoard(gs[sd]); lands(gs[1 - sd], 4, 'Plains'); gs[1 - sd].hand.push({ iid: gs[1 - sd].nextIid++, card: X.by('Wrath of God') }); gs[1 - sd].activeTurn = true; gs[sd].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { G.castCard(gs[1 - sd], gs[1 - sd].hand.find(i => i.card.name === 'Wrath of God'), false); }, q => q.kind === 'protect' ? (save ? 0 : 'none') : 'auto', [sd]);
    const done = gs => save ? on(gs[sd], 'Serra Angel') && on(gs[sd], 'Shivan Dragon') && !on(gs[sd], SP) : !on(gs[sd], 'Serra Angel') && !on(gs[sd], SP);
    check(`${SP} Remote seat ${sd} (the foe casts the Wrath): the answer question reaches the seat (${sd}:protect), ${save ? 'sacrifices it: creatures survive' : 'declines: everything dies'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':protect') && done(r.devs[0].gs) && done(r.devs[1].gs), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); };
  remoteCases.push(...[0, 1].flatMap(sd => [true, false].map(sv => () => rs(sd, sv))));
});

// ================= Nightmare Moon // Princess Luna: a person chooses Luna's six; Anypony: a seated opponent may help pay {6} =================
const isLuna = p => !!p && !!p.card.isBackFace && p.card.name === 'Princess Luna';
const nmScene = (g, n) => { lands(g, n === undefined ? 8 : n, 'Plains'); return putOn(g, NM); };
const abIdx = (g, p) => G.abilityMenu(g, p).findIndex(x => /Transform/i.test(x.label));
const heldBy = (g, p) => g.exile.filter(x => x.heldBy === p.iid).map(x => x.card.name);
T(NM, () => {
  G.setCardPool(() => L.db().all);          // the whole database: far more than six moon cards, so the choice is real (the page has no database: the six of data/art-tags.json)
  const all = (() => { const g = X.bare(3); const p = nmScene(g); G.useAbility(g, p, abIdx(g, p)); return heldBy(g, p); })();
  check(`${NM} Practice (no opponent): the six cheapest moon cards are exiled, nothing is asked (${all.length})`, all.length === 6);
  { const g = X.bare(3); const p = nmScene(g, 8); lands(g, 0); g.hand = []; g.activeTurn = true; g.combatDone = true; G.useAbilities(g); check(`${NM} [goldfish]: the autopilot transforms with {6} to spare and takes the cheapest six`, isLuna(p) && heldBy(g, p).join() === all.join(), heldBy(g, p).join()); }
  simOk(NM);
  sides((c, d, k) => { const p = nmScene(c); G.useAbility(c, p, abIdx(c, p)); check(`${NM} Duel auto seat ${k}: it transforms for its controller and exiles the cheapest six; the opponent gets none`, isLuna(p) && heldBy(c, p).join() === all.join() && d.exile.length === 0); });
  const mk = () => { const s = duel(); return { s, p: nmScene(s.a) }; };
  { const m1 = mk(), m2 = mk(); G.useAbility(m1.s.a, m1.p, abIdx(m1.s.a, m1.p)); const kp = seatPlay(m2.s.a, () => G.useAbility(m2.s.a, m2.p, abIdx(m2.s.a, m2.p))); check(`${NM} Duel seated taking every default: the same game as the autopilot, the cheapest six (${kp.join()})`, dumpEq([m1.s.a, m1.s.b], [m2.s.a, m2.s.b]) && kp.includes('vote:luna'), kp.join()); }
  { const m = mk(); let opts = null, ask = null; const kp = seatPlay(m.s.a, () => G.useAbility(m.s.a, m.p, abIdx(m.s.a, m.p)), d => { if (d.kind === 'vote' && d.what === 'luna') { ask = d; opts = d.options.slice(); return d.options.slice(-6); } return undefined; });
    const got = heldBy(m.s.a, m.p); check(`${NM} Duel seated: the sheet offers the whole moon pool (${opts && opts.length} cards, all from the pool, up to six), the person chooses the LAST six and exactly those are exiled`, !!opts && opts.length > 6 && ask.pick === 6 && ask.upTo === true && got.length === 6 && got.join() === opts.slice(-6).join() && opts.every(n => L.db().byName.get(n)), got.join()); }
  { const m = mk(); const kp = seatPlay(m.s.a, () => G.useAbility(m.s.a, m.p, abIdx(m.s.a, m.p)), d => (d.kind === 'vote' && d.what === 'luna' ? d.options.slice(2, 3) : undefined)); check(`${NM} Duel seated chooses ONE card ("up to six"): one card is exiled`, heldBy(m.s.a, m.p).length === 1, heldBy(m.s.a, m.p).join()); }
  { const m = mk(); const kp = seatPlay(m.s.a, () => G.useAbility(m.s.a, m.p, abIdx(m.s.a, m.p)), d => (d.kind === 'vote' && d.what === 'luna' ? [] : undefined)); check(`${NM} Duel seated chooses none: Princess Luna exiles nothing`, isLuna(m.p) && heldBy(m.s.a, m.p).length === 0); }
  na(`${NM} Duel seated Cancel`, 'Luna\'s six are chosen by the transform TRIGGER ("when ~ transforms into ~"), after the {6} is paid: the ability can no longer be backed out (the sheet has no Cancel)');
  { const q = pod(); const p = nmScene(q[0]); G.useAbility(q[0], p, abIdx(q[0], p)); check(`${NM} Pod: the autopilot takes the cheapest six; the three opponents get nothing`, heldBy(q[0], p).join() === all.join() && q.slice(1).every(x => x.exile.length === 0)); }
  { const q = pod(); const p = nmScene(q[0]); let opts = null; seatPlay(q[0], () => G.useAbility(q[0], p, abIdx(q[0], p)), d => { if (d.kind === 'vote' && d.what === 'luna') { opts = d.options.slice(); return opts.slice(0, 2); } return undefined; }); check(`${NM} Pod seated (a person in seat 0): the same sheet; the two chosen cards are exiled, held by Luna`, !!opts && heldBy(q[0], p).join() === opts.slice(0, 2).join() && q.slice(1).every(x => x.exile.length === 0)); }
  const rl = async (sd, k) => { const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; nmScene(gs[sd]); gs[sd].activeTurn = true; gs[1 - sd].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { const p = gs[sd].battlefield.find(q => q.card.name === NM); G.useAbility(gs[sd], p, abIdx(gs[sd], p)); }, q => q.kind === 'vote' ? (k === 0 ? [0, 1, 2] : [3, 4]) : 'auto', [sd]);
    const got = gs => { const p = gs[sd].battlefield.find(q => isLuna(q)); return p ? heldBy(gs[sd], p) : null; }, a0 = got(r.devs[0].gs), a1 = got(r.devs[1].gs);
    check(`${NM} Remote seat ${sd}: the sheet for Luna's six reaches the seat (${sd}:vote), it chooses ${k === 0 ? 'the first three' : 'two others'}: ${k === 0 ? 3 : 2} cards exiled, the same on both devices, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':vote') && !!a0 && a0.length === (k === 0 ? 3 : 2) && a0.join() === (a1 || []).join(), r.log.join(' ') + ' ' + a0 + ' same=' + r.same); };
  remoteCases.push(...[0, 1].flatMap(sd => [0, 1].map(k => () => rl(sd, k))));
  G.setCardPool(null);
});
// Anypony: "{6}: transform ~. Anypony may activate this ability or help pay the cost." (only the HELP is built: a person never activates another player's permanent)
T(NM + ' (Anypony)', () => {
  const C = NM;
  const run = (q, helper, yes) => { const p = nmScene(q[0], 6); const unitsBefore = q.map(x => x.battlefield.filter(l => l.asLand && !l.tapped).length); const h = helper == null ? [] : seatPlay(q[helper], () => G.useAbility(q[0], p, abIdx(q[0], p)), d => (d.kind === 'may' ? (yes ? 'yes' : 'no') : undefined)); if (helper == null) G.useAbility(q[0], p, abIdx(q[0], p)); return { p, h, tapped: q.map((x, i) => unitsBefore[i] - x.battlefield.filter(l => l.asLand && !l.tapped).length) }; };
  { const q = pod(); q.slice(1).forEach(x => lands(x, 3, 'Island')); const r = run(q, null); check(`${C} Pod: the autopilot opponents never help pay: Luna's controller pays all {6}, no opponent taps a land`, isLuna(r.p) && r.tapped[0] === 6 && r.tapped.slice(1).every(n => n === 0), r.tapped.join()); }
  { const q = pod(); q.slice(1).forEach(x => lands(x, 3, 'Island')); const r = run(q, 2, true); check(`${C} Pod seated (a person in seat 2) helps: the 'may' sheet reaches that seat alone (${r.h.join()}), they pay 3 of the {6}, the controller pays the other 3`, isLuna(r.p) && r.h.filter(k => k === 'may').length === 1 && r.tapped[2] === 3 && r.tapped[0] === 3 && r.tapped[1] === 0 && r.tapped[3] === 0, r.h.join() + ' ' + r.tapped.join()); }
  { const q = pod(); q.slice(1).forEach(x => lands(x, 3, 'Island')); const r = run(q, 3, false); check(`${C} Pod seated (a person in seat 3) declines (the default): the controller pays all {6}, nothing of seat 3 is tapped`, isLuna(r.p) && r.tapped[0] === 6 && r.tapped[3] === 0, r.h.join() + ' ' + r.tapped.join()); }
  { const q = pod(); q.slice(1).forEach(x => lands(x, 3, 'Island')); const p = nmScene(q[0], 3); const m = G.abilityMenu(q[0], p), i = abIdx(q[0], p); check(`${C} Pod: with only 3 lands of its own, the controller is not offered the ability while no seated opponent can help (the autopilot opponents never do)`, m[i] && m[i].ok === false, m[i] && String(m[i].why)); }
  { const q = pod(); q.slice(1).forEach(x => lands(x, 3, 'Island')); const p = nmScene(q[0], 3); const kp = seatPlay(q[2], () => G.useAbility(q[0], p, abIdx(q[0], p)), d => (d.kind === 'may' ? 'yes' : undefined)); check(`${C} Pod seated: a controller with 3 lands activates it only when a seated opponent helps (seat 2 pays 3): Luna appears (${kp.join()})`, isLuna(p) && kp.includes('may'), kp.join()); }
  { const t = duel(); lands(t.b, 3, 'Island'); const p = nmScene(t.a, 6); const kp = seatPlay(t.b, () => G.useAbility(t.a, p, abIdx(t.a, p)), d => (d.kind === 'may' ? 'yes' : undefined)); const tb = t.b.battlefield.filter(l => l.asLand && l.tapped).length; check(`${C} Duel seated (the opponent is a person): the 'may' sheet reaches them, yes: they pay 3, the controller 3 (${kp.join()})`, isLuna(p) && kp.includes('may') && tb === 3, kp.join() + ' ' + tb); }
  { const a = duel(), b = duel(); [a, b].forEach(t => lands(t.b, 3, 'Island')); const pa = nmScene(a.a, 6), pb = nmScene(b.a, 6); G.useAbility(a.a, pa, abIdx(a.a, pa)); const kp = seatPlay(b.b, () => G.useAbility(b.a, pb, abIdx(b.a, pb))); check(`${C} Duel seated taking every default: the opponent does not help, the same game as the autopilot (${kp.join()})`, dumpEq([a.a, a.b], [b.a, b.b]) && kp.includes('may'), kp.join()); }
  { const g = X.bare(3); const p = nmScene(g, 6); G.useAbility(g, p, abIdx(g, p)); check(`${C} Practice (no opponent): nobody to help, the controller pays {6}`, isLuna(p) && g.battlefield.filter(l => l.asLand && l.tapped).length === 6); }
  { const g = X.bare(3); const p = nmScene(g, 7); lands(g, 0); g.hand = []; g.activeTurn = true; g.combatDone = true; G.useAbilities(g); check(`${C} [goldfish]: the autopilot activates it alone with {6}`, isLuna(p)); }
  { const a = duel(); const p = nmScene(a.a, 6); G.useAbility(a.a, p, abIdx(a.a, p)); const b = duel(); const pb = nmScene(b.a, 6); G.useAbility(b.a, pb, abIdx(b.a, pb)); check(`${C} Duel auto both seats: an autopilot opponent never helps (stated: only a seated person is asked)`, a.b.battlefield.every(l => !l.tapped) && b.b.battlefield.every(l => !l.tapped)); }
  const ra = async (ctrl, yes) => { const helper = 1 - ctrl; const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; nmScene(gs[ctrl], 6); lands(gs[helper], 3, 'Island'); gs[ctrl].activeTurn = true; gs[helper].activeTurn = false; return { gs }; };
    const r = await remote(build, gs => { const p = gs[ctrl].battlefield.find(q => q.card.name === NM); G.useAbility(gs[ctrl], p, abIdx(gs[ctrl], p)); }, q => q.kind === 'may' ? (yes ? 0 : 1) : 'auto', [helper]);
    const tp = gs => gs[helper].battlefield.filter(l => l.asLand && l.tapped).length, lu = gs => gs[ctrl].battlefield.some(q => isLuna(q));
    check(`${C} Remote seat ${helper} (the helper; seat ${ctrl} activates): the 'may' sheet reaches the helper (${helper}:may), ${yes ? 'yes: they pay 3' : 'no: they pay nothing'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(helper + ':may') && lu(r.devs[0].gs) && lu(r.devs[1].gs) && tp(r.devs[0].gs) === (yes ? 3 : 0) && tp(r.devs[1].gs) === (yes ? 3 : 0), r.log.join(' ') + ' same=' + r.same); };
  remoteCases.push(...[0, 1].flatMap(c => [true, false].map(y => () => ra(c, y))));
});

// ================= Discord, Lord of Disharmony: the log names the pool the random name came from =================
T(DL, () => {
  const held = g => g.exile.filter(i => i.discordOf != null);
  const note = ev => (ev || []).map(e => e && e.text || '').find(t => /the name is/.test(t)) || '';
  const scene = g => { putOn(g, DL); return g; };
  const endLog = g => { const ev = G.endTurn(g) || []; return note(ev.concat(...ev.map(e => e && e.ev || []))); };
  G.setCardPool(null);
  const nonland = X.deck.unique.filter(c => !c.a.isLand).length;
  { const g = scene(X.bare(7)); const t = endLog(g); const h = held(g)[0];
    check(`${DL} Practice: the log names the card AND its pool ("drawn at random from ${nonland} nonland cards: your deck's own cards"): ${t.slice(0, 120)}`, !!h && t.includes(h.card.name) && t.includes(`from ${nonland} nonland cards`) && /your deck's own cards/.test(t) && g.r1608Named && g.r1608Named.name === h.card.name && g.r1608Named.n === nonland); }
  { const gf = X.bare(7); gf.opts = Object.assign({}, gf.opts, { goldfish: true }); scene(gf); const t = endLog(gf); check(`${DL} [goldfish]: the same line is logged for the simulation`, /the name is/.test(t) && /nonland cards/.test(t) && held(gf).length === 1, t.slice(0, 100)); }
  simOk(DL);
  sides((c, d, k) => { scene(c); const t = endLog(c); check(`${DL} Duel auto seat ${k}: the pool line is in the log, the copy waits in MY exile (${held(c).length}) and the opponent has none`, /nonland cards/.test(t) && held(c).length === 1 && held(d).length === 0); });
  { const mk = () => { const s = duel(); scene(s.a); return s; }; const p1 = mk(), p2 = mk(); G.endTurn(p1.a); const kp = seatPlay(p2.a, () => G.endTurn(p2.a)); check(`${DL} Duel seated taking every default: the same game as the autopilot, no question (${kp.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !kp.some(k => !/^(pay|resolve|priority)$/.test(k)), kp.join()); }
  { const q = pod(); scene(q[0]); const t = endLog(q[0]); check(`${DL} Pod: only my end step names a card (log: "${t.slice(0, 60)}..."); the three opponents' exile stays empty`, /nonland cards/.test(t) && held(q[0]).length === 1 && q.slice(1).every(x => x.exile.length === 0));
    const q2 = pod(); scene(q2[0]); const kp = seatPlay(q2[0], () => G.endTurn(q2[0])); check(`${DL} Pod seated (a person in seat 0): the same name line and no question (${kp.join()})`, held(q2[0]).length === 1 && !kp.some(k => !/^(pay|resolve|priority)$/.test(k)), kp.join()); }
  G.setCardPool(() => L.db().all); { const g = scene(X.bare(7)); const t = endLog(g); check(`${DL} Practice with the card database (the tools): the pool line says "the card database" and counts every nonland card (${(t.match(/from (\d+)/) || [])[1]})`, /the card database/.test(t) && +(t.match(/from (\d+)/) || [])[1] > 1000, t.slice(0, 140)); } G.setCardPool(null);
  check(`${DL} Remote: n/a (it asks nothing: the name comes from the seeded RNG); both devices end in the same state with the same name`, (() => { const a = pod(), b = pod(); scene(a[0]); scene(b[0]); G.endTurn(a[0]); G.endTurn(b[0]); return dumpEq(a, b) && held(a[0])[0].card.name === held(b[0])[0].card.name; })());
  na(`${DL} Remote`, 'the check above is the same-state proof; no question reaches a seat');
});

// ================= Remote (Play a friend): '<seat>:<kind>' in the per-device log =================
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  for (const f of remoteCases) { try { await f(); } catch (e) { check('Remote case (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } }
  X.done();
})();
