# Pha 10 — XP và nhân vật đồng hành

## Tóm tắt cho giáo viên
- Học sinh nhận **XP** khi làm những việc giúp học tốt hơn: nộp đề thi nghiêm túc, làm đúng câu, đạt mục tiêu điểm, làm đề luyện tập, khắc phục câu sai trong Sổ tay, phân loại lỗi kèm ghi chú. **XP không cộng vào điểm thật**, không ảnh hưởng xếp hạng điểm.
- XP nuôi một **nhân vật đồng hành** lớn dần qua **10 cấp**. Có 7 hướng để chọn: Tinh tú, Tu tiên (lấy hình từ web thói quen) và 5 hướng mới (Phi hành gia, Lượng tử, Năng lượng, Tốc độ, Mèo Schrödinger). Đổi hướng lúc nào cũng được, XP giữ nguyên.
- Trang chủ chỉ thêm **một ô gọn** (nhân vật, cấp, thanh XP, XP hôm nay), nằm trên các ô thống kê. Mọi thứ khác nằm ở mục mới **"Thành tích"**. Nút làm đề vẫn nổi bật nhất.
- Sau khi nộp bài, trang kết quả có thêm ô **"Em nhận được +N XP"** kèm một câu thoại của nhân vật. Lên cấp thì hiện bảng chúc mừng.
- Giáo viên có công tắc **`CHO_THANH_TICH`** (mặc định **tắt**) và **`XP_TOI_DA_NGAY`** (mặc định 250). Khi tắt, học sinh không thấy gì mới, **XP vẫn được tính âm thầm** để lúc bật các em không bắt đầu từ 0.
- Câu thoại nằm ở trang tính **`LoiThoai`**: thầy sửa, thêm, tắt từng câu ngay trong Sheet.
- Giáo viên xem bảng **XP tuần của từng lớp** ở trang quản trị.
- Code.gs lên **1.11.0**. Thầy dán chung một lần ở **đợt A** (sau Pha 13), không cần dán riêng pha này.

## Khớp mục tiêu
| Mục tiêu | Khớp thế nào |
|---|---|
| M6 hứng thú, thói quen | Trực tiếp: nhân vật lớn dần, XP mỗi ngày, câu thoại vui. |
| M3 khắc phục lỗi sai nhanh | XP lớn cho việc khắc phục câu Sổ tay (+5) và phân loại lỗi kèm ghi chú (+2). Trang kết quả gợi ý bước tiếp "Mở Sổ tay". |
| M1 làm đề tốt hơn | Chỉ thưởng bài làm nghiêm túc (≥ 1/2 số câu, ≥ 1/3 thời gian), thưởng theo số câu đúng và việc đạt mục tiêu. |
| M5 dễ dùng | Một ô gọn ở trang chủ; phần còn lại ở mục riêng; công tắc tắt thì giao diện y như cũ. |
| M4 đánh giá năng lực | Gián tiếp: bảng XP tuần cho giáo viên thấy em nào ít luyện (dùng tiếp ở Pha 12 "Cần nhắc"). |

Khớp 5/7 (M1, M3, M4, M5, M6). Không khớp M2 trực tiếp, M7 (Pha 18 lo).

## Quyết định đã chốt
1. (09/12/2026) Hướng game hóa, XP không ảnh hưởng điểm thật; giao diện gọn (QUYET-DINH mục 4).
2. (09/12/2026) Giáo viên duyệt thiết kế Pha 10: 6 màn hình ở `docs/spec/mau/pha-10.html`, bảng cách nhận XP, ngưỡng 10 cấp; ô nhân vật nằm trên các ô thống kê; vẽ đủ 10 cấp cho 5 hướng mới theo nét vẽ web thói quen; công tắc tắt thì XP vẫn tính âm thầm.

3. (09/12/2026) Giáo viên duyệt đặc tả, chốt Q1–Q3 theo đề xuất dưới đây.

