> Bản sao của Google Doc "Quyết định đã chốt — Web luyện đề VLSN" (id `160yRH-KzpC_4YMsKrkrZiuZjpyrHsJduDwt5QScImHc`). Bản trên Drive là bản đúng. Chép lại lần cuối: 15/12/2026 (Pha 10–13 game hóa xong, Code.gs 1.14.3 dán ở đợt A; menu đầu trang dạng nút ☰ trên điện thoại).

# WEB LUYỆN ĐỀ VLSN — QUYẾT ĐỊNH ĐÃ CHỐT

## 0. Cách dùng file này
- Bên nào chốt quyết định liên quan đến web luyện đề thì ghi vào đúng mục, kèm ngày, và thêm một dòng vào mục 10. Nhật ký thay đổi.
- Không xóa quyết định cũ. Khi đổi ý, gạch ngang dòng cũ rồi ghi dòng mới kèm ngày.
- Việc chưa chốt thì ghi vào mục 9. Câu hỏi mở.
- Mỗi đầu pha, agent kiến trúc sư đọc file Drive và chép sang file này.

## Mục tiêu dự án (chốt 09/12/2026)
Luyện đề Vật lý là ưu tiên số một; game hóa chỉ là phần phụ. Mọi tính năng đều phải hướng tới:
- **M1** Giúp học sinh làm đề tốt hơn.
- **M2** Cải thiện điểm số.
- **M3** Trải nghiệm luyện đề chân thật; khắc phục nhanh và hiệu quả các lỗi sai.
- **M4** Kiểm tra và đánh giá đúng năng lực của học sinh để tư vấn, định hướng và hỗ trợ.
- **M5** Giao diện dễ dùng, không bị rối khi lần đầu vào web.
- **M6** Giúp học sinh có hứng thú học và duy trì thói quen học tập.
- **M7** Phục vụ ôn luyện kiến thức trong những giai đoạn cao điểm trước kỳ thi.

**Quy tắc đối chiếu:** mọi công việc (pha, tính năng, thay đổi) ghi rõ khớp mục tiêu nào (M1–M7), khớp càng nhiều càng tốt; việc khớp 0 mục tiêu thì báo giáo viên trước khi làm. Sau mỗi pha, agent "khách hàng" (`.claude/agents/khach-hang.md`) đóng vai học sinh dùng thử và chấm theo 7 mục tiêu.

## 1. Thông tin chung
- Repo GitHub: VuDung1510/web-luyen-de-VLSN (nhánh main; GitHub Pages phát hành từ main).
- Trang học sinh: https://vudung1510.github.io/web-luyen-de-VLSN/ · Trang giáo viên: .../admin.html
- Dữ liệu web: Google Sheet "web luyện đề" (HocSinh, DeThi, CauHoi, KetQua, CaiDat), Apps Script gắn kèm làm máy chủ.
- Ngân hàng câu hỏi: Google Sheet "KHO CÂU HỎI VẬT LÝ" (Kho câu hỏi, Thống kê, Nhật ký nhập, Danh mục chủ đề), hình ở thư mục "02. HÌNH VẼ".
- File kho đang dùng (từ 18/11/2026, thay file cũ không còn mở được): "KHO CÂU HỎI VẬT LÝ" (id: xem bản trên Drive; repo không ghi id file thật); 10 239 câu, 1 014 câu có đáp án dùng được cho web.
- Mật khẩu quản trị: không ghi vào tài liệu (xem trang tính CaiDat).

## 2. Kiến trúc
- GitHub Pages + Google Apps Script + Google Sheet. Miễn phí.
- Đáp án chỉ nằm trong Google Sheet; chấm trên máy chủ; trình duyệt không nhận đáp án trước khi nộp.
- **Ngân hàng câu hỏi để ở file riêng**; máy chủ chỉ mở kho khi giáo viên tạo đề rồi chép câu được chọn sang CauHoi; học sinh không đọc kho. (18/11/2026)
- Sửa dữ liệu trực tiếp trong Google Sheet thì web tự cập nhật. Không đổi tên trang tính, hàng tiêu đề, cột Mã HS / Mã đề.

## 3. Cấu trúc đề và chấm điểm
- Theo đề tốt nghiệp THPT từ 2025: Phần I 0,25 điểm/câu; Phần II đúng 1/2/3/4 ý → 0,1/0,25/0,5/1 điểm; Phần III 0,25 điểm/câu (dấu phẩy, sai số, nhiều đáp án cách "|").
- Điểm quy về thang 10. Công thức LaTeX trong $…$.
- Phần IV Tự luận: chưa hỗ trợ chấm; khi lấy từ kho thì tạm bỏ qua.
- Mức độ NB/TH/VD/VDC; kho ghi Biết/Hiểu/Vận dụng → NB/TH/VD.
- Chủ đề cho nhận xét và gợi ý đề tương tự: theo Chương / Bài của kho.

