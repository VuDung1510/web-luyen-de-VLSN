# Rà soát toàn web 12/2026 — Khách hàng dùng thử (Minh, lớp 12)

Ngày: 23/12/2026 · Dùng thử: trên dev-server bằng tài khoản thử, điện thoại 390×844 là chính, có liếc máy tính 1280×800.
Trọng tâm: giao diện và lần đầu vào web.

**Mình thử ba cảnh**
- **Cảnh B — chính, giống trang thật hôm nay:** Luyện tập và Thành tích đều bật, 2 đề đang mở, kho luyện tập chỉ 10 câu, chưa khai kỳ thi, chưa mở thử thách lớp.
- **Cảnh A — chỉ để so sánh:** tắt cả Luyện tập và Thành tích.
- **Cảnh C — phụ:** như B, thêm một kỳ thi còn 19 ngày, một thử thách lớp và kho 600 câu.

Đề và tên học sinh đều là dữ liệu thử, không phải đề thật của thầy.

## Cảm nhận chung

Vào web là làm được đề, 3 chạm là tới câu 1. Màn đăng nhập gọn, màn làm bài dễ bấm, xem lại câu sai có lời giải ngay.
Nhưng nút xanh "Bắt đầu làm bài" bị đẩy xuống sát đáy màn hình. Trên nó là bạn đồng hành, XP, lửa, nhiệm vụ, 4 ô số toàn 0 rồi khung Luyện tập.
Bực nhất là vào Sổ tay, bấm nút xanh to nhất thì web báo "Chưa dựng được đề".
Mục Thành tích có 6 tab, chữ rất nhiều. Mình đọc một lần rồi thôi. Phần mình thích là Nhóm thì lại nằm trong đó.

## Chấm theo mục tiêu

| Mục tiêu | Điểm | Vì sao |
|---|---|---|
| M1 Làm đề tốt hơn | 4 | Làm bài gọn: đồng hồ, nháp, máy tính, danh sách câu. Có trừ vì nút bút che mất số câu đã làm (ảnh 10). |
| M2 Cải thiện điểm số | 3 | Xem câu sai và lời giải nhanh. Bước làm lại câu sai thì hay cụt (ảnh 14). |
| M3 Luyện đề thật, sửa lỗi nhanh | 3 | Từ lúc nộp tới lời giải câu sai: 3 chạm. Hai nút sửa lỗi trong Sổ tay không ra đề khi câu sai đến từ đề đang mở. |
| M4 Đánh giá đúng năng lực | 3 | Thống kê có biểu đồ và chỉ chương yếu, nhưng cả trang không có nút nào để ôn chương đó. |
| M5 Dễ dùng, không rối | 3 | Có biết bấm gì, nhưng phải đi tìm. Tắt Thành tích và Luyện tập (cảnh A) thì mục này được 4–5. |
| M6 Hứng thú, thói quen | 3 | Chuỗi ngày và nhóm có kéo mình lại. Quá nhiều thứ để đếm nên loãng: XP, cấp, lửa, thẻ, tem, huy hiệu, nền tên. |
| M7 Giai đoạn cao điểm | 3 | Cảnh C có "Ôn ngay" nằm giữa màn đầu, rất tốt. Kho 10 câu thì chưa đủ để ôn thật. |

Khớp: 7/7 mục tiêu.

## Phép thử 5 giây: nhìn màn đầu, có biết bấm gì không?

| Trạng thái trang chủ | Nút làm đề đầu tiên cách đỉnh | Từ ở màn đầu | Nút ở màn đầu | Kết quả |
|---|---|---|---|---|
| A – học sinh mới | 439 px | 120 | 6 | Biết ngay |
| **B – học sinh mới (trang thật)** | **750 px** | 128 | 10 | Biết, nhưng nút nằm sát đáy |
| B – đã dùng vài ngày | 747 px | 126 | 10 | Như trên |
| B – có bạn hẹn giờ học chung | 974 px | 130 | 11 | Nút **không có** ở màn đầu |
| C – có kỳ thi và thử thách | 1.185 px | 148 | 11 | Nút đề không có, nhưng có "Ôn ngay" ở 413 px |

