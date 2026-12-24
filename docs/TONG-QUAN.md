# Tổng quan dự án — Web luyện đề VLSN

Bản tóm tắt cho **người cộng tác mới** (và Claude của họ). Đọc file này sau `CLAUDE.md`; chi tiết nằm ở các tài liệu liệt kê ở mục 5.
Cập nhật: 25/12/2026. Trạng thái: đã xong Pha 0–21, trang thật đang chạy, máy chủ Code.gs **1.23.0** (thầy báo đã dán và kiểm tra 25/12/2026). Pha 20 (dọn giao diện học sinh) đã gộp `main` 24/12/2026; bốn điểm thầy duyệt thêm (Code.gs **1.22.0**) và ba điểm khách hàng góp ý (chỉ giao diện) cũng đã gộp cùng ngày. Pha 21 (để dành câu cho đề kiểm tra, Code.gs **1.23.0**) đã gộp `main` 25/12/2026, thầy đã dán. Bản 1.20.4 gồm Pha 8 Soát câu, Pha 9 Phòng thi và game hóa Pha 10–19 (cả ba đợt A, B, C). Tiến độ hiện tại xem `docs/TRANG-THAI.md`.

## 1. Dự án là gì

Web luyện đề Vật lý THPT của hệ thống **Vật Lý Siêu Nhẩm (VLSN)**. Đề theo mẫu thi tốt nghiệp THPT từ 2025, chạy miễn phí.

- Trang học sinh: https://vudung1510.github.io/web-luyen-de-VLSN/
- Trang giáo viên: https://vudung1510.github.io/web-luyen-de-VLSN/admin.html

**Mục tiêu dự án (09/12/2026):** luyện đề Vật lý là chính, game hóa là phụ. Mọi tính năng phải khớp ít nhất một trong 7 mục tiêu M1–M7 (`docs/QUYET-DINH.md`, mục "Mục tiêu dự án"). Sau mỗi pha, agent `khach-hang` đóng vai học sinh dùng thử và chấm theo các mục tiêu này.

## 2. Chức năng chính

**Học sinh** (`index.html`, `assets/js/app.js`)
- Đăng nhập bằng PIN (mặc định ngày + tháng sinh) hoặc Google. Sai 5 lần thì bị khóa 10 phút. Học sinh tự đổi được PIN.
- Đặt **mục tiêu điểm** trước khi làm bài, làm bài có tính giờ rồi nộp. Máy chủ chấm điểm, sau đó học sinh xem điểm (thang 10), **nhận xét tự động** (theo phần, mức độ, chủ đề, thời gian, tiến bộ), đáp án và lời giải.
- Chưa đạt mục tiêu thì web động viên và gợi ý **đề tương tự**.
- **Báo lỗi câu này** (Pha 8, máy chủ 1.10.0) ở trang xem đáp án: tối đa 10 lần/ngày/em, giáo viên tắt được bằng `CHO_BAO_LOI`.
- **Trang chủ** (Pha 20) luôn có đúng một nút chính: làm tiếp bài dở, đề thầy giao đóng sớm nhất, hoặc đề nhanh. Menu 5 mục: Trang chủ, Luyện tập, Sổ tay, Nhóm, Kết quả; đổi PIN và đăng xuất nằm trong nút tên. Đặc tả `docs/spec/pha-20-don-giao-dien.md`.
- **Trang kết quả** một bài: nút xem lời giải câu chưa đúng ngay dưới điểm, hỏi "Em sai vì sao?" từng câu, phần chi tiết gập lại (trang của thầy vẫn hiện đủ).
- **Kết quả**: 3 tab Bài đã làm (đề thi và bài luyện chung một danh sách), Tiến bộ, Xếp hạng; có ô "Yếu nhất" kèm nút ôn chương đó.
- **Luyện tập** (khi giáo viên bật): **Sửa câu sai** một nút (5 câu, 7 phút; máy chủ 1.21.0), đề nhanh 10 phút, tự tạo đề theo bài. Kết quả luyện tập không tính vào bảng xếp hạng.
- **Sổ tay** (Pha 7, máy chủ 1.8.0; đã lên trang thật 02/12/2026): mọi câu đã sai, phân loại lỗi ("Sai ngoo" / "Hổng kiến thức"), màu đỏ–vàng–xanh theo mức đã khắc phục. Có **đề khắc phục** tạo từ chính câu đã sai (cần bật Luyện tập và pool có câu). Đặc tả `docs/spec/pha-7-so-tay.md`, trang mẫu `docs/spec/mau-so-tay.html`.