## 4. Tài khoản, học sinh, kết quả
- Đăng nhập PIN (mặc định ngày + tháng sinh) hoặc Google. Sai PIN 5 lần khóa 10 phút.
- Học sinh tự đổi PIN (cần PIN hiện tại); giáo viên đặt lại được.
- Nút Đổi PIN và ô mục tiêu điểm tạm ẩn trên trang thật cho tới khi dán Code.gs mới ở Pha 6. (18/11/2026)
- Trước mỗi lần làm bài, học sinh đặt mục tiêu điểm; chưa đạt thì động viên + gợi ý đề tương tự.
- Mỗi bài nộp ghi 1 dòng vào KetQua; có bảng điểm theo lớp, xuất CSV, tùy chọn email.
- Game hóa (09/12/2026): XP, cấp độ, nhân vật đồng hành, chuỗi ngày, nhiệm vụ, huy hiệu công khai và ẩn.
  - XP không ảnh hưởng điểm thật; điểm bài thi thật cao được phần thưởng bổ sung (ví dụ thẻ giữ chuỗi, vinh danh trên trang chủ hoặc bảng xếp hạng, mở khóa huy hiệu, khung avatar, nền tên), mức cụ thể chốt trong đặc tả.
  - Chép hình nhân vật và câu thoại từ app habit.vatlysieunham.edu.vn của giáo viên (giáo viên cho phép), bổ sung câu thoại hài hước theo trend.
  - Tên hiển thị: đề kiểm tra hiện tên thật; đề luyện tập và đề thi đua chung hiện biệt danh học sinh tự chọn.
  - Chi tiết (09/12/2026):
    1. Loại đề khi giáo viên tạo đề: **Kiểm tra** (tên thật, tính thưởng điểm cao), **Thi đua** (mở cho mọi lớp, xếp hạng chung, biệt danh), **Luyện tập** (biệt danh). Bảng xếp hạng tên thật chỉ hiện top 10 và vị trí của chính em; vinh danh hiện sau giờ đóng đề.
    2. Thưởng điểm thi thật cao: **Đỉnh** (từ 8,5 điểm hoặc top 3 của lớp ở đề đó) — vinh danh trang chủ 7 ngày + khung avatar vàng; **Bứt phá** (cao hơn điểm tốt nhất trước đây của chính em ít nhất 1 điểm) — 1 thẻ giữ lửa + một nền tên mới.
    3. Biệt danh: lọc từ cấm, đổi tối đa 1 lần/tuần, giáo viên xem và sửa được.
    4. Nhân vật đồng hành: giữ hướng Tinh tú và Tu tiên từ app habit, bỏ các hướng khác và nhánh Ma giới; thêm 5 hướng mới hợp với học sinh (chốt khi duyệt thiết kế Pha 10).
    5. Câu thoại để trong trang tính riêng để giáo viên tự sửa.
  - Bổ sung (09/12/2026):
    1. Giao diện: trang chủ chỉ có một ô gọn (nhân vật, chuỗi ngày, nhiệm vụ hôm nay), phần còn lại trong mục Thành tích riêng; nút Làm đề luôn nổi bật nhất (M5). Giáo viên góp ý thêm khi thấy giao diện.
    2. Nhân vật đồng hành: 7 hướng — Tinh tú, Tu tiên, Phi hành gia, Lượng tử, Năng lượng, Tốc độ, Mèo Schrödinger.
    3. Bạn đồng hành: nhóm học 2–4 bạn (tự lập bằng mã mời hoặc giáo viên xếp), lửa nhóm đếm số bạn giữ lửa và không đứt vì một bạn, mục tiêu tuần chung, phòng học chung, câu cả nhóm hay sai, hỏi đáp theo từng câu; nhóm không thấy điểm cụ thể của bạn khác (trừ khi bạn đó tự chia sẻ); giáo viên xem và đổi thành viên được.
  - Bổ sung 2 (09/12/2026):
    1. Hỏi đáp trong nhóm học: không có phòng chat chung; mỗi câu hỏi gắn với một câu trong đề, trả lời bằng chữ tự do (có công thức) **và** ảnh chụp lời giải viết tay (làm luôn trong Pha 16; ảnh nén, lưu thư mục Drive riêng). Người hỏi bấm "Hiểu rồi" thì người giảng được XP (có giới hạn/ngày); lọc từ cấm, nút báo cáo, giáo viên xem và vào giảng được. Câu thuộc đề Kiểm tra hoặc Thi đua đang mở thì không được hỏi nhóm.
    2. Huy hiệu và thành tựu là vật trang trí, không ảnh hưởng điểm thật, nên làm càng nhiều càng tốt để khuyến khích học sinh.
  - Pha 10 (duyệt thiết kế 09/12/2026): (1) ô nhân vật gọn nằm trên các ô thống kê ở trang chủ, mọi thứ khác ở mục Thành tích; (2) XP: nộp đề thi (làm ≥ 1/2 số câu, dùng ≥ 1/3 thời gian) +20, chỉ 2 lượt đầu mỗi đề; mỗi câu đúng trong đề thi +1; đạt mục tiêu điểm +15; xong đề luyện tập / đề nhanh +10 (tối đa 5 đề/ngày); khắc phục một câu Sổ tay +5 (tối đa 20/ngày); phân loại lỗi kèm ghi chú +2 (tối đa 20/ngày); tối đa 250 XP/ngày (`XP_TOI_DA_NGAY`); XP không cộng vào điểm thật; (3) 10 cấp, ngưỡng 0 · 150 · 390 · 810 · 1 410 · 2 190 · 3 300 · 4 800 · 6 990 · 10 000 XP; (4) 7 hướng nhân vật, 5 hướng mới vẽ đủ 10 cấp theo nét vẽ của web thói quen, đổi hướng giữ nguyên XP; (5) công tắc `CHO_THANH_TICH`: tắt thì học sinh không thấy, XP vẫn tính âm thầm; (6) câu thoại ở trang tính `LoiThoai`, giáo viên sửa được. (7) Duyệt đặc tả 09/12/2026: không tính lùi XP cho bài làm trước ngày phát hành; chỉ thưởng +15 đạt mục tiêu khi mục tiêu ≥ điểm trung bình 3 bài thi gần nhất (chưa có bài thì ≥ 5); đề luyện tập cũng phải làm ≥ 1/2 số câu và ≥ 1/3 thời gian mới được +10. (8) 09/12/2026: giáo viên tạm duyệt 70 hình nhân vật (sửa lại sau được: thay file SVG cùng tên, không sửa code); 187 câu thoại giáo viên đọc và gửi lại sau (sửa được bất cứ lúc nào ở trang tính LoiThoai). (9) Duyệt 10/12/2026 sau khách hàng dùng thử: +20 nộp đề thi và +10 đề luyện tập chỉ khi đúng ít nhất 1/3 số câu (dưới mức đó vẫn được +1 mỗi câu đúng); ghi chú lỗi phải có ít nhất 3 từ khác nhau mới được +2; ô nhân vật ở trang chủ thu gọn một dòng (câu chào bấm 💬 mới hiện) và 4 ô số liệu trang chủ xếp một hàng trên điện thoại, để nút "Bắt đầu làm bài" nằm trong màn hình đầu.
  - Pha 11 Nhiệm vụ ngày (giáo viên duyệt thiết kế + đặc tả 10/12/2026, chốt Q1–Q6 theo đề xuất): (1) XP nhiệm vụ không tính vào trần ngày, vẫn cộng vào XP hôm nay; (2) +10 mỗi nhiệm vụ, +15 khi xong hết nhiệm vụ được giao trong ngày; (3) mỗi ngày được đổi 1 nhiệm vụ chưa bắt đầu, chỉ sang việc cùng nhóm; (4) nhiệm vụ Sửa lỗi và Ghi chú: 3 câu (ít hơn nếu Sổ tay không đủ, tối thiểu 1); (5) ngày không đủ việc phù hợp thì giao ít hơn, không bịa việc, 0 việc thì ẩn ô; thưởng đủ cả tính trên số việc được giao; (6) chuỗi ngày (Pha 12) giữ khi có ít nhất 1 hoạt động học nghiêm túc, không bắt buộc xong nhiệm vụ. Công tắc CHO_NHIEM_VU mặc định bật. Code.gs 1.12.0, dán ở đợt A. (7) 10/12/2026 giáo viên chọn thu gọn: trên trang chủ nhiệm vụ chỉ là một dòng trong ô nhân vật (việc tiếp theo + nút đi làm), nút "Bắt đầu làm bài" giữ trong màn hình đầu; danh sách đủ ở Thành tích → Nhiệm vụ. (8) 10/12/2026 sau khách hàng dùng thử, giáo viên duyệt: câu Sổ tay loại "Đoán mò" vẫn được +2 XP ghi chú nhưng không tính nhiệm vụ Ghi chú; chọn bài yếu cho đề nhanh chỉ đếm câu hổng kiến thức còn đỏ/vàng, từ bài làm nghiêm túc (bài có XP); một bài xong nhiều nhiệm vụ cùng lúc thì giữ như hiện tại. Nhiệm vụ Sửa câu chỉ giao khi đề khắc phục dựng được. Code.gs 1.12.3.
  - Pha 12 Chuỗi ngày + Cần nhắc (giáo viên duyệt thiết kế + đặc tả 10/12/2026, chốt Q1–Q8 theo đề xuất): (1) ngày học = ngày có ít nhất 1 bài nộp nghiêm túc (đề thi hoặc đề luyện/nhanh/khắc phục, kể cả khi hết lượt XP hoặc chạm trần); lỡ 2 ngày liền vẫn giữ, từ ngày lỡ thứ 3 tự dùng thẻ giữ lửa, 1 thẻ mỗi thứ Hai, giữ tối đa 2, không trừ XP; (2) chỉ phân loại lỗi/ghi chú Sổ tay không tính ngày học; (3) nhiệm vụ ngày không có luật riêng, không thưởng thẻ; (4) không có nút xin bận; (5) danh sách Cần nhắc dùng được cả khi công tắc tắt, chỉ nút Gửi trên web cần bật; (6) nhắc qua web + chép để gửi Zalo riêng từng em, không email, không nhắn phụ huynh; (7) ngưỡng: chưa học 3 ngày, XP tuần trước < 50, vừa khép chuỗi ≥ 5 ngày (sửa trong Cài đặt); (8) lời nhắc mẫu xưng thầy, sửa trong hộp trước khi gửi. Ngày nghỉ chung CHUOI_NGAY_NGHI do giáo viên đặt. Không có bảng xếp hạng chuỗi. Code.gs 1.13.0, dán ở đợt A. (10/12/2026) Giáo viên đổi tên: chữ hiển thị "chuỗi đã khép" thành "lửa đã tắt" ("Ngọn lửa N ngày đã tắt", viên "🔥 Nhóm lửa lại", lý do Cần nhắc "Vừa tắt lửa N ngày"); Code.gs 1.13.2. (10/12/2026) Giáo viên chốt sau báo cáo Pha 12: bài luyện đúng dưới 1/3 chỉ tính ngày học khi làm ≥ 80% số câu và ở lại ≥ 1/2 thời gian (trang kết quả ghi lý do), đề thi giữ luật cũ; "N ngày chưa học" đếm tới hôm qua; em đã học lại thì rời danh sách Cần nhắc; ô "lửa đã tắt" ở lại tới khi em bấm × hoặc học lại; bài luyện chưa nghiêm túc hoặc đúng dưới 1/3 không có câu thoại khen. Code.gs 1.13.3.
  - Pha 13 Bạn đồng hành A — nhóm học (giáo viên duyệt thiết kế + đặc tả 10/12/2026, chốt Q1–Q8 theo đề xuất): (1) nhóm 2–4 bạn, em tự lập bằng mã mời 6 chữ (chỉ cùng lớp) và giáo viên xếp/sửa, công tắc "Cho em tự lập nhóm"; (2) tên nhóm chọn từ danh sách 30 tên Vật lý, không gõ tự do; (3) ngày giữ lửa nhóm khi ít nhất một nửa số bạn có ngày học, lỡ 2 ngày vẫn giữ, nhóm không có thẻ giữ lửa, nhóm 1 bạn chưa có lửa; (4) mục tiêu tuần chung, nhóm chọn ngày học / bài làm nghiêm túc / câu sửa Sổ tay, đạt thì mỗi bạn có góp +30 XP (ngoài trần), không thưởng thẻ; (5) bạn trong nhóm chỉ thấy tên gọi, nhân vật + cấp, đã học hôm nay chưa, đóng góp tuần — không thấy điểm, XP, chuỗi ngày cá nhân, câu sai; (6) cổ vũ bằng 4 câu có sẵn, không chat, 3 lượt/ngày, mỗi bạn 1 lượt; (7) trang chủ không thêm dòng, nhóm hiện ở ô thông báo; (8) em đổi nhóm tối đa 1 lần/tuần, giáo viên không giới hạn. Code.gs 1.14.0, dán ở đợt A. (11/12/2026) Giáo viên góp ý giao diện: bớt chữ, chia ô có viền nổi; mục "Gần đây" bỏ dòng "bạn đã học hôm nay" (ô của từng bạn đã cho biết), tối đa 5 dòng. (11/12/2026) Sau kiểm thử: bạn có góp nhưng rời nhóm trước khi nhận thì không được +30 (thưởng nhóm dành cho bạn còn trong nhóm). Code.gs 1.14.1. (11/12/2026) Sau báo cáo pha, giáo viên chốt 4 câu theo đề xuất: (a) mục tiêu "Bài" chỉ đếm bài được XP nộp đề / làm xong đề luyện (đúng từ 1/3, còn lượt XP), ngày học và lửa nhóm giữ luật Pha 12; (b) vào ngày cuối giữ lửa, nhóm chưa đủ bạn học thì ô thông báo trang chủ nhắc kèm nút Làm đề nhanh, xếp sau lời nhắc của thầy và cổ vũ; (c) riêng tuần nhóm được lập, mức tính theo số ngày còn lại (làm tròn lên); (d) giữ mặc định "Ngày học", thêm gợi ý "Câu Sổ tay: cùng sửa câu sai — giúp lên điểm nhất". Code.gs 1.14.3. Pha 13 xong.
  - Pha 14 Huy hiệu công khai và ẩn (giáo viên duyệt thiết kế 10 màn + đặc tả 15/12/2026, chốt Q1–Q8 theo đề xuất): (1) huy hiệu không cộng XP, không ảnh hưởng điểm thật; (2) tính lại từ dữ liệu cũ (bài đã nộp, Sổ tay, kỷ lục chuỗi, cấp) một lần, không cộng XP, hiện khung "em đã có sẵn N huy hiệu" một lần; (3) huy hiệu ẩn chưa mở hiện dấu ? kèm gợi ý mờ (cách A); (4) em tự chọn trưng tối đa 3 huy hiệu cho bạn trong nhóm, không chọn thì không ai thấy; (5) báo huy hiệu mới bằng dòng 🏅 ở trang kết quả và chấm đỏ trên mục Thành tích, trang chủ không thêm gì; (6) trang tính `HuyHieu` để giáo viên sửa tên, biểu tượng, mô tả, tắt từng huy hiệu (điều kiện mở nằm trong code); (7) hạng Chương: Đồng đúng 20 câu, Bạc làm từ 40 câu tỉ lệ điểm từ 70%, Vàng làm từ 60 câu từ 85% và đúng từ 10 câu Vận dụng/Vận dụng cao, tỉ lệ tính trên 60 câu gần nhất, tụt về sau vẫn giữ huy hiệu; (8) giữ danh sách 132 huy hiệu (87 cố định + 15 chương × 3 hạng) như đặc tả, màn chi tiết hiện "x% bạn cùng lớp đã có" (chỉ phần trăm, không tên). Hiện mới có học sinh mẫu để thử, chưa có học sinh thật. Code.gs 1.15.0, dán ở đợt B. Sau báo cáo pha, giáo viên chốt 16/12/2026 cả 4 câu theo đề xuất: (1) lượt 1 và 2 của một đề đều tính huy hiệu (như XP), lượt 3+ không; (2) Kho báu ẩn chỉ tính bài làm nghiêm túc; (3) bộ Chương đứng đầu danh sách bộ sưu tập, dưới vòng số có dòng "Chương cần ôn: X · N%" (chương tỉ lệ thấp nhất trong các chương đã làm từ 20 câu); (4) huy hiệu điểm vẫn trưng được cho nhóm (em tự chọn), màn chọn trưng ghi "Huy hiệu điểm cho bạn biết mốc điểm em từng đạt". Code.gs 1.15.3 (không đổi máy chủ khi chốt), đợt B.
  - Pha 15 Loại đề, biệt danh và xếp hạng XP tuần (giáo viên duyệt thiết kế 9 màn + đặc tả 16/12/2026, chốt Q1–Q8 theo đề xuất): (1) đề cũ và đề mới mặc định là Kiểm tra; (2) bảng xếp hạng đề Kiểm tra (tên thật, 10 bạn đầu + vị trí của em) chỉ hiện với học sinh sau giờ đóng đề, đề không có giờ đóng thì hiện ngay; (3) em chưa chọn biệt danh thì máy gán biệt danh ghép cố định theo mã học sinh, hộp chọn biệt danh hiện một lần và bỏ qua được, lần chọn đầu không tính lượt đổi; (4) em tự gõ được biệt danh (3–20 ký tự, lọc từ cấm, không trùng biệt danh hay tên thật của bạn khác), đổi 1 lần mỗi tuần, giáo viên sửa và khóa được; (5) bảng biệt danh không hiện lớp, chỉ biệt danh, nhân vật, cấp; (6) bảng biệt danh cũng chỉ hiện 10 bạn đầu + em; bỏ bảng Tổng hợp (trung bình mọi đề) phía học sinh, giáo viên vẫn có; (7) xếp hạng XP tuần 2 phạm vi Lớp (mặc định) và Cả trường, 10 bạn đầu + em + 3 bạn đầu tuần trước, tính lại thứ Hai, em chưa có XP tuần thì không vào bảng; (8) đề Thi đua để trống ô Dành cho lớp thì mở cho mọi lớp, giáo viên ghi lớp thì chỉ các lớp đó và xếp hạng chung giữa các lớp ấy. Code.gs 1.16.0, dán ở đợt B. Sau báo cáo pha, giáo viên chốt 16/12/2026 cả 5 câu theo đề xuất: (1) bảng Kiểm tra có giờ đóng hiện lúc giờ đóng + thời gian làm bài + 2 phút, chỉ tính bài nộp trước lúc đó; (2) giáo viên bấm Đóng đề sớm thì bảng Kiểm tra hiện sau giờ bấm + thời gian làm bài + 2 phút (máy ghi giờ bấm ở cột "Thầy đóng lúc", mở lại thì xóa); (3) bảng Thi đua chỉ tính lượt làm đầu tiên, Luyện tập vẫn lấy lần tốt nhất; (4) cấm thêm "chó", "vãi" trong biệt danh (khi gõ có dấu); (5) chấp nhận bạn cùng nhóm đoán được biệt danh của nhau qua nhân vật + cấp. Code.gs 1.16.3, đợt B.
  - Pha 16 Bạn đồng hành B — học cùng nhau (giáo viên duyệt thiết kế 10 màn + đặc tả 18/12/2026, chốt Q1–Q8 theo đề xuất): (1) ảnh lời giải riêng tư: file Drive không chia sẻ, chỉ bạn trong nhóm và giáo viên xem qua máy chủ; (2) chỉ hỏi nhóm câu em đã làm và đã được xem lời giải, không hỏi câu của đề Kiểm tra/Thi đua đang mở; (3) người giảng +10 XP mỗi lần được bấm "Hiểu rồi", mỗi câu hỏi chỉ một người được XP, tối đa 30 XP/ngày từ giảng, lời giảng có ảnh hoặc từ 20 ký tự, giáo viên giảng không tính XP, người hỏi không có XP; (4) câu cả nhóm hay sai không ghi tên, chỉ "n/N bạn đang sai"; (5) phòng học chung: hẹn giờ một đề chung (đề nhanh một bài hoặc câu cả nhóm hay sai), mở từ giờ hẹn tới hết ngày, nộp xong thấy mỗi câu mấy bạn đúng (không tên), +10 XP mỗi bạn khi từ 2 bạn và ít nhất nửa nhóm làm xong, không có đồng hồ chung; (6) một bạn bấm báo cáo thì lời đó (cả ảnh) ẩn với cả nhóm ngay, chờ giáo viên bỏ ẩn hoặc xóa; (7) báo cho em ở ô thông báo có sẵn trang chủ (Pha 13) và chấm đỏ trên Thành tích, không thêm ô; (8) mỗi em tối đa 3 câu hỏi mới/ngày, 5 câu đang mở; câu hỏi tự đóng sau 14 ngày không ai đụng; ảnh giữ tới khi giáo viên xóa, không tự xóa. Code.gs 1.17.0, dán ở đợt B. Duyệt báo cáo pha 20/12/2026 (Code.gs 1.17.3): đề chung chỉ tính "cùng làm xong" (+10 XP) khi bài đạt luật XP luyện tập; bài bắt đầu trước 23:59 và nộp trong thời gian làm bài vẫn được tính; bộ lọc từ tục hỏi đáp vẫn chỉ so từ có dấu (không chặn nhầm chữ gõ không dấu), thêm vài cách viết lách hay gặp (đ.m, đ3o, đ*o, đcm, đkm, vcl); học sinh báo cáo 🚩 để ẩn ngay.

