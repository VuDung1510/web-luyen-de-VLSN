# Pha 18 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh `claude/epic-davinci-zozcvu`, commit `47d9be3` (Code.gs **1.19.2**, sau soát code). Commit `5f3d110` sau đó chỉ đổi `docs/QUYET-DINH.md`.
Đối chiếu: `docs/spec/pha-18-nuoc-rut.md` (Q1–Q9 và "Chốt thêm sau soát code"). Mục tiêu dự án: M1–M7, theo đặc tả.
Em tự viết ca từ đặc tả, không chép ca của `tests/pha18.test.js`. Em chỉ đọc code để tra tên lệnh, tên cột và chỗ gây lỗi. Em không sửa code sản phẩm hay kiểm thử có sẵn, không commit.

File kiểm thử thêm:
- `tests/pha18-kiem-thu.test.js`: máy chủ, 45 ca (mã K-…). Ca "GHI NHẬN" vẫn kiểm đúng điều mong đợi, gặp lỗi thì in mã KT-… nhưng không làm hỏng bộ test; `STRICT=1` thì tính là trượt. Sửa xong lỗi, ca tự thành ✓. `TUA_NGAY=<số ngày>` để chạy như đang ở ngày khác trong năm.
- `tests/pha18-kiem-thu.e2e.js`: giao diện (mã G-…), 390 × 844 và 1280 × 800, có chế độ tối:
  `PORT=8798 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js`, `PORT=8799 SERVER_COMPAT=1.8.0 node tests/dev-server.js`, rồi
  `PORT=8798 COMPAT_PORT=8799 ADMIN_PW=<mật khẩu in ở log> node tests/pha18-kiem-thu.e2e.js [thư mục ảnh]`. PIN lấy từ `/__hs` lúc chạy.

Ảnh chụp: `anh/pha-18/kiem-thu/kt18-*.jpg` (19 ảnh).

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT, không có lỗi Nặng.** Có **2 lỗi Vừa** nên sửa trước khi dán (KT-1, KT-7) và **6 lỗi Nhẹ**.
- **KT-1 (Vừa):** bài thi thử "Chưa tính" đã giấu lời giải nhưng vẫn ghi từng câu "✓ Đúng / ✗ Sai". Em nộp vội 4 lần, mỗi lần 1 phút, lần lượt chọn A, B, C, D là biết hết đáp án Phần I và Phần II. Lượt sau làm 18 phút, máy ghi **8,5 điểm lượt đầu** dù em không biết làm câu nào.
- **KT-7 (Vừa):** trang kết quả thi thử chỉ hiện đủ **một lần** ngay sau khi nộp. Tải lại hoặc mở lại thì mất điểm 3 phần, "Bài mất điểm nhiều nhất", nhãn "Chưa tính" và nút Làm lại.
- Các phần chính chạy đúng ở ca biên:
  - Còn 31 ngày lúc 23:58 chưa bật, sang 00:02 thì bật. Tổng kết hiện đúng 1 ngày sau kỳ thi. Hai kỳ chồng nhau thì theo kỳ gần hơn. Dời ngày thi tới lui không mất điểm, không được đổi bài thêm.
  - Màu chương đúng ở 49,9% / 50% / 69,9% / 70%, và ở 9 / 10 câu.
  - 5 đề liền đủ 18/4/6 câu, không lặp câu nào, rải chương theo tỉ lệ kho. Kho thiếu từng phần vẫn ra đề và ghi rõ thiếu mấy câu.
  - Đúng 14/28 câu và đúng 1/3 thời gian thì tính là lượt đầu. Làm 13 câu, hoặc chưa đủ 1/3 thời gian, thì chưa tính.
  - Thầy bỏ câu khi có em đang làm: em đó không bị chấm câu bị bỏ, em vào sau nhận câu thay.
  - Sau bài "Chưa tính", em gọi mọi lệnh đọc (kết quả, Sổ tay, câu sai, đề khắc phục, hỏi nhóm, thống kê, lịch sử…) đều không thấy đáp án hay lời giải. Còn hai đường khác lộ ít hơn: KT-2 và KT-5.
  - Thưởng +25 cộng đúng một lần mỗi ngày. Điểm từng em ở bảng của thầy khớp điểm em thấy.
  - Nộp bài thường: số lần đọc và ghi Sheet bằng đúng bản trước Pha 18. Trang chủ chỉ đọc thêm trang `KyThi`.
  - Sheet Pha 17 có sẵn bài và XP nâng cấp lên giữ nguyên XP. Máy chủ cũ 1.8.0 không hiện gì mới, không lỗi.
