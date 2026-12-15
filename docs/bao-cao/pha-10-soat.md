# Pha 10 — Soát code (vai độc lập)

Phạm vi: `git diff 0c13dbe..f82ca22`. Gồm máy chủ (`apps-script/Code.gs` phần Pha 10, 1.11.0), `assets/js/nhan-vat.js`, giao diện (`app.js`, `admin.js`, `common.js`, `style.css`, `index.html`, `admin.html`) và kiểm thử (`tests/dev-server.js`, `tests/pha10.test.js`, `tests/pha10.e2e.js`).
Đối chiếu với `docs/spec/pha-10-xp-nhan-vat.md` (§1–§7, TC-10.1 → 10.27), trang mẫu `docs/spec/mau/pha-10.html` và `docs/spec/00-quy-trinh.md` §5–§7.
Số dòng ghi trong báo cáo lấy theo bản `f82ca22`.

## Tóm tắt cho giáo viên
- Không thấy lỗ hổng bảo mật. Câu thoại (trang tính LoiThoai), tên học sinh và tên cấp đều được làm sạch trước khi hiện. Bảng XP tuần chỉ giáo viên xem được và không trả PIN hay email. XP không chạm vào điểm thật.
- Nộp bài vẫn an toàn khi tính XP bị lỗi: bài vẫn lưu, kết quả vẫn trả về, chỉ thiếu ô XP. Bấm nộp hai lần cũng chỉ được cộng XP một lần.
- Không có lỗi mức nghiêm trọng (K). Có **3 điểm nên sửa (N)**:
  1. Một câu Sổ tay có thể được **+2 XP hai lần**. Lỗi xảy ra khi hai lần lưu của cùng một câu chạy chồng lên nhau, ví dụ em vừa gõ ghi chú vừa bấm chọn loại lỗi. Đã tái hiện được.
  2. Lúc hết giờ thi, cả lớp nộp cùng một lúc. Mỗi bài nộp giờ phải xếp hàng chờ máy chủ **thêm một lần** để ghi XP. Việc này có thể làm chậm lúc nộp. Nếu chờ quá 20 giây thì bài đó mất XP mà không báo gì. Chưa đo được trên Sheet thật.
  3. Đặc tả có hai chỗ chưa làm:
     - Ô mục tiêu điểm trước khi làm bài chưa ghi "Đặt từ X điểm trở lên để nhận +15 XP". Em chỉ biết điều này sau khi đã nộp.
     - Tab Cài đặt chưa có nút mở trang tính LoiThoai.
- Còn một số góp ý nhỏ (G): giao diện khi chưa chọn nhân vật, bàn phím, màu chữ vàng hơi nhạt, chọn lớp đã nhớ trong bảng XP tuần.
- Kết luận: **ĐẠT có điều kiện**. Nên sửa N-1 trước khi gộp vì chỉ cần vài dòng. N-2 cần đo trên Sheet thật ở đợt A. N-3 sửa nhanh.

## Đã kiểm
- **Đã chạy:**
  - `node tests/pha10.test.js`: 21/21 đạt.
  - `tests/pha10.e2e.js` trên dev-server cổng 8811: đạt hết TC-10.20 → 10.27, không có lỗi JavaScript.
  - Một script tạm trong scratchpad dựng lại phần chuẩn bị của `pha10.test.js` để tái hiện N-1. Script này không đưa vào repo.
- **§1 Quy tắc XP** (`Code.gs` 4888–5100):
  - `NOP`, `DUNG` và `MUC_TIEU` chỉ tính cho bài đủ điều kiện: trả lời ≥ 1/2 số câu (`answered`) và dùng ≥ 1/3 thời gian (`usedSec*3 ≥ dur`).
  - Chỉ lượt 1 và 2 của mỗi đề được XP: đếm hàng `KetQua` cùng em, cùng đề, đọc trước khi ghi bài này.
  - Ngưỡng Q2: trung bình 3 bài thi gần nhất; chưa có bài thì là 5.
  - `LUYEN`: tối đa 5 lần/ngày, có điều kiện Q3.
  - `KHAC_PHUC`: so màu mới với màu tốt nhất đã thưởng (`SoTay.xp.k`).
  - `GHI_CHU`: loại lỗi phải do em chọn (`nguon = HS`), không phải `CHUA_RO`, ghi chú ≥ 10 ký tự sau khi bỏ khoảng trắng, mỗi câu một lần (`g`).
  - Trần ngày cắt đúng phần vượt; nhật ký ghi "chạm trần ngày".
  - Ngày và tuần tính theo giờ Việt Nam. Thứ Hai và tuần liền trước tính đúng.
  - Trang tính mới đặt định dạng `@` (cả trong `setup` lẫn `createOptionalSheet_`), nên ô `ngay` và `tuan` không bị Sheets đổi thành ngày tháng.
