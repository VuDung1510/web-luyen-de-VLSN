# Pha 13 — Soát code (vai độc lập)

Phạm vi: các commit Pha 13 sau "thầy duyệt Q1–Q8" (`b86d701`): `b78d876` máy chủ, `55a1afe` giao diện, `cc1f6d0` thẻ Nhóm gọn chữ + CSS cuối tệp. Gồm `apps-script/Code.gs` 1.14.0 (khối "PHA 13" cuối tệp; móc vào `xpState_`, `xpSave_`, `xpAward_`, `xpView_`, `xpSummary_`, `apiPublicConfig_`; SCHEMA `Nhom`/`CoVu`; ROUTES), `assets/js/app.js` (khối Pha 13: `nhNoteHtml`, `nhResHtml`, `renderNhTab`, `nhCoVuSheet`), `assets/js/admin.js` (`viewNhom`, `nhomDialog`, `SETTING_UI`), `assets/js/common.js` (`FEATURE_OF`), `assets/css/style.css` (`.gm-nh-*`), `tests/pha13.test.js`, `tests/pha13.e2e.js`, `tests/dev-server.js` (`/__hs`, `/__nh`, `/__tn`).
Đối chiếu với `docs/spec/pha-13-nhom-hoc.md` (mục "Quyết định đã chốt" Q1–Q8) và `CLAUDE.md`.
Số dòng lấy theo bản `HEAD` (`cc1f6d0`). Khi soát, cây làm việc có thay đổi chưa commit ở `app.js`, `style.css`, `pha13.e2e.js` (của người khác). Báo cáo này **không** xét các thay đổi đó.

## Tóm tắt cho giáo viên
- Phần lớn đã làm đúng đặc tả:
  - Lửa nhóm: cần ⌈n/2⌉ bạn học, lỡ 2 ngày vẫn giữ, nhóm không có thẻ, ngày nghỉ chung không tính là lỡ, ngày dùng thẻ cá nhân không tính.
  - Mục tiêu tuần và thưởng +30 XP ngoài trần ngày. Trang chủ và trang kết quả không nhận thưởng hai lần.
  - Cổ vũ: 3 lượt mỗi ngày, mỗi bạn 1 lượt, chỉ bạn cùng nhóm.
  - Rời nhóm 1 lần mỗi tuần. Mã mời. Sai mã 10 lần mỗi giờ. Xếp nhóm tự động không tạo nhóm 1 bạn.
- **Riêng tư (Q5) đạt.** Bạn trong nhóm không thấy điểm, XP, chuỗi cá nhân, câu sai, PIN hay email của nhau.
- Không có lỗi nghiêm trọng. Có **4 lỗi mức Vừa**:
  1. **Lửa nhóm tính lùi khi đổi thành viên.** Em lập nhóm rồi học một mình 3 ngày. Bạn thứ hai vừa vào là nhóm có ngay "3 ngày lửa nhóm". Lửa đã tắt cũng có thể sống lại khi thầy thêm bạn. Đặc tả ghi: "nhóm 1 bạn chưa có lửa", "tính lại từ ngày đổi trở đi".
  2. **Em có góp vẫn có thể mất +30 XP** nếu chưa mở web mà nhóm đổi người: một bạn rời nhóm, hoặc nhóm chưa chọn mục tiêu và có bạn mới vào. Nhóm đã đạt rồi mà máy tính lại thành "chưa đạt".
  3. **Bấm "Xếp nhóm" cho cả lớp giữ khóa máy chủ khá lâu**, vì máy ghi từng em một (36 em = 36 lần ghi). Nếu bấm lúc học sinh đang nộp bài, các em có thể chờ lâu hoặc mất XP của bài. Chưa đo trên Apps Script thật.
  4. **Đóng bảng cổ vũ bằng nút Quay lại làm phím Tab ngừng chạy** trên cả trang, tới khi em bấm Esc hoặc tải lại trang.
- Có 8 góp ý nhỏ (mức Nhẹ). Xem bảng.
- Kết luận: **ĐẠT có điều kiện.** Nên sửa G-1, G-2, G-4 trước khi gộp. G-3 sửa hoặc nhắc thầy chỉ xếp nhóm ngoài giờ học.

