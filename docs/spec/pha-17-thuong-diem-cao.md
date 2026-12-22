# Pha 17 — Thưởng điểm thi cao: Đỉnh và Bứt phá

**Trạng thái: giáo viên đã duyệt 20/12/2026, chốt Q1–Q9 theo đề xuất** (trang mẫu `docs/spec/mau/pha-17.html`, 9 màn). Soạn 20/12/2026.

Ảnh các màn: `docs/bao-cao/anh/pha-17/thiet-ke/s1.jpg` … `s9.jpg`.

Nguồn (QUYET-DINH mục 4):
- **"Game hóa — bổ sung 2":** "Thưởng điểm thi thật cao, hai mức:
  - **Đỉnh** (từ 8,5 điểm hoặc top 3 của lớp ở đề đó): vinh danh trang chủ 7 ngày + khung avatar vàng;
  - **Bứt phá** (cao hơn điểm tốt nhất trước đây của chính em ít nhất 1 điểm): 1 thẻ giữ lửa + một nền tên mới."
- **Pha 15 (đã chốt):** chỉ đề **Kiểm tra** tính thưởng điểm cao (hiện tên thật); vinh danh hiện **sau giờ đóng đề**. Đề Thi đua, Luyện tập không có thưởng này.
- **"Game hóa":** điểm thi cao được phần thưởng bổ sung; mức cụ thể chốt trong đặc tả.

## Tóm tắt cho giáo viên
- **Chỉ đề Kiểm tra từ 20 câu** (Q1), **chỉ tính lượt làm đầu tiên** (Q2).
- **Đỉnh**: từ **8,5 điểm**, **hoặc top 3 của lớp** ở đề đó (lớp có từ 10 bài nộp, Q3).
  - Hiện ở **thẻ "🏆 Vinh danh"** trên trang chủ của các bạn **cùng lớp** trong 7 ngày, kể từ lúc bảng xếp hạng đề đó mở (sau giờ đóng đề).
  - Ảnh nhân vật của em có **khung vàng 7 ngày** (Q5), ở trang chủ, Nhóm, Hỏi đáp; trên bảng dùng biệt danh (Thi đua / XP tuần) chỉ dòng của chính em có khung (thầy chốt 22/12: tránh đoán biệt danh qua Vinh danh).
  - Lần đầu mở trang chủ sau giờ đóng đề, em thấy một hộp chúc mừng.
- **Bứt phá**: lượt đầu cao hơn **điểm tốt nhất trước đây ở các đề Kiểm tra** của em từ **1 điểm** (Q8).
  - Em nhận **ngay khi nộp bài**: +1 thẻ giữ lửa (được giữ quá mức 2, tối đa 3 — Q7) và **mở một nền tên mới**.
  - Có 8 nền tên, mở lần lượt. Em chọn nền ở Thành tích → Nhân vật. Nền hiện sau tên/biệt danh ở Nhóm, bảng Thi đua / XP tuần, Hỏi đáp (Q6).
  - **Không vinh danh Bứt phá** trước lớp (Q4): chỉ em biết, vì bứt phá để lộ điểm cũ thấp hơn.
- **Bài có dấu hiệu bất thường không được thưởng** (Q9): rời trang làm bài từ 3 lần, hoặc làm quá nhanh (luật "nghiêm túc" của XP).
- **Thầy:**
  - Kết quả đề có thêm mục "🏆 Thưởng điểm cao": ai được Đỉnh / Bứt phá, vì sao. Thầy **bỏ thưởng** được một em: em rời vinh danh, mất khung vàng của đề đó.
  - Cài đặt: công tắc `CHO_THUONG_DIEM_CAO` và 3 mốc (8,5 điểm; top 3; 1 điểm).
- **Trang chủ:** thêm **một thẻ** "🏆 Vinh danh", chỉ hiện khi lớp có bạn Đỉnh trong 7 ngày qua (M5: ngày thường không có thẻ này).
- **Không thêm XP** cho Đỉnh / Bứt phá (phần thưởng là danh dự + đồ trang trí + thẻ giữ lửa, không làm lệch XP tuần).
- Code.gs **1.18.0**, dán ở **đợt B** cùng Pha 14–16.

