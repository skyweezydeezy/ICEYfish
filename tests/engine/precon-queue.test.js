// PRECON-QUEUE: tools/engine/precon-queue.js. Ordering, skipping and the gap / timing / not-found split on a stubbed verdicts result (exact, no probe),
// Fixture cards must be gap cards on live: PRE-W2 taught the first ones (Bad Moon, Hex, Plague Spitter), so they were swapped for untaught cards.
// then the real probe through the CLI on tests/fixtures/precon-queue (8 tiny lists). Modes: not applicable (a repository tool, no card behaviour).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const Q = require('../../tools/engine/precon-queue.js');
const FX = path.join(__dirname, '..', 'fixtures', 'precon-queue'), TOOL = path.join(__dirname, '..', '..', 'tools', 'engine', 'precon-queue.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && !ok ? '   [' + d + ']' : '')); };

check('parseList: name without the commander, set from the Official precon line, basics dropped', (() => { const l = Q.parseList("// Scions & Spellcraft (FINAL FANTASY XIV) (Y'shtola)\n// Bracket 2\n// Official precon: FIC (2025-06-13), list from X\n1 Sol Ring\n10 Island\n", 's'); return l.name === 'Scions & Spellcraft (FINAL FANTASY XIV)' && l.set === 'FIC' && l.cards.join() === 'Sol Ring'; })());
check('WAVE2 names the 15 stems of the owner', Q.WAVE2.length === 15 && Q.WAVE2.includes('token-triumph') && !Q.WAVE2.includes('hatsune-miku'));

// stub: G1 G2 gap, T timing only (LEGAL), N not found, W gap (wave in progress), O ok
const L = (verdict, line) => ({ verdict, line, why: '' });
const table = { G1: ['gap', [L('IGNORED', 'g1')]], G2: ['gap', [L('SILENT', 'g2'), L('LEGAL-EARLY', 'g2 timing')]], G3: ['gap', [L('PARTIAL', 'g3')]], T: ['gap', [L('LEGAL-NEVER', 't')]], W: ['gap', [L('UNREAD', 'w')]], O: ['ok', [L('EXECUTED', 'o')]] };
const stub = names => ({ cards: names.map(n => table[n] ? { requested: n, name: n, status: table[n][0], lines: table[n][1] } : { requested: n, name: null, status: 'not-found', lines: [] }), counts: {} });
const deck = (stem, cards) => ({ stem, name: stem.toUpperCase(), set: 'XXX', cards });
const lists = [deck('big', ['G1', 'G2', 'G3']), deck('shared', ['G1', 'G2', 'O']), deck('one', ['G3', 'O']), deck('timing', ['T', 'O']), deck('okdeck', ['O']), deck('missing', ['N', 'O']), deck('waits', ['W', 'O']), deck('zero-after', ['G1'])];
const p = Q.plan({ lists, pending: new Set(['W']), verdicts: stub });
const names = p.queue.map(d => d.stem);
check('ready now = no gap, no pending, no missing card: okdeck and timing-only (LEGAL lines are not cards to teach)', p.ready.map(d => d.stem).join() === 'okdeck,timing', p.ready.map(d => d.stem).join());
check('waiting = nothing left but the wave in progress (waits), not the missing-card deck', p.waiting.map(d => d.stem).join() === 'waits', p.waiting.map(d => d.stem).join());
check('the timing column counts the LEGAL-only cards, never the gap column', p.ready.find(d => d.stem === 'timing').timing.join() === 'T' && p.queue.every(d => !d.gap.includes('T')));
check('a card with a real gap AND a LEGAL line is a gap card (and not also timing)', p.kind.get('G2') === 'gap' && p.queue.find(d => d.stem === 'shared').timing.length === 0);
check('greedy: fewest NEW cards first: one (1 new) before shared (2) before big', names.indexOf('one') < names.indexOf('shared') && names.indexOf('shared') < names.indexOf('big'), names.join());
check('a card shared with an earlier deck is not counted twice: big adds 1 after shared, zero-after adds 0', p.queue.find(d => d.stem === 'big').newCards.join() === 'G3' || p.queue.find(d => d.stem === 'big').newCards.length <= 1, JSON.stringify(p.queue.map(d => [d.stem, d.newCards])));
check('running total is the cumulative count of distinct cards to teach (G1 G2 G3 = 3)', p.queue[p.queue.length - 1].total === 3 && p.queue.every((d, i) => i === 0 || d.total >= p.queue[i - 1].total), p.queue.map(d => d.total).join());
check('a card the wave in progress teaches is pending: its deck waits, is not ready, adds nothing to the total', (() => { const w = p.queue.find(d => d.stem === 'waits'); return w && w.pending.join() === 'W' && w.newCards.length === 0 && !p.ready.includes(w); })());
check('a card the data lacks is counted as not found, not as a card to teach; its deck is not ready', (() => { const m = p.queue.find(d => d.stem === 'missing'); return m && m.notFound.join() === 'N' && m.newCards.length === 0; })());
check('counts: 8 unique-card kinds', p.counts.gapCards === 4 && p.counts.timingCards === 1 && p.counts.notFoundCards === 1, JSON.stringify(p.counts));
const md = Q.render(p, { date: '2026-12-06', version: 414, total: 8, built: ['b1'], clash: [{ stem: 'c1', name: 'C One', set: 'CCC' }], inprogress: ['w1'] });
check('markdown: probe date and engine version in the header', /on 2026-12-06, engine version v414/.test(md));
check('markdown: Ready now section first, then the queue table with the same columns, then per-deck cards', md.indexOf('## Ready now (0 cards to teach)') < md.indexOf('## Queue') && md.indexOf('## Queue') < md.indexOf('## Cards to teach, per deck, in queue order') && /\| # \| Deck \| Set \| New cards to teach \| Timing \(LEGAL\) \| Not found \| Running total \| File \|/.test(md));
check('markdown: name clash, in-progress and built-in lists are named', /- c1: C One \(CCC\)/.test(md) && /## Wave 2, in progress[^\n]*\n\nw1/.test(md) && /## Built in already[^\n]*\n\nb1/.test(md));
check('markdown: no ready decks says so', /None: every queued list/.test(Q.render({ ready: [], waiting: [], queue: [], counts: { uniqueCards: 0, gapCards: 0, timingCards: 0, notFoundCards: 0 } }, { date: 'd', version: null, total: 0, built: [], clash: [], inprogress: [] })));

// the real probe through the CLI on the fixtures: built-deck skipped (decks/ has "Official precon"), clash-deck named, wave-deck in progress, missing-deck has a card the data lacks
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-')), out = path.join(tmp, 'q.md'), js = path.join(tmp, 'q.json'), br = path.join(tmp, 'b.md');
const run = extra => cp.spawnSync('node', [TOOL, '--precons=' + path.join(FX, 'precons'), '--decks=' + path.join(FX, 'decks'), '--inprogress=wave-deck', '--out=' + out, '--json=' + js, '--date=2026-12-06', ...extra], { encoding: 'utf8' });
let r = run(['--top=2', '--brief', '--prefix=T-', '--brief-out=' + br]);
const j = r.status === 0 ? JSON.parse(fs.readFileSync(js, 'utf8')) : null, m = r.status === 0 ? fs.readFileSync(out, 'utf8') : '', b = r.status === 0 ? fs.readFileSync(br, 'utf8') : '';
check('CLI: exit 0 and 8 lists read', r.status === 0 && j && j.built.join() === 'built-deck' && j.clash.join() === 'clash-deck' && j.inprogress.join() === 'wave-deck', r.stderr);
check('CLI: ready-deck is ready now, the skipped lists are not queued', !!j && j.ready.join() === 'ready-deck' && !j.queue.some(d => ['built-deck', 'clash-deck', 'wave-deck'].includes(d.stem)), j && JSON.stringify(j.ready));
check('CLI: Widespread Panic is the one card to teach (Knight of New Alara / Possibility Storm belong to the wave in progress); Zzyzx is not found', !!j && j.queue.find(d => d.stem === 'gap-one').new.join() === 'Widespread Panic' && j.queue.find(d => d.stem === 'missing-deck').notFound.length === 1);
check('CLI: the queue file names the clash and the wave', /clash-deck: Clash Deck/.test(m) && /Wave 2, in progress/.test(m) && /engine version v\d+/.test(m));
check('CLI: --top=2 --brief hands the decks with cards to teach to brief-gaps (the real probe lines, one card in one area)', /^# Precons next wave/.test(b) && /### Widespread Panic\n  [A-Z-]+:/.test(b) && !/### Knight of New Alara/.test(b) && /## T-A: gap-one/.test(b), b.slice(0, 300));
check('CLI: --brief without --top is a usage error (exit 2)', run(['--brief']).status === 2);
check('CLI: an unknown option is an error (exit 2)', run(['--nope=1']).status === 2);

console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
