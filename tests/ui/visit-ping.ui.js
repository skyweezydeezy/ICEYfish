// T-150: visit counting. The endpoint is mocked with Playwright routing. One anonymous ping per browser per day with the first ?src= tag; none when
// the footer switch is off, Do Not Track, Global Privacy Control, offline, an automated browser without the test hook, or no endpoint; the footer note
// and switch work and persist; the ping carries no deck or card data; no page errors.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const EP = 'https://script.google.com/macros/s/TESTID/exec', BASE = 'http://127.0.0.1:8800/';
const NOTE = 'ICEYfish counts anonymous visits (which link you came from, app version, device size) to see what works. No deck or personal data.';
(async () => {
  const b = await chromium.launch();
  const mk = async (init, { endpoint = true, viewport = { width: 1360, height: 900 } } = {}) => {
    const ctx = await b.newContext({ viewport, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    if (init) await ctx.addInitScript(init);
    const posts = [];
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
    await ctx.route(/ticket-config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: `self.ISF_TICKET = { endpoint: '${endpoint ? EP : ''}' };` }));
    await ctx.route(EP, r => { const q = r.request(); posts.push({ m: q.method(), ct: q.headers()['content-type'], cookie: q.headers()['cookie'], body: q.postData() }); r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    return { ctx, p, posts, errs };
  };
  const HOOK = () => { window.__isfVisitTest = true; };
  const visit = async (p, url) => { await p.goto(url); await p.waitForTimeout(2600); };
  const J = s => { try { return JSON.parse(s); } catch (e) { return null; } };

  // 1. a tagged visit pings once per day
  let t = await mk(HOOK);
  await visit(t.p, BASE + '?src=flyer');
  let m = J(t.posts[0] && t.posts[0].body);
  check('first visit with ?src=flyer: one POST, text/plain, no cookie', t.posts.length === 1 && t.posts[0].m === 'POST' && /^text\/plain/.test(t.posts[0].ct) && !t.posts[0].cookie, JSON.stringify(t.posts.map(x => x.ct)));
  check('payload: kind visit, src flyer, version, device desktop, first true, empty honeypot', m && m.kind === 'visit' && m.src === 'flyer' && /^v\d+$/.test(m.version) && m.device === 'desktop' && m.first === true && m.hp === '', t.posts[0] && t.posts[0].body);
  check('payload has only the allowed fields and a random browser id (no deck, card, email)', m && Object.keys(m).sort().join() === 'device,first,hp,kind,ref,src,v,version,vid' && /^[A-Za-z0-9-]{8,36}$/.test(m.vid) && !/deck|card|@/i.test(t.posts[0].body.replace('"kind":"visit"', '')));
  check('the URL keeps its ?src= (nothing stripped)', /\?src=flyer/.test(t.p.url()));
  check('src and browser id are remembered in localStorage', await t.p.evaluate(() => localStorage.getItem('isf_src') === 'flyer' && localStorage.getItem('isf_vid') && localStorage.getItem('isf_visit_day')));
  await visit(t.p, BASE + '?src=reddit');
  check('a second load the same day sends no second ping', t.posts.length === 1, t.posts.length);
  await t.p.evaluate(() => localStorage.setItem('isf_visit_day', '2000-01-01'));
  await visit(t.p, BASE + '?src=reddit');
  m = J(t.posts[1] && t.posts[1].body);
  check('the next day: pings again with the FIRST src (flyer), same browser id, first false', t.posts.length === 2 && m.src === 'flyer' && m.first === false && m.vid === J(t.posts[0].body).vid, t.posts[1] && t.posts[1].body);
  check('no page errors', !t.errs.length, t.errs.join(' | ')); await t.ctx.close();

  // 2. bad / long src, device classes
  t = await mk(HOOK, { viewport: { width: 390, height: 800 } }); await visit(t.p, BASE + '?src=bad%20src!');
  m = J(t.posts[0] && t.posts[0].body);
  check('a src with spaces or ! is ignored (empty); a 390px viewport is a phone', m && m.src === '' && m.device === 'phone', t.posts[0] && t.posts[0].body); await t.ctx.close();
  t = await mk(HOOK); await visit(t.p, BASE + '?src=' + 'z'.repeat(40)); m = J(t.posts[0] && t.posts[0].body);
  check('a 40-character src is cut to 24', m && m.src === 'z'.repeat(24)); await t.ctx.close();
  t = await mk(HOOK, { viewport: { width: 800, height: 900 } }); await visit(t.p, BASE); m = J(t.posts[0] && t.posts[0].body);
  check('an 800px viewport is a tablet; no ?src= gives an empty src', m && m.device === 'tablet' && m.src === ''); await t.ctx.close();

  // 3. footer note + switch
  t = await mk(HOOK); await t.p.goto(BASE + '?src=flyer'); await t.p.waitForSelector('#visitNote', { state: 'attached' });
  const txt = async () => (await t.p.textContent('#visitNote')).replace(/\s+/g, ' ').trim();
  check('footer note text is shown inside the About box, with a "Turn off visit counting" switch', (await txt()).startsWith(NOTE) && /Turn off visit counting$/.test(await txt()) && await t.p.evaluate(() => { const n = document.getElementById('visitNote'); return n.closest('#aboutBox') && n.closest('.site-footer'); }));
  await t.p.click('#aboutToggle');
  await t.p.waitForTimeout(2600);
  check('before the switch is used the ping was sent', t.posts.length === 1);
  await t.p.click('#visitToggle');
  check('switch off: isf_visits = 0 and the label becomes "Turn on visit counting"', await t.p.evaluate(() => localStorage.getItem('isf_visits')) === '0' && /Turn on visit counting$/.test(await txt()));
  await t.p.evaluate(() => localStorage.setItem('isf_visit_day', '2000-01-01'));
  await visit(t.p, BASE + '?src=flyer');
  check('off persists across a reload: label stays "Turn on" and no ping is sent', /Turn on visit counting$/.test(await txt()) && t.posts.length === 1, t.posts.length);
  await t.p.screenshot({ path: process.env.VISIT_SHOT || '/tmp/visit-note-off.jpg', type: 'jpeg', quality: 55, clip: { x: 0, y: 0, width: 1360, height: 900 }, fullPage: false }).catch(() => {});
  await t.p.click('#aboutToggle'); await t.p.click('#visitToggle');
  check('switch on again: isf_visits = 1, label back to "Turn off", pings resume next load', await t.p.evaluate(() => localStorage.getItem('isf_visits')) === '1' && /Turn off visit counting$/.test(await txt()));
  await visit(t.p, BASE + '?src=flyer'); check('ping sent after turning it back on', t.posts.length === 2, t.posts.length);
  check('no page errors', !t.errs.length, t.errs.join(' | ')); await t.ctx.close();

  // 4. no ping at all
  const none = async (label, init, opts) => { const x = await mk(init, opts); await visit(x.p, BASE + '?src=flyer'); check('no ping: ' + label, x.posts.length === 0 && !x.errs.length, x.posts.length + ' ' + x.errs.join('|')); await x.ctx.close(); };
  await none('Do Not Track', () => { window.__isfVisitTest = true; Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' }); });
  await none('Global Privacy Control', () => { window.__isfVisitTest = true; Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true }); });
  await none('offline', () => { window.__isfVisitTest = true; Object.defineProperty(navigator, 'onLine', { get: () => false }); });
  await none('automated browser (navigator.webdriver) without the test hook', null);
  await none('switch already off in this browser', () => { window.__isfVisitTest = true; localStorage.setItem('isf_visits', '0'); });
  await none('endpoint not configured', HOOK, { endpoint: false });
  t = await mk(HOOK); await t.ctx.route(EP, r => r.abort()); await visit(t.p, BASE + '?src=flyer');
  check('endpoint down: no page error, no retry loop', !t.errs.length, t.errs.join('|')); await t.ctx.close();

  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
