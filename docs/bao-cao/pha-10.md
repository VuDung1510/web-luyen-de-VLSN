# Báo cáo Pha 10 — XP và nhân vật đồng hành

Mục tiêu khớp: **M1** (thưởng câu đúng, đạt mục tiêu), **M3** (thưởng sửa lỗi trong Sổ tay), **M5** (trang chủ gọn, chọn nhân vật 1 chạm), **M6** (nhân vật, câu thoại, lên cấp). Đặc tả: `docs/spec/pha-10-xp-nhan-vat.md`.

## Tóm tắt (cho giáo viên)
- Học sinh nhận **XP** khi nộp đề, làm đúng, đạt mục tiêu, ghi chú lỗi và khắc phục câu sai trong Sổ tay. Trần mặc định 250 XP/ngày; lượt thứ 3 của cùng đề, đề nộp quá nhanh, quá 5 đề luyện/ngày thì không có XP. XP **không cộng vào điểm** và không vào bảng xếp hạng điểm.
- Lần đầu vào, trang chủ có ô **"? Chọn bạn đồng hành"**. Em chọn 1 trong 7 hướng nhân vật (70 hình, 10 cấp mỗi hướng). Nhân vật nói câu thoại ở trang chủ, trang kết quả và khi lên cấp.
- Mục **Thành tích** (menu) có thanh cấp, hành trình 10 cấp, bảng "Cách nhận XP".
- Trang quản trị: công tắc **"Cho học sinh thấy Thành tích"** (mặc định KHÔNG), ô **trần XP/ngày** (50–1000), bảng **XP tuần theo lớp** và liên kết mở Sheet để sửa câu thoại (trang `LoiThoai`).
- Cần **Code.gs 1.11.1**, nhưng **chưa dán bây giờ**: dán một lần ở đợt A sau Pha 13 (`docs/VIEC-GIAO-VIEN.md`). Trước khi dán, web tự ẩn mọi phần XP.
- Khách hàng (học sinh dùng thử) chấm **"Dùng được nhưng nên sửa"**: thích nhân vật và ô XP, nhưng chỉ ra **bấm bừa vẫn có XP**. Có 3 câu hỏi cho thầy ở cuối báo cáo.

## Ảnh

| Trang chủ lần đầu | Chọn nhân vật | Trang chủ sau khi chọn |
|---|---|---|
| ![](anh/pha-10/01-trang-chu-chua-chon.png) | ![](anh/pha-10/02-chon-nhan-vat.png) | ![](anh/pha-10/05-trang-chu-meo.png) |

| Ô XP ở trang kết quả | Lên cấp | Thành tích |
|---|---|---|
| ![](anh/pha-10/06c-ket-qua-o-xp.png) | ![](anh/pha-10/07-len-cap.png) | ![](anh/pha-10/04-thanh-tich.png) |

| Quản trị: XP tuần theo lớp | 70 hình nhân vật |
|---|---|
| ![](anh/pha-10/10-qt-xp-tuan.png) | ![](anh/pha-10/09-luoi-70-hinh.png) |

## Người làm
**Đã làm:**
- `apps-script/Code.gs` 1.11.1: trang `ThanhTich`, `NhatKyXP`, `LoiThoai`; hành động `xpMe`, `xpChon`, `adminXpLop`; trường `xp` trong kết quả nộp bài và ghi chú Sổ tay; cờ tính năng `xp`.
- `assets/js/nhan-vat.js` + 70 file `assets/img/nhan-vat/*.svg`.
- `assets/js/app.js`: ô nhân vật ở trang chủ, màn chọn, mục Thành tích, ô XP ở kết quả, bảng lên cấp, thông báo "+N XP" ở Sổ tay, câu nhắc mức mục tiêu dưới ô mục tiêu.
- `assets/js/admin.js`: 2 cài đặt, bảng XP tuần theo lớp. `assets/css/style.css`: khối `.gm-*` (chỉ dùng màu trong bảng màu Pha 5).
- `tests/dev-server.js`: móc kiểm thử `/__tua`, `/__xp`, `/__set` và tùy chọn `HS_MAU=N` tạo N học sinh mẫu (thầy duyệt 20 em). Danh sách PIN chỉ in ra màn hình, không ghi vào repo.

**Lệch đặc tả** (đã ghi vào đặc tả, mục "Ghi chú khi làm"): hình là 70 file SVG thay cho vẽ bằng mã; câu mặc định nằm trong Code.gs; dòng "Tiếp theo: Mở Sổ tay" không hiện cho bài luyện.

