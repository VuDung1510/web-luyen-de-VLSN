# Báo cáo Pha 16 — Bạn đồng hành B: học cùng nhau

Mục tiêu khớp:
- **M2:** câu sai không bị bỏ qua: em hỏi nhóm ngay từ Sổ tay; "Câu cả nhóm hay sai" gom câu nhiều bạn cùng vướng để cả nhóm làm lại.
- **M1:** phòng học chung hẹn giờ cả nhóm cùng làm một đề, có lý do để làm thêm đề.
- **M3:** không hỏi được câu của đề Kiểm tra / Thi đua đang mở; nút xám ghi rõ giờ đóng.
- **M4:** so sánh sau đề chung chỉ ghi "mấy bạn đúng", không tên, không điểm; câu cả nhóm hay sai chỉ ghi số bạn.
- **M5:** không thêm ô mới ở trang chủ: dùng ô thông báo có sẵn (Pha 13) và chấm đỏ.
- **M6:** người giảng được +10 XP khi bạn bấm "Hiểu rồi"; cả nhóm +10 XP "Học cùng nhau".
- **M7:** lời hẹn làm đề chung theo giờ giữ nhịp học cùng bạn.

Đặc tả: `docs/spec/pha-16-hoc-cung-nhau.md`; trang mẫu: `docs/spec/mau/pha-16.html`.

## Tóm tắt (cho giáo viên)
- Thầy duyệt 18/12/2026, chốt Q1–Q8 theo đề xuất; ảnh hỏi đáp giữ tới khi thầy xóa. Hiện mới có học sinh mẫu.
- **Học sinh:**
  - **🙋 Hỏi nhóm** ở Sổ tay và trang kết quả, cho câu em đã làm sai và đã được xem lời giải. Câu của đề Kiểm tra / Thi đua đang mở: nút xám, ghi "Đề còn mở tới 21:00 31/12".
  - Soạn câu hỏi / lời giảng có **xem trước công thức** và **1 ảnh** (trang web tự nén: ảnh 6000×4500 còn 1600×1200, dưới 600 KB).
  - Bạn giảng → người hỏi bấm **❤️ Hiểu rồi** → người giảng **+10 XP** (mỗi câu hỏi một người, tối đa 30 XP/ngày). "Vẫn chưa hiểu", "Mình cũng chưa hiểu" (theo dõi chung), 🚩 báo cáo (ẩn ngay với cả nhóm, chờ thầy).
  - **Thẻ Nhóm** thêm 3 khối: ⏰ Phòng học chung (hẹn giờ, nhận lời, cùng một đề, so sánh không tên, +10 XP khi từ 2 bạn và nửa nhóm làm xong), Hỏi đáp của nhóm, Câu cả nhóm hay sai.
  - **Trang chủ:** việc mới của nhóm hiện trong ô thông báo có sẵn, chấm đỏ trên Thành tích.
- **Giáo viên:** Học sinh → Nhóm học → **Hỏi đáp** (lọc Cần xem / Chưa ai giảng quá 24 giờ / Tất cả; thầy giảng kèm ảnh, ẩn, bỏ ẩn, xóa); Tổng quan có dòng "🙋 N câu hỏi cần thầy xem"; Cài đặt thêm 5 dòng.
- Ảnh nằm trong thư mục Drive "Luyện đề — Ảnh hỏi đáp nhóm", **không chia sẻ**; chỉ bạn trong nhóm và thầy xem được, qua máy chủ.
- Nộp bài thường không đọc thêm trang tính nào của Pha 16.
- **Cần Code.gs 1.17.3**, dán ở **đợt B** (sau Pha 17). Trước đó web chạy như Pha 15: không có nút Hỏi nhóm, thẻ Nhóm như cũ.
- Kết quả các bước kiểm:

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | Đạt có điều kiện (3 Vừa, 16 Nhẹ) | Đã sửa 18; để sau 1 (G-13, đệm đọc Sheet). |
| Kiểm thử độc lập | Đạt có điều kiện (6 Vừa, 10 Nhẹ) | Đã sửa 14; giữ 1 (K-4 phần nộp sát giờ); **1 câu hỏi cho thầy** (K-10). |
| Khách hàng | "Dùng được nhưng nên sửa" — 7/7 mục tiêu | Đã sửa 6 điểm; giữ 3 (giải thích bên dưới). |

## Ảnh

| Thẻ Nhóm | Hẹn giờ làm đề chung | So sánh sau đề chung |
|---|---|---|
| ![](anh/pha-16/s1-the-nhom.jpg) | ![](anh/pha-16/s2-hen-phong.jpg) | ![](anh/pha-16/s3-so-sanh.jpg) |

