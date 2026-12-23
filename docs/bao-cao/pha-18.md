# Báo cáo Pha 18 — Chế độ nước rút trước kỳ thi

Mục tiêu khớp:
- **M7 (chính):** 30 ngày trước kỳ thi, web chuyển sang lộ trình ôn và đề thi thử đúng cấu trúc 18/4/6.
- **M4 (chính):** đường điểm thi thử (chỉ lượt đầu) và bản đồ chương cho em và thầy thấy năng lực hiện tại.
- **M2, M3:** mỗi ngày ôn một bài của chương yếu; kết quả thi thử chỉ ra bài mất điểm nhiều nhất, bấm là ôn.
- **M1, M5, M6:** thẻ Nước rút thay dòng nhiệm vụ ở trang chủ; +25 XP khi xong hết việc trong ngày; huy hiệu Về đích.

Đặc tả: `docs/spec/pha-18-nuoc-rut.md`; trang mẫu: `docs/spec/mau/pha-18.html`.

## Tóm tắt (cho giáo viên)
- Thầy duyệt Q1–Q9 và chốt thêm 5 điểm sau soát code ngày 22/12/2026. Hiện mới có học sinh mẫu.
- **Thầy:** Cài đặt → khai kỳ thi (tên, ngày, lớp hoặc khối). Học sinh → Nước rút: điểm thi thử từng tuần của lớp, chương lớp yếu nhất, em cần nhắc; xem đề và bỏ câu trước khi có em làm.
- **Học sinh:**
  - Trang chủ đếm ngược, có bài ôn hôm nay (đổi được 1 lần) và các việc trong ngày.
  - Trang Nước rút: bản đồ chương đỏ / vàng / xanh, 7 ngày tới, đề thi thử tuần, đường tiến bộ.
  - Đề thi thử hằng tuần: 28 câu, 50 phút, cả khối cùng đề. Chỉ lượt đầu tính. Làm dưới nửa số câu hoặc dưới 1/3 thời gian thì "Chưa tính", làm lại được.
  - 7 ngày cuối không học bài mới; hôm trước thi nghỉ; ngày thi có lời chúc; sau đó là tổng kết.
- **Cần Code.gs 1.19.4**, dán ở **đợt C**. Trước đó web chạy như cũ.

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | 1 Nặng, 7 Vừa, 12 Nhẹ | Đã sửa; 5 điểm về luật thầy đã chốt |
| Kiểm thử độc lập | Đạt (2 Vừa, 6 Nhẹ) | Đã sửa cả 8 (KT-1…KT-8) |
| Khách hàng | "Dùng được nhưng nên sửa 3 việc", 7/7 mục tiêu, trung bình 3,9 | Đã sửa cả 3 và một số góp ý nhỏ; 2 góp ý đổi luật hỏi thầy bên dưới |

## Ảnh

| Trang chủ | Lộ trình | Kết quả thi thử |
|---|---|---|
| ![](anh/pha-18/s1-trang-chu.jpg) | ![](anh/pha-18/s2-lo-trinh.jpg) | ![](anh/pha-18/s4-ket-qua-thi-thu.jpg) |

| Nộp sớm: báo trước | Đường tiến bộ | Ngày thi |
|---|---|---|
| ![](anh/pha-18/s3b-nop-som.jpg) | ![](anh/pha-18/s5-duong-tien-bo.jpg) | ![](anh/pha-18/s6c-ngay-thi.jpg) |

| Thầy: khai kỳ thi | Thầy: nước rút theo lớp | Thầy: xem đề |
|---|---|---|
| ![](anh/pha-18/s7-gv-ky-thi.jpg) | ![](anh/pha-18/s8-gv-nuoc-rut.jpg) | ![](anh/pha-18/s9-gv-xem-de.jpg) |

Ảnh kiểm thử ở `anh/pha-18/kiem-thu/`, ảnh khách hàng ở `anh/pha-18/khach-hang/` (chụp trước khi sửa góp ý).

## Soát code và kiểm thử
- Soát code (`docs/bao-cao/pha-18-soat-code.md`): lỗi Nặng là hai kỳ thi khác nhau trong cùng khối thì một bên mất điểm thi thử. Đã sửa.
- Kiểm thử độc lập (`docs/bao-cao/pha-18-kiem-thu.md`): đáng ngại nhất là bài "Chưa tính" vẫn hiện câu đúng/sai, nộp vội vài lượt là dò ra đáp án. Đã ẩn điểm, câu đúng/sai và lời giải tới khi em làm lại hoặc sang tuần có đề mới.

