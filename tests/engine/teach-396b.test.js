// TEACH-396b (issue #396, part B): Tuktuk the Explorer, Tilonalli's Summoner, Rakshasa Debaser, Lorcan, Warlock Collector. Every card is played in every mode:
// Practice | Goldfish | Duel auto (both seats) | Duel seated (legal-only choices, every default = the autopilot) | Pod (every opponent; a seated person) | Remote (two devices).
// Oracle: Tuktuk {2}{R} haste, "When ~ dies, create Tuktuk the Returned, a legendary 5/5 colorless Goblin Golem artifact creature token."
// Tilonalli's Summoner {1}{R} ascend, "Whenever ~ attacks, you may pay {X}{R}. If you do, create X 1/1 red Elemental creature tokens that are tapped and attacking. At the beginning of the next end step, exile those tokens unless you have the city's blessing."
// Rakshasa Debaser {4}{B}{B} 6/6, "Whenever ~ attacks, put target creature card from defending player's graveyard onto the battlefield under your control." (+ encore)
// Lorcan {5}{B}{B} 6/6 flying, "... If a Warlock you control would die, exile it instead." (its middle line stays neutral: needs an opponent's graveyard)
// Targets: Debaser's target is picked as the trigger resolves (no lock on the stack); Tilonalli's X is chosen as the trigger resolves; neither Tuktuk nor Lorcan targets.
// Run: node tests/run.js teach-396b   (VERBOSE=1 prints every label)
const TK = 'Tuktuk the Explorer', TS = "Tilonalli's Summoner", RD = 'Rakshasa Debaser', LO = 'Lorcan, Warlock Collector', SAGE = 'Infestation Sage';
const X = require('./ct51-lib.js')([TK, TS, RD, LO, SAGE, 'Serra Angel', 'Memnite', 'Mountain', 'Swamp', 'Grave Titan', 'Llanowar Elves']);
const { G, D, check, inst, putOn, lands, T, duel, by, names, seated } = X;
const txt = ev => (ev || []).map(e => e.text || '').filter(Boolean).join(' | ');
const mx = (card, mode, text, ok, detail) => check(`${card} [${mode}]: ${text}`, !!ok, detail);
const na = (card, mode, why) => console.log(`N/A   ${card} [${mode}]: ${why}`);
const kill = (g, p) => { const ev = []; G.sacPerm(g, p, ev); G.flushLeaves(g, ev); return ev; };
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.turn = 6 - i; x.activeTurn = i === 0; }); return gs; };
const O = { turns: 8, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const face = (gs, i) => { gs[0].opp = gs[i]; gs[i].opp = gs[0]; };
const cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const tuk = g => g.battlefield.filter(p => p.token && p.card.name === 'Tuktuk the Returned');
const elem = g => g.battlefield.filter(p => p.token && p.card.name === 'Elemental');
const attack = (g, p, pid) => { g.forceAttackers = [p.iid]; if (pid != null) p.attackTo = pid; return G.combat(g) || []; };
const endOf = g => { const ev = G.endTurn(g); G.flushLeaves(g, ev); return ev; };
const inGy = (g, n) => g.graveyard.some(i => i.card.name === n), inEx = (g, n) => g.exile.some(i => i.card.name === n);

// ---------------- the lines
T('every line reads ok (Debaser reads neutral "Mirror matches only": it needs the defending player\'s graveyard; Lorcan\'s middle line stays neutral for the same reason)', () => {
  for (const n of [TK, TS, LO]) { const cv = by(n).a.coverage; check(n + ': no partial, no ignored line', cv.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(cv.map(r => r.status))); }
  check('Tuktuk, Tilonalli\'s and Lorcan\'s taught lines are ok', by(TK).a.coverage.every(r => r.status === 'ok') && by(TS).a.coverage.every(r => r.status === 'ok') && by(LO).a.coverage.find(r => /warlock you control would die/i.test(r.text)).status === 'ok');
  const cv = by(RD).a.coverage, ln = cv.find(r => /put target creature card from defending/i.test(r.text));
  check('Debaser: the attack line is neutral/opp, the encore line ok', ln.status === 'neutral' && ln.tag === 'opp' && cv.every(r => r.status !== 'partial' && r.status !== 'ignored'), JSON.stringify(cv.map(r => r.status + '/' + (r.tag || ''))));
});

// =============================== Tuktuk the Explorer ===============================
T('Practice: Tuktuk dies and Tuktuk the Returned appears, a legendary 5/5 colorless Goblin Golem artifact creature token', () => {
  const g = X.bare(); const t = putOn(g, TK); const ev = kill(g, t);
  const k = tuk(g)[0], a = k && k.card.a;
  mx(TK, 'Practice', 'the token is a legendary 5/5 colorless Goblin Golem artifact creature; Tuktuk is in the graveyard', k && a.power === 5 && a.toughness === 5 && a.isLegendary && a.isArtifact && a.isCreature && /Goblin Golem/.test(k.card.type_line || '') && !(k.card.colors || []).length && inGy(g, TK), names(g) + ' | ' + txt(ev));
});
T('Goldfish: Tuktuk in a seeded goldfish game and a scene (no opponent): the death trigger still makes the Golem', () => {
  const g = X.bare(); const t = putOn(g, TK); kill(g, t);
  mx(TK, 'goldfish', 'scene without an opponent: one Tuktuk the Returned', tuk(g).length === 1 && !g.opp, names(g));
  const deck = G.buildDeck([TK, TS, RD, LO, SAGE, 'Mountain', 'Swamp'].map(n => Object.assign({}, X.by(n), { qty: /Mountain|Swamp/.test(n) ? 16 : 3 })), []); let ok = true, why = '';
  for (let s = 1; s <= 5; s++) { try { if (!G.simulate(deck, O, s)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  mx(TK, 'goldfish', 'five seeded goldfish games with all four cards finish', ok, why);
  for (const n of [TS, RD, LO]) mx(n, 'goldfish', 'scene without an opponent: the card enters and attacks/dies without a crash', (() => { const g2 = X.bare(); const p = putOn(g2, n); g2.activeTurn = true; try { g2.forceAttackers = [p.iid]; G.combat(g2); kill(g2, p); return true; } catch (e) { return false; } })());
});
T('Duel auto: either seat\'s Tuktuk makes its own Golem (the other player gets none), and Lorcan\'s other side does not matter', () => {
  for (const seat of ['a', 'b']) { const s = duel(); const o = seat === 'a' ? 'b' : 'a'; turnOf(s.a, s.b); const t = putOn(s[seat], TK); kill(s[seat], t); mx(TK, 'Duel auto', `seat ${seat}: Tuktuk the Returned on ${seat}'s side only`, tuk(s[seat]).length === 1 && tuk(s[o]).length === 0, names(s[seat]) + ' / ' + names(s[o])); }
});
T('Duel seated: Tuktuk asks nothing and plays exactly the autopilot\'s game', () => {
  const run = seatedP => { const s = duel(); turnOf(s.a, s.b); const t = putOn(s.a, TK); let qs = []; if (seatedP) qs = seated(s.a, null, () => { kill(s.a, t); }); else kill(s.a, t); return { qs, nm: names(s.a) }; };
  const A = run(false), B = run(true);
  mx(TK, 'Duel seated', 'no question is asked and the board equals the autopilot\'s', B.qs.length === 0 && A.nm === B.nm && /Tuktuk the Returned/.test(B.nm), A.nm + ' | ' + B.nm + ' | ' + JSON.stringify(B.qs.map(q => q.d.kind)));
});
T('Pod: Tuktuk of any of the four players makes that player\'s Golem; a seated person gets no question', () => {
  const gs = pod(); const ts = gs.map(g => putOn(g, TK)); const qs = seated(gs[0], null, () => { ts.forEach((t, i) => kill(gs[i], t)); });
  mx(TK, 'Pod', 'each of the four players gets exactly one Golem; no question', gs.every(g => tuk(g).length === 1) && qs.length === 0, gs.map(g => tuk(g).length).join());
});
na(TK, 'Remote', 'Tuktuk\'s trigger asks no question and reveals nothing, so there is nothing to route to a device (its death is covered by the Pod and Duel checks)');

// =============================== Tilonalli's Summoner ===============================
T('Practice: attacking with {X}{R} paid makes X tapped-and-attacking 1/1 red Elementals; at the end step they are exiled without the city\'s blessing', () => {
  const g = X.bare(); g.activeTurn = true; const ti = putOn(g, TS); lands(g, 4, 'Mountain'); const ev = attack(g, ti);
  const el = elem(g); const a = el[0] && el[0].card.a;
  mx(TS, 'Practice', 'three Elementals (X = 3 from four lands, the autopilot caps at 3 unblessed): 1/1 red, entered attacking; the {3}{R} is paid', el.length === 3 && a.power === 1 && a.toughness === 1 && (el[0].card.colors || []).join() === 'R' && g.battlefield.filter(p => p.card.name === 'Mountain' && p.tapped).length === 4, names(g) + ' | ' + txt(ev).slice(0, 200));
  endOf(g);
  mx(TS, 'Practice', 'at the next end step the Elementals are exiled (no city\'s blessing: fewer than ten permanents)', elem(g).length === 0 && cnt(g, TS) === 1, names(g));
});
T('Practice: with the city\'s blessing (ten permanents, Ascend) the Elementals stay', () => {
  const g = X.bare(); g.activeTurn = true; const ti = putOn(g, TS); lands(g, 12, 'Mountain'); const ev = attack(g, ti);
  const n0 = elem(g).length; endOf(g);
  mx(TS, 'Practice', 'blessed: the Elementals made (X up to 8) are still there after the end step', n0 >= 4 && elem(g).length === n0 && g.cityBlessing === true, `${n0} -> ${elem(g).length} blessing ${g.cityBlessing}`);
});
T('Goldfish: Tilonalli\'s Summoner in a scene without an opponent: the tokens are made, damage goes to the dummy, the end step exiles them', () => {
  const g = X.bare(); g.activeTurn = true; const ti = putOn(g, TS); lands(g, 3, 'Mountain'); attack(g, ti); const n0 = elem(g).length; endOf(g);
  mx(TS, 'goldfish', 'scene: two Elementals attack in a goldfish and are exiled at the end; no crash (seeded games above)', n0 === 2 && elem(g).length === 0 && !g.opp, `${n0} -> ${elem(g).length}`);
});
T('Duel auto: both seats attack with the Summoner; damage = Summoner + tokens; the opponent\'s Summoner works the same for the other seat', () => {
  for (const seat of ['a', 'b']) { const o = seat === 'a' ? 'b' : 'a'; const s = duel(); turnOf(s[seat], s[o]); const ti = putOn(s[seat], TS); lands(s[seat], 4, 'Mountain'); const l0 = s[o].life; attack(s[seat], ti);
    const n = elem(s[seat]).length; mx(TS, 'Duel auto', `seat ${seat}: three Elementals attack with it: ${l0} -> ${s[o].life}`, n === 3 && s[o].life === l0 - 4, `${n} ${s[o].life}`);
    endOf(s[seat]); check(`${TS} [Duel auto]: seat ${seat}: exiled at the end step`, elem(s[seat]).length === 0); }
});
T('Duel seated: the sheet offers X from 0 to the most the lands can pay; 0 declines (nothing paid); 2 pays {2}{R}; the default equals the autopilot\'s', () => {
  const build = () => { const s = duel(); turnOf(s.a, s.b); const ti = putOn(s.a, TS); lands(s.a, 4, 'Mountain'); return { s, ti }; };
  let opts = null;
  { const { s, ti } = build(); seated(s.a, (d, q) => { if (d.kind === 'x' && d.what === 'amount' && !opts) opts = d.options.slice(); return 0; }, () => attack(s.a, ti));
    mx(TS, 'Duel seated', 'the X sheet lists 0..3 only (four lands: {X}{R} with X up to 3) and answering 0 makes no token and pays nothing', JSON.stringify(opts) === '[0,1,2,3]' && elem(s.a).length === 0 && s.a.battlefield.filter(p => p.tapped && p.card.name === 'Mountain').length === 0, JSON.stringify(opts)); }
  { const { s, ti } = build(); seated(s.a, (d) => (d.kind === 'x' && d.what === 'amount' ? 2 : undefined), () => attack(s.a, ti));
    mx(TS, 'Duel seated', 'answering 2 makes exactly two Elementals and taps three Mountains', elem(s.a).length === 2 && s.a.battlefield.filter(p => p.tapped && p.card.name === 'Mountain').length === 3, names(s.a)); }
  { const A = build(); attack(A.s.a, A.ti); const B = build(); const qs = seated(B.s.a, null, () => attack(B.s.a, B.ti));
    mx(TS, 'Duel seated', 'taking the default plays the autopilot\'s game (same Elementals, same life)', elem(A.s.a).length === elem(B.s.a).length && A.s.b.life === B.s.b.life && qs.some(q => q.d.kind === 'x'), `${elem(A.s.a).length}/${elem(B.s.a).length} ${A.s.b.life}/${B.s.b.life}`); }
});
T('Pod: the Summoner attacks the player it is sent at (not the nearest): damage and Elementals; a seated person is asked X', () => {
  const gs = pod(); const ti = putOn(gs[0], TS); lands(gs[0], 4, 'Mountain'); const l = gs.map(g => g.life); face(gs, 2); attack(gs[0], ti);
  mx(TS, 'Pod', 'attacking player C (not the nearest B): C took 4, B and D nothing', gs[2].life === l[2] - 4 && gs[1].life === l[1] && gs[3].life === l[3] && elem(gs[0]).length === 3, gs.map(g => g.life).join());
  const gs2 = pod(); const t2 = putOn(gs2[0], TS); lands(gs2[0], 4, 'Mountain'); let asked = 0; seated(gs2[0], (d) => { if (d.kind === 'x' && d.what === 'amount') { asked++; return 1; } }, () => (face(gs2, 3), attack(gs2[0], t2)));
  mx(TS, 'Pod', 'a seated person in a pod is asked X once and gets one Elemental; D takes 2', asked === 1 && elem(gs2[0]).length === 1 && gs2[3].life === 38, asked + ' ' + gs2[3].life);
});
(async () => {
  try {
    // Remote helper (the two-device harness of the earlier teach tests)
    const remote = async (build, run, answer, pids) => {
      pids = pids || [0, 1]; const devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
      const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; }); const log = [], out = { desync: null, hang: false };
      const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
      const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
      const one = async k => { const me = pids[k], d = devs[k];
        return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
          if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
          if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
          const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
      const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
      await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
      return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
    };
    for (const att of [0, 1]) {
      const mk = () => { const s = duel(); const gs = [s.a, s.b]; turnOf(gs[att], gs[1 - att]); const ti = putOn(gs[att], TS); lands(gs[att], 4, 'Mountain'); return { gs, iid: ti.iid }; };
      const r = await remote(mk, (gs, c) => { gs[att].forceAttackers = [c.iid]; G.combat(gs[att]); }, (q) => (q.kind === 'x' ? 2 : 'auto'));
      const xq = r.log.filter(x => /x\/amount/.test(x)), g0 = r.devs[0].gs[att];
      mx(TS, 'Remote', `seat ${att} attacks: the X question reaches seat ${att}'s device only (0:x/amount style entry), both devices identical, two Elementals`, xq.length === 1 && xq[0].startsWith(att + ':') && r.same && !r.desync && !r.hang && elem(g0).length === 2 && elem(r.devs[1].gs[att]).length === 2, JSON.stringify(r.log) + (r.desync || '') + (r.hang ? ' HANG' : ''));
    }
    for (const att of [0, 1]) {
      const mk = () => { const s = duel(); const gs = [s.a, s.b]; turnOf(gs[att], gs[1 - att]); const de = putOn(gs[att], RD); gs[1 - att].graveyard.push(inst(gs[1 - att], 'Serra Angel'), inst(gs[1 - att], 'Grave Titan')); return { gs, iid: de.iid }; };
      const r = await remote(mk, (gs, c) => { gs[att].forceAttackers = [c.iid]; G.combat(gs[att]); }, (q) => (q.kind === 'target' ? q.options.findIndex(o => /Serra Angel/.test((o && (o.name || (o.card && o.card.name))) || '')) : 'auto'));
      const tq = r.log.filter(x => /target\/graveyard/.test(x)), g0 = r.devs[0].gs[att];
      mx(RD, 'Remote', `seat ${att} attacks: the graveyard target sheet reaches seat ${att}'s device only (${att}:target/graveyard), both devices identical, the Angel (not the better Titan) is taken on both`, tq.length === 1 && tq[0].startsWith(att + ':') && r.same && !r.desync && !r.hang && cnt(g0, 'Serra Angel') === 1 && cnt(r.devs[1].gs[att], 'Serra Angel') === 1 && cnt(g0, 'Grave Titan') === 0, JSON.stringify(r.log) + (r.desync || '') + (r.hang ? ' HANG' : ''));
    }
    na(LO, 'Remote', 'Lorcan\'s exile replacement asks no question and reveals nothing');
  } catch (e) { check('remote (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  X.done();
})();

// =============================== Rakshasa Debaser ===============================
T('Practice: with no opponent the attack trigger does nothing (no crash); the encore line reads ok', () => {
  const g = X.bare(); g.activeTurn = true; const de = putOn(g, RD); g.graveyard.push(inst(g, 'Serra Angel')); let ok = true; try { attack(g, de); } catch (e) { ok = false; }
  mx(RD, 'Practice', 'the single table has no defending player: nothing returns, Serra Angel stays in your own graveyard, no crash', ok && inGy(g, 'Serra Angel') && cnt(g, 'Serra Angel') === 0, names(g));
});
T('Duel auto: the attack puts the best creature card of the DEFENDING player\'s graveyard onto the battlefield under your control (both seats); it dies to its owner\'s graveyard', () => {
  for (const seat of ['a', 'b']) { const o = seat === 'a' ? 'b' : 'a'; const s = duel(); turnOf(s[seat], s[o]); const de = putOn(s[seat], RD); s[o].graveyard.push(inst(s[o], 'Memnite'), inst(s[o], 'Grave Titan'), inst(s[seat], 'Serra Angel')); s[o].graveyard.pop(); s[seat].graveyard.push(inst(s[seat], 'Serra Angel')); const ev = attack(s[seat], de);
    const t = s[seat].battlefield.find(p => p.card.name === 'Grave Titan');
    mx(RD, 'Duel auto', `seat ${seat}: Grave Titan (best of their yard) is mine; their Memnite and my own Angel stay in their yards`, !!t && s[o].graveyard.some(i => i.card.name === 'Memnite') && inGy(s[seat], 'Serra Angel') && !inGy(s[o], 'Grave Titan'), names(s[seat]) + ' | ' + txt(ev).slice(0, 160));
    kill(s[seat], t); check(`${RD} [Duel auto]: seat ${seat}: the stolen Titan dies into its OWNER's graveyard`, inGy(s[o], 'Grave Titan') && !inGy(s[seat], 'Grave Titan')); }
});
T('Duel auto: an empty defending graveyard (or only noncreature cards) does nothing', () => {
  const s = duel(); turnOf(s.a, s.b); const de = putOn(s.a, RD); attack(s.a, de); mx(RD, 'Duel auto', 'nothing to return: only the Debaser is on the battlefield', names(s.a) === RD && s.b.life === 34, names(s.a));
});
T('Duel seated: the sheet lists only the defending player\'s creature cards; a default takes the autopilot\'s pick; picking the other one works', () => {
  const build = () => { const s = duel(); turnOf(s.a, s.b); const de = putOn(s.a, RD); s.b.graveyard.push(inst(s.b, 'Memnite'), inst(s.b, 'Grave Titan')); s.a.graveyard.push(inst(s.a, 'Serra Angel')); return { s, de }; };
  let opts = null;
  { const { s, de } = build(); const qs = seated(s.a, null, () => attack(s.a, de)); const q = qs.find(x => x.d.kind === 'target' && x.d.what === 'graveyard'); opts = q && q.d.options.map(i => i.card.name).sort();
    mx(RD, 'Duel seated', 'the sheet lists Memnite and Grave Titan only (not my own Serra Angel); the default takes the Titan like the autopilot', JSON.stringify(opts) === '["Grave Titan","Memnite"]' && cnt(s.a, 'Grave Titan') === 1, JSON.stringify(opts) + names(s.a)); }
  { const { s, de } = build(); seated(s.a, (d) => (d.kind === 'target' && d.what === 'graveyard' ? d.options.find(i => i.card.name === 'Memnite') : undefined), () => attack(s.a, de));
    mx(RD, 'Duel seated', 'picking Memnite returns Memnite, the Titan stays in their yard; Cancel is not offered (a trigger\'s target is mandatory): answering nothing still returns a creature', cnt(s.a, 'Memnite') === 1 && inGy(s.b, 'Grave Titan'), names(s.a)); }
  { const { s, de } = build(); seated(s.a, () => null, () => attack(s.a, de)); mx(RD, 'Duel seated', 'a cancelled sheet falls back to the default pick (mandatory target): the Titan returns', cnt(s.a, 'Grave Titan') === 1, names(s.a)); }
});
T('Pod: the creature comes from the graveyard of the player the Debaser attacks (C), not the nearest opponent B or D; a seated person is asked among C\'s cards only', () => {
  const gs = pod(); const de = putOn(gs[0], RD); gs[1].graveyard.push(inst(gs[1], 'Memnite')); gs[2].graveyard.push(inst(gs[2], 'Grave Titan')); gs[3].graveyard.push(inst(gs[3], 'Serra Angel')); face(gs, 2); attack(gs[0], de);
  mx(RD, 'Pod', 'attacking C: Grave Titan is taken from C; B\'s Memnite and D\'s Angel stay', cnt(gs[0], 'Grave Titan') === 1 && inGy(gs[1], 'Memnite') && inGy(gs[3], 'Serra Angel') && !inGy(gs[2], 'Grave Titan'), names(gs[0]));
  const g2 = pod(); const d2 = putOn(g2[0], RD); g2[3].graveyard.push(inst(g2[3], 'Serra Angel'), inst(g2[3], 'Memnite')); g2[1].graveyard.push(inst(g2[1], 'Grave Titan')); let opts = null;
  seated(g2[0], (d) => { if (d.kind === 'target' && d.what === 'graveyard') { opts = d.options.map(i => i.card.name).sort(); return d.options.find(i => i.card.name === 'Memnite'); } }, () => (face(g2, 3), attack(g2[0], d2)));
  mx(RD, 'Pod', 'seated, attacking D: the sheet lists D\'s Angel and Memnite only (not B\'s Titan); Memnite is taken', JSON.stringify(opts) === '["Memnite","Serra Angel"]' && cnt(g2[0], 'Memnite') === 1 && inGy(g2[1], 'Grave Titan'), JSON.stringify(opts));
});

// =============================== Lorcan, Warlock Collector ===============================
T('Practice: with Lorcan a Warlock you control that would die is exiled instead (no dies trigger); without Lorcan it dies normally', () => {
  const g = X.bare(); putOn(g, LO); const s = putOn(g, SAGE); const ev = kill(g, s);
  mx(LO, 'Practice', 'Infestation Sage is exiled, not in the graveyard, and makes no Insect (it did not die)', inEx(g, SAGE) && !inGy(g, SAGE) && cnt(g, 'Insect') === 0, names(g) + ' | ' + txt(ev));
  const g2 = X.bare(); const s2 = putOn(g2, SAGE); kill(g2, s2);
  mx(LO, 'Practice', 'control: without Lorcan the Sage dies to the graveyard and the Insect appears', inGy(g2, SAGE) && cnt(g2, 'Insect') === 1, names(g2));
  const g3 = X.bare(); putOn(g3, LO); const e = putOn(g3, 'Llanowar Elves'); kill(g3, e); mx(LO, 'Practice', 'a non-Warlock (Elves) still dies normally', inGy(g3, 'Llanowar Elves'), names(g3));
  const g4 = X.bare(); const l4 = putOn(g4, LO); kill(g4, l4); mx(LO, 'Practice', 'Lorcan itself is a Devil, not a Warlock: it dies normally', inGy(g4, LO), names(g4));
});
T('Goldfish: Lorcan\'s replacement in a scene without an opponent', () => {
  const g = X.bare(); putOn(g, LO); const s = putOn(g, SAGE); kill(g, s);
  mx(LO, 'goldfish', 'scene without an opponent: the Warlock is exiled; seeded games above run Lorcan', inEx(g, SAGE) && !g.opp, names(g));
});
T('Duel auto: only the controller\'s Warlocks are exiled (both seats): the other player\'s Warlock dies normally', () => {
  for (const seat of ['a', 'b']) { const o = seat === 'a' ? 'b' : 'a'; const s = duel(); turnOf(s.a, s.b); putOn(s[seat], LO); const mine = putOn(s[seat], SAGE), theirs = putOn(s[o], SAGE); kill(s[seat], mine); kill(s[o], theirs);
    mx(LO, 'Duel auto', `seat ${seat} has Lorcan: its Sage is exiled, the other player's Sage dies to the graveyard and makes an Insect`, inEx(s[seat], SAGE) && inGy(s[o], SAGE) && cnt(s[o], 'Insect') === 1 && cnt(s[seat], 'Insect') === 0, names(s[seat]) + ' / ' + names(s[o])); }
});
T('Duel seated: the replacement asks nothing and a person\'s game equals the autopilot\'s', () => {
  const run = sp => { const s = duel(); turnOf(s.a, s.b); putOn(s.a, LO); const w = putOn(s.a, SAGE); let qs = []; if (sp) qs = seated(s.a, null, () => kill(s.a, w)); else kill(s.a, w); return { qs, ex: s.a.exile.length, nm: names(s.a) }; };
  const A = run(false), B = run(true);
  mx(LO, 'Duel seated', 'no question; the Sage is exiled exactly as in the autopilot game', B.qs.length === 0 && A.ex === B.ex && A.nm === B.nm && B.ex === 1, JSON.stringify(B.qs.map(q => q.d.kind)) + A.nm + '|' + B.nm);
});
T('Pod: Lorcan protects only its controller\'s Warlocks across all four players; a seated person gets no question', () => {
  const gs = pod(); putOn(gs[1], LO); const sg = gs.map(g => putOn(g, SAGE)); const qs = seated(gs[0], null, () => sg.forEach((p, i) => kill(gs[i], p)));
  mx(LO, 'Pod', 'only player B (Lorcan) exiles its Sage; A, C and D\'s Sages die normally and make Insects; no question', inEx(gs[1], SAGE) && [0, 2, 3].every(i => inGy(gs[i], SAGE) && cnt(gs[i], 'Insect') === 1) && qs.length === 0, gs.map(g => g.exile.length + '/' + cnt(g, 'Insect')).join());
});
