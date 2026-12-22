# Pha 18 — Soát code (vai độc lập)

**Phạm vi:** `git diff 9702e3c HEAD -- apps-script assets tests` tại `c24846a`, gồm hai commit:
- `f59ba93`: máy chủ, `apps-script/Code.gs` 1.19.0, `tests/pha18.test.js`;
- `c24846a`: giao diện học sinh và giáo viên, `tests/pha18.e2e.js`.

**Máy chủ đã đọc:**
- khối "PHA 18" cuối `Code.gs` (dòng 9622–10350);
- các chỗ sửa ở mã cũ: `apiPracticeStart_`, `practiceSubmit_`, `practiceIssue_`, `xpAward_`, `xpForPractice_`, `nvPick_` / `nvEnsure_` / `nvMatch_` / `nvTick_` / `nvView_`, `xpSummary_`, `hhSuKien_` / `hhXet_`, cài đặt.

**Giao diện đã đọc:** khối Pha 18 trong `assets/js/app.js`, `assets/js/admin.js`, `assets/css/style.css` (chỉ đọc mã, không mở trình duyệt, không chạy `pha18.e2e.js`).

Đối chiếu với `docs/spec/pha-18-nuoc-rut.md` (Q1–Q9 thầy chốt 22/12/2026) và `CLAUDE.md`.

## Tóm tắt cho giáo viên
- Có **1 lỗi Nặng, 7 lỗi Vừa, 12 lỗi Nhẹ**. Nên sửa lỗi Nặng và các lỗi Vừa trước khi sang bước kiểm thử.
- **Lỗi Nặng:** hai kỳ thi khác nhau trong cùng một khối thì một bên mất điểm thi thử.
  - Ví dụ 12A1 thi giữa kỳ ngày 20, 12A2 thi ngày 25. Đề tuần được gắn với kỳ của lớp mở web trước.
  - Em lớp 12A2 làm xong, web vẫn báo "chưa làm", đường tiến bộ trống, thầy cũng không thấy điểm.
  - Thầy xóa một kỳ rồi khai lại cũng bị như vậy. Bài các em làm **không mất** trong Sheet, chỉ không hiện ra.
- **Lỗi Vừa, nói gọn:**
  - Kho hết câu thì web vẫn tạo "đề 0 câu", giao làm nhiệm vụ nhưng không vào được. Thầy thêm câu giữa tuần thì đề tuần đó vẫn không đầy lên.
  - Giờ cao điểm (cả khối mở web cùng lúc), em nào gặp lúc máy bận sẽ nhận nhiệm vụ thường, giữ suốt cả ngày.
  - Em nộp giấy trắng 4 tuần vẫn được huy hiệu "Bốn tuần bền bỉ" và "Về đích".
  - Em đã làm nhiều bài nhưng chưa được tính huy hiệu lần nào sẽ thấy bản đồ toàn đỏ, rồi được huy hiệu "Lấp hổng" oan.
  - Ô "chương ra đề thi thử" áp cho mọi khối: đặt chương lớp 12 thì khối 11 mất cả lộ trình lẫn đề.
  - Em đã có huy hiệu "Lấp hổng" thì mỗi lần mở trang chủ đều chiếm khóa chung, làm web chậm.
  - Đề thi thử chưa đếm số lần rời trang như thiết kế đã duyệt.
- **Phần làm đúng:** đếm ngược, màu chương, bài hôm nay, đề 18/4/6 cả khối cùng đề, +25 XP, 7 ngày cuối. Học sinh không gọi được lệnh của thầy, không xem được điểm bạn, không lộ đáp án trước khi nộp.

## Cách kiểm
- **Chạy bộ kiểm thử có sẵn:** `pha18` 10/10, `pha17` 12/12, `pha14` 18/18, `backend` 13/13, `cache` 17/17: đều đạt.
- **Tái hiện:** ba script tạm ngoài repo (scratchpad `soat18/a.js`, `b.js`, `c.js`), dùng `tests/gas-shim.js` và khung `world()` của `pha18.test.js`.
- Cột "Tái hiện": **Có** = script chạy ra đúng kết quả sai; **Đọc mã** = mới suy luận.

