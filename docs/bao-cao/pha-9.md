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

**Vòng 2 (sửa theo soát code):**
- S9-1: số nhỏ hơn 10⁻⁶ hiện dạng `a×10^−n`, không còn dạng `5e-7`.
- S9-2: ghi chú "theo đề gốc" hiện cả khi đề chưa cho xem đáp án.
- S9-3: `√−4` báo Lỗi toán, `sin−30` = −0,5.
- S9-4: làm tròn trước khi chọn dạng hiển thị; dấu trừ ở phần mũ dùng "−".
- S9-5: biểu thức lồng quá sâu báo Lỗi cú pháp.
- S9-6: gõ được `E` (×10ˣ) và `e` từ bàn phím.
- S9-7: ảnh nháp lưu ở độ phân giải tối đa 1,5×.
- S9-8: khung nổi giới hạn chiều cao, không che thanh có nút Nộp bài.
- Không sửa: S9-9 (xoay điện thoại thì ảnh nháp giãn, chấp nhận) và S9-10 (chỉ ghi nhận). Đặc tả đã sửa ở mục 2, mục 3 (ghi ngày). `pha9.test.js` thêm 6 khẳng định, đạt 16/16.

**Vòng 3 (sửa 2 lỗi nhẹ của soát vòng 2):**
- S9-11: chặn lồng quá sâu giờ đếm độ lồng (dấu liên tiếp, ngoặc, lũy thừa), không đếm số hạng; 300 số hạng tính bình thường, 20.000 dấu trừ liền báo Lỗi cú pháp.
- S9-8: khung máy tính có `max-height: calc(100vh - 140px)`.

**Vòng 4 (sau kiểm thử):** lời nhắc "lần N" giờ hiện cả sau khi tải lại trang (ghi nhận nhỏ 2 của kiểm thử). Đặc tả §3 sửa: điện thoại mỗi lúc một khung (ghi nhận 3). Chạy lại `pha9-kiem-thu.e2e.js all` và `pha9-kiem-thu.test.js`: đạt.

## Việc giáo viên cần làm
Xem mục Pha 9 trong `docs/VIEC-GIAO-VIEN.md`: dán Code.gs 1.9.0, chạy `setup`, triển khai Phiên bản mới.

## Soát code
Người soát (vai độc lập), 04/12/2026. Đọc diff `origin/main...HEAD` (Code.gs, `app.js`, `common.js`, `admin.js`, `exam-tools.js`, `style.css`, `index.html`, tests) và đối chiếu với `docs/spec/pha-9-phong-thi.md`.

**Đã chạy:** `pha9` 16/16, `backend`, `importer` và mọi `tests/*.test.js` khác đều đạt, trừ 4 file lỗi sẵn do môi trường (`docx`, `pha3-kiem-thu`, `pha5`, `pha6b-hinh-kiem-thu`). Không chạy e2e. Đã thử máy tính với khoảng 50 biểu thức hiểm.

**Phần đúng, không có lỗi:**
- Chấm điểm khi trộn phương án:
  - `optionPerms_` chỉ đảo câu TN đủ 4 phương án. `pm` nằm trong token có chữ ký HMAC.
  - `unpermAnswers_` đổi đúng chữ hiển thị về chữ gốc, giữ nguyên câu bỏ trống và chữ lạ. Token cũ không có `pm` thì giữ nguyên câu trả lời.
  - Vì đổi ngay trước `gradeExam_`, `chiTiet.a`, thống kê lựa chọn và sổ tay đều theo chữ gốc. Trộn câu và trộn phương án dùng cùng `stt`, nên bật cả hai vẫn khớp.
- Không lộ đáp án: `startExam` chỉ gửi nội dung đã đảo.
- Học sinh không thấy số lần rời trang:
  - `resultSummary_` không có trường này. `leaveOut_` chỉ thêm vào `adminResults`, `adminExamStats` và `buildResultView_` khi vai là giáo viên.
  - `submitExam`, `getResult` và `myResults` của học sinh không trả trường này.
