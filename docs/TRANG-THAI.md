# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 22/12/2026 (phiên Pha 15–19)

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Pha 19 Thử thách tháng, thử thách lớp | `claude/epic-davinci-zozcvu` | phiên Pha 15–19 | **Xong, chờ thầy duyệt báo cáo** `docs/bao-cao/pha-19.md` (2 câu hỏi). Code.gs **1.20.3**, là bản cuối của đợt C nếu thầy không đổi gì. |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #12 (16/12): đồng bộ giữa các phiên (hook đầu phiên, file này).
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- `claude/epic-davinci-zozcvu`: Pha 14 Huy hiệu (xong, Code.gs 1.15.3) + Pha 15 (xong, Code.gs 1.16.3; đã gộp `main` sau PR #12) + Pha 16 (xong, thầy duyệt 20/12; Code.gs 1.17.3) + Pha 17 (xong, thầy duyệt 22/12; Code.gs 1.18.3) + Pha 18 Nước rút (xong, thầy duyệt 22/12; Code.gs 1.19.5) + Pha 19 (xong, chờ duyệt; 1.20.3). Đợt B: bản cuối 1.18.3; đợt C: bản cuối của Pha 19.
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Máy chủ Apps Script
- Bản đang chạy thật: **1.14.3** (thầy dán 15/12/2026, đợt A). Bản kế tiếp dán ở đợt B.

## Chờ thầy
- Duyệt báo cáo Pha 19 và 2 câu hỏi cuối `docs/bao-cao/pha-19.md` (sửa câu siêu nhanh có góp cho lớp không; một câu lên màu hai lần tính 1 hay 2).
- Chọn: gộp nhánh `claude/epic-davinci-zozcvu` (Pha 14–17) vào `main` (em mở PR khi thầy bảo), rồi dán Code.gs 1.18.3 (đợt B).
- PR #6 (đổi tông màu): quyết gộp hay đóng.