## Bảng phát hiện

### Nặng

| Mã | Tệp:dòng | Kịch bản và kết quả sai | Tái hiện | Đề xuất sửa |
|---|---|---|---|---|
| G-1 | `Code.gs:9927`, `9952`, `9873`, `9972`, `10262` | Mã đề là `TT-<tuần>-<khối>` (một đề mỗi khối), nhưng mọi chỗ đọc lại lọc thêm `kyThiId` = kỳ của em. **(a)** Kỳ X áp 12A1, kỳ Y áp 12A2; em 12A1 mở trước nên đề gắn kỳ X. Em 12A2 vẫn được phát đề, nộp 10 điểm, nhưng `thiThu.daLam = 0`, `soDe = 0`, `tienBo.ds = []`; `adminNuocRut` của 12A2 trả `deTuan = []`, `deNay = null`. Không mở được Về đích. **(b)** Thầy xóa kỳ rồi khai lại cùng ngày: em đã làm được báo "chưa làm", đường tiến bộ về 0. **(c)** Kỳ cuối kỳ xong, hôm sau lớp sang kỳ tốt nghiệp: đề tuần đó em đã làm lại hiện "chưa làm". | **Có** (cả a, b, c) | Không lọc theo `kyThiId`. Đề của một kỳ = các dòng `ThiThu` của khối có `tuan` từ tuần bắt đầu nước rút (ngày thi − số ngày nước rút) tới tuần thi. Viết một hàm dùng chung cho 5 chỗ. `kyThiId` chỉ giữ để tham khảo. Thêm ca kiểm thử (a), (b), (c). |

### Vừa

