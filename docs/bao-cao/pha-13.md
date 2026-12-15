# Báo cáo Pha 13 — Bạn đồng hành A: nhóm học

Mục tiêu khớp: **M1** (bạn réo nhau đi làm đề: nút "Làm đề nhanh →" trong ô cổ vũ), **M3** (mục tiêu tuần loại "Câu Sổ tay"), **M4** (thầy thấy nhóm nào tắt lửa, em nào chưa có nhóm), **M6** (lửa nhóm, mục tiêu chung, cổ vũ), **M7** (nhóm cùng lớp giữ nhịp tới kỳ thi). Đặc tả: `docs/spec/pha-13-nhom-hoc.md`.

## Tóm tắt (cho giáo viên)
- **Nhóm học 2–4 bạn cùng lớp.** Em tự lập nhóm và gửi mã mời 6 chữ, hoặc thầy xếp. Tên nhóm chọn trong danh sách 30 tên Vật lý.
- **Lửa nhóm 🔥:** ngày nào ít nhất một nửa nhóm có học thì lửa được giữ. Lỡ 2 ngày vẫn giữ; nhóm không có thẻ giữ lửa.
- **Mục tiêu tuần chung**, có 3 loại: ngày học, bài làm nghiêm túc, câu sửa trong Sổ tay. Nhóm đạt thì **mỗi bạn có góp được +30 XP**; bạn không góp gì thì không được.
- **Cổ vũ:** 4 câu có sẵn, 3 lượt/ngày, không có chat. Bạn được cổ vũ thấy ô thông báo ở trang chủ, có nút **Làm đề nhanh →**.
- **Riêng tư:** bạn trong nhóm chỉ thấy tên gọi, nhân vật, cấp, đã học hôm nay chưa và số đóng góp. Không thấy điểm, XP, chuỗi ngày hay câu sai của nhau.
- **Thầy:** tab **Học sinh → Nhóm học** để xem, tạo, sửa, chuyển em, xóa và xếp tự động. Có 3 cài đặt mới.
- Cần **Code.gs 1.14.3** (sau khi thầy chốt 11/12), dán ở **đợt A** (ngay sau pha này, xem `docs/VIEC-GIAO-VIEN.md`).
- Các bước kiểm:
  - Soát code: **đạt có điều kiện**, đã sửa hết 12 điểm.
  - Kiểm thử độc lập: **đạt có điều kiện**, đã sửa lỗi nên sửa.
  - Khách hàng: **"Dùng được nhưng nên sửa"**. Lỗi hiển thị đã sửa; còn **4 câu hỏi cho thầy** (cuối báo cáo).

## Ảnh

| Thẻ Nhóm (bản gọn) | Bảng cổ vũ | Trang chủ: ô cổ vũ |
|---|---|---|
| ![](anh/pha-13/10-nhom-toi.jpg) | ![](anh/pha-13/05-bang-co-vu.jpg) | ![](anh/pha-13/06-trang-chu-co-vu.jpg) |

| Kết quả: nhóm vừa đạt | Kết quả: em đã nhận +30 trước đó | Thầy: Nhóm học |
|---|---|---|
| ![](anh/pha-13/08-ket-qua-dat-muc-tieu.jpg) | ![](anh/pha-13/08b-ket-qua-da-nhan.jpg) | ![](anh/pha-13/13-gv-xep-nhom.jpg) |

Ảnh khác: `anh/pha-13/` (01–15). Ảnh kiểm thử ở `anh/pha-13/kiem-thu/`, ảnh khách hàng ở `anh/pha-13/khach-hang/`.

## Người làm
- **Máy chủ (`Code.gs` 1.14.0 → 1.14.2):**
  - Thêm 2 trang mới: `Nhom` và `CoVu`.
  - Thêm 3 cột cuối trang `ThanhTich`.
  - Đếm cho nhóm trong cùng lần cộng XP, nên không thêm lần ghi Sheet khi em nộp bài.
  - Có 13 lệnh mới.
