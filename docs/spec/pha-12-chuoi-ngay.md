# Pha 12 — Chuỗi ngày học + danh sách Cần nhắc

**Trạng thái: Đã duyệt 10/12/2026** (thiết kế `docs/spec/mau/pha-12.html` 7 màn + đặc tả này; Q1–Q8 theo đề xuất). Soạn 09/12/2026.

## Tóm tắt cho giáo viên
- **Chuỗi ngày** đếm số **ngày học** liên tiếp của em. Ngày học là ngày em **nộp ít nhất một bài làm nghiêm túc** (đề thi hoặc đề luyện, làm ≥ nửa số câu và ≥ 1/3 thời gian — đúng điều kiện nhận XP của Pha 10). Chỉ đăng nhập thì **không** tính.
- Luật mềm, không gây áp lực: lỡ **1–2 ngày** liền thì chuỗi **đứng yên**, không mất. Từ ngày lỡ thứ 3, web **tự dùng thẻ giữ lửa** 🧊 (mỗi thứ Hai được 1 thẻ, giữ tối đa 2). Hết thẻ mà vẫn lỡ thì **lửa tắt** (chuỗi về 0), kỷ lục vẫn giữ. **Không trừ XP**.
- Thầy đặt **ngày nghỉ chung** (Tết, nghỉ lễ): những ngày đó không tính là lỡ cho mọi em.
- Học sinh thấy: viên **"🔥 9 ngày"** ở góc ô nhân vật trang chủ (ô **không cao thêm**), một dòng chuỗi ở trang kết quả của bài đầu tiên trong ngày, và thẻ **Chuỗi ngày** trong mục Thành tích (lịch 4 tuần, kỷ lục, số thẻ). **Không có bảng xếp hạng chuỗi**: chỉ em và thầy thấy chuỗi của em.
- Thầy thấy danh sách **"⚠️ Cần nhắc"** ở trang Tổng quan: em **chưa học từ 3 ngày**, em **XP tuần trước dưới 50**, em **vừa tắt lửa sau chuỗi từ 5 ngày trở lên**. Thầy chọn các em rồi **gửi lời nhắc trên web** (em thấy ở trang chủ lần vào tới) hoặc **chép lời nhắc** để gửi riêng qua Zalo.
- Mọi thứ phía học sinh nằm sau công tắc **`CHO_THANH_TICH`** (Pha 10). Công tắc tắt thì chuỗi vẫn được tính âm thầm, như XP.
- Code.gs tăng số phụ (dự kiến **1.13.0** nếu Pha 11 dùng 1.12.0). Thầy dán chung ở **đợt A** (sau Pha 13).

## Khớp mục tiêu
| Mục tiêu | Khớp thế nào |
|---|---|
| M6 hứng thú, thói quen | Trực tiếp: chuỗi ngày học là công cụ giữ thói quen mỗi ngày; luật mềm (2 ngày lỡ + thẻ) để em không bỏ cuộc vì lỡ một hôm. |
| M1 làm đề tốt hơn | Ngày học chỉ tính khi **làm đề nghiêm túc** (không tính đăng nhập, không tính bấm nộp đề trống). Muốn giữ chuỗi thì phải luyện đề. |
| M4 đánh giá, hỗ trợ | Trực tiếp: danh sách Cần nhắc cho thầy thấy sớm em nào đang bỏ luyện, để hỏi han, hỗ trợ kịp. |
| M7 ôn cao điểm | Chuỗi đều đặn trong giai đoạn nước rút; thầy đặt ngày nghỉ chung cho các đợt thi học kỳ/Tết để không em nào bị "phạt". |
| M5 dễ dùng | Trang chủ chỉ thêm một viên nhỏ trong ô có sẵn; lịch và luật nằm ở mục Thành tích. |

Khớp 5/7 (M1, M4, M5, M6, M7). Không khớp trực tiếp M2, M3.

## Quyết định đã chốt
10/12/2026 giáo viên duyệt thiết kế + đặc tả, chốt Q1–Q8 theo đề xuất:
1. (Q1) Lỡ **2 ngày** liền vẫn giữ chuỗi; từ ngày lỡ thứ 3 tự dùng thẻ giữ lửa; **1 thẻ mỗi thứ Hai, giữ tối đa 2**; **không trừ XP**.
2. (Q2) Chỉ phân loại lỗi / ghi chú Sổ tay **không** tính ngày học; sửa câu qua đề khắc phục (một bài nộp) thì tính.
3. (Q3) Nhiệm vụ ngày (Pha 11) không có luật riêng: nhiệm vụ kèm bài nộp nghiêm túc tự tính qua bài nộp đó. **Không** thưởng thẻ giữ lửa cho nhiệm vụ (Pha 11 không thêm). Ô trên trang chủ: ô nhân vật (viên 🔥, dòng nhiệm vụ Pha 11 nằm trong ô) → ô thống kê.
4. (Q4) Không có nút "xin bận" / "ngày lười".
5. (Q5) Danh sách Cần nhắc dùng được cả khi `CHO_THANH_TICH` tắt; chỉ nút "Gửi trên web" cần công tắc bật.
6. (Q6) Kênh nhắc: "Gửi trên web" + "Chép để gửi Zalo" từng em. Không email tự động, không nhắn phụ huynh, không thêm cột liên hệ.
7. (Q7) Ngưỡng Cần nhắc: chưa học 3 ngày · XP tuần trước < 50 · vừa khép chuỗi ≥ 5 ngày; chỉnh trong Cài đặt. Tiêu chí điểm giảm để pha sau.
8. (Q8) Lời nhắc mẫu xưng "thầy"; ai dùng thì sửa trong hộp trước khi gửi (không thêm cài đặt xưng hô).
Code.gs **1.13.0** (Pha 11 đã dùng tới 1.12.3), dán ở đợt A.

