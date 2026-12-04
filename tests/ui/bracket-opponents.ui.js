// "Random built-in deck" opponents come from your deck's bracket (B3 vs B3, B4 vs B4); a deck picked by name is used as it is.
// With no built-in deck in your bracket the nearest bracket plays, and a Pod deals no deck twice while others are left.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_dice', '0'); } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {          // card data from Scryfall, fetched here with a User-Agent (as versus.ui.js does)
    const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const loadBuiltin = async file => {
    const was = await p.evaluate(() => window.__isf && window.__isf.cards ? window.__isf.cards.map(c => c.name).join('|') : '').catch(() => '');
    await p.selectOption('#savedDecks', 'builtin:' + file);
    await p.waitForFunction(was => { const S = window.__isf; return S && S.deck && S.cards && S.cards.map(c => c.name).join('|') !== was; }, was, { timeout: 120000 }).catch(() => {});
  };
  const draws = (n, ex) => p.evaluate(([n, ex]) => { const A = window.__isfApi, out = []; for (let i = 0; i < n; i++) out.push(A.randomOpp(ex ? new Set(ex) : undefined)); return out; }, [n, ex || null]);
  const index = await p.evaluate(() => window.__isfApi.builtins().map(d => ({ file: d.file, bracket: d.bracket })));
  const B = f => (index.find(d => d.file === f) || {}).bracket;

  for (const [file, want] of [['blood-bank.txt', 3], ['captains-lockdown.txt', 4]]) {
    await loadBuiltin(file);
    const r = await draws(40);
    check(`${file} (B${want}): 40 random opponents are all Bracket ${want}`, r.every(x => x && B(x.file) === want), [...new Set(r.map(x => x && B(x.file)))].join(','));
    check(`${file}: never its own deck`, r.every(x => x.file !== file));
    check(`${file}: the note names the bracket`, r[0].note === `Random opponent from Bracket ${want}, your deck's bracket.`, r[0].note);
    const same = index.filter(d => d.bracket === want && d.file !== file).map(d => d.file), ex = same.slice(0, 2);
    const r2 = await draws(30, ex);
    check(`${file}: Pod, decks already seated are not dealt again`, r2.every(x => !ex.includes(x.file) && B(x.file) === want));
  }
  // your own deck (not a built-in): with no Simulate run yet, a quick goldfish gives its speed bracket
  await p.fill('#deckText', require('fs').readFileSync(require('path').join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
  const was = await p.evaluate(() => window.__isf.cards.map(c => c.name).join('|'));
  await p.click('#loadDeck');
  await p.waitForFunction(was => { const S = window.__isf; return S && S.deck && S.cards && S.cards.map(c => c.name).join('|') !== was; }, was, { timeout: 120000 }).catch(() => {});
  const quick = await p.evaluate(() => { const t = Date.now(), r = window.__isfApi.randomOpp(); return Object.assign(r || {}, { ms: Date.now() - t, sim: !!window.__isf.sim }); });
  check('your own deck: a quick goldfish gives a bracket and the opponent matches it (or the nearest)', quick.want >= 1 && quick.want <= 5 && !quick.sim && B(quick.file) === (quick.want <= 3 ? 3 : 4), `want B${quick.want}, got B${B(quick.file)}, ${quick.ms} ms`);
  // nearest bracket: a deck whose speed bracket is 2 (no B2 built-in decks) plays Bracket 3
  const near = await p.evaluate(() => { const S = window.__isf; S.sim = { turns: 10, kill: [0, 0, 0, 0, 0, 0, 0, 0.6, 0.1, 0, 0.3], onCurveLands: [1] }; return window.__isfApi.randomOpp(); });
  check('a B2-speed deck (last Simulate run) plays the nearest bracket, Bracket 3', B(near.file) === 3 && near.want === 2, near.note);
  check('the note says there are no B2 decks yet', near.note === 'No Bracket 2 built-in decks yet, so the random opponent is from Bracket 3.', near.note);

  // the Duel menu's Random resolves through the same pool when a game starts (autopilot in your seat)
  await loadBuiltin('blood-bank.txt');
  await p.click('[data-tab=duel]');
  await p.selectOption('#tab-duel .vs-opp', 'random');
  await p.selectOption('#tab-duel .vs-you', 'auto');
  await p.click('#tab-duel .vs-new');
  const seen = await p.waitForFunction(() => { const t = document.querySelector('#tab-duel .vs-info').textContent; return /Bracket \d/.test(t) ? t : false; }, null, { timeout: 120000 }).then(h => h.jsonValue()).catch(() => '');
  check('Duel: a Random opponent says it is from your bracket', /Random opponent from Bracket 3, your deck's bracket\./.test(seen), seen);
  check('no page errors', !errs.length, errs.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
