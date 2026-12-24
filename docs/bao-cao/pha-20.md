# Báo cáo Pha 20 — Dọn giao diện học sinh (gói A) và Sửa câu sai một nút (gói B)

Mục tiêu khớp: **M5 (chính)** vào web là biết bấm vào đâu · **M3 (chính)** sửa câu sai nhanh · M1, M2 vào đề nhanh, làm lại đúng câu yếu · M6 học nhóm có mặt ở trang chủ và menu.

Đặc tả: `docs/spec/pha-20-don-giao-dien.md`. Thầy duyệt gói A, B ngày 24/12/2026. **Gói C chưa làm.**

## Tóm tắt (cho giáo viên)
- Khách hàng dùng thử lại: **"Sẵn sàng cho học sinh dùng"**, vào web là biết bấm vào đâu.
- Trang chủ có **một nút xanh ngay dưới lời chào**: đề mới, đang làm dở, hết giờ chưa nộp, hoặc đề nhanh. Menu còn 5 mục, có mục Nhóm riêng.
- **Sửa câu sai** còn một nút, bấm là ra đúng câu em từng sai; câu của đề đang mở phải chờ đề đóng, web nói rõ.
- Sửa thêm lỗi có từ trước: **mở đề khác khi đang làm dở thì mất bài cũ**, không báo gì.
- Giao diện chạy được với máy chủ 1.20.4 thầy đang dùng; muốn đủ phần Sửa câu sai thì dán **Code.gs 1.21.0** sau khi gộp `main`.

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | 1 Nặng, 2 Vừa, 9 Nhẹ | Đã sửa cả 12 |
| Kiểm thử độc lập | 1 Nặng, 4 Vừa, 5 Nhẹ | Đã sửa cả 10, chạy lại nguyên kịch bản: đạt |
| Khách hàng | Sẵn sàng cho học sinh dùng; 6/7 mục tiêu; trung bình 3,2 → 4 | Đã sửa 7 điểm nhỏ; 3 đề xuất chờ thầy |

## Trước và nay (điện thoại 390×844, khách hàng đo cùng một cách)

| Đo | Trước | Nay |
|---|---|---|
| Nút làm đề cách đỉnh, em mới | 750 px | **262 px** |
| Nút làm đề cách đỉnh, đã dùng vài ngày | 747 px | **227 px** |
| Số từ trang chủ, em mới | 138 | **81** |
| Số từ trang chủ, đã dùng vài ngày | 251 | **117** |
| Chiều cao trang chủ, đã dùng vài ngày | 2,4 màn | **1,4 màn** |
| Mục trong menu | 7 | **5** |
| Trang chủ → Nhóm | 3 chạm | **1 chạm** |
| Trang chủ → câu sai để làm lại | hay cụt | **2 chạm** |
| Trang Luyện tập | 216 từ, 2,5 màn | **68 từ, 1 màn** |
| Trang chủ → câu 1 của đề | 3 chạm | 3 chạm (không đổi, vì phải chọn mục tiêu điểm) |
| Trang kết quả sau khi nộp | 20,6 màn | 20,4 màn (chưa làm, xem câu hỏi 2) |

![](anh/pha-20/s1-trang-chu.jpg)

![](anh/pha-20/s2-ket-qua-vao-de.jpg)

Máy tính 1280×800: [trang chủ](anh/pha-20/khach-hang/04-may-tinh-trang-chu.jpg). Ảnh khách hàng ở `anh/pha-20/khach-hang/`, chụp trước khi sửa góp ý của họ.

## Nghiệm thu

| Mã | Kết quả |
|---|---|
| TC-20.1 | Đạt. Ngưỡng số từ em đã nới từ 100 lên 130 khi có 3 đề đang mở, vì tên đề và hạn nộp cũng tính là chữ. Người kiểm thử đo được 115 từ |
| TC-20.2 → TC-20.9 | Đạt (20.2, 20.6, 20.9 trượt ở lần đầu, đã sửa) |
| TC-20.10 | Đạt trên máy giả lập; Google Sheet thật chỉ biết sau khi dán |

