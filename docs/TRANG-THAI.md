# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 16/12/2026 (phiên Pha 15)

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Pha 15 — Loại đề và biệt danh | `claude/epic-davinci-zozcvu` | phiên Pha 15 | **Xong**, báo cáo `docs/bao-cao/pha-15.md` (Code.gs 1.16.2). Chờ thầy trả lời 5 câu hỏi; trả lời xong thì sửa theo ý thầy rồi sang Pha 16 |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #12 (16/12): đồng bộ giữa các phiên (hook đầu phiên, file này).
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- `claude/epic-davinci-zozcvu`: Pha 14 Huy hiệu (xong, Code.gs 1.15.3) + Pha 15 (xong, Code.gs 1.16.2; đã gộp `main` sau PR #12). Code.gs dán ở **đợt B** (sau Pha 17).
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Máy chủ Apps Script
- Bản đang chạy thật: **1.14.3** (thầy dán 15/12/2026, đợt A). Bản kế tiếp dán ở đợt B.

## Chờ thầy
- **Pha 15: trả lời 5 câu hỏi** ở `docs/bao-cao/pha-15.md`: (1) bảng Kiểm tra hiện lúc giờ đóng + thời gian làm bài + 2 phút; (2) bấm Đóng đề sớm thì bảng hiện theo giờ bấm; (3) Thi đua chỉ tính lượt đầu; (4) cấm "chó", "vãi" (khi gõ có dấu); (5) bạn cùng nhóm đoán được biệt danh của nhau.
- Chọn: gộp nhánh `claude/epic-davinci-zozcvu` (Pha 14 + 15) vào `main` bây giờ hay đợi hết đợt B — nhánh chưa có PR.
- PR #6 (đổi tông màu): quyết gộp hay đóng.