| Mã | Tệp:dòng | Kịch bản và kết quả sai | Tái hiện | Đề xuất sửa |
|---|---|---|---|---|
| G-2 | `Code.gs:9904–9921`, `9929` | Kho chỉ đủ 1 đề. Tuần 2 không còn câu mới, máy vẫn ghi dòng `ThiThu` với **0 câu**. Em có nhiệm vụ "Đề thi thử tuần 2", bấm vào thì báo "Kho luyện tập chưa có câu…", nên không thể xong hết nhiệm vụ (+25) và không thể có Về đích. Tương tự khi thiếu một phần: đề 14 câu, thầy đưa thêm 20 câu Phần I vào kho, đề tuần vẫn 14 câu cho tới hết tuần. | **Có** (cả hai) | Tổng số câu = 0 thì không ghi dòng, coi như chưa có đề. Đề còn `thieu` và chưa có bài nộp: lần mở sau ghép bù phần thiếu (trong khóa), hoặc cho thầy nút "Ghép bù" ở Xem đề. |
| G-3 | `Code.gs:5583` (`nvPick_`), `9839`, `9909`, `5787–5789` | Sáng thứ Hai cả khối mở web. Khóa bận quá 5 giây ở `nrEnsure_` thì thẻ Nước rút biến mất. Sau đó `nvPick_` nuốt lỗi và chọn bộ **thường**; `nvEnsure_` lấy được khóa thì **ghi luôn cho cả ngày**. Kết quả: lần sau thẻ Nước rút hiện lại nhưng nhiệm vụ chỉ còn `LUYEN_DE`, thưởng +15, không có thi thử, không có ôn bài. Số lần giữ khóa cũng tăng: lần mở đầu ngày của em trong nước rút cần 2 lần khóa và 2 lần ghi `ThanhTich` (em ngoài nước rút: 1 và 1). `nrGhep_` chờ tới 20 giây, không dùng mức 5 giây của trang chủ. | **Có** (giả khóa bận 2 lần, và đếm khóa) | Em đang trong nước rút mà `nrNvCtx_` lỗi thì **ném tiếp**, để `nvEnsureSafe_` trả null; lần mở sau chọn lại. Truyền `ms = 5000` cho `nrGhep_` khi gọi từ trang chủ. Tốt hơn: gộp ghi `nuocRut` và `nhiemVu` vào cùng một lần khóa. |
| G-4 | `Code.gs:9968`, `5377`, `7566`, `10074` | Em bấm Bắt đầu rồi nộp trắng ngay, 4 tuần liền: mở `nr1`, `nr4` (Hiếm), tới ngày thi mở `nrDich` (Quý). Nộp trắng tuần 1, tuần 2 được 3,5 điểm: mở "Lên một bậc". Pha 14 đã chốt bài chưa nghiêm túc không mở huy hiệu nào (dòng 7456). Điểm 0 còn kéo tụt điểm trung bình lớp của thầy. | **Có** | Chỉ truyền `nrTT` khi bài nghiêm túc (`xpSerious_` trả rỗng). Về đích cũng chỉ đếm lượt đầu nghiêm túc. Có tính điểm lượt trắng vào đường tiến bộ hay không: **nên hỏi thầy**. |
| G-5 | `Code.gs:9828–9851`, `10073` | Em đã có nhiều bài cũ nhưng cột Huy hiệu còn trống (chưa nộp bài nào từ khi có Pha 14). Mở web: bản đồ cả 3 chương đỏ "0 câu", `mau0` ghi đỏ hết. Hôm sau em nộp 1 bài, máy tính lại từ bài cũ: 3 chương xanh, em được huy hiệu Hiếm **"Lấp hổng"** dù chưa hề yếu. Đặc tả §3 ghi bộ đếm "có sẵn kể cả khi thầy tắt huy hiệu". | **Có** | Trong `nrEnsure_`, khi `h.tl` trống thì tính lại bộ đếm chương từ bài cũ (dùng `hhTinhLai_` trên bản sao, chỉ lấy `ch`) trước khi ghi `mau0` và chọn bài. |
| G-6 | `Code.gs:9707` | `THI_THU_CHUONG` là một ô cho **mọi khối**. Đặt "Vật lí nhiệt" (lớp 12) khi kỳ thi áp cả 12 và 11: khối 11 còn 0 chương, em lớp 11 không có bài hôm nay, không có đề thi thử; thầy thấy cảnh báo sai "kho luyện tập chưa có câu nào của khối này". Ngoài ra tên chương có dấu phẩy ("Năng lượng, công, công suất") bị cắt thành 3 mảnh, không khớp chương nào. | **Có** (cả hai) | Khối không khớp chương nào thì coi như không giới hạn cho khối đó. So khớp bằng cách tìm nguyên tên chương trong chuỗi, hoặc cho dùng dấu `;`. Lúc lưu cài đặt, báo tên chương không có trong kho. |
| G-7 | `Code.gs:10073–10075`, `10033–10046` | Điều kiện Lấp hổng / Về đích vẫn đúng sau khi đã có huy hiệu, nên `nrHhMo_` **vào khóa và đọc mới cả trang `ThanhTich` ở mọi lần mở trang chủ**, trang Nước rút. Thầy tắt huy hiệu đó ở trang `HuyHieu` cũng vậy. Làm nặng thêm G-3. | **Có** (3 lần mở = 3 lần khóa) | Lọc trước khi vào khóa: `mo.filter(id => !e.h.co[id] && hhInfo_(id))`. |
| G-8 | `assets/js/app.js:588` (`!att.practice`) | Đặc tả §4: đề thi thử "như đề thi: tính giờ, giấy nháp, máy tính, **đếm rời trang**". Đề thi thử đi đường luyện tập nên không đếm rời trang, máy chủ cũng không lưu. Giấy nháp và máy tính thì có. | Đọc mã | Bật đếm rời trang khi `att.kieu === 'THI_THU'`, lưu số lần vào `ghiChu` của bài. Nếu không làm thì xin thầy bỏ khỏi đặc tả. |

### Nhẹ

