# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 23/12/2026 (phiên Pha 15–19)

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| (không có việc đang làm) | — | — | Pha 14–19 đã vào `main`; chờ thầy dán Code.gs 1.20.4. |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #13 (23/12): game hóa Pha 14–19, Code.gs 1.20.4 (gồm cả đợt B và C).
- PR #12 (16/12): đồng bộ giữa các phiên (hook đầu phiên, file này).
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Máy chủ Apps Script
- Bản đang chạy thật: **1.14.3** (thầy dán 15/12/2026, đợt A). Bản kế tiếp: **1.20.4** (đợt B + C, đã ở `main`).

## Chờ thầy
- Dán thẳng Code.gs 1.20.4 từ `main`, chạy `setup`, triển khai Phiên bản mới, chạy `kiemTraSauTrienKhai` (docs/VIEC-GIAO-VIEN.md), báo lại kết quả.
- PR #6 (đổi tông màu): quyết gộp hay đóng.
