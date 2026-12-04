// R13-04 (round 13): costs part 6 + small fixes. Auras that harm their host go on an OPPONENT's creature (Cage of Hands, Captured by Lagacs: can't attack or block; World-Weary, Shattered Ego: -N/-N),
// a stealing Aura (Control Magic) takes one of theirs even when you control no creature, a pump Aura (Rancor) stays on your own; Imprisoned in the Moon / Song of the Dryads (existing hostileAura paths) keep working.
// Dust Bowl shows once in the abilities menu; Ugin's Binding "you may exile" asks a seated person; Venser, Shaper Savant (target spell or permanent).
// Modes: Practice | Goldfish | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay for each seat, '<seat>:<kind>' in the per-device log).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['World-Weary', 'Shattered Ego', 'Cage of Hands', 'Captured by Lagacs', 'Control Magic', 'Rancor', 'Imprisoned in the Moon', 'Song of the Dryads', 'Dust Bowl', "Ugin's Binding", 'Myr Battlesphere', 'Venser, Shaper Savant', 'Serra Angel', 'Shivan Dragon', 'Memnite', 'Mogg Fanatic', 'Command Tower', 'Reliquary Tower', 'Sol Ring', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const putTok = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), { token: true }, []); p.token = true; p.sick = false; p.tapped = false; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; g.energy = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 2); i++) put(g, b); };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const tapAll = g => g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; });
const only = (g, spec) => { tapAll(g); for (const [name, k] of spec) g.battlefield.filter(q => q.asLand && q.card.name === name && q.tapped).slice(0, k).forEach(q => { q.tapped = false; }); };
const MODES = ['practice', 'auto', 'autob', 'seat', 'pod', 'podseat'];
const NAMES = { practice: 'practice', auto: 'duel auto (seat 1)', autob: 'duel auto (seat 2, the opponent controls it)', seat: 'duel seated', pod: 'pod', podseat: 'pod (seated)' };
const matrix = {}, mark = (c, m, v) => { (matrix[c] = matrix[c] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b);
  if (mode === 'autob') { b.activeTurn = true; a.activeTurn = false; lands(b, k); lands(a, 1); return { g: b, os: [a] }; }
  a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect' || d.kind === 'may' || d.kind === 'counter');
const seatedRun = (g, fn, answer, qs0) => { const qs = qs0 || []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return answer ? answer(d) : undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; };
const doIt = (g, m, fn, answer) => seated(m) ? seatedRun(g, fn, answer) : { r: fn(), qs: [] };
const lastQs = (qs, kind) => qs.filter(x => x.d.kind === kind);
const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const nm = ev => (ev || []).filter(e => e.type === 'note').map(e => e.text).join(' | ');
const nameSet = list => list.map(x => x.card.name).sort().join(',');
const inY = (g, n) => g.graveyard.some(i => i.card.name === n), inH = (g, n) => g.hand.some(i => i.card.name === n), onB = (g, n) => g.battlefield.some(q => q.card.name === n);
const SUBJECTS = []; const sub = n => { SUBJECTS.push(n); return n; };
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + r.na + ')'); return; }
    const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}

// ---- helpers ----
const holderOfPerm = (g, os, q) => [g].concat(os).find(x => x.battlefield.includes(q));
const hostOf = (g, os, au) => (au.hostile2 && au.hostile2.q) || g.battlefield.find(q => q.iid === au.attachedTo) || null;          // (iids repeat across the players' games: the Aura keeps its host)
const castOne = (g, h) => G.castCard(g, h, false);
const theirBoard = os => { os.forEach(o => put(o, 'Serra Angel')); return put(os[os.length - 1], 'Shivan Dragon'); };          // every opponent has an Angel; the last one a Dragon too (the best host)
const optsOf = qs => { const q = lastQs(qs, 'target')[0]; return q ? (q.d.options || []) : []; };
const names2 = l => l.map(x => x.card.name + '@' + x.iid).join(',');
const unseat = g => { g.ask = null; };

