# Pha 20 — Kiểm thử độc lập giao diện

Bản kiểm: commit `7048702` (sau soát code), nhánh `claude/epic-davinci-zozcvu`. Kịch bản: `tests/pha20-kiem-thu.e2e.js`, viết theo đặc tả trước khi đọc mã tính năng; sau đó có tra mã để tìm nguyên nhân vài lỗi. Không đọc `pha20.test.js`; chỉ xem vài dòng về PIN của `pha20.e2e.js` theo yêu cầu, sau khi đã viết xong.
Chạy: `PHAN=home,de,menu,tat,ketqua,sua,mang,cu node tests/pha20-kiem-thu.e2e.js` (bỏ `PHAN` là chạy hết; mỗi phần 12–51 giây).
Kết quả: 300 kiểm tra đạt, 15 không đạt. 15 chỗ này gom thành 10 lỗi (mục 2), đều để trượt, không nới.

## 1. Kết quả theo TC
| Mã | Kết quả | Bằng chứng |
|---|---|---|
| TC-20.1 | ĐẠT | 3 đề đang mở: nút chính ở 262–312 px (390×844), 292–342 px (360×640), đúng một nút chính, 115 từ. 15 đề, tên dài, chữ 130%, nền tối: trang chủ không tràn |
| TC-20.2 | **KHÔNG ĐẠT một phần** | Đúng với giờ đóng nhập ở trang quản trị, đủ các nhánh ở A1.2. Sai khi giờ đóng gõ dạng `dd/MM/yyyy HH:mm` (L4) |
| TC-20.3 | ĐẠT | 17 đường dẫn ở 360 px: đủ 5 mục, "☰ Menu", đầu trang ≤ 64 px. Đăng nhập → vào làm bài, Đổi PIN, Đăng xuất đều làm được chỉ bằng bàn phím |
| TC-20.4 | ĐẠT | Ba khối đúng thứ tự, Tự tạo đề ra bài làm. Còn L6 khi bấm đúp |
| TC-20.5 | ĐẠT, có lưu ý | Ba tab, bấm hàng, "Ôn chương này" chạy đúng; ba tab không tràn ở 360 px kể cả chữ 130%. Trang xem lại bài tràn khi tên đề có một từ quá dài (L8) |
| TC-20.6 | **KHÔNG ĐẠT** | Bài đã làm, Tiến bộ, Chuỗi ngày, Thử thách, Sổ tay đạt. Xếp hạng thiếu nút (L5) |
| TC-20.7 | ĐẠT | Có lời nhắc phía trên nút, không ô tích, Sổ tay tải hỏng vẫn vào làm được, bấm đúp chỉ tạo một lượt. Thiếu mục tiêu điểm thì báo và đưa con trỏ tới ô đó |
| TC-20.8 | ĐẠT | Không còn chữ cấm trên các trang đã mở (cả máy chủ cũ, trang kết quả). Đã đọc các câu có chữ "bạn" máy nhặt ra: đều chỉ người khác hoặc bạn đồng hành |
| TC-20.9 | **KHÔNG ĐẠT một phần** | Máy chủ mới đạt hết (mục 3). Máy chủ 1.20.4: bấm Sửa chạy đúng, nhưng ô ở trang chủ ghi sai (L3) |
| TC-20.10 | Không kiểm | Phần máy chủ, ngoài phạm vi được giao |

## 2. Lỗi sản phẩm

### Nặng
**L1. Mở đề khác khi đang làm dở thì mất bài đang làm, không báo trước.** (Có từ trước Pha 20.)
1. Bắt đầu đề B, chọn đáp án câu 1, về trang chủ. 2. Bấm đề A ở danh sách, nhập mục tiêu, Bắt đầu. 3. Về trang chủ, bấm lại đề B.
- Thấy: trang chủ chỉ nhớ đề A. Hàng đề B ghi "Bắt đầu"; vào lại thì 0/4 câu và đồng hồ chạy lại từ đầu (19:59).
- Mong đợi: hỏi trước ("Em đang làm dở đề B, hãy nộp bài đó trước"), hoặc giữ cả hai bài. Khối Luyện tập hiện đã khóa nút khi đang làm dở; màn vào đề thì chưa.

### Vừa
**L2. Hết giờ khi đang tắt trang: trang chủ vẫn mời "Bắt đầu làm bài".** (Trang cũ cũng không báo.)
1. Bắt đầu đề 30 phút, tắt trang. 2. 45 phút sau mở lại.
- Thấy: ô chính ghi đề đó với nút "Bắt đầu làm bài"; bấm vào thì ra ngay kết quả 0/10, "Nộp muộn 15 phút". Trước khi em bấm, bài chưa được nộp và không có dòng nào nói.
- Mong đợi: ô chính ghi "Bài đã hết giờ" và nút xem/nộp bài.

