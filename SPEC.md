# Cabin · Chrome trên macOS

Dùng cá nhân cho podcast, video công nghệ và kinh doanh tiếng Anh đã đăng. Giọng mặc định cho tất cả người nói là Ngọc Huyền (VieNeu-TTS, nữ miền Bắc). Dịch như phiên dịch cabin, giữ số liệu, phủ định, tên riêng và thuật ngữ. Không cần hiện phụ đề.

## Bản đầu
- Fast. Đọc transcript tiếng Anh có timestamp, gom cụm, dịch qua CLI và tạo giọng tiếng Việt tại máy. Hạ âm lượng gốc khi đọc, trả lại khi nghỉ hoặc tắt. Toàn bộ nhạc và hiệu ứng cũng bị hạ trong lúc đọc.
- Bật thủ công, tự bật toàn cục hoặc ghi nhớ kênh. Pause, tua, tốc độ và chuyển video phải bám theo trình phát. Cache trên máy.
- Mục tiêu sau khi tải model là nghe câu đầu trong 5–10 giây với video có lời ngay đầu. Đo trên cả ba nhóm video. Kiểm tra bằng tai giọng Bắc, độ đủ ý và câu bị cắt khi tăng tốc.
- Dịch qua Claude Code đã đăng nhập, lỗi thì chuyển sang Codex CLI. Transcript được gửi đến dịch vụ đã dùng. VieNeu tạo giọng local.

## Sau bản đầu
Studio tách thoại khỏi nhạc và hiệu ứng, kiểm tra mất nền và lọt thoại. Whisper local khi không có transcript. Livestream ngoài phạm vi.
