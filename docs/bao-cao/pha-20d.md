# Báo cáo Pha 20 mục D — Bốn điểm thầy duyệt (Code.gs 1.22.0)

Mục tiêu khớp: **M3 (chính)** sửa câu sai nhanh · **M5 (chính)** không rối · M1 xem lời giải ngay · M4 ngày học là ngày học thật · M6 học nhóm.

Đặc tả: `docs/spec/pha-20-don-giao-dien.md` mục D. Thầy duyệt "Làm cả bốn đề xuất" ngày 24/12/2026. **Gói C chưa làm.**

## Tóm tắt (cho giáo viên)
- Khách hàng dùng thử: **"Sẵn sàng cho học sinh dùng"**. Hai mục tiêu tăng từ 4 lên 5: sửa lỗi nhanh (M3) và dễ dùng (M5).
- **Trang kết quả** đề 28 câu còn khoảng 4 đến 5 màn điện thoại, trước hơn 20 màn. Nút xem lời giải nằm ngay dưới điểm.
- **Sửa câu sai**: từ trang chủ chạm một lần là vào làm.
- **Trang Nhóm**: nút hẹn làm đề chung nằm ngay dưới tên nhóm; tạo nhóm chỉ hiện 6 tên.
- **Ngày học** cần đúng ít nhất 1 câu. Chỉ có hiệu lực sau khi thầy dán Code.gs **1.22.0**; ba phần kia chạy ngay với máy chủ đang dùng.

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | 0 nặng, 2 vừa, 8 nhẹ | Đã sửa cả 10 |
| Kiểm thử độc lập | 0 nặng, 4 vừa, 8 nhẹ | Đã sửa cả 4 lỗi vừa và phần lớn lỗi nhẹ |
| Khách hàng | Sẵn sàng; khớp 6/7 mục tiêu (M7 không thử lại) | Đã sửa 2 góp ý quan trọng nhất và 3 góp ý nhỏ |

## Trước và nay (điện thoại 390×844)

| Đo | Trước | Nay |
|---|---|---|
| Trang kết quả đề 28 câu, sai 7 (khách hàng đo) | 20,4 màn | **3,8 màn** |
| Nút "Xem lời giải" cách đỉnh | 750 px | **385 px** |
| Trang chủ → câu sai đầu tiên | 2 chạm | **1 chạm** |
| Nút tạo nhóm cách đỉnh | 1.265 px | **682 px** |
| Nút hẹn đề chung cách đỉnh | khoảng 1.000 px | **360 px** |

![](anh/pha-20d/d1-trang-ket-qua.jpg)

![](anh/pha-20d/d2-trang-nhom.jpg)

## Nghiệm thu

| Mã | Kết quả |
|---|---|
| TC-20.11 Sửa câu sai vào thẳng bài | Đạt, máy chủ mới và cũ |
| TC-20.12 Trang kết quả | Đạt. Bản in vẫn đủ 28 câu, trang của thầy không đổi |
| TC-20.13 Trang Nhóm | Đạt với nhóm 1, 2, 4 bạn |
| TC-20.14 Ngày học | Đạt. Lửa nhóm, thử thách tháng, danh sách Cần nhắc theo cùng luật |

## Chạy lại trên bản cuối
- 91 bộ kiểm thử: **90 đạt**, 1 lỗi đã biết từ trước (TC-5.1: danh sách mã màu Pha 5 chưa có các màu thêm sau này). Lượt đầy đủ đầu tiên trượt 2 bộ: một bài thử cũ và một lỗi thật (bấm "Để sau" rồi tải lại thì khung lý do tự mở); đã sửa cả hai rồi chạy lại toàn bộ phần giao diện và phần máy chủ.
- `pha7c.test.js` thỉnh thoảng trượt do bài thử đòi sai điều kiện, có từ trước (bản `main` trượt 3/40 lượt). Đã sửa bài thử.
- Riêng mục D: `pha20b.e2e` 54 kiểm tra và `pha20b-kiem-thu.e2e` (kịch bản độc lập) 90 kiểm tra, đều đạt.

## Khách hàng góp ý (`pha-20d-khach-hang.md`)
**Đã sửa:**
1. Chọn lý do sai mà quên bấm Lưu, rời trang là mất. Nay web tự lưu.
2. Đề còn mở mà trang kết quả vẫn rủ "sửa câu sai được +5 XP". Nay ghi đề đóng mới sửa được.
3. "Xem lời giải" trong khung lý do nhảy đi xa. Nay có nút quay lại.
4. Lý do chưa tính ngày học in rõ hơn, chỉ nói điều em còn thiếu.
5. Câu chữ sai: 0 điểm ghi "3% mục tiêu", làm lần 3 ghi "Lượt 2".

**Chưa sửa, chờ thầy:** ba câu hỏi bên dưới.

## Rủi ro
- **Chưa kiểm được:** điện thoại thật và iPhone/Safari, Apps Script và Google Sheet thật.
- Luật ngày học mới chỉ chặn bài sai hết. Khoanh bừa đề 3 câu vẫn trúng ít nhất 1 câu khoảng 58% số lần, nhưng em vẫn phải làm đủ câu và ở lại đủ phút.
- Các ngày học đã tính trước đây giữ nguyên.

## Câu hỏi cho giáo viên
1. **Lỡ bấm Sửa câu sai** thì phải nộp mới mở được đề khác. **Đề xuất:** thêm nút "Để sau" khi em chưa trả lời câu nào.
2. **Trang kết quả:** khung XP và huy hiệu nằm trên khung Sổ tay, đẩy phần học xuống màn thứ hai. **Đề xuất:** đưa Sổ tay lên trước.
3. **Bảng xếp hạng đề luyện tập:** hộp chọn biệt danh che bảng ở lần đầu. **Đề xuất:** dùng tên máy đặt sẵn, em muốn đổi thì bấm.

## Việc giáo viên cần làm
- Duyệt báo cáo và cho gộp vào `main` (giao diện mới lên trang thật ngay sau khi gộp).
- Sau đó dán Code.gs **1.22.0** một lần (đã gồm 1.21.0) theo `docs/VIEC-GIAO-VIEN.md`; không cần chạy `setup`.

## Thầy duyệt 24/12/2026
Duyệt và cho gộp vào `main` (PR #16). Ba câu hỏi ở trên chưa có trả lời riêng nên chưa làm.
