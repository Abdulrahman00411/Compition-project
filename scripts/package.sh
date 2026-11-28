#!/usr/bin/env bash
# Usage: TEAM_ID=T07 npm run package
set -euo pipefail
cd "$(dirname "$0")/.."
: "${TEAM_ID:?Set your team ID, for example: TEAM_ID=T07 npm run package}"
[[ -f evidence/before/results.json && -f evidence/after/results.json ]] || { echo "Missing evidence. Run npm run validate" >&2; exit 1; }
out="${TEAM_ID}_WebSecurity.zip"
rm -f "$out"
zip -qr "$out" vulnerable_app fixed_app pentest_tool shared evidence harness scripts .claude CLAUDE.md \
  README.md requirements.txt package.json package-lock.json tsconfig.json docker-compose.yml .gitignore \
  -x '*/dist/*' '*.db' 'shared/public/portal.css' 'harness/.session' '.claude/settings.local.json'
echo "Created $out ($(du -h "$out" | cut -f1))"
