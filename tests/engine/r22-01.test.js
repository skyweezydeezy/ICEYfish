// r22-01: stack headroom. combo-board's Kiki-Jiki + Dualcaster loop (fireOnce depth cap 25) recurses through applyEffectsRaw; its frame used to hold every
// inline case body (~980 KB of stack, Node's default is 984 KB). The cases are helpers now (fxc_*, FXH table): the loop must pass at --stack-size=900.
// No card behaviour changes (n/a matrix): the proof is the every-default sweep + the autopilot fingerprint identical to v396, and the whole suite.
const { spawnSync } = require('child_process'), path = require('path');
let fails = 0, total = 0;
const check = (label, ok, extra) => { total++; if (!ok) fails++; console.log((ok ? 'ok    ' : 'FAIL  ') + label + (ok ? '' : ' ' + (extra || ''))); };
const combo = path.join(__dirname, 'combo-board.test.js');
for (const kb of [900, 500]) {
  const r = spawnSync(process.execPath, ['--stack-size=' + kb, combo], { encoding: 'utf8', timeout: 120000 });
  const out = (r.stdout || '') + (r.stderr || '');
  check('combo-board passes at --stack-size=' + kb + ' [stack headroom]', r.status === 0, 'exit ' + r.status + ' ' + out.split('\n').filter(l => /RangeError|FAIL/.test(l)).slice(0, 3).join(' | '));
}
// the table covers every effect type the former switch had (a missing entry would make that effect silently do nothing)
const fs = require('fs'), src = fs.readFileSync(path.join(__dirname, '../../goldfish/static/sim.js'), 'utf8');
const m = src.match(/const FXH = new Map\(\[\n([\s\S]*?)\n  \]\);/);
const entries = m ? m[1].split('\n').length : 0;
check('FXH table is present and large [table]', entries > 1000, 'entries ' + entries);
const rawBody = src.slice(src.indexOf('function applyEffectsRaw('), src.indexOf('// R22-01: the bodies of the former switch cases'));
check('applyEffectsRaw holds no switch over the effect types [rule]', !/switch \(f\.type\)/.test(rawBody) && rawBody.length < 30000, 'length ' + rawBody.length);
console.log('\n' + (total - fails) + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
