# Báo cáo Pha 23 — Cuốn lịch của em (Code.gs 1.24.0)

Mục tiêu khớp: **M6 (chính)** giữ hứng thú và thói quen · M5 bớt hai trang · M7 thấy hạn nộp và ngày thi trên lịch.

Đặc tả: `docs/spec/pha-23-cuon-lich.md` (thầy duyệt 25/12/2026, chốt Q1–Q4 theo đề xuất). Nhánh `claude/sau-pha-20`, **thầy duyệt 25/12/2026, gộp `main` bằng PR #21**.

## Tóm tắt (cho giáo viên)
1. **Thành tích → Lịch** thay hai trang Chuỗi ngày và Thử thách. Địa chỉ cũ tự dẫn về Lịch.
2. **Mỗi ngày học được khoanh và có thêm một nhãn dán.** Em dán nhãn, đổi tranh, giấy, màu mực, kiểu chữ, cách đánh dấu; có hoàn tác.
3. **Ba tranh mở dần** theo ba mốc của tháng (thường 7, 14, 21 ngày). Đủ mốc 3 thì tờ lịch có dấu ĐẠT. XP mốc như cũ.
4. **Hạn nộp đề và ngày thi tự hiện** trên lịch. Em bấm vào ngày để xem tên đề hoặc ghi việc cần nhớ. Web không hiện ghi chú cho ai khác.
5. **Lưu theo tài khoản**, đổi máy vẫn còn.

![](anh/pha-23/giao-dien.jpg)

XP, chuỗi, thẻ giữ lửa, tem tháng các em đã có không đổi. Thầy phải dán lại Code.gs một lần (`docs/VIEC-GIAO-VIEN.md`).

## Soát code
5 nặng, 6 vừa, 11 nhẹ. Đã sửa cả 5 lỗi nặng:
1. Trang `ThanhTich` lên 27 cột, trong khi trang tính mới chỉ có 26. Không thêm cột trước thì ghi sẽ báo lỗi và **cả trường ngừng cộng XP**. Máy chủ nay tự thêm cột; máy chủ giả cũng đã mô phỏng giới hạn này.
2. Bản nháp cũ trong máy đè trang trí mới hơn của máy khác.
3. Bấm Trang trí khi còn đang hiện bản lưu cũ thì mất nhãn dán ở máy khác.
4. Hai em dùng chung trình duyệt: ghi chú của em này vào lịch em kia.
5. Đăng xuất khi đang trang trí thì mất phần vừa sửa và form đăng nhập bị dựng lại.

Cả 6 lỗi vừa đã sửa (kẹt ở tháng cũ, bản đọc về trễ làm mất nhãn, thi học kỳ làm lịch dừng sớm, hai tab đè bản nháp của nhau, đọc thừa bảng kết quả, hứa XP đã nhận). Trong đó "hai tab đè bản nháp" và "hứa XP đã nhận" chưa có bài thử riêng.

Để lại, không ảnh hưởng dữ liệu:
- Dấu thẻ giữ lửa chỉ nhớ 42 ngày. Dấu ngày đã học vẫn nhớ cả năm.
- Bản nháp chưa gửi được nằm lại trong máy sau khi đăng xuất, để không mất phần em đã làm. Gửi được thì xóa ngay.
- Ba thẻ Nhãn dán, Tranh, Giấy dùng phím Tab, chưa có phím mũi tên.

## Kiểm thử độc lập (`tests/pha23-kiem-thu.test.js`, `.e2e.js`)
Máy chủ 23/23 đạt ngay lượt đầu. Giao diện lượt đầu 205 kiểm tra trượt 19, gom thành 15 lỗi (4 lỗi quan trọng nhất trùng với soát code). **Đã sửa cả 15**, chạy lại 206/206 đạt. Kịch bản KT-4 được viết lại vì cách sửa là khóa nút Trang trí tới khi có bản mới nhất; điều kiện "không mất nhãn nào" giữ nguyên.

