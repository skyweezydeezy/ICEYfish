// Manage decks window must not starve the music on phones (owner report, iPhone): rows are built in chunks, no backdrop blur on touch screens,
// and the music scheduler plans further ahead on touch. Headless Chromium stands in for iPhone Safari (not available here).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (touch) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      const decks = {}; for (let i = 0; i < 60; i++) decks['Deck ' + String(i).padStart(2, '0')] = 'Commander\n1 Atraxa, Praetors\' Voice\n\nDeck\n' + '1 Forest\n'.repeat(5);
      try { localStorage.setItem('gf_decks', JSON.stringify(decks)); localStorage.setItem('isf_sound', JSON.stringify({ bg: false, music: true })); } catch (e) {}
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(1500);
    await p.mouse.click(200, 400); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('#manageDecks').click());
    const first = await p.$$eval('#dmList .dm-row', r => r.length);
    await p.waitForFunction(() => document.querySelectorAll('#dmList .dm-row').length === 60, null, { timeout: 15000 }).catch(() => {});
    const all = await p.$$eval('#dmList .dm-row', r => r.length);
    const blur = await p.$eval('#deckManager', el => getComputedStyle(el).backdropFilter);
    const ahead = await p.evaluate(async () => { let m = 99; for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 100)); m = Math.min(m, window.__isfAudio.state().ahead); } return m; });
    const label = touch ? 'touch' : 'desktop';
    check(label + ': the first screenful of rows is built at once, not all 60', first > 0 && first <= 12, first);
    check(label + ': every saved deck ends up listed', all === 60, all);
    check(label + ': ' + (touch ? 'no backdrop blur on the window' : 'the blur is kept'), touch ? (blur === 'none') : /blur/.test(blur), blur);
    check(label + ': music plans ' + (touch ? 'further ahead (never under 3s)' : 'its usual 1.5s (never under 1.4s)'), touch ? ahead > 3 : (ahead > 1.4 && ahead < 3), ahead.toFixed(2));
    check(label + ': no page errors', !errs.length, errs[0]);
    await ctx.close();
  };
  await run(true); await run(false);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