- **Hồi quy:** không tính năng cũ nào hỏng vì Pha 18. Một bộ kiểm thử giao diện cũ (Pha 14) cần sửa con số từ 10 lên 11 bộ huy hiệu, vì Pha 18 thêm bộ "Về đích".
- **Thầy cần quyết:** KT-4 (kỳ thi trong tháng 7 có thể lặp câu qua mốc 01/07) và KT-2 (có ẩn đáp án câu thi thử ở Hỏi đáp nhóm với em chưa làm không).

## 1. Bộ kiểm thử đã chạy
| Lệnh | Kết quả |
|---|---|
| `node tests/pha18-kiem-thu.test.js` (mới) | 45 ca: 39 đạt, 0 trượt, 6 ghi nhận (KT-1 đến KT-6) |
| như trên, `TUA_NGAY` = 100, 150, 165, 175, 182, 190, 250, 400 | 39 đạt, 0 trượt, 6 ghi nhận ở mọi mốc |
| `node tests/pha18-kiem-thu.e2e.js` (mới, có máy chủ cũ) | 60 đạt, 0 trượt, 5 ghi nhận (KT-1, KT-3, KT-7 hai chỗ, KT-8); không lỗi JS |
| `node tests/pha18.test.js` (người làm) | 26/26 |
| `node tests/pha18.e2e.js` (người làm) | 37/37; chạy với máy chủ 1.8.0: đạt |
| `node tests/scan-secrets.js` | sạch |

## 2. Lỗi tìm thấy
| Mã | Mức | Kịch bản tái hiện | Mong đợi | Thực tế | Chỗ gây lỗi | Ca |
|---|---|---|---|---|---|---|
| **KT-1** | **Vừa** | Em mở đề thi thử, chọn A cho cả 18 câu Phần I, 1 phút sau nộp → "Chưa tính". Làm lại với B, C, D. Phần II đổi từng ý, xem số ý đúng. Lượt thứ 5 chọn theo kết quả đã dò, để 18 phút rồi nộp. | Bài chưa tính không cho biết câu nào đúng, câu nào sai | Dò được 18/18 đáp án Phần I và cả Phần II; lượt đầu = **8,5 điểm**, vào đường tiến bộ và bảng của thầy | `Code.gs` `buildPracticeView_` (3686): ẩn `dapAn`, `loiGiai` nhưng vẫn trả `correct`, `score`, `nCorrect`; nhãn ở `common.js:533` | K-D3, G-6 |
| **KT-7** | **Vừa** | Nộp đề thi thử, xem kết quả, tải lại trang (hoặc mở lại bài đó sau) | Vẫn có thẻ kết quả thi thử (đặc tả màn 4) | Mất cả thẻ: điểm 3 phần, so tuần trước, bài mất điểm, nhãn "Chưa tính", lối Làm lại; nút "← Nước rút" thành "← Luyện tập" | `thiThu` chỉ gắn lúc nộp (`Code.gs:3673`), `getResult` không trả; `app.js` `viewResult` cần `v.thiThu` | G-6, G-7 |
| KT-2 | Nhẹ | Bạn cùng nhóm đã nộp thi thử, hỏi nhóm một câu của đề. Em chưa làm đề tuần này mở câu hỏi đó. | "Lời giải chỉ hiện với em đã nộp" (đặc tả §4) | Em thấy đáp án và lời giải câu đó trước khi làm lượt đầu | `Code.gs` `hdView_` (8710) | K-D4 |
| KT-3 | Nhẹ | Em đã mở web, có nhiệm vụ "Đề thi thử tuần 1". Thầy xóa kỳ thi (hoặc dời ra ngoài 30 ngày) trong ngày. | Nhiệm vụ đổi về bộ thường, như khi tắt công tắc nước rút (G-19) | Nhiệm vụ còn nguyên; bấm "Làm đề" ra trang "Em chưa ở chế độ nước rút". Em không xong hết nhiệm vụ hôm đó được | `Code.gs` `nvEnsure_` (5637) chỉ xử lý khi tắt công tắc | K-A5, G-11 |
| KT-4 | Nhẹ, thầy quyết | Kỳ thi 20/07; so đề tuần cuối tháng 6 với đề tuần đầu tháng 7 | Các đề của cùng một kỳ không lặp câu | Sang 01/07 máy cho dùng lại mọi câu: kho nhỏ 62 câu (chưa dùng hết) lặp khoảng 10/28 câu, số cụ thể tùy lượt ghép | `Code.gs` `nrDaDung_` (9976): đúng luật "chỉ trong cùng năm học", nhưng đặc tả chưa nói kỳ vắt qua 01/07 | K-G7 |
| KT-5 | Nhẹ | Nhóm học tạo đề chung ở bài có câu nằm trong đề thi thử tuần này, kho còn nhiều câu khác | Để câu thi thử lấy sau cùng, như Đề nhanh (soát G-12) | Lần đo: 20/250 câu của đề chung là câu thi thử, có lời giải khi nộp. Đề nhanh: 0 câu | `Code.gs` `phChonNhanh_` (9064) chưa dùng `nrCauGiu_` | K-D6 |
| KT-6 | Nhẹ | Bài "Chưa tính" của tuần 1; sang tuần 2 em mở lại | Lời nhắc đúng với việc em làm được | Vẫn ghi "Lời giải hiện khi em làm lại đề này", nhưng đề tuần 1 không làm lại được nữa. Thật ra lời giải tự hiện sau 14 ngày | `Code.gs` `buildPracticeView_`, `nrGiuLoiGiai_` (10048) | K-D7 |
| KT-8 | Nhẹ | Em mở web buổi sáng (nhận nhiệm vụ thường), thầy khai kỳ thi cùng ngày | Dòng thưởng không ghi "nước rút" | Ghi "+15 XP **(nước rút)**" trong khi thưởng nước rút là +25. Số XP cộng vẫn đúng | `app.js` `nrHomeHtml` (2149): chữ "(nước rút)" ghi cứng | G-3 |

