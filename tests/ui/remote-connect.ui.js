// Browser test: how "Play a friend" connects (remote.js), same Wi-Fi only. The game's own WebRTC connection is made with no ice servers
// at all (host candidates: the local network), so no STUN or relay server is contacted for it; a public STUN server is asked once, for
// the device's public address, which is what finds the Wi-Fi (Nearby). Every RTCPeerConnection the page makes is recorded to show it.
// No way through (both devices' addresses taken out): neither device says "Connecting…" for ever; both say the Wi-Fi did not work.
// The meeting point is the local mock broker. Needs playwright, the :8800 server and Scryfall.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const mockBroker = require('../fixtures/mock-broker');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deck = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');

(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = [], broker = mockBroker();
  const device = async label => {
    const ctx = await b.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
    await ctx.addInitScript(() => { localStorage.setItem('isf_sound', JSON.stringify({ bg: false, sfx: false, music: false })); });
    // every connection the page makes is recorded with its ice servers; with window.__blind the local description has no addresses in it
    await ctx.addInitScript(() => {
      window.__pcs = [];
      const Real = window.RTCPeerConnection;
      window.RTCPeerConnection = function (cfg) { window.__pcs.push(JSON.stringify((cfg && cfg.iceServers) || [])); return new Real(cfg); };
      window.RTCPeerConnection.prototype = Real.prototype;
      const d = Object.getOwnPropertyDescriptor(Real.prototype, 'localDescription');
      Object.defineProperty(Real.prototype, 'localDescription', { get() { const v = d.get.call(this); return window.__blind && v ? { type: v.type, sdp: v.sdp.split(/\r?\n/).filter(l => !/^a=candidate/.test(l)).join('\r\n') } : v; } });
    });
    await ctx.routeWebSocket(/broker\.(hivemq\.com|emqx\.io)/, ws => broker.attach(ws, label));
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      try {
        const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(label + ': ' + e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.evaluate(t => { document.querySelector('#deckText').value = t; document.querySelector('#loadDeck').click(); }, deck);
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
    await p.evaluate(() => { const R = window.__isfRemote; R.state.failAfter = 3000; if (window.Dice) window.Dice.rollInto = null; });
    return p;
  };
  const W = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 30000, polling: 200 });
  const duel = async (p, name, address) => {
    await p.evaluate(a => { window.__isfRemote.address = a; }, address);          // null: ask the STUN server (there is none to be reached from here)
    await p.click('[data-tab=duel]'); await p.fill('#tab-duel .rm-name', name); await p.check('#tab-duel .rm-tick');
  };

  // ---- the STUN server is asked for the public address, and only for that
  const C = await device('C');
  await duel(C, 'Cy', null);
  await W(C, () => /Could not work out which Wi-Fi/.test(document.querySelector('#tab-duel .rm-nearstat').textContent), null, 40000);
  const cfg = await C.evaluate(() => window.__pcs);
  const stun = cfg.map(x => JSON.parse(x)).flat().flatMap(s => [].concat(s.urls));
  check('as shipped, Nearby asks public STUN servers for the device\'s public address: stun: URIs only, no TURN, no login', stun.length > 0 && stun.every(u => /^stun:/.test(u)) && cfg.every(x => !/username|credential|turn/.test(x)), stun.join(', '));
  check('...and without it the list says it could not work out which Wi-Fi this is, with no room name to fall back on', !/room/i.test(await C.$eval('#tab-duel .rm-near', e => e.textContent)));
  check('...and the list of what is shared (version 6) has no relay line and says what STUN is asked', await C.evaluate(() => { const R = window.__isfRemote; return R.DISCLOSURE_VERSION === 6 && !R.DISCLOSURE.some(t => /relay/i.test(t)) && R.DISCLOSURE.some(t => /STUN server for its public IP address/.test(t)); }));
  await C.context().close();

  // ---- the game's connection: no ice servers at all
  const [A, B] = [await device('A'), await device('B')];
  await duel(A, 'Alex', 'wifi-1'); await duel(B, 'Sam', 'wifi-1');
  await Promise.all([A, B].map(p => W(p, () => document.querySelectorAll('#tab-duel .rm-peerlist li').length === 1)));
  await A.evaluate(() => { document.querySelector('#tab-duel .rm-ask').click(); });
  await W(B, () => !!document.querySelector('#tab-duel .rm-yes'));
  await B.evaluate(() => { document.querySelector('#tab-duel .rm-yes').click(); });
  await Promise.all([A, B].map(p => W(p, () => window.__isfRemote.connected() && window.__isfRemote.state.game, null, 40000)));
  const links = [await A.evaluate(() => window.__pcs), await B.evaluate(() => window.__pcs)];
  check('the game\'s connection is made with no ice servers on both devices: no STUN, no TURN, only the local network', links.every(l => l.length >= 1 && l.every(x => x === '[]')), JSON.stringify(links));
  const cands = await A.evaluate(() => { const L = window.__isfRemote.state.link; return L.pc.localDescription.sdp.match(/a=candidate:[^\n]*/g) || []; });
  check('...so every address it offered is a local one (host), none from a STUN server', cands.length > 0 && cands.every(c => / typ host/.test(c)), cands.length + ' candidates');
  await A.context().close(); await B.context().close();

  // ---- no way through: both descriptions without addresses
  const [D, E] = [await device('D'), await device('E')];
  for (const p of [D, E]) await p.evaluate(() => { window.__blind = true; });
  await duel(D, 'Dana', 'wifi-2'); await duel(E, 'Eli', 'wifi-2');
  await Promise.all([D, E].map(p => W(p, () => document.querySelectorAll('#tab-duel .rm-peerlist li').length === 1)));
  await D.evaluate(() => { document.querySelector('#tab-duel .rm-ask').click(); });
  await W(E, () => !!document.querySelector('#tab-duel .rm-yes'));
  await E.evaluate(() => { document.querySelector('#tab-duel .rm-yes').click(); });
  const said = p => W(p, () => /Couldn't connect over the Wi-Fi/.test(document.querySelector('#tab-duel .rm-status').textContent), null, 30000).then(() => true, () => false);
  const [sd, se] = await Promise.all([said(D), said(E)]);
  const msg = await D.$eval('#tab-duel .rm-status', e => e.textContent);
  check('no way through: the device that asked is told it could not connect over the Wi-Fi, not "Connecting…" for ever', sd, msg.slice(0, 160));
  check('...in plain words, with what to try, and with no mention of a relay, a code or another network', /same Wi-Fi/.test(msg) && !/relay|code|room|different network/i.test(msg), msg);
  check('the friend\'s device says so too', se);
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(`\n${pass} passed, ${fail + 1} failed`); process.exit(1); });
