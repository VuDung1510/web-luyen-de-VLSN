# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 29/12/2026 (đóng phiên cũ, quy tắc chia phiên)

## Chia phiên (áp dụng từ 29/12/2026)
- **Mỗi phiên một việc**, đặt tên theo việc (vd "Sửa câu kho hỏng chữ"), ghi một dòng ở bảng "Đang làm" khi có sửa repo hoặc dữ liệu.
- Xong việc hoặc đổi sang việc khác → ghi sổ này, đóng (lưu trữ) phiên, việc mới mở phiên mới. Không dùng lại phiên cũ.
- Chuyển phiên giữa chừng dùng skill `/quan-ly-phien` (khối bàn giao ngắn).
- Model: Opus cho thiết kế, sáng tạo, duyệt cuối; Sonnet cho việc hàng loạt và kỹ thuật.
- Việc của Kho đề (nhập kho, giải bù đáp án, hình) làm ở phiên Kho đề, không làm trong phiên web.

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Sửa 75 câu kho hỏng chữ đã có đáp án (M3, M4) | `claude/sua-cau-hong-chu-mau-15` | Phiên "Sửa câu kho hỏng chữ – mẫu 15 câu" | 29/12: **xong, đã ghi vào kho gốc đủ 75 câu**, đọc lại đúng: 15 câu mẫu (12 câu đối chiếu PDF đề gốc nhờ phiên Kho đề, đáp án khớp; 5 câu có trong trang Luyện tập cũng đã sửa), 53 câu rõ, `L12C1B05-P2-06319` (thầy chọn sửa số: ý d từ 1,23 kg thành 0,12 kg để sai rõ ràng, đáp án vẫn Sai) và `L12C3B14-P1-03936` (đã gắn hình cắt từ PDF đề gốc), và 5 câu 01463, 06909, 06944, 07966, 08074 thầy cho ghi theo bản đề xuất (chưa đối chiếu PDF đề gốc). 364 câu hỏng chữ chưa có đáp án thuộc dự án Kho đề. Khi ghi nhiều câu vào Sheet: gộp vào một lệnh `update_spreadsheet` để thầy chỉ bấm cho phép một lần |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #25 (28/12): công thức mọi chữ để đứng, phân số trong dòng to; chỉ giao diện, tài nguyên v=30.
- PR #24 (28/12): rà soát chữ, kí hiệu, chỉ số toàn web (báo cáo `docs/bao-cao/ra-soat-28-12.md`); chỉ giao diện, tài nguyên v=29.
- PR #23 (25/12): thẻ công thức có phần Chú thích từng đại lượng; Code.gs 1.25.0.
- PR #22 (25/12): cuốn lịch khoanh đều nhau, chữ viết tay, chữ dưới ngày nổi bật; chỉ giao diện, không dán Code.gs.
- PR #21 (25/12): Pha 23 cuốn lịch của em (đặc tả `docs/spec/pha-23-cuon-lich.md`, báo cáo `docs/bao-cao/pha-23.md`); Code.gs 1.24.0.
- PR #20 (25/12): Pha 22 bớt phần trò chơi (đặc tả `docs/spec/pha-22-bot-tro-choi.md`, báo cáo `docs/bao-cao/pha-22.md`); chỉ giao diện, không dán Code.gs.
- PR #19 (25/12): đề Kiểm tra mới mặc định làm 1 lần, lời giải hiện sau khi đóng đề; chỉ giao diện.
- PR #18 (25/12): Pha 21 để dành câu cho đề kiểm tra (đặc tả `docs/spec/pha-21-de-danh-cau.md`, báo cáo `docs/bao-cao/pha-21.md`); Code.gs 1.23.0.
- PR #17 (24/12): ba điểm khách hàng góp ý (nút Để sau, Sổ tay ngay dưới điểm, hộp biệt danh không tự bật), vào bài đứng ở đầu bài; chỉ giao diện.
- PR #16 (24/12): bốn điểm thầy duyệt sau báo cáo Pha 20 (trang kết quả gọn, Sửa câu sai một chạm, trang Nhóm, luật ngày học); Code.gs 1.22.0.
- PR #15 (24/12): Pha 20 dọn giao diện học sinh + Sửa câu sai một nút (gói A, B), dọn mã, tăng tốc tải trang; Code.gs 1.21.0.
- PR #14 (23/12): nút đưa mọi câu đang lọc vào luyện tập (chỉ giao diện) + tài liệu trạng thái.
- PR #13 (23/12): game hóa Pha 14–19, Code.gs 1.20.4 (gồm cả đợt B và C).
- PR #12 (16/12): đồng bộ giữa các phiên (hook đầu phiên, file này).
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Nhánh trên GitHub
- 25/12: thầy đã xóa 21 nhánh cũ, chỉ còn `main` và `claude/sau-pha-20`. Phiên cloud không có quyền xóa nhánh (403): cần xóa thì nhờ thầy.

