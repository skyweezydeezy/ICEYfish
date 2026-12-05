#!/usr/bin/env node
// r11-06: which of the six mode labels have a check for each card of a test file? Reads the labels the test PRINTS.
// node tools/matrix-check.js tests/engine/r10-04.test.js ["Card A" ...] [--soft] [--static]
// The file is run with VERBOSE=1 (the round-10 rule: every check prints 'PASS  <label>   [detail]'; 'N/A   <label>' counts as a stated n/a). Template labels
// ('${card} [${m}]', mx(), remChk()) therefore count. A FAIL line never counts. A Remote cell whose label says a question reached a seat must show a
// '<seat>:<kind>' entry (e.g. '0:target') in its detail, else it is flagged NOLOG. --static: the older read of string literals in the source (no run).
// R16-06 warnings (printed on the card's row, counted separately, never change the exit code unless --strict is given):
//   SEAT1  every ok Remote check of the card proves seat 0 only. Seat evidence = 's0'/'s1' or 'seat 0/1' in the label, or a '0:kind' / '1:kind' entry in the detail. A Remote check with no seat evidence at all
//          is read as seat 0 (the one-seat harness default). A card whose Remote cells are all n/a is not flagged (no question reaches a seat), and neither is one with a seat-1 check.
//   WEAKP  every ok Practice check of the card is 'no crash' only: its label says it did not throw / crash / error / hang / finishes ("no throw", "does not crash", "runs", "no engine error"...) and neither the label nor
//          the detail names anything that was observed (a zone, life, counters, mana, a count, 'result', a log line, a number in the detail). A label that says 'and the result' or names what was left behind passes.
//          Goldfish cells are 'no crash' by nature and are not judged.
//   QNA    (R20-09) the card's Remote cells are all n/a ("no question") but one of its other checks shows a seated question: a kind other than pay / resolve / counter in the label's '(pay,resolve,target)' list,
//          the detail's '[pay,resolve,target]' list, or a '<seat>:<kind>' entry. INT-R19 (c): the two wrong cells of round 19 (Curzon Dax, Salt Vampire). A card with no Remote check at all is a GAP, not QNA.
//   VACRESP (R17-04, file level) an answer callback that changes game state when a question is asked (see below).
// --strict: SEAT1 / WEAKP / QNA / VACRESP also fail the run.
const fs = require('fs'), cp = require('child_process');
const MODES = ['Practice', 'Goldfish', 'Duel auto', 'Duel seated', 'Pod', 'Remote'];
const args = process.argv.slice(2), strict = args.includes('--strict'), soft = args.includes('--soft'), stat = args.includes('--static'), rest = args.filter(a => !a.startsWith('--'));
if (!rest.length) { console.error('usage: node tools/matrix-check.js TESTFILE [card names...] [--soft] [--static] [--strict]'); process.exit(2); }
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
const SEATS = e => { const t = e.label + ' ' + e.detail, r = new Set(); if (/\bs0\b|seat 0\b|\b0:[a-z]/i.test(t)) r.add(0); if (/\bs1\b|seat 1\b|\b1:[a-z]/i.test(t)) r.add(1); return r; };
const NOCRASH = /\b(?:no|not|never|without|doesn'?t|does not|didn'?t)\s+(?:throw|thrown|crash|crashes|error|errors|exception|hang|hangs|engine error)|\bfinish(?:es)?\b|\bruns? (?:clean|ok|through)|\bsurvives?\b|\bplays? (?:through|without)\b|\bwithout (?:an? )?(?:error|throw)/i;
const OBSERVED = /\bresult\b|\b(?:graveyard|gy|battlefield|hand|library|exile|stack|command|zone|life|counters?|tokens?|mana|damage|power|toughness|tapped|untapped|log|event|state|count|creatures?|lands?|permanents?)\b|\b(?:gets?|gains?|loses?|puts?|deals?|draws?|creates?|returns?|enters?|dies|destroys?|exiles?|sacrifices?|becomes?|leaves?|leaves behind|pays?)\b/i;
const QBASE = new Set(['pay', 'resolve', 'counter', 'tax', 'ok', 'done', 'c', 't', 'protect', 'priority', 'undefined', 'null', 'true', 'false']);          // kinds every cast or attack asks (protect = the pod defender prompt, priority = the response window) or that are not a card's question
const weakP = e => NOCRASH.test(e.label) && !OBSERVED.test(e.label.replace(NOCRASH, ' ').replace(/^.*?\bPractice\]?:?/i, '')) && !/\d/.test(e.detail) && !e.detail;
// R17-04 VACRESP: an answer callback that CHANGES the game when it is asked ("in response, remove the target"): D.resolveSync / D.resolveSeats ask on a copy and replay the cast on the live game afterwards, so the
// change lands on the live game BEFORE the cast starts and proves nothing about a response. A real response goes through the engine's own 'resolve' sheet (cast a card from hand). Heuristic, one source line:
// a question-kind test (q.kind === 'resolve' / 'player' / 'target' / 'counter' / 'may' / 'x'; also d.kind) followed on the same line by an assignment to a state field of a game or permanent.
// A hook on the live game's own ask (r16-05's goH: a zero-argument `() => {...}` run when g.choices.probe === false) is the right way and is not flagged: a `() =>` between the test and the assignment ends the match.
const VAC = /\b[qd]\.kind\s*===?\s*'(?:resolve|player|target|counter|may|x|mode|imprint|search)'(?:(?!\(\)\s*=>)[^\n]){0,240}?\.(?:battlefield|hand|graveyard|exile|library|floating|life|protAll|tapped|phased|counters|loyalty|damage)\s*=(?!=)/;
const vacuous = src.split(/\r?\n/).map((l, i) => VAC.test(l) && !/R17-04: .*(old|vacuous)/i.test(l) ? i + 1 : 0).filter(Boolean);
let gaps = 0, nolog = 0, warns = vacuous.length;
if (vacuous.length) console.log('VACRESP: line' + (vacuous.length > 1 ? 's ' : ' ') + vacuous.join(', ') + ' change the game state inside an answer callback: the callback runs on the live game before the cast is replayed, so it is not a response (drive the real \'resolve\' sheet and assert the result)');
for (const c of cards) {
  const have = new Set(), bad = [];
  const nm = [c].concat(c.includes(',') && c.split(',')[0].trim().length >= 5 ? [c.split(',')[0].trim()] : []);          // r13-01: 'Skysovereign, Consul Flagship' also reads a label that says 'Skysovereign' (a card's short name); the dedupe above keeps one row per card
  for (const e of entries) if (e.ok && nm.some(x => e.label.includes(x))) for (const m of MODES) if (modeRe(m).test(e.label)) {
    if (m === 'Remote' && !stat && !e.na && !/\bn\/a\b|not applicable/i.test(e.label + ' ' + e.detail) && /question|asks|reache?s? (?:a )?seat/i.test(e.label) && !/\b\d:[a-z]\w*/i.test(e.detail)) { bad.push('Remote'); continue; }
    have.add(m);
  }
  const miss = MODES.filter(m => !have.has(m)); gaps += miss.length; nolog += bad.length;
  const mine = entries.filter(e => e.ok && !e.na && nm.some(x => e.label.includes(x))), warn = [];
  const rem = mine.filter(e => modeRe('Remote').test(e.label) && !/\bn\/a\b|not applicable/i.test(e.label + ' ' + e.detail));
  if (!stat && rem.length) { const seen = new Set(); rem.forEach(e => { const z = SEATS(e); if (!z.size) z.add(0); z.forEach(x => seen.add(x)); }); if (!seen.has(1)) { warn.push('SEAT1: Remote proven on seat 0 only (no seat-1 check)'); } }
  if (!stat) {          // R20-09 QNA
    const remAll = entries.filter(e => e.ok && nm.some(x => e.label.includes(x)) && modeRe('Remote').test(e.label));
    if (remAll.length && !rem.length) {
      const qs = new Set();
      mine.filter(e => !modeRe('Remote').test(e.label)).forEach(e => {
        const lists = [(e.label.match(/\(([a-z]+(?:,[a-z]+)*)\)\s*$/) || [])[1], /^[a-z]+(?:,[a-z]+)*$/.test(e.detail) ? e.detail : ''].filter(Boolean).join(',').split(',');
        lists.concat([...(e.label + ' ' + e.detail).matchAll(/\b\d:([a-z]+)/g)].map(m => m[1])).filter(k => k && !QBASE.has(k)).forEach(k => qs.add(k));
      });
      if (qs.size) warn.push('QNA: Remote is n/a but a seated check asks a question (' + [...qs].join(',') + '): give seat 0 and seat 1 Remote checks');
    }
  }
  const pra = mine.filter(e => modeRe('Practice').test(e.label));
  if (!stat && pra.length && pra.every(weakP)) warn.push('WEAKP: the Practice check proves "no crash" only (no state or log named)');
  warns += warn.length;
  console.log(c.padEnd(32) + MODES.map(m => (have.has(m) ? 'ok' : '--').padEnd(4)).join(' ') + (miss.length ? '  GAP: ' + miss.join(', ') : '') + (bad.length ? '  NOLOG: Remote cell asks a question but its log has no <seat>:<kind>' : '') + warn.map(w => '  ' + w).join(''));
}
console.log(MODES.join(' | ')); console.log(cards.length + ' cards, ' + gaps + ' gaps, ' + nolog + ' remote cells without a seat:kind entry, ' + warns + ' warnings (SEAT1 / WEAKP / QNA / VACRESP' + (strict ? ', --strict: they fail the run' : '; --strict makes them fail') + ')');
if ((gaps || nolog || (strict && warns)) && !soft) process.exit(1);
