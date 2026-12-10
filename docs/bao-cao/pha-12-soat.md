# Pha 12 — Soát code (vai độc lập)

Phạm vi: `git diff b4cdc25..HEAD` (commit `767fe8a` máy chủ, `2a7feae` giao diện) — `apps-script/Code.gs` 1.13.0 (khối `chuoi*`, `nhac*`, `canNhac*`, móc vào `xpState_`, `xpSave_`, `xpAward_`, `xpForExam_`, `xpForPractice_`, `xpView_`, `xpSummary_`, `apiAdminOverview_`, `apiAdminSaveSettings_`), `assets/js/app.js` (viên 🔥, ô thông báo, dòng chuỗi ở kết quả, tab Chuỗi ngày), `assets/js/admin.js` (khung Cần nhắc, hộp nhắc, hộp xem nhanh, Cài đặt), `assets/css/style.css` (`.gm-st-*`), `tests/dev-server.js` (`/__ch`).
Đối chiếu với `docs/spec/pha-12-chuoi-ngay.md` (mục "Quyết định đã chốt" Q1–Q8), trang mẫu `docs/spec/mau/pha-12.html`, `docs/QUYET-DINH.md` mục 4 (Pha 12) và `CLAUDE.md`.
Số dòng lấy theo bản `HEAD` (`9e02a1d`).

## Tóm tắt cho giáo viên
- Luật chuỗi thầy chốt (Q1) làm đúng. Lỡ 1–2 ngày thì chuỗi đứng yên. Từ ngày lỡ thứ 3 web tự dùng thẻ. Mỗi thứ Hai em được 1 thẻ, giữ tối đa 2. Hết thẻ thì chuỗi khép, kỷ lục vẫn giữ, không trừ XP. Ngày nghỉ chung không tính là lỡ. Ngày tính theo giờ Việt Nam. Trang chủ và trang Thành tích chỉ đọc, không ghi vào Sheet.
- Không thấy lỗ hổng bảo mật:
  - Em chỉ ẩn được lời nhắc của chính mình.
  - Danh sách Cần nhắc và hộp xem nhanh chỉ giáo viên mở được. Hai chỗ này không trả PIN hay email.
  - Lời nhắc bị bỏ thẻ HTML. Mọi chữ hiện trên trang đều được làm sạch.
- Nộp bài vẫn an toàn khi phần chuỗi lỗi. Ô `lichHoc` hỏng thì chuỗi được dựng lại.
- Không có lỗi nghiêm trọng (K). Có **2 điểm nên sửa (N)**:
  1. **Đề luyện đúng dưới 1/3 số câu không được tính là ngày học.** Đặc tả và QUYET-DINH chỉ yêu cầu làm ≥ nửa số câu và ≥ 1/3 thời gian. Người làm thêm điều kiện "đúng ≥ 1/3", chỉ cho đề luyện. Đề thi thì không cần điều kiện này: đề thi làm sai hết vẫn tính. Hậu quả: em yếu làm thật **đề khắc phục** (toàn câu em từng sai) dễ đúng dưới 1/3, nên mất ngày học. Thầy đã chốt ở Q2 là đề khắc phục được tính. Trang "Cách giữ chuỗi" cũng ghi sai luật cho trường hợp này. Cần thầy chọn một luật chung cho cả đề thi và đề luyện (xem N-1, G-1).
  2. Một lỗi hiếm của dịch vụ Google (đọc "ngày bắt đầu tính XP") làm **mất cả XP lẫn chuỗi** của bài vừa nộp. Bài vẫn được lưu. Sửa một dòng.
- Góp ý nhỏ (G):
  - Lịch hiện ô 🧊 khi chuỗi đã khép mà thẻ còn nguyên.
  - Câu "hôm nay là ngày cuối" báo sai vào Chủ nhật (hôm sau được thẻ mới) và vào ngày nghỉ chung.
  - Em vừa quay lại học vẫn bị đưa vào Cần nhắc với lý do "vừa khép chuỗi".
  - Hiệu năng của danh sách Cần nhắc và trang `LoiNhac`.
  - Định dạng ô ngày nếu thầy không chạy `setup`.
  - Chi tiết tiếp cận (bàn phím, trình đọc màn hình) và kiểm thử e2e.
