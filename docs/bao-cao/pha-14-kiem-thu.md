# Pha 14 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh hiện tại, commit `7d4e308` (Code.gs **1.15.1**, đã sửa theo soát G-1 → G-7). Em cũng chạy lại các ca máy chủ trên bản **1.15.0** (`e8474ae`) để biết ca nào bản 1.15.1 đã sửa.
Đối chiếu: `docs/spec/pha-14-huy-hieu.md` (Q1–Q8 thầy chốt theo đề xuất, TC-14.1 → TC-14.29), `docs/bao-cao/pha-14-soat.md`, `CLAUDE.md`.
Em viết kịch bản theo đặc tả trước. Em chỉ đọc code để tra tên lệnh, tên cột. Em không sửa code sản phẩm, không commit.

File kiểm thử thêm:
- `tests/pha14-kiem-thu.test.js`: máy chủ, 34 ca biên. Ca "GHI NHẬN" in ra lệch đặc tả nhưng không làm hỏng bộ test. Chạy bản khác: `CODE_PATH=<Code.gs> node tests/pha14-kiem-thu.test.js`.
- `tests/pha14-kiem-thu.e2e.js`: giao diện như học sinh thật, 54 kiểm tra (390×844 sáng/tối, 1280×800 sáng/tối, bàn phím, ô bấm, tương phản, giáo viên 390 px, công tắc tắt). Thêm 7 kiểm tra với `SERVER_COMPAT=1.8.0`.

Ảnh chụp (jpg): `docs/bao-cao/anh/pha-14/kiem-thu/` (20 ảnh, chụp trên 1.15.1).

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT có điều kiện.** Không có lỗi nghiêm trọng (K).
- Các luật chính chạy đúng ở ca biên:
  - "Bài nghiêm túc" đúng mốc: trả lời đúng 1/2 số câu và dùng đúng 1/3 giờ là nghiêm túc; ít hơn thì không.
  - Mười đề trong tay mở đúng ở bài thứ 10. Thi như thật: đề 39 phút không tính, bỏ trống 1 câu không tính.
  - Mốc điểm: đề 19 câu không tính; đề 20 câu đúng 7,0 điểm thì có Chạm mốc 7.
  - Chương: Đồng ở câu đúng thứ 20; Bạc ở đúng 70%; Vàng cần đủ 10 câu vận dụng.
  - Huy hiệu ẩn: Ngày số Pi theo giờ Việt Nam (23:59 ngày 13/3 không, 00:01 ngày 14/3 có); Người về từ cõi xa cần vắng đủ 7 ngày.
  - Tính lại từ bài cũ đúng với khi đếm trực tiếp (cùng bộ đếm, cùng huy hiệu). Không cộng XP. Khung "có sẵn" hiện một lần.
  - Trưng tối đa 3. Bạn trong nhóm chỉ thấy 3 huy hiệu em trưng.
  - % bạn cùng lớp chỉ là số, không có tên.
  - Thầy sửa tên / tắt huy hiệu ở trang HuyHieu: đúng, cả khi gõ "KHÔNG" có dấu. Tên mới của huy hiệu ẩn không lộ.
  - Tắt `CHO_HUY_HIEU`: em không thấy gì; huy hiệu vẫn ghi âm thầm; thầy vẫn xem được.
  - Nộp bài: số lần **ghi** Sheet bằng Pha 13, số lần đọc không tăng.
- Bản 1.15.1 đã sửa 3 điểm em cũng gặp: làm lại một đề để cày huy hiệu, ô Huy hiệu quá to, % ở lớp nhỏ.
- Còn **3 điểm nên sửa (N)**:
  - **N-KT1.** Bài **chưa nghiêm túc** vẫn mở vài huy hiệu (Đúng sai rạch ròi, Viên kim cương, Quả táo Newton, Hốt cả mẻ) và vẫn cộng bộ đếm câu Phần III, câu vận dụng.
  - **N-KT2.** Đổi loại lỗi của câu **đã khắc phục** trong Sổ tay rồi mở thẻ Huy hiệu là mở thêm huy hiệu khắc phục loại khác. 10 câu xanh có thể gom cả 5 huy hiệu Hiếm.
  - **N-KT3.** Ô Huy hiệu có một chương bị hỏng (`null`) thì thẻ Huy hiệu báo lỗi, bảng của thầy cũng lỗi, và em không mở thêm huy hiệu nào nữa. XP vẫn được cộng bình thường.
