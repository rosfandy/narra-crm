#!/usr/bin/env bash
# Runs both apps in one window. Ctrl+C stops both.
set -e
root="$(cd "$(dirname "$0")" && pwd)"

(cd "$root" && npm run dev:api) &
api=$!
(cd "$root" && npm run dev:app) &
web=$!

echo "API -> http://localhost:4000"
echo "Web -> http://localhost:5173"

trap 'kill $api $web 2>/dev/null' EXIT
wait
