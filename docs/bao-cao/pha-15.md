# Báo cáo Pha 15 — Loại đề và biệt danh

Mục tiêu khớp:
- **M1:** đề Thi đua cho cả trường cùng làm một đề, có lý do để làm đề.
- **M3:** đề Kiểm tra giấu bảng tới khi đóng đề, rồi công bố tên thật, giống chờ điểm thi.
- **M4:** em biết mình đứng thứ mấy (10 bạn đầu và dòng của em), không bị bêu ở cuối bảng; Thi đua chỉ tính lượt đầu nên hạng đo đúng sức.
- **M5:** trang chủ chỉ thêm nhãn loại trên thẻ đề.
- **M6:** biệt danh, XP tuần tính lại mỗi thứ Hai, "Em cần thêm N XP để lên hạng K".
- **M7:** XP tuần và đề Thi đua hằng tuần giữ nhịp ôn.
- **M2:** pha này không chạm.

Đặc tả: `docs/spec/pha-15-loai-de-biet-danh.md`; trang mẫu: `docs/spec/mau/pha-15.html`.

## Tóm tắt (cho giáo viên)
- Thầy duyệt 16/12/2026, chốt Q1–Q8 theo đề xuất. Hiện mới có học sinh mẫu.
- **Ba loại đề**, thầy chọn khi tạo đề:
  - 📋 **Kiểm tra** (mặc định; đề cũ cũng là Kiểm tra): bảng tên thật, chỉ hiện sau giờ đóng đề.
  - 🏆 **Thi đua**: bảng biệt danh, cả trường (hoặc lớp thầy ghi), **chỉ tính lượt làm đầu tiên**.
  - 📝 **Luyện tập**: bảng biệt danh, tính lần làm tốt nhất.
- **Biệt danh:**
  - Máy tự đặt sẵn cho mỗi em một biệt danh vui, không trùng nhau, không đoán ra được từ mã học sinh.
  - Em tự chọn hoặc tự đặt; lần chọn đầu không tính lượt, sau đó đổi 1 lần mỗi tuần.
  - Lọc từ tục, tên thật, số điện thoại; thầy sửa và khóa được ở trang Học sinh.
- **Bảng xếp hạng mới:** 10 bạn đầu và dòng của em. Thanh **Theo đề | XP tuần**; XP tuần có **Lớp | Cả trường**, tuần trước 🥇🥈🥉.
- Học sinh không còn bảng "Tổng hợp"; thầy vẫn có.
- Nộp bài không thêm lần ghi Sheet; xem bảng không ghi gì.
- **Cần Code.gs 1.16.3**, dán ở **đợt B** (sau Pha 17). Trước đó web vẫn chạy kiểu cũ (không nhãn, không biệt danh).
- Kết quả các bước kiểm:

| Bước | Kết luận | Tình trạng |
|---|---|---|
| Soát code | Đạt có điều kiện (4 Vừa, 8 Nhẹ) | Đã sửa cả 12. |
| Kiểm thử độc lập | Đạt có điều kiện (5 Vừa, 9 Nhẹ) | Đã sửa 11; giữ 1 (L-N4); **2 câu hỏi cho thầy** (L-N5, L-N9). |
| Khách hàng | "Dùng được nhưng nên sửa" — 6/7 mục tiêu | Đã sửa cả 5 điểm; **2 điểm cần thầy xác nhận**. |

## Ảnh

| Trang chủ: nhãn loại đề | Trước khi làm đề Thi đua | Lần đầu vào bảng: chọn biệt danh |
|---|---|---|
| ![](anh/pha-15/02-trang-chu.jpg) | ![](anh/pha-15/03-truoc-khi-lam.jpg) | ![](anh/pha-15/04-chon-biet-danh.jpg) |

| Bảng Thi đua (biệt danh) | Bảng Kiểm tra (tên thật) | XP tuần |
|---|---|---|
| ![](anh/pha-15/06-xh-thi-dua.jpg) | ![](anh/pha-15/05-xh-kiem-tra.jpg) | ![](anh/pha-15/07-xp-tuan.jpg) |

