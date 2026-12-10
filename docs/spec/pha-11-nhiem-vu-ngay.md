# Pha 11 — Nhiệm vụ ngày theo điểm yếu

**Trạng thái: Đã duyệt 10/12/2026** — giáo viên chốt Q1–Q6 theo đề xuất (thiết kế + đặc tả 09/12/2026). Trang mẫu: `docs/spec/mau/pha-11.html` (7 màn, đổi màn bằng `#s1` … `#s7`).

## Tóm tắt cho giáo viên
- Mỗi ngày mỗi em có **3 nhiệm vụ**, đều là **việc học thật**: một việc **Làm đề**, một việc **Sửa lỗi**, một việc **Hiểu lỗi**.
- Máy **chọn theo chỗ em đang yếu**: bài em sai nhiều nhất, câu còn đỏ trong Sổ tay, loại lỗi em hay lặp lại, câu sai chưa ghi chú. Mỗi nhiệm vụ ghi rõ "Vì sao" để em hiểu.
- Chỉ tính khi làm **nghiêm túc**, cùng luật Pha 10: làm ít nhất **nửa số câu** và **1/3 thời gian**; câu Sổ tay phải **lên màu thật**; ghi chú phải **đủ 10 chữ**.
- Xong mỗi nhiệm vụ **+10 XP**, xong cả 3 thêm **+15 XP** (tối đa 45 XP/ngày). Có tính vào trần 250 XP/ngày hay không: thầy chọn ở **Q1**.
- Trang chủ thêm **một ô gọn** "Nhiệm vụ hôm nay" ngay dưới ô nhân vật, mỗi dòng có nút "Làm ngay →". Xong cả 3 thì ô thu lại còn một dòng. Nút "Bắt đầu làm bài" vẫn thấy được sau tối đa một lần cuộn trên điện thoại.
- Trang kết quả ghi "✓ Nhiệm vụ … +10" và tiến độ còn lại. Mục Thành tích thêm thẻ **Nhiệm vụ** (hôm nay, 7 ngày qua, cách chọn).
- Giáo viên có công tắc **`CHO_NHIEM_VU`** (mặc định **bật**, chỉ có tác dụng khi `CHO_THANH_TICH` bật). Bảng lớp thêm 2 cột: nhiệm vụ hôm nay, số ngày đủ nhiệm vụ trong tuần.
- Code.gs lên **1.12.0**. Thầy dán chung ở **đợt A** (sau Pha 13), không dán riêng pha này.

## Khớp mục tiêu
| Mục tiêu | Khớp thế nào |
|---|---|
| M3 khắc phục lỗi sai nhanh | Trực tiếp: 2/3 nhiệm vụ mỗi ngày là sửa câu Sổ tay, ghi chú lỗi, ôn loại lỗi lặp lại. |
| M1 làm đề tốt hơn | Mỗi ngày có một nhiệm vụ Làm đề, ưu tiên đề thi đang mở và đề nhanh đúng bài em yếu. |
| M6 hứng thú, thói quen | Mục tiêu nhỏ, rõ, làm được trong 30–45 phút; tick xanh, XP thưởng, 7 ngày qua. |
| M4 đánh giá năng lực | Nhiệm vụ gợi ý từ dữ liệu điểm yếu; giáo viên thấy em nào bỏ nhiệm vụ (Pha 12 dùng tiếp cho "Cần nhắc"). |
| M2 cải thiện điểm | Gián tiếp: luyện đúng bài, đúng loại lỗi hay mất điểm. |
| M5 dễ dùng | Một ô 3 dòng, mỗi dòng một nút đi thẳng tới việc cần làm; không thêm menu. |

Khớp 6/7 (M1–M6). Không khớp M7 (Pha 18 "nước rút" sẽ dùng lại bộ chọn nhiệm vụ).

