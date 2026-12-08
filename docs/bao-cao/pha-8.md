# Pha 8 — Soát câu hỏi

## Tóm tắt cho giáo viên
- Trang quản trị có thêm tab **Soát câu**. Tab này gom các câu nên xem lại thành 5 nhóm: câu web không dùng được (kèm lý do), câu nghi trùng nhau, câu có kết quả làm bài lạ (ít em đúng, hoặc nhiều em cùng chọn một đáp án sai), câu mà lời giải ghi "cần thầy kiểm tra", và câu học sinh báo lỗi.
- Mỗi câu có nút **Mở trong Sheet kho** để mở đúng hàng của câu. Thầy sửa trong file kho như trước rồi bấm **↻ Đọc lại kho**. Web vẫn không bao giờ sửa file kho.
- Xem xong thì bấm **Đã soát**, câu sẽ ẩn đi. Nếu sau đó câu trong kho bị sửa thì câu tự hiện lại. **Cần sửa…** dùng để ghi lại việc còn phải làm.
- Học sinh có liên kết nhỏ **Báo lỗi câu này** ở trang xem đáp án, tối đa 10 lần một ngày mỗi em. Muốn tắt thì đổi `CHO_BAO_LOI` thành `KHONG`.
- Để dùng được, thầy cần dán **Code.gs 1.9.0** theo mục "Pha 8" ở đầu `docs/VIEC-GIAO-VIEN.md`, sau khi Pha 8 được gộp vào `main`. Trước khi dán, web vẫn chạy bình thường và các nút mới tự ẩn.

## Người làm

### Đã làm
**Máy chủ (`apps-script/Code.gs` 1.8.0 → 1.9.0)**
- **Chỉ mục kho v2** (`BANK_INDEX_V = 2`). Mỗi hàng giữ `ky` (chữ ký nội dung FNV-1a của đề, phương án và đáp án, đã bỏ dấu và khoảng trắng), `da` (đáp án chuẩn hóa, tối đa 20 ký tự) và `tom` cho mọi hàng, kể cả hàng lỗi. Chỉ mục còn ghi `g` (gid của trang kho), dùng để dựng link mở đúng hàng.
- Cột kho tùy chọn **`Ghi chú phân loại`**: thiếu cột thì vẫn chạy. Cột này chỉ được đọc khi mở nhóm "Ghi chú cần kiểm tra".
- `adminBankMeta` trả thêm `link`. `adminBankList` nhận `caLoi: true` để tìm cả câu bị loại; câu lỗi có `loi`, `lyDo` và `hang`. `adminBankToQuestions` trả bản đồ `hang`; khi có `caLoi: true` thì đọc thô tối đa 20 hàng lỗi để phục vụ "Xem đầy đủ" ở trang quản trị.
- **`adminReviewList`**: 5 nhóm `LOAI`, `TRUNG`, `KQ`, `GHI_CHU`, `BAO_LOI`, 50 mục mỗi trang, lọc theo lớp và chương, có tùy chọn hiện cả câu đã soát. Trả kèm số câu từng nhóm (`dem`). Kết quả tính ra được nhớ tạm theo thế hệ chỉ mục (tối đa 10 phút).
  - `TRUNG`: Jaccard ≥ 0,7 trên từ của `tom`, chỉ so trong cùng (bài, phần, đáp án), dùng bộ lọc tiền tố All-Pairs. Đã đối chiếu: cho kết quả trùng với cách so từng cặp.
  - `KQ`: từ 10 lượt trở lên **và** (≤ 15 % đúng, **hoặc** với Phần I, ≥ 50 % chọn cùng một phương án sai). Đếm từ `KetQua` và `KetQuaLuyenTap`.
  - `GHI_CHU`: đọc cột Mã câu, Lời giải và Ghi chú phân loại theo lượt 3 000 hàng, dừng khi gần hết giờ, rồi trả `tiepTuc`/`tienDo` để giao diện gọi tiếp. Trạng thái nhớ theo thế hệ và cụm từ khóa.
