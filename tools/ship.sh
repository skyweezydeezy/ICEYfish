#!/usr/bin/env bash
# ship.sh: take one pull request live. Usage: tools/ship.sh <PR number> [--whatsnew "line" ...] [--dry-run] [--method merge|squash|rebase]
#   a) read the PR; refuse unless the live branch is an ancestor of its head (prints the merge command to run)
#   b) with --whatsnew: add the entry at the top of goldfish/static/whatsnew.json (v = live version + 1; every --whatsnew is one line of the
#      same entry), commit and push it to the PR's head branch; refuse when an entry with that v exists
#   c) wait until the check named exactly "engine" has completed and succeeded on the head SHA (a cancelled or skipped run is not green)
#   d) mark the PR ready if it is a draft, then merge it (PUT .../merge with sha=<head>)
#   e) wait for the "Deploy to GitHub Pages" run of that merge and print "Version N", or FAILED with the run URL
# Exit: 0 live, 1 failed, 2 refused (nothing was changed). --dry-run does the reading (a, and the engine state), prints what b to e would do, changes nothing.
# REST only (gh api); no gh pr / GraphQL. Everything goes to stdout and stdin is never read, so it runs fine under run_in_background.
# Env: GITHUB_REPOSITORY (default skyweezydeezy/ICEYfish), SHIP_POLL seconds between polls (20), SHIP_TIMEOUT seconds to wait for engine / deploy (3600),
#      SHIP_GRACE seconds a cancelled or skipped engine may stay the latest result before failing (180). Logic lives in tools/lib/ship-logic.js (tested offline).
set -u
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(dirname "$HERE"); LOGIC="$HERE/lib/ship-logic.js"
REPO="${GITHUB_REPOSITORY:-skyweezydeezy/ICEYfish}"; POLL="${SHIP_POLL:-20}"; TIMEOUT="${SHIP_TIMEOUT:-3600}"; GRACE="${SHIP_GRACE:-180}"
PR=""; DRY=0; METHOD=merge; LINES=()
while [ $# -gt 0 ]; do
  case "$1" in
    --whatsnew) [ $# -ge 2 ] || { echo "--whatsnew needs a line"; exit 2; }; LINES+=("$2"); shift 2;;
    --dry-run) DRY=1; shift;;
    --method) [ $# -ge 2 ] || { echo "--method needs a value"; exit 2; }; METHOD="$2"; shift 2;;
    -h|--help) sed -n 2,13p "$0"; exit 0;;
    -*) echo "unknown option $1"; exit 2;;
    *) [ -z "$PR" ] && PR="$1" || { echo "one PR number only"; exit 2; }; shift;;
  esac
done
case "$PR" in ''|*[!0-9]*) echo "usage: tools/ship.sh <PR number> [--whatsnew \"line\" ...] [--dry-run]"; exit 2;; esac
case "$METHOD" in merge|squash|rebase) ;; *) echo "--method must be merge, squash or rebase"; exit 2;; esac
WORK=$(mktemp -d); trap 'git -C "$ROOT" worktree remove --force "$WORK/wt" >/dev/null 2>&1; rm -rf "$WORK"' EXIT
log()    { printf '%s %s\n' "$(date -u +%H:%M:%SZ)" "$*"; }
refuse() { log "REFUSED: $*"; exit 2; }
fail()   { log "FAILED: $*"; exit 1; }
api()    { local n=0 out rc; while :; do out=$(gh api "$@" 2>"$WORK/err" </dev/null); rc=$?; [ $rc -eq 0 ] && { printf '%s' "$out"; return 0; }; n=$((n+1)); [ $n -ge 3 ] && { printf '%s' "$out"; cat "$WORK/err" >&2; return $rc; }; sleep "$POLL"; done; }
get()    { node "$LOGIC" get "$1"; }          # JSON on stdin
cd "$ROOT" || exit 2
[ "$DRY" = 1 ] && log "DRY RUN: nothing will be changed"

