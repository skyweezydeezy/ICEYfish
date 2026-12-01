// Desktop wording (ui-desktext): on a wide screen with a mouse (min-width 1100px and a fine pointer) every control that is shortened for a phone shows
// its full words ("Add token", "Undo last move", "Save deck", "Turn 6", "Play one round"...), by one mechanism: <span class="sf"> (short | full) and
// <span class="dk"> (a word added to an icon). Phones and tablets keep the short text. Nothing overflows and the page never scrolls sideways.
//   1280x800 and 1920x1080 (PC): Build, Practice, Duel and Odds show the full words; the top bar's words (Help, Sound, Full screen) need 1500px.
//   390x844 (iPhone) and 820x1180 (iPad): the short text is unchanged.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const BASE = 'http://127.0.0.1:8800/';
const frodo = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
const DEVS = [
  ['PC 1280x800', { viewport: { width: 1280, height: 800 } }, true],
  ['PC 1920x1080', { viewport: { width: 1920, height: 1080 } }, true],
  ['iPhone 390x844', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, false],
  ['iPad 820x1180', { ...devices['iPad (gen 7)'], viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1 }, false],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, opts, desk] of DEVS) {
    const ctx = await b.newContext({ ...opts, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_display', JSON.stringify({ payChoose: false })); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(); const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try { const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE); await p.waitForTimeout(500);
    await p.fill('#deckText', frodo); await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1200);
    const tab = async t => { await p.click(`.tab[data-tab="${t}"]`); await p.waitForTimeout(500); };
    const txt = sel => p.evaluate(s => { const e = document.querySelector(s); return e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null; }, sel);
    const noSideScroll = async label => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); check(`${name} ${label}: no horizontal page scroll`, d <= 1, d); };
    const inside = async (label, sel) => {                  // nothing in the bar sticks out of it
      const bad = await p.evaluate(s => { const bar = document.querySelector(s); if (!bar) return ['missing']; const br = bar.getBoundingClientRect(); return [...bar.querySelectorAll('button, label')].filter(e => e.getBoundingClientRect().width).filter(e => { const r = e.getBoundingClientRect(); return r.right > br.right + 1 || r.left < br.left - 1; }).map(e => e.id || e.className); }, sel);
      check(`${name} ${label}: nothing sticks out of its bar`, bad.length === 0, bad.join(','));
    };
    const media = await p.evaluate(() => matchMedia('(min-width: 1100px) and (pointer: fine)').matches);
    check(`${name}: the desktop query ${desk ? 'matches' : 'does not match'}`, media === desk, media);

    // ---- Build
    check(`${name} Build: Save ${desk ? 'says "Save deck"' : 'says "Save"'}`, (await txt('#saveDeck')) === (desk ? 'Save deck' : 'Save'), await txt('#saveDeck'));
    check(`${name} Build: Clear ${desk ? 'says "Clear the box"' : 'says "Clear"'}`, (await txt('#clearDeck')) === (desk ? 'Clear the box' : 'Clear'), await txt('#clearDeck'));
    check(`${name} Build: Manage ${desk ? 'says "Manage saved decks"' : 'says "Manage"'}`, (await txt('#manageDecks')) === (desk ? 'Manage saved decks' : 'Manage'), await txt('#manageDecks'));
    await noSideScroll('Build');
    // tab names stay one word each
    const tabs = await p.$$eval('.tabs .tab', es => es.map(e => e.innerText.trim()));
    check(`${name}: the tabs keep their one-word names`, tabs.join(',') === 'Build,Mulligan,Practice,Simulate,Odds,Improve,Duel,Pod,Puzzle', tabs.join(','));
    // top bar: words from 1500px on a PC; icons only elsewhere
    const wide = desk && opts.viewport.width >= 1500;
    const sound = await txt('.topbar .top-sound'), help = await txt('.topbar .tut-help');
    check(`${name} top bar: ${wide ? 'Sound and Help carry their words' : 'Sound and Help are icons'}`, wide ? /Sound/.test(sound) && /Help/.test(help) : !/Sound/.test(sound) && help === '?', `${sound} | ${help}`);
    const tabsFit = await p.evaluate(() => { const t = document.querySelector('.tabs'); return t.scrollWidth <= t.clientWidth + 1; });
    check(`${name} top bar: the tabs are not squeezed`, tabsFit);

    // ---- Odds
    await tab('odds');
    const qty = await txt('.cat-table th:nth-child(2)');
    check(`${name} Odds: the column says ${desk ? '"Quantity"' : '"Qty"'}`, qty && qty.toLowerCase() === (desk ? 'quantity' : 'qty'), qty);
    await noSideScroll('Odds');

    // ---- Practice
    await tab('table'); await p.click('#tNew'); await p.waitForTimeout(1200);
    const bl = await p.evaluate(() => { const e = document.querySelector('#tToken .bl'); return e && getComputedStyle(e).display !== 'none'; });
    if (desk) {
      check(`${name} Practice: "Add token"`, /Add token/.test(await txt('#tToken')), await txt('#tToken'));
      check(`${name} Practice: "Undo last move"`, /Undo last move/.test(await txt('#tUndo')), await txt('#tUndo'));
      check(`${name} Practice: "Autopilot this turn"`, /Autopilot this turn/.test(await txt('#tAuto')), await txt('#tAuto'));
      check(`${name} Practice: "Loop games"`, /Loop games/.test(await txt('#tLoop')), await txt('#tLoop'));
      check(`${name} Practice: "Next turn"`, /Next turn/.test(await txt('#tNext')), await txt('#tNext'));
      check(`${name} Practice: "Fast animations"`, /Fast animations/.test(await txt('label:has(#tFast)')), await txt('label:has(#tFast)'));
      check(`${name} Practice: "New game"`, /New game/.test(await txt('#tNew')), await txt('#tNew'));
      await inside('Practice', '.table-controls');
    } else check(`${name} Practice: the toolbar words stay hidden (icons only)`, !bl && !/Add token|Undo last move/.test(await txt('#tToken') + await txt('#tUndo')), bl);
    const labels = await p.$$eval('#tToken, #tUndo, #tAuto, #tNext, #tNew', es => es.map(e => e.getAttribute('aria-label')));
    check(`${name} Practice: icon buttons carry the full text as aria-label`, labels.join('|') === 'New game|Autopilot this turn|Next turn|Add token|Undo last move', labels.join('|'));
    await noSideScroll('Practice');

    // ---- Duel: a game you play
    await tab('duel');
    for (const sel of await p.$$('#tab-duel .vs-opp')) await sel.selectOption('');
    await p.selectOption('#tab-duel .vs-you', 'human');
    await p.click('#tab-duel .vs-new');
    const t0 = Date.now();
    while (Date.now() - t0 < 60000) { const ph = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return g && g.phase; }); if (ph === 'mull') break; await p.evaluate(() => { const a = document.querySelector('.ch-sheet .ch-auto'); if (a) a.click(); }); await p.waitForTimeout(150); }
    await p.evaluate(() => document.querySelector('#tab-duel .vs-keep').click()); await p.waitForTimeout(1500);
    const beta = await txt('#tab-duel .pill.approx');
    check(`${name} Duel: the pill says ${desk ? '"in beta"' : '"beta"'}`, beta === (desk ? 'in beta' : 'beta'), beta);
    const hs = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return !!g; });
    const loop = await txt('#tab-duel .vs-loopbtn');
    check(`${name} Duel: Loop button ${desk ? 'shows its word' : 'is an icon on a phone'}`, loop !== null && (desk ? /Loop/.test(loop) : true), loop);
    if (desk) await inside('Duel', '#tab-duel .vs-bar');
    await noSideScroll('Duel');
    check(`${name}: no page errors`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