Màn 844 px là lúc không tính thanh địa chỉ của trình duyệt. Mình chụp thử khổ thấp 664 px cho giống lúc mở trong trình duyệt: **nút "Bắt đầu làm bài" biến mất hẳn khỏi màn đầu** (ảnh 02). Chưa thử trên điện thoại thật.

Ở màn đầu cảnh B có 4 lối tranh nhau (ảnh 01):
- "Chọn bạn đồng hành →"
- "Làm đề →" ở dòng nhiệm vụ
- "Vào luyện →"
- "Bắt đầu làm bài"

"Làm đề →" dẫn vào đề khảo sát, còn thẻ đề đầu tiên lại là Đề mẫu. Mình không biết thầy muốn mình làm đề nào.

## Đếm chạm

| Việc | Số chạm | Chỗ phải dừng |
|---|---|---|
| Trang chủ → câu 1 | 3 (Bắt đầu, chọn mục tiêu, Bắt đầu) | 160 từ ở màn đầu trang vào đề, nút Bắt đầu nằm ở màn thứ hai. Không đặt mục tiêu thì bị chặn. |
| Như trên, đề Kiểm tra 20 câu khi đã có lỗi trong Sổ tay | 4 (thêm một ô phải tích) | 265 từ, nút Bắt đầu ở 1.433 px và **bị mờ** cho tới khi tích ô |
| Nộp → lời giải câu sai | 3 (Nộp, xác nhận, "Xem lời giải 7 câu chưa đúng") | Không |
| Trang chủ → đề nhanh | 3 | Nút "Làm đề nhanh" nằm ở màn thứ hai của Luyện tập |
| Trang chủ → Nhóm | 3 (☰, Thành tích, Nhóm) | Phải biết trước Nhóm nằm trong Thành tích |

Làm cả đề 28 câu là 6 chạm cộng số câu trả lời.

## Bảng đo từng màn (cảnh B, trừ khi ghi khác), nặng nhất trước

"Số màn" là chiều cao trang chia cho 844. Từ và nút toàn trang không tính đầu trang và chân trang; hai cột màn đầu thì có tính.

| Màn | Từ | Nút | Số màn | Từ màn đầu | Nút màn đầu |
|---|---|---|---|---|---|
| **Kết quả đề 28 câu, vừa nộp** | 2.298 | 99 | **20,6** | 129 | 9 |
| – riêng phần trước "Chi tiết bài làm" (đo khi mở lại) | 581 | 63 | 3,2 | | |
| Làm bài 28 câu | 1.020 | 145 | 12,7 | 107 | 13 |
| Kết quả đề nhanh 3 câu | 696 | 35 | 5,9 | 112 | 8 |
| Sổ tay, mở một câu sai | 572 | 36 | 3,7 | 138 | 15 |
| **Thành tích: Nhân vật** | 376 | 9 | 3,0 | 132 | 13 |
| Nước rút (cảnh C) | 366 | 3 | 2,5 | 137 | 6 |
| Sổ tay: Câu đã sai (15 câu) | 359 | 23 | 2,3 | 138 | 15 |
| Trang chủ, vài ngày, có kỳ thi và thử thách (cảnh C) | 323 | 14 | 2,9 | 148 | 11 |
| Thành tích: Nhóm, có hẹn giờ | 318 | 13 | 2,6 | 108 | 12 |
| Thành tích: Nhóm, chưa hẹn | 283 | 13 | 2,5 | 96 | 12 |
| Vào đề Kiểm tra 20 câu (cảnh C) | 265 | 8 | 2,0 | 165 | 4 |
| Trang chủ, bạn hẹn giờ | 263 | 13 | 2,5 | 130 | 11 |
| **Thành tích: Nhiệm vụ** (chỉ có 1 việc) | 252 | 8 | 1,6 | 163 | 12 |
| **Trang chủ, đã dùng vài ngày** | 251 | 12 | 2,4 | 126 | 10 |
| Thành tích: Huy hiệu | 239 | 32 | 2,3 | 150 | 23 |
| Luyện tập | 216 | 19 | 2,5 | 98 | 5 |
| Làm đề nhanh (3 câu) | 216 | 20 | 2,1 | 153 | 10 |
| Thành tích: Chuỗi ngày | 212 | 6 | 1,6 | 110 | 10 |
| Vào đề Luyện tập 28 câu | 184 | 9 | 1,6 | 160 | 5 |
| Thử thách, có thử thách lớp (cảnh C) | 171 | 7 | 1,7 | 128 | 10 |
| Thống kê | 155 | **0** | 2,2 | 95 | 4 |
| **Trang chủ, học sinh mới tinh** | 138 | 7 | 1,4 | 128 | 10 |
| Chọn bạn đồng hành | 135 | 9 | 1,5 | 98 | 11 |
| Tạo nhóm, chọn tên | 132 | 38 | 2,0 | 99 | 19 |
| Xếp hạng, lần đầu mở (tính cả hộp biệt danh) | 125 | 10 | 1,0 | 166 | 16 |
| XP tuần | 120 | 2 | 1,5 | 107 | 8 |
| Hỏi nhóm (viết câu hỏi) | 112 | 4 | 1,3 | 126 | 8 |
| Lịch sử | 110 | 6 | 1,3 | 124 | 10 |
| Thử thách, chưa có thử thách lớp | 103 | 6 | 1,3 | 115 | 10 |
| Hỏi đáp (một câu) | 100 | 5 | 1,2 | 114 | 9 |
| Sổ tay: trang chính | 97 | 9 | 1,4 | 111 | 12 |
| *So sánh: trang chủ cảnh A, học sinh mới* | 83 | 2 | 1,1 | 120 | 6 |
| Vinh danh (chưa có ai) | 73 | 2 | 1,0 | 110 | 6 |
| Nhóm, chưa có nhóm | 48 | 8 | 1,0 | 85 | 12 |
| Đăng nhập | 47 | 3 | 1,0 | 74 | 4 |

