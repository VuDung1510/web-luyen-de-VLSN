# Pha 9 — Phòng thi (rời trang, trộn phương án, nháp + máy tính, số bạn đã làm)

Chốt 04/12/2026: giáo viên chọn gợi ý 1, 3, 4, 5 trong `docs/THAM-KHAO-WEB-KHAC.md`. Quyết định ghi ở mục 5 ("Phòng thi") và mục 8 của file Quyết định đã chốt.

## Tóm tắt cho giáo viên
- **Đếm rời trang:** khi học sinh làm đề thi mà chuyển sang tab hay ứng dụng khác, hoặc tải lại trang, web đếm số lần và cộng thời gian rời đi. Thầy xem ở tab Kết quả và trong bài làm. Số này chỉ để tham khảo, không trừ điểm. Luyện tập không đếm.
- **Trộn phương án:** đề có thêm tùy chọn "Trộn phương án A–D". Bật lên thì mỗi lượt làm, thứ tự A–D của câu Phần I được đảo khác nhau. Máy chủ tự đổi về đáp án gốc khi chấm, nên thống kê và sổ tay vẫn khớp đề gốc.
- **Nháp và máy tính:** trong trang làm bài có hai nút: Nháp (vẽ tay bằng chuột hoặc ngón tay) và Máy tính (máy tính khoa học). Dùng được ở cả đề thi và luyện tập.
- **Số bạn đã làm:** thẻ đề hiện "N bạn đã làm đề này".
- Cần dán lại Code.gs (**1.9.0**). Khi máy chủ chưa cập nhật: không có tùy chọn trộn phương án, không hiện số bạn đã làm, số lần rời trang không được lưu. Nháp và máy tính vẫn chạy.

## 1. Đếm rời trang
- Chỉ đếm ở **đề thi**, không đếm ở luyện tập (gồm cả đề khắc phục).
- Một lần rời: trang chuyển sang `document.visibilityState === 'hidden'` trong lúc làm bài. Thời gian rời = từ lúc ẩn tới lúc hiện lại. Lần ẩn nào kéo dài qua lần tải lại trang thì khi trang mở lại vẫn tính, với thời gian tới lúc mở lại.
- Số đếm lưu cùng bài làm trên máy (`ld_attempt`), nên tải lại trang không làm mất số.
- Quay lại trang thì hiện thông báo nhỏ: "Em vừa rời trang làm bài (lần N). Thầy cô sẽ thấy số lần này."
- Trang giới thiệu đề có thêm một dòng báo trước: rời trang làm bài (chuyển tab, ứng dụng) sẽ được đếm và giáo viên thấy.
- Nộp bài thì gửi `roiTrang: { n, s }` (số lần, tổng giây).
- Máy chủ: n là số nguyên trong khoảng 0–9999, s là số nguyên trong khoảng 0 tới số giây làm bài. Giá trị sai thì coi là 0, thiếu thì để trống ô (bài nộp từ trang cũ).
- `KetQua` thêm hai cột ở cuối: **"Số lần rời trang"**, **"Giây rời trang"**.
- `resultSummary_` trả thêm `roiTrang` (số hoặc null) và `roiTrangGiay`.
- **Chỉ giáo viên thấy.** Học sinh không thấy số này ở trang kết quả: `buildResultView_` với vai học sinh không trả hai trường này.
- Trang quản trị:
  - Bảng Kết quả và bảng bài nộp ở thống kê đề: cột Thời gian hiện thêm nhãn "Rời trang N lần · mm:ss" khi N > 0.
  - Xem bài làm: hiện một dòng tương tự.
  - CSV có thêm cột "Rời trang (lần)" và "Rời trang (giây)".

