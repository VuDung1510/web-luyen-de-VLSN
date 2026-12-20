# Pha 17 — Soát code (vai độc lập)

Phạm vi: hai commit Pha 17 sau "thầy duyệt Q1–Q9" (`ad9674b`):
- `7cba17b`: máy chủ, `apps-script/Code.gs` 1.18.0, `tests/pha17.test.js`;
- `3a76677`: giao diện học sinh và giáo viên, `tests/pha17.e2e.js`.

Máy chủ:
- khối "THƯỞNG ĐIỂM THI CAO" cuối `Code.gs`: `TD_*`, `tdHopLe_`, `tdLucNop_`, `tdButPhaGhi_`, `tdXetCho_`, `tdXetDe_`, `tdTrangChu_`, `tdVang_`, `tdGan_`, `apiNenTenChon_`, `apiVinhDanhAn_`, `apiAdminThuongDe_`, `apiAdminThuongBo_`, `tdTongQuan_`;
- các chỗ sửa: `ktMoBang_` (tách từ `xhHocSinh_`), `chuoiParse_` / `chuoiPhat_`, `xpAward_` / `xpSave_` / `xpForExam_` / `xpView_` / `xpSummary_`, `xhNv_`, `tdGan_` ở `nhomView_`, `xhHocSinh_`, `apiXepHangXpTuan_`, `hdNguoi_`.

Giao diện: khối "Pha 17" trong `assets/js/app.js`, `tdOvHtml` / `tdGvLoad` / `SETTING_UI` trong `assets/js/admin.js`, `.gm-td-*` / `.td-vang` trong `assets/css/style.css`.

Đối chiếu với `docs/spec/pha-17-thuong-diem-cao.md` (Q1–Q9 thầy chốt theo đề xuất 20/12/2026) và `CLAUDE.md`. Số dòng lấy theo `HEAD` (`3a76677`).

## Tóm tắt cho giáo viên
- Phần lớn đã làm đúng đặc tả:
  - **Bài được xét:** chỉ đề Kiểm tra từ 20 câu, chỉ lượt đầu, rời trang dưới 3 lần, nộp trước lúc bảng mở. Đề Thi đua / Luyện tập không có thưởng.
  - **Bứt phá:** ghi trong khóa của `xpAward_`, cùng lần ghi `ThanhTich`, không thêm lần đọc `KetQua`. Đề Kiểm tra đầu tiên là mốc. Bài cũ không nghiêm túc vẫn tính vào điểm tốt nhất. Thẻ lên tối đa 3; phát thẻ hằng tuần không kéo 3 về 2. Nền mở lần lượt; đủ 8 nền thì chỉ còn thẻ.
  - **Đỉnh:**
    - xét một lần mỗi đề, trong khóa, có đọc lại `ThuongDiem` (gọi hai lần vẫn một dòng `XET`);
    - top lớp chỉ khi lớp từ 10 bài; bằng điểm và bằng thời gian thì cùng hạng;
    - không xét lại đề có bảng mở trước lúc dán bản mới (`THUONG_TU`).
  - **Vinh danh:**
    - chỉ cùng lớp; `BXH_AN_TEN` thì tên viết tắt;
    - em tự ẩn thì bạn không thấy, em vẫn có khung vàng;
    - không trả mã học sinh, PIN, email;
    - bạn bị khóa không hiện với người khác.
  - **Khung vàng** tính từ các dòng `DINH` còn hạn. Thầy bỏ thưởng là khung mất ngay.
  - **Tắt** `CHO_THUONG_DIEM_CAO` hoặc Thành tích: không xét, không ghi, không trả `vang` / `nen` / `td`. Máy chủ cũ: giao diện không hiện gì mới.
  - **XSS:** tên, tên đề, lớp đều qua `esc()`. Mã nền chỉ dùng khi có trong `TD_NEN_TEN`.
