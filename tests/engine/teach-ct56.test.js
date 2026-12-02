// CT56 (Q & A deck): Q, Your Illustrious Host; Quantum Riddler; Faebloom Trick; Fable of the Mirror-Breaker // Reflection of Kiki-Jiki.
// Each line is played, not labelled: the oracle log names it, the state moves, a seated person gets the choice sheet, the autopilot uses it sensibly.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
G.setOracleLog(true);
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Q, Your Illustrious Host', 'Quantum Riddler', 'Faebloom Trick', 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki', 'Faerie Mastermind', 'Changeling Outcast', 'Bitterblossom', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves',
  'Mother of Runes', 'Sylvan Caryatid', 'Wurmcoil Engine', 'Shivan Dragon', 'Island', 'Mountain', 'Forest', 'Swamp'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Island'); };
const scene = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
const oracleLines = ev => ev.filter(e => e.type === 'oracle').map(e => e.line + ' => ' + e.result + (e.applied === false ? ' [NOT APPLIED]' : ''));
const notes = ev => ev.filter(e => e.type === 'note').map(e => e.text);
const act = (g, perm, re, answer) => {
  const r = { idx: -1, ok: null, why: null, ev: null, asked: [] };
  seated(g, d => { r.asked.push(d.what || d.kind); return answer ? answer(d) : undefined; }, () => {
    const m = G.abilityMenu(g, perm); r.idx = m.findIndex(x => re.test(x.label)); if (r.idx >= 0) { r.ok = m[r.idx].ok !== false; r.why = m[r.idx].why; if (r.ok) { r.ev = G.useAbility(g, perm, r.idx); try { G.settle(g, r.ev); } catch (e) { /* nothing on the stack */ } } }
  });
  return r;
};
const Q = 'Q, Your Illustrious Host', QR = 'Quantum Riddler', FT = 'Faebloom Trick', FB = 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki';

T('coverage: every line of the four cards reads ok (no ignored, partial or approximated line)', () => {
  for (const n of [Q, QR, FT, FB]) { const c = by(n).a.coverage; check(n + ': ' + c.length + ' lines, all ok', c.length > 0 && c.every(r => r.status === 'ok'), c.map(r => r.status).join(',')); }
});

// ---- Quantum Riddler: the draw replacement ----
const drawTest = (hand, n, riddlers) => { const g = bare(); for (let i = 0; i < riddlers; i++) putOn(g, QR, false, []); g.hand = []; for (let i = 0; i < hand; i++) g.hand.push(inst(g, 'Mountain')); const ev = []; const l0 = g.library.length, h0 = g.hand.length; G.draw(g, n, ev); return { drawn: g.hand.length - h0, lib: l0 - g.library.length, ev }; };
T('Quantum Riddler: with no cards in hand a one-card draw is two', () => { const r = drawTest(0, 1, 1); check('drew 2', r.drawn === 2 && r.lib === 2, r.drawn); check('the oracle log prints the line', oracleLines(r.ev).some(l => /one or fewer cards in hand/.test(l)), oracleLines(r.ev).join(' | ')); });
T('Quantum Riddler: with one card in hand a draw of three is four', () => { check('drew 4', drawTest(1, 3, 1).drawn === 4); });
T('Quantum Riddler: with two cards in hand nothing changes', () => { const r = drawTest(2, 1, 1); check('drew 1, no log', r.drawn === 1 && !oracleLines(r.ev).length, r.drawn); });
T('Quantum Riddler: a draw of zero stays zero ("one or more cards")', () => { check('drew 0', drawTest(0, 0, 1).drawn === 0); });
T('Quantum Riddler: two Riddlers each add one', () => { check('drew 3', drawTest(0, 1, 2).drawn === 3); });
T('Quantum Riddler: without it, a draw is a draw', () => { check('drew 1', drawTest(0, 1, 0).drawn === 1); });
T('Quantum Riddler: its own enters trigger ("draw a card") is replaced too when the hand is empty', () => {
  const g = bare(); const ev = []; G.enterWithTriggers(g, inst(g, QR), {}, ev); check('drew 2 cards', g.hand.length === 2, g.hand.length);
});
T('Quantum Riddler cast from the hand: the line is printed as it enters', () => {
  const g = bare(); lands(g, 5); const i = inst(g, QR); g.hand = [i]; const ev = G.castCard(g, i, false) || [];
  check('on the battlefield, drew two (the hand was empty after the cast)', g.battlefield.some(p => p.card.name === QR) && g.hand.length === 2, g.hand.length);
  check('the log shows the replacement', oracleLines(ev).some(l => /one or fewer cards in hand/.test(l)), oracleLines(ev).join(' | '));
});
T('Quantum Riddler: the opponent\'s draws are not changed (it is your effect)', () => { const s = scene(); putOn(s.a, QR); const h0 = s.b.hand.length; G.draw(s.b, 1, []); check('they draw 1', s.b.hand.length - h0 === 1, s.b.hand.length - h0); });

