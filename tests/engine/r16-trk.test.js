// r16-trk: Star Trek (TRK + TRC) data import. DATA ONLY: checks that the sets load, that index.json matches the files,
// that Dr. Beverly Crusher kept her taught coverage, and that three cards whose every line is 'ok' (Ceti Eel, Mugato, Exocomp) cast in Practice.
// Run: VERBOSE=1 node tests/engine/r16-trk.test.js   (offline: reads goldfish/static/data/sets only)
const fs = require('fs'), path = require('path');
const X = require('./ct51-lib.js')(['Ceti Eel', 'Mugato', 'Exocomp']);
const { check, T, lands, putOn } = X;
const DIR = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const set = c => JSON.parse(fs.readFileSync(path.join(DIR, c + '.json'), 'utf8'));
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const entry = c => (Array.isArray(idx) ? idx : idx.sets).find(s => s.code === c);
for (const code of ['trk', 'trc']) {
  T(`${code} [data]`, () => {
    const s = set(code), e = entry(code), orig = s.cards.filter(c => !c.ref).length, re = s.cards.filter(c => c.ref).length;
    check(`${code} [data]: the file holds a full set (over 250 cards, not partial)`, s.cards.length > 250 && !s.partial, s.cards.length);
    check(`${code} [data]: index.json counts match the file (cards ${s.cards.length}, originals ${orig}, reprints ${re})`, !!e && e.cards === s.cards.length && e.originals === orig && e.reprints === re, JSON.stringify(e && [e.cards, e.originals, e.reprints]));
    const sum = ['full', 'approx', 'partial', 'none'].reduce((t, k) => t + (e ? e.coverage[k] : 0), 0);
    check(`${code} [data]: index.json coverage buckets add up to every card of the set`, sum === s.cards.length, sum);
  });
}
T('Dr. Beverly Crusher [data]', () => {
  const c = set('trk').cards.find(q => q.name === 'Dr. Beverly Crusher');
  check('Dr. Beverly Crusher [data]: still in trk.json with her taught coverage (full)', !!c && c.cov && c.cov.status === 'full', c && JSON.stringify(c.cov));
});
for (const n of ['Ceti Eel', 'Mugato', 'Exocomp']) {
  T(`${n} [Practice]`, () => {
    const g = X.bare(3); lands(g, 4, 'Swamp'); lands(g, 3, 'Forest'); lands(g, 3, 'Island');
    X.cast(g, n, true);
    check(`${n} [Practice]: cast with no opponent, no throw, and it is on the battlefield`, g.battlefield.some(p => p.card.name === n), X.names(g));
  });
}
console.log(`${X.pass()} passed, ${X.fail()} failed`); process.exit(X.fail() ? 1 : 0);
