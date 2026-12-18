# Pha 16 — Soát code (vai độc lập)

Phạm vi: hai commit Pha 16 sau "thầy duyệt Q1–Q8" (`9d2cdde`): `d17a53b` (máy chủ, `apps-script/Code.gs` 1.17.0, `tests/pha16.test.js`) và `157af15` (giao diện học sinh và giáo viên, `tests/pha16.e2e.js`).
Máy chủ: khối "HỌC CÙNG NHAU (Pha 16)" cuối `Code.gs` (`hd*_`, `ph*_`, `apiHoiDap*_`, `apiPhong*_`, `apiAdminHoiDap*_`), cùng các chỗ sửa ở `practiceIssue_`, `practiceSubmit_`, `xpAward_`, `xpSummary_`, `apiNotebook_`, `apiPublicConfig_`, `SCHEMA`, `DEFAULT_SETTINGS`, `EDITABLE_SETTINGS`, `ROUTES`.
Giao diện: khối "Pha 16" trong `assets/js/app.js`, `viewHoiDapGv` + `SETTING_UI` trong `assets/js/admin.js`, `FEATURE_OF` trong `assets/js/common.js`, `.gm-hd-*` trong `assets/css/style.css`.
Đối chiếu với `docs/spec/pha-16-hoc-cung-nhau.md` (Q1–Q8 thầy chốt theo đề xuất 18/12/2026) và `CLAUDE.md`. Số dòng lấy theo `HEAD` (`157af15`).

## Tóm tắt cho giáo viên
- Phần lớn đã làm đúng đặc tả:
  - **Không lộ đáp án đề đang mở / chưa công bố lời giải.** Câu thuộc đề Kiểm tra / Thi đua đang mở, đề nháp, đề chưa tới giờ, đề "sau hạn" còn mở, đề "không hiện lời giải": không hỏi được, không giảng được, không tải được ảnh. Trang câu hỏi chỉ trả nhãn câu và lý do, không có nội dung, đáp án, lời giải. Câu kho dùng chung trong đề đang mở cũng bị chặn (theo mã kho).
  - **Riêng tư.** Bạn ngoài nhóm, bạn đã rời nhóm: không xem, không giảng, không tải ảnh được. Bài làm của em chỉ trả cho chính người hỏi. "Câu cả nhóm hay sai" và so sánh đề chung chỉ có số đếm, không tên, không mã HS, không điểm của bạn.
  - **Ảnh.** Máy chủ kiểm đầu tệp JPEG và giới hạn 800 KB. Tệp lưu ở thư mục riêng và không mở chia sẻ. Ảnh chỉ tải được qua máy chủ. Gửi lỗi thì ảnh vào thùng rác.
  - **XP giảng.** Mỗi câu hỏi chỉ một lần được XP (ghi trong khóa). Không tự giảng cho mình, thầy giảng không có XP, lời được XP phải có ảnh hoặc từ 20 ký tự. Trần 30 XP/ngày (mặc định) chạy đúng.
  - **Khóa.** Không có `withLock_` lồng nhau. Nộp bài thường không đọc `HoiDap` / `NhomPhong`, không thêm lần ghi. Nộp đề chung chỉ đọc thêm `KetQuaLuyenTap` theo mã phòng.
  - **Giờ.** Phòng mở tới 23:59:59 theo giờ Việt Nam. Mốc 15 phút tính đúng (múi +7 là bội của 15 phút).
  - **XSS.** Chữ của học sinh đều qua `esc()` / `rich()`. `rich()` chỉ nhận ảnh `https://…`, mà máy chủ đã chặn chữ `http`.
  - Sheet cũ thiếu trang hoặc cột vẫn chạy (tự thêm cột). Máy chủ cũ thì không hiện gì mới.
- Không có lỗi Nặng. Có **3 lỗi mức Vừa**:
  1. **G-1:** thầy đặt "XP giảng tối đa mỗi ngày" = 0, hoặc nhỏ hơn "XP mỗi lần giảng" (ví dụ 5), thì **mất trần**: em giảng được XP không giới hạn.
  2. **G-2:** **nút 📷 Thêm ảnh không dùng được bằng bàn phím**, vì ô chọn tệp bị ẩn hẳn.
  3. **G-3:** bộ lọc số điện thoại / link hở ở hai chiều:
     - Chặn nhầm chữ Vật lý: `300000000 m/s`, số Avogadro viết đủ.
     - Để lọt số điện thoại có dấu chấm (`0912.345.678`) và link không có `http`/`www` (`facebook.com/abc`).
