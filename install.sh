#!/bin/zsh
set -eu
cd "${0:A:h}"
[[ $(uname -s) == Darwin && $(uname -m) == arm64 ]] || {
  echo 'Cabin cần macOS Apple Silicon.' >&2
  exit 1
}
command -v claude >/dev/null || command -v codex >/dev/null || {
  echo 'Thiếu claude hoặc codex. Xem README.md để cài đặt.' >&2
  exit 1
}
command -v claude >/dev/null || echo 'Không thấy claude, Cabin sẽ dịch bằng codex.' >&2
for tool in uv ffmpeg; do
  command -v "$tool" >/dev/null || { echo "Thiếu $tool. Xem README.md để cài đặt." >&2; exit 1; }
done

for envdir in .venv .voice; do
  if [[ ! -x $envdir/bin/python ]]; then
    uv venv "$envdir" --python 3.12
  fi
done
uv pip install --python .venv/bin/python -r requirements.txt
uv pip install --python .voice/bin/python vieneu==3.8.7 tokenizers==0.22.2
echo 'Đang chuẩn bị giọng Ngọc Huyền…'
HF_HUB_DISABLE_XET=1 .voice/bin/python - <<'PY'
from tempfile import TemporaryDirectory
from voice import render
with TemporaryDirectory() as tmp:
    render('ngoc_huyen', 'Xin chào, Cabin đã sẵn sàng.', tmp + '/check.wav')
PY
exec ./cabin install
