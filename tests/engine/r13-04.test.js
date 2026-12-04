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
const CARDS = ['World-Weary', 'Shattered Ego', 'Cage of Hands', 'Captured by Lagacs', 'Control Magic', 'Rancor', 'Imprisoned in the Moon', 'Song of the Dryads', 'Dust Bowl', "Ugin's Binding", 'Myr Battlesphere', 'Venser, Shaper Savant', 'Serra Angel', 'Shivan Dragon', 'Wurmcoil Engine', 'Memnite', 'Mogg Fanatic', 'Command Tower', 'Reliquary Tower', 'Sol Ring', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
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
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + r.na + ')'); check(`${card} [${m}] n/a: ${r.na}`, true); return; }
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
const pickCard = name => d => (d.options || []).find(o => (o.c && o.c.card && o.c.card.name === name) || (o.card && o.card.name === name));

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

// ============ 5. Dust Bowl: once in the abilities menu (the generic 'neutral' line no longer adds a second entry) ============
const DB = sub('Dust Bowl');
const dbScene = (g, os) => { const dust = put(g, DB); put(g, 'Reliquary Tower'); for (const o of os) { put(o, 'Command Tower'); put(o, 'Reliquary Tower'); } tapAll(g); only(g, [['Plains', 3], ['Island', 2], ['Swamp', 1], ['Mountain', 2], ['Forest', 2]]); dust.tapped = false; return dust; };
const dbCount = (g, p) => G.abilityMenu(g, p).filter(it => /destroy target (?:nonbasic )?land/i.test(it.label)).length;
run(DB, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent, the destroy-land menu entry needs one (landKill: g.opp)' };
  const dust = dbScene(g, os), ct = os[0].battlefield.find(q => q.card.name === 'Command Tower'); let ok = dbCount(g, dust) === 1, det = ['menu entries ' + dbCount(g, dust)];
  const e = entry(g, dust, /^Destroy target nonbasic land$/); ok = ok && !!e && e.ok;
  const d = doIt(g, m, () => G.useAbility(g, dust, e.i), q => (q.kind === 'target' ? q.options.find(x => x === ct) : undefined));
  ok = ok && dust.tapped && (seated(m) ? !os[0].battlefield.includes(ct) : os.some(o => o.battlefield.filter(q => q.asLand && !/\bBasic\b/.test(q.card.type_line || '')).length < 2)); det.push(seated(m) ? 'a person aims at the first opponent\'s Command Tower' : 'autopilot destroys their best nonbasic land');
  return [ok, 'Dust Bowl is listed ONCE in the abilities menu (not a second, generic entry) and still destroys a nonbasic land', det.join('; ')];
});
T('Dust Bowl, Wasteland, Strip Mine: each destroy-land menu entry appears once', () => {
  const sc = scene('auto', 150, 5), g = sc.g; g.battlefield = g.battlefield.filter(q => q.asLand && !q.card.a.landKill);
  const dust = put(g, DB); put(sc.os[0], 'Command Tower');
  check('Dust Bowl [Duel auto]: exactly one destroy-land entry in the menu', dbCount(g, dust) === 1, G.abilityMenu(g, dust).map(i => i.label));
});