## 5. Ngân hàng câu hỏi và cách tạo đề
- Hai cách nhập đề: (a) tải đề hoàn chỉnh (đề gốc từ kho theo Nguồn + Vị trí, hoặc file Word/Excel); (b) tạo đề từ ngân hàng (lọc, chọn câu, ma trận đề).
- Chỉ lấy câu đã có đáp án.
- Mở rộng: ma trận đề 1 chạm (18–4–6), học sinh tự tạo đề luyện từ kho (không tính bảng xếp hạng), đề "luyện câu đã sai", đề nhanh 10 phút theo bài.
- Nhiều mã đề: hoãn, tạm dùng "Trộn câu". (18/11/2026)
- Kết quả luyện tập lưu ở trang tính riêng KetQuaLuyenTap. (18/11/2026)
- Câu thuộc đề thi chưa công bố lời giải không xuất hiện trong luyện tập cho tới khi đề đó công bố lời giải. (18/11/2026)
  - Cách hiểu "đã công bố lời giải": đề đã đóng (hết hạn hoặc giáo viên đóng) và đề cho xem lời giải. Đề đang mở ở mọi chế độ hiện lời giải, kể cả "ngay sau khi nộp", vẫn bị chặn (19/11/2026).
- Đề Word của giáo viên gõ công thức bằng Equation có sẵn của Word. (18/11/2026)
- Quy tắc nhập kho (Cowork, 11/2026): nhập toàn bộ câu của mỗi đề/tài liệu, gắn nhãn 7 tiêu chí: khối; chủ đề (lớp – chương – bài); dạng câu (Phần I/II/III); mức độ; nguồn; đi kèm (đáp án, lời giải, hình); mã câu. Ba tiêu chí đầu ưu tiên; chưa rõ thì hỏi giáo viên.
- Câu tự luận vẫn nhập kho, nhãn "Phần IV – Tự luận" (mã P4). Trắc nghiệm 4 lựa chọn kiểu cũ xếp Phần I. (11/2026)
- Nhập xong mỗi đề: báo thống kê các câu vừa thêm.
- Kho lưu trên Drive, thư mục TÀI LIỆU ONLINE / KHO TÀI LIỆU; bản sao trên máy tại D:\VLSN\KHO ĐỀ\KHO ĐỀ MẪU.
- Nhập Lớp 10 (Cowork, 26/11/2026): danh mục Lớp 10 theo SGK Kết nối tri thức (7 chương, 34 bài, mã L10C{chương}B{bài}); số thứ tự mã câu đánh riêng theo từng lớp. Câu đo g có tính sai số xếp Bài 11. Câu Phần III dùng chung đoạn dẫn thì chép đoạn dẫn vào từng câu. Chỉ nhập bản có lời giải; bỏ câu thiếu đáp án hoặc đáp án nhập nhằng. Bài, mức độ, năng lực đợt này gán tự động, ghi chú ở cột "Ghi chú phân loại" để soát dần. Hình lưu ở 02. HÌNH VẼ/Lớp 10, tên file theo mã câu.
- **Sổ tay cá nhân (chốt 26/11/2026, Pha 7):** tab mới cho học sinh, lưu mọi câu làm sai, phân loại lỗi, nhắc lỗi lặp lại, gợi ý cách sửa và tạo đề ngắn để khắc phục.
  - Giao diện hai nửa: trái là danh sách câu sai để tra cứu (chi tiết mở rộng/thu gọn); phải là sổ tay, chỉ hiện tên lỗi, mức độ theo màu, tỉ lệ từng loại lỗi và ghi chú của học sinh; giải pháp và bản đồ lỗi chỉ hiện khi bấm vào.
  - Hai nhóm lỗi: **"Sai ngoo"** (ưu tiên, hiện trước): nhớ nhầm công thức, đọc sai đề/bỏ sót dữ kiện, tính toán/quên đổi đơn vị, sót ý/sót câu/quên không làm. **"Hổng kiến thức"** (theo chương/bài, gồm cả câu đoán mò): để xuống cuối.
  - Máy tự đoán loại lỗi khi chắc chắn, không chắc thì hỏi học sinh; học sinh tự sửa được loại lỗi của từng câu.
  - Câu thuộc đề chưa công bố lời giải vẫn hiện nội dung, chỉ ẩn đáp án và lời giải.
  - Sau khi nộp bài, web hiện một lần toàn bộ câu sai để học sinh chọn lý do từng câu, được bỏ qua.
  - Một lỗi tính là đã khắc phục khi làm đúng 2 lần ở 2 ngày khác nhau.
  - Trước khi làm đề, học sinh bắt buộc đánh dấu đã đọc phần "điều cần nhớ" lấy từ sổ tay.
  - Chốt thêm 26/11/2026: thẻ công thức (tên gợi nhớ, phạm vi, dấu hiệu theo từng bài) do Cowork "Kho đề" soạn nháp, giáo viên duyệt; thời gian đề xuất cho đề 50 phút: Phần I 15, Phần II 15, Phần III 12, kiểm tra lại 8 phút (co giãn theo thời gian đề); dùng danh sách từ khóa dễ đọc sai mặc định, giáo viên bổ sung trong CaiDat, chưa gắn từ khóa riêng từng câu; đánh dấu câu đúng nhưng đoán mò làm sau Pha 7c.
  - Giao diện sổ tay (chốt 26/11/2026): nền giấy kẻ, mỗi dòng chữ cao đúng một dòng kẻ, chữ nằm giữa hai dòng kẻ (không dùng kiểu viết sát dòng kẻ).