- Kết luận: **ĐẠT có điều kiện**. Cần sửa N-2 (một dòng) và chốt N-1 với thầy trước khi gộp.

## Đã kiểm
- **Đã chạy:**
  - `node tests/pha12.test.js` 23/23, `pha11.test.js` 26/26, `pha10.test.js` 25/25, `pha6-kiem-thu.test.js` 106/106 (gồm quét bí mật). `backend.test.js` 13/13, `cache.test.js` 17/17, `pha6.test.js` 10/10. Tất cả đạt.
  - `tests/pha12.e2e.js` trên dev-server `HS_MAU=20`: 36/36 đạt. Với `SERVER_COMPAT=1.8.0`: 4/4 đạt.
  - Chạy với dev-server mặc định (1 học sinh mẫu) thì `TC-12.24 "Nhắc 2 em"` **không đạt** (xem G-11).
  - Có script tạm trong scratchpad, không đưa vào repo. Script dùng lại phần chuẩn bị của `pha12.test.js` để tái hiện N-1, N-2, G-1…G-5 và đếm số lần đọc Sheet (G-6).
- **Luật §2:**
  - `chuoiHoc_`, `Code.gs:5703`, đi đúng 5 bước: chưa có ngày học → 1; `lo ≤ 2` → +1; dùng `lo − 2` thẻ, ghi `t`; khép → `chuoiMat`, thẻ giữ nguyên; kỷ lục.
  - `chuoiPhat_`, `5671`: cộng thẻ theo số thứ Hai đã qua, tối đa 2; lần đầu = 1.
  - `chuoiLoDays_` bỏ ngày nghỉ chung và chỉ tính tới hôm qua.
  - `chuoiState_`, `5680`: chép sâu `c`, không ghi gì. Kiểm bằng đếm lần ghi: `xpMe` không ghi `ThanhTich`.
  - Ranh giới giờ VN dùng `dayOf_` và `xpWeek_` (TZ), TC-12.11.
  - Lịch giữ 42 ngày và trả 28 ô. Ngày nghỉ chung thầy thêm sau có tác dụng ngay cho chuỗi đang cháy.
- **Móc vào `xpAward_`:**
  - `chuoiHoc_` chạy trong cùng khóa, trên hàng vừa đọc lại (`fresh`). Kết quả ghi cùng lần `xpSave_` (không thêm lần ghi), và có `try` riêng.
  - Bấm nộp hai lần: lần hai không đổi gì, vì ngày đã học rồi.
  - `xpSave_` chỉ ghi 7 cột khi đã có dữ liệu chuỗi, nên Sheet cũ không bị thêm cột thừa.
  - Đề thi: `hoc` đúng khi `lyDo` là `''` hoặc `HET_LUOT_DE` (`5102`). Đề luyện: `hoc = !lyDo` (`5144`), xem N-1.
- **Bảo mật:**
  - `apiNhacDaXem_` (`5794`): `requireStudent_`, đọc lại trong khóa, kiểm `studentId === st.id`. Lời nhắc của em khác và mã không có trả cùng một câu báo lỗi.
  - `apiAdminCanNhac_`, `apiAdminNhac_`, `apiAdminHocSinhChuoi_` đều qua `requireTeacher_`. Chỉ trả `id, hoTen, lop` và số liệu, không có PIN hay email (TC-12.16 có kiểm).
  - Lời nhắc bỏ `<…>`, `<`, `>`, cắt 300 ký tự sau khi thay `{ten}`. Tối đa 60 em mỗi lần, bỏ mã trùng. Kiểm "đã nhắc web hôm nay" trong khóa.
  - XSS: `app.js`, `admin.js` cho mọi chuỗi (nội dung nhắc, giờ gửi, tên, lớp, tên đề, lý do, `data-id`, `data-ngay`) qua `esc`. Các số đi qua `xpInt` hoặc là số do máy chủ tính. Ngày trong lịch là chuỗi máy chủ sinh theo mẫu `yyyy-MM-dd`.
