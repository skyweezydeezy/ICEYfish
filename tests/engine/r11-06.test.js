// R11-06: probe 'board' scene + matrix-check reading the printed labels.
const cp = require('child_process'), path = require('path');
const P = require('../../tools/engine/oracle-probe.js'), L = require('../../tools/engine/lib.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const root = path.join(__dirname, '..', '..');
check('SCENES lists board', P.SCENES.includes('board'));
const o = P.sceneRun(L.db().byName.get('Twinflame'), 'board'), names = o.g.battlefield.filter(p => p.card.name !== 'Mountain');
check('board scene: caster has a creature, a creature token and a noncreature permanent', names.some(p => p.card.name === 'Serra Angel') && names.some(p => p.token || p.card.name === 'Soldier') && names.some(p => /Mind Stone|Sol Ring/.test(p.card.name)), names.map(p => p.card.name).join(','));
check('board scene: a "target creature you control" copy line executes (token copy made)', o.ev.some(e => e.type === 'note' && /token copy of/i.test(e.text || '')));
const mc = f => cp.spawnSync(process.execPath, ['tools/matrix-check.js', 'tests/engine/' + f + '.test.js', '--soft'], { cwd: root, encoding: 'utf8' }).stdout;
for (const [f, min] of [['r10-01', 5], ['r10-04', 5], ['r10-05', 8], ['r9-05', 10]]) { const out = mc(f), n = +(out.match(/(\d+) cards,/) || [])[1]; check('matrix-check reads ' + f + ' (template labels): >= ' + min + ' cards', n >= min, out.split('\n').slice(-2, -1)[0]); }
check('matrix-check: r10-05 has no gaps', /, 0 gaps,/.test(mc('r10-05')));
console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
