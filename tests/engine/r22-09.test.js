// R22-09 probe part 10 (tools only): the "when asked" snap, the turn scene and counter visibility in tools/engine/oracle-probe.js.
// Every check proves a REAL engine event or state change at the snap, and that a line the engine does not do stays unmeasured (no false ok).
// Matrix: n/a (tools only, no card or engine change).
const L = require('../../tools/engine/lib.js'), P = require('../../tools/engine/oracle-probe.js'), V = require('../../tools/engine/card-verdicts.js'), G = P.G;
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && !ok ? '   [' + d + ']' : '')); };
G.setOracleLog(true);
const card = n => L.db().byName.get(n);
const run = (n, noScenes) => { const i = process.argv.indexOf('--no-scenes'); if (noScenes && i < 0) process.argv.push('--no-scenes'); try { return P.probe(card(n)); } finally { if (noScenes && i < 0) process.argv.splice(process.argv.indexOf('--no-scenes'), 1); } };
const line = (r, re) => r.lines.find(l => re.test(l.line));
const t0 = Date.now();

// 1. WAIT trigger at the end step: the turn scene really runs the end step (Georgiou: lose 3 life and draw)
{ const a = run('Georgiou, Terran Emperor', true), b = run('Georgiou, Terran Emperor');
  check('Georgiou end-step line: WAIT without scenes (the first pass never ran a turn)', line(a, /end step/).verdict === 'WAIT', line(a, /end step/).verdict);
  check('Georgiou end-step line: EXECUTED(scene turn) with scenes', line(b, /end step/).verdict === 'EXECUTED(scene)' && line(b, /end step/).scene === 'turn', JSON.stringify(line(b, /end step/)));
  const o = P.sceneRun(card('Georgiou, Terran Emperor'), 'turn'); const life = o.ev.filter(e => e.type === 'oracle' && e.applied && /end step/.test(e.line));
  check('...and the event is the engine\'s own: 3 life lost, a card drawn', life.length === 1 && /3 life/.test(life[0].result), life[0] && life[0].result); }