- **`adminReviewMark`**: `DA_SOAT`, `CAN_SUA` (kèm ghi chú) hoặc `''` (bỏ đánh dấu). Mỗi mã câu một hàng trong `SoatCau`, ghi trong khóa bằng `updateRow_`. Hàng lưu cả chữ ký nội dung: nội dung kho đổi thì câu hiện lại với nhãn "Đã đổi sau khi soát". Đánh dấu `DA_SOAT` thì các báo lỗi của câu trong `BaoLoiCau` ghi `DA_XU_LY`.
- **`reportQuestion`** (học sinh): chỉ nhận câu thuộc bài em đã nộp và em đã được xem đáp án. Áp dụng cùng luật `canReveal_` của đề, và luật chặn câu đang thi của luyện tập. Mỗi em tối đa 10 lần/ngày. Báo lại cùng câu (chưa xử lý) thì cập nhật hàng cũ. Lý do thuộc `DAP_AN`, `THIEU_DU_KIEN`, `HINH`, `KHAC`; ghi chú tối đa 300 ký tự, hiện nguyên văn.
- Trang tính mới **`SoatCau`**, **`BaoLoiCau`** (chỉ thêm, không đổi tên). `CaiDat` có thêm `TU_KHOA_CAN_SOAT` và `CHO_BAO_LOI` (mặc định `CO`). Sheet cũ chưa có hai dòng này thì dùng giá trị mặc định. Tính năng mới: `review`, `reportQ`. `publicConfig.baoLoi` cho trang học sinh biết có hiện liên kết hay không. `kiemTraSauTrienKhai` có thêm một dòng về Soát câu và báo lỗi.
- **Không ghi vào file kho**: test đếm 0 lần ghi qua mọi action của Pha 8 (TC-8.6). Danh sách và phản hồi cho học sinh không chứa đáp án hay lời giải (TC-8.9).

**Giao diện**
- Trang quản trị, tab `#/soat-cau` (menu ghi "Soát câu (N)"):
  - Các nút nhóm có số câu, chọn lớp/chương, ô "Hiện cả câu đã soát".
  - Mỗi câu là một thẻ có lý do, mã câu, "Hàng N" và đoạn đầu nội dung; cặp nghi trùng hiện cạnh nhau, ghi % giống.
  - Nút: Xem đầy đủ, Mở trong Sheet kho ↗, Đã soát (cặp: "Đã soát cả hai"), Cần sửa… (mở khung ghi chú).
  - Nhóm Ghi chú tự đọc tiếp theo lượt, có thanh tiến độ. Có nút ↻ Đọc lại kho.
- Ngân hàng: ô **Tìm cả câu bị loại**. Câu lỗi có nhãn lý do và liên kết Mở trong Sheet kho, không có "+ Giỏ". Khung **Xem đầy đủ** có dòng "Hàng N trong Sheet kho" và nút Mở trong Sheet kho.
- Học sinh: liên kết **Báo lỗi câu này** ở từng câu trên trang xem đáp án, không có ở câu bị ẩn đáp án hay câu đã gỡ. Khung báo lỗi có 4 lý do và ô ghi chú. Gửi xong hiện "Cảm ơn em, thầy sẽ xem lại câu này." và liên kết đổi thành "✓ Đã báo lỗi câu này".
- Máy chủ chưa có tính năng thì tất cả các phần trên tự ẩn. Mở thẳng `#/soat-cau` thì thấy "Cần cập nhật máy chủ".

### File đã đổi
- `apps-script/Code.gs`; `admin.html`, `assets/js/admin.js`, `assets/js/app.js`, `assets/js/common.js`, `assets/css/style.css` (chỉ dùng biến màu có sẵn).
- Test:
  - Mới: `tests/pha8.test.js`, `tests/pha8.e2e.js`, `tests/measure-pha8.js`.
  - Hạ tầng: `tests/gas-shim.js` (`getSheetId`), `tests/fixtures/kho-gia.js` (cột Ghi chú phân loại, `reviewRows()`), `tests/dev-server.js` (`KHO_SOAT=1`).
  - Test cũ: số phiên bản 1.8.0 → 1.9.0, danh sách tính năng, `pha6-kiem-thu` thêm 2 trang tính mới. Câu so phiên bản README đổi thành so với bản hiện tại, vì README chỉ ghi bản mới nhất.
- Tài liệu: `docs/VIEC-GIAO-VIEN.md` (mục Pha 8 ở đầu), `README.md` (mục "Soát câu hỏi", 11 trang tính), `docs/TONG-QUAN.md`, báo cáo này và ảnh.

### Số đo kích thước chỉ mục (TC-8.13)
Đo bằng `node tests/measure-pha8.js`, so Code.gs 1.8.0 (lấy từ git) với bản hiện tại, trên kho giả 13 000 hàng có nội dung dài như kho thật:

