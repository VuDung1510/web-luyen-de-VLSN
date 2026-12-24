# Pha 20 mục D — Kiểm thử độc lập

Bản kiểm: commit `601beda`, nhánh `claude/epic-davinci-zozcvu`, ngày 24/12/2026. Mục tiêu M1 M3 M4 M5 M6.
Kịch bản riêng: `node tests/pha20b-kiem-thu.e2e.js` (cổng 8862/8863, chừng 1 phút, đề 28 câu tự soạn, học sinh giả). Ngoài kịch bản có thử tay thêm và xem ảnh ở 360, 390, 1280 px, nền sáng và tối.
Kết quả: 86/90 kiểm tra đạt. Bốn chỗ trượt là KT-1 đến KT-4 dưới đây. Không có lỗi nặng. Chạy với `GHI_NHAN=1` thì bốn lỗi này chỉ in ra, không tính trượt.

## 1. Kết quả theo TC

| Mã | Kết quả | Đã thấy |
|---|---|---|
| TC-20.11 | ĐẠT | Trang chủ, Luyện tập, Sổ tay vào thẳng bài 5 câu; bấm đúp và phím Enter chỉ gửi một lệnh. Đề thi, Đề nhanh, Tự tạo đề, "Ôn lỗi này" vẫn hỏi mục tiêu. Back giữ bài đang làm. Đang dở bài khác thì báo, không mở bài mới. Mất mạng thì báo, bấm lại vào được. Máy chủ 1.20.4 đạt ở Luyện tập và Sổ tay |
| TC-20.12 | ĐẠT điều kiện nghiệm thu, còn lỗi KT-1, KT-2, KT-3 | Dài 5,4 màn (360), 4,5 màn (390), 3,3 màn (1280). Nút lời giải ở 357–402 px (điện thoại), 203–247 px (1280). Bản PDF in trước và sau khi bấm nút đều đủ 28 câu và phần nhận xét. Lý do lưu đúng trên máy chủ. Trang của thầy đủ như cũ |
| TC-20.13 | ĐẠT | 6 tên ngẫu nhiên; một bạn thì Mã mời, từ hai bạn thì Phòng học chung ngay dưới tên nhóm; nút hẹn ở 404 px (390) và 420 px (360). Hẹn, nhận lời, hủy chạy đúng. Tắt Hỏi đáp, tắt Phòng học hoặc cả hai đều không để ô trống |
| TC-20.14 | ĐẠT điều kiện nghiệm thu, còn lỗi KT-4 | Đề thi và bài luyện: 0 câu đúng, chỉ được điểm một phần → chưa tính, có lý do; đúng 1 câu → tính; đã có ngày học rồi sai hết → không báo. Lửa nhóm và thử thách tháng ăn theo. Máy chủ 1.20.4 giữ luật và câu chữ cũ |

## 2. Lỗi

### Nặng
Không có.

### Vừa
**KT-1. Bấm "Xem lời giải N câu chưa đúng" thì tiêu đề và nút lọc bị thanh đầu trang che.**
1. Mở kết quả đề có câu sai. 2. Bấm nút, chờ cuộn xong.
- Mong đợi: thấy "Chi tiết bài làm" và hai nút Tất cả / Câu chưa đúng.
- Thực tế: ở 390 px, thanh đầu trang chiếm 0–59 px; tiêu đề nằm ở 0–25 px, nút lọc ở 33–73 px. Ở 360 và 1280 px cũng bị che. Bấm "Câu 21" thì không bị. Nguyên nhân: `.q` có `scroll-margin-top: 70px`, `#rvDetail` không có.

**KT-2. Các nút chọn lý do ở "Em sai vì sao?" chỉ cao 28 px.**
1. Mở kết quả đề có câu sai ở 390 px. 2. Đo sáu nút lý do.
- Mong đợi: từ 44 px, vì mỗi câu sai là một lần chạm.
- Thực tế: 28 px, cách nhau 6 px, nên dễ chạm nhầm. "Xem lời giải" trong khung cao 32 px. Hai nút lọc cao 44 px lúc thu, còn 34 px sau khi mở. Cỡ 28 px có từ trước mục D.

**KT-3. Chạm đúp một lý do thì câu kế cũng bị ghi lý do đó.**
1. Đang ở câu 1, chạm đúp "Tính toán / quên đổi đơn vị".
- Mong đợi: câu 1 được ghi, dừng ở câu 2 chưa chọn.
- Thực tế: nhảy tới câu 3, nút ghi "Lưu 2 câu đã chọn". Em bấm Lưu thì Sổ tay có một lý do sai.