- **Giao diện:** `app.js`, `admin.js`, `style.css`. Chạy được ở chế độ tối và không vỡ khi máy chủ còn bản cũ 1.8.0.
- **Thầy góp ý 10/12 và 11/12:** bớt chữ, chia ô có viền nổi; mục Gần đây bỏ dòng "đã học hôm nay", tối đa 5 dòng.
- **Kiểm thử:**
  - `tests/pha13.test.js`: 23 ca.
  - `tests/pha13.e2e.js`: 45 kiểm tra, cộng 2 kiểm tra với máy chủ cũ.

## Soát code (`docs/bao-cao/pha-13-soat.md`)
Kết luận: **đạt có điều kiện**, đã sửa cả 12 điểm. Các điểm chính:
- **Lửa nhóm khi đổi bạn:** ngày học một mình trước khi có bạn vào không còn được tính, và lửa đã tắt không sống lại khi thầy thêm bạn.
- **Giữ "đã đạt" mục tiêu tuần:** bạn rời nhóm hay bạn mới vào không làm mất +30 của những bạn còn lại.
- **Xếp nhóm cả lớp:** máy ghi một lần thay vì ghi từng em.
- **Em bị khóa tài khoản:** vẫn giữ chỗ trong nhóm.
- **Tự dọn cổ vũ cũ.**
- **Bàn phím:** phím Tab chạy bình thường sau khi đóng bảng cổ vũ bằng nút Quay lại.

## Kiểm thử (`docs/bao-cao/pha-13-kiem-thu.md`)
Kết luận: **đạt có điều kiện**. Agent chạy 49 ca phía máy chủ và 40 kiểm tra giao diện, gồm điện thoại, máy tính, chế độ tối và máy chủ cũ.
- **Riêng tư đạt:** bạn cùng nhóm không thấy XP, điểm, chuỗi, câu sai hay email của nhau, ở mọi trang và cả trong dữ liệu máy chủ gửi về.
- **Đã sửa lỗi nên sửa (N-KT1):** trước đây, nếu một bạn học chăm chuyển nhóm vào thứ Hai thì nhóm mới bị tính "đạt" lùi mục tiêu tuần trước. Giờ mỗi lần đổi thành viên, tuần trước của nhóm được chốt lại.
- **Đã sửa 2 góp ý nhỏ.**
- **Thầy chốt 11/12:** bạn rời nhóm trước khi nhận thì không được +30.

## Khách hàng đánh giá (`docs/bao-cao/pha-13-khach-hang.md`)
Điểm: M1 3 · M2 2 · M3 3 · M4 2 · M5 4 · M6 4 · M7 3. Kết luận **"Dùng được nhưng nên sửa"**.
- **Khách hàng thích:**
  - Cổ vũ có nút **Làm đề nhanh →**, nên bạn bè rủ nhau đi làm đề chứ không thành chỗ tán gẫu.
  - Riêng tư tốt.
  - Có góp mới có thưởng.
- **Đã sửa:** trang kết quả trước đây không giải thích khoản +30 XP khi em đã nhận ở trang chủ trong lúc đang làm bài. Giờ trang ghi "✓ Nhóm đã đạt — em đã nhận +30 XP (đã tính vào tổng XP)".
- **Khách hàng chê:**
  - Mục tiêu "Bài" cày được bằng cách bấm bừa hoặc làm lại đề cũ (→ câu 1).
  - Khó tìm thẻ Nhóm, lửa nhóm dễ tắt sau cuối tuần (→ câu 2).
  - Nhóm lập giữa tuần thì tuần đầu gần như chắc trượt mục tiêu (→ câu 3).
- **Ghi chú:** ở mục Gần đây, lần cổ vũ 3 ngày trước chỉ ghi giờ, nhìn như hôm nay. Đó là do máy thử tua giờ ở máy chủ mà không tua đồng hồ của trình duyệt; trên máy thật hiển thị đúng ngày.

## Câu hỏi cho giáo viên
1. **Chặn cày mục tiêu "Bài".** Hiện nay mọi bài nộp nghiêm túc đều được đếm, kể cả làm lại đề cũ đã hết XP, hoặc đề thi chọn bừa nhưng ngồi đủ giờ.
   **Đề xuất:** mục tiêu "Bài" chỉ đếm bài **được XP nộp đề** (đúng từ 1/3 số câu và còn lượt XP). Ngày học và lửa nhóm giữ luật Pha 12. Thầy đồng ý không?
