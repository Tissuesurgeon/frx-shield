#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)/apps/telegram-bot"
VENV="$ROOT/.venv"

if [[ ! -d "$VENV" ]]; then
  python3 -m venv "$VENV"
fi

"$VENV/bin/pip" install -r "$ROOT/requirements.txt"
echo "Telegram bot venv ready at apps/telegram-bot/.venv"