Gợi ý sửa KT-1: khi lời giải còn ẩn, trả về tổng điểm thôi; bỏ đúng/sai từng câu, bỏ thống kê theo phần / chủ đề và "Bài mất điểm nhiều nhất".

Ảnh: KT-1 `anh/pha-18/kiem-thu/kt18-g6-lo-dung-sai.jpg`; KT-7 trước / sau tải lại `anh/pha-18/kiem-thu/kt18-g6-chua-tinh.jpg`, `anh/pha-18/kiem-thu/kt18-g6-tai-lai-mat-the.jpg`; KT-3 `anh/pha-18/kiem-thu/kt18-g11-nhiem-vu-ket.jpg`, `anh/pha-18/kiem-thu/kt18-g11-nhiem-vu-ket-bam.jpg`.

## 3. Hồi quy
Chạy trên bản sao sạch của commit `47d9be3`, mỗi file giao diện một dev-server mới, cổng riêng. **Máy chủ:** 43 bộ, 1160 ca đạt, 3 trượt. **Giao diện:** 36 bộ, 35 đạt, 1 bộ trượt 1 kiểm tra (1598 kiểm tra in ra là đạt).

| Ca trượt | Ở `47d9be3` | Ở `9702e3c` (trước Pha 18) | Nhận định |
|---|---|---|---|
| pha5 TC-5.1, pha5-kiem-thu TC-5.1 (mã màu ngoài danh sách) | trượt | trượt | Có từ trước |
| pha8-kiem-thu TC-8.13 (cỡ chỉ mục) | trượt | trượt | Có từ trước |
| **pha14.e2e TC-14.21 "có 10 bộ sưu tập"** | trượt (11) | đạt (58/58) | **Do Pha 18**: thêm bộ "Về đích" đúng đặc tả. Không phải lỗi sản phẩm; cần sửa số trong `tests/pha14.e2e.js:194` |

TC-13.24, TC-14.22, TC-15.28 (phụ thuộc giờ) và TC-11.2 (lúc đạt lúc trượt) lần này không trượt.

