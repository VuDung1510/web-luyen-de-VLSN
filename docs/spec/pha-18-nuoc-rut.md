# Pha 18 — Chế độ nước rút trước kỳ thi

**Trạng thái: giáo viên đã duyệt 22/12/2026, chốt Q1–Q9 theo đề xuất** (trang mẫu `docs/spec/mau/pha-18.html`, 9 màn). Soạn 22/12/2026.

Ảnh các màn: `docs/bao-cao/anh/pha-18/thiet-ke/s1.jpg` … `s9.jpg`.

Nguồn:
- **QUYET-DINH mục 8 (thứ tự pha, 09/12/2026):** "18 Chế độ nước rút trước kỳ thi". Code.gs dán ở **đợt C** (sau Pha 19).
- **Bảng tiến độ:** "Đếm ngược tới ngày thi, lộ trình ôn theo chủ đề yếu, đề thi thử định kỳ, nhiệm vụ tăng cường."
- **Mục tiêu M7:** "Phục vụ ôn luyện kiến thức trong những giai đoạn cao điểm trước kỳ thi."
- Các pha trước để phần cho pha này:
  - Pha 11: nhiệm vụ nước rút dùng lại bộ chọn nhiệm vụ;
  - Pha 14: huy hiệu nước rút.

## Tóm tắt cho giáo viên
- **Thầy khai báo kỳ thi:**
  - mỗi kỳ có tên, ngày thi và lớp áp dụng, ví dụ "Thi tốt nghiệp THPT 2027", 25/06/2027, các lớp 12;
  - có thể khai nhiều kỳ (giữa kỳ, cuối kỳ, tốt nghiệp); mỗi lớp theo **kỳ gần nhất** của lớp đó.
- **Nước rút tự bật** cho em khi còn **≤ 30 ngày** tới kỳ thi (Q1). Ngoài khoảng đó, web chạy như cũ.
- **Trang chủ: không thêm thẻ mới.**
  - Thẻ Nhiệm vụ ngày (Pha 11) đổi thành **thẻ Nước rút**: "⏳ Còn 28 ngày · Thi tốt nghiệp", bài ôn hôm nay, nhiệm vụ hôm nay.
  - Nút Làm đề vẫn nổi bật nhất (M5).
- **Lộ trình ôn theo chương yếu** (Q3):
  - máy dùng tỉ lệ đúng **60 câu gần nhất của từng chương** (bộ đếm đã có ở huy hiệu Chương, Pha 14), chia chương thành 🔴 Cần ôn / 🟡 Đang lên / 🟢 Vững;
  - mỗi ngày **một bài trọng tâm**, lấy trong chương yếu (lớp 12 chỉ có 4 chương nên ôn theo bài): bài em sai nhiều nhất, hoặc làm ít nhất; chương đỏ quay lại dày hơn;
  - **7 ngày cuối** không mở chương mới, chỉ ôn câu đỏ trong Sổ tay và làm đề thi thử.
- **Đề thi thử hằng tuần** (Q4, Q5):
  - máy ghép từ kho luyện tập **theo cấu trúc đề tốt nghiệp**: 18 câu trắc nghiệm, 4 câu Đúng/Sai, 6 câu trả lời ngắn, 50 phút;
  - **cả khối cùng một đề mỗi tuần**, câu không lặp các tuần trước;
  - em làm lúc nào trong tuần cũng được; **lượt đầu là lượt tính**, có lời giải ngay khi nộp.
- **Trang kết quả thi thử:**
  - điểm theo 3 phần, so với tuần trước;
  - 3 bài mất điểm nhiều nhất, bài nào cũng có nút "Ôn bài này";
  - lộ trình tự cập nhật theo bài vừa làm.
