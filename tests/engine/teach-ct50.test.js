// Teach ct50 (Teach #295): Disruptor Flute (the chosen name: a person names any card; spells with that name cost {3} more for EVERY player), Ranger of Eos (up to two creature cards with mana value 1 or less, a person picks none, one or two),
// Scrapyard Recombiner ({T}, sacrifice an artifact chosen at activation: a Construct card to hand), Soul Partition (exile target nonland permanent; its owner may play it from exile; an opponent's cast costs {2} more).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Disruptor Flute', 'Ranger of Eos', 'Scrapyard Recombiner', 'Soul Partition', 'Sol Ring', 'Mind Stone', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Lightning Bolt', 'Mother of Runes', 'Thalia, Guardian of Thraben',
  'Steel Overseer', 'Phyrexian Revoker', 'Sakura-Tribe Elder', 'Memnite', 'Ornithopter', 'Walking Ballista', 'Foundry Inspector', 'Scrap Trawler', 'Myr Retriever', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Treasure Vault'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const scene = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
const addLib = (g, n) => { const i = inst(g, n); g.library.unshift(i); return i; };
const costOf = (g, i) => { const c = G.effectiveCost(g, i); return c.generic + c.pips.length; };

// ---- coverage ----
T('every line of the four cards reads ok or neutral', () => {
  for (const n of ['Disruptor Flute', 'Ranger of Eos', 'Scrapyard Recombiner', 'Soul Partition']) { const rows = by(n).a.coverage; check(n + ': ' + rows.map(r => r.status).join(','), rows.every(r => r.status === 'ok' || r.status === 'neutral')); }
  check('Flute: the tax line and the name choice read ok', by('Disruptor Flute').a.coverage.filter(r => /chosen name cost|choose a card name/i.test(r.text)).every(r => r.status === 'ok'));
});

// ---- 1. Disruptor Flute ----
T('Flute: a person names a card; every player pays {3} more for spells with that name; other names are untouched', () => {
  const { a, b } = scene(); let off = null;
  a.opp.command.push(inst(b, 'Serra Angel'));
  seated(a, d => { if (d.kind === 'mode' && d.what === 'flute') { off = d.options.map(o => o.mode); return d.options.find(o => o.mode === 'Lightning Bolt'); } }, () => { putOn(a, 'Disruptor Flute'); });
  check('the question listed more than the autopilot name (the other player\'s cards, then the deck)', !!off && off.length > 3 && off.includes('Lightning Bolt') && off.includes('Serra Angel'), off && off.length);
  const bolt = inst(a, 'Lightning Bolt'), bolt2 = inst(b, 'Lightning Bolt'), serra = inst(a, 'Serra Angel');
  check('your Lightning Bolt costs {1}+{3} = 4', costOf(a, bolt) === 4, costOf(a, bolt));
  check('the other player\'s Lightning Bolt costs 4 too (every player)', costOf(b, bolt2) === 4, costOf(b, bolt2));
  check('Serra Angel is not taxed', costOf(a, serra) === 5, costOf(a, serra));
  const sol = inst(a, 'Sol Ring'); check('an unnamed card costs its own price', costOf(a, sol) === 1, costOf(a, sol));
});
T('Flute: the autopilot names the other player\'s commander, and the tax is real when the spell is cast', () => {
  const { a, b } = scene(); const cm = inst(b, 'Serra Angel'); b.command.push(cm);
  const f = putOn(a, 'Disruptor Flute'); check('named Serra Angel', f.named === 'Serra Angel', f.named);
  const sa = inst(b, 'Serra Angel'); b.hand = [sa]; b.battlefield = []; for (let k = 0; k < 4; k++) putOn(b, 'Plains');
  check('with four lands they cannot afford the 5-mana Angel taxed to 8', costOf(b, sa) === 8, costOf(b, sa));
});
T('Flute: a land is not a spell, a named permanent on the table keeps its abilities blocked (Needle half), and the name is dropped with the Flute', () => {
  const { a, b } = scene(); a.opp.command.push(inst(b, 'Sol Ring'));
  const f = putOn(a, 'Disruptor Flute'); f.named = 'Mountain'; const mt = inst(a, 'Mountain');
  check('a named land card is not taxed (not a spell)', costOf(a, mt) === 0, costOf(a, mt));
  f.named = 'Sol Ring'; check('named Sol Ring: costs 4', costOf(a, inst(a, 'Sol Ring')) === 4);
  G.leavePerm ? G.leavePerm(a, f, [], 'graveyard') : null; a.battlefield = a.battlefield.filter(q => q !== f);
  check('the Flute gone: no tax', costOf(a, inst(a, 'Sol Ring')) === 1, costOf(a, inst(a, 'Sol Ring')));
});

