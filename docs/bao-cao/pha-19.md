# Báo cáo Pha 19 — Thử thách tháng và thử thách lớp

Mục tiêu khớp:
- **M6 (chính):** mỗi tháng một mục tiêu 21 ngày học, không cần liền nhau; cả lớp có việc chung.
- **M3 (chính):** loại mặc định của thử thách lớp là sửa câu sai trong Sổ tay.
- **M1, M4, M7:** thêm bài luyện nghiêm túc; thầy thấy em nào ít học để hỏi thăm; hợp với tháng trước kỳ thi.
- **M5:** trang chủ chỉ thêm một dòng.

Đặc tả: `docs/spec/pha-19-thu-thach.md`; trang mẫu: `docs/spec/mau/pha-19.html`.

## Tóm tắt (cho giáo viên)
- Đã làm đúng Q1–Q8 thầy duyệt ngày 22/12/2026. Hiện mới có học sinh mẫu.
- **Thử thách tháng** máy tự mở: mốc 7 / 14 / 21 ngày học, +20 / +30 / +50 XP và tem tháng. Tháng có nhiều ngày nghỉ thì mục tiêu tự giảm.
- **Thử thách lớp** thầy mở ở **Học sinh → Thử thách**: chọn lớp, việc, ngày kết thúc; máy gợi ý mốc; ghi lời hứa nếu muốn. Lớp đạt thì em góp đủ phần được +50 XP.
- **Học sinh** chỉ thấy tổng của lớp, số bạn đã góp và phần của mình. Chỉ thầy thấy từng em.
- **Cần Code.gs 1.20.4**, dán ở **đợt C**. Trước đó web chạy như cũ.

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | 0 Nặng, 3 Vừa, 6 Nhẹ | Đã sửa; cách đếm câu (G-7) hỏi thầy bên dưới |
| Kiểm thử độc lập | Đạt (7 Nhẹ) | Đã sửa cả 7 |
| Khách hàng | "Dùng được nhưng nên sửa 3 việc", 6/7 mục tiêu, trung bình 3,5 | Đã sửa 2; việc còn lại đổi luật, hỏi thầy bên dưới |

## Ảnh

| Trang chủ | Thử thách | Kết quả bài làm |
|---|---|---|
| ![](anh/pha-19/s1-trang-chu.jpg) | ![](anh/pha-19/s2-thu-thach.jpg) | ![](anh/pha-19/s3-ket-qua.jpg) |

| Lớp đạt mốc | Hết hạn chưa đạt |
|---|---|
| ![](anh/pha-19/s4-dat-moc.jpg) | ![](anh/pha-19/s5-het-han.jpg) |

| Thầy: danh sách | Thầy: mở thử thách | Thầy: chi tiết |
|---|---|---|
| ![](anh/pha-19/s6-gv-danh-sach.jpg) | ![](anh/pha-19/s7-gv-mo.jpg) | ![](anh/pha-19/s8-gv-chi-tiet.jpg) |

Ảnh khách hàng ở `anh/pha-19/khach-hang/` (chụp trước khi sửa góp ý).

## Khách hàng đánh giá (`docs/bao-cao/pha-19-khach-hang.md`)
Điểm: M1 4 · M2 3 · M3 3 · M4 không chạm · M5 4 · M6 4 · M7 3.

**Đã sửa ở 1.20.3:**
1. Sửa câu trong Sổ tay quá nhanh nên không được tính ngày học mà web không báo. Nay trang kết quả ghi rõ, ví dụ "cần làm ít nhất 5 câu và ở lại từ 5 phút". Luật ngày học giữ nguyên.
2. Nút "Ôn trước giờ kiểm tra" có lúc báo không dựng được đề dù Sổ tay còn nhiều câu. Nay máy lấy các câu sai khác. Sổ tay trống thì có nút "Làm đề luyện tập".
3. Góp ý nhỏ: giải thích "lên màu" và "bài nghiêm túc"; bấm dòng ở trang chủ thì tới thẳng thẻ lớp; góp tối đa rồi thì không mời góp thêm; tháng trước còn ghi số ngày; bỏ câu "0 ngày học".

**Chưa sửa:**
- Em vào lớp giữa tháng vẫn thấy mục tiêu 21 ngày (vẫn lấy được mốc 7 và 14).
- Trang chủ không báo khi thử thách hết hạn chưa đạt; trang Thử thách có ghi.

## Kết quả chạy lại trên 1.20.3
- `pha19.test` 26 ca; `pha19-kiem-thu.test` 39 ca; `pha19.e2e` 44 kiểm tra; `pha19-kiem-thu.e2e` 113 kiểm tra: đều đạt.
- Giao diện các pha 4, 7, 9, 10–18 (cả bộ kiểm thử độc lập): đạt trên 1.20.3. Bốn bộ pha 12, 13, 14, 18 từng trượt khi chạy buổi tối do đồng hồ giả qua nửa đêm; đã sửa bộ kiểm thử.
- Kiểm thử máy chủ: còn 3 ca trượt có từ trước Pha 18 (TC-5.1 ở hai bộ, TC-8.13). TC-11.2 thỉnh thoảng trượt ngẫu nhiên (bản cũ 1/30, bản mới 2/30 lần).
- **Chưa kiểm được:** Apps Script và Google Sheet thật, cả lớp nộp cùng phút, iPhone/Safari.

## Câu hỏi cho giáo viên
1. **Sửa câu siêu nhanh có góp cho lớp không?** Khách hàng làm sai cả đề, xem đáp án, rồi sửa 10 câu trong 6 giây: vẫn cộng 6 câu cho lớp và đủ nhận +50 XP.
   - **Đề xuất:** câu sửa chỉ góp cho lớp khi em dùng từ **1/3 thời gian** của đề (đề 10 câu: 5 phút). XP sửa câu vẫn như cũ.
2. **Một câu đi đỏ → vàng → xanh tính 1 hay 2?** Hiện tính 2, giống mục tiêu tuần của nhóm (Pha 13).
   - **Đề xuất:** giữ 2, vì sửa đúng lần hai mới là nhớ thật. Trang của em và của thầy đã ghi rõ cách tính.

## Việc giáo viên cần làm (đợt C)
- Dán `apps-script/Code.gs` bản cuối của đợt C, chạy `setup`, triển khai Phiên bản mới (chi tiết ở `docs/VIEC-GIAO-VIEN.md`). Muốn dùng thử thách lớp thì vào Học sinh → Thử thách để mở.

## Thầy duyệt 23/12/2026
Duyệt báo cáo và 2 câu hỏi theo đề xuất. Đã làm ở Code.gs **1.20.4** (bản cuối đợt C): câu sửa chỉ góp cho lớp khi dùng từ 1/3 thời gian của đề; một câu lên màu hai lần vẫn tính 2.
