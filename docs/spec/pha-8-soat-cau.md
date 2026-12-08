# Pha 8 — Soát câu hỏi

## Tóm tắt cho giáo viên
- Trang quản trị có thêm tab **"Soát câu"**. Tab tự lập danh sách các câu nên xem lại, thay cho việc lập danh sách bằng tay như Google Doc ngày 18/11/2026. Danh sách chia 5 nhóm:
  1. **Câu bị web loại**, kèm lý do: thiếu đáp án, đáp án sai dạng, thiếu phương án, thiếu nội dung, không rõ phần.
  2. **Câu nghi trùng**: cùng bài, cùng phần, cùng đáp án, nội dung gần giống nhau (như L11C1B02-P3-00785 và 00804).
  3. **Câu có kết quả bất thường** sau khi học sinh làm: rất ít em làm đúng, hoặc phần lớn em chọn cùng một phương án sai. Đây thường là dấu hiệu đáp án trong kho bị sai.
  4. **Câu có ghi chú cần giáo viên kiểm tra** trong lời giải hoặc cột "Ghi chú phân loại" (ví dụ "[CẦN GV KIỂM TRA]").
  5. **Câu học sinh báo lỗi** (nút "Báo lỗi câu này" ở trang kết quả, xem câu hỏi mở Q1).
- Mỗi câu trong danh sách có nút **Xem đầy đủ**, **Mở trong Sheet kho** (nhảy thẳng tới đúng hàng để sửa) và **đánh dấu "Đã soát" / "Cần sửa"** kèm ghi chú. Câu đã soát tự ẩn khỏi danh sách. Nếu nội dung câu trong kho đổi sau khi soát thì câu hiện lại.
- Tab **Ngân hàng** thêm ô **"Tìm cả câu bị loại"**: tìm được mọi mã câu trong kho, kể cả câu đang lỗi. Khung Xem đầy đủ cũng có nút **Mở trong Sheet kho** và số hàng.
- **File kho vẫn chỉ được đọc.** Dấu soát và báo lỗi của học sinh lưu ở trang tính mới trong Sheet "web luyện đề".
- Máy chủ mới: **Code.gs 1.9.0**. Thầy dán code một lần, chạy `setup`, triển khai Phiên bản mới. Trước khi dán, tab Soát câu tự ẩn, web vẫn chạy bình thường.

## Mục tiêu
Khi kho lớn dần (hiện 12 900 hàng), giáo viên tìm và sửa được câu lỗi nhanh, không phải tự lập danh sách, và biết câu nào đã soát. Câu có đáp án sai được phát hiện sớm từ kết quả làm bài của học sinh.

## Quyết định đã chốt (04/12/2026)
1. Giáo viên đồng ý làm tính năng Soát câu theo đề xuất ngày 04/12/2026 (danh sách tự động, mở thẳng hàng trong Sheet kho, đánh dấu đã soát, học sinh báo lỗi là tùy chọn).
2. Giữ luật `00-quy-trinh.md` §6.4: máy chủ **không ghi** vào file kho. Trạng thái soát lưu ở Sheet web.
3. Giáo viên duyệt đặc tả 04/12/2026, chốt Q1–Q4 theo đề xuất: **có** nút Báo lỗi câu này (mặc định bật, 10 lần/ngày/em); giữ các ngưỡng; người cộng tác được đánh dấu soát.

## Phạm vi
**Làm:** tab `#/soat-cau` của trang quản trị; ô "Tìm cả câu bị loại" và nút "Mở trong Sheet kho" ở tab Ngân hàng; trang tính `SoatCau` và `BaoLoiCau`; nút "Báo lỗi câu này" ở trang kết quả của học sinh .
**Không làm:** sửa nội dung câu kho từ trang web (giáo viên sửa trong Sheet kho); tự sửa đáp án; dùng AI để chấm lại đáp án; soát câu gõ tay trong đề (trừ câu học sinh báo lỗi).
**Hoãn sau:** xuất danh sách soát ra file; giao câu soát cho người cộng tác; nhóm "câu quá dễ".

## Thiết kế kỹ thuật

### 1. Khóa câu
- Câu kho: `maKho`. Câu gõ tay trong đề (chỉ dùng cho báo lỗi): `examId#stt`, giống khóa của Sổ tay (Pha 7).
- **Chữ ký nội dung** `ky` của câu kho: mã băm ngắn (8 ký tự) của nội dung, 4 phương án và đáp án sau khi chuẩn hóa (`fold_`, bỏ khoảng trắng). Lưu kèm dấu soát. Kho đổi nội dung → `ky` khác → dấu soát hết hiệu lực, câu hiện lại với nhãn "Đã đổi sau khi soát".

