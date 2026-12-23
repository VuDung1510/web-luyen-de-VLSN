# Pha 14 — Soát code (vai độc lập)

Phạm vi: hai commit Pha 14 sau "thầy duyệt Q1–Q8": `7487354` (máy chủ, `apps-script/Code.gs` 1.15.0, `tests/pha14.test.js`) và `2e52731` (giao diện học sinh và giáo viên, `tests/pha14.e2e.js`, `tests/dev-server.js` `/__hh`).
Phần máy chủ: khối "PHA 14" cuối `Code.gs` (từ `var HH_BO`), cùng các móc trong `xpState_`, `xpSave_`, `xpAward_`, `xpForExam_`, `xpForPractice_`, `xpForNotes_`, `xpView_`, `xpSummary_`, `apiNhomTao_` / `apiNhomVao_` / `apiNhomCoVu_`, `nhomView_`, `apiAdminXpLop_`, `apiPublicConfig_`, `SCHEMA`, `setup`.
Phần giao diện: khối "Pha 14" trong `assets/js/app.js`, `assets/js/admin.js`, `.gm-hh-*` trong `assets/css/style.css`.
Đối chiếu với `docs/spec/pha-14-huy-hieu.md` (Q1–Q8 thầy chốt theo đề xuất), trang mẫu `docs/spec/mau/pha-14.html` và `CLAUDE.md`.
Số dòng lấy theo bản `HEAD` (`201c94e`; commit này chỉ đổi ảnh sang JPG). Khi soát, cây làm việc có `tests/pha14-kiem-thu.test.js` chưa commit (của vai kiểm thử). Báo cáo này không xét tệp đó.

## Tóm tắt cho giáo viên
- Phần lớn đã làm đúng đặc tả:
  - 132 huy hiệu, 10 bộ sưu tập, 4 hạng màu. Huy hiệu không cộng XP (Q1).
  - Tính lại từ bài cũ một lần, không cộng XP, khung "em đã có sẵn N huy hiệu" hiện một lần, nhớ theo máy chủ (Q2).
  - Huy hiệu ẩn chưa mở: dấu ? kèm gợi ý, **không lộ tên và mô tả** (Q3).
  - Bạn trong nhóm chỉ thấy tối đa 3 huy hiệu em tự chọn trưng (Q4). Máy chủ từ chối id em chưa có và quá 3 id.
  - Dòng 🏅 ở trang kết quả, chấm đỏ trên Thành tích, trang chủ không thêm gì (Q5).
  - Trang tính `HuyHieu`: thầy sửa tên, biểu tượng, mô tả, tắt huy hiệu (Q6). Dữ liệu thầy sửa đều được thoát ký tự (`esc`) khi hiện, không có lỗi XSS.
  - Bài nộp: huy hiệu xét trong khóa và **cùng lần ghi** `ThanhTich` của XP, không thêm hàng. Lỗi huy hiệu không làm mất XP (có `try/catch`).
  - Máy chủ cũ (không có `huyHieu`): không thẻ, không chấm, không dòng 🏅.
  - `APP_VERSION` đã lên 1.15.0. `VIEC-GIAO-VIEN.md` có mục "Đợt B". Không thấy mật khẩu, PIN thật hay dữ liệu cá nhân trong repo.
- Không có lỗi Nặng ngay bây giờ. Có **2 lỗi mức Vừa**:
  1. **Chương lấy cả cột "Chủ đề".** Đặc tả chỉ lấy cột Chương. Đề thầy nhập tay có nhiều chủ đề khác nhau sẽ thành nhiều "chương" giả. Ô Huy hiệu của em to dần. Khi ô vượt 50 000 ký tự (giới hạn của Google Sheets), **mọi lần nộp bài sau của em đó sẽ mất XP, chuỗi và nhiệm vụ**, vì huy hiệu ghi chung một hàng với XP.
  2. **Làm lại cùng một đề vẫn mở huy hiệu điểm.** Lượt 3 trở đi không có XP, nhưng vẫn đếm "Phong độ ổn định", "Bậc thang", "Ba phát trúng ba", "Chạm mốc 9/10", "Mười đề thi"… Em thuộc đáp án rồi làm lại 5 lần là có "Phong độ ổn định". Trái câu "không có huy hiệu nào khuyến khích làm lại đề cũ để cày" (chính trang Kho báu ẩn cũng in câu này).
