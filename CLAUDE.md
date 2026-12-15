# Hướng dẫn cho mọi phiên Claude làm việc trên repo này

1. **Nguồn sự thật duy nhất** cho các quyết định là Google Doc
   "Quyết định đã chốt — Web luyện đề VLSN" (Drive, thư mục "WEB LUYỆN ĐỀ – TÀI LIỆU CHUNG",
   id `160yRH-KzpC_4YMsKrkrZiuZjpyrHsJduDwt5QScImHc`). Đọc file này trước khi bắt đầu một pha.
   `docs/QUYET-DINH.md` là bản sao chép lại ở đầu mỗi pha — nếu hai bản khác nhau, bản trên Drive đúng.
2. Chốt thêm quyết định nào thì ghi vào Google Doc (đúng mục, kèm ngày, thêm dòng Nhật ký) rồi cập nhật bản sao.
3. Quy trình theo pha, mỗi pha 3 vai độc lập (làm / soát code / kiểm thử) — xem mục 8 của tài liệu.
4. Kiểm thử: `node tests/backend.test.js`, `node tests/importer.test.js`, `node tests/dev-server.js` + `node tests/e2e.js`.
5. Không ghi mật khẩu, PIN học sinh hay dữ liệu cá nhân vào repo (repo có thể công khai).
6. Đổi `apps-script/Code.gs` thì tăng `APP_VERSION` và ghi vào danh sách "việc giáo viên cần làm" (dán lại Code.gs, triển khai Phiên bản mới).
7. Người mới (kể cả người cộng tác được giáo viên chia sẻ): đọc `docs/TONG-QUAN.md` để nắm chức năng chính, kiến trúc và danh sách tài liệu.
   Người cộng tác làm trên nhánh riêng, gộp `main` qua pull request; chỉ giáo viên triển khai Apps Script (QUYET-DINH mục 8).
8. **Mục tiêu dự án M1–M7** (QUYET-DINH, mục "Mục tiêu dự án"): luyện đề Vật lý là chính, game hóa là phụ. Mọi việc (đặc tả, tính năng, thay đổi) ghi rõ khớp mục tiêu nào; khớp 0 mục tiêu thì báo giáo viên trước khi làm.
9. Sau bước Kiểm thử của mỗi pha, chạy agent `khach-hang` (`.claude/agents/khach-hang.md`): đóng vai học sinh dùng thử và chấm theo M1–M7, báo cáo ở `docs/bao-cao/pha-N-khach-hang.md`, đưa vào báo cáo pha cho giáo viên.