| Thầy: chọn loại đề | Thầy: sửa / khóa biệt danh | Thầy: cài đặt |
|---|---|---|
| ![](anh/pha-15/01-gv-loai-de.jpg) | ![](anh/pha-15/09-gv-biet-danh.jpg) | ![](anh/pha-15/09b-gv-cai-dat.jpg) |

Ảnh khác ở `anh/pha-15/` (chế độ tối, máy tính, bảng chờ đóng đề, Thành tích). Ảnh kiểm thử ở `anh/pha-15/kiem-thu/`, ảnh khách hàng ở `anh/pha-15/khach-hang/`.

## Người làm
- **Máy chủ (`Code.gs` 1.16.0 → 1.16.2):**
  - Cột mới: `DeThi` → Loại đề; `HocSinh` → Biệt danh, Ngày đổi biệt danh, Khóa biệt danh. `setup` tự thêm; Sheet cũ chưa setup vẫn chạy.
  - 2 cài đặt mới: `CHO_XH_XP_TUAN` (mặc định CO), `BIET_DANH_TU_CAM` (thầy thêm từ cấm riêng).
  - 4 lệnh mới: xem / lưu biệt danh của em, xếp hạng XP tuần, thầy sửa biệt danh.
  - Bảng biệt danh không gửi về mã, lớp hay tên thật của bạn nào.
- **Giao diện:** `app.js`, `admin.js`, `common.js`, `style.css`. Chạy được ở chế độ tối, điện thoại 390 px, máy tính; hộp thoại dùng được bằng bàn phím; máy chủ cũ thì giữ kiểu cũ.
- **Kiểm thử:** `tests/pha15.test.js` 12 ca; `tests/pha15.e2e.js` 53 kiểm tra (có ca giả lập máy chủ Pha 14).

## Soát code (`docs/bao-cao/pha-15-soat.md`)
Kết luận: **đạt có điều kiện**, không có lỗi Nặng. Đã sửa ở 1.16.1:
- **S-1, bộ lọc dễ lách:** chỉ nhận chữ tiếng Việt / Latin, số, dấu cách; chặn từ tục viết liền, đổi dấu, chèn dấu cách, số thay chữ. Không chặn nhầm "Long", "Nguyên", "Cacbon", "Con Diều".
- **S-2, biệt danh máy gán trùng:** giờ cấp theo thứ tự, không bao giờ trùng.
- **S-3, đoán được biệt danh từ mã học sinh:** thứ tự trộn với khóa bí mật của máy chủ.
- **S-4:** nhân vật + cấp cho bảng được đệm 5 phút, đỡ đọc Sheet.
- Cộng 8 góp ý nhỏ (S-5 → S-12): lưu đúng khi em giữ biệt danh máy đặt; không nhận tên thật của chính em; thầy bấm Khóa không làm mất tên; mời chọn ở bảng xếp hạng; tương phản nhãn; nút cao 44 px…

## Kiểm thử (`docs/bao-cao/pha-15-kiem-thu.md`)
Kết luận: **đạt có điều kiện**, không có lỗi nghiêm trọng, không hồi quy Pha 13–14. Agent chạy 26 ca máy chủ và 34 kiểm tra giao diện.
- Riêng tư đạt: tìm 15 tên mẫu trong dữ liệu bảng biệt danh, không thấy.
- Đã sửa ở 1.16.1: L-V1, L-V2, L-V4, L-V5 (trùng với soát), L-N1 → L-N3, L-N6 → L-N8.
- **L-V3, xem bảng rồi mới nộp:** em đang làm dở lúc đóng đề vẫn nộp được, nên nếu bảng hiện ngay lúc đóng, em có thể xem bảng (và đáp án của bạn) rồi mới nộp. Đã sửa: bảng Kiểm tra hiện lúc **giờ đóng + thời gian làm bài + 2 phút**, chỉ tính bài nộp trước lúc đó (→ câu hỏi 1).
- Giữ nguyên **L-N4:** sau khi thầy dán Code.gs, trang em đang mở từ trước hiện bảng cũ lệch (ô tên trống) đến khi em tải lại trang. Không lộ tên, không lỗi.