9. (10/12/2026) Thầy đổi tên: chữ hiển thị "chuỗi đã khép" → **"lửa đã tắt"** ("Ngọn lửa N ngày đã tắt", "🔥 Nhóm lửa lại", "Vừa tắt lửa N ngày"). Tên trong code (`khep`, `KHEP`) giữ nguyên. Code.gs 1.13.2.
10. (10/12/2026) Thầy chốt sau báo cáo pha: (a) bài luyện đúng < 1/3 chỉ tính ngày học khi làm ≥ 80% số câu và ≥ 1/2 thời gian (`chuoiHocLuyen_`, trả `chuoiKhong {cau, phut}` để trang kết quả ghi lý do); đề thi giữ luật cũ; (b) "N ngày chưa học" đếm tới hôm qua; (c) em đã học lại thì rời Cần nhắc "vừa tắt lửa"; (d) ô "lửa đã tắt" ở lại tới khi bấm × hoặc học lại; (e) bài luyện chưa nghiêm túc / đúng < 1/3 không có câu thoại khen. Code.gs 1.13.3.
11. (24/12/2026) Thầy chốt sau báo cáo Pha 20: ngày học cần **đúng ít nhất 1 câu**, cả đề thi lẫn bài luyện. Code.gs 1.22.0, chi tiết ở `pha-20-don-giao-dien.md` mục D4.

## Phạm vi
**Làm:**
- Máy chủ: tính chuỗi khi có bài nghiêm túc; thẻ giữ lửa tự dùng; ngày nghỉ chung; trạng thái chuỗi trong `bootstrap`/`xpMe`; dòng chuỗi trong kết quả bài vừa nộp; danh sách Cần nhắc; gửi lời nhắc trên web; trang tính `LoiNhac`; cột mới ở cuối `ThanhTich`; 4 cài đặt mới.
- Học sinh: viên 🔥 ở ô nhân vật; dòng chuỗi ở trang kết quả; ô "chuỗi đã khép lại" (một lần); ô "Lời nhắc của thầy"; thẻ **Chuỗi ngày** ở mục Thành tích.
- Giáo viên: khung Cần nhắc ở Tổng quan (lọc lớp, chọn em, gửi/chép lời nhắc, hộp xem nhanh từng em); khung Chuỗi ngày + Cần nhắc ở Cài đặt.

**Không làm (pha sau hoặc hoãn):**
- Bảng xếp hạng chuỗi (dễ gây so bì; QUYET-DINH mục 4 chỉ cho xếp hạng ở đề Thi đua, Pha 15).
- Huy hiệu chuỗi 3/7/14/30 ngày → Pha 14. Thẻ giữ lửa thưởng "Bứt phá" → Pha 17 (dùng lại cột `theGiu` của pha này). Lửa nhóm → Pha 13.
- "Ngày lười", "xin bận" do học sinh tự bấm như web thói quen: không làm (xem Q4).
- Trừ XP khi lỡ ngày như web thói quen: không làm (gây áp lực, trái tinh thần "XP chỉ để khuyến khích").
- Gửi email, tin nhắn Zalo tự động: không làm (xem Q6).
- Câu thoại riêng cho chuỗi trong `LoiThoai`: hoãn (trang kết quả đã có một câu thoại của nhân vật, thêm nữa sẽ rối).

## Thiết kế kỹ thuật

### 1. Ngày học
- **Ngày học** = ngày (giờ Việt Nam, `TZ`, theo **lúc nộp**, hàm `dayOf_`) em có ít nhất một trong:
  - nộp **đề thi** đạt điều kiện nghiêm túc (`xpSerious_` trả `''`), **kể cả lượt 3 trở đi** của cùng đề (không còn XP nhưng vẫn là học thật);
  - nộp **đề luyện / đề nhanh / đề khắc phục** đạt điều kiện nghiêm túc, **kể cả** khi đã hết 5 lượt XP luyện của ngày, **kể cả** khi đã chạm trần XP ngày.
- **Không tính:** đăng nhập, mở đề, xem lại bài, bài không nghiêm túc, chỉ phân loại lỗi/ghi chú Sổ tay (`GHI_CHU`; xem Q2), sự kiện nhiệm vụ ngày Pha 11 không kèm bài nộp (xem Q3).
- Cài đặt: trong `xpForExam_` và `xpForPractice_`, đặt `hoc = (lyDo === '' || lyDo === 'HET_LUOT_DE')` và truyền `opts.hoc = true` vào `xpAward_`. `xpAward_` cập nhật chuỗi **trong cùng khóa** và cùng lần ghi hàng `ThanhTich` (không thêm lần ghi Sheet).
- **Đổi sau soát code (thầy chốt 10/12, quyết định 10):** đề luyện/nhanh/khắc phục làm đủ nửa số câu và 1/3 thời gian nhưng **đúng dưới 1/3** (lý do `IT_DUNG`, không có XP) **vẫn tính ngày học** (`hoc = xpSerious_(...) === ''`). Lý do: em đã làm thật, chỉ làm sai nhiều — đúng lúc cần giữ em ở lại.
- Khóa chống trùng `xpo_<mã lượt>` của Pha 10 áp luôn cho chuỗi; dù vậy cập nhật chuỗi tự an toàn khi gọi hai lần trong ngày (ngày đã học thì không đổi gì).

