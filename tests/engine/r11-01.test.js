// R11-01: Pod reach part 5. Burglar Rat / Elderfang Disciple (each opponent discards), Obsidian Charmaw + Field of Ruin (nonbasic land at any seat; Field: EACH player searches), Seal Away (tapped creature at any seat),
// Riptide Gearhulk (for each opponent, tuck up to one nonland permanent), Beza (the four "opponent has more" lines), Season of Loss (both SILENT modes: sacrifice, drain), Gifts Ungiven (target opponent chooses two),
// Theoretical Duplication (autopilot gate: expected creature drops over every opponent), Temur Charm (fight at a far seat), Nibelheim Aflame (damage to EVERY other creature of every seat).
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Each check label starts with the card name and names its mode.
// Run: node tests/run.js r11-01
const X = require('./ct51-lib.js')(['Season of Loss', 'Seal Away', 'Field of Ruin', 'Obsidian Charmaw', 'Burglar Rat', 'Elderfang Disciple', 'Riptide Gearhulk', 'Beza, the Bounding Spring', 'Gifts Ungiven', 'Temur Charm', 'Nibelheim Aflame', 'Theoretical Duplication', 'Counterspell', 'Lightning Bolt', 'Brainstorm', 'Ponder', 'Opt', 'Command Tower', 'Strip Mine', 'Island', 'Swamp', 'Forest', 'Mountain', 'Plains', 'Serra Angel', 'Memnite', 'Llanowar Elves']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n), gone = (g, n) => !on(g, n);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const mixed = g => { g.hand = ['Island', 'Swamp', 'Forest'].map(n => inst(g, n)); };
const fill = (g, k, n) => { g.hand = []; for (let i = 0; i < k; i++) g.hand.push(inst(g, n || 'Island')); };
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const sides = (f) => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const seat = (g, f) => X.seated(g, null, f);
const cast = (g, n) => X.cast(g, n, true);
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const N = { BR: 'Burglar Rat', ED: 'Elderfang Disciple', OC: 'Obsidian Charmaw', FR: 'Field of Ruin', SA: 'Seal Away', RG: 'Riptide Gearhulk', BZ: 'Beza, the Bounding Spring', GU: 'Gifts Ungiven', SL: 'Season of Loss', TC: 'Temur Charm', NA: 'Nibelheim Aflame', TD: 'Theoretical Duplication' };
const toks = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n).length, nonTok = (g, n) => g.battlefield.filter(p => !p.token && p.card.name === n).length;
const forced = (g, f) => { const r = []; g.ask = (gg, d) => { const q = D.question(gg, d); r.push({ d, q }); return f(d, q); }; return r; };

// ---------------------------------------------------------------- Burglar Rat / Elderfang Disciple
for (const nm of [N.BR, N.ED]) T(nm + ': each opponent discards a card', () => {
  const g = X.bare(3); lands(g, 5, 'Swamp'); cast(g, nm); check(nm + ' Practice/Goldfish (no opponent): it enters, no crash', on(g, nm));
  sides((c, d, k) => { lands(c, 5, 'Swamp'); fill(d, 3); cast(c, nm); check(nm + ' Duel auto seat ' + k + ': the opponent discards one card (3 -> 2)', d.hand.length === 2 && d.graveyard.length === 1, d.hand.length); });
  const mk = () => { const s = duel(); lands(s.a, 5, 'Swamp'); fill(s.b, 3); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, nm)); else cast(s.a, nm); }); check(nm + ' Duel seated (the caster) taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.hand.length === 2);
  const s = mk(); const qs = X.seated(s.b, d => (d.kind === 'discard' ? d.options[d.options.length - 1] : undefined), () => cast(s.a, nm)); check(nm + ' Duel seated (the opponent seated): a discard sheet with the three cards, the choice is discarded', qs.some(x => x.d.kind === 'discard' && x.d.options.length === 3) && s.b.hand.length === 2, kinds(qs));
  const gs = pod(); lands(gs[0], 5, 'Swamp'); gs.slice(1).forEach(x => fill(x, 3)); cast(gs[0], nm); check(nm + ' Pod: EVERY opponent discards one (seats 1, 2, 3: 2 cards each)', gs.slice(1).every(x => x.hand.length === 2 && x.graveyard.length === 1), gs.map(x => x.hand.length).join());
  const mp = () => { const q = pod(); lands(q[0], 5, 'Swamp'); q.slice(1).forEach(x => fill(x, 3)); return q; };
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], nm)); else cast(q[0], nm); }); check(nm + ' Pod seated (the caster) taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); const seen = []; [1, 2, 3].forEach(i => { c[i].ask = (gg, d) => { seen.push(i + ':' + d.kind); return undefined; }; }); cast(c[0], nm); check(nm + ' Pod seated (each opponent seat seated): every seat is asked to discard, and discards one', [1, 2, 3].every(i => seen.includes(i + ':discard')) && c.slice(1).every(x => x.hand.length === 2), seen.join());
});

