# Pha 23 — Cuốn lịch của em

**Trạng thái: giáo viên duyệt 25/12/2026, chốt Q1–Q4 theo đề xuất.**

Nguồn: gói C, mục C3. Thầy xem bản mẫu hai lượt, ngày 25/12/2026 chốt "làm cuốn lịch thật".
Bản mẫu là chuẩn giao diện: `docs/spec/mau/c3-cuon-lich.html`.

## Tóm tắt cho giáo viên
- Mỗi em có một **cuốn lịch riêng**. Ngày nào nộp một bài nghiêm túc thì ngày đó được khoanh, và em có **một nhãn dán** để trang trí.
- Em tự chọn tranh, giấy, màu mực, kiểu chữ, kéo thả nhãn dán, ghi chú việc cần nhớ. Mở máy khác vẫn còn nguyên.
- Mục **Lịch** thay hai mục **Chuỗi ngày** và **Thử thách**. Thành tích còn ba mục: Nhân vật, Lịch, Huy hiệu.
- Cách tính ngày học, chuỗi, thẻ giữ lửa, mốc tháng và XP **giữ nguyên**. Trang trí không cho XP.
- Thầy dán Code.gs **1.24.0** một lần. Trang tính `CuonLich` tự tạo, thầy không phải làm gì trong Sheet.

## Khớp mục tiêu
| Mục tiêu | Cuốn lịch giúp thế nào |
|---|---|
| M6 hứng thú, thói quen | Trực tiếp: học một ngày thì lịch có thêm một dấu và một nhãn. |
| M5 dễ dùng | Hai mục gộp thành một. |
| M7 ôn trước kỳ thi | Hạn nộp đề và ngày thi hiện ngay trên lịch . |

Khớp 3/7. Không phục vụ trực tiếp M1–M4.

**Rủi ro:** em mải trang trí thay vì làm bài. Cách chặn: nhãn chỉ có thêm khi nộp bài nghiêm túc; trang trí không cho XP; khi hôm nay em chưa học, khung trên cùng của trang luôn là nút Làm đề nhanh.

## Câu hỏi đã chốt (25/12/2026)
| | Câu hỏi | Chốt |
|---|---|---|
| Q1 | Ai đọc được ghi chú trên lịch? | **Web không hiện ghi chú cho ai khác**, kể cả trang quản trị. Nhưng ghi chú nằm trong Google Sheet của thầy, nên ai mở Sheet vẫn đọc được. Vì vậy trang của em ghi "Bạn bè không thấy ghi chú này", không ghi "chỉ mình em thấy" như bản mẫu. |
| Q2 | Lịch có tự hiện hạn nộp đề thầy giao và ngày thi tốt nghiệp không? | **Có.** Em khỏi phải tự ghi, và có lý do mở lịch thường xuyên. |
| Q3 | Bỏ hẳn hai trang Chuỗi ngày và Thử thách? | **Có**, khi máy chủ đã lên 1.24.0. Mọi thông tin của hai trang chuyển sang Lịch; địa chỉ cũ tự dẫn về Lịch. |
| Q4 | Bạn cùng nhóm có xem được lịch của nhau không? | **Chưa.** Để sau, khi các em đã dùng và thầy thấy cần. |

## Thiết kế

### 1. Trang Lịch (`#/thanh-tich/lich`)
Từ trên xuống, trên điện thoại:
1. **Một dòng số**: chuỗi ngày học, kỷ lục, thẻ giữ lửa.
2. **Tờ lịch**: tranh, số tháng, các ngày, nhãn dán. Nút Trước, Trang trí lịch, Sau.
3. **Khung việc** (trên điện thoại nằm **trên** tờ lịch, trên máy tính nằm cột bên phải), chỉ hiện một trong hai: chưa học hôm nay thì "Hôm nay 25/12, đến lượt em!" và nút Làm đề nhanh; vừa học xong mà chưa nhận nhãn thì "Chọn nhãn thưởng". Bấm một ngày thì chi tiết ngày đó hiện dưới tờ lịch. Đang trang trí trên điện thoại thì bảng nhãn nằm cố định ở đáy màn hình.
4. **Thẻ đóng dấu** của tháng.
5. **Thử thách lớp** đang mở (chỉ hiện khi có): giữ thông tin như trang Thử thách hiện nay, gồm lời hứa của thầy, phần em đã góp và nút hành động.
6. **Bộ lịch năm học**: hàng tờ thu nhỏ.
7. Mục bấm mở "Cách tính ngày học và giữ chuỗi".

Chuỗi sắp mất, đã tắt, đang đứng yên: câu báo như trang Chuỗi ngày hiện nay, đặt ở khung việc.

