#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
CI_DIR="${WARMPREPLY_CI_DIR:-$HOME/.warmreply-ci}"
if [[ ! -d "$CI_DIR/node_modules/miniprogram-ci" ]]; then
  echo "正在安装 miniprogram-ci 到 $CI_DIR …"
  mkdir -p "$CI_DIR"
  (
    cd "$CI_DIR"
    [[ -f package.json ]] || npm init -y >/dev/null 2>&1 || true
    npm install miniprogram-ci --no-audit --no-fund
  )
fi
node scripts/upload-miniprogram.js --ci-dir "$CI_DIR" "$@"