// ============ 1. harm Auras: Cage of Hands / Captured by Lagacs (can't attack or block), World-Weary (-4/-4), Shattered Ego (-3/-0) ============
const HARM = { 'Cage of Hands': 'pacify', 'Captured by Lagacs': 'pacify', 'World-Weary': 'stats', 'Shattered Ego': 'stats' };
const hostEffect = (card, g, os, au, host) => {
  const h = holderOfPerm(g, os, host);
  if (card === 'World-Weary') return G.powerOf(h, host) === 1 && G.toughnessOf(h, host) === 1 && h.battlefield.includes(host);          // Shivan Dragon 5/5 -> 1/1
  if (card === 'Shattered Ego') return G.powerOf(h, host) === 2 && G.toughnessOf(h, host) === 5;          // 5/5 -> 2/5
  if (h === g) return host.pacified === au;          // (own host: the single-player fallback)
  host.tapped = false; host.sick = false;
  const mem = g.battlefield.find(q => q.card.name === 'Memnite');
  return host.pacified === au && !G.canAttack(h, host) && (!mem || !G.canBlock(g, mem, h, host));
};
for (const card of Object.keys(HARM)) {
  T(`${card} parses as a hostile Aura (${HARM[card]}), every line read`, () => { const a = by(card).a; check(`${card}: a.hostileAura is ${HARM[card]}; no line unread or ignored (Shattered Ego's own tuck ability stays unbuilt: REMAINING WORK)`, a.hostileAura === HARM[card] && a.coverage.every(r => r.status === 'ok' || r.status === 'neutral' || (card === 'Shattered Ego' && /put enchanted creature into its owner's library/i.test(r.text))), a.hostileAura + ' ' + a.coverage.map(r => r.status)); });
  sub(card);
  run(card, (g, os, m) => {
    const mine = put(g, !os.length && HARM[card] === 'stats' ? 'Shivan Dragon' : 'Memnite');          // (a -4/-4 on a lone Memnite of mine would kill it: the rules allow that, the test uses a 5/5)
    if (!os.length) {          // single player: no opponent's creature exists, so it goes on your own creature (the rules allow it); never a crash
      const h = hand(g, card); only(g, [['Plains', 3], ['Island', 3], ['Swamp', 3], ['Mountain', 3], ['Forest', 3]]); castOne(g, h);
      const au = g.battlefield.find(q => q.card.name === card), host = au && hostOf(g, os, au);
      return [!!au && host === mine && (HARM[card] === 'pacify' ? mine.pacified === au : true), 'with no opponent the Aura goes on your own creature (the only one), no throw', au ? 'host ' + (host && host.card.name) : 'not cast'];
    }
    const dragon = theirBoard(os), h = hand(g, card); let ok = true, det = [];
    if (seated(m)) {
      const d = seatedRun(g, () => castOne(g, h), q => undefined), au = g.battlefield.find(q => q.card.name === card), host = au && hostOf(g, os, au), opts = optsOf(d.qs);
      const all = os.every(o => o.battlefield.filter(q => G.isCreaturePerm(q)).every(q => opts.includes(q)));
      ok = !!au && host === dragon && all && !opts.includes(mine) && opts.every(x => os.some(o => o.battlefield.includes(x))) && legalQs(d.qs) && hostEffect(card, g, os, au, host);
      det.push(`sheet ${opts.length} options (${os.length} opponents' creatures, not mine), default host ${host && host.card.name}`);
      // a person's own pick (not the default): the weakest Angel of the FIRST opponent
      const sc2 = scene(m, 90 + MODES.indexOf(m), 5), g2 = sc2.g, os2 = sc2.os; put(g2, 'Memnite'); theirBoard(os2); const ang = os2[0].battlefield.find(q => q.card.name === 'Serra Angel'), h2 = hand(g2, card);
      const d2 = seatedRun(g2, () => castOne(g2, h2), q => (q.kind === 'target' ? q.options.find(x => x === ang) : undefined)), au2 = g2.battlefield.find(q => q.card.name === card), host2 = au2 && hostOf(g2, os2, au2);
      ok = ok && (card === 'World-Weary' ? (!os2[0].battlefield.includes(ang) && os2[0].graveyard.some(i => i.card.name === 'Serra Angel') && inY(g2, 'World-Weary')) : !!au2 &&  host2 === ang && (HARM[card] === 'pacify' ? ang.pacified === au2 : true)); det.push(`picked the first opponent's Angel: host ${host2 && host2.card.name}`);
      if (m === 'seat') {          // Cancel backs the cast out: the Aura stays in hand, nothing is attached
        const sc3 = scene(m, 95, 5), g3 = sc3.g; put(g3, 'Memnite'); theirBoard(sc3.os); const h3 = hand(g3, card); D.seat(g3); let cq = null;
        const r = D.resolveSync([g3].concat(sc3.os), g3.pid || 0, gs => G.castCard(gs[0], h3, false), qq => { if (qq.kind === 'target' && qq.cancel) { cq = qq; return 'cancel'; } return 'auto'; });
        ok = ok && r === D.CANCEL && !!cq && g3.hand.includes(h3) && !g3.battlefield.some(q => q.card.name === card); det.push('Cancel leaves it in hand');
      }
    } else {
      castOne(g, h); const au = g.battlefield.find(q => q.card.name === card), host = au && hostOf(g, os, au);
      ok = !!au && host === dragon && hostEffect(card, g, os, au, host); det.push(`autopilot host ${host && host.card.name} (the best creature of ${os.length} opponent${os.length > 1 ? 's' : ''}, not mine)`);
    }
    return [ok, `${HARM[card] === 'pacify' ? "can't attack or block" : 'the shrink'}: the Aura goes on an OPPONENT's creature (the biggest one of any opponent); a person's sheet lists every opponent's creature and not mine, its default is the autopilot's pick, Cancel backs out`, det.join('; ')];
  });
}
T('World-Weary: -4/-4 kills a 4/4 (Serra Angel); the Aura goes to the graveyard with it', () => {
  const sc = scene('auto', 120, 5), g = sc.g, o = sc.os[0], ang = put(o, 'Serra Angel'); const h = hand(g, 'World-Weary'); castOne(g, h);
  check('World-Weary [Duel auto]: a lone Serra Angel (4/4) dies to -4/-4 and World-Weary is in my graveyard', !o.battlefield.includes(ang) && o.graveyard.some(i => i.card.name === 'Serra Angel') && !g.battlefield.some(q => q.card.name === 'World-Weary') && inY(g, 'World-Weary'), nm([]) + ' bf ' + names2(g.battlefield));
});
T('Cage of Hands: the Aura leaving gives the creature back; the Aura on a creature that leaves goes to the graveyard', () => {
  const sc = scene('auto', 121, 5), g = sc.g, o = sc.os[0], dr = put(o, 'Shivan Dragon'); castOne(g, hand(g, 'Cage of Hands')); const au = g.battlefield.find(q => q.card.name === 'Cage of Hands');
  const was = dr.pacified === au; G.leavePerm ? 0 : 0; G.sacPerm(g, au, []); G.flushLeaves && G.flushLeaves(g, []);
  dr.tapped = false; dr.sick = false;
  check('Cage of Hands [Duel auto]: the Dragon is pacified, and can attack again once the Aura has left', was && !dr.pacified && G.canAttack(o, dr), 'was ' + was + ' now ' + dr.pacified);
  const sc2 = scene('auto', 122, 5), g2 = sc2.g, o2 = sc2.os[0], dr2 = put(o2, 'Shivan Dragon'); castOne(g2, hand(g2, 'Cage of Hands')); G.sacPerm(o2, dr2, []); G.flushLeaves && G.flushLeaves(o2, []);
  check('Cage of Hands [Duel auto]: when the pacified creature leaves, the Aura goes to the graveyard', !g2.battlefield.some(q => q.card.name === 'Cage of Hands') && inY(g2, 'Cage of Hands'), names2(g2.battlefield));
});

// ============ 2. a stealing Aura: Control Magic takes THEIR creature, even when you control none ============
const CM = sub('Control Magic');
run(CM, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent creature to take (the cast gate needs one); a goldfish never casts it' };
  const dragon = theirBoard(os), h = hand(g, CM);          // no creature of mine at all
  let ok = true, det = [];
  if (seated(m)) {
    const d = seatedRun(g, () => castOne(g, h), q => undefined), steal = d.qs.find(x => x.d.what === 'steal'), opts = steal ? steal.d.options : [];
    ok = !!steal && opts.includes(dragon) && os.every(o => o.battlefield.filter(q => G.isCreaturePerm(q)).every(q => opts.includes(q))) && opts.length === os.length + 1 && g.battlefield.includes(dragon) && legalQs(d.qs); det.push(`sheet ${opts.length} (every opponent's creature), default takes ${g.battlefield.includes(dragon) ? 'the Dragon' : '?'}`);
    const sc2 = scene(m, 130 + MODES.indexOf(m), 5), g2 = sc2.g, os2 = sc2.os; theirBoard(os2); const ang = os2[0].battlefield.find(q => q.card.name === 'Serra Angel'), h2 = hand(g2, CM);
    const d2 = seatedRun(g2, () => castOne(g2, h2), q => (q.what === 'steal' ? q.options.find(x => x === ang) : undefined)); ok = ok && g2.battlefield.includes(ang) && !os2[0].battlefield.includes(ang); det.push('picked the first opponent\'s Angel and took it');
  } else { castOne(g, h); ok = g.battlefield.includes(dragon) && !os[os.length - 1].battlefield.includes(dragon) && !!g.battlefield.find(q => q.card.name === CM && q.attachedTo === dragon.iid); det.push('autopilot took the Dragon with no creature of its own: mine ' + names2(g.battlefield.filter(q => !q.asLand)) + ' theirs ' + os.map(o => names2(o.battlefield.filter(q => !q.asLand))).join('/')); }
  return [ok, "Control Magic is cast with no creature of mine and takes an opponent's (the best of any opponent; a person's sheet lists them all)", det.join('; ')];
});
// ============ 3. a pump Aura stays on your own creature ============
const RC = sub('Rancor');
run(RC, (g, os, m) => {
  const mem = put(g, 'Memnite'), fan = put(g, 'Mogg Fanatic'); os.forEach(o => { put(o, 'Shivan Dragon'); }); const h = hand(g, RC); let ok, det = [];
  if (seated(m)) { const d = seatedRun(g, () => castOne(g, h), q => undefined), q = d.qs.find(x => x.d.what === 'aura'), au = g.battlefield.find(x => x.card.name === RC); ok = !!q && q.d.options.every(x => g.battlefield.includes(x)) && !!au && !!g.battlefield.find(x => x.iid === au.attachedTo); det.push('sheet lists only my creatures ' + (q ? q.d.options.length : '-')); }
  else { castOne(g, h); const au = g.battlefield.find(x => x.card.name === RC); ok = !!au && [mem, fan].some(x => x.iid === au.attachedTo); det.push('host ' + (au && (g.battlefield.find(x => x.iid === au.attachedTo) || {card: {name: '-'}}).card.name)); }
  return [ok, "Rancor (a pump Aura) stays on one of my own creatures, never an opponent's", det.join('; ')];
});
// ============ 4. the existing hostileAura paths still work: Imprisoned in the Moon, Song of the Dryads (cast-time pick, Cancel) ============
const MOON = sub('Imprisoned in the Moon');
run(MOON, (g, os, m) => {
  if (!os.length) return { na: 'single player: it needs an opponent permanent (hostileTargetOk); a goldfish never casts it' };
  const dragon = theirBoard(os), h = hand(g, MOON);
  if (seated(m)) { const d = seatedRun(g, () => castOne(g, h), q => undefined); return [dragon.asLand && !G.isCreaturePerm(dragon) && d.qs.some(x => x.d.what === 'hostileAura'), 'the Moon turns the Dragon into a land; a person is asked the permanent', 'q ' + d.qs.map(x => x.d.kind + '/' + x.d.what)]; }
  castOne(g, h); return [dragon.asLand && !G.isCreaturePerm(dragon), 'Imprisoned in the Moon makes their best creature (the Dragon) a land', 'asLand ' + dragon.asLand];
});
const SONG = sub('Song of the Dryads');
run(SONG, (g, os, m) => {
  if (!os.length) return { na: 'single player: it needs an opponent permanent; a goldfish never casts it' };
  const dragon = theirBoard(os), h = hand(g, SONG); let ok, det = [];
  if (seated(m)) {
    const d = seatedRun(g, () => castOne(g, h), q => undefined), opts = optsOf(d.qs); ok = dragon.asLand && opts.includes(dragon) && !opts.some(x => g.battlefield.includes(x)); det.push('cast-time sheet ' + opts.length + ' opponent permanents');
    if (m === 'seat') { const sc3 = scene(m, 140, 5), g3 = sc3.g; theirBoard(sc3.os); const h3 = hand(g3, SONG); D.seat(g3); let cq = null; const r = D.resolveSync([g3].concat(sc3.os), g3.pid || 0, gs => G.castCard(gs[0], h3, false), qq => { if (qq.kind === 'target' && qq.cancel) { cq = qq; return 'cancel'; } return 'auto'; }); ok = ok && r === D.CANCEL && g3.hand.includes(h3); det.push('Cancel backs out'); }
  } else { castOne(g, h); ok = dragon.asLand; det.push('autopilot: the Dragon is a Forest'); }
  return [ok, 'Song of the Dryads: the cast-time pick, its default (their best), Cancel; unchanged', det.join('; ')];
});