- Có 15 góp ý mức Nhẹ (xem bảng). Đáng chú ý:
  - Thầy xóa cả câu hỏi thì ảnh của các lời giảng không vào thùng rác.
  - Bạn ngoài nhóm vẫn tạo được tệp ảnh trên Drive của thầy (rồi tệp vào thùng rác, vẫn tốn dung lượng).
  - Nộp đề chung sau 23:59 vẫn được nhận và vẫn được tính thưởng.
  - Thông báo "Vẫn chưa hiểu" ghi nhầm tên khi người bấm là bạn theo dõi.
- Kết luận: **ĐẠT có điều kiện.** Sửa G-1 → G-3 trước khi gộp. Mục Nhẹ làm theo thời gian còn lại; nên làm trước đợt B: G-4, G-5, G-6, G-9.

## Đã kiểm
- **Đã chạy:**
  - `node tests/pha16.test.js`: 15/15 đạt.
  - `node tests/backend.test.js`: 13/13 đạt.
  - Không chạy `tests/pha16.e2e.js` (cần trình duyệt). Phần giao diện soát bằng đọc mã.
- **Thử nghiệm tạm** trong scratchpad (không đưa vào repo), dùng `tests/gas-shim.js` và khung `world()` của `pha16.test.js`:
  - **A:** `HOI_DAP_XP_NGAY` = 0 / 5 / 30, cho 6 câu hỏi do 2 bạn hỏi và cùng 1 bạn giảng → bạn giảng nhận 60 / 60 / 30 XP (G-1).
  - **B:** `hdLoiChu_` với 4 chuỗi → kết quả ghi ở G-3.
  - **C:** thầy "Xóa cả câu hỏi" có ảnh, lời giảng của bạn cũng có ảnh → ảnh câu hỏi vào thùng rác, ảnh lời giảng vẫn còn (G-4).
  - **D:** bạn ngoài nhóm gửi 3 lời giảng, mỗi lời có ảnh 700 KB → bị từ chối, nhưng 3 tệp đã được tạo rồi vào thùng rác (G-5).
  - **E:** hẹn phòng, cả hai bạn bắt đầu lúc 23:50 và nộp lúc 00:10 hôm sau → nộp được, `duThuong: true`, +10 XP "Học cùng nhau" (G-6).
  - **F:** đóng câu hỏi xong thì `adminHoiDapXem` vẫn trả `quyen.giang = true`, nhưng gửi lời giảng bị lỗi "Câu hỏi đã đóng" (G-7).
  - **G:** học sinh báo cáo lời của thầy → lời thầy ẩn với cả nhóm (G-8).
- **Đúng đặc tả (đọc mã):**
  - `hdDeKhoa_` dựa trên `examLocked_`; riêng đề Luyện tập "hiện lời giải ngay" thì cho hỏi ngay (Q2).
  - `hdView_` trả `out.khoa` sớm, trước `nbResolve_`.
  - `apiHoiDapSoan_` không trả `dapAn` / `loiGiai`.
  - `phongSoSanh` chỉ trả `dung` (số đếm) và điểm của chính em.
  - `hdChungSai_`: đệm 10 phút theo nhóm, bỏ câu đã xanh và câu bị chặn, tối đa 5 câu. Khóa đệm có mã HS nhưng không trả ra ngoài.
  - `apiHoiDapHieu_` đặt `thuong` trong khóa trước khi cộng XP, nên bấm hai lần cùng lúc không cộng đôi. Có thêm `once: 'hd_'+qid`.
  - `practiceSubmit_`: kiểm "mỗi em 1 lượt" (`phDaNop_` đọc mới) trong cùng khóa ghi kết quả. `practiceStart` từ chối `kieu=PHONG`.
  - `practiceIssue_` lọc lại câu bị chặn lúc vào làm, nên đề chung hẹn trước 3 ngày vẫn không chứa câu của đề vừa mở.
  - Ghi ô: `safe_` thêm `'` trước `=` / `+`.
  - Tệp ảnh: `hd-<mã>.jpg`; `HOI_DAP_FOLDER` lưu ở Script Properties.
  - Giao diện:
    - Mọi lệnh mới có trong `FEATURE_OF` → `hoiDap`. `hdOn()` / `phOn()` cần `App.has('hoiDap')`.
    - Ảnh hiện bằng `data:` từ base64 của máy chủ, không có URL Drive.
    - Ô thông báo trang chủ dùng lại `#stNote` (Q7); chấm đỏ gộp với huy hiệu.
    - Nút 🚩 và các mốc giờ đều ≥ 44 px.
    - Hộp hẹn giờ dùng `modal` có sẵn (giữ focus, Esc).