# a) the PR and the live branch
pr=$(api "repos/$REPO/pulls/$PR") || refuse "cannot read PR #$PR"
state=$(printf %s "$pr" | get state); head_ref=$(printf %s "$pr" | get head.ref); head_sha=$(printf %s "$pr" | get head.sha)
base_ref=$(printf %s "$pr" | get base.ref); head_repo=$(printf %s "$pr" | get head.repo.full_name); draft=$(printf %s "$pr" | get draft)
[ "$state" = open ] || refuse "PR #$PR is $state"
[ "$head_repo" = "$(printf %s "$pr" | get base.repo.full_name)" ] || refuse "PR #$PR comes from a fork ($head_repo); its branch cannot be pushed from here"
live=$(api "repos/$REPO" | get default_branch); [ -n "$live" ] || refuse "cannot read the live branch"
[ "$base_ref" = "$live" ] || refuse "PR #$PR targets $base_ref, not the live branch $live"
cmp=$(api "repos/$REPO/compare/$live...$head_sha") || refuse "cannot compare $live with $head_ref"
behind=$(printf %s "$cmp" | get behind_by)
if [ "$behind" != 0 ]; then
  log "$live is not an ancestor of $head_ref ($behind commits behind). Run, then ship again:"
  log "  git fetch origin && git checkout $head_ref && git merge origin/$live && git push origin $head_ref"
  exit 2
fi
live_v=$(api -H "Accept: application/vnd.github.raw" "repos/$REPO/contents/goldfish/static/version.js?ref=$live" | node "$LOGIC" version) || refuse "cannot read version.js on $live"
next=$((live_v + 1))
log "PR #$PR $head_ref @ ${head_sha:0:10} -> $live (live is Version $live_v, this ships as Version $next)"

# b) the What's new entry
if [ ${#LINES[@]} -gt 0 ]; then
  if [ "$DRY" = 1 ]; then
    api -H "Accept: application/vnd.github.raw" "repos/$REPO/contents/goldfish/static/whatsnew.json?ref=$head_sha" > "$WORK/wn.json" || refuse "cannot read whatsnew.json on $head_ref"
    node "$LOGIC" add-entry "$WORK/wn.json" "$next" "${LINES[@]}"; rc=$?
    [ $rc -eq 3 ] && refuse "whatsnew.json already has an entry with v=$next"; [ $rc -eq 0 ] || refuse "cannot add the entry"
    log "would add and push to $head_ref: $(sed -n '/"entries"/{n;p;}' "$WORK/wn.json" | sed 's/^ *//')"
  else
    git fetch -q origin "$head_ref" || fail "git fetch of $head_ref failed"
    [ "$(git rev-parse FETCH_HEAD)" = "$head_sha" ] || fail "$head_ref moved while shipping; run again"
    git worktree add -q --detach "$WORK/wt" FETCH_HEAD || fail "cannot create a worktree"
    node "$LOGIC" add-entry "$WORK/wt/goldfish/static/whatsnew.json" "$next" "${LINES[@]}"; rc=$?
    [ $rc -eq 3 ] && refuse "whatsnew.json already has an entry with v=$next"; [ $rc -eq 0 ] || refuse "cannot add the entry"
    ident=(); [ -n "$(git config user.email)" ] || ident=(-c user.name="ICEYfish ship" -c user.email="ship@iceyfish.invalid")
    git -C "$WORK/wt" "${ident[@]}" commit -q -am "What's new: Version $next" || fail "commit failed"
    git -C "$WORK/wt" push -q origin "HEAD:refs/heads/$head_ref" || fail "push to $head_ref failed (another push in between? run again)"
    head_sha=$(git -C "$WORK/wt" rev-parse HEAD); log "pushed the What's new entry for Version $next: ${head_sha:0:10}"
  fi
fi

# c) the engine check on the head SHA
t0=$(date +%s); bad_since=0
while :; do
  cr=$(api "repos/$REPO/commits/$head_sha/check-runs?check_name=engine&per_page=100") || { log "check-runs read failed, retrying"; cr='{}'; }
  read -r est eurl <<<"$(printf %s "$cr" | node "$LOGIC" engine)"
  case "$est" in
    success) log "engine is green on ${head_sha:0:10} ${eurl:-}"; break;;
    failure) fail "engine failed on ${head_sha:0:10} ${eurl:-}";;
    cancelled|skipped) [ "$bad_since" = 0 ] && bad_since=$(date +%s)
      [ $(( $(date +%s) - bad_since )) -ge "$GRACE" ] && fail "engine is $est on ${head_sha:0:10} and no newer run appeared in ${GRACE}s ${eurl:-}"
      log "engine is $est (not green); waiting for a newer run";;
    *) bad_since=0; log "engine: $est";;
  esac
  [ "$DRY" = 1 ] && { log "DRY RUN: would wait here for engine; state is $est"; break; }
  [ $(( $(date +%s) - t0 )) -ge "$TIMEOUT" ] && fail "timed out after ${TIMEOUT}s waiting for engine on ${head_sha:0:10}"
  sleep "$POLL"
