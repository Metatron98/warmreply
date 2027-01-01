#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(python3 -c "import json; print(json.load(open('extension/manifest.json'))['version'])")
mkdir -p dist
export VERSION
rm -f "dist/warmreply-extension-v${VERSION}.zip" "dist/warmreply-miniprogram-v${VERSION}.zip"
python3 - <<'PY'
import os, zipfile
version = os.environ["VERSION"]
targets = [
    ("extension", f"dist/warmreply-extension-v{version}.zip"),
    ("miniprogram", f"dist/warmreply-miniprogram-v{version}.zip"),
]
for root, out in targets:
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for base, dirs, files in os.walk(root):
            dirs[:] = sorted(d for d in dirs if d not in (".git", "__pycache__"))
            for name in sorted(files):
                if name.startswith("."):
                    continue
                full = os.path.join(base, name)
                zf.write(full, os.path.relpath(full, root))
    print("built", out, os.path.getsize(out), "bytes")
PY