## Đã kiểm
- **Đã chạy:**
  - `node tests/pha13.test.js`: 17/17 đạt.
  - Các `tests/*.test.js` khác: tất cả đạt như trước, trừ `pha5-kiem-thu` (24/27) và `pha8-kiem-thu` (26/27). Hai bộ này cũng không đạt ở bản gốc `b86d701` (đã chạy trên một worktree tạm), nên không do Pha 13.
  - `tests/pha13.e2e.js` trên dev-server `HS_MAU=20`, bản `55a1afe`: 40/40 đạt.
  - Script tạm trong scratchpad, không đưa vào repo. Script dùng lại phần chuẩn bị của `pha13.test.js` để tái hiện G-1, G-2, G-5, G-6 và đếm số lần đọc/ghi (G-3). Một script Playwright tái hiện G-4.
- **Đúng đặc tả:**
  - `nhomLua_` (`Code.gs:6324`): `can = ⌈n/2⌉`; dùng `chuoiLo_` với ngày nghỉ; chỉ đếm ô `h`; n < 2 thì không có lửa; `nhomChot_` lưu `chuoi`/`chuoiMax`/`ngayDat` (TC-13.4b, chuỗi > 42 ngày).
  - Mục tiêu tuần: chọn khi tiến độ bằng 0; n chốt lúc chọn (`apiNhomMucTieu_`, `6634`).
  - Đếm `ngay` theo `chRes.moi`, `bai` theo `opts.hoc && !dup`, `sua` theo `KHAC_PHUC` đã qua giới hạn. Ghi trong cùng lần `xpSave_` (TC-13.12, 1 lần ghi).
  - Thưởng (`nhomNhan_`, `6374`):
    - Khóa `nhan` nằm trong `tuanNhom`, kiểm trong khóa trên hàng đọc mới.
    - `xpAward_` và `nhomTomTat_` đều đọc lại hàng trong khóa trước khi ghi, nên không nhận trùng. Cộng vào `_nvxp`, nên nằm ngoài trần ngày.
  - Cổ vũ (`6651`): đọc lại `CoVu` trong khóa; kiểm 3 lượt mỗi ngày, mỗi bạn 1 lượt, cùng nhóm, không tự cổ vũ. `coVuDaXem` chỉ ẩn cổ vũ gửi cho chính em.
  - `nhomChia_`: 5 em → 3 + 2, 11 em → 4 + 4 + 3, 4 em → 4. Không có nhóm 1 bạn.
- **Khóa / đồng thời:**
  - Mọi lệnh ghi đều nằm trong `withLock_` và đọc `nhomCtx_(true)`.
  - `updateRow_`/`deleteRows_` có `verifyRow_` theo ô khóa. Xóa nhóm sau khi đổi hàng thì đọc lại (`nhomDatBan_` `6718`, `apiAdminNhomXoa_` `6762`).
  - Trong `xpAward_`, `nhomCtx_(false)` lấy `ThanhTich` từ `MEMO_` vừa đọc mới (`xpRowOf_(…, true)`), nên không dùng đệm cũ của chính bảng này.
- **Riêng tư (Q5):**
  - `nhomView_` trả về: `id`, `ten` (tên gọi), `nhanVat`, `cap`, `homNay`, `gop`, `daCoVu`. Mục "Gần đây" chỉ có "đã học", "sửa k câu" (đặc tả §5 cho phép), cổ vũ và mốc nhóm.
  - `xpSummary_.nhom` chỉ có `id`, `ten`, `n`, `homNay`, `can`, `lua`. `coVuMoi_` chỉ trả tên gọi.
  - Lệnh giáo viên đều qua `requireTeacher_`, không trả PIN hay email.
  - Mã HS của bạn đã có sẵn ở danh sách đăng nhập, nên trả về không làm lộ thêm gì.
