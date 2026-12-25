# Việc giáo viên cần làm

## Chú thích trong thẻ công thức: dán Code.gs **1.25.0**

Thẻ công thức trong Sổ tay có thêm phần Chú thích giải thích từng đại lượng kèm đơn vị. Trang `CongThuc` trên Sheet thật đã có sẵn cột "Chú thích" cho 51 công thức, nên **không cần chạy `setup`**. Chưa dán thì web chạy như cũ, thẻ chưa có phần này.

- ☐ **Tiện ích mở rộng → Apps Script**: xóa hết code cũ, dán `apps-script/Code.gs` của `main`, 💾 **Lưu**. Ctrl+F tìm `APP_VERSION`: phải thấy `'1.25.0'`.
- ☐ **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới → Triển khai**, rồi chạy `kiemTraSauTrienKhai`.
- Tự thêm hoặc sửa chú thích: mỗi đại lượng cách nhau dấu chấm phẩy, kí hiệu đặt giữa hai dấu `$`, ví dụ `$P$: công suất (W); $t$: thời gian (s)`.

## Pha 23 (cuốn lịch của em): ☑ thầy đã dán Code.gs **1.24.0** và chạy `setup` 25/12/2026

Claude đã kiểm máy chủ (1.24.0, có cờ `cuonLich`) và Sheet thật (có trang `CuonLich`, cột "Ngày học theo tháng (JSON)" ở `ThanhTich`).

- ☐ Thử bằng một tài khoản học sinh: nộp một bài, vào **Thành tích → Lịch**, xem ngày được khoanh, XP có tăng, dán thử một nhãn rồi mở lại xem còn không.
- Thầy không sửa tay trang `CuonLich` và cột "Ngày học theo tháng (JSON)".
- Ghi chú trên lịch của các em nằm trong trang `CuonLich`: web không hiện cho ai khác, nhưng ai mở được Google Sheet thì đọc được.
- Lần sau dán Code.gs mới có thêm trang hoặc cột: chạy `setup` một lần rồi `kiemTraSauTrienKhai`, nếu không hàm kiểm tra sẽ báo đỏ. Nhật ký của `setup` in mật khẩu quản trị, đừng chụp gửi.

## Pha 22 (bớt phần trò chơi): một công tắc, KHÔNG dán lại Code.gs

- ☐ Ẩn xếp hạng XP tuần (C5): trang quản trị → **Cài đặt** → "Xếp hạng XP tuần" → **Tắt** → Lưu. Muốn hiện lại thì chọn Bật.
- ☑ (25/12/2026) Xem bản mẫu cuốn lịch (C3): thầy chốt làm thật, thành Pha 23.

## Pha 21 (để dành câu cho đề kiểm tra): dán Code.gs **1.23.0** — ĐÃ XONG, thầy báo đã dán và kiểm tra 25/12/2026

Bản này không thêm trang tính, cột hay cài đặt nào nên không cần chạy `setup`. Chưa dán thì web chạy như cũ.

- ☑ (thầy báo 25/12/2026) Sao lưu Google Sheet (**Tệp → Tạo bản sao**).
- ☑ (thầy báo 25/12/2026) **Tiện ích mở rộng → Apps Script**: xóa hết code cũ, dán `apps-script/Code.gs` của `main`, 💾 **Lưu**. Ctrl+F tìm `APP_VERSION`: phải thấy `'1.23.0'`.
- ☑ (thầy báo 25/12/2026) **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới → Triển khai**, chạy `kiemTraSauTrienKhai`, rồi xem trang quản trị → **Cài đặt**: "Phiên bản máy chủ 1.23.0".
- ☐ **Ngân hàng** → lọc Lớp 12, một chương → "Đưa cả … câu vào luyện tập" → chọn phần trăm để dành (đề xuất 30%). Làm lần lượt từng chương, nên xong trước khi lớp vào luyện tập.
  Giới hạn là 3000 câu đang bật. Lúc kho còn dùng được 5369 câu (24/12, trước đợt nhập Lớp 10, 11), để dành 30% thì đưa vào khoảng 3758 câu, **vượt giới hạn**: chọn đưa trước các chương cần nhất, hoặc để dành 50% (khoảng 2685 câu).

## Pha 20 (dọn giao diện + Sửa câu sai một nút + bốn điểm thầy duyệt 24/12): dán Code.gs **1.22.0** MỘT LẦN — ĐÃ XONG, xác nhận máy chủ 1.22.0 ngày 24/12/2026

Bản 1.22.0 đã gồm cả 1.21.0. Nếu thầy đã dán 1.21.0 thì dán đè 1.22.0, cách làm y như dưới đây.

Giao diện mới chạy được ngay với máy chủ 1.20.4, nên gộp `main` trước rồi dán sau cũng được. Dán xong thì có thêm:
- nút **Sửa câu sai** ở trang chủ bấm là ra bài làm lại (5 câu, 7 phút), chỉ ra câu em làm lại được ngay, báo rõ câu nào đang chờ đề đóng;
- Ngân hàng mở nhanh hơn từ lần thứ hai (mục lục kho nay nhớ tạm được dù kho đã đủ đáp án);
- **chuỗi ngày** chỉ tính khi bài đúng ít nhất 1 câu; bài sai hết thì trang kết quả ghi rõ vì sao chưa tính. Các ngày đã qua giữ nguyên.