## Khớp mục tiêu
| Mục tiêu | Pha 17 giúp thế nào |
|---|---|
| M2 cải thiện điểm | Trực tiếp: Bứt phá thưởng việc **vượt chính mình** từ 1 điểm, kể cả em đang ở mức 4–5 điểm. Em yếu cũng có đích gần. |
| M6 hứng thú, thói quen | Vinh danh trước lớp, khung vàng, nền tên để khoe; thẻ giữ lửa nối với chuỗi ngày (Pha 12). |
| M1 làm đề tốt hơn | Đề Kiểm tra trở thành dịp "lên đỉnh": em chuẩn bị kỹ, làm nghiêm túc lượt đầu. |
| M4 đánh giá đúng năng lực | Chỉ lượt đầu, chỉ đề Kiểm tra đủ dài, loại bài bất thường: thưởng phản ánh năng lực thật. Thầy thấy ai bứt phá để khen trên lớp. |
| M7 ôn cao điểm | Các đề Kiểm tra thử trước kỳ thi có thêm động lực. |

Khớp 5/7 (M1, M2, M4, M6, M7). M3: không đổi. M5: thêm đúng một thẻ, chỉ hiện khi có tin. Tiến độ ghi M2, M6 là chính.

**Rủi ro:**
- **Em yếu thấy mình mãi ngoài vinh danh:** Bứt phá dành cho mọi mức điểm; vinh danh chỉ trong lớp, không có "bảng xấu hổ", không ghi ai trượt.
- **Chép bài / làm lại để lấy thưởng:** chỉ lượt đầu, chỉ đề Kiểm tra (đã có tên thật, giờ đóng), loại bài rời trang nhiều; thầy bỏ thưởng được.
- **Top 3 của lớp quá ít người:** chỉ tính top 3 khi lớp có từ 10 bài nộp đề đó (Q3).
- **Lộ điểm:** vinh danh chỉ ghi điều bảng Kiểm tra đã công khai sau giờ đóng (tên thật, điểm của người ở top). Bứt phá không công khai.

## Phạm vi
Làm trong Pha 17:
- xét Đỉnh (sau giờ đóng đề) và Bứt phá (khi nộp), ghi nhật ký thưởng;
- thẻ Vinh danh trang chủ, hộp chúc mừng, trang danh sách vinh danh;
- khung vàng cho ảnh nhân vật; 8 nền tên, chọn nền;
- thẻ giữ lửa thưởng (vượt mức 2, tối đa 3);
- phần thầy: mục Thưởng điểm cao trong kết quả đề, bỏ thưởng, cài đặt.

Không làm:
- thưởng cho đề Thi đua / Luyện tập (đã chốt ở Pha 15);
- XP cho Đỉnh / Bứt phá;
- huy hiệu mới (Pha 14 đã có "Chạm mốc 7"; có thể thêm sau nếu thầy muốn);
- vinh danh cả trường.

## Thiết kế kỹ thuật
### 1. Dữ liệu
- **Trang mới `ThuongDiem`** (thêm vào `OPTIONAL_SHEETS`, `setup` tạo; chỉ ghi thêm, trừ cột `trangThai`):
  `id, luc, examId, studentId, ketQuaId, muc (DINH | BUT_PHA | XET), lyDo, diem, hang, soLop, lop, het, trangThai ('' | BO), ghiChu`.
  - `lyDo`:
    - với DINH: `DIEM`, `TOP` hoặc `DIEM+TOP`;
    - với BUT_PHA: điểm tốt nhất cũ, ví dụ `6.25`.
  - `het`: hết hạn vinh danh và khung vàng (lúc bảng mở + 7 ngày).
  - Dòng `XET` (không có `studentId`): đánh dấu đề đã xét Đỉnh, để chỉ xét một lần.
  - Không có PIN, email hay họ tên; tên lấy từ `HocSinh` lúc hiện.
