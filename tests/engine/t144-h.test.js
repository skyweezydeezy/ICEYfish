// T-144 group H (CR 602.2 / 702.29): abilities from the command zone, the hand and the graveyard go on the stack after the cost is paid: Derevi (put from the command zone), Talon Gates of Madara (put from the hand), Channel (Colossal Skyturtle), Cycling, Cauldron Familiar's Food sacrifice, and Grim Monolith's "{3}: untap it".
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Derevi, Empyrial Tactician', 'Talon Gates of Madara', 'Colossal Skyturtle', 'Cauldron Familiar', 'Grim Monolith', 'Decree of Annihilation', 'Lightning Bolt', 'Mountain', 'Island', 'Plains', 'Forest', 'Swamp'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const match2 = (on) => { const g = bare(3), b = bare(4); G.linkMatch(g, b); for (const x of [g, b]) x.opts = Object.assign({}, x.opts, { priority: on !== false }); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); g.turn = 6; g.activeTurn = true; b.activeTurn = false; return [g, b]; };
const idxOf = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));

// One scene per ability: paid when the opponent is asked (snap), done afterwards, and in one piece with priority off.
// setup(g) returns { p, re, snap(g), cost(snap0, snap1), done(g) }
const scene = (name, setup) => {
  T(name + ': the cost is paid, the opponent is asked, then the effect happens', () => {
    const [a, b] = match2(true); const s = setup(a); const i = idxOf(a, s.p, s.re);
    check(name + ': the ability is offered and payable', i >= 0 && G.abilityMenu(a, s.p)[i].ok, JSON.stringify(G.abilityMenu(a, s.p)));
    const before = s.snap(a); let seen = null;
    const qs = seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = s.snap(a); return undefined; }, () => { G.useAbility(a, s.p, i); });
    check(name + ': the opponent was asked at the stack step', !!seen);
    check(name + ': at that moment the cost was paid and the effect not yet', seen && s.cost(before, seen), JSON.stringify(seen));
    check(name + ': afterwards the effect happened', s.done(a), JSON.stringify(s.snap(a)));
    check(name + ': the stack is empty afterwards', (a.match.stack || []).length === 0);
  });
  T(name + ': with priority off it resolves in one piece and nothing is asked', () => {
    const [a, b] = match2(false); const s = setup(a); const i = idxOf(a, s.p, s.re);
    const qs = seated(b, null, () => { G.useAbility(a, s.p, i); });
    check(name + ': no priority question', qs.filter(x => x.d.kind === 'priority').length === 0);
    check(name + ': the effect happened', s.done(a), JSON.stringify(s.snap(a)));
  });
};
const untapped = g => g.battlefield.filter(q => !q.tapped && q.card.a.isLand).length;

scene('Derevi (command zone)', g => { const p = inst(g, 'Derevi, Empyrial Tactician'); g.command.push(p); lands(g, 4, 'Forest'); lands(g, 1, 'Island'); lands(g, 1, 'Plains'); return { p, re: /command zone/, snap: x => ({ cmd: x.command.includes(p), bf: x.battlefield.some(q => q.card === p.card), free: untapped(x) }), cost: (b0, s1) => s1.free < b0.free && s1.cmd && !s1.bf, done: x => !x.command.includes(p) && x.battlefield.some(q => q.card === p.card) }; });
scene('Talon Gates (hand)', g => { const p = inst(g, 'Talon Gates of Madara'); g.hand.push(p); lands(g, 5, 'Mountain'); return { p, re: /from your hand/, snap: x => ({ hand: x.hand.includes(p), bf: x.battlefield.some(q => q.card === p.card), free: untapped(x) }), cost: (b0, s1) => s1.free < b0.free && s1.hand && !s1.bf, done: x => !x.hand.includes(p) && x.battlefield.some(q => q.card === p.card) }; });
scene('Channel (Colossal Skyturtle)', g => { const p = inst(g, 'Colossal Skyturtle'); g.hand.push(p); const c = inst(g, 'Lightning Bolt'); g.graveyard.push(c); lands(g, 3, 'Forest'); return { p, re: /return a card/, snap: x => ({ gy: x.graveyard.includes(p), back: x.hand.includes(c), free: untapped(x) }), cost: (b0, s1) => s1.free < b0.free && s1.gy && !s1.back, done: x => x.hand.length === 1 && (x.hand.includes(c) || x.hand.includes(p)) }; });
scene('Cycling (Decree of Annihilation)', g => { const p = inst(g, 'Decree of Annihilation'); g.hand.push(p); lands(g, 7, 'Mountain'); const n0 = g.hand.length; return { p, re: /^Cycling/, snap: x => ({ gy: x.graveyard.includes(p), hand: x.hand.length, lands: x.battlefield.filter(q => q.card.a.isLand).length }), cost: (b0, s1) => s1.gy && s1.hand === b0.hand - 1, done: x => x.graveyard.includes(p) && x.hand.length === n0 && x.hand.length === n0 }; });
scene('Cauldron Familiar (Food)', g => { const p = inst(g, 'Cauldron Familiar'); g.graveyard.push(p); G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: false, name: 'Food', artifact: true }, 1, [], null); const f = g.battlefield.find(q => q.token && q.card.name === 'Food'); return { p, re: /Sacrifice a Food/, snap: x => ({ gy: x.graveyard.includes(p), bf: x.battlefield.some(q => q.card === p.card), food: x.battlefield.includes(f) }), cost: (b0, s1) => !s1.food && s1.gy && !s1.bf, done: x => !x.graveyard.includes(p) && x.battlefield.some(q => q.card === p.card) }; });
scene('Grim Monolith (untap)', g => { lands(g, 5, 'Island'); const p = putOn(g, 'Grim Monolith'); p.tapped = true; return { p, re: /^Untap Grim Monolith$/, snap: x => ({ tapped: p.tapped, free: untapped(x) }), cost: (b0, s1) => s1.tapped && s1.free < b0.free, done: x => !p.tapped }; });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
