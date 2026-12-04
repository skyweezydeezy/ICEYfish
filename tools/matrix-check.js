#!/usr/bin/env node
// r10-06: which of the six mode labels have a check for each card of a test file?
// node tools/matrix-check.js tests/engine/r9-04.test.js ["Card A" "Card B" ...]   (cards default to every quoted name that appears with a mode label)
// A check counts when a string literal in the file holds the card name AND a mode label in brackets or words: Practice, Goldfish, Duel auto, Duel seated, Pod, Remote
// (the matrix convention: '<card> [mode]'). Prints a row per card and the gaps; exit code 1 when any gap remains (--soft: always 0).
const fs = require('fs');
const MODES = ['Practice', 'Goldfish', 'Duel auto', 'Duel seated', 'Pod', 'Remote'];
const args = process.argv.slice(2), soft = args.includes('--soft'), rest = args.filter(a => a !== '--soft');
if (!rest.length) { console.error('usage: node tools/matrix-check.js TESTFILE [card names...] [--soft]'); process.exit(2); }
const file = rest[0], src = fs.readFileSync(file, 'utf8');
const lit = [...src.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)].map(m => m[2]);
const modeRe = m => new RegExp('\\b' + m.replace(' ', '[ _-]?') + '\\b', 'i');
let cards = rest.slice(1);
if (!cards.length) { const set = new Set(); for (const s of lit) { const m = s.match(/^(.{3,60}?)(?: \[| ?: )(?:Practice|Goldfish|Duel auto|Duel seated|Pod|Remote)\b/); if (m) set.add(m[1]); } cards = [...set]; }
let gaps = 0;
for (const c of cards) {
  const have = new Set(); for (const s of lit) if (s.includes(c)) for (const m of MODES) if (modeRe(m).test(s)) have.add(m);
  const miss = MODES.filter(m => !have.has(m)); gaps += miss.length;
  console.log(c.padEnd(32) + MODES.map(m => (have.has(m) ? 'ok' : '--').padEnd(4)).join(' ') + (miss.length ? '  GAP: ' + miss.join(', ') : ''));
}
console.log(MODES.join(' | ')); console.log(cards.length + ' cards, ' + gaps + ' gaps (a check is a string literal naming the card and a mode label)');
if (gaps && !soft) process.exit(1);