- **`ThanhTich` thêm 1 cột cuối** `nenTen`: JSON `{"mo":["binhMinh","daiDuong"],"chon":"daiDuong","an":1}` (`an`: em tự ẩn tên khỏi vinh danh).
- **Khung vàng không lưu cột riêng** (sửa lúc làm): máy tính từ các dòng DINH còn hạn, thầy chưa bỏ, của `ThuongDiem`. Thầy bỏ thưởng là khung mất ngay, không phải tính lại.
- **Thẻ giữ lửa:** dùng cột `theGiu` có sẵn. Thẻ thưởng có thể làm `theGiu` = 3 (mức thường vẫn là `CHUOI_THE_TOI_DA` = 2).
  - Sửa chỗ phát thẻ hằng tuần, để không kéo 3 về 2: `c.the = Math.max(c.the, Math.min(CHUOI_THE_TOI_DA, c.the + …))`.
  - Sửa chỗ đọc hàng (`Math.min(CHUOI_THE_TOI_DA, …)` ở hàm đọc chuỗi): giới hạn mới là `CHUOI_THE_TOI_DA + 1`.

### 2. Bài nào được xét
- Đề `loaiDe_ = KIEM_TRA` và có từ `THUONG_SO_CAU` = 20 câu (Q1).
- **Lượt đầu tiên** của em ở đề đó (Q2). Lượt đầu là dòng `KetQua` đầu tiên của em cho đề đó.
- Bài **nghiêm túc**:
  - `xpSerious_` trả `''` (không quá nhanh, không bỏ trống nhiều);
  - và `roiTrang` < `THUONG_ROI_TRANG` = 3 (Q9).
- Nộp **trước lúc bảng mở** (cùng mốc với bảng Kiểm tra Pha 15: giờ đóng hoặc lúc thầy đóng, cộng thời gian làm bài, cộng 2 phút).
- Thầy chưa bỏ thưởng (`trangThai` ≠ `BO`).

### 3. Bứt phá (lúc nộp)
- Trong `apiSubmitExam_`, sau khi ghi kết quả. Dùng `prev` có sẵn và `DeThi` (đã đệm), không đọc thêm `KetQua`.
- **Điểm tốt nhất cũ** = điểm cao nhất trong các **lượt đầu** của em ở **các đề Kiểm tra từ 20 câu khác**, nộp trước bài này (Q8).
  - Bài cũ không nghiêm túc vẫn tính vào điểm tốt nhất, để không thể "hạ mốc".
  - Chưa có đề Kiểm tra nào trước đó thì **không có Bứt phá** (chưa có mốc). Trang kết quả ghi: "Bài này là mốc của em; lần sau vượt từ 1 điểm là Bứt phá".
- Bài nộp hợp lệ (mục 2) và `diem ≥ tốtNhấtCũ + BUT_PHA_DIEM` (1,0) → Bứt phá:
  - ghi dòng `BUT_PHA`;
  - +1 `theGiu`, tối đa 3. Đã có 3 thẻ thì không cộng, trang kết quả ghi "túi thẻ đã đầy";
  - mở nền tên kế tiếp. Đã mở đủ 8 thì không mở thêm, chỉ có thẻ.
- Ghi trong khóa của `xpAward_` (cùng lần ghi `ThanhTich`), không thêm lần khóa.
- **Trang kết quả** (`view.thuong`): `{ butPha: { tu: 6.25, len: 7.5, the: 1|0, nen: 'daiDuong'|'' }, dinhCho: { luc } | null, moc: true|false }`.
  - `dinhCho`: điểm ≥ 8,5 thì báo trước "Em đạt mốc Đỉnh, vinh danh hiện lúc …".
  - Top 3 thì chưa biết lúc nộp, nên không báo trước.