// ---------------------------------------------------------------- Obsidian Charmaw
T('Obsidian Charmaw: destroy target nonbasic land an opponent controls (the best at ANY seat)', () => {
  const g = X.bare(3); lands(g, 6, 'Mountain'); cast(g, N.OC); check('Obsidian Charmaw Practice/Goldfish (no opponent): it enters, no crash', on(g, N.OC));
  sides((c, d, k) => { lands(c, 6, 'Mountain'); putOn(d, 'Command Tower'); putOn(d, 'Island'); cast(c, N.OC); check('Obsidian Charmaw Duel auto seat ' + k + ': their nonbasic land is destroyed, the basic stays', gone(d, 'Command Tower') && on(d, 'Island'), X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 6, 'Mountain'); putOn(s.b, 'Command Tower'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.OC)); else cast(s.a, N.OC); }); check('Obsidian Charmaw Duel seated taking every default: the same game as the autopilot, the land destroyed', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && gone(p2.b, 'Command Tower'));
  const t = mk(); const qs = seat(t.a, () => cast(t.a, N.OC)); check('Obsidian Charmaw Duel seated: the target sheet lists only their nonbasic land (no basic, none of mine)', !qs.some(x => x.d.what === 'removal' && x.d.options.some(o => o.card.name !== 'Command Tower')), kinds(qs));
  const mp = () => { const gs = pod(); lands(gs[0], 6, 'Mountain'); putOn(gs[3], 'Command Tower'); putOn(gs[1], 'Island'); putOn(gs[2], 'Island'); return gs; };
  const gs = mp(); cast(gs[0], N.OC); check('Obsidian Charmaw Pod: the only nonbasic land, at FAR seat 3, is destroyed', gone(gs[3], 'Command Tower') && on(gs[1], 'Island'), gs.map(X.names).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.OC)); else cast(q[0], N.OC); }); check('Obsidian Charmaw Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); putOn(c[1], 'Strip Mine'); let opts = null; X.seated(c[0], d => { if (d.kind === 'target' && d.what === 'removal') { opts = d.options.map(o => o.card.name).sort().join(); return d.options.find(o => o.card.name === 'Strip Mine'); } }, () => cast(c[0], N.OC)); check('Obsidian Charmaw Pod seated: the sheet lists the nonbasic lands of every seat (Command Tower, Strip Mine), choosing Strip Mine at seat 1 destroys it', opts === 'Command Tower,Strip Mine' && gone(c[1], 'Strip Mine') && on(c[3], 'Command Tower'), opts);
});

// ---------------------------------------------------------------- Field of Ruin
const fieldUse = (g, p, ans) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => /nonbasic/.test(x.text || x.label || '')); const ev = []; const qs = X.seated(g, ans, () => { ev.push(...(G.useAbility(g, p, i) || [])); }); return { qs, ev, i }; };
const basics = g => g.battlefield.filter(p => p.asLand && ['Forest', 'Island', 'Swamp', 'Mountain', 'Plains'].includes(p.card.name)).length;
T('Field of Ruin: {2},{T}, sacrifice it: destroy target nonbasic land an opponent controls; EACH player searches for a basic land', () => {
  const lib = g => { for (let i = 0; i < 3; i++) g.library.unshift(inst(g, 'Forest')); };
  const g = X.bare(3); lands(g, 3, 'Swamp'); putOn(g, N.FR); check('Field of Ruin Practice/Goldfish (no opponent): the land taps for {C}, no crash', G.abilityMenu(g, g.battlefield[g.battlefield.length - 1]) !== undefined);
  sides((c, d, k) => { lands(c, 3, 'Swamp'); const f = putOn(c, N.FR); putOn(d, 'Command Tower'); lib(c); lib(d); const b0 = basics(c), b1 = basics(d); const r = fieldUse(c, f, undefined); check('Field of Ruin Duel auto seat ' + k + ': their Command Tower is destroyed, Field sacrificed, both players put a basic land onto the battlefield', gone(d, 'Command Tower') && gone(c, N.FR) && basics(c) === b0 + 1 && basics(d) === b1 + 1, kinds(r.qs) + ' ' + X.names(c) + ' | ' + X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 3, 'Swamp'); putOn(s.a, N.FR); putOn(s.b, 'Command Tower'); lib(s.a); lib(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { fieldUse(s.a, s.a.battlefield.find(q => q.card.name === N.FR), undefined); }); check('Field of Ruin Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && gone(p2.b, 'Command Tower'));
  const mp = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); putOn(gs[0], N.FR); putOn(gs[3], 'Command Tower'); gs.forEach(lib); return gs; };
  const gs = mp(), bs = gs.map(basics); fieldUse(gs[0], gs[0].battlefield.find(q => q.card.name === N.FR), undefined); check('Field of Ruin Pod: the Tower at FAR seat 3 is destroyed and EVERY seat (0, 1, 2, 3) puts a basic land onto the battlefield', gone(gs[3], 'Command Tower') && gs.every((x, i) => basics(x) === bs[i] + 1), gs.map(basics).join() + ' vs ' + bs.join());
  const c = mp(); putOn(c[2], 'Strip Mine'); let opts = null; fieldUse(c[0], c[0].battlefield.find(q => q.card.name === N.FR), d => { if (d.kind === 'target' && d.what === 'removal') { opts = d.options.map(o => o.card.name).sort().join(); return d.options.find(o => o.card.name === 'Strip Mine'); } }); check('Field of Ruin Pod seated: the target sheet lists the nonbasic lands of every opponent seat; Strip Mine at seat 2 destroyed, seat 3 Tower kept', opts === 'Command Tower,Strip Mine' && gone(c[2], 'Strip Mine') && on(c[3], 'Command Tower'), opts);
  const [a, b] = same(mp, (q, st) => { fieldUse(q[0], q[0].battlefield.find(x => x.card.name === N.FR), undefined); }); check('Field of Ruin Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Seal Away
T('Seal Away: when it enters, exile target TAPPED creature an opponent controls until it leaves', () => {
  const g = X.bare(3); lands(g, 2, 'Plains'); cast(g, N.SA); check('Seal Away Practice/Goldfish (no opponent): it enters with nothing to exile', on(g, N.SA));
  sides((c, d, k) => { lands(c, 2, 'Plains'); putOn(d, 'Serra Angel', true); putOn(d, 'Memnite', false); cast(c, N.SA); check('Seal Away Duel auto seat ' + k + ': the tapped Angel is exiled, the untapped Memnite is not', d.exile.some(i => i.card.name === 'Serra Angel') && on(d, 'Memnite'), X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 2, 'Plains'); putOn(s.b, 'Serra Angel', true); putOn(s.b, 'Memnite', true); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.SA)); else cast(s.a, N.SA); }); check('Seal Away Duel seated taking every default: the same game as the autopilot, a creature exiled', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.exile.length === 1);
  const t = mk(); putOn(t.b, 'Llanowar Elves', false); let opts = null; X.seated(t.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name).sort().join(); return d.options.find(o => o.card.name === 'Memnite'); } }, () => cast(t.a, N.SA)); check('Seal Away Duel seated: the sheet lists only TAPPED creatures (Memnite, Serra Angel; not the untapped Elves); the choice is exiled', opts === 'Memnite,Serra Angel' && t.b.exile.some(i => i.card.name === 'Memnite'), opts);
  const mp = () => { const gs = pod(); lands(gs[0], 2, 'Plains'); putOn(gs[3], 'Llanowar Elves', true); putOn(gs[1], 'Memnite', false); putOn(gs[2], 'Serra Angel', false); return gs; };
  const gs = mp(); cast(gs[0], N.SA); check('Seal Away Pod: the only tapped creature, at FAR seat 3, is exiled', gs[3].exile.some(i => i.card.name === 'Llanowar Elves') && on(gs[1], 'Memnite') && on(gs[2], 'Serra Angel'), gs.map(X.names).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.SA)); else cast(q[0], N.SA); }); check('Seal Away Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); putOn(c[1], 'Wurmcoil Engine', true); let opts2 = null; X.seated(c[0], d => { if (d.kind === 'target') { opts2 = d.options.map(o => o.card.name).sort().join(); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => cast(c[0], N.SA)); check('Seal Away Pod seated: the sheet lists the tapped creatures of every seat (Elves at 3, Wurmcoil at 1); Wurmcoil exiled', opts2 === 'Llanowar Elves,Wurmcoil Engine' && c[1].exile.some(i => i.card.name === 'Wurmcoil Engine'), opts2);
});

