# Pha 8 — Soát code (vai độc lập)

Phạm vi: `git diff origin/main...HEAD`, gồm 3 commit `c36fdce` (máy chủ), `91b5a1b` (giao diện) và `093b907` (tài liệu). Đối chiếu với `docs/spec/pha-8-soat-cau.md` (Thiết kế kỹ thuật §1–§6, TC-8.1 → 8.13), `docs/spec/00-quy-trinh.md` §5–§7 và `docs/bao-cao/pha-8.md`.
Hai file `tests/dev-server.js` (đã sửa) và `tests/fixtures/Code-1.8.0.gs` (mới, chưa commit) đang có trong cây làm việc. Hai file này không thuộc diff đã commit nên không được soát.

## Tóm tắt cho giáo viên
- Không thấy lỗ hổng bảo mật. Học sinh không xem được danh sách soát và không đánh dấu soát được. Học sinh chỉ báo lỗi được câu trong bài của chính mình, sau khi đã được xem đáp án, tối đa 10 lần mỗi ngày. Phản hồi gửi về cho học sinh không chứa đáp án, lời giải hay link kho. File kho vẫn chỉ được đọc.
- Có **1 lỗi mức Vừa**. Học sinh báo lỗi một câu gõ tay, sau đó thầy **xóa câu đó khỏi đề** (hoặc xóa đề, hoặc đổi mã câu trong kho). Từ lúc đó báo lỗi ấy **không bao giờ gỡ khỏi danh sách được**: bấm "Đã soát" thì web báo "Không tìm thấy câu…". Báo lỗi nằm mãi trong nhóm "Học sinh báo lỗi" và trong số đếm trên tab "Soát câu (N)". Xóa câu sai là việc thầy thường làm nhất sau khi nhận báo lỗi, nên lỗi này sẽ gặp thường xuyên.
- Có thêm một số điểm nhỏ (mức Nhẹ):
  - Mỗi lần bấm trong tab Soát câu, máy chủ đọc lại toàn bộ trang kết quả. Khi dữ liệu nhiều, mỗi lần bấm sẽ chậm vài giây.
  - Hàng kho thiếu mã câu, hoặc hai hàng trùng mã, hiện sai nhãn hoặc không đánh dấu soát được.
  - Nhóm "Kết quả bất thường" tính cả câu bỏ trống và các lần làm lại cùng một câu.
- Kết luận: **CHƯA ĐẠT** vì lỗi mức Vừa ở trên. Sửa lỗi này chỉ cần vài dòng.

## Đã kiểm
- **Đã chạy test** (đều đạt):

  | Test | Kết quả |
  |---|---|
  | `pha8.test.js` | 17/17 |
  | `backend` | 13 |
  | `bank` | 30 |
  | `cache` | 17 |
  | `pha7c` | 11 |
  | `pha4` | 22 |

  Chưa chạy e2e, vì đó là việc của vai kiểm thử. Có chạy thêm 3 script tạm trong scratchpad, dựng lại phần chuẩn bị của `tests/pha8.test.js`, không đưa vào repo. Kết quả dùng cho R-1 → R-4.
- **Bảo mật, phân quyền:**
  - `adminReviewList` và `adminReviewMark` đều gọi `requireTeacher_`.
  - `reportQuestion` gọi `requireStudent_` và lọc `studentId === st.id` ở cả hai đường `KetQua` và `KetQuaLuyenTap`.
  - Đường đề thi kiểm `canReveal_(e)`, cùng luật với `buildResultView_`. Đường luyện tập lặp lại đúng luật của `buildPracticeView_`: câu `examId#stt` phải có mã băm khớp và đề không `examLocked_`; mã kho không nằm trong `blockedBankIds_`.
  - Phản hồi cho học sinh chỉ có `{ ok, capNhat }`. `publicConfig` chỉ thêm `baoLoi`; link kho (`bankLink_`) chỉ có trong `adminBankMeta` và `adminReviewList`.
  - Danh sách soát không có `dapAn` hay `loiGiai`. Phần lý do có kèm đáp án sai dạng (≤ 20 ký tự) và phương án sai phổ biến, đúng như ví dụ trong đặc tả. Phần này chỉ giáo viên thấy.
