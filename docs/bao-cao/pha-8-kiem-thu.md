# Pha 8 — Kiểm thử (người kiểm thử độc lập)

Ngày 04/12/2026 · nhánh `claude/cool-darwin-ennmqq`, code tính năng ở commit `093b907` (Code.gs 1.9.0) · kịch bản viết theo `docs/spec/pha-8-soat-cau.md` (TC-8.1 → TC-8.13, Q1 = có nút báo lỗi), **trước khi** đọc code tính năng. Tên action và tham số lấy từ mục "Người làm" của `pha-8.md` và từ phản hồi máy chủ khi chạy thử. Bộ chọn giao diện lấy từ DOM lúc chạy. Có kết quả rồi, tôi mới đọc `EDITABLE_SETTINGS` và `CACHE_SECONDS` trong Code.gs để giải thích K-2.

## Tóm tắt cho giáo viên
1. Tab **Soát câu** chạy đúng cả 5 nhóm. Câu bị loại hiện đúng lý do. Nghi trùng chỉ ghép đúng cặp. Nhóm kết quả bất thường đếm cả bài thi lẫn bài luyện tập. Nhóm ghi chú và nhóm học sinh báo lỗi cũng đúng.
2. **Đã soát** thì câu ẩn đi. Nếu sau đó sửa câu trong kho thì câu hiện lại, có nhãn "Đã đổi sau khi soát". Nút **Mở trong Sheet kho** mở đúng hàng. **File kho không bị ghi lần nào.**
3. Học sinh báo lỗi được ở những câu đã được xem đáp án, tối đa 10 lần một ngày. Ghi chú có ký tự lạ hiện nguyên văn, không chạy. Đặt `CHO_BAO_LOI = KHONG` thì liên kết biến mất. Máy chủ cũ (1.0.0, 1.8.0) không có tab và nút mới; các trang khác vẫn chạy bình thường.
4. **Một chỗ cần sửa (K-2):** trang Cài đặt không có hai dòng mới `TU_KHOA_CAN_SOAT` và `CHO_BAO_LOI`. Thầy chỉ sửa được trực tiếp trong Sheet. Sửa xong mà bấm "↻ Đọc lại kho" ngay thì cụm chữ mới chưa có tác dụng, phải đợi khoảng 1 phút.
5. Hai điểm nhỏ khác:
   - Kho có hàng nghìn câu gần như giống hệt nhau thì nhóm nghi trùng mất khoảng 15 giây (K-1).
   - Khi kho đã điền gần đủ đáp án, chỉ mục kho vượt 2 MB nên không được nhớ tạm (K-3). Lỗi này đã có từ bản 1.8.0.