## Lưu ý khi làm giao diện
- Đổi file trong `assets/` thì tăng số `?v=…` ở mọi dòng của cả `index.html` và `admin.html` (đang là `v=30`).

## Máy chủ Apps Script
- Bản trong `main`: **1.25.0** (giao diện mới chạy được với 1.23.0: khi đó Thành tích vẫn hiện hai trang Chuỗi ngày và Thử thách, chưa có Lịch). Cách dán: xem `docs/VIEC-GIAO-VIEN.md`.
- Bản đang chạy thật: **1.25.0**, thầy dán 25/12/2026; Claude đã gọi thẳng máy chủ xác nhận đúng phiên bản, đủ tính năng. Sheet có trang `CuonLich` và cột thứ 27 của `ThanhTich`. Từ 25/12 môi trường Default mở `script.google.com` và `script.googleusercontent.com`: tự kiểm bằng `curl -sL <API_URL trong assets/js/config.js>` (chỉ đọc), không cần nhờ thầy xem số nữa.
- Đọc Sheet thật 23/12 (số câu Luyện tập đọc lại 25/12: 110): Luyện tập, Thành tích và mọi phần game hóa Pha 10–19 **đang bật** (CO); kho luyện tập có 110 câu Lớp 12, đều là trắc nghiệm Phần I, 103 câu Chương I, 7 câu Chương II (chưa có Đúng/Sai, trả lời ngắn, Chương III, IV); `CongThuc` có 51 công thức Lớp 12 (thầy duyệt, Claude điền 25/12) kèm cột Chú thích; kỳ thi khai 11/06/2027 (thầy đổi từ 12/06 ngày 25/12; Bộ dự kiến thi 11–12/6/2027).

## Chờ thầy
- GitHub: tạo ruleset "Bao ve main" cho nhánh `main` (nếu chưa làm; Settings → Rules → Rulesets).
- Cho giám khảo của dự án Điều phối viên chấm web: câu lệnh ở `docs/bao-cao/ra-soat-28-12-de-bai-giam-khao.md`.
- Rà soát 28/12: xem thử trên điện thoại một đề có phân số và hình minh họa; sửa các câu hỏng chữ (`docs/bao-cao/ra-soat-28-12.md`; đáp án câu `L12C1B03-P1-01967` Claude đã sửa, cùng 10 câu của đề đang mở (2, 5, 6, 7, 8, 16, 19, 20, 22, 24), và vẽ lại hình câu 10).
- Xem thẻ công thức có Chú thích trong Sổ tay bằng tài khoản học sinh.
- Thử cuốn lịch bằng tài khoản học sinh trên web thật (`docs/VIEC-GIAO-VIEN.md` mục đầu).
- Thầy cho biết 24/12: chưa có học sinh nào dùng web; Pha 21 nên xong trước khi lớp vào luyện tập.
- Thử nút Sửa câu sai bằng tài khoản học sinh (`docs/VIEC-GIAO-VIEN.md`).
- Pha 22: tắt "Xếp hạng XP tuần" ở Cài đặt (C5, `docs/VIEC-GIAO-VIEN.md`).
- Đưa thêm câu vào kho luyện tập (nút "Đưa cả … câu vào luyện tập", thử một bài trước).
- PR #6 (đổi tông màu): quyết gộp hay đóng.