## Soát code
Báo cáo `docs/bao-cao/pha-10-soat.md`: 3 mục nên sửa, 9 góp ý.
- **Đã sửa:** N-1 (hai lần lưu ghi chú chồng nhau có thể cộng XP hai lần; giờ kiểm lại trong khóa, có kiểm thử), N-3, G-1…G-9.
- **Chưa sửa N-2:** mỗi bài nộp lấy khóa thêm một lần cho XP. Khi cả lớp nộp cùng lúc có thể chậm. Chỉ đo được trên Sheet thật, đã ghi vào việc của đợt A.

## Kiểm thử
- `node tests/pha10.test.js`: 22/22 (TC-10.1–10.19 và kiểm thử N-1).
- `tests/pha10.e2e.js` (TC-10.20–10.27) với **20 học sinh mẫu**: đạt tất cả. Chạy với máy chủ cũ (`SERVER_COMPAT=1.8.0`): phần XP ẩn đúng.
- `tests/e2e.js`, `backend`, `importer`, `pha5.test` (bảng màu): đạt.
- Các file lỗi sẵn từ trước, không do pha này: `docx`, `pha3-kiem-thu`, `pha5-kiem-thu`, `pha6b-hinh-kiem-thu`, `pha8-kiem-thu` (thiếu thư viện hoặc file mẫu trong môi trường này).

## Khách hàng đánh giá
Báo cáo `docs/bao-cao/pha-10-khach-hang.md`.

| M1 | M2 | M3 | M4 | M5 | M6 | M7 |
|---|---|---|---|---|---|---|
| 3 | 2 | 3 | 2 | 4 | 4 | — |

- **Thích:** ô XP ghi rõ từng dòng và lý do không được XP; con mèo và câu thoại; trang chủ không rối.
- **Đã sửa ngay theo góp ý:** câu nhắc mức mục tiêu hiện ngay dưới ô mục tiêu (trước đây chỉ hiện sau khi nộp); mục tiêu thấp thì mèo không nói "XP về túi" nữa; chữ "Nộp đề đầy đủ" đổi thành "Nộp đề (làm từ nửa số câu)"; khung chọn nhân vật tự đóng khi chuyển trang bằng menu; chưa chọn nhân vật thì không ký tên nhân vật.
- Mục "Thành tích" bị khuất bên phải menu trên điện thoại: thầy đã chốt menu ☰ (10/12, mục 6), làm ở nhánh khác, sẽ hết khi gộp.
- **Chưa sửa, chờ thầy quyết** (3 câu hỏi dưới đây).

## Câu hỏi cho giáo viên
1. **Chống bấm bừa lấy XP (M1, M4).** Hiện chỉ cần làm nửa số câu và ngồi đủ 1/3 thời gian là có +20 (đề thi) hoặc +10 (luyện). Khách hàng đúng 1/6 câu vẫn được +21, và bấm bừa đứng đầu bảng XP tuần của lớp.
   - Đề xuất: +20/+10 chỉ khi **đúng ít nhất 1/3 số câu**; dưới mức đó chỉ có XP theo câu đúng.
   - Thầy chọn: (a) đồng ý 1/3, (b) mức khác, (c) giữ như cũ.
2. **Ghi chú rác vẫn +2 XP (M3).** Gõ "aaaaaaaaaaaa" vẫn được thưởng.
   - Đề xuất: chỉ thưởng khi ghi chú có **ít nhất 3 từ khác nhau**.
   - Thầy chọn: đồng ý / giữ như cũ.
3. **Nút "Bắt đầu làm bài" bị đẩy xuống dưới màn hình đầu** trên điện thoại (khoảng 926 px trên màn 844). Đặc tả cho phép cuộn một lần.
   - Đề xuất: thu gọn ô nhân vật ở trang chủ còn 1 dòng (hình nhỏ + thanh XP), câu thoại bấm mới hiện.
   - Thầy chọn: thu gọn / giữ như cũ.

Thầy trả lời được thì em sửa luôn trong Pha 10 (cùng bản Code.gs của đợt A, không thêm lần dán).

## Việc giáo viên cần làm
- Trả lời 3 câu hỏi trên.
- Đọc 187 câu thoại (thầy hẹn 10/12) — sửa thẳng trong Sheet trang `LoiThoai` sau khi dán, hoặc báo em sửa câu mặc định.
- Không dán Code.gs bây giờ: chờ đợt A (sau Pha 13).