| Mã | Tệp:dòng | Kịch bản và kết quả sai | Tái hiện | Đề xuất sửa |
|---|---|---|---|---|
| G-9 | `Code.gs:3622`, `9968`, `7566` | Hai tab cùng mở đề thi thử, nộp gần như cùng lúc: danh sách bài cũ đọc ngoài khóa nên cả hai đều "lượt đầu", bộ đếm `tt` cộng 2 (Bốn tuần bền bỉ có thể mở sau 3 tuần). Đường tiến bộ vẫn đúng. | **Có** | Trong khóa ghi `KetQuaLuyenTap`, đếm lại bài cùng `examId` của em rồi mới quyết định `lanDau`. |
| G-10 | `Code.gs:10334`, `3614` | Em bắt đầu làm, thầy bỏ một câu sai đáp án, em nộp sau: bài vẫn chấm câu đã bỏ (9,75 thay vì 10), khác đề của các bạn. | **Có** | Lúc nộp bài thi thử, bỏ khỏi `qs` các câu nằm trong `boCau` của đề. |
| G-11 | `Code.gs:3621`, `9966`; `10163` | Nộp muộn 250 phút vẫn là lượt đầu, tính 10 điểm; bảng của thầy không ghi dấu. Em cũng có thể mở đề xem câu, bỏ, hôm sau lấy lượt mới rồi nộp: vẫn là "lượt đầu". | **Có** (cả hai) | Trả cờ "nộp muộn" cho đường tiến bộ và bảng thầy (đã có ở `ghiChu`). Việc xem trước: ghi nhận, hỏi thầy nếu muốn chặt hơn. |
| G-12 | `Code.gs:3512`, `9904` | Câu của đề thi thử tuần này vẫn ra ở Đề nhanh / Tự tạo đề kèm lời giải. Kho giả 84 câu: làm 5 đề nhanh trước thì đã gặp 14/28 câu của đề thi thử. Điểm thi thử cao hơn thực lực (M4). Kho thật lớn hơn thì ít hơn. | **Có** | Trong nước rút, khi phát đề nhanh / tự tạo, xếp câu của đề thi thử tuần này xuống cuối nếu em chưa làm lượt đầu. |
| G-13 | `Code.gs:9754–9757` | Em vắng lâu: ảnh tỉ lệ gần nhất đã 19 ngày, mũi tên vẫn ghi "▲ 30% so với **7 ngày trước**". | **Có** | Chỉ dùng ảnh trong khoảng 7–10 ngày; cũ hơn thì bỏ mũi tên, hoặc trả kèm số ngày thật. |
| G-14 | `Code.gs:9796–9811`, `9835` | Chương được chọn mà mọi câu đều trống cột Bài: em không có bài hôm nay dù chương khác có. Vì chưa có bài nên **mỗi lần mở trang chủ lại khóa và ghi `ThanhTich`**. | **Có** | Chương không có bài thì loại khỏi danh sách trước khi chọn. Ghi dấu "hôm nay không có bài" để không ghi lại. |
| G-15 | `Code.gs:10081`; `app.js:2156` | Em mở web lần đầu vào hôm sau ngày thi: tổng kết `soNgay = -1`, thẻ ghi "**-1 ngày nước rút**" và "Em đã về đích!". Lần đầu vào đúng ngày thi: `soNgay = 0`, thẻ lại ghi 30 ngày. | **Có** (số máy chủ); chữ trên thẻ: đọc mã | Chặn dưới bằng 0. Chưa có ngày nào hoặc chưa làm gì thì không hiện tổng kết, chỉ một câu chào. |
| G-16 | `app.js:2167–2170`, `2047` | Ngày nghỉ chung: thẻ **không có đếm ngược** (đặc tả §2 "vẫn đếm ngược") và không có đường tới `#/nuoc-rut`, nên em muốn làm đề thi thử hôm đó cũng không tìm thấy. Ngày trước kỳ thi cũng không có đường vào. Hôm sau ngày thi, nhiệm vụ thường của ngày bị giấu khỏi trang chủ vì `nrOn(x)` vẫn đúng. | Dữ liệu máy chủ: **có**; hiển thị: đọc mã | Ngày nghỉ: giữ khung đếm ngược và nút "Xem lộ trình". Khi `sauThi`, `nvHomeHtml` vẫn hiện. |
| G-17 | `Code.gs:10061`; `app.js:2141` | `baiHomNay` không trả `n`, nên thẻ trang chủ ghi "chưa đủ dữ liệu (**0 câu**)" trong khi bản đồ ghi 9 câu. | **Có** | Thêm `n: c.n` ở dòng 10061 và ở kết quả `nuocRutDoiBai`. |
| G-18 | `Code.gs:5354`, `5100`, `5654`; `app.js:2025` | Nhiệm vụ thi thử chỉ xong khi có XP `LUYEN`. Em làm đủ 45 phút nhưng đúng dưới 1/3 (1,5 điểm), hoặc đã làm 5 bài luyện trong ngày: lượt đầu đã tính mà nhiệm vụ không xong, mất +10 và +25. Dòng mô tả không báo điều kiện này (Đề nhanh thì có). Luật có từ Pha 11, nhưng nay rơi đúng vào em yếu cần nước rút. | **Có** | Nhiệm vụ `THI_THU` xong khi nộp lượt đầu nghiêm túc. Hoặc ghi rõ "đúng từ 1/3 số câu" ở `NV_GOI`. **Nên hỏi thầy.** |
| G-19 | `admin.js:1768`; `app.js:2026`, `2233` | Em "tụt 2 tuần liền" đã làm đề, bấm Nhắc lại ra mẫu "Tuần này có đề thi thử… làm lượt đầu nhé". Số "50 phút", "10 phút" ghi cứng dù thầy đổi được ở Cài đặt. Thầy tắt nước rút giữa ngày: nhiệm vụ Thi thử vẫn còn, bấm vào chỉ gặp lỗi "Chế độ nước rút đang tắt" (phần máy chủ đã tái hiện). | Đọc mã | Mẫu riêng cho em tụt điểm. Lấy số phút từ máy chủ. Khi `nrOn_()` tắt mà nhiệm vụ còn `nr` thì chọn lại bộ nếu chưa làm việc nào. |
| G-20 | `style.css:1213–1265`; `Code.gs:9669` | **Trợ năng:** chữ trắng trên nền cam `#f59e0b` ở ô đếm ngược chỉ tương phản 2,15:1 (cần 3:1 cho chữ to, 4,5:1 cho chữ "ngày"). Nút "Đổi bài", "Ôn ngay", "Ôn bài này" cao 34 px, `.nv-go` trong thẻ thấp hơn 44 px. **Sheet gõ tay:** "Khối 12" hoặc "lớp 12A1" thì kỳ không bật, không báo. | Tương phản, Sheet: **có**; nút: đọc mã | Dùng chữ tối trên nền cam; `min-height: 44px` cho các nút này. `nrLopMuc_` bỏ chữ "khối" / "lớp" ở đầu. |

