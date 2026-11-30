#!/usr/bin/env node
// CT46: audit the double-faced / transforming class for 'ok' lines whose behaviour is absent (the Duskwatch Recruiter pattern: a conditional "transform" trigger read ok with the condition dropped).
// Reads every card of the set database (both faces) and checks each line that is 'ok' or 'neutral' by its BUILT effect, not by its label:
//   cond-dropped : a line "..., if <condition>, transform ..." (or "if <cond>, transform") whose trigger/ability carries no condition (cond / gate / only) and so transforms every time;
//   daynight     : a daybound / nightbound line: the engine has no day/night state at all, so every such line is untaught whatever its label says;
//   no-transform : a line that says "transform" / "returned transformed" with a trigger, ability or spell effect that has no 'transform' effect;
//   werewolf-cond: the two werewolf conditions ("if no spells were cast last turn", "if a player cast two or more spells last turn") must be a castLast condition (the shared machinery of CT46).
// Prints the cards per class with their lines (the Teach queue). --json out.json writes every hit; --all also lists lines that ARE built (for the count).
//   node tools/engine/werewolf-audit.js          node tools/engine/werewolf-audit.js --json /tmp/ww.json          SIM=path another engine
const fs = require('fs'), L = require('./lib.js'), G = L.engine();
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const hits = [], built = [], seen = new Set();
const TRANSFORM = /\btransform|transformed\b/i, DAYNIGHT = /\b(daybound|nightbound|it becomes (day|night)|it becomes night|becomes day)\b/i;
const WOLF = /if no spells were cast last turn|cast two or more spells last turn/i;
const effectsOf = a => [].concat(a.triggers || [], a.activated || [], (a.pwAbilities || []), [{ fx: a.spellFx || [] }], (a.etb || []).map(f => ({ fx: [f] })), a.statics && a.statics.upkeepFx ? [{ fx: a.statics.upkeepFx }] : []);
const deep = (o, f) => { const s = JSON.stringify(o === undefined ? null : o, (k, v) => typeof v === 'function' ? 'fn' : v) || ''; return s.includes(f); };
for (const card of L.db().all) {
  if (!card.faces && !TRANSFORM.test(card.oracle_text || '') && !DAYNIGHT.test(card.oracle_text || '')) continue;
  if (seen.has(card.name)) continue; seen.add(card.name);
  let an; try { an = G.analyze(Object.assign({ qty: 1 }, card), ['W', 'U', 'B', 'R', 'G']); } catch (e) { continue; }
  const a = an.a || an, back = a.backCard;
  for (const [face, aa] of [['front', a], ['back', back && back.a]]) {
    if (!aa) continue;
    for (const r of (a.coverage || []).filter(r => !!r.back === (face === 'back'))) {
      if (r.status !== 'ok' && r.status !== 'neutral') continue;
      const t = r.text || '';
      const rec = k => hits.push({ kind: k, card: card.name, face, set: card.set, status: r.status, line: t.slice(0, 150) });
      if (DAYNIGHT.test(t)) { rec('daynight'); continue; }
      if (!TRANSFORM.test(t)) continue;
      const mine = effectsOf(aa).filter(e => e.text === r.text || (e.text && r.text && e.text.replace(/\s+/g, ' ').slice(0, 60) === r.text.replace(/\s+/g, ' ').slice(0, 60)));
      const hasT = mine.some(e => deep(e.fx, '"type":"transform"') || deep(e.fx, '"type":"tcBendAll"') || deep(e.fx, '"type":"transformNext"')) || deep(aa.spellFx, '"type":"transform"') || deep(aa.etb, '"type":"transform"');
      const iff = /,\s*if\b|\bif [^,]+, transform|^if /i.test(t.replace(/^at the beginning of [^,]+, /i, '')) && /\btransform/i.test(t) && !/you may (?:pay|tap|remove|sacrifice|discard)|if you do/i.test(t);
      if (WOLF.test(t)) { (mine.some(e => e.cond && e.cond.kind === 'castLast') ? built : hits).push(mine.some(e => e.cond && e.cond.kind === 'castLast') ? { card: card.name, face, line: t.slice(0, 100) } : { kind: 'werewolf-cond', card: card.name, face, set: card.set, status: r.status, line: t.slice(0, 150) }); continue; }
      if (!hasT && mine.length === 0 && !/exile .*return .* transformed|enters transformed|transformed under/i.test(t)) { rec('no-transform'); continue; }
      if (iff && mine.length && mine.every(e => !e.cond && !e.gate && !e.only && !e.needs)) { rec('cond-dropped'); continue; }
      built.push({ card: card.name, face, line: t.slice(0, 100) });
    }
  }
}
const out = arg('--json'); if (out) fs.writeFileSync(out, JSON.stringify(hits, null, 1));
console.log(`${seen.size} transforming / day-night cards read; ${built.length} transform lines built, ${hits.length} lines read ok/neutral without their behaviour`);
for (const kind of ['werewolf-cond', 'cond-dropped', 'daynight', 'no-transform']) {
  const hs = hits.filter(h => h.kind === kind), cs = new Set(hs.map(h => h.card));
  console.log(`\n== ${kind}: ${hs.length} lines on ${cs.size} cards`);
  for (const h of hs.slice(0, process.argv.includes('--all') ? 1e9 : 60)) console.log(`  ${h.card} (${h.face}, ${h.set}) [${h.status}]  ${h.line}`);
  if (hs.length > 60 && !process.argv.includes('--all')) console.log(`  ... ${hs.length - 60} more (--all)`);
}