### 2. Ngày trên lịch
| Loại ngày | Hiển thị |
|---|---|
| Đã học | dấu theo kiểu em chọn (khoanh, tô kín, dạ quang, ngọn lửa); mọi ngày cùng một nét, một cỡ, một chỗ |
| Dùng thẻ giữ lửa | vòng khoanh xanh da trời, chữ "giữ lửa" |
| Nghỉ chung | số ngày mờ, chữ "nghỉ" |
| Hôm nay chưa học | vòng nét đứt, chữ "Đến lượt em!" |
| Có hạn nộp đề hoặc ngày thi (Q2) | chữ viết tay trên nền đỏ, khác ghi chú của em; bấm vào thấy tên đề |
| Có ghi chú | chữ viết tay tô bút dạ quang vàng, tối đa 24 ký tự; ô hiện hai dòng, bấm vào thấy đủ |

Một ngày vừa có hạn nộp vừa có ghi chú thì ô hiện hạn nộp, bấm vào thấy cả hai. Máy đọc màn hình đọc đủ các loại này. Dấu thẻ giữ lửa chỉ nhớ được trong 42 ngày gần nhất; dấu ngày đã học thì nhớ cả năm.

### 3. Nhãn dán
- Số nhãn còn = 4 nhãn tặng lúc đầu + tổng số ngày học − số nhãn đang dán. Gỡ nhãn ra thì dùng lại được. Nhãn không mất khi sang tháng.
- 20 mẫu như bản mẫu, em chọn mẫu nào cũng được. Mỗi tờ tối đa 40 nhãn.
- Kéo bằng tay hoặc phím mũi tên; phóng to, thu nhỏ, xoay, gỡ, hoàn tác.

### 4. Tranh và mốc tháng
- Ba tranh có sẵn: Đài thiên văn, Hoàng hôn trên biển, Phòng thí nghiệm. Ba tranh mở dần khi em đạt **mốc 1, 2, 3 của một tháng bất kỳ**. Đã mở thì giữ mãi.
- Mốc lấy từ luật tháng đang có (7, 14, 21 ngày; tháng ngắn hoặc nhiều ngày nghỉ thì thấp hơn, ví dụ 5, 10, 15). Thẻ đóng dấu vẽ theo số thật của tháng, không cố định 21 ô.
- XP mốc giữ nguyên +20, +30, +50. Đạt mốc 3 thì tờ lịch có dấu **ĐẠT**, thay tem tháng; tem cũ vẫn tính.
- Tháng gần như nghỉ hết thì không có thẻ đóng dấu.

### 5. Các tờ lịch
- Tờ đầu là tháng có ngày học đầu tiên của em. Em chưa học ngày nào thì là tháng này.
- Tờ cuối là tháng thi của kỳ thi thầy khai cho khối đó, sớm nhất là tháng 5 (kỳ thi học kỳ giữa năm không làm lịch dừng sớm). Khối chưa khai kỳ thi thì tới hết tháng 5.
- Tháng sau được mở để trang trí và ghi trước. Tháng xa hơn chỉ hiện số tháng.

### 6. Ở các trang khác
- **Trang chủ**: nhãn chuỗi ngày dẫn tới Lịch. Không thêm khung mới.
- **Trang kết quả**: dòng báo ngày học mới có thêm nút "Dán nhãn lên lịch". Không tự bật hộp.
- **Trang quản trị**: không đổi. Thầy vẫn xem ngày học và chuỗi của từng em như cũ.

### 7. Máy chủ (Code.gs 1.24.0, cờ `cuonLich`)
| Việc | Cách làm | Vì sao |
|---|---|---|
| Nhớ ngày học cả năm | Cột mới cuối trang `ThanhTich`: `thangHoc` (JSON, mỗi tháng một số nguyên đánh dấu các ngày), kèm bậc tranh cao nhất đã mở. Ghi cùng lượt lưu XP khi nộp bài. | `lichHoc` chỉ giữ 42 ngày. Ghi chung một lượt thì nộp bài không chậm thêm. |
| Chuyển dữ liệu đang có | Lần đầu, lấy các ngày đã học trong `lichHoc`. | Không mất dấu của em đã học trước khi lên 1.24.0. |
| Trang trí và ghi chú | Trang tính mới `CuonLich`: mã HS, trang trí (JSON), ghi chú (JSON), cập nhật. Tự tạo khi ghi lần đầu. | `ThanhTich` được đọc ở rất nhiều chỗ; để riêng thì các trang khác không nặng thêm. |
| Đọc | `cuonLich`: ngày học mọi tháng, trang trí, ghi chú, chuỗi, mốc tháng, thử thách lớp, hạn đề. Gồm cả việc nhận thưởng thử thách lớp mà trang Thử thách đang làm. | Một lần gọi cho cả trang. |
| Lưu | `cuonLichLuu`: lưu **một tờ** mỗi lần, có khóa. | Sửa hai tháng ở hai máy không đè nhau. |

Máy chủ kiểm lại khi lưu: tranh đã mở chưa, mã nhãn có thật không, số nhãn không vượt số em có, tọa độ và cỡ nằm trong tờ lịch, ghi chú ≤ 24 ký tự và không biến thành công thức trong Sheet, tháng nằm trong khoảng được mở.
Xóa học sinh thì xóa cả hàng `CuonLich` của em đó.

