# Báo cáo Pha 17 — Thưởng điểm thi cao (Đỉnh, Bứt phá)

Mục tiêu khớp:
- **M2 (chính):** Bứt phá thưởng việc **vượt chính mình** từ 1 điểm ở đề Kiểm tra, mọi mức điểm (bạn 3,5 lên 5 cũng được).
- **M6 (chính):** vinh danh trong lớp 7 ngày, khung vàng, 8 nền tên mở dần, thẻ giữ lửa nối với chuỗi ngày học.
- **M1:** màn vào đề Kiểm tra (lượt đầu) ghi rõ mốc: "Từ 7 điểm là 🚀 Bứt phá… Từ 8,5 điểm hoặc top 3 lớp là ⛰️ Đỉnh".
- **M4:** chỉ lượt đầu, chỉ đề Kiểm tra từ 20 câu; bài rời trang ≥ 3 lần, làm quá nhanh, bỏ nửa số câu, nộp quá giờ thì không thưởng; thầy bỏ thưởng được.
- **M7:** các đề Kiểm tra thử trước kỳ thi có thêm động lực.
- M3 không đổi. M5: trang chủ chỉ thêm một thẻ, chỉ khi lớp có bạn lên Đỉnh; từ ngày thứ 2 thẻ thu còn một dòng.

Đặc tả: `docs/spec/pha-17-thuong-diem-cao.md`; trang mẫu: `docs/spec/mau/pha-17.html`.

## Tóm tắt (cho giáo viên)
- Thầy duyệt Q1–Q9 theo đề xuất ngày 20/12/2026. Hiện mới có học sinh mẫu.
- **Học sinh:**
  - **🚀 Bứt phá** (lượt đầu cao hơn điểm tốt nhất trước đây ở đề Kiểm tra từ 1 điểm): biết **ngay khi nộp**, "6 → 9". Em được +1 thẻ giữ lửa (giữ được tới 3) và mở **một nền tên mới**, bấm "Dùng nền này" ngay ở trang kết quả. Chỉ em biết, không vinh danh trước lớp.
  - **⛰️ Đỉnh** (từ 8,5 điểm, hoặc top 3 lớp khi lớp có từ 10 bài): xét sau giờ đóng đề + thời gian làm bài + 2 phút (lúc bảng xếp hạng mở).
    - Ảnh nhân vật có **khung vàng 7 ngày** ở trang chủ, Nhóm, bảng Thi đua / XP tuần, Hỏi đáp.
    - Lần đầu mở trang chủ sau đó, em thấy hộp chúc mừng (1 chạm tắt, không hiện lại).
  - **Thẻ "🏆 Vinh danh lớp"** trên trang chủ của các bạn cùng lớp: ngày đầu là thẻ lớn (tối đa 6 bạn, em đứng đầu), từ ngày thứ 2 thu còn **một dòng** "🏆 3 bạn lớp 12A1 lên Đỉnh · còn 6 ngày". Chạm vào là mở danh sách đầy đủ; ở đó em **ẩn được tên mình**.
  - **Thành tích → Nhân vật:** 8 nền tên (mở dần), số lần Đỉnh / Bứt phá, khung vàng còn mấy ngày.
  - Không cộng XP, không cộng vào điểm thật; trang kết quả ghi rõ điều này.
- **Giáo viên:**
  - Kết quả (lọc một đề Kiểm tra) có mục **"🏆 Thưởng điểm cao"**: danh sách Đỉnh / Bứt phá, lý do, nút **Bỏ / Trả lại**. Bỏ thì em rời vinh danh và mất khung vàng của đề đó.
  - Tổng quan có dòng "🏆 7 ngày qua: 3 Đỉnh, 1 Bứt phá".
  - Cài đặt thêm 4 dòng: công tắc `CHO_THUONG_DIEM_CAO`, mốc Đỉnh (5–10, gõ được "8,75"), top lớp, mốc Bứt phá.
  - Thầy tắt **bảng xếp hạng** thì vinh danh lớp cũng ẩn (em vẫn giữ khung vàng của mình).
