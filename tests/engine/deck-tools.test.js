// TOOL-DECKS (2026-12-06): the deck tools take a deck FILE that is not in decks/index.json (tools/lib/deck-files.js, verify-brackets --deck/--out,
// fastest-kill --deck/--out/--stale-list, rate-decks --deck/--pairs/--out), and tools/merge-deck-parts.js merges sharded part files BY DECK FILE NAME.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), DECKS = path.join(ROOT, 'goldfish', 'static', 'decks'), TOOLS = path.join(ROOT, 'tools');
const DF = require(path.join(TOOLS, 'lib', 'deck-files.js')), M = require(path.join(TOOLS, 'merge-deck-parts.js'));
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const sha = f => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isf-tooldecks-')), env = Object.assign({}, process.env, { ISF_CKPT_DIR: path.join(tmp, 'ck') });
const run = (script, args) => spawnSync(process.execPath, [path.join(TOOLS, script)].concat(args), { env, encoding: 'utf8', timeout: 100000 });
const index = JSON.parse(fs.readFileSync(path.join(DECKS, 'index.json'), 'utf8')).decks;

// ---- a deck that is not in the index: a copy of a built-in deck under a new name, and an edited copy under the same name ----
const copyOf = (stem, file, header) => { const t = fs.readFileSync(path.join(DECKS, stem + '.txt'), 'utf8').replace(/\r/g, '').split('\n'); if (header) t[0] = header; const p = path.join(tmp, file); fs.writeFileSync(p, t.join('\n')); return p; };
const newDeck = copyOf('death-tax', 'zz-tool-decks-test.txt', '// Zz Tool Decks Test (Death Tax copy)');
check('the test deck is really not in index.json', !index.some(d => d.file === 'zz-tool-decks-test.txt'));

// deck-files
{ const ex = DF.withExtras(DECKS, index, { deck: newDeck, only: '' }), e = ex.find(d => d.file === 'zz-tool-decks-test.txt');
  check('deck-files: --deck=<path> adds an entry built from the file (name, commanders, path), the index entries stay', ex.length === index.length + 1 && !!e && e.name === 'Zz Tool Decks Test (Death Tax copy)' && e.commanders.length >= 1 && e.path === newDeck, e && JSON.stringify([e.name, e.commanders]));
  check('deck-files: a stem of an indexed deck adds nothing', DF.withExtras(DECKS, index, { deck: 'death-tax', only: '' }).length === index.length);
  const same = DF.withExtras(DECKS, index, { deck: copyOf('death-tax', 'death-tax.txt'), only: '' }).find(d => d.file === 'death-tax.txt'), orig = index.find(d => d.file === 'death-tax.txt');
  check('deck-files: an edited copy named like a built-in deck uses the index entry (policy) and the copy\'s path', same.path === path.join(tmp, 'death-tax.txt') && same.name === orig.name && JSON.stringify(same.policy) === JSON.stringify(orig.policy));
  let err = ''; try { DF.withExtras(DECKS, index, { deck: path.join(tmp, 'nope.txt'), only: '' }); } catch (x) { err = x.message; }
  check('deck-files: a --deck that is no deck file is an error that says so', /no deck file/.test(err), err);
  const sel = DF.selector({ deck: 'death-tax,' + newDeck, only: '' });
  check('deck-files: --deck is exact (death-tax, not death-tax-2), --only keeps "contains", no option = every deck', sel('death-tax.txt') && sel('zz-tool-decks-test.txt') && !sel('blood-bank.txt') && !sel('death-tax-2.txt') && DF.selector({ deck: '', only: 'blood' })('blood-bank.txt') && DF.selector({ deck: '', only: '' })('x.txt'));
  const only = DF.withExtras(DECKS, index, { deck: '', only: 'zz-never-there' });
  check('deck-files: --only=<stem> with no index match and no file adds nothing', only.length === index.length); }