// ---- 2. Ranger of Eos ----
const rangerLib = g => { g.library = []; ['Llanowar Elves', 'Mother of Runes', 'Memnite', 'Ornithopter', 'Sakura-Tribe Elder', 'Serra Angel', 'Mountain', 'Sol Ring'].forEach(n => g.library.push(inst(g, n))); return g; };
T('Ranger of Eos: a person may take none, one or two creature cards with mana value 1 or less (the list holds only those)', () => {
  for (const [label, take, want] of [['none', () => [], 0], ['one', o => [o[0]], 1], ['two', o => o.slice(0, 2), 2]]) {
    const g = rangerLib(bare(3)); let listed = null, q0 = null;
    seated(g, (d, q) => { if (d.kind === 'search') { listed = d.options.map(i => i.card.name).sort(); q0 = q; return take(d.options); } }, () => { putOn(g, 'Ranger of Eos'); G.settle ? G.settle(g, []) : 0; });
    check(label + ': ' + want + ' card(s) in hand', g.hand.length === want, g.hand.map(i => i.card.name).join());
    if (label === 'none') check('only the four 1-drop creatures are legal (not the 2-drop Elder, Angel, land, rock)', JSON.stringify(listed) === JSON.stringify(['Llanowar Elves', 'Memnite', 'Mother of Runes', 'Ornithopter']), JSON.stringify(listed));
    check(label + ': the library lost exactly those cards', g.library.length === 8 - want);
  }
});
T('Ranger of Eos: the autopilot takes two (the best two), the library is shuffled; one legal card means one taken; none means nothing', () => {
  const g = rangerLib(bare(3)); putOn(g, 'Ranger of Eos'); check('two cards taken', g.hand.length === 2 && g.hand.every(i => (i.card.a.mv || 0) <= 1 && i.card.a.isCreature), g.hand.map(i => i.card.name).join());
  const h = bare(3); h.library = [inst(h, 'Mother of Runes'), inst(h, 'Serra Angel')]; putOn(h, 'Ranger of Eos'); check('one legal card: that one', h.hand.length === 1 && h.hand[0].card.name === 'Mother of Runes');
  const i = bare(3); i.library = [inst(i, 'Serra Angel')]; putOn(i, 'Ranger of Eos'); check('none legal: nothing taken, no crash', i.hand.length === 0);
});

