// The ten full-screen card effects (card-effects.js, UI-animation task): each plays on the Practice table, Duel and Pod, draws only
// non-blocking, aria-hidden pieces, cleans up after itself, and under reduced motion just fades. Needs playwright and a static server on :8800.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const NAMES = ['Sol Ring', 'Rhystic Study', 'Mana Drain', 'Swords to Plowshares', 'Demonic Tutor', 'Smothering Tithe', 'Counterspell', 'Brainstorm', 'Toxic Deluge', 'Wheel of Fortune'];
const cast = name => [{ type: 'cast', inst: { card: { name } } }];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('isf_sound', JSON.stringify({ bg: false, music: false })));
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(500);
  check('the ten effects are registered', NAMES.every(n => ['Lightning Bolt', 'Cyclonic Rift'].concat(NAMES).includes(n)) && await p.evaluate(n => n.every(x => __isfFx.cards().includes(x)), NAMES));

  for (const where of [['Practice table', 'table', undefined], ['Duel', 'duel', 'duel'], ['Pod', 'pod', 'pod']]) {
    await p.evaluate(t => window.__isfShowTab(t), where[1]); await p.waitForTimeout(600);
    for (const n of NAMES) {
      await p.evaluate(([c, m]) => __isfFx.events(c, m ? { mode: m } : {}), [cast(n), where[2]]);
      await p.waitForTimeout(450);
      const st = await p.evaluate(() => { const s = document.querySelector('.fx-stage'); if (!s) return null; const r = s.getBoundingClientRect(); return { kids: s.children.length, pe: getComputedStyle(s).pointerEvents, aria: s.getAttribute('aria-hidden'), w: r.width, h: r.height, kidsPe: [...s.children].every(k => getComputedStyle(k).pointerEvents === 'none'), anims: s.getAnimations({ subtree: true }).length }; });
      check(`${n} plays on the ${where[0]}`, !!st && st.kids >= 2 && st.anims >= 3 && st.w > 100 && st.h > 100, JSON.stringify(st));
      check(`${n} never blocks a tap (${where[0]})`, !!st && st.pe === 'none' && st.kidsPe && st.aria === 'true');
      await p.waitForTimeout(3300);
      check(`${n} cleans up its DOM (${where[0]})`, !(await p.$('.fx-stage')));
    }
  }
  await p.evaluate(() => __isfFx.events([{ type: 'cast', inst: { card: { name: 'Sol Ring' } } }], { mode: 'duel', skip: true }));
  await p.waitForTimeout(150);
  check('nothing plays while a game is run straight to the end (skip)', !(await p.$('.fx-stage')));
  await p.waitForTimeout(600);
  await p.evaluate(() => __isfFx.events([{ type: 'cast', inst: { card: { name: 'Sol Ring' } } }], { short: true }));
  await p.waitForTimeout(1300);
  check('ctx.short halves it', !(await p.$('.fx-stage')));

  // phone portrait: pieces stay inside the stage and the stage inside the window
  await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(400);
  await p.click('[data-tab=table]'); await p.waitForTimeout(500);
  let okAll = true;
  for (const n of NAMES) {
    await p.evaluate(c => __isfFx.events(c), cast(n)); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const s = document.querySelector('.fx-stage'); if (!s) return null; const b = s.getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1; });
    if (!r) { okAll = false; console.log('  portrait problem: ' + n); }
    await p.waitForTimeout(3300);
  }
  check('all ten fit a phone in portrait', okAll);

  // reduced motion: the finished picture only fades, nothing moves
  const q = await ctx.newPage(); await q.emulateMedia({ reducedMotion: 'reduce' });
  await q.goto('http://127.0.0.1:8800/'); await q.waitForTimeout(400);
  let calm = true;
  for (const n of NAMES) {
    await q.evaluate(c => __isfFx.events(c), cast(n)); await q.waitForTimeout(120);
    const r = await q.evaluate(() => { const s = document.querySelector('.fx-stage'); return s && { n: s.getAnimations({ subtree: true }).length }; });
    if (!r || r.n !== 1) { calm = false; console.log('  reduced-motion problem: ' + n + ' ' + JSON.stringify(r)); }
    await q.waitForTimeout(900);
    if (await q.$('.fx-stage')) { calm = false; console.log('  not removed: ' + n); }
  }
  check('with reduced motion each is one gentle fade, no movement, no flash', calm);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
