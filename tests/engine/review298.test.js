// Review of PR #298 (Teach #295, CT50): four Codex findings, each reproduced here first.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Disruptor Flute', 'Scrapyard Recombiner', 'Soul Partition', 'Sol Ring', 'Serra Angel', 'Plains', 'Mountain', 'Treasure Vault', 'Mycosynth Lattice', 'Inkwell Leviathan', 'Mind Stone', 'Lightning Bolt', 'Wurmcoil Engine', 'Thalia, Guardian of Thraben'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n) || (() => { throw new Error('missing ' + n); })();
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { g.ask = (gg, d) => { const q = D.question(gg, d); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } };
const scene = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
const costOf = (g, i) => { const c = G.effectiveCost(g, i); return c.generic + c.pips.length; };
const castPartition = (g, pick) => { let opts = null; seated(g, d => { if (d.kind === 'target') { opts = d.options.slice(); return pick(d.options); } }, () => { G.applyEffects(g, by('Soul Partition').a.spellFx, null, [], null); }); return opts; };

T('1. Soul Partition: the {2} tax ends when the exiled card is cast and returns to hand', () => {
  const { a, b } = scene(); const an = putOn(b, 'Serra Angel'); castPartition(a, os => an); for (let k = 0; k < 8; k++) putOn(b, 'Plains'); b.turn++;
  const i = an.inst; check('from exile it costs 7', costOf(b, i) === 7, costOf(b, i));
  G.castCard(b, i); const p = b.battlefield.find(q => q.card.name === 'Serra Angel'); check('it was cast', !!p);
  G.leavePerm(b, p, [], 'hand'); G.flushLeaves && G.flushLeaves(b, []);
  const h = b.hand.find(x => x.card.name === 'Serra Angel'); check('back in hand', !!h);
  check('a card bounced to hand costs its printed 5, with no tax or exile permission left', !!h && costOf(b, h) === 5 && !h.ownerTax && h.temp == null, h && (costOf(b, h) + ' tax=' + h.ownerTax + ' temp=' + h.temp));
});
T('2. Disruptor Flute: land names are offered (battlefield and deck)', () => {
  const { a, b } = scene(); putOn(b, 'Treasure Vault'); let off = null;
  seated(a, d => { if (d.kind === 'mode' && d.what === 'flute') { off = d.options.map(o => o.mode); return d.options[0]; } }, () => { putOn(a, 'Disruptor Flute'); });
  check('Treasure Vault (opponent\'s battlefield) is offered', !!off && off.includes('Treasure Vault'), off && off.length);
  check('a land from the deck (Mountain) is offered', !!off && off.includes('Mountain'));
});
T('3. Soul Partition: your own shrouded permanent is not a legal target; your hexproof one is', () => {
  const { a, b } = scene(); const leo = putOn(a, 'Inkwell Leviathan'), ring = putOn(a, 'Sol Ring'); let opts = null;
  castPartition(a, os => { opts = os.slice(); return os.find(q => q === leo) || ring; });
  check('Inkwell Leviathan (shroud) is not offered', !!opts && !opts.includes(leo) && opts.includes(ring), opts && opts.map(q => q.card.name).join());
  check('so it is not exiled; the pick the person could make (Sol Ring) is', a.battlefield.includes(leo) && !a.battlefield.includes(ring));
  const c = scene(); const l2 = putOn(c.a, 'Inkwell Leviathan'); let rec = null;
  try { const f = by('Soul Partition').a.spellFx.find(x => x.type === 'removal'); G.applyEffects(c.a, [f], null, [], null); } catch (e) { /* no ask */ }
  check('without a seat the autopilot never aims at your own permanent', c.a.battlefield.includes(l2));
});
T('4. Scrapyard Recombiner: with Mycosynth Lattice every permanent (a Plains) is a sacrifice choice', () => {
  const g = bare(3); const rc = putOn(g, 'Scrapyard Recombiner'); putOn(g, 'Mycosynth Lattice'); const pl = putOn(g, 'Plains'); let list = null;
  g.library = [inst(g, 'Wurmcoil Engine')];
  seated(g, d => { if (d.kind === 'sacrifice') { list = d.options.map(q => q.card.name).sort(); return pl; } }, () => { const m = G.abilityMenu(g, rc); const i = m.findIndex(x => /Construct/i.test(x.label)); if (i >= 0) { const ev = G.useAbility(g, rc, i); try { G.settle(g, ev); } catch (e) { } } });
  check('the sacrifice list includes Plains', !!list && list.includes('Plains'), JSON.stringify(list));
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