| Sổ tay: Hỏi nhóm | Soạn câu hỏi (công thức + ảnh) | Trang câu hỏi |
|---|---|---|
| ![](anh/pha-16/s4-so-tay-hoi-nhom.jpg) | ![](anh/pha-16/s5-soan-cau-hoi.jpg) | ![](anh/pha-16/s6-trang-cau-hoi.jpg) |

| Lời giảng có ảnh | Trang chủ: thông báo nhóm | Thầy: Hỏi đáp |
|---|---|---|
| ![](anh/pha-16/s7-giang-co-anh.jpg) | ![](anh/pha-16/s8-trang-chu-thong-bao.jpg) | ![](anh/pha-16/s9-gv-hoi-dap.jpg) |

Ảnh khác ở `anh/pha-16/` (thẻ Nhóm trên máy tính, câu hỏi của em, cài đặt của thầy). Ảnh kiểm thử ở `anh/pha-16/kiem-thu/`, ảnh khách hàng ở `anh/pha-16/khach-hang/`.

## Người làm
- **Máy chủ (`Code.gs` 1.17.0 → 1.17.2):**
  - 2 trang tính mới: `HoiDap` (câu hỏi + lời giảng), `NhomPhong` (lời hẹn làm đề chung); `ThanhTich` thêm cột "Xem hỏi đáp lúc". `setup` tự tạo; Sheet cũ chưa setup vẫn chạy, lần ghi đầu tự tạo.
  - 5 cài đặt: `CHO_HOI_DAP`, `CHO_PHONG_HOC` (mặc định CO), `HOI_DAP_XP` (10), `HOI_DAP_XP_NGAY` (30), `HOI_DAP_TU_CAM`.
  - 21 lệnh mới (học sinh: hỏi, giảng, hiểu rồi, chưa hiểu, theo dõi, đóng, báo cáo, ảnh, hẹn, nhận lời, hủy, bắt đầu, so sánh…; thầy: danh sách, xem, giảng, ẩn/xóa).
  - Bài làm đề chung ghi ở `KetQuaLuyenTap` (Kiểu "Đề chung của nhóm", Mã đề = mã phòng).
- **Giao diện:** `app.js`, `admin.js`, `common.js`, `style.css`. Điện thoại 390 px, máy tính, chế độ tối; máy chủ cũ (1.8.0) thì không hiện gì mới.
- **Kiểm thử:** `tests/pha16.test.js` 18 ca; `tests/pha16.e2e.js` 41 kiểm tra (có ca giả lập máy chủ cũ).

## Soát code (`docs/bao-cao/pha-16-soat.md`)
Kết luận: **đạt có điều kiện**, không có lỗi Nặng. Phần tốt: không đường nào lộ đáp án của đề đang mở; bạn ngoài nhóm không xem / giảng / tải ảnh được; so sánh chỉ có số đếm; không có lỗi XSS. Đã sửa ở 1.17.1:
- **G-1, trần XP hở:** thầy đặt "XP giảng tối đa mỗi ngày" = 0 (hoặc nhỏ hơn XP mỗi lần) thì máy hiểu là không giới hạn. Giờ là không cộng.
- **G-2:** nút 📷 Thêm ảnh tới được bằng phím Tab.
- **G-3, bộ lọc số điện thoại / link:** chặn "0912.345.678", "+84 912…", "facebook.com/…", "zalo"; **không** chặn nhầm "300000000 m/s", số Avogadro viết đủ, "0.000000001 s".
- Cộng 15 góp ý nhỏ:
  - Ảnh chỉ lưu sau khi kiểm em có quyền, tối đa 10 ảnh/em/ngày.
  - Thầy xóa câu hỏi thì ảnh của mọi lời giảng cũng vào thùng rác.
  - Thầy giảng được câu đã đóng, giảng kèm ảnh, xóa lời của mình.
  - Học sinh không báo cáo được lời của thầy.
  - "Vẫn chưa hiểu" ghi đúng bạn bấm, người hỏi cũng được báo.
  - Hỏi trùng câu bạn vừa hỏi thì em tự vào danh sách theo dõi.
  - Thông báo "+XP" ghi số XP thật (hết trần ngày thì không ghi +10).
  - Thưởng phòng ghi "đã thưởng" trước rồi mới cộng XP (không cộng hai lần).
  - Phòng đang mở hôm nay vẫn hẹn được ngày khác.
  - Giờ hẹn tính theo giờ Việt Nam ở mọi máy.
  - Vùng bấm ≥ 44 px, chấm đỏ có chữ cho trình đọc màn hình, KaTeX giới hạn cỡ.
