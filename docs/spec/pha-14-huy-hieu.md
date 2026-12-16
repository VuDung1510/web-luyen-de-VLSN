# Pha 14 — Huy hiệu công khai và ẩn

**Trạng thái: Giáo viên đã duyệt 15/12/2026, chốt Q1–Q8 theo đề xuất; xong 16/12/2026 (Code.gs 1.15.3), thầy chốt thêm 4 câu sau báo cáo pha — xem `docs/bao-cao/pha-14.md` mục "Duyệt 16/12"** (thiết kế `docs/spec/mau/pha-14.html` 10 màn + đặc tả này; Q1–Q8 ở cuối). Soạn 15/12/2026.
Nguồn: QUYET-DINH mục 4 "Game hóa" (huy hiệu công khai và ẩn) và "bổ sung 2 (2)" (huy hiệu là vật trang trí, không ảnh hưởng điểm thật, nên làm càng nhiều càng tốt); bảng tiến độ: "chia thành bộ sưu tập; phần lớn gắn với tiến bộ thật: hết lỗi Sai ngoo một chủ đề, vượt mục tiêu, Phần III đúng hết". Tham khảo 99 huy hiệu của web thói quen (5 loại: dễ, mốc, khó, tình cờ, hài).

## Tóm tắt cho giáo viên
- **132 huy hiệu**, chia **10 bộ sưu tập**:
  - 87 huy hiệu cố định: Làm đề, Điểm và tiến bộ, Ba phần đề, Sổ tay và sửa lỗi, Chuỗi ngày, Nhiệm vụ, Nhóm học, Bạn đồng hành, Kho báu ẩn.
  - 45 huy hiệu **Chương**: 15 chương × 3 hạng Đồng / Bạc / Vàng. Chương lấy tự động từ cột Chương của câu hỏi, nên kho có thêm chương thì có thêm huy hiệu.
- **4 hạng**, phân biệt bằng màu viền: **Thường** (xanh lá), **Hiếm** (xanh dương), **Quý** (vàng), **Ẩn** (tím).
- 19 huy hiệu **ẩn** mở tình cờ, phần lớn để vui. Ví dụ: "Quả táo của Newton" (đúng câu có đáp án 9,8), "Thiên tài lơ đãng", "Người về từ cõi xa".
- **Gắn với học thật:** khoảng 3/4 số huy hiệu cần làm đề nghiêm túc, sửa câu sai, đúng câu khó hoặc tiến bộ điểm. **Không có** huy hiệu nào khuyến khích thức khuya, bấm bừa, làm lại đề cũ để cày hay so bì với bạn.
- **Huy hiệu không cộng XP** và không ảnh hưởng điểm thật (đề xuất Q1).
- **Chỗ hiện:**
  - Thẻ mới **Thành tích → Huy hiệu**.
  - Dòng 🏅 ở trang kết quả khi bài vừa nộp mở huy hiệu.
  - Một chấm đỏ nhỏ trên mục Thành tích khi có huy hiệu mới.
  - **Trang chủ không thêm gì** (M5).
- **Riêng tư:** bạn khác **không thấy** huy hiệu của em. Em tự chọn **tối đa 3 huy hiệu để trưng** ở thẻ của em trong nhóm (đề xuất Q4). Thầy thấy tất cả.
- Thầy có **cột Huy hiệu** và danh sách **"Huy hiệu mới tuần này"** để khen trên lớp; thầy sửa được tên, biểu tượng, mô tả, hoặc tắt từng huy hiệu ở trang tính **HuyHieu**.
- Công tắc `CHO_HUY_HIEU` (mặc định bật, cần Thành tích bật).
- Code.gs **1.15.0**, dán ở **đợt B** (sau Pha 17).

## Khớp mục tiêu
| Mục tiêu | Khớp thế nào |
|---|---|
| M1 làm đề tốt hơn | Bộ Làm đề, Ba phần đề: "Thi như thật" (trả lời hết, dùng đủ giờ), "Ngồi yên như phòng thi" (không rời trang), Phần I/II/III đúng hết, câu Vận dụng / Vận dụng cao. |
| M2 cải thiện điểm | Bộ Điểm và tiến bộ: đạt mục tiêu (có mức sàn Pha 10), Bậc thang, Vượt bóng mình, Chạm mốc 7/8/9/10, Phong độ ổn định. |
| M3 khắc phục lỗi sai | Bộ Sổ tay: phân loại, ghi chú hợp lệ, khắc phục 1/25/100 câu, khắc phục theo từng loại lỗi, "Sạch lỗi ngoo" một chương. |
| M4 đánh giá năng lực | Hạng Đồng/Bạc/Vàng của từng chương tính trên 60 câu gần nhất, nên cho thấy chương nào em vững, chương nào yếu. Thầy xem bộ sưu tập của từng em. |
| M6 hứng thú, thói quen | Sưu tầm, huy hiệu ẩn, huy hiệu vui; bộ Chuỗi ngày, Nhiệm vụ, Nhóm. |
| M7 ôn cao điểm | Hạng chương chỉ ra chương cần ôn; huy hiệu chuỗi ngày và "Tháng chăm chỉ" giữ nhịp học trước kỳ thi. |

Khớp 6/7 (M1, M2, M3, M4, M6, M7). M5: trang chủ không đổi, nên không làm rối thêm.

