# Pha 13 — Bạn đồng hành A: nhóm học

**Trạng thái: Đã duyệt 10/12/2026** (thiết kế `docs/spec/mau/pha-13.html` 8 màn + đặc tả này; Q1–Q8 theo đề xuất). Soạn 10/12/2026.
Nguồn: QUYET-DINH mục 4 "Game hóa — bổ sung (3)" (nhóm 2–4 bạn, tự lập bằng mã mời hoặc thầy xếp, lửa nhóm không đứt vì một bạn, mục tiêu tuần chung, nhóm không thấy điểm của nhau, thầy xem và đổi thành viên). Phần "phòng học chung, câu cả nhóm hay sai, hỏi đáp theo câu" là **Pha 16**.

## Tóm tắt cho giáo viên
- Em lập **nhóm học 2–4 bạn cùng lớp**: một bạn bấm "Tạo nhóm", chọn tên nhóm từ danh sách tên Vật lý, rồi gửi **mã mời 6 chữ** cho bạn (qua Zalo). Thầy cũng **xếp nhóm** được, kể cả bấm một nút để chia nhóm cho các em chưa có nhóm.
- **Lửa nhóm:** một ngày được tính là ngày nhóm giữ lửa khi **ít nhất một nửa số bạn** có ngày học (luật ngày học Pha 12). Lỡ 2 ngày vẫn giữ như chuỗi cá nhân. **Một bạn lỡ thì lửa nhóm không tắt.**
- **Mục tiêu tuần chung:** đầu tuần nhóm chọn 1 trong 3 loại: **ngày học**, **bài làm nghiêm túc**, **câu sửa trong Sổ tay**. Mức tự tính theo số bạn. Đạt thì **mỗi bạn có góp được +30 XP**.
- **Cổ vũ:** em bấm "Cổ vũ" một bạn, chọn 1 trong 4 câu có sẵn ("💪 Cố lên!", "🔥 Giữ lửa nhé!"…). **Không có chữ tự do, không có phòng chat.** Bạn thấy ở trang chủ.
- **Riêng tư:** bạn trong nhóm chỉ thấy tên gọi, nhân vật + cấp, **đã học hôm nay chưa** và số đóng góp cho mục tiêu tuần. **Không** thấy điểm, XP, chuỗi ngày hay câu sai của nhau. Thầy thấy tất cả các nhóm.
- **Trang chủ không thêm dòng nào** (đề xuất Q7): nhóm hiện ở ô thông báo có sẵn khi có bạn cổ vũ em hoặc nhóm đạt mục tiêu. Còn lại ở **Thành tích → Nhóm**.
- Hai công tắc: **Nhóm học** (mặc định bật, cần Thành tích bật) và **Cho em tự lập nhóm** (mặc định bật).
- Code.gs **1.14.0**. Thầy dán ở **đợt A**, ngay sau pha này (`docs/VIEC-GIAO-VIEN.md`).

## Khớp mục tiêu
| Mục tiêu | Khớp thế nào |
|---|---|
| M6 hứng thú, thói quen | Trực tiếp: học cùng bạn, lửa nhóm, cổ vũ. Lửa nhóm không tắt vì một bạn nên không có bạn nào bị đổ lỗi. |
| M1 làm đề tốt hơn | Lửa nhóm và mục tiêu "ngày học" / "bài làm" chỉ tính bài **nghiêm túc** (luật Pha 10, Pha 12). Muốn giữ lửa nhóm thì phải làm đề. |
| M3 khắc phục lỗi sai | Mục tiêu "câu sửa trong Sổ tay" đẩy cả nhóm sửa câu sai (đếm theo XP khắc phục Pha 10: câu lên màu thật). |
| M4 đánh giá, hỗ trợ | Thầy thấy nhóm nào đang tắt lửa, em nào chưa có nhóm, để xếp lại hoặc hỏi han. |
| M7 ôn cao điểm | Nhóm giữ nhịp học đều trong giai đoạn nước rút; ngày nghỉ chung của thầy áp cho cả lửa nhóm. |

Khớp 5/7 (M1, M3, M4, M6, M7). Không khớp trực tiếp M2, M5 (M5: giữ nguyên trang chủ gọn).