- Không có lỗi Nặng. Có **3 lỗi mức Vừa**:
  1. **G-1:** luật "nghiêm túc" tính lại ở `tdHopLe_` **khác với luật XP lúc nộp**, sai ở hai chỗ:
     - Em bắt đầu sát giờ đóng đề (thời gian làm bị rút ngắn) bị coi là "làm quá nhanh". Em mất Bứt phá / Đỉnh, và trang kết quả lại ghi "Bài chưa đạt mức làm nghiêm túc".
     - Câu Đúng/Sai bỏ trống được đếm là "đã làm".
  2. **G-2:** **bài nộp quá giờ làm bài** (ghi chú "Nộp muộn", tới 6 giờ sau) **vẫn được Bứt phá / Đỉnh**.
  3. **G-3:** thầy **tắt bảng xếp hạng** (`HIEN_BANG_XEP_HANG = KHONG`), nhưng thẻ Vinh danh **vẫn hiện tên thật và điểm** của các bạn trong lớp.
- Có 9 góp ý mức Nhẹ (xem bảng). Đáng chú ý:
  - G-4: khi một đề vừa tới giờ xét, `withLock_` bị lồng nhau ở các thao tác Nhóm.
  - G-5: lúc xét Đỉnh có thể bỏ sót một bài nộp sát mốc, và chỉ xét một lần.
  - G-6: hai lượt của cùng một đề nộp đồng thời thì được Bứt phá hai lần.
- Kết luận: **ĐẠT có điều kiện.** Sửa G-1 → G-3 trước khi gộp. Mục Nhẹ làm theo thời gian còn lại; nên làm trước đợt B: G-4, G-6, G-8.

## Đã kiểm
- **Đã chạy:**
  - `node tests/pha17.test.js`: 11/11 đạt.
  - `backend` 13/13, `cache` 17/17, `pha6` 10/10, `pha12` 24/24, `pha14` 18/18, `pha16` 18/18: đều đạt (không vỡ ca cũ).
  - Không chạy `tests/pha17.e2e.js` (cần trình duyệt). Phần giao diện soát bằng đọc mã.
- **Thử nghiệm tạm** trong scratchpad (không đưa vào repo), dùng `tests/gas-shim.js` và khung `world()` của `pha17.test.js`:
  - **A:** `tdHopLe_` với 20 câu, gồm 8 câu TN làm, 2 TN trống, 10 câu DS trống (`a = "____"`). Kết quả `''` (hợp lệ), trong khi luật XP đúng (`answered` của DS = có chữ Đ/S) cho `IT_CAU` (G-1b).
  - **B:** đề 30 phút, em ở lại 100 phút rồi nộp. Ghi chú "Nộp muộn 70 phút 00 giây", vẫn được `butPha` 5 → 10, +1 thẻ, mở nền (G-2).
  - **C:** `HIEN_BANG_XEP_HANG = KHONG`. `leaderboard` báo "Giáo viên đang tắt bảng xếp hạng", nhưng `xpMe` của bạn cùng lớp trả `[["Học Sinh Mẫu", 8.5]]` (G-3).
  - **D:** đề đã tới lúc bảng mở mà chưa xét, em bấm Tạo nhóm. Khóa lồng tới độ sâu 2 (`nhomTao` → `nhomView_` → `tdGan_` → `tdVang_` → `tdXetCho_` → `tdXetDe_` → `withLock_`) (G-4).
  - **E:** cột `lyDo` của dòng `BUT_PHA` được ghi chuỗi `"6.5"` (G-8).
  - **F:** đề có giờ đóng sau 9 phút, em bắt đầu ngay và làm 8 phút. XP coi là nghiêm túc (`lyDo` trống), nhưng `thuong = {"khong":"IT_GIO"}` (G-1a).
