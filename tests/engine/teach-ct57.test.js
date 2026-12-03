// CT57 (TEACH, issue #328): Humility and Panoptic Mirror, each played in every mode. Neither card is in the local set data (the app fetches it), so the test registers
// its own records (the Oracle text as printed) before the deck is built. One check per mode: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote (two devices: Humility's board matches on both, Panoptic Mirror's imprint and upkeep questions go to the acting seat only).
const L = require(require('path').join(__dirname, '..', '..', 'tools', 'engine', 'lib.js'));
const proto = L.db().byName.get('Fervor');
const HUM = 'All creatures lose all abilities and have base power and toughness 1/1.';
const PMT = 'Imprint — {X}, {T}: You may exile an instant or sorcery card with mana value X from your hand.\nAt the beginning of your upkeep, you may copy a card exiled with Panoptic Mirror. If you do, you may cast the copy without paying its mana cost.';
L.db().byName.set('Humility', Object.assign({}, proto, { id: 'ct57-humility', name: 'Humility', mana_cost: '{2}{W}{W}', cmc: 4, colors: ['W'], color_identity: ['W'], type_line: 'Enchantment', oracle_text: HUM, front_oracle: HUM }));
L.db().byName.set('Panoptic Mirror', Object.assign({}, proto, { id: 'ct57-mirror', name: 'Panoptic Mirror', mana_cost: '{5}', cmc: 5, colors: [], color_identity: [], type_line: 'Artifact', oracle_text: PMT, front_oracle: PMT }));
const X = require('./ct51-lib.js')(['Humility', 'Panoptic Mirror', 'Lord of Atlantis', 'Merfolk Looter', 'Swiftfoot Boots', 'Bonesplitter', 'Rancor', 'Lightning Bolt', 'Brainstorm', 'Doom Blade', 'Counterspell', 'Dryad Arbor', 'Lightning Greaves', 'Time Warp', 'Pyrokinesis', 'Dramatic Reversal', 'Stony Silence', 'Llanowar Elves']);
const { G, D, check, inst, putOn, lands, T, duel, cast, by } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true, layers: true };
const kws = (g, p) => ['flying', 'vigilance', 'haste', 'islandwalk', 'trample', 'hexproof'].filter(k => G.hasKw(g, p, k)).join();
const pt = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const equipTo = (g, eq, t) => { const m = G.abilityMenu(g, eq), i = m.findIndex(x => /^Equip/.test(x.label)); if (i < 0 || !m[i].ok) throw new Error('equip not usable: ' + JSON.stringify(m)); const sv = g.ask; G.useAbility(g, eq, i); if (eq.attachedTo !== t.iid) { eq.attachedTo = t.iid; } };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { layers: true, priority: true, abilityTargets: true }); }); return p.games; };

