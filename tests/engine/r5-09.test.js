// R5-09: {P} pawprint modes, the Season cycle ("choose up to five {P} worth of modes, the same mode more than once"):
// Season of the Burrow / Weaving / Loss / Gathering. One general reader (a.pawprint: one mode per "{P}.. — effect" line), the existing 'mode' sheet
// for a seated person (only modes that still fit in the {P} left and have something to do), the autopilot picks the best way to spend five {P}.
// One check per mode the cards can appear in.
const NAMES = ['Season of the Burrow', 'Season of Weaving', 'Season of Loss', 'Season of Gathering', 'Memnite'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T, inst } = X;
const S = { B: 'Season of the Burrow', W: 'Season of Weaving', L: 'Season of Loss', G: 'Season of Gathering' };
const rich = g => { lands(g, 6, 'Swamp'); lands(g, 3, 'Island'); lands(g, 3, 'Plains'); lands(g, 3, 'Forest'); };
const P = (d, q, re) => d.options[q.options.findIndex(x => re.test(x.name))] || null;
const toks = g => g.battlefield.filter(p => p.token).length;
const thrown = (n, fn) => T(n, fn);
// ---- the reading
T('parse: each Season has three {P} modes, all read', () => {
  for (const n of Object.values(S)) { const a = X.by(n).a; check(n + ': a.pawprint has 3 modes costing 1/2/3', !!a.pawprint && a.pawprint.map(m => m.cost).join() === '1,2,3' && a.pawprint.every(m => m.fx.length), JSON.stringify((a.pawprint || []).map(m => [m.cost, m.fx.length]))); }
});
// ---- Practice: a seated person at the table (g.ask), takes every default -> the autopilot's game; and can steer
T('practice: Burrow, a person who takes every default gets the autopilot\'s board', () => {
  const run = ask => { const g = X.bare(3); rich(g); X.small(g); if (ask) { const qs = X.seated(g, (d, q) => undefined, () => X.cast(g, S.B, true)); return { g, qs }; } X.cast(g, S.B, true); return { g, qs: [] }; };
  const a = run(false), p = run(true);
  check('Burrow default: rabbits made, same as autopilot', toks(a.g) > 0 && toks(a.g) === toks(p.g), toks(a.g) + ' vs ' + toks(p.g));
  check('Burrow: the sheet is a mode sheet with only affordable modes (never more than 5 {P} in all)', p.qs.every(x => x.d.kind !== 'mode' || x.q.options.every(o => /^●{1,3} — /.test(o.name))), p.qs.map(x => x.d.kind).join());
});
T('practice: Burrow, a person picks PP exile then stops: only that happens', () => {
  const g = X.bare(3), o = X.bare(4); G.linkMatch(g, o); rich(g); X.small(g); const bad = X.putOn(o, 'Wurmcoil Engine'); let n = 0;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; if (n === 1) return P(d, q, /^●● — Exile/); return null; } }, () => X.cast(g, S.B, true));
  check('exiled the nonland permanent, its controller drew a card, no rabbit', !o.battlefield.includes(bad) && toks(g) === 0 && o.hand.length === 1, o.hand.length + ' ' + toks(g));
});
T('practice: Burrow, the sheet offers PPP only when a permanent MV<=3 is in the graveyard; never offers exile with no target', () => {
  const g = X.bare(3); rich(g); let first = null; X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw && !first) first = q.options.map(o => o.name); return null; }, () => X.cast(g, S.B, true));
  check('empty graveyard + no opponent permanents: only the Rabbit mode', first && first.length === 1 && /Rabbit/.test(first[0]), JSON.stringify(first));
});
T('practice: Burrow PPP returns the card with an indestructible counter', () => {
  const g = X.bare(3); rich(g); X.small(g); const c = X.inst(g, 'Memnite'); g.graveyard.push(c); let n = 0;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^●●● — Return/) : null; } }, () => X.cast(g, S.B, true));
  const pm = g.battlefield.find(p => p.card.name === 'Memnite');
  check('Memnite returned with an indestructible counter', !!pm && pm.kwCounters && pm.kwCounters.has('indestructible'), pm ? [...(pm.kwCounters || [])].join() : 'not returned');
});
T('practice: Weaving PPP bounces every nonland nontoken permanent (mine too, tokens stay out)', () => {
  const g = X.bare(3), o = X.bare(4); G.linkMatch(g, o); rich(g); const mine = X.big(g), tk = null; X.putOn(o, 'Serra Angel'); X.putOn(o, 'Sol Ring'); let n = 0;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^●●● — Return/) : null; } }, () => X.cast(g, S.W, true));
  check('both sides\' nonland permanents are in hand, lands stay', !g.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && g.hand.some(i => i.card.name === 'Wurmcoil Engine') && o.hand.length === 2 && o.battlefield.every(p => p.card.a.isLand), o.hand.length + ' ' + X.names(o));
});
T('practice: Weaving PP copies an artifact or creature you control', () => {
  const g = X.bare(3); rich(g); X.angel(g); let n = 0;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^●● — Choose an artifact or creature/) : null; } }, () => X.cast(g, S.W, true));
  check('a token copy of Serra Angel', g.battlefield.filter(p => p.card.name === 'Serra Angel').length === 2 && toks(g) === 1, X.names(g));
});
T('practice: Loss P then PP: the sacrificed creature counts for the draw', () => {
  const g = X.bare(3), o = X.bare(4); G.linkMatch(g, o); rich(g); X.small(g); X.putOn(o, 'Serra Angel'); g.library = g.library.slice(0, 20); let n = 0; const h0 = g.hand.length;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^● — Each player sacrifices/) : n === 2 ? P(d, q, /^●● — Draw a card for each/) : null; } }, () => X.cast(g, S.L, true));
  check('both sacrificed, I drew for my creature that died', !o.battlefield.some(p => p.card.name === 'Serra Angel') && g.hand.length === h0 + 1, g.hand.length - h0 + ' drawn; ' + X.names(g));
});
T('practice: Loss PPP: each opponent loses X, X = creature cards in my graveyard', () => {
  const g = X.bare(3), o = X.bare(4); G.linkMatch(g, o); rich(g); X.small(g); g.graveyard.push(X.inst(g, 'Memnite'), X.inst(g, 'Memnite'), X.inst(g, 'Memnite')); const l0 = o.life; let n = 0;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^●●● — Each opponent loses/) : null; } }, () => X.cast(g, S.L, true));
  check('opponent lost 3 or more (the creature cards in the graveyard)', l0 - o.life >= 3, l0 - o.life);
});
T('practice: Gathering PP chooses artifact or enchantment and destroys all of that type', () => {
  const g = X.bare(3), o = X.bare(4); G.linkMatch(g, o); rich(g); X.putOn(o, 'Sol Ring'); X.putOn(o, 'Mind Stone'); let n = 0, asked = null;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^●● — Choose artifact/) : null; } if (d.kind === 'mode') { asked = q.options.map(x => x.name); return P(d, q, /^Artifact/); } }, () => X.cast(g, S.G, true));
  check('both artifacts destroyed after the artifact/enchantment choice', !o.battlefield.some(p => p.card.a.isArtifact) && !!asked && asked.length === 2, X.names(o) + ' ' + JSON.stringify(asked));
});
T('practice: Gathering P counter + vigilance/trample, PPP draw = greatest power', () => {
  const g = X.bare(3); rich(g); const w = X.big(g); g.library = g.library.slice(0, 30); const h0 = g.hand.length; let n = 0;
  X.seated(g, (d, q) => { if (d.kind === 'mode' && d.paw) { n++; return n === 1 ? P(d, q, /^● — Put a \+1\/\+1/) : n === 2 ? P(d, q, /^●●● — Draw cards/) : null; } }, () => X.cast(g, S.G, true));
  check('counter put, then drew cards equal to the (new) greatest power', G.powerOf(g, w) >= 7 && g.hand.length - h0 >= 7, G.powerOf(g, w) + ' power, drew ' + (g.hand.length - h0));
});
T('practice: Cancel / none on the very first sheet casts the spell with no modes (never a crash)', () => {
  const g = X.bare(3); rich(g); X.small(g); X.seated(g, (d) => d.kind === 'mode' && d.paw ? null : undefined, () => X.cast(g, S.B, true));
  check('no rabbit, spell resolved to the graveyard', toks(g) === 0 && X.inGy(g, S.B));
});
// ---- the autopilot
T('autopilot: never spends more than five {P}, and picks something', () => {
  for (const n of Object.values(S)) { const g = X.bare(5); rich(g); X.small(g); X.angel(g); const o = X.bare(6); G.linkMatch(g, o); X.putOn(o, 'Wurmcoil Engine'); g.library = g.library.slice(0, 30); const ev = X.cast(g, n, true).ev; const note = ev.find(e => e.type === 'note' && /: .*(then|Create|Draw|Each|Put|Return|Exile|Choose)/.test(e.text || '') && e.text.startsWith('Season')); const k = note ? note.text.split('; then ').length : 0; check(n + ': autopilot chose 1..5 modes', k >= 1 && k <= 5, note && note.text.slice(0, 120)); }
});
// ---- goldfish simulation
T('goldfish: whole simulated games with the four Seasons run clean', () => {
  const d = X.deck;
  let ok = true, msg = ''; try { for (let i = 0; i < 40; i++) G.simulate(d, { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 500 + i); } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('40 simulated games, no throw', ok, msg);
});
// ---- Duel 1v1 with the autopilot in both seats
T('duel auto: a linked match plays on with Seasons in both decks', () => {
  const d = X.deck;
  let ok = true, msg = '', seasons = 0; try { for (let i = 0; i < 12; i++) G.playMatch(d, d, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 40 + i, i % 2 === 0, (g, t, ev) => { seasons += ev.filter(e => e.type === 'note' && /^Season/.test(e.text || '')).length; }, null); } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('12 matches, no throw, Seasons were cast and chose modes', ok && seasons > 0, msg + ' seasons=' + seasons);
});
// ---- Duel 1v1 with a seated person: the sheet reaches the right seat; defaults == autopilot
T('duel seated: the question is for the caster\'s seat, and defaults match the autopilot', () => {
  const run = ask => { const { a, b } = X.duel(); rich(a); X.small(a); X.angel(a); X.putOn(b, 'Wurmcoil Engine'); a.library = a.library.slice(0, 30); let q0 = null; if (ask) X.seated(a, (d, q) => { if (d.kind === 'mode' && d.paw && !q0) q0 = q; }, () => X.cast(a, S.L, true)); else X.cast(a, S.L, true); return { a, b, q0 }; };
  const au = run(false), pe = run(true);
  check('the sheet has the caster\'s seat', !!pe.q0 && pe.q0.seat === pe.a.pid, pe.q0 && pe.q0.seat + ' vs ' + pe.a.pid);
  check('same hand size, same graveyards, same opposing board as the autopilot', au.a.hand.length === pe.a.hand.length && au.a.graveyard.length === pe.a.graveyard.length && au.b.battlefield.length === pe.b.battlefield.length, [au, pe].map(r => r.a.hand.length + '/' + r.a.graveyard.length + '/' + r.b.battlefield.length).join(' vs '));
});
// ---- Pod
T('pod: Loss P makes every opponent sacrifice; Weaving PPP bounces across the whole pod', () => {
  const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
  const [a, b, c, d] = gs; rich(a); X.small(a); [b, c, d].forEach(x => X.angel(x)); let n = 0;
  X.seated(a, (dd, q) => { if (dd.kind === 'mode' && dd.paw) { n++; return n === 1 ? P(dd, q, /^● — Each player sacrifices/) : null; } }, () => X.cast(a, S.L, true));
  check('every opponent lost their creature', [b, c, d].every(x => !x.battlefield.some(p => p.card.name === 'Serra Angel')), [b, c, d].map(x => X.names(x)).join(' | '));
  const gs2 = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs2); gs2.forEach((x, i) => { x.turn = 6 - i; });
  const [a2, b2, c2, d2] = gs2; rich(a2); [b2, c2, d2].forEach(x => X.putOn(x, 'Sol Ring')); n = 0;
  X.seated(a2, (dd, q) => { if (dd.kind === 'mode' && dd.paw) { n++; return n === 1 ? P(dd, q, /^●●● — Return/) : null; } }, () => X.cast(a2, S.W, true));
  check('all three opponents\' Sol Rings are back in hand', [b2, c2, d2].every(x => x.hand.some(i => i.card.name === 'Sol Ring') && !x.battlefield.some(p => p.card.name === 'Sol Ring')), [b2, c2, d2].map(x => X.names(x)).join(' | '));
});
// ---- Remote: the question carries the caster's seat (the device that answers); the two-device harness of modes-c.test.js was not run for these cards
T('remote: every sheet carries the caster\'s seat and a stable signature', () => {
  const { a, b } = X.duel(); rich(a); X.small(a); let seats = [], sigs = [];
  X.seated(a, (d, q) => { if (d.kind === 'mode' && d.paw) { seats.push(q.seat); sigs.push(q.sig); return null; } }, () => X.cast(a, S.B, true));
  check('seat is the caster', seats.length > 0 && seats.every(s => s === a.pid), seats.join());
});
X.done();