- ☐ Sao lưu Google Sheet (**Tệp → Tạo bản sao**), ghi lại số phiên bản triển khai đang dùng để quay về nếu cần.
- ☑ (thầy báo 24/12/2026) **Tiện ích mở rộng → Apps Script**: xóa hết code cũ, dán `apps-script/Code.gs` của `main`, 💾 **Lưu**. Ctrl+F tìm `APP_VERSION`: phải thấy `'1.22.0'`. Bản này không thêm trang tính, cột hay cài đặt nào nên không cần chạy `setup` (chạy cũng không sao).
- ☑ (trang quản trị ghi 1.22.0, thầy xem 24/12/2026; chưa rõ đã chạy `kiemTraSauTrienKhai` chưa) **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới → Triển khai**, rồi chạy `kiemTraSauTrienKhai`. Mở trang quản trị → **Cài đặt**: phải thấy "Phiên bản máy chủ 1.22.0".
- ☐ Thử bằng một tài khoản học sinh có câu sai: trang chủ → **Sửa câu sai** là vào thẳng bài sửa câu, tối đa 5 câu.
- ☐ Báo lớp vài điểm đổi chỗ: **Lịch sử, Thống kê, Xếp hạng** nay nằm trong **Kết quả**; **Đổi PIN, Đăng xuất** nằm trong nút tên ở góc phải; **Nhóm** có mục riêng trên menu; bài sai hết không giữ được chuỗi ngày.

## Đợt C (Pha 18–19, gồm cả đợt B): dán Code.gs **1.20.4** MỘT LẦN — ĐÃ ĐẾN LÚC (PR #13 đã gộp 23/12/2026)

Pha 18 Nước rút trước kỳ thi đặt số **1.19.5**; Pha 19 Thử thách tháng, thử thách lớp đặt số **1.20.4**; thầy chỉ dán **bản cuối của đợt**. Bản đợt C đã gồm cả đợt B: nếu thầy chưa dán 1.18.3 thì dán thẳng bản đợt C. Trước khi dán, web chạy như cũ (không có thẻ Nước rút, không có mục Thử thách).

- ☑ (23/12/2026, bản 1.20.4) Dán `apps-script/Code.gs` của `main`, 💾 **Lưu**, chạy **`setup`** (chạy lại an toàn). Sau khi chạy:
  - (Pha 18) có thêm 2 trang tính `KyThi` (kỳ thi thầy khai) và `ThiThu` (đề thi thử hằng tuần máy ghép, mỗi tuần mỗi khối một dòng) — tổng cộng 25 trang tính của web (tính cả trang Pha 19 bên dưới và `CuonLich` của Pha 23); trang `ThanhTich` có thêm cột cuối "Nước rút (JSON)" (máy tự ghi); trang `CaiDat` có thêm `CHO_NUOC_RUT` (CO), `NUOC_RUT_SO_NGAY` (30), `THI_THU_SO_PHUT` (50), `THI_THU_CHUONG` (trống = mọi chương của khối trong kho luyện tập); 6 huy hiệu bộ "Về đích" được thêm vào trang `HuyHieu`.
  - (Pha 19) có thêm trang tính `ThuThach` (thử thách lớp thầy mở; máy ghi, thầy mở và sửa ở trang quản trị, không sửa tay); trang `ThanhTich` có thêm cột cuối "Thử thách (JSON)"; trang `CaiDat` có thêm `CHO_THU_THACH` (CO), `THU_THACH_NGAY` (21), `THU_THACH_XP_LOP` (50); 3 huy hiệu bộ "Thử thách" được thêm vào trang `HuyHieu`.
- ☑ (23/12/2026) **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới → Triển khai**, rồi chạy `kiemTraSauTrienKhai`.
- ☑ (đã khai: tốt nghiệp THPT 2027, ngày 12/06/2027, khối 12) (Pha 18) Trang quản trị → **Cài đặt** → khung **Kỳ thi**: khai kỳ thi tốt nghiệp (tên, ngày thi, khối 12) và các kỳ khác nếu muốn; đọc cảnh báo kho thiếu câu (Phần nào chưa đủ cho các đề thi thử). Cần bật **Luyện tập** để học sinh làm đề thi thử.
- ☐ (Pha 18) Mỗi tuần trong nước rút: trang quản trị → **Học sinh** → **Nước rút** để xem lớp đã làm đề thi thử chưa, điểm trung bình theo tuần, chương yếu, em cần nhắc. Muốn bỏ một câu của đề thi thử tuần: bấm **Xem đề** trước khi có em làm.
- ☐ (Pha 19) Thử thách tháng máy tự mở, thầy không phải làm gì. Muốn cả lớp có mục tiêu chung: trang quản trị → **Học sinh** → **Thử thách** → **+ Mở thử thách** (chọn lớp, loại, ngày kết thúc; máy gợi ý mốc; ghi lời hứa nếu muốn). Chỉ hứa điều thầy làm được, vì học sinh thấy lời hứa ngay từ đầu.

## Đợt B (game hóa Pha 14–17): dán Code.gs bản cuối của đợt MỘT LẦN, — KHÔNG CẦN DÁN RIÊNG, đã nằm trong bản 1.20.4 ở trên (đọc để biết có gì mới)

Pha 14 Huy hiệu đặt số **1.15.3** (1.15.0 + sửa sau soát code, kiểm thử, khách hàng); Pha 15 Loại đề + biệt danh đặt số **1.16.0** (sửa sau soát code, kiểm thử, khách hàng, thầy chốt: **1.16.3**); Pha 16 Học cùng nhau đặt số **1.17.0** (sửa sau soát code, kiểm thử, khách hàng: **1.17.2**; thầy duyệt 20/12: **1.17.3**); Pha 17 Thưởng điểm thi cao đặt số **1.18.0** (sửa sau soát code, kiểm thử: 1.18.1; sau góp ý khách hàng: 1.18.2; thầy duyệt 22/12: **1.18.3**); thầy chỉ dán **bản cuối của đợt**. Trước khi dán, web vẫn chạy như Pha 13: thẻ Huy hiệu, chấm đỏ và dòng 🏅 tự ẩn; bảng xếp hạng giữ kiểu cũ (chưa có loại đề, biệt danh, XP tuần).