- Có 6 góp ý mức Nhẹ (xem bảng): bạn mới vào nhóm nhận ngay huy hiệu lửa nhóm của nhóm cũ; mã của huy hiệu ẩn ("newton", "pi"…) lộ trong dữ liệu; một số việc đọc nặng nằm trong khóa; cổ vũ ghi thêm một lần; tỉ lệ lớp ở lớp nhỏ; focus khi đóng hộp bằng nút Quay lại.
- Kết luận: **ĐẠT có điều kiện.** Nên sửa G-1 và G-2 trước khi gộp. G-3 → G-8 theo thời gian còn lại.

## Đã kiểm
- **Đã chạy:**
  - `node tests/pha14.test.js`: 17/17 đạt.
  - `tests/pha14.e2e.js` trên dev-server `HS_MAU=20`: 52/52 đạt.
  - Các `tests/*.test.js` khác: đạt như trước. `pha5-kiem-thu` (26/27) và `pha8-kiem-thu` (26/27) không đạt từ trước Pha 14 (đã ghi ở báo cáo Pha 13). `docx`, `pha3-kiem-thu`, `pha6b-hinh-kiem-thu` cần `LIBS_DIR`, không chạy.
  - Script tạm trong scratchpad (không đưa vào repo), dùng lại phần chuẩn bị của `pha14.test.js`:
    - A: một đề 20 câu, làm 6 lần, đúng hết → lượt 5 mở `on7` (G-2).
    - B: bạn mới vào nhóm có kỷ lục lửa 30 → nộp bài đầu tiên có ngay `nhl7`, `nhl30` (G-3).
    - C: `huyHieuCuaEm` trả `id: "ghost"`, `"newton"`… cho huy hiệu ẩn chưa mở (G-4).
    - D, E: đếm số lần đọc/ghi Sheet. Nộp bài có tính lại: thêm 1 lần đọc `CoVu`, ghi `ThanhTich` vẫn 1 lần. Mở thẻ lần hai: không ghi gì.
- **Đúng đặc tả (đọc mã):**
  - Luật mở từng huy hiệu khớp bảng đặc tả: ngưỡng, "đề thi đủ" từ 20 câu, Phần I từ 12 câu, Phần II/III từ 4 câu, mục tiêu phải ≥ mức sàn, chống trùng theo `once`, "Hốt cả mẻ" xét sau cùng rồi mới tới "Thợ săn kho báu".
  - Hạng Chương (Q7): tỉ lệ trên 60 câu gần nhất, tụt vẫn giữ.
  - Ngày Tết mặc định 06/02/2027 (đúng mùng 1 Tết Đinh Mùi). Thầy lưu sai dạng thì máy báo lỗi.
  - `CHO_HUY_HIEU` tắt hoặc Thành tích tắt: lệnh học sinh trả `{bat:false}`, bộ đếm vẫn ghi âm thầm.
  - Thầy tắt một huy hiệu: không mở nữa, đã có thì ẩn khỏi tổng, khỏi trưng và khỏi bảng của thầy.
  - Giáo viên: cột 🏅, "Huy hiệu mới tuần này" (không tính phần tính lại từ bài cũ), xem bộ sưu tập một em (thấy cả huy hiệu ẩn), lệnh thầy chặn học sinh.
  - Giao diện: ô bấm ≥ 44 px, `aria-label` tên + trạng thái, công tắc `role="switch"`, huy hiệu chưa mở xám 38% kèm chữ "chưa mở", hộp thoại giữ focus bên trong và tự gỡ trình nghe phím khi bị gỡ (đã học từ Pha 13 G-4).
  - `/__hh` của dev-server chỉ chạy ở dev, không có trong `Code.gs`.

## Bảng phát hiện