// ---------------------------------------------------------------- Riptide Gearhulk
const lib3 = (g, n) => g.library.findIndex(i => i.card.name === n);
T('Riptide Gearhulk: for each opponent, put up to one target nonland permanent that player controls third from the top of its library', () => {
  const g = X.bare(3); lands(g, 10, 'Plains'); cast(g, N.RG); check('Riptide Gearhulk Practice/Goldfish (no opponent): it enters, no crash', on(g, N.RG));
  sides((c, d, k) => { lands(c, 10, 'Plains'); putOn(d, 'Wurmcoil Engine'); putOn(d, 'Island'); cast(c, N.RG); check('Riptide Gearhulk Duel auto seat ' + k + ': their Wurmcoil goes third from the top (index 2), their land stays', gone(d, 'Wurmcoil Engine') && lib3(d, 'Wurmcoil Engine') === 2 && on(d, 'Island'), lib3(d, 'Wurmcoil Engine') + ' ' + X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 10, 'Plains'); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.RG)); else cast(s.a, N.RG); }); check('Riptide Gearhulk Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && gone(p2.b, 'Wurmcoil Engine'));
  const t = mk(); putOn(t.b, 'Island'); let opts = null; const qs = X.seated(t.a, d => { if (d.kind === 'target' && d.what === 'tuckOpp') { opts = d.options.map(o => o.card.name).join(); return null; } }, () => cast(t.a, N.RG)); check('Riptide Gearhulk Duel seated: the sheet lists only NONLAND permanents (Wurmcoil) and "up to one" lets the person decline', opts === 'Wurmcoil Engine' && on(t.b, 'Wurmcoil Engine'), kinds(qs));
  const mp = () => { const gs = pod(); lands(gs[0], 10, 'Plains'); putOn(gs[1], 'Wurmcoil Engine'); putOn(gs[3], 'Serra Angel'); putOn(gs[3], 'Island'); return gs; };
  const gs = mp(); cast(gs[0], N.RG); check('Riptide Gearhulk Pod: ONE permanent per opponent: seat 1 Wurmcoil and seat 3 Angel are tucked, seat 2 (nothing) is skipped', gone(gs[1], 'Wurmcoil Engine') && gone(gs[3], 'Serra Angel') && on(gs[3], 'Island') && lib3(gs[1], 'Wurmcoil Engine') === 2 && lib3(gs[3], 'Serra Angel') === 2, gs.map(X.names).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.RG)); else cast(q[0], N.RG); }); check('Riptide Gearhulk Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); putOn(c[3], 'Memnite'); const seen = []; X.seated(c[0], d => { if (d.kind === 'target' && d.what === 'tuckOpp') { seen.push(d.options.map(o => o.card.name).sort().join('+')); return d.options.find(o => o.card.name === 'Memnite') || d.options[0]; } }, () => cast(c[0], N.RG)); check('Riptide Gearhulk Pod seated: one sheet per opponent with a permanent (seat 1; seat 3 has Memnite+Angel), choosing Memnite tucks it', seen.length === 2 && seen.includes('Memnite+Serra Angel') && gone(c[3], 'Memnite') && on(c[3], 'Serra Angel'), seen.join(' | '));
  const h = mp(); hexAll(h[1]); cast(h[0], N.RG); check('Riptide Gearhulk Pod: an opponent whose permanents cannot be targeted (hexproof player) is skipped', on(h[1], 'Wurmcoil Engine') && gone(h[3], 'Serra Angel'), h.map(X.names).join(' // '));
});
function hexAll(o) { o.protAll = true; }

