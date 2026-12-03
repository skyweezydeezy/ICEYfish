// Teach #364 (Ennis, Debate Moderator listed as "not fully understood" on v324 although the engine reads both lines):
//  1. a returning client holding the OLD version (v322 engine, Ennis unread) gets the new files on the next version, even though the host
//     (GitHub Pages) lets browsers keep every file for 10 minutes (Cache-Control: max-age=600): the service worker installs from the network;
//  2. the Teach list never holds a card with no unread line, and a Teach link built from a stale list drops such a card.
// Needs playwright and internet access to Scryfall. Own static server on :8811 (a copy of v322's engine, then the live files).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const LIVE = path.join(__dirname, '..', '..', 'goldfish', 'static');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const deckText = ['1 Ennis, Debate Moderator', '1 Llanowar Elves *CMDR*', '49 Plains', '49 Forest'].join('\n');
(async () => {
  // v322 stand-in: the live files, with the engine as it was before Ennis was taught (TEACH-359's parent) and version 322
  const old = fs.mkdtempSync(path.join(os.tmpdir(), 'isf-364-'));
  fs.cpSync(LIVE, old, { recursive: true });
  fs.writeFileSync(path.join(old, 'sim.js'), cp.execSync('git show 4918af1~1:goldfish/static/sim.js', { cwd: __dirname, maxBuffer: 1 << 28 }));
  fs.writeFileSync(path.join(old, 'version.js'), 'self.ISF_VERSION = 322;\n');
  let root = old;
  const srv = http.createServer((req, res) => {
    let f = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith(path.sep) || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=600' });          // like GitHub Pages
    res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(8811, '127.0.0.1', r));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 } });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const load = async () => { await p.fill('#deckText', deckText); await p.click('#loadDeck'); await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 }); await p.waitForTimeout(800); };
  const ennis = () => p.evaluate(() => { const c = window.__isf.deck.unique.find(x => /^Ennis/.test(x.name)); return { lvl: c.a.coverageLevel, banner: !document.querySelector('#teachBanner').hidden && document.querySelector('#teachBanner').textContent }; });
  const swCache = v => p.evaluate(async v => { const ks = await caches.keys(); const k = ks.find(x => x === 'isf-v' + v); const r = k && await (await caches.open(k)).match('sim.js'); return { key: k, len: r ? (await r.text()).length : 0 }; }, v);

  // ---- 1. the returning client: v322 first, then the live files (v324 and later)
  await p.goto('http://127.0.0.1:8811/');
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 30000 });
  await p.waitForFunction(async () => (await caches.keys()).includes('isf-v322'), null, { timeout: 30000 });
  await p.reload(); await load();
  const e0 = await ennis();
  check('old client (v322 engine): Ennis IS listed (the bug is reproduced)', e0.lvl !== 'ok' && /Ennis/.test(e0.banner || ''), JSON.stringify(e0).slice(0, 120));
  check('old client cached its own sim.js under isf-v322', (await swCache(322)).key === 'isf-v322');

  root = LIVE;          // the next version goes live; the browser may keep every file 10 minutes (max-age=600)
  await p.goto('http://127.0.0.1:8811/');
  const ver = fs.readFileSync(path.join(LIVE, 'version.js'), 'utf8').match(/ISF_VERSION = (\d+)/)[1];
  for (let i = 0; i < 120 && !(await swCache(+ver)).len; i++) await p.waitForTimeout(500);          // the new service worker has installed and cached the files
  const c1 = await swCache(+ver), disk = fs.readFileSync(path.join(LIVE, 'sim.js'), 'utf8').length;
  check('new version installed: its cache holds the NEW sim.js (not last version\'s from the browser\'s HTTP cache)', c1.key === 'isf-v' + ver && c1.len === disk, JSON.stringify(c1) + ' disk ' + disk);
  await p.reload(); await load();
  const e1 = await ennis();
  check('returning client on the new version: Ennis reads ok and is NOT listed', e1.lvl === 'ok' && !e1.banner, JSON.stringify(e1).slice(0, 160));

  // ---- 2. the Teach list never holds a card with no unread line
  const t = await p.evaluate(() => {
    const card = window.__isf.deck.unique.find(x => /^Ennis/.test(x.name)), cov = card.a.coverage;
    const box = document.querySelector('#teachBanner'), re = () => document.querySelector('#covOnlyGaps').dispatchEvent(new Event('change'));
    const out = {};
    card.a.coverageLevel = 'partial'; re(); out.levelOnly = { hidden: box.hidden, html: box.innerHTML.length };          // level says "not ok", every line reads ok
    card.a.coverage = [{ text: 'When ~ enters, do a thing the engine does not read.', status: 'ignored' }]; re();
    const a = box.querySelector('a.teach-btn'); out.withLine = { hidden: box.hidden, href: a ? decodeURIComponent(a.href.replace(/\+/g, ' ')).replace(/\n/g, ' ⏎ ') : '', cls: box.innerHTML.slice(0, 300) };
    card.a.coverage = cov; card.a.coverageLevel = 'ok'; re(); out.fixed = { hidden: box.hidden };
    return out;
  });
  check('a card whose level is not ok but whose lines all read ok is not listed', t.levelOnly.hidden && t.levelOnly.html === 0, JSON.stringify(t.levelOnly));
  check('a card with an unread line is listed, and its Teach link carries the line', !t.withLine.hidden && /Ennis/.test(t.withLine.href) && /does not read/.test(t.withLine.href), t.withLine.href.slice(0, 260) + t.withLine.cls);
  check('once its lines read ok the banner goes', t.fixed.hidden);
  check('no page errors', errs.length === 0, errs.join(' | ').slice(0, 200));
  await b.close(); srv.close(); fs.rmSync(old, { recursive: true, force: true });
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
