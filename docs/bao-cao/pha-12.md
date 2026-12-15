# Báo cáo Pha 12 — Chuỗi ngày + Cần nhắc

Mục tiêu khớp: **M1** (mỗi ngày nộp ít nhất một bài thật), **M4** (thầy thấy em nào đang trượt), **M5** (một viên 🔥 gọn, không thêm ô), **M6** (giữ thói quen, luật mềm, không trách), **M7** (ngày nghỉ chung, giữ nhịp tới kỳ thi). Đặc tả: `docs/spec/pha-12-chuoi-ngay.md`.

## Tóm tắt (cho giáo viên)
- **Chuỗi ngày** đếm số ngày học liên tiếp. Ngày học = ngày em nộp ít nhất một bài làm nghiêm túc (đủ nửa số câu, ≥ 1/3 thời gian). Chỉ đăng nhập thì không tính.
- Luật mềm (thầy chốt Q1–Q8): lỡ 2 ngày chuỗi vẫn giữ; từ ngày lỡ thứ 3 tự dùng **thẻ giữ lửa** 🧊 (1 thẻ mỗi thứ Hai, giữ tối đa 2); hết thẻ thì **lửa tắt**, chuỗi về 0, **kỷ lục vẫn giữ**, không trừ XP. Ngày nghỉ chung do thầy đặt trong Cài đặt.
- **Học sinh:** viên "🔥 9 ngày" trong ô nhân vật (ô không cao thêm; nút làm bài vẫn trong màn hình đầu), dòng chuỗi ở trang kết quả, **Thành tích → Chuỗi ngày** (lịch 4 tuần, thẻ, cách giữ chuỗi), ô lời nhắc của thầy và ô "Ngọn lửa … ngày đã tắt" có nút **Làm đề nhanh →**.
- **Giáo viên:** Tổng quan có ô **⚠️ Cần nhắc** (chưa học 3 ngày / XP tuần trước < 50 / vừa tắt lửa sau chuỗi ≥ 5 ngày), chọn em rồi **gửi trên web** hoặc **chép để gửi Zalo**; bấm tên em để xem nhanh lịch 4 tuần. 4 cài đặt mới.
- Cần **Code.gs 1.13.1**, **chưa dán bây giờ**: dán một lần ở đợt A sau Pha 13 (`docs/VIEC-GIAO-VIEN.md`).
- Soát code: **ĐẠT có điều kiện** → đã sửa. Kiểm thử độc lập: **ĐẠT** (27/27 ca). Khách hàng: **"Dùng được nhưng nên sửa"** → đã sửa phần nhẹ; còn **5 câu hỏi cho thầy** (cuối báo cáo).

## Ảnh

| Trang chủ: chuỗi 9 ngày | Kết quả: dòng chuỗi | Thành tích → Chuỗi ngày |
|---|---|---|
| ![](anh/pha-12/03-trang-chu-chuoi-9.jpg) | ![](anh/pha-12/05-ket-qua-chuoi-10.jpg) | ![](anh/pha-12/04-thanh-tich-chuoi.jpg) |

| Lời nhắc của thầy | Lửa đã tắt | Quản trị: Cần nhắc |
|---|---|---|
| ![](anh/pha-12/09-trang-chu-loi-nhac.jpg) | ![](anh/pha-12/06-trang-chu-khep.jpg) | ![](anh/pha-12/07-quan-tri-can-nhac.jpg) |

Thêm: hộp gửi nhắc (`08`), cài đặt (`10`), chế độ tối (`11`–`14`); ảnh kiểm thử `anh/pha-12/kiem-thu/`, ảnh khách hàng `anh/pha-12/khach-hang/`.

## Người làm
- Máy chủ (`Code.gs` 1.13.0 → 1.13.1): 7 cột mới cuối trang `ThanhTich`, trang mới `LoiNhac`; cập nhật chuỗi trong cùng lần cộng XP (không thêm lần ghi Sheet); tính "khép" lười khi đọc; thẻ phát thứ Hai giờ VN; lệnh `adminCanNhac`, `adminNhac`, `nhacDaXem`, `adminHocSinhChuoi`.
- Giao diện: `app.js`, `admin.js`, `style.css` (cả chế độ tối, máy chủ cũ 1.8.0 không vỡ).
- Kiểm thử: `tests/pha12.test.js` (24), `tests/pha12.e2e.js` (36 + 4 máy chủ cũ).

## Soát code (`docs/bao-cao/pha-12-soat.md`)
ĐẠT có điều kiện. Đã sửa 2 lỗi nên sửa (lỗi ghi mốc không còn chặn cộng XP; bài luyện đúng ít — xem câu 1) và 9 góp ý (chuỗi khép không còn ô "giữ" ảo; trạng thái "ngày cuối" đúng cả khi có thẻ/ngày nghỉ; ngày nghỉ nhận cả 10/12/2026 và 2026-12-10; nút × to hơn, đọc được bằng trình đọc màn hình…).

## Kiểm thử (`docs/bao-cao/pha-12-kiem-thu.md`)
**ĐẠT**: 49 phép thử máy chủ + 66 kiểm tra giao diện (8 với máy chủ cũ). Đã thử: lỡ 2–5 ngày với 0–2 thẻ, qua thứ Hai lúc 01:00 giờ VN, ngày nghỉ chồng ngày lỡ, nộp 23:59 / 00:01, bài ở biên nghiêm túc, hết lượt XP, tắt/bật công tắc, Sheet cũ thiếu cột, 61 em, chữ độc hại trong lời nhắc, em gọi lệnh của thầy. Đã sửa 6 góp ý (Code.gs 1.13.1): máy dùng chung không ẩn ô của bạn khác; viên ngày cuối ghi đủ "học hôm nay để giữ"; "1<2" trong lời nhắc không bị xóa; ô Cần nhắc cập nhật ngay sau khi gửi.

