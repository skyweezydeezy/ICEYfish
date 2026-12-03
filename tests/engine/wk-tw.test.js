// WK-TW: the oracle-probe watch list (docs/teach/oracle-probe-queue-weak.txt), cards T-W. The probe saw each line APPLIED but its board could not show a change;
// here each line gets the board that shows it (a creature to target, counters, Humans, an opponent permanent, a graveyard, the right phase) and the STATE is checked.
const X = require('./ct51-lib.js')(['Tainted Strike', 'Tanazir Quandrix', 'Temur Battle Rage', "Thalia's Lieutenant", "Thassa's Oracle", 'The Goose Mother', 'Three Visits', "Tifa's Limit Break", 'Tinder Wall', 'Tinybones, Pocket Nuisance', "Titania's Command", "Titans' Vanguard", 'Torrential Gearhulk', 'Transmute Artifact', 'Treachery', 'Triskelion', 'Triumph of the Hordes', 'Twinflame', "Tyvar's Stand", 'Ulamog, the Defiler', 'Unbreakable Formation', 'Undying Evil', 'Ureni of the Unwritten', 'Uruk-hai Berserker', 'Vendilion Clique', 'Verdurous Gearhulk', 'Victimize', 'Vines of Vastwood', 'Walking Atlas', 'Walking Ballista', 'Wall of Blood', 'Wan Shi Tong, Librarian', 'Wood Elves', 'Worldgorger Dragon', 'Shivan Dragon', 'Doom Blade', 'Grave Titan', 'Containment Priest', 'Forest', 'Memnite']);
const { G, D, check, inst, putOn, lands, T, duel, cast } = X;
G.setOracleLog(true);
// a: the active player (all colours of land, an Angel, a Wurmcoil Engine and Llanowar Elves); b: the opponent (Wurmcoil Engine, Shivan Dragon, Sol Ring, four lands in hand)
function board(o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  ['Island', 'Mountain', 'Forest', 'Swamp', 'Plains'].forEach(n => lands(s.a, 3, n));
  s.A = putOn(s.a, 'Serra Angel'); s.W = putOn(s.a, 'Wurmcoil Engine'); s.E = putOn(s.a, 'Llanowar Elves');
  s.oW = putOn(s.b, 'Wurmcoil Engine'); s.oD = putOn(s.b, 'Shivan Dragon'); s.oS = putOn(s.b, 'Sol Ring');
  ['Serra Angel', 'Lightning Bolt', 'Doom Blade', 'Llanowar Elves', 'Counterspell'].forEach(n => s.a.graveyard.push(inst(s.a, n)));
  ['Swamp', 'Forest', 'Island', 'Mountain'].forEach(n => s.b.hand.push(inst(s.b, n)));
  if (o.setup) o.setup(s); return s;
}
// cast `n` for a (force: no mana paid); x = the X it is cast for
function go(s, n, x, g) { g = g || s.a; const i = inst(g, n); g.hand.push(i); if (x != null) i.extraX = x - 1; const ev = G.castCard(g, i, true) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; }
const P = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p), kw = (g, p, k) => G.hasKw(g, p, k), onBf = (g, n) => g.battlefield.find(p => p.card.name === n);
const oracle = (ev, re) => ev.some(e => e.type === 'oracle' && re.test(e.line));

