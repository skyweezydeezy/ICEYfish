// Logs every Scryfall request a UI test makes (wraps fetch after the cache preload has wrapped it), and the test's wall time.
'use strict';
const fs = require('fs'), path = require('path');
const file = path.basename(process.argv[1] || '?'), t0 = Date.now(), seen = { n: 0, hosts: {}, kinds: {} };
setImmediate(() => {
  if (typeof globalThis.fetch !== 'function') return;
  const inner = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : (input && input.url) || String(input);
    try { const u = new URL(url); if (/scryfall/.test(u.hostname)) { seen.n++; seen.hosts[u.hostname] = (seen.hosts[u.hostname] || 0) + 1; const k = u.pathname.split('/').slice(0, 3).join('/'); seen.kinds[k] = (seen.kinds[k] || 0) + 1; } } catch (e) {}
    return inner(input, init);
  };
});
process.on('exit', code => { try { fs.appendFileSync(process.env.SCRY_LOG || '/tmp/scry.jsonl', JSON.stringify({ file, code, secs: (Date.now() - t0) / 1000, scry: seen }) + '\n'); } catch (e) {} });