## Câu hỏi đã chốt (09/12/2026, theo đề xuất)
- **Q1. XP cho bài làm trước ngày phát hành?** Đề xuất: **không tính lùi**, mọi em bắt đầu từ 0 lúc máy chủ 1.11.0 chạy. Lý do: công bằng, dữ liệu cũ không có thời gian từng câu, tính lùi làm em đã làm nhiều lên cấp 6–7 ngay, mất vui ở các cấp đầu.
- **Q2. Chặn "đặt mục tiêu thấp để ăn +15".** Em đặt mục tiêu 1 điểm thì lần nào cũng đạt. Đề xuất: chỉ thưởng khi mục tiêu **≥ điểm trung bình 3 bài thi gần nhất** của em (chưa có bài nào thì mục tiêu ≥ 5). Trang làm bài đã có ô mục tiêu; nếu mục tiêu thấp hơn mức này thì ghi nhỏ "Đặt từ X điểm trở lên để nhận +15 XP".
- **Q3. Thưởng XP cho đề luyện tập** cũng cần ≥ 1/2 số câu và ≥ 1/3 thời gian như đề thi (để chặn bấm nộp ngay đề trống). Đề xuất: **có**.

## Phạm vi
**Làm:** tính XP ở máy chủ khi nộp đề thi, nộp đề luyện tập, khắc phục câu Sổ tay, phân loại lỗi kèm ghi chú; trang tính `ThanhTich`, `NhatKyXP`, `LoiThoai`; ô nhân vật ở trang chủ; màn chọn nhân vật; ô XP và câu thoại ở trang kết quả; bảng lên cấp; mục "Thành tích" (chỉ thẻ Nhân vật); phần cài đặt và bảng XP tuần ở trang quản trị; hình 7 hướng × 10 cấp; khoảng 200 câu thoại mặc định.
**Không làm (pha sau):** huy hiệu (Pha 14), chuỗi ngày (Pha 12), xếp hạng XP (chưa có pha; bảng XP công khai dễ gây so bì), nhiệm vụ ngày (Pha 11), thưởng điểm thi cao (Pha 17). Các thẻ Huy hiệu / Chuỗi ngày / Xếp hạng ở trang Thành tích **không hiện** cho tới khi pha của chúng xong (không hiện thẻ "sắp có" làm rối, M5).
**Không làm:** giáo viên tự cộng/trừ XP bằng tay (Hoãn; nếu cần thì sửa trang tính `ThanhTich`).

## Thiết kế kỹ thuật

### 1. Quy tắc XP
| Mã | Việc | XP | Điều kiện | Giới hạn |
|---|---|---|---|---|
| `NOP` | Nộp đề thi | 20 | Trả lời ≥ 1/2 số câu **và** dùng ≥ 1/3 thời gian đề (`thoiGianGiay ≥ dur/3`) **và** đúng ≥ 1/3 số câu (sửa đặc tả 10/12/2026; thiếu thì lý do `IT_DUNG`, trả `canDung`) | Chỉ lượt 1 và 2 của mỗi đề (đếm hàng `KetQua` cùng em, cùng đề, trước bài này) |
| `DUNG` | Mỗi câu đúng trong đề thi | 1/câu | Bài làm ≥ 1/2 số câu và ≥ 1/3 thời gian (vẫn tính khi đúng < 1/3) | Như `NOP`. Câu Phần II tính đúng khi đúng cả 4 ý (`g.correct`) |
| `MUC_TIEU` | Đạt mục tiêu điểm | 15 | Bài đủ điều kiện `NOP`, có mục tiêu, `diem ≥ mucTieu`, mục tiêu ≥ ngưỡng ở Q2 | Như `NOP` |
| `LUYEN` | Xong đề luyện tập / đề nhanh / đề khắc phục | 10 | ≥ 1/2 số câu, ≥ 1/3 thời gian (Q3), đúng ≥ 1/3 số câu (sửa đặc tả 10/12/2026) | 5 đề/ngày (đề không được XP không tính) |
| `KHAC_PHUC` | Một câu Sổ tay lên màu (đỏ → vàng, vàng → xanh, đỏ → xanh) sau bài khắc phục | 5 | Câu gốc trong `out.khacPhuc` có màu sau tốt hơn màu trước | 20 câu/ngày; chỉ thưởng khi màu mới **cao hơn màu tốt nhất đã được thưởng** của câu đó (đỏ → xanh một lần là 5; đã thưởng xanh rồi thì về đỏ, lên vàng không thưởng nữa) |
| `GHI_CHU` | Phân loại lỗi và ghi chú một câu sai | 2 | Câu có loại lỗi do em chọn (`nguon = HS`) **và** ghi chú ≥ 10 ký tự (sau khi bỏ khoảng trắng) **và** ≥ 3 từ khác nhau (sửa đặc tả 10/12/2026) | 20 câu/ngày; mỗi câu một lần duy nhất |

