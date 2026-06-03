#!/usr/bin/env sh
# Author: caizh <brookstscai@gmail.com>

set -eu

ROOT="/mnt/d/TK/Codes/AI/tools/changeproxy"
export PATH="$PATH:/home/caizh/go/bin"

cd "$ROOT"

if ! command -v wails >/dev/null 2>&1; then
  go install github.com/wailsapp/wails/v2/cmd/wails@v2.12.0
fi

cd frontend
rm -rf node_modules
npm install
npm install --no-save @tailwindcss/oxide-linux-x64-gnu@4.3.0

cd ..
wails build -platform linux/amd64 -tags webkit2_41 -m -trimpath