- Đếm rời trang:
  - Đếm cả `visibilitychange` và `pagehide`. Có chặn đếm hai lần nhờ `hiddenAt`.
  - Tải lại trang thì cộng thời gian tiếp. Không đếm trong lúc đang nộp (`submitting`).
  - Hết giờ nộp tự động khi trang đang ẩn vẫn tính thời gian rời.
  - Listener được gỡ trong `route()` và sau khi nộp. Luyện tập (cả đề khắc phục, `practice: true`) không đếm, không gửi `roiTrang`.
  - Máy chủ kẹp n và s (`leaveInfo_`). Thiếu `roiTrang` thì ô để trống.
- `soNguoiLam` đếm đúng số mã học sinh khác nhau.
- XSS: số và chuỗi mới đều đi qua `esc`, hoặc là số do máy chủ tính. Máy tính ghi kết quả bằng `textContent`. Không dùng `eval` hay `Function`.
- Tương thích:
  - Trang mới chạy với máy chủ 1.8.0 hoặc 1.0.0: ba tính năng mới ẩn theo `features`. Máy chủ cũ bỏ qua `roiTrang`.
  - Trang quản trị cũ lưu đề không làm mất `tronPA` (`'tronPA' in ex`). Nút đổi trạng thái ở `admin.js:219` gửi lại `examOut_`, vẫn giữ `tronPA`.
  - Cột mới chỉ thêm ở cuối qua `SCHEMA`. `readTable_` thiếu cột thì cho `undefined`, nên `yes_` trả false và `leaveOut_` trả null. Định dạng số đặt theo khóa, không theo vị trí cột.
- Sửa test cũ là hợp lý:
  - Đổi số phiên bản sang 1.9.0.
  - Nới đúng các chỗ khẳng định cột: chỉ cho thêm "Mục tiêu" và 2 cột rời trang ở cuối `KetQua`, thêm "Trộn phương án" ở cuối `DeThi`. Vẫn kiểm từng ô cũ không đổi.
  - Bất biến `KetQuaLuyenTap` = `KetQua` + `kieu` giờ chỉ so tới cột "Chi tiết (JSON)". Cách nới này có lý do và đã ghi trong báo cáo.
  - Hằng `FEATURES` ở `tests/pha6-kiem-thu.test.js:16` chưa thêm 3 cờ mới. Test chỉ kiểm danh sách con nên vẫn đúng.

**Phát hiện**