- **Cần Code.gs 1.18.3**, dán ở **đợt B** cùng Pha 14–16. Trước đó web chạy như cũ, không có gì của Pha 17.
- Kết quả các bước kiểm:

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | Đạt có điều kiện (3 Vừa, 9 Nhẹ) | Đã sửa cả 12 (G-1…G-12). |
| Kiểm thử độc lập | Đạt (1 Vừa, 3 Nhẹ) | Đã sửa K-1, K-2, K-4; K-3 hỏi thầy (câu 3). |
| Khách hàng | "Dùng được nhưng nên sửa", 5/7 mục tiêu | Đã sửa 3 đề xuất chính; giữ 2 (giải thích bên dưới). |

## Ảnh

| Vào đề: báo mốc thưởng | Kết quả: Bứt phá | Hộp chúc mừng Đỉnh |
|---|---|---|
| ![](anh/pha-17/s0-vao-de-moc-thuong.jpg) | ![](anh/pha-17/s3-ket-qua-but-pha.jpg) | ![](anh/pha-17/s2-chuc-mung-dinh.jpg) |

| Trang chủ ngày đầu | Trang chủ từ ngày 2 (thu gọn) | Danh sách vinh danh |
|---|---|---|
| ![](anh/pha-17/s1-trang-chu-vinh-danh.jpg) | ![](anh/pha-17/s1c-trang-chu-ngay-2.jpg) | ![](anh/pha-17/s4-danh-sach-vinh-danh.jpg) |

| Nhân vật: nền tên | Nhóm (chế độ tối) | Thầy: Thưởng điểm cao |
|---|---|---|
| ![](anh/pha-17/s5-nhan-vat-nen-ten.jpg) | ![](anh/pha-17/s6-nhom-toi.jpg) | ![](anh/pha-17/s7-gv-thuong-diem-cao.jpg) |

Ảnh khác ở `anh/pha-17/` (trang chủ máy tính, XP tuần, Cài đặt, Tổng quan của thầy). Ảnh kiểm thử ở `anh/pha-17/kiem-thu/`, ảnh khách hàng ở `anh/pha-17/khach-hang/`.

## Người làm
- **Máy chủ (`Code.gs` 1.18.0 → 1.18.2):**
  - Trang tính mới `ThuongDiem` (dòng `DINH`, `BUT_PHA`, `XET`, `BO`); `ThanhTich` thêm nền tên đang dùng. `setup` tự tạo; Sheet cũ chưa setup vẫn chạy.
  - Bứt phá xét lúc nộp, trong khóa ghi bài; Đỉnh xét một lần mỗi đề khi có người mở trang (trang chủ, Nhóm, bảng, Tổng quan…), sau lúc bảng mở.
  - 4 cài đặt mới; `FEATURES` thêm `thuongDiem`.
  - Lệnh mới: chọn nền, ẩn tên khỏi vinh danh; thầy: xem thưởng của đề, bỏ / trả lại.
- **Giao diện:** `app.js`, `admin.js`, `style.css`. Điện thoại 390 px, máy tính, chế độ tối; máy chủ cũ thì không hiện gì mới.
- **Kiểm thử:** `tests/pha17.test.js` 12 ca; `tests/pha17.e2e.js` 49 kiểm tra.