| Kho giả 13 000 hàng | 1.8.0 (v1) | 1.9.0 (v2) phần chính | 1.9.0 phần phụ (`tom` hàng lỗi) |
|---|---|---|---|
| 72 % hàng chưa có đáp án (gần với kho thật hiện nay) | 1,75 MB | 1,75 MB | 0,98 MB |
| 10 % hàng chưa có đáp án (khi kho đã điền gần đủ đáp án) | 3,34 MB | 3,36 MB | 0,13 MB |

`tests/pha8.test.js` TC-8.13 (kho giả nhẹ hơn, 72 % hàng lỗi) đo được phần chính 1,56 MB và phần phụ 0,77 MB, cả hai dưới 2 MB. Nghi trùng trên 13 000 hàng chạy khoảng 2,3 s trên shim. Cách so từng cặp mất 5,5 s.

### Chỗ lệch / làm rõ đặc tả
1. **Chỉ mục tách hai phần.** Giữ `tom` cho mọi hàng trong một khối thì kho 72 % hàng lỗi lên 3,87 MB, vượt 2 MB. Vì vậy `tom` của hàng lỗi được đưa sang khóa đệm phụ `bkx_<thế hệ>`, và với hàng chưa có đáp án thì cắt còn 80 ký tự, như đặc tả §Rủi ro cho phép. Phần chính giữ nguyên kích thước như 1.8.0. Thiếu phần phụ (hết hạn hoặc quá lớn) thì máy chủ đọc lại kho. `viTri` cũng được nén: để 0 khi suy ra được từ phần và câu.
2. **Kho đã điền đủ đáp án vẫn vượt 2 MB** (dòng 10 % ở bảng trên). Điều này đã có từ bản 1.8.0, không phải do Pha 8: khi đó chỉ mục không được nhớ tạm và mỗi lần mở Ngân hàng/Soát câu sẽ đọc lại kho. Xem mục Rủi ro.
3. **Nghi trùng tối đa 1 000 cặp** (`trungDu` báo khi bị cắt). Chỉ so câu đã có đáp án, trong cùng (bài, phần, đáp án).
4. `adminBankToQuestions` có thêm `caLoi` và bản đồ `hang`, vì "Xem đầy đủ" câu lỗi cần nội dung thô của câu, mà đặc tả chưa nêu action nào trả nội dung này.
5. `adminReviewMark` nhận một mã hoặc mảng tối đa 50 mã, để "Đã soát cả hai" ghi cả cặp trong một lần khóa. Cặp chỉ ẩn khi **cả hai** câu đã soát. Trạng thái `''` giữ hàng trong `SoatCau` (để lại lịch sử), không xóa.
6. Nhóm `BAO_LOI` vẫn hiện câu khi đã có dấu `DA_SOAT`, nếu có báo lỗi mới chưa xử lý. Học sinh báo lại sau khi giáo viên đã xử lý thì thêm hàng mới, không sửa hàng cũ.
7. Báo lỗi câu soạn tay (không có mã kho) dùng khóa `Mã đề#STT`; nhóm Báo lỗi hiện tên đề và số câu. Nhóm `KQ` chỉ xét câu có mã kho.
8. "↻ Đọc lại kho" ở tab Soát câu dùng lại `adminBankMeta` với `refresh`, giống tab Ngân hàng.

### Kiểm thử
| Lệnh | Kết quả |
|---|---|
| `node tests/pha8.test.js` | 17/17 đạt (TC-8.1 → 8.11, 8.13, lọc/trang; TC-8.6 đếm 0 lần ghi kho) |
| `backend` / `importer` / `bank` / `cache` | 13 / đạt / 30 / 17 |
| `pha7` / `pha7b` / `pha7c` / `pha4` / `pha6` | 16 / 12 / 11 / 22 / 10/10 |
| `*-kiem-thu` (pha1, 2, 3, 4, 5, 6, 6b, 6b-hinh, 7a, 7b, 7c), `docx` | đều đạt (`pha6-kiem-thu` 105/105) |
| `tests/e2e.js` (máy chủ mới / `SERVER_COMPAT=1.0.0`) | ĐẠT / ĐẠT |
| `tests/bank.e2e.js` (máy chủ mới / `SERVER_COMPAT=1.0.0`) | ĐẠT / ĐẠT |
| `tests/pha8.e2e.js` (`KHO_SOAT=1` / `SERVER_COMPAT=1.0.0`) | ĐẠT / ĐẠT |
| `tests/scan-secrets.js` | sạch |