- **Soát câu (chốt 04/12/2026, Pha 8):** trang quản trị có tab tự lập danh sách câu cần soát (câu bị web loại, nghi trùng, kết quả làm bài bất thường, ghi chú cần giáo viên kiểm tra, học sinh báo lỗi), nút mở thẳng đúng hàng trong Sheet kho, đánh dấu Đã soát / Cần sửa. Máy chủ vẫn không ghi vào file kho: dấu soát lưu ở Sheet web. Đặc tả docs/spec/pha-8-soat-cau.md đã duyệt 04/12/2026; có nút "Báo lỗi câu này" cho học sinh (mặc định bật, tối đa 10 lần/ngày/em); người cộng tác được đánh dấu soát.
- **Phòng thi (chốt 04/12/2026, Pha 9, học từ các web luyện đề khác — `docs/THAM-KHAO-WEB-KHAC.md`):**
  - Đếm số lần học sinh rời trang làm đề thi (chuyển tab, chuyển ứng dụng, tải lại trang) và tổng thời gian rời. Học sinh được báo trước ở trang giới thiệu đề và thấy lời nhắc khi quay lại. Giáo viên xem ở Kết quả và trong bài làm. Chỉ để tham khảo, không trừ điểm. Không áp dụng cho luyện tập.
  - Tùy chọn mới của đề "Trộn phương án" (mặc định Không): mỗi lượt làm đảo thứ tự A–D của câu Phần I đủ 4 phương án. Máy chủ tự quy về chữ cái gốc khi chấm, nên đáp án, thống kê và sổ tay vẫn theo đề gốc. Xem lại bài hiện theo thứ tự đề gốc.
  - Giấy nháp vẽ tay và máy tính bỏ túi khoa học ngay trong trang làm bài (đề thi và luyện tập). Nháp chỉ lưu trên máy học sinh, xóa khi nộp bài.
  - Thẻ đề và trang giới thiệu đề hiện "N bạn đã làm đề này" (số học sinh khác nhau đã nộp đề).
  - Chưa làm (để sau): khóa bảng xếp hạng tới giờ đóng đề, nộp ảnh bài tự luận, hỏi AI theo câu.

