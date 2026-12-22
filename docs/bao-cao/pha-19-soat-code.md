# Pha 19 — Soát code (vai độc lập)

**Phạm vi:** commit `196e63a` (máy chủ, Code.gs 1.20.0) và `4b870d6` (giao diện), đối chiếu `docs/spec/pha-19-thu-thach.md`. Kiểm chứng bằng script trên `tests/gas-shim.js`; giao diện chỉ đọc mã.

## Tóm tắt cho giáo viên
- **0 lỗi nặng, 3 vừa, 6 nhẹ.** Đã sửa hết ở **Code.gs 1.20.1**; riêng G-7 mới ghi rõ chữ, cách đếm chờ thầy chọn.
- Không thấy đường nào thưởng hai lần, mất phần góp khi nhiều em nộp cùng lúc, lộ tên hay số của bạn, hoặc làm hỏng bài nộp.

| Mã | Mức | Lỗi | Đã sửa |
|---|---|---|---|
| G-1 | Vừa | Google Sheets lỗi đúng lúc lớp chạm mốc: XP mốc tháng vẫn vào tổng nhưng không có nhật ký, không báo cho em | Tách phần lớp ra khỏi phần tháng; lớp được chốt "đạt" ở lần mở web sau |
| G-2 | Vừa | Nhiều em cùng mở web lúc lớp vừa đạt, em chờ lâu thì mất cả dòng và mục Thử thách | Vẫn hiện tiến độ, lần mở sau nhận thưởng |
| G-3 | Vừa | Luyện tập đang tắt vẫn mở được thử thách "câu sửa", không em nào góp được | Khóa loại này và nói rõ mục nào đang tắt |
| G-4 | Nhẹ | Thầy thêm ngày nghỉ cuối tháng: web báo "đã đạt" nhưng không có XP, tem | Ghi "nhận ở ngày học kế tiếp"; sang tháng thì bù |
| G-5 | Nhẹ | Em vào thẳng Thành tích thì nhận +50 mà không thấy khung chúc mừng, lời hứa | Khung hiện ở cả trang Thành tích |
| G-6 | Nhẹ | Câu giải thích mục tiêu giảm so với số 21 cố định | So với số thầy đặt |
| G-7 | Nhẹ | "Sửa 200 câu" nhưng câu đi đỏ → vàng → xanh tính 2 | Ghi rõ "mỗi lần lên màu tính 1"; hỏi thầy |
| G-8 | Nhẹ | Đặt thưởng 0 XP thì hiện "+0 XP" | Ẩn phần XP |
| G-9 | Nhẹ | Link sửa thử thách đã xong ra form mở mới; tắt Sổ tay thì không sửa được thử thách đang chạy; ô lịch, vùng chạm | Đã sửa cả |

Người làm bổ sung 5 ca vào `tests/pha19.test.js` (tổng 23 ca).