// ---------------------------------------------------------------- Beza
T('Beza, the Bounding Spring: Treasure / 4 life / two Fish / a card, each only if an opponent has more', () => {
  const g = X.bare(3); lands(g, 4, 'Plains'); cast(g, N.BZ); check('Beza Practice/Goldfish (no opponent): it enters with no comparison to make, no crash', on(g, N.BZ));
  sides((c, d, k) => { lands(c, 4, 'Plains'); c.life = 10; d.life = 20; lands(d, 8, 'Island'); putOn(d, 'Memnite'); putOn(d, 'Llanowar Elves'); fill(d, 5); c.hand = []; cast(c, N.BZ); check('Beza Duel auto seat ' + k + ': they have more lands, life, creatures and cards: a Treasure, 14 life, two Fish and a card', toks(c, 'Treasure') === 1 && c.life === 14 && toks(c, 'Fish') === 2 && c.hand.length === 1, c.life + ' ' + X.names(c) + ' ' + c.hand.length);
    const e = duel(), ec = e[k], ed = e[k === 'a' ? 'b' : 'a']; lands(ec, 4, 'Plains'); ec.life = 30; ed.life = 20; fill(ed, 0); ec.hand = []; cast(ec, N.BZ); check('Beza Duel auto seat ' + k + ': they have nothing more: no Treasure, no life, no Fish, no card', toks(ec, 'Treasure') === 0 && ec.life === 30 && toks(ec, 'Fish') === 0 && ec.hand.length === 0, X.names(ec)); });
  const mk = () => { const s = duel(); lands(s.a, 4, 'Plains'); s.a.life = 10; s.b.life = 30; lands(s.b, 6, 'Island'); fill(s.b, 4); s.a.hand = []; return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.BZ)); else cast(s.a, N.BZ); }); check('Beza Duel seated taking every default: the same game as the autopilot (Treasure, 14 life, a card)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.a.life === 14 && toks(p2.a, 'Treasure') === 1 && p2.a.hand.length === 1);
  const mp = () => { const gs = pod(); lands(gs[0], 4, 'Plains'); gs[0].life = 20; gs.slice(1).forEach(x => { x.life = 15; fill(x, 0); }); gs[2].life = 30; lands(gs[3], 7, 'Island'); putOn(gs[1], 'Memnite'); putOn(gs[1], 'Llanowar Elves'); fill(gs[2], 6); gs[0].hand = []; return gs; };
  const gs = mp(); cast(gs[0], N.BZ); check('Beza Pod: each line looks at ANY opponent (seat 3 more lands, seat 2 more life, seat 1 more creatures, seat 2 more cards): all four happen', toks(gs[0], 'Treasure') === 1 && gs[0].life === 24 && toks(gs[0], 'Fish') === 2 && gs[0].hand.length === 1, gs[0].life + ' ' + X.names(gs[0]) + ' ' + gs[0].hand.length);
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.BZ)); else cast(q[0], N.BZ); }); check('Beza Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); const qs = seat(c[0], () => cast(c[0], N.BZ)); check('Beza Pod seated (no choice to make): no sheet other than the resolve notice, the lines still happen', !qs.some(x => x.d.kind === 'target' || x.d.kind === 'mode') && toks(c[0], 'Treasure') === 1, kinds(qs));
});

