# Pha 19 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh `claude/epic-davinci-zozcvu`, commit `34f0358` (Code.gs **1.20.1**, sau soát code). Ngày kiểm 22/12/2026.
Đối chiếu: `docs/spec/pha-19-thu-thach.md`, cả mục 10 và 11. Mục tiêu dự án: M1, M3, M4, M5, M6, M7 theo đặc tả.
Em tự viết ca từ đặc tả, không chép ca của `tests/pha19.test.js`. Em chỉ đọc code để tra tên lệnh, tên cột và chỗ gây lỗi. Em không sửa code sản phẩm hay kiểm thử có sẵn, không commit.

File kiểm thử thêm:
- `tests/pha19-kiem-thu.test.js`: máy chủ, 39 ca (mã K19-…), khoảng 5 giây: `node tests/pha19-kiem-thu.test.js`.
- `tests/pha19-kiem-thu.e2e.js`: giao diện, 113 kiểm tra (mã G19-…), khoảng 40 giây, tự mở và tự tắt hai dev-server (cổng 8795, 8796):
  `NODE_PATH=$(npm root -g) KATEX_DIST=<…/katex/dist> node tests/pha19-kiem-thu.e2e.js [thư mục ảnh]`.

Ca trượt vì lỗi sản phẩm được **để trượt** (mặc định thoát mã 1). `GHI_NHAN=1` thì ca có mã KT-… chỉ in ra. Sửa xong lỗi, ca tự thành ✓.

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT. 0 lỗi Nặng, 0 lỗi Vừa, 7 lỗi Nhẹ.** Không lỗi nào làm mất XP, thưởng hai lần, mất phần góp hay lộ số của bạn.
- **Đáng sửa trước:** KT-6 (con số lớn của lớp màu cam trên nền trắng khó đọc) và KT-7 (em nhận thưởng hai thử thách cùng lúc thì chỉ được báo một).
- **Thầy cần quyết:** KT-2, thầy hạ mốc giữa chừng thì con số tổng của lớp có thể **tụt xuống**.
- Các phần chính chạy đúng ở ca biên:
  - **Tháng:** 21 ngày rải rác, học thật từng ngày, nhận đúng +20 / +30 / +50 và một tem. Nộp 23:59 ngày 31/12 tính tháng 12. Mở bài trước giao thừa, nộp sau nửa đêm thì tính tháng 1. Tháng 2 nghỉ Tết 10 ngày: mục tiêu 14.
  - **Lớp 40 em, mô phỏng cả tháng bằng bài làm thật:** tổng, số bạn đã góp, ngày đạt và danh sách được thưởng khớp mô hình tính riêng. Tổng XP bằng tổng nhật ký ở cả 40 em.
  - **Hai em nộp cùng lúc** đúng lúc lớp sắp đạt: đủ số của cả hai, chỉ một em thấy "vừa đạt", mỗi em thưởng một lần.
  - **Sổ tay:** số góp bằng đúng số câu đổi màu. Trên giao diện thật, sửa câu xong thì tổng của lớp tăng ngay ở trang kết quả, trang chủ và máy của bạn.
  - **Khóa, chuyển lớp, mở thử thách mới khi cũ đã đạt, hết hạn, kết thúc sớm:** đúng đặc tả.
  - **Tương thích:** Sheet dựng bằng bản 1.19.5 chạy được cả trước và sau `setup`; `setup` hai lần không nhân đôi gì. Máy chủ 1.8.0 không hiện gì mới.
- **Hồi quy:** không bộ kiểm thử máy chủ nào hỏng vì Pha 19.

## 1. Bộ kiểm thử đã chạy
| Lệnh | Kết quả |
|---|---|
| `node tests/pha19-kiem-thu.test.js` (mới) | 39 ca: **37 đạt, 2 trượt** (KT-3, KT-7) |
| `node tests/pha19-kiem-thu.e2e.js` (mới) | 113 kiểm tra: **104 đạt, 9 trượt** (KT-1, KT-4 ba chỗ, KT-5 hai chỗ, KT-6 ba chỗ); không lỗi console |
| `node tests/pha19.test.js` (người làm) | 23/23 |
| `node tests/pha19.e2e.js` (người làm) | 43/43 |
| 44 bộ `*.test.js` còn lại (ba bộ cần `LIBS_DIR`) | chỉ trượt TC-5.1 (hai bộ Pha 5) và TC-8.13 (Pha 8); chạy lại ở bản 1.19.5 (trước Pha 19) cũng trượt đúng các ca này |
| `node tests/scan-secrets.js` | sạch |

