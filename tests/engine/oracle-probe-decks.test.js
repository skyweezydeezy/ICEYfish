// r11-06: part 2 of oracle-probe.test.js (split: the single file ran 62 s locally, over the 60 s budget). The probe over EVERY card of the built-in decks, same assertions as before.
const fs = require('fs'), path = require('path');
const P = require('../../tools/engine/oracle-probe.js'), G = P.G;
G.setOracleLog(true);          // the probe reads the Oracle log (part 1 left it on)
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
// ---- 2. the probe over the built-in decks
const qf = path.join(__dirname, '..', '..', 'docs', 'teach', 'oracle-probe-queue.txt');
const queued = new Set(fs.readFileSync(qf, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')));
const { rows, cards } = P.runDecks(null, 2, 12);
check('the probe ran over the built-in decks', cards.length > 1000, cards.length + ' cards');
const cnt = {}; rows.forEach(r => { cnt[r.verdict] = (cnt[r.verdict] || 0) + 1; });
console.log('verdicts: ' + JSON.stringify(cnt));
const failing = [...new Set(rows.filter(r => P.FAILING.includes(r.verdict)).map(r => r.verdict + ' :: ' + r.key))];
const fresh = failing.filter(k => !queued.has(k));
check('no new SILENT line, error or missing play permission (not in docs/teach/oracle-probe-queue.txt)', fresh.length === 0, fresh.slice(0, 5).join(' || '));
fresh.forEach(k => console.log('  NEW  ' + k));
const gone = [...queued].filter(k => !failing.includes(k));
if (gone.length) console.log(`${gone.length} queued line(s) no longer fail: delete them from the queue:\n  ` + gone.slice(0, 20).join('\n  '));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
