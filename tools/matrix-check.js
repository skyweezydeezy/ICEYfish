#!/usr/bin/env node
// r11-06: which of the six mode labels have a check for each card of a test file? Reads the labels the test PRINTS.
// node tools/matrix-check.js tests/engine/r10-04.test.js ["Card A" ...] [--soft] [--static]
// The file is run with VERBOSE=1 (the round-10 rule: every check prints 'PASS  <label>   [detail]'; 'N/A   <label>' counts as a stated n/a). Template labels
// ('${card} [${m}]', mx(), remChk()) therefore count. A FAIL line never counts. A Remote cell whose label says a question reached a seat must show a
// '<seat>:<kind>' entry (e.g. '0:target') in its detail, else it is flagged NOLOG. --static: the older read of string literals in the source (no run).
const fs = require('fs'), cp = require('child_process');
const MODES = ['Practice', 'Goldfish', 'Duel auto', 'Duel seated', 'Pod', 'Remote'];
const args = process.argv.slice(2), soft = args.includes('--soft'), stat = args.includes('--static'), rest = args.filter(a => !a.startsWith('--'));
if (!rest.length) { console.error('usage: node tools/matrix-check.js TESTFILE [card names...] [--soft] [--static]'); process.exit(2); }
const file = rest[0], src = fs.readFileSync(file, 'utf8');
// aliases the cards' own labels use: [practice] [goldfish scene] [auto0] [auto1] [autob] [seat] [pod] [podseat] Remote
const ALIAS = { 'Practice': /\bpractice\b/i, 'Goldfish': /\bgoldfish\b/i, 'Duel auto': /\bduel[ _-]?auto\b|\bauto\d?b?\b|\bautopilot\b/i, 'Duel seated': /\bduel[ _-]?seated\b|\bseat\b|\bseated\b/i, 'Pod': /\bpod(?:seat)?\b|\bpod seated\b/i, 'Remote': /\bremote\b/i };
const modeRe = m => ALIAS[m];
let entries;   // { label, ok, na, detail }
if (stat) entries = [...src.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)].map(m => ({ label: m[2], ok: true, detail: '' }));
else {
  const r = cp.spawnSync(process.execPath, [file], { env: Object.assign({}, process.env, { VERBOSE: '1' }), encoding: 'utf8', maxBuffer: 1 << 28, timeout: 590000 });
  if (r.error) { console.error('could not run ' + file + ': ' + r.error.message); process.exit(2); }
  entries = (r.stdout || '').split(/\r?\n/).map(l => l.match(/^(PASS|FAIL|N\/A|NA)\s+(.*?)(?:\s{3}\[(.*)\])?$/)).filter(Boolean).map(m => ({ label: m[2], ok: m[1] !== 'FAIL', na: /^N\/?A$/.test(m[1]), detail: m[3] || '' }));
  console.log(entries.length + ' labels read from the run' + (r.status ? ' (test exit ' + r.status + ')' : ''));
  if (!entries.length) { console.error('no PASS/FAIL/N/A labels printed: the test does not honour VERBOSE=1 (use --static)'); process.exit(2); }
}
// r12-01: a label's card is the name BEFORE its mode word, never the text before the first ':' ("r11-03: Flare [Practice]: ..." and "Card Practice/Goldfish (x): ..." both read as the card).
// Shapes read: 'Card [Mode]: ...' / 'Card Mode: ...' / 'Card Mode ...' / 'Card — Mode' and the bracket form '[Mode:Card:what] ...' / '[Card:Mode:what] ...'. A leading test id ('r11-03: ', 'teach-379: ', 'T-120: ') is not part of the name.
const MODE_ANY = new RegExp(MODES.map(m => modeRe(m).source).join('|'), 'i');
const ID = /^(?:r\d+-\d+|teach-\d+|t-?\d+|wk-[a-z]+|[a-z]{1,4}-?\d+)\s*[:\-—]\s*/i;
function cardOf(label) {
  let m = label.match(/^\[([^\]]+)\]/);
  if (m) {          // '[Practice:Fire:half sheet]': the segment next to the mode segment is the card; '[coverage:...]' has no mode word
    const seg = m[1].split(':').map(x => x.trim()), at = seg.findIndex(x => MODE_ANY.test(x) && x.length < 24);
    if (at < 0 || seg.length < 2) return null;
    const c = at === 0 ? seg[1] : seg[at - 1]; return c && !MODE_ANY.test(c) && c.length >= 3 && /^[A-Z0-9"'\u00c0-\u024f]/.test(c) ? c : null;
  }
  m = MODE_ANY.exec(label); if (!m || !m.index) return null;
  let c = label.slice(0, m.index).replace(/[\s\[:—\-(]+$/, '').replace(ID, '').replace(/^matrix:\s*/i, '').replace(/\s+has\b.*$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();          // 'matrix: Card has no FAIL and a ...' and 'Card (person casts Dawn)' are the card
  return c.length >= 3 && c.length <= 70 && !c.includes(':') && /^[A-Z0-9"'\u00c0-\u024f]/.test(c) ? c : null;          // a description ('Mnemonic Deluge: no instant ...') or a lowercase phrase ('no engine error', 'cancel at mode') is not a card
}
let cards = rest.slice(1);
if (!cards.length) { const set = new Set(); for (const e of entries) { const c = cardOf(e.label); if (c) set.add(c); } cards = [...set].filter(c => ![...set].some(o => o !== c && c.startsWith(o) && /^[ (,]/.test(c.slice(o.length)))); }
let gaps = 0, nolog = 0;
for (const c of cards) {
  const have = new Set(), bad = [];
  const nm = [c].concat(c.includes(',') && c.split(',')[0].trim().length >= 5 ? [c.split(',')[0].trim()] : []);          // r13-01: 'Skysovereign, Consul Flagship' also reads a label that says 'Skysovereign' (a card's short name); the dedupe above keeps one row per card
  for (const e of entries) if (e.ok && nm.some(x => e.label.includes(x))) for (const m of MODES) if (modeRe(m).test(e.label)) {
    if (m === 'Remote' && !stat && !e.na && !/\bn\/a\b|not applicable/i.test(e.label + ' ' + e.detail) && /question|asks|reache?s? (?:a )?seat/i.test(e.label) && !/\b\d:[a-z]\w*/i.test(e.detail)) { bad.push('Remote'); continue; }
    have.add(m);
  }
  const miss = MODES.filter(m => !have.has(m)); gaps += miss.length; nolog += bad.length;
  console.log(c.padEnd(32) + MODES.map(m => (have.has(m) ? 'ok' : '--').padEnd(4)).join(' ') + (miss.length ? '  GAP: ' + miss.join(', ') : '') + (bad.length ? '  NOLOG: Remote cell asks a question but its log has no <seat>:<kind>' : ''));
}
console.log(MODES.join(' | ')); console.log(cards.length + ' cards, ' + gaps + ' gaps, ' + nolog + ' remote cells without a seat:kind entry');
if ((gaps || nolog) && !soft) process.exit(1);