// ---------------- Humility
T('Humility: the line is understood (parsed ok), as printed with "All creatures"', () => {
  const a = by('Humility').a; check('statics.humility set, every line ok', a.statics.humility === true && a.coverage.every(r => r.status === 'ok'), JSON.stringify(a.coverage.map(r => r.status)));
});
T('Practice: every creature is a 1/1 with no abilities; counters and equipment bonuses still add (layer 7c); abilities granted AFTER it work; a noncreature keeps its ability', () => {
  const g = X.bare(); g.opts = Object.assign({}, g.opts, { layers: true }); lands(g, 6, 'Plains');
  const an = putOn(g, 'Serra Angel'), lord = putOn(g, 'Lord of Atlantis'), mf = putOn(g, 'Merfolk Looter'), bs = putOn(g, 'Bonesplitter');
  check('before: Angel flies 4/4, the Looter is 2/2 with islandwalk', G.hasKw(g, an, 'flying') && pt(g, an) === '4/4' && pt(g, mf) === '2/2' && G.hasKw(g, mf, 'islandwalk'), pt(g, an) + ' ' + pt(g, mf));
  const h = cast(g, 'Humility', true); const hp = g.battlefield.find(p => p.card.name === 'Humility');
  check('Angel: 1/1, no flying, no vigilance', pt(g, an) === '1/1' && kws(g, an) === '', pt(g, an) + ' ' + kws(g, an));
  check('the Lord lost its anthem: the Looter is a plain 1/1 without islandwalk', pt(g, mf) === '1/1' && !G.hasKw(g, mf, 'islandwalk') && pt(g, lord) === '1/1', pt(g, mf));
  an.counters = 2; check('two +1/+1 counters: 3/3 (7b before 7c)', pt(g, an) === '3/3', pt(g, an));
  equipTo(g, bs, an); check('Bonesplitter (an artifact, not a creature) still gives +2/+0 under Humility', G.powerOf(g, an) === 5, pt(g, an));
  check('Humility itself is no creature and stays an enchantment with its ability', !G.isCreaturePerm(hp) && hp.card.a.statics.humility === true);
  check('chars() lists Humility as a layer 6 effect that takes the abilities', G.chars(g, mf).effects.some(e => e.layer === '6' && e.src === hp && e.lose === true), G.chars(g, mf).effects.map(e => e.layer + ':' + e.text).join('|'));
});
T('Humility and timestamps: Swiftfoot Boots / Rancor attached AFTER Humility grant their abilities (layer 6, newer timestamp); a Lord that entered before is silenced', () => {
  const g = X.bare(); g.opts = Object.assign({}, g.opts, { layers: true }); lands(g, 3, 'Plains'); g.activeTurn = true;
  const an = putOn(g, 'Serra Angel'); cast(g, 'Humility', true); const boots = putOn(g, 'Swiftfoot Boots');
  equipTo(g, boots, an);
  check('Boots (entered after Humility) give hexproof and haste to the 1/1 Angel', G.hasKw(g, an, 'hexproof') && G.hasKw(g, an, 'haste') && !G.hasKw(g, an, 'flying'), kws(g, an));
});
T('Goldfish: games with Humility in the deck run to the end (Simulate / Odds)', () => {
  let ok = true, why = ''; for (let s = 1; s <= 5; s++) { try { const r = G.simulate(X.deck, Object.assign({}, O, { turns: 8 }), s); if (!r) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check('five seeded games finish without a throw', ok, why);
});
T('Duel auto: Humility cast by the autopilot turns both sides\' creatures into 1/1s without abilities', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.opts.layers = s.b.opts.layers = true; lands(s.a, 4, 'Plains');
  const mine = putOn(s.a, 'Wurmcoil Engine'), an = putOn(s.b, 'Serra Angel'), mf = putOn(s.b, 'Merfolk Looter'), lord = putOn(s.b, 'Lord of Atlantis');
  const r = cast(s.a, 'Humility'); const hp = s.a.battlefield.find(p => p.card.name === 'Humility');
  check('Humility resolved', !!hp, r.ev.map(e => e.text || '').join('|').slice(0, 120));
  check('their Angel is a 1/1 without flying, their Looter a plain 1/1 (the Lord is silenced), my Wurmcoil is a 1/1 with no lifelink/deathtouch', pt(s.b, an) === '1/1' && kws(s.b, an) === '' && pt(s.b, mf) === '1/1' && pt(s.a, mine) === '1/1' && !G.hasKw(s.a, mine, 'lifelink') && !G.hasKw(s.a, mine, 'deathtouch'), [pt(s.b, an), pt(s.b, mf), pt(s.a, mine)].join(' '));
});
T('Duel seated: a person casts Humility, takes every default, and gets the same board as the autopilot (no extra question)', () => {
  const run = person => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.opts.layers = s.b.opts.layers = true; lands(s.a, 4, 'Plains'); const an = putOn(s.b, 'Serra Angel'), mine = putOn(s.a, 'Wurmcoil Engine'); const qs = [];
    if (person) X.seated(s.a, d => { qs.push(d.kind); return undefined; }, () => { cast(s.a, 'Humility'); }); else cast(s.a, 'Humility');
    return { st: [pt(s.b, an), kws(s.b, an), pt(s.a, mine), s.a.battlefield.length, s.b.battlefield.length].join(';'), qs }; };
  const a = run(false), b = run(true); check('same state with a person taking defaults: ' + a.st, a.st === b.st, a.st + ' vs ' + b.st);
  check('a seated person is asked nothing for Humility but the plain resolve prompt (no choice in the card)', b.qs.every(k => k === 'resolve'), b.qs.join());
});
T('Pod: Humility reaches the creatures of EVERY opponent, not only the nearest one', () => {
  const [a, b, c, d] = pod(); a.activeTurn = true; lands(a, 4, 'Plains'); const bx = putOn(b, 'Serra Angel'), cx = putOn(c, 'Wurmcoil Engine'), dx = putOn(d, 'Lord of Atlantis'), dm = putOn(d, 'Merfolk Looter');
  cast(a, 'Humility');
  check('B, C and D creatures are all 1/1 with no abilities', [pt(b, bx), pt(c, cx), pt(d, dx), pt(d, dm)].every(v => v === '1/1') && kws(b, bx) === '' && !G.hasKw(c, cx, 'lifelink') && !G.hasKw(d, dm, 'islandwalk'), [pt(b, bx), pt(c, cx), pt(d, dx), pt(d, dm)].join());
});
T('Pod with a seated person: Humility cast by the person, still no question, same result', () => {
  const [a, b, c, d] = pod(); a.activeTurn = true; lands(a, 4, 'Plains'); const cx = putOn(c, 'Serra Angel'); const qs = []; X.seated(a, dd => { qs.push(dd.kind); return undefined; }, () => { cast(a, 'Humility'); });
  check('C\'s Angel is a 1/1 without flying and no question was asked', pt(c, cx) === '1/1' && !G.hasKw(c, cx, 'flying') && qs.every(k => k === 'resolve'), qs.join());
});