### 2. Luật chuỗi
Hằng số trong Code.gs: `CHUOI_LO = 2` (số ngày lỡ liền vẫn giữ, không dùng thẻ), `CHUOI_THE_TUAN = 1`, `CHUOI_THE_TOI_DA = 2`.

- `chuoi` = số **ngày học** trong chuỗi hiện tại (ngày lỡ và ngày dùng thẻ **không** cộng vào số). Hiển thị "🔥 9 ngày".
- `lo` = số ngày **không học** từ sau `ngayHoc` (ngày học cuối) tới **hôm qua**, **bỏ qua ngày nghỉ chung**.
- **Phát thẻ:** mỗi lần đọc/ghi trạng thái, nếu `tuanThe` khác tuần này: `theGiu = min(2, theGiu + số thứ Hai đã qua kể từ tuanThe)`; `tuanThe` rỗng (lần đầu) → `theGiu = 1`. Đặt `tuanThe` = tuần này (thứ Hai, `xpWeek_`).
- **Khi em có ngày học mới (hôm nay chưa học):**
  1. `ngayHoc` rỗng → `chuoi = 1`.
  2. `lo ≤ 2` → `chuoi + 1`.
  3. `lo > 2` và `lo − 2 ≤ theGiu` → dùng `lo − 2` thẻ (`theGiu −= lo − 2`), các ngày lỡ thứ 3 trở đi ghi `t` trong lịch, `chuoi + 1`.
  4. Còn lại → chuỗi khép: `chuoiMat = {so: chuoi cũ, ngay: ngày lỡ thứ (3 + theGiu)}`, `theGiu` giữ nguyên, `chuoi = 1`.
  5. `chuoiMax = max(chuoiMax, chuoi)`; `ngayHoc = hôm nay`; lịch ghi `h` cho hôm nay.
- **Khi chỉ đọc** (trang chủ, Thành tích, danh sách giáo viên): không ghi Sheet, tính trạng thái hiện thời:
  - `lo ≤ 2 + theGiu` → **còn cháy**. Số thẻ hiển thị = `theGiu − max(0, lo − 2)`.
  - `lo = 2 + theGiu` và hôm nay chưa học → **hôm nay là ngày cuối** (viên vàng "🔥 9 · học hôm nay để giữ").
  - `lo > 2 + theGiu` → **đã khép** (viên "🔥 Bắt đầu lại", số chuỗi hiển thị 0, ô "Chuỗi N ngày đã khép lại" một lần).
- Ví dụ (trang mẫu, màn 4): học 27, 28/11; lỡ 29; học 30/11, 1, 2/12; lỡ 3, 4; lỡ 5 → dùng 1 thẻ; học 6, 7, 8, 9 → chuỗi **9 ngày**, kỷ lục 12, còn 1 thẻ.
- Lỡ 4 ngày liền khi có 2 thẻ vẫn giữ; lỡ 5 ngày liền là khép. Một tuần chỉ cần học 3 ngày cách đều là chuỗi không bao giờ khép (Q1).

### 3. Ngày nghỉ chung
- Cài đặt `CHUOI_NGAY_NGHI` (CaiDat, `EDITABLE_SETTINGS`): danh sách ngày dạng thầy quen gõ, cách nhau dấu phẩy, khoảng ngày dùng gạch nối: `20/11/2026, 05/02/2027-12/02/2027`. Ô trống = không có.
- Máy chủ đọc thành tập ngày `yyyy-MM-dd`; dòng sai định dạng bị bỏ qua (không báo lỗi cho học sinh), trang Cài đặt báo "Không hiểu: …" khi lưu.
- Ngày nghỉ chung: không tính vào `lo`, không dùng thẻ; em vẫn học được và vẫn cộng chuỗi nếu học. Lịch tô sọc.
- Thầy thêm ngày nghỉ **đã qua** thì cũng có tác dụng ngay (chuỗi đang cháy được tính lại cho đúng). Chuỗi đã khép và đã ghi `chuoiMat` thì không mở lại.

### 4. Dữ liệu
**`ThanhTich`** — thêm cột **ở cuối** (sau `capNhat`), khai báo trong `SCHEMA` để `headerOf_()` tự thêm; hàng cũ thiếu cột đọc thành rỗng/0:
`chuoi` (Chuỗi hiện tại) · `chuoiMax` (Kỷ lục) · `ngayHoc` (Ngày học cuối, `yyyy-MM-dd`) · `lichHoc` (Lịch JSON `{"2026-12-09":"h","2026-12-05":"t"}`, chỉ giữ 42 ngày gần nhất) · `theGiu` (Thẻ giữ lửa còn) · `tuanThe` (Tuần đã phát thẻ) · `chuoiMat` (Chuỗi vừa khép, JSON `{so, ngay}`).

**`LoiNhac`** (trang tính mới, `OPTIONAL_SHEETS`, `setup()` tạo, tự tạo khi ghi lần đầu) — chỉ ghi thêm, trừ cột `daXem`:
`luc` (Lúc gửi) · `studentId` (Mã HS) · `lyDo` (Mã lý do, vd `VANG,KHEP`) · `noiDung` (Lời nhắc, đã thay `{ten}`) · `kenh` (`WEB` / `CHEP`) · `daXem` (Lúc em bấm ×).
Không chứa email, PIN, tên giáo viên.

