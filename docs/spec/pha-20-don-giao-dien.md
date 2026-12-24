# Pha 20 — Dọn giao diện học sinh (gói A) và Sửa câu sai một nút (gói B)

Giáo viên duyệt ngày 24/12/2026 (QUYET-DINH mục 6). Nguồn: `docs/bao-cao/ra-soat-2026-12-khach-hang.md`,
bản đề xuất `docs/bao-cao/de-xuat-2026-12/index.html` (ảnh "sau" là mẫu bố cục).
Mục tiêu: M1 M2 M3 M5 M6. **Gói C chưa duyệt, không làm trong pha này.**

Ràng buộc chung: gói A chạy được với máy chủ đang dùng (1.20.4) và cũ hơn. Phần cần máy chủ mới chỉ hiện khi máy chủ trả `suaCau`.

## A1. Trang chủ (`#/`), từ trên xuống
1. "Chào {tên}" và viên 🔥 chuỗi ngày ở góc phải.
2. Ô chính `#homeMain`, đúng một nút chính:
   - đang làm dở bài → "Tiếp tục làm bài"; bài đã hết giờ mà chưa nộp → "Nộp bài và xem kết quả";
   - có đề mở em chưa làm → đề đó (đóng sớm nhất trước; không hạn xếp sau) với "Bắt đầu làm bài";
   - không còn đề chưa làm → "Làm đề nhanh" (luyện tập bật), không thì báo chưa có đề.
3. Hai ô: Đề nhanh, Sửa câu sai (kèm số câu).
4. Ô thông báo (lời nhắc của thầy, cổ vũ…), thẻ Nước rút nếu đang trong nước rút. Hôm trước thi, ngày thi và lúc tổng kết: thẻ Nước rút lên trên ô chính.
5. Danh sách một dòng: Nhóm, nhân vật + nhiệm vụ (mở Thành tích), thử thách lớp, lỗi đang lặp lại, vinh danh.
6. "Đề khác đang mở", rồi "Đề đã đóng" (có lẫn đề chưa mở thì ghi "Đề khác"): mỗi đề một hàng bấm được.

Không còn: bốn ô số, bảng "Bài làm gần đây", nút 💬 (lời chào của nhân vật chuyển vào trang Thành tích).

## A2. Menu
Trang chủ · Luyện tập · Sổ tay · Nhóm · Kết quả. Nút luôn ghi "☰ Menu" (chỉ trang học sinh). Nút tên góc phải mở: họ tên, lớp, Đổi PIN, Đăng xuất.
Nhóm là trang riêng `#/nhom` (đường cũ `#/thanh-tich/nhom` vẫn chạy); bỏ tab Nhóm trong Thành tích. Đầu trang ở điện thoại một hàng.
Chấm đỏ: việc mới của nhóm ở mục Nhóm và nút Menu; huy hiệu mới ở dòng nhân vật.

## A3. Luyện tập (`#/luyen-tap`)
Ba khối theo thứ tự: Sửa câu sai, Đề nhanh, Tự tạo đề (thu lại, bấm mới mở). `#/luyen-tap/nhanh` mở thẳng khối Đề nhanh.

## A4. Kết quả
Ba tab: Bài đã làm (`#/lich-su`), Tiến bộ (`#/thong-ke`), Xếp hạng (`#/bang-xep-hang`, ẩn khi thầy tắt).
Bài đã làm: ba ô số, ô "Yếu nhất" + "Ôn chương này", danh sách gộp đề thi và bài luyện, mới nhất trước, bấm cả hàng.
Không trang nào kéo ngang ở 360 px.

## A5. Trang trống
Bài đã làm, Tiến bộ, Xếp hạng, Chuỗi ngày, Thử thách: chưa có gì thì có nút làm đề ngay trong ô.

## A6. Vào đề
Còn một bài chưa nộp thì không mở được bài khác (đề thi, luyện tập, đề chung của nhóm): báo tên bài đó và cho quay lại. Trước đây mở là mất bài cũ.

Nút Bắt đầu bấm được ngay. Lời nhắc từ Sổ tay vẫn hiện phía trên nút, không có ô tích; tải không được thì bỏ qua, không chặn.

## A7. Câu chữ
Gọi học sinh là "em", "bạn" chỉ người khác. Không còn "pool", "chip", "lên màu", "điểm gốc" trên trang học sinh.
Trước khi làm bài: hai dòng lưu ý (hết giờ tự nộp; rời trang bị đếm), còn lại trong "Hướng dẫn".
Giữ "Sai ngoo" vì là tên thầy đã chốt (QUYET-DINH mục 5).