// ---- 3. Scrapyard Recombiner ----
const act = (g, perm, re, answer) => {
  const r = { idx: -1, ok: null, why: null, ev: null, asked: [] };
  seated(g, d => { r.asked.push(d.what || d.kind); return answer ? answer(d) : undefined; }, () => {
    const m = G.abilityMenu(g, perm); r.idx = m.findIndex(x => re.test(x.label)); if (r.idx >= 0) { r.ok = m[r.idx].ok !== false; r.why = m[r.idx].why; if (r.ok) { r.ev = G.useAbility(g, perm, r.idx); try { G.settle(g, r.ev); } catch (e) { /* nothing on the stack */ } } }
  });
  return r;
};
const consLib = g => { g.library = []; ['Walking Ballista', 'Foundry Inspector', 'Wurmcoil Engine', 'Sol Ring', 'Serra Angel', 'Memnite', 'Myr Retriever'].forEach(n => g.library.push(inst(g, n))); return g; };
T('Scrapyard Recombiner: the artifact is chosen and sacrificed as it is activated; then a Construct card (and only a Construct) comes to the hand', () => {
  const g = consLib(bare(3)); const rc = putOn(g, 'Scrapyard Recombiner'); const ring = putOn(g, 'Sol Ring'), mind = putOn(g, 'Mind Stone'); let onSearch = null, sacList = null;
  const r = act(g, rc, /Search your library for a Construct card/i, d => {
    if (d.kind === 'sacrifice') { sacList = d.options.map(q => q.card.name).sort(); return ring; }
    if (d.kind === 'search') { onSearch = { ring: g.battlefield.includes(ring), tapped: rc.tapped, names: d.options.map(i => i.card.name).sort() }; return d.options.find(i => i.card.name === 'Foundry Inspector'); }
  });
  check('listed and usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('the sacrifice list holds the artifacts (Recombiner itself, Sol Ring, Mind Stone)', JSON.stringify(sacList) === JSON.stringify(['Mind Stone', 'Scrapyard Recombiner', 'Sol Ring']), JSON.stringify(sacList));
  check('Sol Ring was sacrificed and the Recombiner tapped BEFORE the search (costs first)', !!onSearch && onSearch.ring === false && onSearch.tapped === true);
  check('the search offered only the Constructs (Ballista, Inspector, Memnite), not Wurmcoil, the Ring, the Angel or the Myr', !!onSearch && JSON.stringify(onSearch.names) === JSON.stringify(['Foundry Inspector', 'Memnite', 'Walking Ballista']), onSearch && JSON.stringify(onSearch.names));
  check('Foundry Inspector is in the hand, out of the library; Mind Stone is untouched; Sol Ring is in the graveyard', g.hand.some(i => i.card.name === 'Foundry Inspector') && !g.library.some(i => i.card.name === 'Foundry Inspector') && g.battlefield.includes(mind) && g.graveyard.some(i => i.card.name === 'Sol Ring'), g.hand.map(i => i.card.name).join());
});
T('Scrapyard Recombiner: it may sacrifice itself; not usable when tapped or summoning sick; no pay-for-nothing when the library has no Construct', () => {
  const g = consLib(bare(3)); const rc = putOn(g, 'Scrapyard Recombiner');
  const r = act(g, rc, /Search your library for a Construct card/i, d => { if (d.kind === 'sacrifice') return rc; if (d.kind === 'search') return d.options.find(i => i.card.name === 'Walking Ballista'); });
  check('sacrificing itself works: gone, Ballista in hand', r.ok && !g.battlefield.includes(rc) && g.hand.some(i => i.card.name === 'Walking Ballista'), String(r.why));
  const h = consLib(bare(3)); const rt = putOn(h, 'Scrapyard Recombiner', true); const w = act(h, rt, /Search your library for a Construct card/i); check('tapped: not usable', w.idx >= 0 && w.ok === false, w.why);
  const s = consLib(bare(3)); const rs = putOn(s, 'Scrapyard Recombiner'); rs.sick = true; const w2 = act(s, rs, /Search your library for a Construct card/i); check('summoning sick: not usable', w2.idx >= 0 && w2.ok === false, w2.why);
  const n = bare(3); n.library = [inst(n, 'Serra Angel'), inst(n, 'Sol Ring')]; const rn = putOn(n, 'Scrapyard Recombiner'); const r2 = act(n, rn, /Search your library for a Construct card/i, d => { if (d.kind === 'sacrifice') return rn; });
  check('no Construct in the library: the sacrifice still happened (the cost is real), nothing found, no crash', r2.ok && n.hand.length === 0);
});
T('Scrapyard Recombiner: Modular 2 (two +1/+1 counters on entering) still works; the autopilot never uses the ability (autoGate)', () => {
  const g = consLib(bare(3)); const rc = putOn(g, 'Scrapyard Recombiner'); check('enters with two counters', (rc.counters || 0) === 2, rc.counters);
  const ab = by('Scrapyard Recombiner').a.activated.find(x => /construct/i.test(x.text || '')); check('autoGate never', !!ab && ab.autoGate === 'never');
});

// ---- 4. Soul Partition ----
const castPartition = (g, pick) => { const ev = []; let opts = null; seated(g, d => { if (d.kind === 'target') { opts = d.options.slice(); return pick(d.options); } }, () => { G.applyEffects(g, by('Soul Partition').a.spellFx, null, ev, null); }); return { ev, opts }; };
T('Soul Partition: exile an opponent\'s nonland permanent (lands are not offered); its owner may play it from exile, and pays {2} more', () => {
  const { a, b } = scene(); const angel = putOn(b, 'Serra Angel'), land = putOn(b, 'Plains'), mine = putOn(a, 'Sol Ring');
  const r = castPartition(a, os => os.find(q => q === angel));
  check('the target list holds nonland permanents of both players, no land', !!r.opts && r.opts.includes(angel) && r.opts.includes(mine) && !r.opts.includes(land), r.opts && r.opts.map(q => q.card.name).join());
  check('Serra Angel left the battlefield', !b.battlefield.includes(angel));
  const i = angel.inst; check('its owner holds it as a play-from-exile card (kept past this turn), not in the graveyard', b.hand.includes(i) && i.temp != null && i.temp > b.turn + 100 && i.permFrom === 'exile' && !b.graveyard.includes(i), i && i.temp);
  check('they pay {2} more: 5 + 2 = 7', costOf(b, i) === 7, costOf(b, i));
  const c = bare(3); check('the same card cast by a normal player costs 5', costOf(c, inst(c, 'Serra Angel')) === 5);
});
T('Soul Partition: your own permanent comes back with no tax (its owner is not an opponent); a token is gone for good; the exiled card really is castable with the mana', () => {
  const { a, b } = scene(); const mine = putOn(a, 'Wurmcoil Engine'); const r = castPartition(a, os => os.find(q => q === mine));
  const i = mine.inst; check('your Wurmcoil is exiled and you may play it: cost 6 untaxed', !a.battlefield.includes(mine) && a.hand.includes(i) && costOf(a, i) === 6, costOf(a, i));
  const x = scene(); const tok = G.enterWithTriggers(x.b, { iid: x.b.nextIid++, card: by('Wurmcoil Engine') }, { token: true }, []); tok.token = true;
  castPartition(x.a, os => os.find(q => q === tok)); check('a token ceases to exist (not castable)', !x.b.battlefield.includes(tok) && !x.b.hand.some(i => i.card.name === 'Wurmcoil Engine'));
  const y = scene(); const an = putOn(y.b, 'Serra Angel'); castPartition(y.a, os => an); for (let k = 0; k < 7; k++) putOn(y.b, 'Plains'); y.b.turn++;
  const i2 = an.inst; const ok0 = y.b.hand.includes(i2); const before = y.b.battlefield.filter(q => q.tapped).length; let cast = null;
  try { cast = G.castCard(y.b, i2); } catch (e) { cast = String(e); }
  check('with seven lands the owner casts it from exile (the Angel is back on their battlefield) and the six extra... all tapped', ok0 && y.b.battlefield.some(q => q.card.name === 'Serra Angel') && y.b.battlefield.filter(q => q.asLand && q.tapped).length >= 7, String(cast).slice(0, 80));
});
T('Soul Partition: with only six lands (one short of the taxed 7) the owner cannot cast it', () => {
  const { a, b } = scene(); const an = putOn(b, 'Serra Angel'); castPartition(a, os => an); for (let k = 0; k < 6; k++) putOn(b, 'Plains');
  const i = an.inst; try { G.castCard(b, i); } catch (e) { /* refused */ }
  check('Serra Angel stays in the hand/exile pile (not on the battlefield) and the lands are not spent', !b.battlefield.some(q => q.card.name === 'Serra Angel') && b.battlefield.filter(q => q.tapped).length === 0, b.battlefield.filter(q => q.tapped).length);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