**`CaiDat`** — thêm vào `EDITABLE_SETTINGS`:
| Khóa | Mặc định | Ý nghĩa |
|---|---|---|
| `CHUOI_NGAY_NGHI` | (trống) | Ngày nghỉ chung, §3 |
| `NHAC_SAU_NGAY` | 3 | Chưa học từ ≥ N ngày thì vào Cần nhắc (2–14) |
| `NHAC_XP_TUAN` | 50 | XP tuần trước dưới mức này thì vào Cần nhắc (0 = tắt tiêu chí) |
| `NHAC_MAT_CHUOI` | 5 | Chuỗi vừa khép (trong 7 ngày) dài ≥ N ngày thì vào Cần nhắc |
Giá trị không hợp lệ thì dùng mặc định.

### 5. Danh sách Cần nhắc (giáo viên)
Mỗi em đang học (`activeStudents_`) của lớp được chọn có thể có một hoặc nhiều lý do:
| Mã | Nhãn | Điều kiện |
|---|---|---|
| `VANG` | "6 ngày chưa học" | Số ngày từ `ngayHoc` tới hôm nay (bỏ ngày nghỉ chung) ≥ `NHAC_SAU_NGAY`. Em chưa có `ngayHoc` thì lấy ngày nộp bài gần nhất trong `KetQua`/`KetQuaLuyenTap`; không có bài nào → nhãn "Chưa làm bài nào". |
| `XP_THAP` | "Tuần trước 30 XP" | `xpTuanTruoc < NHAC_XP_TUAN`. Chỉ xét khi XP đã chạy trọn tuần trước (ngày bắt đầu tính XP, lưu ở `ScriptProperties` `THANH_TICH_TU` lần đầu `xpAward_` chạy, ≤ thứ Hai tuần trước) — tránh tuần đầu cả lớp đều "0 XP". |
| `KHEP` | "Vừa khép chuỗi 11 ngày" | Chuỗi khép trong 7 ngày qua (tính lười §2) và dài ≥ `NHAC_MAT_CHUOI`. |

**Đổi sau soát code (thầy chốt 10/12, quyết định 10):** (a) `VANG` đếm **số ngày đã qua không học, tới hết hôm qua** (hôm nay em còn kịp học): em học lần cuối cách đây 6 ngày → "5 ngày chưa học"; (b) `KHEP` chỉ hiện khi chuỗi **vẫn đang khép** — em đã học lại (bắt đầu chuỗi mới) thì không còn vào Cần nhắc vì "vừa khép chuỗi".
- Sắp xếp: `VANG` lâu nhất trước, rồi `KHEP`, rồi `XP_THAP`. Mỗi hàng kèm `ngayHocCuoi`, `chuoi`, `xpTuanTruoc`, lần nhắc gần nhất (`nhacLuc`, `kenh`) trong 7 ngày.
- Lọc "Ẩn em đã nhắc trong 3 ngày" (mặc định tắt).
- **Gửi trên web** (`kenh = WEB`): em thấy ô "Lời nhắc của thầy" ở trang chủ tới khi bấm × hoặc sau 7 ngày. Mỗi em tối đa **1 lời nhắc web mỗi ngày** (gửi lần hai trong ngày thì máy chủ bỏ qua em đó và báo "đã nhắc hôm nay"). Chỉ gửi được khi `CHO_THANH_TICH` bật (tắt thì nút mờ, ghi "Bật Thành tích để gửi trên web").
- **Chép để gửi Zalo** (`kenh = CHEP`): chép lời nhắc đã thay tên của từng em (mỗi em một đoạn), ghi `LoiNhac` để hiện "Đã nhắc". Trang ghi rõ: **gửi riêng từng em, không đăng danh sách vào nhóm lớp**.
- **Chép danh sách**: chỉ tên + lý do, để thầy ghi sổ.
- **Mẫu lời nhắc** (sửa được trong hộp, có `{ten}` = tên gọi): 3 mẫu mặc định, giọng động viên, không trách, không so sánh với bạn khác:
  1. "Mấy hôm nay chưa thấy {ten} luyện đề. Làm một đề nhanh 10 phút hôm nay nhé, thầy chờ."
  2. "{ten} ơi, Sổ tay còn mấy câu đỏ. Sửa vài câu là lên màu ngay."
  3. "Chuỗi cũ khép lại rồi thì mình mở chuỗi mới, {ten} nhé. Một đề nhanh là đủ cho hôm nay."
  Lời nhắc tối đa 300 ký tự; máy chủ cắt bớt, bỏ thẻ HTML.
- **Bấm tên em**: hộp nhỏ chỉ đọc gồm lịch 4 tuần, chuỗi/kỷ lục, điểm 3 bài thi gần nhất (từ `KetQua`). Không thêm dữ liệu mới.
- Danh sách Cần nhắc dùng được **cả khi công tắc tắt** (công cụ của thầy, học sinh không thấy gì) — xem Q5.