- **§4 Máy chủ:**
  - `xpAward_` chạy trong `withLock_` và đọc `ThanhTich` bằng `{fresh:true}`.
  - Khóa `xpo_a_<aid>` / `xpo_p_<pid>` được kiểm trong khóa (TC-10.16 có cả trường hợp mất đệm `att_`).
  - Mọi lỗi bị bắt và trả `null`, nên `apiSubmitExam_` / `practiceSubmit_` vẫn trả kết quả (TC-10.17).
  - Xem lại bài cũ (`apiGetResult_`, nhánh `already`, `!wrote`) không có `xp`.
  - Công tắc tắt: XP vẫn tính; `xpView_` trả `null`, `xpMe` trả `{bat:false}`, `xpChon` báo lỗi.
  - `FEATURE_OF` thêm 3 action. `EDITABLE_SETTINGS` thêm 2 khóa. Trang tính mới nằm trong `OPTIONAL_SHEETS`.
  - Cột `SoTay.xp` được thêm ở cuối qua `headerOf_`. Các lần ghi khác vào SoTay đi qua `rowFromObj_(…, cur)`, nên giữ nguyên dấu đã thưởng.
- **XSS:**
  - Câu thoại đi qua `xpFill` rồi `esc` ở trang chủ, trang kết quả, bảng lên cấp và câu CHON.
  - Tên học sinh (`{ten}`, bảng XP tuần), tên cấp, tên hướng, nhãn dòng cộng và lý do đều qua `esc`.
  - `nhanVat` lấy từ Sheet được kiểm theo `XP_HUONG` ở máy chủ và theo `NV.huong` ở giao diện, nên không chèn được vào `src`.
  - Các số (`capSau`, `tran`, `so`) do máy chủ tính.
- **Tương thích (§7):**
  - Máy chủ cũ không có `xp` thì không hiện ô, menu hay khung quản trị nào mới (TC-10.25).
  - `xpGuard` đưa `#/thanh-tich` về trang chủ.
  - Giao diện cũ với máy chủ mới thì bỏ qua các trường thêm.
- **Bộ đệm:**
  - Sau khi nộp bài (đã có sẵn), sau `xpChon` và sau mỗi lần ghi chú được XP đều xóa đệm `home` và `homeInflight`.
  - `ld_lastResult` bị xóa sau lần xem đầu, nên tải lại trang không hiện lại "+N XP" (TC-10.23).
- **Cấp 10:**
  - Trang chủ hiện "· cấp cao nhất", thẻ Thành tích hiện "Đã đạt cấp cao nhất", bảng lên cấp hiện "Em đã đạt cấp cao nhất!".
  - Câu có `{xpCon}` / `{capSau}` bị bỏ thay vì để lộ `{…}`.
  - Thanh tiến độ 100 %.
- **Khổ 390 px:** đã xem ảnh trang chủ, ô XP và bảng lên cấp. Ô nhân vật không đẩy nút làm bài ra quá 2 màn hình (TC-10.20). `prefers-reduced-motion` tắt hiệu ứng.

## Bảng phát hiện