- Có **7 góp ý nhỏ (G)**. Xem bảng ở mục 4.

## 1. Bộ kiểm thử đã chạy
| Lệnh | 1.15.0 (`e8474ae`) | 1.15.1 (`7d4e308`) |
|---|---|---|
| `node tests/pha14-kiem-thu.test.js` (mới) | 34/34 đạt, 10 ghi nhận | 34/34 đạt, 7 ghi nhận |
| `tests/pha14-kiem-thu.e2e.js` (mới, `HS_MAU=20`) | 52/53 (G-KT9), 4 ghi nhận (có soát G-4) | 53/54 (G-KT9), 3 ghi nhận |
| `tests/pha14-kiem-thu.e2e.js`, `SERVER_COMPAT=1.8.0` | 7/7 | 7/7 |
| `node tests/pha14.test.js` | 17/17 | 18/18 |
| `tests/pha14.e2e.js` (`HS_MAU=20`) | 52/52 | 53/53 |
| `tests/pha14.e2e.js`, `tests/pha13.e2e.js` với `SERVER_COMPAT=1.8.0` | đạt | 1/1, 2/2 |
| `tests/pha13.e2e.js` (`HS_MAU=20`) | 46/46 | 46/46 |
| Các `tests/*.test.js` khác (backend, cache, importer, pha1…pha13, pha6-kiem-thu 106 có quét bí mật…) | đạt | đạt |
| `pha5-kiem-thu` 26/27 (TC-5.5), `pha8-kiem-thu` 26/27 (TC-8.13) | lỗi có từ trước | lỗi có từ trước |
| `docx.test.js`, `pha3-kiem-thu`, `pha6b-hinh-kiem-thu` | không chạy: cần `LIBS_DIR` | như trước |

Bản 1.15.0 chạy giao diện bằng một bản sao `git archive` trong thư mục tạm. Mỗi e2e chạy trên một dev-server mới, cổng riêng (8797–8824). Em đã tắt hết các server của em.

## 2. Bảng TC → kết quả
"KT" = `tests/pha14-kiem-thu.test.js`, "KTe" = `tests/pha14-kiem-thu.e2e.js`, "NL" = bộ của người làm.

