#!/usr/bin/env bash
# Prints the session clock, current mode and open tasks. Used by start-session.sh and the SessionStart hook.
cd "$(dirname "$0")/.." || exit 0
if [[ -f harness/.session ]]; then
  left=$(( $(cat harness/.session) + 3600 - $(date +%s) ))
  if   (( left <= 0 ));   then mode="TIME UP - report only"
  elif (( left <= 120 )); then mode="SAVE - no new code changes"
  elif (( left <= 420 )); then mode="DELIVERY - validate, evidence, README, ZIP"
  elif (( left <= 900 )); then mode="MANDATORY ONLY - no optional work"
  else mode="BUILD"; fi
  echo "Time left: $(( left > 0 ? left / 60 : 0 )) min | Mode: $mode"
else
  echo "No session clock. Run ./harness/start-session.sh"
fi
echo "Open tasks:"
node -e 'for (const t of require("./harness/task-board.json").tasks) if (t.status !== "done") console.log(`  ${t.id} [${t.priority}] ${t.name}`)'