- **Đường tiến bộ:** điểm các đề thi thử theo tuần, kèm "điểm hiện tại" = trung bình 3 đề gần nhất (Q6). **Không dự đoán điểm thi thật.**
- **Nhiệm vụ tăng cường** (Q7):
  - trong nước rút, nhiệm vụ ngày luôn có việc **"Ôn bài hôm nay"**: đề nhanh 10 phút đúng bài trọng tâm;
  - tuần nào em chưa làm thi thử thì việc A là thi thử;
  - xong hết nhiệm vụ: **+25 XP** thay cho +15. *(Sửa 22/12, thầy duyệt báo cáo: +25 tính theo các việc ngắn trong ngày; đề thi thử là việc của tuần, vẫn +10. Hôm chỉ có đề thi thử thì tính nó.)*
- **Huy hiệu bộ "🏁 Về đích"** (Q8): 6 huy hiệu, ví dụ Khởi động, Bốn tuần bền bỉ, Lấp hổng, Về đích.
- **Thầy:**
  - **Học sinh → Nước rút** cho từng lớp:
    - số em đã làm thi thử tuần này, điểm trung bình theo tuần;
    - 3 chương lớp yếu nhất;
    - em chưa làm thi thử, em tụt điểm 2 tuần liền (nút "Nhắc", dùng danh sách Cần nhắc của Pha 12).
  - **Cài đặt:** khai kỳ thi, công tắc `CHO_NUOC_RUT`, số ngày nước rút, số phút thi thử.
- **Không cộng điểm thật.** Đề thi thử là đề luyện tập, không vào bảng điểm của thầy, không có bảng xếp hạng (Q5).
- Code.gs **1.19.0**, dán ở **đợt C** cùng Pha 19.

## Khớp mục tiêu
| Mục tiêu | Pha 18 giúp thế nào |
|---|---|
| M7 ôn cao điểm | Trực tiếp: đếm ngược, lộ trình theo ngày, đề thi thử hằng tuần, 7 ngày cuối ôn Sổ tay. |
| M1 làm đề tốt hơn | Thi thử đúng cấu trúc, đúng 50 phút, mỗi tuần một đề: quen nhịp đề thật. |
| M2 cải thiện điểm | Mỗi ngày ôn một bài trong chương em yếu nhất; kết quả thi thử chỉ ra chương mất điểm, có nút ôn ngay. |
| M4 đánh giá đúng năng lực | Đường điểm thi thử và bản đồ chương cho em và thầy thấy năng lực thật; thầy biết chương lớp yếu, em cần nhắc. |
| M6 hứng thú, thói quen | Đếm ngược, nhiệm vụ tăng cường, huy hiệu Về đích giữ nhịp học mỗi ngày. |
| M3 luyện đề chân thật | Đề thi thử đủ 3 phần, tính giờ như phòng thi (dùng lại màn làm bài, giấy nháp, máy tính của Pha 9). |
| M5 dễ dùng | Không thêm thẻ ở trang chủ: thẻ Nhiệm vụ đổi thành thẻ Nước rút. |

Khớp 7/7. Tiến độ ghi M7, M2, M4 là chính.

**Rủi ro:**
- **Kho thiếu câu để ghép đề 18/4/6:**
  - phần nào thiếu thì đề có ít câu hơn và ghi rõ, ví dụ "Phần III: 4/6 câu (kho chưa đủ)";
  - thầy thấy cảnh báo ở Cài đặt trước khi nước rút bắt đầu.
- **Em yếu thấy toàn chương đỏ, nản:** bản đồ chương ghi "đỏ = cần ôn", không ghi "kém"; mỗi chương có thêm mũi tên ▲ khi tỉ lệ đúng tăng.
- **Ép học quá tải tuần cuối:** 7 ngày cuối nhiệm vụ nhẹ hơn (Sổ tay + 1 thi thử). Ngày trước kỳ thi chỉ có lời nhắc nghỉ ngơi, không giao việc.
- **Chép đáp án thi thử của bạn** (cả khối cùng đề): đề không tính điểm thật, không xếp hạng. Lời giải chỉ hiện với em đã nộp.