## Quyết định đã chốt
10/12/2026 giáo viên duyệt thiết kế + đặc tả, chốt Q1–Q8 theo đề xuất: (1) em tự lập nhóm bằng mã mời (cùng lớp) và thầy xếp/sửa, công tắc `NHOM_TU_LAP`; (2) tên nhóm chọn từ danh sách 30 tên Vật lý; (3) ngày giữ lửa nhóm khi ≥ một nửa số bạn học, lỡ 2 ngày vẫn giữ, nhóm không có thẻ, nhóm 1 bạn chưa có lửa; (4) mục tiêu tuần 3 loại, thưởng +30 XP mỗi bạn có góp, không thưởng thẻ; (5) bạn thấy tên, nhân vật + cấp, đã học hôm nay chưa, đóng góp tuần — không thấy điểm, XP, chuỗi cá nhân, câu sai; (6) cổ vũ 4 câu có sẵn, 3 lượt/ngày, mỗi bạn 1 lượt; (7) trang chủ cách A, không thêm dòng; (8) em đổi nhóm tối đa 1 lần/tuần, thầy không giới hạn. Code.gs 1.14.0, dán ở đợt A.

## Phạm vi
**Làm:** nhóm (tạo, vào bằng mã, rời, đổi mã), lửa nhóm, mục tiêu tuần + thưởng XP, cổ vũ, mục "Gần đây" của nhóm; thẻ **Nhóm** trong mục Thành tích; ô thông báo cổ vũ / đạt mục tiêu ở trang chủ; dòng nhóm ở trang kết quả; trang quản trị: phần **Nhóm học** trong tab Học sinh (xem, tạo, sửa, xóa, xếp tự động), 3 cài đặt.

**Không làm (pha sau hoặc hoãn):**
- Phòng học chung, câu cả nhóm hay sai, hỏi đáp theo câu, ảnh lời giải → **Pha 16**.
- Huy hiệu nhóm → Pha 14. Biệt danh trong nhóm → Pha 15 (pha này dùng tên gọi, vì nhóm là bạn cùng lớp đã biết nhau).
- Bảng xếp hạng nhóm, thi đua giữa các nhóm → để Pha 19 (Thử thách lớp) cân nhắc; pha này không xếp hạng.
- Chat, chữ tự do, gửi ảnh: không làm (an toàn; QUYET-DINH mục 4 đã chốt "không có phòng chat chung").

## Thiết kế kỹ thuật

### 1. Nhóm và thành viên
- Mỗi em **tối đa một nhóm**. Nhóm có **1–4 bạn**: nhóm 1 bạn là nhóm vừa tạo, đang chờ bạn vào, **chưa có lửa nhóm và mục tiêu tuần**.
- **Tạo nhóm** (học sinh, khi `NHOM_TU_LAP` bật): chọn tên trong `NHOM_TEN` (30 tên Vật lý, ví dụ Lực hấp dẫn, Photon, Lượng tử, Hạt nhân, Sóng dừng, Cảm ứng từ, Quang điện, Con lắc đơn…). Hai nhóm cùng lớp không trùng tên. Máy chủ sinh **mã mời 6 ký tự** (chữ in hoa + số, bỏ 0/O/1/I/L), không trùng.
- **Vào nhóm bằng mã:** chỉ khi em chưa có nhóm, nhóm chưa đủ 4 bạn và **cùng lớp** với nhóm. Sai mã tối đa 10 lần/giờ mỗi em (đệm `ScriptCache`).
- **Rời nhóm:** em tự rời được. Rời rồi vào nhóm khác tính chung: **tối đa 1 lần đổi mỗi tuần** (thứ Hai đến Chủ nhật, giờ VN), trừ khi thầy đổi. Nhóm còn 0 bạn thì tự xóa.
- **Đổi mã:** bạn bất kỳ trong nhóm, hoặc thầy, bấm "Đổi mã" khi mã đã lộ ra ngoài.
- **Thầy:** tạo nhóm (chọn tên, chọn em), đổi tên, thêm / chuyển / bỏ em, xóa nhóm, **xếp tự động** em chưa có nhóm của một lớp (trộn ngẫu nhiên, chia nhóm 3–4 bạn; còn dư thì chia đều để không có nhóm 1 bạn). Thầy xếp không bị giới hạn lớp và không tính vào giới hạn đổi nhóm của em.

