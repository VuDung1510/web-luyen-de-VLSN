# Báo cáo Pha 22 — Bớt phần trò chơi (chỉ giao diện, máy chủ giữ 1.23.0)

Mục tiêu khớp: **M5 (chính)** dễ dùng · M3 luyện đề chân thật, bớt so bì · M6 giữ hứng thú và thói quen.

Đặc tả: `docs/spec/pha-22-bot-tro-choi.md` (thầy duyệt gói C ngày 25/12/2026, C1 đổi hướng). Nhánh `claude/sau-pha-20`, **thầy duyệt 25/12/2026, gộp `main` bằng PR #20**.

## Tóm tắt (cho giáo viên)
1. **C1, thẻ mở từ ảnh:** nền tên và huy hiệu trưng không còn hiện sẵn ở danh sách. Em bấm vào ảnh nhân vật thì thẻ mở ra; ở Nhóm bấm vào tên cũng được. Bấm ảnh của mình thì đổi được nền tên và huy hiệu trưng ngay trong thẻ.
2. **C2, bỏ trang Nhiệm vụ:** bấm dòng "Nhiệm vụ hôm nay" ở trang chủ thì mở một hộp: việc hôm nay, lý do, nút làm ngay, đổi 1 nhiệm vụ.
3. **C4, gọn huy hiệu và cấp:** chỉ hiện huy hiệu mới mở, tối đa 3 cái gần mở, cấp đang ở và cấp sau. Phần còn lại nằm trong mục bấm mở.
4. **C5, ẩn xếp hạng XP tuần:** thầy gạt một công tắc ở Cài đặt (`docs/VIEC-GIAO-VIEN.md`).
5. **C3, cuốn lịch tự trang trí:** mới có bản mẫu `docs/spec/mau/c3-cuon-lich.html` (đã vẽ lại chữ, tranh, giao diện theo góp ý của thầy), chưa làm vào web.

![](anh/pha-22/giao-dien.jpg)

XP, huy hiệu, nền tên các em đã có không đổi. Không phải dán lại Code.gs.

## Soát code
0 lỗi nặng, 3 nên sửa, 6 nhẹ. Đã sửa 8. Để lại 1: thẻ mở từ Hỏi đáp chưa có huy hiệu trưng vì máy chủ không gửi kèm; bổ sung ở lần nâng Code.gs sau nếu thầy muốn.

## Kiểm thử độc lập (`tests/pha22-kiem-thu.e2e.js`)
121 kiểm tra, lượt đầu trượt 4, đã sửa cả 4 và chạy lại đạt:
1. Ảnh trong Hỏi đáp bị kéo giãn khi lời giảng dài.
2. Họ tên dài bị cắt trên nền tên ở máy 360 px.
3. Mất mạng lúc tải huy hiệu trưng thì thẻ báo nhầm là em chưa có nhóm.
4. Em chưa chọn nhân vật bấm nhãn "Huy hiệu mới" thì không tới trang Huy hiệu.

Toàn bộ các bộ kiểm thử: 99 bộ, 97 đạt, 1 lỗi đã biết từ trước (TC-5.1), 1 trượt (`pha16-kiem-thu`: nút ảnh ở Hỏi đáp cao 36 px thay vì 44 px). Đã sửa bằng một dòng CSS rồi chạy lại 12 bộ có dùng thẻ, Nhóm, Hỏi đáp: đều đạt; không chạy lại toàn bộ sau dòng CSS đó. Trong lượt chạy lại, `pha14.e2e` trượt một lần do bài thử tải lại trang quá sớm; đã sửa cách mở trang, giữ nguyên điều kiện kiểm, chạy lại ba lần đều đạt.

## Khách hàng dùng thử (`pha-22-khach-hang.md`)
Chấm M3 3 điểm, M5 4 điểm, M6 4 điểm; các mục tiêu khác không chạm tới. Năm góp ý đã sửa:
1. Trang Nhóm có dòng nhắc bấm vào ảnh hoặc tên để xem thẻ.
2. Ở trang chủ, "Nhiệm vụ hôm nay" là chữ đậm của dòng; bấm ảnh nhân vật thì tới Thành tích.
3. "Gần mở" không còn liệt kê ba mốc lên cấp cùng lúc.
4. Lưu huy hiệu trưng xong thì thẻ của em mở ra.
5. Em chưa có nhóm không còn thấy hai câu trái nhau trong thẻ.

Năm điểm này sửa sau lượt dùng thử. Mục 1 đến 4 có bài thử tự động; mục 5 chưa có bài thử riêng. Khách hàng chưa thử lại.

## Còn để ý
- Bảng Thi đua dùng biệt danh, nhưng thẻ của bạn vẫn có nền tên. Bạn cùng nhóm nhớ nhân vật, cấp và nền của nhau thì có thể đoán ra ai.
- Nhiệm vụ ngày vẫn tính xong khi em chọn bừa, miễn là đủ thời gian làm bài (có từ trước pha này).