| # | Mức | Chỗ | Mô tả | Đề xuất sửa |
|---|---|---|---|---|
| S9-1 | **Vừa** | `assets/js/exam-tools.js:160` | `format` hiện số trong khoảng 1e-9 đến 1e-6 dạng chữ `e` của JS: `5E−7` hiện `5e-7`, `1,234E−7` hiện `1,234e-7`, `1E−9` hiện `1e-9`. Đặc tả yêu cầu dạng `a×10^n`. Bước sóng ánh sáng (cỡ 1e-7 m) rất hay gặp trong đề, và chữ `e` trên bàn phím máy tính lại là số e, nên học sinh dễ đọc nhầm. Nguyên nhân: `String(parseFloat(...))` tự chuyển sang dạng mũ khi giá trị nhỏ hơn 1e-6. | Hạ ngưỡng dạng mũ xuống `a < 1e-6`, hoặc tự viết phần mũ từ `toPrecision` (không dùng `String(number)`). Thêm test `5E−7` → `5×10^-7`. |
| S9-2 | **Vừa** | `assets/js/common.js:711–716` | Ghi chú "thứ tự phương án theo đề gốc" chỉ hiện khi được xem đáp án (`v.reveal`). Đề "Sau hạn" hoặc "Không công bố" (nhánh `else`) vẫn hiện bảng "Bạn trả lời" bằng chữ gốc mà không có ghi chú. Ví dụ em bấm ô A nhưng bảng ghi "C", nên dễ tưởng máy ghi sai bài. Đặc tả §2 yêu cầu ghi chú ở trang kết quả mỗi khi đề bật trộn phương án. | Đưa ghi chú `tronPANote` ra ngoài `if (v.reveal)`, hoặc đổi tiêu đề cột thành "Bạn trả lời (theo thứ tự đề gốc)" khi `v.tronPA`. Thêm test cho nhánh này. |
| S9-3 | Nhẹ | `assets/js/exam-tools.js:128, 131` | Đối số của `√` và của hàm được đọc bằng `power()`, không qua dấu trừ một ngôi. Vì vậy `√−4` báo "Lỗi cú pháp" (đúng ra là "Lỗi toán"), còn `sin−30` cũng báo lỗi cú pháp. Phím `√` không tự thêm dấu ngoặc nên dễ gặp. | Đọc đối số bằng `unary()`. |
| S9-4 | Nhẹ | `assets/js/exam-tools.js:157–161` | `9999999999,5` hiện `10000000000`, tức 11 chữ số, vượt giới hạn 10 chữ số. Phần mũ âm dùng gạch nối ASCII (`10^-10`) trong khi phần định trị dùng dấu `−`. | Làm tròn trước rồi mới so ngưỡng. Thay `-` trong phần mũ bằng `−`. |
| S9-5 | Nhẹ | `assets/js/exam-tools.js:166–170` | Biểu thức lồng rất sâu (khoảng 20.000 dấu `(`) làm tràn ngăn xếp (`RangeError`). `compute` ném lỗi này ra ngoài, nên bấm `=` không thấy gì. | Ở `compute`, bắt mọi lỗi và hiện "Lỗi cú pháp", hoặc giới hạn độ dài biểu thức. |
| S9-6 | Nhẹ | `assets/js/exam-tools.js:261–264` | Chưa gõ được từ bàn phím: `E` (×10ˣ), `e`, tên hàm. | Thêm `E`/`e` vào bảng `KB`. |
| S9-7 | Nhẹ | `assets/js/exam-tools.js:285`, `common.js:9` | Nháp lưu ảnh PNG theo độ phân giải màn hình (`devicePixelRatio`, tới 3). Nháp dày có thể chiếm nhiều bộ nhớ trình duyệt. Khi bộ nhớ đầy, `store.set('ld_attempt')` lỗi mà không báo gì, nên bài làm có thể không được lưu để làm tiếp sau khi tải lại. | Lưu ảnh nháp ở tỉ lệ 1 (hoặc JPEG). Khi ghi `ld_attempt` lỗi thì xóa `ld_nhap` rồi ghi lại. |
| S9-8 | Nhẹ | `assets/css/style.css:197, 204–205` | Trên máy tính có cửa sổ thấp (dưới khoảng 520px), khung máy tính (`bottom: 72px`) có thể chồm lên thanh trên cùng. Khung nổi có `z-index` 46, cao hơn `.exam-bar` (40), nên che nút Nộp bài. Đặc tả §3 không cho phép điều này. | Thêm `max-height: calc(100vh - 80px)` và `overflow: auto` cho `.tool-panel`. |
| S9-9 | Nhẹ | `assets/js/exam-tools.js:290` | Khi khung đổi tỉ lệ (xoay điện thoại), ảnh nháp khôi phục bị kéo giãn. | Vẽ lại theo kích thước gốc của ảnh, không kéo giãn. |
| S9-10 | Nhẹ (ghi nhận) | `apps-script/Code.gs:606` | Token chỉ có chữ ký, không mã hóa. Học sinh rành máy tính có thể giải mã để biết hoán vị, tức biết chữ gốc. Như vậy trộn phương án chỉ giảm được việc chép đáp án theo chữ cái. Không lộ đáp án và đặc tả cho phép. | Chưa cần sửa. Nếu muốn kín hơn thì giữ hoán vị trong `CacheService` theo `aid`. |

**Kết luận: CHƯA ĐẠT.** Còn 2 phát hiện mức Vừa: S9-1 (hiện số dạng `5e-7`) và S9-2 (thiếu ghi chú trộn phương án khi chưa công bố đáp án). Cả hai chỉ cần sửa ở giao diện, không phải dán lại Code.gs. Sửa xong thì soát lại S9-1 và S9-2. Các phát hiện Nhẹ để người làm cân nhắc.

### Vòng 2 (soát lại, 04/12/2026)
Đã đọc `git diff HEAD~1 -- assets tests docs/spec`. Kết quả chạy: `pha9` 16/16; `backend`, `importer`, `cache`, `pha6`, `pha6-kiem-thu` đều đạt. Đã thử thêm các biểu thức biên.