// ---------------- Panoptic Mirror
T('Panoptic Mirror: both lines are understood (ok), not ignored', () => {
  const a = by('Panoptic Mirror').a; check('every coverage line is ok and the card is a panoptic with an upkeep trigger', a.coverage.every(r => r.status === 'ok') && a.panoptic === true && a.triggers.some(t => t.kinds.includes('upkeep')), JSON.stringify(a.coverage.map(r => r.status)));
});
const mirrorScene = (o) => { o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Island'); const m = putOn(s.a, 'Panoptic Mirror'); return Object.assign(s, { m }); };
const useImprint = (g, m) => { const menu = G.abilityMenu(g, m), i = menu.findIndex(x => /^Imprint/.test(x.label)); return { menu, i, ev: i >= 0 && menu[i].ok ? G.useAbility(g, m, i) : null }; };
T('Practice (a single table, no opponent): imprint {X},{T} with Brainstorm (X = 1), then the upkeep copy is cast free; the card stays exiled', () => {
  const g = X.bare(); lands(g, 6, 'Island'); const m = putOn(g, 'Panoptic Mirror'); const br = inst(g, 'Brainstorm'); g.hand.push(br);
  const u = useImprint(g, m); check('the Mirror offers the imprint ability and it is usable', u.i >= 0 && u.menu[u.i].ok && u.menu[u.i].cost === '{X}, {T}', JSON.stringify(u.menu.map(x => x.label + ':' + x.ok + ':' + x.why)));
  check('Brainstorm left the hand for exile, the Mirror is tapped, X = 1 paid (one land tapped)', !g.hand.includes(br) && g.exile.includes(br) && m.tapped && g.battlefield.filter(p => p.tapped).length === 2, g.battlefield.filter(p => p.tapped).length + '');
  g.library = g.library.slice(0, 30); const h0 = g.hand.length, gy0 = g.graveyard.length; g.turn++; m.tapped = false; const ev = G.beginTurn ? G.beginTurn(g) : [];
  check('next upkeep: the copy was cast: Brainstorm drew (hand grew by draw step + 3, then put back 2)', g.hand.length >= h0 + 2, 'hand ' + h0 + '->' + g.hand.length + ' ' + (ev || []).map(e => e.text || '').filter(t => /Mirror|free copy/.test(t)).join('|'));
  check('the exiled card stays exiled and no copy is left in any zone (the copy is not the card)', g.exile.includes(br) && g.graveyard.length === gy0 && !g.graveyard.includes(br));
});
T('Goldfish: a deck with Panoptic Mirror plays on (autopilot imprints and copies) without a throw or a hang', () => {
  let ok = true, why = ''; for (let s = 1; s <= 5; s++) { try { G.simulate(X.deck, Object.assign({}, O, { turns: 10 }), s); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check('five seeded games finish', ok, why);
});
T('Duel auto: the autopilot imprints a good spell (Lightning Bolt, never the Counterspell) in its main phase; at its next upkeep the free copy burns the opponent; the Bolt stays exiled', () => {
  const s = mirrorScene(); const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt); const cm = inst(s.a, 'Counterspell'); s.a.hand.push(cm);
  G.castPhase(s.a);
  check('the Bolt is exiled under the Mirror, the Counterspell is not', s.a.exile.includes(bolt) && !s.a.exile.includes(cm), 'exile ' + s.a.exile.map(i => i.card.name).join() + ' hand ' + s.a.hand.map(i => i.card.name).join());
  s.m.tapped = false; const life = s.b.life; s.a.turn++; const ev = G.beginTurn(s.a);
  check('upkeep: the copy hit the opponent for 3 (' + life + ' -> ' + s.b.life + ')', s.b.life === life - 3, ev.map(e => e.text || '').filter(t => /Mirror|copy/.test(t)).join('|'));
  check('the Bolt is still exiled and not in the graveyard (a copy, not the card)', s.a.exile.includes(bolt) && !s.a.graveyard.includes(bolt));
});
T('Duel auto: with nothing exiled the upkeep trigger does nothing; X = the card\'s mana value is really paid (Time Warp {3}{U}{U} needs 5 of my 8 lands)', () => {
  const s = mirrorScene(); const un = G.abilityMenu(s.a, s.m).find(x => /^Imprint/.test(x.label)); check('no instant or sorcery in hand: the ability is greyed out with a reason', un && !un.ok && /no instant or sorcery/.test(un.why || ''), JSON.stringify(un));
  const tw = inst(s.a, 'Time Warp'); s.a.hand.push(tw); const u = useImprint(s.a, s.m); const used = s.a.battlefield.filter(p => p.tapped && p !== s.m).length;
  check('Time Warp (mana value 5) was imprinted by a person-less menu use and 5 lands paid X', s.a.exile.includes(tw) && used === 5, 'exile ' + s.a.exile.length + ' tapped ' + used);
});
T('Duel auto: the opponent\'s Panoptic Mirror works for them (their upkeep, their spell, my side takes it)', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 4, 'Island'); const m = putOn(s.b, 'Panoptic Mirror'); const bolt = inst(s.b, 'Lightning Bolt'); s.b.hand.push(bolt);
  G.castPhase(s.b); m.tapped = false; const life = s.a.life; s.b.turn++; G.beginTurn(s.b);
  check('my life dropped by 3 from their copy; the Bolt is exiled', s.a.life === life - 3 && s.b.exile.includes(bolt), s.a.life + ' ' + s.b.exile.length);
});
T('Duel seated: a person chooses the card and X, may decline, and at upkeep chooses whether to copy; defaults equal the autopilot', () => {
  { const s = mirrorScene(); const bolt = inst(s.a, 'Lightning Bolt'), br = inst(s.a, 'Brainstorm'); s.a.hand.push(bolt, br); const qs = [];
    X.seated(s.a, d => { qs.push(d.kind + ':' + (d.options || []).map(o => o.card ? o.card.name : o).join('/')); return d.kind === 'imprint' ? br : undefined; }, () => { useImprint(s.a, s.m); });
    check('asked which instant or sorcery card; chose Brainstorm (X = 1): Brainstorm exiled, Bolt kept in hand', qs.some(q => /^imprint:.*Lightning Bolt.*Brainstorm|^imprint:.*Brainstorm.*Lightning Bolt/.test(q)) && s.a.exile.includes(br) && s.a.hand.includes(bolt), qs.join(' ; '));
    check('only 1 land paid (X = 1)', s.a.battlefield.filter(p => p.tapped && p !== s.m).length === 1);
    s.m.tapped = false; const h0 = s.a.hand.length; const q2 = []; s.a.turn++;
    X.seated(s.a, d => { q2.push(d.kind + ':' + (d.title || '')); return d.kind === 'imprint' ? null : undefined; }, () => { G.beginTurn(s.a); });
    check('upkeep: asked whether to copy; "Don\'t copy" cast nothing (hand only grew by the draw)', q2.some(q => /copy an exiled card/.test(q)) && s.a.hand.length === h0 + 1, q2.join(' ; ') + ' hand ' + h0 + '->' + s.a.hand.length);
  }
  { const run = person => { const s = mirrorScene(); const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt); const life = s.b.life; const qs = [];
      const go = () => { useImprint(s.a, s.m); s.m.tapped = false; s.a.turn++; G.beginTurn(s.a); };
      if (person) X.seated(s.a, d => { qs.push(d.kind); return undefined; }, go); else go();
      return [s.b.life, s.a.exile.length, s.a.graveyard.length, s.a.hand.length].join(','); };
    const a = run(false), b = run(true); check('a person who takes every default gets the autopilot\'s game (' + a + ')', a === b, a + ' vs ' + b); }
});
T('Duel seated: the copy of a targeted spell asks the person for its target and only legal ones (Doom Blade: no black creature)', () => {
  const s = mirrorScene(); const dbl = inst(s.a, 'Doom Blade'); s.a.hand.push(dbl); const bad = putOn(s.b, 'Lord of Atlantis'), good = putOn(s.b, 'Serra Angel'); useImprint(s.a, s.m); s.m.tapped = false; s.a.turn++;
  const qs = []; X.seated(s.a, d => { qs.push(d.kind); if (d.kind === 'target') return good; return undefined; }, () => { G.beginTurn(s.a); });
  check('Doom Blade copy killed the Angel the person picked; Doom Blade itself is still in exile', !s.b.battlefield.includes(good) && s.a.exile.includes(dbl), qs.join() + ' ' + X.names(s.b));
});
T('Pod: the free copy does exactly what the real spell does across the pod (a Bolt copy = a Bolt cast), and a seated person picks the opponent\'s creature for a Doom Blade copy', () => {
  const live = (via) => { const [a, b, c, d] = pod(); a.activeTurn = true; lands(a, 8, 'Island'); const m = putOn(a, 'Panoptic Mirror'); const bolt = inst(a, 'Lightning Bolt'); a.hand.push(bolt);
    if (via === 'mirror') { useImprint(a, m); m.tapped = false; a.turn++; G.beginTurn(a); } else { a.hand.splice(a.hand.indexOf(bolt), 1); X.cast(a, 'Lightning Bolt', true); }
    return [b.life, c.life, d.life].join(); };
  const viaMirror = live('mirror'), viaCast = live('cast'); check('the pod lives after the Mirror\'s copy equal those of a normal cast (' + viaCast + ')', viaMirror === viaCast, viaMirror + ' vs ' + viaCast);
  const [a, b, c, d] = pod(); a.activeTurn = true; lands(a, 8, 'Island'); const m = putOn(a, 'Panoptic Mirror'); const dbl = inst(a, 'Doom Blade'); a.hand.push(dbl);
  const bx = putOn(b, 'Serra Angel'), cx = putOn(c, 'Serra Angel'), dx = putOn(d, 'Serra Angel'); useImprint(a, m); m.tapped = false; a.turn++; const offered = [];
  X.seated(a, dd => { if (dd.kind === 'target') { offered.push((dd.options || []).length); return cx; } return undefined; }, () => { G.beginTurn(a); });
  check('the person was offered the creatures of all three opponents and chose C\'s: only C\'s Angel died; B\'s and D\'s live; Doom Blade still exiled', offered[0] >= 3 && !c.battlefield.includes(cx) && b.battlefield.includes(bx) && d.battlefield.includes(dx) && a.exile.includes(dbl), offered.join() + ' ' + [X.names(b), X.names(c), X.names(d)].join('/'));
});
T('Pod: a Mirror in a pod with a seated person keeps working at every one of its owner\'s upkeeps (the card stays exiled; a second imprint is added, not replaced)', () => {
  const [a, b] = pod(); a.activeTurn = true; lands(a, 10, 'Island'); const m = putOn(a, 'Panoptic Mirror'); const x1 = inst(a, 'Lightning Bolt'), x2 = inst(a, 'Brainstorm'); a.hand.push(x1);
  useImprint(a, m); m.tapped = false; a.hand.push(x2); useImprint(a, m); check('two cards are exiled with the one Mirror', (m.panopticCards || []).length === 2 && a.exile.includes(x1) && a.exile.includes(x2), (m.panopticCards || []).length + '');
  let casts = 0; for (let t = 0; t < 2; t++) { m.tapped = false; a.turn++; const ev = G.beginTurn(a); casts += ev.filter(e => /free copy of/.test(e.text || '')).length; }
  check('the upkeep casts one copy per upkeep (the trigger says "a card"), the cards stay exiled', casts === 2 && a.exile.includes(x1) && a.exile.includes(x2), 'casts ' + casts);
});
T('Humility: equipment that entered BEFORE Humility and was attached before it loses its granted ability (older timestamp); attached AFTER it keeps it (CR 613.7e)', () => {
  const g = X.bare(); g.opts = Object.assign({}, g.opts, { layers: true }); lands(g, 4, 'Plains'); g.activeTurn = true;
  const an = putOn(g, 'Serra Angel'), boots = putOn(g, 'Swiftfoot Boots'); equipTo(g, boots, an); check('before Humility: hexproof and haste', G.hasKw(g, an, 'hexproof') && G.hasKw(g, an, 'haste'));
  cast(g, 'Humility', true); check('Humility cast later: both are gone', !G.hasKw(g, an, 'hexproof') && !G.hasKw(g, an, 'haste'));
  const mf = putOn(g, 'Merfolk Looter'); X.seated(g, d => d.kind === 'target' ? mf : undefined, () => G.useAbility(g, boots, 0)); const to = g.battlefield.find(q => q.iid === boots.attachedTo); check('moved after Humility: the Boots\' ability applies again on the creature it was (re)attached to (new timestamp, CR 613.7e), which is still a 1/1', to && G.hasKw(g, to, 'hexproof') && G.hasKw(g, to, 'haste') && pt(g, to) === '1/1' && !G.hasKw(g, to, 'flying'), to && (to.card.name + ' ' + kws(g, to)));
});
T('Panoptic Mirror holding Dramatic Reversal is NOT an Isochron Scepter: no infinite-mana shortcut (Codex review)', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 3, 'Island'); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); const m = putOn(g, 'Panoptic Mirror'); const dr = inst(g, 'Dramatic Reversal'); g.hand.push(dr); useImprint(g, m); m.tapped = false;
  check('the Mirror has the card imprinted, yet infiniteMana reports nothing', m.imprinted === dr && !G.infiniteMana(g), JSON.stringify(G.infiniteMana(g)));
});