### 4. Đỉnh (sau giờ đóng đề)
- **Lúc xét:** lần đầu có người mở trang chủ, Nhóm, bảng xếp hạng, Hỏi đáp (mọi chỗ vẽ khung vàng), Tổng quan hay kết quả đề của thầy sau lúc bảng mở. Đề đó chưa có dòng `XET` thì xét, trong `withLock_`.
  - Gọi hàm `tdXetDe_(e)` một lần mỗi đề. Chỉ quét các đề Kiểm tra có bảng mở trong 7 ngày qua.
- **Đề không có giờ đóng mà thầy chưa đóng:** chưa xét (bảng Kiểm tra cũng chưa có mốc mở).
- **Cách xét:** lấy các bài hợp lệ (mục 2), nhóm theo `lop` của học sinh.
  - **Đạt điểm:** `diem ≥ DINH_DIEM` (8,5).
  - **Top lớp:** lớp có từ `DINH_LOP_MIN` = 10 bài hợp lệ thì xếp hạng theo điểm, rồi thời gian (giống bảng Kiểm tra). Hạng ≤ `DINH_TOP` = 3 là đạt; bằng hạng thì cùng đạt (Q3).
  - Ghi một dòng `DINH` cho mỗi em đạt; `het` = lúc bảng mở + 7 ngày.   - Ghi dòng `XET` của đề.
- **Thầy bỏ thưởng** (`adminThuongBo {id, bo}`): dòng `trangThai = BO` (`bo:false` trả lại).
  - Thầy bỏ thưởng Bứt phá thì không thu lại thẻ / nền đã dùng; chỉ ghi `BO` để thầy theo dõi (Q9).

### 5. Máy chủ (Code.gs 1.18.0; `FEATURES` thêm `"thuongDiem"`)
- **Bật/tắt:** `CHO_THUONG_DIEM_CAO` (mặc định CO; cần bật Thành tích). Tắt thì:
  - không xét, không ghi;
  - thẻ Vinh danh ẩn, khung vàng và nền tên ẩn;
  - dữ liệu giữ nguyên;
  - bật lại trong 7 ngày: đề đã mở bảng lúc tắt vẫn được xét Đỉnh (thầy chốt 22/12, K-3).
- **Cài đặt mới:** `DINH_DIEM` (8.5), `DINH_TOP` (3), `BUT_PHA_DIEM` (1). Các mốc khác (20 câu, 10 bài, 3 lần rời trang, 7 ngày) là hằng số trong mã.
- **Trang chủ** (`apiHome_` / dữ liệu thành tích trang chủ) thêm `vinhDanh`:
  - `{ ds: [{ hoTen, nhanVat, cap, nen, lyDo:'DIEM'|'TOP'|'DIEM+TOP', diem, hang, deId, tieuDe, laToi }], conLai: N, moi: { … } | null }`;
  - chỉ các dòng DINH còn hạn, **cùng lớp** với em;
  - `moi`: dòng DINH của chính em chưa xem → hộp chúc mừng (đánh dấu đã xem ở máy em, `localStorage`);
  - `BXH_AN_TEN` bật thì tên viết tắt như bảng Kiểm tra;
  - em đã bấm "Ẩn tên em khỏi vinh danh" thì không có trong danh sách của bạn, nhưng em vẫn có khung vàng (Q4).
- **Danh sách vinh danh đầy đủ (màn 4):** dùng luôn `td.de` của trang chủ (đã đủ mọi bạn còn hạn, theo đề), không cần API riêng.
- **Khung vàng và nền tên ở mọi chỗ có ảnh nhân vật:**
  - các API đang trả `nhanVat`, `cap` (nhóm, bảng Thi đua / XP tuần, hỏi đáp) trả thêm `vang: true` và `nen: 'daiDuong'` (bảng Thi đua / XP tuần: `vang` chỉ ở dòng `laToi`, thầy chốt 22/12);
  - đọc từ `ThanhTich` cùng lần với `nhanVat` (`xhNv_`, ngữ cảnh nhóm), **không thêm lần đọc**.