## Quyết định đã chốt
1. (09/12/2026) Thứ tự pha: Pha 11 là "Nhiệm vụ ngày theo điểm yếu"; nằm sau công tắc `CHO_THANH_TICH`; dán Code.gs ở đợt A (QUYET-DINH mục 8).
2. (09/12/2026) Trang chủ chỉ có một ô gọn cho nhân vật, chuỗi ngày, nhiệm vụ hôm nay; nút Làm đề nổi bật nhất (QUYET-DINH mục 4, Bổ sung 1).
3. Luật "nghiêm túc" và XP gốc giữ như Pha 10 (≥ 1/2 số câu, ≥ 1/3 thời gian, đúng ≥ 1/3 số câu từ 10/12; ghi chú ≥ 3 từ khác nhau; trần ngày `XP_TOI_DA_NGAY`).
4. (10/12/2026) Giáo viên chốt Q1–Q6 theo đề xuất: XP nhiệm vụ ngoài trần; +10 / +15; đổi 1 việc/ngày cùng nhóm; 3 câu; ngày thiếu việc thì giao ít hơn; chuỗi ngày không bắt buộc nhiệm vụ.
5. (10/12/2026) Giáo viên chọn **thu gọn** trang chủ: nhiệm vụ chỉ là **một dòng trong ô nhân vật** ("Nhiệm vụ k/n · việc tiếp theo · nút đi làm"), nút "Bắt đầu làm bài" phải nằm trong màn hình đầu (390 × 844) như Pha 10. Danh sách đủ, gợi ý, Vì sao, đổi nhiệm vụ ở Thành tích → Nhiệm vụ. Thay mục 7.1, 7.2 và TC-11.18 bên dưới.
6. (10/12/2026) Sau khách hàng dùng thử, giáo viên duyệt: `GHI_CHU` không tính câu loại `DOAN_MO` (vẫn +2 XP ghi chú); `DE_NHANH` chọn bài theo số câu hổng kiến thức **còn đỏ/vàng** từ **bài làm nghiêm túc** (bài có XP NOP/DUNG/LUYEN/MUC_TIEU; bài trước khi có nhật ký XP thì tính); `SUA_CAU` chỉ giao khi đề khắc phục dựng được (câu gốc làm lại được hoặc kho có câu cùng bài/chương); một sự kiện vẫn đếm cho mọi nhiệm vụ khớp (giữ §3).

## Câu hỏi cho giáo viên
- **Q1. XP nhiệm vụ có tính vào trần 250 XP/ngày không?** Đề xuất: **không tính vào trần** (vẫn cộng vào "XP hôm nay" để em thấy). Lý do: nhiệm vụ đã tự giới hạn (tối đa 45 XP/ngày, 3 việc cố định); em chăm nhất, đã chạm trần, mà xong nhiệm vụ lại nhận 0 XP thì rất hụt hẫng và dạy em "làm thêm không có ích". Trần 250 vẫn chặn cày các việc lặp lại.
- **Q2. Mức thưởng.** Đề xuất: **+10 mỗi nhiệm vụ, +15 khi xong cả 3** (tổng 45). Lý do: bằng một đề luyện tập (+10) cho mỗi việc; phần thưởng "đủ 3" khuyến khích làm cả phần sửa lỗi, không chỉ làm đề. Một ngày học điển hình (Pha 10 ≈ 100 XP) thành ≈ 145 XP; lên cấp 10 nhanh hơn khoảng 30%, vẫn mất khoảng 2,5 tháng.
- **Q3. Cho em đổi nhiệm vụ không?** Đề xuất: **được đổi 1 nhiệm vụ mỗi ngày**, chỉ khi nhiệm vụ đó chưa bắt đầu, và chỉ đổi sang việc **cùng nhóm** (Làm đề ↔ Làm đề…). Lý do: có hôm em không đủ 50 phút cho đề thi; không có nút đổi thì em dễ bỏ cả ô. Đổi cùng nhóm nên không né được phần sửa lỗi.
- **Q4. Số câu của nhiệm vụ Sửa lỗi và Ghi chú.** Đề xuất: **3 câu** (ít hơn nếu Sổ tay còn ít hơn 3 câu phù hợp; tối thiểu 1). Lý do: 3 câu mất khoảng 10–15 phút, vừa một tối 30–45 phút cùng một đề nhanh.
- **Q5. Ngày không có nhiệm vụ phù hợp** (luyện tập tắt, không có đề mở, Sổ tay trống). Đề xuất: **hiện ít nhiệm vụ hơn (1–2), không bịa việc**; nếu 0 nhiệm vụ thì ẩn ô. Thưởng "đủ cả" (+15) tính khi xong **hết các nhiệm vụ được giao** trong ngày, kể cả khi chỉ có 1–2. Lý do: không bắt em làm việc vô nghĩa chỉ để đủ 3.
- **Q6 (để biết trước cho Pha 12). Chuỗi ngày có tính theo nhiệm vụ không?** Đề xuất: chuỗi ngày giữ khi em có **ít nhất 1 hoạt động học nghiêm túc** trong ngày, **không bắt buộc** xong nhiệm vụ; xong đủ nhiệm vụ chỉ thêm điểm thưởng. Lý do: ngày bận em vẫn giữ được chuỗi bằng một đề nhanh. Pha 12 chốt chi tiết; Pha 11 chỉ ghi sẵn lịch sử 7 ngày để Pha 12 dùng.

