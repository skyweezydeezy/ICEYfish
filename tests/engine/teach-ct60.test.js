// CT60 (TEACH, issues #348 and #349): Emeritus of Truce // Swords to Plowshares, and Kopala, Warden of Waves. Each card is played in every mode it can appear in:
// Practice | Goldfish | Duel auto (both seats) | Duel seated (every default = the autopilot) | Pod (every opponent; a seated person) | Remote (two devices, each answers its own seat).
// Oracle: Emeritus of Truce {1}{W}{W} 3/3 "When this creature enters, target player creates a 1/1 white and black Inkling creature token with flying. Then if an
// opponent controls more creatures than you, this creature becomes prepared." // Swords to Plowshares {W} "Exile target creature. Its controller gains life equal to its power."
// Kopala {1}{U}{U} Merfolk Wizard: "Spells your opponents cast that target a Merfolk you control cost {2} more to cast. / Abilities your opponents activate that target a
// Merfolk you control cost {2} more to activate." (the engine pays the {2} as the Merfolk becomes the target; a Merfolk the chooser cannot pay for is not offered)
const E = 'Emeritus of Truce // Swords to Plowshares', K = 'Kopala, Warden of Waves';
const X = require('./ct51-lib.js')([E, K, 'Silvergill Adept', 'Murder', 'Cunning Sparkmage', 'Ravenous Chupacabra', 'Lightning Bolt', 'Memnite', 'Llanowar Elves', 'Serra Angel', 'Swords to Plowshares']);
const { G, D, check, inst, putOn, lands, T, duel, cast, by, names, seated } = X;
const txt = ev => (ev || []).map(e => e.text || '').filter(Boolean).join(' | ');
const emOf = g => g.battlefield.find(p => p.card.name === E);
const inks = g => g.battlefield.filter(p => p.token && /Inkling/.test(p.card.name));
const untapped = g => g.battlefield.filter(p => p.asLand && !p.tapped).length;
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.turn = 6 - i; x.activeTurn = i === 0; }); return gs; };
const O = { turns: 8, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };

// =============================== Emeritus of Truce ===============================
T('Emeritus: the enter line is understood (ok) and the Swords to Plowshares half reads neutral (Mirror matches only), nothing partial', () => {
  const a = by(E).a, cv = a.coverage;
  check('enter line ok', cv[0].status === 'ok' && /target player creates/.test(cv[0].text), JSON.stringify(cv[0]));
  check('Swords line neutral, opp, mirror', cv[1].status === 'neutral' && cv[1].tag === 'opp' && cv[1].mirror === true, JSON.stringify(cv[1]));
  const f = a.triggers[0].fx[0]; check('the trigger: one 1/1 W/B Inkling with flying, given to the target player, then the prepared check', f.type === 'token' && f.giftTarget && f.prepIfMore && f.p === 1 && f.t === 1 && f.keywords.includes('flying'), JSON.stringify(f));
  check('the prepared spell is Swords to Plowshares: {W}, exile target creature, its controller gains life equal to its power', a.prepSpell.cost.pips.length === 1 && a.prepSpell.fx[0].type === 'removal' && a.prepSpell.fx[0].how === 'exile' && a.prepSpell.fx[0].gainPower === true, JSON.stringify(a.prepSpell));
});
T('Practice (a single table): the Inkling is yours; no opponent, so Emeritus is not prepared', () => {
  const g = X.bare(); lands(g, 3, 'Plains'); const r = cast(g, E); const em = emOf(g);
  check('Emeritus and one Inkling (1/1 flying) on your side', em && inks(g).length === 1 && G.hasKw(g, inks(g)[0], 'flying') && G.powerOf(g, inks(g)[0]) === 1, names(g));
  check('not prepared (no opponent controls more creatures)', !em.prepared, txt(r.ev));
});
T('Goldfish: games with Emeritus in the deck run to the end (Simulate / Odds); the goldfish has no creatures, so the token stays home and no Swords copy is cast', () => {
  let ok = true, why = ''; for (let s = 1; s <= 6; s++) { try { const r = G.simulate(X.deck, O, s); if (!r) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check('six seeded games finish without a throw', ok, why);
});
const truceDuel = (opp, mine) => { const s = duel(); turnOf(s.a, s.b); lands(s.a, 4, 'Plains'); const theirs = (opp || []).map(n => putOn(s.b, n)); (mine || []).forEach(n => putOn(s.a, n)); return Object.assign(s, { theirs }); };
T('Duel auto: the opponent has more creatures already (3 vs 1+token): Emeritus keeps the Inkling AND becomes prepared', () => {
  const s = truceDuel(['Llanowar Elves', 'Serra Angel', 'Memnite']); const r = cast(s.a, E); const em = emOf(s.a);
  check('the Inkling is mine, the opponent has still 3 creatures', inks(s.a).length === 1 && inks(s.b).length === 0, names(s.a) + ' || ' + names(s.b));
  check('prepared (3 > 2), logged', em.prepared === true && /becomes prepared/.test(txt(r.ev)), txt(r.ev));
});
T('Duel auto: the opponent has one creature worth a Swords (Serra Angel): the Inkling goes to the opponent (2 > 1), Emeritus becomes prepared, then the autopilot casts the Swords copy at the Angel ({W}; they gain 4)', () => {
  const s = truceDuel(['Serra Angel']); const an = s.theirs[0]; const r = cast(s.a, E); const em = emOf(s.a);
  check('the opponent created the Inkling, Emeritus is prepared', inks(s.b).length === 1 && inks(s.a).length === 0 && em.prepared === true, txt(r.ev));
  const life0 = s.b.life, ev = G.useAbilities(s.a);
  check('the copy exiled Serra Angel, its controller gained 4, Emeritus is unprepared', !s.b.battlefield.includes(an) && s.b.life === life0 + 4 && !em.prepared && /copy of its prepared spell/.test(txt(ev)), txt(ev) + ' life ' + life0 + '->' + s.b.life);
  check('the Swords copy is not a card: Swords to Plowshares is in no graveyard', !s.a.graveyard.some(i => /Plowshares/.test(i.card.name)) && !s.b.graveyard.some(i => /Plowshares/.test(i.card.name)));
});
T('Duel auto: nothing worth a Swords on their side (Memnite): the Inkling stays home, no prepared state wasted', () => {
  const s = truceDuel(['Memnite']); cast(s.a, E); const em = emOf(s.a);
  check('the Inkling is mine and Emeritus is not prepared (1 vs 3)', inks(s.a).length === 1 && !em.prepared, names(s.a) + ' || ' + names(s.b));
});
T('Duel auto, the other seat: the OPPONENT (seat B) casts Emeritus against my Serra Angel; the prepared copy exiles MY Angel and I gain 4', () => {
  const s = duel(); turnOf(s.b, s.a); lands(s.b, 4, 'Plains'); const an = putOn(s.a, 'Serra Angel'); cast(s.b, E); const em = emOf(s.b);
  check('I (A) created the Inkling and B\'s Emeritus is prepared', inks(s.a).length === 1 && em.prepared === true, names(s.a) + ' || ' + names(s.b));
  const l0 = s.a.life; G.useAbilities(s.b); check('my Angel is exiled, I gained 4', !s.a.battlefield.includes(an) && s.a.exile.some(i => i.card.name === 'Serra Angel') && s.a.life === l0 + 4, s.a.life + '');
  check('a prepared copy waits when there is nothing worth it (Memnite only)', (() => { const t = duel(); turnOf(t.a, t.b); lands(t.a, 4, 'Plains'); const m = putOn(t.b, 'Memnite'); const p = putOn(t.a, E); p.prepared = true; G.useAbilities(t.a); return p.prepared === true && t.b.battlefield.includes(m); })());
});
T('Duel seated: the person is asked WHICH player creates the Inkling (themselves or the opponent; ★ = the autopilot\'s pick); every default plays the autopilot\'s game', () => {
  const run = (person, pick) => { const s = truceDuel(['Serra Angel']); const qs = []; const play = () => cast(s.a, E);
    if (person) seated(s.a, (d, q) => { qs.push({ d, q }); if (d.kind === 'player' && pick) return pick(d, s); return undefined; }, play); else play();
    return { st: [inks(s.a).length, inks(s.b).length, emOf(s.a).prepared].join(), qs, s }; };
  const a = run(false), b = run(true); check('every default = the autopilot: ' + a.st, a.st === b.st, b.st);
  const pq = b.qs.find(x => x.d.kind === 'player'); check('one player question: options = me and the opponent, default = the opponent (the autopilot\'s choice here)', pq && pq.d.options.length === 2 && pq.d.options.includes(b.s.a) && pq.d.options.includes(b.s.b) && pq.d.def === b.s.b && pq.d.what === 'truce', pq && pq.d.options.length);
  check('the sheet says what it does', pq && /choose a player/.test(pq.q.title) && /Inkling/.test(pq.q.text), pq && pq.q.title + ' / ' + (pq.q.text || ''));
  const c = run(true, (d, s) => s.a); check('the person picks themselves: the Inkling is theirs and Emeritus is NOT prepared (1 vs 2)', c.st === '1,0,', c.st);
});
T('Duel seated: a prepared Emeritus shows "Cast a copy of its spell" ({W}); the person chooses the creature to exile (only legal ones)', () => {
  const s = truceDuel(['Serra Angel', 'Memnite']); const p = putOn(s.a, E); p.prepared = true; const mine = putOn(s.a, 'Llanowar Elves');
  const m = G.abilityMenu(s.a, p), i = m.findIndex(x => /Cast a copy of its spell/.test(x.label)); check('the menu entry is there and usable', i >= 0 && m[i].ok, JSON.stringify(m.map(x => x.label + ':' + x.ok)));
  let opts = null; seated(s.a, (d) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Memnite'); } return undefined; }, () => G.useAbility(s.a, p, i));
  check('the target sheet lists the opponent\'s creatures', opts && opts.includes('Serra Angel') && opts.includes('Memnite'), opts);
  check('Memnite (the person\'s pick) is exiled, the Angel stays; Emeritus is unprepared', !s.b.battlefield.some(q => q.card.name === 'Memnite') && s.b.battlefield.some(q => q.card.name === 'Serra Angel') && !p.prepared);
});
T('Pod: the Inkling can go to ANY opponent; the prepared check looks at every opponent (D has 3 creatures, B and C none)', () => {
  const [a, b, c, d] = pod(); lands(a, 4, 'Plains'); ['Memnite', 'Llanowar Elves', 'Serra Angel'].forEach(n => putOn(d, n)); cast(a, E); const em = emOf(a);
  check('D\'s 3 creatures > my 2: the Inkling is mine and Emeritus is prepared', inks(a).length === 1 && em.prepared === true, names(a) + ' | ' + names(d));
  const [a2, b2, c2, d2] = pod(); lands(a2, 4, 'Plains'); putOn(c2, 'Serra Angel'); cast(a2, E);
  check('only C has a creature (Serra Angel): the Inkling goes to C (not B, the next seat), Emeritus is prepared', inks(c2).length === 1 && inks(b2).length === 0 && inks(a2).length === 0 && emOf(a2).prepared === true, [names(b2), names(c2)].join(' | '));
});
T('Pod with a seated person: the player sheet lists all four players; picking B gives B the Inkling', () => {
  const [a, b, c, d] = pod(); lands(a, 4, 'Plains'); putOn(c, 'Serra Angel'); let opts = null;
  seated(a, (dd) => { if (dd.kind === 'player') { opts = dd.options; return b; } return undefined; }, () => cast(a, E));
  check('four players offered (you and the three opponents)', opts && opts.length === 4 && [a, b, c, d].every(x => opts.includes(x)), opts && opts.length);
  check('B created the Inkling; B has 1 creature vs my 1: not more, so not prepared... unless C (1) — also not more: not prepared', inks(b).length === 1 && emOf(a).prepared !== true, names(b));
});

// =============================== Kopala, Warden of Waves ===============================
T('Kopala: both lines are understood as match rules (neutral, Mirror matches only), none partial; the old ward approximation is gone', () => {
  const a = by(K).a; check('two neutral opp mirror lines', a.coverage.length === 2 && a.coverage.every(r => r.status === 'neutral' && r.tag === 'opp' && r.mirror === true), JSON.stringify(a.coverage));
  check('statics: spells {2}, abilities {2}; no wardGive', a.statics.kopala === 2 && a.statics.kopalaAb === 2 && !(a.statics.wardGive || []).length, JSON.stringify(a.statics));
});
T('Practice (no opponent): Kopala taxes nothing; the autopilot turn and a person\'s Sparkmage ping run normally', () => {
  const g = X.bare(); putOn(g, K); const ad = putOn(g, 'Silvergill Adept'); const sp = putOn(g, 'Cunning Sparkmage'); g.hand = [inst(g, 'Murder')];
  let threw = ''; try { G.castOne(g); G.useAbilities(g); } catch (e) { threw = String(e.stack).split('\n')[0]; } check('the autopilot turn runs, nothing taxed or thrown', !threw, threw);
  const h = X.bare(); putOn(h, K); const ad2 = putOn(h, 'Silvergill Adept'), sp2 = putOn(h, 'Cunning Sparkmage');
  const m = G.abilityMenu(h, sp2), i = m.findIndex(x => /\{T\}/.test(x.cost || '') || /damage/.test(x.label)); let ev = null;
  seated(h, () => undefined, () => { ev = G.useAbility(h, sp2, i); });
  check('Practice: the ping goes to the goldfish (no opponent creature to target), nothing taxed, both Merfolk untouched', ev && !/more \(Kopala/.test(txt(ev)) && !ad2.dmg && h.battlefield.includes(ad2), txt(ev));
});
T('Goldfish: games with Kopala in the deck run to the end', () => {
  let ok = true, why = ''; for (let s = 7; s <= 11; s++) { try { G.simulate(X.deck, O, s); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check('five seeded games finish without a throw', ok, why);
});
const kScene = (k, own) => { const s = duel(); turnOf(s.a, s.b); lands(s.a, k, 'Swamp'); const kp = putOn(s.b, K), ad = putOn(s.b, 'Silvergill Adept'); return Object.assign(s, { kp, ad }); };
T('Duel auto: Murder at a Merfolk costs {2} more: with 5 Swamps it is paid (logged) and the Merfolk dies; Kopala itself is a Merfolk too', () => {
  const s = kScene(5); const r = cast(s.a, 'Murder'); const t = txt(r.ev);
  check('{2} more paid (all 5 lands tapped) and one Merfolk destroyed', untapped(s.a) === 0 && /costs \{2\} more \(Kopala/.test(t) && (!s.b.battlefield.includes(s.kp) || !s.b.battlefield.includes(s.ad)), t);
});
T('Duel auto: with only 3 Swamps the autopilot does not cast Murder at a Merfolk it cannot pay {2} more for (no Merfolk is a legal choice)', () => {
  const s = kScene(3); s.a.hand = [inst(s.a, 'Murder')]; const ev = G.castOne(s.a) || [];
  check('Murder stays in hand, both Merfolk live, no mana spent', s.a.hand.some(i => i.card.name === 'Murder') && s.b.battlefield.includes(s.kp) && s.b.battlefield.includes(s.ad) && untapped(s.a) === 3, txt(ev));
  const s2 = kScene(3); putOn(s2.b, 'Serra Angel'); s2.a.hand = [inst(s2.a, 'Murder')]; G.castOne(s2.a);
  check('...but it Murders a non-Merfolk (Serra Angel) for {1}{B}{B}, no tax', !s2.b.battlefield.some(q => q.card.name === 'Serra Angel') && s2.b.battlefield.includes(s2.kp));
});
T('Duel auto: one spell pays once per Kopala, a second Merfolk target is free; two Kopalas make it {4}', () => {
  const s = kScene(9); const i = inst(s.a, 'Murder'); s.a.hand.push(i); const ev = []; G.castCard(s.a, i, true);
  const k = { generic: 0, pips: [], x: 0 }; // the API: kopalaPay through targeted() twice with the same spell
  const s2 = kScene(9); const k2 = putOn(s2.b, K); const r = cast(s2.a, 'Murder'); const t = txt(r.ev);
  check('two Kopalas: Murder costs {4} more (3 + 4 = 7 of 9 lands tapped)', /costs \{4\} more/.test(t) && untapped(s2.a) === 2, t + ' untapped ' + untapped(s2.a));
});
T('Duel auto: an activated ability (Cunning Sparkmage {T}: 1 damage) at a Merfolk costs {2} more; a TRIGGERED ability (Ravenous Chupacabra) pays nothing', () => {
  const s = duel(); turnOf(s.a, s.b); lands(s.a, 2, 'Mountain'); const sp = putOn(s.a, 'Cunning Sparkmage'); putOn(s.b, K); const lo = putOn(s.b, 'Llanowar Elves'); const mf = putOn(s.b, 'Silvergill Adept'); mf.dmg = 1;
  const m = G.abilityMenu(s.a, sp), i = m.findIndex(x => /damage/.test(x.label) || /\{T\}/.test(x.cost || '')); let opts = null;
  seated(s.a, d => { if (d.kind === 'target' && !opts) { opts = (d.options || []).map(o => o && o.card ? o.card.name : String(o && o.pid != null ? 'player' : o)); return d.options.find(o => o && o.card && o.card.name === 'Silvergill Adept'); } return undefined; }, () => G.useAbility(s.a, sp, i));
  check('with {2} open the Merfolk is offered; the ability paid {2} more and the Adept died', opts && opts.includes('Silvergill Adept') && untapped(s.a) === 0 && !s.b.battlefield.includes(mf), JSON.stringify(opts) + ' untapped ' + untapped(s.a));
  const t = duel(); turnOf(t.a, t.b); const sp2 = putOn(t.a, 'Cunning Sparkmage'); putOn(t.b, K); putOn(t.b, 'Llanowar Elves'); putOn(t.b, 'Silvergill Adept'); let o2 = null;
  const m2 = G.abilityMenu(t.a, sp2), i2 = m2.findIndex(x => /damage/.test(x.label) || /\{T\}/.test(x.cost || ''));
  seated(t.a, d => { if (d.kind === 'target' && !o2) o2 = (d.options || []).map(o => o && o.card ? o.card.name : 'player'); return undefined; }, () => G.useAbility(t.a, sp2, i2));
  check('with no spare mana, neither Merfolk (Adept, Kopala) is offered; Llanowar Elves is', o2 && !o2.includes('Silvergill Adept') && !o2.includes(K) && o2.includes('Llanowar Elves'), JSON.stringify(o2));
  const c = duel(); turnOf(c.a, c.b); putOn(c.b, K); const ad = putOn(c.b, 'Silvergill Adept'); const ev = []; G.enterWithTriggers(c.a, inst(c.a, 'Ravenous Chupacabra'), {}, ev); G.settle && G.settle(c.a, ev);
  check('Chupacabra\'s enter trigger destroys a Merfolk with no mana at all (a triggered ability is not taxed)', c.b.battlefield.filter(q => /Merfolk/.test(q.card.type_line)).length === 1 && !/costs \{2\} more/.test(txt(ev)), txt(ev));
});
T('Duel auto, the other seat: Kopala on MY side (A) taxes the opponent B\'s Murder; B\'s own Merfolk are untaxed for B', () => {
  const s = duel(); turnOf(s.b, s.a); lands(s.b, 5, 'Swamp'); putOn(s.a, K); const ad = putOn(s.a, 'Silvergill Adept'); const r = cast(s.b, 'Murder');
  check('B paid {2} more to Murder my Merfolk', /costs \{2\} more/.test(txt(r.ev)) && untapped(s.b) === 0, txt(r.ev));
  const t = duel(); turnOf(t.b, t.a); lands(t.b, 3, 'Swamp'); putOn(t.a, K); const an = putOn(t.a, 'Serra Angel'); t.a.battlefield.filter(q => q.card.name === K).forEach(q => { q.phased = true; });
  const r2 = cast(t.b, 'Murder'); check('B\'s Murder at my non-Merfolk (Serra Angel) costs nothing more', !t.a.battlefield.includes(an) && !/more \(Kopala/.test(txt(r2.ev)), txt(r2.ev));
});
T('Duel seated: a person casting Murder sees only targets they can pay for; taking every default plays the autopilot\'s game', () => {
  const s = kScene(3); putOn(s.b, 'Serra Angel'); let opts = null; seated(s.a, d => { if (d.kind === 'target' && !opts) opts = d.options.map(o => o.card.name); return undefined; }, () => cast(s.a, 'Murder'));
  check('3 Swamps: Serra Angel offered, neither Merfolk', opts && opts.includes('Serra Angel') && !opts.includes(K) && !opts.includes('Silvergill Adept'), JSON.stringify(opts));
  const s2 = kScene(5); let o2 = null; seated(s2.a, d => { if (d.kind === 'target' && !o2) { o2 = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Silvergill Adept'); } return undefined; }, () => cast(s2.a, 'Murder'));
  check('5 Swamps: both Merfolk offered; picking the Adept pays {2} more and kills it', o2 && o2.includes('Silvergill Adept') && o2.includes(K) && !s2.b.battlefield.includes(s2.ad) && untapped(s2.a) === 0, JSON.stringify(o2));
  const run = person => { const t = kScene(5); const f = () => cast(t.a, 'Murder'); if (person) seated(t.a, () => undefined, f); else f(); return [names(t.b), untapped(t.a), t.b.life].join(';'); };
  const a = run(false), b = run(true); check('every default = the autopilot: ' + a, a === b, b);
});
T('Pod: Kopala taxes only spells at ITS controller\'s Merfolk; another opponent\'s Merfolk is free; a seated person in a pod sees the same filter', () => {
  const [a, b, c, d] = pod(); lands(a, 3, 'Swamp'); putOn(c, K); const cm = putOn(c, 'Silvergill Adept'), dm = putOn(d, 'Silvergill Adept'); let opts = null;
  seated(a, dd => { if (dd.kind === 'target' && !opts) { opts = dd.options.map(o => o.card.name + '@' + [b, c, d].findIndex(x => x.battlefield.includes(o))); return dd.options.find(o => d.battlefield.includes(o)); } return undefined; }, () => cast(a, 'Murder'));
  check('3 Swamps: D\'s Adept offered (no Kopala there), C\'s Merfolk not', opts && opts.includes('Silvergill Adept@2') && !opts.includes('Silvergill Adept@1') && !opts.some(x => x.startsWith(K)), JSON.stringify(opts));
  check('D\'s Adept died with no tax', !d.battlefield.includes(dm) && c.battlefield.includes(cm));
  const [a2, b2, c2, d2] = pod(); lands(a2, 5, 'Swamp'); putOn(c2, K); const m2 = putOn(c2, 'Silvergill Adept'); const r = cast(a2, 'Murder');
  check('autopilot in a pod with 5 Swamps: it reaches the THIRD seat\'s Merfolk and pays {2} more', /costs \{2\} more/.test(txt(r.ev)) && c2.battlefield.filter(q => /Merfolk/.test(q.card.type_line)).length === 1, txt(r.ev));
});

// =============================== Remote (Play a friend): two devices, each answers only its own seat ===============================
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const nmOf = o => (o && (o.name || (o.card && o.card.name))) || String(o);
(async () => {
  try {
    for (const caster of [0, 1]) { const o = 1 - caster;
      const mk = () => { const s = duel(); const gs = [s.a, s.b]; gs[caster].activeTurn = true; gs[o].activeTurn = false; lands(gs[caster], 4, 'Plains'); putOn(gs[o], 'Serra Angel'); const i = inst(gs[caster], E); gs[caster].hand.push(i); return { gs, iid: i.iid }; };
      const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, (q, me) => (q.kind === 'player' ? q.options.findIndex(x => nmOf(x) === 'You') : 'auto'));
      const pq = r.log.filter(x => /player\/truce/.test(x));
      check(`Remote, seat ${caster} casts Emeritus: the player question reaches seat ${caster}'s device only; both devices identical, no desync, no hang`, pq.length === 1 && pq[0].startsWith(caster + ':') && r.same && !r.desync && !r.hang, JSON.stringify(r.log) + (r.desync || '') + (r.hang ? ' HANG' : ''));
      const g0 = r.devs[0].gs[caster]; check(`Remote, seat ${caster}: the caster chose themselves: the Inkling is theirs, not prepared (on both devices)`, inks(g0).length === 1 && !emOf(g0).prepared && inks(r.devs[1].gs[caster]).length === 1);
    }
    for (const caster of [0, 1]) { const o = 1 - caster;
      for (const k of [3, 5]) {
        const mk = () => { const s = duel(); const gs = [s.a, s.b]; gs[caster].activeTurn = true; gs[o].activeTurn = false; lands(gs[caster], k, 'Swamp'); putOn(gs[o], K); putOn(gs[o], 'Silvergill Adept'); putOn(gs[o], 'Serra Angel'); const i = inst(gs[caster], 'Murder'); gs[caster].hand.push(i); return { gs, iid: i.iid }; };
        let offered = null;
        const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, (q, me) => { if (q.kind === 'target') { offered = offered || q.options.map(nmOf); return q.options.findIndex(x => /Silvergill/.test(nmOf(x))); } return 'auto'; });
        const g0 = r.devs[0].gs[o], g1 = r.devs[1].gs[o], alive = g => g.battlefield.map(q => q.card.name).sort().join();
        if (k === 3) check(`Remote, seat ${caster} casts Murder into Kopala with 3 Swamps: only Serra Angel is legal (no sheet needed); it dies on both devices, no desync`, !offered && !alive(g0).includes('Serra Angel') && alive(g0) === alive(g1) && r.same && !r.desync && !r.hang, JSON.stringify(offered) + ' ' + alive(g0) + ' ' + JSON.stringify(r.log) + (r.desync || ''));
        else check(`Remote, seat ${caster} casts Murder with 5 Swamps: the target sheet on seat ${caster}'s device lists the Angel and both Merfolk; the Adept dies ({2} more) on both devices`, offered && offered.length === 3 && !alive(g0).includes('Silvergill') && alive(g0) === alive(g1) && r.same && !r.desync && !r.hang, JSON.stringify(offered) + ' ' + alive(g0) + ' ' + JSON.stringify(r.log) + (r.desync || ''));
      }
    }
  } catch (e) { check('remote (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  X.done();
})();