- **Trần ngày**: tổng XP mỗi ngày ≤ `XP_TOI_DA_NGAY` (CaiDat, mặc định 250, giá trị không hợp lệ thì dùng 250). Phần vượt trần bị cắt, ghi nhật ký với `xp` thực nhận và `ghiChu = "chạm trần ngày"`.
- "Ngày" tính theo giờ Việt Nam (`TZ`), theo **lúc nộp**.
- Bài nộp muộn quá giờ (đã có `ghiChu "Nộp muộn"`) vẫn được tính XP như thường.
- Ví dụ trang kết quả mẫu: đề 28 câu, đúng 20, đạt mục tiêu → 20 + 20 + 15 = **55 XP**.
- Một ngày học điển hình (1 đề thi + 2 đề luyện + 5 câu khắc phục + 5 ghi chú) ≈ 45 + 20 + 25 + 10 = **100 XP**. Lên cấp 10 sau khoảng 100–110 ngày học.

### 2. Cấp độ và nhân vật
- Ngưỡng XP để **đạt** cấp 1…10: `[0, 150, 390, 810, 1410, 2190, 3300, 4800, 6990, 10000]` (giống web thói quen). Trên 10 000 vẫn là cấp 10, XP vẫn cộng.
- Bảy hướng, mỗi hướng 10 tên cấp (mã hướng dùng trong dữ liệu):

| Mã | Hướng | Cấp 1 → 10 |
|---|---|---|
| `tinhTu` | Tinh tú | Bụi vũ trụ · Tinh vân · Tiền sao · Sao sơ sinh · Ngôi sao · Sao đôi · Chòm sao · Cụm sao · Thiên hà · Tinh tú |
| `tuTien` | Tu tiên | Luyện Khí · Trúc Cơ · Kim Đan · Nguyên Anh · Hóa Thần · Luyện Hư · Hợp Thể · Đại Thừa · Độ Kiếp · Chân Tiên |
| `phiHanhGia` | Phi hành gia | Học viên · Phi công tập sự · Phi hành gia · Đi bộ ngoài không gian · Trạm vũ trụ · Đặt chân Mặt Trăng · Lên Sao Hỏa · Vành đai tiểu hành tinh · Vượt Sao Mộc · Nhà thám hiểm liên sao |
| `luongTu` | Lượng tử | Quark · Proton · Hạt nhân · Nguyên tử · Phân tử · Tinh thể · Siêu dẫn · Plasma · Hố đen · Vụ Nổ Lớn |
| `nangLuong` | Năng lượng | Pin tiểu · Bóng đèn · Động cơ điện · Máy phát · Tua-bin gió · Thủy điện · Điện mặt trời · Lò phản ứng · Mặt trời nhân tạo · Sao neutron |
| `tocDo` | Tốc độ | Xe đạp · Xe máy · Ô tô · Xe đua · Tàu cao tốc · Tàu đệm từ · Máy bay · Tên lửa · Tàu ánh sáng · Cỗ máy thời gian |
| `meo` | Mèo Schrödinger | Mèo trong hộp · Mèo hé mắt · Mèo chồng chập · Mèo đo đạc · Mèo vướng víu · Mèo xuyên hầm · Mèo sóng hạt · Mèo bất định · Mèo đa vũ trụ · Mèo ở mọi vũ trụ |

- Danh sách hướng, tên cấp và ngưỡng nằm ở **một chỗ** trong giao diện (`assets/js/nhan-vat.js`); máy chủ chỉ cần ngưỡng (hằng số `XP_CAP` trong Code.gs, kiểm thử so khớp hai nơi).
- **Hình**: `assets/js/nhan-vat.js` có hàm `NhanVat.svg(huong, cap, kichThuoc)` trả về SVG.
  - Tinh tú, Tu tiên: chuyển bộ vẽ SVG của web thói quen (hàm `evo`) sang, giữ nguyên nét. Web thói quen là của giáo viên, giáo viên đã cho chép.
  - 5 hướng mới: vẽ đủ 10 cấp cùng phong cách (viền `#1f1f2e`, mặt cười, màu tươi). Mỗi cấp khác nhau rõ (thêm chi tiết, đổi màu, to dần). Phác thảo cấp đại diện đã có trong trang mẫu; giáo viên duyệt cả bộ 50 hình ở bước Kiểm thử (ảnh lưới 5 × 10).
  - Hình vẽ bằng mã, không thêm file ảnh: tải nhanh, không cần Drive.