- **`nenTenChon {nen}`:** chọn nền đã mở, hoặc `''` để bỏ nền. `vinhDanhAn {an}`: em ẩn / hiện tên mình ở vinh danh.
- **Thầy:**
  - `adminThuongDe {examId}`: danh sách Đỉnh / Bứt phá của đề, có tên thật và lý do;
  - `adminThuongBo {id, bo}`;
  - Tổng quan có một dòng "🏆 Tuần này: 6 Đỉnh, 4 Bứt phá".
- **Tốc độ:**
  - Nộp bài: không thêm lần đọc `KetQua`; ghi `ThuongDiem` chỉ khi có Bứt phá.
  - Trang chủ: đọc `ThuongDiem` qua bộ đệm 5 phút (khóa theo lớp), xóa đệm khi xét đề hoặc thầy bỏ thưởng.

### 6. Giao diện học sinh (màn 1–6)
- **Trang chủ (màn 1):** thẻ "🏆 Vinh danh lớp 12A1" ngay dưới ô thông báo, trên ô thống kê.
  - Hiện tối đa 6 bạn (ảnh có khung vàng, tên, "8,75 điểm" hoặc "Top 2 lớp"), rồi "và 5 bạn khác →".
  - Một dòng tên đề và "còn 5 ngày".
  - Không có ai còn hạn thì không có thẻ.
- **Hộp chúc mừng Đỉnh (màn 2):** ảnh nhân vật lớn trong khung vàng, "Em lên Đỉnh ở đề Kiểm tra giữa kỳ: 8,75 điểm · Top 2 lớp", rồi "Khung vàng 7 ngày, tên em ở thẻ Vinh danh của lớp". Một nút "Tuyệt!".
- **Trang kết quả, ô XP (màn 3):**
  - dòng "🚀 Bứt phá! 6,25 → 7,5 · +1 thẻ giữ lửa · mở nền tên Đại dương [Dùng ngay]";
  - nếu ≥ 8,5: dòng "⛰️ Em đạt mốc Đỉnh, vinh danh hiện lúc 21:12 (sau giờ đóng đề)";
  - đề Kiểm tra đầu tiên: dòng "Bài này là mốc của em".
- **Danh sách vinh danh (màn 4):** theo đề (mới nhất trên); mỗi đề ghi các bạn Đỉnh, lý do, ngày hết. Cuối trang có ô "Ẩn tên em khỏi vinh danh".
- **Thành tích → Nhân vật (màn 5):**
  - ảnh nhân vật có khung vàng và dòng "Khung vàng còn 5 ngày";
  - mục "Nền tên": 8 ô, đã mở thì chọn được, chưa mở thì có ổ khóa và "Bứt phá lần nữa để mở";
  - đếm "Đỉnh 2 lần · Bứt phá 3 lần".
- **Chuỗi ngày:** dòng thẻ "🛡️ 3/2 thẻ (1 thẻ thưởng Bứt phá)".
- **Khung + nền ở nơi khác (màn 6):** Nhóm, bảng XP tuần, Hỏi đáp; có ảnh chế độ tối.

### 7. Giao diện giáo viên (màn 7–8)
- **Kết quả → chọn đề Kiểm tra (màn 7):** mục "🏆 Thưởng điểm cao".
  - Hai bảng Đỉnh / Bứt phá: tên, lớp, điểm, lý do ("8,75" / "Top 2/31 lớp 12A1" / "6,25 → 7,5"), nút "Bỏ thưởng".
  - Dòng "Không xét: 2 bài rời trang ≥ 3 lần (Lan 12A2, …)" để thầy xem lại.
  - Đề chưa tới giờ: "Xét sau 21:12".
- **Cài đặt (màn 8):** công tắc, 3 ô mốc, giải thích.
- **Tổng quan (màn 9):** dòng tuần, và ghi chú "khen trên lớp các em Bứt phá".