## Phạm vi
**Làm:** bộ chọn 3 nhiệm vụ mỗi ngày theo điểm yếu; đếm tiến độ khi em nộp đề, sửa câu Sổ tay, ghi chú lỗi; thưởng XP nhiệm vụ; đổi 1 nhiệm vụ/ngày (Q3); ô "Nhiệm vụ hôm nay" ở trang chủ; dòng nhiệm vụ ở trang kết quả và sau khi lưu ghi chú Sổ tay; thẻ Nhiệm vụ trong mục Thành tích; công tắc `CHO_NHIEM_VU` và 2 cột ở bảng lớp của giáo viên; tình huống câu thoại mới `NV_XONG`.
**Không làm (pha sau):** chuỗi ngày, ngày lười, thẻ giữ lửa (Pha 12); danh sách "Cần nhắc" (Pha 12); nhiệm vụ nhóm, mục tiêu tuần chung (Pha 13); huy hiệu, kể cả huy hiệu "xong nhiệm vụ N ngày" (Pha 14); nhiệm vụ nước rút trước kỳ thi (Pha 18); thử thách tháng (Pha 19).
**Không làm:** giáo viên tự giao nhiệm vụ riêng cho từng em (Hoãn; cần màn hình riêng, để sau khi xem học sinh dùng thực tế); nhắc nhở qua email/thông báo đẩy.

## Thiết kế kỹ thuật

### 1. Danh sách nhiệm vụ
Mỗi nhiệm vụ thuộc một **nhóm**. Mỗi ngày tối đa **một nhiệm vụ mỗi nhóm**.

| Mã | Nhóm | Chữ hiện cho em | Được chọn khi | Đếm khi (đều phải "nghiêm túc") | Cần |
|---|---|---|---|---|---|
| `DE_THI` | A Làm đề | Làm đề thi: *tên đề* | Có đề thi đang mở em **chưa nộp lượt nào**; chọn đề **hạn gần nhất** | Nộp một đề thi đủ điều kiện `NOP` của Pha 10 (≥ 1/2 câu, ≥ 1/3 giờ, lượt 1–2), đề bất kỳ | 1 |
| `DE_NHANH` | A Làm đề | Làm 1 đề nhanh 10 phút · *bài X* | Luyện tập bật **và** tìm được bài gợi ý (dưới đây) | Nộp một đề luyện kiểu `NHANH` đủ điều kiện `LUYEN`, bài bất kỳ | 1 |
| `LUYEN_DE` | A Làm đề | Làm 1 đề luyện tập | Luyện tập bật (dự phòng khi không có hai việc trên) | Nộp một đề luyện bất kỳ kiểu nào đủ điều kiện `LUYEN` | 1 |
| `SUA_CAU` | B Sửa lỗi | Sửa *N* câu đỏ/vàng trong Sổ tay | Sổ tay bật, luyện tập bật, có ≥ 1 câu chưa xanh còn làm lại được (`!x.go`) | Mỗi câu gốc **lên màu** và đủ điều kiện thưởng `KHAC_PHUC` của Pha 10 (chưa từng thưởng màu đó) | N = min(3, số câu) (Q4) |
| `CAU_SAI` | B Sửa lỗi | Luyện lại câu đã sai | Sổ tay tắt (hoặc hết câu làm lại được) nhưng luyện tập bật và có câu sai (`wrongList_`) | Nộp một đề luyện kiểu `CAU_SAI` đủ điều kiện `LUYEN` | 1 |
| `GHI_CHU` | C Hiểu lỗi | Ghi chú lỗi cho *N* câu sai | Sổ tay bật, có câu sai em **chưa tự phân loại** (`nguon ≠ HS`) và chưa thưởng `GHI_CHU` | Mỗi câu đủ điều kiện `GHI_CHU` của Pha 10 (em chọn loại lỗi + ghi chú ≥ 10 ký tự, lần đầu) | N = min(3, số câu) (Q4) |
| `ON_LOI` | C Hiểu lỗi | Làm đề "Ôn một lỗi: *tên lỗi*" | Sổ tay bật, luyện tập bật, có loại lỗi "sai ngớ ngẩn" đang **lặp lại** (`tongHop.saiNgoo[].lapLai`) | Nộp một đề luyện kiểu `KHAC_PHUC` đủ điều kiện `LUYEN` | 1 |

**Bài gợi ý cho `DE_NHANH`:** lấy từ Sổ tay `tongHop.chuong` (đã sắp nặng nhất trước): chương đầu tiên chưa xanh → bài có nhiều câu sai nhất trong chương đó, **và** bài đó có câu trong pool luyện tập. Không có Sổ tay hoặc không tìm được bài thì không chọn `DE_NHANH`.