Phần lớn ca máy chủ chạy lặp 25 lần, kết quả như nhau. Em cố ý làm hỏng Code.gs theo 6 kiểu (bỏ trần mỗi em, bỏ dấu đã nhận, hạn 15 ngày, đếm cả sau hạn, cộng dư XP, bỏ sót một em); bộ máy chủ báo trượt ở cả 6.

## 2. Lỗi tìm thấy
| Mã | Mức | Bước tái hiện | Mong đợi | Thực tế | Chỗ gây lỗi | Ca |
|---|---|---|---|---|---|---|
| **KT-6** | Nhẹ | Mở Thành tích → Thử thách ở nền sáng, xem số tổng của lớp (ví dụ "11 / 20 câu") | Chữ to có tương phản từ 3:1 | **2,15:1**, màu cam `#f59e0b` trên trắng. Nền tối thì đạt | `style.css` `.gm-tc-so` dùng `--accent` | G19-3, 4, 7 |
| **KT-7** | Nhẹ | Lớp đạt thử thách 1. Thầy mở thử thách 2, lớp lại đạt. Em góp đủ cả hai nhưng vắng mặt, trong 14 ngày mới mở web | Báo cả hai lần thưởng, kèm lời hứa của từng cái | XP đúng +100, nhưng chỉ báo thử thách 2, "+50 XP". Em không biết 50 XP kia từ đâu, không thấy lời hứa thứ nhất | `Code.gs` `tcTrangChu_`: `out.moiNhan = got.nhan[0]` | K19-B13 |
| **KT-2** | Nhẹ, thầy quyết | Lớp 10 em, mốc 100; một em góp 40, một em góp 10 (tổng 50). Thầy hạ mốc còn 50 | Đặc tả chưa nói. Thầy dễ nghĩ 50/50 là đạt | Hiện **30/50**, chưa đạt: trần mỗi em tính lại theo mốc mới (40 → 20). Phần trăm không giảm (50% → 60%), nhưng học sinh thấy số tổng tụt từ 50 xuống 30 | Đúng công thức §3; trang sửa không báo trước | K19-D4 (đạt theo công thức) |
| **KT-1** | Nhẹ | Lớp đạt, em xem khung chúc mừng trên điện thoại rồi đăng nhập ở máy khác | Khung hiện một lần (§6, màn 4) | Khung hiện lại, vẫn ghi "+50 XP". XP không cộng thêm | `app.js` `tcPopup` ghi "đã xem" ở `localStorage` | G19-5 |
| **KT-3** | Nhẹ, hiếm | Trên Google Sheet, đổi định dạng cột "Đạt lúc" của trang `ThuThach` sang Ngày giờ khi còn em chưa nhận | Em góp đủ vẫn được thưởng | Lớp ghi "đã đạt" nhưng không em nào nhận được nữa, không có báo lỗi. Mặc định cột là văn bản nên bình thường không gặp. Hai cột "Từ ngày", "Đến ngày" thì vẫn chạy | `cell_` trả dạng ISO, `chuoiNgay_` không hiểu nên `dat` rỗng | K19-E3b |
| **KT-4** | Nhẹ | Trang thầy trên điện thoại 390 px | Vùng chạm 44 px (§11 chỉ ghi cho dòng trang chủ học sinh, chỗ đó đạt) | Link thử thách trong bảng cao 16–37 px; "Sửa mốc, ngày" và "Kết thúc sớm" 34 px, nằm sát nhau; ô chọn lớp 42 px | `admin.js` `viewThuThachGv`, `tcXem` | G19-2, 6 |
| **KT-5** | Nhẹ | Dùng trình đọc màn hình | Biết ô nào là hôm nay; nhóm "Cả lớp cùng" có tên | Ô hôm nay chỉ khác ở viền màu, đọc là "20". Ba lựa chọn loại không có tên nhóm | `app.js` `renderTcTab`; `admin.js` `tcForm` | G19-1, 2 |

Gợi ý sửa:
- KT-6: dùng màu chữ thường hoặc `--primary` cho con số, giữ cam ở thanh tiến độ.
- KT-7: trả cả danh sách `moiNhan`, khung ghi "+100 XP" và hai lời hứa, hoặc hiện lần lượt.
- KT-2: ở trang sửa, ghi trước "Với mốc này tổng của lớp là 30".

