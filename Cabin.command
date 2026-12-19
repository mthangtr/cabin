#!/bin/zsh
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
export HF_HUB_OFFLINE=1
exec .venv/bin/uvicorn server:app --host 127.0.0.1 --port 8765