## Kiểm thử còn hổng
Các ca hiện có không giả kết quả, nhưng một số tên ca nói rộng hơn phần được kiểm:
- **TC-18.4 "không lấy câu đề đang mở":** ca chỉ truyền tay danh sách loại trừ vào `nrChonCau_`, chưa dựng đề Kiểm tra đang mở. Tôi thử bằng cách giả `blockedBankIds_`: chặn đúng.
- **TC-18.4 "gọi song song":** ca gọi `nrGhep_` lần lượt, lần hai trả ngay từ bản đọc sẵn, chưa chạy tới bước kiểm lại trong khóa.
- **TC-18.7 "Mười bốn ngày":** đặt sẵn bộ đếm 13 rồi gọi thẳng `hhXet_`, chưa đi qua đường nộp bài thật.
- **TC-18.9:** chỉ kiểm không đọc `KyThi` / `ThiThu`, chưa so số lần đọc / ghi với Pha 17 như đặc tả ghi.
- **Chưa có ca nào** cho: hai kỳ cùng khối khác ngày, xóa kỳ rồi khai lại, ngày nghỉ, khóa bận, nộp trắng, kho hết câu, em có bài cũ, giới hạn chương cho hai khối.

## Những điểm đã soát thấy đúng
- **Q1, Q2:** 31 ngày chưa bật, 30 ngày bật; ngày thi và hôm sau có thẻ, sau nữa tắt; lớp theo kỳ gần nhất; số ngày riêng từng kỳ. Sửa ngày thi giữa chừng giữ nguyên bài đã làm. Lớp không có khối trong tên: chạy như cũ, không lỗi.
- **Q3:** ngưỡng 50 / 70 so bằng số chưa làm tròn; dưới 10 câu là đỏ; chương đỏ quay lại dày hơn, không lặp hai ngày liền; đổi bài 1 lần, kiểm lại trong khóa.
- **Q4, Q5:** đủ 18/4/6 khi đủ kho; rải chương theo tỉ lệ; không lặp câu các tuần; câu thầy đã bỏ không quay lại; làm lại được, lượt sau không tính; không vào bảng điểm, không xếp hạng.
- **Q6, Q7:** trung bình 3 đề gần nhất; +25 khi xong hết; 7 ngày cuối không giao bài mới; ngày trước kỳ thi không giao việc.
- **Q9 và quyền:** 4 lệnh của thầy đều có `requireTeacher_`; học sinh chỉ thấy điểm của mình.
- **Token:** không dùng lại được (nộp lại vẫn một dòng), không dùng được của bạn khác, có chữ ký. `practiceStart` từ chối Kiểu `THI_THU`. Bắt đầu tuần trước, nộp tuần sau: tính đúng đề tuần trước.
- **Đáp án:** không gửi kèm khi phát đề. Câu vừa nằm trong đề Kiểm tra mở sau khi ghép bị bỏ lúc phát và có báo (đề còn 23 câu).
- **Khóa:** không có khóa lồng nhau (độ sâu 1 ở trang chủ, đổi bài, làm thi thử). Chọn bài và tính Sổ tay nằm ngoài khóa.
- **Ghi đè cột:** `nrGhi_`, `nrHhMo_`, `xpSave_` đều đọc hàng mới trong khóa và chỉ sửa cột của mình.
- **Lỗi phần nước rút** không làm hỏng trang chủ hay bài nộp.
- **Hiệu năng lần mở sau trong ngày:** không khóa, không ghi (trừ G-7, G-14). Em ngoài nước rút chỉ đọc thêm trang `KyThi`. Ô `nuocRut` giữ 8 ảnh và 21 ngày, còn rất xa 50 000 ký tự.
- **Kiểu ô:** ngày thi và tuần thành Date, lớp thành số 12, ô Bật thành `TRUE` đều đọc đúng.
- **Tương thích:** Sheet thiếu trang / thiếu cột tự thêm khi ghi. Máy chủ cũ: giao diện chặn bằng `App.has('nuocRut')`.
- **XSS:** tên kỳ, tên bài, chương, tên em đều qua `esc` trước khi vào HTML.

