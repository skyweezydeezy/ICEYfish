// T-151: the steps of a key interaction on the table (card-effects.js explainCues): the doubler glows, the loyalty badge ticks 6 → 12 and 12 → 3, proliferate
// ticks poison 9 → 10 and the loser's plate is marked. Needs playwright and a static server on :8800 (no internet). EXPLAIN_SHOTS=dir writes screenshots.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const shots = process.env.EXPLAIN_SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
const phone = (w, h) => ({ ...devices['iPhone 13'], viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2 });
const pw = { iid: 5, card: { name: "Vraska, Betrayal's Sting" } }, ds = { iid: 6, card: { name: 'Doubling Season' } }, atx = { iid: 7, card: { name: "Atraxa, Praetors' Voice" } };
// the engine's own events for the owner's scenario (tests/engine/explain-interactions.test.js)
const EVENTS = () => [
  { type: 'explain', phase: 'pwEnter', perm: pw, source: pw, printed: 6, from: 6, to: 12, by: ['Doubling Season'], byIids: [6], text: "Vraska, Betrayal's Sting enters with 6 loyalty, doubled to 12 by Doubling Season" },
  { type: 'explain', phase: 'pwCost', perm: pw, source: pw, from: 12, to: 3, by: [], byIids: [], text: "Vraska, Betrayal's Sting −9: loyalty 12 → 3" },
  { type: 'explain', phase: 'prolif', source: atx, byIids: [], items: [{ kind: 'poison', who: 'Second Draw', pid: 1, from: 9, to: 10 }, { kind: 'loyalty', perm: pw, from: 3, to: 4 }], text: "Atraxa, Praetors' Voice proliferates at the beginning of your end step: Second Draw poison 9 → 10; Vraska loyalty 3 → 4" },
  { type: 'explain', phase: 'poison', grouped: true, victimPid: 1, from: 9, to: 10, text: 'x' },
  { type: 'explain', phase: 'poisonLoss', victimPid: 1, text: 'Second Draw loses: 10 poison counters (the last from Atraxa\'s proliferate)' },
];
const SIZES = [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone portrait', phone(390, 844)], ['phone landscape', phone(844, 390)]];
const SET = () => { const d = document.createElement('div'); d.id = 'tab-xtest'; d.style.cssText = 'position:fixed;left:0;top:60px;width:100%;z-index:300;background:#123;padding:8px;display:flex;gap:10px;flex-wrap:wrap';
  d.innerHTML = '<div class="vs-plate" data-pid="1" style="padding:6px;border:1px solid #888"><b>Second Draw</b> <span class="vs-ps">☠ 9/10</span></div>' + [[5, 'Vraska', '<span class="pt loyalty">◆ 3</span>'], [6, 'Doubling Season', ''], [7, 'Atraxa', '']].map(([i, n, x]) => `<div class="mtg" data-iid="${i}" style="width:90px;height:120px;border:1px solid #aaa;position:relative">${n}${x}</div>`).join(''); document.body.appendChild(d); };
(async () => {
  const b = await chromium.launch();
  for (const [name, dev] of SIZES) {
    const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false, music: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_focus', 'on'); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(500);
    await p.evaluate(SET);
    await p.evaluate(ev => { window.__seen = { loy: [], poi: [], src: false, lose: false, tick: false }; const t = setInterval(() => { const l = document.querySelector('#tab-xtest [data-iid="5"] .loyalty'), q = document.querySelector('#tab-xtest .vs-ps'); if (l && (!window.__seen.loy.length || window.__seen.loy[window.__seen.loy.length - 1] !== l.textContent)) window.__seen.loy.push(l.textContent); if (q && (!window.__seen.poi.length || window.__seen.poi[window.__seen.poi.length - 1] !== q.textContent)) window.__seen.poi.push(q.textContent); if (document.querySelector('#tab-xtest [data-iid="6"].fx-src')) window.__seen.src = true; if (document.querySelector('#tab-xtest .fx-tick')) window.__seen.tick = true; if (document.querySelector('#tab-xtest .vs-plate.fx-lose')) window.__seen.lose = true; }, 30); window.__seenT = t; __isfFx.events(ev, { mode: 'xtest', short: true }); }, EVENTS());
    await p.waitForTimeout(1200); if (shots) await p.screenshot({ path: path.join(shots, 'cue-' + name.replace(/ /g, '-') + '.png') });
    await p.waitForTimeout(7000);
    const s = await p.evaluate(() => { clearInterval(window.__seenT); return window.__seen; });
    check(`${name}: the loyalty badge ticks up from the printed 6 to 12, one step at a time`, ['◆ 6', '◆ 7', '◆ 8', '◆ 9', '◆ 10', '◆ 11', '◆ 12'].every(v => s.loy.includes(v)), s.loy.join(' '));
    check(`${name}: then the -9 ticks down 12 → 3 and proliferate ticks it 3 → 4`, s.loy.lastIndexOf('◆ 9') > s.loy.indexOf('◆ 12') && s.loy.lastIndexOf('◆ 3') > s.loy.indexOf('◆ 12') && s.loy.lastIndexOf('◆ 4') > s.loy.lastIndexOf('◆ 3'), s.loy.join(' '));
    check(`${name}: poison ticks 9 → 10`, s.poi.includes('☠ 9/10') && s.poi.includes('☠ 10/10'), s.poi.join(' '));
    check(`${name}: the doubler glows, the badge flashes, the loser's plate is marked`, s.src && s.tick && s.lose, JSON.stringify([s.src, s.tick, s.lose]));
    const rec = await p.evaluate(() => __isfFx.ticked.map(t => t.kind + ':' + t.from + '>' + t.to).join(','));
    check(`${name}: the cues are recorded in order`, /^loyalty:6>12,loyalty:12>3,poison:9>10,loyalty:3>4,loss:/.test(rec), rec);
    check(`${name}: nothing is left glowing afterwards`, !(await p.$('#tab-xtest .fx-src, #tab-xtest .fx-tick, #tab-xtest .fx-lose')));
    await p.evaluate(ev => { __isfFx.ticked.length = 0; __isfFx.events(ev, { mode: 'xtest', skip: true }); }, EVENTS()); await p.waitForTimeout(400);
    check(`${name}: skipped at full speed (fast-forward)`, (await p.evaluate(() => __isfFx.ticked.length)) === 0);
    check(`${name}: no page errors`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  const rctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await rctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
  const rp = await rctx.newPage(); await rp.goto('http://127.0.0.1:8800/'); await rp.waitForTimeout(500); await rp.evaluate(SET);
  await rp.evaluate(ev => __isfFx.events(ev, { mode: 'xtest' }), EVENTS()); await rp.waitForTimeout(600);
  check('reduced motion: no cue is played', (await rp.evaluate(() => __isfFx.ticked.length)) === 0);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