- **Rủi ro đặc tả đã chấp nhận (không tính lỗi):**
  - Một người dùng 2 tài khoản cùng nhóm vẫn lấy được tối đa 30 XP/ngày cho mỗi tài khoản giảng (Q3).
  - Nhóm 2 bạn: "1/2 bạn đúng" ở từng câu, cùng với kết quả của em, cho biết bạn kia đúng/sai từng câu, tức suy ra được điểm của bạn. "2/2 bạn đang sai" cũng vậy. Nếu thầy muốn chặt hơn, có thể ẩn số đếm khi chỉ có 2 bạn đã nộp.

## Bảng phát hiện

| Mã | Mức | Tệp:dòng | Mô tả | Đề xuất sửa |
|---|---|---|---|---|
| G-1 | Vừa | `apps-script/Code.gs:8727` (+ `xpAward_` 5149) | `lim = Math.floor(hdXpNgay_() / xp)`. `HOI_DAP_XP_NGAY` = 0 hoặc < `HOI_DAP_XP` cho `lim = 0`, mà `xpAward_` coi `if (lim)` sai là "không giới hạn". Thử A: 60 XP/ngày thay vì 0. Trang Cài đặt cho nhập 0 (`num: [0, 200]`). | `lim === 0` thì không gọi `xpAward_` (hoặc trong `xpAward_` dùng `lim != null` thay cho `if (lim)`). Nếu `HOI_DAP_XP_NGAY` không chia hết cho `HOI_DAP_XP`, nên cộng phần lẻ thay vì làm tròn xuống. Thêm ca kiểm thử. |
| G-2 | Vừa | `assets/js/app.js:2316` | `<label class="btn"><input type="file" hidden>`: label không nhận focus, input `hidden` (display:none) thì Tab bỏ qua. Học sinh chỉ dùng bàn phím (và một số trình đọc màn hình) không thêm ảnh được. Đặc tả §7 yêu cầu bàn phím. | Đổi thành `<button type="button">📷 Thêm ảnh</button>` gọi `inp.click()`, hoặc giấu input bằng lớp `sr-only` (vẫn focus được) và tô `:focus-visible` cho label. |
| G-3 | Vừa | `apps-script/Code.gs:8287` | `/\d(?:[ \-]?\d){8,}/` chặn nhầm `300000000 m/s` và `602214076000000000000000`. Lại để lọt `0912.345.678`, `0912 345 678` có dấu chấm, `facebook.com/abc`, `zalo.me/…` (thử B). | Số điện thoại: `(?:\+?84|\b0)(?:[ .\-]?\d){8,10}\b`, tức bắt đầu bằng 0 / +84, cho cả dấu chấm. Link: thêm `\b[\w-]+\.(com|vn|me|net|org|io|ly)\b` hoặc từ khóa `zalo`, `fb.com`. Thêm ca "c = 300000000 m/s gửi được" vào TC-16.4. |
| G-4 | Nhẹ | `apps-script/Code.gs:9069` | "Xóa cả câu hỏi" chỉ đưa ảnh của hàng câu hỏi vào thùng rác. Ảnh của các lời giảng con vẫn nằm trên Drive mãi (thử C). Đặc tả §3 và hộp xác nhận ghi "Ảnh vào thùng rác Drive". Ngược lại, đặc tả ghi "thầy xóa / **ẩn**" đều bỏ ảnh, còn mã chỉ bỏ khi xóa (nên giữ như mã, sửa đặc tả). | Khi xóa hàng câu hỏi: lấy mọi hàng `cha = id`, ghi `an = XOA`, xóa `anh` và `hdXoaAnh_` từng tệp. Sửa câu "xóa / ẩn" trong đặc tả thành "xóa". |
| G-5 | Nhẹ | `apps-script/Code.gs:8653`, `8676` | `hdLuuAnh_` chạy **trước** khi kiểm em có trong nhóm, kiểm giới hạn 3 câu/ngày, 5 câu mở. Bạn ngoài nhóm (hoặc gửi lặp) tạo được tệp 800 KB rồi tệp vào thùng rác. Thùng rác vẫn tính dung lượng 30 ngày (thử D). Lời giảng có ảnh cũng không giới hạn số lần mỗi ngày. | Kiểm quyền và giới hạn (đọc không khóa) trước khi lưu ảnh. Thêm trần ảnh/ngày cho mỗi em (ví dụ 20). |
| G-6 | Nhẹ | `apps-script/Code.gs:8981`, `8833` | Token đề chung chỉ mang `ph`, không mang hạn phòng (chú thích có nói `het = hạn nộp` nhưng không truyền). Bắt đầu lúc 23:50, nộp lúc 00:10 hôm sau vẫn được nhận và vẫn tính đủ thưởng (thử E). Đặc tả §5: "nộp … trong giờ mở". | Truyền `{ ph, het: phHet_(p) }` và dùng `min(exp, het + thời gian làm)`. Hoặc trong `phSoNop_` / `phNhan_` chỉ đếm bài có `batDauLuc` ≤ `phHet_`. |
| G-7 | Nhẹ | `apps-script/Code.gs:8619`, `8680` | Thầy: `quyen.giang` luôn `true`, nhưng `hdThemGiang_` từ chối khi câu `DONG` (kể cả tự đóng sau 14 ngày). Thầy gõ xong mới báo lỗi (thử F). Câu cũ chưa ai giảng quá 14 ngày thì thầy không giảng được nữa. | Cho thầy giảng cả câu `DONG` (bỏ kiểm khi `tu === 'GV'`). Hoặc ẩn ô giảng của thầy khi `trangThai === 'DONG'`. |
| G-8 | Nhẹ | `apps-script/Code.gs:8782` | Học sinh bấm 🚩 được lời của **thầy**: lời thầy ẩn với cả nhóm cho tới khi thầy tự bỏ ẩn (thử G). | `baoCaoDuoc = !gv && tu !== me && tu !== 'GV'`; máy chủ từ chối khi `r.tu === 'GV'`. |
| G-9 | Nhẹ | `apps-script/Code.gs:8864–8874` | `phNhan_` cộng XP trong một khóa, đánh dấu `thuong` ở khóa sau (chờ 5 giây). Khóa sau hết giờ thì ném lỗi: XP đã cộng nhưng `thuong` chưa ghi. Chỉ còn dấu `xpo_` trong ScriptCache (6 giờ, có thể bị đẩy ra sớm), nên sau đó có thể cộng lần hai. | Ghi `thuong` trước (trong khóa, đọc mới), rồi mới cộng XP. Hoặc cho `xpAward_` nhận `opts.after` để ghi `NhomPhong` cùng khóa. |
| G-10 | Nhẹ | `apps-script/Code.gs:8743`, `8466–8467` | Bạn theo dõi bấm "Vẫn chưa hiểu" thì `chuaHieu` của câu hỏi được ghi. Thông báo và danh sách lại hiện "**<người hỏi>** vẫn chưa hiểu câu…". Người hỏi cũng không nhận thông báo (vì `tu !== me`). | Lưu người bấm (ví dụ `chuaHieu = "HSxxxx@lúc"`) và dùng tên đó trong `hdSuKien_` / `hdTomCau_`. |
| G-11 | Nhẹ | `apps-script/Code.gs:8670`, `assets/js/app.js:2477` | Hai bạn cùng hỏi một câu gần như cùng lúc: bạn sau bị bỏ chữ và ảnh vừa soạn, và **không** được thêm vào `theoDoi`. Thông báo lại ghi "Em theo dõi chung nhé". | Khi `trung`: thêm em vào `theoDoi` trong cùng khóa. Hoặc đổi thông báo thành "Bạn … vừa hỏi câu này, em bấm 'Mình cũng chưa hiểu' để theo dõi" và giữ lại chữ đã gõ. |
| G-12 | Nhẹ | `apps-script/Code.gs:8473` | Thông báo "… đã hiểu nhờ em giảng · +10 XP" lấy `hdXp_()`, không lấy XP thật. Hết trần giảng / trần ngày (0 XP) vẫn báo +10. | Đọc XP thật từ `NhatKyXP` (nguồn `HD:<qid>`). Hoặc ghi số XP thật vào hàng câu hỏi (`thuong = "<mã lời>:<xp>"`). |
| G-13 | Nhẹ | `apps-script/Code.gs:5737`, `8389`, `8334` | Mỗi lần mở trang chủ (`xpSummary_`), máy đọc cả `HoiDap` (mọi nhóm, chỉ ghi thêm, lớn dần), `NhomPhong` và `KetQuaLuyenTap` theo từng phòng. `hdCtxChan_` đọc cả `CauHoi` mỗi lần mở Sổ tay / thẻ Nhóm / câu hỏi. Đặc tả §6 ghi "đệm theo nhóm". | Đệm kết quả `hdThongBao_` / `hdNhomRows_` theo nhóm (ScriptCache, xóa khi có lời mới). `hdCtxChan_` nên dùng lại `blockedBankIds_()` đã đệm, thêm phần đề Luyện tập. |
| G-14 | Nhẹ | `apps-script/Code.gs:8933` | Phòng ở trạng thái `MO` (tới 23:59) cũng tính là "phòng đang có". Làm xong lúc 20:30 thì cả nhóm không hẹn được cho ngày mai tới hết ngày. Đặc tả: "tối đa 1 phòng **đang chờ**". | Chỉ chặn khi có phòng `CHO`, hoặc phòng `MO` mà em chưa nộp. |
| G-15 | Nhẹ | `apps-script/Code.gs:8936` | Phòng mới ghi `trangThai: 'MO'`; đặc tả §1 ghi "trống / HUY". Không sai luồng (chỉ so `HUY`) nhưng thầy đọc Sheet dễ hiểu nhầm là "đang mở". | Ghi `''`. |
| G-16 | Nhẹ | `assets/js/common.js:411` | Chữ học sinh giờ qua KaTeX. `$\rule{3000px}{3000px}$` vẽ khối đen phủ trang (KaTeX mặc định `maxSize: Infinity`). | Thêm `maxSize: 10`, `maxExpand: 200` vào `renderMathInElement`. |
| G-17 | Nhẹ | `assets/css/style.css:1131`, `assets/js/app.js:2504`, `2660` | Một số chỗ chạm và đọc màn hình chưa đạt: nút Hỏi nhóm ở Sổ tay `min-height: 40px`; link "🙋 Hỏi nhóm câu này" ở trang kết quả là `.report-link` cỡ chữ .82rem, không đệm; nút "Hỏi" ở bảng so sánh và "Tất cả (N)" là `.btn-sm` 34 px. `<span class="gm-hd-dot" aria-label="có lời mới">` (span không có role) thì trình đọc màn hình bỏ qua. | Đặt `min-height: 44px` cho `.gm-hd-nb .btn`, `.gm-hd-rv a`, `.gm-hd-ss .btn`, `#hdAll`. Chấm đỏ: thêm `<span class="sr-only">có lời mới</span>`. |
| G-18 | Nhẹ | `assets/js/admin.js:1837`, `1850` | Trang thầy không có nút thêm ảnh khi giảng (đặc tả §6 `adminHoiDapGiang {anh?}`, §2 "thầy giảng bằng chữ và/hoặc 1 ảnh"). Lời giảng của thầy cũng không có nút Ẩn / Xóa (thầy không sửa được lời mình gửi nhầm). | Dùng lại `hdSoanHtml` / `hdNen` (chuyển sang `common.js`) cho trang thầy. Hiện nút Xóa cho lời của thầy. |
| G-19 | Nhẹ | `assets/js/app.js:2562` (`phGioGoiY`, `phGioTxt`, `#phGio`) | Gợi ý giờ 19:30 / 20:00 / 21:00 và ô "Giờ khác" theo múi giờ của máy em; trên thẻ thì giờ theo giờ VN của máy chủ. Máy để sai múi giờ thì hẹn lệch giờ. Hộp để mở lâu: mốc đầu (< 15 phút) bị máy chủ từ chối. | Tính mốc theo giờ VN (cộng 7 giờ trên UTC như `phHet_`). Tính lại gợi ý khi bấm "Hẹn". |

## Ghi chú cho người làm
- G-1, G-3: thêm ca vào `tests/pha16.test.js` (TC-16.3b với `HOI_DAP_XP_NGAY` = 0 / 5; TC-16.4 với `c = 300000000 m/s`, `0912.345.678`, `facebook.com/abc`).
- G-2, G-17: thêm bước Tab tới "Thêm ảnh" và đo cỡ nút vào `tests/pha16.e2e.js`.
- Đổi `Code.gs` thì tăng `APP_VERSION` (1.17.1) và ghi vào `docs/VIEC-GIAO-VIEN.md` (đợt B).
