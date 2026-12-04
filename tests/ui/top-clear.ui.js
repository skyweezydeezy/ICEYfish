// The top of the screen is crisp: one flat, opaque top bar, no fade, blur or glow (the user, 2026-12-04: "the top few lines of the app are hazy").
// Needs playwright and a static server on :8800. No network.
const { chromium, devices } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  for (const [label, opt] of [['desktop', { viewport: { width: 1400, height: 900 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), r => r.abort());
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8800/');
    await p.waitForSelector('.topbar');
    const r = await p.evaluate(() => {
      const t = document.querySelector('.topbar'), cs = getComputedStyle(t), bad = [];
      const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/), a = m ? (m[1].split(',')[3] === undefined ? 1 : +m[1].split(',')[3]) : 0;
      for (const el of [t, ...t.querySelectorAll('*')]) {
        const s = getComputedStyle(el);
        if (s.filter !== 'none' && /drop-shadow|blur/.test(s.filter)) bad.push(el.className + ' filter ' + s.filter);
        if (s.backdropFilter && s.backdropFilter !== 'none') bad.push(el.className + ' backdrop ' + s.backdropFilter);
        if (s.textShadow !== 'none' && /\d+px\)?$|\s(1[0-9]|[89])px/.test(s.textShadow)) bad.push(el.className + ' text-shadow ' + s.textShadow);
      }
      return { img: cs.backgroundImage, alpha: a, shadow: cs.boxShadow, bad };
    });
    check(`${label}: top bar is one flat colour (no gradient)`, r.img === 'none', r.img);
    check(`${label}: top bar is opaque`, r.alpha === 1, r.alpha);
    check(`${label}: no shadow under the top bar`, r.shadow === 'none', r.shadow);
    check(`${label}: no glow, blur or soft text shadow in the top bar`, r.bad.length === 0, r.bad.join('; '));
    const sb = await p.evaluate(() => (document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]') || {}).content);
    check(`${label}: the home-screen app's status bar is solid (not see-through, so iPadOS adds no blur at the top)`, sb === 'black', sb);
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