| Mã | Mức | Tệp:dòng | Mô tả | Cách tái hiện / phép thử | Đề xuất sửa |
|---|---|---|---|---|---|
| G-1 | Vừa (lệch đặc tả §1; có thể làm mất XP) | `apps-script/Code.gs:7196` (`hhCau_`: `hhTenChuong_(q.chuong) \|\| hhTenChuong_(q.chuDe \|\| g.chuDe)`); `7541` (`hhChuongDs_` cũng lấy Chủ đề); `7298-7310` (`h.ch` mỗi chương lưu 60 tỉ lệ); `5045` + `5120` (`xpSave_` ghi `huyHieu` cùng hàng XP) | Đặc tả §1: "danh sách là các giá trị khác nhau của cột Chương". Mã lấy cả cột **Chủ đề** khi cột Chương trống, mà đề thầy nhập tay (trình soạn đề, nhập Word) chỉ có ô Chủ đề, gõ tự do. Hậu quả: (a) mỗi chủ đề thành một "chương" có 3 hạng; tổng "/ 132" và bộ Chương phình ra; "Nhà thám hiểm" dễ mở hơn; chủ đề và chương thật trùng nghĩa vẫn tách đôi. (b) Mỗi chương tốn khoảng 250 ký tự trong ô `huyHieu` (60 tỉ lệ gần nhất), cộng các mã `CH:<tên>:<hạng>`. Khoảng 120–170 chương giả là ô vượt **50 000 ký tự**. Khi đó `setValues` của `xpSave_` báo lỗi. `xpAward_` bắt lỗi rồi trả `null`, nên **mọi bài nộp sau của em đó mất XP, chuỗi ngày, nhiệm vụ, mục tiêu nhóm**, và không tự hết. | Đọc mã; ước lượng `JSON.stringify` một chương = 240–300 ký tự. Vai kiểm thử (tệp chưa commit) cũng báo ô 65 830 ký tự với 120 "chương". | Theo đặc tả: chỉ lấy cột Chương (của câu hỏi, hoặc của câu kho qua `maKho`). Câu không có Chương thì không tính hạng Chương. Thêm "chốt an toàn": trước khi ghi, nếu `JSON.stringify(h).length > 40 000` thì cắt bớt (bỏ `g` của chương cũ nhất, rút `moi`) hoặc không ghi `huyHieu` lần đó, để không bao giờ làm hỏng lần ghi XP. Thêm ca kiểm thử cho cả hai. |
| G-2 | Vừa (lệch mục tiêu M2/M4 và câu "không khuyến khích làm lại đề cũ để cày") | `Code.gs:7261-7291` (`hhBai_`: bộ đếm `bai`/`thi` và cả khối `if (thi)` không xét `b.hetLuot`); `7292` (chỉ bộ đếm câu mới xét `hetLuot`) | Lượt 3 trở đi của một đề thi không có XP (`HET_LUOT_DE`), nhưng vẫn đếm `bai`, `thi`, `that`, `mt`/`mtL`, `tang` (Bậc thang), `on7L`, và vẫn mở `d7`–`d10`, `p1het`/`p2het`/`p3het`, `vuot`, `chamchac`, `phut89`… Đề có "Xem lời giải ngay", em thuộc đáp án rồi làm lại là gom được "Phong độ ổn định", "Ba phát trúng ba", "Bậc thang", "Mười đề thi", "Trăm đề thành tài" bằng một đề. Huy hiệu điểm khi đó không phản ánh sức học. Giao diện lại in câu "Không có huy hiệu nào khuyến khích… làm lại đề cũ để cày" (`app.js` `renderHhBo`). | Script A: đề 20 câu, mục tiêu 8, làm 6 lần (mỗi ngày một lần), đúng hết → lượt 1 mở d7–d10, lượt 5 mở `on7`; `dem.thi = 6`, `dem.bai = 6`. | Trong `hhBai_`: khi `b.hetLuot` thì không cộng `bai`/`thi`/`that` và bỏ cả khối "của một đề thi", trừ `lamlai` (vốn cần lượt sau). Các bộ đếm liền (`mtL`, `tang`, `on7L`, `yenL`) cũng bỏ qua lượt này (không cộng, không đặt lại). Nên hỏi thầy thêm: lượt 2 có tính huy hiệu điểm (`d7`–`d10`, `on7`) không. Thêm ca vào TC-14.3. |
| G-3 | Nhẹ (huy hiệu nhóm tính lùi) | `Code.gs:7390` (`hhTrangThai_`: `d.nhLua = max(…, g.chuoiMax, g.chuoi)`) | "Nhóm của em giữ lửa 7 / 30 ngày" lấy **kỷ lục lửa của nhóm**, kể cả phần có từ trước khi em vào. Em vừa vào nhóm có kỷ lục 30 ngày là bài nộp kế tiếp mở ngay `nhl7`, `nhl30`. Giống lỗi "tính lùi" của Pha 13 G-1. | Script B: HS0001 lập nhóm, đặt `chuoiMax = 30`; bạn mới vào bằng mã rồi nộp một bài → `tlDs = nhl7,nhl30`. | Khi em vào nhóm (`hhNhom_` trong `apiNhomTao_`/`apiNhomVao_`), lưu vào `h.x` mã nhóm và lửa nhóm lúc vào. `nhLua` = lửa hiện tại trừ mốc lúc vào (nhóm khác thì đặt lại). Phần tính lại (Q2) chỉ dùng `g.chuoi` hiện tại của nhóm em đang ở, không dùng `chuoiMax`. |
| G-4 | Nhẹ (lộ bí mật huy hiệu ẩn) | `Code.gs:7570` (`hhView_` trả `id: x.id` cho huy hiệu ẩn chưa mở); `assets/js/app.js:2336` (`data-hh="${esc(b.id)}"`) | Tên và mô tả đã ẩn, nhưng **mã** của huy hiệu ẩn chưa mở vẫn đi trong dữ liệu và trong HTML: `newton`, `pi`, `khaibut`, `xongdat`, `phut89`, `tiachop`, `lodang`… Em tò mò bấm "Kiểm tra phần tử" là đoán được cách mở. | Script C: `huyHieuCuaEm` → `{"id":"newton","icon":"?","ten":"","moTa":"",…}`. | Trong `hhView_`, huy hiệu ẩn chưa mở dùng mã giả (ví dụ `an1`…`an19` theo thứ tự, hoặc chuỗi băm). Giao diện chỉ dùng mã để mở hộp chi tiết, nên không cần mã thật. |
| G-5 | Nhẹ (hiệu năng trong khóa; chưa đo trên Apps Script thật) | `Code.gs:7639` (`apiHuyHieuCuaEm_` gọi `hhView_` trong `withLock_`; `hhView_` → `hhChuongDs_` đọc `CauHoi` và chỉ mục kho `LuyenTap`); `7230-7232` (tính lại khi nộp bài: `hhBaiCu_`, `examQuestions_`, `poolIndex_`, `nbCompute_` đều chạy trong khóa của `xpAward_`) | Đệm còn thì nhẹ. Đệm hết hạn (hoặc thầy vừa sửa kho, đổi thế hệ đệm) thì mỗi lần mở thẻ Huy hiệu đọc lại `CauHoi` và cột của `LuyenTap` **trong khóa**. Ngày đầu phát hành, cả lớp nộp bài lần đầu cùng lúc (cuối giờ kiểm tra), mỗi em chạy phần tính lại trong khóa (có `nbCompute_` không có đệm vì vừa có bài mới). `xpAward_` chờ khóa tối đa 20 s, quá thì **mất XP và chuỗi của bài** (bài vẫn lưu). Đặc tả §4 còn ghi "đặt mốc thời gian như `BANK_TIME_LIMIT_MS`", mã chưa có. | Đọc mã; script D (shim không đo thời gian thật). | Dựng `hhView_` **sau** khi nhả khóa (trong khóa chỉ xét + ghi). Gọi `hhChuongDs_()` trước khi vào khóa. Khi nộp bài mà `h.tl` còn trống: tính `hhBaiCu_` và `nbCompute_` trước khi vào khóa rồi truyền vào `hhXet_`. Thêm mốc thời gian cho vòng tính lại. |
| G-6 | Nhẹ (thêm lần ghi) | `Code.gs:6733`, `6755`, `6832` (`hhNhom_` sau `nhomGhiTT_`); `7697` | `apiNhomTao_` / `apiNhomVao_` ghi hàng `ThanhTich` của em **hai lần** (cột `nhom`, rồi cột `huyHieu`), mỗi lần có `flush`. `apiNhomCoVu_` trước đây không ghi `ThanhTich`, nay **mỗi lượt cổ vũ** thêm một lần đọc hàng + ghi + `flush` trong khóa. Không sai dữ liệu, chỉ chậm thêm. | Đọc mã. | Cho `hhNhom_` trả về chuỗi `huyHieu` mới, rồi gộp vào cùng một `nhomGhiTT_` với cột `nhom`. Với cổ vũ: chỉ ghi khi mở huy hiệu mới; còn bộ đếm `cv` có thể dựng lại từ trang `CoVu` (đếm `tu = em`) lúc mở thẻ Huy hiệu. |
| G-7 | Nhẹ (riêng tư, lớp nhỏ) | `Code.gs:7547-7561` (`hhTiLeLop_`); `7573` | "x% bạn cùng lớp đã có" chỉ là phần trăm, nhưng lớp ít em thì đoán được người. Ví dụ lớp 2 em, em chưa có "Chín phẩy" mà màn hình ghi 50% → bạn kia đã đạt 9 điểm. Q4 ghi huy hiệu điểm "chỉ lộ khi em tự chọn trưng". | Đọc mã. | Chỉ trả tỉ lệ khi lớp có từ 10 em, hoặc không trả tỉ lệ cho bộ "Điểm và tiến bộ". |
| G-8 | Nhẹ (bàn phím) | `assets/js/app.js:2432` | Hộp chi tiết hoặc khung "có sẵn" đang mở mà bấm nút Quay lại: hộp bị gỡ, trình nghe phím tự gỡ ở lần bấm sau (tốt), nhưng focus không trả về chỗ cũ mà rơi về `body`. | Đọc mã. | Lưu `close` vào phần tử (`d._close = close`) và gọi `d._close()` trong trình nghe `hashchange`. |