// ---- Faebloom Trick: reflexive trigger ----
T('Faebloom Trick (solo): two 1/1 blue flying Faeries, no opponent: nothing else happens', () => {
  const g = bare(); lands(g, 3); const i = inst(g, FT); g.hand = [i]; const ev = G.castCard(g, i, false) || [];
  const fs = g.battlefield.filter(p => /Faerie/.test(p.card.type_line || ''));
  check('two Faerie tokens, 1/1 flying', fs.length === 2 && fs.every(p => G.powerOf(g, p) === 1 && G.hasKw(g, p, 'flying')), fs.length);
  check('it is an instant and cost three', /Instant/.test(by(FT).type_line) && g.graveyard.some(x => x.card.name === FT));
  check('the log prints the line', oracleLines(ev).some(l => /When you do, tap target creature/.test(l)), oracleLines(ev).join(' | '));
});
T('Faebloom Trick (match): a seated person chooses the creature after the tokens exist; it is tapped', () => {
  const s = scene(); lands(s.a, 3); const ang = putOn(s.b, 'Serra Angel'), el = putOn(s.b, 'Llanowar Elves'); const i = inst(s.a, FT); s.a.hand = [i];
  let seen = null, ev;
  seated(s.a, d => { if (d.kind === 'target') { seen = { n: s.a.battlefield.filter(p => /Faerie/.test(p.card.type_line || '')).length, opts: d.options.slice() }; return el; } }, () => { ev = G.castCard(s.a, i, false) || []; });
  check('the choice came after both Faeries were created (reflexive)', !!seen && seen.n === 2, JSON.stringify(seen && seen.n));
  check('only their creatures were offered', !!seen && seen.opts.includes(ang) && seen.opts.includes(el) && seen.opts.every(p => s.b.battlefield.includes(p)));
  check('the chosen creature is tapped, the other is not', el.tapped && !ang.tapped);
});
T('Faebloom Trick (match, autopilot): taps their best creature', () => {
  const s = scene(); lands(s.a, 3); const ang = putOn(s.b, 'Serra Angel'), el = putOn(s.b, 'Llanowar Elves'); const i = inst(s.a, FT); s.a.hand = [i]; G.castCard(s.a, i, false);
  check('Serra Angel is tapped', ang.tapped && !el.tapped, [ang.tapped, el.tapped].join());
});
T('Faebloom Trick: a seated person on defaults taps what the autopilot taps', () => {
  const s = scene(); lands(s.a, 3); const ang = putOn(s.b, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); const i = inst(s.a, FT); s.a.hand = [i]; seated(s.a, null, () => { G.castCard(s.a, i, false); }); check('Serra Angel tapped', ang.tapped);
});