## Khách hàng đánh giá (`docs/bao-cao/pha-18-khach-hang.md`)
Điểm: M1 4 · M2 4 · M3 4 · M4 3 · M5 4 · M6 4 · M7 4.

**Đã sửa ở 1.19.4:**
1. **Bản đồ chương xanh ảo:** làm lại đề đã xem lời giải 5 lần thì cả 3 chương lên "Vững". Nay chỉ lượt đầu vào bản đồ chương; lượt làm lại không mở huy hiệu tính theo câu. Lượt làm lại vẫn được XP như đề luyện tập và vẫn đếm vào số bài đã làm.
2. **Hôm trước thi, ngày thi và mấy ngày tổng kết** không còn thẻ "Ngọn lửa đã tắt… Làm đề nhanh". Nhãn nhỏ "Nhóm lửa lại" ở thẻ nhân vật vẫn còn.
3. **Hộp Nộp bài báo trước** khi lượt đầu sẽ chưa tính, ghi em đã làm bao nhiêu câu / phút và cần bao nhiêu. Trang kết quả ghi đúng lý do.
4. Đường tiến bộ bấm từng tuần để mở lại kết quả; ôn xong có nút "← Kết quả thi thử".
5. "Đổi bài" ở trang chủ đổi ngay một chạm; ôn xong bài hôm nay thì không đổi nữa; số trên biểu đồ không bị đường gạch đè; bỏ chữ "thi" lặp ở ngày thi.

**Chưa sửa, không riêng Pha 18:**
- Trên điện thoại, nút bút (nháp) che số câu đã làm trên thanh đầu trang làm bài.
- Ô "Bài đã làm" ở trang chủ chỉ đếm đề thi, không đếm đề thi thử và luyện tập.

**Biết trước, giữ nguyên:** nộp vội vẫn xem được câu hỏi (không có đáp án) rồi mới làm lượt đầu. Đề không xếp hạng, không vào điểm thật.

## Kết quả chạy lại trên 1.19.4
- `pha18.test` 28 ca; `pha18-kiem-thu.test` 45 ca; `pha18.e2e` 44 kiểm tra; `pha18-kiem-thu.e2e` 65 kiểm tra: đều đạt.
- Giao diện các pha có liên quan (`e2e`, pha 4, 11, 12, 14, 16, 17): đạt. `scan-secrets` sạch.
- Toàn bộ kiểm thử máy chủ: còn 3 ca trượt có từ trước Pha 18, là TC-5.1 (hai bộ: hai mã màu vàng ngoài danh sách) và TC-8.13 (dung lượng chỉ mục kho).
- **Chưa kiểm được:** Apps Script và Google Sheet thật, iPhone/Safari, chất lượng câu của kho thật, cảm giác ngồi đủ 50 phút.
- Hai kỳ thi chồng nhau (ví dụ giữa kỳ rồi thi thử): em không thấy thẻ tổng kết của kỳ trước.

## Câu hỏi cho giáo viên
1. **+25 XP và đề thi thử (đổi Q7).** Nay đề thi thử nằm trong việc mỗi ngày tới khi em làm xong, nên em chưa làm thì ngày nào cũng không được +25 XP, và ngày làm đề phải học hơn 1 giờ.
   - **Đề xuất:** đề thi thử là **việc của tuần**, vẫn hiện trên thẻ và vẫn +10 XP. +25 XP tính theo các việc ngắn trong ngày. Thầy đồng ý không?
2. **Màu của chương chưa đủ 10 câu (đổi Q3).** Nay hiện đỏ, nên ngày đầu em chưa làm câu nào đã thấy toàn đỏ.
   - **Đề xuất:** hiện **xám "chưa đủ dữ liệu"**, máy vẫn ưu tiên giao ôn như chương đỏ. Thầy đồng ý không?

## Việc giáo viên cần làm (đợt C)
- Dán `apps-script/Code.gs` bản cuối của đợt C, triển khai Phiên bản mới, chạy `setup` một lần (ghi ở `docs/VIEC-GIAO-VIEN.md`), rồi khai kỳ thi trong Cài đặt.

## Duyệt
Giáo viên duyệt báo cáo ngày 22/12/2026, chốt 2 câu hỏi theo đề xuất. Đã sửa ở Code.gs **1.19.5**:
- Đề thi thử là việc của tuần: vẫn trên thẻ Nước rút, vẫn +10 XP khi xong; +25 XP tính theo các việc ngắn trong ngày. Hôm chỉ có đề thi thử thì tính chính nó.
- Chương chưa đủ 10 câu: chấm **xám** "Chưa đủ dữ liệu"; máy vẫn giao ôn như chương đỏ.