- `pha5.test.js` TC-5.1 không đạt vì hai mã màu `#fffef9` và `#e6ecf3` đã có từ trước Pha 8. Pha 8 không thêm mã màu nào ngoài `#fff`.
- Bấm thử bằng Playwright:
  - Ở 1280×800, tab Soát câu có câu ở nhóm Bị web loại (8), Nghi trùng, Ghi chú (2) và Học sinh báo lỗi (1). Đã thử Xem đầy đủ (Hàng N, link `range=A<N>`), Đã soát cả hai → cặp ẩn → "Hiện cả câu đã soát" hiện lại, Cần sửa kèm ghi chú, và Ngân hàng tìm cả câu bị loại.
  - Ở 390×844, học sinh nộp đề mẫu → Báo lỗi câu 1 → cảm ơn; tab Soát câu ở chế độ tối không tràn ngang. Không lỗi console.
  - Nhóm Kết quả bất thường trống trên máy chủ thử, vì cần ≥ 10 lượt làm câu kho. Nhóm này được kiểm ở `pha8.test.js` (TC-8.4).

### Ảnh
- `anh/pha-8/01-soat-cau-nghi-trung-1280.png`: tab Soát câu, nhóm Nghi trùng, có số câu từng nhóm.
- `anh/pha-8/02-xem-day-du-cau-loi-1280.png`: Xem đầy đủ một câu bị loại, có "Hàng 20 trong Sheet kho" và nút Mở trong Sheet kho.
- `anh/pha-8/03-hoc-sinh-bao-loi-390.png`: hộp báo lỗi của học sinh trên điện thoại.
- `anh/pha-8/04-soat-cau-dien-thoai-toi-390.png`: tab Soát câu trên điện thoại, chế độ tối.

### Rủi ro còn lại
- Khi kho đã điền gần đủ đáp án, chỉ mục vượt 2 MB (cả ở 1.8.0) nên không được nhớ tạm. Lúc đó mỗi lần mở Ngân hàng/Soát câu đọc lại kho, mất vài giây. Nếu cần, nên xử lý ở một pha sau, ví dụ chia chỉ mục theo lớp.
- Lần đầu mở nhóm Ghi chú trên kho thật có thể mất vài lượt đọc (3 000 hàng mỗi lượt).

### Việc giáo viên cần làm
Sau khi Pha 8 gộp vào `main`, làm theo mục "Pha 8" ở đầu `docs/VIEC-GIAO-VIEN.md`:
1. Sao lưu Sheet.
2. Dán **Code.gs 1.9.0**.
3. Chạy `setup`: có thêm `SoatCau`, `BaoLoiCau` (tổng cộng 11 trang tính) và 2 dòng mới trong `CaiDat`.
4. Triển khai → Phiên bản mới.
5. Chạy `kiemTraSauTrienKhai`.
6. Vào Cài đặt kiểm tra "Phiên bản máy chủ" là 1.9.0, rồi mở tab Soát câu.

## Người làm — Vòng 2 (soát CHƯA ĐẠT vì R-1; kiểm thử CHƯA ĐẠT vì TC-8.4 / K-2)

Vẫn là **Code.gs 1.9.0**: chưa triển khai nên không tăng số phiên bản.