## B1. Sửa câu sai (Code.gs, cờ `suaCau`)
- `practiceMeta` và `notebook` trả thêm `suaCau: { san, cho, mai, tuongTu }`: số câu làm lại được ngay; số câu chờ đề đóng; số câu hôm nay đã làm đúng, để hôm khác làm lại; có câu tương tự trong kho hay không. Tắt Sổ tay thì `suaCau` là null.
- Giao diện nhìn vào dữ liệu `suaCau` (không chỉ cờ) để biết máy chủ cũ hay mới.
- `practiceStart {kieu:'KHAC_PHUC', mau:'SUA_CAU'}`: 5 câu, 7 phút. Lấy câu gốc trước (đỏ trước vàng), thiếu thì thêm câu tương tự.
- Câu thuộc đề đang mở **không bao giờ** ra lại (chốt 19/11/2026).
- Nút theo tình huống: có câu làm được → "Sửa N câu"; chỉ có câu tương tự → "Luyện câu tương tự"; chưa có gì → nói lý do + nút đề nhanh.
- Máy chủ cũ: dùng `soCauSai` và kiểu `CAU_SAI`. Mẫu cũ `ON_NHANH`, `MUOI_CAU` máy chủ vẫn nhận (bản web cũ còn trong máy học sinh).
- "Ôn lỗi này" trong Sổ tay giữ nguyên.

## B2. Mục lục kho
Chia thành nhiều khối đệm, mỗi khối dưới ngưỡng; thiếu một khối thì đọc lại kho. Kho 13 000 câu đã đủ đáp án: mở danh sách lần hai không đọc lại Sheet kho (TC-8.13).

## D. Bốn điểm thầy duyệt sau báo cáo (24/12/2026, Code.gs 1.22.0)
**D1. Nút Sửa câu sai không hỏi mục tiêu điểm (M3, M5).** Nút ở trang chủ, Luyện tập, Sổ tay vào làm ngay. Đề thi, đề nhanh, tự tạo đề, "Ôn lỗi này" vẫn hỏi như cũ.

**D2. Trang kết quả của học sinh (M1, M3, M5).** Từ trên xuống:
1. Điểm, rồi nút chính "Xem lời giải N câu chưa đúng". Đề chưa cho xem đáp án: thay nút bằng lời báo khi nào xem được.
2. Mục tiêu, XP, Sổ tay như cũ. "Em sai vì sao?" hỏi **từng câu**: chọn lý do là sang câu kế, có Câu trước, Bỏ qua câu này, Để sau; lưu được ở bất kỳ câu nào sau khi đã chọn. Rời trang mà chưa bấm Lưu thì web tự lưu; mất mạng thì nhớ trên máy, mở lại bài là chọn tiếp. "Xem lời giải" trong khung có nút quay lại ở câu đó.
3. Kết quả từng phần và các câu cần xem lại.
4. Gập, bấm mới mở: "Nhận xét và điểm theo chủ đề"; chi tiết từng câu (Tất cả / Câu chưa đúng); bảng "Câu trả lời của em" của đề chưa cho xem đáp án.

Bản in vẫn đủ mọi phần. Trang kết quả bên thầy giữ nguyên.

**D3. Trang Nhóm (M5, M6).** Phòng học chung nằm ngay dưới tên nhóm. Nhóm mới có một mình em thì Mã mời nằm ở chỗ đó. Tạo nhóm chỉ hiện 6 tên còn trống, lấy ngẫu nhiên; "Xem tên khác" mở đủ danh sách.

**D4. Ngày học cần đúng ít nhất 1 câu (M4, M6).** Áp dụng cho đề thi và bài luyện, cộng thêm vào luật cũ (nửa số câu, 1/3 thời gian; bài luyện đúng dưới 1/3 thì 80% số câu và 1/2 thời gian). "Đúng" là đúng trọn câu, như số "Đúng N/M câu" ở trang kết quả; câu Đúng/Sai được một phần điểm không tính. Kéo theo: lửa nhóm, thử thách tháng, danh sách Cần nhắc đều dùng chung ngày học này.
- Máy chủ: cờ `chuoiDung`; bài sai hết trả `xp.chuoiSai` (`{cau, phut}` với bài luyện, `{}` với đề thi), chỉ khi hôm nay em chưa có ngày học. Trang kết quả ghi lý do, chỉ nêu điều em còn thiếu. Em chưa từng có ngày học mà chỉ nộp bài sai hết thì vẫn nằm trong danh sách Cần nhắc.
- Máy chủ cũ: luật cũ, trang "Cách giữ chuỗi" giữ câu chữ cũ.
- Không tính lại các ngày đã qua.