### 2. Cách chọn 3 nhiệm vụ cho em (theo điểm yếu)
Chạy **một lần mỗi ngày** (lần đầu em mở web trong ngày, giờ Việt Nam), rồi giữ cố định tới hết ngày.
1. **Nhóm A (Làm đề):** `DE_THI` → nếu không có thì `DE_NHANH` → nếu không có thì `LUYEN_DE`.
2. **Nhóm B (Sửa lỗi):** `SUA_CAU` (lý do ghi "Sổ tay còn *k* câu đỏ" nếu có câu đỏ, ngược lại "… câu vàng") → nếu không có thì `CAU_SAI`.
3. **Nhóm C (Hiểu lỗi):** nếu có **≥ 3 câu chưa phân loại** thì `GHI_CHU` (phân loại trước mới biết mình yếu gì) → nếu không thì `ON_LOI` (lỗi lặp lại) → nếu không thì `GHI_CHU` (còn 1–2 câu).
4. Nhóm nào không có việc phù hợp thì **bỏ trống** (Q5), không lấy việc nhóm khác bù.
5. Mỗi nhiệm vụ có câu **"Vì sao"** sinh từ dữ liệu: "Bài em sai nhiều nhất trong Sổ tay (4 câu)", "Sổ tay còn 7 câu đỏ", "Lỗi *Tính toán* em lặp lại ở 3 đề", "Còn 5 câu chưa phân loại lỗi", "Đề hết hạn 21:00 thứ Sáu".
6. Không dùng số ngẫu nhiên: cùng dữ liệu thì cùng kết quả (dễ kiểm thử, em tải lại trang không thấy đổi).

**Đổi nhiệm vụ (Q3):** em chọn một nhiệm vụ có `da = 0`, máy đưa danh sách việc **cùng nhóm** còn đủ điều kiện (trừ việc đang giao), em chọn một. Mỗi ngày 1 lần (`doi = 1`). Nhóm không còn việc khác thì nút đổi của nhiệm vụ đó ẩn.

### 3. Đếm tiến độ và chống "cày"
- Tiến độ chỉ tăng qua các **sự kiện XP đã có của Pha 10**, sau khi đã qua điều kiện nghiêm túc và giới hạn từng loại (`XP_GIOI_HAN`), **trước** khi áp trần ngày. Nghĩa là: chạm trần 250 vẫn đếm nhiệm vụ; bài làm qua loa thì không có sự kiện nên không đếm.
  - `NOP` → `DE_THI`.
  - `LUYEN` (thêm trường `kieu` vào sự kiện) → `LUYEN_DE` (mọi kiểu), `DE_NHANH` (kiểu `NHANH`), `CAU_SAI` (kiểu `CAU_SAI`), `ON_LOI` (kiểu `KHAC_PHUC`).
  - `KHAC_PHUC` → `SUA_CAU` (mỗi câu gốc một lần).
  - `GHI_CHU` → `GHI_CHU` (mỗi câu một lần).
- Mỗi nhiệm vụ nhớ danh sách **nguồn đã đếm** (`k`: mã bài hoặc khóa câu) để một bài / một câu không đếm hai lần.
- Bài nộp hai lần cùng lúc: đã có khóa `xpo_<mã lượt>` của Pha 10 → lần hai không có sự kiện → không đếm lại.
- Hoạt động **trước khi** nhiệm vụ hôm nay được tạo (ví dụ tab mở qua đêm rồi nộp ngay sau 0 giờ) không đếm. Trường hợp hiếm, chấp nhận; giao diện gọi lại `xpMe` khi thấy đã sang ngày mới.
- Không có nhiệm vụ "đăng nhập", "mở trang", "xem lời giải": chỉ việc học có kết quả kiểm chứng được.

### 4. Thưởng XP
- Thêm vào `XP_LUAT`: `NV: 10` (xong một nhiệm vụ), `NV_DU: 15` (xong hết nhiệm vụ được giao trong ngày, Q5).
- Thưởng ngay trong cùng lần `xpAward_` làm nhiệm vụ đạt đủ, ghi `NhatKyXP` với `ma = NV` (`nguon` = mã nhiệm vụ, ví dụ `NV:SUA_CAU`) và `ma = NV_DU`.
- Theo **Q1** (đề xuất): `NV`, `NV_DU` **bỏ qua trần ngày** nhưng vẫn cộng vào `xpNgay`, `xpTuan`, `xp`. Nếu thầy chọn "tính trong trần" thì chỉ cần bỏ hai mã này khỏi danh sách `XP_NGOAI_TRAN`.
- Công tắc `CHO_THANH_TICH` hoặc `CHO_NHIEM_VU` tắt: **không tạo nhiệm vụ, không thưởng `NV`** (khác XP gốc vẫn tính âm thầm: nhiệm vụ em không thấy thì không có nghĩa).