## Khách hàng đánh giá (`docs/bao-cao/pha-15-khach-hang.md`)
Điểm: M1 3 · M2 — · M3 4 · M4 3 · M5 4 · M6 4 · M7 3. Kết luận **"Dùng được nhưng nên sửa"**.
- **Khách hàng thích:**
  - Nhãn loại đề nhìn là hiểu; trang chủ không rối.
  - Biệt danh vui, giấu tên thật nên điểm thấp cũng không ngại.
  - "Em cần thêm 2 XP để lên hạng 8" làm em muốn làm thêm đề.
  - Đề Kiểm tra giấu bảng tới lúc đóng giống đi thi thật.
  - Nộp trắng hay làm lại đề cũ không cày được XP tuần.
- **Đã sửa sau góp ý (1.16.2):**
  1. **Thi đua cày hạng được** (xem lời giải, làm lại 1 phút được 10 điểm, lên đầu bảng cả trường). Giờ **Thi đua chỉ tính lượt làm đầu tiên**; bảng ghi rõ điều này (→ câu hỏi 3).
  2. **Bộ lọc lọt từ viết tắt** ("Đm", "Đ M", "Đờ Mờ", "Cờ Hó", "Chó", "Vãi"): đã thêm vào từ cấm (→ câu hỏi 4).
  3. **Hộp biệt danh bật ngay khi mở đề, che phần lưu ý:** trang giới thiệu đề không tự bật hộp nữa; hộp mời chọn hiện lần đầu em vào bảng xếp hạng.
  4. **Giờ lệch 17 phút** giữa trang đề và bảng: trang đề giờ ghi "Bảng xếp hạng hiện từ 03:14 18/12 (đóng đề lúc 02:57 18/12, chờ thêm 17 phút để bạn đang làm dở nộp xong)".
  5. **Dòng giải thích loại đề nằm khuất:** đưa lên trên danh sách lưu ý.
- **Chưa làm:** "báo thầy mỗi khi có biệt danh mới". Trang Học sinh đã ghi "đổi hôm nay" cạnh biệt danh để thầy liếc qua.
- Khách hàng chưa dùng thử trang của thầy (chỉ học sinh); phần thầy có kiểm thử tự động và soát code.

Chạy lại sau 1.16.2:
- Đạt: `pha15.test` 12 ca; `pha15-kiem-thu.test` 26 ca; `pha15.e2e` 53 kiểm tra; `pha15-kiem-thu.e2e` 34 kiểm tra (1 ghi nhận L-N4); `pha14.e2e` 58; `e2e.js`; các test máy chủ khác; `scan-secrets` sạch.
- Lỗi biết từ trước, không do pha này: mục của pha5-kiem-thu và pha8-kiem-thu; `pha11.test` TC-11.2 thỉnh thoảng trượt.

## Câu hỏi cho giáo viên
1. **Giờ hiện bảng đề Kiểm tra** (chỉnh nhỏ Q2 "sau giờ đóng đề").
   - Hiện: bảng hiện lúc **giờ đóng + thời gian làm bài + 2 phút** (đề 15 phút: 17 phút sau giờ đóng), chỉ tính bài nộp trước lúc đó. Trang đề ghi rõ giờ và lý do.
   - Lý do: em bắt đầu làm sát giờ đóng vẫn được làm đủ thời gian; nếu bảng hiện ngay lúc đóng, em đó xem được điểm bạn trước khi nộp.
   - **Đề xuất: giữ.** Thầy đồng ý không?
2. **Thầy bấm "Đóng đề" sớm** (trước giờ đóng ghi trên đề) thì bảng Kiểm tra có hiện ngay không? (L-N5)
   - Hiện: vẫn chờ tới giờ đóng ghi trên đề (+ thời gian làm bài + 2 phút).
   - **Đề xuất: hiện sau khi thầy bấm Đóng đề + thời gian làm bài + 2 phút**, như câu 1. Thầy đồng ý thì làm ở pha sau (sửa nhỏ Code.gs).
