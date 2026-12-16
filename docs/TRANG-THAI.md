# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 16/12/2026

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Pha 15 — Loại đề và biệt danh | `claude/epic-davinci-zozcvu` | phiên Pha 15 | Xong thiết kế 9 màn + đặc tả, **chờ thầy duyệt Q1–Q8** (`docs/spec/pha-15-loai-de-biet-danh.md`) |
| Đồng bộ giữa các phiên (hook đầu phiên, file này) | `claude/dong-bo-phien` | phiên đồng bộ | PR vào `main`, chờ thầy gộp |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- `claude/epic-davinci-zozcvu`: Pha 14 Huy hiệu (xong, Code.gs 1.15.3) + Pha 15 (đang thiết kế). Code.gs 1.15.x dán ở **đợt B** (sau Pha 17).
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Máy chủ Apps Script
- Bản đang chạy thật: **1.14.3** (thầy dán 15/12/2026, đợt A). Bản kế tiếp dán ở đợt B.

## Chờ thầy
- Duyệt thiết kế + đặc tả Pha 15 (Q1–Q8).
- Gộp PR đồng bộ giữa các phiên (`claude/dong-bo-phien`).