- Chưa chọn nhân vật: ô trang chủ hiện hộp quà "?" và dòng "Chọn bạn đồng hành →". XP vẫn cộng.

### 3. Dữ liệu mới (chỉ thêm trang tính, đưa vào `OPTIONAL_SHEETS`; `setup()` tạo)
- **`ThanhTich`** — mỗi học sinh tối đa 1 hàng, đọc nhanh cho trang chủ và bảng giáo viên:
  `studentId` (Mã HS) · `nhanVat` (Hướng) · `xp` (Tổng XP) · `ngay` (Ngày của bộ đếm) · `xpNgay` (XP hôm đó) · `demNgay` (Bộ đếm JSON `{luyen, khacPhuc, ghiChu}`) · `tuan` (Tuần: ngày thứ Hai đầu tuần, dạng `2026-12-07`) · `xpTuan` · `xpTuanTruoc` · `capNhat`.
  Khi `ngay` khác hôm nay thì bộ đếm ngày về 0; khi `tuan` khác tuần này thì `xpTuanTruoc = xpTuan` (nếu đúng tuần liền trước, ngược lại 0), `xpTuan = 0`.
  Pha sau thêm cột ở cuối (chuỗi ngày, thẻ giữ chuỗi, huy hiệu…).
- **`NhatKyXP`** — chỉ ghi thêm, để tra cứu và tính lại khi cần; luồng học sinh **không đọc** trang này:
  `luc` · `studentId` · `ma` (NOP / DUNG / MUC_TIEU / LUYEN / KHAC_PHUC / GHI_CHU) · `nguon` (mã bài hoặc khóa câu) · `xp` (thực nhận) · `ghiChu`.
- **`LoiThoai`** — `huong` (mã hướng hoặc `TAT_CA`) · `tinhHuong` · `cau` · `bat` (CO/KHONG, ô trống = CO).
  Tình huống: `CHAO` (trang chủ), `DAT_MUC_TIEU`, `TIEN_BO` (điểm cao hơn bài thi trước của em), `CO_GANG` (còn lại), `LUYEN_XONG`, `KHAC_PHUC`, `LEN_CAP`, `CHON` (vừa chọn nhân vật), `CHAM_TRAN` (đã chạm trần ngày).
  Chỗ thay: `{ten}` (tên gọi của em), `{xpCon}` (XP còn thiếu để lên cấp), `{capSau}` (tên cấp sau), `{nhanVat}` (tên cấp hiện tại).
  `setup()` chép khoảng 200 câu mặc định vào trang tính khi trang trống (câu từ web thói quen + câu mới theo trend, sạch, không châm chọc học sinh). Trang trống hoặc thiếu tình huống thì dùng câu mặc định có sẵn trong `nhan-vat.js`.
- **`SoTay`**: thêm cột cuối `xp` (Đã thưởng, JSON `{g:1, k:"vang"|"xanh"}`) để không thưởng hai lần cho cùng một câu (`GHI_CHU` một lần; `k` = màu tốt nhất đã thưởng `KHAC_PHUC`).
- **`CaiDat`**: thêm `CHO_THANH_TICH` (CO/KHONG, mặc định **KHONG**) và `XP_TOI_DA_NGAY` (mặc định 250); cả hai vào `EDITABLE_SETTINGS`.