**KT-4. Em chưa có ngày học nào, nộp một bài sai hết thì rời danh sách Cần nhắc.**
1. Tạo học sinh mới: em có trong Cần nhắc. 2. Em làm đề thi sai hết (đủ câu, đủ giờ). 3. Mở lại Cần nhắc.
- Mong đợi (D4: "danh sách Cần nhắc dùng chung ngày học này"): em vẫn trong danh sách.
- Thực tế: em biến mất, trong khi "học hôm nay" vẫn đếm 0. Em từng có ngày học thì đúng. Nguyên nhân: `canNhacList_` lấy ngày nộp bài gần nhất khi em chưa có ngày học (`stt.c.ngayHoc || baiOf(s.id)`); lối này có từ Pha 12.

### Nhẹ
1. **Lý do đã chọn mất khi rời trang mà chưa lưu.** Chọn 3 câu rồi bấm "Mở sổ tay" (hoặc "Để sau" rồi tải lại): không câu nào được lưu, không có lời báo. Vì chọn xong là tự sang câu, em dễ tưởng đã lưu.
2. **Câu "cần đúng ít nhất 1 câu" khó hiểu khi em được điểm một phần.** Bài luyện 5 câu Đúng/Sai, câu nào cũng đúng 3/4 ý: được 5 điểm mà vẫn báo như vậy. Nên ghi "đúng trọn ít nhất 1 câu".
3. **Đề thi vừa sai hết vừa làm vội** (28 câu, 1 phút): chỉ báo điều kiện nhận XP, không nói gì về ngày học. Bài luyện thì có nói. Có từ trước.
4. **Đề `SAU_HAN` có giờ đóng:** lời báo chỉ ghi "sau khi đề đóng", không ghi ngày giờ. D2 yêu cầu báo khi nào xem được.
5. **Đề chưa cho xem đáp án:** khung lý do chỉ ghi "Câu 10." không có đề bài, em khó nhớ để chọn. Có từ trước.
6. **Hai em cùng chọn một tên nhóm:** em bấm sau được báo tên đã dùng, nhưng tên đó vẫn đang chọn và vẫn bấm được.
7. **Trang Nhóm:** giờ hẹn "20:00" màu cam trên nền trắng chỉ tương phản 2,15 (cần 3). Ở 360 px nút "Cổ vũ" lòi khỏi ô 2 px. Chọn tên nhóm chưa dùng được phím mũi tên.
8. **Đề thi thử "Chưa tính":** màn đầu có hai nút chính, "Luyện tiếp" và "Làm lại đề này".

## 3. Đã thử thêm, đạt
- Đúng hết, bỏ trống hết, đề `KHONG`, `SAU_HAN` trước và sau khi đóng, mở lại từ Kết quả, bài luyện tập.
- Đề thi thử "Chưa tính" ở 360 và 390 px: không lộ điểm, không có nút lời giải, mở ra không lộ câu đúng.
- Khung lý do: chọn, quay lại, bỏ chọn, bỏ qua, để sau, lưu giữa chừng, bấm đúp Lưu (gửi một lần), mất mạng khi lưu (lựa chọn còn nguyên).
- Tương phản chữ trên trang kết quả đủ ở nền sáng và tối (chỗ thấp nhất 4,48, chữ cam trong ô XP, có từ trước).

## 4. Chưa kiểm được
- Điện thoại thật, Safari/iOS và trình đọc màn hình; chỉ chạy Chromium giả lập khổ màn hình.
- Công thức vẽ bằng KaTeX và phông chữ mạng: thư viện ngoài bị chặn khi thử, nên số màn trên máy thật có thể lệch chút.
- Apps Script và Google Sheet thật.
- Bài làm lúc giao ngày; máy chủ cũ hơn 1.20.4; đề chung của nhóm làm tới lúc nộp.
- Máy chủ 1.20.4 không tua được giờ, nên chỉ thử một bài đủ giờ (đề 1 phút, chờ thật). Chưa thử bài luyện đủ giờ trên bản này.

## Xử lý sau kiểm thử (người làm ghi, 24/12/2026)
- KT-1 đến KT-4: đã sửa, kịch bản độc lập chạy lại đạt.
- Lỗi nhẹ 1 (mất lý do khi chưa Lưu): đã sửa, web tự lưu khi rời trang.
- Lỗi nhẹ 2, 4, 6 và màu giờ hẹn, nút "Cổ vũ" ở mục 7: đã sửa.
- Một kiểm tra TC-20.14 đổi theo góp ý khách hàng: em đã làm đủ câu, đủ phút thì lời báo chỉ còn "cần đúng ít nhất 1 câu".
- Chưa sửa (nhẹ, có từ trước): mục 3, 5, 8 và phím mũi tên khi chọn tên nhóm.
