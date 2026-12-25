# Pha 22 — Bớt phần trò chơi (gói C)

Thầy duyệt 25/12/2026. Khớp mục tiêu **M5** (gọn, dễ hiểu), **M6** (trò chơi là phụ), **M3** (không so bì). Chỉ giao diện, Code.gs giữ 1.23.0. XP, huy hiệu, nền tên đã có vẫn giữ nguyên.

## Thay đổi
**C1. Nền tên và huy hiệu trưng chỉ hiện khi bấm vào ảnh nhân vật.**
- Trong danh sách (Nhóm, Hỏi đáp, bảng Thi đua và Luyện tập) tên là chữ thường. Khung vàng Đỉnh vẫn ở quanh ảnh.
- Bấm ảnh của bạn: mở thẻ có ảnh lớn, tên trên nền, cấp, tối đa 3 huy hiệu trưng kèm tên. Bảng xếp hạng dùng biệt danh, không có huy hiệu trưng. Thẻ mở từ Hỏi đáp cũng chưa có huy hiệu trưng vì máy chủ không gửi kèm; bổ sung ở lần nâng Code.gs sau nếu thầy muốn.
- Ở Nhóm có một dòng nhắc "Bấm vào ảnh hoặc tên để xem thẻ và huy hiệu của bạn"; bấm vào tên cũng mở thẻ (khách hàng góp ý).
- Lưu huy hiệu trưng xong thì thẻ của em tự mở để em thấy ngay.
- Bấm ảnh của mình, hoặc nút "Thẻ của em" ở trang Thành tích: thêm chỗ chọn nền tên và nút "Chọn huy hiệu". Chỉ liệt kê nền đã mở và một dòng ghi nền sắp mở.
- Bỏ khung "Nền tên" ở trang Nhân vật và khung "Trưng ở thẻ nhóm" ở trang Huy hiệu.

**C2. Bỏ trang Nhiệm vụ.** Dòng nhiệm vụ ở trang chủ mở một hộp: các việc hôm nay, lý do, nút làm ngay, Đổi 1 nhiệm vụ, Xem Thành tích (có huy hiệu mới thì là Xem huy hiệu mới; bấm thẳng nhãn "Huy hiệu mới" ở trang chủ vẫn tới trang Huy hiệu). Địa chỉ cũ `#/thanh-tich/nhiem-vu` về trang chủ và mở hộp đó. Còn nhiệm vụ thì chữ đậm của dòng là "Nhiệm vụ hôm nay", tên nhân vật là chữ nhỏ; bấm ảnh nhân vật thì tới Thành tích. Xong hết nhiệm vụ thì cả dòng dẫn tới Thành tích. Em chưa chọn bạn đồng hành: bấm dòng "Nhiệm vụ hôm nay" mở hộp, bấm chỗ khác thì đi chọn bạn đồng hành. Mùa nước rút: thẻ Nước rút có nút Đổi 1 nhiệm vụ.

**C3. Cuốn lịch học sinh tự trang trí.** Mới có bản mẫu `docs/spec/mau/c3-cuon-lich.html`, thầy đã duyệt. Làm thật ở Pha 23 (`docs/spec/pha-23-cuon-lich.md`).

**C4. Thu gọn huy hiệu và 10 cấp.** Trang Huy hiệu hiện huy hiệu mới mở (không có thì 3 cái mở gần đây) và tối đa 3 cái gần mở (cùng một thang như lên cấp 5, 8, 10 thì chỉ lấy mốc gần nhất); cả bộ sưu tập nằm trong mục bấm mở. Trang Nhân vật hiện cấp đang ở và cấp sau; cả 10 cấp nằm trong mục bấm mở.

**C5. Ẩn xếp hạng XP tuần.** Dùng công tắc có sẵn "Xếp hạng XP tuần" (`CHO_XH_XP_TUAN`) ở trang quản trị → Cài đặt, chọn Tắt. Không sửa mã, cần thì bật lại được.

## Nghiệm thu
| Mã | Kiểm |
|---|---|
| TC-22.1 | Danh sách không có nền tên, huy hiệu trưng; bấm ảnh mở đúng thẻ; bảng xếp hạng không lộ tên thật; Esc đóng thẻ và trỏ về ảnh vừa bấm; vùng bấm ≥ 44 px |
| TC-22.2 | Bấm dòng nhiệm vụ ở trang chủ mở hộp tại chỗ; làm ngay và đổi nhiệm vụ chạy; vào bài thì hộp tự đóng |
| TC-22.3 | Địa chỉ cũ của trang Nhiệm vụ về trang chủ và mở hộp; tắt nhiệm vụ hoặc máy chủ cũ thì chỉ về trang chủ |
| TC-22.4 | Nước rút: đổi được nhiệm vụ từ thẻ Nước rút |
| TC-22.5 | Huy hiệu: chỉ mới mở và ≤ 3 gần mở; bộ sưu tập thu lại; xem một bộ rồi quay lại thì vẫn đang mở |
| TC-22.6 | Nhân vật: đúng 2 cấp (cấp 10 thì 1); "Xem cả 10 cấp" đủ 10 |
| TC-22.7 | Tắt `CHO_XH_XP_TUAN`: bảng xếp hạng không còn thẻ XP tuần, địa chỉ cũ về bảng theo đề |
| TC-22.8 | 390 px và 360 px không tràn ngang, sáng và tối; hai hộp chồng nhau thì phím Tab, Esc chỉ tác động hộp trên cùng |