## Phạm vi
Làm trong Pha 18:
- khai báo kỳ thi; đếm ngược; bật / tắt nước rút theo lớp;
- lộ trình ôn theo chương, bài hôm nay;
- đề thi thử hằng tuần (ghép, phát, chấm, kết quả theo phần và chương), đường tiến bộ;
- nhiệm vụ tăng cường (dùng lại bộ chọn của Pha 11);
- 6 huy hiệu bộ Về đích (dùng lại khung huy hiệu của Pha 14);
- phần thầy: Nước rút theo lớp, cài đặt, cảnh báo kho thiếu câu.

Không làm:
- dự đoán điểm thi thật, so sánh với điểm chuẩn;
- bảng xếp hạng thi thử (đề cũng không vào bảng Thi đua / Kiểm tra);
- thầy tự soạn đề thi thử riêng: thầy vẫn dùng đề **Kiểm tra** như cũ (Q4 có phương án B);
- thử thách lớp / tháng (Pha 19).

## Thiết kế kỹ thuật
### 1. Dữ liệu
- **Trang `KyThi`** (mới), mỗi kỳ một dòng:
  - `id`, `ten`, `ngay` (dd/mm/yyyy), `lop` (danh sách lớp hoặc khối, ví dụ "12" hay "12A1,12A2"), `bat` (CO/KHONG), `taoLuc`.
- **Trang `ThiThu`** (mới), mỗi tuần mỗi khối một dòng:
  - `tuan` (thứ Hai đầu tuần), `khoi`, `kyThiId`, `qids` (JSON, theo phần), `thieu` (JSON: phần nào thiếu bao nhiêu câu), `taoLuc`;
  - ghép một lần (trong khóa), cả khối dùng chung.
- **Bài thi thử** ghi ở `KetQuaLuyenTap` như đề luyện tập, Kiểu mới `THI_THU` ("Đề thi thử"), Mã đề = `TT-<tuần>-<khối>`.
- **`ThanhTich`** thêm cột cuối "Nước rút (JSON)": bài hôm nay đã chọn, lộ trình đã giao, số lần thi thử, cờ huy hiệu.
- **Cài đặt mới:**
  - `CHO_NUOC_RUT` (CO);
  - `NUOC_RUT_SO_NGAY` (30): bật nước rút khi còn từng này ngày;
  - `THI_THU_SO_PHUT` (50);
  - `THI_THU_CHUONG` (trống = mọi chương của khối trong kho): thầy giới hạn chương ra đề thi thử.

### 2. Khi nào em ở chế độ nước rút
- Có kỳ thi `bat` áp cho lớp em, `0 ≤ ngày còn lại ≤ NUOC_RUT_SO_NGAY`, công tắc `CHO_NUOC_RUT` và Thành tích đều bật.
- Nhiều kỳ cùng áp thì lấy kỳ **gần nhất**.
- Ngày thi và **ngày sau** ngày thi: thẻ ghi "Chúc em thi tốt" / "Tổng kết nước rút". Sau đó nước rút tắt.
- Ngày nghỉ chung (`CHUOI_NGAY_NGHI`, Pha 12) vẫn đếm ngược, nhưng không giao nhiệm vụ.

### 3. Lộ trình ôn theo chương
- **Nguồn:** bộ đếm chương của Pha 14 (`h.ch`: tỉ lệ đúng 60 câu gần nhất của chương, từ bài nghiêm túc). Có sẵn kể cả khi thầy tắt huy hiệu.
- **Chương của kỳ thi:** các chương của khối em trong kho, hoặc `THI_THU_CHUONG` nếu thầy đặt.
- **Màu:**
  - 🔴 Cần ôn: dưới 50% (Q3);
  - ⚪ Chưa đủ dữ liệu: chưa đủ 10 câu đã làm; máy giao ôn như chương đỏ *(sửa 22/12)*;
  - 🟡 Đang lên: 50–69%;
  - 🟢 Vững: từ 70%.
  - Mũi tên ▲ / ▼ so với 7 ngày trước.