Số từ ở màn làm bài và kết quả tính cả nội dung câu hỏi. Công thức bị đếm rời từng ký hiệu nên hai số này hơi cao hơn thật.

Đầu trang trên điện thoại (logo, ☰, tên, Đổi PIN, Đăng xuất) chiếm **100 px ở mọi màn**, trừ lúc làm bài.

## "Không biết ấn vào đâu"

Xếp từ nặng tới nhẹ.

| # | Chỗ | Vì sao | Muốn thành |
|---|---|---|---|
| 1 | **Sổ tay: hai nút "Ôn trước giờ kiểm tra" và "Đề khắc phục"** (ảnh 14) | Sổ tay ghi 15 câu sai. Bấm nút nào cũng qua hộp mục tiêu rồi báo "Chưa dựng được đề". Bị ở cả B và C khi câu sai đến từ đề đang mở. Có câu sai từ luyện tập, hoặc khi đề đã đóng, thì ra được 2 câu, dù nút ghi 5 câu. | Kiểm tra trước. Không đủ câu thì đổi nút thành "Xem lại 15 câu sai". Báo lỗi thì kèm nút "Làm đề nhanh". |
| 2 | **Trang chủ: nút làm đề nằm quá thấp** (ảnh 01, 02) | Bị 3 khối đẩy xuống. Màn thấp thì mất hẳn. | "Đề đang mở" lên ngay dưới lời chào. Khối nhân vật còn một dòng. |
| 3 | **Luyện tập: "Luyện câu đã sai (0) – Chưa có câu sai"** (ảnh 12) | Nút mờ, trong khi Sổ tay ghi 15 câu sai. Hai chỗ nói ngược nhau nên mình tưởng web hỏng. | Một nút duy nhất "Sửa câu sai (15)". |
| 4 | **Lịch sử và "Bài làm gần đây": không thấy nút Xem** (ảnh 05, 15) | Nút "Xem" ở vị trí 659 px, màn chỉ rộng 390 px, phải kéo ngang. Bấm vào hàng không ra gì. Tên đề mỗi dòng một chữ, cao 7 dòng. | Mỗi bài một thẻ: tên đề, điểm, ngày. Bấm cả thẻ là mở. |
| 5 | **Nhóm nằm đâu?** (ảnh 04) | Học sinh chưa có nhóm không thấy lối nào ở trang chủ. Menu cũng không có chữ "Nhóm". | "Nhóm" thành một mục riêng trong menu. |
| 6 | **Nút "☰ Trang chủ"** (ảnh 01, 04) | Nút ☰ ghi tên trang đang đứng nên mình tưởng bấm vào là về trang chủ. Ở trang kết quả nó lại ghi "☰ Mục". | Luôn ghi "☰ Menu". |
| 7 | **Đề Kiểm tra: nút Bắt đầu bị mờ** (ảnh 09) | Phải tích "Em đã đọc và sẽ chú ý…", nằm ở màn thứ hai. Không có dòng nào nói vì sao nút mờ. | Bỏ ô tích, hoặc ghi ngay trên nút "Tích ô ở trên để bắt đầu". |
| 8 | **Luyện tập có 5 khối, 3 nút xanh** (ảnh 12) | 3 khối cùng nói về câu sai hoặc tạo đề. "Chọn bài ↓" chỉ cuộn xuống dưới. | Còn 3 lựa chọn: Đề nhanh, Sửa câu sai, Tự tạo đề (bấm mới mở). |
| 9 | **Xếp hạng: hộp biệt danh bật ra che bảng** (ảnh 19) | Mới vào xem đã phải chọn tên, dù máy đã đặt sẵn. | Không bật hộp, chỉ để link "Đổi biệt danh". |

