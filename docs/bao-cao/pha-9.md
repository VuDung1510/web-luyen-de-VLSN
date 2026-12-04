# Báo cáo Pha 9 — Phòng thi

## Tóm tắt (cho giáo viên)
- Khi làm bài, học sinh có **giấy nháp** (vẽ tay) và **máy tính bỏ túi** ở thanh trên cùng. Hai công cụ này chạy ngay, không cần dán Code.gs.
- Web **đếm số lần học sinh rời trang** khi làm đề thi (chuyển tab, chuyển ứng dụng, tải lại trang) và cộng thời gian rời. Thầy xem ở tab Kết quả. Số này không trừ điểm, học sinh được báo trước.
- Đề có thêm tùy chọn **"Trộn phương án A–D"** cho Phần I. Máy chủ tự đổi về đáp án gốc khi chấm.
- Thẻ đề hiện **"N bạn đã làm"**.
- Cần dán **Code.gs 1.9.0** (xem `docs/VIEC-GIAO-VIEN.md`). Trước khi dán, ba tính năng cần máy chủ mới tự ẩn.

## Người làm
**Đã làm** (đúng đặc tả `docs/spec/pha-9-phong-thi.md`):
- `apps-script/Code.gs` (1.9.0):
  - `FEATURES` thêm `shuffleOptions`, `leaveCount`, `takenCount`.
  - `SCHEMA`: `DeThi` thêm cột "Trộn phương án"; `KetQua` thêm "Số lần rời trang", "Giây rời trang". Đều thêm ở cuối.
  - `apiStartExam_` đảo phương án theo `optionPerms_` và ghi hoán vị vào token (`pm`). `apiSubmitExam_` đổi câu trả lời về chữ gốc (`unpermAnswers_`) và ghi số lần rời trang (`leaveInfo_` kẹp giá trị).
  - `apiListExams_` trả `soNguoiLam` (`takenCounts_`).
  - Số lần rời trang chỉ trả cho giáo viên (`leaveOut_`): ở `adminResults`, `adminExamStats` và `getResult` với vai giáo viên. Email báo bài nộp có thêm dòng rời trang.
- `assets/js/exam-tools.js` (mới): bộ tính biểu thức tự viết (không dùng eval) và giao diện máy tính, giấy nháp (canvas, lưu `ld_nhap`), khung nổi kéo được.
- `assets/js/app.js`:
  - Thêm nút Nháp/Máy tính trên thanh làm bài.
  - Đếm rời trang bằng `visibilitychange` + `pagehide` (vì trình duyệt không phải lúc nào cũng báo `visibilitychange` khi tải lại trang). Số đếm lưu trong `ld_attempt`.
  - Gửi `roiTrang` khi nộp; xóa nháp sau khi nộp.
  - Thẻ đề và trang giới thiệu hiện số bạn đã làm, kèm dòng báo trước về đếm rời trang.
- `assets/js/common.js`: thêm `App.leaveText`. `resultHtml` hiện dòng rời trang (chỉ khi phản hồi có trường này, tức là giáo viên) và ghi chú "thứ tự theo đề gốc".
- `assets/js/admin.js`:
  - Thêm ô "Trộn phương án A–D" (chỉ hiện khi máy chủ có `shuffleOptions`).
  - Nhãn rời trang trong bảng kết quả.
  - Thêm 2 cột CSV.
- `assets/css/style.css`: kiểu cho khung nổi, máy tính, nháp, `badge-warn`.
- `tests/pha9.test.js` (mới, 16 kiểm thử). Đổi số phiên bản 1.8.0 → 1.9.0 ở test cũ. Sửa các test khẳng định đúng danh sách cột (`pha4`, `pha4-kiem-thu`, `pha6`, `pha6-kiem-thu`) để cho phép đúng các cột mới ở cuối.

**Số đo / kết quả chạy:**
- `node tests/pha9.test.js`: 16/16.
- `backend`, `importer`: đạt.
- `e2e`: đạt với máy chủ mới và với `SERVER_COMPAT=1.0.0`.
- Các file `*.test.js` khác: giống `main`. 4 file vẫn lỗi như trước khi sửa: `docx`, `pha3-kiem-thu`, `pha5`, `pha6b-hinh-kiem-thu`, vì thiếu thư viện hoặc file mẫu trong môi trường này.
- `scan-secrets`: sạch.

**Chỗ lệch hoặc cần chú ý:**
- Bất biến cũ "KetQuaLuyenTap = KetQua + kieu" giờ chỉ đúng tới cột "Chi tiết (JSON)". Lý do: hai cột rời trang chỉ có ở đề thi, và không chèn được cột vào giữa vì quy tắc chỉ thêm ở cuối.
- Trên điện thoại, mỗi lúc chỉ mở được một khung (nháp hoặc máy tính). Khung nằm trên nút "Danh sách câu".

## Việc giáo viên cần làm
Xem mục Pha 9 trong `docs/VIEC-GIAO-VIEN.md`: dán Code.gs 1.9.0, chạy `setup`, triển khai Phiên bản mới.

## Soát code
(chờ)

## Kiểm thử
(chờ)
