// Review of PR 304 (Versus tab): switching 2 / 4 players must update Nearby discovery (remote.js syncNearby) for a user who accepted the "Play a friend" list,
// even with no remote game: 4 → 2 starts looking for friends, 2 → 4 stops announcing. Observed through remote.js state (M.seq counts looks, M.visible = announced).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const wait = p => p.waitForFunction(() => document.body.dataset.restored === '1', null, { timeout: 60000 });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_remote_ack', '6'); });
  await ctx.routeWebSocket(/broker\.(hivemq|emqx)\./, ws => ws.close({ code: 1011 }));          // the meeting point is down: only the decision to look or to stop is observed
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await wait(p);
  await p.waitForFunction(() => window.__isfRemote, null, { timeout: 60000 });
  await p.evaluate(() => { const R = window.__isfRemote; R.ice = []; R.address = '203.0.113.7'; });
  await p.evaluate(() => window.__isfShowTab('pod')); await p.waitForTimeout(800);          // the 4-player view (as a restored one starts), reached with no click on a [data-tab] button
  const st = () => p.evaluate(() => ({ view: document.body.dataset.view, seq: window.__isfRemote.M.seq, vis: !!window.__isfRemote.M.visible, ack: localStorage.getItem('isf_remote_ack') }));
  const s0 = await st();
  check('starts in the restored 4-player view with the list accepted and nothing announced', s0.view === 'pod' && s0.ack === '6' && !s0.vis, JSON.stringify(s0));
  await p.evaluate(() => window.__isfRemote.M.failedAt = 0);
  await p.click('#tab-pod .vs-mode[data-mode=duel]'); await p.waitForTimeout(1500);
  const s1 = await st();
  check('4 → 2 players: Nearby discovery starts (a look was made)', s1.view === 'duel' && s1.seq > s0.seq, JSON.stringify(s1));
  await p.waitForFunction(() => window.__isfRemote.M.visible, null, { timeout: 8000 }).catch(() => {});
  check('...and this device is announced on the Wi-Fi list', (await st()).vis, JSON.stringify(await st()));
  await p.click('#tab-duel .vs-mode[data-mode=pod]'); await p.waitForTimeout(1000);
  const s2 = await st();
  check('2 → 4 players: the device stops announcing itself (friend controls are hidden)', s2.view === 'pod' && !s2.vis, JSON.stringify(s2));
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
