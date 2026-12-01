// Layout audit step 9, Practice: the game row has no duplicated control (Sound lives in the top bar, Playmat & sleeves in Settings), the HUD shows
// Ring / Commander damage / Poison only when they matter, a turn recap sits in the HUD, every id is still there, nothing overflows sideways at
// five viewports and the table is no smaller than before (a taller one on the 1920x1080 desktop).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
// .table-main height before the change (v294, Frodo deck, turn 4, measured with the same steps): the new one must be at least this
const VPS = [['390x844', 390, 844, 595], ['844x390', 844, 390, 223], ['820x1180', 820, 1180, 952], ['1280x800', 1280, 800, 597], ['1920x1080', 1920, 1080, 896]];
const IDS = ['tNew', 'tAuto', 'tAutoTo', 'tAutoToN', 'tLoop', 'tNext', 'tToken', 'tUndo', 'tLog', 'tFast', 'tSpeed', 'tSpeedTxt', 'tSteps', 'hTurn', 'hMana', 'hLife', 'hMyLife', 'hRing', 'hCmdr', 'hPoison', 'hPower', 'hSpent', 'zHand', 'zLibrary', 'zGrave', 'zExile', 'zCommand', 'gameLog', 'tDmg', 'ringPanel'];
(async () => {
  const b = await chromium.launch();
  for (const [n, w, h, base] of VPS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: w < 900, isMobile: w < 900 });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_display', JSON.stringify({ payChoose: false })); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(); const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try { const r = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined }); route.fulfill({ status: r.status, headers: { ...c, 'content-type': r.headers.get('content-type') || '' }, body: Buffer.from(await r.arrayBuffer()) }); } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
    await p.click('#loadDeck'); await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1500);
    await p.click('[data-tab=table]'); await p.waitForTimeout(450);
    const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
    // structure: nothing duplicated on the game row
    check(`${n}: every id the tests and tours use is still there`, (await p.evaluate(ids => ids.filter(i => !document.getElementById(i)), IDS)).length === 0);
    check(`${n}: no second Sound button on the game row (the top bar has it) and no Playmat button there`, await p.evaluate(() => !document.querySelector('.table-controls .open-sound, .table-controls .table-sound, .table-controls .open-looks')));
    check(`${n}: Playmat & sleeves is one button on the Practice page and Settings: in Settings`, await p.evaluate(() => { const l = [...document.querySelectorAll('#tab-table .open-looks, #settingsPanel .open-looks')]; return l.length === 1 && !!l[0].closest('#settingsPanel'); }));
    check(`${n}: one autopilot speed slider on the page`, (await p.$$('#tab-table input[type=range]')).length === 1);
    // on turn 1 the optional rows are out of the way
    const pre = { r: await vis('#hudRing'), c: await vis('#hudCmdr'), po: await vis('#hudPoison'), rc: await vis('#turnRecap') };
    check(`${n}: on turn 1 the Ring, Commander damage and Poison rows are hidden`, !pre.r && !pre.c && !pre.po, JSON.stringify(pre));
    await p.check('#tFast'); await p.fill('#tAutoToN', '4');
    await p.click('#tAutoTo', { position: { x: 12, y: 12 } }); await p.waitForTimeout(9000);
    if (!(await p.$$('#zHand .mtg')).length) { for (let k = 0; k < 2; k++) { await p.click('#zLibrary .card-back'); await p.waitForTimeout(500); } }
    const t = await p.evaluate(() => +document.querySelector('#hTurn').textContent);
    check(`${n}: the autopilot reached turn 3 or more`, t >= 3, 'turn ' + t);
    check(`${n}: the turn recap shows (land drop, mana spent of made)`, (await vis('#turnRecap')) && /land/.test(await p.textContent('#hRecap')) && /\d+\/\d+/.test(await p.textContent('#hSpent')), (await p.textContent('#hRecap')).replace(/\s+/g, ' '));
    const state = await p.evaluate(() => { const g = window.__isf.game; return { poison: g.poisonDealt || 0, cmdr: Math.max(0, ...Object.values(g.cmdrDamage || {})), ring: g.ring ? g.ring.tempts : 0 }; });
    const row = { r: await vis('#hudRing'), c: await vis('#hudCmdr'), po: await vis('#hudPoison') };
    check(`${n}: each optional row is shown exactly when its value is above zero`, row.r === state.ring > 0 && row.c === state.cmdr > 0 && row.po === state.poison > 0, JSON.stringify({ row, state }));
    // poison above zero -> the row appears (a token click re-renders, as combat-readout.ui.js does)
    p.removeAllListeners('dialog'); p.on('dialog', d => d.accept('1/1 Soldier'));
    await p.evaluate(() => { window.__isf.game.poisonDealt = 4; });
    await p.click('#tToken'); await p.waitForTimeout(500);
    check(`${n}: Poison appears once there is poison`, (await vis('#hudPoison')) && /4 \/ 10/.test(await p.textContent('#hPoison')));
    await p.evaluate(() => { window.__isf.game.poisonDealt = 0; });
    await p.click('#tToken'); await p.waitForTimeout(500);
    check(`${n}: ...and goes away at zero`, !(await vis('#hudPoison')));
    const m = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, main: Math.round(document.querySelector('.table-main').getBoundingClientRect().height),
      handIn: document.querySelector('#zHand').getBoundingClientRect().top < innerHeight }));
    check(`${n}: no sideways overflow`, m.over <= 0, 'over ' + m.over);
    check(`${n}: the table is no smaller than before` + (w === 1920 ? ' (and larger on the desktop)' : ''), w === 1920 ? m.main > base : m.main >= base - 2, `table-main ${m.main}px, before ${base}px`);
    check(`${n}: the hand starts above the fold`, m.handIn);
    check(`${n}: no page errors`, !errs.length, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(`\n${pass} passed, ${fail + 1} failed`); process.exit(1); });
