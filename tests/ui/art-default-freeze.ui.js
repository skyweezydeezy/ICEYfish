// The freeze after a card art change (the owner, 2026-12-04: "When I change the default art on a card, I cannot select or choose any other
// card or option on the screen... It happened in practice mode. Check all modes and screens."). "Default art" and "Reset art for the deck"
// (a built-in deck) used to load the whole deck again: that ended the Practice game but left its cards on screen with no game behind them,
// so every tap on them did nothing. Now the shipped art goes back in place and the game carries on. Checked on every screen with a viewer
// that changes art: Build, Mulligan, Practice (desktop and iPhone), Duel and Pod; after each change a real click or tap on the screen still works.
// Needs playwright, a static server on :8800 and internet access to Scryfall.
const { chromium, devices } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };

async function open(b, opts) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, opts));
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
  await ctx.addInitScript(() => localStorage.setItem('isf_dice', '0'));
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request();
    const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  const touch = !!(opts && opts.hasTouch), press = loc => (touch ? loc.tap({ force: true }) : loc.click({ force: true }));          // force: a fanned hand overlaps its cards; the tap lands where the person's would
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => window.__isfApi && window.__isfApi.builtins().length > 0, null, { timeout: 30000 });
  const bv = await p.evaluate(() => 'builtin:' + window.__isfApi.builtins()[0].file);
  await p.evaluate(v => { const s = document.querySelector('#savedDecks'); s.value = v; s.dispatchEvent(new Event('change')); }, bv);
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1500);
  return { ctx, p, errs, press };
}
const lbOpen = p => p.$eval('#lightbox', e => e.classList.contains('show'));
const closeViewer = async (t) => { await t.press(t.p.locator('.lb-x')); await t.p.waitForTimeout(300); };
// open the viewer with a real click/tap on the first card of `sel` (a real single-faced card with two or more printings): true when found
async function viewFrom(t, sel, viaApi) {
  const { p } = t, n = await p.$$eval(sel, x => x.length);
  for (let i = 0; i < Math.min(n, 10); i++) {
    const ok = await p.evaluate(({ sel, i }) => { const e = document.querySelectorAll(sel)[i], c = e && (e._card || window.__isfApi.cardOf(e)); if (!c || !c.id || String(c.uid).startsWith('t:') || (c.remote_images || []).length > 1 || (c.images || []).length > 1) return false; e.scrollIntoView({ block: 'center' }); return true; }, { sel, i });
    if (!ok) continue;
    if (viaApi) await p.evaluate(({ sel, i }) => { const e = document.querySelectorAll(sel)[i]; window.__isfApi.viewCard(e._card || window.__isfApi.cardOf(e), e); }, { sel, i });
    else await t.press(p.locator(sel).nth(i));
    await p.waitForTimeout(400);
    if (!(await lbOpen(p))) continue;
    await p.waitForFunction(() => document.querySelectorAll('.lb-print').length > 0 || /not available/.test((document.querySelector('.lb-strip') || {}).textContent || ''), null, { timeout: 25000 }).catch(() => {});
    if ((await p.$$eval('.lb-print.mine, .lb-prints.mine .lb-print', x => x.length)) >= 2) return true;
    await closeViewer(t);
  }
  return false;
}
const shown = p => p.evaluate(() => { const card = document.querySelector('#lightbox .lb-name').textContent, on = document.querySelector('.lb-print.on span'); return { card, on: on ? on.textContent : '' }; });
// in the open viewer: tap another printing, then "Default art"; the viewer comes back on the shipped printing and stays usable
async function changeAndRestore(t, tag) {
  const { p } = t, before = await shown(p);
  const idx = await p.$$eval('.lb-print', x => x.findIndex(b => !b.classList.contains('on')));
  await t.press(p.locator('.lb-print').nth(idx)); await p.waitForTimeout(900);
  const picked = await shown(p);
  check(tag + ': a tap switches the printing', picked.on && picked.on !== before.on && /Now using/.test(await p.textContent('#toast')), before.on + ' -> ' + picked.on);
  const def = p.locator('.lb-artsave .lb-artbtn', { hasText: /^Default art$/ });
  check(tag + ': the viewer offers Default art', await def.count() === 1);
  if (await def.count() !== 1) return;
  await t.press(def); await p.waitForTimeout(1500);
  await p.waitForFunction(() => document.querySelectorAll('.lb-print.on').length === 1, null, { timeout: 25000 }).catch(() => {});
  const after = await shown(p);
  check(tag + ': Default art puts the shipped printing back, the viewer stays open on it', (await lbOpen(p)) && after.on === before.on && /Back to the default art/.test(await p.textContent('#toast')), JSON.stringify(after) + ' wanted ' + before.on);
  await closeViewer(t);
  check(tag + ': the viewer closes and nothing is left over the screen', !(await lbOpen(p)) && !(await p.evaluate(() => document.body.classList.contains('modal-open'))));
}