## Chưa chắc / không tính là lỗi
- "Luyện câu đã sai" lặp lại cùng câu vẫn cộng `p3`, `vd`, `vdc` và bộ đếm Chương. Đây là luyện thật (khắc phục), nên không coi là lỗi. Nếu thầy muốn chặt hơn thì đếm mỗi câu một lần.
- Mở thẻ Huy hiệu khi chưa có hàng `ThanhTich` sẽ thêm một hàng chỉ có `studentId` và `huyHieu`. Nhóm (Pha 13) cũng làm vậy, chưa thấy chỗ nào hiểu sai hàng này.
- "Được cổ vũ là học" chỉ đếm khi bạn cổ vũ **trước** lúc em nộp bài đầu tiên trong ngày. Hợp với tên huy hiệu.
- `hhNgayNgan` ở trang thầy so ngày theo giờ máy thầy. Chỉ lệch khi máy không để giờ Việt Nam.
- Bản `2e52731` sửa `Code.gs` (thêm `huyHieu` vào cấu hình công khai, `mau` vào `chHang`) mà không tăng số bản. Không sao, vì 1.15.0 chưa triển khai; nhưng nhớ tăng số nếu sửa sau khi thầy đã dán.

## Đề xuất thứ tự sửa
1. G-1: chỉ lấy cột Chương, thêm chốt an toàn độ dài ô. Thêm ca kiểm thử.
2. G-2: bỏ lượt hết XP khỏi huy hiệu đề/điểm. Hỏi thầy về lượt 2.
3. G-3, G-4: mỗi lỗi vài dòng.
4. G-5, G-6: chuyển việc đọc ra ngoài khóa, gộp lần ghi.
5. G-7, G-8 theo thời gian còn lại.