## 2. Trộn phương án
- `DeThi` thêm cột cuối **"Trộn phương án"** (`CO` hoặc `KHONG`; ô trống = KHONG). Trình soạn đề có thêm ô chọn "Trộn phương án A–D (Phần I)". Ô này chỉ hiện khi máy chủ có tính năng `shuffleOptions`.
- `apiStartExam_`: khi bật, mỗi câu `loai === 'TN'` có đủ 4 phương án không rỗng thì được đảo ngẫu nhiên. Câu gửi đi mang nội dung đã đảo trong A–D.
- Hoán vị ghi vào token lượt làm, trường `pm: { stt: 'CABD' }`, nghĩa là ô hiển thị A chứa phương án gốc C. Token có chữ ký, nên học sinh không sửa được. Câu không đảo thì không có trong `pm`.
- `apiSubmitExam_`: trước khi chấm, đổi câu trả lời theo `pm` (chữ hiển thị → chữ gốc). Như vậy `chiTiet`, thống kê lựa chọn, sổ tay đều theo chữ gốc. Token cũ không có `pm` thì giữ nguyên câu trả lời.
- Đáp án không bao giờ ra khỏi máy chủ trước khi nộp. `pm` chỉ là thứ tự, không chứa đáp án.
- Xem lại bài: hiện theo thứ tự đề gốc. Trang kết quả có ghi chú "Thứ tự phương án hiện theo đề gốc" khi đề bật trộn phương án, kể cả khi đề chưa cho xem đáp án (bảng "Bạn trả lời (theo đề gốc)") (sửa đặc tả 04/12/2026 theo soát S9-2).
- Luyện tập không đổi.

## 3. Nháp và máy tính (chỉ ở giao diện)
- Thanh trên trang làm bài có thêm hai nút: **✎ Nháp** và **🖩 Máy tính**. Mỗi nút mở hoặc đóng một khung nổi; mở cùng lúc cả hai được trên màn hình rộng. Màn hình hẹp (< 600px) mỗi lúc một khung (sửa đặc tả 04/12/2026 theo kiểm thử: hai khung chồng nhau che hết đề).
- **Nháp:** khung vẽ (canvas) dùng chuột, bút cảm ứng hoặc ngón tay (pointer events, `touch-action: none`).
  - Có các nút Bút, Tẩy, Xóa hết, Đóng.
  - Hình nháp lưu trên máy theo lượt làm (`ld_nhap`, ảnh PNG dạng dataURL), mở lại vẫn còn. Xóa khi nộp bài thành công hoặc khi bắt đầu lượt mới.
  - Không gửi lên máy chủ.
- **Máy tính khoa học:** có các phím
  - số, `,` (dấu thập phân), `+ − × ÷`, `( )`, `^`, `x²`, `√`, `π`, `e`
  - `sin cos tan sin⁻¹ cos⁻¹ tan⁻¹`, `ln log`, `×10ˣ` (nhập dạng E)
  - `Ans`, `DEL`, `AC`, `=`, chuyển `DEG/RAD` (mặc định DEG).
  - Gõ bàn phím được khi khung máy tính đang được chọn.
  - Tính bằng bộ phân tích biểu thức tự viết, **không dùng `eval`/`Function`**. Có ưu tiên phép toán, `^` kết hợp phải, dấu trừ một ngôi, nhân ngầm (`2π`, `3(4+1)`, `2sin30`).
  - Kết quả hiện tối đa 10 chữ số có nghĩa, dùng dấu phẩy thập phân. Số từ 10¹⁰ trở lên hoặc nhỏ hơn 10⁻⁶ thì hiện dạng `a×10^n` (sửa đặc tả 04/12/2026 theo soát S9-1: không để JS tự viết dạng `e-7`, dễ nhầm với hằng số e).
  - Biểu thức sai thì hiện "Lỗi cú pháp". Chia cho 0 hoặc ra ngoài miền xác định thì hiện "Lỗi toán".
  - Mỗi lần bấm `=` thì giữ dòng biểu thức vừa tính.
- Khung nổi kéo được bằng thanh tiêu đề. Trên màn hình hẹp (< 600px), khung chiếm gần cả chiều ngang ở đáy màn hình.
- Khung nổi không được che nút Nộp bài ở thanh trên cùng.

## 4. Số bạn đã làm
- `apiListExams_` trả thêm `soNguoiLam`: số mã học sinh khác nhau có bài trong `KetQua` của đề.
- Thẻ đề hiện "👥 N bạn đã làm" khi N ≥ 1. Trang giới thiệu đề hiện ô "Bạn đã làm". Máy chủ cũ không có trường này thì không hiện gì.