- **Giới hạn 10 báo lỗi/ngày:**
  - Kiểm trong `withLock_` và đọc `fresh`, nên gửi đồng thời không vượt được giới hạn.
  - Số đếm gồm cả hàng đã `DA_XU_LY`.
  - Báo lại cùng câu chỉ sửa hàng cũ, không tạo hàng mới.
  - Cột `Lúc` lưu dạng chữ: cả `setup` lẫn `createOptionalSheet_` đều đặt định dạng `@`. Vì vậy so `slice(0,10)` với ngày hôm nay là đúng.
  - Không tìm được cách lách.
- **XSS:** đã xem mọi chỗ chèn dữ liệu trong `viewReview`, `bankViewFull`, `bankBadPreviewHtml`, danh sách Ngân hàng và `addReportLinks`.
  - Ghi chú báo lỗi, ghi chú soát, lý do, người soát, tên đề, cụm từ khóa và cảnh báo đều qua `esc`.
  - Tóm tắt và nội dung kho qua `rich()`, hàm này `esc` trước khi định dạng.
  - `examId` qua `encodeURIComponent`. Link kho được dựng từ id kho và qua `esc` trong `href`.
  - Ghi vào Sheet qua `safe_`, trên trang định dạng chữ, nên học sinh gõ `=…` không tạo được công thức.
- **Kho chỉ đọc, ghi an toàn:**
  - Mọi lần ghi đều vào `SoatCau` và `BaoLoiCau`, trong `withLock_`, đọc lại bằng `readTable_(…, {fresh:true})`, rồi ghi bằng `updateRow_` có ô khóa (`ma` / `khoa`).
  - Đánh dấu 2 lần, hay 2 người đánh dấu cùng lúc, không tạo hàng trùng.
  - Hai trang tính mới nằm trong `OPTIONAL_SHEETS` và `SCHEMA`. Sheet cũ chưa có thì đọc ra rỗng, lần ghi đầu tự tạo trang.
  - TC-8.6 đếm 0 lần ghi vào kho.
- **Câu lỗi không lọt vào đề:**
  - `bankFetch_` bỏ câu có `loi`, nên giỏ câu và tạo đề không nhận câu lỗi.
  - Ma trận gọi `bankFilter_` không có `withBad`; "Lấy đề gốc" lọc `!x.loi`; `adminPracticeSync` chỉ lấy `usable`.
  - Với `caLoi`, `adminBankToQuestions` tách câu lỗi ra mảng `caLoi` (nguyên hàng thô, tối đa 20 câu), không bao giờ đưa vào `questions`.
  - Giao diện không có nút "+ Giỏ" cho câu lỗi.
- **Chỉ mục v2:**
  - `v` phải bằng `BANK_INDEX_V`, nên chỉ mục v1 còn trong đệm bị bỏ qua.
  - Bản phụ `bkx_` phải trùng `docLuc` và `id` với bản chính. Hai yêu cầu đồng thời ghi xen nhau thì lần đọc sau thấy lệch và dựng lại, nên không ghép nhầm `tom`.
  - Mảng `x` được nạp và giải nén theo cùng thứ tự `c.loi`. Hàng `tuLuan` cũng đi qua `x`, hai phía đều như vậy.
  - Nén `viTri = 0` giải ra đúng chuỗi cũ.
  - Lệch đặc tả số 1 (tách bản phụ, `tom` 80 ký tự cho câu chưa có đáp án) là hợp lý và nằm trong phạm vi đặc tả cho phép ở mục Rủi ro.