## Phạm vi
**Làm:**
- Danh mục 132 huy hiệu và luật mở.
- Bộ đếm của từng em; xét huy hiệu khi nộp bài, khi có việc ở Sổ tay, Nhóm, Nhiệm vụ, và khi mở thẻ Huy hiệu.
- Tính lại từ dữ liệu cũ (Q2).
- Phía học sinh:
  - thẻ Huy hiệu (tổng quan, bộ sưu tập, chi tiết, Chương, Kho báu ẩn);
  - dòng 🏅 ở trang kết quả, chấm đỏ trên Thành tích;
  - trưng 3 huy hiệu ở thẻ nhóm.
- Phía giáo viên:
  - cột Huy hiệu, danh sách mới tuần này, bộ sưu tập của từng em;
  - trang tính HuyHieu, công tắc `CHO_HUY_HIEU`.

**Không làm:**
- Huy hiệu gắn **loại đề** (Kiểm tra / Thi đua) và **biệt danh** → Pha 15 thêm vào bộ Làm đề.
- Khung avatar, nền tên, vinh danh khi thi điểm cao → **Pha 17** (Đỉnh, Bứt phá). Pha 17 có thể thêm huy hiệu của mình.
- Huy hiệu hỏi đáp trong nhóm (giảng bài cho bạn) → Pha 16. Huy hiệu nước rút → Pha 18. Huy hiệu thử thách tháng / lớp → Pha 19.
- Bảng xếp hạng huy hiệu: không làm (tránh so bì; QUYET-DINH chỉ chốt xếp hạng XP tuần ở Pha 15).
- Huy hiệu theo giờ trong ngày (dậy sớm, thức khuya): không làm, để không khuyến khích thức khuya.

## Danh sách huy hiệu (đề xuất, Q8)
"Bài làm nghiêm túc" theo luật Pha 10 và Pha 12: làm từ 1/2 số câu, dùng từ 1/3 thời gian, tính ngày học. "Đề thi đủ" là đề thi từ 20 câu. Câu Phần II tính "đúng" khi đúng đủ 4 ý. Tỉ lệ điểm của chương bằng tổng điểm đạt chia tổng điểm tối đa của các câu, nên Phần II đúng 3/4 ý vẫn được tính một phần.

**📝 Làm đề** (11)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `de1` | 🌱 | Bước chân đầu tiên | Nộp bài làm nghiêm túc đầu tiên (đề thi hoặc luyện tập) | Thường |
| `de10` | 📝 | Mười đề trong tay | 10 bài làm nghiêm túc | Thường |
| `de50` | 📚 | Năm mươi đề | 50 bài làm nghiêm túc | Hiếm |
| `de100` | 🏛️ | Trăm đề thành tài | 100 bài làm nghiêm túc | Quý |
| `thi10` | 🎓 | Mười đề thi | 10 bài thi (đề của thầy) làm nghiêm túc | Thường |
| `that1` | ⏱️ | Thi như thật | Một đề thi từ 40 phút: trả lời mọi câu, dùng từ 80% thời gian | Thường |
| `that5` | 🪑 | Năm lần như thật | 5 lần "Thi như thật" | Hiếm |
| `yen5` | 🧘 | Ngồi yên như phòng thi | 5 bài thi liền nhau không rời trang lần nào | Hiếm |
| `lamlai` | 🔂 | Sai đâu sửa đó | Làm lại một đề thi, lượt sau hơn lượt đầu từ 1,5 điểm | Hiếm |
| `nhanh10` | 🏃 | Mười đề nhanh | Xong 10 đề nhanh 10 phút | Thường |
| `khampha` | 🧭 | Nhà thám hiểm | Làm câu thuộc 5 chương khác nhau | Thường |

**📈 Điểm và tiến bộ** (10)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `mt1` | 🎯 | Có hẹn với mục tiêu | Lần đầu đạt mục tiêu điểm (mục tiêu không thấp hơn mức sàn của Pha 10) | Thường |
| `mt5` | 🎯 | Nói là làm | Đạt mục tiêu điểm 5 lần | Hiếm |
| `mt3` | 🏹 | Ba phát trúng ba | Đạt mục tiêu ở 3 bài thi liền nhau | Quý |
| `bac3` | 🪜 | Bậc thang | Điểm tăng ở 3 bài thi liền nhau | Hiếm |
| `vuot` | 🚀 | Vượt bóng mình | Bài thi cao hơn điểm cao nhất trước đây của em từ 1 điểm | Hiếm |
| `d7` | 🥉 | Chạm mốc 7 | Một đề thi đủ (từ 20 câu) đạt từ 7 điểm | Thường |
| `d8` | 🥈 | Chạm mốc 8 | Một đề thi đủ đạt từ 8 điểm | Hiếm |
| `d9` | 🥇 | Chín phẩy | Một đề thi đủ đạt từ 9 điểm | Quý |
| `d10` | 💯 | Điểm 10 tròn trĩnh | Một đề thi đủ đạt 10 điểm | Quý |
| `on7` | ⚖️ | Phong độ ổn định | 5 bài thi đủ liền nhau đều từ 7 điểm | Quý |