### 6. Máy chủ (Code.gs; `FEATURES` thêm `"chuoi"`)
- Hàm mới: `chuoiNghi_()` (đọc `CHUOI_NGAY_NGHI`, đệm trong lượt chạy), `chuoiLo_(tu, den, nghi)`, `chuoiState_(row, now)` (phát thẻ + trạng thái đọc §2, **không ghi**), `chuoiHoc_(s, now)` (cập nhật khi có ngày học mới, gọi trong `xpAward_` khi `opts.hoc`), `chuoiView_(s, now)` (phần gửi giao diện).
- `xpState_` đọc thêm 7 cột mới; `xpSave_` ghi thêm 7 cột. Hàng cũ không có cột → `chuoi = 0`, `theGiu` phát theo luật lần đầu.
- `xpAward_` trả thêm `chuoi: {moi, so, truoc, dungThe, khepCu, kyLuc, theCon}` khi `opts.hoc` và hôm nay là ngày học **đầu tiên** (`moi = true`); ngày đã học thì `moi = false`.
- `xpView_` (chỉ khi công tắc bật) chuyển tiếp `chuoi` khi `moi`.
- `xpSummary_` (trong `bootstrap` và `xpMe`, chỉ khi bật) thêm:
  `chuoi: {so, kyLuc, homNay (đã học hôm nay?), trangThai ('chay'|'cuoi'|'khep'|'chua'), theCon, theToiDa, lo, lich: [{ngay, loai: 'h'|'t'|'n'|'l'|'f'}] (28 ô từ thứ Hai 3 tuần trước), thangNay (số ngày học tháng này), khep: {so, ngay} | null}` và `nhac: {id, luc, noiDung} | null` (lời nhắc web chưa xem, trong 7 ngày, mới nhất).
- **Action mới**
  | Action | Ai | Việc |
  |---|---|---|
  | `nhacDaXem` | Học sinh | `{id}` → ghi `daXem` cho hàng `LoiNhac` của **chính em** (kiểm `studentId` trong khóa). Tắt công tắc thì báo `XP_OFF`. |
  | `adminCanNhac` | Giáo viên | `{lop}` → `{bat, caiDat:{sauNgay, xpTuan, matChuoi}, tong, hocHomNay, hocSinh:[{id, hoTen, lop, lyDo:[{ma, so}], ngayHocCuoi, chuoi, kyLuc, xpTuanTruoc, nhacLuc, nhacKenh}]}`. Đọc `HocSinh`, `ThanhTich`, `LoiNhac`, và chỉ khi cần thì `KetQua`/`KetQuaLuyenTap`. Không trả PIN, email. |
  | `adminNhac` | Giáo viên | `{ids:[...], noiDung, kenh}` (≤ 60 em/lần) → ghi `LoiNhac` (một lần `appendRows_`), trả `{gui, boQua:[{id, lyDo}]}`. `kenh = WEB` khi công tắc tắt → lỗi "Bật Thành tích để gửi trên web." |
  | `adminHocSinhChuoi` | Giáo viên | `{id}` → `{lich, chuoi, kyLuc, diemGanDay:[{tieuDe, diem, nopLuc}] (3 bài)}` cho hộp xem nhanh. |
- `adminBootstrap`/`adminOverview` thêm `canNhac: số em` (đếm toàn trường, đệm 10 phút) để ô thống kê Tổng quan hiện ngay.
- `seedSettings`: thêm 4 khóa §4 với ghi chú tiếng Việt.
- Mọi lỗi khi tính chuỗi được bắt như `xpAward_` (ghi `console`), **không làm hỏng việc nộp bài**.

### 7. Giao diện học sinh (trang mẫu, màn 1–4)
Chỉ hiện khi `App.has('chuoi')` **và** `pub.thanhTich`. Ngược lại giữ nguyên như Pha 10.
1. **Trang chủ (màn 1):** trong ô nhân vật `.gm-card`, chữ "Thành tích →" ở góc phải đổi thành viên `.gm-st-pill` "🔥 9 ngày". Ba dạng: đã học hôm nay (lửa cam), chưa học (lửa nhạt), ngày cuối giữ chuỗi (nền vàng nhạt, "🔥 9 · học hôm nay để giữ"). Chuỗi 0 và chưa từng học: "🔥 Bắt đầu". Ô **không cao thêm** (TC-12.20).
2. **Trang kết quả (màn 2):** trong ô `.gm-xp` của Pha 10, sau các dòng cộng XP, thêm `.gm-st-line` khi `xp.chuoi.moi`:
   - giữ: "🔥 **Chuỗi 9 ngày học!** Bài đầu tiên hôm nay đã giữ lửa." + "Kỷ lục …" hoặc "Còn N ngày nữa là phá kỷ lục" (khi còn ≤ 3) hoặc "Kỷ lục mới!";
   - có dùng thẻ: "🧊 Em lỡ N ngày nên đã dùng K thẻ giữ lửa. Còn M thẻ.";
   - chuỗi mới sau khi khép: "🌱 **Chuỗi mới: 1 ngày.** Bắt đầu lại là bước khó nhất, em làm được rồi."
   Bài không nghiêm túc: không có dòng chuỗi (lý do đã có ở ô XP). Bài thứ hai trong ngày: không nhắc lại.
3. **Thông báo ở trang chủ (màn 3):** đặt trên ô nhân vật, **tối đa một ô mỗi lần**, ưu tiên lời nhắc của thầy:
   - `.gm-st-note.teach` "📣 Lời nhắc của thầy" + nội dung + giờ gửi; bấm × → `nhacDaXem`.
   - `.gm-st-note` "🌙 Chuỗi N ngày đã khép lại. Kỷ lục … vẫn là của em. Làm một đề nhanh để bắt đầu chuỗi mới nhé." Hiện một lần (nhớ `localStorage` theo `khep.ngay`). Không dùng chữ "mất", không màu đỏ.