| Phát hiện | Đã sửa / giữ |
|---|---|
| **R-1** (Vừa): báo lỗi của câu đã bị xóa không gỡ được | `adminReviewMark` nhận câu đã bị xóa (câu gõ tay rút khỏi đề, đề đã xóa, mã kho không còn) nếu câu đó có trong `BaoLoiCau`; ghi chữ ký rỗng. "Đã soát" chuyển các báo lỗi sang `DA_XU_LY`. Nhóm Báo lỗi giữ nguyên dấu đã ghi (không so chữ ký nên không còn nhãn "Đã đổi sau khi soát" sai). Giao diện hiện nhãn **"Câu đã bị xóa khỏi đề (hoặc đề đã xóa)"** / **"Câu đã bị xóa khỏi kho"** (cờ `go` / `khongCo`), không có "Xem đầy đủ". Mã không có trong kho và không có báo lỗi thì vẫn báo "Không tìm thấy câu". Test mới "Vòng 2 (R-1)" và một bước trong `pha8.e2e.js` (xóa đề mẫu → nhãn → Đã soát → rời nhóm). |
| **K-2** (TC-8.4) | `TU_KHOA_CAN_SOAT`, `CHO_BAO_LOI` vào `EDITABLE_SETTINGS`. Trang Cài đặt có ô văn bản "Soát câu: cụm chữ cần giáo viên kiểm tra" và Bật/Tắt "Học sinh được bấm 'Báo lỗi câu này'"; Sheet chưa có dòng thì ô hiện giá trị mặc định của máy chủ. Lưu ở Cài đặt có hiệu lực ngay. "↻ Đọc lại kho" (`adminBankMeta` + `refresh`) đặt thế hệ mới cho đệm `CaiDat`, nên sửa tay trong Sheet rồi bấm Đọc lại kho cũng có hiệu lực ngay. |
| **K-1 + R-8** nghi trùng chậm / cắt theo thứ tự nhóm | Mỗi nhóm (bài, phần, đáp án) tối đa 1 000 cặp, tổng gom tối đa 5 000 cặp rồi dừng. Sau đó xếp theo độ giống và giữ **1 000 cặp giống nhất**; giao diện ghi "chỉ hiện 1 000 cặp giống nhất trong số các cặp tìm được". `bigRows` 13 000 hàng: TRUNG ~0,95 s (trước 16 s), đệm trống 0,74 s. |
| **R-2** mỗi lần bấm tính lại cả 4 nhóm | (1) **Nền danh sách** `rvb_<thế hệ kho>` (đệm 10 phút) chứa hàng LOAI, các cặp nghi trùng, bản ghi gọn của các câu đó, cây lớp/chương, mã trùng. Bấm chip, đổi trang, lọc, đánh dấu chỉ đọc nền, không đọc lại chỉ mục kho, kể cả khi chỉ mục quá 2 MB không đệm được (K-3). (2) **Nhóm KQ** `rvkq_<băm thế hệ KetQua, KetQuaLuyenTap, CauHoi>`: chỉ lưu các câu đạt ngưỡng; có bài nộp mới thì tự tính lại. (3) Câu của KQ/GHI_CHU/BAO_LOI không có sẵn trong nền thì tra chỉ mục **một lần**, rồi cất vào `rvbr_<thế hệ>`. Đánh dấu soát chỉ đọc nền và ghi `SoatCau`. Nền kho giả 13 000 hàng: 1,74 MB (72 % chưa đáp án), 0,65 MB (10 %); `node tests/measure-pha8.js`. Nền mà quá 2 MB thì dựng lại mỗi lần, như trước vòng 2. |
| **R-3** hàng kho thiếu Mã câu | Vào nhóm Bị web loại với lý do **"thiếu mã câu"** (cờ `thieuMa`); có nút Mở trong Sheet kho đúng hàng; không có Đã soát / Cần sửa / Xem đầy đủ, thay bằng dòng "Điền Mã câu trong Sheet kho, rồi bấm ↻ Đọc lại kho". |
| **R-4** hai hàng trùng Mã câu | Mọi hàng của mã trùng vào Bị web loại với lý do **"mã câu trùng ở hàng X, Y"** (`trungMa`). Không có nhãn "Đã đổi sau khi soát". Đánh dấu bị từ chối (phải sửa mã trong kho). Mã trùng không tham gia nghi trùng, KQ, GHI_CHU. Test "Vòng 2 (R-3, R-4)". |
| **R-5** KQ đếm lượt bỏ trống, lượt lặp | **Làm rõ đặc tả:** "lượt làm" = lượt có trả lời. Không đếm câu bỏ trống (rỗng hoặc toàn "_"). Mỗi học sinh chỉ tính **lượt đầu tiên** với mỗi câu, theo giờ nộp (gộp KetQua và KetQuaLuyenTap). Test "Vòng 2 (R-5)". |
| **R-6** `reportQuestion` đọc cả KetQua | Dùng `rowsWhere_('KetQua', 'studentId', …)`. |
| **R-7** so ngày theo chuỗi | Lần báo mới nhất và giới hạn 10 lần/ngày đều so bằng thời gian thật (`timeOf_`, rồi đổi ra ngày theo múi giờ VN). |
| **G-1** nhãn "Soát câu (N)" khi vào trang | Mỗi lần lập danh sách (không lọc) lưu số đếm vào đệm `rvdem` (6 giờ). `adminOverview` / `adminBootstrap` trả `soatDem` (nhóm Báo lỗi đếm thật từ `BaoLoiCau`), nên trang Tổng quan hiện "Soát câu (N)" ngay. Máy chủ chưa lập danh sách lần nào trong 6 giờ thì chưa có số: tính ở trang Tổng quan sẽ phải đọc cả kho mỗi lần đăng nhập, quá tốn. |
| **G-3** ghi chú quá dài bị từ chối | Cắt còn 500 (soát) / 300 (báo lỗi) ký tự, như đặc tả. |
| G-2 (soát theo mã câu ẩn ở mọi nhóm) | Giữ: đúng đặc tả. |
| K-3 (chỉ mục > 2 MB khi kho đủ đáp án) | Giữ cho pha sau (đã có từ 1.8.0). Vòng 2 giảm hậu quả cho tab Soát câu nhờ nền danh sách (R-2). |
| R-9 (thử giao diện với máy chủ 1.8.0) | Vai kiểm thử đã chạy (`SERVER_COMPAT=1.8.0`, `pha8-kiem-thu.e2e.js`): đạt. |

