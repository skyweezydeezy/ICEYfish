#!/usr/bin/env node
// A/B of a deck's guide plan (goldfish/static/data/plans/<stem>.json) against the same deck without it.
//   node tools/plan-ab.js <stem> [--games=2000] [--duels=200] [--turns=12] [--standard=second-draw]
// Goldfish: kill turn over --games seeds (on the draw, 40 life, same options as the Duel); Duel: --duels 1v1 Commander games against one fixed standard
// opponent (seat 0 = this deck, alternating who goes first), same seeds both ways. The baseline plays with ISF_NO_PLAN=1. Prints one JSON line per side and a table.
const { spawnSync, spawn } = require('child_process');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const stem = process.argv[2], GAMES = +arg('games', 2000), DUELS = +arg('duels', 200), TURNS = +arg('turns', 12), STD = arg('standard', 'second-draw');
if (!stem || stem.startsWith('--')) { console.error('usage: node tools/plan-ab.js <deck stem> [--games=N] [--duels=N]'); process.exit(2); }

if (process.argv.includes('--side')) {
  const F = require('./lib/fastest.js'), L = F.loadDecks([stem, STD === stem ? 'dead-ringers' : STD]);
  const A = L.decks.find(d => d.file === stem + '.txt'), B = L.decks.find(d => d.file !== A.file);
  const kills = [], q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
  for (let s = 1; s <= GAMES; s++) { const k = F.goldfishKill(A, s, TURNS); kills.push(k == null ? TURNS + 1 : k); }
  let wins = 0, played = 0; const wt = [];
  for (let s = 1; s <= DUELS; s++) { let r; try { r = F.playDuel(A, B, s, s % 2); } catch (e) { continue; } played++; if (r.winner === 0) { wins++; wt.push(r.turn); } }
  const by = n => +(100 * kills.filter(k => k <= n).length / kills.length).toFixed(1);
  console.log(JSON.stringify({ plan: !process.env.ISF_NO_PLAN && !!A.d.policy && !!A.d.policy.plan, games: GAMES, medianKill: q(kills, 0.5), meanKill: +(kills.reduce((a, b) => a + b, 0) / kills.length).toFixed(2), by4: by(4), by5: by(5), by6: by(6), by7: by(7), duels: played, duelWinPct: +(100 * wins / Math.max(1, played)).toFixed(1), duelMedianWinTurn: q(wt, 0.5), opponent: B.file }));
  process.exit(0);
}
const run = noPlan => new Promise(res => { const c = spawn(process.execPath, [__filename, stem, '--side', `--games=${GAMES}`, `--duels=${DUELS}`, `--turns=${TURNS}`, `--standard=${STD}`], { env: Object.assign({}, process.env, noPlan ? { ISF_NO_PLAN: '1' } : {}) }); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o.trim().split('\n').pop()))); });
Promise.all([run(true), run(false)]).then(([base, plan]) => {
  console.log(JSON.stringify({ stem, base, plan }));
  const row = (n, b, p) => `${n.padEnd(22)}${String(b).padStart(10)}${String(p).padStart(10)}`;
  console.log(row('', 'baseline', 'plan') + '\n' + [['median kill turn', 'medianKill'], ['mean kill turn (cap ' + (TURNS + 1) + ')', 'meanKill'], ['% kill by T4', 'by4'], ['% kill by T5', 'by5'], ['% kill by T6', 'by6'], ['% kill by T7', 'by7'], ['duel win %', 'duelWinPct'], ['duel median win turn', 'duelMedianWinTurn']].map(([n, k]) => row(n, base[k], plan[k])).join('\n'));
  if (!plan.plan) console.log('NOTE: no plan file was loaded for ' + stem);
});
