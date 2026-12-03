// Frodo/Ring deck: temptations over 600 simulated games (part of ring.test.js).
// (Split out of ring.test.js so each file runs well under 60 s: its header and helpers are copied so this file runs alone.)
const fs = require('fs');
const G = require('../../goldfish/static/sim.js');
const r = JSON.parse(fs.readFileSync(require('path').join(__dirname, '..', 'fixtures', 'frodo-loaded.json'), 'utf8'));
const deck = G.buildDeck(r.cards, r.tokens);
const OPTS = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const byName = n => deck.unique.find(c => c.name.startsWith(n));
const fresh = () => { const g = G.newGame(deck, OPTS, 3); g.turn = 1; g.library = g.library.slice(0, 50); return g; };
const put = (g, name) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: byName(name) }, {}, []); p.sick = false; return p; };
const spec = name => ({ type: 'token', n: 1, creature: false, artifact: true, name });
const soldierSpec = { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' };
const soldiers = g => g.battlefield.filter(p => p.token && p.card.name === 'Soldier');
const makeSoldier = g => { G.createTokens(g, soldierSpec, 1, [], null); const s = soldiers(g).slice(-1)[0]; s.sick = false; return s; };
const mana = (g, ...cols) => cols.forEach(c => g.floating.push({ src: null, colors: new Set([c]), floating: true }));
const add = (g, p, kind, n) => G.addCounters(g, p, kind, n, [], null);


let tempts = [], frodoCasts = 0, N = 600;
for (let i = 0; i < N; i++) { const gg = G.simulate(deck, OPTS, (11 + i * 7919) >>> 0); tempts.push(gg.ring.tempts); }
const hist = [0, 1, 2, 3, 4].map(k => tempts.filter(t => (k === 4 ? t >= 4 : t === k)).length / N * 100);
console.log(`\ntemptations by turn 10 over ${N} games: 0: ${hist[0].toFixed(0)}%  1: ${hist[1].toFixed(0)}%  2: ${hist[2].toFixed(0)}%  3: ${hist[3].toFixed(0)}%  4+: ${hist[4].toFixed(0)}%`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
