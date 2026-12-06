// The live (default) branch as a git ref, for tools that compare against "live" (regress.js, tests/run.js --changed, merge-batch.js).
// Order: env LIVE_REF; refs/remotes/origin/HEAD; origin's default branch from `git ls-remote --symref`; origin/main; main.
const cp = require('child_process');
const git = (cwd, args) => { const r = cp.spawnSync('git', args, { cwd, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
function liveRef(cwd) {
  if (process.env.LIVE_REF) return process.env.LIVE_REF;
  const sym = git(cwd, ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD']);
  if (sym) return sym;
  const ls = git(cwd, ['ls-remote', '--symref', 'origin', 'HEAD']);
  const m = ls && /ref: refs\/heads\/(\S+)\s+HEAD/.exec(ls);
  if (m && git(cwd, ['rev-parse', '--verify', '-q', 'refs/remotes/origin/' + m[1]])) return 'origin/' + m[1];
  for (const r of ['origin/main', 'main', 'origin/master', 'master']) if (git(cwd, ['rev-parse', '--verify', '-q', r])) return r;
  return null;
}
module.exports = { liveRef, git };