## 6. Thiết kế
- ~~Phương án B: nền sáng cho phần làm bài, đầu trang/kết quả phong cách bảng đen, chế độ tối.~~
- ~~Bảng màu bảng đen #1e2b27 … và logo mê cung chữ Q.~~
- **Đổi màu và logo (chốt 18/11/2026, Cowork):** giữ nguyên giao diện web hiện tại và bố cục hiện tại; đổi màu chủ đạo sang xanh **#1D6B3E** (màu chủ đạo bảng màu VLSN); đổi logo thành logo VLSN lấy từ vatly.ai (ảnh "Logo Vật Lý Siêu Nhẩm" ở góc trên khung bài học). Không làm bố cục phương án B.
- Giữ: phông Montserrat, tiêu đề in hoa đậm 800; slogan "VẬT LÝ SIÊU NHẨM - ĐỊNH HƯỚNG TRUYỀN CẢM HỨNG"; chân trang "HỆ THỐNG GIÁO DỤC VẬT LÝ SIÊU NHẨM" + hotline 0978 650726 - 0326 425 111.
- Chỉ hiện thương hiệu trung tâm, không đưa tên giáo viên lên phần nhận diện.
- **Bảng màu Sổ tay (chốt 26/11/2026, Pha 7):** được dùng thêm ngoài bảng màu Pha 5 — nền giấy kẻ, chấm mức độ đỏ/vàng/xanh, màu chữ nhãn đỏ #b42323 và xanh #1D6B3E, màu 6 loại lỗi. Màu loại lỗi đậm hơn khoảng 1,5 lần so với trang mẫu (độ tương phản với nền giấy ×1,5) để học sinh phân biệt rõ hơn: công thức #5347a0, đọc đề #215f92, tính toán #0c7069, sót #94396c, hổng kiến thức #4e5a6b, chưa phân loại #9fa5ae (giao diện tối chỉ đậm thêm màu chưa phân loại). Mã đầy đủ: biến `--nb-*` trong `assets/css/style.css`.
- Pha 5 làm theo đúng mục này, ưu tiên dòng "Đổi màu và logo". (18/11/2026)
- Menu đầu trang (chốt 10/12/2026, giáo viên): trên điện thoại (khổ ≤ 640 px) menu thu vào một nút ☰ ghi tên mục đang mở, bấm mới hiện danh sách (cả trang học sinh và trang quản trị). Trên máy tính giữ menu một hàng, không bao giờ tách xuống dòng riêng hay phải kéo trượt: thiếu chỗ thì thu nhỏ khoảng cách và ẩn chữ cạnh logo, vẫn thiếu (khung hẹp, phóng to chữ) thì cũng thu vào nút ☰.
- **Form VLSN cho file Word đề** (Cowork, 10/11/2026): file Word đề tạo mới dựng từ mẫu MAU_CHUAN_WORD_VLSN.docx; khổ Letter dọc; lề 2 / 1,5 cm; font Cambria Math 12, giãn dòng 1,15; công thức gõ bằng Equation; header/footer, khung đầu đề, tiêu đề "PHẦN 1. TRẮC NGHIỆM NHIỀU LỰA CHỌN" / "PHẦN 2. TRẮC NGHIỆM ĐÚNG SAI" / "PHẦN 3. TRẮC NGHIỆM TRẢ LỜI NGẮN", phương án A–D đặt tab, Phần III có dòng "Đáp án của em", cuối đề "---------- HẾT ----------". (Liên quan Pha 3: bộ đọc file Word phải nhận dạng đúng mẫu này.)

## 7. Hiệu năng (Pha 1)
- Hiện ngay dữ liệu đã lưu trên máy, cập nhật ngầm; gộp nhiều lần gọi thành 1; máy chủ nhớ tạm; khung xương trang khi tải.
- Thời gian máy chủ nhớ tạm dữ liệu: 60 giây. Không làm hẹn giờ giữ máy chủ. (18/11/2026)

## 8. Quy trình làm việc — phương án B (18/11/2026)
Mỗi pha 3 vai độc lập: người làm, người soát code, người kiểm thử (xem docs/spec/00-quy-trinh.md).
1. Pha 0 — Đặc tả + tiêu chí nghiệm thu (đã duyệt 18/11/2026).
2. Pha 1 — Tăng tốc.
3. Pha 2 — Nối ngân hàng câu hỏi.
4. Pha 3 — Tải đề Word/Excel lên.
5. Pha 4 — Luyện tập cho học sinh.
6. Pha 5 — Thiết kế VLSN: đổi màu xanh và logo VLSN, giữ bố cục hiện tại (18/11/2026).
7. Pha 6 — Phát hành; giáo viên dán Code.gs một lần cho tất cả.
- Thứ tự pha: giữ nguyên 1 → 6. (18/11/2026)
- **Người cộng tác (chốt 24/11/2026):** giáo viên được mời thêm người cùng làm, gồm sửa code và dữ liệu web.
  1. GitHub: thêm làm Collaborator với quyền Write. Người cộng tác làm trên nhánh riêng, gộp vào `main` qua pull request, giáo viên (chủ repo) duyệt trước khi gộp, vì `main` phát hành thẳng ra trang thật.
  2. Sheet "web luyện đề": chia sẻ quyền Người chỉnh sửa. Người cộng tác vào trang quản trị bằng email Google ghi thêm vào `CaiDat` → `EMAIL_GIAO_VIEN` (nhiều email cách nhau dấu phẩy), hạn chế dùng chung mật khẩu quản trị.
  3. Kho "KHO CÂU HỎI VẬT LÝ", thư mục "02. HÌNH VẼ" và thư mục "WEB LUYỆN ĐỀ – TÀI LIỆU CHUNG": chia sẻ theo việc được giao (quyền sửa hoặc chỉ xem).
  4. Chỉ giáo viên (chủ máy chủ) bấm Triển khai → Phiên bản mới cho Apps Script. Người cộng tác sửa `Code.gs` trong repo, tăng `APP_VERSION`, ghi việc vào `docs/VIEC-GIAO-VIEN.md`.
  5. Người mới (và Claude của họ) đọc theo thứ tự: `CLAUDE.md` → `docs/TONG-QUAN.md` → file Quyết định đã chốt. Quyết định chung vẫn ghi vào file trên Drive. Không ghi tên, email người cộng tác vào repo.
