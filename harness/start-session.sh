#!/usr/bin/env bash
# Pre-flight checks, start the 60-minute clock, then launch Claude Code with normal permissions.
# Use --check to run the pre-flight only (no clock, no launch).
set -euo pipefail
cd "$(dirname "$0")/.."
pass() { echo "[PASS] $1"; }
fail() { echo "[FAIL] $1" >&2; exit 1; }

(( $(node -p 'process.versions.node.split(".")[0]') >= 20 )) && pass "Node $(node -v)" || fail "Node 20+ required"
docker image inspect mongo:7 >/dev/null 2>&1 && pass "Local image mongo:7" || fail "Image mongo:7 not found"
[[ -d node_modules ]] && pass "Dependencies installed" || fail "Run: npm ci"
docker compose up -d --wait mongo >/dev/null 2>&1 && pass "MongoDB healthy on 127.0.0.1:27017" || fail "MongoDB did not start"
npm run build >/dev/null 2>&1 && pass "CSS and tool build" || fail "npm run build failed"
for f in CLAUDE.md .claude/settings.json harness/task-board.json; do [[ -f $f ]] && pass "$f" || fail "Missing $f"; done

[[ ${1:-} == --check ]] && exit 0
date +%s > harness/.session
bash harness/status.sh
exec claude "Read CLAUDE.md and harness/task-board.json. Show your plan for the open tasks and wait for my approval."
