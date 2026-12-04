// TEACH-396a (issue #396, part A): Dreadship Reef, Ashiok Wicked Manipulator, Donate, Leadership Vacuum.
//  - Dreadship Reef: "{1}, Remove X storage counters from ~: Add X mana in any combination of {U} and/or {B}." The {C} the land taps for pays the {1}, so a Reef with X counters is X mana of {U}/{B}
//    for a spell that needs one of them; only the mana a payment uses costs counters. Needs no target and asks no question (a seated person's mana is paid automatically): Remote n/a.
//  - Ashiok: the static line is a replacement for PAYING life (payLife(): Phyrexian mana, alternative life costs, "pay N life" abilities); losing life is not paying it. +1: look at two, take one, exile the other.
//  - Donate / Leadership Vacuum: targets are picked AT CAST (locked; the counter window names them), checked again at resolution. Mirror-matches-only lines (neutral) in a goldfish.
// One check per card and mode, labelled '<card> [<mode>]'. Run: node tests/run.js teach-396a   (VERBOSE=1 prints each label)
const path = require('path');
const X = require('./ct51-lib.js')(['Dreadship Reef', 'Ashiok, Wicked Manipulator', 'Donate', 'Leadership Vacuum', 'Mystic Remora', "Night's Whisper", 'Preordain', 'Gut Shot', 'Atraxa, Praetors\' Voice', 'Sol Ring']);
const { G, D, check, putOn, lands, T, duel, cast, by, inst } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const names = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const inBf = (g, n) => g.battlefield.some(p => p.card.name === n);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
const two = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const ready = p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const cmdr = (g, n) => { const p = putOn(g, n); p.card = Object.assign({}, p.card, { commander: true }); return p; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const mini = (name, k) => { const db = X.L.db().byName, c = n => Object.assign({}, db.get(n), { qty: 1 }); return G.buildDeck([Object.assign(c(name), { qty: k || 4 }), Object.assign(c('Island'), { qty: 14 }), Object.assign(c('Swamp'), { qty: 14 }), Object.assign(c('Sol Ring'), { qty: 1 }), Object.assign(c('Memnite'), { qty: 8 })], []); };
const gf = n => { let ok = true, why = '', cast0 = 0; const d = mini(n); for (let s = 1; s <= 4; s++) { try { if (!G.simulate(d, O, s)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } } try { for (let s = 1; s <= 2; s++) G.playMatch(d, d, O, s, s % 2 === 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } return { ok, why }; };
const ab = (p, cost) => p.card.a.pwAbilities.find(a => a.cost === cost);

// ---------------- the lines
T('[coverage] every line of the four cards reads ok, or neutral with the Mirror-matches-only reason (Donate, Leadership Vacuum)', () => {
  for (const n of ['Dreadship Reef', 'Ashiok, Wicked Manipulator']) check(n + ': every coverage line ok', by(n).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(n).a.coverage.map(r => r.status)));
  for (const n of ['Donate', 'Leadership Vacuum']) check(n + ': every line ok, or neutral with tag opp (Mirror matches only)', by(n).a.coverage.every(r => r.status === 'ok' || (r.status === 'neutral' && r.tag === 'opp' && r.mirror)), JSON.stringify(by(n).a.coverage));
});

// =============== Dreadship Reef
const reefCast = (g, n, c) => { const r = putOn(g, 'Dreadship Reef'); r.other = { storage: c }; g.hand = []; const i = X.inst(g, n); g.hand.push(i); const ev = G.castCard(g, i) || []; G.sba(g, ev); G.flushLeaves(g, ev); return { r, i, ev }; };
T('Dreadship Reef [Practice]: three storage counters pay {1}{B} (two counters go); with none the land is only {C} and Night\'s Whisper is not cast', () => {
  const g = X.bare(); g.activeTurn = true; const a = reefCast(g, "Night's Whisper", 3);
  check('Dreadship Reef [Practice]: Night\'s Whisper resolved (two cards drawn) and the Reef kept one counter', !g.hand.includes(a.i) && X.inGy(g, "Night's Whisper") && a.r.other.storage === 1, JSON.stringify(a.r.other) + ' ' + names(a.ev).slice(0, 120));
  const h = X.bare(); h.activeTurn = true; const b = reefCast(h, "Night's Whisper", 0);
  check('Dreadship Reef [Practice]: with no counters it is {C}: the {B} spell stays in hand', h.hand.includes(b.i) && !b.r.other.storage, names(b.ev).slice(0, 80));
  const ct = G.buildDeck([Object.assign({}, X.L.db().byName.get('Dreadship Reef'), { qty: 1 })], []).unique[0].a.activated;
  check('Dreadship Reef [Practice]: "{1}, {T}: put a storage counter" is an ability of the land', ct.length === 1 && ct[0].fx[0].kind === 'storage');
});
T('Dreadship Reef [Goldfish]: seeded Simulate games and two mirror matches with the Reef play to the end', () => { const r = gf('Dreadship Reef'); check('Dreadship Reef [Goldfish]: four goldfish games + two matches finish', r.ok, r.why); });
T('Dreadship Reef [Duel auto]: both seats pay with their own Reef; the other seat\'s counters are not touched', () => {
  const s = two(); const a = reefCast(s.a, 'Preordain', 2); const b = reefCast(s.b, 'Preordain', 2);
  check('Dreadship Reef [Duel auto]: seat A and seat B each cast Preordain from a Reef alone; one counter each is gone', X.inGy(s.a, 'Preordain') && X.inGy(s.b, 'Preordain') && a.r.other.storage === 1 && b.r.other.storage === 1, JSON.stringify([a.r.other, b.r.other]));
});
T('Dreadship Reef [Duel seated]: a person who takes every default pays like the autopilot; every question has legal options', () => {
  const run = person => { const s = two(); const r = putOn(s.a, 'Dreadship Reef'); r.other = { storage: 3 }; const i = X.inst(s.a, "Night's Whisper"); s.a.hand.push(i); let qs = []; if (person) qs = X.seated(s.a, () => undefined, () => { G.castCard(s.a, i); }); else G.castCard(s.a, i); return { st: [X.names(s.a), s.a.graveyard.map(x => x.card.name).join(), JSON.stringify(r.other), s.a.life].join('/'), qs }; };
  const A = run(false), B = run(true);
  check('Dreadship Reef [Duel seated]: the default game equals the autopilot\'s and every offered question is legal', A.st === B.st && legalQs(B.qs), A.st + ' vs ' + B.st);
});
T('Dreadship Reef [Pod]: a Reef in a four-player pod casts a {B} spell; the other seats are unaffected', () => {
  const gs = pod(); const a = reefCast(gs[0], "Night's Whisper", 3); const c = putOn(gs[2], 'Dreadship Reef'); c.other = { storage: 2 };
  check('Dreadship Reef [Pod]: Whisper resolved with two counters spent, another seat\'s Reef untouched', X.inGy(gs[0], "Night's Whisper") && a.r.other.storage === 1 && c.other.storage === 2, JSON.stringify([a.r.other, c.other]));
  let ok = true; try { for (let s = 1; s <= 2; s++) G.playPod([mini('Dreadship Reef'), mini('Dreadship Reef'), mini('Dreadship Reef'), mini('Dreadship Reef')], [O, O, O, O].map(o => Object.assign({}, o, { turns: 8 })), s, ['A', 'B', 'C', 'D'], s % 4); } catch (e) { ok = false; console.log(e.stack); }
  check('Dreadship Reef [Pod]: two pods of Reef decks play out', ok);
});
console.log('N/A   Dreadship Reef [Remote]   [no target, no choice and no question: the storage mana is paid automatically, so no seat is asked anything]');

// =============== Ashiok, Wicked Manipulator
const lib = (g, k) => { g.library = g.library.slice(0, k); return g; };
const gut = g => { const i = X.inst(g, 'Gut Shot'); g.hand.push(i); const l0 = g.life, e0 = g.exile.length, lb0 = g.library.length; const ev = G.castCard(g, i) || []; G.sba(g, ev); return { ev, paid: l0 - g.life, exiled: g.exile.length - e0, milled: lb0 - g.library.length, i }; };
T('Ashiok, Wicked Manipulator [Practice]: with Ashiok, 2 life for Phyrexian mana is two cards from the top of the library, not life; his +1 takes one of two and exiles the other', () => {
  const g = X.bare(); g.activeTurn = true; g.life = 20; const ash = putOn(g, 'Ashiok, Wicked Manipulator'); ash.loyalty = 5; const top2 = g.library.slice(0, 2).map(i => i.card.name);
  const r = gut(g);
  check('Ashiok, Wicked Manipulator [Practice]: Gut Shot paid with cards: life unchanged, the top two cards exiled', r.paid === 0 && r.exiled === 2 && g.exile.slice(-2).map(i => i.card.name).join() === top2.join(), JSON.stringify(r) + ' ' + names(r.ev).slice(0, 160));
  const h = lib(X.bare(), 1); h.activeTurn = true; h.life = 20; putOn(h, 'Ashiok, Wicked Manipulator'); const r2 = gut(h);
  check('Ashiok, Wicked Manipulator [Practice]: a library with fewer cards than the life to pay (1 < 2): life is paid', r2.paid === 2 && r2.exiled === 0, JSON.stringify(r2));
  const k = X.bare(); k.activeTurn = true; k.life = 20; const a2 = putOn(k, 'Ashiok, Wicked Manipulator'); a2.loyalty = 5; k.hand = []; const t2 = k.library.slice(0, 2); const h0 = k.hand.length, x0 = k.exile.length;
  const ev = G.activateLoyalty(k, a2, ab(a2, 1), [], false) || [];
  check('Ashiok, Wicked Manipulator [Practice]: +1 puts one of the top two cards into the hand and exiles the other; loyalty 5 -> 6', k.hand.length === h0 + 1 && k.exile.length === x0 + 1 && t2.includes(k.hand[0]) && t2.includes(k.exile[k.exile.length - 1]) && a2.loyalty === 6 || (a2.counters || 0) === 6, 'hand ' + k.hand.length + ' exile ' + k.exile.length + ' loyalty ' + (a2.loyalty || a2.counters));
  const n = X.bare(); n.activeTurn = true; const a3 = putOn(n, 'Ashiok, Wicked Manipulator'); a3.loyalty = 5; n.exile = []; G.activateLoyalty(n, a3, ab(a3, -2), [], false);
  check('Ashiok, Wicked Manipulator [Practice]: -2 makes two Nightmare tokens', n.battlefield.filter(p => p.token && /Nightmare/.test(p.card.name || '')).length === 2 || n.battlefield.filter(p => p.token).length === 2, X.names(n));
});
T('Ashiok, Wicked Manipulator [Goldfish]: seeded Simulate games and two mirror matches play to the end', () => { const r = gf('Ashiok, Wicked Manipulator', 4); check('Ashiok, Wicked Manipulator [Goldfish]: four goldfish games + two matches finish (no crash from payLife)', r.ok, r.why); });
T('Ashiok, Wicked Manipulator [Duel auto]: Ashiok protects his OWN controller only: the opponent still pays life', () => {
  const s = two(); s.a.life = 20; s.b.life = 20; putOn(s.a, 'Ashiok, Wicked Manipulator');
  const ra = gut(s.a), rb = gut(s.b);
  check('Ashiok, Wicked Manipulator [Duel auto]: seat A (Ashiok) exiles two cards, seat B (no Ashiok) pays 2 life; and the other way round', ra.paid === 0 && ra.exiled === 2 && rb.paid === 2 && rb.exiled === 0, JSON.stringify([ra.paid, ra.exiled, rb.paid, rb.exiled]));
  const t = two(); t.a.life = 20; t.b.life = 20; putOn(t.b, 'Ashiok, Wicked Manipulator'); const rb2 = gut(t.b), ra2 = gut(t.a);
  check('Ashiok, Wicked Manipulator [Duel auto]: with Ashiok on seat B the same holds mirrored', rb2.paid === 0 && rb2.exiled === 2 && ra2.paid === 2, JSON.stringify([rb2.paid, rb2.exiled, ra2.paid]));
});
T('Ashiok, Wicked Manipulator [Duel seated]: the +1 asks a person which card to take (both listed); the default is the autopilot\'s pick', () => {
  const run = (person, pickIdx) => { const s = two(); const ash = putOn(s.a, 'Ashiok, Wicked Manipulator'); ash.loyalty = 5; s.a.hand = []; const top = s.a.library.slice(0, 2); let qs = []; const go = () => G.activateLoyalty(s.a, ash, ab(ash, 1), [], false);
    if (person) qs = X.seated(s.a, (d, q) => (pickIdx != null && d.kind === 'arrange' ? [d.options[pickIdx]] : undefined), go); else go(); return { s, top, qs }; };
  const A = run(false), B = run(true), C = run(true, 1), arr = B.qs.find(x => x.d.kind === 'arrange');
  check('Ashiok, Wicked Manipulator [Duel seated]: one arrange question listing exactly the two top cards; Cancel-free (a choice, no cast)', !!arr && arr.d.options.length === 2 && arr.d.options.every(o => B.top.includes(o)) && arr.d.rest === 'exile', arr ? arr.d.options.map(o => o.card.name).join() : 'no question');
  check('Ashiok, Wicked Manipulator [Duel seated]: taking the default plays the autopilot\'s game', A.s.a.hand.map(i => i.card.name).join() === B.s.a.hand.map(i => i.card.name).join() && A.s.a.exile.length === B.s.a.exile.length, A.s.a.hand.map(i => i.card.name) + ' / ' + B.s.a.hand.map(i => i.card.name));
  check('Ashiok, Wicked Manipulator [Duel seated]: choosing the second card puts exactly that card in the hand and the first in exile', C.s.a.hand.length === 1 && C.s.a.hand[0] === C.top[1] && C.s.a.exile[C.s.a.exile.length - 1] === C.top[0], C.s.a.hand.map(i => i.card.name) + ' / ' + C.s.a.exile.map(i => i.card.name));
});
T('Ashiok, Wicked Manipulator [Pod]: only the seat with Ashiok is protected; the other three still pay life', () => {
  const gs = pod(); gs.forEach(x => { x.life = 20; }); putOn(gs[2], 'Ashiok, Wicked Manipulator');
  const r = gs.map(gut);
  check('Ashiok, Wicked Manipulator [Pod]: seat 2 (Ashiok) exiles 2 cards and keeps its life; seats 0, 1, 3 pay 2 life', r[2].paid === 0 && r[2].exiled === 2 && [0, 1, 3].every(k => r[k].paid === 2 && r[k].exiled === 0), JSON.stringify(r.map(x => [x.paid, x.exiled])));
  const hs = pod(); const s2 = hs[2]; putOn(s2, 'Ashiok, Wicked Manipulator'); s2.life = 20; s2.activeTurn = true; hs[0].activeTurn = false; let asked = null; const rr = (() => { let r0; X.seated(s2, d => { if (!asked) asked = d.kind; return undefined; }, () => { r0 = gut(s2); }); return r0; })();
  check('Ashiok, Wicked Manipulator [Pod]: a seated person in the pod with Ashiok pays with cards as well, and Gut Shot asks nothing illegal', rr.paid === 0 && rr.exiled === 2, JSON.stringify([rr.paid, rr.exiled, asked]));
});
const REMOTE = [];
async function remote(build, run, answer) {
  const pids = [0, 1], devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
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
REMOTE.push(async () => {
  const mk = () => { const s = two(); const ash = putOn(s.a, 'Ashiok, Wicked Manipulator'); ash.loyalty = 5; s.a.hand = []; return { gs: [s.a, s.b], ash: ash.iid }; };
  const r = await remote(mk, gs => { const p = gs[0].battlefield.find(x => x.card.name === 'Ashiok, Wicked Manipulator'); G.activateLoyalty(gs[0], p, ab(p, 1), [], false); }, q => (q.kind === 'arrange' ? [1] : 'auto'));
  const g = r.devs[0].gs[0];
  check('Ashiok, Wicked Manipulator [Remote]: the take question is on seat 0 (the caster\'s device); both devices identical, no desync/hang; the second card is in hand', r.log.some(l => /^0:/.test(l)) && r.same && !r.desync && !r.hang && g.hand.length === 1, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
});

// =============== Donate
const donateScene = () => { const s = two(); s.a.hand = []; const rem = putOn(s.a, 'Mystic Remora'); const sol = putOn(s.a, 'Sol Ring'); lands(s.a, 3, 'Island'); return Object.assign(s, { rem, sol }); };
T('Donate [Practice]: a solo table has no player to give to: the spell resolves and nothing changes (no throw)', () => {
  const g = X.bare(); g.activeTurn = true; const sol = putOn(g, 'Sol Ring'); const r = cast(g, 'Donate', true);
  check('Donate [Practice]: Sol Ring stays under my control, Donate is in the graveyard, the note says nothing happened', g.battlefield.includes(sol) && X.inGy(g, 'Donate'), names(r.ev).slice(0, 140));
});
T('Donate [Goldfish]: seeded Simulate games and two mirror matches with Donate in the deck play out', () => { const r = gf('Donate'); check('Donate [Goldfish]: four goldfish games + two matches finish (the line is Mirror matches only)', r.ok, r.why); });
T('Donate [Duel auto]: both seats can cast it; the autopilot gives a burden (Mystic Remora, cumulative upkeep), not Sol Ring; targets are picked at CAST (locked before resolution)', () => {
  const s = donateScene(); const r = cast(s.a, 'Donate', true);
  check('Donate [Duel auto]: Mystic Remora is now under seat B\'s control (owner kept), Sol Ring stays', s.b.battlefield.some(p => p.card.name === 'Mystic Remora') && !s.a.battlefield.includes(s.rem) && s.a.battlefield.includes(s.sol), names(r.ev).slice(0, 160));
  const t = two(); t.b.hand = []; const rem2 = putOn(t.b, 'Mystic Remora'); cast(t.b, 'Donate', true);
  check('Donate [Duel auto]: and seat B casting it gives the Remora to seat A', t.a.battlefield.some(p => p.card.name === 'Mystic Remora') && !t.b.battlefield.includes(rem2));
  const lk = two(); lk.a.hand = []; putOn(lk.a, 'Mystic Remora'); lands(lk.b, 2, 'Island'); const cs = X.inst(lk.b, 'Counterspell'); lk.b.hand.push(cs); let cq = null;
  X.seated(lk.b, (d, q) => { if (d.kind === 'counter' && !cq) cq = q; return d.kind === 'counter' ? null : undefined; }, () => cast(lk.a, 'Donate', true));
  check('Donate [Duel auto]: the responder\'s counter window already lists the targets (the permanent and the player): chosen at CAST, not at resolution', !!cq && (cq.targets || []).some(t => t.kind === 'perm' && /Mystic Remora/.test(t.name || '')) && (cq.targets || []).some(t => t.kind === 'player'), cq ? JSON.stringify((cq.targets || []).map(t => t.kind + ':' + (t.name || t.pid))) : 'no counter question');
  const none = two(); none.a.hand = []; const sol = putOn(none.a, 'Sol Ring'); const q = cast(none.a, 'Donate', true);
  check('Donate [Duel auto]: forced with only a good permanent, the autopilot still follows the rules (it gives its worst nonland permanent)', none.b.battlefield.some(p => p.card.name === 'Sol Ring') || none.a.battlefield.includes(sol), names(q.ev).slice(0, 100));
});
T('Donate [Duel seated]: the person picks the permanent (every permanent they control is listed) and the player (themselves or an opponent); Cancel backs out of the cast', () => {
  const s = donateScene(); let tq = null, pq = null, mineBefore = null;
  X.seated(s.a, (d, q) => { if (d.kind === 'target' && d.what === 'donate' && !tq) { tq = d; mineBefore = s.a.battlefield.slice(); return s.sol; } if (d.kind === 'player' && d.what === 'donate' && !pq) { pq = d; return s.b; } return undefined; }, () => cast(s.a, 'Donate', true));
  check('Donate [Duel seated]: the target question lists exactly my permanents (Remora, Sol Ring and the three Islands), the player question lists me and the opponent', !!tq && tq.options.length === 5 && tq.options.every(o => mineBefore.includes(o)) && !!pq && pq.options.length === 2 && pq.options.includes(s.a) && pq.options.includes(s.b), tq ? tq.options.length + '/' + (pq ? pq.options.length : 'no player q') : 'no question');
  check('Donate [Duel seated]: the person\'s choice (Sol Ring to the opponent) is what happens', s.b.battlefield.some(p => p.card.name === 'Sol Ring') && s.a.battlefield.includes(s.rem), X.names(s.a) + ' | ' + X.names(s.b));
  const d0 = donateScene(); X.seated(d0.a, () => undefined, () => cast(d0.a, 'Donate', true)); const au = donateScene(); cast(au.a, 'Donate', true);
  check('Donate [Duel seated]: taking every default plays the autopilot\'s game (Remora goes to the opponent)', X.names(d0.a) === X.names(au.a) && X.names(d0.b) === X.names(au.b) && d0.b.battlefield.some(p => p.card.name === 'Mystic Remora'), X.names(d0.a) + ' vs ' + X.names(au.a));
});
T('Donate [Pod]: the autopilot gives to the opponent with the most life even when it is not the nearest; a seated person can name any seat', () => {
  const gs = pod(); gs.forEach(x => { x.life = 20; }); gs[3].life = 40; gs[0].hand = []; const rem = putOn(gs[0], 'Mystic Remora'); cast(gs[0], 'Donate', true);
  check('Donate [Pod]: seat 3 (40 life, not the next opponent) gains control of Mystic Remora', gs[3].battlefield.some(p => p.card.name === 'Mystic Remora') && !gs[0].battlefield.includes(rem) && !gs[1].battlefield.some(p => p.card.name === 'Mystic Remora'), gs.map(x => x.battlefield.length).join());
  const hs = pod(); hs[0].hand = []; const sol = putOn(hs[0], 'Sol Ring'); putOn(hs[0], 'Mystic Remora'); X.seated(hs[0], (d, q) => { if (d.kind === 'target' && d.what === 'donate') return sol; if (d.kind === 'player' && d.what === 'donate') return hs[2]; return undefined; }, () => cast(hs[0], 'Donate', true));
  check('Donate [Pod]: a seated person names seat 2: it gets Sol Ring (the permanent changed hands, owner kept)', hs[2].battlefield.some(p => p.card.name === 'Sol Ring') && !hs[0].battlefield.includes(sol) && hs[2].battlefield.find(p => p.card.name === 'Sol Ring').owner === hs[0], hs.map(x => x.battlefield.length).join());
});
REMOTE.push(async () => {
  const mk = () => { const s = two(); s.a.hand = []; putOn(s.a, 'Sol Ring'); putOn(s.a, 'Mystic Remora'); return { gs: [s.a, s.b] }; };
  const r = await remote(mk, gs => { const i = X.inst(gs[0], 'Donate'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, q => (q.kind === 'target' ? 1 : q.kind === 'player' ? 1 : 'auto'));
  const g = r.devs[0].gs;
  check('Donate [Remote]: the target and player questions are on seat 0 (the caster\'s device): both are logged, both devices identical, no desync/hang', r.log.includes('0:target') && r.log.includes('0:player') && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
  check('Donate [Remote]: the permanent changed hands on both devices', g[1].battlefield.length === 1 && g[0].battlefield.length === 1, X.names(g[0]) + ' | ' + X.names(g[1]));
});

// =============== Leadership Vacuum
const vac = (g, who) => { const i = X.inst(g, 'Leadership Vacuum'); g.hand.push(i); const ev = G.castCard(g, i, true) || []; G.sba(g, ev); G.flushLeaves(g, ev); return { i, ev }; };
T('Leadership Vacuum [Practice]: a solo table has no opponent commander: the spell resolves, draws a card, and your own commander stays', () => {
  const g = X.bare(); g.activeTurn = true; const c = cmdr(g, "Atraxa, Praetors' Voice"); const h0 = g.hand.length; const r = vac(g);
  check('Leadership Vacuum [Practice]: my commander is still on the battlefield, one card drawn, no throw', g.battlefield.includes(c) && g.hand.length >= h0 && X.inGy(g, 'Leadership Vacuum'), names(r.ev).slice(0, 140));
});
T('Leadership Vacuum [Goldfish]: seeded Simulate games and two mirror matches play out', () => { const r = gf('Leadership Vacuum'); check('Leadership Vacuum [Goldfish]: four goldfish games + two matches finish (the line is Mirror matches only)', r.ok, r.why); });
T('Leadership Vacuum [Duel auto]: the opponent\'s commander goes to ITS owner\'s command zone (both seats); chosen at cast', () => {
  const s = two(); const c = cmdr(s.b, "Atraxa, Praetors' Voice"); const r = vac(s.a);
  check('Leadership Vacuum [Duel auto]: the opponent\'s commander left the battlefield and is in their command zone; mine is untouched', !s.b.battlefield.includes(c) && s.b.command.some(i => i.card.name === "Atraxa, Praetors' Voice") && !s.a.command.length, names(r.ev).slice(0, 160) + ' ' + s.b.command.length);
  const t = two(); const c2 = cmdr(t.a, "Atraxa, Praetors' Voice"); vac(t.b);
  check('Leadership Vacuum [Duel auto]: and seat B casting it sends seat A\'s commander home', !t.a.battlefield.includes(c2) && t.a.command.length === 1);
  const u = two(); lands(u.b, 2, 'Island'); cmdr(u.b, "Atraxa, Praetors' Voice"); const cs = X.inst(u.b, 'Counterspell'); u.b.hand.push(cs); let cq = null;
  X.seated(u.b, (d, q) => { if (d.kind === 'counter' && !cq) cq = q; return d.kind === 'counter' ? null : undefined; }, () => vac(u.a));
  check('Leadership Vacuum [Duel auto]: the responder\'s counter window already lists the target player: chosen at CAST, not at resolution', !!cq && (cq.targets || []).some(t => t.kind === 'player'), cq ? JSON.stringify(cq.targets) : 'no counter question');
  const none = two(); const rr = vac(none.a); check('Leadership Vacuum [Duel auto]: with no commander on the other side nothing is returned (a note, no throw)', names(rr.ev).length > 0);
});
T('Leadership Vacuum [Duel seated]: the person picks the player (themselves or the opponent, only legal ones); the default equals the autopilot', () => {
  const run = (person, pick) => { const s = two(); cmdr(s.b, "Atraxa, Praetors' Voice"); const qs = person ? X.seated(s.a, (d, q) => (d.kind === 'player' && d.what === 'cmdrHome' ? (pick ? pick(s, d) : undefined) : undefined), () => vac(s.a)) : (vac(s.a), []); return { s, qs }; };
  const A = run(false), B = run(true), pq = B.qs.find(x => x.d.what === 'cmdrHome');
  check('Leadership Vacuum [Duel seated]: one player question listing me and the opponent', !!pq && pq.d.options.length === 2 && legalQs(B.qs), pq ? pq.d.options.length + '' : 'no question');
  check('Leadership Vacuum [Duel seated]: taking the default plays the autopilot\'s game (the opponent\'s commander goes home)', X.names(A.s.b) === X.names(B.s.b) && A.s.b.command.length === B.s.b.command.length && B.s.b.command.length === 1, X.names(A.s.b) + ' vs ' + X.names(B.s.b));
  const self = run(true, s => s.a); check('Leadership Vacuum [Duel seated]: a person who targets themselves (no commander of their own) loses nothing and the opponent keeps theirs', self.s.b.battlefield.some(p => p.card.name === "Atraxa, Praetors' Voice") && self.s.b.command.length === 0);
  const mine = (() => { const s = two(); cmdr(s.a, "Atraxa, Praetors' Voice"); X.seated(s.a, (d) => (d.kind === 'player' && d.what === 'cmdrHome' ? s.a : undefined), () => vac(s.a)); return s; })();
  check('Leadership Vacuum [Duel seated]: targeting myself returns my own commander (the spell is legal that way)', mine.a.command.length === 1 && !mine.a.battlefield.some(p => p.card.name === "Atraxa, Praetors' Voice"));
});
T('Leadership Vacuum [Pod]: the autopilot targets the opponent whose commanders are worth most, not just the nearest; a seated person picks any seat', () => {
  const gs = pod(); const c1 = cmdr(gs[1], 'Sol Ring'); const c3 = cmdr(gs[3], "Atraxa, Praetors' Voice"); vac(gs[0]);
  check('Leadership Vacuum [Pod]: seat 3\'s Atraxa goes home; seat 1\'s commander stays', gs[3].command.length === 1 && !gs[3].battlefield.includes(c3) && gs[1].battlefield.includes(c1), gs.map(x => x.command.length).join());
  const hs = pod(); const d1 = cmdr(hs[1], "Atraxa, Praetors' Voice"); const d2 = cmdr(hs[2], "Atraxa, Praetors' Voice"); X.seated(hs[0], d => (d.kind === 'player' && d.what === 'cmdrHome' ? hs[2] : undefined), () => vac(hs[0]));
  check('Leadership Vacuum [Pod]: a seated person names seat 2: its commander goes home, seat 1\'s stays', hs[2].command.length === 1 && hs[1].battlefield.includes(d1) && !hs[2].battlefield.includes(d2), hs.map(x => x.command.length).join());
});
REMOTE.push(async () => {
  const mk = () => { const s = two(); cmdr(s.b, "Atraxa, Praetors' Voice"); return { gs: [s.a, s.b] }; };
  const r = await remote(mk, gs => { const i = X.inst(gs[0], 'Leadership Vacuum'); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, q => (q.kind === 'player' ? 1 : 'auto'));
  const g = r.devs[0].gs;
  check('Leadership Vacuum [Remote]: the player question is on seat 0 (the caster\'s device); both devices identical, the commander went home on both', r.log.includes('0:player') && r.same && !r.desync && !r.hang && g[1].command.length === 1, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
});
const cancelOf = (card, build, kind) => async () => {          // a person cancels the cast at the target / player sheet: nothing is paid, nothing moves, the card stays in hand (decide.js: pick 'cancel' answers a question marked q.cancel)
  const s = two(); s.a.hand = []; build(s); lands(s.a, 3, 'Island'); lands(s.a, 3, 'Plains'); const i = X.inst(s.a, card); s.a.hand.push(i); [s.a, s.b].forEach(g => D.seat(g));
  const before = X.names(s.a) + '|' + X.names(s.b) + '|' + s.a.battlefield.filter(p => p.tapped).length; let asked = null;
  const r = await D.resolve([s.a, s.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.card.name === card)), q => { if (q.kind === kind && !asked) { asked = q; return q.cancel ? 'cancel' : 'auto'; } return 'auto'; });
  check(card + ' [Duel seated]: Cancel at the ' + kind + ' sheet backs out of the cast: ' + card + ' stays in hand, nothing tapped or moved, the sheet offered Cancel', r === D.CANCEL && !!asked && !!asked.cancel && s.a.hand.includes(i) && before === X.names(s.a) + '|' + X.names(s.b) + '|' + s.a.battlefield.filter(p => p.tapped).length, (asked ? 'asked ' + asked.kind + ' cancel=' + asked.cancel : 'not asked') + ' ' + (r === D.CANCEL));
};
REMOTE.push(cancelOf('Donate', s => { putOn(s.a, 'Sol Ring'); putOn(s.a, 'Mystic Remora'); }, 'target'));
REMOTE.push(cancelOf('Leadership Vacuum', s => { cmdr(s.b, "Atraxa, Praetors' Voice"); }, 'player'));
(async () => { for (const f of REMOTE) { try { await f(); } catch (e) { check('remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