- **Pha 7 — Sổ tay cá nhân (chốt 26/11/2026):** 7a sổ tay tự động (danh sách câu sai, phân loại lỗi máy tự đoán, mức độ theo màu); 7b học sinh tự phân loại lỗi, ghi chú, lời nhắc trước khi làm đề và công cụ khắc phục từng loại lỗi; 7c đề khắc phục và trạng thái đã khắc phục. Đặc tả: `docs/spec/pha-7-so-tay.md`. Chốt 26/11/2026: làm xong cả 7a, 7b, 7c rồi giáo viên dán Code.gs **một lần** (như Pha 6); từng pha con vẫn gộp vào `main` qua pull request, trang web tự ẩn mục Sổ tay khi máy chủ chưa cập nhật.
- **Pha 9 — Phòng thi (chốt 04/12/2026):** 4 việc ghi ở mục 5 (Phòng thi). Có đổi Code.gs: ~~bản 1.9.0~~ gộp cùng Pha 8 thành **bản 1.10.0** (08/12/2026); giáo viên dán lại Code.gs và triển khai Phiên bản mới sau khi gộp; trang web tự ẩn phần cần máy chủ mới khi máy chủ chưa cập nhật. Đặc tả: `docs/spec/pha-9-phong-thi.md`.
- **Game hóa — Pha 10 trở đi (09/12/2026):** chia nhỏ, mỗi pha một chức năng; pha nào cũng có thiết kế (ảnh/trang mẫu), đặc tả, kiểm thử, báo cáo kèm ảnh. Giáo viên duyệt thiết kế trước khi làm code và duyệt kết quả sau mỗi pha; có bảng tiến độ (trang artifact riêng). Làm theo kiểu trao đổi kỹ sư – khách hàng: chưa rõ thì hỏi lại, xong mỗi mục thì báo và lấy ý kiến, kỹ sư được phản biện.
- ~~**Thứ tự pha game hóa (duyệt 09/12/2026):** 10 XP → 11 Nhiệm vụ → 12 Chuỗi ngày → 13 Huy hiệu → 14 Loại đề → 15 Thưởng → 16 Nước rút → 17 Thử thách → 18 Bạn đồng hành; 3 đợt sau Pha 12, 15, 18.~~
- **Thứ tự pha game hóa (sửa 09/12/2026):** 10 XP và nhân vật đồng hành → 11 Nhiệm vụ ngày theo điểm yếu → 12 Chuỗi ngày + danh sách Cần nhắc → 13 Bạn đồng hành A (nhóm, lửa nhóm, mục tiêu tuần, cổ vũ) → 14 Huy hiệu → 15 Loại đề và biệt danh → 16 Bạn đồng hành B (phòng học chung, câu cả nhóm hay sai, hỏi đáp theo câu) → 17 Thưởng điểm thi cao → 18 Chế độ nước rút trước kỳ thi → 19 Thử thách tháng và thử thách lớp. Mỗi pha nằm sau công tắc `CHO_THANH_TICH`; giáo viên dán Code.gs theo 3 đợt: A sau Pha 13, B sau Pha 17, C sau Pha 19. Mỗi pha có bước Khách hàng đánh giá sau Kiểm thử.

## 9. Câu hỏi mở / việc đang chờ
- ~~Code.gs 1.1.0 chưa dán vào Apps Script — dán một lần ở Pha 6.~~ Đã dán Code.gs 1.5.0 ngày 21/11/2026.
- ~~Logo VLSN chuẩn từ vatly.ai: chưa có file (mạng bị chặn).~~ Đã chốt 21/11/2026: dùng logo hiện tại (mê cung chữ Q). Logo trong file Word mẫu là logo mê cung chữ Q — giáo viên xác nhận dùng logo này hay gửi file logo vatly.ai (19/11/2026). Pha 5 tạm dùng logo mê cung, thay sau bằng một file.
- 12 đề xuất tham khảo giao diện từ vatly.ai, Azota, OnLuyen, SHub, Moon: chưa chốt, xem lại sau.