### 4. Máy chủ (Code.gs 1.11.0; `FEATURES` thêm `"xp"`)
- **`xpAward_(st, su_kien)`**: nhận danh sách `{ma, nguon, xp}`, **trong `withLock_`**: đọc hàng `ThanhTich` của em (`rowsWhere_`), đặt lại bộ đếm ngày/tuần nếu cần, áp giới hạn từng loại và trần ngày, cập nhật hàng (hoặc thêm hàng mới), ghi các hàng `NhatKyXP` có `xp > 0`. Trả `{ cong: [{ma, xp, so}], tong, truoc, sau, homNay, tran, chamTran, hetLuot }`. Chống cộng hai lần cho cùng một lượt làm bài bằng khóa đệm `xpo_<mã lượt>` (6 giờ), kiểm trong khóa. Mọi lỗi bên trong được bắt và bỏ qua (ghi `console`), **không bao giờ làm hỏng việc nộp bài**.
- Gọi ở:
  - `apiSubmitExam_`: sau khi ghi `KetQua` thành công (không gọi lại khi trả về bài đã có). Tính `NOP`, `DUNG`, `MUC_TIEU` theo §1.
  - `practiceSubmit_`: sau khi `wrote`. Tính `LUYEN`; nếu là bài khắc phục thì thêm `KHAC_PHUC` cho từng câu trong `out.khacPhuc` có màu tốt hơn và chưa thưởng màu đó (đánh dấu ở `SoTay.xp`).
  - `apiNotebookTag_` và `apiNotebookNote_`: sau khi ghi, xét các khóa vừa đổi; câu nào vừa đủ điều kiện `GHI_CHU` và chưa thưởng thì thưởng và đánh dấu `SoTay.xp.g = 1`.
- **Công tắc**: XP luôn được tính và ghi (kể cả khi `CHO_THANH_TICH = KHONG`). Chỉ khi công tắc bật, kết quả trả về mới kèm trường `xp` và `thoai`.
- **Trường mới trong kết quả** (khi bật): `buildResultView_` / `buildPracticeView_` của **lần nộp** thêm `xp: {cong, tong, truoc, sau, homNay, chamTran}`. Xem lại bài cũ thì không có trường này (không hiện lại "+55 XP" mỗi lần mở).
- **Action mới**
  | Action | Ai | Việc |
  |---|---|---|
  | `xpMe` | Học sinh | `{bat, nhanVat, xp, cap, homNay, xpTuan, thoai: {CHAO: [...], …}}`; tắt công tắc thì chỉ `{bat:false}`. Câu thoại lọc theo hướng của em + `TAT_CA`, tối đa 10 câu mỗi tình huống, chọn ngẫu nhiên. |
  | `xpChon` | Học sinh | Đặt `nhanVat` (phải thuộc 7 mã). Tắt công tắc thì báo lỗi "Mục Thành tích đang tắt." |
  | `adminXpLop` | Giáo viên | Theo lớp: `[{id, hoTen, nhanVat, xp, cap, xpTuan, xpTuanTruoc}]`, sắp theo `xpTuan` giảm dần. Chỉ đọc `ThanhTich` + `HocSinh`. |
- `bootstrap` thêm `xp` (như `xpMe`) để trang chủ không phải gọi thêm một lần.
- `apiPublicConfig_` thêm `thanhTich: thanhTichOn_()`.
- Bộ đệm: `ThanhTich` và `LoiThoai` đọc qua `readTable_` như các trang khác (đệm 60 giây, tăng thế hệ khi ghi).