| Mã | Mức | File:dòng | Mô tả | Cách tái hiện | Đề xuất sửa |
|---|---|---|---|---|---|
| N-1 | Nên sửa (đua dữ liệu, cộng XP hai lần) | `apps-script/Code.gs:5087-5104` (`xpForNotes_`), `5002` (`opts.after`); tương tự `5049-5060` (`xpForPractice_`, `KHAC_PHUC`) | `xpForNotes_` đọc SoTay và kiểm dấu `xp.g` **ngoài khóa**, rồi mới gọi `xpAward_`. Trong khóa, `xpAward_` không kiểm lại dấu này, còn `after` chỉ ghi dấu. Hai yêu cầu chồng nhau cho cùng một câu sẽ cùng thấy "chưa thưởng" nên cùng cộng +2. Chuyện này dễ xảy ra trên giao diện: ghi chú tự lưu sau 1,2 giây (`app.js:1160-1200`); lúc rời trang (`keepalive`) thì gửi luôn, không chờ bản đang gửi; `notebookTag` (chọn loại lỗi) và `notebookNote` của cùng câu có thể chạy song song. Hai bài khắc phục nộp song song cũng có thể cùng thưởng `KHAC_PHUC` cho một câu gốc (ít gặp hơn). | Script tạm thay `xpAward_` để yêu cầu B chạy xong phần đọc trước khi A vào khóa (mô phỏng hai lần gọi chồng nhau): cả hai trả `GHI_CHU +2`; `ThanhTich` có Tổng XP = 4; `NhatKyXP` có 2 hàng `GHI_CHU` cho cùng một khóa câu. | Kiểm lại điều kiện **trong khóa**. Ví dụ thêm `opts.loc(evs)` chạy trong `withLock_` trước vòng cộng: xóa `MEMO_` của SoTay, đọc `nbRows_` mới, bỏ sự kiện `GHI_CHU` có `g` và `KHAC_PHUC` có `k` ≥ màu mới. Thêm test: hai lần lưu chồng nhau → chỉ +2. |
| N-2 | Nên sửa (hiệu năng, giờ nộp bài) | `apps-script/Code.gs:755-763` (`apiSubmitExam_`), `4968-5010` (`xpAward_`), `4952` (`xpRowOf_` đọc cả trang) | Mỗi lần nộp đề giờ lấy khóa chung (`ScriptLock`) **hai lần**: một lần ghi `KetQua` như cũ, một lần cho XP. Lần cho XP đọc cả `ThanhTich`, sửa 1 hàng (`verifyRow_` + `getValues` + `setValues` + `flush`), thêm hàng `NhatKyXP` (`flush` + đổi thế hệ đệm). Ước tính trên Sheet thật mất khoảng 1–2 giây mỗi bài. Khi hết giờ, khoảng 40 em tự nộp cùng lúc. `waitLock(20000)` của phần ghi `KetQua` có thể hết hạn (nộp bị lỗi, giao diện thử lại tối đa 4 lần). Nếu hết hạn ở phần XP thì XP của bài đó **mất mà không báo**: lỗi bị bắt, khóa `xpo_` không được đặt, không ai thử lại. | Chỉ suy ra từ code, chưa đo được (shim không giả lập độ trễ của Sheet). Nên đo ở đợt A: 30–40 lần `submitExam` song song trên Sheet thử. | Gộp phần XP vào **cùng một** `withLock_` với lần ghi `KetQua` (tính sự kiện trước, cộng trong khóa ngay sau `appendRows_`). Đọc hàng của em bằng `rowsWhere_('ThanhTich','studentId',…)` sau khi xóa MEMO, thay vì đọc cả trang. Nếu muốn, ghi `console` riêng khi `xpAward_` hết hạn chờ khóa để giáo viên biết. |
| N-3 | Nên sửa (lệch đặc tả) | `assets/js/app.js:424-426` (ô mục tiêu); `assets/js/admin.js:1596-1597, 1660-1680` | (a) Q2 đã chốt: "Trang làm bài đã có ô mục tiêu; nếu mục tiêu thấp hơn mức này thì ghi nhỏ 'Đặt từ X điểm trở lên để nhận +15 XP'". Hiện câu này chỉ hiện **sau khi nộp** (`mucTieuSan` ở ô XP), nên em không biết ngưỡng khi đặt mục tiêu. (b) §6: "dòng 'Câu thoại: sửa trong trang tính LoiThoai (N câu)' **kèm nút mở Sheet**". Hiện số câu chỉ nằm trong dòng chú thích dưới bảng XP tuần, không có nút mở Sheet. | (a) Bật công tắc, có 3 bài trung bình 6,5, mở một đề: ô mục tiêu không nói gì về XP. (b) Mở Cài đặt trong trang quản trị. | (a) Máy chủ gửi kèm ngưỡng trong `startExam` (hoặc trong `xpMe`/`bootstrap`). Khi `xpOn()` và mục tiêu nhập < ngưỡng thì ghi câu nhắc dưới `#goalHint`. (b) Thêm nút "Mở trang tính LoiThoai" (link Sheet như các nút "Mở Sheet" đã có), hoặc sửa đặc tả nếu giáo viên đồng ý bỏ. |
| G-1 | Góp ý | `assets/js/app.js:1683-1700` (`xpLevelUp`), `1705-1730`; `Code.gs:5128` | Em **chưa chọn nhân vật** (trang chủ hiện hộp quà "?") nhưng ô XP và bảng lên cấp lại hiện hình và câu thoại của Tinh tú (mặc định `tinhTu`), như thể đó là nhân vật của em. Đã thấy ở ảnh e2e `07-len-cap.png`. | Đăng nhập em chưa chọn, nộp bài vượt 150 XP. | Khi `!x.nhanVat`: dùng hộp quà "?" và câu `TAT_CA`, thêm nút "Chọn bạn đồng hành". |
| G-2 | Góp ý (tiếp cận) | `assets/js/app.js:1658-1661` (`renderPick`), `1683-1700` | Màn chọn nhân vật vẽ lại toàn bộ `$app` mỗi lần chạm một ô, nên người dùng bàn phím mất vị trí focus (focus về `body`). Bảng lên cấp không giữ focus bên trong và không trả focus về chỗ cũ khi đóng. | Tab tới một ô hướng, Enter, rồi Tab tiếp: focus bắt đầu lại từ đầu trang. | Chỉ đổi class/`aria-pressed` và phần "Hành trình", hoặc sau `draw()` gọi focus lại `[data-gmh=sel]`. Lưu `document.activeElement` trước khi mở bảng và gọi `.focus()` khi đóng. |
| G-3 | Góp ý (màu) | `assets/css/style.css:682, 712` | `.gm-burst` dùng `#a5841c` trên nền trắng, độ tương phản 3,55:1, chưa đạt 4,5:1 cho chữ thường. Trang mẫu dùng `#E3B84F`, còn nhạt hơn. Thanh XP chuyển màu tới `#a3e635`, mà màu này là `--good` của chế độ tối, không có trong bảng màu sáng Pha 5 (mẫu dùng `#4caf50`). | Đo tương phản. | Dùng màu vàng đậm hơn (ví dụ `#8a6a00`, ≥ 4,5:1) hoặc `var(--warn)`. Thanh XP dùng `var(--primary)` → `var(--good)`. |
| G-4 | Góp ý | `assets/js/admin.js:1663-1666` | `ld_xp_lop` đã nhớ một lớp không còn tồn tại (đổi tên lớp, dùng máy khác) thì ô chọn hiện lớp đầu tiên, nhưng yêu cầu gửi đi vẫn là lớp cũ, nên bảng báo "Lớp này chưa có học sinh". Đổi lớp nhanh thì phản hồi cũ có thể về sau và đè lên bảng mới. | `localStorage.ld_xp_lop = '"12Z9"'`, rồi mở Cài đặt. | Nếu `lop` không có trong `classes` thì dùng `classes[0]`. Bỏ phản hồi khi `xpLop.value !== lop`. |
| G-5 | Góp ý | `Code.gs:4910-4914` (`xpTran_`) | Máy chủ nhận mọi số nguyên dương cho `XP_TOI_DA_NGAY`. Giới hạn 50–1000 chỉ có ở giao diện, nên sửa tay trong Sheet thành 99999 vẫn có hiệu lực. | Sửa CaiDat trên Sheet. | Kẹp giá trị vào 50–1000 ở `xpTran_` (đặc tả §6), hoặc ghi rõ trong đặc tả là chỉ giao diện chặn. |
| G-6 | Góp ý | `Code.gs:5044` | `TIEN_BO` so với điểm **cao nhất** của mọi bài thi trước. Đặc tả ghi "cao hơn bài thi trước". Em từng đạt 9 một lần thì gần như không bao giờ được câu "Tiến bộ" nữa. Bài chưa đủ điều kiện XP vẫn có thể được câu `DAT_MUC_TIEU` ("Đỉnh nóc kịch trần!"), kể cả khi mục tiêu thấp hơn ngưỡng Q2. | Đọc code. | So với bài thi gần nhất (`prev[prev.length-1]`) hoặc trung bình 3 bài, tùy giáo viên chọn. Ghi lại vào đặc tả. |
| G-7 | Góp ý | `assets/js/app.js:1550` (`xpFill`) | `k in map` khớp cả thuộc tính có sẵn của Object. Câu thoại có `{constructor}` hay `{toString}` sẽ in ra mã hàm (đã qua `esc`, nên không phải XSS). | — | Dùng `Object.prototype.hasOwnProperty.call(map, k)`. |
| G-8 | Góp ý (đặc tả) | `assets/js/nhan-vat.js`; đặc tả §2, §3 | Đặc tả vẫn ghi `NhanVat.svg(...)` trả về SVG, "Hình vẽ bằng mã, không thêm file ảnh" và "câu mặc định có sẵn trong `nhan-vat.js`". Bản làm dùng 70 file `assets/img/nhan-vat/*.svg` (`NV.hinh`/`NV.img`), còn câu mặc định nằm ở `XP_THOAI_MAC_DINH` trong Code.gs. Cách làm hợp lý (giáo viên đã tạm duyệt 70 hình) nhưng chưa ghi vào đặc tả. Dòng "Tiếp theo: Mở Sổ tay" không hiện cho bài luyện (`!v.luyenTap`), đặc tả không loại trừ trường hợp này. | — | Người làm ghi lệch đặc tả vào `docs/bao-cao/pha-10.md`; kiến trúc sư sửa §2/§3 và ghi "Sửa đặc tả ngày …". |
| G-9 | Góp ý (độ bền) | `Code.gs:598-601` (`apiBootstrap_`), `5142` (`xpSummary_`) | `xpSummary_` không được bọc `try`. Nếu đọc `ThanhTich` ném lỗi (trang bị sửa hỏng) thì **cả trang chủ** báo lỗi, trong khi đặc tả muốn lỗi XP không làm hỏng luồng chính. | Thay `xpRowOf_` ném lỗi như TC-10.17, rồi gọi `bootstrap`. | Bọc `try { xp = xpSummary_(st) } catch { xp = {bat:false} }` trong `apiBootstrap_`. |