2. **Nhắc giữ lửa nhóm ở trang chủ.** Trang chủ vẫn giữ Cách A (không thêm dòng). Vào **ngày cuối giữ lửa**, nếu nhóm chưa đủ bạn học, ô thông báo hiện "🔥 Nhóm X: hôm nay là ngày cuối giữ lửa — cần thêm N bạn học", kèm nút **Làm đề nhanh →**. Ô này xếp sau lời nhắc của thầy và cổ vũ.
   **Đề xuất: làm.** Thầy đồng ý không?
3. **Tuần đầu của nhóm lập giữa tuần.**
   **Đề xuất:** chỉ riêng tuần nhóm được lập, mức tính theo số ngày còn lại, làm tròn lên. Ví dụ: lập thứ Sáu, còn 3/7 ngày, nhóm 3 bạn loại "Ngày học" thì mức là 4 thay vì 9. Từ tuần sau, mức tính đủ cả tuần. Thầy đồng ý không?
4. **Mục tiêu mặc định.** Khách hàng gợi ý để mặc định là "Câu Sổ tay", vì loại này giúp sửa lỗi thật.
   **Đề xuất: giữ mặc định "Ngày học".** Lý do: em mới vào hoặc ít câu sai sẽ khó đạt "Câu Sổ tay". Thay vào đó, ở chỗ chọn loại, em sẽ ghi gợi ý nhỏ: "Câu Sổ tay: cùng sửa câu sai — giúp lên điểm nhất". Thầy đồng ý không?

## Duyệt 11/12 (Code.gs 1.14.3)
Thầy chốt cả 4 câu theo đề xuất. Đã làm:
1. **Mục tiêu "Bài" chỉ đếm bài được XP** (nộp đề / làm xong đề luyện được XP: đúng từ 1/3, còn lượt XP). Làm lại đề đã hết lượt XP hoặc chọn bừa thì vẫn là ngày học, nhưng không thêm "Bài".
2. **Ô "ngày cuối giữ lửa nhóm" ở trang chủ** khi nhóm còn lửa mà hôm nay chưa đủ bạn học; có nút Làm đề nhanh, × ẩn tới hết ngày. Xếp sau lời nhắc của thầy và cổ vũ.
3. **Tuần lập nhóm tính mức theo số ngày còn lại** (làm tròn lên). Thẻ Nhóm ghi "Tuần đầu của nhóm: mức tính theo N ngày còn lại".
4. **Giữ mặc định "Ngày học"**, thêm gợi ý "💡 Câu Sổ tay: cùng sửa câu sai — giúp lên điểm nhất" ở chỗ chọn loại.

| Trang chủ: ngày cuối giữ lửa | Thẻ Nhóm: gợi ý Câu Sổ tay + tuần đầu |
|---|---|
| ![](anh/pha-13/16-trang-chu-ngay-cuoi.jpg) | ![](anh/pha-13/04-nhom-cua-em.jpg) |

Kiểm thử lại: `tests/pha13.test.js` 24 ca (thêm TC-13.17), `tests/pha13-kiem-thu.test.js` 49 ca, `tests/pha13.e2e.js` 46 kiểm tra (làm bài đúng theo đáp án để bài được XP), `tests/pha13-kiem-thu.e2e.js` 40, máy chủ cũ 1.8.0 đạt; pha10/11/12 e2e và `tests/e2e.js` đạt; các test máy chủ khác đạt (trừ các mục biết trước của pha5-kiem-thu và pha8-kiem-thu).

## Việc giáo viên cần làm
Đợt A, ngay sau pha này:
1. Dán Code.gs bản cuối của đợt (**1.14.3**).
2. Triển khai Phiên bản mới.
3. Chạy `setup` để thêm trang `Nhom`, `CoVu` và 3 cột của `ThanhTich`.
4. Chạy `kiemTraSauTrienKhai`.

Chi tiết ở `docs/VIEC-GIAO-VIEN.md`. Việc cũ còn lại: đọc 187 câu thoại Pha 10 và 20 câu NV_XONG.
