#!/bin/bash
# Take Emberfall's 4 deterministic screenshots with headless Chrome.
# Usage: ./take-shots.sh [port]
set -e
cd "$(dirname "$0")"
PORT="${1:-8080}"
CHROME=~/workspace/chrome-cft/chrome-linux64/chrome
node serve.ts --port "$PORT" > /tmp/emberfall-serve.log 2>&1 &
SERVE_PID=$!
trap 'kill $SERVE_PID 2>/dev/null || true' EXIT
sleep 1
for spec in "1-night.jpg:?shot=night&seed=1" "2-day.jpg:?shot=day&seed=1" "3-craft.jpg:?shot=craft&seed=1" "4-hunt.jpg:?shot=hunt&seed=1"; do
  name="${spec%%:*}"
  query="${spec#*:}"
  png="/tmp/emberfall-${name%.jpg}.png"
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --window-size=1280,720 --timeout=15000 \
    --screenshot="$png" "http://localhost:${PORT}/${query}" > /dev/null 2>&1
  ffmpeg -y -v error -i "$png" -q:v 6 "screenshots/${name}"
  echo "${name}: $(stat -c%s "screenshots/${name}") bytes"
done
kill $SERVE_PID 2>/dev/null || true
trap - EXIT