| Bộ | Máy chủ (`*.test.js`) | Giao diện (`*.e2e.js`) |
|---|---|---|
| backend | 13 đạt | — |
| bang-gach | 13 đạt | đạt (bộ này không in số ca) |
| bank | 30 đạt | 20 đạt |
| cache | 17 đạt | — |
| common-cache | 5 đạt | — |
| docx | 32 đạt | 42 đạt |
| e2e | — | đạt (bộ này không in số ca) |
| importer | 2 đạt | — |
| pha1-kiem-thu | 29 đạt | 57 đạt |
| pha1-r1 | — | đạt (bộ này không in số ca) |
| pha2-kiem-thu | 31 đạt | 36 đạt |
| pha3-kiem-thu | 43 đạt | 70 đạt |
| pha4 | 22 đạt | 34 đạt |
| pha4-kiem-thu | 33 đạt | 32 đạt |
| pha5 | 10 đạt, **1 trượt** | 102 đạt |
| pha5-kiem-thu | 26 đạt, **1 trượt** | 177 đạt |
| pha6 | 10 đạt | — |
| pha6-kiem-thu | 106 đạt | 36 đạt |
| pha6b-hinh-kiem-thu | 30 đạt | 16 đạt |
| pha6b-kiem-thu | 97 đạt | 26 đạt |
| pha7 | 16 đạt | — |
| pha7a-kiem-thu | 28 đạt | 57 đạt |
| pha7b | 12 đạt | — |
| pha7b-kiem-thu | 16 đạt | 44 đạt |
| pha7c | 11 đạt | — |
| pha7c-kiem-thu | 17 đạt | 20 đạt |
| pha8 | 21 đạt | 27 đạt |
| pha8-kiem-thu | 26 đạt, **1 trượt** | 76 đạt |
| pha9 | 16 đạt | — |
| pha9-kiem-thu | 43 đạt | 64 đạt |
| pha10 | 25 đạt | 31 đạt |
| pha11 | 26 đạt | 35 đạt |
| pha12 | 24 đạt | 36 đạt |
| pha12-kiem-thu | 49 đạt | 66 đạt |
| pha13 | 24 đạt | 46 đạt |
| pha13-kiem-thu | 49 đạt | 41 đạt |
| pha14 | 18 đạt | 57 đạt, **1 trượt** |
| pha14-kiem-thu | 34 đạt | 55 đạt |
| pha15 | 13 đạt | 53 đạt |
| pha15-kiem-thu | 26 đạt | 34 đạt |
| pha16 | 18 đạt | 41 đạt |
| pha16-kiem-thu | 26 đạt | 32 đạt |
| pha17 | 12 đạt | 49 đạt |
| pha17-kiem-thu | 35 đạt | 47 đạt |
| pha18 | 26 đạt | 37 đạt |