**🧩 Ba phần đề** (10)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `p1het` | 🅰️ | Phần I gọn gàng | Đúng hết Phần I của một đề thi (từ 12 câu Phần I) | Hiếm |
| `p2a` | ✔️ | Đúng sai rạch ròi | Lần đầu đúng đủ 4 ý của một câu Phần II | Thường |
| `p2het` | 🀄 | Bốn câu bốn điểm | Đúng đủ 4 ý mọi câu Phần II của một đề thi (từ 4 câu) | Quý |
| `p3het` | ✍️ | Phần III không trượt phát nào | Đúng hết Phần III của một đề thi (từ 4 câu) | Quý |
| `p3_20` | 🔢 | Tay tính chắc | Tổng cộng 20 câu Phần III đúng | Thường |
| `p3_100` | 🧮 | Máy tính sống | Tổng cộng 100 câu Phần III đúng | Hiếm |
| `vd10` | 🧠 | Vận dụng thành thạo | Tổng cộng 10 câu mức Vận dụng / Vận dụng cao đúng | Thường |
| `vd50` | 🛰️ | Vận dụng bậc thầy | Tổng cộng 50 câu Vận dụng / Vận dụng cao đúng | Hiếm |
| `vdc1` | 💎 | Viên kim cương đầu tiên | Câu Vận dụng cao đúng đầu tiên | Hiếm |
| `vdc10` | 👑 | Mười viên kim cương | 10 câu Vận dụng cao đúng | Quý |

**📓 Sổ tay và sửa lỗi** (13)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `pl10` | 🔍 | Nhìn thẳng vào lỗi | Phân loại lỗi cho 10 câu sai | Thường |
| `gc10` | ✏️ | Ghi chú có tâm | 10 ghi chú lỗi hợp lệ (từ 3 từ khác nhau) | Thường |
| `gc50` | 📒 | Sổ tay dày dặn | 50 ghi chú lỗi hợp lệ | Hiếm |
| `kp1` | 🩹 | Vá lỗi đầu tiên | Khắc phục câu sai đầu tiên (đúng 2 lần ở 2 ngày khác nhau) | Thường |
| `kp25` | 🛠️ | Thợ sửa lỗi | Khắc phục 25 câu | Hiếm |
| `kp100` | 🏗️ | Kỹ sư sửa lỗi | Khắc phục 100 câu | Quý |
| `dekp5` | 🧾 | Năm đề khắc phục | Xong 5 đề khắc phục | Thường |
| `kpct` | 🧪 | Công thức nằm lòng | Khắc phục 10 câu lỗi "Nhớ nhầm công thức" | Hiếm |
| `kpdd` | 🎫 | Đọc đề như soát vé | Khắc phục 10 câu lỗi "Đọc sai đề / bỏ sót dữ kiện" | Hiếm |
| `kptt` | ➗ | Tính đâu chắc đó | Khắc phục 10 câu lỗi "Tính toán / quên đổi đơn vị" | Hiếm |
| `kpsot` | 🧷 | Không sót một ai | Khắc phục 10 câu lỗi "Sót ý / sót câu" | Hiếm |
| `kphong` | 🧱 | Lấp hổng kiến thức | Khắc phục 10 câu lỗi "Chưa biết làm" | Hiếm |
| `sach` | 🧹 | Sạch lỗi ngoo | Một chương từng có từ 5 câu "Sai ngoo", nay không còn câu Sai ngoo nào chưa khắc phục | Quý |

**📖 Chương** (15 chương × 3 hạng = 45)

| Hạng | Tên | Cách mở |
|---|---|---|
| 🥉 Đồng | Làm quen + tên chương | Đúng 20 câu của chương |
| 🥈 Bạc | Vững vàng + tên chương | Làm từ 40 câu của chương, tỉ lệ điểm từ 70% |
| 🥇 Vàng | Bậc thầy + tên chương | Làm từ 60 câu của chương, tỉ lệ điểm từ 85%, đúng từ 10 câu Vận dụng / Vận dụng cao |

Chương mẫu (SGK Kết nối tri thức; thật sự lấy từ cột Chương của câu hỏi): L12 🌡️ Vật lí nhiệt; L12 🎈 Khí lí tưởng; L12 🧲 Từ trường; L12 ☢️ Vật lí hạt nhân; L11 〰️ Dao động; L11 🌊 Sóng; L11 ⚡ Điện trường; L11 🔌 Dòng điện, mạch điện; L10 📏 Mở đầu; L10 🏎️ Động học; L10 🍏 Động lực học; L10 🔋 Năng lượng, công, công suất; L10 🎱 Động lượng; L10 🎡 Chuyển động tròn; L10 🪢 Biến dạng của vật rắn.

**🔥 Chuỗi ngày** (8)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `c3` | 🔥 | Nhóm lửa | Chuỗi 3 ngày học | Thường |
| `c7` | 📆 | Bảy ngày không tắt | Chuỗi 7 ngày học | Thường |
| `c21` | 🏅 | 21 ngày thành nếp | Chuỗi 21 ngày học | Hiếm |
| `c50` | 🌋 | Núi lửa không ngủ | Chuỗi 50 ngày học | Quý |
| `c100` | ☄️ | Trăm ngày bền bỉ | Chuỗi 100 ngày học | Quý |
| `the1` | 🛡️ | Thẻ cứu nguy | Thẻ giữ lửa cứu chuỗi lần đầu | Thường |
| `cuoituan` | 🎒 | Cuối tuần không xả vai | Học cả thứ Bảy và Chủ nhật, 4 tuần liền | Hiếm |
| `thang20` | 🗓️ | Tháng chăm chỉ | 20 ngày học trong một tháng | Hiếm |

**✅ Nhiệm vụ** (5)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `nv1` | ☑️ | Việc đầu tiên | Xong nhiệm vụ ngày đầu tiên | Thường |
| `nvngay` | ⭐ | Ngày tròn việc | Xong hết nhiệm vụ của một ngày | Thường |
| `nv7` | 🌟 | Bảy ngày tròn việc | 7 ngày xong hết nhiệm vụ (không cần liền) | Hiếm |
| `nv30` | ✨ | Ba mươi ngày tròn việc | 30 ngày xong hết nhiệm vụ | Quý |
| `nv100` | 🏵️ | Trăm việc | Xong 100 nhiệm vụ | Hiếm |