// 2. a mode trigger at upkeep: the chosen mode runs, the others stay WAIT (no false ok)
{ const r = run('Kobayashi Maru Scenario'), o = P.sceneRun(card('Kobayashi Maru Scenario'), 'turn');
  const chose = o.ev.filter(e => e.type === 'oracle' && e.applied).map(e => (/chose ([A-Za-z ]+?) \(/.exec(e.result) || [])[1]).filter(Boolean)[0];
  check('Kobayashi Maru: the upkeep trigger line ran', line(r, /^At the beginning of your upkeep/).verdict === 'EXECUTED(scene)');
  check('...the mode the engine says it chose (' + chose + ') is EXECUTED(scene)', !!chose && r.lines.filter(l => /^•/.test(l.line)).some(l => l.line.startsWith('• ' + chose) && l.verdict === 'EXECUTED(scene)'));
  check('...exactly one mode is credited, "Abandon Ship — You lose the game" stays WAIT', r.lines.filter(l => /^•/.test(l.line) && l.verdict === 'EXECUTED(scene)').length === 1 && line(r, /Abandon Ship/).verdict === 'WAIT'); }

// 3. a line the engine does not do stays unmeasured: Lwaxana's "may choose not to untap" asks nothing at the untap step
{ const r = run('Lwaxana Troi, Charming Guest'); check('Lwaxana: the untap-choice line stays WAIT (the engine has no untap choice)', line(r, /choose not to untap/).verdict === 'WAIT', line(r, /choose not to untap/).verdict); }

// 4. when asked: target at cast (Cancel window), target on a trigger (no Cancel window)
{ const a = run('Test of Courage'), b = run('Dawnbringer Cleric'), c = run('Baral\'s Expertise');
  check('Test of Courage: the target is asked inside the cast window (cast=true)', a.askTiming === 'target-at-cast' && a.asks.some(x => x.kind === 'target' && x.cast), a.askTiming + ' ' + JSON.stringify(a.asks));
  check('Baral\'s Expertise: the target is asked inside the cast window', c.askTiming === 'target-at-cast', c.askTiming);
  check('Dawnbringer Cleric: the ETB target is asked on the trigger, outside the cast window', b.askTiming === 'target-on-trigger' && b.asks.some(x => x.kind === 'target' && !x.cast), b.askTiming + ' ' + JSON.stringify(b.asks));
  const o = P.sceneRun(card('Test of Courage'), 'asked'); const q = o.asks.find(x => x.kind === 'target');
  check('...the state is captured AT the question (a snap object with the zone counts), not only after the cast', q && typeof q.at.hand === 'number' && typeof q.at.ctrSig === 'string');
  check('...the recording hook is removed again (g.ask is null after the scene)', o.g.ask === null); }

// 5. counters: a signature sees a counter that MOVES (the sum is unchanged), a sum cannot
{ const deck = G.buildDeck(P.base.cards.slice(0, 40).concat(P.fillCards()), P.base.tokens), { g, b } = P.setup(deck, 3);
  const ang = deck.unique.find(x => x.name === 'Serra Angel'), bears = G.enterWithTriggers(g, { iid: g.nextIid++, card: ang }, {}, []);
  const a2 = G.enterWithTriggers(g, { iid: g.nextIid++, card: ang }, {}, []); bears.counters = 2; a2.counters = 0;
  const s0 = P.snap(g, b); bears.counters = 1; a2.counters = 1; const s1 = P.snap(g, b);
  check('a counter moved from one creature to another: the sum is unchanged (the old snap saw nothing)', s0.ctr === s1.ctr, s0.ctr + '/' + s1.ctr);
  check('...the signature changes (the new snap sees it)', s0.ctrSig !== s1.ctrSig);
  g.experience = 2; check('a player counter (experience) changes plrCtr', P.snap(g, b).plrCtr !== s1.plrCtr); }

// 6. counter lines on the counters scene: credited by a real change, never by a guess
{ const d = run('Deepglow Skate'), e = run('Aether Snap'), f = run('Strength Bobblehead');
  check('Deepglow Skate (double each kind of counter): NOOP -> EXECUTED(scene counters)', line(d, /double the number of each kind/).verdict === 'EXECUTED(scene)' && line(d, /double the number/).scene === 'counters', JSON.stringify(line(d, /double the number/)));
  check('Strength Bobblehead (put X counters): credited on the counters scene', line(f, /Put X \+1\/\+1 counters/).verdict === 'EXECUTED(scene)', line(f, /Put X/).verdict);
  check('Aether Snap (remove all counters) stays SILENT: the engine removes nothing, so no false ok', line(e, /Remove all counters/).verdict === 'SILENT', line(e, /Remove all counters/).verdict); }

// 7. deterministic, and the Teach verdict path still reads the same verdicts
{ const a = JSON.stringify(P.classify(run('Kobayashi Maru Scenario'))), b = JSON.stringify(P.classify(run('Kobayashi Maru Scenario')));
  check('the same card twice gives the same rows (deterministic)', a === b);
  const res = V.verdictsFor(['Georgiou, Terran Emperor', 'Aether Snap']), md = V.toMarkdown(res);
  const g = res.cards.find(c => c.name === 'Georgiou, Terran Emperor'), s = res.cards.find(c => c.name === 'Aether Snap');
  check('card-verdicts: Georgiou has no unmeasured end-step line any more (status ok), Aether Snap is a gap', g.status === 'ok' && s.status === 'gap', g.status + '/' + s.status);
  check('...the Markdown comment still starts with the workflow marker', md.startsWith('<!-- iceyfish-teach-probe -->')); }
const secs = (Date.now() - t0) / 1000; check('under the 30 s budget (' + secs.toFixed(1) + ' s)', secs < 30);
console.log(`\nr22-09: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