**L3. Máy chủ 1.20.4 (bản đang chạy thật): ô Sửa câu sai ở trang chủ ghi "9 câu đang chờ" trong khi 3 câu sửa được ngay.**
1. Máy chủ 1.20.4, sai 6 câu ở đề đang mở và 3 câu ở đề đã đóng. 2. Mở trang chủ, rồi mở Luyện tập.
- Thấy: trang chủ "9 câu đang chờ"; Luyện tập "Sửa 3 câu". Máy chủ trả `soCauSai = 3`.
- Mong đợi: trang chủ ghi 3 câu. Học sinh sẽ gặp lỗi này cho tới khi thầy dán Code.gs 1.21.0.

**L4. Giờ đóng gõ dạng `dd/MM/yyyy HH:mm` thì ô chính chọn sai đề và không ghi hạn.**
1. Tạo hai đề có "Đóng lúc" dạng này (máy chủ vẫn nhận và đóng đúng giờ), một đề đóng sau 100 giờ, một đề sau 10 giờ. 2. Mở trang chủ.
- Thấy: ô chính là đề đóng sau 100 giờ; không có "Còn … ngày" hay "Đóng lúc …".
- Mong đợi: chọn đề đóng sau 10 giờ và ghi hạn. Giờ đặt ở trang quản trị không bị. Chưa thử trên Google Sheet thật, nơi ô có thể tự đổi thành kiểu ngày giờ.

**L5. Xếp hạng chưa có gì thì không có nút làm đề (TC-20.6).**
1. Một đề Kiểm tra đang mở có giờ đóng, chưa ai làm. 2. Kết quả → Xếp hạng.
- Thấy: "Bảng xếp hạng đề này hiện lúc … Em chưa nộp bài đề này.", không có nút.
- Mong đợi: có nút vào làm đề đó. Khi không có đề nào thì trang này đã có nút.

### Nhẹ
**L6. Bấm nhanh hai lần làm hộp mục tiêu vừa mở đã tắt.** "Tạo đề và bắt đầu" (máy chủ mới) và "Sửa N câu" (máy chủ 1.20.4). Lần chạm thứ hai rơi vào nền hộp nên hộp đóng, em không thấy gì; bấm lại một lần thì được. Mong đợi: hộp vẫn mở. Cơ chế đóng hộp không đổi trong pha này.

**L7. Học sinh mới, 0/108 huy hiệu, trang chủ vẫn báo "Huy hiệu mới"** cho tới khi mở trang Huy hiệu. Mong đợi: chỉ báo khi có huy hiệu thật.

**L8. Tên đề có một từ dài khoảng 45 ký tự không dấu cách làm tràn ngang màn vào đề và trang xem lại bài** (672 px trên máy 390 px). Trang chủ và danh sách đã tự ngắt dòng.

**L9. Đề đã đóng mà em chưa làm và đề chưa mở là hàng không bấm được, nằm dưới tiêu đề "Đề khác".** Đặc tả A1.6 ghi tiêu đề "Đề đã đóng" và mỗi hàng bấm được. Đề đã đóng mà em đã làm thì bấm được. Nếu chủ ý như vậy thì cần sửa đặc tả.

**L10. Tắt Bảng xếp hạng rồi mở đường dẫn cũ `#/bang-xep-hang`:** "Có lỗi: Giáo viên đang tắt bảng xếp hạng. Tải lại trang", không có đường về. Tab Xếp hạng đã ẩn đúng.

Hai điểm nhìn thấy trên ảnh, không có kiểm tra tự động: dòng "Em chưa chọn bài nào." ở Tự tạo đề sát mép thẻ, lệch lề; đề đang làm dở vẫn có thêm một hàng ghi "Bắt đầu" ở "Đề đang mở" (bấm vào vẫn tiếp tục đúng bài).

### Đã sửa trong lúc kiểm
Ở `7b8042f`, Sổ tay trống có nút "Làm đề nhanh" trỏ tới địa chỉ hỏng `${quickHref}`. Bản `7048702` đã sửa, bấm tới đúng chỗ làm đề.

