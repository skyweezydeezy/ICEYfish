// A replay's dice are still rolling and ⏭ (play the rest at once) or Step is pressed: the game must end exactly as without the dice (same winner, same turn).
// Before the fix the dice callback also started its own autoplay, two runs overlapped, and the win moved from turn 3 to turn 4 (seed 13588, black-mage-blackout).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const FILE = 'black-mage-blackout.txt';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const run = async (label, press) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_spotlight', '0'); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    await p.goto('http://127.0.0.1:8800/');
    await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
    const stored = (await p.evaluate(() => fetch('decks/fastest.json').then(r => r.json()))).decks[FILE];
    await p.selectOption('#savedDecks', 'builtin:' + FILE);
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
    await p.waitForSelector('#deckWatch:not([hidden])'); await p.click('#deckWatch .dw-go');
    await p.waitForFunction(() => document.body.dataset.view === 'duel');
    if (press) { await p.waitForSelector('.vs-dice', { timeout: 30000 }); await p.click(press, { force: true }); if (press === '.vs-next') { await p.waitForFunction(() => !document.querySelector('.vs-dice') && !window.__isfVersus.duel.game.busy, null, { timeout: 60000 }); await p.click('.vs-toend', { force: true }); } }
    await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 200000 });
    const r = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return { w: g.match.winner, t: g.games[0].turn }; });
    check(`${label}: this deck wins on the stored turn ${stored.turn}`, r.w === 0 && r.t === stored.turn, JSON.stringify(r));
    await ctx.close();
  };
  await run('dice roll out by themselves', null);
  await run('⏭ pressed while the dice are rolling', '.vs-toend');
  await run('Step pressed while the dice are rolling, then ⏭', '.vs-next');
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
