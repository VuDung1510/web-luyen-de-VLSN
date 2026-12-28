# Đưa web luyện đề cho giám khảo của dự án Điều phối viên chấm

Mục tiêu khớp: M3, M4, M5. Giám khảo chấm **web thật** (bản `main`, tài nguyên v=30 trở lên).

1. Trang quản trị → Học sinh: thêm một học sinh thử ở lớp riêng, ví dụ `THU`, để bài chấm không lẫn vào bảng điểm lớp thật.
2. Trên máy có dự án Điều phối viên: app Claude → tab Code → phiên mới → chọn thư mục của dự án đó.
3. Dán câu lệnh dưới đây, điền ba chỗ `[...]` ngay trong khung chat. **Không** ghi PIN vào repo hay file đề bài.
4. Có phiếu chấm thì dán danh sách lỗi sang phiên của repo này để sửa. Giám khảo chỉ chấm, không sửa code.

```text
Mở việc mới và cho giám khảo chấm web luyện đề Vật lý đang chạy thật. Thầy đã duyệt đề bài dưới đây: điền DE-BAI.md rồi gọi giám khảo luôn, không cần hỏi lại.

TÀI KHOẢN THỬ (chỉ dùng trong phiên này, không ghi vào file nào): lớp [LỚP], họ tên [HỌ TÊN], PIN [PIN].

VIỆC
- Tên: Chấm web luyện đề VLSN. Loại: tuong-tac.
- Sản phẩm: https://vudung1510.github.io/web-luyen-de-VLSN/ (chỉ phần học sinh).
- Người dùng: học sinh lớp 12 ôn thi tốt nghiệp môn Vật lý, phần lớn dùng điện thoại, lần đầu vào web.
- Việc chính phải làm được ngay lần đầu, không ai chỉ: đăng nhập, vào Luyện tập làm một Đề nhanh, nộp bài, xem điểm và lời giải, luyện lại câu sai. Sau đó làm thêm một đề thầy giao. Đề kiểm tra có thể chỉ hiện lời giải sau khi đóng đề và chỉ làm được một lần: đó là chủ ý, không tính là lỗi.

TIÊU CHÍ RIÊNG (chốt trước khi chấm)
1. Chữ và kí hiệu: chỉ số dưới, lũy thừa, đơn vị, công thức hiện đúng ở đề, phương án và lời giải; không có ô trống hay mã LaTeX thô. Xem ít nhất 20 câu.
2. Đúng kiến thức: tự giải lại ít nhất 10 câu rồi so với đáp án và lời giải trên web.
3. Khắc phục lỗi sai: từ trang kết quả tới bài luyện lại câu sai không quá 3 lần bấm.
4. Lần đầu dùng: từ lúc mở web tới câu 1 không quá 2 phút, không phải hỏi ai.

KIỂU CHỮ: mọi chữ để đứng, kể cả kí hiệu đại lượng; chữ nghiêng tính là lỗi. Riêng ℓ và kí hiệu suất điện động ℰ là chữ kiểu viết tay, được phép. Phân số trong dòng chữ phải to, dễ đọc.

CA THỬ THÊM: tải lại trang giữa bài xem bài làm còn không; mất mạng lúc nộp; bấm Nộp nhiều lần; nhập sai PIN; màn hình 375 px và 1920 px; xem hình minh họa trong câu hỏi có hiện và đọc được không.

LỖI NỘI DUNG CÂU HỎI (đề thiếu chữ, công thức đảo chữ, sai đáp án) ghi thành danh sách riêng, kèm chữ đầu của câu, tách khỏi lỗi của web.

KHÔNG LÀM: không sửa code, không vào trang quản trị, không ghi PIN vào file, không đổi dữ liệu của học sinh khác.

KẾT QUẢ CẦN: điểm và đạt hay chưa; phiếu chấm; ảnh chụp từng lỗi; danh sách lỗi xếp theo thứ tự cần sửa trước, mỗi lỗi ghi màn hình, cách làm lại, thế nào là đã sửa xong. Viết danh sách này thành một khối để thầy dán sang phiên sửa web.
```
