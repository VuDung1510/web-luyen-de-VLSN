# Báo cáo Pha 14 — Huy hiệu

Mục tiêu khớp:
- **M1:** bộ Làm đề và Ba phần đề.
- **M2:** bộ Điểm và tiến bộ.
- **M3:** bộ Sổ tay và sửa lỗi.
- **M4:** hạng Đồng/Bạc/Vàng theo từng chương; thầy xem bộ sưu tập của từng em.
- **M6:** sưu tầm, huy hiệu ẩn, trưng cho nhóm.
- **M7:** hạng chương chỉ ra chương cần ôn; huy hiệu chuỗi ngày giữ nhịp.
- **M5:** trang chủ không thêm gì.

Đặc tả: `docs/spec/pha-14-huy-hieu.md`; trang mẫu: `docs/spec/mau/pha-14.html`.

## Tóm tắt (cho giáo viên)
- Thầy duyệt 15/12/2026, chốt Q1–Q8 theo đề xuất. Hiện mới có học sinh mẫu.
- **Có 87 huy hiệu cố định** chia 10 bộ, cộng 3 hạng **Đồng/Bạc/Vàng cho mỗi chương** em đã làm.
- **Không cộng XP**, không cộng điểm thật.
- **Huy hiệu mở nhờ học thật.** Chỉ bài làm nghiêm túc được tính, và chỉ lượt 1–2 của một đề (như XP). Làm lại lượt 3 trở đi hay chọn bừa thì không mở huy hiệu nào.
- **Lần đầu mở mục Huy hiệu**, máy tính lại từ bài cũ và hiện khung "em đã có sẵn N huy hiệu" một lần.
- **Báo huy hiệu mới:** dòng 🏅 ở trang kết quả, cộng chấm đỏ trên mục Thành tích. Trang chủ không đổi.
- **Riêng tư:** bạn trong nhóm chỉ thấy tối đa 3 huy hiệu em tự chọn trưng. "x% bạn cùng lớp đã có" chỉ là số, và chỉ hiện ở lớp từ 10 em.
- **Thầy:**
  - bảng XP có cột 🏅, bấm tên em để xem bộ sưu tập;
  - khung "Huy hiệu mới tuần này";
  - trang `HuyHieu` để sửa tên, biểu tượng, mô tả hoặc tắt từng huy hiệu;
  - 2 cài đặt mới: `CHO_HUY_HIEU` và `HH_NGAY_TET`.
- **Cần Code.gs 1.15.3**, dán ở **đợt B** (sau Pha 17, xem `docs/VIEC-GIAO-VIEN.md`).
- Kết quả các bước kiểm:

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | Đạt có điều kiện | Đã sửa 6/8 góp ý; 2 góp ý giữ nguyên, có lý do. |
| Kiểm thử độc lập | Đạt có điều kiện | Đã sửa cả 3 lỗi nên sửa. |
| Khách hàng | "Dùng được nhưng nên sửa phần Chương" | Đã sửa 3 điểm, còn **4 câu hỏi cho thầy**. |

## Ảnh

| Thẻ Huy hiệu | Khung "có sẵn" lần đầu | Chi tiết một huy hiệu |
|---|---|---|
| ![](anh/pha-14/03-the-huy-hieu.jpg) | ![](anh/pha-14/02-co-san.jpg) | ![](anh/pha-14/05-chi-tiet.jpg) |

| Hạng chương | Trang kết quả: dòng 🏅 | Thầy: bộ sưu tập của em |
|---|---|---|
| ![](anh/pha-14/07-chuong.jpg) | ![](anh/pha-14/09-ket-qua.jpg) | ![](anh/pha-14/14-gv-bo-suu-tap-em.jpg) |

Ảnh khác ở `anh/pha-14/` (01–15). Ảnh kiểm thử ở `anh/pha-14/kiem-thu/`, ảnh khách hàng ở `anh/pha-14/khach-hang/`.

## Người làm
- **Máy chủ (`Code.gs` 1.15.0 → 1.15.3):**
  - Xét huy hiệu trong cùng lần cộng XP khi nộp bài, nên không thêm lần ghi Sheet. Lỗi ở phần huy hiệu không làm mất XP.
  - Thêm cột `huyHieu` ở `ThanhTich`, trang `HuyHieu` cho thầy, và 4 lệnh mới.
- **Giao diện:** `app.js`, `admin.js`, `style.css`.
  - Chạy được ở chế độ tối.
  - Máy chủ cũ (chưa có huy hiệu) thì không hiện gì.
  - Hộp thoại dùng được bằng bàn phím.