// ============ 6. Ugin's Binding: "you may exile" asks a seated person; the default is the autopilot's choice ============
const UB = sub("Ugin's Binding"), MB = 'Myr Battlesphere';
const ubScene = (g, os) => { os.forEach(o => { put(o, 'Serra Angel'); put(o, 'Sol Ring'); }); g.graveyard.push(inst(g, UB)); put(g, 'Serra Angel'); return hand(g, MB); };
const ubBack = os => os.filter(o => o.hand.some(i => i.card.name === 'Serra Angel') && o.hand.some(i => i.card.name === 'Sol Ring')).length;
run(UB, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent permanent to return (the trigger needs g.opp); the colorless 7 is cast and the card stays in the graveyard' };
  const h = ubScene(g, os); let ok, det = [];
  if (seated(m)) {
    const d = seatedRun(g, () => castOne(g, h), q => undefined), q = d.qs.find(x => x.d.kind === 'may' && /Ugin's Binding/.test(x.d.title || ''));
    ok = !!q && q.d.def === 'yes' && g.exile.some(i => i.card.name === UB) && ubBack(os) === os.length; det.push('asked "' + (q && q.d.title) + '", default ' + (q && q.d.def) + ' = the autopilot (it exiles and returns everything)');
    const sc2 = scene(m, 160 + MODES.indexOf(m), 5), g2 = sc2.g, h2 = ubScene(g2, sc2.os), d2 = seatedRun(g2, () => castOne(g2, h2), q2 => (q2.kind === 'may' ? 'no' : undefined));
    ok = ok && inY(g2, UB) && !g2.exile.some(i => i.card.name === UB) && sc2.os.every(o => o.battlefield.some(q => q.card.name === 'Serra Angel')) && onB(g2, MB); det.push('"Keep it": it stays in the graveyard, nothing returns');
  } else { castOne(g, h); ok = g.exile.some(i => i.card.name === UB) && ubBack(os) === os.length && onB(g, MB); det.push('autopilot exiles it and returns every nonland permanent'); }
  return [ok, "casting a colorless 7+: a seated person is asked 'exile Ugin's Binding?' (default = the autopilot's yes; No keeps it); the autopilot exiles it and returns every opponent's nonland permanents", det.join('; ')];
});

// ============ 7. Venser, Shaper Savant: return target SPELL or permanent (the spell half) ============
const VE = sub('Venser, Shaper Savant');
const venScene = (g, os) => { tapAll(g); for (let i = 0; i < 4; i++) put(g, 'Island'); g.hand.push(inst(g, VE)); return null; };
run(VE, (g, os, m) => {
  if (!os.length) return { na: 'single player: no opponent spell or permanent to return (the trigger needs g.opp)' };
  const o = os[0]; let ok, det = [];
  put(o, 'Memnite'); const wur = inst(o, 'Wurmcoil Engine');
  if (seated(m)) {          // a person answers the opponent's spell with Venser: the spell goes back to its hand
    const sc = scene(m, 170 + MODES.indexOf(m), 5), g2 = sc.g, o2 = sc.os[0]; tapAll(g2); only(g2, [['Island', 4]]); const v = hand(g2, VE); put(o2, 'Memnite'); for (let i = 0; i < 3; i++) put(o2, 'Plains'); const ang = inst(o2, 'Serra Angel'); o2.hand.push(ang); o2.activeTurn = true; g2.activeTurn = false;
    const modes = [], d = seatedRun(g2, () => G.castCard(o2, ang, false), q => (q.kind === 'counter' ? pickCard(VE)(q) : q.kind === 'mode' ? (modes.push(q.options.map(x => x.mode)), q.options.find(x => x.mode === 'spell')) : undefined));
    ok = onB(g2, VE) && o2.hand.includes(ang) && !o2.battlefield.some(q => q.card.name === 'Serra Angel') && modes.length === 1 && modes[0].includes('spell') && modes[0].includes('perm'); det.push('answered Serra Angel with Venser: the sheet offered ' + modes.join('/') + '; the Angel is back in its owner\'s hand');
    const sc3 = scene(m, 175 + MODES.indexOf(m), 5), g3 = sc3.g, o3 = sc3.os[0]; tapAll(g3); only(g3, [['Island', 4]]); hand(g3, VE); for (let i = 0; i < 3; i++) put(o3, 'Plains'); const ang3 = inst(o3, 'Serra Angel'); o3.hand.push(ang3); o3.activeTurn = true; g3.activeTurn = false;
    seatedRun(g3, () => G.castCard(o3, ang3, false), q => undefined); ok = ok && o3.battlefield.some(q => q.card.name === 'Serra Angel') && !onB(g3, VE); det.push('a person who takes every default does not answer: the Angel resolves (the autopilot never answers with Venser)');
  } else {          // the autopilot's ETB with a spell of theirs waiting: the big spell (Wurmcoil Engine) goes back to its owner's hand
    const ps = { inst: wur, caster: o, lock: null }; g.pendingSpell = ps; o.pendingSpell = ps; const ev = []; const v = G.enterWithTriggers(g, inst(g, VE), {}, ev); g.pendingSpell = null; o.pendingSpell = null;
    ok = !!v && ps.gone === true && /Venser[^|]*Wurmcoil Engine is returned to its owner's hand/.test(nm(ev)); det.push('autopilot: with Wurmcoil Engine waiting, Venser returns the spell (gone ' + ps.gone + ')');
    const ev2 = []; const o9 = scene(m, 180, 5); const v9 = G.enterWithTriggers(o9.g, inst(o9.g, VE), {}, ev2); ok = ok && !!v9; det.push('no spell waiting: the permanent half as before (covered by R12-08)');
  }
  return [ok, "Venser, Shaper Savant: a person answers an opponent's spell with it and may return the SPELL (the sheet offers the spell and a permanent); the autopilot returns a big waiting spell", det.join('; ')];
});