- **Bài hôm nay:**
  - chọn chương theo vòng có trọng số: đỏ 2 lần/tuần, vàng 1 lần/tuần, xanh 1 lần/2 tuần, không lặp chương hai ngày liền;
  - trong chương đó chọn **một bài** có câu trong kho: bài có nhiều câu đỏ/vàng trong Sổ tay nhất, không có thì bài em làm ít câu nhất; bài đã ôn trong 7 ngày qua để sau;
  - chọn một lần mỗi ngày; em được **đổi bài hôm nay 1 lần** (như đổi nhiệm vụ, Pha 11).
- **7 ngày cuối:** không chọn bài; việc ôn là "sửa câu đỏ trong Sổ tay" và đề thi thử còn lại.

### 4. Đề thi thử hằng tuần
- **Ghép** khi em đầu tiên của khối mở thẻ Nước rút trong tuần:
  - mỗi phần lấy câu đang bật trong kho luyện tập của khối (bỏ câu đang nằm trong đề thi còn mở), rải đều các chương theo số câu của chương trong kho;
  - không lấy câu đã ra ở các đề thi thử trước của khối;
  - mức độ: lấy theo tỉ lệ NB/TH/VD có trong kho, không bỏ câu VDC.
- **Làm:**
  - màn làm bài như đề thi (tính giờ `THI_THU_SO_PHUT`, giấy nháp, máy tính, đếm rời trang);
  - chỉ **lượt đầu** tính vào đường tiến bộ và huy hiệu; làm lại được (Q5), lượt sau ghi "Lượt luyện lại".
- **Chấm và lời giải:** như đề luyện tập (lời giải ngay khi nộp), XP như đề luyện tập.
- **Kết quả thêm:**
  - điểm từng phần (I, II, III), so với đề thi thử tuần trước;
  - 3 bài mất nhiều điểm nhất (kèm chương), nút "Ôn bài này" mở đề nhanh 10 phút bài đó.
- **Thiếu câu:** đề vẫn phát với số câu có được, ghi rõ phần thiếu; thầy thấy cảnh báo.
- Tuần chỉ còn dưới 3 ngày trước kỳ thi thì không ghép đề mới; em làm đề tuần trước nếu chưa làm.

### 5. Nhiệm vụ tăng cường (dùng lại Pha 11)
- Trong nước rút, bộ nhiệm vụ ngày:
  - **A:** thi thử tuần (nếu em chưa làm lượt đầu), nếu không thì đề thi đang mở của thầy, nếu không thì "Ôn bài hôm nay";
  - **B:** "Ôn bài hôm nay" (đề nhanh 10 phút bài trọng tâm), nếu A đã là việc này thì "Sửa câu đỏ/vàng trong Sổ tay";
  - **C:** như cũ (ghi chú lỗi / ôn một lỗi lặp).
- 7 ngày cuối:
  - A = thi thử (nếu còn), B = sửa 3 câu đỏ Sổ tay, C bỏ;
  - ngày trước kỳ thi: không giao việc.
- XP: +10 mỗi việc như cũ; **xong hết +25** (Pha 11: +15) (Q7). Vẫn ngoài trần ngày như Pha 11.

### 6. Huy hiệu bộ "🏁 Về đích" (Pha 14)
| Mã | Tên | Cách mở | Hạng |
|---|---|---|---|
| nr1 | Khởi động | Làm lượt đầu đề thi thử đầu tiên | Thường |
| nr4 | Bốn tuần bền bỉ | Lượt đầu 4 đề thi thử | Hiếm |
| nrUp | Lên một bậc | Đề thi thử cao hơn đề trước từ 1 điểm | Thường |
| nrLap | Lấp hổng | Một chương từ đỏ lên xanh trong nước rút | Hiếm |
| nr14 | Mười bốn ngày nước rút | Xong hết nhiệm vụ 14 ngày trong nước rút | Quý |
| nrDich | Về đích | Còn ở chế độ nước rút tới ngày thi và đã làm mọi đề thi thử của các tuần | Quý |

