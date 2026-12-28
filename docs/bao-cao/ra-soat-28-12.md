# Rà soát chữ, kí hiệu, chỉ số trên toàn web — 28/12/2026

Mục tiêu khớp: **M3** (đọc đề và lời giải như đề thật) · **M5** (giao diện dễ dùng) · M1.
Nhánh `claude/gallant-lovelace-b67gn9`. Chỉ đổi giao diện: **không phải dán lại Code.gs**, không sửa Google Sheet.

## Cách soát
- Mở 21 màn hình học sinh (375, 390 nền tối, 1280 px) và 15 màn hình giáo viên (390, 1280, 1920 px) với KaTeX và phông chữ thật. Các bộ thử giao diện cũ đều chặn hai thứ này nên trước nay chưa ai kiểm phần công thức bằng máy.
- Quét toàn bộ 27.361 câu của kho; đọc tay hết 110 câu luyện tập và 28 câu của đề đang mở.
- Chưa soát được: **hình minh họa** (máy soát không mở được máy chủ ảnh của Google) và điện thoại thật.

## Đã sửa ở phần hiển thị
Số câu đếm trên cả kho, tính cả câu chưa có đáp án.

| Lỗi | Trước | Sau | Số câu |
|---|---|---|---|
| Chỉ số viết thường | `X1`, `x2`, `m_A`, `p1V1` | X₁, x₂, m với A ở dưới, p₁V₁ | khoảng 1.100 (gồm cả dòng dưới) |
| Lũy thừa gõ bằng dấu mũ | `10^−6`, `s^−1`, `1^°C` | 10⁻⁶, s⁻¹, 1°C | (trong số trên) |
| Kí hiệu phông Symbol cũ hiện ô trống | "Q  0", "Từ thông  qua" | "Q > 0", "Từ thông Φ qua" | 178 |
| Công thức KaTeX báo lỗi, hiện mã đỏ | mã LaTeX thô | hiện đúng; toàn kho còn 0 công thức lỗi | 348 công thức |
| Khoảng hở sau dấu phẩy | 3, 34.10⁵ | 3,34.10⁵ | 1.546 |
| max, min, tan nghiêng; chữ Việt trong công thức lệch cỡ | *max*, *tỏa* | max, tỏa (đứng, đều cỡ) | khoảng 800 |
| Ghi chú nội bộ "[CẦN GV KIỂM TRA]…" | học sinh đọc được | chỉ giáo viên thấy | 32 |

Giao diện:
- Trang lời giải trên điện thoại tràn ngang (572 px trên màn 375 px) do tên bài dài: nay vừa màn, "Sai · 0/0,25" không vỡ dòng.
- Trang quản trị: tóm tắt câu không còn lộ mã công thức bị cắt dở hay `[BẢNG]`; tab "Cài đặt" không bị che khi tab "Soát câu" hiện thêm số; ô chọn chương thẳng hàng với chữ; hai thẻ thống kê ngang nhau; tiêu đề cột Bảng điểm thẳng với điểm.
- Thanh 0% không còn vệt đỏ; nhãn "MỚI" ở huy hiệu to hơn; thêm dấu cách trước "Dán nhãn lên lịch".
- Hộp "Em sai vì sao?" hiện công thức thật thay cho chữ "[công thức]".

![](anh/ra-soat-28-12/truoc-sau.png)

**Nguyên tắc:** chỉ đổi khi chắc chắn. `t2` thành t₂ khi cùng đoạn có `t1`; `v2` đứng một mình thì giữ nguyên vì có thể là v². Dữ liệu trong Sheet không đổi, bỏ phần này đi là trở về như cũ.

## Cần thầy sửa trong dữ liệu
Những chỗ này mất hoặc đảo chữ từ lúc đọc PDF, web không đoán được.