## E. Ba điểm khách hàng góp ý (24/12/2026, chỉ giao diện) — **chờ thầy duyệt, chưa gộp `main`**
**E1. "Để sau" khi mở nhầm bài luyện (M3, M5).** Bài luyện chưa trả lời câu nào có nút "Để sau" phía trên câu 1: bấm là cất bài, về trang chủ, mở được bài khác ngay. Có câu trả lời thì nút ẩn (giữ nguyên chỗ để câu hỏi không nhảy); bỏ chọn hết thì hiện lại. Thoát bằng Back khi chưa làm: trang chủ, Luyện tập, màn vào đề đều có nút "Bỏ bài đó". Bấm bắt đầu ở đâu thì vào bài cũng đứng ở đầu bài. Không có ở đề thi, đề thi thử, đề chung của nhóm. Máy chủ chỉ ghi bài lúc nộp nên không để lại gì.

**E2. Trang kết quả: Sổ tay trước, XP sau (M1, M5).** Điểm → Sổ tay ("Em sai vì sao?") → mục tiêu → XP → từng phần. Khung Sổ tay bắt đầu trong màn đầu ở 390×844. Có ô đề chung hay thi thử thì ô đó vẫn ngay dưới điểm. Đang tải thì giữ sẵn chỗ, phần bên dưới không bị đẩy xuống.

**E3. Hộp biệt danh không tự bật (M5).** Em dùng tên máy đặt sẵn; bảng đề Thi đua, đề Luyện tập và XP tuần đều có link "Đổi biệt danh". Thay chốt Pha 15 Q3 "hộp hiện một lần". Lần chọn đầu vẫn không tính lượt đổi.

## Nghiệm thu
| Mã | Kiểm |
|---|---|
| TC-20.1 | Trang chủ 390×844: nút chính trọn trong màn đầu, đỉnh ≤ 300 px; đúng một `.btn-primary` trong màn đầu; ≤ 130 từ khi có 3 đề đang mở |
| TC-20.2 | Ô chính chọn đúng đề (chưa làm, đóng sớm nhất); đủ các nhánh ở A1.2 |
| TC-20.3 | Menu đúng 5 mục, nút ghi "Menu" ở mọi trang; đầu trang ≤ 64 px ở 360 px; Đổi PIN / Đăng xuất chạy từ nút tên, dùng được bằng bàn phím |
| TC-20.4 | Luyện tập ba khối; Tự tạo đề mở ra và tạo được đề |
| TC-20.5 | Kết quả: ba tab, hàng bấm được, "Ôn chương này" vào thẳng bài làm, không tràn ngang ở 360 px |
| TC-20.6 | Mỗi trang trống có nút, bấm tới được chỗ làm đề |
| TC-20.7 | Vào đề: có lời nhắc mà vẫn bắt đầu được ngay |
| TC-20.8 | Không còn chữ cấm ở A7 trên trang học sinh |
| TC-20.9 | B1: đếm đúng san/cho/tuongTu; đề đang mở không lộ câu; máy chủ 1.20.4 vẫn chạy |
| TC-20.10 | B2: TC-8.13 đạt; thiếu một khối thì tự đọc lại; dữ liệu khớp bản không đệm |
| TC-20.11 | D1: Sửa câu sai vào thẳng bài ở cả ba chỗ, máy chủ mới và cũ; bài khác vẫn hỏi mục tiêu |
| TC-20.12 | D2: đề 28 câu dài ≤ 6 màn; nút lời giải trong màn đầu; hỏi lý do từng câu; bản in đủ; trang của thầy không đổi |
| TC-20.13 | D3: 6 tên gợi ý; Mã mời hoặc Phòng học chung ngay dưới tên nhóm, nút hẹn trong màn đầu |
| TC-20.14 | D4: sai hết thì chưa tính ngày học và có lý do; đúng 1 câu thì tính; máy chủ cũ giữ câu chữ cũ |
| TC-20.15 | E1: có nút ở bài luyện chưa trả lời; bấm thì về trang chủ, không còn bài dở, mở được bài khác; trả lời rồi, tải lại thì không có nút; ba chỗ báo bài dở có "Bỏ bài đó" khi chưa trả lời câu nào; đề thi, thi thử, đề chung không có |
| TC-20.16 | E2: Sổ tay ngay dưới điểm, trên mục tiêu và XP, bắt đầu trong màn đầu; Sổ tay về muộn không đẩy lệch chỗ đang đọc |
| TC-20.17 | E3: ba bảng biệt danh không tự bật hộp; bấm link thì hộp mở và lưu được |
