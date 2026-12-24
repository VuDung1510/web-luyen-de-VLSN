# Pha 15 — Loại đề, biệt danh và xếp hạng XP tuần

**Trạng thái: Giáo viên đã duyệt 16/12/2026, chốt Q1–Q8 theo đề xuất — đang làm** (thiết kế `docs/spec/mau/pha-15.html`, 9 màn, cùng đặc tả này; 8 câu hỏi ở cuối). Soạn 16/12/2026.

Ảnh các màn: `docs/bao-cao/anh/pha-15/thiet-ke/s1.jpg` … `s9.jpg`.

## Tóm tắt cho giáo viên
- **Thầy chọn loại cho mỗi đề** khi tạo hoặc sửa đề:
  - 📋 **Kiểm tra:** bảng xếp hạng hiện **tên thật**, chỉ **10 bạn đầu và vị trí của em**. Đề này sẽ được tính thưởng điểm thi cao ở Pha 17.
  - 🏆 **Thi đua:** mở cho mọi lớp, xếp hạng chung, hiện **biệt danh**.
  - 📝 **Luyện tập:** hiện **biệt danh**, không tính thưởng điểm thi cao.
  - Đề đã có tự là **Kiểm tra**, giữ như hiện nay (Q1).
- **Biệt danh:**
  - Em tự chọn biệt danh trong các gợi ý ghép sẵn ("Neutrino Tốc Hành") hoặc tự gõ.
  - Biệt danh qua lọc từ cấm và chỉ đổi được 1 lần mỗi tuần.
  - Thầy xem, sửa và khóa được.
- **Mục Xếp hạng có 2 thẻ:**
  - **Theo đề:** cách hiện tùy loại đề như trên.
  - **XP tuần:** xếp theo XP tuần này, chọn trong lớp hoặc cả trường, hiện biệt danh, tính lại từ 0 mỗi thứ Hai.
- **Trang chủ không thêm ô nào** (M5). Thẻ đề chỉ có thêm một nhãn loại.
- **Không đổi cách chấm, XP, Sổ tay hay nhận xét.**
- Code.gs **1.16.0**, dán ở **đợt B** (sau Pha 17).

## Khớp mục tiêu
| Mục tiêu | Pha 15 giúp thế nào |
|---|---|
| M1 làm đề tốt hơn | Đề Thi đua hằng tuần tạo dịp để cả trường cùng làm một đề. |
| M3 luyện đề chân thật | Đề Kiểm tra có bảng tên thật, hiện sau giờ đóng đề, giống kỳ thi thật: làm xong mới biết thứ hạng. |
| M4 đánh giá đúng năng lực | Thầy tách đề Kiểm tra (đánh giá) khỏi đề Luyện tập (ôn). Pha 17 chỉ thưởng điểm cao ở đề Kiểm tra, nên điểm ở đề ôn không làm lệch đánh giá. |
| M5 dễ dùng | Trang chủ không đổi. Bảng xếp hạng gọn hơn (10 bạn đầu thay vì 100). |
| M6 hứng thú | Biệt danh vui, xếp hạng XP tuần lớp và trường, bảng tuần nào cũng làm lại từ 0 nên em nào cũng có cơ hội. |
| M7 ôn cao điểm | Thầy mở đề Thi đua theo tuần trước kỳ thi để giữ nhịp cả trường. |

Khớp 6/7 mục tiêu (M1, M3, M4, M5, M6, M7). Tiến độ ghi M3, M4, M6 là chính.

**Rủi ro M2/M4:** bảng tên thật có thể làm em điểm thấp ngại. Giảm bằng cách:
- chỉ hiện 10 bạn đầu;
- em chỉ thấy vị trí của mình, không ai thấy em ở cuối bảng.

## Phạm vi
Làm trong Pha 15:
- loại đề;
- biệt danh;
- bảng xếp hạng theo loại;
- xếp hạng XP tuần;
- phần của thầy (chọn loại đề, sửa và khóa biệt danh, cài đặt).