// verify-brackets --deck / --out: same results as --only for the same deck and seed, nothing in the repo written
{ const files = [path.join(ROOT, 'docs', 'agents', 'deck-brackets.json'), path.join(DECKS, 'index.json'), path.join(DECKS, 'death-tax.txt')], before = files.map(sha);
  const a = run('verify-brackets.js', ['--goldfish-only', '--games=400', '--jobs=2', '--only=death-tax', '--out=' + path.join(tmp, 'a.json')]);
  const b = run('verify-brackets.js', ['--goldfish-only', '--games=400', '--jobs=2', '--deck=' + path.join(tmp, 'death-tax.txt') + ',' + newDeck, '--out=' + path.join(tmp, 'b.json')]), c = b;          // one run for both: an edited copy of a built-in deck and a deck outside the index
  const rd = f => JSON.parse(fs.readFileSync(path.join(tmp, f), 'utf8')), A = a.status === 0 && rd('a.json').decks[0], B = b.status === 0 && rd('b.json').decks.find(d => d.file === 'death-tax.txt'), C = c.status === 0 && rd('b.json').decks.find(d => d.file === 'zz-tool-decks-test.txt');
  check('verify-brackets: --only and --deck=<path> of the same deck give the same goldfish numbers, speed and verdict', !!A && !!B && JSON.stringify([A.goldfish, A.speedBracket, A.verified, A.rules]) === JSON.stringify([B.goldfish, B.speedBracket, B.verified, B.rules]), a.stderr.slice(0, 200) + b.stderr.slice(0, 200));
  check('verify-brackets: a deck outside index.json is checked (file, name, a verified bracket 1-5, 400 games, no engine errors)', !!C && C.file === 'zz-tool-decks-test.txt' && C.name.startsWith('Zz Tool Decks Test') && C.verified >= 1 && C.verified <= 5 && C.goldfish.games === 400 && C.goldfish.errors === 0, c.stderr.slice(0, 300));
  check('verify-brackets: --out leaves deck-brackets.json, index.json and the deck file as they were', files.map(sha).join() === before.join());
  const d = run('verify-brackets.js', ['--goldfish-only', '--deck=' + path.join(tmp, 'nope.txt'), '--out=' + path.join(tmp, 'd.json')]);
  check('verify-brackets: a --deck that is no file fails with a message', d.status !== 0 && /no deck file/.test(d.stderr), d.stderr.slice(0, 120));
  // --apply writes the check line into the deck where it is (a deck outside decks/), and no other deck
  const ap = run('verify-brackets.js', ['--apply', '--deck=' + newDeck, '--out=' + path.join(tmp, 'b.json')]);
  const txt = fs.readFileSync(newDeck, 'utf8');
  check('verify-brackets: --apply --deck writes the Bracket line and one "Checked by ICEYfish" line into that file only', ap.status === 0 && /^\/\/ Bracket \d/m.test(txt) && (txt.match(/^\/\/ Checked by ICEYfish/mg) || []).length === 1 && sha(path.join(DECKS, 'death-tax.txt')) === before[2], ap.stderr.slice(0, 200));
  // the apply above also rewrites index.json and drive-sync.json: put the repo files back (this test must leave the tree clean)
  require('child_process').spawnSync('git', ['checkout', '--', 'goldfish/static/decks/index.json', 'goldfish/static/decks/drive-sync.json'], { cwd: ROOT }); }

// fastest-kill --deck / --out / --stale-list
{ const f = path.join(DECKS, 'fastest.json'), before = sha(f);
  const r = run('fastest-kill.js', ['--deck=' + newDeck, '--goldfish=200', '--seeds=2', '--jobs=1', '--out=' + path.join(tmp, 'f.json')]);
  let doc = null; try { doc = JSON.parse(fs.readFileSync(path.join(tmp, 'f.json'), 'utf8')); } catch (e) { /* reported below */ }
  check('fastest-kill: a deck outside index.json gets an entry (and only it) in the --out file', r.status === 0 && !!doc && Object.keys(doc.decks).join() === 'zz-tool-decks-test.txt' && (doc.decks['zz-tool-decks-test.txt'].none || doc.decks['zz-tool-decks-test.txt'].turn >= 1), r.stderr.slice(0, 300));
  check('fastest-kill: fastest.json is untouched by an --out run', sha(f) === before);
  const s = run('fastest-kill.js', ['--stale-list', '--deck=' + newDeck + ',death-tax']);
  check('fastest-kill --stale-list: a deck with no stored entry is listed, a deck whose stored win replays is not', s.status === 0 && s.stdout.trim() === 'zz-tool-decks-test', s.stdout.slice(0, 200) + s.stderr.slice(0, 200)); }