3. **Thi đua chỉ tính lượt làm đầu tiên** (góp ý số 1 của khách hàng; Q4 trước đây ghi "lần tốt nhất").
   - Em vẫn làm lại được để ôn, chỉ là không đổi hạng. Luyện tập vẫn tính lần tốt nhất.
   - **Đề xuất: giữ như đã sửa.** Thầy đồng ý không?
4. **"Chó", "vãi" là từ cấm khi đứng riêng** trong biệt danh (góp ý của khách hàng).
   - Chỉ chặn khi gõ đúng dấu: "Vai Trò", "Cho Đi", "Chong Chóng", "Vải Thiều" vẫn được. Nhưng biệt danh như "Chó Con Dễ Thương" cũng bị chặn.
   - **Đề xuất: giữ**, vì bảng Thi đua cả trường cùng xem. Thầy bỏ bớt được bằng cách sửa danh sách ở pha sau, hoặc thêm từ cấm riêng ở Cài đặt → "Từ cấm trong biệt danh".
5. **Bạn cùng nhóm đoán được biệt danh của nhau** (L-N9).
   - Bạn cùng nhóm thấy nhân vật + cấp của nhau; ở bảng XP tuần, cặp nhân vật + cấp thường chỉ khớp một dòng, nên biết được biệt danh, rồi biết điểm của bạn ở các đề Thi đua / Luyện tập.
   - **Đề xuất: chấp nhận** (bạn cùng nhóm vốn tự chọn vào nhóm, đã biết nhau; bảng chỉ có 10 bạn đầu và dòng của em). Nếu thầy không muốn: bỏ cấp ở bảng biệt danh, chỉ giữ ảnh nhân vật.

## Duyệt 16/12 (Code.gs 1.16.3)
Thầy chốt cả 5 câu theo đề xuất. Đã làm:
1. **Bảng Kiểm tra hiện lúc giờ đóng + thời gian làm bài + 2 phút**, chỉ tính bài nộp trước lúc đó. Giữ nguyên.
2. **Thầy bấm "Đóng đề" sớm:** máy ghi giờ bấm vào cột mới "Thầy đóng lúc" của `DeThi`; bảng Kiểm tra hiện sau giờ bấm + thời gian làm bài + 2 phút (lấy giờ sớm hơn giữa giờ bấm và "Đóng lúc"). Thầy mở lại đề thì máy xóa giờ bấm, bảng về theo "Đóng lúc". Ô "Đóng lúc" thầy đặt không bị đổi. Làm luôn ở bản này (sửa nhỏ, cùng dán ở đợt B).
3. **Thi đua chỉ tính lượt làm đầu tiên.** Giữ nguyên.
4. **Cấm "chó", "vãi"** (khi gõ có dấu). Giữ nguyên.
5. **Bạn cùng nhóm đoán được biệt danh của nhau:** chấp nhận, không đổi.

Kiểm thử lại: `pha15.test` 13 ca (thêm TC-15.13 cho câu 2); `pha15.e2e` 53 kiểm tra; `pha15-kiem-thu.e2e` 34 kiểm tra; các test máy chủ khác đạt. Sửa kèm: trang Học sinh của thầy tính "đổi hôm nay" theo giờ Việt Nam (như máy chủ), không theo giờ máy tính.

## Việc giáo viên cần làm
**Đợt B**, sau Pha 17:
1. Dán Code.gs bản cuối của đợt (Pha 15 cần từ **1.16.3** trở lên).
2. Triển khai Phiên bản mới.
3. Chạy `setup` để thêm cột Loại đề, Thầy đóng lúc, 3 cột biệt danh và 2 cài đặt mới.
4. Chạy `kiemTraSauTrienKhai`.
5. Nhắc học sinh tải lại trang (F5) một lần (L-N4).

Sau khi dán: đề cũ đều là **Kiểm tra**. Thầy muốn đề nào thành Thi đua / Luyện tập thì mở đề → chọn loại → Lưu.

Chi tiết ở `docs/VIEC-GIAO-VIEN.md`.
