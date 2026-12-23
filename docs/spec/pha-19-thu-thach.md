# Pha 19 — Thử thách tháng và thử thách lớp

**Trạng thái: giáo viên duyệt 22/12/2026, chốt Q1–Q8 theo đề xuất** (trang mẫu `docs/spec/mau/pha-19.html`, 8 màn). Đã làm xong (Code.gs 1.20.4), thầy duyệt báo cáo `docs/bao-cao/pha-19.md` ngày 23/12/2026.

Ảnh các màn: `docs/bao-cao/anh/pha-19/thiet-ke/s1.jpg` … `s8.jpg`.

Nguồn:
- **QUYET-DINH mục 8 (thứ tự pha, 09/12/2026):** "19 Thử thách tháng và thử thách lớp". Pha cuối của **đợt C**.
- **Bảng tiến độ:** "21 ngày liền mạch trong tháng; cả lớp cùng đạt mốc (ví dụ khắc phục 200 câu) thì mở phần thưởng."
- Các pha trước để phần cho pha này: Pha 11 (thử thách tháng), Pha 13 (thi đua giữa các nhóm), Pha 14 (huy hiệu thử thách).

## Tóm tắt cho giáo viên
- **Thử thách tháng** (của riêng từng em, máy tự mở vào ngày 1):
  - mục tiêu **21 ngày học trong tháng**, không cần liền nhau (Q1);
  - ba mốc: 7 ngày **+20 XP**, 14 ngày **+30 XP**, 21 ngày **+50 XP** (Q2);
  - đạt 21 ngày thì có **tem tháng** (ví dụ "Tem 01/2027") ở mục Thành tích;
  - tháng ngắn hoặc nhiều ngày nghỉ (Tết) thì mục tiêu tự giảm;
  - "ngày học" giữ luật của chuỗi ngày (Pha 12): có ít nhất một bài làm nghiêm túc. Mở web rồi thoát không tính.
- **Thử thách lớp** (thầy mở, cả lớp cùng góp):
  - thầy chọn lớp, loại, mốc, ngày kết thúc. Ví dụ "Lớp 12A1 cùng sửa **200 câu** trong Sổ tay, tới 31/01" (Q3);
  - ba loại: **câu sửa trong Sổ tay** (đề xuất mặc định), **bài làm nghiêm túc**, **ngày học**. Máy gợi ý mốc theo sĩ số;
  - cả lớp thấy tổng chung và **số bạn đã góp**, không thấy ai góp bao nhiêu (Q5);
  - một em chỉ được tính tối đa **4 lần phần trung bình**, để vài bạn không gánh cả lớp (Q4);
  - đạt mốc: mỗi em góp đủ phần tối thiểu được **+50 XP**, và cả lớp thấy **lời hứa của thầy**, ví dụ "Thầy chữa đề theo yêu cầu của lớp" (Q6);
  - không đạt thì ghi "Lớp đã đi được 87%". Không phạt, không nêu tên em chưa góp.
- **Không so lớp này với lớp khác, không xếp hạng nhóm** (Q7).
- **Trang chủ không thêm thẻ:** thử thách lớp là **một dòng** trong thẻ nhân vật. Lúc nước rút (Pha 18) dòng này vẫn giữ.
- **Thầy:** mục **Học sinh → Thử thách**: mở, sửa, kết thúc; xem từng em góp bao nhiêu; xem cả lớp có bao nhiêu em đạt mốc tháng.
- **Không ảnh hưởng điểm thật.** Code.gs **1.20.0**, dán ở **đợt C** cùng Pha 18.

## Khớp mục tiêu
| Mục tiêu | Pha 19 giúp thế nào |
|---|---|
| M6 hứng thú, thói quen | Trực tiếp: mục tiêu 21 ngày mỗi tháng; cả lớp cùng kéo nhau học. |
| M3 khắc phục lỗi sai | Loại mặc định của thử thách lớp là câu sửa trong Sổ tay (câu lên màu thật). |
| M1 làm đề tốt hơn | Loại "bài làm nghiêm túc" tăng số bài luyện có chất lượng. |
| M4 hiểu năng lực, hỗ trợ | Thầy thấy em nào góp ít, em nào học dưới 7 ngày trong tháng, để hỏi thăm riêng. |
| M7 ôn cao điểm | Thầy mở thử thách "cùng sửa 200 câu" vào tháng trước kỳ thi. |
| M5 dễ dùng | Không thêm thẻ trang chủ, học sinh không phải cài đặt gì. |