// ---- Q, Your Illustrious Host ----
const faeries = (g, k, name) => { const out = []; for (let i = 0; i < k; i++) out.push(putOn(g, name || 'Faerie Mastermind')); return out; };
T('Q: the ability is on a person\'s menu only with three untapped Faeries; Changelings count', () => {
  const g = bare(); const q = putOn(g, Q); faeries(g, 2); let r = act(g, q, /Exile cards from the top/i); check('two Faeries: listed but not usable', r.idx >= 0 && r.ok === false, r.idx + ' ' + r.ok + ' ' + r.why);
  const h = bare(); const q2 = putOn(h, Q); faeries(h, 2); putOn(h, 'Changeling Outcast'); h.library.unshift(inst(h, 'Lightning Bolt')); r = act(h, q2, /Exile cards from the top/i, d => (d.kind === 'target' ? undefined : undefined));
  check('two Faeries and a Changeling: usable', r.ok === true, r.why);
});
T('Q: a person chooses which three Faeries to tap (tapCost sheet), they are tapped before the exile', () => {
  const g = bare(); const q = putOn(g, Q); const f = faeries(g, 4); g.library = [inst(g, 'Forest'), inst(g, 'Island'), inst(g, 'Lightning Bolt')].concat(g.library); let sheet = null;
  const r = act(g, q, /Exile cards from the top/i, d => { if (d.what === 'tapCost') { sheet = { opts: d.options.length, pick: d.pick }; return [f[3], f[2], f[1]]; } });
  check('the sheet offered all four Faeries and asked for three', !!sheet && sheet.opts === 4 && sheet.pick === 3, JSON.stringify(sheet));
  check('exactly the chosen three are tapped', f[1].tapped && f[2].tapped && f[3].tapped && !f[0].tapped, f.map(x => x.tapped).join());
  check('Q itself is not tapped (no {T} in the cost)', !q.tapped);
});
T('Q: exiles until a nonland card, may cast it free; the lands stay exiled; the oracle log prints it', () => {
  const g = bare(); const q = putOn(g, Q); faeries(g, 3); g.library = [inst(g, 'Forest'), inst(g, 'Island'), inst(g, 'Serra Angel'), inst(g, 'Mountain')].concat(g.library);
  const r = act(g, q, /Exile cards from the top/i); const ev = r.ev || [];
  check('Serra Angel is on the battlefield, cast without paying (no lands in play)', g.battlefield.some(p => p.card.name === 'Serra Angel'), g.battlefield.map(p => p.card.name).join());
  check('Forest and Island stay in exile', g.exile.filter(x => /Forest|Island/.test(x.card.name)).length === 2, g.exile.map(x => x.card.name).join());
  check('the Mountain below was not touched', g.library[0].card.name === 'Mountain');
  check('the log names the exiled cards and the free cast', notes(ev).some(t => /exiled Forest, Island, then Serra Angel/.test(t)) && notes(ev).some(t => /cast without paying/.test(t)), notes(ev).join(' | '));
});
T('Q: a person may decline the free cast (the card stays in exile)', () => {
  const g = bare(); const q = putOn(g, Q); faeries(g, 3); g.library = [inst(g, 'Serra Angel')].concat(g.library); let asked = null;
  act(g, q, /Exile cards from the top/i, d => { if (d.kind === 'may') { asked = d.title; return 'no'; } });
  check('asked, declined: Serra Angel stays in exile and is not cast', /cast Serra Angel/.test(asked || '') && g.exile.some(x => x.card.name === 'Serra Angel') && !g.battlefield.some(p => p.card.name === 'Serra Angel'), asked);
});
T('Q: a spell with targets is cast free with its targets chosen (Lightning Bolt in a match)', () => {
  const s = scene(); const q = putOn(s.a, Q); faeries(s.a, 3); const dr = putOn(s.b, 'Shivan Dragon'); s.a.library = [inst(s.a, 'Lightning Bolt')].concat(s.a.library); const l0 = s.b.life;
  act(s.a, q, /Exile cards from the top/i);
  check('Lightning Bolt was cast for free (it is in the graveyard, something took 3)', s.a.graveyard.some(x => x.card.name === 'Lightning Bolt') && (s.b.life < l0 || dr.damage >= 3 || !s.b.battlefield.includes(dr) || (dr.dmg || 0) >= 3), 'life ' + l0 + '->' + s.b.life);
});
T('Q: an all-land library exiles every land and casts nothing', () => {
  const g = bare(); const q = putOn(g, Q); faeries(g, 3); g.library = [inst(g, 'Forest'), inst(g, 'Island')]; const r = act(g, q, /Exile cards from the top/i);
  check('library empty, both exiled, nothing cast', g.library.length === 0 && g.exile.length === 2 && !g.battlefield.some(p => /Forest|Island/.test(p.card.name) && !p.asLand), g.exile.length);
});
T('Q (autopilot): after combat it taps the three least useful Faeries and casts the exiled card', () => {
  const g = bare(); const q = putOn(g, Q); const f = faeries(g, 3); g.combatDone = true; g.library = [inst(g, 'Serra Angel')].concat(g.library); const ev = [];
  let n = 0; while (n++ < 3 && G.useAbilities(g, ev)) { /* one action per call */ }
  check('three Faeries tapped, Serra Angel cast free', f.every(x => x.tapped) && g.battlefield.some(p => p.card.name === 'Serra Angel'), f.map(x => x.tapped).join() + ' ' + g.battlefield.map(p => p.card.name).join());
});
T('Q (autopilot): not before combat (the Faeries attack first) and not with only two Faeries', () => {
  const g = bare(); putOn(g, Q); const f = faeries(g, 3); g.library = [inst(g, 'Serra Angel')].concat(g.library); G.useAbilities(g, []); check('nothing before combat', !f.some(x => x.tapped));
  const h = bare(); putOn(h, Q); const f2 = faeries(h, 2); h.combatDone = true; G.useAbilities(h, []); check('nothing with two Faeries', !f2.some(x => x.tapped));
});

