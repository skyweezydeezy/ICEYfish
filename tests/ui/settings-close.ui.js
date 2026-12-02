// Settings sheet on a phone (owner bug, iPhone installed app: "no close, done or save button on the settings screen"): the header with Close must sit below the
// status bar, never be covered, and tapping it must close the sheet. The installed app draws under the status bar (viewport-fit=cover), so the test serves styles.css
// with the safe-area insets filled in (top 59px, bottom 34px) and lays a fake status bar over the top 59px, as iOS does.
const { chromium, devices } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14 Pro'], serviceWorkers: 'block' });
  await ctx.route('**/styles.css*', async r => {
    const res = await r.fetch(); let t = await res.text();
    t = t.replace(/env\(safe-area-inset-top(, ?0px)?\)/g, '59px').replace(/env\(safe-area-inset-bottom(, ?0px)?\)/g, '34px');
    r.fulfill({ response: res, body: t });
  });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;right:0;height:59px;z-index:2147483647;background:#000'; document.body.appendChild(d); });
  const probe = () => p.evaluate(() => {
    const e = document.getElementById('spClose'), b = e.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const inside = b.top >= 59 && b.bottom <= vh && b.left >= 0 && b.right <= vw && b.width > 0;
    const t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return { inside, top: Math.round(b.top), hit: !!t && e.contains(t) };
  });
  const run = async (label, prep) => {
    await p.evaluate(() => window.__isfSettings.close());
    if (prep) await prep();
    await p.tap('#settingsGear', { force: true }).catch(() => p.evaluate(() => window.__isfSettings.open()));
    if (!await p.evaluate(() => document.getElementById('settingsPanel').classList.contains('show'))) await p.evaluate(() => window.__isfSettings.open());
    await p.waitForTimeout(250);
    const r = await probe();
    check(label + ': Close is inside the screen, below the status bar', r.inside, 'top ' + r.top);
    check(label + ': nothing covers Close', r.hit);
    await p.tap('#spClose', { timeout: 3000 }).catch(() => {});
    check(label + ': tapping Close closes the sheet', await p.evaluate(() => !document.getElementById('settingsPanel').classList.contains('show')));
  };
  await run('phone, top of sheet');
  // scrolled: scroll the sheet after it opens
  await p.evaluate(() => { window.__isfSettings.open(); document.querySelectorAll('#settingsPanel details').forEach(d => d.open = true); document.getElementById('settingsPanel').scrollTop = 400; });
  await p.waitForTimeout(250);
  let r = await probe();
  check('scrolled 400px: Close stays pinned and visible', r.inside && r.hit, JSON.stringify(r));
  await p.tap('#spClose', { timeout: 3000 }).catch(() => {});
  await run('game focus (top bar hidden)', () => p.evaluate(() => document.body.classList.add('tfocus')));
  await p.evaluate(() => document.body.classList.remove('tfocus'));
  // Escape and the dimmed backdrop still close it
  await p.evaluate(() => window.__isfSettings.open()); await p.keyboard.press('Escape');
  check('Escape closes the sheet', await p.evaluate(() => !document.getElementById('settingsPanel').classList.contains('show')));
  check('no page errors', errs.length === 0, errs[0]);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
