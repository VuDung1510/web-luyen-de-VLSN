# Bàn giao cho phiên mới — Pha 13 đang làm dở (15/12/2026)

> **Đã làm xong 15/12/2026** (commit "Pha 13 xong"): các việc còn lại dưới đây đều đã làm. Giữ file để tra lại.

Đọc sau `CLAUDE.md`, `docs/QUYET-DINH.md` và `docs/bao-cao/pha-13.md`.
Nhánh `claude/epic-davinci-zozcvu`.

## Đã xong
- Pha 13 "Bạn đồng hành A: nhóm học" đã đi đủ các bước: làm, soát code, kiểm thử độc lập, khách hàng dùng thử, báo cáo `docs/bao-cao/pha-13.md` (Code.gs 1.14.2).
- **Thầy chốt cả 4 câu hỏi cuối báo cáo theo đề xuất ("chốt").** Ngày chốt là 11/12/2026, sau báo cáo pha.

## Đang làm dở (commit "WIP" cuối cùng): Code.gs 1.14.3, 4 điểm thầy chốt
1. **Mục tiêu "Bài" chỉ đếm bài được XP.** Chỉ đếm bài có sự kiện `NOP` hoặc `LUYEN` trong `passed` (đúng từ 1/3, còn lượt XP).
   - Đã làm ở `nhomDem_`, biến `baiTinh`.
2. **Ô trang chủ "ngày cuối giữ lửa nhóm".** Ô xếp sau lời nhắc của thầy và cổ vũ.
   - Máy chủ: `nhomTomTat_` trả `nhom.cuoi` = hôm nay.
   - Giao diện: `nhNoteHtml`, nút × nhớ theo ngày (`nhCuoiKey`).
   - Đã làm.
3. **Tuần lập nhóm tính mức theo số ngày còn lại** (làm tròn lên).
   - Máy chủ: `nhomNgayTinh_`, `nhomMuc_`; view trả `mucTieu.ngayTinh` và `mucTieu.mucTheo`.
   - Giao diện ghi "Tuần đầu của nhóm: mức tính theo N ngày còn lại".
   - Đã làm.
4. **Giữ mặc định "Ngày học"**, thêm gợi ý "💡 Câu Sổ tay: cùng sửa câu sai — giúp lên điểm nhất" ở chỗ chọn loại. Đã làm.

Kiểm thử máy chủ đã đạt:
- `tests/pha13.test.js`: 24 ca, có TC-13.17 mới cho 4 điểm trên.
- `tests/pha13-kiem-thu.test.js`: 49 ca. Ca B1, B3 đổi sang lập nhóm thứ Hai để có mức cả tuần.

## Việc còn lại
1. **e2e `tests/pha13.e2e.js` đang hỏng ở TC-13.24.**
   - Nguyên nhân: `doExam` chọn A hết, nên bài đúng dưới 1/3 và không còn được đếm "Bài" (đúng luật mới).
   - Cách sửa (chưa làm, vì phiên trước bị ngắt):
     - Thêm hook `/__dap` vào `tests/dev-server.js`, đặt trước hook `/__nh`. Hook trả `{ mãĐề: { stt: đáp án } }`, lấy từ `g.readTable_('CauHoi')`.
     - Trong `doExam`, đọc `location.hash` để biết mã đề, rồi bấm đúng đáp án theo `data-stt` của từng `.q`.
   - Phần `MUC()`, tính mức theo thứ trong tuần, đã có trong e2e.
2. Chạy lại toàn bộ:
   - `node tests/*.test.js`. Có sẵn từ trước: pha5-kiem-thu 24/27 và pha8-kiem-thu 26/27 hỏng.
   - e2e: pha13, pha13-kiem-thu, pha12, pha10, pha11, `e2e.js`.
   - Chế độ tương thích (`SERVER_COMPAT=1.8.0`) cho pha13 và pha13-kiem-thu.
   - Cách chạy:
     - Mở dev-server với `PORT=… HS_MAU=20 node tests/dev-server.js`.
     - Lấy mật khẩu quản trị trong dòng "mật khẩu: …" của nhật ký máy chủ.
     - Chạy `PORT=… ADMIN_PW=… HS_MAU=20 node tests/pha13.e2e.js <thư mục ảnh>`.
3. Cập nhật tài liệu:
   - Tăng số phiên bản ở `tests/pha6.test.js` (1.14.2 → 1.14.3), `README.md` và `docs/VIEC-GIAO-VIEN.md`.
   - Đặc tả `docs/spec/pha-13-nhom-hoc.md`: ghi 4 điểm vào mục 3 và mục 6.
   - `docs/QUYET-DINH.md`: thêm vào mục 4 Pha 13 và Nhật ký.
   - Google Doc (id trong `CLAUDE.md`): thêm vào cùng chỗ, kèm dòng Nhật ký.
   - `docs/bao-cao/pha-13.md`: thêm mục "Duyệt 11/12 (Code.gs 1.14.3)".
4. Chụp ảnh mới:
   - Ô "ngày cuối giữ lửa" ở trang chủ.
   - Thẻ Nhóm có gợi ý Câu Sổ tay và dòng "tuần đầu".
   - Gửi ảnh cho thầy.
5. Bảng tiến độ `docs/tien-do/index.html`:
   - Pha 13 đặt `st:8`; thêm dòng LOG.
   - Đăng lại artifact `b917a3bc-67f7-4dd0-80cd-688924b29d64` bằng `publish_files`, gồm index.html và ảnh mới. Gọi `get_artifact` để lấy version hiện tại.
6. Báo thầy: **Pha 13 xong**. Đợt A là lúc thầy dán Code.gs bản cuối (1.14.3), xem `docs/VIEC-GIAO-VIEN.md`. Hỏi thầy có bắt đầu thiết kế Pha 14 Huy hiệu không.
