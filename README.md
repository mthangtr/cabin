# Cabin

1. Mở Cabin.command trên máy đã cài model. Để cửa sổ chạy khi xem. Dừng bằng Ctrl+C.
2. Vào chrome://extensions, bật Developer mode, chọn Load unpacked và chọn thư mục extension. Tải lại tab YouTube.
3. Mở video có phụ đề Anh, bấm VI giữa nút phụ đề và Cài đặt rồi bật Thuyết minh tiếng Việt. Gạch đỏ báo đang bật. Mặc định là thủ công, có thể chọn tự bật cho mọi video hoặc theo kênh. Khi tua xa, Cabin chờ lời dịch rồi tự phát nếu video đang chạy.
4. Dữ liệu nằm trong cache/ gồm transcript và WAV. Có thể xoá khi đã dừng server.

Cài lại trên Mac Apple Silicon với uv, FFmpeg và giọng Linh có sẵn

```
uv venv --python 3.12
uv pip install -r requirements.txt
./Cabin.command
```

Fast hạ cả nhạc khi có thoại. Câu dài có thể bị đọc nhanh hoặc cắt. YouTube có thể giới hạn truy cập transcript. Tránh dùng cho video riêng tư. Transcript lấy từ YouTube, dịch qua tài khoản CLI và đọc local. Server chỉ nghe trên máy, không có xác thực giữa các ứng dụng local.

## Giọng Việt
Mặc định Ngọc Huyền. Mở VI → Giọng đọc để chuyển sang Mai Anh hoặc Linh. Sau khi cập nhật extension, nhấn Reload tại chrome://extensions rồi tải lại YouTube.

Cài riêng VieNeu để tránh xung đột thư viện với MLX. Chạy từ thư mục dự án trước khi khởi động Cabin lần đầu trên máy mới.

```
uv venv .voice --python 3.12
uv pip install --python .voice/bin/python vieneu==3.8.7 tokenizers==0.22.2
HF_HUB_DISABLE_XET=1 .voice/bin/python voice.py --demo
```

HF_HUB_OFFLINE=1 chỉ áp dụng cho model giọng đọc. Mỗi giọng có cache riêng.

## Dịch qua CLI
Cần đăng nhập Codex CLI hoặc Claude Code. Mặc định Cabin.command dùng Codex. Để dùng Claude Code, dừng server rồi chạy `CABIN_TRANSLATOR=claude ./Cabin.command` từ thư mục dự án. Không cần tải Qwen hay chạy download.py.

Mỗi lần dịch gửi tối đa 8 đoạn phụ đề tới dịch vụ đã chọn, kể cả khi tự bật. Cache bản dịch riêng cho từng nhà cung cấp và dùng lại khi đổi giọng. Hạn mức và chi phí phụ thuộc tài khoản. Không tự chuyển dịch vụ khi gặp lỗi.