- **Phòng thi** (Pha 9, máy chủ 1.10.0): khi làm bài có **giấy nháp** và **máy tính bỏ túi** (`assets/js/exam-tools.js`); web **đếm số lần rời trang** khi làm đề thi (giáo viên xem, không trừ điểm); thẻ đề hiện **"N bạn đã làm"**. Đặc tả `docs/spec/pha-9-phong-thi.md`.

- **Game hóa** (Pha 10–19, máy chủ 1.20.4; giáo viên bật/tắt trong **Cài đặt → Thành tích**; trên Sheet thật đang **bật** tính tới 23/12/2026): **XP** và **nhân vật đồng hành** lớn dần theo XP, có lời thoại (Pha 10); **nhiệm vụ ngày** (Pha 11); **chuỗi ngày học** với thẻ giữ lửa (Pha 12); **nhóm học** 2–4 bạn, mục tiêu tuần chung, cổ vũ nhau, không thấy điểm của nhau (Pha 13); **huy hiệu** (Pha 14); **loại đề, biệt danh, XP tuần** (Pha 15); **hỏi đáp và phòng học chung** trong nhóm (Pha 16); **Đỉnh / Bứt phá** (Pha 17); **nước rút** trước kỳ thi (Pha 18); **thử thách tháng, thử thách lớp** (Pha 19). Pha 22 thu gọn phần này: nền tên và huy hiệu trưng nằm trong thẻ mở từ ảnh nhân vật, nhiệm vụ nằm trong hộp ở trang chủ, trang Huy hiệu và 10 cấp chỉ hiện phần gần nhất (`docs/spec/pha-22-bot-tro-choi.md`). Pha 23 (máy chủ 1.24.0) thêm **cuốn lịch của em** ở Thành tích → Lịch: ngày học được khoanh, mỗi ngày học một nhãn dán, em tự trang trí và ghi chú; trang này thay hai trang Chuỗi ngày và Thử thách (`docs/spec/pha-23-cuon-lich.md`, mã `assets/js/cuon-lich.js` chỉ tải khi mở trang). Đặc tả `docs/spec/pha-10-*.md` → `pha-19-thu-thach.md`.

**Giáo viên** (`admin.html`, `assets/js/admin.js`, `assets/js/admin-ngan-hang.js`)
- Quản lý học sinh: thêm từng em, dán danh sách từ Excel, đặt lại PIN, in phiếu đăng nhập, khóa tài khoản.
- Soạn đề bằng nhiều cách: gõ tay; dán văn bản hoặc bảng từ Word/Excel (`importer.js`); **tải file `.docx`/`.xlsx`** (`docx-reader.js`, công thức Equation được đổi sang LaTeX); lấy câu từ **Ngân hàng** (lọc, giỏ câu, ma trận 1 chạm 18–4–6, lấy nguyên đề gốc). **Để dành câu** (Pha 21, máy chủ 1.23.0): khi đưa hàng loạt câu vào luyện tập, giữ lại một phần để đề kiểm tra có câu học sinh chưa gặp.
- Tùy chọn đề: thời gian, lớp, giờ mở/đóng, số lần làm, trộn câu, **trộn phương án A–D** (Pha 9), thời điểm hiện lời giải (đề Kiểm tra mới mặc định: làm 1 lần, hiện sau khi đóng đề).
- Kết quả: lọc, thống kê từng đề (phổ điểm, tỉ lệ đúng từng câu), số lần học sinh rời trang (Pha 9), bảng điểm theo lớp, xuất CSV, tùy chọn gửi email khi có bài nộp.
- Game hóa (Pha 10–13): khung **Thành tích**, **Nhiệm vụ ngày**, **Chuỗi ngày** trong Cài đặt; danh sách **⚠️ Cần nhắc** ở Tổng quan (gửi lời nhắc riêng từng em); **Học sinh → Nhóm học** (xếp tự động hoặc để em tự lập bằng mã mời); sửa lời thoại nhân vật ở trang tính `LoiThoai`.
- Quản lý **Pool luyện tập** (bật/tắt từng câu) và **Cài đặt** (lưu ở trang tính `CaiDat`).
- **Soát câu** (Pha 8, máy chủ 1.10.0): danh sách câu nên xem lại, 5 nhóm — bị web loại, nghi trùng, kết quả bất thường, ghi chú cần kiểm tra trong lời giải, học sinh báo lỗi. Đánh dấu Đã soát / Cần sửa; nút mở đúng hàng trong Sheet kho (web vẫn không sửa kho). Ngân hàng tìm được cả câu bị loại. Đặc tả `docs/spec/pha-8-soat-cau.md`.

