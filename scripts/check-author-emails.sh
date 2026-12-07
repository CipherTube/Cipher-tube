#!/usr/bin/env bash
# Refuse new commits authored with a personal email address.
#
# Existing history keeps its personal addresses on purpose: rewriting it would
# change every commit SHA, and those SHAs are the dated evidence behind the IP
# disclosure package. This guard only inspects the range it is given.
#
# Usage: scripts/check-author-emails.sh [range]
#   "A..B"  commits in that range
#   "REV"   that single commit (default: HEAD)
set -euo pipefail

TARGET="${1:-HEAD}"

# A pull_request checkout points at GitHub's synthetic merge commit, authored with
# the account email rather than the committer's. Judge the proposed commit instead.
if [ "$TARGET" = "HEAD" ]; then
  if [ "$(git rev-list --parents -n1 HEAD | wc -w)" -eq 3 ]; then
    if git rev-parse --verify HEAD^2 >/dev/null 2>&1; then
      TARGET="HEAD^2"
    else
      echo "::warning::merge commit parent unavailable in this clone; skipping author check"
      echo "author email check skipped (shallow clone)"
      exit 0
    fi
  fi
fi
NOREPLY_SUFFIX="users.noreply.github.com"
BLOCKED_RE='@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|icloud|me|aol|proton|protonmail|gmx|mail)\.(com|me|org)$'
MAX_REPORT=10

case "$TARGET" in
  *..*) LIST_CMD=(git log --format='%h %ae %ce' "$TARGET") ;;
  *)    LIST_CMD=(git log -1 --format='%h %ae %ce' "$TARGET") ;;
esac

if ! "${LIST_CMD[@]}" >/dev/null 2>&1; then
  echo "::error::cannot resolve ${TARGET} in this checkout"
  exit 1
fi

count=0
shown=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  sha=$(printf '%s' "$line" | awk '{print $1}')
  email=$(printf '%s' "$line" | awk '{print $2}')
  committer=$(printf '%s' "$line" | awk '{print $3}')
  # GitHub's own squash/merge commits carry the account email as author but
  # "GitHub <noreply@github.com>" as committer. Those are not local config leaks.
  case "$committer" in
    *"@github.com") continue ;;
  esac
  case "$email" in
    *"$NOREPLY_SUFFIX") continue ;;
  esac
  if printf '%s' "$email" | grep -qiE "$BLOCKED_RE"; then
    count=$((count + 1))
    if [ "$shown" -lt "$MAX_REPORT" ]; then
      echo "::error::commit ${sha} is authored with a personal address: ${email}"
      shown=$((shown + 1))
    fi
  fi
done < <("${LIST_CMD[@]}")

if [ "$count" -gt 0 ]; then
  [ "$count" -gt "$MAX_REPORT" ] && echo "... and $((count - MAX_REPORT)) more"
  echo ""
  echo "Commit with the GitHub noreply address instead:"
  echo '  git config --global user.email "<id>+<username>@users.noreply.github.com"'
  echo '  git config --global user.name  "Your Name"'
  exit 1
fi

echo "author email check passed (${TARGET})"