// ============ goldfish: each card has its own label ============
T('goldfish: games with every card of the file in the deck finish without a throw or a hang', () => {
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 6; sd++) { G.simulate(deck, Object.assign({}, O, { turns: 12 }), 500 + sd); done++; } } catch (e) { err = e; }
  check('6 goldfish games finish, quickly', !err && done === 6 && Date.now() - t0 < 15000, err ? String(err.stack || err).slice(0, 200) : Date.now() - t0);
});
for (const c of SUBJECTS) T(`${c} [goldfish]`, () => {          // the goldfish path (G.simulate: single player, no opponent) with 6 copies in a small deck
  const d2 = G.buildDeck([find(c), find('Mountain'), find('Plains'), find('Forest'), find('Island'), find('Swamp'), find('Mogg Fanatic'), find('Memnite'), find('Serra Angel'), find('Myr Battlesphere')].map(x => Object.assign(x, { qty: x.name === c ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
  const ok = check(`${c} [goldfish]: 4 seeded goldfish games with 6 copies of it in the deck finish, no throw or hang (a hostile Aura is never cast with no opponent creature to take)`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); mark(c, 'goldfish', ok ? 'ok' : 'FAIL');
});
T('every default: a seated person == the autopilot, linked match and pod', () => {
  const mk = (n, seed) => G.newPod(n === 2 ? [deck, deck] : [deck, deck, deck, deck], n === 2 ? [O, O] : [O, O, O, O], seed, n === 2 ? ['A', 'B'] : ['A', 'B', 'C', 'D'], 0);
  let bad = 0, turns = 0, qn = 0;
  for (const [n, seed] of [[2, 11], [2, 12], [4, 13]]) {
    const H = mk(n, seed), P = mk(n, seed), seat = seed % 2; D.seat(H.games[seat]);
    for (let r = 0; r < 8 && H.match.winner == null; r++) for (let k = 0; k < n; k++) {
      if (H.match.winner != null) break; const pid = H.match.order[k].pid;
      D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => { qn++; return 'auto'; }); D.playPlan(P.games, pid); turns++;
      if (D.dump(H.games) !== D.dump(P.games)) { bad++; console.log('DIVERGE', n, seed, r, pid); break; }
    }
  }
  check('every default: no divergence (' + turns + ' turns, ' + qn + ' questions)', bad === 0, 'bad ' + bad);
});

// ============ Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>' ============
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
const remoteDone = (async () => {
  const cases = [];          // [card, seat, setup(me, other), act(gs), done(gs), the '<seat>:<kind>' entries the log must hold, answer]
  const harmCase = card => s => [card, s, (me, ot) => { me.hand.push(inst(me, card)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); },
    gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === card), false); },
    gs => { const au = gs[s].battlefield.find(q => q.card.name === card), h = au && au.hostile2 && au.hostile2.q; return !!au && !!h && gs[1 - s].battlefield.includes(h) && h.card.name === 'Shivan Dragon' && (HARM[card] === 'pacify' ? h.pacified === au : true); }, [s + ':target'], null];
  for (const card of Object.keys(HARM)) for (const s of [0, 1]) cases.push(harmCase(card)(s));
  for (const s of [0, 1]) {
    cases.push([CM, s, (me, ot) => { me.hand.push(inst(me, CM)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); }, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === CM), false); }, gs => gs[s].battlefield.some(q => q.card.name === 'Shivan Dragon') && !gs[1 - s].battlefield.some(q => q.card.name === 'Shivan Dragon'), [s + ':target'], null]);
    cases.push([RC, s, (me, ot) => { me.hand.push(inst(me, RC)); put(me, 'Memnite'); put(me, 'Mogg Fanatic'); put(ot, 'Shivan Dragon'); }, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === RC), false); }, gs => { const au = gs[s].battlefield.find(q => q.card.name === RC); return !!au && gs[s].battlefield.some(q => q.iid === au.attachedTo && G.isCreaturePerm(q)); }, [s + ':target'], null]);
    cases.push([MOON, s, (me, ot) => { me.hand.push(inst(me, MOON)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); }, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === MOON), false); }, gs => !gs[1 - s].battlefield.some(q => q.card.name === 'Shivan Dragon') && gs[1 - s].battlefield.filter(q => q.asLand).length === 6 && gs[1 - s].battlefield.some(q => q.card.name === 'Serra Angel' && G.isCreaturePerm(q)), [s + ':target'], null]);
    cases.push([SONG, s, (me, ot) => { me.hand.push(inst(me, SONG)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); }, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === SONG), false); }, gs => !gs[1 - s].battlefield.some(q => q.card.name === 'Shivan Dragon') && gs[1 - s].battlefield.filter(q => q.asLand).length === 6 && gs[1 - s].battlefield.some(q => q.card.name === 'Serra Angel' && G.isCreaturePerm(q)), [s + ':target'], null]);
    cases.push([DB, s, (me, ot) => { dbScene(me, [ot]); }, gs => { const d = gs[s].battlefield.find(q => q.card.name === DB); G.useAbility(gs[s], d, entry(gs[s], d, /^Destroy target nonbasic land$/).i); }, gs => gs[1 - s].battlefield.filter(q => q.asLand && !/\bBasic\b/.test(q.card.type_line || '')).length === 1 && gs[s].battlefield.find(q => q.card.name === DB).tapped, [s + ':target', s + ':sacrifice'], null]);
    cases.push([UB, s, (me, ot) => { ubScene(me, [ot]); }, gs => { castOne(gs[s], gs[s].hand.find(i => i.card.name === MB)); }, gs => gs[s].exile.some(i => i.card.name === UB) && ubBack([gs[1 - s]]) === 1, [s + ':may'], null]);
    cases.push([VE, s, (me, ot) => { tapAll(me); for (let i = 0; i < 4; i++) put(me, 'Island'); me.hand.push(inst(me, VE)); put(ot, 'Memnite'); for (let i = 0; i < 3; i++) put(ot, 'Plains'); ot.hand.push(inst(ot, 'Serra Angel')); ot.activeTurn = true; me.activeTurn = false; },
      gs => { const ot = gs[1 - s]; G.castCard(ot, ot.hand.find(i => i.card.name === 'Serra Angel'), false); }, gs => gs[s].battlefield.some(q => q.card.name === VE) && gs[1 - s].hand.some(i => i.card.name === 'Serra Angel') && !gs[1 - s].battlefield.some(q => q.card.name === 'Serra Angel'), [s + ':counter', s + ':mode'],
      q => { const idx = (q.options || []).findIndex(o => /Venser/.test(JSON.stringify(o && (o.label || o.name || o.text || o.card && o.card.name || o.c && o.c.card && o.c.card.name || o)))); if (q.kind === 'counter') return idx >= 0 ? idx : 'auto'; if (q.kind === 'mode') { const k = (q.options || []).findIndex(o => /spell|Return/i.test(JSON.stringify(o)) && !/permanent/i.test(JSON.stringify(o))); return k >= 0 ? k : 'auto'; } return 'auto'; }]);
  }
  for (const [card, s, setup, act, done, wants, answer] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 5); lands(gs[1 - s], 1); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; setup(gs[s], gs[1 - s]); return { gs }; };
      const r = await remote(build, gs => act(gs), answer || (q => 'auto'));
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && wants.every(w => r.log.includes(w));
      check(`${card} Remote seat ${s}: both devices identical, the result on both, no desync or hang, and the per-device log holds '${wants.join("', '")}'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (s === 1) mark(card, 'remote', ok && matrix[card] && matrix[card].remote !== 'FAIL' ? 'ok' : 'FAIL'); else mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ` remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); mark(card, 'remote', 'FAIL'); }
  }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