- ☐ Dán `apps-script/Code.gs` của `main`, 💾 **Lưu**, chạy **`setup`** (chạy lại an toàn). Sau khi chạy:
  - có thêm trang tính `HuyHieu` (87 huy hiệu cố định + 3 dòng mẫu cho huy hiệu Chương) — tổng cộng 21 trang tính của web (tính cả 2 trang Pha 16 và 1 trang Pha 17 bên dưới);
  - trang `ThanhTich` có thêm cột cuối "Huy hiệu (JSON)" — máy tự ghi, thầy không sửa tay;
  - trang `CaiDat` có thêm `CHO_HUY_HIEU` (CO) và `HH_NGAY_TET` (06/02/2027, ngày mùng 1 Tết — sửa mỗi năm);
  - (Pha 15) trang `DeThi` có thêm 2 cột cuối "Loại đề" (ô trống = Kiểm tra, đề cũ giữ nguyên) và "Thầy đóng lúc" (máy tự ghi khi thầy bấm Đóng đề, xóa khi mở lại; thầy không cần sửa); trang `HocSinh` có thêm 3 cột cuối "Biệt danh", "Ngày đổi biệt danh", "Khóa biệt danh" (máy tự ghi; sửa / khóa ở trang quản trị → Học sinh); trang `CaiDat` có thêm `CHO_XH_XP_TUAN` (CO, bảng XP tuần) và `BIET_DANH_TU_CAM` (trống; thầy ghi thêm từ cấm, cách nhau dấu phẩy).
  - (Pha 16) có thêm 2 trang tính `HoiDap` (câu hỏi, lời giảng trong nhóm; máy ghi, thầy xem và xử lý ở trang quản trị) và `NhomPhong` (lời hẹn phòng học chung); trang `ThanhTich` có thêm cột cuối "Xem hỏi đáp lúc"; trang `CaiDat` có thêm `CHO_HOI_DAP` (CO), `CHO_PHONG_HOC` (CO), `HOI_DAP_XP` (10, XP cho lời giảng được bạn bấm "Hiểu rồi"), `HOI_DAP_XP_NGAY` (30, trần XP giảng mỗi ngày), `HOI_DAP_TU_CAM` (trống; thầy ghi thêm từ cấm, cách nhau dấu phẩy).
  - (Pha 16) lần đầu học sinh gửi ảnh, Apps Script xin thêm quyền **Google Drive** (tạo thư mục "Luyện đề — Ảnh hỏi đáp nhóm" trong Drive của thầy). Thầy chấp nhận quyền khi chạy `setup` hoặc khi Apps Script hỏi. Ảnh **không chia sẻ công khai**: web tải ảnh qua máy chủ, chỉ bạn cùng nhóm và thầy xem được; ảnh giữ tới khi thầy xóa.
  - (Pha 17) có thêm trang tính `ThuongDiem` (máy ghi Đỉnh / Bứt phá; thầy bỏ thưởng ở trang quản trị → Kết quả, không sửa tay); trang `ThanhTich` có thêm cột cuối "Nền tên (JSON)"; trang `CaiDat` có thêm `CHO_THUONG_DIEM_CAO` (CO), `DINH_DIEM` (8.5), `DINH_TOP` (3), `BUT_PHA_DIEM` (1). Đề Kiểm tra có bảng mở trước lúc chạy `setup` không xét Đỉnh. Không cần thư mục Drive mới.
- ☐ **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới → Triển khai**, rồi chạy `kiemTraSauTrienKhai`.
- ☐ (Nếu muốn) mở trang tính `HuyHieu`, đọc tên và cách mở; sửa tên, biểu tượng, hoặc ghi KHONG ở cột "Bật" để tắt một huy hiệu. Muốn đổi điều kiện mở thì báo để sửa code.
- ☐ (Pha 16) Khi các em bắt đầu hỏi đáp: thỉnh thoảng mở trang quản trị → **Học sinh** → **Nhóm học** → tab **Hỏi đáp**, mục **Cần xem** (lời bị bạn báo cáo, đã tự ẩn) và **Chưa ai giảng** (câu chờ quá 24 giờ). Muốn tắt: **Cài đặt** → `CHO_HOI_DAP` / `CHO_PHONG_HOC` = KHONG.

## Đợt A (game hóa Pha 10–13): dán Code.gs 1.11.0 trở lên MỘT LẦN, sau khi xong Pha 13 và đã gộp vào `main` — ĐÃ DÁN 15/12/2026 (Code.gs 1.14.3)

Giáo viên đã dán Code.gs **1.14.3** ngày 15/12/2026: `kiemTraSauTrienKhai` báo "TẤT CẢ ĐỀU ỔN" — đủ 17 trang tính, 27 dòng cài đặt, đọc được kho (13 164 hàng) và thư mục hình, tính năng `xp, nhiemVu, chuoi, nhom` (và `review, reportQ, shuffleOptions, leaveCount, takenCount` của Pha 8 + 9). Các bước còn ☐ bên dưới là việc dùng hằng ngày, thầy làm khi cần.

Đây là đợt dán đầu tiên của phần game hóa (QUYET-DINH mục 8). Pha 10 đặt số **1.11.0** (sửa sau soát code: **1.11.1**; luật chống bấm bừa và ghi chú rác thầy duyệt 10/12: **1.11.2**; Pha 11 nhiệm vụ ngày: **1.12.0**, sửa sau soát code: **1.12.1**, sửa sau khách hàng dùng thử: **1.12.2**, thầy duyệt 10/12: **1.12.3**; Pha 12 chuỗi ngày + Cần nhắc: **1.13.0**, sửa sau soát + kiểm thử: **1.13.1**, đổi tên "chuỗi đã khép" thành "lửa đã tắt": **1.13.2**, thầy duyệt 10/12: **1.13.3**; Pha 13 nhóm học: **1.14.0**, sửa sau soát + kiểm thử: **1.14.1**, sửa sau khách hàng dùng thử: **1.14.2**, thầy chốt 11/12 sau báo cáo pha: **1.14.3**); các pha 11–13 có thể tăng tiếp, thầy chỉ dán **bản cuối của đợt**. Nếu thầy chưa dán 1.10.0 (Pha 8 + 9, mục bên dưới) thì dán thẳng bản của đợt A là đủ, không cần dán 1.10.0 trước.