| TC | Kết quả | Bằng chứng |
|---|---|---|
| TC-14.1 de1, chưa nghiêm túc, nộp lại | ĐẠT | NL; KT A1 (đúng mốc 1/2 câu và 1/3 giờ; 9/30 phút không tính) |
| TC-14.2 de10, thi10, that1, yen5, nhanh10 | ĐẠT | NL; KT A1 (de10 ở bài thứ 10), A2 (đề 39 phút, bỏ 1 câu, đúng 80% giờ) |
| TC-14.3 điểm | ĐẠT | NL; KT A3 (19 câu / 20 câu, mt1 khi mục tiêu = mức sàn, thấp hơn 0,25 thì không, on7 đứt) |
| TC-14.4 ba phần đề | ĐẠT (N-KT1) | KT A4 (3 câu Phần III / Phần II không mở; Phần II đúng 3/4 ý không mở p2a), B1, B2 |
| TC-14.5 Sổ tay | ĐẠT (N-KT2) | KT A5 (ghi chú 2 từ không đếm, 3 từ đếm), A5b |
| TC-14.6 Sạch lỗi ngoo | ĐẠT | NL |
| TC-14.7 chương | ĐẠT (G-KT1) | KT A6 (Đồng câu thứ 20, Bạc đúng 70%, Vàng câu VD thứ 10; bài chưa nghiêm túc / lượt 3 không đếm), A6b |
| TC-14.8 chuỗi, nhiệm vụ, nhóm, cấp | ĐẠT | KT A7 (c3/c7, thang20 ở ngày 20, cuoituan 3 tuần / 4 tuần), A8 (nv7 ở ngày thứ 7), A9 (nhl7 khi lửa nhóm lên 7 lúc em đang ở nhóm), A10 (cap3 đúng mốc XP) |
| TC-14.9 ẩn | ĐẠT | KT A11 (ghost 6 / 7 ngày vắng; pi, khaibut theo giờ VN), A12 (newton chỉ Phần III, "9.81" cũng nhận; phut89 còn đúng 2 phút không tính; tiachop đúng nửa giờ không tính), A13 (donggio, tamhanh bài thứ 8), A14 (hotme chỉ tính huy hiệu của bài) |
| TC-14.10 tính lại | ĐẠT | KT C1 (lần đầu là nộp bài: không đếm trùng bài vừa nộp; khung có sẵn hiện khi mở thẻ; không có XP huy hiệu; không vào "mới tuần này" của thầy), C2 (tính lại = đếm trực tiếp, chỉ trừ "Hốt cả mẻ" vốn không dựng lại được), C3 (chiTiet hỏng, đề đã xóa), C4 (40 đề khác nhau: 8 lần đọc, 59 ms) |
| TC-14.11 trang HuyHieu | ĐẠT (G-KT4, G-KT5) | KT F1 ("KHÔNG", "khong", tắt `CH_bac`, sửa tên huy hiệu ẩn không lộ, `toiDa` đúng), F2, F3 |
| TC-14.12 riêng tư | ĐẠT | KT D1, D2, E1, K1; KTe: thẻ nhóm không lộ huy hiệu không trưng; 1.15.1 không lộ mã huy hiệu ẩn trong HTML |
| TC-14.13 công tắc | ĐẠT | KT G1 (bật lại: chấm đỏ = 1); KTe OFF-1 (không chấm, gõ thẳng địa chỉ thì về Thành tích, nhóm không có huy hiệu) |
| TC-14.14 một lần ghi | ĐẠT | KT I1: so với Code 1.14.3 (Pha 13), cùng kịch bản: ghi 3 = 3, đọc 4 = 4 (có nhóm: 5 → 4) |
| TC-14.15 Sheet cũ | ĐẠT | NL |
| HH_NGAY_TET | ĐẠT (G-KT6) | KT H1 ("6/2/2027" nhận, "31/02/2027" từ chối, đổi ngày thì Xông đất theo ngày mới) |
| Dữ liệu hỏng cột huyHieu | KHÔNG ĐẠT 1 dạng (N-KT3) | KT J1: 13 dạng hỏng (`{`, `[]`, `null`, sai kiểu từng trường…) đều chạy; riêng chương `null` khi đã tính lại thì lỗi |
| TC-14.20 trang chủ, chấm đỏ | ĐẠT | KTe M-1, M-2, M-7 |
| TC-14.21–14.24 thẻ, bộ sưu tập, chương, ẩn | ĐẠT (G-KT9) | KTe: 10 bộ không tràn ở 390 px; ô huy hiệu ≥ 44 px; có `aria-label`; tối: tương phản chữ ≥ 4,5 |
| Bàn phím (hộp chi tiết) | ĐẠT (G-KT7) | KTe M-4: Enter mở hộp, Tab / Shift+Tab không ra khỏi hộp, Space bật trưng, Esc đóng và trả focus, bấm nền đóng |
| TC-14.25 trang kết quả | ĐẠT | KTe M-7: nộp bài thật → dòng 🏅, liên kết cao ≥ 44 px, bấm vào thì chấm mất |
| TC-14.26 lần đầu | ĐẠT | NL; KT C1; KTe M-8 |
| TC-14.27 nhóm | ĐẠT | KTe M-9 |
| TC-14.28 giáo viên | ĐẠT | NL; KTe GV-1, GV-2 (390 px không tràn) |
| TC-14.29 máy chủ cũ | ĐẠT | KTe compat 390 sáng, 1280 tối: không chấm, không thẻ, không lỗi JS |

## 3. Kiểm thử khám phá
- **Ca đã được bản 1.15.1 sửa** (em gặp trên 1.15.0, chạy lại trên 1.15.1 thì hết):
  - Làm lại **một** đề 20 câu 12 lần: lượt 3 → 12 vẫn mở Mười đề, Mười đề thi, Chạm mốc 7/8/9/10, Phong độ ổn định (trùng soát G-2).
  - 120 "chương" (từ cột Chủ đề): ô Huy hiệu 65 830 ký tự, quá 50 000 (trùng soát G-1). 1.15.1: 25 178 ký tự.
  - Lớp 3 em: "33% bạn cùng lớp đã có Chín phẩy" → đoán được người (trùng soát G-7). 1.15.1: lớp dưới 10 em không có %.
  - Mã huy hiệu ẩn chưa mở (`ghost`, `phut89`…) có trong HTML (trùng soát G-4). 1.15.1: mã giả.