### 8. Tương thích
- **Máy chủ cũ (không có `thuongDiem` trong `FEATURES`):** không có thẻ Vinh danh, khung, nền; web chạy như Pha 16.
- **Sheet cũ:** `setup` thêm trang `ThuongDiem` và 2 cột cuối `ThanhTich`, chạy lại an toàn.
- **Đề Kiểm tra đã đóng trước khi dán 1.18.0:**
  - không xét lại Đỉnh: chỉ xét đề có bảng mở sau lúc dán, nhờ mốc `THUONG_TU` ghi khi `setup` chạy;
  - Bứt phá vẫn dùng các đề cũ làm mốc "điểm tốt nhất".

### 9. Việc giáo viên cần làm (đợt B, ghi vào `docs/VIEC-GIAO-VIEN.md` khi làm)
- Dán Code.gs 1.18.0, chạy `setup`, triển khai Phiên bản mới. Đây là cùng một lần dán với Pha 14–16.
- Không cần thư mục Drive mới.

## Câu hỏi cho giáo viên
1. **Đề nào tính thưởng?** Đã chốt: chỉ đề Kiểm tra.
   - **Đề xuất thêm: đề Kiểm tra từ 20 câu** (cùng mốc "đề thi đủ" của huy hiệu Chạm mốc 7). Bài kiểm tra 15 phút 8 câu thì 8,5 điểm quá dễ.
   - B: mọi đề Kiểm tra.
2. **Lượt nào tính?** **Đề xuất: chỉ lượt đầu.** Đề Kiểm tra cho làm nhiều lượt thì lượt sau đã biết đề.
   - Bảng Kiểm tra (Pha 15) vẫn lấy lượt cao nhất như cũ. Trang kết quả ghi "Thưởng điểm cao chỉ tính lượt đầu".
3. **Top 3 của lớp:** **đề xuất:** chỉ tính khi lớp có **từ 10 bài** nộp đề đó (lớp 4 em thì top 3 là gần cả lớp).
   - Bằng điểm thì xếp theo thời gian làm như bảng; bằng cả hai thì cùng hạng, cùng được Đỉnh.
   - Top 3 **không cần mốc điểm** (đề khó, 6 điểm đứng nhất lớp vẫn là Đỉnh).
4. **Vinh danh ai thấy?** **Đề xuất: chỉ bạn cùng lớp**, tên thật (như bảng Kiểm tra; `BXH_AN_TEN` thì viết tắt).
   - **Bứt phá không vinh danh** (lộ điểm cũ thấp); chỉ em và thầy thấy.
   - Em được **tự ẩn tên** khỏi vinh danh (vẫn giữ khung vàng).
5. **Khung vàng giữ bao lâu?** **Đề xuất: 7 ngày**, cùng thời gian với vinh danh. Lên Đỉnh đề mới thì tính lại 7 ngày từ đề mới.
   - B: giữ mãi (thì khung vàng mất ý nghĩa "mới lên Đỉnh").
6. **Nền tên:** **đề xuất:** 8 nền màu mở lần lượt theo thứ tự (Bình minh, Đại dương, Rừng thông, Hoàng hôn, Cực quang, Dung nham, Thiên hà, Cầu vồng).
   - Em chọn một nền (hoặc không dùng). Nền hiện sau tên/biệt danh ở Nhóm, bảng Thi đua / XP tuần, Hỏi đáp.
   - Không hiện ở bảng Kiểm tra và vinh danh (giữ trang nghiêm, đọc rõ tên thật).
7. **Thẻ giữ lửa khi đã đủ 2:** **đề xuất:** thẻ thưởng được **vượt lên 3**. Phát thẻ hằng tuần vẫn dừng ở 2. Đã có 3 thì không cộng, báo "túi đầy".
8. **"Điểm tốt nhất trước đây" tính trên đề nào?** **Đề xuất:** lượt đầu của các **đề Kiểm tra từ 20 câu** trước đó.
   - Đề Kiểm tra đầu tiên là mốc, chưa có Bứt phá.
   - Không tính đề Luyện tập / Thi đua, vì làm lại nhiều lần, điểm cao dễ → mốc quá cao, khó bứt phá.