- ☑ Dán `apps-script/Code.gs` của `main`, 💾 **Lưu**, chạy **`setup`** (chạy lại an toàn, không mất dữ liệu). Sau khi chạy:
  - có thêm 6 trang tính `ThanhTich` (XP, nhân vật của từng học sinh), `NhatKyXP` (nhật ký cộng XP), `LoiThoai` (câu thoại nhân vật), (Pha 12) `LoiNhac` (lời nhắc thầy gửi học sinh), và (Pha 13) `Nhom` (nhóm học), `CoVu` (cổ vũ giữa bạn cùng nhóm) — tổng cộng 17 trang tính của web;
  - trang `SoTay` có thêm cột cuối "Đã thưởng XP";
  - trang `ThanhTich` có cột "Nhiệm vụ (JSON)" (Pha 11) và 7 cột cuối của chuỗi ngày (Pha 12: Chuỗi hiện tại, Kỷ lục chuỗi, Ngày học cuối, Lịch học, Thẻ giữ lửa còn, Tuần đã phát thẻ, Chuỗi vừa tắt lửa) và 3 cột nhóm (Pha 13: Mã nhóm, Tuần đổi nhóm gần nhất, Đếm tuần nhóm) — máy tự ghi, thầy không sửa tay;
  - trang `CaiDat` có thêm `CHO_THANH_TICH` (mặc định KHONG) và `XP_TOI_DA_NGAY` (mặc định 250), `CHO_NHIEM_VU` (Pha 11, mặc định CO: nhiệm vụ ngày hiện cùng lúc với Thành tích), và 4 dòng Pha 12: `CHUOI_NGAY_NGHI` (ngày nghỉ chung, mặc định trống), `NHAC_SAU_NGAY` (3), `NHAC_XP_TUAN` (50), `NHAC_MAT_CHUOI` (5), và 3 dòng Pha 13: `CHO_NHOM` (CO), `NHOM_TU_LAP` (CO: em tự lập nhóm bằng mã mời), `NHOM_XP_TUAN` (30).
- ☑ **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới → Triển khai**, rồi chạy `kiemTraSauTrienKhai`. (15/12/2026: không có dòng ❌.)
- ☐ Mở trang tính `LoiThoai`, đọc và sửa câu thoại không hợp (cột "Bật" ghi KHONG để tắt một câu). Pha 11 thêm 20 câu cho tình huống em xong hết nhiệm vụ trong ngày — nếu trang tính đã có câu thoại từ trước, `setup` chỉ thêm 20 câu này, không đụng câu thầy đã sửa.
- ☐ Khi muốn mở cho học sinh: trang quản trị → **Cài đặt** → khung **Thành tích** → bật. Muốn mở Thành tích nhưng chưa mở nhiệm vụ ngày thì đặt **Nhiệm vụ ngày** = Tắt. Trước đó XP vẫn được tính âm thầm từ lúc dán máy chủ mới.
- ☐ (Pha 12) Trang quản trị → **Cài đặt** → khung **Chuỗi ngày**: nhập ngày nghỉ chung (Tết 2027, nghỉ lễ…), xem lại 3 ngưỡng của danh sách **Cần nhắc**. Mỗi tuần một lần xem khung **⚠️ Cần nhắc** ở **Tổng quan**; nhắc riêng từng em (gửi trên web hoặc chép gửi Zalo), không đăng danh sách vào nhóm lớp.
- ☐ (Pha 13) Trang quản trị → **Học sinh** → **Nhóm học**: để các em tự lập nhóm 2–4 bạn bằng mã mời, hoặc bấm **Xếp tự động** cho từng lớp. Muốn chỉ thầy xếp: **Cài đặt** → `NHOM_TU_LAP` = KHONG. Nói với lớp: bạn trong nhóm chỉ thấy "đã học hôm nay" và phần góp vào mục tiêu tuần, không thấy điểm của nhau.
- ☐ (Claude làm cùng thầy, soát Pha 10 N-2) Một buổi cả lớp nộp đề cùng lúc: xem trang quản trị có bài nộp nào chậm hoặc báo lỗi không. Mỗi lần nộp nay có thêm bước cộng XP; nếu chậm, Claude sẽ gộp bước này vào lần ghi kết quả.

## Pha 8 + Pha 9 — Soát câu hỏi và Phòng thi: dán Code.gs 1.10.0 MỘT LẦN, sau khi cả hai đã gộp vào `main` — ĐÃ CÓ TRONG 1.14.3 (15/12/2026)

Thầy dán thẳng Code.gs 1.14.3 của đợt A (gồm cả Pha 8 + 9), không cần dán 1.10.0 riêng. `kiemTraSauTrienKhai` 15/12/2026 đã có trang tính `SoatCau`, `BaoLoiCau` và dòng "Soát câu (Pha 8) … học sinh báo lỗi câu: đang BẬT". Các bước dưới đây giữ để tham khảo; còn nên thử tay: tab **Soát câu**, ô **Trộn phương án A–D**, nhãn "Rời trang".

Pha 8 và Pha 9 làm song song, cùng đặt số 1.9.0; ngày 08/12/2026 đã gộp chung thành **Code.gs 1.10.0** (bản 1.9.0 không dùng nữa). Thầy chỉ dán **một lần**.