### 2. Lửa nhóm
- **Ngày nhóm giữ lửa** = ngày (giờ VN) có **số bạn học ≥ ⌈n/2⌉**, với n = số bạn hiện tại của nhóm (n = 2 → 1 bạn; 3 → 2; 4 → 2). "Học" là ô `h` trong `lichHoc` của bạn đó (Pha 12). Ngày dùng thẻ giữ lửa cá nhân (`t`) **không** tính là học.
- **Chuỗi lửa nhóm** theo luật Pha 12: lỡ tối đa `CHUOI_LO` = 2 ngày liền vẫn giữ; từ ngày lỡ thứ 3 thì lửa nhóm tắt. **Nhóm không có thẻ giữ lửa.** Ngày nghỉ chung (`CHUOI_NGAY_NGHI`) không tính là lỡ.
- Tính **lười khi đọc**, từ `lichHoc` của các bạn hiện tại (42 ngày gần nhất) và hai ô lưu trong `Nhom` (`chuoi`, `ngayDat` = ngày đạt gần nhất đã tính, `chuoiMax`) để chuỗi dài hơn 42 ngày vẫn đúng. Đổi thành viên thì tính lại từ ngày đổi trở đi theo nhóm mới; các ngày trước giữ nguyên.
- Hôm nay chưa đủ bạn thì lửa nhóm chưa tăng nhưng chưa lỡ (như chuỗi cá nhân). Màn nhóm ghi "Hôm nay k/n bạn đã học — cần m bạn để giữ lửa nhóm".

### 3. Mục tiêu tuần
| Loại | Đếm gì | Mức (n bạn) |
|---|---|---|
| `NGAY` Ngày học (mặc định) | Ngày học của từng bạn trong tuần (ô `h`) | 3 × n |
| `BAI` Bài làm nghiêm túc | Bài thi / bài luyện **được XP** nộp đề / làm xong đề luyện (sự kiện `NOP` hoặc `LUYEN`: đúng từ 1/3, còn lượt XP; thầy chốt 11/12/2026, Code.gs 1.14.3), mỗi bài một lần | 4 × n |
| `SUA` Câu sửa trong Sổ tay | Câu được +XP khắc phục (Pha 10, câu lên màu thật) | 6 × n |
- **Tuần lập nhóm** (thầy chốt 11/12/2026, Code.gs 1.14.3): chỉ riêng tuần nhóm được lập, mức = ⌈mức cả tuần × số ngày còn lại / 7⌉ (tính cả ngày lập, ít nhất 1). Ví dụ lập thứ Sáu (còn 3/7 ngày), nhóm 3 bạn loại Ngày học: ⌈9 × 3/7⌉ = 4. Từ tuần sau tính đủ cả tuần. Máy chủ: `nhomNgayTinh_`, `nhomMuc_`; view trả `mucTieu.ngayTinh`, `mucTieu.mucTheo`; thẻ Nhóm ghi "Tuần đầu của nhóm: mức tính theo N ngày còn lại".
- **Mặc định** giữ `NGAY` (thầy chốt 11/12/2026); chỗ chọn loại có gợi ý "💡 Câu Sổ tay: cùng sửa câu sai — giúp lên điểm nhất".
- **Chọn:** từ thứ Hai, bạn nào mở thẻ Nhóm trước thì chọn; đổi được khi tiến độ còn 0. Không ai chọn thì dùng `NGAY`. n chốt lúc chọn; bạn vào giữa tuần (nhóm đã có tiến độ) thì mức không tăng. Nhóm đã đạt thì ghi ngày đạt vào `mucTieu`, nên bạn rời hoặc bạn vào sau đó không làm mất "đạt" (soát G-2).
- **Đổi thành viên:** ghi `doiNgay` (cột "Ngày đổi thành viên" của `Nhom`); lửa nhóm chốt theo nhóm cũ tới lúc đổi, từ ngày đổi tính theo nhóm mới (soát G-1). Em bị khóa tài khoản vẫn giữ chỗ trong 4 chỗ. Đổi thành viên thì mục tiêu tuần trước của nhóm được khép (đã đạt thì giữ, chưa đạt thì thôi): bạn mới mang số tuần trước sang không làm nhóm "đạt" lùi (kiểm thử N-KT1).
- **Đếm:** mỗi em có bộ đếm tuần `tuanNhom` `{tuan, ngay, bai, sua, d, dBai, dSua}` (d… = hôm nay, cho mục "Gần đây"), cập nhật **trong cùng khóa và cùng lần ghi** của `xpAward_` (như nhiệm vụ Pha 11). Đếm cả khi em chưa có nhóm (vào nhóm giữa tuần thì mang số của tuần theo). Tiến độ nhóm = tổng bộ đếm tuần của các bạn hiện tại.
- **Thưởng:** nhóm đạt mức thì **mỗi bạn có đóng góp ≥ 1** được **`NHOM_XP_TUAN` = 30 XP** (sự kiện `NHOM_TUAN`, ngoài trần ngày như XP nhiệm vụ). Nhận **lười**: lần đầu em mở web (`xpSummary_`) hoặc nộp bài sau khi nhóm đạt, trong khóa, khóa chống trùng `nhom_<tuần>`; nhận được tới hết tuần sau. Bạn không góp gì thì không được (chống "ăn theo"). Bạn có góp nhưng rời nhóm trước khi nhận thì không được (thầy chốt 11/12/2026).