### 5. Giao diện học sinh (theo trang mẫu `docs/spec/mau/pha-10.html`)
Chỉ hiện khi `App.has('xp')` **và** `pub.thanhTich`. Ngược lại giao diện giữ nguyên như hiện nay.
1. **Trang chủ** (màn 1): ô `.gm-card` ngay dưới lời chào, trên `.stats`: hình nhân vật 56 px, "Cấp 5 · Ngôi sao", thanh XP trong cấp, "1.980 / 2.190 XP", "Hôm nay +45 XP". Chạm vào ô → `#/thanh-tich`. Dưới ô là một câu `CHAO` (một dòng, chữ nhỏ, có thể ẩn bằng nút ×, nhớ trong ngày).
2. **Chọn nhân vật** (màn 2, `#/thanh-tich/chon`): lưới 7 hướng, mỗi ô có hình cấp hiện tại của em (hoặc cấp 1 nếu chưa có XP), tên, "cấp 1 → cấp 10". Chạm một ô xem trước hành trình 10 cấp. Nút "Để sau" và "Chọn …". Chọn xong hiện câu `CHON`.
3. **Trang kết quả** (màn 3): ô `.gm-xp` sau ô điểm/mục tiêu, trước phần Sổ tay: "Em nhận được +55 XP", các dòng cộng, hình nhân vật + câu thoại theo tình huống (`DAT_MUC_TIEU` > `TIEN_BO` > `CO_GANG`; bài luyện dùng `LUYEN_XONG`; có câu khắc phục thì `KHAC_PHUC`). Bài không đủ điều kiện: ghi nhỏ lý do ("Làm ít nhất nửa số câu và 1/3 thời gian để nhận XP" / "Đã nhận XP ở 2 lượt đầu của đề này" / "Hôm nay em đã đạt 250 XP, mai tiếp nhé"). Dòng "Tiếp theo: Mở Sổ tay — sửa mỗi câu +5 XP" khi bài có câu sai và Sổ tay bật.
4. **Lên cấp** (màn 4): khi `sau` khác `truoc` về cấp → khung giữa màn hình, hình cấp mới to, "✦ LÊN CẤP 6 ✦", tên cấp, câu `LEN_CAP`, nút "Tuyệt vời!". Chỉ hiện một lần cho mỗi lần nộp (ghi nhớ mã bài đã hiện).
5. **Thành tích** (màn 5, `#/thanh-tich`, thêm vào thanh menu cuối cùng): thẻ Nhân vật (hình, cấp, thanh XP, "còn N XP lên …", nút "Đổi nhân vật"), "Hành trình 10 cấp" (đã đạt / đang ở / khóa kèm XP cần), "Cách nhận XP" (bảng §1, trần ngày lấy từ máy chủ). Chưa có thẻ Huy hiệu / Chuỗi ngày / Xếp hạng.
6. **Điện thoại 390 px**: ô trang chủ không đẩy nút "Bắt đầu làm bài" của đề đang mở xuống quá màn hình đầu (kiểm thử TC-10.20).
- CSS `.gm-*` chuyển từ trang mẫu vào `assets/css/style.css`. Hiệu ứng lên cấp tôn trọng `prefers-reduced-motion`.

### 6. Giao diện giáo viên (màn 6)
- Tab **Cài đặt** thêm khung "Thành tích (game hóa)": công tắc `CHO_THANH_TICH`, ô số `XP_TOI_DA_NGAY` (50–1000), dòng "Câu thoại: sửa trong trang tính LoiThoai (N câu)" kèm nút mở Sheet.
- Khung "XP tuần theo lớp": chọn lớp → bảng Học sinh · Cấp · XP tuần này · XP tuần trước. Em có XP tuần = 0 tô nhạt (Pha 12 dùng tiếp cho danh sách "Cần nhắc").
- Máy chủ cũ (không có `xp` trong features): khung này không hiện.

### 7. Tương thích
- Giao diện mới + máy chủ cũ (1.8.0 đang chạy, hoặc 1.10.0): không có `"xp"` → không hiện gì mới, không gọi action mới.
- Giao diện cũ + máy chủ mới: các trường thêm bị bỏ qua; nộp bài, Sổ tay chạy như cũ.
- Sheet cũ chưa chạy `setup`: `ThanhTich`, `NhatKyXP`, `LoiThoai` tự tạo khi ghi lần đầu; `LoiThoai` trống thì dùng câu mặc định; `SoTay` thiếu cột `xp` thì `appendColumns` như các pha trước.
- Lỗi khi tính XP không ảnh hưởng nộp bài (bài vẫn lưu, kết quả vẫn trả; chỉ thiếu ô XP).

### 8. Việc giáo viên cần làm (ghi vào `docs/VIEC-GIAO-VIEN.md`, làm ở đợt A sau Pha 13)
1. Dán Code.gs 1.11.0+ (bản của đợt A), chạy `setup`, triển khai Phiên bản mới.
2. Xem trang tính `LoiThoai`, sửa câu không hợp.
3. Bật `CHO_THANH_TICH` ở tab Cài đặt khi muốn mở cho học sinh.

