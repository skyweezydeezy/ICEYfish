// Shared by the builtin-decks*.test.js files (tests/engine). Lives in tests/lib so tests/run.js does not run it as a test.
// loadBuiltinDecks(pick): loads the built-in decks for which pick(deckEntry, indexInDeckList, allDeckEntries) is true, the way the game does (cards from the set
// database, buildDeck), and tallies the static problems: cards missing from the database, rules lines not read ('ignored', or 'partial' and not listed in
// tests/fixtures/t145-known-partial.txt). Returns { index, loaded (array parallel to index.decks; null where not picked), missing, unread, seenKnown, KNOWN, failures, G, O }.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), Source = require(path.join(ROOT, 'goldfish', 'static', 'source.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets'), DECKS = path.join(ROOT, 'goldfish', 'static', 'decks');
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
function loadBuiltinDecks(pick) {
  const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), byName = new Map();
  idx.sets.forEach(s => { for (const c of JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')).cards) if (!c.ref) { byName.set(c.name, c); const f = c.name.split(' // ')[0]; if (!byName.has(f)) byName.set(f, c); } });
  const index = JSON.parse(fs.readFileSync(path.join(DECKS, 'index.json'), 'utf8'));
  const loaded = new Array(index.decks.length).fill(null), failures = [];
  // T-145: lines of built-in decks that read 'partial' on purpose (a sentence the engine cannot build yet) are listed in tests/fixtures/t145-known-partial.txt, one "Card: line start" per line.
  // The deck still shows them as not fully understood; the test fails for a NEW partial line and for a listed line that now reads ok (remove it from the list).
  const KNOWN = new Set(fs.existsSync(path.join(ROOT, 'tests/fixtures/t145-known-partial.txt')) ? fs.readFileSync(path.join(ROOT, 'tests/fixtures/t145-known-partial.txt'), 'utf8').split(/\r?\n/).filter(Boolean) : []), seenKnown = new Set();
  let unread = 0, missing = 0;
  index.decks.forEach((d, di) => {
    if (!pick(d, di, index.decks)) return;
    const entries = Source.parseDecklist(fs.readFileSync(path.join(DECKS, d.file), 'utf8')), cards = [], gone = [];
    for (const e of entries) { const c = byName.get(e.name) || byName.get(e.name.split(' // ')[0]); if (!c) { gone.push(e.name); continue; } const hit = cards.find(x => x.name === c.name); if (hit) { hit.qty += e.qty; hit.commander = hit.commander || e.commander; } else cards.push(Object.assign({}, c, { qty: e.qty, commander: e.commander })); }
    if (!cards.some(c => c.commander)) for (const n of d.commanders || []) { const c = cards.find(x => x.name === n || x.name.split(' // ')[0] === n); if (c) c.commander = true; }
    const deck = G.buildDeck(cards, []), bad = [];
    for (const c of deck.unique) for (const x of [c].concat(c.a.backCard ? [c.a.backCard] : [])) for (const v of x.a.coverage || []) if (v.status === 'ignored' || v.status === 'partial') { const key = c.name + ': ' + v.text.slice(0, 60); if (v.status === 'partial' && KNOWN.has(key)) seenKnown.add(key); else bad.push(key); }
    missing += gone.length; unread += bad.length;
    if (gone.length || bad.length) failures.push([d.name + ': every card is in the database and every rules line is read', gone.map(n => 'not in the database: ' + n).concat(bad).slice(0, 5).join(' || ')]);
    loaded[di] = { d, cards, deck };
  });
  return { index, loaded, missing, unread, seenKnown, KNOWN, failures, G, O };
}
// the shared pass/fail counter and check(), same output format as every test file
function makeCheck() {
  const st = { pass: 0, fail: 0 };
  const check = (n, ok, d) => { (ok ? st.pass++ : st.fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
  const finish = () => { console.log(`\n${st.pass} passed, ${st.fail} failed`); if (st.fail) process.exit(1); };
  return { check, finish };
}
module.exports = { loadBuiltinDecks, makeCheck, ROOT, G, O };