### 4. Cổ vũ
- 4 loại có sẵn: `COLEN` "💪 Cố lên!", `GIULUA` "🔥 Giữ lửa nhé!", `LAMDE` "📝 Làm đề nhanh đi", `HOCCUNG` "🤝 Học cùng nhau nha". Không chữ tự do.
- Giới hạn: mỗi em **3 lượt/ngày**, mỗi bạn nhận **1 lượt từ một người/ngày**; chỉ cổ vũ bạn cùng nhóm.
- Bạn nhận thấy ở **ô thông báo trang chủ** (một ô; thứ tự ưu tiên: lời nhắc của thầy → cổ vũ → ngày cuối giữ lửa nhóm → nhóm đạt mục tiêu tuần → lửa đã tắt). Nhiều lượt chưa xem gộp: "Lan và Hùng cổ vũ em". Bấm × là đã xem.

### 5. Mục "Gần đây" của nhóm
Tối đa 5 dòng (thầy duyệt bản gọn 10/12/2026), 7 ngày gần nhất, dựng khi đọc: bạn sửa k câu trong Sổ tay hôm nay (`dSua`); cổ vũ trong nhóm; mốc nhóm (lửa nhóm 3/7/14/30 ngày, đạt mục tiêu tuần). **Không** có điểm, XP, tên đề, câu sai. Không có dòng "bạn đã học hôm nay" (thầy chốt 11/12/2026: ô của từng bạn đã cho biết).

### 6. Dữ liệu
- Trang mới **`Nhom`**: `id` · `ten` · `lop` · `ma` (mã mời) · `taoLuc` · `taoBoi` (mã HS hoặc `GV`) · `chuoi` · `chuoiMax` · `ngayDat` · `mucTieu` (JSON `{tuan, loai, muc, n}`) · `capNhat`.
- Trang mới **`CoVu`**: `id` · `luc` · `tu` · `den` · `nhom` · `loai` · `daXem`.
- `ThanhTich` thêm 3 cột cuối: `nhom` (Mã nhóm) · `nhomDoi` (Tuần đổi nhóm gần nhất) · `tuanNhom` (Đếm tuần, JSON). Thưởng tuần dùng khóa chống trùng `once` sẵn có của `xpAward_`.
- Cài đặt mới: `CHO_NHOM` (CO), `NHOM_TU_LAP` (CO), `NHOM_XP_TUAN` (30).
- Không thêm cột hay cài đặt cho 4 điểm thầy chốt 11/12/2026 (Code.gs 1.14.3): `nhomTomTat_` trả thêm `nhom.cuoi` = hôm nay khi hôm nay là ngày cuối giữ lửa, nhóm còn lửa và chưa đủ bạn học → ô trang chủ "🔥 Nhóm X: hôm nay là ngày cuối giữ lửa" kèm nút Làm đề nhanh; nút × nhớ theo ngày (khóa `nhCuoiKey` ở trình duyệt).
- Cả hai trang mới nằm trong `OPTIONAL_SHEETS` (Sheet cũ thiếu trang vẫn chạy; `setup` tạo).

