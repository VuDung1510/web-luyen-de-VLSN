# Báo cáo Pha 21 — Để dành câu cho đề kiểm tra (Code.gs 1.23.0)

Mục tiêu khớp: **M4 (chính)** đánh giá đúng năng lực · M3 luyện đề chân thật · M1 vẫn đủ câu để luyện.

Đặc tả: `docs/spec/pha-21-de-danh-cau.md` (thầy duyệt 24/12/2026, chốt Q1–Q5 theo đề xuất). Nhánh `claude/sau-pha-20`, **chờ thầy duyệt báo cáo và cho gộp `main`**.

## Tóm tắt (cho giáo viên)
1. **Hộp chọn phần trăm:** Ngân hàng → "Đưa cả … câu vào luyện tập" hỏi thầy muốn để dành bao nhiêu (mặc định 30%), có bảng số câu trước khi bấm. Máy chia riêng từng bài, từng phần. Bấm lại nhiều lần không ăn dần vào phần để dành.
2. **Nhãn và bộ lọc:** câu nào đang ở luyện tập thì có nhãn; ô lọc "Luyện tập" tìm lại câu đang để dành.
3. **Ma trận 1 chạm:** lấy câu để dành trước. Thiếu thì mới lấy câu đã ở luyện tập, và báo rõ mấy câu, phần nào. Trang soạn đề cũng ghi nhãn ở từng câu đó.
4. **Sau khi thi:** đề đã đóng và cho xem lời giải thì lần bấm sau câu của đề được đưa vào luyện tập cho em ôn.

![](anh/pha-21/hop-chon.jpg)
![](anh/pha-21/ma-tran-soan-de.jpg)

Học sinh không thấy gì khác. Máy chủ 1.22.0 vẫn chạy như cũ cho tới khi thầy dán bản mới.

## Soát code (`pha-21-soat-code.md`)
0 lỗi nặng, 4 vừa, 6 nhẹ; đã sửa 9, để nguyên 1 lỗi nhẹ có lý do. Đáng kể nhất: câu giống hệt nằm ở hai chương làm phần để dành hụt khi thầy làm từng chương; bản giống hệt của câu trong đề chưa đóng vẫn vào luyện tập. Sau khi sửa: 8 300 kho ngẫu nhiên, mỗi kho 8 lần bấm, không lần nào hụt.

## Kiểm thử (`pha-21-kiem-thu.md`)
TC-21.1 đến 21.15 đạt sau khi sửa một lỗi vừa (phím Tab không tới được nút trong hộp có phần gập). TC-21.16: chạy toàn bộ 96 bộ: 93 đạt, 1 lỗi đã biết từ trước (TC-5.1), 2 trượt (`pha12.test`, `pha16-kiem-thu.test`). Hai bộ trượt là lỗi của bài thử, bản `main` cũ cũng trượt như vậy: một bài vắt qua nửa đêm khi chạy sau 23 giờ, một bài hẹn giờ lệch vài mili giây. Đã sửa cách đặt giờ, giữ nguyên điều kiện kiểm tra, chạy lại đạt ở 4 mốc giờ giả. Bài thử Pha 14 và Pha 18 cũng được sửa lỗi nửa đêm tương tự.

## Khách hàng dùng thử (`pha-21-khach-hang.md`)
Luyện hết cả chương rồi làm đề kiểm tra 28 câu lấy từ câu để dành: **trùng 0 trên 28 câu**. Chấm M1 3 điểm, M3 4 điểm, M4 4 điểm. Phía học sinh sẵn sàng. Ba góp ý ở màn của thầy đã sửa:
1. Xem thử 0% rồi Hủy thì lần sau hộp không còn mở ở 0%.
2. Không còn hai dòng "không đủ câu" và "đã đủ" đứng cạnh nhau.
3. Bấm "Đưa vào luyện tập" ở giỏ câu thì có lời nhắc về câu để dành.

Ba điểm này sửa sau lượt dùng thử; kiểm bằng `tests/pha21.e2e.js`, khách hàng chưa thử lại.

## Lưu ý
- **Giới hạn 3000 câu đang bật.** Kho dùng được 5369 câu: để dành 30% thì đưa vào khoảng 3758 câu, web sẽ chặn. Nên đưa các chương cần nhất trước.
- Để dành 30% của một chương 200 câu (kho giả) có 36 câu Phần I, đủ khoảng 2 đề 28 câu. Hết thì ma trận lấy câu đã ở luyện tập và báo.
- Câu gõ tay hoặc nhập từ Word không có mã kho nên máy không biết có trùng luyện tập hay không.
- Tốc độ mới đo trên máy giả lập, chưa đo trên máy chủ thật.

## Câu hỏi cho thầy (ngoài phạm vi pha)
Đề mới tạo từ Ngân hàng đang mặc định **hiện lời giải ngay sau khi nộp** và **không giới hạn số lần làm**. Thầy quên đổi thì em nộp trước có thể chuyền lời giải cho em nộp sau, câu để dành cũng thành câu lộ. Đề xuất: đề loại Kiểm tra mặc định hiện lời giải sau khi đóng đề, làm 1 lần; thầy vẫn đổi được từng đề. Chưa làm, chờ thầy.

## Việc giáo viên cần làm
Dán Code.gs 1.23.0 theo `docs/VIEC-GIAO-VIEN.md` sau khi gộp `main`. Không cần chạy `setup`.