## 5. Máy chủ và tương thích
- `APP_VERSION = '1.9.0'`. `FEATURES` thêm `shuffleOptions`, `leaveCount`, `takenCount`.
- Cột mới khai báo trong `SCHEMA`, thêm ở cuối, để `headerOf_` tự thêm. Dữ liệu cũ thiếu cột vẫn đọc được.
- Học sinh làm bài trên trang mới với máy chủ cũ: máy chủ cũ bỏ qua `roiTrang`, không lỗi.

## 6. Tiêu chí nghiệm thu
| Mã | Mô tả |
|---|---|
| TC-9.1 | Làm đề thi, ẩn trang 2 lần (lần lượt khoảng 3 s và 5 s) rồi nộp: `KetQua` ghi "Số lần rời trang" = 2, "Giây rời trang" trong khoảng 7–9. Khi quay lại trang thấy thông báo "lần 1", "lần 2". |
| TC-9.2 | Tải lại trang giữa bài: số đếm trước đó còn nguyên, lần tải lại được tính thêm 1. |
| TC-9.3 | Luyện tập: ẩn trang không hiện thông báo, bài luyện không gửi `roiTrang`. |
| TC-9.4 | Giáo viên thấy "Rời trang N lần" ở bảng Kết quả, thống kê đề, xem bài làm và CSV. Học sinh không thấy ở trang kết quả của mình (API học sinh không có trường này). |
| TC-9.5 | Máy chủ ghép giá trị: `roiTrang` âm, chữ, quá lớn, hoặc s lớn hơn số giây làm bài thì được kẹp hoặc về 0. Thiếu `roiTrang` thì ô để trống. |
| TC-9.6 | Đề bật trộn phương án: hai lượt làm có thứ tự A–D khác nhau (thử nhiều lượt). Chọn đúng phương án có nội dung đúng thì được điểm. `chiTiet.a` ghi chữ gốc. Thống kê lựa chọn theo chữ gốc. |
| TC-9.7 | Câu TN thiếu phương án, câu DS, câu TL không bị đảo. Đề tắt trộn thì không đảo. Lượt luyện tập không đảo. |
| TC-9.8 | Token có `pm` bị sửa thì bị từ chối (chữ ký sai). Phản hồi `startExam` không chứa đáp án. |
| TC-9.9 | Lưu đề có trộn phương án, mở lại trình soạn thấy giữ đúng lựa chọn. Đề cũ (ô trống) hiểu là Không. |
| TC-9.10 | Nháp: vẽ được bằng chuột và cảm ứng giả lập. Đóng rồi mở lại, tải lại trang vẫn còn hình. Nộp bài xong thì `ld_nhap` bị xóa. |
| TC-9.11 | Máy tính: `2+3×4=14`; `2^3^2=512`; `−2^2=−4`; `sin30=0,5` (DEG); `sin(π/2)=1` (RAD); `√16+1=5`; `2π` ≈ `6,283185307`; `1,5E3÷3=500`; `Ans×2` dùng kết quả trước; `ln(e)=1`; `log100=2`; `1÷0` hiện "Lỗi toán"; `2++` hiện "Lỗi cú pháp". Mã nguồn máy tính không dùng `eval`/`new Function`. |
| TC-9.12 | Thẻ đề hiện "N bạn đã làm" đúng số học sinh khác nhau (một em nộp 2 lần vẫn tính 1). Đề chưa ai làm thì không hiện. |
| TC-9.13 | Máy chủ cũ (`SERVER_COMPAT=1.0.0`): làm và nộp đề bình thường; không có ô trộn phương án; không hiện số bạn đã làm; nháp và máy tính vẫn chạy. |
| TC-9.14 | Test cũ vẫn đạt (`backend`, `importer`, `e2e`). Ảnh ở khổ 390×844 và 1280×800: trang làm bài mở nháp và máy tính, thẻ đề, bảng kết quả của giáo viên. |