## Trạng thái trống (học sinh mới tinh)

| Màn | Có biết làm gì tiếp không? |
|---|---|
| Sổ tay | Có, có nút "Làm đề luyện tập". Khi tắt Luyện tập (cảnh A) chỉ còn "← Trang chủ". |
| Nhóm | Có, "Tạo nhóm mới" và "Vào nhóm bằng mã" rất rõ (ảnh 17). |
| Lịch sử | **Cụt.** Chỉ có "Bạn chưa làm bài nào." |
| Thống kê | **Cụt.** Chỉ có một dòng chữ, không nút nào. |
| Xếp hạng | **Cụt.** "Chưa có ai làm đề này", không có nút làm đề. |
| Chuỗi ngày, Thử thách | **Cụt.** Bảo nộp một bài nhưng không có nút dẫn tới bài. |
| Nhân vật, Huy hiệu | Có nút, nhưng không dẫn về việc làm đề. |
| Nước rút, Vinh danh | Chưa có gì, nhưng không nằm trong menu nên không phiền. |

Kho luyện tập 10 câu cũng gây hụt: bấm "Đề nhanh 10 phút" thì được **3 câu** kèm khung vàng 3 dòng cảnh báo "cả chương chỉ có 3 câu (cần 7)" (ảnh 13).

## Thích nhất

1. Màn làm bài: ô đáp án to, có đánh dấu, có danh sách câu. Đang làm dở mà về trang chủ thì có dòng "Tiếp tục làm bài →" trên cùng.
2. "Xem lời giải 7 câu chưa đúng": một chạm nhảy đúng tới câu sai, lời giải ngay dưới.
3. Nhóm học: hẹn giờ làm chung, hỏi bạn, không thấy điểm nhau. Hẹn giờ chỉ mất 2 chạm.

## Khó chịu / rối nhất

1. Nút chính của Sổ tay không ra đề (ảnh 14).
2. Trang chủ để trò chơi lên trên đề thi (ảnh 01, 02, 07).
3. Trang kết quả dài 20,6 màn. Nếu cuộn tay thì từ điểm số tới phần chi tiết là 4,2 màn; riêng khối XP, huy hiệu cao 1 màn (ảnh 11). Câu nào sai cũng bày sẵn 6 nút lý do.
4. Thành tích: 6 tab, tab nào cũng có một khối luật. Riêng tab Nhiệm vụ có 252 từ cho **một** việc phải làm.
5. Bảng lịch sử không đọc được trên điện thoại (ảnh 15).

**Máy tính 1280×800:** ổn hơn nhiều. Menu hiện đủ 7 mục, hai nút làm đề nằm trong màn đầu, bảng lịch sử đọc tốt (ảnh 20).

## Mấy cái đã chê ở báo cáo cũ (phần giao diện)