- **Tương thích:**
  - `FEATURES` có `nhom`. `FEATURE_OF` có đủ 13 lệnh.
  - Giao diện kiểm `App.has('nhom')` và `pub.nhom`.
  - Có `OPTIONAL_SHEETS`. `headerOf_` tự thêm 3 cột cuối.
  - Tắt `CHO_NHOM` hoặc `CHO_THANH_TICH`: lệnh học sinh báo lỗi, bộ đếm tuần vẫn chạy (TC-13.11).
- **Giao diện:**
  - Mọi chuỗi từ máy chủ đều qua `esc`, số qua `xpInt`. `toast` dùng `textContent`.
  - Thứ tự ô thông báo đúng: lời nhắc của thầy → cổ vũ → đạt mục tiêu → lửa đã tắt (`stNoteHtml`).
  - Sau mọi hành động ở thẻ Nhóm, ô × và trang kết quả có nhóm đều xóa đệm `home`.
  - CSS mới (kể cả `cc1f6d0`) chỉ dùng biến có sẵn ở cả chế độ sáng và tối: `--warn`, `--shadow`, `--surface-2`, `--primary`… Riêng `--accent` dùng chung một màu cho hai chế độ, như Pha 12.
  - Nút ≥ 44 px.
- **CLAUDE.md:**
  - `APP_VERSION = '1.14.0'`.
  - `docs/VIEC-GIAO-VIEN.md` đã ghi: đợt A, 2 trang mới, 3 cột, 3 cài đặt, việc ở trang Nhóm học.
  - Đặc tả có mục "Khớp mục tiêu".
  - Hook dev-server chỉ chạy ở dev, PIN là PIN giả của `HS_MAU`. Không thấy dữ liệu thật.

## Bảng phát hiện

