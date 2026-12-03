// ICONS-FA: the UI's symbols and emoji are Font Awesome Free SVGs from icons.js (one small file, no CDN, works offline).
// Every swapped place shows an svg.fa (and no longer the old symbol), no icon name is unknown, no page error, and the app loads offline from the service worker's cache.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const OLD = 'ⓘ▶⏸⏭⏮⏩✓✕✗★⚡🔍🔎☠🎨↻⟳↺⟲↶🔁🔄💍☰⚙🎲⚔⚠∞🔊🔇📜📲🧠🐟💡⏱⛶🏁🎞⋮↗';
const URL = 'http://127.0.0.1:8800/';
const FILE = 'black-mage-blackout.txt';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (viewport, sw) => {
    const ctx = await b.newContext({ viewport, serviceWorkers: sw || 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /icon/i.test(m.text())) errs.push(m.text()); });
    await p.addInitScript(() => { try { localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_spotlight', '0'); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    return { ctx, p };
  };
  // each [selector, what]: the element holds an svg.fa and none of the old symbols
  const iconIn = async (p, label, list) => {
    for (const [sel, what] of list) {
      const r = await p.evaluate(([s, old]) => { const els = [...document.querySelectorAll(s)]; return { n: els.length, svg: els.length && els.every(e => e.querySelector('svg.fa use')), old: els.some(e => [...e.textContent].some(c => old.includes(c))) }; }, [sel, OLD]);
      check(`${label}: ${what} shows an icon`, r.n > 0 && r.svg && !r.old, JSON.stringify(r));
    }
  };

  // ---- desktop: the static page (index.html), then Practice, Sound, Playmat, Duel, Puzzle
  let { ctx, p } = await open({ width: 1360, height: 1000 });
  await p.goto(URL);
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  check('icons.js is loaded: icon() and the 38+ names', await p.evaluate(() => typeof icon === 'function' && ICON_NAMES.length >= 37 && /<svg class="fa"/.test(icon('play'))));
  check('an unknown icon name is reported, not drawn', await p.evaluate(() => { const n = ICON_UNKNOWN.length, e = console.error; console.error = () => {}; const r = icon('no-such-icon'); console.error = e; const ok = r === '' && ICON_UNKNOWN.length === n + 1; ICON_UNKNOWN.pop(); return ok; }));
  await iconIn(p, 'top bar', [['.top-sound', 'Sound'], ['#settingsGear', 'Settings gear'], ['.fs-btn', 'Full screen'], ['.focus-leave', 'Leave the table'], ['.focus-menu', 'Menu'], ['#deckWatch .dw-go', 'Watch'],
    ['.hands-looks', 'Playmat (Mulligan)'], ['#tNew', 'New game'], ['#tAuto', 'Autopilot'], ['#tAutoTo', 'Autopilot to turn'], ['#tLoop', 'Loop'], ['#tNext', 'Next turn'], ['#tUndo', 'Undo'], ['#tLog', 'Log'], ['label[title="Fast animations"]', 'Fast'], ['#spClose', 'Close settings'], ['.foot-line a[href="#install"]', 'Install']]);
  check('the turtle and the rabbit stay', await p.$eval('.speed', e => e.textContent.includes('🐢') && e.textContent.includes('🐇') && !e.querySelector('svg')));
  check('a button that was only a symbol still has a name (aria-label or title)', await p.evaluate(() => ['.focus-menu', '#spClose', '#settingsGear', '.fs-btn'].every(s => { const e = document.querySelector(s); return e && (e.getAttribute('aria-label') || e.title); })));
  check('the About box credits Font Awesome Free (CC BY 4.0)', await p.$eval('#aboutBox', e => /Font Awesome Free/.test(e.textContent) && /CC BY 4\.0/.test(e.textContent)));
  // the tidy() toggle (the i beside a header) still opens and closes its explanation
  const tog = await p.$('#tab-deck .info-tog, .info-tog');
  if (tog) { const hint = await tog.evaluateHandle(t => t.closest('.box-head, div, section') && (t.closest('.box-head') || t.parentElement).querySelector('.hint')); const was = await tog.getAttribute('aria-expanded'); await tog.evaluate(t => t.click()); check('the ⓘ toggle (tidy) still toggles', (await tog.getAttribute('aria-expanded')) !== was); }
  // load a deck, then Practice
  await p.selectOption('#savedDecks', 'builtin:' + FILE);
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
  await p.waitForTimeout(1500);
  await p.click('[data-tab=table]'); await p.waitForTimeout(800);
  await p.click('#tNew'); await p.waitForTimeout(800);
  await p.click('#tAuto', { position: { x: 12, y: 12 } }); await p.waitForTimeout(1500);
  check('the icon follows the text colour', await p.$eval('#tNew svg.fa', e => { const c = getComputedStyle(e); return c.fill === getComputedStyle(e.parentElement).color && e.getBoundingClientRect().height > 8; }));
  const card = await p.locator('#tab-table .mtg:visible').first().elementHandle({ timeout: 3000 }).catch(() => null);
  if (card) { await card.scrollIntoViewIfNeeded(); await card.click({ button: 'right' }); await p.waitForSelector('#ctxMenu button', { timeout: 5000 }).catch(() => {});
    check('Practice: the card menu items carry icons, not symbols', await p.evaluate(old => { const bs = [...document.querySelectorAll('#ctxMenu button')]; return bs.length > 0 && bs.some(b => b.querySelector('svg.fa')) && bs.every(b => ![...b.textContent].some(c => old.includes(c))); }, OLD));
    await p.keyboard.press('Escape'); await p.mouse.click(5, 300).catch(() => {}); }
  // Sound dialog
  await p.click('.top-sound'); await p.waitForSelector('#sdMute', { timeout: 5000 });
  await iconIn(p, 'Sound dialog', [['#sdMute', 'the mute button'], ['#sdRestart', 'Restart sound'], ['label:has(#sdDice)', 'Dice and coin'], ['label:has(#sdBattle)', 'Battle scene']]);
  await p.keyboard.press('Escape'); await p.evaluate(() => { const c = document.querySelector('.sound-panel .close, #sdClose, .modal.open .close'); if (c) c.click(); });
  // Playmat dialog button
  await p.evaluate(() => { const m = document.querySelector('.modal.open, .sound-modal.open'); if (m) m.remove(); });
  // Duel (the fastest-win replay)
  await p.click('[data-tab=deck]'); await p.waitForSelector('#deckWatch:not([hidden])'); await p.click('#deckWatch .dw-go');
  await p.waitForFunction(() => document.body.dataset.view === 'duel'); await p.waitForSelector('.vs-play', { timeout: 30000 });
  await iconIn(p, 'Duel', [['.vs-play', 'Play / Pause'], ['.vs-toend', 'Skip to the end'], ['.vs-rs', 'Restart'], ['.vs-top .focus-menu', 'Menu']]);
  // Puzzle
  await p.click('[data-tab=puzzle]'); await p.waitForSelector('.pz-info', { timeout: 10000 });
  await iconIn(p, 'Puzzle', [['.pz-info', 'the info toggle']]);
  check('every icon on the page points at a symbol of the sprite, and none is unknown', await p.evaluate(() => { const us = [...document.querySelectorAll('svg.fa use')]; return us.length > 20 && us.every(u => document.querySelector(u.getAttribute('href'))) && !document.querySelector('[data-fa]') && ICON_UNKNOWN.length === 0; }));
  check('an icon is drawn (it has a size and a path behind it)', await p.evaluate(() => { const s = document.querySelector('.top-sound svg.fa'); const r = s.getBoundingClientRect(); return r.width > 6 && r.height > 6 && !!document.querySelector('#fa-sprite symbol#fa-dice path'); }));
  await ctx.close();

  // ---- iPhone 13: the control row
  const dev = require('playwright').devices['iPhone 13'];
  { const c2 = await b.newContext({ ...dev, serviceWorkers: 'block' }); const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('isf_tutorial_off', '1'); } catch (e) {} });
    await q.goto(URL); await q.waitForFunction(() => typeof icon === 'function');
    await iconIn(q, 'phone', [['.top-sound', 'Sound'], ['#settingsGear', 'Settings'], ['#tNew', 'New game']]);
    await c2.close(); }

  // ---- offline: the service worker caches icons.js with the shell, and the page works with the network off
  { const c3 = await b.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'allow' }); const q = await c3.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.goto(URL);
    await q.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 20000 });
    await q.evaluate(() => navigator.serviceWorker.ready); await q.waitForTimeout(2500);
    check('icons.js is in the offline cache', await q.evaluate(async () => { for (const k of await caches.keys()) { if (!/^isf-v/.test(k)) continue; const c = await caches.open(k); if (await c.match('icons.js')) return true; } return false; }));
    await q.reload(); await q.waitForTimeout(1500);   // now served by the worker
    await c3.setOffline(true);
    await q.reload({ waitUntil: 'domcontentloaded' }); await q.waitForFunction(() => typeof icon === 'function' && document.querySelector('#tNew svg.fa use'), null, { timeout: 15000 }).catch(() => {});
    check('offline: the page loads and its icons are drawn', await q.evaluate(() => typeof icon === 'function' && !!document.querySelector('#tNew svg.fa use') && !!document.querySelector('.top-sound svg.fa use')));
    await c3.close(); }

  check('no page errors, no unknown icon', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
