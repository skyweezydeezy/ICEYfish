// The speed slider's "1 card every N s" is the time of each card, not an average (the owner, 2026-12-04: "I literally want every card to be
// placed on the field or on the battlefield in those amount of seconds"). Duel / Pod: the engine plays a whole step at once, and Play shows it
// one card at a time, each held for N s, the table as it stood after that card. Practice: each card the autopilot plays takes N s.
// Full speed: no per-card wait. A game against a person on another device keeps its fixed pace (cardSecOf in versus.js).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
  await ctx.addInitScript(() => { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_dice', '0'); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(800);
  const opt = await p.$$eval('#savedDecks option', os => (os.find(o => /builtin:/.test(o.value)) || {}).value);
  await p.selectOption('#savedDecks', opt); await p.waitForFunction(() => window.__isfApi && __isfApi.S.cards && __isfApi.S.cards.length, null, { timeout: 90000 });
  const setSpeed = v => p.$eval('#tSpeed', (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, String(v));

  // the label and the seconds are one number
  await setSpeed(9);
  const sec = await p.evaluate(() => __isfApi.cardSec());
  check('the slider\'s seconds per card are the label\'s number (9 on the slider: 2 s)', sec === 2 && (await p.textContent('#tSpeedTxt')) === '1 card every 2 s', sec + ' | ' + await p.textContent('#tSpeedTxt'));
  await setSpeed(10);
  check('full speed: no per-card wait', (await p.evaluate(() => __isfApi.cardSec())) === 0);

  // ---- Duel, every seat on the autopilot, Play ----
  await p.click('.tab[data-tab="duel"]'); await p.waitForTimeout(600);
  const you = await p.$('#tab-duel .vs-you'); if (you) await you.selectOption('auto').catch(() => {});
  await p.click('#tab-duel .vs-new'); await p.waitForFunction(() => document.querySelector('#tab-duel .vs-play') && window.__isfVersus.duel.game && !window.__isfVersus.duel.game.busy, null, { timeout: 90000 });
  await p.evaluate(() => { window.__cards = []; window.__isfVersus.onCard = c => window.__cards.push(c); });
  // full speed first: Play runs a few turns and nothing is paced card by card
  const turns = () => p.evaluate(() => window.__isfVersus.duel.game.games.reduce((t, g) => t + g.turn, 0));
  const playFor = async (n, ms) => {
    const n0 = await turns();
    await p.click('#tab-duel .vs-play');
    await p.waitForFunction(n => { const g = window.__isfVersus.duel.game; return !!g.over || g.games.reduce((t, x) => t + x.turn, 0) >= n; }, n0 + n, { timeout: ms });
    if (await p.evaluate(() => window.__isfVersus.duel.game.playing)) await p.click('#tab-duel .vs-play');
    await p.waitForFunction(() => !window.__isfVersus.duel.game.busy, null, { timeout: 60000 });
  };
  await playFor(2, 60000);
  check('Duel at full speed: no card is held on its own', (await p.evaluate(() => window.__cards.length)) === 0, await p.evaluate(() => window.__cards.length));
  // 2 s a card: play until at least 4 cards were shown one by one
  await setSpeed(9);
  await p.evaluate(() => { window.__cards = []; });
  {
    const t0 = Date.now();
    await p.click('#tab-duel .vs-play');
    await p.waitForFunction(() => window.__cards.length >= 5 || window.__isfVersus.duel.game.over, null, { timeout: 120000 });
    await p.click('#tab-duel .vs-play').catch(() => {});
    await p.waitForFunction(() => !window.__isfVersus.duel.game.busy, null, { timeout: 60000 });
    const c = await p.evaluate(() => window.__cards);
    // two cards in a row of the same step and seat: the second is shown 2 s after the first (the wait is exact, the drawing takes a little)
    const gaps = []; for (let i = 1; i < c.length; i++) if (c[i].step === c[i - 1].step && c[i].pid === c[i - 1].pid && c[i].at - c[i - 1].at < 4000) gaps.push(Math.round(c[i].at - c[i - 1].at));
    check('Duel at 2 s a card: cards come one at a time', c.length >= 2 && c.every(x => x.names.length === 1), c.map(x => x.step + ':' + x.names.join('+')).join(', '));
    check('...two cards of the same step are 2 s apart, not shown together', gaps.length >= 1 && gaps.every(g => g >= 1950 && g < 2800), gaps.join(', ') + ' ms');
    check('...while a card is held, the table shows the board as it stood then (later cards of that step not yet in play)', c.some(x => x.shown >= 0 && x.shown < x.real) && c.every(x => x.shown <= x.real), c.map(x => x.shown + '/' + x.real).join(' '));
    check('...and the table is back on the live game afterwards', await p.evaluate(() => !window.__isfVersus.duel.game.preview), Date.now() - t0 + ' ms run');
  }
  await p.evaluate(() => { window.__isfVersus.onCard = null; });

  // ---- Practice: one autopilot turn, 2 s per card ----
  await setSpeed(9);
  await p.click('.tab[data-tab="table"]');
  await p.waitForFunction(() => __isfApi.S.game && document.querySelector('#tSteps i.on[data-step=main1]'), null, { timeout: 120000 });
  await p.waitForTimeout(500);
  let measured = null;
  for (let k = 0; k < 6 && !measured; k++) {
    const t0 = Date.now(); await p.evaluate(() => document.querySelector('#tAuto').click());
    for (const w0 = Date.now(); Date.now() - w0 < 120000;) {          // a question of the turn is answered with its default
      if (await p.evaluate(() => __isfApi.S.game.turnDone && !__isfApi.S.busy && !document.querySelector('.ch-sheet .ch-auto'))) break;
      await p.evaluate(() => { const a = document.querySelector('.ch-sheet .ch-auto'); if (a) a.click(); }); await p.waitForTimeout(50);
    }
    const ms = Date.now() - t0;
    const n = await p.evaluate(() => { const S = __isfApi.S, t = S.turnEv; return t && t.turn === S.game.turn ? t.ev.filter(__isfApi.isCardEv).length : 0; });
    if (n >= 2) measured = { ms, n };
  }
  check('Practice at 2 s a card: an autopilot turn with n cards takes at least n × 2 s', !!measured && measured.ms >= measured.n * 2000 - 150, measured && `${measured.n} cards in ${measured.ms} ms`);
  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