**Kho luyện tập (mã câu):**
- ☑ `L12C1B03-P1-01967`: cột đáp án sai, đã sửa A → C ở kho gốc và trang `LuyenTap` ngày 28/12 theo yêu cầu của thầy.
- Phương án mất phân số hoặc lộn thứ tự, học sinh không đọc được: `L12C1B04-P1-01973`, `L12C1B04-P1-02491`, `L12C1B04-P1-04458`, `L12C1B03-P1-04461`, `L12C1B01-P1-04462`, `L12C1B04-P1-07961`.
- Hai phương án trùng nhau: `L12C1B01-P1-06307`.
- Đề thiếu chữ: `L12C1B02-P1-02484`. Lời giải lẫn chữ của nhóm khác: `L12C1B02-P1-07950`.
- Xếp sai bài: `L12C1B01-P1-04462` (điện xoay chiều), `L12C1B01-P1-06939` (siêu âm).
- Lời giải đảo chữ: `L12C2B11-P1-01965`, `L12C1B01-P1-01974`, `L12C1B06-P1-01977`, `L12C1B01-P1-02486`, `L12C1B03-P1-02488`, `L12C1B04-P1-02489`, `L12C1B05-P1-02492`, `L12C1B04-P1-04459`, `L12C1B05-P1-04464`, `L12C1B03-P1-08055`, `L12C1B04-P1-08057`.

**Đề đang mở:** ☑ câu 2, 5, 6, 7, 8, 16, 19, 20, 22, 24 đã sửa ngày 28/12 ở đề, kho gốc và trang `LuyenTap` (nếu có), không đổi đáp án; câu 24 lấy lại dữ kiện từ đề gốc. Câu 2 và câu 5 đã thêm lại câu dẫn chung và hình đồ thị từ đề gốc; câu 10 đã vẽ lại hình cho nét, đúng các mốc của hình cũ (chi tiết đã báo riêng cho thầy, không ghi ở đây vì repo công khai).

**Cả kho:** 439 câu còn dấu vết đảo chữ, 75 câu trong đó có đáp án nên có thể được đưa vào đề. Danh sách: `ra-soat-28-12-cau-hong-chu.csv`. Máy chỉ bắt được câu có dấu `_`, `^` lạc chỗ hoặc ngoặc lớn vỡ, nên số thật nhiều hơn. Câu có chữ "Chọn A/B/C/D" trong lời giải (13.883 câu): tất cả khớp cột đáp án.

## Thầy chốt kiểu chữ (28/12/2026), đã làm
- **Mọi chữ để đứng**, kể cả kí hiệu đại lượng và chữ Hy Lạp. Riêng ℓ và kí hiệu suất điện động ℰ là chữ kiểu viết tay, vốn hơi nghiêng, giữ nguyên.
- **Phân số trong dòng hiện to** như phân số viết riêng (chữ số cao gấp 1,4 lần trước). Phân số trong số mũ, chỉ số hoặc trong phân số khác giữ cỡ nhỏ. Hai dòng cùng có phân số cách nhau thêm một chút.
- Sửa thêm một lỗi cũ thấy khi xem ảnh: mũi tên của `\vec{F}` bay lên góc màn hình (10 câu trong kho), nay nằm đúng trên chữ.

## Kiểm thử
- Bộ mới `tests/ki-hieu.test.js` (25 ca). So trước và sau trên 64.950 công thức khác nhau: 348 lỗi còn 0, không công thức nào hỏng thêm.
- Giao diện: 52/52 bộ đạt. `pha15-kiem-thu.e2e.js` cần lịch sử git đầy đủ: bản sao rút gọn thì chạy `git fetch --unshallow origin main` trước, nếu không sẽ trượt.
- Máy chủ: 51/52 bộ đạt, còn 1 lỗi đã biết (`pha5.test.js`). `pha11.test.js` ca TC-11.9 từng trượt 1 lần rồi đạt 27/27 lần chạy lại: ca này rút câu ngẫu nhiên, máy chủ không đổi. Nên sửa cho hết ngẫu nhiên.
- Chưa chạy agent `khach-hang`, chưa thử trên điện thoại thật.

## Đưa cho giám khảo chấm
Xem `ra-soat-28-12-de-bai-giam-khao.md`.