// ---- Fable of the Mirror-Breaker // Reflection of Kiki-Jiki ----
const next = g => { g.turn++; G.beginTurn(g); };
T('Fable chapter I: a 2/2 red Goblin Shaman that makes a Treasure whenever it attacks', () => {
  const g = bare(); putOn(g, FB); const gs = g.battlefield.filter(p => /Goblin Shaman/.test(p.card.name));
  check('one Goblin Shaman 2/2', gs.length === 1 && G.powerOf(g, gs[0]) === 2, gs.length);
  check('its attack trigger is built (Treasure)', gs.length === 1 && JSON.stringify(gs[0].card.a.triggers).includes('Treasure'));
});
T('Fable chapter II: a seated person chooses how many cards (0-2) and which to discard, then draws that many', () => {
  const g = bare(); putOn(g, FB); g.hand = [inst(g, 'Mountain'), inst(g, 'Forest'), inst(g, 'Island')]; let sheet = null;
  seated(g, d => { if (d.kind !== 'target' && !sheet || d.kind === 'target' && !sheet) { sheet = { kind: d.kind, what: d.what, pick: d.pick, upTo: d.upTo, n: (d.options || []).length }; } if (d.options && d.options.length) return d.options.slice(0, 2); }, () => { next(g); });
  check('a choice sheet was shown', !!sheet, JSON.stringify(sheet));
  check('two discarded, two drawn (three + the draw step = four)', g.hand.length === 4 && g.graveyard.length >= 2, g.hand.length + ' hand, ' + g.graveyard.length + ' yard');
  const h = bare(); putOn(h, FB); h.hand = [inst(h, 'Mountain'), inst(h, 'Forest')]; const h0 = h.hand.slice(); seated(h, d => { if (d.options && d.options.length) return []; }, () => { next(h); });
  check('declining discards none and draws none (only the draw step)', h.hand.length === 3 && h0.every(x => h.hand.includes(x)) && h.graveyard.length === 0, h.hand.length);
});
T('Fable chapter III: exiled and returned transformed (Reflection of Kiki-Jiki, a creature) under your control', () => {
  const g = bare(); const s = putOn(g, FB); next(g); next(g);
  check('transformed', g.battlefield.includes(s) && /Reflection of Kiki-Jiki/.test(s.card.name) && G.isCreaturePerm(s), s.card.name);
  check('it has its {1},{T} ability on the menu', s.card.a.activated.some(x => x.fx.some(f => f.type === 'kikiCopy')));
});
const reflection = g => { const s = putOn(g, FB); next(g); next(g); s.sick = false; s.tapped = false; g.battlefield = g.battlefield.filter(p => !/Goblin Shaman/.test(p.card.name)); return s; };
T('Reflection: a person pays {1}, taps it, chooses another nonlegendary creature, gets a hasty token copy sacrificed at the next end step', () => {
  const g = bare(); const rk = reflection(g); lands(g, 2, 'Mountain'); const w = putOn(g, 'Wurmcoil Engine'), sa = putOn(g, 'Serra Angel'); let sheet = null;
  const r = act(g, rk, /create a token that's a copy of another target nonlegendary creature/i, d => { if (d.kind === 'target') { sheet = { what: d.what, opts: d.options.slice() }; return sa; } });
  check('listed and usable', r.idx >= 0 && r.ok === true, r.idx + ' ' + r.why);
  check('the choice offered other creatures, not Reflection itself', !!sheet && sheet.opts.includes(sa) && sheet.opts.includes(w) && !sheet.opts.includes(rk), sheet && sheet.opts.map(p => p.card.name).join());
  check('Reflection is tapped and one of the two Mountains was paid', rk.tapped && g.battlefield.filter(p => p.card.name === 'Mountain' && p.tapped).length === 1, g.battlefield.filter(p => p.card.name === 'Mountain' && p.tapped).length);
  const tok = g.battlefield.filter(p => p.token && p.card.name === 'Serra Angel');
  check('a Serra Angel token copy exists, able to attack (haste)', tok.length === 1 && !tok[0].sick && tok[0].sacEnd, tok.length);
  G.endTurn && G.endTurn(g, []);
  check('it is sacrificed at the beginning of the next end step', !g.battlefield.some(p => p.token && p.card.name === 'Serra Angel'), g.battlefield.map(p => p.card.name).join());
});
T('Reflection: legendary creatures are not offered; with no other nonlegendary creature the ability is not usable', () => {
  const g = bare(); const rk = reflection(g); lands(g, 2, 'Mountain'); putOn(g, Q); const r = act(g, rk, /create a token that's a copy/i); check('not usable: no legal target', r.idx >= 0 && r.ok === false, r.ok + ' ' + r.why);
});
T('Reflection: without {1} it cannot be activated', () => {
  const g = bare(); const rk = reflection(g); putOn(g, 'Serra Angel'); const r = act(g, rk, /create a token that's a copy/i); check('not usable (no mana)', r.idx >= 0 && r.ok === false, r.ok + ' ' + r.why);
});
T('Reflection (autopilot): pays {1}, taps, copies the best other creature before combat; not with no mana', () => {
  const g = bare(); const rk = reflection(g); lands(g, 1, 'Mountain'); putOn(g, 'Llanowar Elves'); const w = putOn(g, 'Wurmcoil Engine'); const ev = []; G.useAbilities(g, ev);
  check('tapped, one land tapped, a Wurmcoil Engine token', rk.tapped && g.battlefield.some(p => p.token && p.card.name === 'Wurmcoil Engine') && g.battlefield.some(p => p.card.name === 'Mountain' && p.tapped), g.battlefield.map(p => p.card.name + (p.tapped ? '*' : '')).join());
  const h = bare(); const rk2 = reflection(h); putOn(h, 'Wurmcoil Engine'); G.useAbilities(h, []); check('no mana: nothing happens and Reflection stays untapped', !rk2.tapped && !h.battlefield.some(p => p.token && p.card.name === 'Wurmcoil Engine'));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