- **Tương thích:**
  - Giao diện kiểm `App.has('chuoi')` và `xpOn()`. Máy chủ cũ: không viên 🔥, không tab, không khung Cần nhắc (e2e COMPAT).
  - Công tắc tắt: chuỗi vẫn được tính, `bootstrap` không có `chuoi` và `nhac`, `nhacDaXem` báo `XP_OFF`. Khung Cần nhắc vẫn dùng được, nút "Gửi trên web" mờ (Q5).
  - Hàng `ThanhTich` cũ, `LoiNhac` chưa có: chạy đúng (TC-12.15).
- **Giao diện:**
  - TC-12.20 đạt: ô nhân vật không cao thêm (±2 px), nút "Bắt đầu làm bài" trong màn hình đầu ở 390 × 844.
  - CSS `.gm-st-*` chỉ dùng biến có sẵn (`--accent`, `--warn`, `--bad-soft`, `--info-soft`, `--primary-ink`… đều có ở chế độ sáng và tối). TC-12.27 đạt.
  - Nút × có `aria-label`. Ô lịch của em có `role="img"` và `aria-label`.
- **CLAUDE.md:**
  - `APP_VERSION = '1.13.0'`, `FEATURES` có `chuoi`.
  - `docs/VIEC-GIAO-VIEN.md` đã ghi (đợt A: trang `LoiNhac`, 7 cột, 4 cài đặt, việc hằng tuần). README đã cập nhật lên 15 trang tính.
  - Đặc tả có mục "Khớp mục tiêu" (M1, M4–M7).
  - Quét bí mật sạch. `tests/dev-server.js` không thêm mật khẩu hay PIN mới.

## Bảng phát hiện