## Kết quả theo tiêu chí
| Mã | Mô tả | Kết quả | Bằng chứng |
|---|---|---|---|
| TC-8.1 | Đủ 5 lý do loại; Phần IV không vào danh sách | **ĐẠT** | Node: kho riêng có `khongRoDang` ("không rõ dạng câu (Phần I/II/III)"), `khongDapAn` ("chưa có đáp án"), `dapAnSai` ("đáp án không đúng định dạng: \approx4,6"), `thieuPhuongAn` ("thiếu phương án / ý a–d"), `thieuNoiDung` ("thiếu nội dung"). Mỗi câu xuất hiện đúng 1 lần, đúng `chiTiet.loi`. Hai câu Phần IV (có và chưa có đáp án) không có trong danh sách. `dem.LOAI` khớp số câu. Danh sách không có `dapAn`/`loiGiai`. E2E: chip "Bị web loại" khớp máy chủ (`kt-01`) |
| TC-8.2 | Nghi trùng; 13 000 hàng < 10 giây | **ĐẠT** (kèm K-1) | Node: hai câu cùng bài, phần, đáp án, khác 2 cụm chữ → đúng 1 cặp ("giống 76 % …", ghi cả hai mã và hai số hàng). Cùng nội dung nhưng khác đáp án, khác bài, hoặc khác nội dung → không ghép. Không cặp nào lặp. **Hiệu năng:** kho 13 000 hàng văn bản tự sinh (từ vựng ~2 000 từ), có cặp trùng cài sẵn: 72 % chưa đáp án mất 0,26 s (1,0 s khi đệm trống), 10 % chưa đáp án mất 1,9 s. Tìm đủ 3/3 và 11/11 cặp. **Trường hợp xấu nhất** (`bigRows`: 13 000 câu gần giống hệt nhau): **15,0 s**, 1 000 cặp (bị cắt) → K-1. E2E: thẻ nghi trùng hiện hai câu cạnh nhau kèm % (`kt-02`) |
| TC-8.3 | Kết quả bất thường | **ĐẠT** | Node, 12 học sinh. X: 7 lượt `KetQua` + 5 lượt `KetQuaLuyenTap`, 1 đúng → có ("12 lượt, 8 % đúng, 58 % chọn D"). Chỉ tính `KetQua` thì X chỉ có 7 lượt, nên đây là bằng chứng lượt luyện tập được đếm. Khi mới có 5 lượt luyện tập thì X chưa vào nhóm. Y: 12 lượt, 8 em chọn A → có ("12 lượt, 33 % đúng, 67 % chọn A"). Z: 9 lượt, 0 đúng → không. W: 50 % đúng, sai rải → không. V: 16,7 % đúng, sai rải ≤ 33 % → không. E2E: "10 lượt, 0 % đúng, 100 % chọn A" (`kt-03`) |
| TC-8.4 | Ghi chú; cụm mới có hiệu lực sau Đọc lại kho; kho thiếu cột vẫn chạy | **KHÔNG ĐẠT** (một phần — K-2) | ĐẠT: "[CẦN GV KIỂM TRA]" trong lời giải, "thầy kiểm tra giúp" ở Ghi chú phân loại, "Chưa tách được phương án" → có. Kho không có cột "Ghi chú phân loại" → 5 nhóm vẫn chạy. Kho 13 000 hàng, Sheet chậm (20 s mỗi lần đọc vùng kho, đồng hồ giả): 2 lượt `tiepTuc`, lượt lâu nhất 281 s (< 6 phút), tìm được câu ở hàng 12 000. CHƯA ĐẠT: `adminSaveSettings {TU_KHOA_CAN_SOAT}` trả `ok` nhưng Sheet không đổi; trang Cài đặt không có dòng này. Sửa tay CaiDat rồi bấm "Đọc lại kho" ngay → cụm mới **chưa** có hiệu lực. Chỉ có hiệu lực khi đệm CaiDat (60 giây) đã hết |
| TC-8.5 | Đã soát/ẩn/hiện lại/không 2 hàng | **ĐẠT** | Node: Đã soát → ẩn, `dem` giảm 1. `hienDaSoat` → hiện với `DA_SOAT`. Đánh dấu 2 lần → 1 hàng `SoatCau` (người soát "mật khẩu quản trị", có chữ ký 8 ký tự). Sửa nội dung câu trong kho giả + Đọc lại kho → hiện lại với `DOI_SAU_SOAT`. `CAN_SUA` luôn hiện, kèm ghi chú. `''` xóa dấu. Ghi chú 800 ký tự bị từ chối ("tối đa 500"). Trạng thái lạ bị từ chối. "Đã soát cả hai" → cặp ẩn. E2E: bấm Đã soát → thẻ biến mất, chip 8 → 7; tick "Hiện cả câu đã soát" → thẻ có nhãn "Đã soát" (`kt-07`); "Cần sửa…" có ghi chú chứa `<i>` → hiện nguyên văn; "Đã soát cả hai" → 31 → 30 |
| TC-8.6 | Kho chỉ đọc | **ĐẠT** | Node: list 5 nhóm (có/không `hienDaSoat`, lọc lớp), mark 3 kiểu, báo lỗi, `adminBankList caLoi`, `adminBankToQuestions caLoi`, Đọc lại kho → `extWrites[kho] = 0`. Mọi ca khác của bài Node cũng khẳng định 0 lần ghi kho. E2E: `/__stats` cả phiên không có lần ghi trang "Kho câu hỏi" (chỉ `KetQua`, `BaoLoiCau`, `SoatCau`) |
| TC-8.7 | Liên kết Sheet kho | **ĐẠT** | Node: `bankMeta.link` có id kho và `gid` đúng `getSheetId()` của "Kho câu hỏi". 70 số `hang`/`hang2` (LOAI, TRUNG, GHI_CHU, `adminBankList`) khớp đúng hàng trong Sheet kho. 8 loại phản hồi học sinh (`startExam`, `submitExam`, `reportQuestion`, `myResults`, `publicConfig`, `notebook`, `bootstrap`) không có link/id kho. E2E: mọi nút "Mở trong Sheet kho" ở 5 nhóm (0 sai/74) có đúng id kho, `gid`, `range=A<hàng>` khớp số hàng máy chủ báo và `target=_blank`. Khung Xem đầy đủ cũng đúng. 21 phản hồi máy chủ của trang học sinh không có link/id kho, không có `maKho` |
| TC-8.8 | Ngân hàng: Tìm cả câu bị loại | **ĐẠT** | Node: không tick → không câu lỗi nào, 5 mã lỗi tìm không ra. Tick → mỗi mã tìm được, có `loi` + `lyDo`. Câu dùng được giống hệt khi không tick (65 câu; tick 79 câu). Lấy đề gốc (nguồn có câu lỗi), ma trận (5 seed), `adminBankToQuestions` (giỏ) không lấy câu lỗi. E2E: không tick → 0 câu. Tick → 1 câu, nhãn "Bị loại: không rõ dạng câu", không có "+ Giỏ", có "Mở trong Sheet kho" (`kt-08`). Bỏ tick → 20 câu, đều có nút Giỏ. Xem đầy đủ có "Hàng N trong Sheet kho" (`kt-09`) |
| TC-8.9 | Phân quyền | **ĐẠT** | Học sinh, không token, token giả gọi `adminReviewList`, `adminReviewMark`, `adminBankList caLoi`, `adminBankToQuestions caLoi` → "AUTH: …". Phản hồi từ chối không lộ dữ liệu, `SoatCau` không đổi |
| TC-8.10 | Tương thích | **ĐẠT** | Node: Code.gs 1.8.0 (fixture mới) không có `review`/`reportQ`, `adminReviewList` → "Không có chức năng". Sheet cũ (xóa `SoatCau`, `BaoLoiCau`, 2 dòng CaiDat): 5 nhóm chạy với từ khóa mặc định, `baoLoi` mặc định bật. Lần ghi đầu tự tạo hai trang tính đúng tiêu đề. `setup` chạy lại 2 lần không trùng dòng. E2E 1.0.0 và 1.8.0 (có kho): không có tab Soát câu, mở thẳng `#/soat-cau` thì báo "Cần cập nhật máy chủ (bước phát hành)…", không có ô "Tìm cả câu bị loại" (1.8.0 vẫn liệt kê 20 câu, Xem đầy đủ mở được), 6 tab khác mở được, trang kết quả học sinh không có "Báo lỗi câu này", 0 lỗi JS (`kt-compat-*`) |
| TC-8.11 | Học sinh báo lỗi | **ĐẠT** | Node: báo câu kho trong đề `NGAY` → ghi `BaoLoiCau` (khóa = mã kho). Em thứ hai báo → nhóm BAO_LOI "2 học sinh báo". Báo lại → `capNhat: true`, không thêm hàng. Câu gõ tay → khóa `examId#stt`. Báo lỗi bài luyện tập → nhận. Phản hồi chỉ `{ok, capNhat}`. Ghi chú `<img onerror>` lưu và trả nguyên văn. Đã soát → các báo lỗi `DA_XU_LY`, câu rời nhóm. Bị từ chối: đề `KHONG`, đề `SAU_HAN` đang mở (đóng đề thì báo được), stt không có trong bài, bài của em khác, mã bài không có, lý do lạ, lần thứ 11 trong ngày (em khác vẫn báo được), ghi chú > 300 ký tự. `CHO_BAO_LOI=KHONG` → `baoLoi:false`, "Giáo viên đang tắt chức năng báo lỗi câu.". E2E: 3/3 câu có liên kết, hộp có 4 lý do, gửi → "Cảm ơn em, thầy sẽ xem lại câu này." + "✓ Đã báo lỗi câu này". Đề không cho xem đáp án → 0 liên kết. Trang quản trị hiện ghi chú HTML nguyên văn, không thành thẻ, `window.__xss` không chạy. Dev-server `CHO_BAO_LOI=KHONG` → có lời giải nhưng 0 liên kết |
| TC-8.12 | Ảnh 1280/390, sáng/tối, mỗi nhóm ≥ 1 câu; không lỗi console | **ĐẠT** | E2E: 5 nhóm đều ≥ 1 thẻ (8 / 31 / 1 / 2 / 1), số trên chip khớp máy chủ, ≤ 50 thẻ/trang. Lọc Lớp 11 khớp máy chủ. ↻ Đọc lại kho chạy. Nhãn tab "Soát câu (41)" (xem G-1). Không tràn ngang ở 1280/390 sáng/tối (tab Soát câu, hộp báo lỗi, trang học sinh). **0 lỗi console/JS** ở máy chủ mới, 1.0.0, 1.8.0, `CHO_BAO_LOI=KHONG` |
| TC-8.13 (khuyến nghị) | Chỉ mục 13 000 hàng (v = 2) < 2 MB; trước/sau | **ĐẠT** với kho giống hiện nay · **KHÔNG ĐẠT** khi kho đủ đáp án (K-3, có từ 1.8.0) | Bảng số đo bên dưới |