4. **Thành tích → Chuỗi ngày (màn 4):** thêm tab "Chuỗi ngày" sau "Nhân vật" (Pha 11 thêm tab gì thì xếp sau): vòng số chuỗi, câu trạng thái, 3 viên "Kỷ lục", "Thẻ giữ lửa m/2", "Tháng này N ngày học"; **lịch 4 tuần** (T2–CN, ô học tô xanh `--primary`, ô thẻ 🧊 `--info-soft`, ô nghỉ chung sọc, hôm nay viền `--accent`, ngày sau mờ); chú giải; "Cách giữ chuỗi" 5 dòng như mẫu.
5. CSS `.gm-st-*` chuyển từ trang mẫu vào `assets/css/style.css`, **chỉ dùng biến màu có sẵn**, chạy đúng cả chế độ tối.

### 8. Giao diện giáo viên (màn 5–7)
1. **Tổng quan (màn 5):** thêm ô thống kê "⚠️ Cần nhắc" và "Học hôm nay"; khung "⚠️ Cần nhắc": chọn lớp (mặc định lớp đầu tiên; có "Tất cả lớp"), hộp "Ẩn em đã nhắc trong 3 ngày", bảng ☐ · Học sinh · Lý do (nhãn màu) · Học lần cuối · Chuỗi · Đã nhắc; nút "Chép danh sách", "📣 Nhắc N em đã chọn". Mặc định chọn sẵn các em chưa được nhắc trong 3 ngày.
2. **Hộp gửi lời nhắc (màn 6):** 3 mẫu + "Tự viết…", ô sửa, ghi chú `{ten}`, nút "Chép để gửi Zalo" và "Gửi trên web".
3. **Cài đặt (màn 7):** khung "Chuỗi ngày" (ngày nghỉ chung — ô chữ; luật lỡ 2 ngày + thẻ hiện chỉ đọc) và khung "Danh sách Cần nhắc" (3 ô số §4).
4. Máy chủ cũ (không có `chuoi`): các khung trên không hiện, Tổng quan như cũ.

### 9. Tương thích
- Giao diện mới + máy chủ cũ (1.8.0, 1.10.0, hoặc 1.11.0 của Pha 10 chưa có `chuoi`): không hiện viên 🔥, thẻ Chuỗi ngày, khung Cần nhắc; không gọi action mới.
- Giao diện cũ + máy chủ mới: trường `chuoi`, `nhac` bị bỏ qua.
- Sheet cũ: `ThanhTich` thiếu 7 cột → tự thêm ở cuối khi ghi; `LoiNhac` thiếu → tự tạo khi ghi lần đầu; đọc khi chưa có → rỗng.
- Không tính lùi: chuỗi bắt đầu từ ngày máy chủ mới chạy (như Q1 Pha 10). Danh sách Cần nhắc vẫn dùng ngày nộp bài cũ cho tiêu chí `VANG` (§5) nên dùng được ngay từ hôm đầu.
- Lỗi tính chuỗi không ảnh hưởng nộp bài và XP.

### 10. Việc giáo viên cần làm (ghi vào `docs/VIEC-GIAO-VIEN.md`, đợt A sau Pha 13)
1. Dán Code.gs bản đợt A, chạy `setup`, triển khai Phiên bản mới.
2. Tab Cài đặt: nhập ngày nghỉ chung (Tết 2027…); xem lại 3 ngưỡng Cần nhắc.
3. Mỗi tuần một lần xem khung Cần nhắc ở Tổng quan.

## Câu hỏi cho giáo viên
Thầy chưa trả lời câu nào thì làm theo đề xuất (00-quy-trinh §8).