Không làm:
- **Vinh danh và thưởng điểm thi cao** (Đỉnh, Bứt phá, khung avatar): làm ở Pha 17, dùng loại đề của pha này.
- **Đề em tự tạo (Luyện tập, đề nhanh, đề khắc phục):** vẫn không vào bảng xếp hạng (QUYET-DINH mục 4).
- **Nhóm học:** vẫn hiện tên gọi như Pha 13, không dùng biệt danh. Bạn cùng nhóm đã biết nhau.

## Thiết kế kỹ thuật

### 1. Dữ liệu
- **`DeThi`:** thêm cột cuối `loaiDe` ("Loại đề"), nhận một trong `KIEM_TRA` / `THI_DUA` / `LUYEN_TAP`. Ô trống hoặc giá trị lạ thì là `KIEM_TRA`.
- **`HocSinh`:** thêm 3 cột cuối:
  - `bietDanh` ("Biệt danh");
  - `bietDanhDoi` ("Ngày đổi biệt danh", yyyy-MM-dd);
  - `bietDanhKhoa` ("Khóa biệt danh": CO thì em không tự đổi).
- **`CaiDat`:**
  - `CHO_XH_XP_TUAN` (mặc định CO);
  - `BIET_DANH_TU_CAM`: từ cấm thêm, cách nhau dấu phẩy. Máy có sẵn danh sách từ tục cơ bản trong code.
- Cài đặt có sẵn vẫn dùng:
  - `HIEN_BANG_XEP_HANG`: tắt thì không có mục Xếp hạng;
  - `BXH_AN_TEN`: tên viết tắt ở đề Kiểm tra.

### 2. Biệt danh
- **Gợi ý ghép:** khoảng 40 danh từ Vật lý (Neutrino, Photon, Con Lắc, Hạt Higgs, Sóng Dừng, Tia Gamma…) ghép với khoảng 30 tính từ vui (Tốc Hành, Lặng Lẽ, Kiên Trì, Hiền…). Danh sách nằm trong code, thầy sửa được qua báo cáo.
- **Em tự gõ:**
  - Dài 3–20 ký tự; chỉ chữ (có dấu), số và dấu cách.
  - Không chứa từ cấm. So sánh không dấu, không phân biệt hoa thường, bỏ ký tự lặp.
  - **Không trùng** biệt danh của em khác.
  - **Không trùng tên thật** của bất kỳ em nào (họ tên hoặc tên gọi).
- **Chưa chọn (Q3):** máy gán một biệt danh ghép, cố định theo mã học sinh. Lần đầu em mở đề Thi đua / Luyện tập hoặc mục Xếp hạng, hộp "Chọn biệt danh" hiện một lần (màn 4) và có thể bỏ qua. Lần chọn đầu không tính lượt đổi. *(Pha 20 mục E3, thầy duyệt 24/12/2026: hộp không tự bật nữa, em bấm "Đổi biệt danh" mới mở.)*
- **Đổi:** 1 lần mỗi tuần (mở lại từ thứ Hai). Thầy sửa không tính vào lượt của em. `bietDanhKhoa` = CO thì em không tự đổi.

