#!/usr/bin/env bash
# Runs the engine suite once on a branch (workflow_dispatch) and waits for it. Usage: tools/ci-run.sh [branch] [workflow file]
# Prints the run id and the result of the job named exactly "engine"; exit 0 only when it passed. See CLAUDE.md, "Tests: on demand".
set -u
repo="${GITHUB_REPOSITORY:-skyweezydeezy/ICEYfish}"
branch="${1:-$(git rev-parse --abbrev-ref HEAD)}"
wf="${2:-tests.yml}"
git ls-remote --exit-code origin "refs/heads/$branch" >/dev/null || { echo "push $branch first"; exit 2; }
before=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh api -X POST "repos/$repo/actions/workflows/$wf/dispatches" -f ref="$branch" || exit 2
id=""
for _ in $(seq 1 30); do                       # the new run shows up within a few seconds
  id=$(gh api "repos/$repo/actions/workflows/$wf/runs?branch=$branch&event=workflow_dispatch&per_page=5" \
       --jq "[.workflow_runs[]|select(.created_at>=\"$before\")]|sort_by(.created_at)|last|.id // empty")
  [ -n "$id" ] && break; sleep 5
done
[ -n "$id" ] || { echo "no run appeared for $branch"; exit 2; }
echo "run $id  https://github.com/$repo/actions/runs/$id"
while :; do                                    # wait for the run itself, then read the job named exactly "engine"
  st=$(gh api "repos/$repo/actions/runs/$id" --jq '.status')
  [ "$st" = completed ] && break; sleep 20
done
res=$(gh api "repos/$repo/actions/runs/$id/jobs?per_page=100" --jq '[.jobs[]|select(.name=="engine")]|first|.conclusion // "missing"')
echo "engine: $res (run $id)"
[ "$res" = success ]