| Mã | Mức | Tệp:dòng | Mô tả | Cách tái hiện / phép thử | Đề xuất sửa |
|---|---|---|---|---|---|
| G-1 | Vừa (lệch đặc tả §2, Q3) | `apps-script/Code.gs:6330-6341` (`nhomLua_`: `tu = ngayDat+1` hoặc `batDau`); `6588` (`apiNhomVao_` chốt khi n = 1 thì không lưu gì); `6711` (`nhomDatBan_`) | Máy chỉ lưu **ngày đạt cuối** (`ngayDat`). Các ngày sau `ngayDat` (hoặc từ ngày lập nhóm) đến hôm nay **được tính lại theo thành viên hiện tại**, kể cả lịch cũ của bạn mới vào. Có hai hậu quả. (a) Nhóm 1 bạn "chưa có lửa", nhưng khi có bạn thứ hai vào thì mọi ngày bạn lập nhóm học một mình đều thành ngày giữ lửa, vì n = 2 nên chỉ cần 1 bạn học. (b) Nhóm có lửa đã tắt, thầy thêm bạn đã học mấy ngày trước, lửa sống lại và tính lùi. Đặc tả ghi "Đổi thành viên thì tính lại từ ngày đổi trở đi; các ngày trước giữ nguyên". | Script tạm A: HS0001 lập nhóm, học một mình 3 ngày; ngày 4 bạn B vào → `nhomCuaEm.lua = {so:3, max:3, homNay:0}`. Script B: nhóm 2 bạn, lửa tắt (`so:0, tat:true, max:2`). Thầy `adminNhomLuu` thêm C, D đã học 2 ngày trước → `{so:4, tat:false}`. | Lưu thêm "đã tính tới ngày" (ví dụ cột hoặc khóa `tinhDen` trong `Nhom`). Khi đổi thành viên (`apiNhomVao_`, `apiNhomRoi_`, `nhomDatBan_`), chốt với `tinhDen = hôm qua`, kể cả khi n < 2. `nhomLua_` bắt đầu từ `max(tinhDen+1, batDau)`. Thêm ca vào TC-13.5: nhóm 1 bạn học trước khi có bạn vào → lửa 0. |
| G-2 | Vừa (thưởng không công bằng; đặc tả §3 "nhận được tới hết tuần sau") | `Code.gs:6374-6391` (`nhomNhan_` tính lại `tong` theo **thành viên hiện tại**); `6361-6366` (`nhomMucTieu_` mặc định lấy n hiện tại) | Nhóm đã đạt mục tiêu, nhưng việc "đạt" không được lưu. Mỗi em nhận lười, và máy tính lại theo nhóm lúc em mở web. (a) Mục tiêu đã chọn (mức cố định): một bạn rời nhóm thì phần góp của bạn đó mất khỏi tổng, nên bạn chưa mở web không còn được +30. Trường hợp này dễ gặp vào thứ Hai, khi nhận thưởng tuần trước và cũng là lúc hay đổi nhóm. (b) Mục tiêu mặc định (chưa ai chọn): mức = 3 × n **hiện tại**, nên bạn mới vào giữa tuần làm mức tăng. Điều này trái câu "bạn vào giữa tuần thì mức không tăng", và làm nhóm đã đạt thành chưa đạt. | Script C2: nhóm 3 bạn, chọn NGAY (mức 9), mỗi bạn 3 → A mở trang chủ nhận +30. C rời → B mở trang chủ: `nhomThuong = null`, XP 0. Script C3: mặc định, 3 bạn đạt 9/9, A nhận; D vào → B: `nhomThuong = null`. Script D: mặc định 2 bạn mức 6 → bạn thứ 3 vào → mức 9. | Khi thấy nhóm đạt lần đầu (trong khóa, ở `nhomNhan_` hoặc `nhomDem_`), ghi `dat: true` vào `mucTieu` của tuần đó, kèm `muc`. Các em sau đó nhận dựa trên cờ này và chỉ cần `gop > 0`. Với mục tiêu mặc định, chốt `n` lần đầu nhóm được đọc trong tuần (ghi `mucTieu` mặc định `{chon:false}`) hoặc lúc nhóm có thay đổi thành viên. |
| G-3 | Vừa (hiệu năng trong khóa; chưa đo trên Apps Script thật) | `Code.gs:6808` (`apiAdminNhomXep_` gọi `nhomGhiTT_` cho từng em); `6485-6490` (`nhomGhiTT_`: mỗi em một lần `updateRow_`/`appendRows_`, mỗi lần đều `flush`) | Xếp nhóm cho một lớp 36 em, tất cả trong một `withLock_`: 36 lần ghi `ThanhTich`, 37 lần `flush`, 74 lần đọc ô (`verifyRow_` + đọc hàng hiện tại). Trên Apps Script, mỗi lần ghi và flush mất khoảng 0,1–0,4 s, nên khóa có thể bị giữ từ 5 đến hơn 20 s. Trong lúc đó, học sinh nộp bài phải chờ khóa. `xpAward_` chờ tối đa 20 s; quá thời gian thì trả `null`, nên **bài vẫn lưu nhưng mất XP và chuỗi của bài**. `withLock_` khi ghi `KetQua` cũng có thể báo lỗi nộp bài. `adminNhomLuu` cũng ghi từng em, nhưng tối đa 4 em nên không đáng kể. | Script tạm P (shim đếm): `adminNhomXep` 36 em → `writes {Nhom:1, ThanhTich:36}`, `flushes 37`, `ranges {ThanhTich:74}`. | Gom ghi: đọc `ThanhTich` một lần, sửa ô `nhom`/`capNhat` của các hàng trong bộ nhớ, rồi ghi **một** lần (một `setValues` cho cột `nhom`, hoặc các khoảng liền nhau), và `appendRows_` một lần cho các em chưa có hàng. Trước khi sửa, ghi vào VIEC-GIAO-VIEN: "Xếp nhóm ngoài giờ học sinh làm bài". |
| G-4 | Vừa (bàn phím, toàn trang) | `assets/js/app.js:2200` (`hashchange` chỉ `d.remove()`); `2174-2182` (`onKey` gắn ở `document`, pha capture) | Bảng cổ vũ đang mở mà đổi địa chỉ (nút Quay lại của trình duyệt hay điện thoại, hoặc bấm liên kết trên thanh) thì bảng bị gỡ, nhưng trình nghe `keydown` **vẫn còn**. Mỗi lần bấm Tab: `f = []`, máy gọi `preventDefault()` rồi lỗi ở `f[0].focus()`. Tab và Shift+Tab không còn chạy trên cả trang, tới khi bấm Esc (lúc đó `close()` mới gỡ trình nghe) hoặc tải lại. Ngoài ra `back.focus()` không được gọi. | Playwright (dev-server, 1280 px): đăng nhập em trong nhóm 2 bạn → Thành tích → Nhóm → bấm Cổ vũ → `history.back()` → bấm Tab 2 lần: focus vẫn ở `BODY`. Làm lại y hệt nhưng không mở bảng: Tab tới "🔥 Bắt đầu". | Trong trình nghe `hashchange`, gọi `close()` (đưa `close` ra ngoài, hoặc gắn `d._close = close` rồi gọi `d._close()`). Trong `onKey`, nếu `!d.isConnected` thì gỡ trình nghe rồi `return`. Thêm ca e2e: mở bảng → back → Tab chuyển được focus. |
| G-5 | Nhẹ | `admin.js:1645-1650` (`nhomDialog`) ; `Code.gs:6715-6719` | Thầy dùng hộp sửa nhóm để chuyển **hết** các em sang nhóm khác. Bước lưu nhóm đích đã tự xóa nhóm nguồn (`nhomDatBan_`: nhóm bị lấy hết bạn thì xóa). Sau đó hộp sửa lại gọi `adminNhomXoa` cho nhóm nguồn và nhận lỗi "Không tìm thấy nhóm.". Thầy thấy báo lỗi, hộp không đóng, danh sách không tải lại, dù dữ liệu đã đúng. | Script E: nhóm Photon (A, B), Proton (C, D). `adminNhomLuu` Proton với A, B, C, D → `adminNhomXoa(Photon)` → `{"ok":false,"error":"Không tìm thấy nhóm."}`. | Ở máy chủ, `apiAdminNhomXoa_` coi nhóm không còn là đã xóa (trả `true`). Hoặc ở giao diện: nếu `ids` rỗng và mọi em đều được chuyển đi thì bỏ lệnh xóa. |
| G-6 | Nhẹ | `app.js:2141` (`title="Cả nhóm ${heSo[k] * n}"`); `Code.gs:6646` (`cur.chon ? cur.n : mems.length`) | Nhóm đã chọn mục tiêu khi có 2 bạn, sau đó có thêm bạn vào, và tiến độ vẫn là 0. Nút chọn loại ghi mức theo n hiện tại (ví dụ "Cả nhóm 16 bài"), nhưng máy chủ đặt mức theo n đã chốt (8). | Đọc mã. Tình huống giống script D, nhưng có `nhomMucTieu` trước. | Máy chủ trả `mucTieu.n` (n đã chốt), giao diện dùng số này để tính. |
| G-7 | Nhẹ | `Code.gs:6543-6550` (chỉ `apiNhomCuaEm_` gọi `nhomChot_` khi có ngày đạt mới) | Đặc tả: chuỗi dài hơn 42 ngày vẫn đúng nhờ `chuoi`/`ngayDat`. Nhưng hai ô này chỉ được lưu khi có người mở thẻ Nhóm (hoặc khi đổi thành viên). Trang chủ (Cách A, không có dòng nhóm), nộp bài và trang thầy đều không lưu. Nếu không ai mở thẻ Nhóm trong khoảng 40 ngày, `ngayDat` lưu đã ra ngoài cửa sổ 42 ngày, và lửa nhóm tính lại từ 1. | Đọc mã. TC-13.4b có mở `nhomCuaEm` mỗi ngày nên không bắt được. | Gọi chốt (chỉ khi `doi`) cả trong `nhomDem_` (đã ở trong khóa của `xpAward_`, ghi `Nhom` một lần khi nhóm có ngày đạt mới). |
| G-8 | Nhẹ | `Code.gs:6313` (`nhomCtx_` bỏ học sinh `KHOA`); `6587` (đủ 4 bạn) | Thành viên bị khóa (`KHOA`) không được tính vào n. Trong lúc đó nhóm nhận thêm người tới 4. Mở khóa thì nhóm có 5 bạn, vượt `NHOM_TOI_DA`. | Đọc mã. | Khi đếm "đủ 4", tính cả hàng `ThanhTich` có `nhom = gid` của học sinh bị khóa. Hoặc khi khóa học sinh thì bỏ em khỏi nhóm. |
| G-9 | Nhẹ | `Code.gs:6528` | Dòng "Nhóm đạt mục tiêu tuần 🎯" trong "Gần đây" luôn mang ngày **hôm nay**, nên ngày nào cũng hiện lại ở đầu danh sách, đẩy dòng khác xuống. | Đọc mã. | Lưu ngày đạt (cùng cờ `dat` ở G-2), dùng ngày đó. |
| G-10 | Nhẹ | `Code.gs:6455-6467`, `6506` (`coVuRows_` đọc cả trang `CoVu`) | `CoVu` chỉ thêm hàng, không bao giờ dọn, mà mỗi lần mở trang chủ (`coVuMoi_`) và thẻ Nhóm đều đọc cả trang. Lớp 40 em, mỗi em 3 lượt/ngày, trong một năm có thể tới hàng chục nghìn hàng, làm trang chủ chậm dần. | Đọc mã. Script P: `xpMe` (đệm trống) đọc thêm `Nhom`, `CoVu`. | Thêm việc dọn hằng tuần (xóa hàng đã quá 14 ngày), hoặc chỉ đọc N hàng cuối (`getRange` từ `getLastRow() − k`). |
| G-11 | Nhẹ (tiếp cận) | `app.js:2192` (`close()` rồi `draw(r)`); `2088` (`run` → `draw`) | Gửi cổ vũ, chọn mục tiêu, đổi mã: focus về nút cũ, rồi `draw` dựng lại cả trang, nên focus rơi về `body`. Người dùng bàn phím hoặc trình đọc màn hình mất chỗ. | Đọc mã. | Sau `draw`, đặt focus vào phần tử tương ứng, ví dụ nút "✓ Đã cổ vũ" của bạn đó hoặc `#nhMem`. |
| G-12 | Nhẹ (lệch đặc tả nhỏ) | `app.js` (`renderNhTab`, `v.ganDay.slice(0, 5)`) | Từ `cc1f6d0`, "Gần đây" chỉ hiện 5 dòng. Đặc tả §5 ghi tối đa 8. Có lẽ đổi theo góp ý của thầy (bớt chữ), nhưng chưa ghi vào đặc tả. | Đọc mã. | Ghi "5 dòng" vào đặc tả, hoặc trả về 8. |

