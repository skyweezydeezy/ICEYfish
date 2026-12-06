#!/usr/bin/env node
// A fake `gh api` for tests/engine/ship.test.js: answers tools/ship.sh's REST calls from a scenario file, no network.
// FAKE_SCENARIO = JSON file, FAKE_STATE = directory (call counters + calls.log). Not a general gh.
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2); if (a.shift() !== 'api') { console.error('fake gh: only api'); process.exit(1); }
let method = 'GET'; const fields = {}; let url = '';
for (let i = 0; i < a.length; i++) { if (a[i] === '-X') method = a[++i]; else if (a[i] === '-f' || a[i] === '-F') { const [k, ...v] = a[++i].split('='); fields[k] = v.join('='); } else if (a[i] === '-H') i++; else url = a[i]; }
const S = JSON.parse(fs.readFileSync(process.env.FAKE_SCENARIO, 'utf8')), dir = process.env.FAKE_STATE;
fs.appendFileSync(path.join(dir, 'calls.log'), method + ' ' + url + (Object.keys(fields).length ? ' ' + JSON.stringify(fields) : '') + '\n');
const count = k => { const f = path.join(dir, 'n-' + k); const n = (fs.existsSync(f) ? +fs.readFileSync(f, 'utf8') : 0) + 1; fs.writeFileSync(f, String(n)); return n; };
const seq = (arr, k) => arr[Math.min(count(k) - 1, arr.length - 1)];
const out = x => { process.stdout.write(typeof x === 'string' ? x : JSON.stringify(x)); process.exit(0); };
const err = (m) => { console.error(m); process.exit(1); };
const R = 'repos/skyweezydeezy/ICEYfish', p = url.split('?')[0];
if (method === 'GET' && p === R) out({ default_branch: S.live });
else if (method === 'GET' && p === R + '/pulls/7') {
  const pr = JSON.parse(JSON.stringify(seq(S.pr, 'pr')));          // S.headRemote = a bare repo: the PR's head sha follows its branch, as GitHub's does after a push
  if (S.headRemote) pr.head.sha = require('child_process').execFileSync('git', ['--git-dir', S.headRemote, 'rev-parse', pr.head.ref], { encoding: 'utf8' }).trim();
  out(pr);
}
else if (p.startsWith(R + '/compare/')) out({ behind_by: S.behind || 0, status: S.behind ? 'diverged' : 'ahead' });
else if (p === R + '/contents/goldfish/static/version.js') out(fs.readFileSync(path.join(__dirname, 'version.js'), 'utf8').replace(/412/, String(S.liveVersion)));
else if (p === R + '/contents/goldfish/static/whatsnew.json') out(fs.readFileSync(path.join(__dirname, 'whatsnew.json'), 'utf8'));
else if (/\/commits\/[^/]+\/check-runs$/.test(p)) out({ check_runs: seq(S.engine, 'engine') });
else if (method === 'POST' && p === R + '/pulls/7/ccr/ready_for_review') out({});
else if (method === 'PUT' && p === R + '/pulls/7/merge') { if (S.mergeError) err(S.mergeError); out({ merged: true, sha: S.mergeSha }); }
else if (p === R + '/actions/workflows/pages.yml/runs') out({ workflow_runs: seq(S.deploy, 'deploy') });
else if (p === R + '/commits') out(seq(S.commits, 'commits'));
else err('fake gh: unexpected ' + method + ' ' + url);