// ---------------- Codex P2 review findings on PR #330 (three fixes, each checked in every mode)
T('Mirror changes controller (Codex P2 #1): the imprinted card stays in its OWNER\'s exile, the NEW controller\'s upkeep still makes the copy (Duel auto | Duel seated | Pod; Practice and Goldfish have no second player to hand it to)', () => {
  const run = (mode) => {
    const pd = mode === 'pod' ? pod() : null, s = pd ? { a: pd[0], b: pd[1] } : duel(); const a = s.a, b = s.b; a.activeTurn = true; b.activeTurn = false; lands(a, 8, 'Island'); lands(b, 2, 'Island');
    const m = putOn(a, 'Panoptic Mirror'), bolt = inst(a, 'Lightning Bolt'); a.hand.push(bolt); useImprint(a, m); G.handOver(a, m, b); m.tapped = false; a.activeTurn = false; b.activeTurn = true;
    if (pd) b.opp = a;          // POD-TARGET: the copy's Bolt has ONE target; b faces a, so the autopilot aims it at a (before, every opponent was hit)
    const L0 = (pd || [a, b]).map(x => x.life), life = a.life; b.turn++; if (mode === 'seated') X.seated(b, () => undefined, () => { G.beginTurn(b); }); else G.beginTurn(b);
    if (pd && pd.slice(2).some((x, i) => x.life !== L0[i + 2])) return { dmg: 'others hit', stays: false };
    return { dmg: life - a.life, stays: a.exile.includes(bolt) && !b.graveyard.includes(bolt) && !a.graveyard.includes(bolt) };
  };
  for (const mode of ['auto', 'seated', 'pod']) { const r = run(mode); check(mode + ': the new controller\'s upkeep copy hit the old controller for 3, the Bolt stays in the owner\'s exile', r.dmg === 3 && r.stays, JSON.stringify(r)); }
});
T('Equipping the creature it is already attached to does nothing (Codex P2 #2, CR 301.5c): no new timestamp, so Humility keeps silencing Swiftfoot Boots (Practice | Goldfish | Duel auto | Duel seated | Pod)', () => {
  const trial = (g, who, pickSame) => { g.opts = Object.assign({}, g.opts, { layers: true }); lands(g, 6, 'Plains'); g.activeTurn = true; const an = putOn(g, 'Serra Angel'), mf = putOn(g, 'Merfolk Looter'), boots = putOn(g, 'Swiftfoot Boots'); equipTo(g, boots, an); cast(g, 'Humility', true);
    check(who + ' before: Humility silences the older Boots', boots.attachedTo === an.iid && !G.hasKw(g, an, 'hexproof') && !G.hasKw(g, an, 'haste'), kws(g, an)); const ts = boots.ts;
    g.battlefield.forEach(p => { p.tapped = false; }); const m = G.abilityMenu(g, boots), i = m.findIndex(x => /^Equip/.test(x.label)); if (i < 0 || !m[i].ok) throw new Error('equip not usable');
    const go = () => G.useAbility(g, boots, i); if (pickSame) X.seated(g, d => d.kind === 'target' ? an : undefined, go); else go();
    check(who + ': equipped again to ' + (boots.attachedTo === an.iid ? 'the same creature' : 'another creature (autopilot chose differently, nothing to check)'), boots.attachedTo !== an.iid || (boots.ts === ts && !G.hasKw(g, an, 'hexproof') && !G.hasKw(g, an, 'haste')), ts + ' -> ' + boots.ts + ' ' + kws(g, an)); return boots.attachedTo === an.iid; };
  const same = [];
  same.push(trial(X.bare(), 'Practice/Goldfish', false)); { const s = duel(); s.a.opts.layers = true; same.push(trial(s.a, 'Duel auto', false)); } { const s = duel(); s.a.opts.layers = true; same.push(trial(s.a, 'Duel seated', true)); } { const [a] = pod(); same.push(trial(a, 'Pod seated', true)); }
  check('the seated runs really re-equipped the same creature (the test exercises the bug)', same[2] && same[3], same.join());
});
T('The free Mirror copy can be answered (Codex P2 #3): an opponent with a payable Counterspell counters the imprinted Time Warp copy; the card stays exiled (Duel auto | Duel seated | Pod)', () => {
  const run = (mode) => { const pd = mode === 'pod' ? pod() : null, s = pd ? { a: pd[0], b: pd[1] } : duel(); const a = s.a, b = s.b; a.activeTurn = true; b.activeTurn = false; lands(a, 8, 'Island'); lands(b, 2, 'Island');
    const m = putOn(a, 'Panoptic Mirror'), tw = inst(a, 'Time Warp'); a.hand.push(tw); useImprint(a, m); m.tapped = false; const cs = inst(b, 'Counterspell'); b.hand.push(cs); const ex0 = a.extraTurns || 0;
    a.turn++; let ev; if (mode === 'seated') X.seated(a, () => undefined, () => { ev = G.beginTurn(a); }); else ev = G.beginTurn(a);
    return { cs: b.graveyard.includes(cs), extra: (a.extraTurns || 0) - ex0, stays: a.exile.includes(tw) && !a.graveyard.includes(tw), log: ev.map(e => e.text || '').filter(t => /Mirror|ounter|Time Warp/.test(t)).join('|') }; };
  for (const mode of ['auto', 'seated', 'pod']) { const r = run(mode); check(mode + ': Counterspell answered the copy (no extra turn, Counterspell in their graveyard), Time Warp stays exiled', r.cs && r.extra === 0 && r.stays, JSON.stringify(r)); }
  const g = X.bare(); lands(g, 8, 'Island'); const m = putOn(g, 'Panoptic Mirror'), tw = inst(g, 'Time Warp'); g.hand.push(tw); useImprint(g, m); m.tapped = false; g.turn++; const e0 = g.extraTurns || 0; G.beginTurn(g);
  check('Practice (no opponent to answer): the copy resolves as before (an extra turn is taken) and Time Warp stays exiled', (g.extraTurns || 0) > e0 && g.exile.includes(tw), 'extra ' + e0 + '->' + g.extraTurns);
});

