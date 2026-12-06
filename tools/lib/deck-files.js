// Shared by tools/verify-brackets.js, tools/fastest-kill.js and tools/rate-decks.js: pick decks by file, including a deck that is NOT yet in
// goldfish/static/decks/index.json (a new deck being checked before it is added). No more "add it to index.json, run, revert".
//   --deck=<path|stem>[,<path|stem>...]   exactly these decks: a path to a .txt (as given, or under decks/), or a stem ("death-tax")
//   --only=<text>                         existing behaviour (every deck whose file name contains the text); when no listed deck matches and
//                                         decks/<text>.txt exists, that file is used too
// A deck that is not in the index gets an entry built from its own file (name = first comment line, commanders = the lines marked as such,
// bracket = its "// Bracket N" line), the same fields tools/build-deck-index.js writes; it has no policy or learned data.
const fs = require('fs'), path = require('path');
const Source = require('../../goldfish/static/source.js');

const stemOf = f => path.basename(f).replace(/\.txt$/i, '');
const csv = v => (v ? String(v).split(',').map(s => s.trim()).filter(Boolean) : []);
const argOf = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };

// token -> absolute file, or null
function resolveFile(DECKS, tok) {
  for (const c of [path.resolve(tok), path.join(DECKS, tok), path.join(DECKS, tok + '.txt')]) { try { if (fs.statSync(c).isFile() && /\.txt$/i.test(c)) return c; } catch (e) { /* next */ } }
  return null;
}
// an index-shaped entry for a deck file that is not in index.json
function entryFor(abs) {
  const text = fs.readFileSync(abs, 'utf8'), first = (text.split(/\r?\n/).find(l => l.trim()) || '').replace(/^\/\/\s*/, '').trim();
  const list = Source.parseDecklist(text), cm = list.filter(e => e.commander), bracket = +((text.match(/^\/\/\s*Bracket\s*(\d)/mi) || [])[1] || 0) || null;
  return Object.assign({ file: path.basename(abs), name: first || stemOf(abs), commanders: cm.map(e => e.name), cards: list.reduce((s, e) => s + (e.qty || 1), 0), path: abs }, bracket ? { bracket } : {});
}
// The index entries plus the extras the options name. A --deck path whose file name is already in the index uses that entry (policy and all) but
// keeps the given path when it is another file (an edited copy of a built-in deck). Throws for a --deck token that is no deck file.
function withExtras(DECKS, indexDecks, o = {}) {
  const deck = o.deck !== undefined ? csv(o.deck) : csv(argOf('deck', '')), only = o.only !== undefined ? o.only : argOf('only', '');
  const out = indexDecks.slice(), has = f => out.some(d => d.file === f);
  for (const tok of deck) {
    const abs = resolveFile(DECKS, tok); if (!abs) throw new Error('--deck: no deck file for "' + tok + '" (a path to a .txt, or a stem under goldfish/static/decks/)');
    const base = path.basename(abs), i = out.findIndex(d => d.file === base);
    if (i < 0) out.push(entryFor(abs)); else if (path.resolve(abs) !== path.resolve(DECKS, base)) out[i] = Object.assign({}, out[i], { path: abs });
  }
  if (only && !csv(only).some(t => out.some(d => d.file.includes(t)))) for (const t of csv(only)) { const abs = path.join(DECKS, t.replace(/\.txt$/i, '') + '.txt'); if (fs.existsSync(abs) && !has(path.basename(abs))) out.push(entryFor(abs)); }
  return out;
}
// Is this deck file selected? No --deck and no --only: every deck. --deck is exact (stem or file name); --only keeps the old "contains" rule.
function selector(o = {}) {
  const deck = (o.deck !== undefined ? csv(o.deck) : csv(argOf('deck', ''))).map(stemOf), only = o.only !== undefined ? csv(o.only) : csv(argOf('only', ''));
  return file => (!deck.length && !only.length) || deck.includes(stemOf(file)) || only.some(t => file.includes(t));
}
const hasSelection = (o = {}) => !!((o.deck !== undefined ? o.deck : argOf('deck', '')) || (o.only !== undefined ? o.only : argOf('only', '')));
const pathOf = (DECKS, d) => d.path || path.join(DECKS, d.file);
module.exports = { stemOf, csv, argOf, resolveFile, entryFor, withExtras, selector, hasSelection, pathOf };
