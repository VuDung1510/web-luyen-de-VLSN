# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 18/12/2026 (phiên Pha 15–16)

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Pha 16 — Bạn đồng hành B: học cùng nhau | `claude/epic-davinci-zozcvu` | phiên Pha 15–16 | **Xong** (Code.gs 1.17.2): soát code, kiểm thử độc lập, khách hàng, báo cáo `docs/bao-cao/pha-16.md`. **Chờ thầy duyệt** báo cáo + 1 câu hỏi (từ tục gõ không dấu) |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #12 (16/12): đồng bộ giữa các phiên (hook đầu phiên, file này).
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- `claude/epic-davinci-zozcvu`: Pha 14 Huy hiệu (xong, Code.gs 1.15.3) + Pha 15 (xong, Code.gs 1.16.3; đã gộp `main` sau PR #12) + Pha 16 (xong, chờ thầy duyệt; Code.gs 1.17.2). Code.gs dán ở **đợt B** (sau Pha 17).
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Máy chủ Apps Script
- Bản đang chạy thật: **1.14.3** (thầy dán 15/12/2026, đợt A). Bản kế tiếp dán ở đợt B.

## Chờ thầy
- Duyệt báo cáo Pha 16 (`docs/bao-cao/pha-16.md`) và câu hỏi 1 (từ tục gõ không dấu).
- Chọn: gộp nhánh `claude/epic-davinci-zozcvu` (Pha 14 + 15 + 16) vào `main` bây giờ hay đợi hết đợt B — nhánh chưa có PR.
- PR #6 (đổi tông màu): quyết gộp hay đóng.