- **Đúng đặc tả (đọc mã):**
  - `tdLucNop_` chạy ngoài khóa, chỉ dùng `prev` có sẵn và `DeThi` đã đệm. Nộp bài không có Bứt phá thì không ghi `ThuongDiem` (TC-17.9).
  - Điểm tốt nhất cũ lấy lượt đầu của mỗi đề (`thay[examId]`), chỉ đề Kiểm tra từ 20 câu theo `tongCau` của hàng cũ.
  - `tdXetCho_` chỉ quét đề Kiểm tra có bảng mở trong 7 ngày và sau `THUONG_TU`, bỏ đề nháp.
  - `tdXetDe_` bỏ bạn bị khóa khỏi danh sách hợp lệ, nên bạn bị khóa không chiếm chỗ top 3.
  - `apiAdminThuongBo_`: đọc lại `ThuongDiem` trong khóa, chỉ nhận dòng `DINH` / `BUT_PHA`. Học sinh gọi bị từ chối (`requireTeacher_`).
  - `apiNenTenChon_` / `apiVinhDanhAn_`: đọc `ThanhTich` mới trong khóa, giữ `mo` / `chon` / `an`, xóa đệm `xhnv`.
  - `xhNv_` thêm `nen` / `an` trong cùng một lần đọc `ThanhTich` (đệm 5 phút).
  - `MEMO_` được làm mới mỗi lượt gọi (dòng 279), nên `__tdVang` / `__tdMoc` không bị cũ giữa các lượt.
  - Sheet cũ: `ThuongDiem` nằm trong `OPTIONAL_SHEETS`, đọc thiếu trang thì coi như rỗng. `headerOf_` tự thêm cột `nenTen`.
  - Giao diện:
    - `tdOn()` cần `App.has('thuongDiem')` và Thành tích.
    - Hộp chúc mừng dùng `modal` có sẵn (Esc, giữ tiêu điểm) và đánh dấu đã xem trước khi mở.
    - Lưới nền dùng `radiogroup`; ô bị khóa có chữ `sr-only` "(chưa mở)"; mỗi ô cao 44 px.
    - Nền tên có chữ tối cố định trên màu sáng, nên đọc được ở cả hai chế độ màu.
    - Bảng của thầy nằm trong `.table-wrap`, nên không tràn ngang ở 390 px.
- **Rủi ro đặc tả đã chấp nhận (không tính lỗi, nên báo thầy):**
  - **Lộ biệt danh:** khung vàng hiện cả ở bảng dùng **biệt danh** (Thi đua, XP tuần, kể cả phạm vi "Cả trường"). Thẻ Vinh danh lại hiện tên thật, kèm ảnh nhân vật và cấp. Bạn cùng lớp ghép "khung vàng + cùng nhân vật + cùng cấp" là biết biệt danh nào của ai.
    - Nếu thầy muốn giữ biệt danh kín: chỉ hiện khung ở Nhóm / Hỏi đáp (nơi đã có tên thật), hoặc không hiện ảnh nhân vật ở thẻ Vinh danh.
  - **Lộ điểm ngoài top 10:** đặc tả ghi vinh danh "chỉ ghi điều bảng Kiểm tra đã công khai". Nhưng bảng Kiểm tra chỉ hiện top 10 (cộng dòng của em). Em được 8,5 mà đứng hạng 15 thì điểm của em không có trên bảng, nhưng có trên thẻ Vinh danh.
    - Em vẫn tự ẩn tên được. Nếu thầy muốn chặt hơn: với Đỉnh do điểm, chỉ ghi "từ 8,5 điểm", không ghi số điểm.

## Bảng phát hiện