## Soát code (`docs/bao-cao/pha-17-soat-code.md`)
Kết luận: **đạt có điều kiện**, không có lỗi Nặng. Đã sửa cả 12 ở 1.18.1:
- **G-1 (Vừa):** luật "làm nghiêm túc" của thưởng tính khác XP: em vào thi sát giờ đóng (lượt bị rút ngắn) thì mất thưởng oan; câu Đúng/Sai bỏ trống bị đếm là đã làm. Nay dùng đúng thời gian thật của lượt, câu Đ/S trống không tính.
- **G-2 (Vừa):** bài **nộp quá giờ** (ở lại 100 phút trên đề 30 phút) vẫn được thưởng. Nay quá giờ + 2 phút thì không thưởng, trang kết quả ghi lý do.
- **G-3 (Vừa):** thầy tắt bảng xếp hạng mà vinh danh vẫn hiện tên, điểm. Nay ẩn vinh danh lớp khi bảng tắt.
- 9 góp ý nhỏ:
  - Không lồng khóa khi xét Đỉnh từ trang Nhóm (G-4).
  - Xét Đỉnh đọc bài mới nhất, không bỏ sót bài nộp sát mốc (G-5).
  - Mở 2 tab nộp cùng lúc không được 2 lần Bứt phá (G-6).
  - Ghi dòng thưởng trước, rồi mới cộng thẻ / nền (G-7).
  - Điểm cũ lưu dạng số, không bị Sheet đổi thành ngày (G-8).
  - Câu báo "không tính thưởng" nêu đúng lý do từng loại (G-9).
  - Nút ≥ 44 px, khung vàng có chữ cho trình đọc màn hình (G-10).
  - Mốc Đỉnh chỉ nhận 5–10 (G-11).
  - Bớt việc tính lại công tắc cho mỗi người trên bảng (G-12).

## Kiểm thử (`docs/bao-cao/pha-17-kiem-thu.md`)
Kết luận: **đạt**, không có lỗi Nặng. Agent viết 35 ca máy chủ (`tests/pha17-kiem-thu.test.js`) và 47 kiểm tra giao diện (`tests/pha17-kiem-thu.e2e.js`).
- **K-1 (Vừa)** = G-1: đã sửa.
- **K-2:** thầy **gia hạn / mở lại** đề sau khi đã xét Đỉnh, bạn làm trong lúc gia hạn được 10 điểm thì không bao giờ được xét. Nay khi giờ đóng đổi, máy xét lại đề đó (chỉ thêm bạn mới, không xét lại bạn đã có).
- **K-4** = G-9: đã sửa.
- **K-3 (thông tin):** câu hỏi 3 bên dưới.
- Ghi nhận: em bị khóa tài khoản lúc xét không tính vào số bài của lớp; mở bảng xếp hạng đề Kiểm tra không tự xét Đỉnh (trang chủ, Nhóm… mới xét), thực tế gần như ngay.

Chạy lại trên 1.18.2 (sau cả góp ý khách hàng; 1.18.2 thêm "điểm tốt nhất của em" cho khung mốc thưởng ở màn vào đề):
- Đạt: `pha17.test` 12 ca; `pha17-kiem-thu.test` 35 ca (1 ghi nhận K-3); `pha17.e2e` 49; `pha17-kiem-thu.e2e` 43 (1 ghi nhận: chưa chạy với máy chủ cũ thật); `pha16.e2e` 41; các test máy chủ pha 6–16; `scan-secrets` sạch.
- Không đạt, có cả trên mã trước Pha 17 (không do pha này): `pha13.e2e` TC-13.24 (nghi ranh giới tuần, chủ nhật), `pha14.e2e` TC-14.22, `pha15.e2e` TC-15.28 (đã ghi ở báo cáo Pha 16); `pha15.test` TC-15.8 (XP tuần) trượt khi chạy tối chủ nhật 20/12, cả trên bản trước khi sửa — nghi cùng lỗi ranh giới tuần như TC-13.24. Để một việc riêng.

## Khách hàng đánh giá (`docs/bao-cao/pha-17-khach-hang.md`)
Khách hàng (học sinh lớp 12) làm đề Kiểm tra trên điện thoại 390 px, đóng thêm vai bạn cùng lớp và bạn học yếu. Điểm: M1 3 · M2 3 · M3 — · M4 3 · M5 4 · M6 4 · M7 3. Kết luận **"Dùng được nhưng nên sửa"**.
- **Thích nhất:** Bứt phá so với chính mình (bạn yếu 3,5 → 5 cũng được); làm lại lượt 2 không lách được; vinh danh có hạn, tự hết sau 7 ngày, ẩn được tên.
- **Không lách được:** khách hàng thử làm lại, tự tạo đề; không thấy đường cày thưởng ảo.
- **Đã sửa:**
  1. **Không biết mốc thưởng trước khi làm** (M1): màn vào đề Kiểm tra lượt đầu có khung "🏆 Thưởng điểm cao (chỉ lượt đầu)": mốc Bứt phá kèm điểm tốt nhất của em, mốc Đỉnh, "không cộng XP, không cộng điểm thật". Đề Kiểm tra đầu tiên thì ghi "điểm lần này là mốc để lần sau so Bứt phá".
  2. **Thẻ Vinh danh chiếm màn đầu trang chủ suốt 7 ngày** (M5): từ ngày thứ 2 thu còn một dòng; "Đề đang mở" lên lại màn đầu.
  3. **Tên bị cắt "Nguyễn Văn …"**: tên trên thẻ xuống tối đa 2 dòng.