### 2. Chỉ mục kho (`bankBuildIndex_`, tăng `v` lên 2)
- Thêm vào mỗi hàng: `ky` (§1); `da` = đáp án đã chuẩn hóa, cắt 20 ký tự; `tom` giữ cho **mọi** hàng, kể cả hàng bị loại (cần cho tìm kiếm và nghi trùng). Chỉ mục cũ `v = 1` trong bộ đệm bị bỏ qua, dựng lại.
- Thêm cột không bắt buộc vào `BANK_COLS`: `ghiChuPL: ['Ghi chú phân loại', 0]`. Thiếu cột vẫn chạy.
- `bankMeta` trả thêm `link`: đường dẫn tới trang tính "Kho câu hỏi" (`https://docs.google.com/spreadsheets/d/<id>/edit#gid=<sheetId>`). Giao diện ghép `&range=A<hang>` để mở đúng hàng. Đường dẫn chỉ trả cho giáo viên.
- Kiểm tra kích thước: chỉ mục 12 900 hàng phải vẫn dưới `BANK_INDEX_MAX_BYTES` (2 MB). Đo và ghi vào báo cáo.

### 3. Năm nhóm câu cần soát (`adminReviewList`)
| Nhóm | Mã | Cách tìm |
|---|---|---|
| Bị web loại | `LOAI` | `x.loi` khác rỗng và khác `tuLuan` (lý do theo `BANK_LOI`) |
| Nghi trùng | `TRUNG` | Cùng `bai`, cùng `phan`, cùng `da`; độ giống Jaccard của tập từ trong `tom` ≥ 0,7. Chỉ so trong từng nhóm (bài, phần), không so cả kho với cả kho. Mỗi cặp hiện một lần, ghi cả hai mã. |
| Kết quả bất thường | `KQ` | Gom `KetQua` (qua `CauHoi` để biết `maKho` của từng `stt`) và `KetQuaLuyenTap` (trường `q`). Câu có **≥ 10 lượt làm** và: tỉ lệ đúng ≤ 15 %, **hoặc** (Phần I) ≥ 50 % lượt chọn cùng một phương án sai. Hiện số lượt, tỉ lệ đúng, phương án sai phổ biến. Ngưỡng là hằng số. |
| Ghi chú cần kiểm tra | `GHI_CHU` | Lời giải hoặc "Ghi chú phân loại" chứa một trong các cụm `TU_KHOA_CAN_SOAT` (CaiDat mới, cách nhau `;`, mặc định `CẦN GV KIỂM TRA; thầy kiểm tra giúp; Chưa tách được phương án`). Đọc hai cột này **chỉ khi mở tab**, chia lô theo `BANK_TIME_LIMIT_MS`, đệm 10 phút. |
| Học sinh báo lỗi | `BAO_LOI` | Hàng `BaoLoiCau` chưa xử lý, gộp theo khóa câu, đếm số em báo. |

- Trả về danh sách `{ nhom, ma, hang, tom, lyDo, chiTiet, trangThai }`, lọc theo nhóm, lớp, chương; phân trang 50 câu. **Không** trả đáp án đầy đủ hay lời giải trong danh sách; Xem đầy đủ dùng action sẵn có.
- Câu có dấu "Đã soát" với `ky` còn khớp thì ẩn (có ô "Hiện cả câu đã soát"). Dấu "Cần sửa" luôn hiện, ghi chú đi kèm.
- Đếm số câu mỗi nhóm hiện ở đầu tab và trên nhãn tab (ví dụ "Soát câu (34)").

### 4. Dữ liệu mới (chỉ thêm trang tính, `OPTIONAL_SHEETS`)
- **`SoatCau`**: `ma` (Mã câu) · `ky` (Chữ ký) · `trangThai` (DA_SOAT / CAN_SUA) · `ghiChu` (≤ 500 ký tự) · `nguoi` (email hoặc "mật khẩu quản trị") · `capNhat`. Mỗi mã tối đa 1 hàng; ghi theo luật `updateRow_` trong khóa (`00-quy-trinh` §6.5).
- **`BaoLoiCau`** (nếu Q1 = có): `khoa` · `maKho` · `examId` · `stt` · `studentId` · `lyDo` (DAP_AN / THIEU_DU_KIEN / HINH / KHAC) · `ghiChu` (≤ 300 ký tự) · `luc` · `xuLy` (rỗng / DA_XU_LY). Đánh dấu "Đã soát" một câu thì các báo lỗi của câu đó chuyển `DA_XU_LY`.
- `CaiDat` thêm `TU_KHOA_CAN_SOAT` (§3) và `CHO_BAO_LOI` (CO/KHONG, mặc định CO, nếu Q1 = có).