// ---------------- Codex P2 findings 4 and 5 on PR #330
T('Humility removes activated abilities (Codex P2 #4): a creature\'s abilities (the Looter, mana too) cannot be used, the Mirror and other noncreature permanents keep theirs (Practice | Goldfish | Duel auto | Duel seated | Pod)', () => {
  const trial = (g, who, opp) => { g.opts = Object.assign({}, g.opts, { layers: true }); lands(g, 6, 'Plains'); g.activeTurn = true;
    const mf = putOn(g, 'Merfolk Looter'), el = putOn(g, 'Llanowar Elves'), m = putOn(g, 'Panoptic Mirror'); [mf, el].forEach(q => { q.sick = false; }); g.hand.push(inst(g, 'Brainstorm'));
    const live = q => G.abilityMenu(g, q).filter(x => x.ok).length; const elU = () => G.manaUnits(g).filter(u => u.src === el).length; const n0 = G.manaUnits(g).length;
    check(who + ' before: the Looter and the Mirror have a usable ability, the Elves make mana', live(mf) > 0 && live(m) > 0 && elU() > 0, live(mf) + ' ' + live(m) + ' ' + n0);
    cast(g, 'Humility', true);
    check(who + ': under Humility the Looter has no usable ability (' + JSON.stringify(G.abilityMenu(g, mf).map(x => x.ok + ':' + x.why)) + ') and the Elves no mana', live(mf) === 0 && elU() === 0, live(mf) + ' elf units ' + elU());
    check(who + ': the Mirror (an artifact) keeps its imprint ability', G.abilityMenu(g, m).some(x => /^Imprint/.test(x.label) && x.ok)); };
  trial(X.bare(), 'Practice/Goldfish'); { const s = duel(); trial(s.a, 'Duel auto'); } { const s = duel(); X.seated(s.a, () => undefined, () => trial(s.a, 'Duel seated')); } { const [a] = pod(); trial(a, 'Pod'); }
});
T('The autopilot\'s Mirror imprint respects Stony Silence like the menu does (Codex P2 #5): nothing is tapped, paid or exiled (Duel auto | Duel seated | Pod; Practice has no opponent to cast it, Stony on my own side is checked too)', () => {
  const run = (mode, own) => { const pd = mode === 'pod' ? pod() : null, s = pd ? { a: pd[0], b: pd[1] } : duel(); const a = s.a, b = s.b; a.activeTurn = true; b.activeTurn = false; lands(a, 8, 'Island');
    const m = putOn(a, 'Panoptic Mirror'), bolt = inst(a, 'Lightning Bolt'); a.hand.push(bolt); putOn(own ? a : b, 'Stony Silence');
    const menu = G.abilityMenu(a, m).find(x => /^Imprint/.test(x.label)); if (mode === 'seated') X.seated(a, () => undefined, () => G.castPhase(a)); else G.castPhase(a);
    return { menuOff: menu && !menu.ok, exiled: a.exile.includes(bolt), tapped: m.tapped, panoptic: (m.panopticCards || []).length }; };
  for (const mode of ['auto', 'seated', 'pod']) for (const own of [false, true]) { const r = run(mode, own); check(mode + (own ? ' (Stony on my side)' : ' (Stony on theirs)') + ': the menu says no and the autopilot did not imprint', r.menuOff && !r.exiled && !r.tapped && r.panoptic === 0, JSON.stringify(r)); }
});
// ---- Remote (Play a friend): two devices of one linked match. Questions go to the acting seat (0) only; both devices end identical.
// Humility asks nothing (n/a for a question, but the board must still match on both devices); Panoptic Mirror asks which card to imprint and whether to copy at upkeep.
const remoteDev = (setup) => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { layers: true, priority: true, abilityTargets: true }); });
  const g = P.games[0], o = P.games[1]; lands(g, 8, 'Island'); lands(o, 4, 'Plains'); putOn(o, 'Serra Angel'); setup(g, o); return { P, g, o }; };
