# Trạng thái dự án — sổ giao ca giữa các phiên

> Mỗi phiên Claude **đọc file này đầu phiên** (hook `.claude/hooks/dau-phien.sh` tự in bản mới nhất trên mọi nhánh)
> và **sửa file này trước khi kết thúc** (đổi dòng của mình, ghi ngày). Ngắn gọn, chỉ ghi điều đang đúng **bây giờ**;
> lịch sử để trong git log, `docs/tien-do/index.html` (LOG) và Google Doc.
> Không ghi mật khẩu, PIN, dữ liệu học sinh.

Cập nhật lần cuối: 22/12/2026 (phiên Pha 15–17)

## Đang làm
| Việc | Nhánh | Phiên / người giữ | Bước hiện tại |
|---|---|---|---|
| Pha 18 Nước rút trước kỳ thi | `claude/epic-davinci-zozcvu` | phiên Pha 15–18 | Thầy bảo làm Pha 18 trước khi gộp đợt B (22/12). Thiết kế + đặc tả `docs/spec/pha-18-nuoc-rut.md`, trang mẫu `docs/spec/mau/pha-18.html`: thầy duyệt Q1–Q9 ngày 22/12. Máy chủ + giao diện xong; **soát code xong, đã sửa** (Code.gs 1.19.3, `docs/bao-cao/pha-18-soat-code.md`; `tests/pha18.test.js` 26 ca, `tests/pha18.e2e.js` 37 kiểm tra). Thầy chốt 5 điểm sau soát (22/12). **Kiểm thử độc lập xong: đạt**, 8 lỗi đã sửa ở 1.19.3 (`docs/bao-cao/pha-18-kiem-thu.md`). Đang: khách hàng → báo cáo. Dán ở đợt C. Pha 14–17 xong, Code.gs 1.18.3 chờ dán đợt B. |
| Pha 19 Thử thách tháng, thử thách lớp | `claude/epic-davinci-zozcvu` | phiên Pha 15–18 | **Bản nháp thiết kế**, chờ thầy duyệt Q1–Q8: `docs/spec/pha-19-thu-thach.md`, trang mẫu `docs/spec/mau/pha-19.html` (8 màn). Chưa viết code. |

Quy tắc: **một nhánh chỉ một phiên đẩy lên**. Muốn làm việc khác khi nhánh đang có phiên giữ → mở nhánh mới từ `main`.

## Đã gộp vào main gần đây
- PR #12 (16/12): đồng bộ giữa các phiên (hook đầu phiên, file này).
- PR #11 (16/12): đồng bộ sau khi dán Code.gs 1.14.3.
- PR #10, #9, #8 (15/12): TC-5.8; Pha 10–13 game hóa; menu ☰.

## Chưa gộp vào main
- `claude/epic-davinci-zozcvu`: Pha 14 Huy hiệu (xong, Code.gs 1.15.3) + Pha 15 (xong, Code.gs 1.16.3; đã gộp `main` sau PR #12) + Pha 16 (xong, thầy duyệt 20/12; Code.gs 1.17.3) + Pha 17 (xong, thầy duyệt 22/12; Code.gs 1.18.3). Code.gs dán ở **đợt B** (bản cuối 1.18.3).
- PR #6 `giao-dien-tong-vatly` (đổi tông màu) — đang mở, chờ thầy quyết.

## Máy chủ Apps Script
- Bản đang chạy thật: **1.14.3** (thầy dán 15/12/2026, đợt A). Bản kế tiếp dán ở đợt B.

## Chờ thầy
- Duyệt thiết kế Pha 19 (Q1–Q8 cuối `docs/spec/pha-19-thu-thach.md`).
- Chọn: gộp nhánh `claude/epic-davinci-zozcvu` (Pha 14–17) vào `main` (em mở PR khi thầy bảo), rồi dán Code.gs 1.18.3 (đợt B).
- PR #6 (đổi tông màu): quyết gộp hay đóng.