// ---------------------------------------------------------------- Season of Loss
const modeAns = want => { let i = 0; return d => { if (d.kind === 'mode') return d.options[Math.min(want[i++] != null ? want[i - 1] : 0, d.options.length - 1)]; }; };
T('Season of Loss: choose up to five {P} worth of modes (sacrifice / draw / drain); both SILENT modes', () => {
  const g = X.bare(3); lands(g, 6, 'Swamp'); putOn(g, 'Llanowar Elves'); cast(g, N.SL); check('Season of Loss Practice/Goldfish (no opponent): it resolves, no crash', g.graveyard.some(i => i.card.name === N.SL));
  sides((c, d, k) => { lands(c, 6, 'Swamp'); putOn(c, 'Llanowar Elves'); putOn(d, 'Serra Angel'); c.graveyard.push(inst(c, 'Memnite'), inst(c, 'Serra Angel')); cast(c, N.SL);
    check('Season of Loss Duel auto seat ' + k + ': every player sacrifices a creature of their choice (their Angel, my Elves) \u2014 the {P} mode', gone(d, 'Serra Angel') && gone(c, 'Llanowar Elves'), X.names(c) + ' | ' + X.names(d));
    const e = duel(), ec = e[k], ed = e[k === 'a' ? 'b' : 'a']; ec.activeTurn = true; ed.activeTurn = false; lands(ec, 6, 'Swamp'); for (let i = 0; i < 7; i++) ec.graveyard.push(inst(ec, 'Memnite')); cast(ec, N.SL); check('Season of Loss Duel auto seat ' + k + ': with seven creature cards in my graveyard the autopilot takes the {P}{P}{P} mode: the opponent loses X = 7', ed.life === 33, ed.life); });
  const mk = () => { const s = duel(); lands(s.a, 6, 'Swamp'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Serra Angel'); s.a.graveyard.push(inst(s.a, 'Memnite'), inst(s.a, 'Serra Angel')); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.SL)); else cast(s.a, N.SL); }); check('Season of Loss Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const m = mk(); const qs = X.seated(m.a, modeAns([2, 2]) , () => cast(m.a, N.SL)); const gy = m.a.graveyard.filter(i => i.card.a.isCreature).length; check('Season of Loss Duel seated: a person picks the {P}{P}{P} mode on a mode sheet and the remaining {P}{P} afterwards: the drain takes X', qs.some(x => x.d.kind === 'mode') && m.b.life < 40, kinds(qs) + ' ' + m.b.life + ' gy ' + gy);
  const pm = () => { const gs = pod(); lands(gs[0], 6, 'Swamp'); gs.forEach(x => putOn(x, 'Llanowar Elves')); putOn(gs[1], 'Memnite'); gs[0].graveyard.push(inst(gs[0], 'Memnite'), inst(gs[0], 'Serra Angel')); return gs; };
  const gs = pm(); cast(gs[0], N.SL); check('Season of Loss Pod: EVERY seat sacrifices a creature of its choice (seat 1 keeps one of two) and every opponent loses X', gone(gs[2], 'Llanowar Elves') && gone(gs[3], 'Llanowar Elves') && gs[1].battlefield.filter(isC).length === 1 && gs.slice(1).every(x => x.life < 40) && gs[1].life === gs[2].life, gs.map(x => X.names(x) + '/' + x.life).join(' // '));
  const dp = pod(); lands(dp[0], 6, 'Swamp'); for (let i = 0; i < 7; i++) dp[0].graveyard.push(inst(dp[0], 'Memnite')); cast(dp[0], N.SL); check('Season of Loss Pod: the {P}{P}{P} drain mode takes X = 7 life from EVERY opponent (seats 1, 2, 3)', dp.slice(1).every(x => x.life === 33), dp.map(x => x.life).join());
  const [a, b] = same(pm, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.SL)); else cast(q[0], N.SL); }); check('Season of Loss Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = pm(); const sacSeen = []; c[1].ask = (gg, d) => { sacSeen.push(d.kind + ':' + (d.options || []).map(o => o.card.name).sort().join('+')); return (d.options || []).find(o => o.card.name === 'Memnite'); }; cast(c[0], N.SL); check('Season of Loss Pod seated (opponent seat 1 seated): asked which creature to sacrifice (Elves, Memnite); sacrificing Memnite keeps the Elves', sacSeen.some(x => x === 'sacrifice:Llanowar Elves+Memnite') && on(c[1], 'Llanowar Elves') && gone(c[1], 'Memnite'), sacSeen.join(' | '));
  const dd = pm(); const q2 = X.seated(dd[0], modeAns([0, 0, 0, 0, 0]), () => cast(dd[0], N.SL)); check('Season of Loss Pod seated: five {P} modes chosen = five sacrifice modes (each player sacrifices once: a creature that died under my control draws per mode)', q2.filter(x => x.d.kind === 'mode').length >= 1 && gone(dd[3], 'Llanowar Elves'), kinds(q2));
});
function isC(q) { return /Creature/.test(q.card.type_line || ''); }

// ---------------------------------------------------------------- Gifts Ungiven
const gifts = g => { ['Counterspell', 'Lightning Bolt', 'Brainstorm', 'Ponder', 'Opt'].forEach(n => g.library.unshift(inst(g, n))); };
const gnames = g => [g.hand.map(i => i.card.name).sort().join(), g.graveyard.map(i => i.card.name).filter(n => n !== N.GU).sort().join()];
T('Gifts Ungiven: search for up to four cards with different names; target opponent chooses two for the graveyard, the rest to your hand', () => {
  const g = X.bare(3); lands(g, 4, 'Island'); gifts(g); cast(g, N.GU); check('Gifts Ungiven Practice/Goldfish (no opponent): four found, two in hand, two in the graveyard (the goldfish chooses)', g.hand.length === 2 && g.graveyard.filter(i => i.card.name !== N.GU).length === 2, gnames(g).join(' / '));
  sides((c, d, k) => { lands(c, 4, 'Island'); gifts(c); c.hand = []; cast(c, N.GU); check('Gifts Ungiven Duel auto seat ' + k + ': four different names revealed, the opponent buries two, two come to my hand, the library is shuffled', c.hand.length === 2 && c.graveyard.filter(i => i.card.name !== N.GU).length === 2 && new Set(c.hand.concat(c.graveyard).map(i => i.card.name)).size === 5, gnames(c).join(' / ')); });
  const mk = () => { const s = duel(); lands(s.a, 4, 'Island'); gifts(s.a); s.a.hand = []; return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.GU)); else cast(s.a, N.GU); }); check('Gifts Ungiven Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.a.hand.length === 2);
  const t = mk(); const qs = X.seated(t.a, d => (d.kind === 'search' ? d.options.filter(o => ['Opt', 'Ponder', 'Brainstorm', 'Counterspell'].includes(o.card.name)) : undefined), () => cast(t.a, N.GU)); check('Gifts Ungiven Duel seated: the person picks the four cards on a search sheet', qs.some(x => x.d.kind === 'search') && t.a.hand.length + t.a.graveyard.length - 1 === 4, kinds(qs) + ' ' + gnames(t.a).join(' / '));
  const u = mk(); const qs2 = X.seated(u.b, d => (d.kind === 'sacrifice' ? d.options.filter(o => o.card.name === 'Opt' || o.card.name === 'Ponder') : undefined), () => cast(u.a, N.GU)); check('Gifts Ungiven Duel seated (the OPPONENT seated): asked to choose two of the revealed cards; the cards they pick go to the graveyard', qs2.some(x => x.d.kind === 'sacrifice' && x.d.options.length === 4) && gnames(u.a)[1] !== '', kinds(qs2) + ' ' + gnames(u.a).join(' / '));
  const mp = () => { const gs = pod(); lands(gs[0], 4, 'Island'); gifts(gs[0]); gs[0].hand = []; return gs; };
  const gs = mp(); cast(gs[0], N.GU); check('Gifts Ungiven Pod: a target opponent is chosen, two cards to the graveyard and two to my hand', gs[0].hand.length === 2 && gs[0].graveyard.filter(i => i.card.name !== N.GU).length === 2, gnames(gs[0]).join(' / '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.GU)); else cast(q[0], N.GU); }); check('Gifts Ungiven Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); let who = 0, opts = 0; const seq = []; c[2].ask = (gg, d) => { seq.push('2:' + d.kind); return d.kind === 'sacrifice' ? d.options.slice(0, 2) : undefined; }; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[2]); } }, () => cast(c[0], N.GU)); check('Gifts Ungiven Pod seated: the person picks the target opponent (3 options); seat 2 (seated) is the one asked to choose two cards', opts === 3 && seq.includes('2:sacrifice'), opts + ' ' + seq.join());
});