- **Để sau — G-13:** mỗi lần mở trang chủ máy đọc cả trang `HoiDap`. Với số học sinh hiện tại không chậm; khi trang tính lớn sẽ thêm đệm theo nhóm.

## Kiểm thử (`docs/bao-cao/pha-16-kiem-thu.md`)
Kết luận: **đạt có điều kiện**, không có lỗi Nặng. Agent chạy 26 ca máy chủ và 32 kiểm tra giao diện (có máy chủ cũ 1.8.0). Nhiều lỗi trùng với soát code (K-1 = G-1, K-5 = G-2, K-7 = G-12, K-11/K-12 = G-3). Đã sửa thêm ở 1.17.1:
- **K-2:** lời giảng "ok" kèm ảnh rỗng không còn được nhận (và lấy XP).
- **K-3:** em rời nhóm thì câu ở nhóm cũ không tính vào "5 câu đang mở", và em vẫn đóng được.
- **K-4 (một phần):** bài đề chung chỉ tính thưởng khi bắt đầu trước 23:59 và nộp trong thời gian làm bài (+5 phút). Nộp 3 giờ sau: không thưởng.
  - **Giữ:** bắt đầu 23:55, nộp 00:05 vẫn được tính, vì em vào phòng trong giờ mở và làm đủ 10 phút.
- **K-6:** hộp thoại giữ focus (Tab không ra trang phía sau), Esc trả focus về nút đã mở hộp. Sửa chung cho mọi hộp thoại của web.
- **K-8, K-9:** nút × và ô chọn bài trong hộp hẹn ≥ 44 px; phím mũi tên đổi giờ hẹn.
- **K-13:** ảnh hỏng báo "Ảnh không đọc được", không báo nhầm "quá lớn".
- **K-14:** thầy tắt Phòng học chung (hoặc Nhóm) thì lời hẹn đang chờ coi như hủy, bật lại không sống lại.
- **K-15:** bạn đã bị khóa tài khoản không chiếm suất XP của câu hỏi.
- **K-16:** độ dài đếm theo ký tự thật (emoji = 1, chữ gõ tổ hợp không bị tính gấp đôi); câu hỏi chỉ gồm dấu chấm không gửi được.

Chạy lại trên 1.17.2 (sau cả góp ý khách hàng):
- Đạt: `pha16.test` 18 ca; `pha16-kiem-thu.test` 26 ca (còn 7 ghi nhận: K-10 từ tục không dấu → câu hỏi 1; K-4 nộp sát giờ → giữ như trên); `pha16.e2e` 41; `pha16-kiem-thu.e2e` 32 (0 ghi nhận); `pha11.e2e`, `pha12.e2e` 36, `pha13.e2e` 46; test máy chủ khác; `scan-secrets` sạch.
- Người kiểm thử ghi bài đề chung nộp sau 3 phút; nay cần ≥ 1/3 thời gian nên em đổi thành 5 phút trong `lamPhong` của `pha16-kiem-thu.test.js` (không đổi gì khác).
- Không đạt, có cả trên mã trước khi sửa (không do pha này): `pha14.e2e` TC-14.22 (dòng "% bạn cùng lớp"; nghi đệm 10 phút của tỉ lệ lớp), `pha15.e2e` TC-15.28 (đếm bảng lớp; TC-15.25 đạt khi chạy với 14 học sinh mẫu). Để một việc riêng, không sửa trong pha này.
- Lỗi biết từ trước: mục của pha5-kiem-thu và pha8-kiem-thu; `pha11.test` TC-11.2 thỉnh thoảng trượt.

## Khách hàng đánh giá (`docs/bao-cao/pha-16-khach-hang.md`)
Khách hàng dùng 3 tài khoản cùng nhóm trên điện thoại 390 px. Điểm: M1 3 · M2 3 · M3 4 · M4 3 · M5 3 · M6 4 · M7 3. Kết luận **"Dùng được nhưng nên sửa"**.
- **Khách hàng thấy chạy trọn vòng:** hỏi có công thức + ảnh 4000×3000 (tự nén còn 104 KB), bạn giảng có ảnh, "Hiểu rồi" → bạn +10 XP và thấy ở trang chủ; "Mình cũng chưa hiểu", "Vẫn chưa hiểu", 🚩 ẩn ngay; đề Kiểm tra đang mở bị chặn hỏi.
- **Đã sửa (1.17.2):**
  1. **Đề chung bấm bừa vẫn +10 XP** (nộp sau 2 giây, đúng 1/9 câu). Giờ bài đề chung chỉ tính "cùng làm xong" khi đạt luật XP luyện tập: làm ≥ nửa số câu, ≥ 1/3 thời gian, đúng ≥ 1/3. Số "mấy bạn đã nộp" vẫn đếm mọi bài.
  2. **Hiểu rồi xong không có cách làm lại câu** (M2): thêm nút **🔁 Làm lại câu đã sai** trên trang câu hỏi (mở đề Luyện câu đã sai, câu sai gần nhất trước).
  3. **Ảnh lời giải nhỏ, không phóng to được:** chạm ảnh mở hộp ảnh cỡ lớn.
  4. **Lời báo trang chủ sai ngữ cảnh** ("Bạn trong nhóm đang chờ em" cho cả người hỏi): mỗi loại việc có lời riêng ("…đang chờ em giảng", "Đọc lời giảng, hiểu rồi thì bấm Hiểu rồi"…); hết trần XP thì không ghi "XP đã cộng".
  5. **Người hỏi thấy nút "Giảng" trên câu của mình:** đổi thành "✍️ Em tự ghi lời giải" (nút phụ).
  6. Link "Hỏi nhóm câu này" ở trang kết quả cao 44 px (trước là chữ 13 px).