| Mã | Mức | File:dòng | Mô tả | Cách tái hiện | Đề xuất sửa |
|---|---|---|---|---|---|
| N-1 | Nên sửa (lệch đặc tả; em làm thật mà không tính) | `apps-script/Code.gs:5127-5128`, `5144` (`hoc: !lyDo`, trong đó `lyDo` gồm `IT_DUNG`); so với `5102` (đề thi); `assets/js/app.js:2008` (chữ luật); `tests/pha12.test.js:243` (TC-12.9b khóa luôn hành vi lệch) | Đặc tả §1, tóm tắt và QUYET-DINH mục 4 Pha 12 (1) định nghĩa ngày học là bài nộp nghiêm túc: `xpSerious_` trả `''`, tức làm ≥ 1/2 số câu và ≥ 1/3 thời gian. Câu này áp cho cả "đề luyện / đề nhanh / đề khắc phục". Code thêm điều kiện **đúng ≥ 1/3** (luật XP Pha 10 ý 9), **chỉ cho đề luyện**. Có ba hậu quả. (a) Bất nhất: đề thi làm sai hết vẫn là ngày học (G-1), còn đề luyện thì không. (b) Đề khắc phục và đề "Luyện câu đã sai" gồm toàn câu em từng sai, nên em yếu làm thật vẫn dễ đúng dưới 1/3 và mất ngày học. Q2 đã chốt "sửa câu qua đề khắc phục thì tính". (c) Trang "Cách giữ chuỗi" ghi luật "làm ≥ nửa số câu và ≥ 1/3 thời gian", em làm đúng như vậy mà chuỗi không lên. Trang kết quả cũng không nói ngày đó không được tính. Sai lệch này chưa ghi vào đặc tả hay báo cáo. | `pha12.test.js` TC-12.9b: luyện 5 câu, 4 phút, sai hết → `xp.lyDo = 'IT_DUNG'`, không có `xp.chuoi`. Script tạm A: đề thi 4/8 câu, sai hết, 10/30 phút → `lyDo = 'IT_DUNG'` nhưng `chuoi.so = 1`. | Hỏi thầy một luật chung cho cả hai loại bài. **Đề xuất theo đặc tả:** đề luyện `hoc = xpSerious_(…) === ''` (tách khỏi `lyDo` có `IT_DUNG`). Sửa TC-12.9b thành "luyện đúng < 1/3 vẫn là ngày học, không có +10 XP". Nếu thầy muốn giữ "đúng ≥ 1/3" thì áp cho **cả** đề thi, ghi vào đặc tả, QUYET-DINH và chữ "Cách giữ chuỗi". Khi đó trang kết quả nên thêm câu "Bài này chưa tính ngày học vì đúng dưới 1/3". |
| N-2 | Nên sửa (vi phạm "lỗi chuỗi không làm hỏng XP"; hiếm) | `apps-script/Code.gs:5050` (`chuoiMoc_()` không bọc `try`), `5768-5776` | `chuoiMoc_()` đọc và ghi `ScriptProperties` trong khóa của `xpAward_`, ngoài mọi `try` riêng. Nếu `PropertiesService` lỗi (hết hạn mức, lỗi tạm của Google), cả `xpAward_` ném lỗi và trả `null`. Bài nộp vẫn lưu, nhưng **không có XP, không có chuỗi, không có nhiệm vụ**. Khóa chống trùng `xpo_` chưa được đặt, nhưng em không nộp lại được nên phần này mất hẳn. Đặc tả §6: "mọi lỗi khi tính chuỗi … không làm hỏng việc nộp bài", và yêu cầu soát mục 2 nói rõ lỗi chuỗi không được làm hỏng XP. | Script tạm E: cho `getProperty('THANH_TICH_TU')` ném lỗi → nộp đề nghiêm túc → nhật ký `xpAward_: Service invoked too many times`, `xp = undefined`, `ThanhTich` không có hàng. | Bọc lại: `try { chuoiMoc_(); } catch (e) { console.error(...) }`. Hoặc chỉ gọi khi `logs.length` và đặt sau `xpSave_`. Thêm phép thử như script E. |
| G-1 | Góp ý (chống "giữ chuỗi mà không học thật") | `apps-script/Code.gs:5098-5102` | Làm đúng đặc tả: đề thi chỉ cần trả lời ≥ nửa số câu và ngồi ≥ 1/3 thời gian là thành ngày học, kể cả lượt thứ 3 trở đi của cùng một đề và kể cả sai hết. Cách "giữ lửa" rẻ nhất: mở lại một đề cũ, bấm bừa nửa số câu, để tab mở khoảng 10–17 phút. Đề luyện (sau N-1, nếu theo đặc tả) cũng vậy nhưng chỉ cần khoảng 3–4 phút. | Script tạm A. | Đưa vào câu hỏi cho agent khách hàng và thầy (đặc tả đã dặn khách hàng chấm "có cách giữ chuỗi mà không học thật không"). Có thể chọn: lượt thứ 3 trở đi của cùng đề chỉ tính khi đúng ≥ 1/3, hoặc áp "đúng ≥ 1/3" cho cả hai loại bài (gộp với N-1). |
| G-2 | Góp ý (hiển thị sai) | `apps-script/Code.gs:5693` (`r.ao` khi khép), `5735-5750` (`chuoiLich_`) | Khi trạng thái đọc là `khep`, `ao = lo.slice(2, 2 + the)` được tô 🧊 trên lịch, nhưng thẻ **không** bị dùng: `theCon` vẫn bằng `the`, đúng đặc tả "theGiu giữ nguyên". Em thấy ô "🧊 Dùng thẻ" mà dòng "Thẻ giữ lửa: 1/2" vẫn nguyên. Sau khi em học lại, `chuoiHoc_` không ghi `t`, nên ô 🧊 biến mất. | Script tạm B: học ngày −6, 1 thẻ, xem `xpMe` → `trangThai khep`, `theCon 1`, lịch có ô `t` ngày −3. | Khi `khep` đặt `r.ao = []`. Các ngày lỡ sẽ hiện "không học", đúng với số thẻ. |
| G-3 | Góp ý (câu "ngày cuối" báo nhầm) | `apps-script/Code.gs:5698` | `cuoi` khi `lo === 2 + the`, nhưng không tính trước hai việc của ngày mai. (a) Ngày mai là thứ Hai thì có thêm thẻ: Chủ nhật báo "Hôm nay là ngày cuối giữ chuỗi", thứ Hai lại báo đúng câu đó. (b) Hôm nay là ngày nghỉ chung thì ngày mai chưa khép, vậy mà vẫn báo "ngày cuối" và giục em học ngày nghỉ (trái tinh thần Q1 và §3). | Script tạm C: học thứ Năm, 0 thẻ → CN 20/12 `cuoi`, T2 21/12 `cuoi`. Script tạm F: hôm nay là ngày nghỉ chung, lỡ 2, 0 thẻ → `cuoi`. | Tính `cuoi` = "nếu hôm nay không học thì trạng thái ngày mai là `khep`": gọi `chuoiState_` với `now + 1 ngày`, thẻ phát theo tuần của ngày mai, hôm nay bị bỏ nếu là ngày nghỉ chung. |
| G-4 | Góp ý (Cần nhắc nhắc nhầm em đã quay lại) | `apps-script/Code.gs:5859-5860`; `assets/js/admin.js:207` (chọn sẵn em chưa nhắc 3 ngày) | `KHEP` lấy `stt.c.mat` trong 7 ngày, kể cả khi em **đã học lại** (hôm nay hoặc sau ngày khép). Em đó vẫn nằm trong danh sách, được chọn sẵn, và mẫu số 3 được chọn sẵn ("Chuỗi cũ khép lại rồi thì mình mở chuỗi mới…"). Mẫu này gửi cho em vừa mở chuỗi mới. Đúng chữ đặc tả §5 nhưng dễ làm em thấy bị nhắc vô cớ. | Script tạm D: chuỗi 9, lỡ 5 ngày, hôm nay nộp đề → `adminCanNhac` có `HS0001` với `[{KHEP, 9}]`, `ngayHocCuoi` = hôm nay. | Bỏ `KHEP` khi `c.ngayHoc > khep.ngay` (đã có chuỗi mới), hoặc giữ nhưng không chọn sẵn và thêm nhãn "đã học lại". Hỏi thầy. |
| G-5 | Góp ý (nhãn) | `apps-script/Code.gs:5856` | `VANG` đếm cả **hôm nay** (`chuoiLo_(cuoi, hôm nay + 1)`), đúng công thức §5. Sáng thứ Năm, em học lần cuối thứ Hai bị ghi "3 ngày chưa học", dù em mới lỡ 2 ngày và chuỗi của em vẫn "đứng yên" (`cuoi`). Thầy có thể nhắc em đang trong 2 ngày được phép lỡ. | Script tạm G: học ngày −3 → `VANG 3`, phía em `trangThai cuoi, lo 2`. | Giữ công thức nhưng ghi "3 ngày chưa học (tính cả hôm nay)", hoặc đếm tới hôm qua. Hỏi thầy khi soạn báo cáo pha. |
| G-6 | Góp ý (hiệu năng) | `apps-script/Code.gs:1222` + `5891` (`canNhacDem_`), `5916` (`apiAdminNhac_` gọi `canNhacList_`), `5783` (`nhacMoi_`, đọc cả `LoiNhac`) | (a) `adminBootstrap` khi đệm lạnh đọc thêm 3 trang: `ThanhTich`, `LoiNhac`, `KetQuaLuyenTap` (trang lớn). Đệm 10 phút giúp nhiều. (b) `adminNhac` chạy lại cả `canNhacList_` (6 trang, có `KetQua` + `KetQuaLuyenTap`) chỉ để ghi cột "Mã lý do". (c) `LoiNhac` chỉ ghi thêm, không bao giờ dọn. Mỗi lần thầy gửi nhắc hoặc em bấm ×, thế hệ đệm đổi, và `bootstrap` kế tiếp của **mỗi** em đọc lại cả trang. Trang lớn dần thì vượt ngưỡng cất đệm, khi đó mọi `bootstrap` đều đọc Sheet. Đo trên shim: `bootstrap` ấm 0 lần đọc, sau một lần gửi nhắc thì đọc `LoiNhac` 1 lần. | Script tạm H, I (đếm `g._stats.reads`). Chưa đo trên Sheet thật. | (b) Giao diện gửi kèm mã lý do đang hiển thị (chỉ để ghi, không dùng cho quyền), máy chủ bỏ lần gọi `canNhacList_`. (c) `nhacMoi_` chỉ đọc khoảng 500 hàng cuối (`getRange(lastRow − 500, …)`), hoặc cất "lời nhắc chưa xem" theo từng em trong CacheService. Ghi vào việc đo đợt A cùng N-3 của Pha 11. |
| G-7 | Góp ý (độ bền dữ liệu) | `apps-script/Code.gs:4626-4637` (`headerOf_` thêm cột không đặt định dạng `@`), `5617-5620` (`chuoiParse_` chỉ nhận `yyyy-MM-dd`) | Trên Sheet đã có `ThanhTich` mà thầy **không** chạy `setup`, 7 cột mới được thêm khi ghi nhưng không có định dạng văn bản. Sheets tự đổi `"2026-12-10"` thành ngày, `cell_` đọc ra `"10/12/2026"`, `chuoiParse_` bỏ `ngayHoc` → chuỗi về 0 sau mỗi lần đọc, và thẻ phát lại từ đầu (`tuanThe`). Rủi ro thấp: máy chủ thật đang là 1.8.0, `ThanhTich` sẽ được tạo mới với đủ cột, và danh sách việc có bước `setup`. | Đọc code (shim không giả lập Sheets tự đổi kiểu). | `headerOf_` đặt `setNumberFormat('@')` cho cột vừa thêm. Hoặc `chuoiParse_` nhận thêm dạng `dd/MM/yyyy` và đổi về `yyyy-MM-dd`. |
| G-8 | Góp ý (thông báo) | `apps-script/Code.gs:5644` | Khoảng ngày nghỉ dài hơn 62 ngày (ví dụ nghỉ hè 01/06–31/08) bị coi là "không hiểu", trong khi định dạng đúng. Thầy sẽ tưởng gõ sai. | `chuoiNghiParse_('01/06/2027-31/08/2027').sai` có 1 phần tử. | Báo riêng: "Khoảng ngày dài quá 62 ngày, thầy tách làm hai khoảng", hoặc nới giới hạn. |
| G-9 | Góp ý (giao diện, tiếp cận) | `assets/js/common.js:18-25` (`FEATURE_OF`); `assets/js/app.js:1986`, `assets/js/admin.js:296` (`today` theo giờ máy); `assets/js/app.js:1961`; `assets/css/style.css:819`; `assets/js/admin.js:298` | (a) `FEATURE_OF` chưa có `nhacDaXem`, `adminCanNhac`, `adminNhac`, `adminHocSinhChuoi` → `chuoi`. Pha 11 có thêm `nvDoi`. (b) Viền "hôm nay" trên lịch lấy theo giờ máy em hoặc thầy, giống Pha 11 G-6. (c) Bấm × trên ô thông báo thì ô bị xóa và focus rơi về `body`. (d) Nút × 36 px (khuyến nghị 44 px). (e) Ô lịch trong hộp xem nhanh của thầy chỉ có `title`, không có `aria-label` / `role` như lịch của em. | Đọc code. | (a) Thêm 4 dòng vào `FEATURE_OF`. (b) Lấy "hôm nay" là ô có `loai` `f` đầu tiên, hoặc để máy chủ trả `homNay`. (c) Chuyển focus tới `#gmHome`. (d) Tăng lên 44 px (lề âm để ô không cao thêm, kiểm lại TC-12.20). (e) Dùng chung hàm vẽ ô với `renderStTab`. |
| G-10 | Góp ý (rất hiếm) | `apps-script/Code.gs:5928` | Mã lời nhắc ghép `i.toString(36)` với số ngẫu nhiên base-36 mà không có dấu phân cách. Trong cùng một lần gửi, `(i, r)` khác nhau có thể cho cùng một chuỗi: 828 cặp trùng trong 60 × 1296. Nếu trùng, `nhacDaXem` của em thứ hai lấy hàng đầu (của em khác) → "Không tìm thấy lời nhắc", em không ẩn được ô. | Duyệt hết `(i, r)`: 828 chuỗi trùng. | Thêm dấu `-` giữa các phần, hoặc dùng `Utilities.getUuid()`. |
| G-11 | Góp ý (kiểm thử) | `tests/pha12.e2e.js:2-3`, `176` | e2e cần ít nhất 2 học sinh (`HS_MAU=20`), nhưng đầu file chỉ ghi `PORT=8799 node tests/dev-server.js`. Chạy đúng như hướng dẫn thì `TC-12.24 "Nhắc 2 em"` không đạt. | Dev-server mặc định → `✗ TC-12.24 … 📣 Nhắc 1 em đã chọn`. | Ghi `HS_MAU=20` ở đầu file, hoặc test tự kiểm số học sinh. |
| G-12 | Góp ý (nhỏ) | `assets/js/admin.js:279`; `assets/js/admin.js:175` | (a) Thông báo "bỏ qua N em (đã nhắc hôm nay)" gộp mọi lý do bỏ qua, kể cả "Không tìm thấy học sinh". (b) §8.1 có ô thống kê "Học hôm nay", nhưng bản làm chỉ ghi ở chân khung Cần nhắc. Hợp lý nhưng là một lệch đặc tả chưa ghi lại. | Đọc code. | (a) Ghi theo `boQua[].lyDo`. (b) Ghi vào `docs/bao-cao/pha-12.md`. |