- **Chữ ký `ky`:**
  - FNV-1a trên nội dung, 4 phương án và đáp án, sau `fold_`, bỏ khoảng trắng. Đúng §1.
  - Hệ quả của `fold_` (theo đặc tả, ghi để biết): chỉ sửa dấu thanh ("tăng" ↔ "tầng") hay chữ hoa/thường thì `ky` không đổi, nên câu không hiện lại. Sửa hình vẽ cũng không làm câu hiện lại.
- **Nghi trùng:**
  - Chỉ so trong cùng (bài, phần, đáp án đã chuẩn hóa khác rỗng).
  - Độ dài tiền tố `|x| − ⌈0,7·|x|⌉ + 1` với cùng một thứ tự từ (tần suất, rồi chữ cái) cho cả nhóm. Đây đúng là bộ lọc All-Pairs cho Jaccard, nên không bỏ sót cặp nào.
  - Mỗi cặp chỉ tạo một lần (i so với các j đã đánh chỉ mục trước đó).
  - Đo trên shim: 13 000 hàng chạy dưới 10 giây (TC-8.2).
- **Ngưỡng KQ:**
  - `n ≥ 10`, và `dung/n ≤ 0,15`, hoặc (`tn` và số lượt chọn cùng phương án sai ≥ 50 %).
  - Có gom từ `KetQua`: dùng `k`, bài cũ không có `k` thì tra qua `CauHoi` theo `examId#stt`.
  - Có gom từ `KetQuaLuyenTap`: dùng `k`, hoặc `q`, hoặc `examId#stt` tra qua `CauHoi`.
- **Nhóm GHI_CHU:**
  - Chỉ đọc 3 cột, theo lô 3 000 hàng (`bankReadBlock_` lấy riêng từng khối cột), dừng ở mốc `BANK_TIME_LIMIT_MS`.
  - Trạng thái được nhớ theo thế hệ chỉ mục và mã băm của cụm từ khóa, nên đổi `TU_KHOA_CAN_SOAT` là có hiệu lực ngay.
  - Mất đệm giữa chừng thì có cảnh báo.
- **Tương thích:**
  - `FEATURE_OF` thêm `review` và `reportQ`. Máy chủ thiếu tính năng thì ẩn tab, ô "Tìm cả câu bị loại" và liên kết báo lỗi.
  - `bankViewFull` chỉ gửi `caLoi` khi có `review`, và chạy được khi phản hồi không có `hang`.
  - Mở thẳng `#/soat-cau` thì thấy "Cần cập nhật máy chủ".
- **Các lệch đặc tả 2 → 8 trong báo cáo người làm:** đồng ý cả. Lệch 4 (`adminBankToQuestions` với `caLoi` trả hàng thô có `dapAnGoc`, `loiGiai`) chỉ giáo viên gọi được, nên chấp nhận được.

## Bảng phát hiện

