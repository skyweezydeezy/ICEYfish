// NL-UW (TEACH): neutral-queue lines U-V-W, oracle-probe leftovers, Geometer's Arthropod (look at the top X), Harmonized Trio, Dermotaxi.
const X = require('./ct51-lib.js')(['Ugin, the Ineffable', "Ugin's Binding", 'Vandalblast', 'Vivien Reid', 'Vorinclex, Monstrous Raider', 'Valorous Stance', 'Venser, Shaper Savant', 'Wan Shi Tong, Librarian', 'Wandering Archaic // Explore the Vastlands', 'Wash Away', 'Wild Magic Surge', 'Winds of Abandon', 'World Breaker', 'Mind Stone', 'Counterspell', 'Llanowar Elves', 'Rampant Growth', 'Gitaxian Probe', 'Wurmcoil Engine', "Geometer's Arthropod", 'Fireball', 'Gitaxian Probe', 'Opt', 'The One Ring', 'Etali, Primal Conqueror // Etali, Primal Sickness', 'Ugin, Eye of the Storms', 'Harmonized Trio // Brainstorm', 'Dermotaxi', 'Grave Titan', 'Doom Blade', 'Lightning Bolt']);
const { G, D, check, inst, putOn, lands, T, duel, bare, cast, inHand, inGy, inEx, has, names, seated } = X;
const lo = (g, p) => G.loyaltyState(g, p).list;
const loyal = (g, n, re, loy) => { const l = putOn(g, n); l.loyalty = loy || 6; const i = lo(g, l).findIndex(x => re.test(x.label)); return { l, i }; };