- **S9-1: đã sửa.** `5E−7` hiện `5×10^−7`, `1,5E−7` hiện `1,5×10^−7`, `−0,0000005` hiện `−5×10^−7`. `1E−6` vẫn hiện số thường (`0,000001`), đúng như đặc tả đã sửa.
- **S9-2: đã sửa.** Khi đề chưa cho xem đáp án vẫn có ghi chú, và cột đổi tên thành "Bạn trả lời (theo đề gốc)". Đặc tả §2 đã ghi ngày sửa.
- **S9-3, S9-4, S9-6: đã sửa.**
  - `√−4` báo "Lỗi toán", `sin−30×2` = −1, `9999999999,5` hiện `1×10^10`.
  - Dấu trừ ở phần mũ dùng "−".
  - Gõ được `E` và `e` từ bàn phím.
- **S9-7: sửa một phần.** Ảnh nháp đã giới hạn độ phân giải 1,5×, đủ giảm rủi ro chính. Phần "xóa nháp khi lưu bài làm lỗi" chưa làm. Chấp nhận được.
- **S9-9, S9-10: không sửa.** Lý do người làm đưa ra hợp lý.

**Phát hiện mới / còn lại (đều Nhẹ):**

| # | Mức | Chỗ | Mô tả | Đề xuất |
|---|---|---|---|---|
| S9-11 | Nhẹ | `assets/js/exam-tools.js:127–131` | Biến `depth` tăng ở **mọi** lần gọi `primary()` và không bao giờ giảm, nên nó đếm tổng số hạng chứ không đo độ lồng. Ví dụ biểu thức 250 số hạng (`1+1+…`) báo "Lỗi cú pháp" (150 số hạng vẫn đúng). Ngoài ra chuỗi rất dài dấu trừ một ngôi (`−−…−1`, khoảng 20.000 dấu) vẫn gây `RangeError` (S9-5 còn sót đường này). Thực tế học sinh hầu như không gặp. | Giảm `depth` khi ra khỏi `group()`/`primary()` (`try … finally depth--`), hoặc giới hạn độ dài chuỗi biểu thức (vd 300 ký tự) rồi bắt mọi lỗi trong `compute`. |
| S9-8 (còn) | Nhẹ | `assets/css/style.css:197, 205` | `max-height: calc(100vh - 84px)` (theo đề xuất của chính người soát) chỉ đủ cho khung nháp (`bottom: 16px`). Khung máy tính đặt `bottom: 72px` thì mép trên vẫn có thể lên tới khoảng 12px từ đỉnh, nên trên cửa sổ máy tính thấp (dưới khoảng 580px) vẫn che thanh có nút Nộp bài. Màn hẹp (< 600px) không bị. | Cho `.tool-calc` riêng `max-height: calc(100vh - 140px)` (72px đáy + khoảng 60px thanh trên). |

**Kết luận vòng 2: ĐẠT.** Hai phát hiện Vừa (S9-1, S9-2) đã sửa đúng và có test. Các sửa đổi không gây lỗi mới mức Vừa hay Nặng. S9-11 và phần còn lại của S9-8 là Nhẹ, người làm sửa khi tiện.


## Kiểm thử
Người kiểm thử (vai độc lập). Kịch bản viết theo `docs/spec/pha-9-phong-thi.md` trước khi đọc code tính năng. Chạy trên `61962a8` (vòng 3) ngày 04/12/2026.

**Test đã viết:**
- `tests/pha9-kiem-thu.test.js`: máy chủ, chạy qua gas-shim. Gồm TC-9.4 (phần API), 9.5 → 9.9, 9.12; 43 kiểm tra.
- `tests/pha9-kiem-thu.e2e.js`: giao diện bằng Playwright. Kịch bản tự chạy dev-server cổng 8790 (máy chủ mới) và 8791 (`SERVER_COMPAT=1.0.0`), đọc mật khẩu từ log trong bộ nhớ. Gồm TC-9.1 → 9.4, 9.9 (giao diện), 9.10 → 9.14.
  - Rời trang: ghi đè `document.visibilityState` rồi phát `visibilitychange`.
  - Cảm ứng: gửi sự kiện chạm thật qua CDP (`Input.dispatchTouchEvent`).

