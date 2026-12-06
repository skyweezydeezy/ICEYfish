// UI-CAPNAME: the pill caption across the middle of the table names a seat by its commander short name. Was: Audit step 12: Duel and Pod are one tab, "Versus", with a 2 / 4 players switch. Every id both modes had is still there; a remembered 'duel' or 'pod' tab (and a deep link) restores the merged tab in the right mode.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
const deckText = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const VIEWS = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080]];
const wait = p => p.waitForFunction(() => document.body.dataset.restored === '1', null, { timeout: 60000 });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('isf_dice', '0'); try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
  await ctx.addInitScript(() => localStorage.setItem('isf_dice', '0'));   // no 3D dice here (d20.ui and dice.ui test them): their animation slows this headless browser enough to upset the timing checks
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await wait(p);
  await p.fill('#deckText', deckText); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(800);
  for (const mode of ['duel', 'pod']) {
    await p.evaluate(m => { window.__isfShowTab(m); document.querySelector('#tab-' + m + ' .vs-you').value = 'auto'; }, mode);
    await p.click(`#tab-${mode} .vs-new`); await p.waitForFunction(m => !!window.__isfVersus[m].game, mode, { timeout: 30000 });
    const cap = (cmds, pid, who) => p.evaluate(([m, cmds, pid]) => {
      const st = window.__isfVersus[m], gm = st.game;
      gm.games.forEach(g => { if (g.pid !== gm.human) g.deck.commanders = (cmds[g.pid] || []).map(n => ({ card: { name: n } })); });
      st.last = { pid, who: gm.match.names[pid], text: 'cast Arcane Signet' }; window.__isfVersus.redraw(m);
      return st.mid.querySelector('b') ? st.mid.querySelector('b').textContent : '';
    }, [mode, cmds, pid]);
    const n = mode === 'duel' ? 2 : 4, last = n - 1, names = await p.evaluate(m => window.__isfVersus[m].game.match.names, mode);
    const mk = o => { const c = {}; for (let i = 1; i < n; i++) c[i] = o[i] || (i === 1 ? [] : ['Seat' + i + ' Filler, Test']); return c; };
    check(`${mode}: an opponent shows the part of the commander name before the comma`, await cap(mk({ 1: ['Avacyn, Angel of Hope'], 2: ['The Ur-Dragon'], 3: ['Tymna the Weaver', 'Thrasios, Triton Hero'] }), 1, 0) === 'Avacyn');
    if (n === 4) {
      check('pod: "The Ur-Dragon" stays whole', await cap(mk({ 1: ['Avacyn, Angel of Hope'], 2: ['The Ur-Dragon'], 3: ['Tymna the Weaver', 'Thrasios, Triton Hero'] }), 2) === 'The Ur-Dragon');
      check('pod: partners read "Tymna & Thrasios"', await cap(mk({ 1: ['Avacyn, Angel of Hope'], 2: ['The Ur-Dragon'], 3: ['Tymna the Weaver', 'Thrasios, Triton Hero'] }), 3) === 'Tymna & Thrasios');
    }
    check(`${mode}: a // commander uses its front face`, await cap(mk({ 1: ['Esika, God of the Tree // The Prismatic Bridge'] }), 1) === 'Esika');
    check(`${mode}: your seat keeps "${names[0]}"`, await cap(mk({ 1: ['Avacyn, Angel of Hope'] }), 0) === names[0]);
    check(`${mode}: no commander keeps the deck name`, await cap(mk({ 1: [] }), 1) === names[1]);
    if (n === 4) check('pod: two seats with the same short name show the full commander name', await cap({ 1: ['Atraxa, Praetors\' Voice'], 2: ['Atraxa, Grand Unifier'], 3: ['Kenrith, the Returned King'] }, 1) === 'Atraxa, Praetors\' Voice' && await cap({ 1: ['Atraxa, Praetors\' Voice'], 2: ['Atraxa, Grand Unifier'], 3: ['Kenrith, the Returned King'] }, 3) === 'Kenrith');
  }
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