| Mã | Mức | File:dòng | Mô tả | Đề xuất sửa |
|---|---|---|---|---|
| R-1 | **Vừa** | `apps-script/Code.gs:2373-2377, 2536` (`reviewSigOf_`, `apiAdminReviewMark_`); `2462-2465` (nhóm `BAO_LOI`); `assets/js/admin.js:1244-1270` | Báo lỗi của câu **không còn tìm thấy** thì không gỡ được. Các trường hợp: câu gõ tay bị xóa khỏi đề (`o.go`), đề bị xóa, mã kho không còn trong kho (`o.khongCo`). `adminReviewMark` ném lỗi "Không tìm thấy câu … (kho vừa đổi? Bấm ↻ Đọc lại kho)", nên các hàng `BaoLoiCau` của câu đó không bao giờ chuyển sang `DA_XU_LY`. Mục ở lại mãi trong nhóm và trong số đếm của tab. Giao diện không dùng cờ `go` / `khongCo`: thẻ chỉ ghi "(không có nội dung)", không nói câu đã bị xóa, và có nút "Đã soát" nhưng bấm thì lỗi. Thêm nữa, khi câu gõ tay không còn mà đã có dấu soát, `base()` tính trạng thái với `ky = null`, nên câu bị gắn nhãn "Đã đổi sau khi soát" một cách vô nghĩa. | Trong `apiAdminReviewMark_`, nếu `ky == null` mà mã có trong `BaoLoiCau` chưa xử lý thì vẫn cho ghi, với `ky = ''`. `stateOf` đã coi `''` khác chữ ký của câu đang có, nên câu sẽ hiện lại nếu sau này có câu mới cùng mã. Cách khác: chỉ chuyển các báo lỗi sang `DA_XU_LY` và bỏ qua `SoatCau`. Giao diện hiện nhãn "Câu đã bị xóa khỏi đề / khỏi kho" khi có `go` / `khongCo`. Thêm test: báo lỗi, xóa câu khỏi đề, rồi "Đã soát" phải thành công và mục rời nhóm `BAO_LOI`. |
| R-2 | Nhẹ (hiệu năng) | `apps-script/Code.gs:2267-2296, 2492-2499`; `assets/js/admin.js:1305` | Mỗi lần gọi `adminReviewList` đều dựng lại cả 4 nhóm để đếm, dù chỉ xem một nhóm. Các lần gọi gồm: bấm chip, đổi trang, đổi lớp/chương, sau mỗi lần đánh dấu (`load()`) và mỗi lô của nhóm GHI_CHU. Riêng `reviewStats_` đọc toàn bộ `CauHoi`, `KetQua` và `KetQuaLuyenTap` rồi `JSON.parse` từng `chiTiet`. Khi các trang này quá 900 KB, đệm bảng không giữ, nên mỗi lần đều đọc thẳng Sheet. Thử với 6 000 bài × 28 câu (khoảng 21 MB `chiTiet`): trên shim chỉ mất 0,3 s, nhưng trên Sheet thật mỗi thao tác có thể mất vài giây đến hơn chục giây. Lỗi này không sai kết quả. | Đệm kết quả `reviewStats_` (hoặc danh sách KQ) khoảng 10 phút, khóa theo thế hệ `tbgen_` của `KetQua`, `KetQuaLuyenTap` và `CauHoi` (như `blockedBankIds_` đã làm). Cách khác: chỉ tính `dem` cho nhóm KQ khi đang mở nhóm KQ hoặc khi có đệm. |
| R-3 | Nhẹ | `apps-script/Code.gs:2405-2410, 2373-2375` | Hàng kho **không có Mã câu** nhưng có nội dung vẫn vào nhóm LOAI với `ma = ''`. "Đã soát" báo "Chưa chọn câu.", còn "Xem đầy đủ" (gửi `maKho: ['']`) báo "Chưa chọn câu nào." Hàng này không bao giờ ẩn được. Đã tái hiện bằng cách xóa mã của hàng cuối trong `reviewRows()`. | Ghi lý do riêng "thiếu mã câu", không hiện nút Đã soát / Xem đầy đủ, và cho phép soát theo khóa `#hang<N>`. Hoặc ít nhất ghi rõ trên thẻ "Điền Mã câu trong Sheet kho". |
| R-4 | Nhẹ | `apps-script/Code.gs:2382-2383` (`byCode` lấy hàng đầu), `2390-2394` (`stateOf`) | Hai hàng kho **trùng Mã câu** đều vào nhóm LOAI (hoặc nhóm khác). Dấu soát gắn theo mã và lấy `ky` của hàng đầu, nên sau khi "Đã soát", hàng thứ hai luôn mang nhãn "Đã đổi sau khi soát" và không bao giờ ẩn. Đã tái hiện: chép một hàng lỗi, đổi phương án A, đánh dấu, rồi hàng 64 vẫn ở trạng thái `DOI_SAU_SOAT`. Thực chất đây là lỗi "mã trùng" trong kho. | Phát hiện mã trùng khi dựng danh sách và ghi lý do "Mã câu trùng ở hàng X, Y". Nên coi đây là một lý do của nhóm LOAI, vì mã trùng còn làm sai `adminBankToQuestions` và giỏ câu. |
| R-5 | Nhẹ | `apps-script/Code.gs:2270-2279` | Nhóm KQ đếm mọi lượt, kể cả câu **bỏ trống** (`a = ''`, thường là các câu cuối đề khi hết giờ) và các lượt **lặp của cùng một em**. "Luyện câu đã sai" chủ ý phát lại câu em đã sai, nên một em có thể tạo nhiều lượt sai cho cùng câu. Cả hai điều này làm tăng báo nhầm, nhất là với câu cuối đề. Đặc tả chỉ nói "lượt làm" nên cách tính hiện tại không trái đặc tả. | Không tính lượt bỏ trống, hoặc đếm theo số em khác nhau (mỗi em lấy lần đầu). Nếu giữ như hiện tại thì ghi vào câu hỏi mở cho giáo viên, cùng Q2. |
| R-6 | Nhẹ | `apps-script/Code.gs:2592` | `reportQuestion` (học sinh gọi) đọc **cả** trang `KetQua` bằng `readTable_`. Luật R-3 của Pha 4 yêu cầu dùng `rowsWhere_('KetQua', 'studentId', st.id)`; đường luyện tập ngay phía trên đã làm đúng. Báo lỗi ít khi xảy ra, nên chỉ ảnh hưởng tốc độ. | Thay bằng `rowsWhere_('KetQua', 'studentId', st.id).filter(x => x.id === rid)`. |
| R-7 | Nhẹ | `apps-script/Code.gs:2352` | `reviewReports_` so `luc` dạng "dd/MM/yyyy HH:mm:ss" theo thứ tự chữ, nên "lần báo mới nhất" có thể sai (ví dụ 30/11 được xếp sau 04/12). Hiện giao diện chưa hiện `chiTiet.luc`. | So bằng `parseDate_`, hoặc bỏ trường này. |
| R-8 | Nhẹ | `apps-script/Code.gs:2240-2252` | `REVIEW_TRUNG_MAX`: cắt ở cặp thứ 1 000 theo **thứ tự nhóm**, rồi mới xếp theo % giống. Vì vậy 1 000 cặp hiện ra chưa chắc là các cặp giống nhất. Kho thật khó vượt 1 000 cặp. | Gom hết rồi lấy 1 000 cặp % cao nhất, hoặc ghi "1 000 cặp đầu tiên tìm thấy". |
| R-9 | Nhẹ (kiểm thử) | `docs/bao-cao/pha-8.md` mục Kiểm thử | TC-8.10 yêu cầu thử cả giao diện mới với **máy chủ 1.8.0** (có `bank`, không có `review` / `reportQ`). Báo cáo người làm chỉ chạy e2e với `SERVER_COMPAT=1.0.0`. Đọc code thì thấy đúng: ô "Tìm cả câu bị loại" chỉ hiện khi có `review`, và `bankViewFull` không gửi `caLoi` cho máy chủ cũ. Nhưng chưa có lần chạy nào chứng minh. | Vai kiểm thử chạy `pha8.e2e.js` và `bank.e2e.js` với máy chủ 1.8.0. Trong cây làm việc đã có `Code-1.8.0.gs` / `COMPAT_BANK` chưa commit. |