## 3. Bảng ca
### Máy chủ (`tests/pha19-kiem-thu.test.js`)
| Mã | Mô tả | Kết quả |
|---|---|---|
| K19-A1 | (TC-19.1) 21 ngày học rải rác, không liền nhau, học thật từng ngày: +20 ở ngày 7, +30 ở 14, +50 và tem ở 21; mở web thêm không cộng nữa | Đạt |
| K19-A2 | giao thừa: nộp 23:59 ngày 31/12 vào tháng 12 (đủ 21, có tem 12); mở bài 23:50, nộp 00:01 ngày 01/01 là ngày học đầu của tháng 1 | Đạt |
| K19-A3 | (TC-19.2) mục tiêu: 28 / 29 / 30 / 31 ngày là 21; tháng 2 nghỉ 4 ngày là 18 (6 / 12 / 18), nghỉ 10 ngày Tết là 14 (5 / 10 / 14); khoảng nghỉ vắt qua hai tháng chỉ tính phần trong tháng | Đạt |
| K19-A4 | mở web, bài bỏ trống, bài nộp vội: không thành ngày học; học trong ngày nghỉ chung vẫn tính là một ngày học | Đạt |
| K19-A5 | thẻ giữ lửa bù ngày lỡ (dùng thật): ngày dùng thẻ không thành ngày học của tháng | Đạt |
| K19-A6 | thầy thêm rồi bỏ ngày nghỉ giữa tháng: mốc đã nhận không nhận lại, không mất; tem đã có không thu; đúng 3 dòng nhật ký | Đạt |
| K19-A7 | huy hiệu: tem thứ nhất mở "Tem đầu tiên", ba tem ở ba tháng không liền mở "Ba tháng bền bỉ"; tem giữ hết, mốc tháng chỉ giữ 3 tháng; huy hiệu không cộng XP | Đạt |
| K19-A8 | XP mốc tháng nằm ngoài trần ngày, không làm hụt XP làm bài cùng ngày | Đạt |
| K19-A9 | đề thi thầy giao cũng tính ngày học tháng và bài nghiêm túc; lượt 3 cùng đề (hết lượt XP) là ngày học nhưng không là "bài nghiêm túc" | Đạt |
| K19-B1 | (TC-19.3, 19.4) lớp 40 em, mô phỏng cả tháng bằng bài làm thật: tổng, số bạn, ngày đạt, người được thưởng khớp mô hình tính tay; XP = nhật ký ở từng em | Đạt |
| K19-B2 | trần và phần tối thiểu theo công thức ⌈4 × mốc / sĩ số⌉, ⌈mốc / sĩ số / 2⌉; em vượt trần vẫn thấy đủ số của mình | Đạt |
| K19-B3 | chỉ đếm từ lúc mở; bài sơ sài, bài đúng dưới 1/3 không góp; loại NGÀY mỗi ngày một lần kể cả lúc 23:59 và 00:01 | Đạt |
| K19-B4 | (TC-19.4) hai em nộp cùng lúc (em B chen vào lúc em A chờ khóa), không xóa đệm: đủ số cả hai, chỉ một lần "vừa đạt", mỗi em thưởng một lần | Đạt |
| K19-B5 | đệm 60 giây: em khác nộp bài qua máy chủ rồi thì em mở trang ngay sau đó (không xóa đệm) thấy tổng mới; thầy sửa mốc thì thấy mốc mới | Đạt |
| K19-B6 | (TC-19.5) thưởng một lần dù gọi dồn: nộp lại cùng lượt 3 lần, xpMe, bootstrap, thuThach, mở hai máy cùng lúc; tổng XP = nhật ký | Đạt |
| K19-B7 | đạt lúc 23:59 ngày cuối: tính; ngày hôm sau nộp thì không còn đếm. Chưa đạt thì hết hạn: không thưởng, không trừ, còn thấy phần đã góp | Đạt |
| K19-B8 | hạn nhận 14 ngày: đạt 20/01 lúc 23:50, em nhận 03/02 lúc 23:59 được, em khác 04/02 lúc 00:01 thì hết | Đạt |
| K19-B9 | đạt rồi vẫn đếm tới ngày kết thúc: em góp thiếu làm thêm thì nhận; em chưa góp gì cũng nhận được khi góp đủ; ai đã nhận không nhận nữa | Đạt |
| K19-B10 | em bị khóa: rời tổng, sĩ số, số bạn; mở khóa thì về lại đủ; bị khóa lúc lớp đạt, mở khóa trong 14 ngày thì vẫn nhận | Đạt |
| K19-B11 | em chuyển lớp: phần góp cũ không sang lớp mới, góp mới vào lớp mới; đã góp đủ thì nhận khi lớp cũ đạt; quay lại lớp cũ thì phần cũ còn | Đạt |
| K19-B12 | mở thử thách mới khi cái cũ đã đạt mà chưa hết hạn: trang chủ hiện cái mới; em góp thiếu ở cái cũ vẫn kịp nhận; hai cái không lẫn số | Đạt |
| K19-B13 | em vắng mặt lúc hai thử thách liên tiếp cùng đạt, mở web một lần nhận cả hai: XP đủ 2 lần +50 và em được báo cả hai (kèm lời hứa của từng cái) | **Trượt: KT-7** |
| K19-C1 | loại CÂU SỬA qua Sổ tay thật: số góp = số câu đổi màu lên trong Sổ tay (đỏ → vàng → xanh); làm sai lại không góp; bạn cùng lớp thấy tổng tăng | Đạt |
| K19-C2 | nước rút: đề thi thử làm nghiêm túc góp đúng 1 bài và 1 ngày học, cùng ô kết quả thi thử; nộp vội không góp; trang chủ có cả hai phần | Đạt |
| K19-C3 | cùng một bài: mục tiêu tuần của nhóm, mốc tháng và lớp đạt mốc → ba khoản riêng, không cái nào mất, tổng XP khớp; bộ đếm nhóm và lớp bằng nhau | Đạt |
| K19-C4 | đếm theo giới hạn mỗi ngày đã có: bài luyện thứ 6 trong ngày (hết lượt XP) không góp; hôm sau góp tiếp | Đạt |
| K19-D1 | (TC-19.6) mở sai dữ liệu bị từ chối, không ghi dòng; biên đúng: 7 và 31 ngày, mốc 10 và 5000, lời hứa 120 ký tự; ngày 29/02 năm thường bị từ chối | Đạt |
| K19-D2 | thầy bấm mở hai lần cùng lúc cho một lớp: chỉ một thử thách được mở | Đạt |
| K19-D3 | sửa khi chưa đạt: mốc, ngày, lời hứa; loại chỉ đổi khi tổng 0; đã đạt / đã kết thúc thì không sửa được; kết thúc sớm: em không thấy, không thưởng, góp tiếp không đếm | Đạt |
| K19-D4 | hạ mốc: trần và phần tối thiểu tính lại theo mốc mới, phần trăm không bao giờ giảm, tổng mới đủ mốc thì đạt ngay và thưởng đúng một lần (xem KT-2: con số tổng có thể tụt) | Đạt |
| K19-D5 | quyền: học sinh, người chưa đăng nhập, mã phiên sửa tay đều không gọi được lệnh của thầy, kể cả gửi kèm vai trò; không có gì bị đổi | Đạt |
| K19-D6 | học sinh không nhận tên, mã hay số riêng của bạn ở mọi lệnh có thử thách; thầy thì thấy đủ từng em | Đạt |
| K19-E1 | (TC-19.7) Sheet dựng bằng Code.gs 1.19.5 có bài và XP: trước setup vẫn nộp được và không mất XP; setup hai lần không nhân đôi trang, cột, cài đặt, không đặt lại giá trị thầy đã sửa | Đạt |
| K19-E2 | (TC-19.7) lớp không có thử thách: nộp bài luyện đọc / ghi như bản 1.19.5, chỉ thêm một lần đọc trang ThuThach; mở trang chủ cũng vậy, không ghi | Đạt |
| K19-E3 | ngày trong trang ThuThach bị Google Sheet đổi thành kiểu Ngày, số thành chữ: vẫn đếm, vẫn đạt | Đạt |
| K19-E3b | ô "Đạt lúc" thành kiểu Ngày giờ (thầy định dạng lại cột): lớp đã đạt, em góp đủ vẫn được thưởng | **Trượt: KT-3** |
| K19-E4 | phần thử thách lỗi hoàn toàn (đọc trang ThuThach báo lỗi): bài vẫn nộp, XP và mốc tháng vẫn ghi, trang chủ vẫn mở | Đạt |
| K19-E5 | công tắc: tắt CHO_THU_THACH hoặc CHO_THANH_TICH thì không hiện, không đếm, thầy không mở được; bật lại thì số cũ còn nguyên | Đạt |
| K19-E6 | giữ dữ liệu gọn: qua 8 thử thách chỉ giữ 6 gần nhất, cái đang chạy không bị xóa; phiên bản 1.20.1, có tính năng thuThach; máy chủ 1.19.5 không có | Đạt |