### 7. Máy chủ (Code.gs 1.19.0; `FEATURES` thêm `"nuocRut"`)
- `xpMe` / trang chủ trả thêm `nr`, chỉ khi em đang ở nước rút:
  - `{ kyThi, ngay, conNgay, baiHomNay: { chuong, bai, mau }, doiDuoc, thiThu: { id, daLam, diem, thieu }, cuoi7, sauThi }`.
- Lệnh mới:
  - `nuocRut`: bản đồ chương, lộ trình 7 ngày tới, đường tiến bộ;
  - `nuocRutDoiBai`;
  - `thiThuStart` (dùng `practiceIssue_` với Kiểu `THI_THU`).
- Lệnh của thầy:
  - `adminKyThi` (thêm, sửa, tắt);
  - `adminNuocRut` (theo lớp: số em đã làm, điểm trung bình theo tuần, chương yếu, danh sách cần nhắc);
  - `adminThiThuXem` (xem đề tuần, phần thiếu).
- Nộp bài thường không đọc thêm trang tính nào. Ghép đề và tính bản đồ chương có đệm 10 phút.

### 8. Giao diện học sinh (màn 1–6)
1. **Trang chủ:** thẻ Nước rút (đếm ngược, bài hôm nay, 3 nhiệm vụ).
2. **#/nuoc-rut:** đếm ngược, bản đồ chương (đỏ / vàng / xanh, %, ▲▼), lịch 7 ngày tới, nút đổi bài hôm nay.
3. **Vào đề thi thử tuần:** cấu trúc 3 phần, 50 phút, "lượt đầu là lượt tính".
4. **Kết quả thi thử:** điểm 3 phần, so tuần trước, 3 bài mất điểm + "Ôn bài này", dòng huy hiệu.
5. **Đường tiến bộ:** cột điểm các tuần, "điểm hiện tại" (trung bình 3 đề gần nhất).
6. **7 ngày cuối / ngày thi / tổng kết:** nhiệm vụ nhẹ; "Chúc em thi tốt"; tổng kết (số đề thi thử, điểm đầu → cuối, chương đã lên xanh).

### 9. Giao diện giáo viên (màn 7–9)
7. **Cài đặt → Kỳ thi:** danh sách kỳ, thêm kỳ (tên, ngày, lớp), cảnh báo kho thiếu câu cho từng khối.
8. **Học sinh → Nước rút:** chọn lớp → thẻ số liệu, cột điểm trung bình theo tuần, 3 chương yếu, bảng em (đã làm tuần này, điểm 3 tuần, nút Nhắc).
9. **Xem đề thi thử tuần:** danh sách câu theo phần, chương; thầy **bỏ một câu** (máy thay câu khác cùng phần) trước khi có em làm.

### 10. Tương thích
- Máy chủ cũ (không có `nuocRut`): không có gì mới, web chạy như Pha 17.
- Sheet cũ: `setup` thêm `KyThi`, `ThiThu`, cột cuối `ThanhTich`, 4 cài đặt. Chạy lại an toàn.
- Chưa khai kỳ thi nào: không có gì thay đổi.

### 11. Việc giáo viên cần làm (đợt C, ghi vào `docs/VIEC-GIAO-VIEN.md` khi làm)
- Dán Code.gs (bản cuối đợt C), chạy `setup`, triển khai Phiên bản mới.
- Vào Cài đặt → Kỳ thi, khai kỳ thi tốt nghiệp (và các kỳ khác nếu muốn); xem cảnh báo kho thiếu câu.

## Câu hỏi cho giáo viên
1. **Nước rút bắt đầu trước kỳ thi bao lâu?** **Đề xuất: 30 ngày** (thầy đổi được ở Cài đặt).
   - B: 60 ngày: dài hơn thì lộ trình loãng, đếm ngược mất sức gấp.