## Kết luận
**ĐẠT có điều kiện.** Không có lỗi bảo mật, lộ dữ liệu hay làm hỏng nộp bài. N-1 (cộng +2 hai lần khi lưu chồng nhau, đã tái hiện) nên sửa trước khi gộp: vài dòng cùng một test. N-2 là rủi ro hiệu năng lúc cả lớp nộp bài; sửa bằng cách gộp vào một lần lấy khóa, hoặc ít nhất đo trên Sheet thật ở đợt A trước khi bật công tắc. N-3 là hai chỗ lệch đặc tả nhỏ; sửa, hoặc ghi lý do trong báo cáo người làm. G-1 → G-9 tùy người làm. Nếu giữ nguyên thì ghi lý do.

## Đã xử lý (10/12/2026, người làm)
| Mã | Xử lý |
|---|---|
| N-1 | Sửa: `xpAward_` nhận `opts.filter`, kiểm lại dấu "đã thưởng" (`SoTay.xp`) **trong khóa** cho `GHI_CHU` và `KHAC_PHUC` (`xpNbFresh_`). Thêm kiểm thử "Soát N-1" trong `tests/pha10.test.js`: báo lỗi với Code.gs cũ, đạt với bản sửa. |
| N-2 | Chưa sửa (cần đo trên Sheet thật): ghi vào danh sách việc của đợt A — đo thời gian nộp bài khi cả lớp nộp cùng lúc; nếu chậm thì gộp phần XP vào cùng lần lấy khóa ghi `KetQua`. |
| N-3a | Sửa: `xpMe`/`bootstrap` trả `mucTieuSan`; ô mục tiêu ghi "Đặt từ X điểm trở lên để nhận +15 XP" khi mục tiêu thấp hơn (e2e kiểm). |
| N-3b | Sửa: khung "XP tuần theo lớp" có liên kết "Mở Sheet để sửa câu thoại (trang LoiThoai)". |
| G-1 | Sửa: chưa chọn nhân vật → ô XP và bảng lên cấp hiện hộp quà "?" và "Chọn bạn đồng hành →". |
| G-2 | Sửa: màn chọn nhân vật giữ focus ở ô vừa chọn; bảng lên cấp trả focus về chỗ cũ khi đóng. |
| G-3 | Sửa chữ "LÊN CẤP" sang `#b45309` (có trong bảng màu Pha 5, đủ tương phản). `#a3e635` của thanh XP có trong bảng màu Pha 5 (màu `--good` nền tối), kiểm thử bảng màu đạt — giữ. |
| G-4 | Sửa: lớp đã nhớ không còn thì dùng lớp đầu. |
| G-5 | Sửa: máy chủ giữ trần trong 50–1000. |
| G-6 | Sửa: `TIEN_BO` so với bài thi ngay trước. |
| G-7 | Sửa: `xpFill` dùng `hasOwnProperty`. |
| G-8 | Ghi vào đặc tả, mục "Ghi chú khi làm". |
| G-9 | Sửa: `bootstrap` dùng `xpSummarySafe_` (lỗi XP → `{bat:false}`, trang chủ vẫn chạy). |

Code.gs lên **1.11.1** (README, `tests/pha6.test.js` cập nhật số phiên bản). Chạy lại: `tests/pha10.test.js` 22/22, `tests/pha10.e2e.js` đạt hết (kể cả 20 học sinh mẫu), `tests/e2e.js` đạt; các bài lỗi còn lại là lỗi có từ trước Pha 10 (docx, pha3-kiem-thu, pha5-kiem-thu, pha6b-hinh-kiem-thu, pha8-kiem-thu).
