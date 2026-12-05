// R20-09: tools/matrix-check.js QNA (a Remote cell that says 'n/a (no question)' while a seated check of the same card asks a question). Tools only: no engine, no network.
// Fixtures are small test files in the OS temp folder that print PASS / N/A labels the way the card tests do; the tool runs them with VERBOSE=1.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..', 'tools', 'matrix-check.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); (ok && !process.env.VERBOSE) || console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r2009-'));
const mk = (name, lines) => { const f = path.join(dir, name + '.test.js'); fs.writeFileSync(f, lines.map(l => 'console.log(' + JSON.stringify(l) + ');').join('\n') + '\n'); return f; };
const run = (f, ...flags) => cp.spawnSync(process.execPath, [TOOL, f, ...flags], { encoding: 'utf8' });
const row = (r, card) => (r.stdout.split('\n').find(l => l.startsWith(card)) || '');
const base = c => ['PASS  ' + c + ' [Practice] use: it enters and the graveyard gets a card   [2]', 'PASS  ' + c + ' [goldfish]: 4 seeded games finish', 'PASS  ' + c + ' [Duel auto a]: the result', 'PASS  ' + c + ' [Duel auto b]: the result', 'PASS  ' + c + ' [Pod]: every opponent'];
const NA = c => 'N/A   ' + c + ' [Remote]: no question is asked: state only, identical on both devices';
// round 19's two wrong cells: Curzon Dax (the dies trigger asks a target) and Salt Vampire (a card pick), Remote n/a while the seated checks list 'target'
const R19 = [].concat(base('Curzon Dax'), ['PASS  Curzon Dax [Duel seated] legal options: every question lists only legal options (pay,resolve)   [2 questions]', 'PASS  Curzon Dax [Duel seated] the sheet lists only Memnite   [target]', NA('Curzon Dax')],
  base('Salt Vampire'), ['PASS  Salt Vampire [Duel seated] the sheet lists the nonland cards   [pay,resolve,target]', 'PASS  Salt Vampire [Pod with a person]: only legal options (pay,resolve,player,target)', NA('Salt Vampire')]);
let r = run(mk('r19', R19), '--strict');
check('QNA: Curzon Dax (Remote n/a, seated check lists target) is flagged', /QNA.*\(target\)/.test(row(r, 'Curzon Dax')), row(r, 'Curzon Dax'));
check('QNA: Salt Vampire (Remote n/a, seated list pay,resolve,target and pod player,target) is flagged with every question kind', /QNA.*\((?=.*target)(?=.*player)[a-z,]+\)/.test(row(r, 'Salt Vampire')), row(r, 'Salt Vampire'));
check('QNA: --strict fails the run on a QNA warning (exit 1, 2 warnings)', r.status === 1 && /2 warnings/.test(r.stdout), r.status + ' ' + r.stdout.split('\n').slice(-2)[0]);
r = run(mk('r19b', R19));
check('QNA: without --strict the warning is printed but the exit code stays 0', r.status === 0 && /QNA: /.test(row(r, 'Curzon Dax')), r.status);
// a card whose seated checks ask only pay / resolve / counter: Remote n/a is right
const PLAIN = [].concat(base('Plain Bear'), ['PASS  Plain Bear [Duel seated] legal options: every question this card asks lists only legal options (pay,resolve)   [2 questions]', 'PASS  Plain Bear [Duel seated] defaults: a person who takes every default plays the autopilot\'s game', 'PASS  Plain Bear [Pod with a person]: only legal options (pay,resolve,counter)', NA('Plain Bear')]);
r = run(mk('plain', PLAIN), '--strict');
check('QNA: Remote n/a with seated pay,resolve,counter only is NOT flagged (0 warnings, exit 0)', !/QNA/.test(row(r, 'Plain Bear')) && r.status === 0 && /0 warnings/.test(r.stdout), r.stdout.split('\n').slice(-2)[0]);
// detail form: a '<seat>:<kind>' entry in a seated check
const SEATKIND = [].concat(base('Mode Asker'), ['PASS  Mode Asker [Duel seated] the person answers   [0:pay 0:resolve 0:mode]', NA('Mode Asker')]);
r = run(mk('seatkind', SEATKIND));
check('QNA: a <seat>:<kind> entry (0:mode) in a seated check flags an n/a Remote cell', /QNA.*\(mode\)/.test(row(r, 'Mode Asker')), row(r, 'Mode Asker'));
// a card with a real Remote check (seat 0 and seat 1) is not flagged, even though its seated checks ask a target
const GOOD = [].concat(base('Good Card'), ['PASS  Good Card [Duel seated] the sheet   [pay,resolve,target]', 'PASS  Good Card [Remote s0]: seat 0 is asked   [0:pay 0:resolve 0:target A/B]', 'PASS  Good Card [Remote s1]: seat 1 is asked   [1:pay 1:resolve 1:target A/B]']);
r = run(mk('good', GOOD), '--strict');
check('QNA: a card with real Remote checks on both seats is not flagged', !/QNA/.test(row(r, 'Good Card')) && r.status === 0, r.stdout.split('\n').slice(-2)[0]);
// a card with no Remote check at all is a GAP, not a QNA warning
const NONE = [].concat(base('Lonely Elk'), ['PASS  Lonely Elk [Duel seated] the sheet   [pay,resolve,target]']);
r = run(mk('none', NONE));
check('QNA: no Remote check at all is a GAP (not QNA)', /GAP: Remote/.test(row(r, 'Lonely Elk')) && !/QNA/.test(row(r, 'Lonely Elk')), row(r, 'Lonely Elk'));
// the existing r15-r19 files: see docs/agents/R20-09.md for the real gaps this finds
const GENERIC = [].concat(base('Generic Bear'), ['PASS  Generic Bear [Duel seated] defaults: the same game (protect,priority)', 'PASS  Generic Bear [Pod with a person]: the attack asks (pay,resolve,protect,priority)   [protect,priority undefined]', NA('Generic Bear')]);
r = run(mk('generic', GENERIC), '--strict');
check('QNA: the pod defender prompt (protect), priority and undefined are not card questions', !/QNA: /.test(row(r, 'Generic Bear')) && r.status === 0, row(r, 'Generic Bear'));
fs.rmSync(dir, { recursive: true, force: true });
console.log((fail ? 'FAIL' : 'ok') + ': r20-09 ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