- **Pha 8 — Soát câu:** tab **Soát câu** trong trang quản trị (danh sách câu nên xem lại) và liên kết **Báo lỗi câu này** cho học sinh ở trang xem đáp án. Web vẫn **không bao giờ sửa file kho**: thầy sửa câu trong Sheet kho như trước.
- **Pha 9 — Phòng thi:** đếm số lần rời trang khi làm đề thi, tùy chọn **Trộn phương án A–D**, giấy nháp + máy tính, dòng "N bạn đã làm đề này".

Trước khi dán: trang web vẫn chạy bình thường. Giấy nháp và máy tính đã dùng được ngay. Tab Soát câu, liên kết Báo lỗi, ô "Trộn phương án" và dòng "N bạn đã làm" tự ẩn; số lần rời trang chưa được lưu.
- ☐ Sao lưu Google Sheet "web luyện đề" (**Tệp → Tạo bản sao**, đặt tên có ngày), ghi số phiên bản triển khai đang dùng (**Triển khai → Quản lý các bản triển khai**, dòng "Phiên bản") để quay về nếu cần.
- ☐ **Tiện ích mở rộng → Apps Script**, Ctrl+A xóa code cũ, dán `apps-script/Code.gs` của nhánh `main` (nút **Copy raw file** trên GitHub), bấm 💾 **Lưu**. Ctrl+F tìm `APP_VERSION`: phải thấy `var APP_VERSION = '1.10.0';` (ở khoảng dòng 24, sau khối chú thích đầu file).
- ☐ Chọn hàm **`setup`** → ▶ **Chạy**. Google sẽ không hỏi quyền mới. Quay lại Google Sheet, kiểm tra (dữ liệu cũ giữ nguyên):
  - có thêm trang tính `SoatCau` (trạng thái soát của từng câu) và `BaoLoiCau` (học sinh báo lỗi) — tổng cộng 11 trang tính của web;
  - 2 dòng mới cuối `CaiDat`: `TU_KHOA_CAN_SOAT` (các cụm chữ cần soát trong lời giải, cách nhau dấu `;`) và `CHO_BAO_LOI` = `CO`;
  - trang `DeThi` có thêm cột cuối **"Trộn phương án"**; trang `KetQua` có thêm 2 cột cuối **"Số lần rời trang"**, **"Giây rời trang"**.
- ☐ **Triển khai → Quản lý các bản triển khai → ✏ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai** (URL giữ nguyên).
- ☐ Chạy **`kiemTraSauTrienKhai`**: không có dòng ❌; có dòng "Soát câu (Pha 8) … học sinh báo lỗi câu: đang BẬT".
- ☐ Trang quản trị (F5 một lần) → **Cài đặt** → khung **Dữ liệu**: "Phiên bản máy chủ" là **1.10.0**. Thấy 2 ô mới **Học sinh được bấm "Báo lỗi câu này"** (Bật) và **Soát câu: cụm chữ cần giáo viên kiểm tra**. Muốn tắt nút Báo lỗi của học sinh thì chọn Tắt rồi **Lưu cài đặt**.
- ☐ Thử Soát câu: bấm tab **Soát câu** trên thanh menu, thấy 5 nhóm (Bị web loại, Nghi trùng, Kết quả bất thường, Ghi chú cần kiểm tra, Học sinh báo lỗi) kèm số câu. Lần đầu mở có thể chờ vài giây (web đọc kho). Nhóm "Ghi chú cần kiểm tra" đọc lời giải trong kho theo từng lượt, kho lớn thì hiện "Đang đọc … %" rồi tự đọc tiếp.
- ☐ Thử Phòng thi: mở một đề trong trang quản trị, thấy ô **"Trộn phương án A–D (Phần I)"**. Đăng nhập Học Sinh Mẫu, làm thử một đề, chuyển sang tab khác rồi quay lại (thấy lời nhắc), nộp bài. Ở tab **Kết quả** của trang quản trị thấy nhãn "Rời trang 1 lần".
- ☐ (Không bắt buộc) Trong Sheet kho, thầy hoặc Cowork "Kho đề" có thể thêm cột **`Ghi chú phân loại`** (đúng tên này, ở cuối bảng): ô nào có cụm chữ trong `TU_KHOA_CAN_SOAT` thì câu vào nhóm "Ghi chú cần kiểm tra". Không thêm cũng không sao.

---

## Pha 7 — Sổ tay cá nhân: dán Code.gs MỘT LẦN, sau khi Pha 7c đã gộp vào `main` — ĐÃ LÀM 02/12/2026