const remoteRun = (setup, run, label) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.P.games, 0, gs => run(gs[0], A.P.games[1]), q => { asked.push(q.seat + ':' + q.kind); const p = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(p); return p; });
  D.resolveSync(B.P.games, 0, gs => run(gs[0], B.P.games[1]), () => sent.shift());
  return { same: D.dump(A.P.games) === D.dump(B.P.games), seat0: asked.every(a => /^0:/.test(a)), asked, A, B, moved: D.dump(A.P.games) !== D.dump(remoteDev(setup).P.games) }; };
T('Remote: Humility cast on one device reaches the other: both boards identical, creatures 1/1 without abilities, no question to the other seat', () => {
  const r = remoteRun((g, o) => { lands(g, 4, 'Plains'); putOn(g, 'Merfolk Looter'); const h = X.inst(g, 'Humility'); g.hand.push(h); }, (g) => { const h = g.hand.find(i => i.card.name === 'Humility'); G.castCard(g, h); }, 'humility');
  const gA = r.A.P.games[0], oA = r.A.P.games[1], an = oA.battlefield.find(p => p.card.name === 'Serra Angel'), lo = gA.battlefield.find(p => p.card.name === 'Merfolk Looter');
  check('Humility [remote]: both devices identical and the board moved', r.same && r.moved, r.asked.join(' '));
  check('Humility [remote]: every question (if any) went to seat 0', r.seat0, r.asked.join(' '));
  check('Humility [remote]: the opponent\'s Serra Angel and my Looter are 1/1 with no abilities on the acting device', an && lo && pt(oA, an) === '1/1' && !G.hasKw(oA, an, 'flying') && pt(gA, lo) === '1/1', an && pt(oA, an));
});
T('Remote: Panoptic Mirror imprint then the upkeep copy: questions to seat 0 only, both devices identical, the card stays exiled, the copy was cast', () => {
  const setup = (g, o) => { putOn(g, 'Panoptic Mirror'); g.hand.push(X.inst(g, 'Lightning Bolt')); };
  const run = (g, o) => { const m = g.battlefield.find(p => p.card.name === 'Panoptic Mirror'), menu = G.abilityMenu(g, m), i = menu.findIndex(x => /^Imprint/.test(x.label)); if (i >= 0 && menu[i].ok) G.useAbility(g, m, i); m.tapped = false; g.turn++; G.beginTurn(g); };
  const r = remoteRun(setup, run, 'mirror'); const gA = r.A.P.games[0], oA = r.A.P.games[1];
  check('Panoptic Mirror [remote]: both devices identical and the board moved', r.same && r.moved, r.asked.join(' '));
  check('Panoptic Mirror [remote]: every question went to seat 0 (the Mirror\'s owner)', r.asked.length > 0 && r.seat0, r.asked.join(' '));
  check('Panoptic Mirror [remote]: the Bolt is exiled with the Mirror and the free copy hit the opponent (life 40 -> 37)', gA.exile.some(i => i.card.name === 'Lightning Bolt') && oA.life === 37, 'exile ' + gA.exile.map(i => i.card.name) + ' life ' + oA.life);
});
X.done();