### 3. Máy chủ (Code.gs 1.16.0; `FEATURES` thêm `"loaiDe"`)
- **`examVisibleTo_`:** đề `THI_DUA` có ô "Dành cho lớp" trống thì mở cho mọi lớp; ô có ghi lớp thì chỉ các lớp đó (Q8). Trạng thái và giờ mở/đóng vẫn áp dụng như cũ.
- **`leaderboard`**, khi có `examId`, xét theo loại đề:
  - `KIEM_TRA`:
    - Tên thật (rút gọn nếu `BXH_AN_TEN`), lớp, điểm, thời gian. Trả 10 dòng đầu và dòng của em.
    - Đề có **giờ đóng** mà chưa tới thì học sinh nhận `choDong: "<giờ đóng>"`, không có dòng nào, chỉ có điểm tốt nhất của em (Q2). Thầy luôn thấy đủ.
  - `THI_DUA` / `LUYEN_TAP`:
    - Biệt danh, nhân vật và cấp (khi bật Thành tích), điểm, thời gian. **Không có lớp, mã học sinh hay tên thật.**
    - Trả 10 dòng đầu và dòng của em. Thi đua tính chung mọi lớp được làm.
  - **Không có `examId`** (bảng "Tổng hợp" hiện nay): học sinh không còn thấy, thẻ XP tuần thay chỗ (Q6). Thầy vẫn có.
  - Hiện nay bảng trả tối đa 100 dòng tên thật cho học sinh. Pha 15 bỏ cách đó.
- **Lệnh mới:**
  - `bietDanhCuaEm` → `{ten, goiY:[3], doiTu:"yyyy-MM-dd"|"", khoa, daChon}`.
  - `bietDanhLuu {ten}`:
    - kiểm luật ở mục 2;
    - lỗi rõ ràng: "Biệt danh có từ không phù hợp", "Đã có bạn dùng biệt danh này", "Em đổi được lại từ thứ Hai 21/12".
  - `xepHangXpTuan {pham: "lop"|"truong"}` → 10 dòng đầu, dòng của em, 3 bạn đầu tuần trước. Đọc `ThanhTich` (cột `xpTuan`, `xpTuanTruoc`, `tuan`) và `HocSinh`. Bộ đệm 5 phút theo phạm vi.
    - Em có XP tuần này bằng 0 thì không vào bảng.
    - Học sinh bị khóa tài khoản không vào bảng.
  - Giáo viên:
    - `adminBietDanhSua {id, ten, khoa}`: cùng luật lọc, nhưng không giới hạn tuần.
    - Danh sách học sinh trả thêm `bietDanh`, `bietDanhKhoa`.
- **Lưu đề:** nhận `loaiDe`. Bảng đề của thầy trả `loaiDe`.
- **Tốc độ:**
  - Nộp bài không thêm lần đọc hay ghi.
  - Bảng biệt danh đọc thêm `HocSinh` (đã có bộ đệm `findStudent_`) và `ThanhTich` (một lần cho cả bảng).
- **Riêng tư (kiểm thử phải xác nhận):**
  - Bảng biệt danh không có trường nào nối được biệt danh với tên thật hay mã học sinh.
  - `bietDanhCuaEm` không trả biệt danh của em khác.

### 4. Giao diện học sinh (màn 2–8)
- **Thẻ đề (màn 2):** thêm nhãn loại cạnh "Đang mở".
- **Trang giới thiệu đề (màn 3):** một dòng giải thích loại đề, ngay trên nút "Bắt đầu làm bài". Với đề Thi đua và Luyện tập, dòng này có link "Đổi biệt danh".
- **Hộp chọn biệt danh (màn 4):**
  - 3 gợi ý, nút "🎲 Gợi ý khác", ô tự gõ, một nút chính;
  - phím Esc và nút × để bỏ qua.
- **Mục Xếp hạng (màn 5–7):** đầu trang có thanh **Theo đề | XP tuần**.
  - **Theo đề:** ô chọn đề có biểu tượng loại, dòng mô tả cách xếp, danh sách 10 bạn đầu, "⋯", dòng của em tô nền, rồi dòng "Em hạng N/M".
  - **XP tuần:**
    - Thanh **Lớp | Cả trường**.
    - Dòng gợi ý "Em cần thêm N XP để lên hạng K", tính theo bạn ngay trên em.
    - 3 bạn đầu tuần trước.
    - Tắt Thành tích hoặc `CHO_XH_XP_TUAN` thì không có thẻ XP tuần.