## Điều nên hỏi thầy
1. Lượt đầu nộp trắng hoặc quá sơ sài có tính vào đường tiến bộ và điểm trung bình lớp không? (G-4)
2. Em làm nghiêm túc đề thi thử nhưng đúng dưới 1/3 có được tính xong nhiệm vụ không? (G-18)
3. Chương "chưa đủ 10 câu" tính là đỏ (Q3), nên em đã làm đúng 9 câu, đúng thêm 1 câu là được huy hiệu Hiếm "Lấp hổng" (đã tái hiện). Có nên chỉ tính chương đỏ vì dưới 50% không?
4. Câu đã ra ở đề thi thử không dùng lại **mãi mãi**, kể cả năm học sau. Có nên chỉ tính trong năm học?
5. Kỳ thi đặt từ 7 ngày nước rút trở xuống thì cả kỳ là "7 ngày cuối": không có bài hôm nay, làm xong thi thử là hết việc nếu Sổ tay không còn câu đỏ/vàng. Thầy có muốn vậy?

## Kết quả sửa (người làm, 22/12/2026, Code.gs 1.19.1)
Mỗi lỗi máy chủ có ca hồi quy trong `tests/pha18.test.js` (13 ca mới). Các ca này trượt trên 1.19.0 và đạt trên 1.19.1.

