# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 24/12/2026 (Pha 21)

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Sau Pha 20: hướng dẫn thầy thêm câu luyện tập, khai kỳ thi, `CongThuc` | `claude/sau-pha-20` (từ `main`, đã gồm commit tài liệu f67f798 của nhánh cũ) | phiên mở 24/12 | máy chủ 1.22.0 đã xác nhận; chờ thầy đưa thử câu của một bài vào luyện tập |
| Pha 21 Để dành câu cho đề kiểm tra (đặc tả `docs/spec/pha-21-de-danh-cau.md`, báo cáo `docs/bao-cao/pha-21.md`) | `claude/sau-pha-20` | phiên mở 24/12 | làm xong, đã soát code, kiểm thử, khách hàng; **chờ thầy duyệt báo cáo và cho mở PR gộp `main`** |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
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

## Lưu ý khi làm giao diện
- Đổi file trong `assets/` thì tăng số `?v=…` ở mọi dòng của cả `index.html` và `admin.html` (`main` đang là `v=22`, nhánh Pha 21 là `v=23`).

## Máy chủ Apps Script
- Bản trong `main`: **1.22.0** (đã gồm 1.21.0; giao diện mới chạy được với 1.20.4). Cách dán: xem `docs/VIEC-GIAO-VIEN.md`.
- Bản đang chạy thật: **1.22.0**, đã xác nhận 24/12/2026 (thầy đọc số ở trang quản trị → Cài đặt). Máy làm việc của Claude không gọi được script.google.com nên lần sau vẫn phải nhờ thầy xem.
- Đọc Sheet thật 23/12 (số câu Luyện tập đọc lại 24/12, vẫn 10): Luyện tập, Thành tích và mọi phần game hóa Pha 10–19 **đang bật** (CO); kho luyện tập có 10 câu; `CongThuc` trống; chưa khai kỳ thi.

## Chờ thầy
- Duyệt báo cáo Pha 21, cho gộp `main`, rồi dán Code.gs 1.23.0 (`docs/VIEC-GIAO-VIEN.md`).
- Có đổi mặc định của đề Kiểm tra mới không: hiện lời giải sau khi đóng đề, làm 1 lần (hiện nay: hiện ngay, không giới hạn). Chưa làm.
- Thầy cho biết 24/12: chưa có học sinh nào dùng web; Pha 21 nên xong trước khi lớp vào luyện tập.
- Thử nút Sửa câu sai bằng tài khoản học sinh (`docs/VIEC-GIAO-VIEN.md`).
- Gói C (bớt phần trò chơi, chọn từng mục) — `docs/bao-cao/de-xuat-2026-12/index.html`: chưa duyệt, chưa làm.
- Đưa thêm câu vào kho luyện tập (nút "Đưa cả … câu vào luyện tập", thử một bài trước); khai kỳ thi; điền `CongThuc`.
- Cho phép hay không: xóa 629 ảnh `docs` không dùng, 20 nhánh cũ, 2 tài liệu bàn giao lỗi thời.
- PR #6 (đổi tông màu): quyết gộp hay đóng.
