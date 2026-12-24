# Pha 21 — Kiểm thử độc lập

Người kiểm thử viết kịch bản theo đặc tả `docs/spec/pha-21-de-danh-cau.md`, không đọc mã tính năng trước. Hai bộ: `tests/pha21-kiem-thu.test.js` (máy chủ) và `tests/pha21-kiem-thu.e2e.js` (giao diện). Lượt đầu chạy trên commit `78265c8`: TC-21.1 đến 21.14 đạt, TC-21.15 trượt vì KT-1.

| Mã | Mức | Lỗi | Xử lý |
|---|---|---|---|
| KT-1 | Vừa | Hộp có dòng "N bài không còn đủ câu để dành" thì phím Tab không tới được nút Hủy và nút Đưa câu | Đã sửa ở hộp dùng chung (`common.js`), nên mọi hộp có phần gập đều hết lỗi này |

## Kết quả

| TC | Nội dung | Bằng chứng |
|---|---|---|
| 21.1 | Bài 70/12/18 câu, để dành 30% | đưa 49/8/13, để dành 21/4/5; số xem trước bằng số ghi thật |
| 21.2 | Bấm lại, dừng giữa chừng | lần hai thêm 0; dừng sau 1, 7, 33, 69 câu rồi bấm lại vẫn ra 49/8/13 |
| 21.3 | Kho thêm 10 câu Phần I | đưa thêm 7, để dành thêm 3 |
| 21.4 | 0%, phần có 1 câu, nhiều bài | 0% đưa đúng tập câu như 1.22.0; đúng tỉ lệ từng bài, từng phần |
| 21.5 | Câu thầy đã tắt | không bị bật lại |
| 21.6 | Câu trong đề | đề chưa đóng thì để yên; đóng và cho xem thì lần sau được đưa |
| 21.7 | Câu giống hệt | 0 trên 20 cặp bị tách |
| 21.8 | Nhãn, bộ lọc | số câu khớp; nút "Đưa cả …" không đổi theo bộ lọc Luyện tập |
| 21.9 | Ma trận 1 chạm | đủ câu mới thì 0 câu ở luyện tập; thiếu thì báo đúng từng phần |
| 21.10 | Đề gốc, trang soạn đề | nhãn đúng câu, trước và sau khi lưu |
| 21.11 | Giới hạn 3000 câu | tính cả câu đang bật; vượt thì không gửi lệnh ghi |
| 21.12 | Học sinh | gọi lệnh mới bị chặn; dữ liệu học sinh nhận không đổi |
| 21.13 | Máy chủ 1.22.0, giao diện mới | màn Ngân hàng giống bản cũ, không lỗi |
| 21.14 | Tốc độ | xem dưới |
| 21.15 | 390×844, 360×800, 1280×800, bàn phím | không kéo ngang; dùng được bằng bàn phím sau khi sửa KT-1 |
| 21.16 | Mọi bộ kiểm thử cũ | xem `pha-21.md` |

## Tốc độ (TC-21.14)
Kho giả 15 000 câu, 3000 câu luyện tập, **trên máy giả lập, không phải Apps Script thật**. Số đo sau khi sửa S-3; mỗi ô là lúc đệm trống / có đệm, tính bằng mili giây.

| Việc | 1.23.0 | 1.22.0 |
|---|---|---|
| Mở danh sách | 1010 / 26 | 974 / 16 |
| Ma trận 18-4-6 | 1096 / 47 | 840 / 32 |
| Mở hộp chọn (tính đủ 5 mức) | 1156 / 158 | không có |

Trước khi sửa S-3, mở hộp chọn mất khoảng 8,9 giây. Máy chủ mới đọc thêm trang `LuyenTap` một lần khi đệm trống.

## Ghi chú đặc tả
- Dòng "Để dành" trong bảng chỉ đếm câu chưa đưa vào; câu thầy đã tắt được đếm riêng ở dòng "thầy đã tắt", dù vẫn tính vào phần cần để dành.
- Đổi phần trăm rồi bấm Hủy thì lần sau hộp vẫn nhớ mức vừa chọn.