| Pha | Chuyện cũ | Giờ |
|---|---|---|
| 13 | Khó tìm Nhóm trên điện thoại | **Còn** |
| 13 | Cuộn qua 30 tên mới tới nút Tạo nhóm | **Còn** (38 nút, 2 màn) |
| 13 | Ô "1/3 · đã học · cần 2" khó hiểu | Đã hết (còn "1/3 đã học ✓") |
| 14 | Chương bị chôn thứ 5 trong Huy hiệu | Đã hết (lên đầu) |
| 14 | Chữ chú thích hạng huy hiệu nhỏ | **Còn** (tab này có chữ nhỏ tới 9,6 px) |
| 15 | Hộp biệt danh bật ra trước khi làm bài | Đã hết ở trang vào đề, nhưng **còn** ở Xếp hạng |
| 16 | "Hỏi nhóm" ở trang kết quả nhỏ và sâu | **Còn** (chữ 13 px, ở 4.648 px). Trong Sổ tay đã là nút xanh rõ. |
| 16 | Nút "Giảng" trên câu hỏi của chính mình | Đã hết |
| 16 | Tin nhờ giảng chỉ ghi "câu 1 (tên bài)", không có tên đề | **Còn** |
| 17 | Không biết mốc thưởng trước khi làm | Đã hết, nhưng bằng một khung dài 6 dòng (ảnh 09) |
| 17 | Trang kết quả rất dài | **Còn** (17.410 px với đề 28 câu) |
| 17 | Tên bị cắt | **Còn** ở trang chủ ("Chọn bạn đồng hà…", "Cấp 3 · Mèo…") |
| 18 | Nút bút che số câu đã làm | **Còn** (ảnh 10) |
| 18 | Hộp Nộp không báo bài chưa được tính | **Còn** (3/20 câu vẫn chỉ hỏi "Vẫn nộp bài?") |
| 18 | Tên đề trong Lịch sử mỗi dòng một chữ, phải kéo ngang | **Còn** |
| 18 | Chương chưa đủ dữ liệu bị tô đỏ | Đã hết (màu xám) |
| 19 | "Ôn trước giờ kiểm tra" không vào được | **Còn**, chỉ đổi lời báo |
| 19 | Sổ tay trống không dẫn đi đâu | Đã hết |

Chưa kiểm tra lại: thẻ Vinh danh chiếm trang chủ 7 ngày, trang chủ ngày thi, mục "Gần đây" của nhóm, bảng so sánh sau khi làm đề chung, ảnh lời giải nhỏ.

## Tính năng: Giữ / Gộp / Giấu bớt / Bỏ

| Tính năng | Ý mình | Lý do |
|---|---|---|
| Đề đang mở, làm bài, xem lời giải | **Giữ, đưa lên đầu** | Lý do mình vào web |
| Đề nhanh 10 phút | **Giữ** | Vừa buổi tối. Cần thêm câu trong kho. |
| Nhóm: hẹn giờ, hỏi đáp, mục tiêu tuần | **Giữ, đưa ra menu** | Đúng ý học nhóm của thầy |
| Nước rút | **Giữ** | Nói rõ hôm nay ôn gì |
| Chuỗi ngày | **Giữ** | Một con số dễ hiểu, kéo mình quay lại |
| Luyện câu đã sai + Đề khắc phục + Ôn trước giờ kiểm tra | **Gộp thành một** | Ba nút cùng một việc |
| Lịch sử + Thống kê | **Gộp** | Đều là xem lại kết quả. Thêm nút "Ôn chương này". |
| Chuỗi ngày + Thử thách tháng + Tem | **Gộp** | Hai tab, hai cuốn lịch, đều đếm ngày học |
| Nhiệm vụ | **Gộp vào trang chủ** | Trang chủ đã có dòng này, không cần trang riêng 252 từ |
| Các khối luật XP, chuỗi, nhiệm vụ | **Giấu** sau nút "Cách tính" | Đọc một lần là đủ |
| Chọn lý do sai ở trang kết quả | **Giấu bớt** | Chỉ hiện 1 câu, bấm mới mở tiếp |
| Huy hiệu | **Giấu bớt** | 105 cái, 12 bộ. Chỉ nên hiện cái vừa mở và 3 cái gần mở. |
| Hành trình 10 cấp | **Giấu bớt** | Chỉ cần cấp hiện tại và cấp sau |
| XP tuần | **Giấu bớt** | Đứng đầu là do làm nhiều, không phải do giỏi lên |
| Nền tên | **Bỏ** | Mình sẽ không bao giờ bấm. 8 ô khóa chiếm nửa màn. |
| Chọn huy hiệu trưng | **Bỏ** | Mình sẽ không bao giờ bấm |
| In / Lưu PDF trên điện thoại | **Bỏ khỏi điện thoại** | Chiếm chỗ ngay dưới điểm |