**👥 Nhóm học** (7)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `nh1` | 🤝 | Có hội có thuyền | Vào nhóm học lần đầu | Thường |
| `nhl7` | 🏕️ | Lửa nhóm bảy ngày | Nhóm của em giữ lửa 7 ngày | Thường |
| `nhl30` | 🎇 | Lửa nhóm ba mươi ngày | Nhóm của em giữ lửa 30 ngày | Quý |
| `nhmt` | 🥅 | Cùng về đích | Nhóm đạt mục tiêu tuần, em có góp | Thường |
| `nhmt4` | 🏆 | Bốn tuần một lòng | Nhóm đạt mục tiêu tuần 4 lần, lần nào em cũng góp | Hiếm |
| `cv20` | 📣 | Người truyền lửa | Cổ vũ bạn 20 lượt | Thường |
| `cvhoc` | 💌 | Được cổ vũ là học | Học trong ngày được bạn cổ vũ, 5 lần | Hiếm |

**🌟 Bạn đồng hành** (4)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `cap3` | 🐣 | Lớn từng ngày | Bạn đồng hành lên cấp 3 | Thường |
| `cap5` | 🌠 | Nửa chặng đường | Bạn đồng hành lên cấp 5 | Hiếm |
| `cap8` | 🌌 | Gần chạm đỉnh | Bạn đồng hành lên cấp 8 | Quý |
| `cap10` | 🌈 | Đỉnh cao tiến hóa | Bạn đồng hành lên cấp 10 | Quý |

**🗝️ Kho báu ẩn** (19)

| Mã | | Tên | Cách mở | Hạng |
|---|---|---|---|---|
| `ghost` | 🛸 | Người về từ cõi xa | Vắng từ 7 ngày rồi quay lại làm bài nghiêm túc | Ẩn |
| `dungday` | 🤸 | Ngã là đứng dậy | Lửa tắt rồi học lại ngay hôm sau, 3 lần | Ẩn |
| `gaclua` | 🏮 | Người gác lửa | Học đúng ngày cuối giữ lửa, 3 lần | Ẩn |
| `phoenix` | 🔁 | Tro tàn bùng cháy | Sau khi lửa tắt, dựng chuỗi mới từ 7 ngày | Ẩn |
| `newton` | 🍎 | Quả táo của Newton | Đúng một câu Phần III có đáp án 9,8 hoặc 9,81 | Ẩn |
| `pi` | 🥧 | Ngày số Pi | Nộp bài nghiêm túc ngày 14/3 | Ẩn |
| `khaibut` | 🎆 | Khai bút đầu năm | Nộp bài nghiêm túc ngày 1/1 | Ẩn |
| `xongdat` | 🧧 | Xông đất | Nộp bài nghiêm túc mùng 1 Tết | Ẩn |
| `lodang` | 🙃 | Thiên tài lơ đãng | Một đề: sai một câu Nhận biết nhưng đúng mọi câu Vận dụng cao (đề có từ 2 câu VDC) | Ẩn |
| `lien10` | 🎳 | Bách phát bách trúng | 10 câu đúng liền nhau theo thứ tự trong một đề | Ẩn |
| `phut89` | ⏳ | Phút 89 | Nộp bài thi khi còn dưới 2 phút mà vẫn đạt mục tiêu | Ẩn |
| `chamchac` | 🐢 | Chậm mà chắc | Dùng từ 90% thời gian và đúng từ 80% số câu | Ẩn |
| `tiachop` | 💨 | Tia chớp | Đề nhanh đúng hết trong chưa tới nửa thời gian | Ẩn |
| `thamtu` | 🕵️ | Thám tử soi lỗi | Báo lỗi một câu và thầy đánh dấu câu đó "Cần sửa" | Ẩn |
| `quenmat` | 🔄 | Quen mặt rồi nhé | Câu đã khắc phục bị sai lại, rồi em khắc phục lần nữa | Ẩn |
| `donggio` | 🕰️ | Đúng hẹn như đồng hồ | 5 ngày liền nộp bài trong cùng khung giờ (lệch không quá 30 phút) | Ẩn |
| `tamhanh` | 🪐 | Tám hành tinh | Trong một tuần làm câu thuộc 8 bài học khác nhau | Ẩn |
| `hotme` | 🧺 | Hốt cả mẻ | Mở 3 huy hiệu trong cùng một bài | Ẩn |
| `sankho` | 🔦 | Thợ săn kho báu | Mở 10 huy hiệu ẩn | Ẩn |
Đếm: Thường 25, Hiếm 27, Quý 16, Ẩn 19; cộng 45 huy hiệu Chương = **132**.

## Thiết kế kỹ thuật

### 1. Danh mục
- Mỗi huy hiệu có `id` cố định. Luật mở nằm trong code (`HH_LUAT`): loại bộ đếm, ngưỡng, hoặc hàm xét một bài.
- Trang tính mới **`HuyHieu`** (thầy sửa trực tiếp, như `LoiThoai`), gồm các cột `ma` · `bieuTuong` · `ten` · `moTa` · `bat`.
  - `setup` điền đủ 87 dòng cố định và 3 dòng mẫu cho Chương (`CH_dong`, `CH_bac`, `CH_vang`, tên có chỗ `{chuong}`).
  - Thầy để `bat` = KHONG thì huy hiệu đó không mở nữa; em đã có thì vẫn giữ nhưng ẩn.
  - Thiếu trang tính hoặc thiếu dòng thì dùng mặc định trong code.