## Chạy lại mọi bộ kiểm thử
Hai lượt, mỗi lượt 103 bộ:
- Sau khi sửa lỗi của soát code và kiểm thử: 102 đạt, 1 lỗi đã biết từ trước (TC-5.1).
- Sau khi sửa theo góp ý khách hàng: 101 đạt, 1 lỗi đã biết, 1 trượt là `pha23.e2e` (đo vị trí cuộn khi trang còn đang cuộn). Đây là lỗi của cách đo, không sửa mã web. Đã tách thành hai phép kiểm rõ hơn, chạy lại bốn lượt cùng lúc đều đạt 77/77.

## Khách hàng dùng thử (`pha-23-khach-hang.md`)
Chấm **M5 3 điểm, M6 4 điểm, M7 3 điểm**; M1–M4 không chạm tới. Kết luận: dùng được nhưng nên sửa. Đã sửa sau lượt dùng thử:
1. Trên điện thoại, khung "đến lượt em" và "Chọn nhãn thưởng" nằm **trên** tờ lịch, mở trang là thấy.
2. Khi trang trí trên điện thoại, bảng nhãn, tranh, giấy nằm cố định ở đáy màn hình. Dán nhiều nhãn liền mà trang không nhảy.
3. Phần cách tính ghi rõ: số ngày lỡ nhiều hơn số thẻ thì chuỗi về 0 và thẻ không bị trừ.
4. Mở được tranh mới thì trang Lịch báo. Ô ghi chú nói rõ tối đa 24 ký tự. Ghi chú của hôm nay hiện trong khung "đến lượt em". Bỏ câu "để lịch nhắc em" vì lịch không gửi lời nhắc.

Mục 1 và 2 có bài thử tự động; mục 3 và 4 chưa có bài thử riêng. Khách hàng chưa thử lại sau khi sửa.

**Để thầy quyết sau:**
- Chọn bừa cả đề rồi để máy chạy đủ 5 phút, đúng 3/10 câu, vẫn được khoanh ngày. Luật ngày học này có từ trước, mỗi ngày chỉ được một nhãn.
- Trang chủ và Menu không có chữ "Lịch"; em tới bằng nhãn chuỗi ngày 🔥 hoặc Thành tích.

## Chỉnh lại giao diện theo góp ý của thầy (25/12/2026, sau khi gộp)
Thầy góp ý: cách khoanh không giống nhau, chữ dưới ngày chưa nổi bật, làm theo hướng chữ viết tay. Khớp M6, M5. Chỉ sửa giao diện, **không đổi Code.gs**.
- Mọi ngày dùng chung một nét khoanh, cùng cỡ, cùng vị trí, không xoay. Hôm nay và ngày dùng thẻ giữ lửa cũng theo nét đó. Số ngày cùng độ đậm. Kẻ ô ly khớp với ô ngày.
- Cả trang lịch dùng chữ viết tay: Patrick Hand (số ngày, ghi chú), Sriracha (số tháng, tiêu đề). Bốn kiểu chữ số tháng đều là chữ viết tay; lựa chọn em đã lưu vẫn dùng được. Chữ hướng dẫn dài và nút phụ giữ phông của web để dễ đọc.
- Chữ dưới ngày to hơn (điện thoại từ khoảng 11 lên 13 px), tô bút dạ quang: vàng là ghi chú, đỏ là hạn nộp và ngày thi, cam là "Đến lượt em!".
- Nhãn đã dán vẫn nằm ở ngày cũ (chiều cao ô chỉ lệch chưa tới 1%).

![Lịch viết tay](anh/pha-23/lich-viet-tay.jpg)

Kiểm tra: bốn bộ thử của lịch đạt hết (15, 23, 78, 206 mục), có thêm bài thử tự động cho việc các ngày phải đều nhau và chữ nằm gọn trong ô. Chạy lại đủ 103 bộ: 102 đạt, 1 lỗi đã biết (TC-5.1), không bộ nào trượt.

## Chưa kiểm được
- Tự thêm cột 27 trên Google Sheet thật: mới thử trên máy chủ giả. Thầy dán xong em sẽ gọi máy chủ kiểm lại phiên bản; XP thì xem sau khi có em nộp bài đầu tiên.
- iPhone, Safari và kéo nhãn bằng tay trên máy thật.
- Tốc độ và tranh chấp khóa trên Apps Script thật. Trong bộ thử, nộp bài không thêm lần đọc hay ghi nào so với 1.23.0.