done

# d) ready, then merge
if [ "$DRY" = 1 ]; then
  [ "$draft" = true ] && log "DRY RUN: would mark PR #$PR ready for review"
  log "DRY RUN: would merge PR #$PR ($METHOD, sha ${head_sha:0:10}) and wait for Deploy to GitHub Pages; Version $next expected. Nothing changed."
  exit 0
fi
cur=$(api "repos/$REPO/pulls/$PR" | get head.sha); [ "$cur" = "$head_sha" ] || fail "PR head moved to ${cur:0:10} after engine ran on ${head_sha:0:10}; run again"
if [ "$(api "repos/$REPO/pulls/$PR" | get draft)" = true ]; then
  gh api -X POST "repos/$REPO/pulls/$PR/ccr/ready_for_review" </dev/null >/dev/null 2>"$WORK/err" || fail "ready_for_review failed: $(head -c 300 "$WORK/err")"
  log "PR #$PR marked ready"
fi
merged=""; msha=""
for i in 1 2 3 4 5; do
  res=$(gh api -X PUT "repos/$REPO/pulls/$PR/merge" -f sha="$head_sha" -f merge_method="$METHOD" </dev/null 2>"$WORK/err"); rc=$?
  if [ $rc -eq 0 ]; then merged=$(printf %s "$res" | get merged); msha=$(printf %s "$res" | get sha); break; fi
  err="$(head -c 300 "$WORK/err") $res"
  case "$err" in *"not mergeable"*|*"405"*|*"computed"*) log "merge not accepted yet ($i/5): $(printf %s "$err" | tr '\n' ' ' | head -c 160)"; sleep "$POLL";; *) fail "merge refused: $err";; esac
done
[ "$merged" = true ] && [ -n "$msha" ] || fail "merge did not go through: ${err:-no answer}"
log "merged PR #$PR as ${msha:0:10}"

# e) the deploy and the version number
t0=$(date +%s); run=""
while :; do
  runs=$(api "repos/$REPO/actions/workflows/pages.yml/runs?branch=$live&event=push&per_page=30") || runs='{}'
  read -r rid rst rcon rurl <<<"$(printf %s "$runs" | node "$LOGIC" deploy-run "$msha")"
  if [ -n "${rid:-}" ]; then
    run="$rurl"
    [ "$rst" = completed ] && { [ "$rcon" = success ] && break; fail "the Pages deploy for ${msha:0:10} ended $rcon $rurl (the merge is in; the version number is not live)"; }
  fi
  [ $(( $(date +%s) - t0 )) -ge "$TIMEOUT" ] && fail "timed out waiting for the Pages deploy of ${msha:0:10} ${run:-(no run found)}"
  sleep "$POLL"
done
log "deploy finished $run"
t1=$(date +%s); n=""
while :; do
  n=$(api "repos/$REPO/commits?sha=$live&per_page=30" | node "$LOGIC" version-commit "$msha")
  [ -n "$n" ] && break
  [ $(( $(date +%s) - t1 )) -ge 300 ] && fail "the deploy succeeded but no 'Version N' commit follows ${msha:0:10} on $live $run"
  sleep "$POLL"
done
[ "$n" = "$next" ] || log "note: expected Version $next, the deploy committed Version $n (live moved while this ran?)"
echo "Version $n"
exit 0