T("Geometer's Arthropod: casting a spell with {X} looks at the top X cards and puts one into the hand", () => {
  const g = bare(); lands(g, 6, 'Mountain'); putOn(g, "Geometer's Arthropod");
  g.library.length = 0; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Plains')); g.library[2] = inst(g, 'Grave Titan');
  const lib0 = g.library.length, h0 = g.hand.length;
  const i = inst(g, 'Fireball'); g.hand.push(i); G.setOracleLog && G.setOracleLog(true);
  i.extraX = 2;          // X = 3: the Grave Titan third from the top is within reach
  const ev = G.castCard(g, i, true) || []; G.flushLeaves && G.flushLeaves(g, ev);
  check('exactly one card of the top three went to the hand (library lost one, never NaN)', g.library.length === lib0 - 1, 'lib ' + lib0 + '->' + g.library.length);
  check('the best of the three (Grave Titan) is the card taken', inHand(g, 'Grave Titan'), g.hand.map(x => x.card.name).join());
  check('the rest went to the bottom', g.library.slice(-2).every(x => x.card.name === 'Plains'));
});
// ---- part 1: neutral-queue lines U, V, W (each played in a duel)
const mk = () => { const s = duel(); lands(s.a, 8, 'Island'); lands(s.a, 4, 'Plains'); lands(s.a, 4, 'Mountain'); lands(s.a, 4, 'Forest'); lands(s.a, 4, 'Swamp'); return s; };
T('Ugin, the Ineffable -3 destroys a coloured permanent and cannot hit a colourless one', () => {
  const s = mk(); const col = putOn(s.b, 'Serra Angel'), colorless = putOn(s.b, 'Wurmcoil Engine'); const { l, i } = loyal(s.a, 'Ugin, the Ineffable', /−3/, 6);
  check('-3 is usable', i >= 0 && lo(s.a, l)[i].ok, i); let opts = null;
  seated(s.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { G.useLoyalty(s.a, l, i); });
  check('Serra Angel destroyed', !has(s.b, col) && inGy(s.b, 'Serra Angel'), names(s.b));
  check('Wurmcoil Engine (colourless) was not offered', opts && !opts.includes('Wurmcoil Engine'), String(opts));
});
T("Ugin's Binding returns a nonland permanent I do not control to its owner's hand", () => {
  const s = mk(); const w = putOn(s.b, 'Wurmcoil Engine'); putOn(s.a, 'Memnite'); cast(s.a, "Ugin's Binding", true);
  check('Wurmcoil Engine is in their hand', inHand(s.b, 'Wurmcoil Engine') && !has(s.b, w), names(s.b));
  check('my Memnite stays', s.a.battlefield.some(p => p.card.name === 'Memnite'));
});
T("Ugin's Binding: casting a colourless 7+ spell exiles it from the graveyard and bounces every nonland permanent I do not control", () => {
  const s = mk(); const ub = inst(s.a, "Ugin's Binding"); s.a.graveyard.push(ub); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Wurmcoil Engine'); lands(s.b, 2, 'Swamp'); putOn(s.a, 'Memnite');
  const ev = cast(s.a, 'Ugin, the Ineffable', true).ev;   // MV 4: below 7, nothing happens
  check('a 4-MV colourless-ish spell does not trigger it', s.a.graveyard.includes(ub) && s.b.battlefield.filter(p => !p.asLand).length === 2, names(s.b));
  const big = inst(s.a, 'Wurmcoil Engine'); big.card = Object.assign({}, big.card, { type_line: big.card.type_line }); big.card.a = Object.assign({}, big.card.a, { mv: 7 });
  s.a.hand.push(big); G.castCard(s.a, big, true);
  check('with a MV 7 colourless spell: Binding exiled, their nonland permanents back in hand, lands stay', !s.a.graveyard.includes(ub) && s.a.exile.includes(ub) && s.b.battlefield.every(p => p.asLand) && inHand(s.b, 'Serra Angel') && inHand(s.b, 'Wurmcoil Engine'), names(s.b) + ' | exile ' + s.a.exile.length);
  check('my own Memnite stays', s.a.battlefield.some(p => p.card.name === 'Memnite'));
});
T('Vandalblast destroys only an artifact I do not control; overload destroys every one', () => {
  const s = mk(); const sol = putOn(s.b, 'Sol Ring'), mine = putOn(s.a, 'Mind Stone'); putOn(s.b, 'Serra Angel'); cast(s.a, 'Vandalblast', true);
  check('their Sol Ring is destroyed, my Mind Stone and their Angel stay', !has(s.b, sol) && inGy(s.b, 'Sol Ring') && has(s.a, mine) && s.b.battlefield.some(p => p.card.name === 'Serra Angel'), names(s.b));
  const s2 = mk(); const a1 = putOn(s2.b, 'Sol Ring'), a2 = putOn(s2.b, 'Wurmcoil Engine'), m2 = putOn(s2.a, 'Mind Stone'); const i = inst(s2.a, 'Vandalblast'); s2.a.hand.push(i);
  const c = G.castOptions ? G.castOptions(s2.a, i) : null; let ok = false; try { G.castCard(s2.a, i); ok = !has(s2.b, a1) && !has(s2.b, a2); } catch (e) { /* none */ }
  check('overload ({4}{R}) destroys every artifact I do not control (Sol Ring and Wurmcoil Engine), mine stays', ok && has(s2.a, m2), names(s2.b));
});
T('Vivien Reid -3 destroys an artifact, an enchantment or a creature with flying', () => {
  for (const [what, nm] of [['artifact', 'Sol Ring'], ['enchantment', 'Rhystic Study'], ['flier', 'Serra Angel']]) {
    const s = mk(); const t = putOn(s.b, nm), other = putOn(s.b, 'Memnite'); const { l, i } = loyal(s.a, 'Vivien Reid', /−3/, 5);
    seated(s.a, d => (d.kind === 'target' ? d.options.find(o => o.card.name === nm) : undefined), () => { G.useLoyalty(s.a, l, i); });
    check('Vivien Reid -3 destroys the ' + what + ' (' + nm + ')', !has(s.b, t) && has(s.b, other), names(s.b));
  }
  const s = mk(); putOn(s.b, 'Llanowar Elves'); const { l, i } = loyal(s.a, 'Vivien Reid', /−3/, 5); let opts = []; seated(s.a, d => { if (d.kind === 'target') opts = d.options.map(o => o.card.name); }, () => { G.useLoyalty(s.a, l, i); });
  check('a plain ground creature is not a legal target', !opts.includes('Llanowar Elves'), String(opts));
});
T('Valorous Stance: destroys a creature with toughness 4+ only, or gives my creature indestructible', () => {
  const s = mk(); const big = putOn(s.b, 'Wurmcoil Engine'), small = putOn(s.b, 'Memnite'); let opts = []; const i = inst(s.a, 'Valorous Stance'); s.a.hand.push(i);
  seated(s.a, d => { if (d.kind === 'mode') { opts = d.options.map(o => (o.mode || []).map(f => f.type).join('+')); return [d.options.find(o => o.mode && o.mode.some(f => f.type === 'removal')) || d.options[1]]; } if (d.kind === 'target') return d.options.find(o => o.card.name === 'Wurmcoil Engine'); }, () => { G.castCard(s.a, i, true); });
  check('Wurmcoil Engine (toughness 6) destroyed; Memnite stays', !has(s.b, big) && has(s.b, small), names(s.b) + ' modes ' + opts.join('/'));
  const s2 = mk(); putOn(s2.b, 'Memnite'); const mine = putOn(s2.a, 'Serra Angel'); const j = inst(s2.a, 'Valorous Stance'); s2.a.hand.push(j);
  seated(s2.a, d => { if (d.kind === 'mode') return [d.options.find(o => o.mode && o.mode.some(f => f.type === 'pumpOne')) || d.options[0]]; if (d.kind === 'target') return d.options.find(o => o.card.name === 'Serra Angel'); }, () => { G.castCard(s2.a, j, true); });
  check('my Serra Angel is indestructible this turn', !!(mine.eotKw || (G.hasKeyword && G.hasKeyword(s2.a, mine, 'indestructible'))), JSON.stringify(Object.keys(mine).filter(k => /indes|kw|eot/i.test(k))));
});
T('Venser, Shaper Savant returns a target permanent to its owner\'s hand', () => {
  const s = mk(); const w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Venser, Shaper Savant', true);
  check('their Wurmcoil Engine is back in hand', inHand(s.b, 'Wurmcoil Engine') && !has(s.b, w), names(s.b));
});
T('Wash Away, cleaved ({1}{U}{U}), counters a spell cast from the hand (a person and the autopilot)', () => {
  for (const mode of ['person', 'auto']) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Island'); lands(s.b, 3, 'Island'); const c = inst(s.b, 'Wash Away'); s.b.hand.push(c); if (mode === 'person') D.seat(s.b);
    const i = inst(s.a, 'Rhystic Study'); s.a.hand.push(i);
    D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => (q.kind === 'counter' ? q.options.findIndex(x => x.name === 'Wash Away') : undefined));
    check(mode + ': Rhystic Study (from the hand) is countered by the cleaved Wash Away', !s.a.battlefield.some(p => p.card.name === 'Rhystic Study') && inGy(s.a, 'Rhystic Study') && inGy(s.b, 'Wash Away'), names(s.a));
  }
});
const board = s => { putOn(s.b, 'Serra Angel'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Sol Ring'); };
T('Vorinclex, Monstrous Raider: my counters are doubled, an opponent\'s are halved (rounded down)', () => {
  const s = mk(); putOn(s.a, 'Vorinclex, Monstrous Raider'); const mine = putOn(s.a, 'Memnite'), theirs = putOn(s.b, 'Memnite');
  G.addCounters(s.a, mine, '+1/+1', 3, [], null); G.addCounters(s.b, theirs, '+1/+1', 5, [], null);
  const n = p => p.counters || 0;
  check('I put 3: 6 counters', n(mine) === 6, JSON.stringify(mine.counters || mine.other));
  check('they put 5: 2 counters (half, rounded down)', n(theirs) === 2, JSON.stringify(theirs.counters || theirs.other));
  G.addCounters(s.b, theirs, '+1/+1', 1, [], null); check('they put 1: 0 more counters', n(theirs) === 2, n(theirs));
});
T('Wan Shi Tong, Librarian: an opponent searching their library gives it a +1/+1 counter and draws me a card', () => {
  const s = mk(); const w = putOn(s.a, 'Wan Shi Tong, Librarian'); lands(s.b, 2, 'Forest'); s.b.library.unshift(inst(s.b, 'Forest')); s.a.library.unshift(inst(s.a, 'Plains'));
  const h0 = s.a.hand.length, c0 = w.counters || 0; cast(s.b, 'Rampant Growth', true);
  check('it got a +1/+1 counter', (w.counters || 0) === c0 + 1, w.counters);
  check('I drew a card', s.a.hand.length === h0 + 1, h0 + '->' + s.a.hand.length);
});
T('Wan Shi Tong, Librarian enters with X counters and draws half X (rounded down)', () => {
  const s = mk(); const h0 = s.a.hand.length; const wi = inst(s.a, 'Wan Shi Tong, Librarian'); wi.extraX = 3; s.a.hand.push(wi); h0 + 0; G.castCard(s.a, wi, true); const p = s.a.battlefield.find(q => q.card.name === 'Wan Shi Tong, Librarian');
  check('it entered', !!p, names(s.a)); const n = p.counters || 0; check('X counters and half X cards (X=' + n + ')', n === 4 && s.a.hand.length === h0 + 2, n + ' / hand ' + h0 + '->' + s.a.hand.length);
});
// Wandering Archaic (pay {2} or they copy it): already proven in tests/engine/stack-cards.test.js ('Wandering Archaic: pay {2} or they copy it', 'Wandering Archaic, people')
T('Wild Magic Surge: destroys a permanent; its controller reveals until a permanent card sharing a card type and puts it onto the battlefield', () => {
  const s = mk(); const w = putOn(s.b, 'Wurmcoil Engine'); s.b.library.length = 0; for (let k = 0; k < 6; k++) s.b.library.push(inst(s.b, 'Island')); s.b.library.splice(3, 0, inst(s.b, 'Serra Angel'), inst(s.b, 'Sol Ring')); s.b.library.splice(1, 0, inst(s.b, 'Lightning Bolt'));
  cast(s.a, 'Wild Magic Surge', true); const nm = names(s.b);
  check('Wurmcoil Engine is destroyed', !has(s.b, w) && inGy(s.b, 'Wurmcoil Engine'), nm);
  check('a permanent card sharing a type (Serra Angel is a creature; Wurmcoil Engine is an artifact creature) entered under their control', s.b.battlefield.some(p => p.card.name === 'Serra Angel') || s.b.battlefield.some(p => p.card.name === 'Sol Ring'), nm);
  check('the revealed non-matching cards (Lightning Bolt, lands) went to the bottom of the library, not lost', s.b.library.some(i => i.card.name === 'Lightning Bolt'), s.b.library.map(i => i.card.name).join());
});
T('Winds of Abandon: exiles a creature I do not control; its controller searches for a basic land onto the battlefield tapped', () => {
  const s = mk(); const w = putOn(s.b, 'Serra Angel'); s.b.library.unshift(inst(s.b, 'Island')); const l0 = s.b.battlefield.filter(p => p.asLand).length; cast(s.a, 'Winds of Abandon', true);
  check('Serra Angel exiled', !has(s.b, w) && inEx(s.b, 'Serra Angel'), names(s.b));
  check('they got a tapped basic land', s.b.battlefield.filter(p => p.asLand).length === l0 + 1 && s.b.battlefield.filter(p => p.asLand).pop().tapped, s.b.battlefield.filter(p => p.asLand).length + ' vs ' + l0);
  const s2 = mk(); const c1 = putOn(s2.b, 'Serra Angel'), c2 = putOn(s2.b, 'Wurmcoil Engine'), mine = putOn(s2.a, 'Grave Titan'); const L0 = s2.b.battlefield.filter(p => p.asLand).length; const i = inst(s2.a, 'Winds of Abandon'); s2.a.hand.push(i); G.castCard(s2.a, i);
  check('overloaded ({4}{W}{W}): every creature I do not control is exiled, mine stays, they search once per creature', !has(s2.b, c1) && !has(s2.b, c2) && has(s2.a, mine) && s2.b.battlefield.filter(p => p.asLand).length === L0 + 2, names(s2.b));
});
T('World Breaker: casting it exiles a target artifact, enchantment or land', () => {
  const s = mk(); const sol = putOn(s.b, 'Sol Ring'); putOn(s.b, 'Serra Angel'); cast(s.a, 'World Breaker', true);
  check('their Sol Ring is exiled by the cast trigger', !has(s.b, sol) && inEx(s.b, 'Sol Ring'), names(s.b));
  const s2 = mk(); const ang = putOn(s2.b, 'Serra Angel'); const ld = putOn(s2.b, 'Forest'); let opts = []; seated(s2.a, d => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Forest'); } }, () => { cast(s2.a, 'World Breaker', true); });
  check('a land is a legal target and the creature is not', opts.includes('Forest') && !opts.includes('Serra Angel'), String(opts)); check('a person chose their Forest: it is exiled, the Angel stays', has(s2.b, ang) && !has(s2.b, ld) && inEx(s2.b, 'Forest'), names(s2.b));
});
T('Valorous Stance cannot target a creature with toughness 3 or less (destroy mode)', () => {
  const s = mk(); putOn(s.b, 'Memnite'); putOn(s.b, 'Serra Angel'); let opts = []; const i = inst(s.a, 'Valorous Stance'); s.a.hand.push(i);
  seated(s.a, d => { if (d.kind === 'mode') return [d.options.find(o => o.mode && o.mode.some(f => f.type === 'removal')) || d.options[1]]; if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options[0]; } }, () => { G.castCard(s.a, i, true); });
  check('only toughness 4+ is offered: no Memnite (0 toughness... 1/1) and no Serra Angel (4 toughness) is allowed, the Angel is', !opts.includes('Memnite'), String(opts));
});
// ---- part 2: oracle-probe leftovers
T('Gitaxian Probe: looks at the opponent\'s hand (the log names the cards) and draws', () => {
  const s = mk(); s.b.hand.length = 0; s.b.hand.push(inst(s.b, 'Counterspell'), inst(s.b, 'Wurmcoil Engine')); G.setOracleLog(true);
  const h0 = s.a.hand.length; const r = cast(s.a, 'Gitaxian Probe', true); const txt = r.ev.map(e => e.text || '').join('|');
  check('the log names their hand: Counterspell, Wurmcoil Engine', /looks at the opponent's hand: Counterspell, Wurmcoil Engine/.test(txt), txt.slice(0, 260));
  check('the Oracle line is logged as applied', r.ev.some(e => e.type === 'oracle' && /^Look at target player/.test(e.line) && e.applied), JSON.stringify(r.ev.filter(e => e.type === 'oracle').map(e => e.line + '=>' + e.applied)));
  check('and I drew a card', s.a.hand.length === h0 + 1, h0 + '->' + s.a.hand.length);
});
T('Opt: the Oracle log names "Scry 1." as applied (probe fix: an exact short line counts) and the scry happens', () => {
  const s = mk(); G.setOracleLog(true); s.a.library.unshift(inst(s.a, 'Plains')); const r = cast(s.a, 'Opt', true);
  check('Scry 1. is an applied oracle event', r.ev.some(e => e.type === 'oracle' && e.line === 'Scry 1.' && e.applied), JSON.stringify(r.ev.filter(e => e.type === 'oracle').map(e => e.line)));
  check('a Scry note is in the log', r.ev.some(e => /^Scry:/.test(e.text || '')), r.ev.map(e => e.text || '').join('|').slice(0, 200));
});
T('The One Ring: cast, I have protection from everything (the opponent\'s burn does nothing) until my next turn; the Oracle line is logged', () => {
  const s = mk(); G.setOracleLog(true); const i = inst(s.a, 'The One Ring'); s.a.hand.push(i); const ev = G.castCard(s.a, i) || [];
  check('the Oracle log names the line as applied', ev.some(e => e.type === 'oracle' && /protection from everything/.test(e.line) && e.applied), JSON.stringify(ev.filter(e => e.type === 'oracle').map(e => e.line)));
  check('I have protection from everything', s.a.protAll === true);
  s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 2, 'Mountain'); const l0 = s.a.life; cast(s.b, 'Lightning Bolt', true);
  check('their Lightning Bolt at me does no damage (life ' + l0 + ')', s.a.life === l0, s.a.life);
  G.beginTurn(s.a); check('protection ends at the beginning of my next turn', !s.a.protAll, s.a.protAll);
  const s2 = mk(); const j = inst(s2.a, 'The One Ring'); j.card = j.card; s2.a.hand.push(j); G.castCard(s2.a, j, true); check('(sanity) a forced cast still enters it', s2.a.battlefield.some(p => p.card.name === 'The One Ring'));
});
T('Etali, Primal Conqueror: each player exiles until a nonland card; I cast those nonland cards free (both players\' cards; lands stay exiled); a person is asked', () => {
  for (const mode of ['auto', 'person']) {
    const s = mk(); for (const o of [s.a, s.b]) { o.library.length = 0; for (const n of ['Mountain', 'Lightning Bolt', 'Grave Titan', 'Island', 'Sol Ring']) o.library.push(inst(o, n)); }
    const qs = []; const i = inst(s.a, 'Etali, Primal Conqueror // Etali, Primal Sickness'); s.a.hand.push(i); const l0 = s.b.life;
    let ev; if (mode === 'person') seated(s.a, d => { qs.push(d.kind); }, () => { ev = G.castCard(s.a, i, true) || []; }); else ev = G.castCard(s.a, i, true) || [];
    const txt = ev.map(e => e.text || '').join('|');
    check(mode + ': both Lightning Bolts (mine and theirs) were cast free: 6 damage to the opponent', s.b.life === l0 - 6 || (s.b.life < l0 && (txt.match(/Lightning Bolt for free/g) || []).length === 2), 'life ' + l0 + '->' + s.b.life + ' ' + txt.slice(0, 160));
    check(mode + ': the exiled Mountains (lands) are not cast and stay exiled', inEx(s.a, 'Mountain') && inEx(s.b, 'Mountain'), s.a.exile.map(x => x.card.name) + '/' + s.b.exile.map(x => x.card.name));
    if (mode === 'person') check('a seated person is asked (the spells are theirs to choose)', qs.length > 0, qs.join());
  }
});
T('Ugin, Eye of the Storms -11: every colourless nonland card is exiled and cast free this turn; -11 is usable only at 11 loyalty', () => {
  const s = mk(); s.a.library.length = 0; for (const n of ['Plains', 'Sol Ring', 'Wurmcoil Engine', 'Serra Angel', 'Mind Stone', 'Island']) s.a.library.push(inst(s.a, n));
  const { l, i } = loyal(s.a, 'Ugin, Eye of the Storms', /−11/, 10); check('-11 is not usable at 10 loyalty', i >= 0 && !lo(s.a, l)[i].ok);
  l.loyalty = 11; check('usable at 11', lo(s.a, l)[i].ok); const ev = G.useLoyalty(s.a, l, i) || [];
  const bf = s.a.battlefield.map(p => p.card.name);
  check('Sol Ring, Wurmcoil Engine and Mind Stone were cast without paying', ['Sol Ring', 'Wurmcoil Engine', 'Mind Stone'].every(n => bf.includes(n)), bf.join());
  check('Serra Angel (coloured) was left in the library, nothing colourless is left exiled', !bf.includes('Serra Angel') && s.a.library.some(x => x.card.name === 'Serra Angel') && !s.a.exile.some(x => x.card.name === 'Sol Ring'), 'exile ' + s.a.exile.map(x => x.card.name));
  const s2 = mk(); s2.a.library.length = 0; for (const n of ['Sol Ring', 'Wurmcoil Engine', 'Island']) s2.a.library.push(inst(s2.a, n)); const u2 = loyal(s2.a, 'Ugin, Eye of the Storms', /−11/, 11); const asked = [];
  seated(s2.a, d => { asked.push(d.kind); return d.kind === 'may' || d.kind === 'protect' ? (d.options && d.options[1] ? d.options[1] : false) : undefined; }, () => { G.useLoyalty(s2.a, u2.l, u2.i); });
  check('a seated person is asked for each card (declining leaves it exiled)', asked.length >= 2, asked.join());
});
// ---- part 4: Harmonized Trio ("prepared")
T('Harmonized Trio: {T}, tap two untapped creatures: it becomes prepared; then a copy of Brainstorm can be cast (draw three, put two back); it unprepares', () => {
  const s = mk(); const trio = putOn(s.a, 'Harmonized Trio // Brainstorm'), c1 = putOn(s.a, 'Memnite'), c2 = putOn(s.a, 'Llanowar Elves'); const c3 = putOn(s.a, 'Serra Angel');
  let m = G.abilityMenu(s.a, trio); const k = m.findIndex(x => /prepared/i.test(x.label));
  check('the prepare ability is on the menu and usable', k >= 0 && m[k].ok, JSON.stringify(m.map(x => x.label + ':' + x.ok + ':' + x.why)));
  check('no "cast a copy" entry before it is prepared', !m.some(x => /Cast a copy/.test(x.label)));
  let asked = []; seated(s.a, d => { asked.push(d.kind + ':' + (d.what || '')); return undefined; }, () => { G.useAbility(s.a, trio, k); });
  check('it is prepared and tapped, two other creatures tapped (a person chose them: default weakest)', trio.prepared === true && trio.tapped && [c1, c2, c3].filter(c => c.tapped).length === 2, [c1, c2, c3].map(c => c.tapped) + ' ' + trio.prepared + ' q ' + asked.join());
  m = G.abilityMenu(s.a, trio); const j = m.findIndex(x => /Cast a copy/.test(x.label)); check('now "Cast a copy of its spell" is on the menu', j >= 0 && m[j].ok, JSON.stringify(m.map(x => x.label)));
  s.a.hand.length = 0; s.a.library.length = 0; for (const n of ['Island', 'Plains', 'Sol Ring', 'Mind Stone', 'Forest']) s.a.library.push(inst(s.a, n));
  const qs = []; seated(s.a, d => { qs.push(d.kind + ':' + (d.what || '')); return undefined; }, () => { G.useAbility(s.a, trio, j); });
  check('Brainstorm resolved: drew three, put two back on top: 1 card in hand, library 5-3+2 = 4', s.a.hand.length === 1 && s.a.library.length === 4, 'hand ' + s.a.hand.length + ' lib ' + s.a.library.length + ' q ' + qs.join());
  check('a person was asked which two go back', qs.some(q => /arrange/.test(q)), qs.join());
  check('it is no longer prepared, and cannot be cast again', trio.prepared === false && !G.abilityMenu(s.a, trio).some(x => /Cast a copy/.test(x.label)));
});
T('Harmonized Trio: the autopilot prepares it after combat (holding a blocker back) and casts the Brainstorm copy next turn with spare mana', () => {
  const s = mk(); putOn(s.b, 'Grave Titan'); putOn(s.b, 'Wurmcoil Engine'); const trio = putOn(s.a, 'Harmonized Trio // Brainstorm'); for (let i = 0; i < 4; i++) putOn(s.a, 'Memnite');
  s.a.library.length = 0; for (let i = 0; i < 30; i++) s.a.library.push(inst(s.a, i % 2 ? 'Island' : 'Plains')); const log = [];
  for (let t = 0; t < 2; t++) log.push(...(G.playTurn(s.a) || []).map(e => e.text || ''));
  const txt = log.join('|');
  check('it became prepared after combat', /Harmonized Trio[^|]*becomes prepared/.test(txt), txt.slice(0, 200));
  check('and the next turn the autopilot cast the copy of its spell', /casts a copy of its prepared spell/.test(txt), txt.slice(0, 300));
});
// ---- part 4: Dermotaxi
T('Dermotaxi: imprints a creature card from a graveyard (a person chooses, either player\'s), then two tapped creatures make it a copy (and a Vehicle artifact) until end of turn', () => {
  const s = mk(); const mine = inst(s.a, 'Serra Angel'), theirs = inst(s.b, 'Grave Titan'); s.a.graveyard.push(mine); s.b.graveyard.push(theirs); const c1 = putOn(s.a, 'Memnite'), c2 = putOn(s.a, 'Llanowar Elves');
  let offered = []; const i = inst(s.a, 'Dermotaxi'); s.a.hand.push(i);
  seated(s.a, d => { if (d.kind === 'imprint') { offered = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Grave Titan'); } }, () => { G.castCard(s.a, i, true); });
  const dx = s.a.battlefield.find(p => p.card.name === 'Dermotaxi');
  check('both graveyards\' creature cards were offered', offered.includes('Serra Angel') && offered.includes('Grave Titan'), String(offered));
  check('Grave Titan is exiled from THEIR graveyard and imprinted; Serra Angel stays', !!dx && dx.imprinted && dx.imprinted.card.name === 'Grave Titan' && inEx(s.b, 'Grave Titan') && s.a.graveyard.includes(mine), dx && dx.imprinted && dx.imprinted.card.name);
  const m = G.abilityMenu(s.a, dx), k = m.findIndex(x => /copy of the exiled/.test(x.label)); check('the copy ability is usable (two untapped creatures)', k >= 0 && m[k].ok, JSON.stringify(m));
  G.useAbility(s.a, dx, k); G.settle && G.settle(s.a, []);
  check('Dermotaxi is now a copy of Grave Titan: a creature 6/6, still an artifact (Vehicle)', dx.card.name === 'Grave Titan' && G.toughnessOf(s.a, dx) === 6 && dx.card.a.isArtifact && /Vehicle/.test(dx.card.type_line) && /Creature/.test(dx.card.type_line), dx.card.name + ' ' + dx.card.type_line);
  check('the two creatures were tapped as the cost', c1.tapped && c2.tapped);
  check('as a copy it has the copied card\'s abilities, not Dermotaxi\'s (no second copy ability)', !G.abilityMenu(s.a, dx).some(x => /copy of the exiled/.test(x.label)));
  G.endTurn(s.a); check('at the end of turn it is Dermotaxi again (a plain artifact Vehicle, not a creature)', dx.card.name === 'Dermotaxi' && !/Creature/.test(dx.card.type_line), dx.card.name);
  check('the imprinted card is still exiled with it for next time', dx.imprinted && dx.imprinted.card.name === 'Grave Titan');
});
T('Dermotaxi (review #11): the imprint is mandatory, so the question offers no "Don\'t imprint"', () => {
  const s = mk(); s.a.graveyard.push(inst(s.a, 'Serra Angel')); s.b.graveyard.push(inst(s.b, 'Grave Titan')); const i = inst(s.a, 'Dermotaxi'); s.a.hand.push(i); let q0 = null;
  seated(s.a, (d, q) => { if (d.kind === 'imprint') q0 = q; }, () => { G.castCard(s.a, i, true); });
  check('the question was asked, not optional, no decline button', !!q0 && q0.optional === false && !q0.none, q0 && JSON.stringify({ o: q0.optional, n: q0.none }));
  const dx = s.a.battlefield.find(p => p.card.name === 'Dermotaxi'); check('a card is imprinted', !!(dx && dx.imprinted));
});
T('Dermotaxi: with nothing to imprint it says so; the ability stays unusable', () => {
  const s = mk(); s.a.graveyard.length = 0; s.b.graveyard.length = 0; cast(s.a, 'Dermotaxi', true); const dx = s.a.battlefield.find(p => p.card.name === 'Dermotaxi');
  const m = G.abilityMenu(s.a, dx).find(x => /copy of the exiled/.test(x.label)); check('"nothing is exiled with it"', m && !m.ok && /nothing is exiled/.test(m.why), JSON.stringify(m));
});
T('Dermotaxi: the autopilot imprints the best creature (an opponent\'s first) and attacks as the copy when it beats the two creatures it taps', () => {
  const s = mk(); s.b.life = 40; s.b.graveyard.push(inst(s.b, 'Grave Titan')); s.a.graveyard.push(inst(s.a, 'Memnite')); const ev0 = []; const pk = G.enterWithTriggers(s.a, inst(s.a, 'Dermotaxi'), {}, ev0); check('autopilot imprinted Grave Titan from their graveyard', pk.imprinted && pk.imprinted.card.name === 'Grave Titan', pk.imprinted && pk.imprinted.card.name);
  pk.enteredTurn = 1; putOn(s.a, 'Memnite'); putOn(s.a, 'Memnite'); const ev = G.playTurn(s.a) || []; const txt = ev.map(e => e.text || '').join('|');
  check('it became a copy of Grave Titan (log) after tapping two Memnites', /becomes a copy of Grave Titan until end of turn/.test(txt), txt.slice(0, 300));
});
X.done();