Giáo viên đã dán Code.gs 1.8.0 ngày 02/12/2026 (bản sao lưu "web luyện đề - sao lưu 2/12"; Sheet có đủ 9 trang tính). Đã chốt 26/11/2026: làm xong 7a, 7b, 7c rồi mới dán (như Pha 6). Trong lúc chờ, các pha con vẫn gộp vào `main`; học sinh dùng web bình thường, mục **Sổ tay** tự ẩn cho tới khi máy chủ được cập nhật. Bản cuối là **Code.gs 1.8.0** (gồm 7a, 7b, 7c). 7b, 7c không thêm bước nào cho giáo viên ngoài các bước dưới đây; đề khắc phục cần mục Luyện tập đang bật (`CHO_LUYEN_TAP` = `CO`) và pool luyện tập có câu.
- ☑ Sao lưu Google Sheet "web luyện đề" (**Tệp → Tạo bản sao**), ghi số phiên bản triển khai đang dùng (như A1 bên dưới).
- ☑ **Tiện ích mở rộng → Apps Script**, Ctrl+A xóa code cũ, dán `apps-script/Code.gs` (nút **Copy raw file** trên GitHub), bấm 💾 **Lưu**. Ctrl+F tìm `APP_VERSION`: phải thấy `var APP_VERSION = '1.8.0';` (ở khoảng dòng 21, sau khối chú thích đầu file).
- ☑ Chọn hàm **`setup`** → ▶ **Chạy**. Google sẽ không hỏi quyền mới. Quay lại Google Sheet: có thêm trang tính `SoTay`, `CongThuc` (tổng cộng 9 trang tính của web) và 2 dòng mới cuối `CaiDat`: `BAT_SO_TAY` = `CO`, `TU_KHOA_DOC_SAI`.
- ☑ **Triển khai → Quản lý các bản triển khai → ✏ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai** (URL giữ nguyên).
- ☑ Chạy **`kiemTraSauTrienKhai`**: không có dòng ❌. Trang quản trị → **Cài đặt** → khung **Dữ liệu**: "Phiên bản máy chủ" là **1.8.0**; trong khung Chung có ô **Mục Sổ tay cho học sinh** (Bật).
- ☑ Trang học sinh (F5 một lần): đăng nhập Học Sinh Mẫu, thấy mục **Sổ tay** trên thanh menu; bấm vào thấy các câu từng làm sai.
- ☑ Trang tính `CongThuc` đã có 51 công thức Lớp 12 (thầy duyệt 25/12/2026, Claude điền). Muốn thêm hoặc sửa công thức: mỗi hàng một công thức — *Mã bài* (ghi đúng tên bài như cột Bài của câu, hoặc mã bài như `L12C1B02`, viết đủ hai chữ số), *Tên công thức*, *Công thức* (LaTeX), *Tên gợi nhớ*, *Phạm vi áp dụng*, *Dấu hiệu sử dụng*, *Bật* = `CO`. Bản nháp 51 công thức Lớp 12 (25/12/2026): Google Sheet "Nháp CongThuc Lớp 12 (chờ thầy duyệt)" trên Drive của thầy; thầy sửa ngay trong đó, rồi chép từ hàng 2 dán vào ô A2 của trang `CongThuc`.
- ☐ Muốn tạm tắt Sổ tay: **Cài đặt → Mục Sổ tay cho học sinh = Tắt** (hoặc `BAT_SO_TAY` = `KHONG`).

---

# Phát hành (Pha 6) — đã xong 21/11/2026

Gom từ báo cáo Pha 1 → Pha 5. Làm lần lượt từng nhóm. Xong bước nào thì đánh dấu ☐ → ☑ (hoặc ghi ✓ bên cạnh).
Máy chủ mới: **Code.gs 1.5.0** (gồm toàn bộ thay đổi máy chủ của Pha 1, 2, 4 và 6). Dán **một lần**, lấy file `apps-script/Code.gs` trên nhánh `main` **sau khi Pha 6 đã gộp**.

---

## A0. TRƯỚC khi dán code: đo tốc độ máy chủ cũ (số gốc cho TC-6.7)

Dán code xong thì không đo lại được máy chủ cũ nữa. Làm bước này trước, tốt nhất trong buổi làm cùng Claude.
- ☐ Trên **máy tính**, mở trang học sinh trong cửa sổ ẩn danh, đăng nhập một học sinh. Bấm giờ (đồng hồ điện thoại) từ lúc bấm "Đăng nhập" tới lúc trang chủ hiện đủ danh sách đề: ghi **lần 1**.
- ☐ Bấm sang **Lịch sử**, rồi **Thống kê**, rồi **Xếp hạng**, rồi **Trang chủ**: ghi thời gian mỗi lần chuyển tới khi nội dung hiện đủ.
- ☐ Tải lại trang (F5) và đo lại trang chủ: ghi **lần 2**.
- ☐ Làm lại 3 bước trên bằng **điện thoại** (4G hoặc wifi trường).
- ☐ (Nếu làm cùng Claude) Mở công cụ nhà phát triển (F12) → thẻ **Network**, lọc "exec": đọc số request và thời gian từng lời gọi (`listExams`, `myResults`). Gửi ảnh chụp cho Claude.
- ☐ Ghi các số vào một tin nhắn gửi Claude (ví dụ "máy tính: trang chủ lần 1 6 s, lần 2 4 s, Lịch sử 3 s…").

## A. Dán Code.gs và triển khai (thầy tự làm, khoảng 15 phút)

### A1. Sao lưu
- ☐ Mở Google Sheet "web luyện đề", chọn **Tệp → Tạo bản sao** (đặt tên có ngày, ví dụ "web luyện đề — sao lưu 20-11").
- ☐ Ghi lại số phiên bản đang chạy: **Tiện ích mở rộng → Apps Script → Triển khai → Quản lý các bản triển khai**, xem dòng "Phiên bản" (để quay về nếu cần).

### A2. Dán code mới
- ☐ Trong Google Sheet gốc (không phải bản sao), chọn **Tiện ích mở rộng → Apps Script**.
- ☐ Ở cột **Tệp** bên trái, mở file .gs đang chứa code cũ (thường tên `Code.gs`, hoặc `Mã.gs` nếu Apps Script dùng tiếng Việt). Nếu có nhiều file .gs thì chỉ giữ một file, các file thừa xóa đi.
- ☐ Bấm Ctrl+A rồi xóa hết nội dung cũ.
- ☐ Mở `apps-script/Code.gs` trên GitHub, bấm nút **Copy raw file**, dán vào Apps Script.
- ☐ Bấm 💾 **Lưu**. Bấm Ctrl+F, tìm `APP_VERSION`: phải thấy `var APP_VERSION = '1.5.0';` (ở khoảng dòng 21, sau khối chú thích đầu file).

