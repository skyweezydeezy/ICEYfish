// R15-01: the built-in decks' NOOP watch list. tools/engine/deck-watch.js gives each NOOP line its own scene; oracle-probe.js runs it (watchUpgrade).
// A check per line: it passes, or the line is a KNOWN real gap (docs/coverage/DECK-WATCH-R15.md). When Dispatch is fixed its check flips to PASS: delete it from KNOWN_GAPS.
// Tool only (no sim.js): matrix n/a. Run: node tests/run.js r15-01
const W = require('../../tools/engine/deck-watch.js'), P = W.P, G = W.G;
G.setOracleLog(true);
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const KNOWN_GAPS = [];
const res = W.results();
check('one deck-watch entry per NOOP line of Version 367 (67) plus the Dredge 3 SILENT line (R15-08)', res.filter(r => !['Bygone Marvels', 'Soul of New Phyrexia', 'Desecrate Reality', 'Misleading Signpost', 'Field of the Dead', 'Tragic Slip', 'Blazing Sunsteel', 'Relic Seeker', 'Slate of Ancestry', "Tiana, Ship's Caretaker"].includes(r.card)).length === 68, res.length);
for (const r of res) {
  const gap = KNOWN_GAPS.includes(r.card);
  check(r.card + ' | ' + String(r.line).slice(0, 50) + (gap ? ' [known gap]' : ''), gap ? r.verdict === 'GAP' : r.verdict === 'EXECUTED(watch)', r.note);
}
// the probe uses the scenes: a line that was NOOP is EXECUTED(scene) now, Dispatch was the one gap (fixed in R15-08)
const one = n => P.probe(require('../../tools/engine/lib.js').db().byName.get(n));
const wood = one('Wood Elves').lines.find(l => /search your library for a Forest/i.test(l.line));
check('probe: Wood Elves\' search line is EXECUTED(scene) via the watch scene', wood && wood.verdict === 'EXECUTED(scene)' && wood.scene === 'watch', wood && wood.verdict + ' ' + wood.scene);
const disp = one('Dispatch').lines.find(l => /^Metalcraft/i.test(l.line));
check('probe: Dispatch\'s metalcraft line is EXECUTED now (R15-08 fixed the gap)', disp && /^EXECUTED/.test(disp.verdict), disp && disp.verdict + ' ' + disp.watchGap);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