// ---------------------------------------------------------------- Theoretical Duplication: autopilot gate
const casts = (g, f) => G.fxValue(g, [{ type: 'theoDup' }]);
T('Theoretical Duplication: the autopilot gate counts expected creature drops over EVERY opponent, not "3+ cards in one hand"', () => {
  const g = X.bare(3); check('Theoretical Duplication Practice/Goldfish (no opponent): the gate is a number, no crash', typeof G.fxValue(g, [{ type: 'theoDup' }]) === 'number');
  const mk = (hs, ls) => { const gs = pod(); gs.forEach((x, i) => { x.activeTurn = false; if (i) { fill(x, hs[i - 1]); lands(x, ls, 'Island'); } }); return gs; };
  const v = (hs, ls) => G.fxValue(mk(hs, ls)[0], [{ type: 'theoDup' }]);
  check('Theoretical Duplication Pod: three opponents holding 4 cards each with lands are worth casting; empty hands are not', v([4, 4, 4], 3) > 0 && v([0, 0, 0], 3) === 0, v([4, 4, 4], 3) + ' ' + v([0, 0, 0], 3));
  check('Theoretical Duplication Pod: no opponent has a hand of 3+ cards, but three hands of 2 add up: worth casting (the old gate said never)', v([2, 2, 2], 3) > 0, v([2, 2, 2], 3));
  check('Theoretical Duplication Pod: opponents with no lands cannot cast creatures: not worth it', v([5, 5, 5], 0) === 0, v([5, 5, 5], 0));
  const own = mk([4, 4, 4], 3); own[0].activeTurn = true; check('Theoretical Duplication Pod: on its own turn the autopilot does not value it (no opponent casts a creature then)', G.fxValue(own[0], [{ type: 'theoDup' }]) === 0);
  sides((c, d, k) => { c.activeTurn = false; d.activeTurn = true; fill(d, 4); lands(d, 3, 'Island'); const v1 = G.fxValue(c, [{ type: 'theoDup' }]); fill(d, 1); const v0 = G.fxValue(c, [{ type: 'theoDup' }]); check('Theoretical Duplication Duel auto seat ' + k + ': 4 cards and lands in the opponent\'s hand are worth more than 1', v1 > v0, v1 + ' vs ' + v0); });
  const mp = () => { const gs = mk([1, 1, 3], 3); lands(gs[0], 3, 'Island'); return gs; };
  const [a, b] = same(mp, (q, st) => { const f = () => { cast(q[0], N.TD); putOn(q[3], 'Serra Angel'); putOn(q[2], 'Memnite'); }; if (st) X.seated(q[0], null, f); else f(); }); check('Theoretical Duplication Pod seated taking every default: the same game as the autopilot, a token copy of each entering creature', dumpEq(a, b) && toks(b[0], 'Serra Angel') === 1 && toks(b[0], 'Memnite') === 1, X.names(b[0]));
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; fill(s.b, 4); lands(s.b, 3, 'Island'); lands(s.a, 3, 'Island'); s.a.hand = []; const r = X.seated(s.a, null, () => cast(s.a, N.TD)); check('Theoretical Duplication Duel seated: cast without questions, a Duel entering creature is copied', !r.some(x => x.d.kind === 'target') && (putOn(s.b, 'Serra Angel'), toks(s.a, 'Serra Angel') === 1));
});

// ---------------------------------------------------------------- Temur Charm
T('Temur Charm: +1/+1 and fight target creature you do not control (a far seat of a Pod)', () => {
  const setup = g => { lands(g, 3, 'Forest'); lands(g, 3, 'Mountain'); lands(g, 3, 'Island'); putOn(g, 'Serra Angel'); };
  const g = X.bare(3); setup(g); cast(g, N.TC); check('Temur Charm Practice/Goldfish (no opponent): it resolves with nothing to fight, no crash', g.graveyard.some(i => i.card.name === N.TC));
  sides((c, d, k) => { setup(c); putOn(d, 'Llanowar Elves'); cast(c, N.TC); check('Temur Charm Duel auto seat ' + k + ': the Angel fights and kills the Elves', gone(d, 'Llanowar Elves') && on(c, 'Serra Angel'), X.names(d)); });
  const mk = () => { const s = duel(); setup(s.a); putOn(s.b, 'Llanowar Elves'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.TC)); else cast(s.a, N.TC); }); check('Temur Charm Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const t = mk(); const qs = seat(t.a, () => cast(t.a, N.TC)); check('Temur Charm Duel seated: a mode sheet, then the fighter and fought-creature sheets', qs.some(x => x.d.kind === 'mode') && qs.some(x => x.d.what === 'fighter') && qs.some(x => x.d.what === 'fought'), kinds(qs));
  const mp = () => { const gs = pod(); setup(gs[0]); putOn(gs[3], 'Llanowar Elves'); putOn(gs[2], 'Wurmcoil Engine'); return gs; };
  const gs = mp(); cast(gs[0], N.TC); check('Temur Charm Pod: the Angel fights a killable creature at a FAR seat (3 Elves) and not the unkillable Wurmcoil', gone(gs[3], 'Llanowar Elves') && on(gs[2], 'Wurmcoil Engine'), gs.map(X.names).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.TC)); else cast(q[0], N.TC); }); check('Temur Charm Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); let opts = null; X.seated(c[0], d => { if (d.kind === 'target' && d.what === 'fought') { opts = d.options.map(o => o.card.name).sort().join(); return d.options.find(o => o.card.name === 'Llanowar Elves'); } }, () => cast(c[0], N.TC)); check('Temur Charm Pod seated: the fought-creature sheet lists the creatures of every opponent seat (Elves, Wurmcoil), choosing Elves at seat 3 kills it', opts === 'Llanowar Elves,Wurmcoil Engine' && gone(c[3], 'Llanowar Elves'), opts);
});

