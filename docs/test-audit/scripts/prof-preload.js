// --require preload: splits a test file's time into engine load, set-data JSON parse, and outermost calls into the engine modules.
'use strict';
const Module = require('module'), fs = require('fs'), path = require('path');
const T0 = process.hrtime.bigint(), ms = () => Number(process.hrtime.bigint() - T0) / 1e6;
const stat = { file: path.basename(process.argv[1] || '?'), pid: process.pid, load: {}, parseBigMs: 0, parseBigN: 0, readMs: 0, readSetsN: 0, fn: {} };
let depth = 0;
const WRAP = /goldfish[\/\\]static[\/\\](sim|tune|compare|profile|decide|versus|choices|combos|suggest|source|insights|winseeds|puzzle-core)\.js$/;
const wrapped = new WeakSet();
function wrapExports(mod, name) {
  const ex = mod.exports; if (!ex || typeof ex !== 'object' || wrapped.has(ex)) return; wrapped.add(ex);
  for (const k of Object.keys(ex)) {
    const f = ex[k]; if (typeof f !== 'function' || /^[A-Z]/.test(k)) continue;
    const w = function (...a) {
      if (depth > 0) return f.apply(this, a);
      depth++; const t = process.hrtime.bigint();
      try { return f.apply(this, a); }
      finally { depth--; const d = Number(process.hrtime.bigint() - t) / 1e6, key = name + '.' + k, s = stat.fn[key] || (stat.fn[key] = { n: 0, ms: 0 }); s.n++; s.ms += d; }
    };
    Object.assign(w, f); try { Object.defineProperty(w, 'length', { value: f.length }); } catch (e) {}
    ex[k] = w;
  }
}
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  let fn = null; try { fn = Module._resolveFilename(request, parent, isMain); } catch (e) {}
  const m = fn && WRAP.exec(fn), fresh = m && !Module._cache[fn];
  const t = process.hrtime.bigint();
  const r = origLoad.apply(this, arguments);
  if (m && fresh) { const d = Number(process.hrtime.bigint() - t) / 1e6; stat.load[m[1]] = (stat.load[m[1]] || 0) + d; wrapExports(Module._cache[fn], m[1]); }
  return r;
};
const oParse = JSON.parse;
JSON.parse = function (s, rv) { if (typeof s === 'string' && s.length > 5000) { const t = process.hrtime.bigint(); try { return oParse.call(this, s, rv); } finally { stat.parseBigMs += Number(process.hrtime.bigint() - t) / 1e6; stat.parseBigN++; } } return oParse.call(this, s, rv); };
const oRead = fs.readFileSync;
fs.readFileSync = function (p) { const t = process.hrtime.bigint(); try { return oRead.apply(this, arguments); } finally { stat.readMs += Number(process.hrtime.bigint() - t) / 1e6; if (/data[\/\\]sets[\/\\]/.test(String(p))) stat.readSetsN++; } };
process.on('exit', code => {
  stat.total = ms(); stat.code = code;
  try { fs.appendFileSync(process.env.PROF_OUT || '/tmp/prof.jsonl', JSON.stringify(stat) + '\n'); } catch (e) {}
});