- **Q1. Lỡ mấy ngày thì chuỗi khép?** Web thói quen: lỡ 3 ngày vẫn giữ, có trừ XP, 2 thẻ/tuần. **Đề xuất:** lỡ **2 ngày** liền vẫn giữ, từ ngày thứ 3 tự dùng thẻ, **1 thẻ mỗi thứ Hai, giữ tối đa 2**, **không trừ XP**. Lý do: học sinh có cuối tuần, ngày kiểm tra, ốm; luật mềm giữ em không bỏ cuộc (M6), nhưng vẫn cần học ≥ 3 ngày/tuần mới giữ được lâu (M1). Trừ XP gây áp lực, trái tinh thần XP chỉ để khích lệ.
- **Q2. Phân loại lỗi + ghi chú Sổ tay (không nộp bài) có tính là ngày học?** **Đề xuất: không.** Lý do: ghi một câu 10 ký tự quá dễ, chuỗi sẽ thành "điểm danh". Sửa câu Sổ tay qua **đề khắc phục** thì có tính (đó là một bài nộp).
- **Q3. (Giao với Pha 11) Xong nhiệm vụ ngày có tính là ngày học?** Pha 11 đang thiết kế. **Đề xuất:** nhiệm vụ nào **kèm một bài nộp nghiêm túc** (đề nhanh, đề khắc phục…) thì tự tính qua bài nộp đó, không cần luật riêng; nhiệm vụ không có bài nộp (đọc, ghi chú) **không** tính. Cũng xin ý thầy: có muốn thưởng **1 thẻ giữ lửa** khi xong đủ nhiệm vụ 5/7 ngày trong tuần không? (đề xuất: để Pha 11 quyết, Pha 12 chỉ chừa sẵn cột `theGiu`). Thứ tự ô trên trang chủ: ô nhân vật (có viên 🔥) → ô nhiệm vụ Pha 11 → các ô thống kê.
- **Q4. Có cho học sinh tự bấm "xin bận" / "ngày lười" như web thói quen không?** **Đề xuất: không** ở pha này. Lý do: ngưỡng ngày học đã thấp (một đề nhanh 10 phút, làm ~4 phút là đủ 1/3 thời gian), đã có 2 ngày lỡ + thẻ + ngày nghỉ chung thầy đặt; thêm nút tự xin bận làm rối (M5) và dễ lạm dụng. Nếu thầy muốn: cho em xin bận tối đa 3 ngày/tháng, báo trước.
- **Q5. Danh sách Cần nhắc có dùng được khi công tắc `CHO_THANH_TICH` tắt không?** **Đề xuất: có**, vì đây là công cụ của thầy (như bảng XP tuần Pha 10), học sinh không thấy gì; chỉ nút "Gửi trên web" cần công tắc bật. Khi tắt thầy vẫn "Chép để gửi Zalo" được.
- **Q6. Kênh nhắc:** **Đề xuất:** "Gửi trên web" (ô ở trang chủ của em) + "Chép để gửi Zalo" riêng từng em. **Không** gửi email tự động (thêm quyền Gmail cho Apps Script, email học sinh nhiều em không dùng) và **không** nhắn phụ huynh qua web (không có số điện thoại trong Sheet, không nên lưu). Thầy có muốn thêm cột "Ghi chú liên hệ" riêng (chỉ trong Sheet, không lên repo) không?
- **Q7. Ngưỡng Cần nhắc:** chưa học **3 ngày** · XP tuần trước **< 50** (≈ dưới một đề thi nghiêm túc) · vừa khép chuỗi **≥ 5 ngày**. **Đề xuất:** dùng các số này, thầy chỉnh trong Cài đặt. Có muốn thêm tiêu chí "điểm bài thi gần nhất thấp hơn trung bình của em ≥ 2 điểm" không? (đề xuất: để pha sau, vì là đánh giá năng lực, cần bàn kỹ cách nói với em).
- **Q8. Lời nhắc mẫu xưng "thầy".** Có người cộng tác (cô giáo) dùng trang quản trị không? **Đề xuất:** để mẫu xưng "thầy", ai dùng thì sửa trong hộp trước khi gửi; hoặc thêm cài đặt `NHAC_XUNG` (thầy/cô) nếu thầy muốn.

## Kiểm thử
Backend (`tests/backend.test.js`, giả lập Sheet; "hôm nay" giả lập theo giờ VN):
- **TC-12.1** Em mới nộp đề thi nghiêm túc → `ThanhTich.chuoi = 1`, `ngayHoc` = hôm nay, `lichHoc` có `h`, `theGiu = 1`; kết quả có `xp.chuoi.moi = true, so = 1`.
- **TC-12.2** Nộp bài nghiêm túc thứ hai cùng ngày → chuỗi không đổi, `xp.chuoi` không có hoặc `moi = false`.
- **TC-12.3** Học 3 ngày liền → `chuoi = 3`, `chuoiMax = 3`.
- **TC-12.4** Học, lỡ 2 ngày, học → `chuoi = 2`, không dùng thẻ.
- **TC-12.5** Học, lỡ 3 ngày (có 1 thẻ), học → `chuoi = 2`, `theGiu = 0`, ngày lỡ thứ 3 ghi `t`, `dungThe = 1`.
- **TC-12.6** Học, lỡ 4 ngày khi chỉ có 1 thẻ → khép: `chuoi = 1`, `chuoiMat.so` = chuỗi cũ, `chuoiMax` giữ.
- **TC-12.7** Phát thẻ: qua 1 thứ Hai `+1`; qua 3 thứ Hai vẫn tối đa 2.
- **TC-12.8** Ngày nghỉ chung `CHUOI_NGAY_NGHI = "10/12/2026-14/12/2026"`: học 09/12, không học 10–14, học 15/12 → `chuoi + 1`, không dùng thẻ. Giá trị sai ("abc", "31/02/2027") bị bỏ qua, không lỗi.
- **TC-12.9** Bài **không** nghiêm túc (13/28 câu, hoặc < 1/3 thời gian) → chuỗi không đổi; đề luyện nghiêm túc nhưng đúng < 1/3 → **có** tính (đổi sau soát). Lượt 3 của cùng đề (nghiêm túc, 0 XP) → **có** tính ngày học. Đề luyện thứ 6 trong ngày (hết lượt XP) → tính (nếu là bài đầu ngày). Chạm trần XP → vẫn tính.
- **TC-12.10** Chỉ phân loại lỗi + ghi chú (`GHI_CHU`) → không tính ngày học (Q2).
- **TC-12.11** Ranh giới giờ VN: nộp 23:59 và 00:01 (giờ VN) là hai ngày học; nộp 06:00 giờ VN (23:00 UTC hôm trước) tính đúng ngày VN.
- **TC-12.12** Trạng thái đọc (`xpSummary_`): lỡ 2 ngày, 0 thẻ, hôm nay chưa học → `trangThai = 'cuoi'`; lỡ 3 ngày, 0 thẻ → `'khep'`, `so = 0`, `khep.so` đúng; không ghi Sheet khi chỉ đọc.
- **TC-12.13** `lich` trả đúng 28 ô từ thứ Hai 3 tuần trước, loại `h/t/n/l/f` đúng; `lichHoc` chỉ giữ 42 ngày gần nhất.
- **TC-12.14** Công tắc tắt: nộp bài vẫn cập nhật chuỗi; `bootstrap` không có `chuoi`, `nhac`; `nhacDaXem` báo lỗi. Bật lên: chuỗi đúng như đã tích.
- **TC-12.15** Hàng `ThanhTich` cũ (10 cột Pha 10) vẫn đọc được; lần ghi đầu thêm 7 cột ở cuối, không đổi cột cũ.
- **TC-12.16** `adminCanNhac`: em học lần cuối 6 ngày trước → `VANG` so 5 (đếm tới hôm qua, đổi sau soát); em chưa có `ngayHoc` nhưng có bài `KetQua` 5 ngày trước → `VANG` so 4; em không có bài nào → "Chưa làm bài nào"; em `xpTuanTruoc = 30` → `XP_THAP` (và **không** có `XP_THAP` khi `THANH_TICH_TU` mới trong tuần này); em vừa khép chuỗi 11 ngày → `KHEP`; em học đều → không có trong danh sách. Không trả PIN, email. Học sinh gọi → lỗi quyền.
- **TC-12.17** `adminNhac` kênh `WEB`: ghi `LoiNhac`, `{ten}` được thay; gửi lần hai cùng ngày cho cùng em → `boQua`; 61 em → lỗi; nội dung > 300 ký tự bị cắt, thẻ HTML bị bỏ; công tắc tắt → lỗi với `WEB`, `CHEP` vẫn ghi được.
- **TC-12.18** `bootstrap` của em có lời nhắc chưa xem → `nhac` đúng; `nhacDaXem` → lần sau `nhac = null`; em A gọi `nhacDaXem` với id lời nhắc của em B → lỗi, không ghi. Lời nhắc cũ hơn 7 ngày không hiện.
- **TC-12.19** Lỗi khi tính chuỗi (giả lập cột `lichHoc` hỏng JSON) → nộp bài vẫn thành công, XP vẫn cộng, lịch được dựng lại từ đầu.