## Ghi chú khi làm (09–10/12/2026, sau soát code)
- **Hình nhân vật** là 70 file SVG riêng ở `assets/img/nhan-vat/<huong>-<cap>.svg` (không vẽ bằng mã trong `nhan-vat.js` như §2 dự kiến): trang chỉ tải hình đang dùng, giáo viên thay hình bằng cách thay file cùng tên. Giáo viên tạm duyệt 70 hình ngày 09/12/2026.
- **Câu thoại mặc định** nằm trong `Code.gs` (`XP_THOAI_MAC_DINH`, chép vào trang tính `LoiThoai` khi `setup()`), không nằm trong `nhan-vat.js`.
- **Ô mục tiêu** trước khi làm bài ghi "Đặt từ X điểm trở lên để nhận +15 XP" khi mục tiêu em gõ thấp hơn mức Q2 (máy chủ gửi `mucTieuSan` trong `xpMe`/`bootstrap`).
- **`XP_TOI_DA_NGAY`** ngoài 50–1000 thì máy chủ dùng giá trị gần nhất trong khoảng (trang quản trị cũng chặn).
- **`TIEN_BO`** so với bài thi ngay trước của em (không phải điểm cao nhất).
- Thưởng `GHI_CHU` và `KHAC_PHUC` kiểm lại dấu "đã thưởng" trong khóa để hai lần lưu chồng nhau không cùng được thưởng. Code.gs **1.11.1**.

## Kiểm thử
Backend (`tests/backend.test.js`, giả lập Sheet):
- **TC-10.1** Nộp đề thi 28 câu, trả lời 28, dùng 41/50 phút, đúng 20, mục tiêu 7 (TB 3 bài trước 6,5), điểm 7,25 → `+20 NOP`, `+20 DUNG`, `+15 MUC_TIEU`, tổng 55; `ThanhTich.xp` tăng 55; `NhatKyXP` có 3 hàng.
- **TC-10.2** Trả lời 13/28 câu → không có XP nào, `cong` rỗng, có lý do "ít hơn nửa số câu".
- **TC-10.3** Dùng 15/50 phút (< 1/3) → không XP.
- **TC-10.4** Lượt 3 của cùng đề → không XP, lý do "đã nhận ở 2 lượt đầu".
- **TC-10.5** Mục tiêu 4 khi TB 3 bài trước 6,5 → có `NOP`, `DUNG`, không có `MUC_TIEU` (Q2).
- **TC-10.6** Học sinh chưa có bài nào, mục tiêu 5, đạt 6 → có `MUC_TIEU`.
- **TC-10.7** Sáu đề luyện tập trong một ngày → 5 lần `+10`, lần 6 = 0.
- **TC-10.8** Đề luyện trống nộp ngay (0 câu, 5 giây) → 0 XP (Q3).
- **TC-10.9** Bài khắc phục: mỗi câu gốc đỏ → vàng `+5`; làm lại cùng ngày, câu vẫn vàng → 0; ngày sau lên xanh → `+5`; câu sai lại về đỏ rồi lên vàng → 0 (đã thưởng tới xanh).
- **TC-10.10** 25 câu khắc phục trong một ngày → chỉ 20 câu được thưởng.
- **TC-10.11** Phân loại lỗi + ghi chú 12 ký tự → `+2`; sửa ghi chú lần nữa → 0; ghi chú "ok" (2 ký tự) → 0; loại lỗi do máy đoán (`MAY`) + ghi chú → 0.
- **TC-10.12** Trần ngày 250: đã có 240, nộp bài đáng 55 → nhận 10, `chamTran = true`, `NhatKyXP.ghiChu = "chạm trần ngày"`. Đổi `XP_TOI_DA_NGAY = 100` → trần theo cài đặt; giá trị "abc" → 250.
- **TC-10.13** Qua nửa đêm (giờ VN): bộ đếm ngày về 0; qua thứ Hai: `xpTuanTruoc` = `xpTuan` cũ, `xpTuan` = 0; cách 2 tuần thì `xpTuanTruoc = 0`.
- **TC-10.14** Công tắc tắt: nộp bài vẫn cộng `ThanhTich.xp`, kết quả **không** có trường `xp`; `xpMe` trả `{bat:false}`; `xpChon` báo lỗi. Bật lên: `xpMe` trả đúng tổng đã tích.
- **TC-10.15** `xpChon` mã lạ → lỗi; mã hợp lệ → lưu, XP giữ nguyên.
- **TC-10.16** Nộp hai lần cùng lúc cùng bài (lần hai trả bài đã có) → XP chỉ cộng một lần.
- **TC-10.17** `xpAward_` ném lỗi (giả lập trang tính hỏng) → nộp bài vẫn thành công, `KetQua` có hàng, kết quả không có `xp`.
- **TC-10.18** `adminXpLop` chỉ giáo viên gọi được; học sinh gọi → lỗi quyền. Không trả PIN, email.
- **TC-10.19** Ngưỡng cấp trong Code.gs (`XP_CAP`) trùng với `nhan-vat.js`; cấp tính đúng tại 149/150, 9999/10000, 25000.

