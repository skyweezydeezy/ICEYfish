// TIMING-BRIEF: tools/engine/timing-brief.js. Grouping into the R23-05 classes, the sub-states, determinism and the "every-mode" text on hand-written probe rows (exact),
// reading probe JSONL, then the real legality scene on four named cards through the CLI. Modes: not applicable (a repository tool, no card behaviour).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const T = require('../../tools/engine/timing-brief.js');
const TOOL = path.join(__dirname, '..', '..', 'tools', 'engine', 'timing-brief.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && !ok ? '   [' + d + ']' : '')); };

const R = (card, verdict, kind, line, why) => ({ card, verdict, kind, line, why: why || 'reason' });
const rows = [
  R('Wizard Class', 'LEGAL-EARLY', 'ability: "activate only as a sorcery" usable with a spell on the stack', '{2}{U}: Level 2'),
  R('Wizard Class', 'LEGAL-EARLY', 'ability: "activate only as a sorcery" usable in combat', '{2}{U}: Level 2'),
  R('Rona', 'LEGAL-EARLY', 'ability: "activate only as a sorcery" usable on the opponent\'s turn', '{5}: Transform Rona.'),
  R('Discovery // Dispersal', 'LEGAL-EARLY', 'spell: sorcery-speed card castable at instant speed', 'Surveil 2'),
  R('Savage Beating', 'LEGAL-EARLY', 'cast restriction: combat-only spell cast in the main phase', 'Cast this spell only during combat'),
  R('Wake the Dead', 'LEGAL-EARLY', 'cast restriction: opp-turn-only spell cast in the main phase', 'Cast this spell only on an opponent\'s turn'),
  R('Licia', 'LEGAL-EARLY', 'ability: "only during your turn" usable on the opponent\'s turn', 'Pay 5 life'),
  R('Bolt', 'LEGAL-NEVER', 'spell: instant / flash card refused at instant speed', 'Deal 3'),
  R('Mystery', 'LEGAL-EARLY', 'brand new kind nobody mapped', 'x'),
  R('Fine', 'EXECUTED', 'whatever', 'not a timing row'),
  { card: 'Wizard Class', verdict: 'LEGAL-EARLY', kind: 'ability: "activate only as a sorcery" usable in combat', line: '{2}{U}: Level 2', why: 'duplicate' }
];
const c = T.collect(rows), g = id => c.groups.find(x => x.id === id);
check('only LEGAL-* rows count, duplicates collapse: 9 rows on 8 cards', c.total === 9 && c.cards === 8, c.total + '/' + c.cards);
check('T1 holds the sorcery-speed abilities; a card with several rows is listed once with each state', g('T1').list.map(e => e.card).join() === 'Rona,Wizard Class' && g('T1').list.find(e => e.card === 'Wizard Class').states.join() === 'combat,response window');
check('T2 = the // card with an instant back face, T3 = both cast restrictions, T4 = "only during your turn"', g('T2').list[0].card === 'Discovery // Dispersal' && g('T3').list.length === 2 && g('T4').list[0].card === 'Licia');
check('T6 takes a LEGAL-NEVER spell; an unmapped kind falls to T9 (never lost)', g('T6').list[0].verdict === 'LEGAL-NEVER' && g('T9').list[0].card === 'Mystery');
check('cards are sorted by name (a second run gives the same file)', T.render(c, { date: 'd', version: 1, source: 's' }) === T.render(T.collect(rows.slice().reverse()), { date: 'd', version: 1, source: 's' }));
const md = T.render(c, { date: '2026-12-06', version: 414, source: 'the test rows' });
check('markdown: counts, a section per class with fix point, engine function, every-mode check and the card table', /9 timing rows on 8 cards in 6 classes/.test(md) && /## T1: Sorcery-speed activations without a sorceryWhy gate \(2 cards\)/.test(md) && /\*\*Fix point\.\*\*[^\n]*sorceryWhy/.test(md) && /\*\*Engine function \/ region\.\*\*[^\n]*abilityMenu/.test(md) && /\*\*Every-mode check each card needs\.\*\*[^\n]*Practice[^\n]*Goldfish[^\n]*Duel auto[^\n]*Duel seated[^\n]*Pod[^\n]*Remote/.test(md) && /\| Wizard Class \| LEGAL-EARLY \| combat, response window \|/.test(md));
check('markdown: names which classes must not run in parallel and the R23-05 background', /Not run in parallel: T1, T4, T5 and T7 all change `abilityMenu`/.test(md) && /docs\/agents\/R23-05\.md/.test(md));
check('markdown: no timing rows says so and has no class section', /No timing rows/.test(T.render(T.collect([]), { date: 'd', version: null, source: 's' })) && !/## T1/.test(T.render(T.collect([]), { date: 'd', version: null, source: 's' })));
check('normRow reads the kind from "<kind> :: <reason>" (the probe-all / card-verdicts form)', T.normRow({ card: 'X', verdict: 'LEGAL-EARLY', line: 'l', why: 'ability: "only during your turn" usable on the opponent\'s turn :: abilityMenu is ok' }).kind.startsWith('ability: "only during your turn"'));

// JSONL as oracle-probe.js --all-cards writes it
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tb-')), jl = path.join(tmp, 's.jsonl'), out = path.join(tmp, 't.md');
fs.writeFileSync(jl, [{ i: 1, card: 'Savage Beating', rows: [{ card: 'Savage Beating', verdict: 'LEGAL-EARLY', line: 'Cast this spell only during combat', why: 'cast restriction: combat-only spell cast in the main phase :: castCard resolved it', kind: 'cast restriction: combat-only spell cast in the main phase' }, { card: 'Savage Beating', verdict: 'PARTIAL', line: 'x', why: '' }] }, { i: 2, card: 'Plain', rows: [] }, 'not json'].map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n') + '\n');
let r = cp.spawnSync('node', [TOOL, '--jsonl=' + jl, '--out=' + out, '--date=2026-12-06'], { encoding: 'utf8' });
check('CLI --jsonl: exit 0, Savage Beating in T3, the PARTIAL row ignored', r.status === 0 && /## T3[^\n]*\(1 card\)/.test(fs.readFileSync(out, 'utf8')) && !/PARTIAL/.test(fs.readFileSync(out, 'utf8')), r.stderr);
// the real scene on named cards
r = cp.spawnSync('node', [TOOL, 'Savage Beating', 'Licia, Sanguine Tribune', 'Serra Angel', '--out=' + out, '--date=2026-12-06'], { encoding: 'utf8' });
const m = r.status === 0 ? fs.readFileSync(out, 'utf8') : '';
check('CLI named cards: the real legality scene finds Savage Beating (T3) and Licia (T4) and nothing for Serra Angel', r.status === 0 && /## T3[^\n]*\(1 card\)/.test(m) && /## T4[^\n]*\(1 card\)/.test(m) && !/Serra Angel/.test(m), r.stderr + m.slice(0, 200));
check('CLI: an unknown option is an error (exit 2)', cp.spawnSync('node', [TOOL, '--nope=1'], { encoding: 'utf8' }).status === 2);
check('CLI: an unreadable --jsonl file is an error (exit 2)', cp.spawnSync('node', [TOOL, '--jsonl=' + path.join(tmp, 'missing.jsonl')], { encoding: 'utf8' }).status === 2);

console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