- **Kiểm thử:**
  - `tests/pha14.test.js`: 18 ca.
  - `tests/pha14.e2e.js`: 55 kiểm tra, gồm ca giả lập máy chủ Pha 13.

## Soát code (`docs/bao-cao/pha-14-soat.md`)
Kết luận: **đạt có điều kiện**, không có lỗi Nặng. Đã sửa ở 1.15.1:
- **G-1, ô Huy hiệu quá to:**
  - Chương lấy theo cột Chương.
  - Giữ tối đa 40 chương; ô tối đa 40 000 ký tự, nên không bao giờ chạm giới hạn 50 000 của Google Sheets.
- **G-2, chặn cày bằng làm lại:** làm lại một đề từ lượt 3 trở đi thì không mở huy hiệu nào.
- **G-3, lửa nhóm:** bạn mới vào chỉ được tính lửa từ lúc vào nhóm.
- **G-4, huy hiệu ẩn:** mã thật không còn lộ trong dữ liệu gửi về máy em.
- **G-5:** phần việc đọc nặng chuyển ra ngoài khóa.
- **G-7:** lớp dưới 10 em không hiện %.

Giữ nguyên 2 góp ý nhỏ (G-6, G-8); lý do có trong báo cáo soát.

## Kiểm thử (`docs/bao-cao/pha-14-kiem-thu.md`)
Kết luận: **đạt có điều kiện**, không có lỗi nghiêm trọng. Agent chạy 34 ca phía máy chủ và 55 kiểm tra giao diện, gồm điện thoại, máy tính, chế độ tối, công tắc tắt và dữ liệu hỏng.

Các luật đều đúng ở ca biên:
- mốc bài nghiêm túc;
- ngưỡng Đồng/Bạc/Vàng;
- huy hiệu ẩn theo giờ Việt Nam;
- tính lại từ bài cũ cho cùng kết quả với đếm trực tiếp;
- nộp bài không thêm lần ghi Sheet so với Pha 13.

Đã sửa ở 1.15.2:
- **N-KT1:** bài chưa nghiêm túc không mở huy hiệu nào.
- **N-KT2:** đổi loại lỗi của câu đã khắc phục không gom thêm huy hiệu.
- **N-KT3:** ô Huy hiệu hỏng không còn làm thẻ báo lỗi.
- Cộng 4 góp ý nhỏ: so ngưỡng chưa làm tròn, đếm huy hiệu ẩn đã tắt, focus khi đóng hộp, nút cao 44 px.

## Khách hàng đánh giá (`docs/bao-cao/pha-14-khach-hang.md`)
Điểm: M1 3 · M2 3 · M3 3 · M4 2 · M5 4 · M6 4 · M7 3. Kết luận **"Dùng được nhưng nên sửa phần Chương"**.
- **Khách hàng thích:**
  - Dòng 🏅 ở trang kết quả gắn đúng với việc vừa làm tốt ("Vượt bóng mình", "Sai đâu sửa đó").
  - Khung "có sẵn" chỉ hiện một lần.
  - Huy hiệu chưa mở có thanh tiến độ và ghi cách mở.
  - Bấm bừa để cày không ăn thua.
- **Đã sửa sau góp ý (1.15.3):**
  - **Chương trống sau khi làm đề thi.** Đề mẫu không có cột Chương nên trước đây không lên chương. Giờ câu không ghi Chương thì lấy **Chủ đề, nếu Chủ đề trùng tên một chương có trong ngân hàng câu**. Chủ đề tự đặt khác tên chương vẫn không tính, nên lỗi G-1 không quay lại.
  - **"Gần mở"** ghi thêm cách mở dưới tên huy hiệu.
  - **Huy hiệu bạn trưng trong nhóm:** bấm vào thì hiện tên. Trên điện thoại không có chú thích khi rê chuột nên trước đây em không biết đó là huy hiệu gì.
- **Khách hàng chê, chưa sửa (→ câu hỏi 3, 4):**
  - Bộ Chương nằm thứ 5 trong 10 bộ.
  - Từ trang chủ phải 5 chạm mới xem được một huy hiệu.
  - Bạn trưng "Chạm mốc 8" là đã lộ một phần điểm.

| "Gần mở" có cách mở | Huy hiệu bạn trưng (đã bấm xem tên) |
|---|---|
| ![](anh/pha-14/03-the-huy-hieu.jpg) | ![](anh/pha-14/10-nhom-trung.jpg) |

Chạy lại sau 1.15.3:
- Đạt:
  - `pha14.test` 18 ca;
  - `pha14-kiem-thu.test` 34 ca;
  - `pha14.e2e` 55 kiểm tra;
  - `pha14-kiem-thu.e2e` 55 kiểm tra;
  - `pha13.e2e` 46 kiểm tra;
  - các test máy chủ khác.