## Kết luận
**CHƯA ĐẠT.** Cần sửa R-1 (mức Vừa, sai chức năng): báo lỗi của câu đã bị xóa khỏi đề hoặc khỏi kho không gỡ được và làm số đếm của tab sai mãi. R-2 → R-9 ở mức Nhẹ, nên sửa nếu ít việc; nếu giữ nguyên thì người làm ghi lý do vào báo cáo. Không có phát hiện bảo mật nào.

## Vòng 2

Phạm vi vòng này:
- Soát diff `5058da8..HEAD` (commit `f0bca00`) và đối chiếu với mục "Người làm — Vòng 2" trong `docs/bao-cao/pha-8.md`.
- Đã chạy test: `pha8` 21/21, `pha8-kiem-thu` 21/22 (chỉ trượt ca khuyến nghị K-3), `backend` 13, `bank` 30, `cache` 17.
- Đã chạy `pha8.e2e.js` trên cổng 8795 với `KHO_SOAT=1`: đạt, không lỗi JavaScript. Có cả bước xóa đề → nhãn "Câu đã bị xóa khỏi đề" → Đã soát → câu rời nhóm.
- Thêm một script thử tạm trong scratchpad, không đưa vào repo.

### Trạng thái các phát hiện vòng 1

| Mã | Trạng thái | Ghi chú kiểm |
|---|---|---|
| R-1 | **Đã sửa đúng** | `adminReviewMark` nhận câu đã bị xóa nếu mã có trong `BaoLoiCau`, ghi `ky = ''`, rồi chuyển các báo lỗi sang `DA_XU_LY`. Mã lạ, không có trong kho và không có báo lỗi, vẫn bị từ chối (đã thử `XX#9`). Nhóm Báo lỗi không còn so chữ ký với câu đã xóa. Giao diện có nhãn "Câu đã bị xóa…" và bỏ nút Xem đầy đủ. Tái hiện lại kịch bản vòng 1 (báo lỗi câu 5 → rút đề còn 3 câu → Đã soát): đạt, câu rời nhóm. |
| R-2 | **Đã sửa** (còn N-1, mức Nhẹ) | Thêm 3 đệm theo thế hệ: nền danh sách `rvb_<bankgen>`, ứng viên KQ `rvkq_<băm tbgen KetQua \| KetQuaLuyenTap \| CauHoi>` và bản ghi tra thêm `rvbr_<bankgen>`. Có bài nộp mới hoặc sửa đề thì `afterWrite_` đổi `tbgen`, nên KQ tự tính lại. "Đọc lại kho" tạo `bankgen` mới, nên nền và bản ghi tra thêm cũng đổi. Sửa kho mà không bấm Đọc lại kho thì danh sách cũ tối đa 10 phút, như chỉ mục kho trước đây. **Lộ dữ liệu:** không. Ba đệm nằm trong ScriptCache và chỉ được đọc trong `apiAdminReviewList_` / `apiAdminReviewMark_` (cả hai gọi `requireTeacher_`). Không có đáp án hay lời giải, chỉ có tóm tắt và chữ ký. |
| R-3 | **Đã sửa** | Hàng thiếu mã có lý do "thiếu mã câu" và nút Mở trong Sheet kho; không còn nút Đã soát hay Xem đầy đủ. |
| R-4 | **Đã sửa** | Có `dup` (mã → các hàng). Mọi hàng mang mã trùng vào LOAI với lý do "mã câu trùng ở hàng X, Y". Đánh dấu mã trùng bị từ chối, kèm hướng dẫn. `stateOf` bỏ qua dấu cũ, nên không còn nhãn "Đã đổi sau khi soát" sai. Mã trùng không vào nghi trùng, KQ hay GHI_CHU. Trường hợp còn lại: báo lỗi của một mã trùng không đánh dấu được cho tới khi sửa kho. Chấp nhận được, vì thông báo nói rõ cần làm gì. |
| R-5 | **Đã sửa (làm rõ đặc tả)** | Bỏ lượt bỏ trống (rỗng hoặc toàn "_"). Mỗi học sinh chỉ tính lượt đầu tiên với mỗi câu, theo `timeOf_(nopLuc)`, gộp cả hai trang kết quả. Cách hiểu "lượt làm" mới nên được ghi vào đặc tả hoặc QUYET-DINH khi gộp (đi cùng Q2). |
| R-6 | **Đã sửa** | Dùng `rowsWhere_('KetQua', 'studentId', st.id)`, vẫn kiểm `id` và chủ bài. |
| R-7 | **Đã sửa** | So ngày bằng `timeOf_`, đọc được cả dạng "dd/MM/yyyy HH:mm:ss" (giờ Việt Nam) lẫn ISO, nên giới hạn 10 lần/ngày vẫn không lách được. Nếu `luc` không đọc được thì `sameDay` trả false, nhưng `luc` luôn do máy chủ ghi bằng `fmtDateTime_`. |
| R-8 | **Đã sửa** | Mỗi nhóm tối đa 1 000 cặp, gom tổng tối đa 5 000 cặp, xếp theo % rồi giữ 1 000 cặp giống nhất. Lời nhắc trên giao diện đã sửa thành "giống nhất trong số các cặp tìm được", đúng với cách làm. |
| R-9 | **Đã đóng** | Vai kiểm thử đã chạy với máy chủ 1.8.0 (theo báo cáo người làm và kiểm thử). |