**Cách chấm:** Phần I 0,25 điểm/câu. Phần II đúng 1/2/3/4 ý được 0,1/0,25/0,5/1 điểm. Phần III 0,25 điểm/câu (chấp nhận dấu phẩy, sai số, nhiều đáp án cách nhau bằng `|`). Phần IV (tự luận) chưa chấm.

## 3. Kiến trúc

```
Trình duyệt ──► GitHub Pages (index.html, admin.html, assets/) ──► Google Apps Script (apps-script/Code.gs) ──► Google Sheet
```

- **Đáp án chỉ nằm trong Google Sheet.** Máy chủ chấm điểm; trình duyệt không nhận đáp án trước khi nộp.
- Sheet **"web luyện đề"** có 25 trang tính (danh sách đủ kèm giải thích ở `README.md`). Nhóm chính: `HocSinh`, `DeThi`, `CauHoi`, `KetQua`, `CaiDat`, `LuyenTap`, `KetQuaLuyenTap`, `SoTay`, `CongThuc` (máy chủ 1.10.0 thêm `SoatCau`, `BaoLoiCau`; game hóa 1.14.3 thêm `ThanhTich`, `NhatKyXP`, `LoiThoai`, `LoiNhac`, `Nhom`, `CoVu`; Pha 14–19 thêm `HuyHieu`, `HoiDap`, `NhomPhong`, `ThuongDiem`, `KyThi`, `ThiThu`, `ThuThach`; Pha 23 thêm `CuonLich`). Không đổi tên trang tính, hàng tiêu đề, cột Mã HS / Mã đề.
- **Ngân hàng câu hỏi** là một Sheet riêng, "KHO CÂU HỎI VẬT LÝ", kèm thư mục hình "02. HÌNH VẼ". Máy chủ chỉ đọc kho (khi tạo đề, khi soát câu), rồi chép câu sang `CauHoi`; không bao giờ ghi vào kho. Kho do dự án Cowork "Kho đề" nhập và gắn nhãn.
- Máy chủ nhớ tạm dữ liệu 60 giây; sửa thẳng trên Sheet thì web thấy chậm nhất sau 60 giây.
- `assets/js/config.js` chứa URL máy chủ. `common.js` gồm hàm dùng chung: gọi máy chủ, hiển thị công thức KaTeX. `so-tay.js` (Sổ tay) và `admin-ngan-hang.js` (Ngân hàng, Pool, Soát câu) tách khỏi `app.js` / `admin.js` ngày 23/12/2026.
- Thứ tự tải: mã của web chạy trước, KaTeX tải sau và vẽ công thức bù (`App.mathReady`), Chart.js chỉ tải ở trang có biểu đồ.
- Giao diện: màu chủ đạo xanh **#1D6B3E**, logo `assets/img/logo-vlsn.png` (thay file là đổi logo), phông Montserrat, có chế độ tối.

