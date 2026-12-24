# Báo cáo Pha 20 mục E — Ba điểm khách hàng góp ý (chỉ giao diện)

Mục tiêu khớp: **M5 (chính)** không rối · M1 xem lại bài ngay · M3 sửa câu sai.

Đặc tả: `docs/spec/pha-20-don-giao-dien.md` mục E. Làm trước theo ba đề xuất ở cuối `pha-20d.md` trong lúc thầy bận 24/12/2026. **Thầy chưa duyệt, chưa gộp `main`.**

## Tóm tắt (cho giáo viên)
1. **Để sau:** mở nhầm một bài luyện, chưa trả lời câu nào thì bấm "Để sau" là thoát, mở được đề khác ngay. Trước đây phải nộp bài trống. Đề thi, đề thi thử và đề chung của nhóm không có nút này.
2. **Trang kết quả:** khung Sổ tay "Em sai vì sao?" nằm ngay dưới điểm, trong màn đầu. Mục tiêu, XP, huy hiệu xuống dưới.
3. **Biệt danh:** không còn hộp che bảng xếp hạng. Em dùng tên máy đặt sẵn; dưới cả ba bảng (Thi đua, Luyện tập, XP tuần) có link "Đổi biệt danh".

Không đổi `Code.gs`, chạy với máy chủ đang dùng (1.20.4).

![](anh/pha-20e/ba-man.jpg)

## Kiểm thử
Bộ thử riêng `tests/pha20e.e2e.js`: 36 kiểm tra, đạt trên cả máy chủ mới và 1.20.4. Lượt chạy đầy đủ 92 bộ: **91 đạt, 0 trượt**, 1 lỗi đã biết từ trước (TC-5.1, danh sách mã màu Pha 5). Các bài thử cũ đòi hộp biệt danh tự bật và XP nằm trên Sổ tay đã sửa theo cách mới.

## Lưu ý
- Mục 3 thay chốt Pha 15 (Q3) "hộp chọn biệt danh hiện một lần". Thầy duyệt thì em mới ghi vào file Quyết định đã chốt.
- "Để sau" cho phép em xem đề luyện rồi bỏ, mở lại ra câu khác. Chỉ là bài tự luyện, không tính xếp hạng, nên em thấy chấp nhận được.

## Việc giáo viên cần làm
Duyệt hoặc bỏ từng mục, rồi cho phép gộp vào `main`.
