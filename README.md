<p align="center">
  <img src="extension/icons/cabin-512.png" width="112" height="112" alt="Logo Cabin">
</p>

<h1 align="center">Cabin</h1>

**Nghe video YouTube tiếng Anh bằng tiếng Việt ngay trong trình phát.** Bấm **VI** bên cạnh nút phụ đề để bật thuyết minh. Bạn có thể tắt phụ đề trên màn hình, tua đến đoạn cần xem và chỉnh riêng âm lượng tiếng Việt với âm gốc.

Cabin gồm một tiện ích Chrome và một dịch vụ Python chạy trên macOS. Giọng mặc định là **Ngọc Huyền**, nữ miền Bắc. Bạn cũng có thể chọn Mai Anh hoặc giọng Linh của macOS.

> [!IMPORTANT]
> Cabin tạo giọng nói trên máy. Khi cần dịch, Cabin gửi từng nhóm phụ đề tiếng Anh đến **Codex CLI** hoặc **Claude Code** qua tài khoản đã đăng nhập. Bạn cần kết nối mạng và có thể sử dụng hạn mức của tài khoản. Chỉ bật Cabin cho nội dung bạn được phép chia sẻ với dịch vụ dịch.

## Cài đặt trên Mac Apple Silicon

Bạn cần Google Chrome, Git, [uv](https://docs.astral.sh/uv/), [FFmpeg](https://ffmpeg.org/) và một trong hai CLI đã đăng nhập. Mặc định Cabin gọi [Codex CLI](https://github.com/openai/codex). Nếu dùng [Claude Code](https://code.claude.com/), chọn lệnh tương ứng ở bước 2.

### 1. Tải mã nguồn

Nếu dùng Homebrew, bạn có thể cài các công cụ hệ thống bằng `brew install git uv ffmpeg`.

```bash
git clone https://github.com/mthangtr/cabin.git
cd cabin
```

### 2. Cài dịch vụ chạy nền

Nếu đang chạy `Cabin.command`, hãy dừng bằng `Ctrl+C` trước. Chọn một lệnh theo CLI đã đăng nhập.

| Dịch phụ đề bằng | Lệnh cài đặt |
| --- | --- |
| Codex CLI | `./install.sh` |
| Claude Code | `CABIN_TRANSLATOR=claude ./install.sh` |

Trình cài đặt tạo hai môi trường Python 3.12, cài thư viện, tải [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS) và tạo thử một câu bằng giọng Ngọc Huyền. Lần đầu cần mạng để tải model. Khi thấy `"ready":true`, bạn có thể đóng Terminal và chuyển sang bước 3. Cabin tự khởi động mỗi lần bạn đăng nhập. Nếu chuyển thư mục dự án, hãy chạy lại trình cài đặt.

VieNeu tự thoát sau 15 phút kể từ lần tổng hợp giọng gần nhất. Server vẫn phục vụ âm thanh đã lưu. Câu mới đầu tiên sau đó có thể chậm hơn vì cần nạp lại model.

| Lệnh | Tác dụng |
| --- | --- |
| `cabin status` | Kiểm tra server, thời gian chờ và tiến trình giọng đọc |
| `cabin logs` | Theo dõi nhật ký trong `~/Library/Logs/Cabin/server.log` |
| `cabin stop` | Dừng đến khi bạn khởi động lại dịch vụ hoặc đăng nhập lại |
| `cabin start` / `cabin restart` | Bật hoặc khởi động lại dịch vụ |
| `cabin uninstall` | Gỡ dịch vụ và lệnh quản lý, giữ model và cache |

Nếu `~/.local/bin` chưa có trong `PATH`, dùng `./cabin` trong thư mục dự án.

**Chạy thủ công** khi chưa cài dịch vụ nền hoặc đã chạy `cabin stop`. Chọn một trong hai lệnh sau.

| Dịch phụ đề bằng | Lệnh khởi động |
| --- | --- |
| Codex CLI | `./Cabin.command` |
| Claude Code | `CABIN_TRANSLATOR=claude ./Cabin.command` |

Giữ cửa sổ Terminal mở khi xem. Khi thấy `http://127.0.0.1:8765` trong Terminal, dịch vụ đã sẵn sàng. Nhấn `Ctrl+C` để dừng.

### 3. Thêm Cabin vào Chrome

1. Mở `chrome://extensions` và bật **Developer mode**.
2. Bấm **Load unpacked** rồi chọn thư mục [extension](extension/) bên trong `cabin`.
3. Tải lại tab YouTube hoặc mở [video mẫu của 3Blue1Brown](https://www.youtube.com/watch?v=aircAruvnKk).
4. Bấm **VI** giữa nút phụ đề và **Cài đặt**, rồi bật **Thuyết minh tiếng Việt**. Gạch đỏ dưới biểu tượng cho biết Cabin đang bật.

## Khi xem video

- **Chọn lúc tự bật.** Mặc định bạn bật thủ công. Trong menu VI, bạn có thể chọn mọi video hoặc chỉ những kênh đã đánh dấu.
- **Cân bằng âm thanh.** Mặc định tiếng Việt ở 100% và âm gốc ở 10%. Đặt âm gốc về 0% nếu chỉ muốn nghe thuyết minh. Nhạc và hiệu ứng cũng thay đổi theo âm gốc.
- **Tua và phát lại.** Cabin chuẩn bị trước các câu tiếp theo. Khi tua đến đoạn chưa có tiếng Việt, Cabin có thể tạm dừng để chờ rồi tự phát tiếp. Nếu bạn chủ động dừng trước khi tua, video vẫn dừng.

> [!NOTE]
> Cabin cần phụ đề tiếng Anh có mốc thời gian, kể cả phụ đề tự động nếu lấy được. Phiên bản hiện tại dùng một giọng cho mọi người nói. Video không có transcript và livestream chưa được hỗ trợ.

## Cách hoạt động

```mermaid
flowchart LR
    A[Phụ đề YouTube] --> B[Gom câu theo mốc thời gian]
    B --> C[Codex CLI hoặc Claude Code]
    C --> D[Chuẩn hóa phát âm]
    D --> E[VieNeu hoặc Linh trên Mac]
    E --> F[FFmpeg căn thời lượng]
    F --> G[Chrome phát theo video]
```

Cabin giữ thuật ngữ trong bản dịch và điều chỉnh riêng cách đọc trước khi tạo tiếng. Ví dụ, `AI` đọc là “ây ai” còn `ai` trong câu hỏi tiếng Việt giữ nguyên. Xem [quy tắc phát âm](terms.py) và [từ điển âm vị](voice.py).

Transcript, bản dịch và audio nằm trong `cache/`. Bản dịch được lưu riêng theo CLI, audio theo giọng. Dừng dịch vụ trước khi xóa cache. Lần xem sau sẽ cần dịch và tạo lại audio. Terminal có thể hiển thị lời dịch trong lúc xử lý.

## Khắc phục sự cố

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| Không thấy **VI** | Mở video trên `www.youtube.com/watch`, di chuột vào trình phát và tải lại trang. Kiểm tra Cabin đang bật trong Chrome. |
| Hiện **Hãy mở Cabin.command** | Kiểm tra Terminal và cổng `8765`. Chỉ chạy một dịch vụ Cabin trên máy. |
| Không lấy được phụ đề Anh | Kiểm tra danh sách phụ đề trên YouTube. YouTube đôi khi giới hạn truy cập transcript. |
| Không có giọng Việt | Chạy lại lệnh `.voice/bin/python voice.py --demo`, thử CLI đã chọn trong Terminal và kiểm tra trạng thái đăng nhập. |

## Phát triển

Chạy các kiểm thử từ thư mục dự án. Phần kiểm thử trình phát cần Node.js.

```bash
.venv/bin/python -m unittest discover
node test-player.cjs
```

Sau khi sửa Python, khởi động lại dịch vụ. Sau khi sửa tiện ích, bấm **Reload** tại `chrome://extensions` rồi tải lại tab YouTube. Xem [đặc tả sản phẩm](SPEC.md) để biết phạm vi hỗ trợ.
