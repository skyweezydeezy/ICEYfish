// BRIEF-GAPS: tools/engine/brief-gaps.js. Grouping, ownership, timing/not-found handling on a stubbed verdicts result (exact, no probe), then the real probe on
// Fixture cards must be gap cards on live: PRE-W2 taught the first ones (Bad Moon, Hex, Plague Spitter), so they were swapped for untaught cards.
// two small fixture decks through the CLI. Modes: not applicable (a repository tool, no card behaviour).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const B = require('../../tools/engine/brief-gaps.js');
const FX = path.join(__dirname, '..', 'fixtures', 'brief-gaps'), TOOL = path.join(__dirname, '..', '..', 'tools', 'engine', 'brief-gaps.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && !ok ? '   [' + d + ']' : '')); };

check('parseDeck: counts, comments, basics and set suffixes', JSON.stringify(B.parseDeck('// c\n1 Sol Ring (C21) 263\n3x Bad Moon\n10 Island\n1 Brightcap Badger // Fungus Frolic\n1 Sol Ring\n')) === JSON.stringify(['Sol Ring', 'Bad Moon', 'Brightcap Badger // Fungus Frolic']));
check('splitEven: 4 weights in 2 groups balance', JSON.stringify(B.splitEven([5, 1, 1, 5], 2)) === '[[0,2],[2,4]]');
check('splitEven: more groups than decks gives one deck each', JSON.stringify(B.splitEven([2, 3], 5)) === '[[0,1],[1,2]]');
check('splitPer: a deck is never split, an oversize deck stands alone', JSON.stringify(B.splitPer([3, 3, 9, 1], 6)) === '[[0,2],[2,3],[3,4]]');

// stubbed verdicts: A has X (gap), Y (gap), T (timing only); B shares X, has Z (gap), N (not found); C has W (gap) + ok card; D has nothing
const L = (verdict, line) => ({ verdict, line, why: '' });
const table = { X: ['gap', [L('IGNORED', 'x line')]], Y: ['gap', [L('SILENT', 'y line'), L('EXECUTED', 'y ok')]], T: ['gap', [L('LEGAL-EARLY', 't line')]], Z: ['gap', [L('PARTIAL', 'z line')]], W: ['gap', [L('UNREAD', 'w line')]], Ok: ['ok', [L('EXECUTED', 'fine')]], U: ['unmeasured', [L('WAIT', 'u')]] };
const stub = names => ({ cards: names.map(n => table[n] ? { requested: n, name: n, status: table[n][0], lines: table[n][1] } : { requested: n, name: null, status: 'not-found', lines: [] }), counts: {} });
const decks = [{ stem: 'a', cards: ['X', 'Y', 'T', 'Ok'] }, { stem: 'b', cards: ['X', 'Z', 'N', 'U'] }, { stem: 'c', cards: ['W', 'Ok'] }, { stem: 'd', cards: ['Ok'] }];
let r = B.build({ decks, groups: 2, prefix: 'T-', date: '2026-01-02', version: 7, verdicts: stub, title: 'Stub brief' });
const J = r.json, inAreas = J.areas.flatMap(a => a.cards.map(c => c.name));
check('counts: 7 unique cards, 4 gap, 1 timing-only, 1 not found, 1 ok, 1 unmeasured', JSON.stringify(J.counts) === JSON.stringify({ unique: 8, ok: 1, unmeasured: 1, gap: 4, timing: 1, notFound: 1 }), JSON.stringify(J.counts));
check('no card is in two areas; a shared card goes to the first deck', inAreas.length === new Set(inAreas).size && J.areas.find(a => a.cards.some(c => c.name === 'X')).decks.includes('a') && !J.areas.some(a => a.decks.includes('b') && a.cards.some(c => c.name === 'X')));
check('LEGAL-* only cards are listed as timing, not as gaps', J.timing.length === 1 && J.timing[0].name === 'T' && !inAreas.includes('T'));
check('not-found cards are listed apart', J.notFound.length === 1 && J.notFound[0].name === 'N' && J.notFound[0].deck === 'b');
check('a deck with no gap cards is named, not given an area', J.noGapDecks.join() === 'd' && J.areas.every(a => !a.decks.includes('d')));
check('--groups=2: two areas, ids T-A and T-B, 4 gap cards in all', J.areas.length === 2 && J.areas[0].id === 'T-A' && J.areas[1].id === 'T-B' && inAreas.length === 4);
check('a gap card keeps its non-ok lines only (the EXECUTED line is dropped)', J.areas.flatMap(a => a.cards).find(c => c.name === 'Y').lines.length === 1);
check('markdown: header, area heading, Files owned, card heading, verdict line, timing section', /^# Stub brief/.test(r.markdown) && /live v7, 2026-01-02 \(8 unique cards: 1 ok, 1 unmeasured, 4 gap, 1 engine-timing only, 1 not found\)/.test(r.markdown) && /## T-A: a/.test(r.markdown) && /Files owned: tests\/engine\/t-a\.test\.js, docs\/agents\/T-A\.md/.test(r.markdown) && /### Y\n  SILENT: y line/.test(r.markdown) && /## Engine-timing items/.test(r.markdown) && /### T \(a\)/.test(r.markdown) && /## Cards not found/.test(r.markdown), r.markdown);
r = B.build({ decks, per: 2, prefix: 'P-', verdicts: stub });
check('--per=2: areas hold about 2 cards, still no card twice', r.json.areas.length >= 2 && r.json.areas.every(a => a.cards.length <= 3) && r.json.areas.flatMap(a => a.cards).length === 4, JSON.stringify(r.json.areas.map(a => [a.id, a.decks, a.cards.length])));
r = B.build({ decks: [{ stem: 'q', cards: ['Ok'] }], groups: 3, verdicts: stub });
check('no gap cards at all: no areas, no crash', r.json.areas.length === 0 && /No gap cards: q/.test(r.markdown));

// the real probe through the CLI on two small fixture decks
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brief-')), md = path.join(tmp, 'b.md'), js = path.join(tmp, 'b.json');
const p = cp.spawnSync('node', [TOOL, path.join(FX, 'small-a.txt'), path.join(FX, 'small-b.txt'), path.join(FX, 'small-c.txt'), '--groups=2', '--prefix=T-', '--out=' + md, '--json=' + js, '--date=2026-12-06'], { encoding: 'utf8' });
const j = p.status === 0 ? JSON.parse(fs.readFileSync(js, 'utf8')) : null, m = p.status === 0 ? fs.readFileSync(md, 'utf8') : '';
check('CLI on fixtures: exit 0, two areas (small-a: Knight of New Alara + Possibility Storm; small-b: Widespread Panic), Knight not repeated in small-b', !!j && j.areas.length === 2 && j.areas[0].cards.map(c => c.name).join() === 'Knight of New Alara,Possibility Storm' && j.areas[1].cards.map(c => c.name).join() === 'Widespread Panic' && j.noGapDecks.join() === 'small-c', p.stderr + JSON.stringify(j && j.areas));
check('CLI on fixtures: the brief names the probe date and lists the real lines', /2026-12-06/.test(m) && /### Knight of New Alara\n  IGNORED: Each other multicolored creature you control gets \+1\/\+1/.test(m) && /### Possibility Storm\n  IGNORED: Whenever a player casts a spell from their hand/.test(m), m);
check('CLI: no --groups/--per is a usage error (exit 2)', cp.spawnSync('node', [TOOL, path.join(FX, 'small-a.txt')], { encoding: 'utf8' }).status === 2);
check('CLI: an unknown deck is an error (exit 2)', cp.spawnSync('node', [TOOL, 'no-such-deck-xyz', '--groups=1'], { encoding: 'utf8' }).status === 2);

console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