### 7. Máy chủ (Code.gs; `FEATURES` thêm `"nhom"`)
- Học sinh: `nhomCuaEm` (thẻ Nhóm: nhóm, bạn, lửa, mục tiêu, gần đây, mã mời, `tenConTrong`), `nhomTao {ten}`, `nhomVao {ma}`, `nhomRoi`, `nhomDoiMa`, `nhomMucTieu {loai}`, `nhomCoVu {den, loai}`, `coVuDaXem {ids}`.
- `xpSummary_` (trang chủ) thêm `nhom: {ten, homNay, can, n}` và `coVu` (chưa xem), `nhomThuong` khi vừa nhận thưởng — trong try, lỗi không làm hỏng trang chủ.
- `xpAward_`: cập nhật `tuanNhom` (cùng lần ghi), trả `nhom: {ten, homNay, n, tienDo, muc, loai}` khi bài là ngày học đầu tiên trong ngày hoặc làm tiến độ tăng.
- Giáo viên: `adminNhomList {lop}`, `adminNhomLuu {id?, ten, lop, ids}`, `adminNhomXoa {id}`, `adminNhomXep {lop}`, `adminNhomDoiMa {id}`. Không trả PIN, email.
- Mọi lệnh học sinh: `CHO_NHOM` và `CHO_THANH_TICH` phải bật; tạo / vào bằng mã cần `NHOM_TU_LAP`. Ghi trong `withLock_`.
- `FEATURE_OF` (common.js) map các lệnh trên → `'nhom'`.

### 8. Giao diện học sinh (màn 1–6)
1. **Trang chủ:** không thêm dòng (Cách A). Ô thông báo cổ vũ: "💪 Lan cổ vũ em: "Cố lên!" — Nhóm Lực hấp dẫn hôm nay 3/4 bạn đã học" + nút **Làm đề nhanh →** + ×.
2. **Thành tích → Nhóm** (tab thứ 4) khi chưa có nhóm: giới thiệu 3 dòng, nút **Tạo nhóm mới** / **Vào nhóm bằng mã**. `NHOM_TU_LAP` tắt: "Thầy sẽ xếp nhóm cho em".
3. **Tạo nhóm:** lưới tên (tên đã có nhóm cùng lớp bị mờ), xong hiện mã mời + **Chép mã**.
4. **Nhóm của em:** vòng tròn "N ngày lửa nhóm", "Hôm nay k/n bạn đã học — cần m bạn"; danh sách bạn (nhân vật, cấp, "✓ Đã học" / "Chưa học", nút **Cổ vũ**); thẻ mục tiêu tuần (thanh tiến độ, đóng góp từng bạn, chọn loại khi còn 0); "Gần đây"; mã mời, **Rời nhóm** (hỏi lại trước khi rời).
5. **Bảng cổ vũ:** 4 nút lớn (≥ 44 px), dòng giới hạn lượt.
6. **Trang kết quả:** trong ô XP, sau dòng chuỗi: "👥 Nhóm Lực hấp dẫn: 4/4 bạn đã học hôm nay!" + tiến độ mục tiêu; khi vừa đạt: "🎯 Nhóm đạt mục tiêu tuần … +30 XP".
- Không có nhóm hoặc công tắc tắt: không hiện gì ở trang chủ và trang kết quả.

### 9. Giao diện giáo viên (màn 7–8)
7. **Học sinh → Nhóm học:** chọn lớp; mỗi nhóm một thẻ (tên, số bạn, lửa nhóm, hôm nay k/n, mục tiêu tuần, tên các em); khung "Chưa có nhóm (k em)"; nút **＋ Tạo nhóm**, **Xếp nhóm cho k em chưa có nhóm**.
8. **Sửa nhóm** (hộp): đổi tên, mỗi em "Giữ / Chuyển sang nhóm… / Bỏ khỏi nhóm", thêm em chưa có nhóm, **Đổi mã**, **Xóa nhóm**. **Cài đặt → Nhóm học:** 2 công tắc + XP thưởng tuần.

