# Bàn giao giữa các phiên — cập nhật 2026-12-09

Nhánh làm việc: `claude/epic-davinci-zozcvu`. Bảng tiến độ (artifact) có mã `b917a3bc-67f7-4dd0-80cd-688924b29d64`; mã nguồn của bảng nằm ở `docs/tien-do/index.html`.

## Đang làm: Pha 10 — XP + nhân vật (M1, M3, M4, M5, M6)

Giáo viên đã duyệt thiết kế và đặc tả (`docs/spec/pha-10-xp-nhan-vat.md`) và bảo "làm tiếp luôn", nên làm giao diện ngay, không chờ duyệt hình hay lời thoại.

### Đã xong (đã đẩy lên nhánh)
- Máy chủ `apps-script/Code.gs` 1.11.0:
  - Thêm tính năng `xp` và 3 trang tính `ThanhTich`, `NhatKyXP`, `LoiThoai`.
  - Thêm 2 cài đặt `CHO_THANH_TICH` (mặc định KHONG) và `XP_TOI_DA_NGAY` (250).
  - Thêm 3 lệnh API: `xpMe`, `xpChon`, `adminXpLop`.
  - Khi nộp đề thi hoặc đề luyện tập, kết quả trả về thêm trường `xp`. Gắn loại lỗi hoặc ghi chú ở Sổ tay cũng trả về `xp`.
  - Lệnh `bootstrap` trả về thêm `xp`; `publicConfig` thêm `thanhTich`.
- Kiểm thử `tests/pha10.test.js` (21 bài, đều đạt).
- 187 câu thoại trong `docs/spec/pha-10-loi-thoai.md`.
- 70 hình ở `assets/img/nhan-vat/<huong>-<1..10>.svg`.
- Module `assets/js/nhan-vat.js` (`window.NhanVat`) gồm: `huong`, `cap`, `tienDo`, `tenCap`, `hinh`, `img`.

### Còn lại (chưa bắt đầu sửa file)
1. Thêm CSS `.gm-*` vào `assets/css/style.css`:
   - Lấy từ bản mẫu `docs/spec/mau/pha-10.html`.
   - Hiệu ứng lên cấp phải tôn trọng `prefers-reduced-motion`.
2. Sửa `index.html`:
   - Thêm `<script defer src="assets/js/nhan-vat.js">` trước `app.js`.
   - Thêm link `#/thanh-tich` (id `navAchieve`, `data-nav="achieve"`, ẩn sẵn).
   - Trong `applyPub` của `app.js`, chỉ hiện link khi `App.has('xp') && p.thanhTich`.
3. Sửa `assets/js/app.js`:
   - **Trang chủ:**
     - `loadHome` trả thêm `xp: b.xp`.
     - `renderHome` đặt ô nhân vật giữa lời chào và `.stats` khi `xp.bat`. Ô gồm hình, cấp, thanh tiến độ, XP hôm nay, và 1 câu CHAO.
     - Câu CHAO: điền `{ten}` bằng tên gọi. Ở cấp 10, bỏ các câu có `{xpCon}` hoặc `{capSau}`. Có nút × tắt câu, nhớ theo ngày.
     - Nếu học sinh chưa chọn nhân vật, hiện ô "Chọn bạn đồng hành →".
   - **Route `thanh-tich`:**
     - Ô chính: hình, cấp, thanh tiến độ, "còn N XP lên …", nút "Đổi nhân vật".
     - Đường 10 cấp, mỗi cấp ở một trong 3 trạng thái: đã qua, hiện tại, khóa.
     - Bảng "Cách nhận XP", lấy từ `luat`, `gioiHan`, `tran`.
   - **Route `thanh-tich/chon`:**
     - Lưới 7 hướng, có nhãn "MỚI".
     - Bấm chọn thì gọi `xpChon`, rồi hiện câu CHON.
   - **Trang kết quả** (`viewResult`, áp dụng cho cả đề thi và đề luyện tập):
     - Nếu có `v.xp`, chèn ô XP trước ô Sổ tay (`nbAfterResult`).
     - Nội dung ô XP:
       - Các dòng lấy từ `cong`.
       - Câu thoại.
       - Thông báo tương ứng với `lyDo`, `mucTieuSan`, `chamTran`, `hetLuot`.
     - Nếu `capSau > capTruoc`: hiện hộp thoại lên cấp một lần (nhớ bằng `ld_lvup_<id>`).
     - Xóa bộ nhớ đệm trang chủ.
   - **Sổ tay:** khi `notebookTag` hoặc `notebookNote` trả về `xp`, hiện thông báo nhanh "+2 XP".
4. Sửa `assets/js/admin.js`:
   - Trong `SETTING_META` (khoảng dòng 1590), thêm `CHO_THANH_TICH` và `XP_TOI_DA_NGAY` (50–1000), cả hai gắn `feat: 'xp'`.
   - Thêm bảng "XP tuần theo lớp", gọi `adminXpLop`.
5. Kiểm thử:
   - Chạy toàn bộ `tests/*.test.js`.
   - Hiện có 4 bài lỗi từ trước khi làm Pha 10, không cần sửa: docx, pha3-kiem-thu, pha6b-hinh-kiem-thu, pha8-kiem-thu.
   - Chạy e2e với máy chủ thử chạy mới: `node tests/dev-server.js 8799`, rồi `PORT=8799 ADMIN_PW=<mật khẩu in ra> node tests/e2e.js <thư mục ảnh>`.
   - Thêm các bài TC-10.20–10.27 (trong đặc tả).
   - Chụp ảnh màn hình ở cỡ 390×844.
6. Chạy agent `khach-hang`, rồi viết báo cáo `docs/bao-cao/pha-10.md` (kèm ảnh).
7. Hoàn tất:
   - Cập nhật bảng tiến độ và Google Doc quyết định.
   - Chạy `scan-secrets`.
   - Commit, push.
   - Báo giáo viên.

### Chờ giáo viên
- Duyệt 70 hình. Đã báo các điểm yếu: mặt nhỏ ở Ô tô, Tàu cao tốc, Siêu dẫn; Mèo cấp 9–10 hơi rối.
- Đọc duyệt 187 câu thoại.
