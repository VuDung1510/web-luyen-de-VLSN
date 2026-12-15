# Báo cáo Pha 11 — Nhiệm vụ ngày theo điểm yếu

Mục tiêu khớp: **M1** (mỗi ngày một việc làm đề), **M2** (quay lại câu sai cho tới khi lên màu), **M3** (sửa lỗi, hiểu lỗi trong Sổ tay), **M4** (chọn việc theo chỗ em yếu, có "Vì sao"), **M6** (tick xanh, +10/+15, 7 ngày qua). M7 để Pha 18. Đặc tả: `docs/spec/pha-11-nhiem-vu-ngay.md`.

## Tóm tắt (cho giáo viên)
- Mỗi ngày em có **tối đa 3 nhiệm vụ**, mỗi nhóm một việc: **Làm đề** (đề thi đang mở em chưa làm / đề nhanh bài em sai nhiều / 1 đề luyện), **Sửa lỗi** (sửa 3 câu đỏ/vàng trong Sổ tay / luyện câu đã sai), **Hiểu lỗi** (ghi chú lỗi 3 câu / ôn một lỗi hay lặp lại). Ngày thiếu việc phù hợp thì giao ít hơn, không bịa việc.
- Nhiệm vụ chỉ tính khi **học thật** (luật nghiêm túc của Pha 10). Xong mỗi việc **+10 XP**, xong hết **+15 XP**; XP nhiệm vụ **nằm ngoài trần 250 XP/ngày** và không cộng vào điểm. Mỗi ngày được **đổi 1 nhiệm vụ** chưa bắt đầu sang việc cùng nhóm.
- **Trang chủ** (thầy chọn thu gọn 10/12): một dòng trong ô nhân vật "Nhiệm vụ k/n · việc tiếp theo · nút đi làm". Nút "Bắt đầu làm bài" vẫn trong màn hình đầu (833/844 px). Danh sách đủ, "Vì sao", 7 ngày qua, đổi nhiệm vụ ở **Thành tích → Nhiệm vụ**.
- **Trang quản trị**: công tắc "Nhiệm vụ ngày" (mặc định Bật, chỉ hiện khi Thành tích đã bật), bảng lớp có thêm 2 cột "NV hôm nay", "Ngày đủ NV".
- Cần **Code.gs 1.12.2**, **chưa dán bây giờ**: dán một lần ở đợt A sau Pha 13 (`docs/VIEC-GIAO-VIEN.md`).
- Soát code: **ĐẠT có điều kiện** → đã sửa hết. Kiểm thử độc lập: **ĐẠT**. Khách hàng: **"Dùng được nhưng nên sửa"** → đã sửa 3 lỗi chính; còn **3 câu hỏi cho thầy** (cuối báo cáo).

## Ảnh

| Trang chủ (thu gọn) | Trang kết quả khi xong hết | Thẻ Nhiệm vụ |
|---|---|---|
| ![](anh/pha-11/01-trang-chu.png) | ![](anh/pha-11/02-ket-qua-xong-het.png) | ![](anh/pha-11/05-the-nhiem-vu.png) |

| Bảng đổi nhiệm vụ | Sổ tay mở từ nhiệm vụ Ghi chú | Quản trị: bảng lớp |
|---|---|---|
| ![](anh/pha-11/06-bang-doi.png) | ![](anh/pha-11/07b-ghi-chu-sau-chon-loi.png) | ![](anh/pha-11/08-qt-bang-lop.png) |

Ảnh khách hàng dùng thử: `anh/pha-11/khach-hang/` (một vài ảnh là cảnh trung gian lúc thử).

## Người làm
- Máy chủ (`apps-script/Code.gs`): chọn nhiệm vụ theo Sổ tay, đề mở, kho luyện tập (`nvCands_`, không ngẫu nhiên); tạo một lần mỗi ngày (`nvEnsure_`); đếm tiến độ trong lúc cộng XP của Pha 10 (`nvTick_`, mỗi bài / mỗi câu chỉ đếm một lần); `nvDoi`; cột `ThanhTich` "Nhiệm vụ (JSON)"; khóa `CHO_NHIEM_VU`; 20 câu thoại khi xong hết nhiệm vụ.
- Giao diện học sinh (`app.js`, `style.css`): dòng trang chủ, dòng "✓ Nhiệm vụ … +10" và khung "Xong hết nhiệm vụ!" (một lần/ngày) ở trang kết quả, thẻ Nhiệm vụ, bảng đổi, Sổ tay lọc sẵn theo nhiệm vụ. Giao diện giáo viên (`admin.js`): công tắc, 2 cột.
- Kiểm thử: `tests/pha11.test.js` (24 kiểm thử máy chủ), `tests/pha11.e2e.js` (35 kiểm tra giao diện, kể cả máy chủ cũ).
- Sửa đặc tả có ghi lại: quyết định 5 (thu gọn trang chủ) thay mục 7.1, 7.2 và TC-11.18. Lệch nhỏ còn lại: JSON lưu thêm `alt` (số việc có thể đổi), không lưu `tuan`; khung tiến độ ở trang kết quả chỉ hiện khi bài đó làm tăng tiến độ; dòng "Tiếp theo" là chữ, không có nút.

