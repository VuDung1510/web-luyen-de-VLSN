# Báo cáo Pha 20 mục E — Ba điểm khách hàng góp ý (chỉ giao diện)

Mục tiêu khớp: **M5 (chính)** không rối · M1 xem lại bài ngay · M3 sửa câu sai.

Đặc tả: `docs/spec/pha-20-don-giao-dien.md` mục E. Làm trước theo ba đề xuất ở cuối `pha-20d.md` trong lúc thầy bận 24/12/2026. **Thầy duyệt 24/12/2026, gộp `main` bằng PR #17.**

## Tóm tắt (cho giáo viên)
1. **Để sau:** mở nhầm một bài luyện, chưa trả lời câu nào thì bấm "Để sau" là thoát, mở được đề khác ngay. Trước đây phải nộp bài trống. Đề thi, đề thi thử và đề chung của nhóm không có nút này.
2. **Trang kết quả:** khung Sổ tay "Em sai vì sao?" nằm ngay dưới điểm, trong màn đầu. Mục tiêu, XP, huy hiệu xuống dưới.
3. **Biệt danh:** không còn hộp che bảng xếp hạng. Em dùng tên máy đặt sẵn; dưới cả ba bảng (Thi đua, Luyện tập, XP tuần) có link "Đổi biệt danh".

Không đổi `Code.gs`, chạy với máy chủ đang dùng (1.20.4).

![](anh/pha-20e/ba-man.jpg)

## Kiểm thử
Bộ thử riêng `tests/pha20e.e2e.js`: 54 kiểm tra, đạt trên cả máy chủ mới và 1.20.4. Lượt chạy đầy đủ trên bản cuối, 92 bộ: 90 đạt, 1 lỗi đã biết từ trước (TC-5.1), 1 trượt là `pha18-kiem-thu.e2e`.

Bộ trượt đó là lỗi của bài thử, không phải của web: bài thử tua đồng hồ máy chủ giả nhưng tính "ngày mai" theo đồng hồ máy thật, nên chạy từ khoảng 21:50 là lệch một ngày (bản trước khi sửa góp ý cũng trượt khi chạy cùng giờ). Đã sửa cho tính theo giờ máy chủ giả, chạy lại đạt 62/62.

## Khách hàng dùng thử (`pha-20e-khach-hang.md`)
**"Sẵn sàng cho học sinh dùng"**, không có lỗi nặng, nên giữ cả ba thay đổi. Đã sửa sau góp ý:
1. Bấm "Tạo đề và bắt đầu" ở cuối trang thì vào bài đứng giữa bài, mất câu 1 (có từ trước). Nay luôn đứng ở đầu bài.
2. Thoát bằng nút Back thì vẫn bị chặn đề khác. Nay trang chủ, Luyện tập, màn vào đề có nút "Bỏ bài đó" khi chưa trả lời câu nào.
3. Mạng chậm, khung Sổ tay hiện muộn đẩy trang xuống gần 600 px. Nay giữ sẵn chỗ, chỉ còn lệch khoảng 10 đến 40 px.
4. Chạm rồi bỏ chọn thì mất nút "Để sau". Nay nút hiện lại.
5. Câu báo rõ hơn, link "Đổi biệt danh" cao 44 px.

Bảng XP tuần trễ khoảng 5 phút do máy chủ giữ bộ đệm: để nguyên, chỉ thêm chữ "sau vài phút".
Chưa thử trên điện thoại thật.

## Lưu ý
- Mục 3 thay chốt Pha 15 (Q3) "hộp chọn biệt danh hiện một lần". Đã ghi vào file Quyết định đã chốt.
- "Để sau" cho phép em xem đề luyện rồi bỏ, mở lại ra câu khác. Chỉ là bài tự luyện, không tính xếp hạng, nên em thấy chấp nhận được.

## Việc giáo viên cần làm
Dán Code.gs 1.22.0 theo `docs/VIEC-GIAO-VIEN.md` (việc có từ mục D; ba điểm này không cần dán gì).
