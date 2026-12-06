// R15-04: the body of the old oracle-probe-decks.test.js (66 s, over the 60 s budget), run on one half of the built-in decks by oracle-probe-decks.test.js (first half) and oracle-probe-decks2.test.js (second half).
// The checks are the old ones, unchanged. runDecks() skips a card an earlier deck already had; a half that starts mid-list does the same by dropping the rows of cards the first half's decks hold, so the union of the halves is the old single run.
const fs = require('fs'), path = require('path');
const MIN_CARDS = 200;   // R23-09: was 500 per half (1000 over the run); 200 per slice of 5 keeps the same 1000 total
const P = require('./oracle-probe.js'), G = P.G, L = require('./lib.js');
module.exports = function (part, parts) {
  parts = parts || 2;
  G.setOracleLog(true);          // the probe reads the Oracle log (part 1 left it on)
  let pass = 0, fail = 0;
  const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
  // ---- 2. the probe over the built-in decks (half 1 = the first 34 decks of the index, half 2 = the rest)
  const qf = path.join(__dirname, '..', '..', 'docs', 'teach', 'oracle-probe-queue.txt');
  const queued = new Set(fs.readFileSync(qf, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')));
  // R23-09: N slices of the index (parts = 5 now); slice k holds decks [ceil(len*(k-1)/N), ceil(len*k/N)). A slice drops the rows of cards an earlier slice's decks hold, so the union of slices is the old single run.
  const decks = L.index().decks, lo = Math.ceil(decks.length * (part - 1) / parts), hi = Math.ceil(decks.length * part / parts);
  const mineFiles = new Set(decks.slice(lo, hi).map(d => d.file));
  const earlierCards = new Set(); for (const d of decks.slice(0, lo)) for (const c of L.loadDeck(d)) earlierCards.add(c.name);
  let { rows, cards } = P.runDecks(d => mineFiles.has(d.file), 2, 12);
  if (lo > 0) { rows = rows.filter(r => !earlierCards.has(r.card)); cards = cards.filter(c => !earlierCards.has(c)); }
  console.log('slice ' + part + '/' + parts + ': decks ' + lo + '..' + (hi - 1) + ', ' + cards.length + ' cards');
  check('the probe ran over the built-in decks (slice ' + part + '/' + parts + ')', cards.length > MIN_CARDS, cards.length + ' cards');
  const cnt = {}; rows.forEach(r => { cnt[r.verdict] = (cnt[r.verdict] || 0) + 1; });
  console.log('verdicts: ' + JSON.stringify(cnt));
  const failing = [...new Set(rows.filter(r => P.FAILING.includes(r.verdict)).map(r => r.verdict + ' :: ' + r.key))];
  const fresh = failing.filter(k => !queued.has(k));
  check('no new SILENT line, error or missing play permission (not in docs/teach/oracle-probe-queue.txt)', fresh.length === 0, fresh.slice(0, 5).join(' || '));
  fresh.forEach(k => console.log('  NEW  ' + k));
  const mine = new Set(cards);          // a queued line is judged by the half that holds its card
  const gone = [...queued].filter(k => mine.has(k.split(' :: ').slice(1).join(' :: ').split(' | ')[0]) && !failing.includes(k));
  if (gone.length) console.log(`${gone.length} queued line(s) no longer fail: delete them from the queue:\n  ` + gone.slice(0, 20).join('\n  '));
  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail) process.exit(1);
};