E2E (`tests/e2e.js`, dev-server, 390 × 844 và 1280 × 800; chạy cả `SERVER_COMPAT`):
- **TC-12.20** Bật công tắc: ô nhân vật có viên "🔥 N ngày"; chiều cao ô bằng khi không có viên (±2 px); nút "Bắt đầu làm bài" thấy được sau tối đa một lần cuộn trên 390 × 844 (cùng ô nhiệm vụ Pha 11 nếu Pha 11 đã gộp).
- **TC-12.21** Nộp một đề nhanh nghiêm túc lần đầu trong ngày → trang kết quả có dòng "Chuỗi N ngày học" khớp máy chủ; nộp bài thứ hai → không có dòng chuỗi.
- **TC-12.22** Giả lập em đã khép chuỗi → trang chủ có ô "Chuỗi … đã khép lại" một lần; bấm × rồi tải lại → không hiện lại. Có lời nhắc của thầy → chỉ hiện ô lời nhắc (tối đa một ô); bấm × → mất, tải lại không hiện.
- **TC-12.23** Thành tích → tab Chuỗi ngày: 28 ô lịch, hôm nay có viền, ô thẻ có 🧊, ô nghỉ chung có sọc; số kỷ lục và thẻ khớp máy chủ; không có bảng xếp hạng chuỗi ở đâu cả.
- **TC-12.24** Trang quản trị: Tổng quan có ô "Cần nhắc" và bảng; chọn 2 em → "Gửi trên web" → cột "Đã nhắc" cập nhật; đăng nhập em đó thấy lời nhắc với tên gọi đúng. "Chép để gửi Zalo" đưa đúng văn bản vào bộ nhớ tạm.
- **TC-12.25** Cài đặt: nhập ngày nghỉ chung, 3 ngưỡng; lưu rồi tải lại vẫn đúng; nhập sai → báo "Không hiểu: …".
- **TC-12.26** Tắt công tắc hoặc máy chủ cũ (`SERVER_COMPAT`) → không có viên 🔥, không có tab Chuỗi ngày, không có ô lời nhắc; với máy chủ cũ trang quản trị không có khung Cần nhắc; với công tắc tắt khung Cần nhắc vẫn có, nút "Gửi trên web" mờ (Q5).
- **TC-12.27** Chế độ tối: ảnh 4 màn học sinh, chữ đủ tương phản; không có mã màu mới ngoài biến có sẵn (kiểm thử bảng màu Pha 5 vẫn ĐẠT).

Khách hàng (agent `khach-hang`, sau Kiểm thử): chấm M1–M7, đặc biệt: luật chuỗi có dễ hiểu không, ô "chuỗi đã khép" và lời nhắc có làm em thấy bị trách/áp lực không, có cách "giữ chuỗi" mà không học thật không.

## Thứ tự làm
1. Máy chủ: hằng số, 7 cột `ThanhTich`, `LoiNhac`, 4 cài đặt; `chuoiState_`/`chuoiHoc_` + móc vào `xpAward_`; kiểm thử backend TC-12.1 → 12.15, 12.19.
2. Máy chủ: `adminCanNhac`, `adminNhac`, `nhacDaXem`, `adminHocSinhChuoi`; TC-12.16 → 12.18.
3. Giao diện học sinh (viên 🔥, dòng kết quả, ô thông báo, tab Chuỗi ngày), CSS `.gm-st-*`.
4. Giao diện giáo viên (Tổng quan, hộp nhắc, Cài đặt).
5. Soát code → Kiểm thử → Khách hàng → Báo cáo (`docs/bao-cao/pha-12.md`, ảnh `docs/bao-cao/anh/pha-12/`).