### Số đo chỉ mục (TC-8.13)
Kho giả 13 000 hàng, đo các khóa đệm `bk_*` (chính) và `bkx_*` (phụ, `tom` của hàng lỗi). Để đo được kích thước thật khi vượt giới hạn, bài test nâng `BANK_INDEX_MAX_BYTES` lên rất lớn. Lần chạy với giới hạn 2 MB cho biết chỉ mục có được nhớ tạm hay không.

| Kho giả | 1.8.0 (v1) | 1.9.0 (v2) chính | 1.9.0 phụ | Nhớ tạm với giới hạn 2 MB |
|---|---|---|---|---|
| Văn bản tự sinh, 72 % chưa đáp án | 1,60 MB | 1,57 MB | 0,77 MB | có (cả hai bản) |
| Văn bản tự sinh, 10 % chưa đáp án | 2,78 MB | 2,77 MB | 0,11 MB | **không** (cả hai bản): mỗi lần mở danh sách đọc lại kho |
| `bigRows`, mọi câu có đáp án | 3,39 MB | 3,38 MB | 0,00 MB | **không** (cả hai bản) |

Kết quả khớp với số đo của người làm. Pha 8 không làm phần chính to lên.

### Ca ngoài TC (bảo mật)
- Phản hồi cho học sinh (Node: 8 action; E2E: 21 phản hồi) không có `dapAn`/`loiGiai` thừa, không có `maKho`, không có link hay id Sheet kho. Phản hồi `reportQuestion` chỉ có `{ok, capNhat}`.
- XSS: ghi chú báo lỗi (`<img src=x onerror=…><b>…</b>`) và ghi chú "Cần sửa" (`<i>…</i>`) hiện nguyên văn ở trang quản trị và trang học sinh; không tạo thẻ; mã không chạy.