- **Chương:** danh sách là các giá trị khác nhau của cột Chương trong `CauHoi` và `LuyenTap` (theo thế hệ đệm). Biểu tượng chương lấy theo bảng mặc định; chương không có trong bảng thì dùng 📖. Mã huy hiệu là `CH:<mã hóa tên chương>:<hạng>`.

### 2. Dữ liệu của em
`ThanhTich` thêm 1 cột cuối **`huyHieu`** (Huy hiệu, JSON):
```
{ v:1,
  co:{ <id>: "yyyy-MM-dd", … },        // đã mở, ngày mở
  moi:[<id>…],                          // mở từ lần em xem thẻ Huy hiệu gần nhất (chấm đỏ)
  trung:[<id>…≤3],                      // em chọn trưng ở nhóm
  dem:{ bai, thi, that, yenLien, nhanh, mt, mtLien, diemLien:[…≤3], p3, vd, vdc, pl, gc, kp, kpLoai:{CONG_THUC,…}, dekp, nv, nvNgay, cv, cvHoc, the, … },
  ch:{ <chương>: { d:<số câu đúng>, g:[tỉ lệ điểm của 60 câu gần nhất, 2 chữ số], vd:<câu VD/VDC đúng> } },
  tl: "yyyy-MM-dd" }                    // đã tính lại từ dữ liệu cũ (Q2)
```
- Không lưu điểm cụ thể của từng bài, chỉ lưu bộ đếm và tỉ lệ để xét chương. Khoảng 3–6 KB mỗi em (giới hạn của một ô là 50 000 ký tự).
- `dem.kp` và `dem.gc` đếm **mọi** lần khắc phục / ghi chú hợp lệ, kể cả khi đã chạm giới hạn XP trong ngày (20 lần / ngày). Huy hiệu đếm việc học, không đếm XP.

### 3. Lúc xét
| Khi | Xét gì | Ở đâu |
|---|---|---|
| Nộp bài thi / bài luyện tập | Làm đề, Điểm, Ba phần đề, Chương, Kho báu ẩn (theo bài), Chuỗi ngày, Nhiệm vụ, Bạn đồng hành, Nhóm (mục tiêu tuần) | Trong khóa và cùng lần ghi của `xpAward_` (như Pha 11–13): bài nộp không ghi thêm hàng nào. Trả `huyHieu: { moi:[{id, ten, bieuTuong, hang}] }` cho trang kết quả. |
| Sổ tay: phân loại, ghi chú, khắc phục | pl, gc, kp, kpLoai, quenmat | Cùng chỗ cộng XP ghi chú / khắc phục (Pha 10). Loại lỗi lấy theo loại của câu lúc khắc phục. |
| Cổ vũ, vào nhóm, lửa nhóm | cv20, cvhoc, nh1, nhl7, nhl30 | Cùng lần ghi của lệnh nhóm (Pha 13). |
| Mở thẻ Huy hiệu (`huyHieuCuaEm`) | Tính lại lần đầu (Q2); "Sạch lỗi ngoo" (cần dữ liệu Sổ tay, dùng bản đệm của Sổ tay); "Thám tử soi lỗi" (đọc `BaoLoiCau` + `SoatCau` đã đệm); xóa `moi` | Đọc nhanh, chỉ ghi khi có huy hiệu mới hoặc khi xóa `moi`. |
| Trang chủ (`xpSummary_`) | Không xét gì thêm, chỉ trả `hhMoi` = số huy hiệu mới để hiện chấm đỏ | Không ghi. |

- **Chống trùng:** một huy hiệu mở một lần (`co[id]` đã có thì bỏ qua). Bài nộp lại do mạng chập chờn (cùng `once`) không xét lần hai.
- "Hốt cả mẻ" xét sau cùng (từ 3 huy hiệu mới trong cùng một bài), sau đó mới tới "Thợ săn kho báu".
- **Ngày Tết** (huy hiệu Xông đất) là cài đặt `HH_NGAY_TET` (mặc định 06/02/2027, thầy sửa mỗi năm).

### 4. Tính lại từ dữ liệu cũ (Q2)
- Chạy một lần cho mỗi em, lần đầu mở thẻ Huy hiệu hoặc lần nộp bài đầu tiên sau khi bật, trong khóa.
- Đọc:
  - bài của em trong `KetQua` và `KetQuaLuyenTap` (bảng đã đệm, lọc theo mã HS; mỗi bài dùng `chiTiet`);
  - `SoTay` của em (phân loại, ghi chú, dấu khắc phục);
  - `chuoiMax`, `xp` (ra cấp), nhóm hiện tại và kỷ lục lửa nhóm.
- **Không** đọc `NhatKyXP` (lớn; luồng học sinh không đọc trang này). Vì vậy Nhiệm vụ và Cổ vũ chỉ bắt đầu đếm từ khi phát hành.
- Huy hiệu mở nhờ tính lại ghi ngày mở là ngày phát hành, hiện **một lần** khung "Em đã có sẵn N huy hiệu" (màn 8), không cộng XP.
- Em có trên 300 bài thì chỉ tính 300 bài gần nhất, để lần mở đầu không chậm (đặt mốc thời gian như `BANK_TIME_LIMIT_MS`).

### 5. Máy chủ (Code.gs 1.15.0; `FEATURES` thêm `"huyHieu"`)
- Lệnh học sinh:
  - `huyHieuCuaEm` trả danh mục đang bật, các huy hiệu em đã mở, tiến độ huy hiệu chưa mở (số hiện tại / ngưỡng), `moi`, `trung`, và tỉ lệ bạn cùng lớp đã có từng huy hiệu (đếm trên `ThanhTich` của lớp, đệm 10 phút, chỉ là phần trăm, không có tên).
  - `huyHieuTrung { ids }` lưu tối đa 3 huy hiệu em đã có.