## 4. Bảng ca
### Máy chủ (`tests/pha18-kiem-thu.test.js`)
| Mã | Mô tả | Kết quả |
|---|---|---|
| K-A1 | mốc nửa đêm: 23:58 ngày còn 31 chưa bật, 00:02 (còn 30) bật; hết ngày thi → tổng kết đúng 1 ngày rồi tắt | Đạt |
| K-A2 | hai kỳ chồng nhau cùng lớp: theo kỳ gần nhất; qua kỳ đầu chuyển sang kỳ sau, điểm đề thi thử đã làm vẫn còn | Đạt |
| K-A3 | kỳ của lớp khác, khối khác, kỳ tắt, kỳ đã qua: không ảnh hưởng em; em chuyển lớp thì theo kỳ của lớp mới | Đạt |
| K-A4 | dời ngày thi tới lui (25 → 45 → 5 → 25): bật / tắt đúng, không mất điểm, bài hôm nay và lượt đổi không được làm mới | Đạt |
| K-A5 | thầy xóa kỳ (hoặc dời ra ngoài 30 ngày) giữa ngày, em chưa làm việc nào: nhiệm vụ không được trỏ vào đề thi thử không vào được | **Ghi nhận KT-3** |
| K-A6 | khai kỳ sai dữ liệu bị từ chối, không ghi dòng; ngày nhuận đúng; học sinh không khai được | Đạt |
| K-A7 | ngày nghỉ chung: vẫn đếm ngược, không giao nhiệm vụ; ngày trước kỳ thi và ngày thi không giao | Đạt |
| K-B1 | ngưỡng 49,9 / 50 / 69,9 / 70 và 9 / 10 câu | Đạt |
| K-B2 | 21 ngày liền: mỗi ngày một bài có thật trong kho, không lặp chương hai ngày liền, chương đỏ dày hơn vàng, vàng dày hơn xanh | Đạt |
| K-B3 | đổi bài: đúng một lần, lần hai bị từ chối, hôm sau đổi lại được; nhiệm vụ Ôn bài đổi theo và làm bài mới thì xong, bài cũ thì không | Đạt |
| K-C1 | 5 đề liền: 18/4/6, không câu nào ra hai lần, chương rải theo tỉ lệ kho (3:2:1), hai em cùng đề | Đạt |
| K-C2 | kho thiếu từng phần: thiếu I, không có II, thiếu III → vẫn phát, ghi đúng số thiếu, chấm và chia phần đúng | Đạt |
| K-C3 | kho rỗng / khối không có câu: vẫn có thẻ đếm ngược, không giao nhiệm vụ thi thử, báo lỗi dễ hiểu, không ghi đề rỗng | Đạt |
| K-C4 | câu của đề Kiểm tra đang mở: không vào đề thi thử; thầy mở đề Kiểm tra SAU khi ghép thì câu đó bị rút khỏi lượt làm và lời giải ẩn | Đạt |
| K-C5 | thầy bỏ câu lúc A đang làm: A không bị chấm câu đó, B vào sau nhận đề đã thay; A nộp rồi thì thầy không bỏ được nữa; câu bỏ không quay lại các tuần sau | Đạt |
| K-C6 | ranh giới "làm đủ": 14/28 câu và đúng 1/3 thời gian là lượt đầu; 13 câu, hoặc thiếu 1 giây thì chưa tính | Đạt |
| K-C7 | lượt đầu đủ điểm thấp, làm lại 10 điểm: tiến bộ, điểm hiện tại, bảng thầy vẫn theo lượt đầu; lượt sau không thêm huy hiệu | Đạt |
| K-C8 | tuần cuối: còn 3 ngày vẫn ghép, còn 2 ngày thì không, em làm được đề tuần trước; mở đề tuần trước, nộp tuần sau vẫn vào đúng tuần | Đạt |
| K-C9 | em đang làm thì thầy tắt nước rút / xóa kỳ: vẫn nộp được, có điểm và lời giải; bật lại thì điểm hiện trên đường tiến bộ | Đạt |
| K-C10 | đề thi thử không vào điểm thật: Kết quả, Sổ điểm của thầy, thống kê và lịch sử đề thi của em không đổi | Đạt |
| K-C11 | hai em cùng khối mở trang lần đầu trong tuần đúng cùng lúc: chỉ một đề được ghép, hai em cùng đề | Đạt |
| K-D1 | lúc phát đề không có đáp án; sau bài "Chưa tính" không lệnh nào của em trả đáp án / lời giải; làm lại đủ thì hiện ở cả hai bài | Đạt |
| K-D2 | bài chưa tính, em không làm lại: lời giải ẩn 14 ngày, hết 14 ngày thì hiện; các bài chưa tính vẫn không vào Sổ tay | Đạt |
| K-D3 | bài "Chưa tính" không được cho em biết câu nào đúng / sai: nếu có thì nộp vội vài lượt là dò ra đáp án rồi lượt đầu 10 điểm | **Ghi nhận KT-1** |
| K-D4 | "Lời giải chỉ hiện với em đã nộp": bạn cùng nhóm hỏi câu của đề thi thử tuần này, em CHƯA làm mở câu hỏi không được thấy đáp án | **Ghi nhận KT-2** |
| K-D5 | dữ liệu bạn khác: không xem được bài, không nộp hộ bằng mã lượt của bạn, mã lượt không dùng lại; tham số lạ không đổi được em / lớp | Đạt |
| K-D6 | đề chung của nhóm (Pha 16) cũng để câu của đề thi thử tuần sau cùng như Đề nhanh, khi kho còn câu khác | **Ghi nhận KT-5** |
| K-D7 | bài "Chưa tính" của tuần trước: em không làm lại đề đó được nữa thì lời nhắc không được hứa "lời giải hiện khi em làm lại đề này" | **Ghi nhận KT-6** |
| K-E1 | +25 đúng một lần mỗi ngày: nộp lại cùng lượt, làm thêm đề, mở lại trang đều không cộng nữa; tổng XP khớp | Đạt |
| K-E2 | em làm yếu thật (đúng 4/28, 45 phút): lượt đầu, xong nhiệm vụ, không XP luyện tập; em nộp vội: không xong nhiệm vụ, không huy hiệu, không vào chuỗi ngày | Đạt |
| K-E3 | 14 ngày làm hết việc bằng đường làm bài thật: mở "Mười bốn ngày nước rút" đúng ngày thứ 14; mỗi ngày +25 | Đạt |
| K-E4 | Về đích: làm đủ mọi tuần thì mở vào ngày thi (không sớm hơn), thiếu một tuần hoặc một tuần "Chưa tính" thì không | Đạt |
| K-E5 | Lên một bậc: hơn đề trước đúng 1 điểm thì có, 0,75 điểm thì không | Đạt |
| K-E6 | làm qua nửa đêm, không mở trang chủ: tính lượt đầu; hôm sau không giao lại đề đã làm | Đạt |
| K-F1 | bảng thầy khớp từng em: điểm mỗi tuần = điểm em thấy; TB tuần, số em đã làm, tụt 2 tuần, chưa làm; em bị khóa / lớp khác không lẫn | Đạt |
| K-F2 | lớp chưa có kỳ, lớp lạ, chưa có đề nào: trả lời gọn, không lỗi | Đạt |
| K-F3 | bỏ tới khi kho hết câu thay: đề ngắn lại, ghi thiếu tăng, em vẫn làm và được 10 điểm | Đạt |
| K-G1 | nâng cấp từ Sheet Pha 17 thật (dựng bằng Code.gs cũ, có bài và XP): trước setup chạy như cũ, sau setup + khai kỳ thì có nước rút, XP giữ nguyên | Đạt |
| K-G2 | nộp bài thường (đề luyện, đề thi): số lần đọc / ghi từng trang bằng bản trước Pha 18, cả khi chưa khai kỳ lẫn khi đang nước rút | Đạt |
| K-G3 | em ngoài nước rút: trang chủ chỉ đọc thêm trang KyThi, không ghi gì thêm so với bản cũ; mở lại trong nước rút không ghi | Đạt |
| K-G4 | ô bị sửa hỏng tay: ThiThu.qids, ThanhTich.nuocRut, KyThi.ngày hỏng, hai dòng đề trùng → trang chủ và nộp bài không vỡ | Đạt |
| K-G5 | công tắc: tắt luyện tập → còn đếm ngược, không đề thi thử, không giao việc cần luyện tập; tắt nhiệm vụ / huy hiệu vẫn chạy; tắt Thành tích → không có gì | Đạt |
| K-G6 | năm học: hai đề tháng 6 không lặp nhau; kỳ thi năm học sau được dùng lại câu, câu thầy bỏ thì không | Đạt |
| K-G7 | một kỳ bắc qua 01/07 (thi 20/07): các đề của cùng kỳ không lặp câu của nhau | **Ghi nhận KT-4** |
| K-G8 | phiên bản, tính năng: có "nuocRut"; máy chủ cũ (bản 9702e3c) không trả nr | Đạt |