| Mã | Kết quả |
|---|---|
| G-1 | Đã sửa: lấy đề theo khối và khoảng tuần của kỳ (`nrTTKy_`), dùng chung cho trang chủ, đường tiến bộ, kết quả, bảng thầy. Đề có từ trước khi kỳ được khai mà em chưa làm thì không tính là thiếu. |
| G-2 | Đã sửa: kho hết câu thì không ghi đề, về đề tuần trước; đề thiếu câu được ghép bù khi kho có thêm câu và chưa ai nộp. |
| G-3 | Đã sửa: khóa bận vẫn hiện thẻ, không chốt bộ nhiệm vụ thường; chờ tối đa 5 giây, hết giờ một lần thì các bước sau không chờ nữa. **Chưa làm:** gộp hai lần ghi đầu ngày thành một. |
| G-4 | Đã sửa: huy hiệu Khởi động, Bốn tuần, Lên một bậc, Về đích chỉ tính bài nghiêm túc (≥ 1/2 số câu, ≥ 1/3 thời gian). Điểm bài nộp trắng vẫn vào đường tiến bộ (câu hỏi 1). |
| G-5 | Đã sửa: tính bộ đếm chương từ bài cũ trước khi ghi màu lúc bắt đầu. |
| G-6 | Đã sửa: khối không có chương nào trong cài đặt thì không giới hạn; nhận tên chương có dấu phẩy. |
| G-7 | Đã sửa: huy hiệu đã có hoặc thầy tắt thì không vào khóa. |
| G-8 | Đã sửa: đề thi thử đếm rời trang như đề thi; số lần ghi ở cột Ghi chú và hiện ở bảng lớp. |
| G-9 | Đã sửa: xét lượt đầu bằng dữ liệu đọc lại trong khóa. |
| G-10 | Đã sửa: câu thầy đã bỏ không chấm. |
| G-11 | Sửa một phần: thầy thấy "Nộp muộn". Việc mở đề xem trước rồi lấy lượt mới vẫn làm được. |
| G-12 | Đã sửa: đề nhanh và tự tạo lấy câu của đề tuần sau cùng. Kho ít câu thì vẫn có thể gặp. |
| G-13, G-14, G-15, G-16, G-17 | Đã sửa. |
| G-18 | Chưa đổi luật, chờ thầy (câu hỏi 2). Trang Nhiệm vụ đã ghi rõ "đúng từ 1/3 số câu". |
| G-19 | Đã sửa: mẫu nhắc riêng cho em tụt điểm, số phút lấy từ máy chủ, tắt giữa ngày thì về bộ nhiệm vụ thường nếu em chưa làm việc nào. |
| G-20 | Đã sửa: chữ tối trên nền cam, nút cao 44 px, nhận "Khối 12" / "lớp 12A1" gõ tay. |

**Chạy lại:** `pha18.test` 23/23; `pha18.e2e` 37/37; máy chủ cũ 1/1. Các bộ khác đều đạt, trừ 3 bộ trượt từ trước Pha 18 (`pha5`, `pha5-kiem-thu`: TC-5.1 bảng màu; `pha8-kiem-thu`: TC-8.13 cỡ chỉ mục). Ba bộ `docx`, `pha3-kiem-thu`, `pha6b-hinh-kiem-thu` cần đặt `LIBS_DIR` mới chạy được; đã chạy, đạt.

**Thầy chốt 22/12/2026 (5 câu hỏi, theo đề xuất), đã làm ở Code.gs 1.19.2:** xem `docs/spec/pha-18-nuoc-rut.md`, mục "Chốt thêm sau soát code". G-18 vì vậy đã sửa; `pha18.test` 26/26.