- **Tương phản chế độ tối** đạt: tên huy hiệu chưa mở, chữ tiến độ, tiêu đề hộp chi tiết đều ≥ 4,5.
- **Ô bấm:** công tắc trưng 52×44 px (đúng). Khi đo ngay lúc hộp đang phóng to thì thấy 31×26 — đó là hiệu ứng, không phải lỗi.
- **Thanh thẻ Thành tích** (có từ Pha 10) cao 34 px. Không thuộc Pha 14, nhưng nay có 5 thẻ nên dễ bấm nhầm hơn.

## 4. Bảng phát hiện
Không có K. Mức: N = nên sửa trước khi gộp, G = góp ý nhỏ.

| Mã | Mức | Chỗ | Mô tả | Cách tái hiện | Đề xuất |
|---|---|---|---|---|---|
| N-KT1 | N | `Code.gs` `hhBai_`: khối đếm câu (`p2a`, `p3`, `vd`, `vdc`) và `newton`, `lien10`, `lodang` nằm ngoài điều kiện `b.serious` | Bài **chưa nghiêm túc** (trả lời 10/21 câu) vẫn mở Đúng sai rạch ròi, Viên kim cương đầu tiên, Quả táo của Newton, rồi Hốt cả mẻ; bộ đếm câu Phần III / vận dụng vẫn cộng. Em có thể chỉ làm vài câu dễ hoặc câu "9,8" rồi nộp ngay. Trái tinh thần "không khuyến khích bấm bừa" và luật "bài nghiêm túc" của Pha 10. | KT B1 (`tests/pha14-kiem-thu.test.js`, "GHI NHẬN N-KT1a"). Còn trên 1.15.1. | Bọc các phần đếm câu và huy hiệu theo bài trong `if (b.serious)`. Huy hiệu ẩn vui (newton, lien10, lodang) có thể giữ nếu thầy muốn — hỏi thầy. |
| N-KT2 | N | `Code.gs` `hhSoTayNb_` (`kp_<loại>` = số câu xanh có loại lỗi **hiện tại**, lấy max); `apiNotebookTag_` nhận cả câu đã xanh | Đặc tả §3: "loại lỗi lấy theo loại của câu **lúc khắc phục**". Em có 10 câu đã khắc phục loại "Nhớ nhầm công thức" → có kpct. Đổi 10 câu đó sang "Đọc sai đề" rồi mở thẻ → có thêm kpdd; đổi tiếp → kptt… Gom được cả 5 huy hiệu Hiếm bằng 10 câu. | KT A5b ("GHI NHẬN N-KT2"). Còn trên 1.15.1. | Lúc câu chuyển xanh (`xpForPractice_` / `xpMarkNotebook_`), ghi loại lỗi vào dấu đã thưởng của câu (ví dụ `xp.kl`), và đếm `kp_<loại>` theo dấu đó. Hoặc đếm cộng dồn một lần mỗi câu. |
| N-KT3 | N | `Code.gs` `hhKiem_` (`num_(c.d)` với `c = null`), `hhView_` (`h.ch[k].l`) | Ô Huy hiệu đã tính lại mà có một chương `null` (sửa tay trên Sheet, hoặc ô bị cắt): thẻ Huy hiệu báo "Có lỗi: Cannot read properties of null"; bảng của thầy (`adminHuyHieuEm`) cũng lỗi; mỗi lần nộp bài `hhXet_` lỗi nên em **không mở thêm huy hiệu nào nữa** (XP vẫn được cộng). Không tự hết. | KT J1 ("GHI NHẬN N-KT3"); KTe ảnh `06-mb-du-lieu-hong.jpg`. 12 dạng hỏng khác đều chạy. Còn trên 1.15.1. | Trong `hhParse_`, bỏ các chương không phải object (giống cách làm với `co`). |
| G-KT1 | G | `hhTiLeCh_` (`Math.round`) | Tỉ lệ thật 69,5% được làm tròn thành 70% → mở Bạc (cần "từ 70%"). Chỉ lệch ở mốc. | KT A6b. | So sánh trên tổng chưa làm tròn, hoặc chấp nhận và ghi vào đặc tả. |
| G-KT4 | G | `hhDanhMuc_` (mẫu tên Chương thiếu `{chuong}` thì dùng mặc định) | Thầy sửa `CH_dong` thành "Làm quen chương" (quên `{chuong}`): máy âm thầm dùng tên mặc định. Thầy tưởng mình sửa không ăn. | KT F2. | `kiemTraSauTrienKhai` nhắc "tên mẫu Chương cần có {chuong}". |
| G-KT5 | G | `hhAn_` (đếm cả huy hiệu ẩn thầy đã tắt) | Em có 10 huy hiệu ẩn, 1 cái thầy đã tắt (em không thấy) → vẫn mở Thợ săn kho báu, trong khi em chỉ thấy 9. | KT F3. | Chỉ đếm huy hiệu đang bật. Rất nhỏ. |
| G-KT6 | G | Cài đặt `HH_NGAY_TET` | Để trống ô Ngày Tết được nhận; máy quay về 06/02/2027 mãi, không nhắc thầy sang năm sửa. | KT H1. | `kiemTraSauTrienKhai` nhắc khi ngày Tết đã qua hơn 30 ngày. |
| G-KT7 | G | `assets/js/app.js` `hhDetail` (bật trưng thì vẽ lại trang) | Bật trưng trong hộp chi tiết rồi Esc: focus rơi về đầu trang (`body`), không về huy hiệu vừa bấm. Không bật trưng thì trả focus đúng. | KTe M-4 (ghi nhận). | Sau khi vẽ lại, đặt `back` = nút `[data-hh="<id>"]` mới. |
| G-KT9 | G | `assets/js/app.js` `renderHhMain` (nút "Chọn huy hiệu trưng" dùng `btn-sm`) | Nút "Chọn huy hiệu trưng" cao 34 px, dưới mức 44 px đặc tả §6 ghi. | KTe M-2 (kiểm tra không đạt duy nhất). | Bỏ `btn-sm` hoặc đặt `min-height: 44px`. |