- **Thành tích → Nhân vật (màn 8):** dòng "Biệt danh: … [Đổi]" và ngày được đổi lại.
- **Trang kết quả:** giữ nút "Bảng xếp hạng". Không thêm dòng hạng: với đề Kiểm tra chưa đóng thì chưa có hạng.

### 5. Giao diện giáo viên (màn 1, 9)
- **Sửa đề:** 3 lựa chọn loại đề dạng thẻ kèm giải thích ngắn. Bảng đề có cột Loại.
- **Học sinh:** thêm cột Biệt danh (và "chưa chọn" / "đổi hôm nay"), nút Sửa, ô Khóa.
- **Cài đặt:**
  - mới: `CHO_XH_XP_TUAN`, `BIET_DANH_TU_CAM`;
  - có sẵn, ghi lại cho rõ: `HIEN_BANG_XEP_HANG`, `BXH_AN_TEN`.
- **Kết quả của thầy không đổi:** thầy luôn thấy tên thật ở mọi loại đề.

### 6. Tương thích
- **Máy chủ cũ (chưa có `loaiDe`):** không có nhãn loại, Xếp hạng giữ như hiện nay, không có hộp biệt danh. Web vẫn chạy như Pha 14.
- **Sheet cũ:** `setup` thêm cột cuối, chạy lại an toàn. Đề cũ (ô trống) là Kiểm tra.

### 7. Việc giáo viên cần làm (đợt B, ghi vào `docs/VIEC-GIAO-VIEN.md` khi làm)
1. Dán Code.gs bản cuối đợt B, chạy `setup`, triển khai Phiên bản mới.
2. (Nếu muốn) đổi loại cho các đề đang có.
3. (Nếu muốn) thêm từ cấm vào `BIET_DANH_TU_CAM`.

## Câu hỏi cho giáo viên
1. **Đề cũ và đề mới mặc định là loại nào?**
   - **Đề xuất: Kiểm tra**, giữ như hiện nay (bảng tên thật).
   - Cách khác: mặc định Luyện tập, thầy chọn Kiểm tra khi cần.
2. **Bảng xếp hạng đề Kiểm tra hiện khi nào?**
   - **Đề xuất: sau giờ đóng đề** (đề không có giờ đóng thì hiện ngay). Như thi thật: không em nào biết hạng giữa chừng. Bạn làm sau cũng không biết "phải được bao nhiêu điểm mới lọt top".
   - Cách khác: hiện ngay như hiện nay.
3. **Em chưa chọn biệt danh thì sao?**
   - **Đề xuất:** máy gán một biệt danh ghép ngẫu nhiên; lần đầu vào đề Thi đua / Luyện tập hoặc mục Xếp hạng thì hỏi một lần, bỏ qua được.
   - Cách khác: bắt buộc chọn trước khi làm đề Thi đua.
4. **Cho em tự gõ biệt danh không?**
   - **Đề xuất: có**, kèm gợi ý ghép. Luật: 3–20 ký tự, lọc từ cấm, không trùng biệt danh hay tên thật của bạn khác; thầy sửa và khóa được.
   - Cách khác: chỉ chọn trong gợi ý ghép (an toàn hơn, giống tên nhóm Pha 13, nhưng kém vui).
5. **Bảng biệt danh có hiện lớp không?**
   - **Đề xuất: không hiện lớp**, chỉ biệt danh, nhân vật và cấp, để bạn khó đoán ra ai.
6. **Bảng biệt danh cũng chỉ hiện 10 bạn đầu và em?**
   - **Đề xuất: có**, giống bảng tên thật. Bảng gọn, không em nào thấy mình đứng cuối danh sách dài.
   - Bỏ bảng "Tổng hợp" (trung bình mọi đề) ở phía học sinh, thay bằng XP tuần. Bảng này dễ lệch theo số đề đã làm. Thầy vẫn có.