2. **Kỳ thi nào?** **Đề xuất:** thầy khai **nhiều kỳ** (giữa kỳ, cuối kỳ, tốt nghiệp), mỗi kỳ áp cho các lớp chọn; lớp theo kỳ gần nhất.
   - Kỳ giữa kỳ / cuối kỳ có thể đặt ít ngày hơn: **đề xuất** mỗi kỳ có ô "số ngày nước rút" riêng, trống thì lấy mặc định.
3. **Chia chương đỏ / vàng / xanh và bài hôm nay:** **đề xuất** dưới 50% / 50–69% / từ 70%, theo 60 câu gần nhất của chương. Chương làm chưa đủ 10 câu tính là đỏ ("chưa đủ dữ liệu").
   - Mỗi ngày ôn **một bài** của chương được chọn (lớp 12 có 4 chương, ôn theo chương thì mỗi chương lặp 7 lần trong 30 ngày).
4. **Đề thi thử ai soạn?** **Đề xuất: máy tự ghép từ kho luyện tập** theo cấu trúc 18 / 4 / 6, mỗi tuần một đề, thầy xem và bỏ câu được.
   - B: thầy tự tạo đề và đánh dấu "đề thi thử" (đề Kiểm tra thêm nhãn). Tốn công thầy mỗi tuần, nhưng đề đúng ý thầy.
   - C: cả hai: tuần nào thầy có đề Kiểm tra đánh dấu thi thử thì máy không ghép.
5. **Đề thi thử làm thế nào?** **Đề xuất:**
   - **cả khối cùng đề**, em làm lúc nào trong tuần cũng được;
   - lượt đầu là lượt tính, làm lại được để luyện;
   - lời giải ngay khi nộp; **không bảng xếp hạng**, không vào bảng điểm của thầy.
   - B: mỗi em một đề riêng (khó chép, nhưng thầy không so sánh cả lớp được).
6. **"Điểm hiện tại":** **đề xuất:** trung bình 3 đề thi thử gần nhất (lượt đầu), ghi "ước tính từ đề thi thử". **Không dự đoán điểm thi thật.**
7. **Nhiệm vụ tăng cường:** **đề xuất:** việc "Ôn bài hôm nay" luôn có; xong hết nhiệm vụ **+25 XP** (thay +15).
   - Giữ +10 mỗi việc và ngoài trần ngày như Pha 11. 7 ngày cuối nhẹ hơn, ngày trước kỳ thi không giao việc.
8. **Huy hiệu Về đích:** **đề xuất** 6 huy hiệu ở bảng mục 6 (không cộng XP, như mọi huy hiệu).
9. **Thầy thấy gì?** **Đề xuất:** trang Nước rút theo lớp: số em đã làm thi thử tuần này, điểm trung bình theo tuần, 3 chương yếu nhất của lớp, em chưa làm / tụt điểm 2 tuần liền; nút "Nhắc" như danh sách Cần nhắc.
   - Thầy **thấy điểm thi thử từng em** (học sinh khác không thấy).

## Kiểm thử
### Máy chủ (`tests/pha18.test.js`)
- TC-18.1 Kỳ thi:
  - còn 31 ngày không bật, 30 ngày bật, ngày thi và ngày sau có thẻ, ngày sau nữa tắt;
  - nhiều kỳ lấy kỳ gần nhất của lớp; lớp không áp không bật;
  - tắt `CHO_NUOC_RUT` / Thành tích thì không có `nr`.
- TC-18.2 Bản đồ chương: đúng màu theo ngưỡng; chưa đủ 10 câu là xám (22/12); ▲▼ so 7 ngày trước.
- TC-18.3 Bài hôm nay:
  - cố định trong ngày; đổi được 1 lần;
  - chương đỏ 2 lần/tuần, không lặp chương hai ngày liền; bài có nhiều câu đỏ Sổ tay trước; 7 ngày cuối không có bài.