### 5. Dữ liệu (chỉ thêm; theo luật 00-quy-trinh §6)
- **`ThanhTich`**: thêm **một cột cuối** `nhiemVu` (nhãn "Nhiệm vụ (JSON)"), khai báo trong `SCHEMA`. Không tạo trang tính mới: hàng của em đã được đọc trong khóa ở `xpAward_`, thêm cột thì không phải đọc thêm trang nào.
  ```
  { "ngay": "2026-12-09",
    "ds": [ {"ma":"DE_NHANH","nh":"A","can":1,"da":0,"k":[],"goi":{"bai":"…"},"vs":"Bài em sai nhiều nhất trong Sổ tay (4 câu)","xong":0},
            {"ma":"SUA_CAU","nh":"B","can":3,"da":1,"k":["<khóa câu>"],"vs":"Sổ tay còn 7 câu đỏ","xong":0},
            {"ma":"GHI_CHU","nh":"C","can":3,"da":0,"k":[],"vs":"Còn 5 câu chưa phân loại lỗi","xong":0} ],
    "doi": 0, "du": 0,
    "lich": { "2026-12-03": [3,3], "2026-12-04": [2,3], … },   // 7 ngày gần nhất: [số xong, số giao]
    "tuan": "2026-12-07", "duTuan": 2 }                        // số ngày đủ nhiệm vụ trong tuần
  ```
  Khi `ngay` khác hôm nay: chép kết quả hôm cũ vào `lich` (giữ 7 ngày), cập nhật `duTuan` (về 0 khi sang tuần), rồi tạo bộ mới. Ô trống / JSON hỏng = chưa có nhiệm vụ.
- **`CaiDat`**: thêm `CHO_NHIEM_VU` (CO/KHONG, mặc định **CO**; ô trống = CO), đưa vào `EDITABLE_SETTINGS`.
- **`LoiThoai`**: thêm tình huống `NV_XONG` (xong hết nhiệm vụ) vào `XP_TINH_HUONG`; khoảng 20 câu mặc định (gửi giáo viên đọc trước, như Pha 10). `setup()` chỉ chép câu `NV_XONG` khi trang chưa có câu nào của tình huống này (không đụng câu thầy đã sửa).
- Không đổi `SoTay`, `KetQua`, `KetQuaLuyenTap`.

### 6. Máy chủ (Code.gs 1.12.0; `FEATURES` thêm `"nhiemVu"`)
- **`nvOn_()`** = `thanhTichOn_()` và `CHO_NHIEM_VU` khác KHONG.
- **`nvPick_(st, now)`**: trả danh sách nhiệm vụ theo §2. Đọc: `nbCompute_(st)` (khi Sổ tay bật), danh sách đề đang mở + kết quả của em (như `apiListExams_`), `practiceOn_()`, `practiceCandidates_(st)` (chỉ để biết bài gợi ý có câu), `wrongList_(st)` (chỉ khi cần `CAU_SAI`). Không ghi.
- **`nvEnsure_(st, now)`**: trong `withLock_`, đọc hàng `ThanhTich` (fresh); nếu `nhiemVu.ngay` khác hôm nay thì cuộn lịch sử + gọi `nvPick_` + ghi hàng. Gọi từ `xpSummary_` (tức `bootstrap` và `xpMe`) khi `nvOn_()`. `nvPick_` chạy **ngoài** khóa trước, rồi mới vào khóa để ghi (khóa ngắn); trong khóa kiểm tra lại `ngay` để hai tab cùng mở không tạo hai lần.
- **`xpAward_`** (sửa nhỏ, giữ nguyên chữ ký): sau vòng cộng XP, nếu `nvOn_()` và `nhiemVu.ngay` là hôm nay thì `nvTick_(s, evs đã qua giới hạn loại)`: tăng `da` theo §3, đánh dấu `xong`, đẩy thêm sự kiện `NV` / `NV_DU` (bỏ qua trần theo Q1). Kết quả trả thêm `nv: { ds, moiXong: [ma], du: bool }`. Mọi lỗi trong phần nhiệm vụ được bắt riêng, **không làm hỏng XP gốc hay việc nộp bài**.
- Sự kiện `LUYEN` thêm trường `kieu` (từ `p.kieu`) trong `xpForPractice_`.
- **`xpView_`**: thêm `nv` (danh sách rút gọn `{ma, chu, can, da, xong}` + `moiXong`, `du`); nếu `du` vừa thành 1 thì thêm câu thoại `NV_XONG`.
- **`xpForNotes_`** trả kết quả có `nv` → `apiNotebookTag_` / `apiNotebookNote_` trả thêm trường `xp` (như trang kết quả) **chỉ khi** `nvOn_()` và có nhiệm vụ vừa đổi tiến độ. (Pha 10 không trả XP ở đây; Pha 11 cần để hiện "✓ Nhiệm vụ" ngay sau khi lưu ghi chú.)
- **`xpSummary_`** thêm `nv: { ds:[{ma, nh, chu, goi, vs, can, da, xong}], doi, du, lich7:[[xong, giao]…], duTuan, luat:{NV:10, NV_DU:15} }` khi `nvOn_()`; tắt thì không có trường `nv`.
- **Action mới**
  | Action | Ai | Việc |
  |---|---|---|
  | `nvDoi` | Học sinh | `{ma}` → trả danh sách việc thay thế cùng nhóm (`{chon:[…]}`); gọi lại kèm `{ma, moi}` → thay, đặt `doi = 1`, trả `nv` mới. Lỗi: "Hôm nay em đã đổi 1 lần rồi.", "Chỉ đổi được nhiệm vụ chưa bắt đầu.", "Nhiệm vụ ngày đang tắt." |