### A3. Chạy `setup` và cấp quyền
- ☐ Trên thanh công cụ, chọn hàm **`setup`**, bấm ▶ **Chạy**.
- ☐ Google hỏi quyền mới (đọc Google Sheets khác và Google Drive, để đọc kho và chép hình): bấm **Xem xét quyền** → chọn tài khoản.
- ☐ Gặp cảnh báo "Google chưa xác minh ứng dụng này": bấm **Nâng cao** → **Đi tới … (không an toàn)** → **Cho phép**. Cảnh báo này có vì script do chính thầy tạo.
- ☐ Nhật ký hiện "✅ Cài đặt xong!". **Nhật ký này có mật khẩu quản trị: KHÔNG chụp, KHÔNG gửi cho ai.**
- ☐ Quay lại Google Sheet: có thêm trang tính `LuyenTap`, `KetQuaLuyenTap` (tổng cộng 7 trang tính của web).
- ☐ Kiểm nhanh: dữ liệu cũ (HocSinh, DeThi, CauHoi, KetQua) còn nguyên; chỉ có thêm cột ở **cuối** (KetQua thêm "Mục tiêu", CauHoi thêm 5 cột từ "Mã câu kho") và thêm dòng ở cuối CaiDat.
- ☐ Nếu thầy có **cột riêng** tự thêm (ngày, số…) trong các trang tính của web: `setup` đặt định dạng chữ cho mọi cột, nên ô ngày/số có thể **hiển thị** khác (giá trị không đổi). Xem lại và chỉnh định dạng cột đó nếu cần.

### A4. Điền trang tính CaiDat (hoặc điền sau ở trang quản trị → Cài đặt)
- ☐ `KHO_CAU_HOI_ID`: mở file "KHO CÂU HỎI VẬT LÝ" **mà thầy mở được trong Drive của mình**, chép địa chỉ trên thanh trình duyệt, dán vào cột Giá trị.
- ☐ `THU_MUC_HINH_KHO_ID` (nên điền): mở thư mục "02. HÌNH VẼ" của kho, chép địa chỉ, dán vào. Để trống thì web tìm hình trên toàn Drive (chậm hơn).
- ☐ `CHO_LUYEN_TAP`: tạm để **KHONG**. Bật sau ở nhóm C, khi đã đưa câu vào luyện tập.
- ☐ (Tùy chọn) Ô Ghi chú của dòng `TEN_GIAO_VIEN` còn chữ cũ "hiển thị ở chân trang": sửa tay thành "chỉ dùng nội bộ" nếu muốn. `setup` không sửa ô cũ.

### A5. Triển khai phiên bản mới
- ☐ **Triển khai → Quản lý các bản triển khai** → bấm ✏ **Chỉnh sửa** ở bản đang dùng.
- ☐ Ô **Phiên bản**: chọn **Phiên bản mới** → bấm **Triển khai**. URL giữ nguyên, **không** sửa `config.js`, **không** tạo bản triển khai thứ hai.

### A6. Kiểm tra sau triển khai
- ☐ Trong Apps Script, chọn hàm **`kiemTraSauTrienKhai`**, bấm ▶ **Chạy** (hàm này chỉ đọc, không sửa dữ liệu).
- ☐ Xem **Nhật ký thực thi**: mọi dòng ✅ là ổn; dòng ⚠️ là lưu ý; dòng ❌ là lỗi cần sửa (dòng đó ghi cách sửa).
- ☐ Chụp màn hình nhật ký **của `kiemTraSauTrienKhai`** (không phải của `setup`), gửi cho Claude. Nhật ký này không có mật khẩu.
- ☐ Mở trang quản trị, đăng nhập, vào **Cài đặt**, kéo xuống khung **Dữ liệu** (cuối trang): dòng "Phiên bản máy chủ" phải là **1.5.0** (xem ảnh `docs/bao-cao/anh/pha-6/01-cai-dat-phien-ban-1280.png`). Nếu vẫn số cũ: làm lại A5 (quên chọn "Phiên bản mới").
- ☐ Trang quản trị và trang học sinh đang mở từ trước khi triển khai: bấm tải lại trang (**F5**) một lần. Web hỏi lại máy chủ và hiện ngay nút Đổi PIN, ô Mục tiêu điểm, tab Ngân hàng, Pool luyện tập.
- ☐ Thử nhanh học sinh: đăng nhập **Học Sinh Mẫu** (lớp 12A1), thấy nút **Đổi PIN** ở góc trên.
- ☐ Thử nhanh tạo đề từ kho: tab **Ngân hàng** → bộ lọc bên trái chọn **Lớp 12** → khối "Ma trận 1 chạm" bấm **Tạo ma trận** → hộp "Ma trận đề" bấm **Thêm vào giỏ** → bấm **Tạo đề (28 câu) →** → nhập **Tên đề** → xem hình có hiện → **💾 Lưu đề** (trạng thái mặc định Bản nháp).
- ☐ Xóa đề thử: tab **Đề thi** → nút **Xóa** ở dòng đề vừa tạo.

### A7. Nếu hỏng: quay về phiên bản trước
- ☐ **Triển khai → Quản lý các bản triển khai → ✏ Chỉnh sửa → Phiên bản:** chọn số phiên bản đã ghi ở A1 → **Triển khai**. Học sinh dùng lại máy chủ cũ ngay; giao diện web tự ẩn các nút cần máy chủ mới.
- ☐ Dữ liệu mất hoặc sai (rất hiếm): mở bản sao ở A1 để đối chiếu. Báo Claude trước khi sửa tay.

---

## B. Kiểm tra trên trang thật cùng Claude (Pha 6b, một buổi)

Claude không mở được trang thật từ môi trường làm việc (mạng chặn), nên cần thầy mở và đọc số giúp.

### B1. Tốc độ (TC-6.7, bắt buộc)
- ☐ Trang học sinh, trên điện thoại và máy tính: đo thời gian chuyển tab (Trang chủ ↔ Lịch sử ↔ Thống kê ↔ Xếp hạng), số request, thời gian `bootstrap` lần 1 và lần 2.
- ☐ Đo lại đúng các bước của **A0** và so với số gốc đã ghi ở A0.