### 10. Tương thích
- Máy chủ cũ (không có feature `nhom`): không hiện tab Nhóm, không gọi lệnh mới.
- Tắt `CHO_NHOM`: em không thấy nhóm; nhóm, thành viên, bộ đếm tuần vẫn giữ; lửa nhóm vẫn tính được khi bật lại (tính từ `lichHoc`).
- Không tính lùi trước ngày dán bản mới: lửa nhóm bắt đầu từ ngày nhóm được lập.

### 11. Việc giáo viên cần làm (ghi vào `docs/VIEC-GIAO-VIEN.md`, đợt A)
Dán Code.gs bản cuối đợt A, chạy `setup` (thêm trang `Nhom`, `CoVu`, 3 cột cuối `ThanhTich`, 3 cài đặt), triển khai Phiên bản mới. Nếu muốn chỉ thầy xếp nhóm: tắt "Cho em tự lập nhóm" trước khi báo học sinh.

## Câu hỏi cho giáo viên
- **Q1. Ai lập nhóm?** **Đề xuất:** cả hai — em tự lập bằng mã mời (chỉ bạn cùng lớp) **và** thầy xếp / sửa; công tắc "Cho em tự lập nhóm" để thầy tắt khi muốn tự xếp hết.
- **Q2. Tên nhóm:** **Đề xuất:** chọn từ danh sách 30 tên Vật lý, không gõ tự do (chưa có bộ lọc từ cấm tới Pha 15; tránh tên không hay). Thầy đổi được.
- **Q3. Lửa nhóm:** **Đề xuất:** ngày giữ lửa khi ≥ một nửa số bạn học (2 bạn: 1; 3–4 bạn: 2); lỡ 2 ngày vẫn giữ; nhóm không có thẻ giữ lửa; nhóm 1 bạn chưa có lửa.
- **Q4. Mục tiêu tuần và thưởng:** **Đề xuất:** nhóm chọn 1 trong 3 loại (ngày học 3/bạn · bài nghiêm túc 4/bạn · câu sửa Sổ tay 6/bạn); đạt thì mỗi bạn **có góp** +30 XP (ngoài trần ngày). **Không** thưởng thẻ giữ lửa (giữ thẻ hiếm; thẻ thưởng để Pha 17 "Bứt phá"). Thầy muốn thưởng thẻ thay XP không?
- **Q5. Bạn trong nhóm thấy gì về nhau?** **Đề xuất:** tên gọi, nhân vật + cấp, đã học hôm nay chưa, đóng góp mục tiêu tuần. **Không** thấy điểm, XP, chuỗi ngày cá nhân (giữ lời Pha 12 "chỉ em và thầy thấy chuỗi"), câu sai.
- **Q6. Cổ vũ:** **Đề xuất:** 4 câu có sẵn, không chữ tự do; 3 lượt/ngày, mỗi bạn 1 lượt từ một người/ngày.
- **Q7. Trang chủ:** **Đề xuất Cách A** — không thêm dòng; nhóm chỉ hiện ở ô thông báo khi có cổ vũ / đạt mục tiêu (nút làm bài vẫn ở màn hình đầu, hiện 833/844 px). Cách B thêm một dòng nhóm trong ô nhân vật (cao thêm ~28 px, nút làm bài có thể rơi khỏi màn hình đầu trên máy nhỏ).
- **Q8. Rời / đổi nhóm:** **Đề xuất:** em tự rời được, đổi nhóm tối đa 1 lần/tuần; nhóm hết bạn thì tự xóa; thầy đổi không giới hạn.