Khớp 6/7. M2 (điểm số) chỉ gián tiếp, qua M1 và M3.

**Rủi ro:**
- **Cày số lượng:** cả ba loại đếm theo luật đã có (câu phải lên màu thật, bài phải được XP, ngày phải có bài nghiêm túc). Có trần mỗi em.
- **Em yếu bị lộ:** học sinh chỉ thấy phần của mình và tổng chung. Danh sách từng em chỉ thầy thấy.
- **Lỡ đầu tháng rồi bỏ cuộc:** mốc 7 và 14 vẫn lấy được; web chỉ ghi "còn N ngày để đạt mốc 14", không ghi "đã hết cơ hội".
- **Trùng với huy hiệu "Tháng chăm chỉ"** (20 ngày, Pha 14): giữ huy hiệu đó (nhận một lần). Tem tháng thì mỗi tháng một cái.

## Phạm vi
**Làm:** thử thách tháng (3 mốc, tem tháng); thử thách lớp (mở, góp, đạt, thưởng, kết thúc); phần thầy; 3 huy hiệu bộ Thử thách.

**Không làm:** xếp hạng lớp hoặc nhóm; thử thách do học sinh tự tạo; phần thưởng đổi bằng XP; thông báo ra ngoài web (Zalo, email).

## Thiết kế kỹ thuật
### 1. Dữ liệu
- **Trang `ThuThach`** (mới), mỗi thử thách lớp một dòng: `id`, `lop`, `loai` (SUA / BAI / NGAY), `muc`, `tu`, `den` (yyyy-MM-dd), `siSo` (chốt lúc mở), `loiHua`, `trangThai` (MO / DAT / HET / HUY), `datLuc`, `taoLuc`.
- **`ThanhTich`** thêm cột cuối "Thử thách (JSON)": `{ th: { "2027-01": 14 }, tem: ["2026-12"], gop: { "<id>": 9 }, nhan: ["<id>"] }`.
  - `th`: mốc tháng cao nhất đã nhận; `gop`: phần góp của em theo từng thử thách; `nhan`: thử thách đã nhận thưởng.
  - Giữ `th` 3 tháng, `gop` / `nhan` của 6 thử thách gần nhất; `tem` giữ hết.
- **Cài đặt mới:** `CHO_THU_THACH` (CO), `THU_THACH_NGAY` (21), `THU_THACH_XP_LOP` (50).

### 2. Thử thách tháng
- **Đếm:** số ô `h` của tháng trong `lichHoc` (Pha 12, giữ 42 ngày nên đủ một tháng). Ngày dùng thẻ giữ lửa không tính.
- **Mục tiêu tháng** = nhỏ hơn trong hai số: `THU_THACH_NGAY` và ⌈0,75 × (số ngày của tháng − ngày nghỉ chung `CHUOI_NGAY_NGHI` trong tháng)⌉.
  - Ví dụ: tháng 1 (31 ngày) = 21; tháng 2 có 10 ngày nghỉ Tết = ⌈0,75 × 18⌉ = 14.
- **Ba mốc:** ⌈mục tiêu / 3⌉, ⌈2 × mục tiêu / 3⌉, mục tiêu.
- **Đổi mục tiêu giữa tháng:** thầy thêm ngày nghỉ thì mốc giảm. Mốc em đã nhận giữ nguyên, không trả lại, không nhận hai lần.
- **Thưởng:** trong `xpAward_`, cùng khóa và cùng lần ghi với ngày học mới; ngoài trần ngày; nhật ký XP mã `THANG_MOC`.