Mã G-KT2, G-KT3, G-KT8 trong file test: G-KT2 không xảy ra (donggio đúng khung 30 phút); G-KT3 và G-KT8 đã được 1.15.1 sửa.

## 5. Kết luận
**ĐẠT có điều kiện.** Q1–Q8 và các ca TC-14.x đạt trên 1.15.1. Riêng tư đạt ở cả máy chủ và màn hình. Nộp bài không thêm lần ghi Sheet. Không hồi quy Pha 10–13 (pha13 e2e 46/46, các bộ test cũ đạt như trước).
Trước khi gộp nên sửa **N-KT1, N-KT2, N-KT3** (mỗi lỗi vài dòng trong `Code.gs`, tăng `APP_VERSION` 1.15.2) hoặc đưa vào báo cáo pha để thầy quyết. N-KT1 cần hỏi thầy: có giữ huy hiệu ẩn vui cho bài chưa nghiêm túc không. G-KT9 sửa một dòng CSS.

## Người làm đã sửa (15/12/2026, Code.gs 1.15.2)
| Mã | Đã làm |
|---|---|
| N-KT1 | Bài chưa nghiêm túc: không đếm, không mở huy hiệu nào (kể cả ẩn). |
| N-KT2 | Huy hiệu khắc phục theo loại lỗi: lấy loại lỗi lúc máy thấy câu lên xanh lần đầu; đổi loại sau đó không đếm thêm. |
| N-KT3 | `hhParse_` bỏ mục chương hỏng (null, số, mảng). |
| G-KT1 | So ngưỡng chương bằng tỉ lệ chưa làm tròn; màn hình làm tròn xuống (69,5% hiện 69%). |
| G-KT5 | Huy hiệu ẩn thầy đã tắt không tính vào "Thợ săn kho báu". |
| G-KT7 | Bật trưng rồi Esc: focus về huy hiệu vừa xem. |
| G-KT9 + M-2 | Nút "Chọn huy hiệu trưng" và thanh thẻ Thành tích cao 44 px. |
| G-KT4, G-KT6 | Giữ nguyên, ghi vào báo cáo cho thầy: sửa tên mẫu Chương nhớ giữ `{chuong}`; đầu mỗi năm học thầy sửa ô "Ngày mùng 1 Tết". |

Chạy lại: `pha14-kiem-thu.test` 34 ca đạt (còn 2 ghi nhận G-KT4, G-KT6), `pha14-kiem-thu.e2e` 55 kiểm tra đạt, 0 ghi nhận; `pha14.test` 18 ca, `pha14.e2e` 53, `pha13.e2e` 46 đều đạt.