(async () => {
  const b = await chromium.launch();
  for (const [label, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['iPhone', { ...devices['iPhone 13'] }]]) {
    const t = await open(b, opts), { p } = t, tag = s => label + ': ' + s;
    // Practice: the reported case
    await p.evaluate(() => window.__isfShowTab('table')); await p.waitForFunction(() => window.__isf.game && document.querySelectorAll('#zHand .mtg').length > 0, null, { timeout: 30000 }); await p.waitForTimeout(800);
    const g0 = await p.evaluate(() => window.__isf.game);
    const hand0 = await p.evaluate(() => window.__isf.game.hand.map(i => i.iid).join());
    check(tag('Practice: a card opened with a tap on the hand'), await viewFrom(t, '#zHand .mtg'));
    await changeAndRestore(t, tag('Practice'));
    check(tag('Practice: the same game carries on (same hand)'), await p.evaluate(() => !!window.__isf.game) && hand0 === await p.evaluate(() => window.__isf.game.hand.map(i => i.iid).join()));
    check(tag('Practice: every card on the table belongs to the game'), await p.evaluate(() => [...document.querySelectorAll('#zHand .mtg[data-iid]')].every(e => window.__isf.game.hand.some(i => i.iid === +e.dataset.iid))));
    await t.press(p.locator('#zHand .mtg').first()); await p.waitForTimeout(500);
    check(tag('Practice: after the art change, a tap on a hand card still opens it (no freeze)'), await lbOpen(p));
    if (await lbOpen(p)) {          // and its buttons still act on the game
      const act = p.locator('.lb-act:not([disabled])').first();
      if (await act.count()) { const was = await p.evaluate(() => JSON.stringify([window.__isf.game.hand.length, window.__isf.game.battlefield.length, window.__isf.game.graveyard.length, window.__isf.game.exile.length, window.__isf.game.library.length])); const lab = (await act.textContent()).trim(); await p.evaluate(() => { document.querySelector('#toast').textContent = ''; }); await t.press(act); await p.waitForTimeout(1200);
        check(tag('Practice: a button of the viewer still acts (the game changes, a question opens, or it says why not)'), was !== await p.evaluate(() => JSON.stringify([window.__isf.game.hand.length, window.__isf.game.battlefield.length, window.__isf.game.graveyard.length, window.__isf.game.exile.length, window.__isf.game.library.length])) || await p.evaluate(() => !!document.querySelector('.choice-sheet.show, .sheet.show') || document.querySelector('#toast').textContent.trim() !== ''), lab + ' ' + was); }
      if (await lbOpen(p)) await closeViewer(t);
    }
    // Reset art for the deck, also from Practice
    if (await viewFrom(t, '#zHand .mtg, #zLands .mtg, #zOther .mtg, #zCreatures .mtg')) {
      const idx = await p.$$eval('.lb-print', x => x.findIndex(b => !b.classList.contains('on'))); await t.press(p.locator('.lb-print').nth(idx)); await p.waitForTimeout(900);
      const rs = p.locator('.lb-artsave .lb-artbtn', { hasText: 'Reset art for the deck' }); await t.press(rs); await p.waitForTimeout(1500);
      check(tag('Practice: Reset art for the deck keeps the game and clears the kept art'), await p.evaluate(() => !!window.__isf.game && !(localStorage.getItem('isf_biart') || '{}').includes('"set"')));
      await closeViewer(t);
      await t.press(p.locator('.tab[data-tab=hands]')); await p.waitForTimeout(400);
      check(tag('Practice: after Reset art, the tabs still answer'), await p.evaluate(() => document.body.dataset.view === 'hands'));
    } else check(tag('Practice: a second card with printings was found'), false);
    // a deck loaded while Practice shows (any other way): a game is dealt for it, never a dead table
    await p.evaluate(() => window.__isfShowTab('table')); await p.waitForTimeout(500);
    await p.evaluate(() => window.__isfApi.loadDeck()); await p.waitForTimeout(1500);
    check(tag('Practice: loading a deck while Practice shows deals its game'), await p.evaluate(() => !!window.__isf.game && window.__isf.game.deck === window.__isf.deck && [...document.querySelectorAll('#zHand .mtg[data-iid]')].every(e => window.__isf.game.hand.some(i => i.iid === +e.dataset.iid))));
    if (label === 'desktop') {
      // Build and Mulligan: the viewer opens from a card picture
      await p.click('.tab[data-tab=deck]'); await p.waitForTimeout(600);
      check(tag('Build: a card opened'), await viewFrom(t, '#curveWall .mtg', true)); if (await lbOpen(p)) await changeAndRestore(t, tag('Build'));
      await p.click('.tab[data-tab=deck]'); await p.waitForTimeout(300);
      check(tag('Build: the tabs still answer'), await p.evaluate(() => document.body.dataset.view === 'deck'));
      await p.click('.tab[data-tab=hands]'); await p.click('#drawHand'); await p.waitForTimeout(1200);
      check(tag('Mulligan: a card opened'), await viewFrom(t, '.fan .mtg', true)); if (await lbOpen(p)) await changeAndRestore(t, tag('Mulligan'));
      await p.click('#mullHand'); await p.waitForTimeout(600);
      check(tag('Mulligan: the buttons still answer (a mulligan deals again)'), await p.evaluate(() => document.querySelectorAll('.fan .mtg').length > 0));
      // Duel and Pod: your seat's cards
      for (const mode of ['duel', 'pod']) {
        await p.evaluate(m => window.__isfShowTab(m), mode); await p.waitForTimeout(500);
        await p.click(`#tab-${mode} .vs-new`);
        await p.waitForFunction(m => document.querySelectorAll(`#tab-${m} .vs-hand .mtg.vs-card`).length >= 5, mode, { timeout: 120000 }); await p.waitForTimeout(1500);
        const M = mode === 'duel' ? 'Duel' : 'Pod';
        check(tag(M + ': a card of your seat opened'), await viewFrom(t, `#tab-${mode} .vs-hand .mtg.vs-card`, true));
        if (await lbOpen(p)) await changeAndRestore(t, tag(M));
        await t.press(p.locator(`#tab-${mode} .vs-hand .mtg.vs-card`).first()); await p.waitForTimeout(600);
        const answered = await p.evaluate(() => document.querySelector('#lightbox.show, .vs-menu, .ctx.show, .choice-sheet.show, .vs-sel, .mtg.sel') != null);
        check(tag(M + ': after the art change, a click on a hand card still answers'), answered);
        await p.keyboard.press('Escape'); if (await lbOpen(p)) await closeViewer(t);
      }
    }
    check(tag('no page errors'), t.errs.length === 0, t.errs.join(' | '));
    await t.ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