- TC-18.4 Ghép thi thử:
  - đúng 18 / 4 / 6 khi đủ kho; thiếu thì ghi `thieu`;
  - cả khối cùng đề; không lặp câu tuần trước; không lấy câu của đề thi đang mở;
  - gọi song song hai lần vẫn một dòng `ThiThu`.
- TC-18.5 Làm thi thử: lượt đầu tính, lượt sau không; kết quả theo phần và 3 bài mất điểm; XP như đề luyện tập.
- TC-18.6 Nhiệm vụ: A / B / C đúng thứ tự; +25 khi xong hết; 7 ngày cuối; ngày trước kỳ thi không giao.
- TC-18.7 Huy hiệu Về đích: từng huy hiệu mở đúng điều kiện, không cộng XP.
- TC-18.8 Thầy: Nước rút theo lớp (số liệu đúng, chỉ thầy gọi được); bỏ câu trước khi có bài; sau khi có bài thì không bỏ được.
- TC-18.9 Nộp bài thường: số lần đọc / ghi Sheet không đổi so với Pha 17; máy chủ cũ / sheet cũ.

### Giao diện (`tests/pha18.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- Tua đồng hồ tới còn 30 ngày → thẻ Nước rút thay thẻ Nhiệm vụ; trang Nước rút; đổi bài hôm nay.
- Làm đề thi thử trên giao diện → kết quả 3 phần, "Ôn bài này" mở đề nhanh đúng bài.
- Tua 4 tuần → đường tiến bộ 4 cột, "điểm hiện tại"; tua tới 7 ngày cuối, ngày thi, tổng kết.
- Thầy: khai kỳ thi, cảnh báo kho thiếu, trang Nước rút, bỏ câu.
- Không tràn ngang 390 px.

## Chốt thêm sau soát code (thầy chốt 22/12/2026, Code.gs 1.19.2)
- **Lượt đầu** phải là bài làm đủ: từ 1/2 số câu và 1/3 thời gian. Chưa đủ thì ghi "Chưa tính", em làm lại được; điểm, câu đúng/sai và lời giải ẩn tới khi làm lại, hoặc tới khi đề không còn làm lại được (sang tuần có đề mới); bài đó không vào Sổ tay, câu sai, huy hiệu.
- **Nhiệm vụ thi thử** xong khi bài làm đủ, kể cả đúng dưới 1/3 hoặc đã hết lượt XP luyện trong ngày. XP luyện tập giữ luật cũ.
- **Lấp hổng** chỉ tính chương từng dưới 50% khi đã đủ 10 câu.
- **Không lặp câu** chỉ trong cùng năm học (từ 01/07). Hai đề cách nhau không quá 60 ngày cũng không lặp câu (kỳ thi vắt qua 01/07). Câu thầy đã bỏ thì không lấy lại.
- **Lượt làm lại** đề thi thử (sau lượt đầu) không vào bản đồ chương, không mở huy hiệu tính theo câu; vẫn có XP như đề luyện tập (sửa sau khách hàng, 1.19.4).
- **Hỏi đáp nhóm:** câu của đề thi thử tuần này chỉ mở được khi em đã làm lượt đầu.
- Kỳ đặt từ 7 ngày nước rút trở xuống: cả kỳ là "7 ngày cuối", không có bài ôn mỗi ngày.

## Thứ tự làm
1. Máy chủ: kỳ thi, trạng thái nước rút, bản đồ chương, bài hôm nay → `tests/pha18.test.js`.
2. Ghép và làm đề thi thử, kết quả; nhiệm vụ tăng cường; huy hiệu.
3. Phần thầy; giao diện học sinh, rồi giáo viên → `tests/pha18.e2e.js`, ảnh.
4. Soát code, kiểm thử độc lập, khách hàng, báo cáo.