## 10. Nhật ký thay đổi
- 18/11/2026 — Claude Code: tạo file.
- 18/11/2026 — Claude Code: giáo viên duyệt đặc tả Pha 0; ghi các quyết định (thứ tự pha, nhớ tạm 60 giây, hoãn nhiều mã đề, KetQuaLuyenTap, loại câu đang thi khỏi luyện tập, Equation, thiết kế theo mục 6, tạm ẩn Đổi PIN và mục tiêu điểm).
- 18/11/2026 — Cowork: bổ sung quy tắc nhập kho (mục 5), form VLSN cho file Word đề (mục 6); chốt giữ giao diện hiện tại, màu xanh #1D6B3E, logo VLSN từ vatly.ai.
- 19/11/2026 — Claude Code: ghi file kho câu hỏi mới (mục 1). Pha 1 đã gộp; Pha 2 qua soát code và kiểm thử.
- 19/11/2026 — Claude Code: gộp Pha 2; từ Pha 3 làm ở phiên mới theo docs/BAN-GIAO.md.
- 19/11/2026 — Claude Code (phiên mới): bài kiểm thử "Tạo đề" chập chờn của Pha 2 là lỗi của bài test (đọc nhầm mã câu khi gặp câu thiếu hình), không phải lỗi web; đã sửa. Bắt đầu Pha 3.
- 19/11/2026 — Claude Code: Pha 5 viết lại đặc tả theo mục 6. Chưa chốt: file logo chuẩn (tạm dùng logo mê cung, web chỉ trỏ tới một file assets/img/logo-vlsn.png); tiêu đề có in hoa toàn bộ không; slogan ở đầu trang hay chân trang (mặc định: chân trang).
- 19/11/2026 — Claude Code: gộp Pha 3 (Tải đề Word/Excel); soát code và kiểm thử vòng 2 ĐẠT; 4 file Word thật: đúng số câu, 525/525 công thức đổi được. Không đổi Code.gs. Repo không ghi id file thật trên Drive. Bắt đầu Pha 4.
- 19/11/2026 — Claude Code: chốt thêm mục 5 — câu của đề thi chỉ vào luyện tập khi đề đã đóng và cho xem lời giải (theo soát code Pha 4).
- 19/11/2026 — Claude Code: gộp Pha 4 (Luyện tập, Code.gs 1.4.0); soát và kiểm thử ĐẠT sau 3 vòng. Bắt đầu Pha 5.
- 20/11/2026 — Claude Code: gộp Pha 5 (màu xanh #1D6B3E, logo VLSN TẠM, chân trang thương hiệu + hotline + slogan, bỏ tên giáo viên; giữ bố cục). Tiêu đề Montserrat 800 không in hoa toàn bộ (mặc định, chờ giáo viên). Thay logo chuẩn = thay file assets/img/logo-vlsn.png. Bắt đầu Pha 6a.
- 21/11/2026 — Claude Code: gộp Pha 6a (Code.gs bản cuối 1.5.0, README, docs/VIEC-GIAO-VIEN.md); soát code và kiểm thử vòng 2 ĐẠT. Chờ giáo viên làm Pha 6b (dán Code.gs một lần).
- 21/11/2026 — Claude Code: Pha 6b xong cùng giáo viên — máy chủ thật lên Code.gs 1.5.0; TC-6.7, 6.8 ĐẠT; sửa bảng kẻ gạch và hình đặt nổi trong file Word. Lỗi dữ liệu kho (mất Φ, hình nghiêng) ghi cho Cowork (mục 9). Hoàn tất Pha 0–6.
- 21/11/2026 — Claude Code: giáo viên chốt dùng logo hiện tại (mê cung chữ Q) cho web (mục 6, mục 9).
- 21/11/2026 — Claude Code: giáo viên chốt giao diện (mục 6): tiêu đề không in hoa (Montserrat đậm 700); chữ chế độ tối dịu hơn để không chói; slogan ở chân trang; tên trang web không có tên giáo viên (giáo viên tự sửa ở Cài đặt).
- 24/11/2026 — Claude Code: giáo viên chốt cho thêm người cộng tác (sửa code và dữ liệu web), ghi ở mục 8; thêm `docs/TONG-QUAN.md` (tóm tắt chức năng và tài liệu cho người mới).
- 26/11/2026 — Cowork: nhập Lớp 10 (13 đề chính thức + 41 đề cương, bản có lời giải) vào kho; ghi quy tắc nhập Lớp 10 vào mục 5. Kho trên máy đã chốt (2.674 câu L10); chưa đồng bộ lên Google Sheet kho.
- 26/11/2026 — Claude Code: giáo viên chốt tính năng Sổ tay cá nhân cho học sinh (Pha 7a–7c), ghi ở mục 5 và mục 8. Đặc tả `docs/spec/pha-7-so-tay.md` chờ giáo viên duyệt.
- 26/11/2026 — Claude Code: giáo viên duyệt đặc tả Pha 7 và chốt 4 câu hỏi mở theo đề xuất; dựng trang mẫu giao diện Sổ tay.
- 26/11/2026 — Claude Code: giáo viên chốt giao diện sổ tay kiểu chữ nằm giữa hai dòng kẻ (mục 5); bắt đầu làm Pha 7a.
- 26/11/2026 — Claude Code: Pha 7a qua soát code và kiểm thử vòng 2 (ĐẠT). Giáo viên chốt bảng màu Sổ tay, màu loại lỗi đậm hơn ×1,5 (mục 6); dán Code.gs một lần sau Pha 7c (mục 8); cho phép tạo pull request Pha 7a.
- 27/11/2026 — Claude Code: Pha 7b (gộp `main` qua PR #2) và Pha 7c qua soát code + kiểm thử độc lập (ĐẠT). Code.gs 1.8.0 là bản để giáo viên dán một lần sau khi gộp Pha 7c.
- 26/11/2026 — Cowork: đã đồng bộ Lớp 10 lên Google Sheet kho (2.674 câu từ dòng 10241, mã L10C…-00001 đến 02674; 34 dòng Danh mục chủ đề; Nhật ký nhập lần 7–54). Còn lại: hình vẽ Lớp 10 cần giải nén vào thư mục hình; 136 PDF chưa nhập.
- 04/12/2026 — Claude Code: giáo viên đã dán Code.gs 1.8.0 (Pha 7: Sổ tay + đề khắc phục) lên máy chủ thật ngày 02/12/2026 (sao lưu Sheet ngày 2/12; Sheet có thêm SoTay, CongThuc).
- 04/12/2026 — Claude Code: sửa thẳng trong Sheet kho 28 câu lỗi định dạng (27 Phần III + 2 Phần II của danh sách 18/11, thêm L11C1B03-P3-00636); còn 2 câu Phần I (L12C2B11-P1-02480, L12C1B01-P1-07951) cần giáo viên chép phương án từ đề gốc. Giáo viên đồng ý làm tính năng Soát câu (Pha 8, mục 5); đặc tả chờ duyệt.
- 04/12/2026 — Claude Code: giáo viên duyệt đặc tả Pha 8 (Soát câu), chốt 4 câu hỏi mở theo đề xuất; bắt đầu làm Pha 8 (Code.gs 1.9.0).
- 04/12/2026 — Claude Code: giáo viên chọn làm 4 gợi ý từ bản tham khảo 5 web luyện đề khác (`docs/THAM-KHAO-WEB-KHAC.md`): đếm số lần rời trang khi làm bài, trộn phương án A–D, giấy nháp + máy tính, số bạn đã làm đề; ghi ở mục 5 và mục 8 (Pha 9 — Phòng thi).
- 04/12/2026 — Claude Code: Pha 8 (Soát câu) qua soát code + kiểm thử vòng 2 (ĐẠT); làm rõ đặc tả: nhóm Kết quả bất thường bỏ lượt bỏ trống, mỗi học sinh chỉ tính lượt đầu. Code.gs 1.9.0 để giáo viên dán sau khi gộp (LƯU Ý: Pha 9 trên nhánh khác cũng dùng số 1.9.0; pha gộp sau phải nâng lên 1.10.0). Để pha sau: chỉ mục kho vượt 2 MB khi kho gần đủ đáp án; khóa báo lỗi câu gõ tay theo Mã đề#STT.
- 04/12/2026 — Claude Code: Pha 9 (Phòng thi, Code.gs 1.9.0) qua soát code vòng 2 và kiểm thử độc lập (TC-9.1–9.14 ĐẠT) trên nhánh `claude/affectionate-wozniak-1d25ss`; chờ giáo viên duyệt, gộp `main` rồi dán Code.gs 1.9.0. Sửa đặc tả: màn hình điện thoại mỗi lúc mở một khung (nháp hoặc máy tính).
- 08/12/2026 — Claude Code: gộp Pha 8 (Soát câu) và Pha 9 (Phòng thi) vào một nhánh, sửa chỗ xung đột, nâng Code.gs lên **1.10.0** (gồm cả hai pha; bản 1.9.0 chưa từng lên máy chủ thật); chạy lại toàn bộ kiểm thử. Giáo viên dán Code.gs 1.10.0 một lần.
- 09/12/2026 — Claude Code: giáo viên chốt hướng game hóa web luyện đề (mục 4, mục 8), tham khảo app habit.vatlysieunham.edu.vn của giáo viên; danh sách pha chờ giáo viên duyệt. Bản Drive có thêm dòng Cowork 08–10/12 về bổ sung kho từ nguồn trên mạng (mục 5) — xem bản Drive.
- 09/12/2026 — Claude Code: giáo viên chốt Mục tiêu dự án M1–M7 (luyện đề là chính, game hóa là phụ) và quy tắc đối chiếu mọi công việc với mục tiêu; thêm agent "khách hàng" đánh giá sản phẩm sau mỗi pha.
- 09/12/2026 — Claude Code: giáo viên duyệt thứ tự 9 pha game hóa (có Pha 16 Chế độ nước rút), chốt loại đề, hai mức thưởng Đỉnh/Bứt phá, quy tắc biệt danh, nhân vật giữ Tinh tú + Tu tiên và thêm 5 hướng mới (mục 4, mục 8). Thiết kế "Bạn đồng hành" đang thảo luận.
- 09/12/2026 — Claude Code: giáo viên chọn 5 hướng nhân vật mới, chốt Bạn đồng hành (nhóm học 2–4 bạn, ẩn điểm từng bạn, chia 2 pha và đưa lên sớm), đồng ý giao diện gọn cho lần đầu vào web (M5). Sửa thứ tự pha thành 10–19 (mục 8). Cách trả lời câu hỏi của bạn trong nhóm đang thảo luận.
- 09/12/2026 — Claude Code: giáo viên chốt hỏi đáp trong nhóm gồm chữ + công thức và ảnh lời giải viết tay ngay trong Pha 16; huy hiệu làm càng nhiều càng tốt (mục 4). Xong bước Thiết kế Pha 10 (`docs/spec/mau/pha-10.html`, 6 ảnh), chờ giáo viên duyệt.
- 09/12/2026 — Claude Code: giáo viên duyệt thiết kế Pha 10 (6 màn hình, bảng cách nhận XP, ngưỡng 10 cấp), ghi ở mục 4. Bước tiếp theo: đặc tả Pha 10.
- 09/12/2026 — Claude Code: giáo viên duyệt đặc tả Pha 10, chốt Q1–Q3 theo đề xuất (mục 4). Web thói quen tắt các hướng Tên lửa, Bác học, Robot, Lâu đài vì không phù hợp.
- 09/12/2026 — Claude Code: xong giao diện Pha 10 (trang chủ, chọn nhân vật, Thành tích, ô XP ở trang kết quả, lên cấp, cài đặt và bảng XP tuần ở trang quản trị), kiểm thử e2e đạt cả với 20 học sinh mẫu. Giáo viên tạm duyệt 70 hình nhân vật (sửa sau được), đọc 187 câu thoại vào 10/12 (mục 4). Thiết kế + đặc tả Pha 11 làm song song, chờ duyệt; Pha 12 đang thiết kế.
- 10/12/2026 — Cowork (dự án Kho đề): ghi quy tắc bổ sung kho từ nguồn trên mạng (chốt 08/12/2026) vào mục 5. Đã nhập 87 câu Lớp 12 biên soạn lại (mã 09332–09418, Nhật ký nhập lần 55–57) vào cả file trên máy và Google Sheet kho.
- 10/12/2026 — Claude Code: giáo viên chốt menu đầu trang: điện thoại dùng nút ☰ (bấm mới hiện danh sách mục), máy tính giữ menu một hàng, không tách dòng, không kéo trượt (mục 6). Nhánh claude/ecstatic-bardeen-awwt4l; chỉ đổi giao diện, không đổi Code.gs.
- 10/12/2026 — Claude Code: Pha 10 xong soát code (Code.gs 1.11.1, sửa lỗi cộng XP hai lần), kiểm thử, khách hàng dùng thử; báo cáo docs/bao-cao/pha-10.md. Chờ giáo viên trả lời 3 câu hỏi: thưởng nộp đề chỉ khi đúng từ 1/3 số câu, lọc ghi chú rác, thu gọn ô nhân vật ở trang chủ.
- 10/12/2026 — Claude Code: giáo viên duyệt 3 đề xuất sau khách hàng dùng thử Pha 10 (mục 4, ý 9): thưởng nộp đề / luyện tập chỉ khi đúng từ 1/3 số câu, ghi chú lỗi từ 3 từ khác nhau, thu gọn ô nhân vật ở trang chủ. Code.gs 1.11.2.
- 10/12/2026 — Claude Code: giáo viên duyệt thiết kế + đặc tả Pha 11 Nhiệm vụ ngày, chốt Q1–Q6 theo đề xuất (mục 4). Bắt đầu làm: phần máy chủ trước.
- 10/12/2026 — Claude Code: xong giao diện Pha 11; giáo viên chọn thu gọn nhiệm vụ trên trang chủ thành một dòng trong ô nhân vật (mục 4, Pha 11 ý 7).
- 10/12/2026 — Claude Code: Pha 11 xong soát code, kiểm thử, khách hàng dùng thử; báo cáo docs/bao-cao/pha-11.md (Code.gs 1.12.2). Chờ giáo viên trả lời 3 câu hỏi: ghi chú "Đoán mò" có tính nhiệm vụ Ghi chú không, chọn bài yếu theo câu còn đỏ/vàng, giữ "một bài xong nhiều nhiệm vụ".
- 10/12/2026 — Claude Code: giáo viên duyệt 3 đề xuất sau khách hàng dùng thử Pha 11 (mục 4, Pha 11 ý 8). Code.gs 1.12.3. Pha 11 xong.
- 10/12/2026 — Claude Code: giáo viên duyệt thiết kế + đặc tả Pha 12 Chuỗi ngày + Cần nhắc, chốt Q1–Q8 theo đề xuất (mục 4). Bắt đầu làm: phần máy chủ trước (Code.gs 1.13.0).
- 10/12/2026 — Claude Code: giáo viên thấy "chuỗi đã khép" khó hiểu → đổi chữ hiển thị thành "lửa đã tắt" (mục 4, Pha 12). Code.gs 1.13.2.
- 10/12/2026 — Claude Code: giáo viên chốt 5 câu hỏi cuối báo cáo Pha 12 theo đề xuất (mục 4). Code.gs 1.13.3. Pha 12 xong.
- 10/12/2026 — Claude Code: giáo viên duyệt thiết kế + đặc tả Pha 13 Bạn đồng hành A (nhóm học), chốt Q1–Q8 theo đề xuất (mục 4). Bắt đầu làm (Code.gs 1.14.0).
- 11/12/2026 — Claude Code: giáo viên duyệt thẻ Nhóm gọn chữ; chốt bỏ dòng "đã học hôm nay" khỏi mục Gần đây của nhóm (mục 4, Pha 13). Sửa 12 điểm soát code Pha 13.
- 11/12/2026 — Claude Code: kiểm thử độc lập Pha 13 đạt có điều kiện, đã sửa N-KT1 (Code.gs 1.14.1); giáo viên chốt giữ luật bạn rời nhóm trước khi nhận thì không được +30 (mục 4, Pha 13).
- 11/12/2026 — Claude Code: giáo viên chốt 4 câu hỏi cuối báo cáo Pha 13 theo đề xuất (mục 4, Pha 13). Code.gs 1.14.3 (làm xong 15/12/2026). Pha 13 xong; đợt A dán Code.gs 1.14.3.
- 15/12/2026 — Claude Code: giáo viên đã dán Code.gs 1.14.3 (đợt A, gồm cả Pha 8 Soát câu + Pha 9 Phòng thi) lên máy chủ thật; kiemTraSauTrienKhai: TẤT CẢ ĐỀU ỔN (17 trang tính, 27 dòng cài đặt, đọc được kho và thư mục hình). Chạy lại toàn bộ kiểm thử trên main: đạt, trừ TC-8.13 (lỗi cũ, K-3). Không cần dán 1.10.0 riêng.
- 15/12/2026 — Claude Code: giáo viên duyệt thiết kế + đặc tả Pha 14 Huy hiệu, chốt Q1–Q8 theo đề xuất (mục 4). Bắt đầu làm (Code.gs 1.15.0, đợt B).
- 16/12/2026 — Claude Code: Pha 14 xong (Code.gs 1.15.3, đợt B); giáo viên chốt 4 câu hỏi sau báo cáo pha theo đề xuất (mục 4): giữ lượt 2 tính huy hiệu, Kho báu chỉ bài nghiêm túc, bộ Chương lên đầu + dòng "Chương cần ôn", nhắc huy hiệu điểm ở màn chọn trưng.
- 16/12/2026 — Claude Code: giáo viên duyệt thiết kế + đặc tả Pha 15 Loại đề, biệt danh và xếp hạng XP tuần, chốt Q1–Q8 theo đề xuất (mục 4). Bắt đầu làm (Code.gs 1.16.0, đợt B).
- 16/12/2026 — Claude Code: Pha 15 xong (Code.gs 1.16.2, đợt B), báo cáo docs/bao-cao/pha-15.md. Chờ giáo viên trả lời 5 câu hỏi: giờ hiện bảng Kiểm tra (giờ đóng + thời gian làm bài + 2 phút), bấm Đóng đề sớm, Thi đua chỉ tính lượt đầu, cấm "chó"/"vãi", bạn cùng nhóm đoán được biệt danh (mục 4).
- 16/12/2026 — Claude Code: giáo viên chốt 5 câu hỏi Pha 15 theo đề xuất (mục 4): giữ giờ hiện bảng Kiểm tra; bấm Đóng đề sớm thì bảng tính từ giờ bấm (đã làm, Code.gs 1.16.3); Thi đua chỉ tính lượt đầu; cấm "chó"/"vãi"; chấp nhận bạn cùng nhóm đoán được biệt danh.
- 18/12/2026 — Claude Code: giáo viên duyệt thiết kế + đặc tả Pha 16 Bạn đồng hành B (học cùng nhau), chốt Q1–Q8 theo đề xuất (mục 4); ảnh hỏi đáp giữ tới khi giáo viên xóa. Bắt đầu làm (Code.gs 1.17.0, đợt B).
- 20/12/2026 — Claude Code: giáo viên duyệt báo cáo Pha 16 (soát code, kiểm thử, khách hàng) theo đề xuất: từ tục chỉ so có dấu, thêm cách viết lách hay gặp; Code.gs 1.17.3, dán ở đợt B.