## Bài kiểm thử
- `node tests/pha8-kiem-thu.test.js`: **19/22**. Ba ca chưa đạt:
  - "TC-8.2 (trường hợp xấu nhất)" — K-1.
  - "TC-8.4 (ngay)" — K-2.
  - "TC-8.13 (kho đã điền gần đủ đáp án)" — K-3, khuyến nghị.
- `NODE_PATH=$(npm root -g) LIBS_DIR=… node tests/pha8-kiem-thu.e2e.js all`: mọi mục **ĐẠT**, 69 kiểm tra; chạy máy chủ mới, `CHO_BAO_LOI=KHONG`, `SERVER_COMPAT=1.0.0` và `SERVER_COMPAT=1.8.0`.

### Test cũ
`backend` 13, `bank` 30, `pha7c-kiem-thu` 17/17, `importer` đạt, `pha8` (của người làm) 17. `tests/e2e.js` đạt ở máy chủ mới và ở `SERVER_COMPAT=1.0.0`. `scan-secrets` sạch. Không chạy `pha5.test.js` (TC-5.1 không đạt cả trên `main`).

## Lỗi và ghi nhận
| # | Mức | Mô tả | Cách tái hiện |
|---|---|---|---|
| K-1 | Nhẹ | Nhóm nghi trùng chậm khi kho có rất nhiều câu gần giống hệt nhau trong cùng (bài, phần, đáp án). Trên shim: 15 s với 13 000 hàng `bigRows`; kho có văn bản đa dạng chỉ 0,3–1,9 s. Apps Script chậm hơn Node, nhưng vẫn còn xa giới hạn 6 phút. Gợi ý: dừng so sánh khi đã đủ 1 000 cặp, hoặc giới hạn kích thước nhóm | `tests/pha8-kiem-thu.test.js`, ca "TC-8.2 (hiệu năng, trường hợp xấu nhất)": `K.bigRows(13000)` → `adminReviewList {nhom:'TRUNG'}` |
| K-2 | Nhẹ (làm TC-8.4 chưa đạt) | `TU_KHOA_CAN_SOAT` và `CHO_BAO_LOI` không nằm trong `EDITABLE_SETTINGS` (Code.gs dòng 1375–1376). Hậu quả: trang Cài đặt không hiện hai dòng này; `adminSaveSettings` trả `ok` nhưng bỏ qua giá trị. Giáo viên chỉ sửa được trong Sheet. Khi đó "↻ Đọc lại kho" không xóa đệm CaiDat (`CACHE_SECONDS = 60`), nên cụm mới chưa có hiệu lực ngay như TC-8.4 yêu cầu. Gợi ý: thêm hai khóa vào `EDITABLE_SETTINGS` (lưu qua Cài đặt là đệm được làm mới), hoặc để Đọc lại kho đọc CaiDat thẳng từ Sheet | Mở tab Soát câu (nhóm Ghi chú) → sửa `TU_KHOA_CAN_SOAT` trong CaiDat, thêm "; XEM LẠI HÌNH VẼ" → bấm ↻ Đọc lại kho ngay → câu có lời giải "XEM LẠI HÌNH VẼ GỐC" chưa hiện (ca "TC-8.4 (ngay)"). E2E: trang Cài đặt không có hai khóa |
| K-3 | Nhẹ (khuyến nghị, có từ 1.8.0) | Khi kho đã điền gần đủ đáp án, phần chính của chỉ mục 13 000 hàng lên 2,8–3,4 MB, vượt 2 MB. Chỉ mục không được nhớ tạm, nên mỗi lần mở Ngân hàng/Soát câu phải đọc lại kho. Bản 1.8.0 cũng vậy; người làm đã ghi ở mục Rủi ro | Ca "TC-8.13 (kho đã điền gần đủ đáp án)" |
| G-1 | Ghi nhận | Nhãn tab chỉ thành "Soát câu (N)" sau khi mở tab Soát câu. Ngay sau đăng nhập, chờ 8 giây, nhãn vẫn chỉ là "Soát câu". Đặc tả §3 viết số hiện "trên nhãn tab" | E2E: đăng nhập quản trị, xem `#navReview` trước khi bấm |
| G-2 | Ghi nhận | Dấu "Đã soát" gắn theo mã câu, nên câu ẩn khỏi **mọi** nhóm. Ví dụ: soát một cặp nghi trùng thì câu đó cũng biến khỏi nhóm Kết quả bất thường, và báo lỗi của câu chuyển `DA_XU_LY`. Học sinh báo lỗi mới thì câu hiện lại; có thêm lượt làm sai mới thì câu **không** hiện lại. Điều này đúng với chữ của đặc tả | E2E vòng đầu: "Đã soát cả hai" ở nhóm Nghi trùng làm nhóm KQ và nhóm Báo lỗi về 0 |
| G-3 | Ghi nhận | Ghi chú dài hơn giới hạn bị từ chối hẳn ("Ghi chú tối đa 500/300 ký tự."), không bị cắt bớt. Ô nhập trên giao diện đã có `maxlength`, nên học sinh và giáo viên không gặp lỗi này | Node, ca TC-8.5 và ca từ chối của TC-8.11 |

