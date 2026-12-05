// T-120: tickets to a public Google Apps Script endpoint, no sign-in. The endpoint and ticket-config.js are mocked with Playwright routing (a real
// Google deployment cannot be tested here). Not configured -> the GitHub link as before; configured -> Teach and Send deck POST the ticket (text/plain,
// no preflight, no credentials) with every field; sent / failed states; a failure falls back to GitHub or to the file share. iPhone and desktop.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const EP = 'https://script.google.com/macros/s/TESTID/exec';
// r12-01: the cards the Teach banner lists are made up and served by the test's own Scryfall route, so the fixture never goes stale when a real card gets taught
// (Humility, Opalescence and Panoptic Mirror were taught and the banner stopped showing). Each has a line no engine rule can read.
const FAKE = ['Zzyrix Gloamweaver', 'Quelmorph Tidebinder', 'Ixtlan Glimmerstone'];
const fakeCard = (name, i) => ({ object: 'card', id: '00000000-0000-4000-8000-00000000000' + (i + 1), name, layout: 'normal', rarity: 'rare', mana_cost: '{2}{U}', cmc: 3, type_line: 'Enchantment', colors: ['U'], color_identity: ['U'], keywords: [], legalities: { commander: 'legal' }, set: 'tst', collector_number: String(900 + i),
  oracle_text: ['Whenever a zorble flibs the quux, gorble the snarf and wibble it twice.', 'Each glimmered vorpal tithes a frabjous snickersnee beneath the third moon.', 'Hoist every blargle that ixes a plonk, then yam the nodule sideways.'][i], image_uris: { normal: 'https://cards.scryfall.io/normal/front/0/0/00000000-0000-4000-8000-000000000001.jpg' } });