### Giao diện (`tests/pha19-kiem-thu.e2e.js`)
Mỗi màn được soát ở 390 × 844, 360 × 740 và 1280 × 800: tràn ngang, chữ bị cắt, chữ hỏng, tương phản ở nền sáng và tối, vùng chạm ở hai cỡ điện thoại (không đo vùng chạm ở trang kết quả).

| Mã | Mô tả | Kết quả |
|---|---|---|
| G19-1 | Chưa có thử thách lớp: trang chủ không thêm gì; lịch tháng đúng thứ, 6/21 ngày, 3 mốc; không có chữ gây nản | Đạt; **trượt KT-5** |
| G19-2 | Màn 6 rỗng, màn 7: mốc gợi ý theo công thức, phím mũi tên đổi loại, nhập sai báo lỗi không mất chữ, bấm Mở 5 lần chỉ gửi 1 lệnh | Đạt; **trượt KT-4, KT-5** |
| G19-3 | Màn 1, 2, 3: một dòng trong thẻ nhân vật, mở được bằng phím Enter; sửa câu trong Sổ tay thật, số góp khớp số câu đổi màu; qua mốc 7 ngày; không có tên bạn | Đạt; **trượt KT-6** |
| G19-4 | Tên lớp 30 ký tự, lời hứa 120 ký tự không ngắt được, "4.999/5.000", thanh ghi 99% | Đạt; **trượt KT-6** |
| G19-5 | Màn 4: khung chúc mừng đủ chữ, là hộp thoại, Esc đóng, tải lại không hiện lại; bạn đủ phần nhận +50; bạn thiếu được mời góp thêm 1 câu | Đạt; **trượt KT-1** |
| G19-6 | Màn 6, 8: đang mở / đã xong, đủ sĩ số, xếp đúng, cộng từng em bằng tổng; sửa mốc, khóa loại | Đạt; **trượt KT-4** |
| G19-7 | Màn 5: hết hạn "đã đi được 65% đường", không trách; kết thúc sớm có hỏi lại, Esc thì thôi | Đạt; **trượt KT-6** |
| G19-8 | Đủ 21 ngày có tem; tháng 2 nghỉ Tết mốc 5 / 10 / 14; lúc nước rút dòng thử thách và thẻ Nước rút không chồng nhau; máy chủ báo bận có lời báo | Đạt |
| G19-9 | Máy chủ 1.8.0: học sinh và thầy không thấy gì mới, không gọi lệnh mới | Đạt |

