# Pha 21 — Soát code độc lập

Bản soát: commit `78265c8`, 24/12/2026. Người soát không sửa mã. **Không có lỗi nặng, 4 vừa, 6 nhẹ.** Kết luận lượt đầu: chưa đạt.

| Mã | Mức | Lỗi | Xử lý |
|---|---|---|---|
| S-1 | Vừa | Câu giống hệt nằm ở hai chương, thầy lọc từng chương: bấm lượt hai thì đưa mất 9 trong 30 câu để dành | Đã sửa: luôn chia trên cả kho rồi mới lấy phần của bộ lọc |
| S-2 | Vừa | Bản giống hệt của câu trong đề chưa đóng vẫn bị đưa vào luyện tập, kèm lời giải | Đã sửa: để yên cả bản giống hệt |
| S-3 | Vừa | Hộp chọn tính chậm khi rất nhiều câu dồn vào một bài (15 000 câu trong 5 nhóm: 20 giây trên máy giả lập) | Đã sửa: còn 0,2 giây |
| S-4 | Vừa | Chỉ cần tắt một câu bất kỳ là mỗi lần mở đề phải đọc cả cột kết quả luyện tập | Đã sửa: chỉ đọc khi trong các câu đang xét có câu đã tắt |
| S-5 | Nhẹ | Mã câu trùng mà hàng đầu thiếu đáp án: lần nào bấm cũng ghi "Đưa 1 câu" | Đã sửa |
| S-6 | Nhẹ | Câu trống mã câu: kẹt như S-5 | Đã sửa: bỏ qua |
| S-7 | Nhẹ | Nhãn của câu *giống hệt* câu ở luyện tập mất đi khi lưu đề rồi mở lại | Để nguyên: muốn giữ nhãn thì mỗi lần mở đề phải đọc cả kho. Câu đang ở luyện tập thật vẫn có nhãn |
| S-8 | Nhẹ | Ma trận lọc "Chưa ở luyện tập" vẫn lấy bản giống hệt câu đang ở luyện tập | Đã sửa cho ma trận; danh sách vẫn lọc theo mã câu |
| S-9 | Nhẹ | Danh sách đổi giữa lúc xem và lúc bấm, không còn câu nào thì hộp đóng mà không báo | Đã sửa: có dòng báo |
| S-10 | Nhẹ | Hai chương có bài cùng tên bị đếm là một ở dòng "N bài không còn đủ câu" | Đã sửa, ghi thêm lớp và chương |

Người làm sửa thêm một trường hợp người soát ghi chú là hiếm: bài xếp trước đã quyết đưa câu vào, nên bài sau có bản giống hệt bị hụt phần để dành. Nay giữ lại cả hai bản.

Thử lại sau khi sửa (bằng bộ sinh kho ngẫu nhiên của người soát): 8 300 kho, mỗi kho 8 lần bấm, có lọc hẹp, tắt câu, ra đề, đóng đề, dừng giữa chừng: **không vi phạm lần nào** các điều sau: để dành không tụt dưới mức cần khi còn câu mới; đưa + để dành + bỏ qua bằng số câu của bộ lọc; bấm lần hai không đưa thêm; số xem trước khớp số đưa thật.

Đã kiểm mà không thấy lỗi: học sinh không gọi được lệnh mới và không thấy mã câu kho; giao diện mới chạy với máy chủ 1.22.0; giao diện cũ chạy với máy chủ 1.23.0; mất mạng, rời trang giữa chừng, bàn phím, 390 px.