### 5. API (Code.gs 1.9.0; `features` thêm `"review"`, và `"reportQ"` nếu Q1 = có)
| Action | Ai gọi | Việc |
|---|---|---|
| `adminReviewList` | giáo viên | §3; tham số `nhom`, `lop`, `chuong`, `hienDaSoat`, `trang`, `cursor` (nhóm `GHI_CHU` chạy nhiều lô) |
| `adminReviewMark` | giáo viên | ghi `SoatCau` (`ma`, `trangThai`, `ghiChu`); `trangThai` rỗng = xóa dấu |
| `adminBankList` | giáo viên | thêm tham số `caLoi` (tìm cả câu bị loại); câu bị loại có nhãn lý do, không có nút "+ Giỏ" |
| `reportQuestion` | học sinh | (Q1) báo lỗi một câu **trong bài em đã nộp và đã được xem đáp án**; tối đa 10 báo lỗi/ngày/em; báo trùng cùng câu thì cập nhật hàng cũ |

### 6. Giao diện
**Trang quản trị — tab Soát câu (`#/soat-cau`):** hàng chip chọn nhóm kèm số lượng; bộ lọc Lớp, Chương; mỗi câu một thẻ: mã câu, hàng, nhãn nhóm, lý do (ví dụ "đáp án không đúng định dạng: `\approx 4,6`", "giống 82 % L11C1B02-P3-00804", "12 lượt, 8 % đúng, 67 % chọn B"), tóm tắt nội dung (KaTeX), các nút **Xem đầy đủ**, **Mở trong Sheet kho** (tab mới), **Đã soát**, **Cần sửa** (hỏi ghi chú). Nhóm nghi trùng hiện hai câu cạnh nhau. Nút **↻ Đọc lại kho** đặt ở đầu tab.
**Tab Ngân hàng:** ô tick "Tìm cả câu bị loại" cạnh ô tìm; khung Xem đầy đủ thêm dòng "Hàng N trong Sheet kho" và nút **Mở trong Sheet kho**.
**Trang học sinh (Q1):** trong phần xem đáp án sau khi nộp, mỗi câu có liên kết nhỏ "Báo lỗi câu này" → hộp chọn lý do + ghi chú → "Cảm ơn em, thầy sẽ xem lại câu này".
- Máy chủ chưa có `review`: không có tab Soát câu, không có ô "Tìm cả câu bị loại"; trang quản trị và trang học sinh khác chạy như cũ.

## Tiêu chí nghiệm thu
- **TC-8.1** Kho giả có đủ 5 lý do loại của `BANK_LOI` (`khongRoDang`, `khongDapAn`, `dapAnSai`, `thieuPhuongAn`, `thieuNoiDung`): nhóm `LOAI` liệt kê đúng từng câu với đúng lý do; câu tự luận Phần IV không vào danh sách.
- **TC-8.2** Nghi trùng: hai câu cùng bài, cùng phần, cùng đáp án, nội dung khác vài chữ → một cặp; cùng nội dung nhưng khác đáp án, hoặc khác bài → không. Kho giả 13 000 hàng: `adminReviewList` nhóm `TRUNG` dưới 10 giây trên shim.
- **TC-8.3** Kết quả bất thường: câu 12 lượt, 1 lượt đúng → có; câu 12 lượt, 8 lượt chọn cùng phương án sai → có; câu 9 lượt, 0 đúng → không (chưa đủ lượt). Lượt từ cả `KetQua` và `KetQuaLuyenTap` đều được đếm.
- **TC-8.4** Ghi chú: lời giải chứa "[CẦN GV KIỂM TRA]" → có; thêm cụm mới vào `TU_KHOA_CAN_SOAT` có hiệu lực sau "Đọc lại kho"; kho không có cột "Ghi chú phân loại" vẫn chạy.
- **TC-8.5** Đánh dấu "Đã soát" → câu ẩn; tick "Hiện cả câu đã soát" → hiện với nhãn; sửa nội dung câu trong kho giả rồi đọc lại kho → câu hiện lại với nhãn "Đã đổi sau khi soát". Đánh dấu 2 lần không tạo 2 hàng `SoatCau`.
- **TC-8.6** **Kho chỉ đọc:** chạy mọi action của pha trên kho giả, đếm 0 lần ghi vào file kho.
- **TC-8.7** Liên kết "Mở trong Sheet kho" có đúng id kho, `gid` của trang tính "Kho câu hỏi" và `range=A<hàng>` của câu; không có trong phản hồi của action học sinh.
- **TC-8.8** Tab Ngân hàng: không tick "Tìm cả câu bị loại" thì như cũ; tick rồi gõ mã một câu lỗi thì thấy câu đó, có nhãn lý do, không có nút "+ Giỏ"; "Lấy đề gốc", ma trận, giỏ câu không bao giờ lấy câu lỗi.
- **TC-8.9** Phân quyền: học sinh gọi `adminReviewList`, `adminReviewMark` bị từ chối.
- **TC-8.10** Tương thích: `SERVER_COMPAT=1.0.0` và máy chủ 1.8.0: không có tab Soát câu, không có ô "Tìm cả câu bị loại", các tab khác bình thường. Sheet cũ chưa có `SoatCau`: danh sách chạy, lần ghi đầu tự tạo trang tính.
- **TC-8.11** (Q1) Học sinh báo lỗi câu trong bài đã nộp, đề đã cho xem đáp án → ghi `BaoLoiCau`, câu vào nhóm `BAO_LOI` với số em báo; báo câu của đề chưa cho xem đáp án hoặc câu không có trong bài của em → bị từ chối; báo lần thứ 11 trong ngày → bị từ chối; ghi chú có thẻ HTML hiện nguyên văn. `CHO_BAO_LOI = KHONG` → không có liên kết, action bị từ chối.
- **TC-8.12** Giao diện: ảnh 1280×800 và 390×844, sáng và tối, của tab Soát câu (mỗi nhóm có ít nhất một câu), khung Xem đầy đủ có nút Mở trong Sheet kho, và (Q1) hộp báo lỗi của học sinh. Không lỗi console.
- **TC-8.13 (khuyến nghị)** Chỉ mục kho giả 13 000 hàng (`v = 2`) dưới 2 MB; ghi số đo trước/sau.