## 4. Ghi nhận, chưa kiểm được
- **Giới hạn mỗi ngày có sẵn cũng áp cho phần góp:** tối đa 5 bài luyện và 20 câu sửa mỗi ngày, vì đếm cùng nguồn với XP. Từ bài luyện thứ 6 trong ngày, em không góp thêm và giao diện không nói vì sao. Đúng đặc tả, không tính là lỗi.
- Trang `ThuThach` không bao giờ có chữ HET: thử thách quá hạn vẫn ghi MO, máy tự hiểu là hết hạn. Thầy xem thẳng trên Sheet có thể thấy lạ.
- Chỉ kiểm trên máy chủ giả (`gas-shim`, `dev-server`). Chưa kiểm trên Google Apps Script và Google Sheet thật, độ trễ thật, 40 em nộp cùng một phút. Ca nộp cùng lúc là giả lập xen kẽ ở bước chờ khóa.
- Chỉ chạy Chromium; chưa thử Safari trên iPhone và trình đọc màn hình thật (chỉ kiểm thuộc tính).
- Chưa kiểm đề chung của nhóm (Pha 16) góp vào thử thách lớp, và thầy đổi tên cả lớp giữa chừng.
- Hồi quy giao diện chỉ chạy lại `pha19.e2e.js`; chưa chạy các bộ `*.e2e.js` của pha trước.

## 5. Sau khi sửa (người làm ghi, Code.gs 1.20.2)
Đã sửa cả 7: KT-1 (máy chủ nhớ em đã xem khung), KT-2 (trang sửa ghi trước "Với mốc này lớp đang có 30/50"; công thức giữ nguyên), KT-3, KT-4, KT-5, KT-6, KT-7 (khung báo đủ các thử thách kèm lời hứa).
Chạy lại không đổi kỳ vọng: máy chủ 39/39, giao diện 113/113.