## Chưa chắc / không tính là lỗi
- Đề thi nộp hai lần cùng lúc (bấm đúp, kiểm `att_` ngoài khóa) đã tạo 2 hàng `KetQua` từ trước Pha 13. Với lượt ≥ 3 (`HET_LUOT_DE`, `evs` rỗng, không đặt khóa `xpo_`), `bai` của mục tiêu tuần có thể bị đếm 2 lần. Lỗi có từ trước, hiếm gặp.
- Em đổi nhóm trong ngày, sau khi đã dùng 3 lượt cổ vũ ở nhóm cũ: thẻ Nhóm ghi "còn 3 lượt", vì `coVuCon` lọc theo nhóm. Máy chủ chặn đúng, em bấm thì nhận câu báo lỗi. Hiếm gặp.
- Thầy xếp tự động lấy tên nhóm theo thứ tự danh sách, không ngẫu nhiên. Không trái đặc tả.
- `nhNgay` so ngày theo giờ của máy em. Chỉ lệch khi máy không để giờ Việt Nam.

## Đề xuất thứ tự sửa
1. G-4: vài dòng, kèm e2e.
2. G-1 và G-2: cùng một ý, là lưu trạng thái đã tính hoặc đã đạt vào `Nhom`. Thêm ca vào TC-13.5 và TC-13.7. Tăng `APP_VERSION` lên 1.14.1.
3. G-3: gom ghi. Trước khi sửa, ghi lời dặn vào VIEC-GIAO-VIEN.
4. G-5 → G-12 theo thời gian còn lại.