T('Tainted Strike: +1/+0 and infect on the target until end of turn', () => {
  const s = board(); const p0 = G.powerOf(s.a, s.W); go(s, 'Tainted Strike');
  check('the Wurmcoil Engine has +1 power and infect', G.powerOf(s.a, s.W) === p0 + 1 && kw(s.a, s.W, 'infect'), P(s.a, s.W));
});
T('Tanazir Quandrix: doubles the +1/+1 counters on the creature it picks (3 becomes 6)', () => {
  const s = board(); G.addCounters(s.a, s.W, '+1/+1', 3, [], null); const r = go(s, 'Tanazir Quandrix');
  check('Wurmcoil Engine has six counters', s.W.counters === 6 && onBf(s.a, 'Tanazir Quandrix'), 'counters ' + s.W.counters);
});
T('Temur Battle Rage: double strike, and trample with a power-4 creature (ferocious)', () => {
  const s = board(); go(s, 'Temur Battle Rage');
  check('Wurmcoil Engine has double strike and trample (power 6 is ferocious)', kw(s.a, s.W, 'double strike') && kw(s.a, s.W, 'trample'));
  const t = board({ setup: q => { q.a.battlefield = q.a.battlefield.filter(p => p !== q.W && p !== q.A); } }); go(t, 'Temur Battle Rage');
  check('with only a 1/1 it has double strike but no trample', kw(t.a, t.E, 'double strike') && !kw(t.a, t.E, 'trample'));
});
T("Thalia's Lieutenant: each other Human gets a +1/+1 counter, non-Humans do not", () => {
  const s = board({ setup: q => { q.H = putOn(q.a, 'Containment Priest'); } }); go(s, "Thalia's Lieutenant");
  check('the Human has a counter', s.H.counters === 1 && P(s.a, s.H) === '3/3', P(s.a, s.H));
  check('the Elf, Angel and Wurmcoil Engine do not', !s.E.counters && !s.A.counters && !s.W.counters);
});
T("Thassa's Oracle: devotion >= library wins the game; otherwise one card stays on top and the rest go to the bottom", () => {
  const s = board(); s.a.library = s.a.library.slice(0, 2); go(s, "Thassa's Oracle");
  check('with a 2-card library and devotion 2 the game is won', G.matchOver(s.a) && !!(s.a.won || s.b.dead || (s.a.winSrc)), 'winSrc ' + s.a.winSrc + ' b.dead ' + s.b.dead);
  const t = board(); const lib = t.a.library.map(i => i.iid); const r = go(t, "Thassa's Oracle");
  check('with a big library nobody wins and no card is lost', !G.matchOver(t.a) && t.a.library.length === lib.length && new Set(t.a.library.map(i => i.iid)).size === lib.length);
  check('the line ran', oracle(r.ev, /devotion to blue/));
});
T('The Goose Mother: enters with X counters and makes half X (rounded up) Food', () => {
  const s = board(); go(s, 'The Goose Mother', 5); const gm = onBf(s.a, 'The Goose Mother');
  check('5 counters and 3 Food', gm && gm.counters === 5 && s.a.battlefield.filter(p => p.token && p.card.name === 'Food').length === 3, gm && gm.counters);
  const t = board(); go(t, 'The Goose Mother', 2); check('X=2: 2 counters, 1 Food', onBf(t.a, 'The Goose Mother').counters === 2 && t.a.battlefield.filter(p => p.token && p.card.name === 'Food').length === 1);
});
T('Three Visits and Wood Elves: a Forest from the library onto the battlefield, untapped', () => {
  for (const n of ['Three Visits', 'Wood Elves']) {
    const s = board(); s.a.library.unshift(inst(s.a, 'Forest')); const f0 = s.a.battlefield.filter(p => p.card.name === 'Forest' && p.asLand !== false).length, l0 = s.a.library.length; go(s, n);
    const f1 = s.a.battlefield.filter(p => p.card.name === 'Forest').length;
    check(n + ': one more Forest, the library is one smaller, the new Forest is untapped', f1 === f0 + 1 && s.a.library.length === l0 - 1 && s.a.battlefield.filter(p => p.card.name === 'Forest').some(p => !p.tapped), `forests ${f0}->${f1}`);
  }
});
T("Tifa's Limit Break: each tier is its own additional cost and effect (+2/+2, double, triple), paid with real mana", () => {
  for (const [tier, extra, want] of [[1, 0, '8/8'], [2, 2, '12/12'], [3, 7, '18/18']]) {
    const s = board({ setup: q => { q.a.battlefield = q.a.battlefield.filter(p => !p.asLand && !/Land/.test(p.card.type_line || '')); lands(q.a, 1, 'Forest'); lands(q.a, extra, 'Island'); } });
    const i = inst(s.a, "Tifa's Limit Break"); s.a.hand.push(i); i._spree = tier; s.W.counters = 0; G.addCounters(s.a, s.W, '+1/+1', 0, [], null);
    const before = P(s.a, s.W); const ev = G.castCard(s.a, i) || [];
    const hit = [s.W, s.A, s.E].filter((p, k) => P(s.a, p) !== ['6/6', '4/4', '1/1'][k]);
    check(`tier ${tier}: exactly one creature changed (Wurmcoil Engine ${before} -> ${P(s.a, s.W)}, wanted ${want} if it was aimed there)`, hit.length === 1 && s.a.graveyard.some(x => x.card.name === "Tifa's Limit Break") && ((tier === 1 && hit[0] && G.powerOf(s.a, hit[0]) - ({ [s.W.iid]: 6, [s.A.iid]: 4, [s.E.iid]: 1 })[hit[0].iid] === 2) || (tier === 2 && hit[0] && G.powerOf(s.a, hit[0]) === 2 * ({ [s.W.iid]: 6, [s.A.iid]: 4, [s.E.iid]: 1 })[hit[0].iid]) || (tier === 3 && hit[0] && G.powerOf(s.a, hit[0]) === 3 * ({ [s.W.iid]: 6, [s.A.iid]: 4, [s.E.iid]: 1 })[hit[0].iid])), ev.map(e => e.text || '').join('|').slice(0, 120));
  }
});
// ---- blocking abilities: the defender (b) blocks an attacker of a through the real combat resolution
function block(attacker, wallName, o) {
  o = o || {}; const s = board({ setup: q => { q.a.battlefield = q.a.battlefield.filter(p => p === q.W || p === q.A || p === q.E || p.asLand || /Land/.test(p.card.type_line || '')); q.b.battlefield = q.b.battlefield.filter(p => /Land/.test(p.card.type_line || '')); if (o.setup) o.setup(q); } });
  lands(s.b, 3, 'Mountain'); const w = putOn(s.b, wallName); const at = o.attacker || putOn(s.a, attacker); at.sick = false; at.attacking = true; if (o.person) { s.b.ask = (gg, d) => { const q = D.question(gg, d); (o.asked = o.asked || []).push(d.kind + ':' + (d.options || []).map(x => (x && (x.name || (x.card && x.card.name))) || x).join('/')); return o.answer === 'no' ? (d.kind === 'protect' ? null : undefined) : d.options && d.options[0]; }; }
  const ev = []; try { G.resolveCombatVs(s.a, [at], ev); } finally { s.b.ask = null; }
  return { s, w, at, ev, asked: o.asked || [], text: ev.map(e => e.text || '').join('|') };
}
T('Tinder Wall: {R}, sacrifice it as it blocks and 2 damage kills the attacker (autopilot); a seated person is asked and can decline', () => {
  const r = block('Memnite', 'Tinder Wall'); check('Memnite is dead and Tinder Wall was sacrificed', !r.s.a.battlefield.includes(r.at) && !r.s.b.battlefield.includes(r.w) && r.s.b.graveyard.some(i => i.card.name === 'Tinder Wall'), r.text.slice(0, 160));
  const t = block('Memnite', 'Tinder Wall', { person: true, answer: 'no' }); check('a person who declines keeps the wall (and Memnite lives, 1 damage to a 0/3 wall)', t.s.b.battlefield.includes(t.w) && t.s.a.battlefield.includes(t.at), (t.asked || []).join(';'));
  const u = block('Memnite', 'Tinder Wall', { person: true }); check('a person who accepts sacrifices it: Memnite dies', !u.s.b.battlefield.includes(u.w) && !u.s.a.battlefield.includes(u.at) && (u.asked || []).some(x => /protect/.test(x)), (u.asked || []).join(';'));
});
T('Wall of Blood: pay 1 life: +1/+1 until end of turn when blocking (life lost, bigger wall)', () => {
  const s = board({ setup: q => { q.b.battlefield = q.b.battlefield.filter(p => /Land/.test(p.card.type_line || '')); q.a.battlefield = q.a.battlefield.filter(p => p === q.W || /Land/.test(p.card.type_line || '')); } });
  const w = putOn(s.b, 'Wall of Blood'); const at = putOn(s.a, 'Memnite'); at.attacking = true; at.sick = false; s.b.life = 40; const asked = [];
  s.b.ask = (gg, d) => { D.question(gg, d); asked.push(d.kind); return d.kind === 'protect' ? d.options[0] : undefined; };
  const ev = []; try { G.resolveCombatVs(s.a, [at], ev); } finally { s.b.ask = null; }
  check('a seated person is asked about paying life', asked.includes('protect'), asked.join());
  check('life was paid and the wall got +N/+N, killing the attacker', s.b.life === 39 && !s.a.battlefield.includes(at) && s.b.battlefield.includes(w) && ev.some(e => /paid \d+ life, \+\d+\/\+\d+/.test(e.text || '')), 'life ' + s.b.life + ' ' + ev.map(e => e.text || '').join('|').slice(0, 160));
});
T('Walking Atlas: {T}: put a land card from your hand onto the battlefield (after the land drop is used)', () => {
  const s = board(); const at = putOn(s.a, 'Walking Atlas'); const f = inst(s.a, 'Forest'); s.a.hand.push(f); s.a.landsPlayedThisTurn = 1; const n0 = s.a.battlefield.length;
  G.useAbilities(s.a);
  check('the Forest left the hand for the battlefield and Walking Atlas is tapped', !s.a.hand.includes(f) && s.a.battlefield.length === n0 + 1 && at.tapped, 'bf ' + (s.a.battlefield.length - n0) + ' tapped ' + at.tapped);
});
T('Walking Ballista: enters with X counters; {4}: another counter', () => {
  const s = board(); go(s, 'Walking Ballista', 3); const b = onBf(s.a, 'Walking Ballista'); check('3 counters, a 3/3', b.counters === 3 && P(s.a, b) === '3/3', P(s.a, b));
  const t = board(); const c = putOn(t.a, 'Walking Ballista'); const n0 = c.counters || 0; G.useAbilities(t.a);
  check('{4}: with spare mana the autopilot adds a counter', (c.counters || 0) > n0, 'counters ' + n0 + '->' + c.counters);
});
T('Tinybones, Pocket Nuisance: each opponent discards a card and takes 1 damage for it', () => {
  const s = board(); const h0 = s.b.hand.length, l0 = s.b.life; go(s, 'Tinybones, Pocket Nuisance');
  check('the opponent discarded one card and lost 1 life', s.b.hand.length === h0 - 1 && s.b.graveyard.length === 1 && s.b.life === l0 - 1, `hand ${h0}->${s.b.hand.length} life ${l0}->${s.b.life}`);
});
T("Titania's Command: two 2/2 Bears and two +1/+1 counters on each creature (Bears included)", () => {
  const s = board(); go(s, "Titania's Command"); const bears = s.a.battlefield.filter(p => p.token && p.card.name === 'Bear');
  check('two Bears', bears.length === 2);
  check('every creature has two counters (Angel, Wurmcoil, Elves, both Bears)', [s.A, s.W, s.E].concat(bears).every(p => p.counters === 2) && P(s.a, s.E) === '3/3' && P(s.a, bears[0]) === '4/4', [s.A, s.W, s.E].concat(bears).map(p => p.counters).join());
});
T("Titans' Vanguard: when cast and whenever it attacks, a +1/+1 counter on each colorless creature you control", () => {
  const s = board({ setup: q => { q.M = putOn(q.a, 'Memnite'); } }); go(s, "Titans' Vanguard"); const v = onBf(s.a, "Titans' Vanguard");
  check('cast: Wurmcoil Engine and Memnite (colorless) get a counter, the coloured Angel and Elves do not, the spell itself is still on the stack', s.W.counters === 1 && s.M.counters === 1 && !s.A.counters && !s.E.counters && !v.counters, [s.W, s.M, s.A, s.E, v].map(p => p.counters || 0).join());
  v.sick = false; v.tapped = false; s.a.battlefield.filter(p => p !== v && !p.asLand && !/Land/.test(p.card.type_line || '')).forEach(p => { p.sick = true; });
  s.b.battlefield = s.b.battlefield.filter(p => /Land/.test(p.card.type_line || '')); s.a.combatDone = false; const r = G.combat(s.a) || [];
  check('attack: the Vanguard attacked and the colorless creatures (itself included) got another counter', v.counters === 1 && s.W.counters === 2 && s.M.counters === 2 && !s.A.counters, [s.W, s.M, s.A, v].map(p => p.counters || 0).join());
});
T('Torrential Gearhulk: casts target instant from the graveyard free and exiles it afterwards', () => {
  const s = board(); const l0 = s.b.life; go(s, 'Torrential Gearhulk');
  check('Lightning Bolt hit the opponent (3) and is exiled, not in the graveyard', s.b.life === l0 - 3 && s.a.exile.some(i => i.card.name === 'Lightning Bolt') && !s.a.graveyard.some(i => i.card.name === 'Lightning Bolt'), `life ${l0}->${s.b.life}`);
});
T('Transmute Artifact: sacrifice an artifact, find one (paying the difference when it costs more)', () => {
  const s = board({ setup: q => { q.S = putOn(q.a, 'Sol Ring'); q.a.library.unshift(inst(q.a, 'Memnite')); } }); const l0 = s.a.library.length; go(s, 'Transmute Artifact');
  check('Sol Ring was sacrificed and an artifact came from the library', s.a.graveyard.some(i => i.card.name === 'Sol Ring') && s.a.library.length === l0 - 1 && s.a.battlefield.filter(p => p.card.a.isArtifact).length >= 2, s.a.battlefield.filter(p => p.card.a.isArtifact).map(p => p.card.name).join());
});
T('Treachery: steals the creature and untaps up to five lands', () => {
  const s = board(); s.a.battlefield.filter(p => /Land/.test(p.card.type_line || '')).forEach(p => { p.tapped = true; }); go(s, 'Treachery');
  check('the opponent lost a creature to me', s.b.battlefield.length < 3 && s.a.battlefield.some(p => (p.card.name === 'Shivan Dragon' || p.card.name === 'Wurmcoil Engine') && p !== s.W), s.a.battlefield.map(p => p.card.name).join());
  check('five lands untapped', s.a.battlefield.filter(p => /Land/.test(p.card.type_line || '') && !p.tapped).length === 5);
});
T('Triskelion: enters with three +1/+1 counters (4/4)', () => { const s = board(); go(s, 'Triskelion'); const t = onBf(s.a, 'Triskelion'); check('three counters', t.counters === 3 && P(s.a, t) === '4/4', P(s.a, t)); });
T('Triumph of the Hordes: creatures get +1/+1, trample and infect until end of turn', () => {
  const s = board(); go(s, 'Triumph of the Hordes');
  check('Elf 2/2, Angel 5/5, all with trample and infect', P(s.a, s.E) === '2/2' && P(s.a, s.A) === '5/5' && [s.E, s.A, s.W].every(p => kw(s.a, p, 'trample') && kw(s.a, p, 'infect')), P(s.a, s.E));
});
T('Twinflame: a hasty token copy of each chosen creature, exiled at the next end step', () => {
  const s = board(); const n0 = s.a.battlefield.length; const r = go(s, 'Twinflame'); const toks = s.a.battlefield.filter(p => p.token);
  check('token copies of the creatures with haste', toks.length >= 2 && toks.every(p => kw(s.a, p, 'haste')) && toks.some(p => p.card.name === 'Wurmcoil Engine'), toks.map(p => p.card.name).join());
  check('they are marked to be exiled at the end step', toks.every(p => p.exileEnd || p.exileAtEnd || p.eotExile), Object.keys(toks[0] || {}).join());
});
T("Tyvar's Stand: +X/+X (X is what was paid), hexproof and indestructible until end of turn", () => {
  const s = board(); go(s, "Tyvar's Stand", 3);
  check('Wurmcoil Engine 9/9 with hexproof and indestructible', P(s.a, s.W) === '9/9' && kw(s.a, s.W, 'hexproof') && kw(s.a, s.W, 'indestructible'), P(s.a, s.W));
  const t = board(); go(t, "Tyvar's Stand", 1); check('X=1: 7/7', P(t.a, t.W) === '7/7', P(t.a, t.W));
});
T('Ulamog, the Defiler: opponent exiles half their library on cast; it enters with counters equal to the greatest mana value among cards in exile', () => {
  const s = board(); const l0 = s.b.library.length; go(s, 'Ulamog, the Defiler'); const u = onBf(s.a, 'Ulamog, the Defiler');
  const mx = s.b.exile.reduce((m, i) => Math.max(m, i.card.a.mv || 0), 0) || 0;
  check('the opponent exiled half their library (rounded up)', s.b.library.length === l0 - Math.ceil(l0 / 2) && s.b.exile.length === Math.ceil(l0 / 2), `lib ${l0}->${s.b.library.length}`);
  check('counters equal the greatest mana value in exile', u && u.counters === mx && mx > 0, `counters ${u && u.counters} max ${mx}`);
});
T('Unbreakable Formation: indestructible; with the addendum (cast in your main phase) a +1/+1 counter on each and vigilance', () => {
  const s = board(); go(s, 'Unbreakable Formation');
  check('all indestructible, with vigilance and a counter each (my main phase)', [s.A, s.W, s.E].every(p => kw(s.a, p, 'indestructible') && kw(s.a, p, 'vigilance') && p.counters === 1) && P(s.a, s.E) === '2/2', [s.A, s.W, s.E].map(p => p.counters).join());
  const t = board(); t.a.activeTurn = false; t.b.activeTurn = true; go(t, 'Unbreakable Formation');
  check('cast on the opponent\'s turn: indestructible only, no counters', [t.A, t.W, t.E].every(p => kw(t.a, p, 'indestructible') && !p.counters), [t.A, t.W, t.E].map(p => p.counters || 0).join());
});
T('Undying Evil: the creature comes back with a +1/+1 counter when it dies', () => {
  const s = board({ setup: q => { q.a.battlefield = q.a.battlefield.filter(p => p !== q.W && p !== q.A); } }); go(s, 'Undying Evil');
  check('Llanowar Elves has undying', kw(s.a, s.E, 'undying'));
  const ev = []; G.leavePerm(s.a, s.E, ev); G.flushLeaves(s.a, ev);
  const back = s.a.battlefield.find(p => p.card.name === 'Llanowar Elves');
  check('it returned with a +1/+1 counter (2/2)', back && back !== s.E && back.counters === 1 && P(s.a, back) === '2/2', ev.map(e => e.text || '').join('|').slice(0, 160));
});
T('Ureni of the Unwritten: look at the top eight, a Dragon from among them enters (on entering and when attacking)', () => {
  const dr = g => g.battlefield.filter(p => p.card.name === 'Shivan Dragon').length, dl = g => g.library.filter(i => i.card.name === 'Shivan Dragon').length;
  const s = board({ setup: q => { q.a.library = q.a.library.filter(i => i.card.name !== 'Shivan Dragon'); q.a.library.splice(3, 0, inst(q.a, 'Shivan Dragon')); } }); const l0 = s.a.library.length; go(s, 'Ureni of the Unwritten');
  check('Shivan Dragon is on the battlefield, taken from the library', dr(s.a) === 1 && dl(s.a) === 0 && s.a.library.length === l0 - 1);
  const t = board({ setup: q => { q.U = putOn(q.a, 'Ureni of the Unwritten'); q.U.sick = false; q.a.library = q.a.library.filter(i => i.card.name !== 'Shivan Dragon'); q.a.library.splice(2, 0, inst(q.a, 'Shivan Dragon')); q.b.battlefield = q.b.battlefield.filter(p => /Land/.test(p.card.type_line || '')); } });
  t.L0 = t.a.library.length; t.a.combatDone = false; G.combat(t.a);
  const nd = g => g.battlefield.filter(p => /Dragon/.test(p.card.type_line || '') && p.card.name !== 'Ureni of the Unwritten' && p.card.name !== 'Shivan Dragon').concat(g.battlefield.filter(p => p.card.name === 'Shivan Dragon')).length;
  check('attacking with Ureni brings a Dragon creature (the autopilot takes the best one) from the top eight', nd(t.a) === 1 && t.a.library.length === t.L0 - 1, 'dragons ' + nd(t.a) + ' lib ' + t.a.library.length + '/' + t.L0);
});
T('Uruk-hai Berserker: the Ring tempts you (a Ring-bearer is chosen)', () => {
  const s = board(); const t0 = (s.a.ring && s.a.ring.tempts) || 0; go(s, 'Uruk-hai Berserker');
  check('the ring tempted once and has a bearer among my creatures', s.a.ring.tempts === t0 + 1 && !!G.ringBearer(s.a) && s.a.battlefield.includes(G.ringBearer(s.a)), JSON.stringify(s.a.ring));
});
T("Vendilion Clique: look at the hand, a chosen nonland card goes to the bottom and its owner draws", () => {
  const s = board({ setup: q => { q.b.hand.push(inst(q.b, 'Doom Blade')); q.b.hand.push(inst(q.b, 'Treachery')); } }); const h0 = s.b.hand.length, l0 = s.b.library.length; go(s, 'Vendilion Clique');
  check('a nonland card left the hand to the bottom of the library and one card was drawn', s.b.hand.length === h0 && s.b.library.length === l0 && s.b.hand.filter(i => !/Land/.test(i.card.type_line || '')).length >= 1 && s.b.library.slice(-1)[0] && !/Land/.test(s.b.library.slice(-1)[0].card.type_line || ''), 'bottom ' + (s.b.library.slice(-1)[0] || {}).card.name);
  const t = board(); const h1 = t.b.hand.map(i => i.iid).join(); go(t, 'Vendilion Clique'); check('with only lands in hand nothing is taken', t.b.hand.map(i => i.iid).join() === h1);
});
T('Verdurous Gearhulk: four +1/+1 counters distributed among your creatures', () => {
  const s = board(); go(s, 'Verdurous Gearhulk'); const tot = s.a.battlefield.filter(p => !/Land/.test(p.card.type_line || '')).reduce((t, p) => t + (p.counters || 0), 0);
  check('four counters in total', tot === 4, String(tot));
});
T('Victimize: sacrifice a creature, then return two creature cards from the graveyard tapped (the sacrifice is the cost, and it is chosen)', () => {
  const s = board({ setup: q => { q.M = putOn(q.a, 'Memnite'); } }); go(s, 'Victimize');
  check('Memnite was sacrificed and Serra Angel + Llanowar Elves came back tapped', !s.a.battlefield.includes(s.M) && s.a.graveyard.some(i => i.card.name === 'Memnite') && s.a.battlefield.filter(p => p.tapped && (p.card.name === 'Serra Angel' || p.card.name === 'Llanowar Elves') && p !== s.A && p !== s.E).length === 2, s.a.battlefield.map(p => p.card.name + (p.tapped ? 'T' : '')).join().replace(/(Island|Mountain|Forest|Swamp|Plains)T?,?/g, ''));
});
T('Victimize, a seated person: is asked which creature to sacrifice (any of theirs, not only fodder), and that creature is not one of the two returned', () => {
  const s = board(); s.a.graveyard = s.a.graveyard.filter(i => i.card.name !== 'Llanowar Elves'); const qs = [];
  const i = inst(s.a, 'Victimize'); s.a.hand.push(i);
  X.seated(s.a, (d) => { qs.push(d.kind + ':' + (d.options || []).length); if (d.kind === 'sacrifice') return d.options.find(p => p.card.name === 'Wurmcoil Engine'); return undefined; }, () => { G.castCard(s.a, i, true); });
  check('the sacrifice sheet listed all three creatures and Wurmcoil Engine was sacrificed (a dies-trigger engine, not fodder)', qs.some(q => q === 'sacrifice:3') && s.a.graveyard.some(x => x.card.name === 'Wurmcoil Engine') && !s.a.battlefield.includes(s.W), qs.join());
  check('Wurmcoil Engine did not come back; Serra Angel did (only one other creature card was a legal target)', !s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine' && p !== s.W) && s.a.battlefield.some(p => p.card.name === 'Serra Angel' && p !== s.A && p.tapped), s.a.battlefield.filter(p => !/Land/.test(p.card.type_line || '')).map(p => p.card.name + (p.tapped ? 'T' : '')).join());
});
T('Vines of Vastwood: hexproof; kicked it also gives +4/+4', () => {
  const s = board(); const i = inst(s.a, 'Vines of Vastwood'); s.a.hand.push(i); i.kicked = false; G.castCard(s.a, i, true);
  check('the target gained hexproof ("can\'t be the target of spells or abilities your opponents control")', [s.W, s.A, s.E].some(p => kw(s.a, p, 'hexproof')));
  const t = board(); const j = inst(t.a, 'Vines of Vastwood'); t.a.hand.push(j); G.castCard(t.a, j); // paid for with real mana: kicker {G} is affordable
  check('with the kicker affordable it is cast kicked: +4/+4 on a creature', [t.W, t.A, t.E].some(p => G.powerOf(t.a, p) - ({ [t.W.iid]: 6, [t.A.iid]: 4, [t.E.iid]: 1 })[p.iid] === 4), [t.W, t.A, t.E].map(p => P(t.a, p)).join());
});
T('Wan Shi Tong, Librarian: X counters on itself, then draw half X (rounded down)', () => {
  const s = board(); const h0 = s.a.hand.length; go(s, 'Wan Shi Tong, Librarian', 4); const w = onBf(s.a, 'Wan Shi Tong, Librarian');
  check('four counters (a 5/5) and two cards drawn', w && w.counters === 4 && P(s.a, w) === '5/5' && s.a.hand.length === h0 + 2, `counters ${w && w.counters} hand ${h0}->${s.a.hand.length}`);
  const t = board(); const h1 = t.a.hand.length; go(t, 'Wan Shi Tong, Librarian', 3); check('X=3: three counters, one card (3/2 rounded down)', onBf(t.a, 'Wan Shi Tong, Librarian').counters === 3 && t.a.hand.length === h1 + 1);
});
T('Worldgorger Dragon: its enter line is read honestly (the coverage label says what is simulated)', () => {
  const lines = X.by('Worldgorger Dragon').a.coverage.filter(r => /exile all other permanents you control/i.test(r.text));
  check('the exile line is read (FAM-1 built it: exile until Worldgorger leaves, tested in fam-1)', lines.length === 1 && lines[0].status === 'ok', lines.map(l => l.status).join());
});
X.done();
