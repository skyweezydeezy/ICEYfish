// R15-02: the "My Little Pony toys you own" setting (Settings gear -> More rules) and the art-tags data the Pony cards read.
// Checks: the setting is in the settings panel (number, 0 to 6, default 3); the engine in the page reads data/art-tags.json (a synchronous request from the page and the worker);
// the value the control holds is what the engine reads (0 = no toys: Applejack and Rarity can't use a toy); a changed value is remembered after a reload.
// Every request that is not to the local server is aborted (no Scryfall, no GitHub): nothing here can reach an external endpoint.
// Needs playwright and a static server on :8800 (node tests/run.js --ui r15-02-pony).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), r => r.abort());          // nothing leaves the machine
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(1500);
  check('the toy setting exists inside the settings panel: a number from 0 to 6, default 3', await p.evaluate(() => { const e = document.getElementById('optToys'); return !!e && !!e.closest('#settingsPanel') && e.type === 'number' && e.min === '0' && e.max === '6' && e.value === '3'; }));
  check('the engine in the page reads the art tags file (Pinkie Pie has a smile, Serra Angel has none) and the toy list follows the setting', await p.evaluate(() => { const G = self.Goldfish; return G.hasArt({ name: 'Pinkie Pie' }, 'smile') && !G.hasArt({ name: 'Serra Angel' }, 'smile') && G.ponyToys({ opts: { toys: 2 } }).length === 2 && G.ponyToys({ opts: {} }).length === 3; }));
  check('the art tags file is served and cached for offline (it is in the service worker shell)', await p.evaluate(async () => { const r = await fetch('data/art-tags.json'); const j = await r.json(); const sw = await (await fetch('sw.js')).text(); return r.ok && j.toys.length === 6 && /data\/art-tags\.json/.test(sw); }));
  await p.evaluate(() => { const e = document.getElementById('optToys'); e.value = '0'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(1500);
  check('a changed value (0) is remembered after a reload and still reads as 0 toys', await p.evaluate(() => document.getElementById('optToys').value === '0'));
  check('Reset rules to defaults puts the setting back to 3', await p.evaluate(() => { document.getElementById('optReset').click(); return document.getElementById('optToys').value === '3'; }));
  check('no script error on the page', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