## Đã sửa sau soát (11/12/2026)

| Mã | Đã sửa thế nào | Phép thử |
|---|---|---|
| G-1 | Thêm cột `doiNgay` "Ngày đổi thành viên" vào trang `Nhom`. Khi lập nhóm, em vào, em rời, thầy sửa nhóm hay xếp nhóm: chốt lửa theo nhóm cũ rồi ghi ngày đổi = hôm nay. `nhomLua_` chỉ tính từ ngày đổi trở đi. | TC-13.13 (học một mình 3 ngày rồi có bạn vào → lửa 1; lửa đã tắt, thầy thêm bạn đã học những ngày trước → vẫn 0) |
| G-2 | Nhóm đạt mục tiêu lần đầu thì ghi `dat` (ngày đạt) vào `mucTieu` của tuần đó, trong khóa. Việc ghi xảy ra khi bạn góp nộp bài, khi mở trang chủ, hoặc khi đổi thành viên. Từ đó trở đi, "đạt" được giữ nguyên; mỗi em chỉ cần có góp là nhận +30. Mục tiêu mặc định: nếu nhóm đã có tiến độ mà có bạn vào giữa tuần thì chốt n cũ, mức không tăng (đúng đặc tả §3). | TC-13.14, TC-13.14b, TC-13.14c |
| G-3 | `nhomGhiCot_`: ghi cột `nhom` của nhiều em trong một lần (hai lần `setValues` theo cột, một lần thêm hàng, một lần flush). Áp dụng cho xếp nhóm, sửa nhóm và xóa nhóm. | TC-13.10 (đạt như cũ) |
| G-4 | Trong `onKey`: bảng đã bị gỡ (đóng bằng nút Quay lại) thì gỡ trình nghe phím rồi thoát. | e2e "soát G-4" |
| G-5 | Hộp sửa nhóm bỏ qua lỗi "Không tìm thấy nhóm" khi máy chủ đã tự xóa nhóm. | đọc mã |
| G-6 | Máy chủ trả `mucTieu.n`. Nút chọn loại tính mức theo n đã chốt. | đọc mã |
| G-7 | `nhomDem_` chốt lửa nhóm ngay khi bài nộp làm nhóm có ngày đạt mới, không cần chờ ai mở thẻ Nhóm. | TC-13.15 |
| G-8 | Em bị khóa tài khoản vẫn giữ chỗ trong nhóm (`soCho`). Vào bằng mã báo "đủ 4"; thầy lưu nhóm thì báo số chỗ còn lại. Xóa nhóm thì bỏ nhóm cả cho em bị khóa. | TC-13.15 |
| G-9 | Dòng "Nhóm đạt mục tiêu tuần" lấy ngày đạt đã lưu. | TC-13.14 |
| G-10 | `coVuDon_`: trước mỗi lượt cổ vũ, nếu ở đầu trang `CoVu` có từ 20 hàng liền nhau cũ hơn 30 ngày thì xóa các hàng đó trong một lần. | TC-13.15 |
| G-11 | Thẻ Nhóm vẽ lại xong thì đưa focus về nút vừa bấm (chọn loại), về nút Cổ vũ kế tiếp, hoặc về thẻ đầu. | e2e "soát G-11" (2 kiểm tra) |
| G-12 | Thầy đã duyệt bản gọn, nên đặc tả §5 ghi lại là 5 dòng. | — |

Thầy chốt thêm (11/12/2026, "như em đề xuất"): bỏ dòng "X đã học hôm nay" khỏi mục Gần đây, vì ô của từng bạn đã cho biết điều này. Đặc tả §5 và e2e TC-13.22 đã được cập nhật theo.

Kết quả chạy lại: máy chủ Pha 13 đạt 22/22 ca; e2e Pha 13 đạt 44/44 (cả chế độ tương thích); các bộ kiểm thử cũ và e2e Pha 10, 11, 12, e2e.js đều đạt.
