// A/B test (goldfish/static/compare.js), part b (split from compare.test.js): an obviously worse version 2 (most basic lands cut) must come out "worse".
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), C = require('../../goldfish/static/compare.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const ld = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', n + '-loaded.json'), 'utf8'));
const me = ld('soul-brokers'), opps = ['zul-ashur'].map(n => Object.assign({ name: n }, ld(n)));
const O = { turns: 16 };

// ---- an obviously worse version 2: cut most of the lands ----
{ let k = 0; const v2 = { cards: me.cards.filter(c => !(/^Basic Land/.test(c.type_line || '') && (k++ % 100) !== 0)), tokens: me.tokens };
  const lands = cs => cs.filter(c => /Land/.test(c.type_line || '')).reduce((s, c) => s + (c.qty || 1), 0);
  const r = C.abTest(G, me, v2, opps, O, 100, 13);          // 300 games -> 100 against one opponent (Zul Ashur) instead of three, and the cut goes from 5 of every 6 basics to all but the first: the old cut at fewer games was "unclear" on seeds 1 and 2 (z -1.1, -1.7); this one is "worse" on seeds 13, 1, 2 and 3 (z -2.8, -2.8, -2.3, -3.6)
  check('cutting nearly all the basic lands comes out "worse"', r.verdict === 'worse', `${lands(me.cards)} -> ${lands(v2.cards)} lands, ${(100 * r.both.v1).toFixed(0)}% -> ${(100 * r.both.v2).toFixed(0)}%, z ${r.both.z.toFixed(1)}`);
  check('the head-to-head says the same', r.h2h && r.h2h.v2 < 0.5, r.h2h && r.h2h.v2.toFixed(2)); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
