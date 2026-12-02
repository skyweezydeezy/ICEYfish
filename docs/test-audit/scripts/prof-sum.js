// Summarise prof.jsonl: per test file, ms in engine load, JSON parse, buildDeck, full games, other engine calls, and the rest.
const fs = require('fs');
const lines = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => JSON.parse(l));
const GAMES = /^(sim\.(simulate|playMatch|playPod|monteCarlo|matchMonteCarlo|podMonteCarlo|monteCarloPart|matchMonteCarloPart|podMonteCarloPart|comparePolicies|comparePoliciesPart|podTurn|playTurn|newPod)|tune\.|compare\.|suggest\.|winseeds\.)/;
const by = {};
for (const s of lines) {   // children (spawned node processes) are added to the file named by argv[1]
  const r = by[s.file] || (by[s.file] = { file: s.file, total: 0, procs: 0, load: 0, parse: 0, build: 0, games: 0, other: 0, top: {} });
  r.procs++; if (r.procs === 1) r.total = s.total;
  r.load += Object.values(s.load).reduce((a, b) => a + b, 0); r.parse += s.parseBigMs;
  for (const k in s.fn) {
    const v = s.fn[k].ms;
    if (k === 'sim.buildDeck') r.build += v; else if (GAMES.test(k)) r.games += v; else r.other += v;
    r.top[k] = (r.top[k] || 0) + v;
  }
}
const rows = Object.values(by).map(r => Object.assign(r, { rest: r.total - r.load - r.parse - r.build - r.games - r.other }));
const tot = k => rows.reduce((s, r) => s + r[k], 0) / 1000;
console.log('files', rows.length, 'sum total s', tot('total').toFixed(0), 'load', tot('load').toFixed(0), 'parse', tot('parse').toFixed(0), 'buildDeck', tot('build').toFixed(0), 'games', tot('games').toFixed(0), 'other engine', tot('other').toFixed(0), 'rest', tot('rest').toFixed(0));
const out = ['file,total_s,procs,load_s,json_parse_s,buildDeck_s,games_s,other_engine_s,rest_s,top_calls'];
rows.sort((a, b) => b.total - a.total);
for (const r of rows) out.push([r.file, (r.total / 1000).toFixed(2), r.procs, (r.load / 1000).toFixed(2), (r.parse / 1000).toFixed(2), (r.build / 1000).toFixed(2), (r.games / 1000).toFixed(2), (r.other / 1000).toFixed(2), (r.rest / 1000).toFixed(2),
  Object.entries(r.top).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + '=' + (v / 1000).toFixed(1)).join(' ')].join(','));
fs.writeFileSync(process.argv[3], out.join('\n') + '\n');