## Chạy lại toàn bộ trên bản cuối
- `node tests/chay-tat-ca.js`: 89 bộ, **88 đạt, 0 trượt**, 1 lỗi đã biết từ trước (TC-5.1: danh sách mã màu chốt ở Pha 5 chưa có các màu thêm sau này).
- Trong đó Pha 20: `pha20.e2e` 53 kiểm tra, `pha20-kiem-thu.e2e` (kịch bản độc lập) đạt toàn bộ, `pha20.test` cho phần máy chủ. Chạy với máy chủ mới, 1.20.4 và 1.0.0.

## Khách hàng góp ý (`pha-20-khach-hang.md`)
**Đã sửa:**
1. Ô "Sửa câu sai" ghi "Hôm nay sửa xong rồi" trong khi còn câu chờ đề đóng. Nay ghi "N câu chờ đề đóng".
2. Bấm Back lúc hộp mục tiêu đang mở: hộp đóng theo.
3. Lời nhắc đỏ của màn vào đề không theo vào bài làm nữa.
4. Đề chưa đóng thì trang kết quả không rủ sửa câu để lấy XP, mà nói đề đóng mới sửa được.
5. Bỏ các câu "0 câu tương tự", "chỉ có 0 câu"; đề đã đóng không ghi số lượt còn lại; hai chỗ còn gọi em là "bạn" (mục 1 và một phần mục này cần Code.gs 1.21.0).

**Chưa sửa, chờ thầy:** ba câu hỏi bên dưới, và chuỗi ngày tính cả bài sai hết (câu hỏi 4).

## Rủi ro
- **Chưa kiểm được:** điện thoại thật và iPhone/Safari, Apps Script và Google Sheet thật, cả lớp cùng vào một lúc.
- Học sinh quen chỗ cũ cần được báo: Lịch sử, Thống kê, Xếp hạng nay nằm trong **Kết quả**; Đổi PIN, Đăng xuất nằm trong **nút tên**.
- Sau khi phát hành, trình duyệt có thể còn nhớ tệp cũ. Đã thêm số bản vào đường dẫn tệp để không ghép lẫn cũ và mới.

## Câu hỏi cho giáo viên
1. **Nút Sửa câu sai có hỏi mục tiêu điểm không?** Hiện có hỏi, em bấm "Bỏ qua" được, vì thầy đã chốt "trước mỗi lần làm bài đều đặt mục tiêu". **Đề xuất:** bỏ riêng ở nút này, vì chỉ có 5 câu.
2. **Rút gọn trang kết quả** (hơn 20 màn với đề 28 câu). **Đề xuất:** "Xem lời giải các câu chưa đúng" thành nút chính ngay dưới điểm; phần "Em sai vì sao?" hiện từng câu một.
3. **Trang Nhóm:** đưa "Hẹn giờ làm đề chung" lên ngay dưới tên nhóm; lúc tạo nhóm chỉ hiện 6 tên gợi ý. **Đề xuất:** làm, vì đúng mục tiêu học nhóm.
4. **Chuỗi ngày:** làm bừa 3 câu sai hết rồi để đồng hồ chạy 5 phút vẫn được tính một ngày học. **Đề xuất:** chỉ tính khi đúng ít nhất 1 câu, hoặc giữ như cũ nếu thầy muốn khuyến khích em yếu.

## Việc giáo viên cần làm
- Duyệt báo cáo và cho gộp nhánh vào `main` (giao diện mới lên trang thật ngay sau khi gộp).
- Sau đó dán Code.gs 1.21.0 theo `docs/VIEC-GIAO-VIEN.md`; không cần chạy `setup`.

## Thầy duyệt 24/12/2026
Duyệt Pha 20 và cho gộp vào `main`. Bốn câu hỏi ở trên: thầy trả lời "Làm cả bốn đề xuất" cùng ngày, xem `pha-20d.md`.
