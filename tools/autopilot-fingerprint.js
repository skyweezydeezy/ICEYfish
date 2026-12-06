#!/usr/bin/env node
// Autopilot fingerprint: pods, matches, goldfish games and full pod logs with fixed seeds, as one hash.
// A change that is only for a seated person must leave it unchanged: run it on a checkout of the base commit and on yours.
//   node tools/autopilot-fingerprint.js <absolute repo root> <output file>     prints the deck names and the hash
//   add --jobs=N to use N processes (default: one per core, --jobs=1 = this process). Every pod / match / goldfish deck / log is a unit; results are joined in unit order, so the hash and the output file are
//   byte-identical to a single process (TOOL-REGRESS). --olog as before. --units=A-B runs only units A..B (pods, matches, goldfish decks, logs in that order): a test aid, the hash is not the fingerprint.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = process.argv[2];
if (!root || root.startsWith('-') || !path.isAbsolute(root) || !process.argv[3] || process.argv[3].startsWith('-')) {          // R14-01: a relative root, a leading flag or a missing output made junk files
  console.error('usage: node tools/autopilot-fingerprint.js <ABSOLUTE repo root> <output file> [--olog]\n  got root=' + JSON.stringify(root) + ' out=' + JSON.stringify(process.argv[3]) + ': the root must be an absolute path (and come first, before any flag), then the output file');
  process.exit(2);
}
const G = require(path.join(root, 'goldfish/static/sim.js'));
if (process.argv.includes('--olog') && G.setOracleLog) G.setOracleLog(true);          // the Oracle log on: the hash must not change (oracle events are not in turnSummary)
const fx = path.join(root, 'tests/fixtures');
const names = fs.readdirSync(fx).filter(f => f.endsWith('-loaded.json')).map(f => f.replace('-loaded.json', '')).filter(n => !/combo-pieces|punishers|locks|chosen/.test(n));
const P = names.map(n => { const r = JSON.parse(fs.readFileSync(path.join(fx, n + '-loaded.json'), 'utf8')); return { cards: r.cards, tokens: r.tokens, name: n, policy: {} }; });
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const jobsA = process.argv.find(a => a.startsWith('--jobs=')), os = require('os');
const JOBS = Math.max(1, jobsA ? parseInt(jobsA.split('=')[1], 10) || 1 : ((os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1));
// the units, in output order: each is a function returning its output line
const units = [];
for (let i = 0; i + 3 < P.length; i += 2) units.push(() => { const r = G.podMonteCarlo(P.slice(i, i + 4), O, 40, 100 + i); return ['pod', i, r.errors, r.wins.join('/'), r.none, r.life.map(v => v.toFixed(3)).join('/'), r.avgRound.toFixed(4), JSON.stringify(r.games)].join(' '); });
for (let i = 0; i + 1 < P.length; i++) units.push(() => { const r = G.matchMonteCarlo(P[i].cards, P[i].tokens, P[i + 1].cards, P[i + 1].tokens, O, 40, 7 + i); return ['match', i, r.errors, r.winA, r.winB, r.lifeA.toFixed(3), r.lifeB.toFixed(3), JSON.stringify(r.games)].join(' '); });
for (const p of P) units.push(() => { const d = G.buildDeck(p.cards, p.tokens); let s = ''; for (let k = 0; k < 25; k++) { const g = G.simulate(d, Object.assign({}, O, { turns: 12 }), 500 + k); s += [g.killTurn, g.damage, g.life, g.hand.length, g.battlefield.length, g.library.length].join(',') + ';'; } return 'gf ' + p.name + ' ' + s; });
// full pod logs for a few seeds
for (let k = 0; k < 6; k++) units.push(() => { const L = G.podLog(P.slice(k % 3, k % 3 + 4), O, 900 + k, k % 4); return 'log ' + k + ' ' + crypto.createHash('md5').update(JSON.stringify(L.lines)).digest('hex'); });
const ur = process.argv.map(a => /^--units=(\d+)-(\d+)$/.exec(a)).find(Boolean);          // --units=A-B: only units A..B (a debug / test aid: the hash is then NOT the full fingerprint)
if (ur) { units.splice(+ur[2] + 1); units.splice(0, +ur[1]); }
function finish(out) {
  console.log(names.join(','));
  console.log(crypto.createHash('md5').update(out.join('\n')).digest('hex'));
  fs.writeFileSync(process.argv[3], out.join('\n'));
  process.exit(0);
}
if (process.argv.includes('--worker')) {
  process.on('message', m => { if (m === 'end') process.exit(0); process.send({ u: m, r: units[m]() }); });
  process.send('ready');
} else if (JOBS <= 1) finish(units.map(u => u()));
else {
  const cp = require('child_process'), out = new Array(units.length); let next = 0, done = 0;
  for (let w = 0; w < Math.min(JOBS, units.length); w++) {
    const c = cp.fork(__filename, [...process.argv.slice(2), '--worker'], { env: process.env });
    const give = () => { if (next < units.length) c.send(next++); else c.send('end'); };
    c.on('message', m => { if (m === 'ready') return give(); out[m.u] = m.r; if (++done === units.length) finish(out); else give(); });
    c.on('exit', code => { if (code && done < units.length) { console.error('fingerprint worker exited ' + code); process.exit(2); } });
  }
}
