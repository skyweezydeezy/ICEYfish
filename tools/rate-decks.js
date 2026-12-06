#!/usr/bin/env node
// Deck ratings for the Mini games (Ladder order, Tournament seeds): every built-in deck plays every other one head to head in the Commander Duel
// (tools/lib/fastest.js DUEL_OPTS, the same game the app's "Watch" replays play), half the games on the play and half on the draw, and a
// Bradley-Terry model fitted to all the results gives each deck one rating on the Elo scale (1500 = the average built-in deck; +100 = wins about
// 64% against an average deck). A game with no winner after 25 rounds counts half a win to each side.
//
//   node tools/rate-decks.js                    full round robin (69 decks: 2,346 pairings), 12 games a pairing, 4 processes; about 10 minutes
//   node tools/rate-decks.js --games=20         more games a pairing (more precise, slower)
//   node tools/rate-decks.js --only=new-deck    play only the pairings that involve these decks (comma list of stems), keep every other stored
//                                               result, and fit again: the way to rate a deck that was just added (or whose list changed)
//   node tools/rate-decks.js --missing          play only the pairings with no stored result (every new deck against the field)
//   node tools/rate-decks.js --fit              no games: fit the stored results again
//   node tools/rate-decks.js --deck=path/to/new.txt   rate a deck that is not in decks/index.json yet (a path to a .txt, or a stem; comma list): it plays the field
//                                               like --only. Add --pairs=<file> --out=<file> to keep a scratch run out of the stored results.
//
// Writes goldfish/static/decks/ratings.json (what the app reads) and goldfish/static/decks/ratings-pairs.json (every pairing's results, kept so a
// new deck needs only its own games). Results depend on the engine: after a big engine change, run the full round robin again.
'use strict';
const path = require('path'), fs = require('fs'), { fork } = require('child_process');
const F = require('./lib/fastest.js'), DF = require('./lib/deck-files.js');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const OUT = arg('out', '') ? path.resolve(arg('out')) : path.join(F.DECKS, 'ratings.json'), PAIRS = arg('pairs', '') ? path.resolve(arg('pairs')) : path.join(F.DECKS, 'ratings-pairs.json');
const EXTRA = { deck: arg('deck', ''), only: '' };
const flag = k => process.argv.includes('--' + k);
const stem = f => f.replace(/\.txt$/, '');
const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;