### 3. Thử thách lớp
- **Mở:** mỗi lớp tối đa **một** thử thách đang mở; kéo dài 7–31 ngày; mốc từ 10 tới 5000.
- **Mốc gợi ý** = hệ số × sĩ số × số tuần, làm tròn tới chục: SUA 1,5; BAI 1,5; NGAY 2,5. Ví dụ 31 em, 30 ngày, SUA: 200 câu.
- **Đếm:** cùng nguồn với mục tiêu tuần của nhóm (Pha 13): sự kiện `KHAC_PHUC`, `NOP` / `LUYEN`, ngày học mới. Em ở lớp nào thì góp cho lớp đó. Chỉ đếm từ lúc mở.
- **Trần mỗi em:** khi cộng tổng, phần của một em tính tối đa ⌈4 × muc / siSo⌉. Em vẫn thấy đủ số mình đã làm, kèm dòng "đã góp tối đa cho lớp".
- **Tổng lớp** = cộng `gop` của các em đang hoạt động trong lớp. Mỗi em chỉ ghi dòng của mình, nên hai em nộp cùng lúc không mất số.
- **Đạt:** ai làm tổng chạm mốc thì dòng `ThuThach` chuyển DAT. Đã đạt thì không lùi (em chuyển lớp cũng không mất).
- **Thưởng:** em góp từ **phần tối thiểu** = ⌈muc / siSo / 2⌉ được `THU_THACH_XP_LOP`. Nhận khi mở web hoặc nộp bài, tới hết 14 ngày sau ngày đạt. Sau khi đạt, thử thách vẫn đếm tới ngày kết thúc để em góp chưa đủ kịp nhận.
- **Thầy sửa** được mốc, ngày kết thúc và lời hứa khi chưa đạt; loại chỉ đổi được khi tổng còn 0. **Kết thúc sớm** thì ghi HUY, không thưởng.

### 4. Huy hiệu bộ "🎯 Thử thách" (Pha 14; không cộng XP)
| Mã | Tên | Cách mở | Hạng |
|---|---|---|---|
| tt1 | Tem đầu tiên | Đạt mục tiêu một tháng | Thường |
| tt3 | Ba tháng bền bỉ | Đạt mục tiêu 3 tháng (không cần liền) | Quý |
| ttLop | Một phần của lớp | Được thưởng thử thách lớp lần đầu | Hiếm |

### 5. Máy chủ (Code.gs 1.20.0; `FEATURES` thêm `"thuThach"`)
- `xpMe` trả thêm `tt`: `{ thang: { ngay, muc, moc, ke, con }, lop: { loai, muc, tong, soBan, siSo, cuaEm, toiThieu, toiDa, den, loiHua, dat, daNhan } }`.
- Lệnh của em: `thuThach` (lịch tháng, tem, thử thách lớp đang mở và đã xong gần nhất).
- Lệnh của thầy (chỉ giáo viên): `adminThuThach` (xem), `adminThuThachLuu` (mở, sửa), `adminThuThachKet` (kết thúc sớm).
- **Nộp bài** không đọc thêm trang nào khi lớp không có thử thách. Có thử thách thì đọc `ThuThach` (đệm) và `ThanhTich`, là trang đã đọc sẵn.
- Lỗi của phần thử thách không làm mất XP hay bài nộp.

### 6. Giao diện học sinh (màn 1–5)
1. **Trang chủ:** một dòng trong thẻ nhân vật: "🎯 Lớp 12A1: 137/200 câu sửa · em góp 6".
2. **Thành tích → Thử thách:** lịch tháng, 3 mốc, thử thách lớp, tem đã có.
3. **Trang kết quả:** trong ô phần thưởng: "🎯 Góp 2 câu cho lớp: 139/200"; khi qua mốc: "Mốc 14 ngày +30".
4. **Lớp đạt mốc:** khung chúc mừng hiện một lần, kèm lời hứa của thầy.
5. **Hết hạn chưa đạt:** "Lớp đã đi được 87%", và phần em đã góp.

