#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cp extension/lib/playbook.js miniprogram/lib/playbook.js
cp extension/lib/engine.js miniprogram/lib/engine.js
echo "synced extension/lib -> miniprogram/lib"