7. **Xếp hạng XP tuần:**
   - **Đề xuất:** 2 phạm vi, Lớp (mặc định) và Cả trường; 10 bạn đầu và em; 3 bạn đầu tuần trước; tính lại thứ Hai. Em chưa có XP tuần này thì không vào bảng.
   - Trần 250 XP/ngày đã chặn cày quá mức.
8. **Đề Thi đua "mở cho mọi lớp":**
   - **Đề xuất:** ô "Dành cho lớp" để trống thì mọi lớp; thầy ghi lớp (ví dụ "12A1, 12A2, 12A3") thì chỉ các lớp đó, và xếp hạng chung giữa các lớp ấy. Thầy dùng được cho thi đua khối 12 mà không lẫn lớp 10.

## Kiểm thử
### Máy chủ (`tests/pha15.test.js`)
- **TC-15.1 Loại đề:** đề cũ (ô trống) là Kiểm tra; lưu và đọc lại cả 3 loại; giá trị lạ thì là Kiểm tra.
- **TC-15.2 Thi đua mở theo lớp:** để trống thì em lớp khác thấy và làm được; có ghi lớp thì chỉ lớp đó.
- **TC-15.3 Bảng Kiểm tra:**
  - 10 dòng đầu và dòng của em; tên viết tắt khi bật `BXH_AN_TEN`;
  - trước giờ đóng thì học sinh nhận `choDong`, không có dòng; thầy thấy đủ.
- **TC-15.4 Bảng biệt danh:** không có lớp, mã học sinh hay tên thật trong JSON (tìm cả tên thật của 20 học sinh mẫu); em ở hạng 40 vẫn có dòng của em.
- **TC-15.5 Biệt danh — lọc:**
  - từ cấm (có dấu, không dấu, viết hoa, chèn ký tự lặp);
  - trùng biệt danh bạn khác; trùng tên thật bạn khác;
  - quá ngắn, quá dài; ký tự lạ.
- **TC-15.6 Biệt danh — đổi:**
  - lần đầu không tính lượt; đổi lần hai trong tuần bị từ chối; thứ Hai được đổi;
  - khóa thì từ chối; thầy sửa không tính lượt.
- **TC-15.7 Gán sẵn:** biệt danh ghép ổn định theo mã học sinh và không trùng.
- **TC-15.8 XP tuần:**
  - phạm vi lớp và trường; em có 0 XP thì không vào bảng; em bị khóa thì không vào bảng;
  - 3 bạn đầu tuần trước; tắt `CHO_XH_XP_TUAN` thì từ chối.
- **TC-15.9 Bảng Tổng hợp:** học sinh không gọi được; thầy gọi được.
- **TC-15.10 Nộp bài:** số lần đọc và ghi Sheet không đổi so với Pha 14.
- **TC-15.11 Sheet cũ:** chưa chạy `setup` (thiếu cột) vẫn chạy, mọi đề là Kiểm tra.

### Giao diện (`tests/pha15.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- Nhãn loại trên thẻ đề; dòng giải thích ở trang giới thiệu đề.
- Hộp biệt danh hiện một lần, chọn gợi ý, tự gõ bị từ chối có báo lỗi, phím Esc đóng.
- Xếp hạng: chuyển Theo đề ↔ XP tuần, Lớp ↔ Cả trường; dòng em tô nền; đề Kiểm tra chưa đóng thì hiện khung chờ.
- Giáo viên: chọn loại đề khi lưu, sửa và khóa biệt danh.
- Máy chủ Pha 14 (chưa có `loaiDe`): Xếp hạng như cũ, không nhãn, không hộp.
- Không tràn ngang; nút cao từ 44 px.

## Thứ tự làm
1. Máy chủ và `tests/pha15.test.js`.
2. Giao diện học sinh và giáo viên, `tests/pha15.e2e.js`, ảnh.
3. Soát code, kiểm thử độc lập, khách hàng, báo cáo pha.