- **`adminXpLop`** thêm mỗi em `nvHomNay: [xong, giao]` và `nvTuan` (= `duTuan`, 0 nếu khác tuần), `bat` thêm `nhiemVu: nvOn_()`. Không trả PIN, email.
- `apiPublicConfig_` thêm `nhiemVu: nvOn_()`.

### 7. Giao diện học sinh (theo trang mẫu)
Chỉ hiện khi `App.has('nhiemVu')` **và** `pub.thanhTich` **và** `pub.nhiemVu` **và** `xp.nv.ds` có ít nhất 1 nhiệm vụ.
1. **Trang chủ** (màn `#s1`) — *đã thay bằng quyết định 5: một dòng `.nv-strip` trong ô nhân vật, chỉ hiện việc tiếp theo*: ô `.nv-box` ngay dưới ô nhân vật `.gm-card`, trên `.stats`. Tiêu đề "Nhiệm vụ hôm nay k/n", bên phải "Xong cả n: +45 XP". Mỗi dòng: vòng tròn (xanh ✓ khi xong), chữ nhiệm vụ, dòng nhỏ gợi ý, "da/can", nút "Làm ngay →" đi thẳng:
   - `DE_THI` → trang làm đề của đề gợi ý; `DE_NHANH` → luyện tập, mở sẵn đề nhanh của bài gợi ý; `LUYEN_DE` → trang Luyện tập; `CAU_SAI` → bắt đầu "Luyện câu đã sai"; `SUA_CAU` → Sổ tay lọc câu đỏ/vàng; `GHI_CHU` → Sổ tay lọc câu chưa phân loại; `ON_LOI` → đề khắc phục mẫu `MOT_LOI` với loại lỗi gợi ý.
   - Dòng đã xong: gạch chữ, hiện "+10" thay cho nút.
2. **Xong hết** (màn `#s2`): ô thu lại còn **một dòng** "Xong cả 3 nhiệm vụ hôm nay! +45 XP · mai có nhiệm vụ mới", chạm vào → `#/thanh-tich/nhiem-vu`.
3. **Trang kết quả** (màn `#s3`): trong ô `.gm-xp` của Pha 10 thêm dòng "✓ Nhiệm vụ: … +10" (và "★ Xong cả 3 nhiệm vụ hôm nay +15"), dưới đó khung `.nv-res` "Nhiệm vụ hôm nay k/n" với các dòng còn lại (nút "Làm ngay →" cho việc chưa xong). Ô "Tiếp theo" ưu tiên gợi ý nhiệm vụ còn lại nếu có.
4. **Xong hết nhiệm vụ** (màn `#s4`): khung `.nv-all` "Xong cả 3 nhiệm vụ!" + câu thoại `NV_XONG`. Hiện ở trang kết quả hoặc dưới hộp phân loại lỗi của Sổ tay (việc nào làm xong cuối). Một lần cho mỗi ngày (ghi nhớ trong máy). Hiệu ứng tôn trọng `prefers-reduced-motion`.
5. **Thành tích → thẻ Nhiệm vụ** (màn `#s5`, `#/thanh-tich/nhiem-vu`): thanh thẻ "Nhân vật | Nhiệm vụ" (Huy hiệu, Chuỗi ngày chưa hiện, như Pha 10). Danh sách hôm nay kèm nhãn nhóm và "Vì sao: …"; nút "⇄ Đổi 1 nhiệm vụ" (ẩn khi đã đổi hoặc không có việc nào đổi được); "7 ngày qua" (ô màu theo số nhiệm vụ xong); "Nhiệm vụ được chọn thế nào?" + bảng thưởng (lấy số từ máy chủ).
6. **Đổi nhiệm vụ** (màn `#s6`): bảng trượt từ dưới lên, danh sách việc thay thế cùng nhóm, nút "Giữ nguyên" / "Đổi nhiệm vụ".
7. **Điện thoại 390 × 844**: ô nhiệm vụ tối đa 3 dòng, mỗi dòng ≤ 2 dòng chữ; nút "Bắt đầu làm bài" của đề đang mở vẫn thấy sau tối đa **một** lần cuộn (trang mẫu đo được đáy nút ở 941 px < 2 × 844).
- CSS `.nv-*` chuyển từ trang mẫu vào `assets/css/style.css`.