Không có lỗi Nặng hay Vừa.

## Ảnh (`docs/bao-cao/anh/pha-8/`)
- `kt-01-soat-loai-1280-sang.png`, `kt-02-soat-trung-1280-sang.png`, `kt-03-soat-kq-1280-sang.png`, `kt-04-soat-ghichu-1280-sang.png`, `kt-05-soat-baoloi-1280-sang.png` — năm nhóm, mỗi nhóm có câu. Ảnh báo lỗi có ghi chú HTML hiện nguyên văn.
- `kt-02-soat-trung-{390-sang,390-toi,1280-toi}.png`, `kt-05-soat-baoloi-{390-sang,390-toi,1280-toi}.png` — tab Soát câu ở các khổ và chế độ còn lại.
- `kt-06-xem-day-du-{1280-sang,1280-toi,390-sang,390-toi}.png` — khung Xem đầy đủ có "Hàng N trong Sheet kho" và nút Mở trong Sheet kho.
- `kt-07-hien-ca-da-soat-1280-sang.png` — tick "Hiện cả câu đã soát", có nhãn Đã soát.
- `kt-08-ngan-hang-tim-cau-loi-1280-sang.png`, `kt-09-ngan-hang-xem-day-du-1280-sang.png` — Ngân hàng tìm câu bị loại; Xem đầy đủ.
- `kt-10-hs-bao-loi-{390-sang,390-toi,1280-sang,1280-toi}.png`, `kt-11-hs-cam-on-390-sang.png` — hộp báo lỗi của học sinh, lời cảm ơn.
- `kt-compat-100-{qt-1280,hs-390}.png`, `kt-compat-180-{qt-1280,hs-390}.png` — máy chủ cũ: không có tab, không có liên kết báo lỗi.