## Người làm đã sửa (15/12/2026, Code.gs 1.15.1)
| Mã | Đã làm |
|---|---|
| G-1 | Chỉ lấy cột **Chương** (bỏ Chủ đề). Thêm `hhGon_`: giữ tối đa 40 chương (bớt chương ít câu, chưa có hạng), ô huyHieu tối đa 40 000 ký tự. Có ca thử 200 chương. |
| G-2 | Lượt 3 trở đi của một đề (hết XP): không đếm, không mở huy hiệu nào, trừ "Làm lại tiến bộ". Áp dụng cả khi tính lại từ bài cũ. **Câu hỏi cho thầy:** lượt 2 vẫn tính (như XP) — thầy có muốn chỉ tính lượt 1 không? |
| G-3 | Lửa nhóm chỉ tính từ khi em ở nhóm (mốc = lửa nhóm lúc em vào); lửa tắt rồi cháy lại thì tính từ 0. Có ca thử. |
| G-4 | Huy hiệu ẩn chưa mở dùng mã giả `an1`, `an2`…; JSON và HTML không còn mã thật. |
| G-5 | `huyHieuCuaEm`: phần dựng màn hình (đọc danh mục chương) chuyển ra ngoài khóa. Phần tính lại khi nộp bài vẫn trong khóa (tối đa 300 bài, ca thử 320 bài dưới 3 giây) — cần đo trên Apps Script thật ở đợt B. |
| G-6 | Giữ nguyên: một lần ghi thêm khi tạo / vào nhóm hoặc cổ vũ (thao tác hiếm, không nằm trên đường nộp bài). |
| G-7 | Lớp dưới 10 em: không hiện "x% bạn cùng lớp". |
| G-8 | Giữ nguyên: bấm Quay lại thì cả màn đổi, focus về trang mới. |

Kiểm thử sau khi sửa: `tests/pha14.test.js` 18 ca đạt, `tests/pha14.e2e.js` 53 kiểm tra đạt, các bộ cũ như trước.