// ---- a worker: plays the pairings it is sent and returns [winsA, winsB, draws] for each (A = the first stem of the key) ----
if (process.env.ISF_RATE_WORKER) {
  process.on('message', ({ pairs, games, stems }) => {
    const { decks } = F.loadDecks(stems, EXTRA), by = new Map(decks.map(d => [stem(d.file), d])), out = {};
    let done = 0;
    for (const k of pairs) {
      const [a, b] = k.split('|'), A = by.get(a), B = by.get(b), r = [0, 0, 0];
      for (let i = 0; i < games; i++) {
        const seed = (hash(k) + i * 7919) >>> 0, first = i % 2;          // the seed comes from the pairing, so a re-run gives the same games
        let w = null;
        try { w = F.playDuel(A, B, seed, first).winner; } catch (e) { w = null; }          // an engine error counts as no winner, like a timeout
        if (w === 0) r[0]++; else if (w === 1) r[1]++; else r[2]++;
      }
      out[k] = r; done++;
      if (done % 20 === 0) process.send({ progress: done });
    }
    process.send({ out });
  });
  return;
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---- the fit: Bradley-Terry by minorization-maximization, one virtual draw against an average deck as a prior (a deck that never wins still gets a number) ----
function fit(stems, pairs) {
  const n = stems.length, ix = new Map(stems.map((s, i) => [s, i])), W = new Array(n).fill(0), N = [], G = new Array(n).fill(0), rec = stems.map(() => ({ w: 0, l: 0, d: 0 }));
  for (let i = 0; i < n; i++) N.push(new Array(n).fill(0));
  for (const [k, r] of Object.entries(pairs)) {
    const [a, b] = k.split('|'); if (!ix.has(a) || !ix.has(b)) continue;
    const i = ix.get(a), j = ix.get(b), t = r[0] + r[1] + r[2];
    W[i] += r[0] + r[2] / 2; W[j] += r[1] + r[2] / 2; N[i][j] += t; N[j][i] += t; G[i] += t; G[j] += t;
    rec[i].w += r[0]; rec[i].l += r[1]; rec[i].d += r[2]; rec[j].w += r[1]; rec[j].l += r[0]; rec[j].d += r[2];
  }
  let p = new Array(n).fill(1);
  for (let it = 0; it < 2000; it++) {
    const q = p.map((pi, i) => { let den = 1 / (pi + 1); for (let j = 0; j < n; j++) if (N[i][j]) den += N[i][j] / (pi + p[j]); return (W[i] + 0.5) / den; });          // + the prior: 1 game, half won, against strength 1
    const gm = Math.exp(q.reduce((t, v) => t + Math.log(v), 0) / n), nq = q.map(v => v / gm);
    const diff = Math.max(...nq.map((v, i) => Math.abs(Math.log(v) - Math.log(p[i]))));
    p = nq; if (diff < 1e-9) break;
  }
  return stems.map((s, i) => ({ stem: s, elo: Math.round(1500 + 400 * Math.log10(p[i])), games: G[i], wins: rec[i].w, losses: rec[i].l, draws: rec[i].d }));
}

async function main() {
  const index = JSON.parse(fs.readFileSync(path.join(F.DECKS, 'index.json'), 'utf8')), all = DF.withExtras(F.DECKS, index.decks, EXTRA);
  const stems = all.map(d => stem(d.file)), games = Math.max(2, +arg('games', 12));
  const stored = fs.existsSync(PAIRS) ? JSON.parse(fs.readFileSync(PAIRS, 'utf8')) : { games, pairs: {} };
  const only = arg('only', '') || EXTRA.deck ? DF.csv(arg('only', '')).concat(DF.csv(EXTRA.deck).map(DF.stemOf)).map(stem) : null;
  for (const s of only || []) if (!stems.includes(s)) throw new Error('not a built-in deck: ' + s);
  const todo = [];
  if (!flag('fit')) for (let i = 0; i < stems.length; i++) for (let j = i + 1; j < stems.length; j++) {
    const k = key(stems[i], stems[j]);
    if (only ? (only.includes(stems[i]) || only.includes(stems[j])) : flag('missing') ? !stored.pairs[k] : true) todo.push(k);
  }
  const t0 = Date.now(), shards = Math.max(1, Math.min(+arg('shards', require('os').cpus().length) || 1, todo.length || 1));
  if (todo.length) {
    console.log(`${todo.length} pairings × ${games} games in ${shards} processes…`);
    let done = 0;
    const parts = await Promise.all(Array.from({ length: shards }, (_, s) => new Promise((res, rej) => {
      const mine = todo.filter((_, i) => i % shards === s), need = [...new Set(mine.flatMap(k => k.split('|')))];
      const w = fork(__filename, process.argv.slice(2), { env: Object.assign({}, process.env, { ISF_RATE_WORKER: '1' }) });
      w.on('message', m => { if (m.progress) { done += 20; if (done % 200 === 0) process.stdout.write(`  ${done}/${todo.length} pairings, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`); } if (m.out) { res(m.out); w.kill(); } });
      w.on('error', rej); w.on('exit', c => { if (c) rej(new Error('worker exit ' + c)); });
      w.send({ pairs: mine, games, stems: need });
    })));
    if (!only && !flag('missing')) stored.pairs = {};          // a full run replaces every stored result
    for (const p of parts) Object.assign(stored.pairs, p);
    stored.games = games;
  }
  for (const k of Object.keys(stored.pairs)) { const [a, b] = k.split('|'); if (!stems.includes(a) || !stems.includes(b)) delete stored.pairs[k]; }          // a deck that left the built-ins
  stored.version = F.version(); stored.updated = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(PAIRS, JSON.stringify(stored) + '\n');
  const missing = stems.filter(s => !Object.keys(stored.pairs).some(k => k.split('|').includes(s)));
  const rated = fit(stems.filter(s => !missing.includes(s)), stored.pairs).sort((a, b) => b.elo - a.elo);
  rated.forEach((r, i) => { r.rank = i + 1; });
  const out = { about: 'Deck ratings (Elo scale, 1500 = the average built-in deck) from a head-to-head round robin in the Commander Duel. Rebuild with: node tools/rate-decks.js', version: stored.version, updated: stored.updated, gamesPerPair: stored.games, decks: {} };
  for (const r of rated) out.decks[r.stem + '.txt'] = { rating: r.elo, rank: r.rank, games: r.games, wins: r.wins, losses: r.losses, draws: r.draws };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`Rated ${rated.length} decks in ${((Date.now() - t0) / 1000).toFixed(0)} s` + (missing.length ? `; not rated yet (no games): ${missing.join(', ')}` : ''));
  rated.slice(0, 5).concat(rated.slice(-5)).forEach(r => console.log(`  #${r.rank} ${r.elo} ${r.stem} (${r.wins}-${r.losses}-${r.draws})`));
}
module.exports = { fit };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
