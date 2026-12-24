# Pha 20 mục D — Soát code độc lập

Bản soát: commit `153d560`, 24/12/2026. Người soát không sửa mã. **Không có lỗi nặng, 2 vừa, 8 nhẹ.** Phần máy chủ (ngày học) không thấy lỗi.

| Mã | Mức | Lỗi | Xử lý |
|---|---|---|---|
| V1 | Vừa | Bấm "Xem lời giải câu chưa đúng" rồi in thì bản in thiếu câu đúng | Đã sửa: việc lọc chỉ áp dụng trên màn hình |
| V2 | Vừa | Bấm nút lời giải trước khi khung Sổ tay tải xong thì trang bị đẩy lệch nửa màn | Đã sửa, thử cả trường hợp trình duyệt không tự giữ chỗ |
| N1 | Nhẹ | Chạm lý do máy chọn sẵn để đồng ý lại thành bỏ chọn | Đã sửa |
| N2 | Nhẹ | Lý do chọn trong lúc đang lưu bị bỏ mà vẫn báo "Đã lưu" | Đã sửa: khóa khung khi đang lưu |
| N3 | Nhẹ | Mất trọng tâm bàn phím sau Để sau, Lưu, hẹn giờ | Đã sửa |
| N4 | Nhẹ | Nút lời giải đếm cả câu đang ẩn đáp án | Đã sửa |
| N5 | Nhẹ | Thẻ Mã mời dính sát khối phía trên | Đã sửa |
| N6 | Nhẹ | Mở lại "Phân loại lỗi" luôn về câu 1 | Đã sửa: mở ở câu đầu tiên chưa có lý do |
| N7 | Nhẹ | Lời nhắc bài luyện làm vội chưa nói luật "đúng ít nhất 1 câu" | Đã sửa |
| N8 | Nhẹ | Hai kiểm tra trong `pha20b.e2e.js` quá dễ đạt, thiếu ca in sau khi lọc | Đã siết và thêm ca |

Đã chạy thử với máy chủ 1.0.0, 1.5.0, 1.20.4 và giao diện cũ trên máy chủ 1.22.0: không lỗi. Trang của thầy giống hệt bản trước. Bản 1.21.0 không có bản mẫu để chạy, chỉ suy luận từ mã.