- Lỗi biết từ trước, không do pha này: mục của pha5-kiem-thu và pha8-kiem-thu.
- Ghi chú: `pha11.test` TC-11.2 thỉnh thoảng trượt (khoảng 2/12 lần). Bản trước Pha 14 cũng vậy, nên không do pha này.

## Câu hỏi cho giáo viên
1. **Lượt 2 của một đề có tính huy hiệu không?**
   - Hiện lượt 1 và 2 đều tính, giống XP.
   - **Đề xuất: giữ.** Lượt 2 là làm lại để sửa sai, và huy hiệu "Sai đâu sửa đó", "Vượt bóng mình" đến từ đây.
2. **Huy hiệu ẩn (Kho báu) chỉ tính bài nghiêm túc?**
   - Hiện đang chặt: bài chưa nghiêm túc không mở huy hiệu nào, kể cả huy hiệu vui.
   - **Đề xuất: giữ**, để không có đường tắt nào.
3. **Đưa bộ Chương lên đầu danh sách** và thêm một dòng ngay dưới vòng số: "Chương cần ôn: X · 45%" (chương có tỉ lệ thấp nhất trong các chương đã làm từ 20 câu).
   - Đây là góp ý số 1 của khách hàng, khớp M4 và M7.
   - **Đề xuất: làm** (sửa giao diện, không đổi máy chủ). Thầy đồng ý không?
4. **Huy hiệu điểm số khi trưng cho nhóm.** "Chạm mốc 8/9/10" cho bạn biết em từng đạt mức điểm đó.
   - **Đề xuất: giữ như Q4 đã chốt**, vì em tự chọn trưng. Ở màn chọn trưng thêm một dòng nhỏ: "Huy hiệu điểm cho bạn biết mốc điểm em từng đạt".
   - Thầy đồng ý không?

Ghi chú để thầy nhớ (không cần trả lời):
- **Sửa tên mẫu của huy hiệu Chương** ở trang `HuyHieu`: giữ chữ `{chuong}` trong tên, ví dụ "Đồng {chuong}". Thiếu chữ này thì mọi chương cùng một tên.
- **Ô "Ngày mùng 1 Tết"** (`HH_NGAY_TET`, cho huy hiệu Xông đất): đầu mỗi năm học thầy sửa sang ngày Tết năm mới. Để trống thì máy dùng 06/02/2027.

## Duyệt 16/12 (giao diện, không đổi Code.gs)
Thầy chốt cả 4 câu theo đề xuất. Đã làm:
1. **Lượt 2 vẫn tính huy hiệu** (như XP), lượt 3 trở đi không tính. Giữ nguyên.
2. **Kho báu ẩn chỉ tính bài nghiêm túc.** Giữ nguyên.
3. **Bộ Chương đứng đầu danh sách**, và dưới vòng số có dòng **"📖 Chương cần ôn: X · N%"**.
   - Đó là chương có tỉ lệ thấp nhất trong các chương em đã làm từ 20 câu.
   - Bấm vào dòng này thì mở bộ Chương.
   - Em chưa có chương nào đủ 20 câu thì không hiện dòng này.
4. **Huy hiệu điểm khi trưng cho nhóm:** em vẫn tự chọn trưng được. Màn chọn trưng ghi "📈 Huy hiệu điểm cho bạn biết mốc điểm em từng đạt". Màn chi tiết của huy hiệu điểm cũng ghi câu này cạnh công tắc trưng.

| Thẻ Huy hiệu: Chương lên đầu, "Chương cần ôn" | Màn chọn trưng |
|---|---|
| ![](anh/pha-14/03-the-huy-hieu.jpg) | ![](anh/pha-14/06-chon-trung.jpg) |

Kiểm thử lại: `tests/pha14.e2e.js` 58 kiểm tra đạt (thêm 3 kiểm tra cho các điểm trên).

## Việc giáo viên cần làm
**Đợt B**, sau Pha 17:
1. Dán Code.gs bản cuối của đợt (Pha 14 cần từ **1.15.3** trở lên).
2. Triển khai Phiên bản mới.
3. Chạy `setup` để thêm trang `HuyHieu` và cột `huyHieu` của `ThanhTich`.
4. Chạy `kiemTraSauTrienKhai`.

`CHO_HUY_HIEU` mặc định đã bật (CO).

Việc còn từ trước:
- Gộp PR #9 vào `main` (tick ô bỏ qua quy tắc) để web có giao diện mới.
- Bật `CHO_THANH_TICH`.

Chi tiết ở `docs/VIEC-GIAO-VIEN.md`.