E2E (`tests/e2e.js`, dev-server, điện thoại 390 × 844 và máy tính):
- **TC-10.20** Bật công tắc: trang chủ có ô nhân vật trên các ô thống kê; nút "Bắt đầu làm bài" của đề đang mở vẫn thấy được sau tối đa một lần cuộn trên 390 × 844.
- **TC-10.21** Chưa chọn nhân vật → ô hiện "Chọn bạn đồng hành"; chọn Mèo Schrödinger → ô đổi hình, tên cấp đúng.
- **TC-10.22** Nộp một đề đủ điều kiện → trang kết quả có "+N XP" khớp máy chủ và câu thoại không chứa `{…}` chưa thay.
- **TC-10.23** Nộp đề làm vượt ngưỡng cấp → hiện bảng lên cấp một lần; tải lại trang kết quả → không hiện lại.
- **TC-10.24** Trang Thành tích: 10 cấp đúng trạng thái; bảng cách nhận XP đúng trần ngày.
- **TC-10.25** Tắt công tắc hoặc giả lập máy chủ cũ (`SERVER_COMPAT`) → không có ô nhân vật, menu không có "Thành tích", `#/thanh-tich` về trang chủ.
- **TC-10.26** Trang quản trị: bật/tắt công tắc, đổi trần ngày, xem bảng XP tuần lớp 12A1.
- **TC-10.27** Cả 70 hình (7 × 10) vẽ được, không lỗi console; chụp lưới hình cho giáo viên duyệt.

Khách hàng (agent `khach-hang`, sau Kiểm thử): chấm M1–M7, đặc biệt: lần đầu vào có rối không (M5), có cách "cày" XP nào lọt không, câu thoại có vui không.

## Thứ tự làm
1. Máy chủ: hằng số, trang tính, `xpAward_`, móc vào 4 chỗ, 3 action mới, kiểm thử backend.
2. `nhan-vat.js`: chuyển hình Tinh tú, Tu tiên; vẽ 50 hình mới; ảnh lưới để duyệt.
3. Câu thoại mặc định (khoảng 200 câu) — gửi giáo viên đọc trước khi chép vào `setup()`.
4. Giao diện học sinh (5 màn), giao diện giáo viên, CSS.
5. Soát code → Kiểm thử → Khách hàng → Báo cáo (`docs/bao-cao/pha-10.md`, ảnh `docs/bao-cao/anh/pha-10/`).

## Sửa đặc tả 10/12/2026 (giáo viên duyệt sau khách hàng dùng thử)
- `NOP` (+20) và `LUYEN` (+10) cần thêm: đúng ≥ 1/3 số câu (`XP_TI_LE_DUNG`). Đề thi đúng ít hơn vẫn được `DUNG` (+1/câu); kết quả có `lyDo = IT_DUNG`, `canDung` = số câu đúng tối thiểu. Trang kết quả ghi "Đúng từ N câu trở lên mới nhận +20 XP nộp đề" (luyện tập: "+10 XP luyện tập").
- `GHI_CHU` cần ghi chú ≥ 3 từ khác nhau (`XP_GHI_CHU_TU`), ngoài điều kiện ≥ 10 ký tự: "aaaaaaaaaaaa", "sai sai sai" không được thưởng.
- Trang chủ: ô nhân vật một dòng (hình 40 px, tên cấp, "Hôm nay +N XP", thanh XP); câu chào ẩn, bấm nút 💬 mới hiện (chấm xanh khi chưa xem hôm nay). Trên điện thoại (≤ 640 px) 4 ô số liệu trang chủ xếp một hàng. Nút "Bắt đầu làm bài" của đề đầu tiên nằm trong màn hình 390 × 844 (e2e kiểm).
- Code.gs **1.11.2**. Kiểm thử thêm: 3 trong `tests/pha10.test.js`, 3 trong `tests/pha10.e2e.js`.