## Câu chữ nên rút gọn

| Đang ghi | Vì sao | Nên ghi |
|---|---|---|
| "Chưa dựng được đề: các câu sai của em thuộc đề chưa công bố lời giải, và kho luyện tập chưa có câu cùng bài. Em làm một đề nhanh ở mục Luyện tập nhé." | Dài, tự tắt, không có nút | "Chưa đủ câu để ôn." + nút "Làm đề nhanh" |
| "Chỉ dựng được 2 câu (2 câu em từng sai, 0 câu tương tự): pool luyện tập chưa đủ câu cùng bài." | "pool" là gì? | "Đề này có 2 câu em từng sai." |
| "Bài này mới có 1 câu Phần I; lấy thêm 2 câu cùng chương; cả chương chỉ có 3 câu (cần 7)." (và 2 dòng nữa) | Chuyện của thầy, không phải của em | "Kho đang ít câu, đề này có 3 câu." |
| "làm ít nhất nửa số câu, dùng đủ 1/3 thời gian và đúng từ 1/3 số câu" (lặp ở 4 chỗ) | Đọc như hợp đồng | "Làm bài nghiêm túc" + nút "?" |
| "Tự tạo đề theo bài, luyện lại câu đã sai, đề nhanh 10 phút — có lời giải ngay, không tính xếp hạng." | Đẩy đề thi xuống | "Đề nhanh 10 phút, có lời giải ngay" |
| "Khắc phục một câu trong Sổ tay (câu lên màu)" | "lên màu" là gì? | "Làm đúng lại một câu từng sai" |
| "Chip có dấu ? là máy đoán, chưa chắc chắn." | "Chip" là gì? | "Dấu ? là máy đoán." |
| "Sai ngoo" | Không hiểu | "Sai do ẩu" |
| "5,25/7 điểm gốc" | Đã có 7,5/10 rồi | Bỏ |
| "(1·0·0)" sau tên bài | Không ai đoán ra | "1 câu" |
| "Thưởng điểm cao (chỉ lượt đầu). Đề Kiểm tra đầu tiên: điểm lần này là mốc để lần sau so Bứt phá…" (6 dòng) | Đang chuẩn bị thi, không đọc nổi | "Từ 8,5 điểm: lên bảng vinh danh lớp." |
| 6 gạch đầu dòng lưu ý ở trang vào đề | Đề nào cũng lặp lại | Giữ 2: hết giờ tự nộp, rời trang bị đếm. Còn lại giấu sau "Hướng dẫn". |
| "XP nhiệm vụ không tính vào trần 250 XP/ngày và không cộng vào điểm thật." | Không cần biết | Bỏ |
| Lúc "em", lúc "bạn" ("Bạn đã làm" cạnh "điểm của em") | "15 Bạn đã làm" dễ hiểu nhầm là mình đã làm 15 lần | Dùng "em" cho mình, "15 bạn khác đã làm" cho người khác |

## Có thể lách / cày điểm ảo không?

Lần này mình không thử lách. Chỉ thấy đề nhanh nộp sau 2 giây thì được +0 XP và có báo lý do. Các kiểu cày ở báo cáo Pha 15, 16, 18, 19 chưa kiểm tra lại.

## Mình muốn thầy sửa gì trước