// rate-decks takes the same option (its games are not played here: the fit step with no pairings)
{ const pairs = path.join(tmp, 'pairs.json'); fs.writeFileSync(pairs, JSON.stringify({ games: 2, pairs: { 'blood-bank|death-tax': [1, 1, 0], 'death-tax|zz-tool-decks-test': [2, 0, 0] } }));
  const r = run('rate-decks.js', ['--fit', '--deck=' + newDeck, '--pairs=' + pairs, '--out=' + path.join(tmp, 'r.json')]);
  let doc = null; try { doc = JSON.parse(fs.readFileSync(path.join(tmp, 'r.json'), 'utf8')); } catch (e) { /* below */ }
  check('rate-decks: --deck=<path> takes a deck outside index.json into the fit (its stored pairing is kept, rated), --pairs/--out leave the stored files alone', r.status === 0 && !!doc && !!doc.decks['zz-tool-decks-test.txt'] && !!doc.decks['death-tax.txt'], r.stderr.slice(0, 300)); }

// merge-deck-parts: by deck file name, never by position
{ const dk = (file, med, v, extra) => Object.assign({ file, name: file, verified: v, stated: v, commander: true, goldfish: { games: 20000, medianKill: med, by5: 10 } }, extra);
  const base = { version: 400, date: '2026-12-01', decks: [dk('a.txt', 7, 3), dk('b.txt', 8, 3), dk('c.txt', 9, 2)], runs: [] };
  const p1 = { version: 412, date: '2026-12-06', gamesPerDeck: 20000, seed: 1, seconds: 10, decks: [dk('c.txt', 6, 4), dk('d.txt', 5, 4)] }, p2 = { version: 412, date: '2026-12-06', gamesPerDeck: 20000, seed: 1, seconds: 12, decks: [dk('a.txt', 7, 3)] };
  const m = M.mergeBrackets(base, [p1, p2]);
  check('merge: each part deck replaces the stored deck of the SAME FILE (index 0 of a part is not index 0 of the file), new decks are added, the rest stay', m.doc.decks.map(d => d.file + ':' + d.goldfish.medianKill).join() === 'a.txt:7,b.txt:8,c.txt:6,d.txt:5' && m.replaced.join() === 'c.txt,a.txt' && m.added.join() === 'd.txt', m.doc.decks.map(d => d.file).join());
  check('merge: every merged deck keeps the engine version and date of its run (the check line says which), one "runs" line is added', m.doc.decks.find(d => d.file === 'c.txt').version === 412 && m.doc.decks.find(d => d.file === 'b.txt').version === undefined && m.doc.runs.length === 1 && m.doc.runs[0].parts === 2 && m.doc.runs[0].only.join() === 'a.txt,c.txt,d.txt');
  let err = ''; try { M.mergeBrackets(base, [p1, { decks: [dk('c.txt', 5, 4)] }]); } catch (e) { err = e.message; }
  check('merge: a deck in two parts is an error', /two bracket parts/.test(err), err);
  check('merge --prune: a stored deck that left the index is dropped', M.mergeBrackets(base, [p2], { index: [{ file: 'a.txt' }, { file: 'c.txt' }] }).doc.decks.map(d => d.file).join() === 'a.txt,c.txt');
  const fb = { v: 400, standard: 's.txt', decks: { 'b.txt': { turn: 5 }, 'a.txt': { turn: 6 } } }, f1 = { v: 412, standard: 's.txt', decks: { 'a.txt': { turn: 4 }, 'z.txt': { none: true } } };
  const fm = M.mergeFastest(fb, [f1]);
  check('merge fastest: by file name, stored key order kept (new decks last), header from the newest search; a part with no deck leaves the header alone', JSON.stringify(fm.decks) === JSON.stringify({ 'b.txt': { turn: 5 }, 'a.txt': { turn: 4 }, 'z.txt': { none: true } }) && fm.v === 412 && M.mergeFastest(fb, [{ v: 999, standard: 's.txt', decks: {} }]).v === 400 && JSON.stringify(M.mergeFastest(fb, [{ v: 999, decks: {} }])) === JSON.stringify(fb));
  err = ''; try { M.mergeFastest(fb, [{ standard: 'other.txt', decks: {} }]); } catch (e) { err = e.message; }
  check('merge fastest: a part searched against another standard opponent is an error', /standard opponent/.test(err), err);
  const rows = M.tableRows(['c.txt', 'd.txt', 'a.txt'], { brackets: base, fastest: fb }, { brackets: m.doc, fastest: fm }, [{ file: 'd.txt', bracket: 3 }], { decks: { 'c.txt': { rating: 1612 } } });
  const by = Object.fromEntries(rows.map(r => [r.file, r]));
  check('table: old and new bracket, median, rating, and what changed (bracket + median for c, new for d, only fastest for a)', by['c.txt'].oldBracket === 2 && by['c.txt'].newBracket === 4 && by['c.txt'].rating === 1612 && by['c.txt'].changed.join() === 'bracket,median' && by['d.txt'].changed[0] === 'new' && by['d.txt'].oldBracket === 3 && by['a.txt'].changed.join() === 'fastest', JSON.stringify(rows.map(r => [r.file, r.changed])));
  check('table: markdown has one row per deck with the columns the PR shows', M.tableMarkdown(rows).split('\n').filter(l => /^\| .*\(.*\) \|/.test(l)).length === 3 && /Old bracket \| New bracket \| Median kill/.test(M.tableMarkdown(rows)));
  // the CLI end to end on a scratch copy of the stored files
  const parts = path.join(tmp, 'parts', 'x'); fs.mkdirSync(parts, { recursive: true });
  fs.writeFileSync(path.join(parts, 'brackets-1.json'), JSON.stringify(p1)); fs.writeFileSync(path.join(parts, 'brackets-2.json'), JSON.stringify(p2)); fs.writeFileSync(path.join(parts, 'fastest-1.json'), JSON.stringify(f1));
  fs.writeFileSync(path.join(tmp, 'br.json'), JSON.stringify(base)); fs.writeFileSync(path.join(tmp, 'fa.json'), JSON.stringify(fb)); fs.writeFileSync(path.join(tmp, 'ix.json'), JSON.stringify({ decks: [{ file: 'a.txt', bracket: 3 }] }));
  const r = run('merge-deck-parts.js', ['--parts=' + path.join(tmp, 'parts'), '--brackets=' + path.join(tmp, 'br.json'), '--fastest=' + path.join(tmp, 'fa.json'), '--index=' + path.join(tmp, 'ix.json'), '--ratings=' + path.join(tmp, 'none.json'), '--table=' + path.join(tmp, 't.md'), '--json=' + path.join(tmp, 's.json'), '--snapshot=' + path.join(tmp, 'snap')]);
  const out = JSON.parse(fs.readFileSync(path.join(tmp, 'br.json'), 'utf8'));
  check('merge-deck-parts CLI: finds the parts in sub-folders, merges both files in place, writes the table and a summary', r.status === 0 && out.decks.length === 4 && Object.keys(JSON.parse(fs.readFileSync(path.join(tmp, 'fa.json'), 'utf8')).decks).length === 3 && /\(c\) \| B2 \| B4 /.test(fs.readFileSync(path.join(tmp, 't.md'), 'utf8')) && JSON.parse(fs.readFileSync(path.join(tmp, 's.json'), 'utf8')).rows.length === 4, r.stdout + r.stderr);
  fs.writeFileSync(path.join(tmp, 'rt.json'), JSON.stringify({ decks: { 'c.txt': { rating: 1555 } } }));
  const tf = run('merge-deck-parts.js', ['--table-from=' + path.join(tmp, 'snap'), '--table=' + path.join(tmp, 't2.md'), '--brackets=' + path.join(tmp, 'br.json'), '--fastest=' + path.join(tmp, 'fa.json'), '--index=' + path.join(tmp, 'ix.json'), '--ratings=' + path.join(tmp, 'rt.json')]);
  const t2 = fs.existsSync(path.join(tmp, 't2.md')) ? fs.readFileSync(path.join(tmp, 't2.md'), 'utf8') : '';
  check('merge-deck-parts --snapshot / --table-from: the table is built after the merge from the stored "before" files, with the ratings that came later (old B2 -> new B4, rating 1555)', tf.status === 0 && /\(c\) \| B2 \| B4 \| T6 \| 10 \| – \| 1555 \| \*\*yes\*\*: bracket, median/.test(t2), tf.stderr + t2);
  const bad = run('merge-deck-parts.js', ['--parts=' + path.join(tmp, 'parts'), '--brackets=' + path.join(tmp, 'br.json'), '--fastest=' + path.join(tmp, 'fa.json')]);
  check('merge-deck-parts CLI: merging the same parts twice is no error for the stored file (replace by file), a part file that is not JSON exits 1', bad.status === 0 && (fs.writeFileSync(path.join(parts, 'brackets-3.json'), '{nope'), run('merge-deck-parts.js', ['--parts=' + path.join(tmp, 'parts'), '--brackets=' + path.join(tmp, 'br.json'), '--fastest=' + path.join(tmp, 'fa.json')]).status === 1)); }

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
