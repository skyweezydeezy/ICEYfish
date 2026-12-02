// Merge per-file covered byte intervals into a global segment partition per script; report per-file unique coverage and subset relations.
// usage: node cov-analyze.js <covdir> <outdir> [excludeRegexForContainers]
const fs = require('fs'), path = require('path');
const [covdir, outdir] = process.argv.slice(2);
const SRC = '/home/user/iceyfish/goldfish/static/';
const files = fs.readdirSync(covdir).filter(f => f.endsWith('.test.js.json')).sort();
const data = files.map(f => JSON.parse(fs.readFileSync(path.join(covdir, f), 'utf8')));
const scripts = [...new Set(data.flatMap(d => Object.keys(d.cov)))].filter(s => !s.startsWith('tools-engine/')).sort();
// global partition
const part = {};
for (const s of scripts) {
  const b = new Set([0]);
  for (const d of data) { const iv = d.cov[s]; if (iv) for (const x of iv) b.add(x); }
  const src = fs.readFileSync(SRC + s, 'utf8');
  const bounds = [...b].sort((x, y) => x - y); if (bounds[bounds.length - 1] < src.length) bounds.push(src.length);
  // weight = non-whitespace, non-comment-ish chars in the segment
  const w = new Float64Array(bounds.length - 1);
  for (let i = 0; i < bounds.length - 1; i++) { let n = 0; for (let k = bounds[i]; k < bounds[i + 1]; k++) { const c = src.charCodeAt(k); if (c > 32) n++; } w[i] = n; }
  const lineStarts = [0]; for (let k = 0; k < src.length; k++) if (src.charCodeAt(k) === 10) lineStarts.push(k + 1);
  part[s] = { bounds, w, lineStarts, src };
}
const lineOf = (s, off) => { const L = part[s].lineStarts; let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m] <= off) lo = m; else hi = m - 1; } return lo + 1; };
// bitsets: one concatenated index space over all scripts
let offset = 0; const base = {}; for (const s of scripts) { base[s] = offset; offset += part[s].w.length; }
const NSEG = offset, WORDS = Math.ceil(NSEG / 32);
const W = new Float64Array(NSEG); for (const s of scripts) W.set(part[s].w, base[s]);
const segScript = new Array(NSEG); for (const s of scripts) for (let i = 0; i < part[s].w.length; i++) segScript[base[s] + i] = s;
const bits = data.map(d => {
  const B = new Uint32Array(WORDS);
  for (const s of scripts) { const iv = d.cov[s]; if (!iv) continue; const bd = part[s].bounds;
    let j = 0; for (let k = 0; k < iv.length; k += 2) { const a = iv[k], e = iv[k + 1]; while (bd[j] < a) j++; for (let i = j; bd[i] < e && i < bd.length - 1; i++) { const g = base[s] + i; B[g >> 5] |= 1 << (g & 31); } } }
  return B;
});
const has = (B, g) => (B[g >>> 5] >>> (g & 31)) & 1;
const cnt = new Uint16Array(NSEG); for (const B of bits) for (let g = 0; g < NSEG; g++) if (has(B, g)) cnt[g]++;
const weight = B => { let t = 0; for (let g = 0; g < NSEG; g++) if (has(B, g)) t += W[g]; return t; };
let total = 0, covered = 0; for (let g = 0; g < NSEG; g++) { total += W[g]; if (cnt[g]) covered += W[g]; }
const perScript = scripts.map(s => { let t = 0, c = 0; for (let i = 0; i < part[s].w.length; i++) { t += part[s].w[i]; if (cnt[base[s] + i]) c += part[s].w[i]; } return [s, t, c]; });
// per file
const subset = (A, B) => { for (let i = 0; i < WORDS; i++) if ((A[i] & ~B[i]) !== 0) return false; return true; };
const rows = data.map((d, i) => {
  const B = bits[i]; let cov = 0, uniq = 0; const uniqLines = new Map();
  for (let g = 0; g < NSEG; g++) if (has(B, g)) { cov += W[g]; if (cnt[g] === 1 && W[g] > 0) { uniq += W[g]; const s = segScript[g]; const off = part[s].bounds[g - base[s]]; const k = s + ':' + lineOf(s, off); uniqLines.set(k, (uniqLines.get(k) || 0) + W[g]); } }
  return { f: d.f, secs: d.secs, sum: d.sum, cov, uniq, uniqLines: [...uniqLines.entries()].sort((a, b) => b[1] - a[1]) };
});
// smallest superset among other files
for (let i = 0; i < rows.length; i++) {
  if (rows[i].uniq > 0) continue;
  let best = null, bestW = Infinity;
  for (let j = 0; j < rows.length; j++) if (j !== i && subset(bits[i], bits[j]) && rows[j].cov < bestW) { best = rows[j].f; bestW = rows[j].cov; }
  rows[i].container = best; rows[i].containerCov = bestW;
}
// "unique against non-smoke files": coverage a file adds beyond the union of all other files
fs.mkdirSync(outdir, { recursive: true });
const out = ['file,covered_chars,unique_chars,unique_lines,seconds_cov_run,result,smallest_superset_file,superset_covered_chars,top_unique_lines'];
for (const r of rows.sort((a, b) => a.uniq - b.uniq || a.cov - b.cov)) out.push([r.f, r.cov, r.uniq, r.uniqLines.length, r.secs.toFixed(1), r.sum.replace(/,/g, ''), r.container || '', r.container ? r.containerCov : '', r.uniqLines.slice(0, 4).map(([k, v]) => k + '=' + v).join(' ')].join(','));
fs.writeFileSync(path.join(outdir, 'coverage-per-file.csv'), out.join('\n') + '\n');
console.log('segments', NSEG, 'total chars', total, 'covered', covered, (100 * covered / total).toFixed(1) + '%');
for (const [s, t, c] of perScript) console.log('  ', s, t, c, (100 * c / t).toFixed(1) + '%');
console.log('files', rows.length, 'with zero unique', rows.filter(r => r.uniq === 0).length, 'with a superset', rows.filter(r => r.container).length);
// save bitsets for group/greedy analysis
fs.writeFileSync(path.join(outdir, 'bits.json'), JSON.stringify({ files: data.map(d => d.f), NSEG, W: Array.from(W), bits: bits.map(B => Buffer.from(B.buffer).toString('base64')) }));