| Mã | Mức | Tệp:dòng | Mô tả | Đề xuất sửa |
|---|---|---|---|---|
| G-1 | Vừa | `apps-script/Code.gs:9245–9258` (`tdHopLe_`), dùng ở `tdLucNop_` 9297 và `tdXetDe_` 9373 | Luật "nghiêm túc" được **tính lại** từ hàng `KetQua`, khác `xpSerious_` lúc nộp (đặc tả §2: "`xpSerious_` trả `''`"). **(a) Thời gian:** dùng `e.thoiGian × 60`, không dùng thời gian thật của lượt. `startExam` rút `dur` còn tới giờ đóng (dòng 786). Em bắt đầu khi còn 9 phút và làm 8 phút: XP coi là nghiêm túc, thưởng lại ghi `IT_GIO` (thử F). Em không được Bứt phá, không được xét Đỉnh, và trang kết quả ghi "Bài chưa đạt mức làm nghiêm túc". Ngược lại, đề để trống "Thời gian" thì `startExam` cho 45 phút, còn `tdHopLe_` bỏ qua kiểm thời gian (0). **(b) Câu Đúng/Sai bỏ trống** lưu `a = "____"`, nên bị đếm là "đã làm" (`hhCau_` ở dòng 7685 đã xử lý đúng: `/[DS]/.test(a)`). 8/20 câu làm thật + 10 câu DS trống vẫn "hợp lệ" (thử A). Lỗi (b) cũng có sẵn ở `phNghiemTuc_` (Pha 16). | Lúc nộp: truyền `lyDo` của `xpForExam_` (đã tính bằng `graded.items` và `a.dur`) vào `tdLucNop_`, không tính lại. Lúc xét Đỉnh (chỉ có hàng `KetQua`): `answered` của DS dùng `/[DS]/.test(a)`. Thời gian dùng `min(thoiGian (mặc định 45), ketThuc − batDauLuc)` như `startExam`. Tốt nhất tách một hàm `ktDurOf_(e, batDauMs)` dùng chung. Thêm ca kiểm thử "bắt đầu sát giờ đóng" và "DS bỏ trống". |
| G-2 | Vừa | `apps-script/Code.gs:9245` (`tdHopLe_`), `872–885` | Bài **quá giờ làm bài** vẫn được thưởng. Máy chủ nhận bài tới 6 giờ sau (`exp` của token), chỉ ghi "Nộp muộn …" (`late`). Đề không có giờ đóng, hoặc giờ đóng còn xa, thì em ở lại 100 phút trên đề 30 phút (tra cứu thoải mái) vẫn được Bứt phá, và vẫn được xét Đỉnh / top lớp (thử B). `GRACE_SECONDS` (2 phút) ghi rõ "nộp trễ tối đa 2 phút". Ở top lớp, bài này chỉ bị xếp sau khi bằng điểm. Đi ngược mục tiêu M4 ("thưởng phản ánh năng lực thật"). | Trong `tdHopLe_`: `thoiGianGiay > dur + GRACE_SECONDS` → `'QUA_GIO'` (cùng `dur` như G-1). Thêm `QUA_GIO` vào `TD_KHONG` (admin.js) và vào câu báo ở `tdResHtml`. |
| G-3 | Vừa | `apps-script/Code.gs:9407–9450` (`tdTrangChu_`), `apps-script/Code.gs:1057` | Thầy tắt bảng xếp hạng (`HIEN_BANG_XEP_HANG = KHONG`) thì `leaderboard` bị chặn. Nhưng `xpMe` / trang chủ vẫn trả tên thật và điểm của các bạn Đỉnh (thử C). Đặc tả dựa trên "vinh danh chỉ ghi điều bảng Kiểm tra đã công khai". Bảng đã tắt thì không còn gì công khai. | Khi `!yes_(getSetting_('HIEN_BANG_XEP_HANG'))`: `tdTrangChu_` trả `de: []` (vẫn giữ `vang`, `moi`, nền của chính em). Ghi chú điều này vào gợi ý của công tắc ở Cài đặt. Hoặc hỏi thầy chốt (có thể thêm vào QUYET-DINH). |
| G-4 | Nhẹ | `apps-script/Code.gs:6790` (`nhomView_` → `tdGan_`), `9275`, `9368` | `withLock_` lồng nhau. 7 API Nhóm (`nhomTao`, `nhomVao`, `nhomRoi`, `nhomDoiMa`, `nhomMucTieu`, `nhomCoVu`, …) gọi `nhomView_` **trong** khóa. `nhomView_` → `tdGan_` → `tdVang_` → `tdXetCho_` → `tdXetDe_` lại gọi `withLock_` khi có đề vừa tới giờ xét (thử D: độ sâu 2). Có hai khả năng: (1) khóa Apps Script không tái nhập: lượt gọi chờ 20 giây rồi lỗi (bị nuốt, Đỉnh chưa xét); (2) khóa tái nhập: `releaseLock` bên trong nhả luôn khóa ngoài. Hiện tại chưa sai dữ liệu vì `nhomView_` đứng cuối, nhưng trái quy ước "không lồng khóa" của dự án. | `tdVang_` nhận cờ "không xét" khi gọi từ trong khóa. Ví dụ: `nhomView_` gọi `tdGan_(o, sid, m, { khongXet: true })`, hoặc đặt `MEMO_.__trongKhoa` trong `withLock_` và để `tdXetCho_` bỏ qua khi cờ bật. Lượt mở trang sau sẽ xét. |
| G-5 | Nhẹ | `apps-script/Code.gs:9358–9373` (`tdLuotDau_`, `tdXetDe_`) | Xét Đỉnh **chỉ một lần**, nhưng đọc `KetQua` / `HocSinh` không `fresh` trong khóa (quy ước ghi chú ở dòng 4613: "đọc lại bằng `{fresh:true}`"). Một bài có `nopLuc` ≤ lúc bảng mở, mà đang chờ khóa để ghi `KetQua` (nộp sát mốc, khóa bận), sẽ bị bỏ sót vĩnh viễn: dòng `XET` đã ghi. Hiếm (đã có 2 phút đệm), nhưng không sửa lại được. | Trong `tdXetDe_` dùng `readTable_('KetQua', { fresh: true })` (chỉ một lần mỗi đề). Hoặc chỉ xét khi `now ≥ mb + 1 phút`. |
| G-6 | Nhẹ | `apps-script/Code.gs:872`, `9295`, `5218–5219` | `prev` đọc **ngoài khóa**. Em mở hai tab, có hai lượt của cùng một đề Kiểm tra, và nộp gần như cùng lúc: cả hai lượt thấy "chưa làm đề này", cả hai được Bứt phá. Em nhận 2 thẻ, 2 nền, có 2 dòng `BUT_PHA`. Dấu `once` khác nhau (`a_<aid>`), nên không chặn được. | Trong `tdButPhaGhi_` (đã trong khóa): đọc `ThuongDiem` mới, có dòng `BUT_PHA` cùng `examId` + `studentId` thì bỏ. Rẻ hơn đọc lại `KetQua`. |
| G-7 | Nhẹ | `apps-script/Code.gs:9317–9331`, `5218–5221` | `tdButPhaGhi_` cộng `c.the` và ghi dòng `ThuongDiem` **trước** `xpSave_`. Nếu `appendRows_` lỗi, `catch` đặt `tdDoi = false` nhưng thẻ đã cộng vào `s.ch`, vẫn được `xpSave_` ghi: em có thẻ mà không có dòng, thầy không thấy. Nếu `xpSave_` lỗi sau đó: có dòng `BUT_PHA` mà em không có thẻ / nền. | Tính trước (thẻ, nền) trên bản sao. Ghi `xpSave_` trước, rồi mới ghi dòng `ThuongDiem`. Hoặc lỗi thì hoàn lại `c.the`. |
| G-8 | Nhẹ | `apps-script/Code.gs:9328` | `lyDo: String(td.tu)` ghi chuỗi `"6.5"` vào ô (thử E). Bảng tính theo vùng Việt Nam dùng dấu phẩy thập phân. Chuỗi có dấu chấm có thể bị đổi thành ngày (ví dụ "6.5" → 06/05) hoặc để nguyên là chữ. Khi đó `num_(r.lyDo)` ở `apiAdminThuongDe_` / `tdTongQuan_` đọc ra 0 hoặc sai: thầy thấy "0 → 7,5". | Ghi số: `lyDo: td.tu` (cột đã lẫn chữ `DIEM` / `TOP` nhưng mỗi ô độc lập). Hoặc thêm cột `diemCu` kiểu số. Nên đặt định dạng chữ thô cho cột `lyDo` khi tạo trang. |
| G-9 | Nhẹ | `assets/js/app.js:1671` | Câu giải thích khi bài `IT_CAU` / `IT_GIO` ghi "… đúng từ 1/3 số câu", nhưng luật nghiêm túc không xét số câu đúng (`xpSerious_` chỉ xét số câu làm và thời gian). Em đúng < 1/3 vẫn được Bứt phá, trong khi câu báo ngụ ý ngược lại. Câu báo cũng không nói lý do cụ thể. | Tách theo `t.khong`: `IT_CAU` → "làm dưới nửa số câu"; `IT_GIO` → "nộp trước 1/3 thời gian". Bỏ vế "đúng từ 1/3". |
| G-10 | Nhẹ | `assets/js/app.js:1606`, `1680`, `1585`; `assets/css/style.css:1150` | Vùng bấm và đọc màn hình: nút "và N bạn khác →" (`#tdXem`) và "Dùng nền này" là `.btn-sm` (34 px < 44 px). Khung vàng chỉ có `box-shadow` và `::after "⛰️"`, không có chữ cho trình đọc màn hình ở Nhóm, bảng, Hỏi đáp. Có trình đọc đọc "mountain" từ `content`, có trình bỏ qua. | `#tdXem, [data-tdnen] { min-height: 44px }`. Thêm `<span class="sr-only">khung vàng Đỉnh</span>` trong ô ảnh khi `vang`. Đặt `content: "⛰️" / ""` (chữ thay thế rỗng) cho `::after`. |
| G-11 | Nhẹ | `apps-script/Code.gs:1651`, `assets/js/admin.js:2096` | `DINH_DIEM` nhận 0 (cả máy chủ và giao diện). Khi đó mọi bài hợp lệ đều là Đỉnh, cả lớp lên vinh danh. Thầy dễ hiểu nhầm "0 = không xét điểm" như `DINH_TOP`. | Giới hạn 5–10, hoặc cho "0 = không xét theo điểm" (thì `tdXetDe_` bỏ nhánh điểm) và ghi rõ ở gợi ý. |
| G-12 | Nhẹ | `apps-script/Code.gs:9284–9290`, `9211` | `tdGan_` gọi `tdOn_()` cho **mỗi** người trên bảng: 2 lần `getSetting_`, mỗi lần `readTable_('CaiDat')` chép lại cả trang cài đặt. Bảng XP tuần "Cả trường" 300 em thì khoảng 600 lần chép khoảng 80 hàng. Không gọi thêm Sheet (đã có `MEMO_`), chỉ tốn CPU, nhưng Apps Script tính giờ chạy. | Nhớ `tdOn_()` trong `MEMO_` (như `__tdVang`). |

## Ghi chú cho người làm
- G-1, G-2: thêm vào `tests/pha17.test.js`:
  - TC-17.1b: đề có giờ đóng sau 9 phút, làm 8 phút → vẫn xét;
  - đề có câu DS, bỏ trống DS → `IT_CAU`;
  - nộp quá giờ 30 phút → không thưởng.
- G-3: thêm ca vào TC-17.5 (`HIEN_BANG_XEP_HANG = KHONG` → `td.de` rỗng, em vẫn `vang`).
- G-4: ca kiểm thử bọc `LockService` đếm độ sâu (như thử D) cho `nhomTao` khi có đề chờ xét.
- G-6: gọi `tdButPhaGhi_` hai lần cùng đề → một dòng `BUT_PHA`.
- Đổi `Code.gs` thì tăng `APP_VERSION` (1.18.1) và ghi vào `docs/VIEC-GIAO-VIEN.md` (vẫn đợt B).