| Mã | Mô tả | Kết quả | Bằng chứng |
|---|---|---|---|
| TC-9.1 | Ẩn trang 2 lần (3 s, 5 s) rồi nộp | ĐẠT | Hai thông báo "Em vừa rời trang làm bài (lần 1)…" và "(lần 2)…". Gửi đi `roiTrang={"n":2,"s":8}`. `KetQua` ghi 2 lần, 8 giây. Trang giới thiệu đề có dòng báo trước. |
| TC-9.2 | Tải lại trang giữa bài | ĐẠT | `ld_attempt.roi`: `{n:1}` trước khi tải lại, `{n:2}` sau khi tải lại. `KetQua` lượt đó ghi 2 lần. |
| TC-9.3 | Luyện tập không đếm | ĐẠT | Đề nhanh 10 phút: ẩn trang không hiện thông báo. Bài gửi đi chỉ có khóa `action, attemptToken, answers, times, token`, không có `roiTrang`. Vẫn có nút Nháp và Máy tính. |
| TC-9.4 | Giáo viên thấy, học sinh không thấy | ĐẠT | Bảng Kết quả hiện "Rời trang 2 lần · 0:08" và "· 0:02". Bài có N = 0 không có nhãn. Thống kê đề và Xem bài làm cũng hiện nhãn. CSV có cột "Rời trang (lần)" và "Rời trang (giây)". API giáo viên (`adminResults`, `adminExamStats`, `getResult`) có `roiTrang=3, roiTrangGiay=25`. Phía học sinh không có trường này ở `submitExam`, `getResult`, `myResults`, `listExams`, `bootstrap`, `leaderboard` và trên trang kết quả. |
| TC-9.5 | Máy chủ kẹp giá trị | ĐẠT | Đầu vào → giá trị ghi: `{2,8}` → 2/8; n = −3 → 0; n chữ → 0; n = 100000 → 9999; n = 2,7 → 2; s = 500 với 60 s làm bài → 60; s = −20 → 0. Thiếu `roiTrang` → hai ô trống, API trả `null`. Hai cột mới nằm cuối `KetQua`; `KetQuaLuyenTap` không có hai cột này. |
| TC-9.6 | Trộn phương án | ĐẠT | 20 lượt cho 20 bộ thứ tự khác nhau; riêng câu 1 có 12–13 hoán vị. `pm` trong token khớp nội dung hiển thị (79 câu). Chọn theo nội dung thì được 10 điểm. Hiển thị C → `chiTiet.a = C` (gốc); hiển thị B → `a = D` (gốc). Thống kê theo chữ gốc: câu 1 `{"A":4,"C":1}`, câu 2 `{"B":4,"D":1}`. Xem lại bài hiện theo thứ tự gốc, phản hồi có `tronPA=true`. |
| TC-9.7 | Trường hợp không đảo | ĐẠT | Qua 30 lượt, đề bật trộn: câu TN thiếu D, câu DS, câu TL giữ nguyên và không có trong `pm`. Đề tắt trộn (15 lượt) và DEMAU với ô trống (10 lượt) không đảo. Luyện tập (25 câu TN) giữ đúng thứ tự kho, không có `pm`. |
| TC-9.8 | Token và lộ đáp án | ĐẠT | Ba token giả đều bị từ chối với "Lượt làm bài không hợp lệ hoặc đã quá hạn.": sửa `pm`, xóa `pm`, ký bằng khóa sai. Token gốc nộp được (đối chứng). `startExam` không có `dapAn`, `loiGiai`, `saiSo`, đáp số; token chỉ có `t, aid, sid, eid, st, dur, exp, goal, pm`. |
| TC-9.9 | Lưu và mở lại tùy chọn trộn | ĐẠT | API: lưu ra ô `CO` hoặc `KHONG`. Ô trống và Sheet cũ thiếu hẳn cột đều đọc là Không, vẫn làm bài được. Giao diện: lưu Có rồi mở lại thấy `CO`, DEMAU thấy `KHONG`. Học sinh làm đề trộn qua giao diện được 10 điểm, trang kết quả có ghi chú trộn phương án. |
| TC-9.10 | Nháp | ĐẠT | Vẽ bằng chuột được 421 điểm ảnh, bằng cảm ứng 502 điểm ảnh (`touch-action: none`). Đóng rồi mở lại, hoặc tải lại trang, hình vẫn còn (`ld_nhap` khoảng 13 KB). Nộp bài xong thì `ld_nhap` bị xóa. |
| TC-9.11 | Máy tính | ĐẠT | Đạt cả 13 phép thử bấm trên phím trong trang (14; 512; −4; 0,5; 1 ở RAD; 5; 6,283185307; 500; 1000; 1; 2; "Lỗi toán"; "Lỗi cú pháp"). Giữ dòng biểu thức đã tính, ví dụ "sin(π÷2) = 1". Gõ bàn phím "7*6⏎" ra 42. `assets/js/*.js` không có `eval(` hay `new Function`. |
| TC-9.12 | Số bạn đã làm | ĐẠT | Đề chưa ai làm: không hiện, `soNguoiLam = 0`. Một em nộp 2 lần: "👥 1 bạn đã làm". Thêm học sinh B: "👥 2 bạn đã làm"; trang giới thiệu có ô "Bạn đã làm" = 2. Bài luyện tập không tính. Xóa bài của B thì về 1. |
| TC-9.13 | Máy chủ cũ 1.0.0 | ĐẠT | Làm và nộp bình thường, rời trang không gây lỗi. Không có mục tiêu, ô "Bạn đã làm", ô trộn phương án hay nhãn rời trang. Nháp vẽ được; máy tính cho 14 và 0,5. Không có lỗi JS, không có chữ "Không có chức năng". |
| TC-9.14 | Test cũ và ảnh | ĐẠT | Đạt: `backend` (13), `importer`, `e2e` với máy chủ mới và với 1.0.0, `pha9.test.js` (16), `scan-secrets`. Khung nổi không che nút Nộp bài ở 390 và 1280, kéo được bằng thanh tiêu đề. Không có lỗi JS. Ảnh ở `docs/bao-cao/anh/pha-9/` (danh sách bên dưới). |