## Hạ tầng test đã sửa
- **Mới** `tests/fixtures/Code-1.8.0.gs` = `git show ca43daa:apps-script/Code.gs` (Code.gs 1.8.0 cuối cùng trước Pha 8), để chạy `SERVER_COMPAT=1.8.0` và bài Node TC-8.10.
- `tests/dev-server.js`, thêm hai biến môi trường, chỉ để kiểm thử, không đổi hành vi mặc định:
  - `COMPAT_BANK=1`: gắn kho giả cả khi dùng `SERVER_COMPAT`, vì bản 1.8.0 đã có Ngân hàng.
  - `SETTINGS_JSON='{"CHO_BAO_LOI":"KHONG"}'`: ghi thẳng các khóa vào CaiDat, như giáo viên sửa tay. Cần biến này vì `adminSaveSettings` không lưu được khóa `CHO_BAO_LOI` (xem K-2).
- Không sửa `gas-shim.js`, `kho-gia.js`. Bài Node tự soạn thêm các hàng kho bằng `K.row`; kho 13 000 hàng văn bản tự sinh dùng bộ sinh số giả `mulberry32`.

## Cách chạy
```
node tests/pha8-kiem-thu.test.js
NODE_PATH=$(npm root -g) LIBS_DIR=<node_modules có katex, chart.js> node tests/pha8-kiem-thu.e2e.js [new|compat|all]
```
Cổng: 8790 (mới), 8791 (1.0.0), 8792 (1.8.0), 8794 (`CHO_BAO_LOI=KHONG`).

## Kết luận
**CHƯA ĐẠT**, vì TC-8.4 chưa đạt ở phần "cụm mới có hiệu lực sau Đọc lại kho" (K-2). Cách sửa nhỏ: thêm `TU_KHOA_CAN_SOAT` và `CHO_BAO_LOI` vào `EDITABLE_SETTINGS`, nâng `APP_VERSION`. Các TC bắt buộc còn lại đều **ĐẠT**: TC-8.1 → 8.3, 8.5 → 8.12. TC-8.13 (khuyến nghị) đạt với kho giống hiện nay; với kho đủ đáp án thì chưa đạt, nhưng lỗi đã có từ 1.8.0 (K-3). K-1 không chặn pha. Test cũ vẫn đạt.