## Kế hoạch kiểm thử
Node `tests/pha8.test.js` (TC-8.1 → 8.11, 8.13, dùng `tests/fixtures/kho-gia.js`, thêm hàng lỗi, hàng trùng, ghi chú; bộ đếm lần ghi kho). E2E `tests/pha8.e2e.js`: đăng nhập quản trị → tab Soát câu → lọc nhóm → Xem đầy đủ → Đã soát → câu ẩn; Ngân hàng tìm câu lỗi; học sinh nộp bài → báo lỗi. Chạy hai chế độ máy chủ (mới và `SERVER_COMPAT=1.0.0`). Chạy lại test cũ của Pha 2 (ngân hàng) vì chỉ mục đổi `v`.

## Rủi ro và cách giảm
- **Chỉ mục to hơn, chậm hơn** khi giữ `tom` cho mọi hàng: đo ở TC-8.13; nếu vượt 2 MB thì rút `tom` của hàng lỗi xuống 80 ký tự.
- **Đọc lời giải cả kho chậm:** chỉ đọc 2 cột khi mở nhóm `GHI_CHU`, chia lô, đệm 10 phút.
- **Báo nhầm "kết quả bất thường"** với câu thật sự khó: chỉ là danh sách gợi ý; ngưỡng 10 lượt; giáo viên bấm "Đã soát" là ẩn.
- **Lộ đáp án qua báo lỗi:** chỉ cho báo câu đã được xem đáp án; phản hồi không chứa thêm dữ liệu.
- **Học sinh báo lỗi tràn lan:** tối đa 10/ngày/em, tắt được bằng `CHO_BAO_LOI`.
- **Hàng kho bị chèn/xóa làm lệch số hàng:** số hàng lấy từ chỉ mục mới nhất; dấu soát gắn theo mã câu, không theo số hàng.

## Câu hỏi mở — đã chốt theo đề xuất ngày 04/12/2026 (giáo viên duyệt đặc tả)
- **Q1. Có làm nút "Báo lỗi câu này" cho học sinh không?** Đề xuất: **có**, mặc định bật, tối đa 10 lần/ngày/em.
- **Q2. Ngưỡng "kết quả bất thường"** (≥ 10 lượt; ≤ 15 % đúng hoặc ≥ 50 % chọn cùng phương án sai): đề xuất giữ, chỉnh sau khi có dữ liệu thật.
- **Q3. Ngưỡng nghi trùng** (giống ≥ 70 %, cùng bài, cùng phần, cùng đáp án): đề xuất giữ.
- **Q4. Người cộng tác** (đăng nhập bằng email trong `EMAIL_GIAO_VIEN`) có được đánh dấu soát không? Đề xuất: **có**, cột `nguoi` ghi email để biết ai soát.

## Việc giáo viên cần làm
Sau khi Pha 8 gộp vào `main`: sao lưu Sheet "web luyện đề"; dán **Code.gs 1.9.0**; chạy `setup` (tạo `SoatCau`, `BaoLoiCau`, thêm `TU_KHOA_CAN_SOAT`, `CHO_BAO_LOI` vào cuối `CaiDat`); Triển khai → Phiên bản mới; chạy `kiemTraSauTrienKhai`; vào Cài đặt → khung Dữ liệu thấy "Phiên bản máy chủ" **1.9.0**; vào tab Soát câu.

## Ước lượng: **M** (một pha, không chia pha con)