- Lệnh giáo viên:
  - `adminHuyHieuLop { lop }` trả số huy hiệu của từng em và danh sách mở trong 7 ngày gần nhất;
  - `adminHuyHieuEm { studentId }` trả bộ sưu tập đủ của một em.
- Mở rộng lệnh cũ:
  - `submitExam`, `submitPractice` (trong `xp`) thêm `huyHieu.moi`;
  - `xpSummary_` thêm `hhMoi`;
  - `nhomCuaEm` thêm `trung` của từng bạn (chỉ huy hiệu bạn đó chọn trưng).
- Cài đặt mới: `CHO_HUY_HIEU` (CO), `HH_NGAY_TET` (2027-02-06).
- `HuyHieu` nằm trong `OPTIONAL_SHEETS`. `kiemTraSauTrienKhai` báo số dòng của trang này.
- **Công tắc tắt** (hoặc `CHO_THANH_TICH` tắt) thì em không thấy gì; bộ đếm và huy hiệu vẫn được ghi âm thầm, như XP ở Pha 10.

### 6. Giao diện học sinh (màn 1–9)
- **Màn 1, trang chủ:** không thêm dòng. Có huy hiệu mới thì mục **Thành tích** ở menu (cả nút ☰ trên điện thoại) có chấm đỏ 8 px, kèm nhãn cho trình đọc màn hình "có huy hiệu mới".
- **Màn 2, Thành tích → Huy hiệu** (thẻ thứ 5, sau Nhóm), gồm:
  - vòng số "47 / 132";
  - chú thích 4 màu hạng;
  - dải "Mới mở";
  - danh sách 10 bộ sưu tập kèm thanh tiến độ;
  - dòng "Gần mở": 3 huy hiệu chưa mở có tiến độ cao nhất.
- **Màn 3, một bộ sưu tập:** lưới huy hiệu.
  - Đã mở: có màu và ngày mở.
  - Chưa mở: xám, viền nét đứt, có thanh tiến độ "7/10" nếu đếm được.
  - Nhãn "MỚI" cho huy hiệu mới.
- **Màn 4, chi tiết** (bảng nổi):
  - huy hiệu lớn, tên, hạng, bộ sưu tập;
  - cách mở;
  - ngày mở hoặc tiến độ;
  - "x% bạn cùng lớp đã có";
  - công tắc **Trưng ở thẻ của em trong nhóm** (đủ 3 thì báo "bỏ bớt một huy hiệu").
- **Màn 5, Chương:** chia theo lớp 12 / 11 / 10.
  - Mỗi chương một dòng, có 3 huy hiệu nhỏ Đồng / Bạc / Vàng và tiến độ của hạng kế tiếp (ví dụ "Vàng: 61/60 câu · 79% (cần 85%)").
  - Chương em chưa gặp câu nào thì ẩn.
- **Màn 6, Kho báu ẩn:** theo Q3.
  - Cách A: dấu **?** kèm gợi ý mờ một dòng (cột `moTa` không lộ).
  - Cách B: chỉ đếm số còn lại.
- **Màn 7, trang kết quả:** dòng 🏅 ở cuối ô XP (sau dòng chuỗi, dòng nhóm). "Em mở N huy hiệu mới!" kèm tối đa 3 huy hiệu (thêm "và k huy hiệu khác") và liên kết **Xem bộ sưu tập →**.
- **Màn 8, lần đầu:** khung "Mục Huy hiệu vừa mở! Từ những bài em đã làm trước đây, em đã có sẵn N huy hiệu". Hiện một lần; nhớ theo máy chủ (`tl`) chứ không theo trình duyệt.
- **Màn 9, nhóm:** mỗi dòng bạn trong nhóm có tối đa 3 huy hiệu nhỏ (30 px) bạn đó chọn trưng; khu "Chọn huy hiệu để trưng" ở cuối thẻ Huy hiệu.
- Chế độ tối dùng biến màu có sẵn (`--primary`, `--nb-dd`, `--nb-vang`, `--nb-ct`), nên tự đổi theo chế độ.
- Huy hiệu chưa mở dùng `grayscale` và mờ 38%, kèm chữ "chưa mở", để không chỉ dựa vào màu.
- Ô bấm từ 44 px; mỗi huy hiệu có `aria-label` = tên + trạng thái.

### 7. Giao diện giáo viên (màn 10)
- **Học sinh → Thành tích** (bảng XP tuần của Pha 10): thêm cột **🏅 Huy hiệu** (tổng, kèm "+k tuần này").
- Bấm tên một em thì mở bộ sưu tập đủ của em đó, chỉ để xem.
- Khối **"Huy hiệu mới tuần này"**: tối đa 20 dòng mới nhất của lớp đang chọn, để thầy khen trên lớp.
- **Cài đặt:** công tắc "Bật huy hiệu cho học sinh" (`CHO_HUY_HIEU`), ngày Tết, và dòng hướng dẫn sửa trang tính `HuyHieu`.

### 8. Tương thích
- **Máy chủ cũ** (không có `huyHieu` trong `FEATURES`): không có thẻ Huy hiệu, không chấm đỏ, không dòng 🏅. Mọi thứ khác như Pha 13.
- Trang cũ (chưa tải lại) với máy chủ mới: các trường mới bị bỏ qua.
- Sheet thiếu cột `huyHieu` hoặc trang `HuyHieu` thì vẫn chạy; lần ghi đầu tự thêm cột (như Pha 10–13); `setup` tạo trang tính.