## 4. Cách làm việc

- **Quyết định:** mọi quyết định đã chốt nằm trong Google Doc "Quyết định đã chốt — Web luyện đề VLSN" (đường dẫn trong `CLAUDE.md`), thư mục Drive "WEB LUYỆN ĐỀ – TÀI LIỆU CHUNG". `docs/QUYET-DINH.md` chỉ là bản chép lại. Chốt điều mới thì ghi vào Google Doc (đúng mục, kèm ngày, thêm dòng Nhật ký) rồi cập nhật bản chép.
- **Theo pha, 3 vai độc lập:** người làm, người soát code, người kiểm thử (`docs/spec/00-quy-trinh.md`).
- **Người cộng tác** (chốt 24/11/2026, xem `docs/QUYET-DINH.md` mục 8):
  - Làm trên nhánh riêng và gộp vào `main` qua pull request. Giáo viên duyệt trước khi gộp, vì `main` phát hành thẳng ra trang thật.
  - Vào trang quản trị bằng email Google của mình, được ghi trong `CaiDat` → `EMAIL_GIAO_VIEN`.
  - **Chỉ giáo viên triển khai Apps Script.** Ai sửa `Code.gs` thì tăng `APP_VERSION` và ghi việc cần làm vào `docs/VIEC-GIAO-VIEN.md`.
- **Kiểm thử:** một lệnh chạy hết: `node tests/chay-tat-ca.js` (`--nhanh` chỉ chạy phần máy chủ). Không cần mạng tới Google, vì `tests/gas-shim.js` giả lập Apps Script. Trước khi đẩy code, chạy `node tests/scan-secrets.js`.
- **Phát hành giao diện:** đổi file trong `assets/` thì tăng số `?v=…` ở mọi dòng của cả `index.html` và `admin.html` (`tests/pha20.test.js` kiểm các số phải bằng nhau), để máy học sinh không ghép mã cũ đã nhớ với trang mới.
- **Bảo mật:** repo công khai, nên không ghi mật khẩu, PIN, email, id file Drive thật hay nội dung kho/đề thật vào repo.

## 5. Tài liệu liên quan

| Tài liệu | Nội dung |
|---|---|
| `CLAUDE.md` | Quy tắc bắt buộc cho mọi phiên Claude |
| `docs/TRANG-THAI.md` | Sổ giao ca: việc đang làm, nhánh nào phiên nào giữ, PR, việc chờ thầy (hook `.claude/hooks/dau-phien.sh` in ra đầu mỗi phiên) |
| `README.md` | Cài đặt, hướng dẫn dùng cho giáo viên, cấu trúc thư mục |
| `docs/QUYET-DINH.md` | Bản chép các quyết định đã chốt (bản đúng nằm trên Drive) |
| `docs/BAN-GIAO.md` | Lịch sử các pha, môi trường kiểm thử, các lỗi đã gặp |
| `docs/VIEC-GIAO-VIEN.md` | Việc giáo viên tự làm: dán Code.gs, triển khai, nhóm C/D còn lại |
| `docs/THAM-KHAO-WEB-KHAC.md` | Tham khảo 5 web luyện đề khác (tính năng, giao diện, gợi ý) |
| `docs/spec/` | Đặc tả và tiêu chí nghiệm thu từng pha (`00-quy-trinh.md` là quy trình) |
| `docs/bao-cao/` | Báo cáo làm / soát / kiểm thử từng pha, kèm ảnh |
| `tests/` | Kiểm thử tự động, máy chủ giả (`dev-server.js`, `gas-shim.js`), kho giả (`fixtures/`) |

Trên Google Drive (giáo viên chia sẻ khi cần):
- Thư mục **"WEB LUYỆN ĐỀ – TÀI LIỆU CHUNG"**: file Quyết định đã chốt, danh sách câu kho bị lỗi định dạng.
- Sheet **"web luyện đề"** (dữ liệu web và Apps Script).
- Sheet **"KHO CÂU HỎI VẬT LÝ"** và thư mục **"02. HÌNH VẼ"**.
