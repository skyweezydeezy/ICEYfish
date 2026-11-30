// CT40 (Teach: "Do them all: Falco Spara and Jeleva"): every rules line of both cards reads 'ok' and does what the card says.
// Each check was written to FAIL on the engine before the lines were built.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SETS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const real = {};
for (const f of fs.readdirSync(SETS)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SETS, f), 'utf8')).cards) if (!c.ref && c.oracle_text !== undefined && !real[c.name]) real[c.name] = c; }
const get = n => { if (!real[n]) throw new Error('not in the database: ' + n); return Object.assign({ qty: 1 }, real[n]); };
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const BEAR = card('Grizzly Bears', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] });
const BIGB = card('Big Bruiser', 'Creature — Ogre', '', { mana_cost: '{2}{G}{G}', cmc: 4, power: '4', toughness: '4', colors: ['G'] });
const BOLT = card('Test Bolt', 'Instant', 'Test Bolt deals 3 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const LASH = card('Test Lash', 'Sorcery', 'Test Lash deals 2 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const TOLL = card('Test Toll', 'Instant', 'As an additional cost to cast this spell, discard a card.\nTest Toll deals 4 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['G'] });
const MOUNTAIN = card('Mountain', 'Basic Land — Mountain', '{T}: Add {R}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['R'] });
const ISLAND = card('Island', 'Basic Land — Island', '{T}: Add {U}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['U'] });
const PLAINS = card('Plains', 'Basic Land — Plains', '{T}: Add {W}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['W'] });
const SWAMP = card('Swamp', 'Basic Land — Swamp', '{T}: Add {B}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['B'] });
const NAMES = ['Falco Spara, Pactweaver', "Jeleva, Nephalia's Scourge"];
const cards = NAMES.map(get).concat([BEAR, BIGB, BOLT, LASH, TOLL, FOREST, MOUNTAIN, ISLAND, PLAINS, SWAMP]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = []; return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const lib = (g, n, k) => { for (let i = 0; i < (k || 1); i++) g.library.push(inst(g, n)); };
const oppBoard = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); g.activeTurn = true; b.activeTurn = false; return [g, b]; };
const lands = (g, n, name) => { for (let k = 0; k < n; k++) putOn(g, name || 'Forest'); };
const names = z => z.map(i => i.card.name).join(',');
const other = (p, k) => (p.other && p.other[k]) || 0;
const falco = g => { const f = putOn(g, 'Falco Spara, Pactweaver'); return f; };

T('coverage: every line of both cards is ok', () => {
  for (const n of NAMES) { const a = by(n).a; check(`${n}: every line 'ok'`, a.coverage.length > 0 && a.coverage.every(r => r.status === 'ok'), a.coverage.map(r => r.status + ' ' + r.text.slice(0, 40)).join(' | ')); }
});

// ---------------- Falco Spara ----------------
T('Falco: enters with a shield counter, and a person may cast the top spell by removing it (mana still paid)', () => {
  const g = bare(3); const f = falco(g); lands(g, 2); lib(g, 'Grizzly Bears', 3);
  check('Falco entered with a shield counter', other(f, 'shield') === 1);
  const tp = G.topPlay(g), opt = tp && tp.options.find(o => o.via === 'counter');
  check('the top card offers a cast that removes a counter', !!opt && opt.ok, JSON.stringify(opt));
  const top = g.library[0], u0 = G.allUnits(g).length;
  seated(g, null, () => { G.playTop(g, 'counter'); }); G.flushLeaves(g, []);
  check('Grizzly Bears is on the battlefield', g.battlefield.some(q => q.inst === top), names(g.battlefield.map(q => q.inst)));
  check('the shield counter was removed from Falco', other(f, 'shield') === 0);
  check('the two mana were paid as well', G.allUnits(g).filter(x => !x.tapped).length === 0 || G.allUnits(g).length < u0 || g.battlefield.filter(q => q.asLand && q.tapped).length === 2, 'tapped lands ' + g.battlefield.filter(q => q.asLand && q.tapped).length);
});
T('Falco: no counter on any creature you control: not offered, and a direct cast does nothing', () => {
  const g = bare(3); const f = falco(g); f.other = {}; lands(g, 2); lib(g, 'Grizzly Bears', 3);
  const opt = G.topPlay(g).options.find(o => o.via === 'counter');
  check('the option is listed but says why not', !!opt && !opt.ok && /counter/.test(opt.why || ''), JSON.stringify(opt));
  const top = g.library[0]; top._counterTop = true; const r = G.castCard(g, top, true); top._counterTop = false;
  check('even a forced cast does not skip the additional cost', !r && g.library[0] === top && !g.battlefield.some(q => q.inst === top));
});
T('Falco: not enough mana: nothing is cast and the counter stays', () => {
  const g = bare(3); const f = falco(g); lands(g, 1); lib(g, 'Big Bruiser', 3);
  const opt = G.topPlay(g).options.find(o => o.via === 'counter');
  check('the option says there is not enough mana', !!opt && !opt.ok && /mana/.test(opt.why), JSON.stringify(opt));
  G.playTop(g, 'counter');
  check('the counter is still on Falco and the card is on top', other(f, 'shield') === 1 && g.library[0].card.name === 'Big Bruiser');
});
T('Falco: leaving the battlefield ends the permission (rechecked when the spell is cast)', () => {
  const g = bare(3); const f = falco(g); lands(g, 2); lib(g, 'Grizzly Bears', 3);
  const top = g.library[0]; G.leavePerm(g, f, [], 'graveyard'); G.flushLeaves(g, []);
  check('no counter option without Falco', !(G.topPlay(g) && G.topPlay(g).options.some(o => o.via === 'counter')));
  top._counterTop = true; const r = G.castCard(g, top, false); top._counterTop = false;
  check('a cast started with the old permission does nothing', !r && g.library[0] === top);
});
T('Falco: a free cast from the top still removes the counter (the additional cost is not skipped)', () => {
  const g = bare(3); const f = falco(g); lib(g, 'Test Bolt', 3);
  const top = g.library[0]; top.freeCast = true; top._counterTop = true; seated(g, null, () => { G.castCard(g, top, false); }); top.freeCast = false; top._counterTop = false; G.flushLeaves(g, []);
  check('the Bolt was cast for free and the shield counter is gone', !g.library.includes(top) && other(f, 'shield') === 0, 'shield ' + other(f, 'shield'));
});
T('Falco: a person chooses the creature and the kind of counter', () => {
  const g = bare(3); const f = falco(g); lands(g, 2); const bear = putOn(g, 'Grizzly Bears'); G.addCounters(g, bear, '+1/+1', 2, [], bear); bear.other = { oil: 1 }; lib(g, 'Grizzly Bears', 3);
  const top = g.library[0], seen = [];
  seated(g, (d, q) => { seen.push(d.kind + ':' + (d.what || '')); if (d.what === 'topCounterCreature') return bear; if (d.kind === 'counterKind') return 'oil counter'; return undefined; }, () => { G.playTop(g, 'counter'); G.flushLeaves(g, []); });
  check('asked which creature, then which kind (the bear has two)', seen.includes('target:topCounterCreature') && seen.includes('counterKind:'), seen.join(' '));
  check('the oil counter went, the +1/+1 counters and the shield stayed', other(bear, 'oil') === 0 && bear.counters === 2 && other(f, 'shield') === 1, `oil ${other(bear, 'oil')} +1 ${bear.counters} shield ${other(f, 'shield')}`);
  check('the spell was cast', g.battlefield.some(q => q.inst === top));
  const g2 = bare(3); falco(g2); lands(g2, 2); lib(g2, 'Grizzly Bears', 3); const t2 = g2.library[0];
  seated(g2, d => d.what === 'topCounterCreature' ? null : undefined, () => { G.playTop(g2, 'counter'); });
  check('declining the creature cancels the cast', g2.library[0] === t2 && !g2.battlefield.some(q => q.inst === t2));
});
T('Falco: the autopilot spares counters: not the shield, but a -1/-1 counter off its own creature', () => {
  const g = bare(3); const f = falco(g); lands(g, 2); lib(g, 'Grizzly Bears', 3);
  const top = g.library[0]; G.castOne(g); G.flushLeaves(g, []);
  check('only the shield counter: nothing is cast from the top', g.library[0] === top && other(f, 'shield') === 1);
  const bear = putOn(g, 'Grizzly Bears'); bear.counters = -1;
  G.castOne(g); G.flushLeaves(g, []);
  check('a -1/-1 counter is removed to cast the top card', !g.library.includes(top) && bear.counters === 0 && other(f, 'shield') === 1, `counters ${bear.counters} lib ${g.library.length}`);
});
T('Falco: the autopilot takes a +1/+1 counter only for a big spell, from a creature with two or more', () => {
  const g = bare(3); falco(g); lands(g, 4); const bear = putOn(g, 'Grizzly Bears'); G.addCounters(g, bear, '+1/+1', 2, [], bear); lib(g, 'Grizzly Bears', 3);
  G.castOne(g); G.flushLeaves(g, []);
  check('a 2-mana top card is not worth a counter', bear.counters === 2 && g.library.length === 3);
  g.library = []; lib(g, 'Big Bruiser', 3); G.castOne(g); G.flushLeaves(g, []);
  check('a 4-mana top card is cast for one +1/+1 counter', bear.counters === 1 && g.library.length === 2, `counters ${bear.counters} lib ${g.library.length}`);
});

// ---------------- Jeleva ----------------
const jelevaCast = (g, lands4) => { for (const n of lands4 || ['Island', 'Swamp', 'Mountain', 'Forest']) putOn(g, n); g.hand = [inst(g, "Jeleva, Nephalia's Scourge")]; const j = g.hand[0]; G.castCard(g, j, false); G.flushLeaves(g, []); return g.battlefield.find(q => q.inst === j); };
T('Jeleva: cast with four mana, each player exiles the top four cards of their library', () => {
  const [g, b] = oppBoard(); lib(g, 'Test Bolt', 2); lib(g, 'Grizzly Bears', 6); lib(b, 'Test Lash', 3); lib(b, 'Forest', 6);
  const p = jelevaCast(g);
  check('Jeleva is on the battlefield, cast for 4 mana', !!p && p.castPaid === 4, p && 'castPaid ' + p.castPaid);
  check('four cards of your library and four of theirs are exiled', g.exile.length === 8 && g.library.length === 4 && b.library.length === 5, `exile ${g.exile.length} lib ${g.library.length}/${b.library.length}`);
  check('they are remembered as exiled with Jeleva', p && (p.jelevaCards || []).length === 8);
});
T('Jeleva: entering without being cast, X is 0 and nothing is exiled', () => {
  const [g, b] = oppBoard(); lib(g, 'Grizzly Bears', 6); lib(b, 'Forest', 6);
  G.enterWithTriggers(g, inst(g, "Jeleva, Nephalia's Scourge"), {}, []); G.flushLeaves(g, []);
  check('nothing exiled', g.exile.length === 0 && g.library.length === 6 && b.library.length === 6);
});
T('Jeleva: a goldfish opponent loses X cards from its library too', () => {
  const g = bare(3); lib(g, 'Grizzly Bears', 6); const l0 = G.ghostLib ? null : null;
  const p = jelevaCast(g);
  check('your four cards are exiled and the opponent library shrank by four', g.exile.length === 4 && g.oppLib === ((g.opts.oppLibrary || (g.opts.oppLife >= 40 ? 99 : 60)) - 7) - 4, 'oppLib ' + g.oppLib);
});
T('Jeleva: attacking casts an instant or sorcery from among the cards exiled with her, free; the rest stays exiled', () => {
  const [g, b] = oppBoard(); lib(g, 'Grizzly Bears', 8); lib(b, 'Forest', 8);
  const p = putOn(g, "Jeleva, Nephalia's Scourge"); p.castPaid = 4;
  lib(g, 'Test Bolt', 1); lib(g, 'Test Lash', 1); lib(g, 'Grizzly Bears', 2); g.library = g.library.slice(-4).concat(g.library.slice(0, -4));
  G.applyEffects(g, [{ type: 'jelevaExile' }], p, [], null); G.flushLeaves(g, []);
  const l0 = b.life, ex0 = g.exile.length; g.combatDone = false;
  G.combat(g); G.flushLeaves(g, []);
  check('a spell was cast without mana: the opponent took 3 (Bolt) or 2 (Lash) plus 1 combat damage', b.life < l0, l0 + ' -> ' + b.life);
  check('exactly one card left the exile, into the graveyard, with no land tapped for it', g.exile.length === ex0 - 1 && g.graveyard.length === 1, `exile ${ex0} -> ${g.exile.length}, yard ${g.graveyard.length}`);
  check('creature cards stay exiled', g.exile.filter(i => i.card.name === 'Grizzly Bears').length === 2);
});
T('Jeleva: the additional cost of the free spell is still paid (discard), or the card stays exiled', () => {
  const [g, b] = oppBoard(); const p = putOn(g, "Jeleva, Nephalia's Scourge"); const toll = inst(g, 'Test Toll'); toll.foreign = false; g.exile.push(toll); p.jelevaCards = [toll];
  const l0 = b.life; G.applyEffects(g, [{ type: 'jelevaCast' }], p, [], null); G.flushLeaves(g, []);
  check('no card in hand to discard: nothing is cast, the Toll stays exiled', g.exile.includes(toll) && b.life === l0 && !g.graveyard.length, `exile ${names(g.exile)} life ${b.life}`);
  g.hand = [inst(g, 'Grizzly Bears')]; G.applyEffects(g, [{ type: 'jelevaCast' }], p, [], null); G.flushLeaves(g, []);
  check('with a card in hand it is discarded and the Toll deals 4', !g.exile.includes(toll) && b.life === l0 - 4 && g.graveyard.some(i => i.card.name === 'Grizzly Bears'), `life ${b.life} yard ${names(g.graveyard)}`);
});
T('Jeleva: a person is asked which spell (or none); declining leaves everything exiled', () => {
  const [g, b] = oppBoard(); const p = putOn(g, "Jeleva, Nephalia's Scourge"); const a = inst(g, 'Test Bolt'), c = inst(g, 'Test Lash'); g.exile.push(a, c); p.jelevaCards = [a, c];
  const l0 = b.life;
  const qs = seated(g, d => d.what === 'jelevaCast' ? null : undefined, () => { G.applyEffects(g, [{ type: 'jelevaCast' }], p, [], null); });
  check('the question lists both spells and is optional', qs.length === 1 && qs[0].d.options.length === 2 && qs[0].q.optional, qs.length + ' questions');
  check('declined: both stay exiled, no damage', g.exile.includes(a) && g.exile.includes(c) && b.life === l0);
  seated(g, d => d.what === 'jelevaCast' ? c : undefined, () => { G.applyEffects(g, [{ type: 'jelevaCast' }], p, [], null); G.flushLeaves(g, []); });
  check('chosen: the Lash is cast (2 damage), the Bolt stays exiled', b.life === l0 - 2 && g.exile.includes(a) && !g.exile.includes(c), `life ${b.life}`);
});
T('Jeleva: cards exiled with an earlier Jeleva object are not available to a new one', () => {
  const [g, b] = oppBoard(); const p1 = putOn(g, "Jeleva, Nephalia's Scourge"); const a = inst(g, 'Test Bolt'); g.exile.push(a); p1.jelevaCards = [a];
  G.leavePerm(g, p1, [], 'graveyard'); G.flushLeaves(g, []); const p2 = putOn(g, "Jeleva, Nephalia's Scourge"); const l0 = b.life;
  G.applyEffects(g, [{ type: 'jelevaCast' }], p2, [], null); G.flushLeaves(g, []);
  check('the new Jeleva casts nothing', g.exile.includes(a) && b.life === l0);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