### B2. Một lượt thật (TC-6.8, bắt buộc)
- ☐ Một học sinh thật làm một đề và nộp: KetQua có hàng mới, đúng cột, có cột "Mục tiêu".
- ☐ Một học sinh làm một bài luyện tập và nộp (sau khi bật luyện tập ở nhóm C): KetQuaLuyenTap có hàng mới; bảng xếp hạng không đổi.

### B3. Tải file Word thật (Pha 3)
- ☐ Trang quản trị → **Đề thi** → **+ Tạo đề mới** → **⇪ Nhập nhanh từ Word / Excel** → **Tải file lên** một file đề Word thật: thư viện tải được từ CDN, số câu đúng, công thức hiện đúng.
- ☐ Bấm Thêm vào đề → Lưu: hình trong file được tải lên Drive và hiện ở trang học sinh.

### B4. Ngân hàng câu hỏi (Pha 2)
- ☐ Lần đầu mở tab **Ngân hàng**: ghi thời gian đọc chỉ mục kho 10 239 hàng (đọc lại sau 10 phút hoặc khi bấm Đọc lại kho).
- ☐ Tạo đề từ kho có câu có hình: hình được **chép** sang thư mục web (file gốc giữ nguyên quyền), hiện ở trang học sinh.
- ☐ (R-9) Sau khi đã lưu nhiều đề từ kho: báo Claude số hàng của trang `CauHoi`; nếu `startExam`/nộp bài chậm rõ thì Claude xem lại đệm.
- ☐ (R-10) Khi `CauHoi` gần 1 000 hàng: thử lưu thêm một đề; đáp án như `3,0` phải giữ nguyên dạng chữ. `kiemTraSauTrienKhai` có lưu ý khi CauHoi sắp hết hàng.

### B5. Sửa trực tiếp trên Sheet (`onEdit`, Pha 1)
- ☐ Sửa một ô Tên đề trong trang tính DeThi, rồi tải lại trang web ngay: thấy tên mới (nếu phải chờ tới 1 phút thì `onEdit` không chạy — vẫn dùng được, chỉ chậm).

### B6. Xem trên điện thoại thật (Pha 5)
- ☐ (R-3) Mở một đề có **tên dài** ở khổ điện thoại: tiêu đề Montserrat xuống dòng có gọn không.
- ☐ (R-7) Các tiêu đề trang có nút bên phải (Ngân hàng, Đề thi…) ở khổ điện thoại: nút không rơi xuống dòng, chữ không quá nhỏ.
- ☐ Logo, màu xanh, chân trang hiện đúng ở chế độ sáng và tối.
- ☐ (Khuyến nghị, TC-5.15) Trên máy tính, Chrome → F12 → thẻ **Lighthouse** → chạy cho trang học sinh và trang quản trị; gửi điểm "Accessibility" và "Performance" cho Claude.

### B7. Trang Luyện tập (Pha 4)
- ☐ Với một học sinh đã làm nhiều bài luyện: đo thời gian mở trang 🎯 Luyện tập và thời gian nộp bài luyện.

---

## C. Việc nội dung (thầy làm khi tiện)

- ☑ **Logo:** giáo viên chốt dùng logo hiện tại (mê cung chữ Q), 21/11/2026. Đổi logo về sau = thay đúng file `assets/img/logo-vlsn.png`, giữ tên file.
- ☑ **Trả lời 4 câu hỏi của Pha 5** (đã chốt 21/11/2026: tiêu đề không in hoa, slogan ở chân trang, dùng logo hiện tại, tên trang không có tên giáo viên) (`docs/bao-cao/pha-5.md`, mục "Câu hỏi cho giáo viên"; chưa trả lời thì web giữ mặc định):
  - ☑ Câu 1: tiêu đề có in hoa toàn bộ không (mặc định: không).
  - ☑ Câu 2: slogan ở đầu trang hay chân trang (mặc định: chân trang).
  - ☑ Câu 3: logo (như dòng trên).
  - ☑ Câu 4: kiểm ô Cài đặt → **Tên trang web** trên trang thật là tên trung tâm, không có tên giáo viên.
- ☐ **Sửa 31 câu kho lỗi định dạng** theo Google Doc "Danh sách câu kho bị lỗi định dạng (18-11-2026)" (thư mục "WEB LUYỆN ĐỀ – TÀI LIỆU CHUNG"): 27 đáp án Phần III có đơn vị/chữ → chỉ ghi số; 2 câu Phần I thiếu phương án; 2 câu Phần II thiếu nội dung.
- ☐ Bổ sung đáp án cho các câu khác trong kho khi có thời gian (hiện khoảng 1 000/10 239 câu dùng được).
- ☐ Sửa kho xong: trang quản trị → **Ngân hàng** → bấm **↻ Đọc lại kho**.
- ☐ **Đưa câu vào luyện tập:** tab Ngân hàng → lọc, cho câu vào giỏ → **Đưa vào luyện tập**; xem lại ở tab **Pool luyện tập**. Không xóa hàng trong `LuyenTap`; muốn bỏ câu thì bấm **Tắt**.
- ☐ **Bật luyện tập:** Cài đặt → "Mục Luyện tập cho học sinh" = **Bật** → Lưu cài đặt. (Tùy chọn) đổi "Đề nhanh theo bài", mặc định 7,1,2,10.

---

## D. Sau ít nhất 1 tháng chạy máy chủ mới

- ☐ Xác nhận với Claude: máy chủ mới (1.5.0 từ 21/11/2026, 1.8.0 từ 02/12/2026) chạy ổn, cho phép **dọn mã dự phòng máy chủ cũ** trong giao diện web (phần giữ cho web chạy được với máy chủ 1.0.0).
- ☐ Duyệt báo cáo cuối Pha 6 (`docs/bao-cao/pha-6.md`).