**Các mục điều phối yêu cầu kiểm thêm:**
- `soatDem` chỉ có trong `apiAdminOverview_` / `apiAdminBootstrap_`, cả hai gọi `requireTeacher_`. Đã thử: học sinh gọi `adminOverview` thì bị từ chối "AUTH". Giá trị chỉ là số đếm từng nhóm.
- `TU_KHOA_CAN_SOAT`, `CHO_BAO_LOI` đã vào `EDITABLE_SETTINGS`. Lưu bằng `updateRow_` / `appendRows_` trong khóa, rồi `afterWrite_` đổi thế hệ `CaiDat`, nên có hiệu lực ngay: khóa đệm GHI_CHU có mã băm của cụm từ khóa, và `publicConfig.baoLoi` đọc lại. Giao diện Cài đặt `esc` giá trị; ô chọn chỉ gửi CO/KHONG. "Đọc lại kho" có `bumpGen_('CaiDat')`, nên sửa tay trong Sheet cũng có hiệu lực sau khi bấm.

### Phát hiện mới

| Mã | Mức | File:dòng | Mô tả | Đề xuất sửa |
|---|---|---|---|---|
| N-1 | Nhẹ (hiệu năng) | `apps-script/Code.gs:2320` (`reviewBase_`): `base.loai.forEach(function (a) { if (a[0]) need[a[0]] = 1; })` | `a[0]` là **số hàng**, không phải mã câu (mã nằm ở `a[7]`). Vì vậy `base.rows` không chứa câu của nhóm LOAI: thử trên kho giả, chỉ 1/8 mã LOAI có trong `base.rows`, và mã đó có là nhờ nằm trong một cặp nghi trùng. Hậu quả: lần đầu "Đã soát" / "Cần sửa" một câu bị loại, hoặc lập nhóm KQ / Báo lỗi có câu bị loại, phải tra `bankIndex_()`. Nếu chỉ mục không được đệm (> 2 MB) thì việc này đọc lại cả kho, đúng điều R-2 muốn tránh. Sau lần đầu, mã được cất vào `rvbr_`. Kết quả vẫn đúng. | Đổi thành `if (a[7]) need[a[7]] = 1;`. Cách khác: bỏ hẳn bước này, vì bản ghi LOAI đã nằm sẵn trong `base.loai`; khi đó `reviewLookup_` tra thêm trong `base.loai`. |

Không thấy lỗi đúng/sai hay bảo mật nào mới. `reviewKqCands_` chỉ lưu mã câu và số đếm. `reviewLookup_` cất cả mã không còn trong kho (giá trị 0) dưới cùng thế hệ, và "Đọc lại kho" xóa cache đó. Ghi chú quá dài giờ bị cắt thay vì bị từ chối (G-3), đúng đặc tả.

### Kết luận vòng 2
**ĐẠT.** R-1 (Vừa) đã sửa đúng, có test node và e2e. R-2 → R-9 đã sửa hoặc đã đóng. Phát hiện mới N-1 chỉ ở mức Nhẹ, ảnh hưởng tốc độ chứ không ảnh hưởng kết quả; nên sửa (một dòng) trước khi gộp, nhưng không chặn gộp.
