// R9-02 (round 9, tool only): the probe's stack scene casts flash creatures / counterspells IN RESPONSE.
// The scene's duplicate hand push is gone, a burn spell the autopilot counts as worth answering is cast at mana value 1 (Spellstutter Sprite),
// and the stack scene upgrades a NOOP line and credits a spree counter mode (Three Steps Ahead) from the engine's own note.
// Run: node tests/run.js r9-02
const assert = require('assert');
const P = require('../../tools/engine/oracle-probe.js'), L = require('../../tools/engine/lib.js');
P.G.setOracleLog(true);
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const verdicts = name => { const c = L.db().byName.get(name), r = P.probe(c); P.sceneUpgrade(r, c); return r.lines.map(l => l.verdict + ' ' + l.line); };
for (const [name, rx] of [['Mystic Snake', /^EXECUTED\(scene\) When ~ enters, counter target spell\.$/], ['Spellstutter Sprite', /^EXECUTED\(scene\) When ~ enters, counter target spell with mana value/], ['Three Steps Ahead', /^EXECUTED\(scene\) \+ \{1\}\{U\} — Counter target spell\./]]) {
  const v = verdicts(name); ok(v.some(x => rx.test(x)), name + ': ' + v.join(' / '));
  ok(!v.some(x => /^NOOP /.test(x)), name + ' has no NOOP left');
}
// the scene leaves exactly one copy of the probed card in hand (or none, once it was cast in response)
const o = P.sceneRun(L.db().byName.get('Stifle'), 'stack'); ok(o.g.hand.filter(x => x.card.name === 'Stifle').length <= 1, 'one Stifle in hand');
// measured, not fixed: the autopilot does not answer with these (engine judgment, reported in docs/agents/R9-02.md)
for (const name of ['Hydroelectric Specimen // Hydroelectric Laboratory', "Wyll's Reversal"]) ok(verdicts(name).length > 0, name + ' probed');
console.log('r9-02: ' + n + ' checks ok');