### Giao diện (`tests/pha18-kiem-thu.e2e.js`)
| Mã | Mô tả | Kết quả |
|---|---|---|
| G-1 | Chưa khai kỳ: trang chủ không có thẻ; gõ thẳng 4 địa chỉ `#/nuoc-rut…` báo rõ, có nút về | Đạt |
| G-2 | Thầy khai sai (thiếu tên, 31/02, thiếu lớp, 500 ngày): báo lỗi, không mất chữ; sửa, xóa, hủy xóa; tên có `<b>` không thành thẻ | Đạt |
| G-3 | Trang chủ, lộ trình 390 px; bấm Đổi bài 6 lần liền chỉ gửi 1 lệnh; nút ≥ 44 px | Đạt; **ghi nhận KT-8** |
| G-4 | Mất mạng lúc mở Nước rút: báo tiếng Việt; có mạng tải lại thì vào được | Đạt |
| G-5 | Bấm Bắt đầu 6 lần liền chỉ mở 1 lượt; tải lại giữa bài còn đủ câu đã chọn; về trang chủ có "Tiếp tục làm bài" | Đạt |
| G-6 | Nộp 6/28 câu: "Chưa tính", 28 câu ẩn đáp án, tải lại vẫn ẩn, trang Nước rút vẫn "chưa làm" | Đạt; **ghi nhận KT-1, KT-7** |
| G-7 | Làm lại đủ: thành lượt đầu, hiện lời giải, đường tiến bộ khớp điểm, nhiệm vụ gạch xong | Đạt; **ghi nhận KT-7** |
| G-8 | Chế độ tối, 4 trang ở 390 và 1280 px: không tràn; chữ trang Đường tiến bộ ≥ 4,5:1 | Đạt |
| G-9 | Thầy: bảng lớp khớp điểm em; đề đã có em làm thì không bỏ câu được | Đạt |
| G-10 | Ngày nghỉ: vẫn đếm ngày, không nhiệm vụ, vẫn vào được lộ trình | Đạt |
| G-11 | Thầy xóa kỳ lúc em đang làm: vẫn nộp được, có điểm và lời giải | Đạt; **ghi nhận KT-3** |
| G-12 | Mai thi, ngày thi, tổng kết, qua hai ngày thì hết thẻ | Đạt |
| G-13 | Máy chủ 1.8.0: 3 địa chỉ đều về trang chủ, không gọi lệnh mới | Đạt |