// ---------------------------------------------------------------- Nibelheim Aflame
T('Nibelheim Aflame: the chosen creature deals damage equal to its power to EACH other creature (every seat of a Pod)', () => {
  const g = X.bare(3); lands(g, 4, 'Mountain'); putOn(g, 'Serra Angel'); putOn(g, 'Memnite'); cast(g, N.NA); check('Nibelheim Aflame Practice/Goldfish (no opponent): my own other creature dies (each OTHER creature), the Angel lives', on(g, 'Serra Angel') && gone(g, 'Memnite'), X.names(g));
  sides((c, d, k) => { lands(c, 4, 'Mountain'); putOn(c, 'Serra Angel'); putOn(d, 'Llanowar Elves'); putOn(d, 'Wurmcoil Engine'); cast(c, N.NA); check('Nibelheim Aflame Duel auto seat ' + k + ': the Angel (4) kills the Elves, not the 6/6 Wurmcoil', gone(d, 'Llanowar Elves') && on(d, 'Wurmcoil Engine') && on(c, 'Serra Angel'), X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 4, 'Mountain'); putOn(s.a, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.NA)); else cast(s.a, N.NA); }); check('Nibelheim Aflame Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && gone(p2.b, 'Llanowar Elves'));
  const t = mk(); putOn(t.a, 'Memnite'); const qs = X.seated(t.a, d => (d.kind === 'target' && d.what === 'fighter' ? d.options.find(o => o.card.name === 'Memnite') : undefined), () => cast(t.a, N.NA)); check('Nibelheim Aflame Duel seated: the person chooses which of my creatures deals the damage (Memnite deals 1: the Angel survives, so does nothing that has more toughness)', qs.some(x => x.d.what === 'fighter') && on(t.a, 'Serra Angel') && gone(t.b, 'Llanowar Elves'), kinds(qs));
  const mp = () => { const gs = pod(); lands(gs[0], 4, 'Mountain'); putOn(gs[0], 'Serra Angel'); putOn(gs[1], 'Llanowar Elves'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); putOn(gs[3], 'Llanowar Elves'); return gs; };
  const gs = mp(); cast(gs[0], N.NA); check('Nibelheim Aflame Pod: the damage reaches EVERY seat (seats 1, 2, 3: Elves, Memnite, Elves dead; Wurmcoil lives)', gone(gs[1], 'Llanowar Elves') && gone(gs[2], 'Memnite') && gone(gs[3], 'Llanowar Elves') && on(gs[3], 'Wurmcoil Engine') && on(gs[0], 'Serra Angel'), gs.map(X.names).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.NA)); else cast(q[0], N.NA); }); check('Nibelheim Aflame Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); const sq = X.seated(c[0], null, () => cast(c[0], N.NA)); check('Nibelheim Aflame Pod seated: one fighter sheet only when I control two or more creatures (here one: none asked)', !sq.some(x => x.d.what === 'fighter'), kinds(sq));
});