### 7. Giao diện giáo viên (màn 6–8)
6. **Học sinh → Thử thách:** thử thách đang mở của từng lớp, các lần trước.
7. **Mở thử thách:** lớp, loại, mốc (có gợi ý), ngày, lời hứa, xem trước.
8. **Chi tiết:** tổng theo tuần, bảng từng em (góp, số ngày học trong tháng).

### 8. Tương thích
- Máy chủ cũ (không có `thuThach`): không hiện gì mới.
- Sheet cũ: `setup` thêm trang `ThuThach`, cột cuối `ThanhTich`, 3 cài đặt. Chạy lại an toàn.
- Tắt `CHO_THANH_TICH` hoặc `CHO_THU_THACH` thì không hiện và không đếm.

### 9. Việc giáo viên cần làm (đợt C)
Dán Code.gs bản cuối của đợt, chạy `setup`, triển khai Phiên bản mới. Muốn dùng thử thách lớp thì vào Học sinh → Thử thách để mở.

### 10. Khi làm có khác đặc tả (22/12/2026)
- `th` lưu **số mốc đã nhận** (0–3), không lưu số ngày: thầy đổi ngày nghỉ giữa tháng thì mốc đã nhận vẫn đúng.
- `gop` lưu **theo tuần** của thử thách (`[tuần 1, tuần 2, …]`) để thầy xem cột từng tuần.
- Nộp bài đọc trang `ThuThach` một lần (đệm 60 giây) kể cả khi lớp không có thử thách; không ghi thêm trang nào.
- Mốc tháng chỉ thưởng ở bài làm mở **ngày học mới**. Hạ mục tiêu giữa tháng thì mốc vừa đủ được nhận ở ngày học kế tiếp.
- XP mốc tháng và thử thách lớp nằm **ngoài trần XP ngày**, như XP mục tiêu tuần của nhóm.
- Em chuyển lớp sau khi góp đủ thì vẫn được thưởng khi lớp cũ đạt.
- Lớp đã đạt mà thầy mở thử thách mới thì trang chủ chỉ hiện thử thách **mới nhất**.
- Lớp đạt xong, em góp chưa đủ thấy "góp thêm N để nhận +50 XP" tới ngày kết thúc.

### 11. Sửa sau soát code (Code.gs 1.20.1)
0 lỗi nặng, 3 vừa, 6 nhẹ; đã sửa hết, trừ G-7 (thầy chốt 23/12: giữ cách đếm).
- G-1: ghi trang `ThuThach` lỗi thì mốc tháng và phần góp vẫn được ghi đủ; lớp được chốt "đạt" ở lần mở web sau.
- G-2: máy chủ bận lúc nhận thưởng thì trang chủ vẫn hiện tiến độ, lần mở sau nhận.
- G-3: loại "câu sửa" cần cả **Sổ tay** và **Luyện tập**; mục nào tắt thì trang thầy khóa loại này và nói rõ.
- G-4: hạ mục tiêu sau ngày học cuối của tháng thì mốc và tem được bù ở ngày học đầu tiên của tháng sau; đã nhận đủ rồi thì tăng mục tiêu không đòi thêm.
- G-5: nhận thưởng ở trang Thành tích cũng có khung chúc mừng và lời hứa.
- G-6: câu giải thích mục tiêu giảm theo cài đặt của thầy, không theo số 21.
- G-7: câu đi đỏ → vàng → xanh tính **2 lần** (cùng nguồn với mục tiêu nhóm, Pha 13). Hiện ghi rõ "mỗi lần lên màu tính 1".
- G-8: thưởng lớp đặt 0 XP thì không hiện "+0 XP".
- G-9: link sửa thử thách đã xong báo rõ; vùng chạm dòng trang chủ 44 px; ô lịch đọc được bằng trình đọc màn hình.

## Thầy chốt sau báo cáo (23/12/2026)
- Câu sửa chỉ góp cho lớp khi em dùng từ **1/3 thời gian** của đề khắc phục. Nhanh hơn thì vẫn được XP sửa câu, và trang kết quả ghi cần ở lại mấy phút. Lần lên màu đó không góp bù được; câu lên màu tiếp ở lần sau thì góp bình thường.
- Một câu đi đỏ → vàng → xanh tính **2**, giống mục tiêu tuần của nhóm.