### 8. Giao diện giáo viên (màn `#s7`)
- Tab **Cài đặt**, khung "Thành tích (game hóa)" thêm dòng công tắc **Nhiệm vụ ngày** (`CHO_NHIEM_VU`) và dòng chỉ đọc "XP nhiệm vụ: +10 mỗi nhiệm vụ, +15 khi xong cả 3".
- Bảng "XP tuần theo lớp" thêm 2 cột: **NV hôm nay** (`2/3`) và **Ngày đủ NV** (`4/7`). Chỉ hiện khi máy chủ có `nhiemVu`.

### 9. Tương thích
- Giao diện mới + máy chủ cũ (1.8.0, 1.10.0, 1.11.0): không có `"nhiemVu"` → không có ô nhiệm vụ, không gọi `nvDoi`, thẻ Nhiệm vụ không hiện.
- Giao diện cũ + máy chủ mới: trường `nv` bị bỏ qua; XP gốc chạy như Pha 10. `apiNotebookTag_`/`apiNotebookNote_` trả thêm trường `xp` không làm hỏng giao diện cũ (chỉ thêm trường).
- Sheet cũ: thiếu cột `nhiemVu` thì `headerOf_` tự thêm khi ghi; thiếu khóa `CHO_NHIEM_VU` = bật.
- Lỗi trong phần nhiệm vụ: nộp bài, XP gốc, Sổ tay vẫn chạy; chỉ thiếu ô nhiệm vụ.
- Hiệu năng: `nvPick_` chạy **một lần mỗi em mỗi ngày** (lần mở đầu tiên); các lần `bootstrap` sau chỉ đọc cột `nhiemVu` đã có. Đo thời gian `bootstrap` lần đầu trong ngày ở báo cáo (mục tiêu: chậm thêm không quá 1 giây so với Pha 10).

### 10. Việc giáo viên cần làm (ghi vào `docs/VIEC-GIAO-VIEN.md`, làm ở đợt A sau Pha 13)
1. Dán Code.gs 1.12.0+ (bản đợt A), chạy `setup`, triển khai Phiên bản mới.
2. Đọc khoảng 20 câu thoại `NV_XONG` trong trang tính `LoiThoai`.
3. Nhiệm vụ ngày bật sẵn; muốn tắt thì tắt `CHO_NHIEM_VU` ở tab Cài đặt.

## Kiểm thử
Backend (`tests/backend.test.js`, giả lập Sheet):
- **TC-11.1** Em có đề thi mở chưa làm, Sổ tay 7 câu đỏ, 5 câu chưa phân loại → nhiệm vụ = `DE_THI` (đề hạn gần nhất), `SUA_CAU` can 3, `GHI_CHU` can 3; có câu "Vì sao" đúng số liệu.
- **TC-11.2** Không có đề mở, Sổ tay có bài sai nhiều nhất → nhóm A là `DE_NHANH` với đúng bài đó. Không có Sổ tay → `LUYEN_DE`.
- **TC-11.3** Có loại lỗi lặp lại, chỉ 1 câu chưa phân loại → nhóm C là `ON_LOI` với đúng loại lỗi; có 3 câu chưa phân loại → `GHI_CHU`.
- **TC-11.4** Luyện tập tắt, không có đề mở, Sổ tay trống → 0 nhiệm vụ, `xpMe.nv.ds` rỗng (Q5). Chỉ 1 nhiệm vụ → xong 1 là `NV_DU`.
- **TC-11.5** Gọi `xpMe` 3 lần trong ngày → cùng nhiệm vụ, chỉ ghi `ThanhTich` 1 lần; qua 0 giờ (giờ VN) → bộ mới, `lich` có ngày cũ `[xong, giao]`, giữ tối đa 7 ngày.
- **TC-11.6** Nộp đề nhanh nghiêm túc → `DE_NHANH` xong, `+10 LUYEN` và `+10 NV`; nộp đề nhanh trống (0 câu, 5 giây) → không đếm, không `NV`.
- **TC-11.7** Bài khắc phục làm 3 câu gốc đỏ → vàng → `SUA_CAU` 3/3, `+10 NV`; làm lại cùng câu cùng màu → không đếm thêm.
- **TC-11.8** Ghi chú "ok" (2 ký tự) → không đếm; ghi chú 12 ký tự, em chọn loại lỗi → đếm; sửa lại ghi chú câu đó → không đếm lần hai. `apiNotebookNote_` trả `xp.nv` khi có tiến độ.
- **TC-11.9** Xong nhiệm vụ thứ ba → có cả `NV` và `NV_DU` (+15), `du = 1`, câu thoại `NV_XONG`; `NhatKyXP` có hàng `NV:<mã>` và `NV_DU`.
- **TC-11.10** (Q1) Em đã có 250 XP hôm nay, xong một nhiệm vụ → `LUYEN` nhận 0 (chạm trần) nhưng nhiệm vụ vẫn đếm và `NV` nhận đủ +10; `xpNgay` = 260.
- **TC-11.11** Nộp hai lần cùng lúc cùng bài → nhiệm vụ chỉ đếm một lần, `NV` chỉ một hàng.
- **TC-11.12** `nvDoi`: đổi nhiệm vụ có `da = 0` sang việc cùng nhóm → được; đổi lần hai trong ngày → lỗi; đổi nhiệm vụ đã có tiến độ → lỗi; việc thay thế khác nhóm → lỗi.
- **TC-11.13** `CHO_NHIEM_VU = KHONG` (hoặc `CHO_THANH_TICH = KHONG`) → `xpMe` không có `nv`, không tạo nhiệm vụ, nộp bài không có `NV`, `nvDoi` báo "Nhiệm vụ ngày đang tắt."; XP gốc vẫn cộng như Pha 10.
- **TC-11.14** Lỗi trong phần nhiệm vụ (giả lập JSON `nhiemVu` hỏng hoặc `nvPick_` ném lỗi) → nộp bài thành công, XP gốc đúng, kết quả không có `nv`.
- **TC-11.15** Sheet cũ chưa có cột `nhiemVu` và khóa `CHO_NHIEM_VU` → chạy đúng, cột tự thêm ở cuối; dữ liệu `ThanhTich` cũ (Pha 10) đọc được.
- **TC-11.16** `adminXpLop` có `nvHomNay`, `nvTuan` đúng; học sinh gọi → lỗi quyền; không có PIN, email.
- **TC-11.17** Kết quả chọn nhiệm vụ không ngẫu nhiên: cùng dữ liệu, gọi `nvPick_` hai lần → giống hệt.