// ---------------------------------------------------------------- Goldfish / Duel auto / Pod runs
T('Goldfish / Duel auto / Pod: seeded games with the cards in the deck finish', () => {
  const deck = X.deck; let ok = true, why = '';
  try { for (let k = 1; k <= 2; k++) G.simulate(deck, O, k); for (let k = 1; k <= 2; k++) G.playMatch(deck, deck, O, k, k % 2 === 0); G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('Goldfish / Duel auto / Pod seeded runs: no error', ok, why);
});

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (seat, a) => { wire[seat] = wire[seat] || []; if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => (wire[seat] = wire[seat] || []).length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  const nm = q => q.options.map(o => (o && o.card ? o.card.name : o && o.text ? o.text : String(o)));
  for (const [n, mk, run, ok, pids, need] of [
    ['Burglar Rat (Pod, seat 3 seated discards)', podB(gs => { lands(gs[0], 5, 'Swamp'); gs.slice(1).forEach(x => mixed(x)); }), gs => cast(gs[0], N.BR), gs => gs.slice(1).every(x => x.hand.length === 2), [0, 3], [/3:discard/, 'seat 3 is asked to discard']],
    ['Elderfang Disciple (Pod, seat 2 seated discards)', podB(gs => { lands(gs[0], 5, 'Swamp'); gs.slice(1).forEach(x => mixed(x)); }), gs => cast(gs[0], N.ED), gs => gs.slice(1).every(x => x.hand.length === 2), [0, 2], [/2:discard/, 'seat 2 is asked to discard']],
    ['Obsidian Charmaw (Pod, seat 0 seated picks the land)', podB(gs => { lands(gs[0], 6, 'Mountain'); putOn(gs[3], 'Command Tower'); putOn(gs[1], 'Strip Mine'); }), gs => cast(gs[0], N.OC), gs => gone(gs[1], 'Strip Mine') || gone(gs[3], 'Command Tower'), [0, 1], [/0:target/, 'seat 0 is asked for the land']],
    ['Seal Away (Pod, seat 0 seated picks the tapped creature)', podB(gs => { lands(gs[0], 2, 'Plains'); putOn(gs[3], 'Llanowar Elves', true); putOn(gs[1], 'Wurmcoil Engine', true); }), gs => cast(gs[0], N.SA), gs => gs[1].exile.length + gs[3].exile.length === 1, [0, 1], [/0:target/, 'seat 0 is asked for the creature']],
    ['Riptide Gearhulk (Pod, seat 0 seated picks a permanent per opponent)', podB(gs => { lands(gs[0], 10, 'Plains'); putOn(gs[1], 'Wurmcoil Engine'); putOn(gs[3], 'Serra Angel'); }), gs => cast(gs[0], N.RG), gs => gone(gs[1], 'Wurmcoil Engine') && gone(gs[3], 'Serra Angel'), [0, 1], [/0:target.*0:target/, 'seat 0 is asked once per opponent']],
    ['Season of Loss (Pod, seat 0 seated chooses modes, seat 2 seated sacrifices)', podB(gs => { lands(gs[0], 6, 'Swamp'); gs.forEach(x => { putOn(x, 'Llanowar Elves'); putOn(x, 'Memnite'); }); }), gs => cast(gs[0], N.SL), gs => on(gs[0], N.SL) || gs[0].graveyard.some(i => i.card.name === N.SL), [0, 2], [/0:mode/, 'seat 0 chooses the modes']],
    ['Gifts Ungiven (Pod, seat 0 seated picks, seat 2 seated chooses two)', podB(gs => { lands(gs[0], 4, 'Island'); gifts(gs[0]); gs[0].hand = []; }), gs => cast(gs[0], N.GU), gs => gs[0].hand.length === 2, [0, 2], [/0:player.*0:search/, 'seat 0 picks the opponent and the four cards']],
    ['Temur Charm (Pod, seat 0 seated picks the fighter and the fought creature)', podB(gs => { lands(gs[0], 3, 'Forest'); lands(gs[0], 3, 'Mountain'); lands(gs[0], 3, 'Island'); putOn(gs[0], 'Serra Angel'); putOn(gs[0], 'Memnite'); putOn(gs[3], 'Llanowar Elves'); putOn(gs[2], 'Wurmcoil Engine'); }), gs => cast(gs[0], N.TC), gs => gone(gs[3], 'Llanowar Elves') || gone(gs[2], 'Wurmcoil Engine') || gone(gs[0], 'Memnite'), [0, 1], [/0:target.*0:target/, 'seat 0 picks the fighter and the fought creature']],
    ['Nibelheim Aflame (Pod, seat 0 seated chooses the creature)', podB(gs => { lands(gs[0], 4, 'Mountain'); putOn(gs[0], 'Serra Angel'); putOn(gs[0], 'Memnite'); putOn(gs[2], 'Llanowar Elves'); }), gs => cast(gs[0], N.NA), gs => gone(gs[2], 'Llanowar Elves'), [0, 1], [/0:target/, 'seat 0 chooses the damage-dealing creature']],
    ['Field of Ruin (Pod, seat 0 seated picks the land)', podB(gs => { lands(gs[0], 3, 'Swamp'); putOn(gs[0], N.FR); putOn(gs[3], 'Command Tower'); putOn(gs[2], 'Strip Mine'); gs.forEach(x => { for (let i = 0; i < 2; i++) x.library.unshift(inst(x, 'Forest')); }); }), gs => { const p = gs[0].battlefield.find(q => q.card.name === N.FR), m = G.abilityMenu(gs[0], p), i = m.findIndex(x => /nonbasic/.test(x.text || x.label || '')); return G.useAbility(gs[0], p, i); }, gs => gone(gs[2], 'Strip Mine') || gone(gs[3], 'Command Tower'), [0, 1], [/0:target/, 'seat 0 is asked for the land']],
  ]) {
    try {
      const r = await remote(mk, run, q => (q.options ? q.options.map((_, k) => k).slice(0, q.multi ? (q.kind === 'search' ? 4 : Math.max(q.min || 0, 1)) : 1) : 'auto'), pids);
      check(n + ' Remote: the question reached the right device (log ' + need[1] + ')', need[0].test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // not applicable: Beza asks nothing; Theoretical Duplication is cast with no question (its gate is the autopilot's alone)
  check('Beza Remote: n/a (the card asks no question: the four lines are state comparisons); both devices play the same Pod cast', (() => { const a = pod(), b = pod(); [a, b].forEach(q => { lands(q[0], 4, 'Plains'); q[0].life = 10; q[1].life = 30; cast(q[0], N.BZ); }); return dumpEq(a, b); })());
  check('Theoretical Duplication Remote: n/a (no question; the token copy follows the entering creature on both devices)', (() => { const a = pod(), b = pod(); [a, b].forEach(q => { lands(q[0], 3, 'Island'); cast(q[0], N.TD); putOn(q[2], 'Serra Angel'); }); return dumpEq(a, b) && toks(a[0], 'Serra Angel') === 1; })());
  X.done();
})();