## Soát code (`docs/bao-cao/pha-11-soat.md`)
ĐẠT có điều kiện, không lỗi nghiêm trọng. Đã sửa (Code.gs 1.12.1):
- Nộp bài / luyện / ghi chú **trước khi mở trang chủ** trong ngày vẫn tính nhiệm vụ.
- Cột "Ngày đủ NV" đếm đúng cả hôm qua khi hôm nay em chưa mở web.
- Trang chủ chờ máy chủ tối đa 5 giây lúc đầu giờ (cần đo lại trên Sheet thật ở đợt A).
- Kẽ hở cày: câu đã ghi chú lúc chạm trần không được tính lại hôm sau.
- Ô JSON bị sửa tay sai không làm lỗi trang chủ / bảng lớp; bảng đổi dùng được bằng bàn phím; nút trên trang chủ dễ chạm hơn.

## Kiểm thử (`docs/bao-cao/pha-11-kiem-thu.md`)
**ĐẠT**: bộ có sẵn đạt hết; khoảng 50 kiểm thử khám phá (qua nửa đêm, vắng 10 ngày, nộp 2 lần / 2 tab, dữ liệu xấu gửi vào `nvDoi`, bật tắt giữa ngày, 40 học sinh) đều đúng. Góp ý bàn phím của bảng đổi đã sửa.

## Khách hàng đánh giá (`docs/bao-cao/pha-11-khach-hang.md`)
Điểm: M1 3 · M2 3 · M3 2 · M4 2 · M5 4 · M6 4 · M7 —. Kết luận **"Dùng được nhưng nên sửa"**.
- Thích: dòng nhiệm vụ gọn, một chạm vào thẳng đề; trang kết quả rõ "✓ Nhiệm vụ … +10"; bấm bừa không ăn được nhiệm vụ; +10/+15 "đáng, đẩy mình làm Sổ tay thật"; một đề xong 2 nhiệm vụ thấy vui, không vô nghĩa.
- **Đã sửa (Code.gs 1.12.2):**
  1. "Sửa 3 câu đỏ/vàng" được giao nhưng **không làm được** khi câu sai đến từ đề thi còn mở (đề khắc phục báo "Chưa dựng được đề"). Nay chỉ giao khi đề khắc phục dựng được.
  2. Đề luyện thứ 6 trong ngày không tính nhiệm vụ mà web không nói. Nay trang kết quả ghi rõ, thẻ Nhiệm vụ có thêm luật "5 đề luyện đầu tiên".
  3. Sổ tay mở từ nhiệm vụ Ghi chú: chọn loại lỗi xong câu **biến khỏi danh sách**. Nay câu ở lại để em viết ghi chú.
- Còn lại thành câu hỏi cho thầy (dưới).

## Câu hỏi cho giáo viên
1. **Ghi chú "Đoán mò" kèm câu chung chung** ("tại mình vội quá") vẫn xong nhiệm vụ Ghi chú. Đề xuất: câu đã chọn loại **"Đoán mò"** vẫn được +2 XP ghi chú như Pha 10 nhưng **không tính cho nhiệm vụ Ghi chú** (đoán mò thì không có lỗi để hiểu). Thầy đồng ý không?
2. **Chọn "bài em yếu" theo số câu sai cộng dồn**: em bấm bừa vài đề thì bài đó bị chọn mãi, con số không giảm khi đã sửa. Đề xuất: chỉ đếm **câu còn đỏ/vàng** và chỉ câu từ **bài làm nghiêm túc** (đủ điều kiện XP). Thầy đồng ý không?
3. **Một bài xong nhiều nhiệm vụ** (ví dụ đề khắc phục xong cả "Làm đề" và "Sửa lỗi"): khách hàng thấy vui. Đề xuất: **giữ như hiện tại**.

Thầy cũng đọc giúp 2 câu thoại khách hàng thấy chưa hợp: "Hết việc rồi, mình đi ngủ trưa được chưa?" và "Thêm một ngày học thật. Điểm thi đang ghi nhận đó." (sửa được sau ở trang tính LoiThoai).

## Duyệt 10/12 (Code.gs 1.12.3)
Thầy duyệt cả 3 đề xuất. Đã làm:
1. Câu loại **"Đoán mò"** vẫn +2 XP ghi chú nhưng không tính nhiệm vụ Ghi chú (thẻ Nhiệm vụ ghi rõ luật này).
2. Đề nhanh chọn bài theo **câu còn đỏ/vàng** từ **bài làm nghiêm túc**; "Vì sao" ghi "Bài em còn nhiều câu đỏ/vàng nhất trong Sổ tay (k câu)". Bấm bừa không còn làm một bài bị chọn mãi.
3. Một bài xong nhiều nhiệm vụ: giữ như hiện tại.
Kiểm thử: `pha11.test` 26/26 (thêm 2 kiểm thử cho mục 1, 2), e2e Pha 11, Pha 10, e2e chính đạt. **Pha 11 xong.**

## Việc giáo viên cần làm
Không có việc ngay. Ở đợt A (sau Pha 13): dán Code.gs bản cuối, chạy `setup`, đọc câu thoại mới trong `LoiThoai` (`docs/VIEC-GIAO-VIEN.md`).