## Vòng 2
Ngày 04/12/2026 · commit `f0bca00` ("Pha 8 vòng 2"), Code.gs vẫn 1.9.0 (chưa triển khai nên không tăng số). Đã chạy lại **toàn bộ** TC-8.1 → 8.13 (00-quy-trinh §2.3), thêm các ca cho phần đã sửa: K-2, R-1, R-3/R-4, R-5, G-1, G-3.

**Kết luận vòng 2: ĐẠT.** Mọi TC bắt buộc đạt; K-1, K-2, G-1, G-3 đã sửa. Chỉ còn TC-8.13 (khuyến nghị) chưa đạt với kho đủ đáp án (K-3, có từ 1.8.0, để pha sau). Có một ghi nhận mới (K-4, Nhẹ), không chặn pha.

| Mã | Vòng 2 | Bằng chứng |
|---|---|---|
| TC-8.1 | ĐẠT | Như vòng 1 (5 lý do, Phần IV không vào). **Thêm (R-3, R-4):** hàng thiếu mã câu → "thiếu mã câu", đúng số hàng; hai hàng cùng mã → cả hai vào nhóm với lý do "mã câu trùng ở hàng 82, 83"; đánh dấu soát mã trùng bị từ chối |
| TC-8.2 | **ĐẠT** (K-1 đã sửa) | Ghép đúng cặp như vòng 1. Kho tự sinh 13 000 hàng: 0,26 s / 1,6 s. **Trường hợp xấu nhất `bigRows`: 0,69 s** (vòng 1: 15 s), giữ 1 000 cặp |
| TC-8.3 | ĐẠT | Như vòng 1 (X 12 lượt / 8 % đúng; Y 67 % chọn A; Z, W, V không vào). **Thêm (R-5):** một em làm sai 12 lần → không vào (mỗi em chỉ tính lượt đầu); 12 em bỏ trống → không vào; 10 em sai ở lượt đầu, 2 em bỏ trống, lượt sau làm đúng → "10 lượt, 0 % đúng, 100 % chọn B" |
| TC-8.4 | **ĐẠT** (vòng 1: KHÔNG ĐẠT) | Node: `adminGetSettings` có hai khóa mới. Lưu `TU_KHOA_CAN_SOAT`, `CHO_BAO_LOI` qua `adminSaveSettings` → có hiệu lực **ngay**, không cần xóa đệm: cụm mới khớp, cụm bỏ đi thôi khớp, `baoLoi=false`. Sửa tay CaiDat rồi bấm Đọc lại kho → hiệu lực ngay (ca "TC-8.4 (ngay)" đạt). Sheet cũ chưa có dòng: lưu thì thêm đúng 1 dòng. E2E: trang Cài đặt có ô "Soát câu: cụm chữ cần giáo viên kiểm tra" và chọn Bật/Tắt "Báo lỗi câu này"; lưu → máy chủ nhận ngay; bật lại → có hiệu lực (`kt-12`). Kho thiếu cột, chia lượt: như vòng 1 |
| TC-8.5 | ĐẠT | Như vòng 1. **G-3:** ghi chú 800 ký tự giờ được **cắt còn 500** (không bị từ chối) |
| TC-8.6 | ĐẠT | Mọi ca Node (kể cả ca vòng 2) và cả phiên e2e: 0 lần ghi file kho |
| TC-8.7 | ĐẠT | Như vòng 1: 70 số hàng ở Node, mọi liên kết ở e2e đúng; phản hồi học sinh không có link/id kho |
| TC-8.8 | ĐẠT | Như vòng 1 |
| TC-8.9 | ĐẠT | Như vòng 1 |
| TC-8.10 | ĐẠT | Node (1.8.0, Sheet cũ) và e2e 1.0.0 / 1.8.0: như vòng 1, 0 lỗi JS |
| TC-8.11 | ĐẠT | Như vòng 1. Ghi chú 900 ký tự giờ cắt còn 300. **Thêm (R-1):** <br>• Câu gõ tay bị báo lỗi rồi bị xóa khỏi đề → Đã soát được, báo lỗi chuyển `DA_XU_LY` và rời nhóm BAO_LOI. <br>• Câu kho bị báo lỗi rồi bị xóa khỏi kho → `khongCo`, Đã soát được, rời nhóm. <br>• Xóa câu cuối đề → `go: true`. <br>• Mã lạ không có báo lỗi vẫn bị từ chối. <br>• E2E: thẻ hiện nhãn "Câu đã bị xóa khỏi đề (hoặc đề đã xóa)"; bấm Đã soát → chip 2 → 1 (`kt-13`) |
| TC-8.12 | ĐẠT | Ảnh 1280/390 sáng/tối chụp lại, mỗi nhóm ≥ 1 câu, không tràn ngang, 0 lỗi console. **G-1:** đăng nhập lại sau khi danh sách đã lập → nhãn tab "Soát câu (N)" hiện ngay |
| TC-8.13 (khuyến nghị) | ĐẠT (kho giống hiện nay) · KHÔNG ĐẠT (kho đủ đáp án, K-3, có từ 1.8.0) | Số đo không đổi so với vòng 1: 1,57 + 0,77 MB; khi kho đủ đáp án là 2,77 / 3,38 MB |