## 5. Ghi nhận, giới hạn
- Hai kỳ chồng nhau (ví dụ giữa kỳ rồi tốt nghiệp): qua kỳ đầu, trang chủ chuyển ngay sang kỳ sau nên em **không thấy thẻ tổng kết** của kỳ đầu. Đúng luật "theo kỳ gần nhất".
- Kiểm trên máy chủ giả (`gas-shim`, `dev-server`), chưa kiểm trên Google Apps Script và Google Sheet thật; độ trễ thật và nhiều em vào cùng lúc chưa đo được. Ca hai em cùng ghép đề (K-C11) là giả lập xen kẽ lượt chạy.
- Chỉ chạy trình duyệt Chromium; chưa thử Safari trên iPhone thật.
- Kho dùng để thử là câu tự soạn, nên chưa đánh giá chất lượng đề ghép từ kho thật.

## Kết quả sửa (người làm, 22/12/2026, Code.gs 1.19.3)
| Mã | Đã sửa thế nào |
|---|---|
| KT-1 | Bài "Chưa tính" mà còn làm lại được thì không trả điểm, số câu đúng, câu đúng / sai, thống kê, bài mất điểm, nhận xét. Lịch sử ghi "Chưa tính". Báo lỗi câu và khung "Em sai vì sao" cũng không mở cho bài đó. |
| KT-2 | Em chưa làm lượt đầu thì chưa mở được câu hỏi nhóm về câu của đề thi thử tuần này (đúng đặc tả §4). |
| KT-3 | Thầy xóa hoặc dời kỳ trong ngày, em chưa làm việc nào thì trang chủ chọn lại bộ nhiệm vụ thường. Em đã làm dở một việc thì giữ bộ cũ tới hết ngày. |
| KT-4 | Hai đề cách nhau không quá 60 ngày cũng không lặp câu, nên kỳ thi vắt qua 01/07 không lặp. |
| KT-5 | Đề chung của nhóm để câu của đề thi thử sau cùng, như Đề nhanh. |
| KT-6 | Sang tuần có đề mới thì bài chưa tính của tuần trước hiện điểm và lời giải (bỏ mốc 14 ngày). |
| KT-7 | Mở lại bài thi thử vẫn có thẻ kết quả 3 phần, so tuần trước, bài mất điểm. |
| KT-8 | Chữ "(nước rút)" chỉ hiện khi bộ nhiệm vụ đúng là bộ nước rút. |

Chạy lại: `pha18-kiem-thu.test` 45/45; `pha18-kiem-thu.e2e` 65/65; `pha18.test` 26/26; `pha18.e2e` 37/37. Ca K-D2 và 2 kiểm tra G-6 được chỉnh theo cách sửa KT-1, KT-6. TC-14.21 đổi thành 11 bộ huy hiệu.
Toàn bộ kiểm thử máy chủ chạy lại: chỉ còn TC-5.1 (hai bộ) và TC-8.13 trượt như trước Pha 18. Khi chạy nhiều bộ cùng lúc, ca A1 (`pha14-kiem-thu.test`) trượt 1 lần, chạy riêng 15 lần đều đạt.