## Khách hàng đánh giá (`docs/bao-cao/pha-12-khach-hang.md`)
Điểm: M1 3 · M2 2 · M3 — · M4 3 · M5 4 · M6 4 · M7 4. Kết luận **"Dùng được nhưng nên sửa"**.
- Thích: luật mềm, khung "Cách giữ chuỗi" đọc là hiểu; lời lẽ không trách ("Kỷ lục … vẫn là của em", "🌱 Chuỗi mới… bước khó nhất"); lịch 4 tuần dễ đọc, lúc làm bài không thấy chuỗi chen ngang; lời nhắc của thầy "thấy được quan tâm, không bị soi".
- Đã sửa: thêm nút **Làm đề nhanh →** vào ô lời nhắc và ô lửa đã tắt.
- **Nặng:** bấm bừa 5/9 câu, chờ 3 phút 25 giây, được 0/9 vẫn có "🔥 Ngày học đầu tiên!" (ảnh `khach-hang/10`). XP thì không cày được. → câu 1.

## Câu hỏi cho giáo viên
1. **Bấm bừa giữ chuỗi.** Hiện nay đề luyện/đề nhanh làm đủ nửa số câu và 1/3 thời gian thì tính ngày học, **kể cả khi đúng dưới 1/3** (đổi lúc soát code, để em làm chương khó mà sai nhiều không bị mất ngày). Khách hàng: luật này công bằng với người làm thật, nhưng mở cửa cho bấm bừa (< 4 phút). **Đề xuất:** bài đúng dưới 1/3 chỉ tính ngày học khi em **làm ≥ 80% số câu và ở lại ≥ 1/2 thời gian**; không đủ thì không tính và trang kết quả ghi lý do. Bài đúng từ 1/3 trở lên giữ luật cũ. Thầy đồng ý không?
2. **"N ngày chưa học" đếm tới hôm qua** (đổi lúc soát): em học lần cuối 6 ngày trước hiện "5 ngày chưa học", vì hôm nay em còn kịp học. **Đề xuất: giữ.**
3. **Em đã học lại thì rời danh sách Cần nhắc** dù vừa tắt lửa (đổi lúc soát). **Đề xuất: giữ** — em đã quay lại thì không cần nhắc nữa.
4. **Ô "Ngọn lửa … ngày đã tắt" trên trang chủ:** đặc tả ghi "hiện một lần"; hiện nay ô ở lại tới khi em bấm × hoặc học lại. **Đề xuất: giữ như hiện nay** (em lướt qua lần đầu vẫn thấy lại).
5. **Câu thoại "Luyện đều thế này…" (Pha 10)** vẫn hiện khi bài luyện chỉ đúng 1/9. **Đề xuất:** bài đúng dưới 1/3 thì nhân vật không nói câu khen (không hiện câu thoại). Thầy đồng ý không?

## Đổi tên theo ý thầy (10/12, Code.gs 1.13.2)
Thầy thấy "chuỗi đã khép" khó hiểu → đổi thành **"lửa đã tắt"**, khớp hình ngọn lửa 🔥: ô trang chủ "🌙 Ngọn lửa 9 ngày đã tắt — Kỷ lục 12 ngày vẫn là của em. Làm một đề nhanh để nhóm lửa lại nhé.", viên "🔥 Nhóm lửa lại", luật "Hết thẻ mà vẫn lỡ thì lửa tắt, chuỗi về 0". Trang quản trị: lý do "Vừa tắt lửa 9 ngày", cài đặt "Cần nhắc: vừa tắt lửa sau chuỗi từ … ngày", lời nhắc mẫu "Lửa tắt rồi thì mình nhóm lại, {ten} nhé." Không có chữ "mất".

## Duyệt 10/12 (Code.gs 1.13.3)
Thầy chốt cả 5 câu theo đề xuất. Đã làm:
1. Bài luyện đúng **dưới 1/3** chỉ tính ngày học khi em làm **≥ 80% số câu** và ở lại **≥ 1/2 thời gian**. Không đủ thì trang kết quả ghi: "Bài này chưa tính ngày học 🔥: đúng dưới 1/3 thì cần làm ít nhất 8 câu và ở lại 5 phút." (ảnh `anh/pha-12/15-bam-bua-chua-tinh.png`). Bài đúng từ 1/3 trở lên giữ luật cũ. Đề thi giữ luật cũ (đề thầy giao, điểm thầy thấy).
2. "N ngày chưa học" đếm tới hôm qua — giữ.
3. Em đã học lại thì rời danh sách Cần nhắc — giữ.
4. Ô "Ngọn lửa … ngày đã tắt" ở lại tới khi em bấm × hoặc học lại — giữ.
5. Bài luyện chưa nghiêm túc hoặc đúng dưới 1/3 thì nhân vật **không nói câu khen** "Luyện đều thế này…".
Kiểm thử: `pha12.test` 24/24 (TC-12.9b thêm ca bấm bừa), `pha12-kiem-thu` 49, e2e Pha 12 (36 + 66 + máy chủ cũ), Pha 10, Pha 11, e2e chính đều đạt. **Pha 12 xong.**

## Việc giáo viên cần làm
Không có việc ngay. Ở đợt A (sau Pha 13): dán Code.gs bản cuối, chạy `setup` (thêm trang `LoiNhac`, 7 cột `ThanhTich`), đặt ngày nghỉ chung nếu có (`docs/VIEC-GIAO-VIEN.md`).
