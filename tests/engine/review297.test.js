// review297: Codex findings on the Blood Bank Teach bundle (PR #297, commit 9c70ad1): madness + Necropotence, Reactor Raid cast triggers, Verge land types, Shared Animosity granted types, Winds of Abandon overload valuation, Black Market Connections empty library.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const find = n => { const c = L.db().byName.get(n) || L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return c; };
const Source = require(path.join(ROOT, 'goldfish', 'static', 'source.js'));
const entries = Source.parseDecklist(fs.readFileSync(path.join(ROOT, 'goldfish', 'static', 'decks', 'blood-bank.txt'), 'utf8'));
const cards = []; for (const e of entries) { const c = find(e.name); const hit = cards.find(x => x.name === c.name); if (hit) hit.qty += e.qty; else cards.push(Object.assign({}, c, { qty: e.qty, commander: e.commander })); }
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const enter = (g, n) => G.enterWithTriggers(g, inst(g, n), {}, []);
const lands = (g, k) => { for (let i = 0; i < k; i++) putOn(g, 'Swamp'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const cast = (g, n, force) => { const i = inst(g, n); g.hand.push(i); const ev = G.castCard(g, i, force) || []; try { G.sba(g, ev); } catch (e) { if (process.env.DBG) console.log('settle threw', e.message); } G.flushLeaves(g, ev); return { i, ev }; };
const tokens = (g, t) => g.battlefield.filter(p => p.token && (!t || p.card.name === t));
const names = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).join();
const pow = (g, p) => G.powerOf(g, p);
const edgar = g => g.command.find(i => i.card.name === 'Edgar Markov');
const kill = (g, p) => { G.leavePerm(g, p, [], 'graveyard'); G.flushLeaves(g, []); };
const fight = g => { const ev = G.combat(g) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, []); return ev; };
const duel = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
const isC = q => /Creature/.test(q.card.type_line || '');
const poolOf = (g, cost) => G.canPay(G.parseCost(cost), G.allUnits(g));
const abil = (g, perm, re) => { const m = G.abilityMenu(g, perm), i = m.findIndex(x => re.test(x.label + ' ' + (x.cost || ''))); return { m, i, ok: i >= 0 && m[i].ok !== false, why: i >= 0 ? m[i].why : 'not listed' }; };
const useA = (g, perm, i) => { const ev = G.useAbility(g, perm, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const colorsOfPool = g => { const s = new Set(); for (const u of G.allUnits(g)) for (const c of u.colors) s.add(c); return s; };

T('1 Madness + Necropotence: Markov Baron discarded is still cast for its madness cost (then it is on the battlefield, not exiled)', () => {
  const g = bare(3); putOn(g, 'Necropotence'); lands(g, 3); const mb = inst(g, 'Markov Baron'); g.hand = [mb]; G.discardWorst(g, [], null);
  check('on the battlefield via madness', g.battlefield.some(q => q.inst === mb || q.card.name === 'Markov Baron'), 'bf ' + names(g) + ' gy ' + g.graveyard.length + ' ex ' + g.exile.length);
  const h = bare(3); putOn(h, 'Necropotence'); const m2 = inst(h, 'Markov Baron'); h.hand = [m2]; G.discardWorst(h, [], null);
  check('with no mana it is exiled (Necropotence), not left in the graveyard', h.exile.includes(m2) && !h.graveyard.includes(m2));
});
T('2 Reactor Raid is a spell: Aetherflux Reservoir triggers on the cast', () => {
  const g = bare(3); lands(g, 3); putOn(g, 'Aetherflux Reservoir'); const m = inst(g, 'Midgar, City of Mako // Reactor Raid'); g.hand.push(m); const r = abil(g, m, /reactor raid/i);
  const l0 = g.life, sc0 = g.spellsCast || 0; if (r.ok) seated(g, d => (d.kind === 'sacrifice' ? null : undefined), () => { useA(g, m, r.i); });
  check('the menu entry exists', r.ok, r.why); check('Reservoir gained 1 life', g.life === l0 + 1, g.life - l0); check('spellsCast went up', (g.spellsCast || 0) === sc0 + 1, (g.spellsCast || 0) - sc0);
});
T('3 Blazemire Verge: Urborg makes it a Swamp so {R} is on; without it, not', () => {
  const g = bare(3); putOn(g, 'Blazemire Verge'); check('alone: no red', !colorsOfPool(g).has('R'), [...colorsOfPool(g)].join());
  const h = bare(3); putOn(h, 'Blazemire Verge'); putOn(h, 'Urborg, Tomb of Yawgmoth'); check('with Urborg: red is on', colorsOfPool(h).has('R'), [...colorsOfPool(h)].join());
});
T('4 Shared Animosity counts a granted creature type', () => {
  const g = bare(3); putOn(g, 'Shared Animosity'); const a1 = putOn(g, 'Vampire of the Dire Moon'); G.createTokens(g, { type: 'token', n: 1, creature: true, p: 3, t: 3, colors: ['R'], subtypes: ['Ogre'], keywords: [], name: 'Ogre' }, 1, [], null);
  const og = tokens(g, 'Ogre')[0]; og.sick = false; og.addTypes = ['Vampire']; const b1 = pow(g, a1), b3 = pow(g, og); fight(g);
  check('the Vampire gets +1 from the stolen-Vampire Ogre', pow(g, a1) === b1 + 1, b1 + '->' + pow(g, a1)); check('and so does the Ogre', pow(g, og) === b3 + 1, b3 + '->' + pow(g, og));
});
T('5 Winds of Abandon is overloaded by the autopilot against a wide board', () => {
  const s = duel(); lands(s.a, 6); for (let i = 0; i < 2; i++) putOn(s.a, 'Plains'); for (let i = 0; i < 6; i++) putOn(s.b, 'Vampire of the Dire Moon');
  const w = inst(s.a, 'Winds of Abandon'); s.a.hand.push(w); G.castCard(s.a, w); try { G.settle(s.a, []); } catch (e) { /* nothing queued */ } G.flushLeaves(s.a, []);
  const left = s.b.battlefield.filter(isC).length; check('all six exiled', left === 0, left + ' left');
  const t = duel(); lands(t.a, 8); for (let i = 0; i < 2; i++) putOn(t.a, 'Plains'); putOn(t.b, 'Vampire of the Dire Moon'); const w2 = inst(t.a, 'Winds of Abandon'); t.a.hand.push(w2); G.castCard(t.a, w2);
  check('one opposing creature: the plain {W} cast, not the overload (few lands tapped)', t.a.battlefield.filter(q => q.asLand && q.tapped).length <= 2, t.a.battlefield.filter(q => q.asLand && q.tapped).length);
});
T('6 Black Market Connections: Buy Information with an empty library still draws (and loses the game)', () => {
  const s = duel(); const g = s.a; g.library = g.library.slice(0, 1); g.life = 30; putOn(g, 'Black Market Connections'); seated(g, d => { if (d.kind === 'mode') return d.options.filter(o => o.mode === 'buy'); }, () => { G.beginTurn(g); });
  check('the player lost for drawing from an empty library', g.match && g.match.winner != null && /deck|librar/i.test(String(g.match.reason)), JSON.stringify({ w: g.match && g.match.winner === s.b, r: g.match && g.match.reason, life: g.life }));
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