### 8b. Ghi chú khi làm (15/12/2026)
- **Tỉ lệ chương** = trung bình tỉ lệ điểm từng câu (%) của 60 câu gần nhất trong chương (câu Đúng/Sai 4 ý được tính phần điểm, không chỉ đúng/sai cả câu).
- **Tên chương** lấy từ cột Chương của câu hỏi; câu không có Chương thì chỉ dùng Chủ đề khi Chủ đề **trùng tên một chương có trong ngân hàng câu** (1.15.3, sau góp ý khách hàng: đề cũ không có cột Chương vẫn lên chương). "Khác" / trống thì không tính chương.
- Chương chỉ đếm bài làm nghiêm túc; bộ đếm câu bỏ qua lượt đề thứ 3 trở đi (như XP).
- **Tính lại một lần** (Q2): chạy ở lần xét đầu tiên (nộp bài hoặc mở thẻ Huy hiệu); huy hiệu mở ở bước này vào khung "có sẵn", không vào danh sách "mới" và không báo ở trang kết quả. Bộ đếm không dựng lại được từ bài cũ (nhiệm vụ, cổ vũ, lửa nhóm…) giữ nguyên.
- Sổ tay: lưu phân loại / ghi chú chỉ ghi Sheet khi mở huy hiệu mới.
- `% bạn cùng lớp` đệm 10 phút, nên huy hiệu vừa mở có thể chưa có số %.
- Giao diện: địa chỉ `#/thanh-tich/huy-hieu`, màn con `/de`, `/so`, `/chuong`, `/an`… và `/trung` (chọn huy hiệu trưng).

### 9. Việc giáo viên cần làm (đợt B, ghi vào `docs/VIEC-GIAO-VIEN.md`)
Dán Code.gs bản cuối đợt B → Triển khai Phiên bản mới → chạy `setup` (thêm trang `HuyHieu`, cột `huyHieu`) → `kiemTraSauTrienKhai`. Nếu muốn, đọc lại tên và mô tả huy hiệu trong trang `HuyHieu`.

## Câu hỏi cho giáo viên
1. **Huy hiệu có cộng XP không?**
   - **Đề xuất: không cộng.** Huy hiệu đã gắn với việc học, mà việc học đó đã được XP rồi; cộng thêm thì một việc được thưởng hai lần và XP mất ý nghĩa.
   - Cách khác: cộng ít theo hạng (Thường +5, Hiếm +15, Quý +30), ngoài trần ngày.
2. **Tính lại từ dữ liệu cũ?**
   - **Đề xuất: có**, tính từ bài đã nộp, Sổ tay, kỷ lục chuỗi và cấp. Em mở web lần đầu là có sẵn vài huy hiệu, thấy ngay ý nghĩa của mục này.
   - Không cộng XP cho phần tính lại, đúng với luật "không tính lùi XP" của Pha 10.
3. **Huy hiệu ẩn hiện thế nào khi chưa mở?**
   - **Đề xuất: Cách A**, dấu ? kèm gợi ý mờ (màn 6), để em tò mò mà vẫn có hướng đi.
   - Cách B: hoàn toàn bí mật.
4. **Trưng huy hiệu cho bạn trong nhóm?**
   - **Đề xuất: có.** Em tự chọn tối đa 3; không chọn thì không ai thấy.
   - Huy hiệu điểm số (Chạm mốc 8, Chín phẩy…) chỉ lộ khi em tự chọn trưng, đúng luật "nhóm không thấy điểm, trừ khi bạn đó tự chia sẻ".
5. **Báo huy hiệu mới ở đâu?**
   - **Đề xuất:** dòng 🏅 ở trang kết quả, cộng chấm đỏ trên mục Thành tích. Trang chủ không thêm gì.
   - Cách khác: bảng chúc mừng bật lên giữa màn hình như khi lên cấp. Vui hơn nhưng dễ phiền nếu mở nhiều huy hiệu.
6. **Trang tính `HuyHieu` cho thầy sửa tên, biểu tượng, mô tả, tắt từng huy hiệu?**
   - **Đề xuất: có.** Điều kiện mở vẫn nằm trong code; muốn đổi ngưỡng thì báo để sửa code.
7. **Ngưỡng hạng Chương:**
   - Đồng: đúng 20 câu.
   - Bạc: làm từ 40 câu, tỉ lệ điểm từ 70%.
   - Vàng: làm từ 60 câu, từ 85%, đúng từ 10 câu Vận dụng / Vận dụng cao.
   - Tỉ lệ tính trên **60 câu gần nhất**, nên phản ánh sức học hiện tại.
   - Nếu tỉ lệ tụt về sau, em **vẫn giữ** huy hiệu đã mở; dòng tiến độ ghi tỉ lệ hiện tại. Thầy đồng ý không?
8. **Danh sách:**
   - Thầy xem 87 huy hiệu cố định ở bảng trên và trang mẫu, gạch huy hiệu không hợp hoặc gợi ý thêm.
   - Có hiện "x% bạn cùng lớp đã có" ở màn chi tiết không? **Đề xuất: có**, chỉ là phần trăm, không có tên.