**Khi nào gửi về máy chủ:** bấm "Trang trí xong", đổi ghi chú, chọn nhãn thưởng, hoặc rời trang. Đang kéo thả thì chỉ giữ trong máy. Mất mạng: giữ bản nháp trong máy, báo "Chưa lưu được", tự gửi lại khi mở trang Lịch lần sau. Hai máy cùng sửa một tờ: bản lưu sau cùng được giữ; bản nháp cũ nằm trong máy không được đè bản mới hơn của máy khác. Trang hiện ngay bản lưu trong máy, nhưng nút Trang trí và ô ghi chú chỉ mở khi đã có bản mới nhất. Trang Lịch luôn lưu cho đúng em đã mở nó, kể cả khi bạn khác vừa đăng nhập cùng trình duyệt.

### 8. Tốc độ
- Tranh, nhãn và mã của lịch nằm ở file riêng `assets/js/cuon-lich.js`, chỉ tải khi mở trang Lịch. Phông chữ riêng của lịch cũng vậy. Trang chủ và trang làm bài không nặng thêm.
- Phông chưa tải xong thì chữ hiện bằng phông của web, không để trống.

### 9. Khi máy chủ chưa cập nhật hoặc công tắc tắt
- Máy chủ dưới 1.24.0: web hiện hai mục Chuỗi ngày và Thử thách như bây giờ.
- Tắt Thành tích: không có trang Lịch.
- Tắt Thử thách (`CHO_THU_THACH`): lịch, nhãn và chuỗi vẫn chạy; thẻ đóng dấu không ghi XP; không có khung thử thách lớp. Bậc tranh vẫn mở theo ngày học.

## Kiểm thử
| Mã | Nội dung |
|---|---|
| TC-23.1 | Nộp bài nghiêm túc: ngày được khoanh, thêm đúng một nhãn. Nộp bài thứ hai cùng ngày: không thêm nhãn. |
| TC-23.2 | Bài không đủ điều kiện ngày học: không khoanh, không thêm nhãn. |
| TC-23.3 | Ngày học cách đây hơn 42 ngày vẫn còn trên lịch và vẫn tính vào số nhãn. |
| TC-23.4 | Lần đầu lên 1.24.0: ngày trong `lichHoc` chuyển sang đủ, chạy lại không cộng đôi. |
| TC-23.5 | Mốc tháng: đủ mốc 1, 2, 3 thì mở đúng tranh, đúng XP cũ, có dấu ĐẠT; tháng mục tiêu 15 ngày thì thẻ có 15 ô. |
| TC-23.6 | Trang trí, bấm xong, mở máy khác: còn nguyên. Hoàn tác, gỡ nhãn trả lại số nhãn. |
| TC-23.7 | Gửi dữ liệu giả lên máy chủ (nhãn quá số, tranh chưa mở, mã lạ, tọa độ ngoài tờ, tháng ngoài khoảng, ghi chú dài hoặc bắt đầu bằng `=`): bị chặn hoặc được làm sạch, dữ liệu cũ không hỏng. |
| TC-23.8 | Ghi chú chứa thẻ HTML hiện thành chữ thường. Không lời gọi nào của bạn khác hay trang quản trị trả về ghi chú. |
| TC-23.9 | Mất mạng lúc lưu: báo rõ, mở lại thì gửi tiếp, không mất bản đang sửa. |
| TC-23.10 | Hạn đề và ngày thi hiện đúng ngày; đề của lớp khác không hiện (Q2). |
| TC-23.11 | Máy chủ 1.23.0, tắt Thành tích, tắt Thử thách: đúng mục 9. Địa chỉ cũ dẫn về Lịch. |
| TC-23.12 | Thử thách lớp: nhận thưởng, khung chúc mừng, góp thêm chạy như trước (chạy lại bộ Pha 19). |
| TC-23.13 | Hai em lưu cùng lúc, hai máy lưu hai tháng khác nhau: không mất dữ liệu. |
| TC-23.14 | 360, 390, 768, 1280 px, sáng và tối: không tràn ngang, nút ≥ 44 px, dùng được bằng bàn phím, tắt chuyển động khi máy đặt giảm chuyển động. |
| TC-23.15 | Trang chủ và trang làm bài không tải `cuon-lich.js`; thời gian nộp bài trong bộ thử không tăng rõ rệt so với 1.23.0. |
| TC-23.16 | Xóa học sinh thì hàng `CuonLich` cũng mất. |

Sau kiểm thử: khách hàng dùng thử và chấm M1–M7, rồi báo cáo thầy.

## Việc của giáo viên khi xong
1. Duyệt báo cáo, cho gộp vào `main`.
2. Dán Code.gs 1.24.0, Triển khai → Phiên bản mới.

## Không làm trong pha này
In lịch ra giấy, xem lịch của bạn, tự tải ảnh lên lịch, thầy thêm nhãn dán, nhắc bằng thông báo.