**Ảnh** (`docs/bao-cao/anh/pha-9/`):
- Trang làm bài: `01-lam-bai-nhap-may-tinh-390` (máy tính), `12-lam-bai-nhap-390` (nháp), `02-lam-bai-nhap-may-tinh-1280` (mở cả hai).
- Thẻ đề: `03-the-de-ban-da-lam-390`, `04-…-1280`.
- Kết quả của giáo viên: `05-qt-ket-qua-roi-trang-1280`, `08-…-390`, `06-qt-xem-bai-roi-trang-1280`, `07-qt-thong-ke-de-roi-trang-1280`.
- Ô trộn phương án: `09-qt-tron-phuong-an-1280`, `10-…-390`.
- Máy chủ cũ: `11-may-chu-cu-lam-bai-390`.

**Hạ tầng test:** không sửa `gas-shim.js` hay `dev-server.js`. Code.gs tính "Số giây" bằng `Date` riêng, không qua `nowMs_`. Vì vậy `pha9-kiem-thu.test.js` thay `Date` trong ngữ cảnh vm ngay trong file test để tua giờ.

**Ghi nhận (không chặn):**
1. Nhẹ: `roiTrang` không phải đối tượng (vd chuỗi "rác") thì hai ô để trống, không ghi 0. Đặc tả ghi "giá trị sai coi là 0, thiếu thì để trống", nên trường hợp này còn mơ hồ.
2. Nhẹ: tải lại trang có tính thêm 1 lần, nhưng sau khi tải lại không hiện thông báo "lần N". Đặc tả chỉ nói "quay lại trang thì hiện thông báo".
3. Lệch đặc tả đã khai báo: trên điện thoại (< 600px) mỗi lúc chỉ mở được một khung, trong khi đặc tả §3 ghi "mở cùng lúc cả hai được". Vì thế ảnh 390 chụp nháp và máy tính riêng. Giáo viên quyết định.
4. Ghi chú kết quả có lời khác đặc tả nhưng cùng ý: "Đề này trộn thứ tự phương án A–D khi làm bài. Phần xem lại hiện theo thứ tự của đề gốc."
5. Trình soạn đề bắt buộc đủ 4 phương án. Vì vậy câu TN thiếu phương án (TC-9.7) được tạo bằng cách xóa ô thẳng trên Sheet.

**Kết luận: ĐẠT.** Mọi TC-9.1 → 9.14 đều đạt, test cũ vẫn đạt, không thấy lỗi tính năng.