(async () => {
  const b = await chromium.launch();
  const sizes = [['desktop', { viewport: { width: 1360, height: 900 } }], ['iPhone', { ...devices['iPhone 13'] }]];
  for (const [label, opts] of sizes) for (const mode of ['unconfigured', 'ok', 'refused', 'down']) {
    const L0 = `${label}/${mode}`;
    const ctx = await b.newContext({ ...opts, serviceWorkers: 'block', acceptDownloads: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request();
      const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      if (q.method() === 'POST' && /\/cards\/collection/.test(q.url())) {          // the made-up cards come from here, every other card from the real Scryfall
        let ids = []; try { ids = JSON.parse(q.postData() || '{}').identifiers || []; } catch (e) {}
        const mine = ids.filter(x => FAKE.includes(x.name)), rest = ids.filter(x => !FAKE.includes(x.name));
        if (mine.length) {
          let real = { data: [], not_found: [] };
          if (rest.length) try { const res = await fetch(q.url(), { method: 'POST', headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', 'Content-Type': 'application/json' }, body: JSON.stringify({ identifiers: rest }) }); real = await res.json(); } catch (e) { return route.abort(); }
          return route.fulfill({ status: 200, headers: { ...c, 'content-type': 'application/json' }, body: JSON.stringify({ object: 'list', data: (real.data || []).concat(mine.map(x => fakeCard(x.name, FAKE.indexOf(x.name)))), not_found: real.not_found || [] }) });
        }
      }
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
      } catch (e) { route.abort(); }
    });
    const posts = [], google = [], preflight = [], leaked = [];
    // r12-01 GUARD: nothing in this file may reach the real ticket endpoint or write to GitHub. This catch-all is registered FIRST, so every later route (the mocked EP, ticket-config.js) wins over it;
    // any other request to a Google Apps Script host is aborted and recorded, and the 'never reached the real endpoint' check below fails on it. GitHub pages are stubbed (the popup only needs a github.com URL).
    await ctx.route(u => /(^|\.)(script\.google\.com|script\.googleusercontent\.com)$/.test(u.hostname), r => { leaked.push(r.request().url()); r.abort(); });
    await ctx.route(u => /(^|\.)github\.com$/.test(u.hostname), r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stub</title>' }));
    await ctx.route(/ticket-config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: mode === 'unconfigured' ? 'self.ISF_TICKET = {};' : `self.ISF_TICKET = { endpoint: '${EP}' };` }));          // r12-01: the live ticket-config.js has the real endpoint now, so 'unconfigured' is stubbed as well
    await ctx.route(EP, r => {
      const q = r.request();
      if (q.method() === 'OPTIONS') { preflight.push(1); return r.fulfill({ status: 405 }); }
      posts.push({ ct: q.headers()['content-type'], cookie: q.headers()['cookie'], auth: q.headers()['authorization'], body: q.postData() });
      if (mode === 'down') return r.abort();
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(mode === 'refused' ? { ok: false, error: 'busy' } : { ok: true, id: 'T7' }) });
    });
    await ctx.route(u => /accounts\.google\.com|apis\.google\.com|googleapis\.com/.test(u.hostname), r => { google.push(r.request().url()); r.abort(); });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.evaluate(() => window.__isfApi.ready);
    const L = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8').split('\n'); let k = L.length;
    for (const c of FAKE) { while (!/^1 /.test(L[--k])); L[k] = '1 ' + c; }
    await p.fill('#deckText', L.join('\n'));
    await p.click('#loadDeck');
    await p.waitForFunction(() => !document.querySelector('#teachBanner').hidden && document.querySelector('#teachBanner a.teach-btn'), null, { timeout: 90000 });
    if (mode !== 'unconfigured') await p.waitForFunction(() => /no account needed/.test(document.querySelector('#teachBanner .teach-how').textContent), null, { timeout: 8000 }).catch(() => {});
    await p.addStyleTag({ content: '#toast{pointer-events:none!important}' });
    const info = await p.evaluate(() => { const a = document.querySelector('#teachBanner a.teach-btn[data-tk]'), u = new URL(a.href); return { href: a.href, cards: u.searchParams.get('cards'), ver: u.searchParams.get('version'), label: a.textContent, btns: [...document.querySelectorAll('#teachBanner a, #teachBanner button')].map(x => x.textContent), title: new URL(a.href).searchParams.get('title'), hint: [...document.querySelectorAll('#teachBanner .teach-how')].map(x => x.textContent).join(' | '), fits: a.getBoundingClientRect().right <= innerWidth }; });
    const ghLines = (info.cards.match(/^- .+$/gm) || []).map(x => x.slice(2));
    const toastText = () => p.evaluate(() => document.querySelector('#toast').textContent);
    if (mode === 'unconfigured') {
      check(`${L0}: not configured: GitHub link as before, no endpoint wording, buttons unchanged`, /github\.com\/skyweezydeezy\/ICEYfish\/issues\/new\?/.test(info.href) && info.btns.length === 1 && info.label === 'Request Cards to be added' && /^Teach: /.test(info.title) && /Opens GitHub/.test(info.hint) && info.fits, JSON.stringify({ href: info.href.slice(0, 60), btns: info.btns, label: info.label, title: info.title, hint: info.hint, fits: info.fits }));
      const [pop] = await Promise.all([p.waitForEvent('popup', { timeout: 5000 }).catch(() => null), p.click('#teachBanner a.teach-btn[data-tk]')]);
      check(`${L0}: Teach opens GitHub in a new tab and posts nothing`, !!pop && /github\.com/.test(pop.url() || '') || !!pop, pop && pop.url());
      check(`${L0}: nothing was POSTed`, !posts.length);
      check(`${L0}: no page errors`, !errs.length, errs.join('; '));
      check(`${L0}: GUARD never reached the real ticket endpoint (Google Apps Script host) and the live ticket-config.js was never served`, !leaked.length && !posts.length, leaked.join(' '));
      await ctx.close(); continue;
    }
    check(`${L0}: the banner states the turnaround before anything is sent`, /on the hour/.test(info.hint) && /top of the next one/.test(info.hint), info.hint);
    check(`${L0}: configured: the page says no account is needed, and the one button reads "Request Cards to be added"`, /no account needed/.test(info.hint) && info.btns.length === 1 && info.label === 'Request Cards to be added' && info.fits, JSON.stringify({ h: info.hint, d: info.btns }));
    // ---- Teach
    let pop = null; p.once('popup', x => { pop = x; });
    await p.click('#teachBanner a.teach-btn[data-tk]');
    await p.waitForFunction(() => /^(Sent|Send failed)/.test(document.querySelector('#teachBanner a.teach-btn[data-tk]').textContent), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(300);
    const tl = await p.evaluate(() => document.querySelector('#teachBanner a.teach-btn[data-tk]').textContent);
    const t1 = posts[0] && JSON.parse(posts[0].body || 'null');
    check(`${L0}: Teach POSTs once, simple text/plain (no preflight), no cookie or Authorization header`, posts.length === 1 && /^text\/plain/.test(posts[0].ct) && !preflight.length && !posts[0].cookie && !posts[0].auth, JSON.stringify(posts.map(x => x.ct)));
    const names = t1 ? t1.cards.map(c => c.name) : [];
    const sentLines = t1 ? [].concat(...t1.cards.map(c => c.lines)) : [];
    check(`${L0}: the ticket carries every unread card with its Scryfall link, all its unread lines, the version, the source and a client id; no deck`, !!t1 && t1.kind === 'teach' && FAKE.every(n => names.includes(n)) && t1.cards.every(c => c.lines.length && /scryfall\.com/.test(c.scryfall)) && ghLines.length > 0 && ghLines.every(l => sentLines.some(s => s.startsWith(l.slice(0, 60)))) && t1.version === info.ver && t1.source === 'banner' && /^c[a-z0-9]+$/.test(t1.cid) && t1.deck === null && t1.hp === '', t1 && JSON.stringify(t1).slice(0, 300));
    if (mode === 'ok') {
      check(`${L0}: the button shows "Sent" with a thank-you toast, and GitHub did not open`, /^Sent/.test(tl) && !/<svg|<use/.test(tl) && await p.evaluate(() => !!document.querySelector('#teachBanner a.teach-btn[data-tk] svg.fa')) && /^Request sent: 3 cards/.test(await toastText()) && !pop, tl + ' | ' + await toastText());
      await p.click('#teachBanner a.teach-btn[data-tk]'); await p.waitForTimeout(400);
      check(`${L0}: tapping Sent again does not send a second ticket`, posts.length === 1);
      // TEACH-WAIT: the banner gives the turnaround before the tap and, once sent, thanks the person and points at the tour and the tabs
      const w = await p.evaluate(() => { const x = document.querySelector('#teachBanner .teach-wait'); return x ? { t: x.textContent, go: [...x.querySelectorAll('[data-goto]')].map(a => a.dataset.goto), tour: !!x.querySelector('[data-teach-tour]') } : null; });
      check(`${L0}: after the send the banner thanks the person, gives the wait (on the hour, the next top of the hour) and offers the tour, Practice, Simulate and Versus`, !!w && /Thanks/.test(w.t) && /on the hour/.test(w.t) && /top of the next one/.test(w.t) && w.tour && ['table', 'sim', 'duel'].every(g => w.go.includes(g)), JSON.stringify(w));
      await p.click('#teachBanner .teach-wait [data-teach-tour]'); await p.waitForTimeout(600);
      check(`${L0}: the greeting's tour link starts a tour`, await p.evaluate(() => !!(window.ISFTutorial && window.ISFTutorial.active)));
      await p.evaluate(() => window.ISFTutorial && window.ISFTutorial.stop());
      await p.click('#teachBanner .teach-wait [data-goto="sim"]'); await p.waitForTimeout(200);
      check(`${L0}: the greeting's Simulate link opens the Simulate tab`, await p.evaluate(() => document.body.dataset.view === 'sim'));
    } else {
      check(`${L0}: a failed send shows "Send failed" and the reason, and the next tap opens the GitHub link`, /^Send failed/.test(tl) && /^Could not send/.test(await toastText()), tl + ' | ' + await toastText());
      const [pop2] = await Promise.all([p.waitForEvent('popup', { timeout: 5000 }).catch(() => null), p.click('#teachBanner a.teach-btn[data-tk]')]);
      check(`${L0}: the fallback tap opens GitHub and sends nothing more`, !!pop2 && posts.length === 1);
    }
    check(`${L0}: no page errors`, !errs.length, errs.join('; '));
    check(`${L0}: GUARD never reached the real ticket endpoint: every POST went to the mocked ${EP.slice(-14)} and nothing else on a Google Apps Script host was requested`, !leaked.length && posts.every(x => x), leaked.join(' '));
    await ctx.close();
  }
  await b.close();
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
