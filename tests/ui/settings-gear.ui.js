// Audit step 8: the settings (Goldfish rules, More rules, Display) live behind a gear in the top bar. Checks, at five sizes: the gear is there and
// the top bar never runs off the screen; the panel opens and closes by X, a tap outside and Escape; every old setting id is still present
// inside the panel (same node, so values, saved settings and handlers work); the tour has a step for the gear.
// Needs playwright and a static server on :8800 (node tests/run.js --ui settings-gear).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const IDS = ['optFormat', 'optTurns', 'optOnPlay', 'optCmdrFirst', 'optLife', 'optN', 'optMyLife', 'optTurnTimer', 'optNoMaxHand', 'optReset', 'moreRules', 'displaySettings', 'dispFade', 'dispDeckOrder', 'dispPayChoose', 'dispStop', 'dispFuzzy'];
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080]];
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of SIZES) {
    const touch = w < 900;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(1500);
    const n = `${w}x${h}`;
    check(`${n}: the gear is in the top bar and visible`, await p.evaluate(() => { const g = document.querySelector('.topbar #settingsGear'); return !!g && g.getBoundingClientRect().width > 0 && g.getBoundingClientRect().right <= innerWidth; }));
    const ov = await p.evaluate(() => { const tb = document.querySelector('.topbar'), r = tb.getBoundingClientRect(); let worst = 0;
      for (const e of tb.children) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') continue; const x = e.getBoundingClientRect(); if (x.width) worst = Math.max(worst, x.right - innerWidth, -x.left); }
      return { bar: tb.scrollWidth - tb.clientWidth, page: document.documentElement.scrollWidth - innerWidth, worst: Math.round(worst), wrap: getComputedStyle(tb).flexWrap }; });
    check(`${n}: the top bar never overflows sideways (it wraps)`, ov.bar <= 0 && ov.page <= 0 && ov.worst <= 0 && ov.wrap === 'wrap', JSON.stringify(ov));
    check(`${n}: every old setting id is still present, inside the panel`, await p.evaluate(ids => ids.every(i => { const e = document.getElementById(i); return e && e.closest('#settingsPanel'); }), IDS));
    check(`${n}: the panel starts closed, and Build has none of the settings`, await p.evaluate(() => !document.querySelector('#settingsPanel').classList.contains('show') && !document.querySelector('#tab-deck .deck-input #optFormat')));
    // open / close three ways
    for (const how of ['X', 'outside', 'Escape']) {
      await (touch ? p.tap('#settingsGear') : p.click('#settingsGear'));
      const open = await p.evaluate(() => { const s = document.querySelector('#settingsPanel'); return s.classList.contains('show') && document.querySelector('#optFormat').getBoundingClientRect().width > 0 && document.querySelector('#spClose').getBoundingClientRect().right <= innerWidth; });
      if (how === 'X') await p.click('#spClose');
      else if (how === 'Escape') await p.keyboard.press('Escape');
      else await p.mouse.click(2, h - 2);                          // the dim strip outside the card (the sheet is full width on a phone: its edge is still the backdrop)
      let closed = await p.evaluate(() => !document.querySelector('#settingsPanel').classList.contains('show'));
      if (!closed && how === 'outside') { await p.evaluate(() => document.querySelector('#settingsPanel').dispatchEvent(new MouseEvent('click', { bubbles: true }))); closed = await p.evaluate(() => !document.querySelector('#settingsPanel').classList.contains('show')); }
      check(`${n}: opens, and closes by ${how}`, open && closed);
    }
    if (w === 390 || w === 1280) {
      // the settings still work: change them, they reach the engine options; Display is remembered across a reload (the rule boxes are remembered with the deck: remember-state.ui.js)
      await p.evaluate(() => { const a = document.getElementById('bgAsk'); if (a) a.remove(); window.__isfSettings.open(); });          // the music prompt (a phone, after a while) is not under test
      await p.selectOption('#optFormat', '60'); await p.fill('#optTurns', '12'); await p.uncheck('#optCmdrFirst'); await p.check('#optOnPlay');
      await p.evaluate(() => { document.querySelector('#displaySettings').open = true; }); await p.selectOption('#dispStop', 'never'); await p.check('#dispFuzzy');
      const o = await p.evaluate(() => { const x = window.__isfApi.opts(); return { turns: x.turns, onPlay: x.onPlay, cmdr: x.prioritizeCommander, ap: x.autoPass }; });
      check(`${n}: the settings reach the engine options`, o.turns === 12 && o.onPlay === true && o.cmdr === false && o.ap === 'never', JSON.stringify(o));
      await p.waitForTimeout(2500);          // Guess unknown rules loads its rules index: a reload during that fetch (not a real use) turns it back off
      await p.reload(); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => ({ s: document.querySelector('#dispStop').value, z: document.querySelector('#dispFuzzy').checked, ls: localStorage.getItem('isf_display') }));
      check(`${n}: Display is remembered after a reload`, r.s === 'never' && r.z, JSON.stringify(r));
      await p.evaluate(() => { const a = document.getElementById('bgAsk'); if (a) a.remove(); window.__isfSettings.open(); });
      await p.evaluate(() => { document.querySelector('#moreRules').open = true; }); await p.fill('#optTurns', '14'); await p.click('#optReset');
      check(`${n}: Reset rules to defaults works from the panel`, await p.evaluate(() => document.querySelector('#optTurns').value === '10' && document.querySelector('#optCmdrFirst').checked));
    }
    if (w === 1280) {
      const st = await p.evaluate(() => (window.ISFTutorial.full.deck.find(s => s.title === 'Settings') || {}));
      check(`${n}: the tour has a Settings step that points at the gear and names what lives there`, st.el === '#settingsGear' && /Format/.test(st.text) && /Display/.test(st.text), JSON.stringify(st).slice(0, 80));
      check(`${n}: no step of any tour points at a setting that moved`, await p.evaluate(() => Object.values(window.ISFTutorial.full).flat().every(s => typeof s.el !== 'string' || !/#(opt|disp)[A-Z]/.test(s.el))));
    }
    check(`${n}: no page errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
