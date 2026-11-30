#!/usr/bin/env node
// CT43: audit the MANA ABILITIES of the set database against what the engine builds. For every card with an activated mana ability ("<cost>: Add ..."), the card is put on the battlefield
// untapped beside some fodder (creatures, artifacts, basic lands, two tokens) in a bare game and the mana units it adds (allUnits) are counted against what the text says it adds.
// This finds the 'ok' lines that make NO mana, or the wrong amount (the false-ok.js 'mana' check only sees cards with no a.produce at all).
//   NOMANA : a plain mana line (no sacrifice/exile/discard/... cost, no condition) and the card adds no unit at all
//   AMOUNT : it adds a different number of units than the text's largest plain line (only when the text has a fixed amount)
//   COSTLY : no unit, but the cost is not a {T}/mana cost (sacrifice, exile, discard, remove a counter, tap another permanent...): the cost kind is shown; most are built by another rule (OTHER_OK)
//   COND   : no unit, and the line is conditional or restricted ("Spend this mana only", "Activate only if", "if you control"): the condition is shown
//   node tools/engine/mana-audit.js              prints the lists        --json out.json  writes them      --name "Card"  audits one card      SIM=path  another engine
const fs = require('fs'), L = require('./lib.js'), G = L.engine();
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
const by = n => L.db().byName.get(n);
const FOD = [['Gigantosaurus', 2], ['Ornithopter', 3], ['Swamp', 3]];
const TOKEN = { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: [], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' };
const MANA = /^([^:"]*):\s*add\s+([^\n]*)$/i;
function manaLines(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const l = raw.replace(/^[A-Za-z' ]+ — /, '').trim(), m = l.match(MANA); if (!m) continue;
    const cost = m[1].trim(), clause = m[2].replace(/\([^)]*\)/g, '').trim();          // reminder text out
    if (/\bit's an? \w+ ability\b/i.test(cost)) continue;
    const dyn = /for each|that much|equal to|\bX\b|where X|any combination|among|the number|the amount|each|plus|number of|chosen|noted|exiled|one of|spent/i.test(clause);
    const syms = (clause.match(/\{[^}]+\}/g) || []).filter(s => /^\{[WUBRGCS]\}$/i.test(s) || /^\{[WUBRG2](?:\/[WUBRGP])+\}$/i.test(s));
    const n = clause.match(/\b(one|two|three|four|five|six|seven) (?:additional )?mana/i), orr = /\bor\b/i.test(clause.split('.')[0]) && syms.length > 1;
    let amount = n ? NUM[n[1].toLowerCase()] : orr ? 1 : syms.length;
    const paid = (cost.match(/\{(\d+)\}/g) || []).reduce((t, s) => t + +s.slice(1, -1), 0) + (cost.match(/\{[WUBRGC]\}/g) || []).length;
    const kinds = []; for (const [k, re] of [['sacrifice', /sacrifice/i], ['exile', /exile/i], ['discard', /discard/i], ['remove counter', /remove/i], ['tap another', /tap (?:an? |x |two |three |\d+ )?(?:other |untapped )/i], ['return', /return/i], ['mill', /mill/i], ['hand', /from your hand|reveal/i], ['untap', /untap/i], ['energy', /\{E\}/], ['pay life', /pay \d+ life/i], ['put counter', /put/i]]) if (re.test(cost)) kinds.push(k);
    const sig = /^[^{]*\{\d+\}/.test(cost) && amount > 1;          // a Signet / Karoo: the cost {1} comes back out of the same mana: the engine counts the gross units
    if (sig) amount += paid;
    const cond = /spend this mana only|activate only|only if|if you control|if you've|if an opponent|as long as|only during|if (?:this|~) is/i.test(clause + ' ' + cost) ? (clause.match(/(?:Spend this mana only|Activate only|[^.]*if you[^.]*)[^.]*/i) || ['conditional'])[0].slice(0, 70) : null;
    out.push({ line: l.slice(0, 130), dyn, amount: amount - paid, gross: amount, kinds, cond, tap: /\{T\}/.test(cost) });
  }
  return out;
}
function bare(c) {
  const deck = G.buildDeck([c].concat(FOD.map(f => by(f[0]))).map(x => Object.assign({ qty: 1 }, x)), []);
  const g = G.newGame(deck, Object.assign({}, L.O), 3); g.turn = 5; g.hand = []; g.battlefield = []; g.command = []; g.graveyard.length = 0; g.exile = []; g.library = [];
  const put = nm => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: deck.unique.find(x => x.name === nm) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = g.turn - 1; return p; };
  return { g, put };
}
const res = { NOMANA: [], AMOUNT: [], COSTLY: [], COND: [] };
let cards = L.db().all, seen = new Set(), n = 0; const only = arg('--name'); if (only) cards = cards.filter(c => c.name === only);
for (const c of cards) {
  if (seen.has(c.name)) continue; seen.add(c.name);
  const first = (c.type_line || '').split('//')[0];
  if (/Instant|Sorcery|Planeswalker|Basic Land/.test(first) && !only) continue;
  const text = (c.faces && c.faces.length ? c.faces[0].oracle_text : c.oracle_text || '').split('\n//')[0];          // the front face (a back face's mana is not on the battlefield until it transforms: tests/engine/mana-costs.test.js builds Memory of Toshiro)
  const ls = manaLines(text).filter(l => !/^[^{]*$/.test(l.line) || true); if (!ls.length) continue;
  n++;
  try {
    const { g, put } = bare(c); for (const [f, k] of FOD) for (let i = 0; i < k; i++) put(f); G.createTokens(g, TOKEN, 2, [], null); G.flushLeaves(g, []); G.touch(g);
    const base = G.allUnits(g).length, p = put(c.name); G.flushLeaves(g, []); G.touch(g);
    const now = G.allUnits(g), delta = now.length - base, mine = now.filter(u => u.src === p || (u.src && u.src.pseudo && (u.src.perm === p || u.src.fodderOf === p))).length;
    const an = p.card.a, st = ls.map(l => { const r = (an.coverage || []).find(x => x.text.replace(/^[^—]* — /, '').slice(0, 14).toLowerCase() === l.line.replace(/^[^—{]* — /, '').slice(0, 14).toLowerCase()); return r ? r.status : '?'; });
    if (an.fetch) continue;          // a fetch land (Landscape: {T}: Add {C} and a sacrifice-search) cracks as it enters: the engine never taps it
    const got = Math.max(delta, mine), plain = ls.filter(l => !l.dyn && !l.cond && !l.kinds.length && l.amount > 0);
    const worst = ls.find(l => !l.dyn);
    if (got === 0) {
      const ex = ls.find(l => l.kinds.length), cd = ls.find(l => l.cond);
      if (plain.length) res.NOMANA.push({ card: c.name, line: plain[0].line });
      else if (ex) res.COSTLY.push({ card: c.name, kinds: ex.kinds.join('+'), line: ex.line });
      else if (cd) res.COND.push({ card: c.name, cond: cd.cond, line: cd.line });
      else if (!ls.every(l => l.dyn)) res.NOMANA.push({ card: c.name, line: (worst || ls[0]).line });
    } else if (plain.length && plain.length === ls.length && !ls.some(l => l.dyn) && !an.condMana && !an.signet && !an.druidUntap && !an.nykthos && !an.coffers && !ls.some(l => l.gross !== l.amount)) {          // (a Signet's units are gross of its {1}, Devoted Druid has its untap unit, Nykthos counts devotion: each tested elsewhere)
      const want = Math.max(...plain.map(l => l.amount)); if (got !== want) res.AMOUNT.push({ card: c.name, want, got, line: plain.find(l => l.amount === want).line });
    }
  } catch (e) { res.NOMANA.push({ card: c.name, line: 'threw ' + e.message.slice(0, 80) }); }
}
const out = arg('--json'); if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1));
console.log(n + ' cards with a mana ability read');
for (const k of Object.keys(res)) { console.log('\n== ' + k + ' (' + res[k].length + ')'); for (const r of res[k]) console.log('  ' + r.card + ' | ' + (r.kinds || r.cond || (r.want != null ? 'want ' + r.want + ' got ' + r.got : '')) + ' | ' + r.line); }