## Kiểm thử
### Máy chủ (`tests/pha13.test.js`)
- **TC-13.1** Tạo nhóm: tên ngoài danh sách → lỗi; trùng tên cùng lớp → lỗi; mã 6 ký tự không có 0/O/1/I/L, không trùng; em đã có nhóm → lỗi; `NHOM_TU_LAP` tắt → lỗi.
- **TC-13.2** Vào bằng mã: đúng → vào; khác lớp → lỗi; nhóm đủ 4 → lỗi; sai 10 lần trong giờ → khóa; em đã có nhóm → lỗi.
- **TC-13.3** Rời / đổi: rời rồi vào nhóm khác cùng tuần → lần đổi thứ 2 lỗi; tuần sau được; nhóm 0 bạn tự xóa; thầy chuyển em không tính giới hạn.
- **TC-13.4** Lửa nhóm 4 bạn: 2 bạn học → ngày đạt; 1 bạn học → không đạt; lỡ 2 ngày giữ, ngày 3 tắt; ngày nghỉ chung bỏ qua; ngày `t` không tính; nhóm 1 bạn không có lửa; chuỗi > 42 ngày vẫn đúng nhờ `chuoi`/`ngayDat`.
- **TC-13.5** Đổi thành viên giữa chừng: ngày trước giữ nguyên, ngày sau tính theo nhóm mới.
- **TC-13.6** Mục tiêu tuần: chọn loại khi tiến độ 0, đổi sau khi > 0 → lỗi; mặc định `NGAY`; mức = hệ số × n lúc chọn; đếm `bai` chỉ bài `hoc`, `sua` theo sự kiện KHAC_PHUC, `ngay` một lần mỗi ngày; bộ đếm sang tuần mới về 0.
- **TC-13.7** Thưởng tuần: đạt → bạn có góp +30 (ngoài trần, kể cả đã chạm trần ngày), bạn góp 0 không có; nhận một lần (gọi 2 lần, 2 tab); nhận được tới hết tuần sau.
- **TC-13.8** Cổ vũ: loại sai → lỗi; khác nhóm → lỗi; lượt thứ 4 trong ngày → lỗi; cùng bạn lần 2 trong ngày → lỗi; `coVuDaXem` chỉ ẩn cổ vũ gửi cho chính em.
- **TC-13.9** Riêng tư: `nhomCuaEm` không có điểm, XP, chuỗi cá nhân, câu sai, PIN, email của bạn (kiểm cả JSON trả về).
- **TC-13.10** Giáo viên: tạo, sửa, chuyển, xóa; xếp tự động 11 em → nhóm 4-4-3, 5 em → 3-2 (không có nhóm 1 bạn); học sinh gọi lệnh giáo viên → lỗi quyền.
- **TC-13.11** Công tắc: `CHO_NHOM` tắt → lệnh học sinh lỗi, `xpSummary_` không có `nhom`; Sheet cũ thiếu trang `Nhom`/`CoVu`, thiếu cột → vẫn chạy, `setup` thêm đủ.
- **TC-13.12** `xpAward_` một lần ghi `ThanhTich` (đếm số lần ghi như Pha 11), lỗi phần nhóm không chặn cộng XP / chuỗi.

### Giao diện (`tests/pha13.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- **TC-13.20** Trang chủ không cao thêm khi có nhóm; nút làm bài vẫn ≤ 844 px; ô cổ vũ hiện, × → mất, tải lại không hiện.
- **TC-13.21** Tạo nhóm → mã → em thứ hai vào bằng mã → cả hai thấy nhau; chép mã.
- **TC-13.22** Thẻ Nhóm: lửa nhóm, k/n hôm nay, mục tiêu, gần đây; không có chữ số điểm của bạn.
- **TC-13.23** Cổ vũ: bảng 4 nút, gửi → bạn thấy ở trang chủ; hết lượt → nút mờ, lời giải thích.
- **TC-13.24** Trang kết quả: dòng nhóm sau dòng chuỗi; khi đạt mục tiêu có dòng +30 XP.
- **TC-13.25** Giáo viên: Học sinh → Nhóm học, xếp tự động, sửa nhóm, cài đặt.
- **TC-13.26** Máy chủ cũ 1.8.0: không có tab Nhóm, không lỗi.

## Thứ tự làm
1. Máy chủ: trang tính, cột, cài đặt; nhóm / mã / rời; lửa nhóm; mục tiêu + thưởng; cổ vũ; lệnh giáo viên; TC-13.1 → 13.12.
2. Giao diện học sinh: tab Nhóm, tạo / vào / rời, cổ vũ, ô thông báo, dòng kết quả.
3. Giao diện giáo viên: Nhóm học, sửa, xếp, cài đặt.
4. E2E, ảnh, soát code, kiểm thử độc lập, khách hàng, báo cáo. Sau pha này: **đợt A** — thầy dán Code.gs.