Không sửa kịch bản của vai kiểm thử. Ca "ghi chú 800 ký tự" của `pha8-kiem-thu` chấp nhận cả cắt lẫn từ chối, nên đạt với cách cắt.

**Kiểm thử vòng 2**

| Lệnh | Kết quả |
|---|---|
| `node tests/pha8.test.js` | **21/21** (thêm: R-1, R-3/R-4, R-5, G-1; TC-8.4 thêm sửa tay CaiDat + Đọc lại kho và lưu ở Cài đặt; G-3) |
| `node tests/pha8-kiem-thu.test.js` | **21/22**: chỉ còn ca khuyến nghị K-3. TC-8.2 xấu nhất và TC-8.4 (ngay) đã đạt |
| `pha8-kiem-thu.e2e.js all` (cổng 8787–8789) | ĐẠT, 69 mục |
| `tests/pha8.e2e.js` (máy chủ mới / `SERVER_COMPAT=1.0.0`) | ĐẠT 27 mục / ĐẠT 5 mục |
| `backend` / `bank` / `cache` / `pha4` / `pha6` / `pha6-kiem-thu` | 13 / 30 / 17 / 22 / 10/10 / 105/105 |
| `pha7c` / `pha7c-kiem-thu` | 11/11 (xem ghi chú) / 17/17 |
| `tests/e2e.js` (máy chủ mới / `SERVER_COMPAT=1.0.0`) | ĐẠT / ĐẠT |
| `tests/scan-secrets.js` | sạch |

- `pha7c.test.js` TC-7.20 thỉnh thoảng không đạt vì đề chọn câu ngẫu nhiên: khoảng 1/15 lần, cả trên code **trước** vòng 2. Không liên quan đến Pha 8.
- `pha8.e2e.js` chụp thêm `06-bao-loi-cau-da-xoa-1280.png` (thư mục ảnh mặc định `tests/screenshots/pha8/`, không đưa vào repo). Ảnh `kt-*` của vai kiểm thử giữ nguyên.

## Kết luận Pha 8
- Soát code vòng 2 **ĐẠT** (R-1 Vừa đã sửa; R-2 → R-9 đã sửa hoặc đóng). Kiểm thử vòng 2 **ĐẠT**: TC-8.1 → 8.12 đạt (`pha8-kiem-thu` 26/27, e2e 76/76 ở máy chủ mới, `CHO_BAO_LOI=KHONG`, 1.0.0, 1.8.0).
- Sửa thêm N-1 (Nhẹ, hiệu năng) của soát vòng 2: nền danh sách soát giữ sẵn câu bị web loại theo **mã câu** (`a[7]`), không theo số hàng. Chạy lại `pha8` 21/21, `pha8-kiem-thu` 26/27, `pha8-kiem-thu.e2e.js all` ĐẠT, backend, bank, cache, pha7c đạt.
- Để pha sau: **K-3** (TC-8.13 khuyến nghị): khi kho điền gần đủ đáp án, chỉ mục vượt 2 MB nên không nhớ tạm được (đã có từ 1.8.0). **K-4**: báo lỗi câu gõ tay khóa theo `Mã đề#STT`; xóa một câu giữa đề làm các câu sau dồn số nên báo lỗi cũ trỏ sang câu khác (không lộ, không mất dữ liệu); nên lưu thêm chữ ký nội dung vào `BaoLoiCau`. G-4 (số trên nhãn tab lấy từ lần lập trước, có thể lệch 1–2), G-5 (mã câu trùng vẫn hiện hai hàng ở Ngân hàng, như 1.8.0).
- **Pha 8 xong.** Bản để giáo viên dán: **Code.gs 1.9.0** (mục "Pha 8" đầu `docs/VIEC-GIAO-VIEN.md`).