9. **Bài bất thường:** **đề xuất:** không thưởng bài **rời trang từ 3 lần** hoặc làm quá nhanh (luật nghiêm túc của XP). Thầy thấy danh sách "không xét" và **bỏ thưởng** được bất kỳ em nào.
   - Bỏ Bứt phá: không thu lại thẻ / nền đã nhận (tránh làm em hụt hẫng vì lỗi máy). Bỏ Đỉnh: em rời vinh danh và mất khung vàng của đề đó.

## Kiểm thử
### Máy chủ (`tests/pha17.test.js`)
- TC-17.1 Bài được xét:
  - đề Thi đua / Luyện tập / Kiểm tra dưới 20 câu không xét;
  - lượt 2 không xét;
  - bài rời trang 3 lần hoặc quá nhanh không xét;
  - nộp sau lúc bảng mở không xét.
- TC-17.2 Bứt phá:
  - 6,25 → 7,25 có (bằng đúng 1 điểm), 6,25 → 7,0 không;
  - đề Kiểm tra đầu tiên không có;
  - +1 thẻ (2 → 3), đã 3 thì giữ 3 và báo đầy;
  - mở nền kế tiếp; đủ 8 nền chỉ còn thẻ;
  - phát thẻ tuần sau không kéo 3 về 2;
- TC-17.3 Đỉnh theo điểm:
  - 8,5 có, 8,25 không;
  - trước lúc bảng mở không có trong `td.de`; sau lúc mở có (`td.de`), đúng 7 ngày.
- TC-17.4 Đỉnh theo top 3:
  - lớp 9 bài không xét top, lớp 10 bài có;
  - bằng hạng cùng đạt;
  - mỗi lớp xếp riêng;
  - xét đúng một lần (gọi song song hai lần vẫn một dòng `XET`).
- TC-17.5 Vinh danh:
  - chỉ cùng lớp;
  - `BXH_AN_TEN` viết tắt;
  - em tự ẩn thì bạn không thấy, em vẫn `vang`;
  - không có PIN / email / mã học sinh trong dữ liệu trả về.
- TC-17.6 Khung vàng và nền tên ở nhóm / XP tuần / hỏi đáp; hết 7 ngày thì hết `vang`; số lần đọc Sheet không tăng.
- TC-17.7 Thầy bỏ Đỉnh: rời vinh danh, mất khung vàng; bỏ Bứt phá giữ thẻ / nền; chỉ thầy gọi được.
- TC-17.8 Tắt `CHO_THUONG_DIEM_CAO` / tắt Thành tích / máy chủ cũ / sheet cũ; đề đóng trước lúc dán không xét.
- TC-17.9 Nộp bài không có Bứt phá: số lần đọc / ghi Sheet không đổi so với Pha 16.

### Giao diện (`tests/pha17.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- Nộp đề Kiểm tra bứt phá → dòng 🚀 ở ô XP → "Dùng ngay" → nền hiện ở Nhóm.
- Tua giờ qua lúc bảng mở → hộp chúc mừng (một lần) → thẻ Vinh danh trên trang chủ → danh sách → ẩn tên em.
- Khung vàng ở trang chủ, Nhóm, XP tuần, Hỏi đáp; tương phản chữ trên 8 nền ≥ 4,5:1 ở cả hai chế độ màu.
- Thầy: mục Thưởng điểm cao, bỏ thưởng, cài đặt.
- Không tràn ngang 390 px; hộp chúc mừng đóng bằng Esc, giữ tiêu điểm trong hộp.

## Thứ tự làm
1. Máy chủ: dữ liệu, Bứt phá lúc nộp, xét Đỉnh, thẻ giữ lửa, vinh danh → `tests/pha17.test.js`.
2. Khung vàng / nền tên trong các API có ảnh nhân vật; phần thầy.
3. Giao diện học sinh, rồi giáo viên → `tests/pha17.e2e.js`, ảnh.
4. Soát code, kiểm thử độc lập, khách hàng, báo cáo.