- **Giữ, có lý do:**
  - **Không thấy "Câu cả nhóm hay sai" trong hộp hẹn:** câu của đề Luyện tập **còn mở** chưa làm lại được (luật Sổ tay có từ trước), nên chưa vào đề chung. Đề đóng là có.
  - **An sai cùng câu mà không được báo:** lời "… nhờ nhóm giảng" chỉ hiện khi câu chưa ai giảng; Bình giảng trước nên An không còn thấy. An vẫn thấy câu trong Hỏi đáp của nhóm.
  - **Lời giảng "ok" kèm một ảnh trắng vẫn gửi được:** máy không đọc được nội dung ảnh. Không có XP nếu người hỏi không bấm "Hiểu rồi"; bạn bấm 🚩 thì ẩn ngay.
- **Để pha sau:** từ Sổ tay cần 5 lần chạm mới tới nút Hỏi nhóm; trang kết quả của đề Kiểm tra còn mở vẫn hiện link "Hỏi nhóm câu này" (bấm vào mới báo chặn, không lộ gì).
- Khách hàng chưa thử phần của thầy, chế độ tối, trần 30 XP/ngày.

## Câu hỏi cho giáo viên
1. **Từ tục gõ không dấu** (K-10): "deo hieu", "d m ban", "đ.m", "đ3o" lọt bộ lọc hỏi đáp; thầy thêm "khốn" thì "khon" vẫn lọt.
   - Đặc tả cố ý không so bản bỏ dấu, vì bỏ dấu thì chặn nhầm "lon" (= lớn), "deo" (= đeo), "ngu" (ngủ)…
   - Hỏi đáp chỉ bạn cùng nhóm thấy, có 🚩 báo cáo ẩn ngay, thầy xem ở "Cần xem".
   - **Đề xuất: giữ như đặc tả** (chỉ so có dấu), thêm vài cách viết lách hay gặp ("đ.m", "đ3o", "d m") vào danh sách từ cấm. Thầy đồng ý không?

## Duyệt 20/12 (Code.gs 1.17.3)
Thầy duyệt báo cáo và câu hỏi 1 theo đề xuất. Đã làm:
- Bộ lọc từ tục hỏi đáp vẫn chỉ so từ có dấu (không chặn nhầm "lon", "deo", "đeo kính"…).
- Thêm vài cách viết lách hay gặp: "đ.m", "Đ M", "đ3o", "đ*o", "đcm", "đkm", "vcl". Không chặn nhầm "đ = 2 m", "đo m bằng cân", "dm và cm".
- Thầy thêm từ cấm riêng ở Cài đặt → "Từ cấm trong hỏi đáp" nếu gặp cách viết mới; bạn bấm 🚩 là lời đó ẩn ngay.

Kiểm thử lại: `pha16.test` 18 ca; `pha16-kiem-thu.test` 26 ca (còn 6 ghi nhận, đều là chữ không dấu — giữ theo quyết định); các test máy chủ khác đạt.

## Việc giáo viên cần làm
**Đợt B**, sau Pha 17:
1. Dán Code.gs bản cuối của đợt (Pha 16 cần từ **1.17.3** trở lên).
2. Triển khai Phiên bản mới.
3. Chạy `setup` để thêm 2 trang `HoiDap`, `NhomPhong`, cột "Xem hỏi đáp lúc" và 5 cài đặt.
4. Chạy `kiemTraSauTrienKhai`.
5. Lần đầu có học sinh gửi ảnh, Apps Script xin thêm quyền Google Drive: thầy bấm cho phép.

Chi tiết ở `docs/VIEC-GIAO-VIEN.md`.