## Kết luận
**ĐẠT có điều kiện.** Luật chuỗi, thẻ giữ lửa, ngày nghỉ chung và ranh giới giờ VN làm đúng đặc tả. Phần đọc không ghi Sheet. Không có lỗi bảo mật hay lộ dữ liệu. Phần chuỗi bị lỗi không làm hỏng việc nộp bài.
Trước khi gộp:
- **N-2:** bọc `chuoiMoc_()` trong `try` (một dòng) và thêm phép thử.
- **N-1:** người làm hỏi thầy để chốt một luật chung cho đề thi và đề luyện (đề xuất: theo đặc tả, đề luyện đúng < 1/3 vẫn là ngày học). Sau đó sửa code, phép thử TC-12.9b và chữ "Cách giữ chuỗi" cho khớp. Ghi quyết định vào QUYET-DINH.

G-1, G-4, G-5 nên đưa vào câu hỏi cho agent khách hàng và thầy. G-2, G-3, G-9 (a), G-10, G-11 sửa nhanh. G-6 đo ở đợt A. Các G còn lại tùy người làm; nếu giữ nguyên thì ghi lý do.

## Đã sửa sau soát (10/12/2026)

| Mã | Đã sửa | Kiểm chứng |
|----|--------|-----------|
| N-1 | Bài luyện tập nộp nghiêm túc nhưng đúng < 1/3 vẫn tính ngày học | TC-12.9b |
| N-2 | `chuoiMoc_()` bọc try — lỗi không chặn cộng XP | TC giả lập lỗi |
| G-2 | Chuỗi khép thì không còn ô "giữ" ảo | Soát G-2/G-3/G-7 |
| G-3 | Trạng thái "cuối" xét bằng mô phỏng ngày mai (đúng cả khi có thẻ/ngày nghỉ) | Soát G-2/G-3/G-7 |
| G-4 | Cần nhắc "khép" chỉ dựa vào trạng thái khép đã tính | TC-12.16 |
| G-5 | "Vắng N ngày" đếm đến hôm qua | TC-12.16 |
| G-7 | Ngày nghỉ nhận cả yyyy-MM-dd và dd/MM/yyyy | Soát G-2/G-3/G-7 |
| G-8 | Khoảng ngày nghỉ tối đa 200 ngày | pha12.test |
| G-9 | FEATURE_OF đủ 4 lệnh; trả tiêu điểm sau khi đóng ghi chú; nút × 44px; ô lịch có aria-label | pha12.e2e |
| G-10 | Mã lời nhắc thêm phần ngẫu nhiên, không trùng khi gửi nhiều lần trong 1 ms | pha12.test |
| G-11 | Đầu tệp e2e ghi rõ cần HS_MAU | — |

Để lại: G-1 (học sinh bấm bừa vẫn giữ chuỗi — hỏi giáo viên), G-6 (hiệu năng khi lớp lớn — đo ở Đợt A), G-9 phần "hôm nay" theo đồng hồ máy học sinh, G-12 (nhỏ).

Chạy lại: pha12 24/24, pha11 25, pha10 25, pha6 10, pha6-kiem-thu 106, cache 17, backend 13, pha8 21; e2e pha12 36 + compat 4, pha11, e2e.js đều ĐẠT.