### Phát hiện, ghi nhận mới
| # | Mức | Mô tả | Cách tái hiện |
|---|---|---|---|
| K-4 | Nhẹ | Khóa báo lỗi của câu gõ tay là `examId#stt` (theo đặc tả §1, như Sổ tay). Khi giáo viên xóa một câu **ở giữa** đề, các câu sau dồn số. Hậu quả: báo lỗi cũ của "câu 2" hiện kèm nội dung của câu 3 cũ, không có nhãn "đã bị xóa". Nếu có em báo câu mang số mới thì báo lỗi bị gộp với báo lỗi cũ. Xóa câu **cuối** đề thì vẫn có nhãn đúng. Không lộ dữ liệu, không mất dữ liệu. Đề xuất (cho kiến trúc sư): lưu thêm tóm tắt hoặc chữ ký nội dung câu vào `BaoLoiCau` để nhận ra câu đã đổi | Ca "V2 R-1" (dòng `K-4:` trong log): đề 3 câu tay, báo câu 2, xóa câu 2 khỏi đề → mục `examId#2` có `tom` "Câu tay số 3" |
| G-4 | Ghi nhận | Số trên nhãn tab ngay sau đăng nhập lấy từ lần lập danh sách trước, nên có thể lệch 1–2 câu (thấy 39 trong khi mở tab ra 41) cho tới khi mở tab Soát câu | E2E vòng 2, khổ 390 sáng |
| G-5 | Ghi nhận | Mã câu trùng: Ngân hàng (không tick) vẫn liệt kê cả hai hàng như câu dùng được. Bản 1.8.0 cũng vậy; đặc tả không nói | Ca "V2 R-3/R-4" |
| — | — | Thông báo "Đã đọc lại kho" che một phần thẻ trong ảnh `kt-13` (chỉ ảnh hưởng ảnh chụp) | — |

### Bài kiểm thử vòng 2
- `node tests/pha8-kiem-thu.test.js`: **26/27**. Ca chưa đạt duy nhất là "TC-8.13 (kho đã điền gần đủ đáp án)", khuyến nghị, K-3. Thêm 5 ca vòng 2: K-2, R-1, R-5, R-3/R-4, G-1.
- `pha8-kiem-thu.e2e.js all`: mọi mục **ĐẠT**, 76 kiểm tra, ở máy chủ mới, `CHO_BAO_LOI=KHONG`, 1.0.0 và 1.8.0. Ở vòng 2, e2e kiểm thêm ô Cài đặt mới, báo lỗi của câu đã xóa, và nhãn tab sau đăng nhập.
- Test cũ: `backend` 13, `bank` 30, `pha7c-kiem-thu` 17/17, `importer`, `pha8` 21. `tests/e2e.js` ĐẠT ở máy chủ mới và 1.0.0. `scan-secrets` sạch.
- Ảnh chụp lại `kt-*`. Ảnh mới: `kt-12-cai-dat-soat-cau-1280-sang.png`, `kt-13-bao-loi-cau-da-xoa-1280-sang.png`.
- Hạ tầng test: không sửa thêm so với vòng 1.