1. **Trang chủ:** "Đề đang mở" lên ngay dưới lời chào, nút làm đề cách đỉnh không quá 450 px như cảnh A. Bốn ô số 0 thì ẩn với học sinh mới. Nhân vật, lửa, nhiệm vụ gộp một dòng.
2. **Sửa câu sai:** gộp 3 nút thành "Sửa câu sai (N)", bấm là phải ra được việc để làm. Đồng thời thầy đưa thêm câu vào kho, 10 câu là quá ít.
3. **Menu và bảng:** menu còn 5 mục: Trang chủ, Luyện tập, Sổ tay, Nhóm, Kết quả (gồm Lịch sử, Thống kê, Xếp hạng). Thành tích mở từ dòng nhân vật ở trang chủ. Lịch sử trên điện thoại đổi thành thẻ.

## Chưa thử được

- Điện thoại thật, mạng chậm (máy thử trả lời ngay), đăng nhập Google.
- Đề thật và kho thật của thầy. Số câu ra được ở "Đề nhanh" và "Đề khắc phục" có thể khác.
- Quay lại hôm sau: phần "đã dùng vài ngày" là dữ liệu dựng sẵn, không phải mình dùng nhiều ngày thật.
- Làm đề chung tới lúc xong, và kết quả đề thi thử hằng tuần.

## Kết luận

**Dùng được nhưng nên sửa** trang chủ, nút sửa câu sai và bảng lịch sử trước. Làm đề và xem lời giải đã tốt. Cái rối nằm ở lớp trò chơi phủ lên trên và ở mấy nút trùng nhau.

## Ảnh

Tất cả ở `docs/bao-cao/anh/ra-soat-2026-12/khach-hang/`:
[01](anh/ra-soat-2026-12/khach-hang/01-trang-chu-moi.jpg) trang chủ mới ·
[02](anh/ra-soat-2026-12/khach-hang/02-trang-chu-man-thap-664.jpg) màn thấp 664 px ·
[03](anh/ra-soat-2026-12/khach-hang/03-trang-chu-khi-tat-thanh-tich.jpg) cảnh A ·
[04](anh/ra-soat-2026-12/khach-hang/04-menu.jpg) menu ·
[05](anh/ra-soat-2026-12/khach-hang/05-trang-chu-dung-vai-ngay.jpg) dùng vài ngày ·
[06](anh/ra-soat-2026-12/khach-hang/06-trang-chu-co-ky-thi-thu-thach.jpg) cảnh C ·
[07](anh/ra-soat-2026-12/khach-hang/07-trang-chu-ban-hen-gio.jpg) bạn hẹn giờ ·
[08](anh/ra-soat-2026-12/khach-hang/08-vao-de.jpg) vào đề ·
[09](anh/ra-soat-2026-12/khach-hang/09-vao-de-kiem-tra-20-cau.jpg) vào đề Kiểm tra ·
[10](anh/ra-soat-2026-12/khach-hang/10-lam-bai-nut-che-so-cau.jpg) làm bài ·
[11](anh/ra-soat-2026-12/khach-hang/11-ket-qua-3600px-dau.jpg) kết quả (3.600 px đầu) ·
[12](anh/ra-soat-2026-12/khach-hang/12-luyen-tap.jpg) luyện tập ·
[13](anh/ra-soat-2026-12/khach-hang/13-de-nhanh-3-cau.jpg) đề nhanh 3 câu ·
[14](anh/ra-soat-2026-12/khach-hang/14-so-tay-nut-chinh-bao-loi.jpg) Sổ tay báo lỗi ·
[15](anh/ra-soat-2026-12/khach-hang/15-lich-su-cot-de.jpg) lịch sử ·
[16](anh/ra-soat-2026-12/khach-hang/16-thanh-tich-nhan-vat.jpg) nhân vật ·
[17](anh/ra-soat-2026-12/khach-hang/17-nhom-chua-co.jpg) chưa có nhóm ·
[18](anh/ra-soat-2026-12/khach-hang/18-nhom-dang-hoc.jpg) nhóm đang học ·
[19](anh/ra-soat-2026-12/khach-hang/19-xep-hang-hop-biet-danh.jpg) hộp biệt danh ·
[20](anh/ra-soat-2026-12/khach-hang/20-may-tinh-trang-chu.jpg) máy tính