## 3. Đã thử và không hỏng
- **Sửa câu sai (máy chủ mới):** chưa sai câu nào; chỉ có câu của đề đang mở (ép gọi thẳng máy chủ cũng không lộ); 2 câu làm được + 3 câu chờ; sửa hết trong ngày; hôm sau; làm sai lại; câu kho nằm trong cả đề đã đóng lẫn đề đang mở (không ra lại); thầy mở lại đề; chỉ còn câu tương tự; tắt Sổ tay; mẫu cũ `ON_NHANH`, `MUOI_CAU`.
- **Làm dở:** tắt trang mở lại giữ câu đã chọn; lượt hai; thầy đóng đề giữa chừng vẫn nộp được; bấm đúp nút nộp chỉ nộp một lần; Back sau khi nộp không quay lại bài.
- **Tắt tính năng:** từng cái và tất cả, trang chủ và menu ẩn đúng, ô chính vẫn là đề thầy giao.
- **Mạng:** chậm 1,8 giây nút chính không nhảy chỗ; mất mạng vẫn thấy "Tiếp tục làm bài", các trang có báo lỗi; nộp lúc mất mạng không mất bài.
- **Máy chủ 1.0.0:** đạt mọi kiểm tra; menu còn Trang chủ và Kết quả, không có Đổi PIN.

## 4. Giới hạn
- **Chưa kiểm:** thẻ Nước rút ở trang chủ, lời nhắc của thầy, chấm đỏ của Nhóm, danh sách Kết quả trên 30 bài, máy thật (chỉ Chromium giả lập).
- **Lỗi kịch bản đã sửa, không phải lỗi web:** hộp xác nhận Đăng xuất, phiên của thầy hết hạn sau khi tua đồng hồ, giờ đóng ban đầu chưa dùng dạng của trang quản trị, hết giờ chỉ tua máy chủ mà chưa tua máy em.
- **PIN:** suy từ ngày sinh giả hoặc lấy từ `/__hs`; `tests/scan-secrets.js` báo sạch.
- "Ôn chương này" và "Sửa N câu" còn qua hộp mục tiêu điểm (có "Bỏ qua") rồi mới vào bài, theo quyết định cũ; tôi tính là đạt.

## 5. Ảnh đáng xem
Thư mục tạm `/tmp/claude-0/s/975628298167/scratchpad/kt/anh/` (không đưa vào repo):
`01-trang-chu-3-de.png` · `05-15-de-390.png`, `05-15-de-1280-toi.png` · `14b-quay-lai-de-b.png` (L1) · `15-het-gio-mo-lai.png`, `16-het-gio-bam.png` (L2) · `73-cu-nha-sua.png` (L3) · `30-trong-Xphng.png` (L5) · `07-vao-de-ten-dai-390.png` (L8) · `33-tu-tao-360.png` · `52-san-lt.png`, `57-tuong-tu-lt.png`.

## 6. Kết luận
**CHƯA ĐẠT.** TC-20.6 trượt; TC-20.2 và TC-20.9 trượt một phần. Nên sửa L1–L5 rồi chạy lại. L3 gấp nhất vì học sinh gặp ngay khi giao diện lên mà máy chủ chưa dán bản mới; L1 có từ trước nhưng làm mất bài của em. L6–L10 không chặn phát hành.

## 7. Người làm đã sửa (24/12/2026)
Chạy lại nguyên kịch bản `tests/pha20-kiem-thu.e2e.js` (không sửa kịch bản): **đạt toàn bộ**.

| Lỗi | Cách sửa |
|---|---|
| L1 | Còn bài chưa nộp thì màn vào đề khác báo "Em đang làm dở …" và chỉ có nút "Tiếp tục bài đang dở"; đề nhanh, sửa câu sai, đề chung của nhóm cũng bị chặn như vậy |
| L2 | Ô chính ghi "Đã hết giờ", nút "Nộp bài và xem kết quả"; bấm là nộp phần đã làm |
| L3 | Với máy chủ chưa có 1.21.0, trang chủ chỉ đếm câu của đề đã đóng, bằng số ở Luyện tập |
| L4 | Đọc được giờ gõ tay `dd/MM/yyyy HH:mm` như máy chủ |
| L5 | Thêm nút "Làm đề này" (hết lượt thì "Làm đề nhanh") |
| L6 | Hộp vừa mở không đóng trong nửa giây đầu khi chạm ra nền |
| L7 | Em chưa có XP thì không báo "Huy hiệu mới" |
| L8 | Tên đề dài tự ngắt dòng ở mọi trang |
| L9 | Mọi hàng đề đều bấm được; tiêu đề ghi "Đề đã đóng" khi mục chỉ có đề đã đóng |
| L10 | Ghi "Mục Xếp hạng đang tắt", còn tab Kết quả và nút làm đề |

Hai điểm trên ảnh cũng đã sửa: dòng "Em chưa chọn bài nào." thẳng lề; đề đang dở không lặp lại ở danh sách. Đã thêm 8 kiểm tra vào `tests/pha20.e2e.js`.