E2E (`tests/e2e.js`, dev-server, 390 × 844 và 1280 × 800; chạy cả máy chủ mới và `SERVER_COMPAT`):
- **TC-11.18** (sửa theo quyết định 5) Bật công tắc: trang chủ có dòng "Nhiệm vụ k/n" trong ô nhân vật, trên các ô thống kê, chỉ một nút (việc đầu tiên chưa xong); nút "Bắt đầu làm bài" nằm trong màn hình đầu ở 390 × 844.
- **TC-11.19** Bấm "Làm ngay →" của từng loại nhiệm vụ → mở đúng trang (đề nhanh đúng bài, Sổ tay đúng bộ lọc, đề khắc phục đúng loại lỗi).
- **TC-11.20** Làm đề nhanh đủ điều kiện → trang kết quả có "✓ Nhiệm vụ … +10" và khung tiến độ; quay lại trang chủ → dòng đó đã xanh.
- **TC-11.21** Xong cả 3 → khung "Xong cả 3 nhiệm vụ!" hiện một lần; ô trang chủ thu còn một dòng; tải lại trang không hiện lại khung.
- **TC-11.22** Thành tích → thẻ Nhiệm vụ: có "Vì sao", 7 ngày qua, đổi một nhiệm vụ thành công; nút đổi ẩn sau khi đổi.
- **TC-11.23** Tắt `CHO_NHIEM_VU` hoặc máy chủ cũ → không có ô nhiệm vụ, không có thẻ Nhiệm vụ, `#/thanh-tich/nhiem-vu` về `#/thanh-tich`; ô nhân vật Pha 10 vẫn như cũ.
- **TC-11.24** Trang quản trị: bật/tắt `CHO_NHIEM_VU`; bảng lớp có 2 cột mới.
- **TC-11.25** Không lỗi console; câu thoại không còn `{…}` chưa thay.

Khách hàng (agent `khach-hang`, sau Kiểm thử): chấm M1–M7, hỏi riêng: nhiệm vụ có đúng chỗ em yếu không, có thấy bị ép không, có cách nào xong nhiệm vụ mà không học thật không, ô trang chủ có làm rối không (M5).

## Thứ tự làm
1. Máy chủ: cột `nhiemVu`, `CHO_NHIEM_VU`, `nvPick_`, `nvEnsure_`, `nvTick_` trong `xpAward_`, `NV`/`NV_DU`, `nvDoi`, sửa `xpSummary_`/`xpView_`/`adminXpLop`/2 action Sổ tay; kiểm thử backend TC-11.1–11.17.
2. Câu thoại `NV_XONG` (khoảng 20 câu) — gửi giáo viên đọc trước khi chép vào `setup()`.
3. Giao diện học sinh (ô trang chủ, trang kết quả, Sổ tay, thẻ Nhiệm vụ, bảng đổi), giao diện giáo viên, CSS `.nv-*`.
4. Soát code → Kiểm thử → Khách hàng → Báo cáo (`docs/bao-cao/pha-11.md`, ảnh `docs/bao-cao/anh/pha-11/`).