## Kiểm thử
### Máy chủ (`tests/pha14.test.js`)
- TC-14.1 Bài thi nghiêm túc đầu tiên mở **de1**; bài chưa nghiêm túc (làm dưới 1/2 số câu) không mở; nộp lại cùng `once` không mở lần hai.
- TC-14.2 Đếm đúng **de10, thi10, nhanh10, that1** (đề 40 phút, trả lời hết, dùng ≥ 80% thời gian), **yen5** (5 bài thi liền không rời trang; một bài rời trang thì đếm lại).
- TC-14.3 Điểm: mt1 chỉ khi mục tiêu ≥ mức sàn; mt3 liền; bac3; vuot (≥ 1 điểm so với cao nhất trước); d7–d10 chỉ với đề thi từ 20 câu; on7.
- TC-14.4 Ba phần đề: p1het (≥ 12 câu Phần I), p2a, p2het, p3het (≥ 4 câu), p3_20, vd10, vdc1. Đề luyện tập chỉ đếm cho bộ đếm tổng (p3_20, vd10…), không mở huy hiệu "của một đề thi".
- TC-14.5 Sổ tay: pl10, gc10 (ghi chú rác không đếm), kp1/kp25, kpLoai theo loại lỗi lúc khắc phục; khắc phục quá 20 câu/ngày vẫn đếm huy hiệu dù XP chạm trần; quenmat.
- TC-14.6 "Sạch lỗi ngoo": chương có 5 câu Sai ngoo, khắc phục hết thì mở khi mở thẻ Huy hiệu; chương chỉ có 4 câu thì không.
- TC-14.7 Chương: Đồng ở câu đúng thứ 20; Bạc ở 40 câu và tỉ lệ ≥ 70%; Vàng cần thêm 10 câu VD/VDC; danh sách 60 câu gần nhất trượt đúng; tỉ lệ tụt sau khi đã mở thì vẫn giữ.
- TC-14.8 Chuỗi, nhiệm vụ, nhóm, cấp: c3/c7, the1 khi thẻ cứu chuỗi, nv1/nvngay, nh1, nhmt (chỉ khi em có góp), cv20, cap3.
- TC-14.9 Ẩn: ghost (vắng 7 ngày), newton (đáp án 9,8 / 9,81, có cả "9,80"), pi (14/3), lodang, lien10, phut89, thamtu (BaoLoiCau + SoatCau "Cần sửa"), hotme (3 huy hiệu trong một bài), sankho.
- TC-14.10 Tính lại: em có bài cũ, Sổ tay, kỷ lục chuỗi thì lần mở đầu có sẵn đúng các huy hiệu; không thêm hàng `NhatKyXP`, XP không đổi; chạy lại không mở trùng; 300 bài vẫn dưới 3 giây trên shim chậm.
- TC-14.11 Thầy tắt một huy hiệu trong `HuyHieu` thì nó không mở nữa, em đã có thì ẩn; sửa tên thì hiện tên mới; thiếu trang tính thì dùng mặc định.
- TC-14.12 Riêng tư:
  - `nhomCuaEm` chỉ có `trung` của bạn, không có `co` hay bộ đếm;
  - `huyHieuTrung` từ chối id em chưa có và quá 3 id;
  - tỉ lệ lớp không lộ tên;
  - học sinh gọi lệnh admin thì bị từ chối.
- TC-14.13 `CHO_HUY_HIEU` tắt: lệnh học sinh không trả gì, bộ đếm vẫn ghi; `CHO_THANH_TICH` tắt cũng vậy.
- TC-14.14 Bài nộp không ghi thêm hàng nào và không thêm lần ghi Sheet so với Pha 13 (cùng lần ghi `ThanhTich`).
- TC-14.15 Sheet cũ thiếu cột `huyHieu` hoặc thiếu trang `HuyHieu` vẫn chạy; `setup` tạo đủ; `kiemTraSauTrienKhai` báo đúng.

### Giao diện (`tests/pha14.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- TC-14.20 Trang chủ không cao thêm, nút làm bài vẫn trong màn hình đầu; có huy hiệu mới thì Thành tích có chấm đỏ, mở thẻ Huy hiệu thì chấm mất.
- TC-14.21 Thẻ Huy hiệu: tổng số khớp máy chủ; 10 bộ sưu tập; "Mới mở"; "Gần mở".
- TC-14.22 Bộ sưu tập: đã mở có ngày, chưa mở xám kèm tiến độ; bấm mở chi tiết; trưng / bỏ trưng; trưng thứ 4 bị chặn kèm lời báo.
- TC-14.23 Chương: chia lớp, ẩn chương chưa gặp, tiến độ hạng kế tiếp.
- TC-14.24 Kho báu ẩn theo cách thầy chọn; huy hiệu ẩn chưa mở không lộ mô tả trong HTML.
- TC-14.25 Trang kết quả: dòng 🏅 với 1 và với ≥ 4 huy hiệu ("và k huy hiệu khác"); không có dòng khi không mở gì.
- TC-14.26 Lần đầu: khung "Em đã có sẵn N huy hiệu" hiện một lần, đăng nhập máy khác cũng không hiện lại.
- TC-14.27 Nhóm: bạn trong nhóm thấy đúng 3 huy hiệu trưng của nhau, không thấy huy hiệu khác.
- TC-14.28 Giáo viên: cột Huy hiệu, "Huy hiệu mới tuần này", xem bộ sưu tập một em, công tắc.
- TC-14.29 Máy chủ cũ (`SERVER_COMPAT=1.8.0`) và máy chủ Pha 13 (không có `huyHieu`): không có thẻ, không chấm, không dòng 🏅, không lỗi.

## Thứ tự làm
Thầy duyệt → máy chủ + `tests/pha14.test.js` → giao diện + e2e + ảnh → soát code → kiểm thử độc lập → khách hàng dùng thử → báo cáo.
