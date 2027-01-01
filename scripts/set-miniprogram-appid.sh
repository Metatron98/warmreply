#!/usr/bin/env bash
# 把微信小程序 AppID 写入本地 project.config.json，但不会让 git 提交它。
# 用法：bash scripts/set-miniprogram-appid.sh <以 wx 开头的 18 位 AppID>
set -euo pipefail
cd "$(dirname "$0")/.."
APPID="${1:-${WX_APPID:-}}"
if [[ -z "$APPID" ]]; then
  echo "用法：bash scripts/set-miniprogram-appid.sh <你的小程序 AppID>" >&2
  exit 1
fi
if [[ ! "$APPID" =~ ^wx[0-9a-f]{16}$ ]]; then
  echo "AppID 格式不对：应为 wx 开头的 18 位十六进制字符串（wx + 16 位）" >&2
  exit 1
fi
python3 - "$APPID" <<'PY'
import json, sys
path = "miniprogram/project.config.json"
data = json.load(open(path, encoding="utf-8"))
data["appid"] = sys.argv[1]
with open(path, "w", encoding="utf-8") as fh:
    json.dump(data, fh, ensure_ascii=False, indent=2)
    fh.write("\n")
print("已把本地 AppID 写入", path)
PY
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git update-index --skip-worktree miniprogram/project.config.json 2>/dev/null || true
  echo "已设置 git skip-worktree：这个本地改动不会被 git add / commit 提交。"
fi
echo "提示：公开仓库里的 project.config.json 仍然是 touristappid 占位符。"