- **Giữ, có lý do:**
  - **Ảnh "?" của một bạn:** do dữ liệu thử (nhân vật không có trong danh sách); học sinh thật chọn nhân vật từ danh sách nên không gặp.
  - **Trang kết quả dài:** có từ các pha trước (mục tiêu, XP, huy hiệu, nhiệm vụ…); hộp thưởng của Pha 17 gọn. Để một việc riêng: gom phần game ở trang kết quả.
- Khách hàng chưa thử phần của thầy và máy tính (đã có trong e2e).

## Câu hỏi cho giáo viên
1. **Biệt danh có thể bị đoán qua khung vàng.** Bảng Thi đua / XP tuần hiện biệt danh (Pha 15), còn vinh danh hiện tên thật. Bạn cùng lớp thấy "Sói Xám" có khung vàng tuần này, so với 3 tên trên Vinh danh, có thể đoán ra ai.
   - **Đề xuất:** trên bảng **dùng biệt danh** thì **không hiện khung vàng**, chỉ hiện ở chỗ dùng tên thật (trang chủ, Nhóm, Hỏi đáp). Thầy đồng ý không?
2. **Vinh danh hiện điểm của bạn ngoài top 10.** Bảng đề Kiểm tra chỉ hiện 10 bạn đầu. Lớp đông, bạn đứng thứ 12 mà được 8,5 điểm vẫn lên Vinh danh kèm điểm, nên các bạn biết điểm bạn đó, điều bảng xếp hạng không cho thấy.
   - **Đề xuất:** **giữ** (bạn đạt Đỉnh là điểm cao, đáng khoe; em tự ẩn tên được). Hoặc: bỏ điểm, chỉ ghi "⛰️ Đỉnh" với bạn ngoài top 10. Thầy chọn cách nào?
3. **K-3:** thầy tắt công tắc thưởng đúng lúc một đề vừa đóng, rồi bật lại trong 7 ngày → đề đó vẫn được xét Đỉnh khi bật lại.
   - **Đề xuất: giữ** (tắt rồi bật lại thường là thầy muốn có thưởng), ghi vào đặc tả. Thầy đồng ý không?

## Việc giáo viên cần làm (đợt B)
- Dán `apps-script/Code.gs` **1.18.3** (gồm Pha 14–17), triển khai Phiên bản mới, chạy `setup` một lần (ghi ở `docs/VIEC-GIAO-VIEN.md`).

## Duyệt 22/12 (Code.gs 1.18.3)
Thầy duyệt báo cáo và 3 câu hỏi theo đề xuất:
1. Bảng dùng biệt danh (Thi đua, XP tuần) **không hiện khung vàng của bạn khác**; em vẫn thấy khung vàng trên dòng của mình. Nền tên vẫn hiện. Đã làm (máy chủ không gửi khung vàng của bạn khác trên hai bảng này); `pha17.test` TC-17.6, `pha17-kiem-thu.test` và `pha17.e2e` sửa theo.
2. Vinh danh **giữ điểm** của bạn lên Đỉnh, kể cả ngoài top 10.
3. K-3: tắt rồi bật lại công tắc trong 7 ngày thì đề vừa mở bảng **vẫn được xét** Đỉnh. Đã ghi vào đặc tả.

Chạy lại: `pha17.test` 12, `pha17-kiem-thu.test` 35, `pha17.e2e` 49, `pha17-kiem-thu.e2e` 43, `pha6.test` 10/10, `pha14.test` 18 — đạt.