## Câu hỏi cho giáo viên
1. **21 ngày tính thế nào?** Bảng tiến độ ghi "21 ngày liền mạch". **Đề xuất: đủ 21 ngày học trong tháng, không cần liền nhau.**
   - Chuỗi ngày (Pha 12) đã thưởng việc học liền. Nếu tháng cũng đòi liền thì em lỡ vài hôm đầu tháng là mất cả tháng.
   - B: phải giữ chuỗi không đứt suốt 21 ngày.
2. **Thưởng thử thách tháng:** **đề xuất** +20 / +30 / +50 XP ở ba mốc, và tem tháng.
3. **Ai mở thử thách lớp?** **Đề xuất: thầy mở**, mặc định loại "câu sửa trong Sổ tay", máy gợi ý mốc.
   - B: máy tự mở mỗi tháng cho mọi lớp. Đỡ việc cho thầy, nhưng dễ thành nhàm.
4. **Trần góp của một em:** **đề xuất** tối đa 4 lần phần trung bình (lớp 31 em, mốc 200: tối đa 26 câu).
5. **Học sinh thấy gì của nhau?** **Đề xuất:** tổng chung, số bạn đã góp và phần của mình. Không thấy tên. Thầy thấy từng em.
6. **Thưởng khi lớp đạt:** **đề xuất** +50 XP cho em góp từ nửa phần trung bình (ví dụ trên: 4 câu), kèm ô "lời hứa của thầy" (không bắt buộc).
7. **Thi đua giữa các lớp hoặc nhóm?** **Đề xuất: không.** Lớp đông, lớp giỏi luôn thắng, trái với việc cả lớp cùng tiến.
8. **Ba huy hiệu bộ Thử thách** ở mục 4: **đề xuất** thêm, không cộng XP.

## Kiểm thử
### Máy chủ (`tests/pha19.test.js`)
- TC-19.1 Tháng: 6 / 7 / 13 / 14 / 20 / 21 ngày; mỗi mốc thưởng một lần; ngày dùng thẻ không tính; sang tháng mới đếm lại từ 0, tem còn.
- TC-19.2 Mục tiêu tháng: 28, 30, 31 ngày; có ngày nghỉ Tết; thầy đổi ngày nghỉ giữa tháng thì mốc đã nhận không nhận lại.
- TC-19.3 Lớp: ba loại đếm đúng nguồn; chỉ đếm từ lúc mở; bài sơ sài không tính; nộp trùng không đếm hai lần.
- TC-19.4 Trần mỗi em; phần tối thiểu; hai em nộp cùng lúc không mất số.
- TC-19.5 Đạt mốc: thưởng một lần; em góp thiếu làm tiếp thì được; quá 14 ngày thì hết; em chuyển lớp; em bị khóa.
- TC-19.6 Thầy: mở, sửa, kết thúc sớm; lớp đã có thử thách thì báo; học sinh gọi lệnh thầy bị chặn; học sinh không nhận được tên hay số của bạn.
- TC-19.7 Nộp bài khi lớp không có thử thách: số lần đọc / ghi Sheet không đổi so với Pha 18; sheet cũ, máy chủ cũ.

### Giao diện (`tests/pha19.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- Thầy mở thử thách; em sửa câu trong Sổ tay, thấy tổng tăng; lớp đạt, khung chúc mừng hiện một lần; hết hạn chưa đạt; đi qua 3 mốc tháng.
- Lúc nước rút: dòng thử thách và thẻ Nước rút không chen nhau. Không tràn ngang 390 px.

## Thứ tự làm
1. Máy chủ: thử thách tháng, thử thách lớp, huy hiệu → `tests/pha19.test.js`.
2. Giao diện học sinh, rồi giáo viên → `tests/pha19.e2e.js`, ảnh.
3. Soát code, kiểm thử độc lập, khách hàng, báo cáo. Sau đó đóng đợt C.
