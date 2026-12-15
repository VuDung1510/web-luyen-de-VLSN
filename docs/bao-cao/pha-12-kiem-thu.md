# Pha 12 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh hiện tại. Kiểm lần 1 trên `9e02a1d` (bản người làm). Kiểm lại trên `aeb6144`, gồm `902a206` "sửa sau soát code". Code.gs `1.13.0`.
Đối chiếu: `docs/spec/pha-12-chuoi-ngay.md` (mục "Quyết định đã chốt" Q1–Q8, TC-12.1 → TC-12.27), `docs/bao-cao/pha-12-soat.md`, `CLAUDE.md`.
Kịch bản viết theo đặc tả trước. Chỉ đọc code để tra tên action, tham số và tên cột. Không sửa code sản phẩm.

File kiểm thử thêm:
- `tests/pha12-kiem-thu.test.js`: máy chủ, 49 phép thử ca biên.
- `tests/pha12-kiem-thu.e2e.js`: giao diện, 66 kiểm tra. Thêm 8 kiểm tra với `SERVER_COMPAT=1.8.0`.

Ảnh chụp: `docs/bao-cao/anh/pha-12/kiem-thu/`.

> Ghi chú: trong lúc em kiểm, bản sửa sau soát (`902a206`) và các file kiểm thử của em đã được người khác commit. Em không commit, không push. Kết quả dưới đây là của bản `aeb6144`. Bản `9e02a1d` cũng đạt toàn bộ bộ kiểm thử của em, trừ 4 phép thử phải đổi theo luật mới sau soát (xem mục 4, N-K1).

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT.** Không có lỗi nghiêm trọng (K).
- Có **1 điểm nên sửa (N)**, thuộc về giấy tờ, không phải lỗi code. Bản sửa sau soát đổi 3 luật mà đặc tả vẫn ghi như cũ. Thầy chưa chốt các luật này:
  1. Đề luyện đúng dưới 1/3 số câu vẫn tính ngày học.
  2. Đếm "N ngày chưa học" tới hôm qua, không tính hôm nay.
  3. Em đã học lại thì không còn vào Cần nhắc vì lý do "vừa khép chuỗi".
- Có **8 góp ý nhỏ (G)**.
- Luật chuỗi chạy đúng ở mọi ca biên em thử:
  - Lỡ 2, 3, 4, 5 ngày khi có 0, 1, 2 thẻ (12 ca).
  - Khoảng lỡ có thứ Hai, hoặc nhiều thứ Hai.
  - Ngày nghỉ chung chồng lên ngày lỡ.
  - Thầy thêm ngày nghỉ đã qua: chuỗi chưa khép sống lại; chuỗi đã khép không mở lại.
  - Nộp lúc 23:59 và 00:01 giờ VN là hai ngày học.
- Bài không nghiêm túc không tính ngày học. Kiểm ở biên: 3/8 câu và 9/30 phút không tính; 4/8 câu và 10/30 phút thì tính.
- Hết lượt XP hoặc chạm trần XP vẫn tính ngày học. **Không trừ XP.**
- Tắt công tắc rồi bật lại: chuỗi vẫn đúng như đã tích lũy.
- Sheet cũ vẫn chạy: thiếu 7 cột, thiếu trang `LoiNhac`, thiếu trang `ThanhTich`, hoặc có ô hỏng.
- Lời nhắc an toàn:
  - Bỏ thẻ HTML. Chữ có dạng `&lt;img…&gt;` hiện thành chữ, không chạy.
  - Gửi tối đa 60 em một lần; 61 em thì báo lỗi.
  - Mỗi em một lời nhắc web mỗi ngày. Ranh giới ngày theo giờ VN.
  - Em không ẩn được lời nhắc của bạn.
  - Học sinh không gọi được 3 chức năng của giáo viên.

## 1. Bộ kiểm thử có sẵn (bản `aeb6144`)
| Lệnh | Kết quả |
|---|---|
| `node tests/pha12-kiem-thu.test.js` (mới) | 49/49 đạt |
| `node tests/pha12.test.js` | 24/24 đạt |
| `node tests/pha11.test.js` | 26/26 đạt |
| `node tests/pha10.test.js` | 25/25 đạt |
| `node tests/backend.test.js` | 13/13 đạt |
| `node tests/pha6-kiem-thu.test.js` | 106/106 đạt (có quét bí mật) |
| `node tests/pha5.test.js` (bảng màu, tương phản) | 11 đạt, 0 lỗi |
| `node tests/importer.test.js` | đạt |
| `tests/pha12.e2e.js` (dev-server `HS_MAU=20`) | 36/36 đạt |
| `tests/pha12.e2e.js`, `SERVER_COMPAT=1.8.0` | 4/4 đạt |
| `tests/pha12-kiem-thu.e2e.js` (mới, `HS_MAU=20`) | 66 đạt, 1 ghi nhận G (G-K1) |
| `tests/pha12-kiem-thu.e2e.js`, `SERVER_COMPAT=1.8.0` | 8/8 đạt |
| `tests/e2e.js` | đạt |

Mỗi e2e chạy trên một dev-server mới. Đã tắt các server sau khi chạy.
CSS Pha 12 không thêm mã màu mới: các dòng `+` trong `style.css` không có `#…` hay `rgb(…)`.

## 2. Bảng TC → kết quả
Ký hiệu bằng chứng: "KT" là `tests/pha12-kiem-thu.test.js`, "KTe" là `tests/pha12-kiem-thu.e2e.js`, "NL" là bộ của người làm (`tests/pha12.test.js` / `tests/pha12.e2e.js`).

| TC | Kết quả | Bằng chứng |
|---|---|---|
| TC-12.1 bài đầu tiên → chuỗi 1, `h`, 1 thẻ, `xp.chuoi.moi` | ĐẠT | NL TC-12.1; KT "D 23:59/00:01", "E 4/8 câu" |
| TC-12.2 bài thứ hai cùng ngày không đổi | ĐẠT | NL; KT "E lượt 3, 4" (lượt 4 không có dòng chuỗi), "E nộp lại cùng lượt" |
| TC-12.3 học 3 ngày → 3, kỷ lục 3 | ĐẠT | NL; KT "F công tắc tắt 3 ngày" |
| TC-12.4 lỡ 2 ngày → giữ, không dùng thẻ | ĐẠT | KT ma trận A: lỡ 2 × thẻ 0/1/2 |
| TC-12.5 lỡ 3 ngày, 1 thẻ → dùng thẻ, ghi `t` | ĐẠT | KT A "lỡ 3, 1 thẻ", "lỡ 3, 2 thẻ" (còn 1) |
| TC-12.6 lỡ 4 ngày, 1 thẻ → khép, `chuoiMat`, kỷ lục giữ | ĐẠT | KT A: lỡ 3/0 thẻ, 4/0, 4/1, 5/0, 5/1, 5/2 đều khép. `khep.ngay` = ngày lỡ thứ (3 + thẻ). Thẻ giữ nguyên, không ghi `t`. Lỡ 4 ngày với 2 thẻ thì giữ (Q1). |
| TC-12.7 phát thẻ thứ Hai, tối đa 2 | ĐẠT | KT B: học thứ Sáu, lỡ T7 → T3 (qua thứ Hai), học thứ Tư → dùng 2 thẻ, giữ chuỗi. `tuanThe` cũ 2 và 5 tuần → 2 thẻ. Lỡ 10 ngày qua 2 thứ Hai → khép đúng ngày. 01:00 thứ Hai VN (UTC vẫn Chủ nhật) đã phát thẻ. |
| TC-12.8 ngày nghỉ chung; giá trị sai bị bỏ qua | ĐẠT | KT C: nghỉ chồng ngày lỡ → giữ, không dùng thẻ. Nghỉ chồng một phần → khép đúng ngày lỡ thật thứ 3. Học đúng ngày nghỉ → +1, ô `h`. Thêm ngày nghỉ đã qua → chuỗi chưa khép sống lại, chuỗi đã ghi `chuoiMat` không mở. Lưu giá trị sai → "Không hiểu". `31/02`, `32/1`, `1/13`, khoảng ngược, khoảng quá dài bị bỏ. |
| TC-12.9 không nghiêm túc / lượt 3 / hết lượt / trần | ĐẠT | KT E: 3/8 câu và 9/30 phút không tính; 4/8 và 10/30 phút tính. Lượt 3 là bài đầu ngày → tính. Chạm trần 250 trước bài đầu → tính. |
| TC-12.10 chỉ ghi chú Sổ tay không tính | ĐẠT | NL TC-12.10 |
| TC-12.11 ranh giới giờ VN | ĐẠT | KT D: bài thật nộp 23:59 → ngày 1; 23:59:30 `homNay` true; 00:00 `homNay` false; nộp 00:01 → chuỗi 2. Bài bắt đầu 23:50, nộp 00:05 → tính ngày nộp. |
| TC-12.12 trạng thái đọc; không ghi Sheet | ĐẠT | KT A (12 ca: `chay`/`cuoi`/`khep`, `theCon`, `khep.so/ngay`). KT K: `bootstrap`/`xpMe`/`adminCanNhac`/`adminHocSinhChuoi` với `tuanThe` cũ → 0 lần ghi `ThanhTich`. |
| TC-12.13 lịch 28 ô; `lichHoc` 42 ngày | ĐẠT | KT K: 50 ngày học → giữ đúng 42. Ô đầu là thứ Hai. Hôm nay chưa học là `f`. `thangNay` đúng. |
| TC-12.14 công tắc tắt rồi bật | ĐẠT | KT F: tắt 3 ngày, học 3 ngày → bật lên thấy chuỗi 3, lịch 3 ô `h`. Lúc tắt: `xp` không có `chuoi`/`nhac`; `nhacDaXem` lỗi. Lời nhắc WEB gửi lúc bật, tắt thì ẩn, bật lại thì hiện. Lời nhắc CHEP không bao giờ hiện cho em. |
| TC-12.15 Sheet cũ 10 cột | ĐẠT | NL; KT G: `ThanhTich` 10 cột nhiều em; không có trang `ThanhTich`; không có trang `LoiNhac` (bootstrap `nhac = null`, `adminNhac` tự tạo trang); ô `chuoiMat`/`tuanThe`/`theGiu` hỏng. |
| TC-12.16 `adminCanNhac` | ĐẠT (xem N-K1) | KT H: VANG biên, nghỉ chung không đếm; ngưỡng sai (`abc`, `1`, `15`, `-3`, `2.5`, `1e1`) → mặc định; 2 và 14 dùng được; XP 49 có, 50 không; `THANH_TICH_TU` = thứ Hai tuần trước thì xét, thứ Ba thì không; `NHAC_XP_TUAN=0` tắt tiêu chí; KHEP 5 có, 4 không; khép quá 7 ngày không; lớp `""` = tất cả, lớp lạ rỗng; không PIN/email. KT J: quyền. |
| TC-12.17 `adminNhac` | ĐẠT | KT I: 60 em được (id lạ vào `boQua`), 61 em lỗi, id trùng tính một; `<script>`, `<img onerror>`, `< >` lẻ bị bỏ; `{ten}` thay mọi chỗ; ≤ 300 ký tự sau khi thay tên; nội dung chỉ có thẻ → "trống"; kênh lạ lỗi; WEB hai lần một ngày → `boQua`; CHEP rồi WEB cùng ngày → WEB vẫn gửi; 23:58 rồi 00:01 → gửi được (ngày mới). |
| TC-12.18 `nhac` / `nhacDaXem` | ĐẠT | KT J: id lời nhắc của bạn → "Không tìm thấy", không ghi, lời nhắc của bạn còn nguyên; id rỗng hoặc object → lỗi; bấm × hai lần không đổi giờ; 6 ngày 23 giờ còn hiện, 7 ngày 1 phút hết. Giáo viên gọi `nhacDaXem` → lỗi. |
| TC-12.19 `lichHoc` hỏng JSON | ĐẠT | NL TC-12.19; KT G |
| TC-12.20 viên 🔥, ô không cao thêm | ĐẠT | KTe: 5 trạng thái (chua/365 ngày đã học/12 chưa học/`cuoi` 1234/khép) × 390 và 1280. Ô cao 92,3 px có viên và không viên. Viên nằm trong ô, không tràn ngang. Lớp `off`/`warn` đúng. Ảnh `mb-vien-*.png`, `pc-vien-*.png`. |
| TC-12.21 dòng chuỗi ở kết quả | ĐẠT | NL e2e ("Ngày học đầu tiên", "Chuỗi 10 ngày học!", bài thứ hai không có) |
| TC-12.22 ô "đã khép" một lần; lời nhắc tối đa một ô | ĐẠT (G-K1) | NL e2e. KTe: lời nhắc 300 ký tự chỉ một ô; nút "Bắt đầu làm bài" ở 1116 px (≤ một lần cuộn); nút × 36×36 px có nhãn. Máy dùng chung: xem G-K1. |
| TC-12.23 tab Chuỗi ngày | ĐẠT | NL e2e. KTe 1280×800, 390 tối, 1280 tối: 28 ô, có "Cách giữ chuỗi", không có "xếp hạng", không tràn. |
| TC-12.24 quản trị Cần nhắc, gửi, chép | ĐẠT | NL e2e. KTe: "Ẩn em đã nhắc trong 3 ngày" ẩn đúng (5 → 4); "Chép danh sách" chỉ có tên + lớp + lý do, không mã HS; 390 px trang không tràn, bảng cuộn trong khung. |
| TC-12.25 Cài đặt | ĐẠT | NL e2e. KTe: `NHAC_SAU_NGAY = 99` → giao diện chặn "nhập số nguyên từ 2 đến 14". |
| TC-12.26 tắt công tắc / máy chủ cũ | ĐẠT | NL e2e. KTe: máy chủ 1.8.0 ở 390 và 1280 → không viên, không tab, không khung Cần nhắc, không ô ngày nghỉ (ảnh `cu-*.png`). Tắt công tắc ở 1280: không viên, không ô; `nhacDaXem` lỗi. |
| TC-12.27 chế độ tối | ĐẠT | NL e2e (tương phản 4 màn học sinh). KTe: nhãn lý do Cần nhắc ở chế độ tối có tương phản 8,8–11,2. Ảnh `mb-toi-*.png`, `pc-toi-*.png`. `pha5.test.js` đạt. Không có mã màu mới. |

## 3. Kiểm thử khám phá: ghi nhận thêm
- **Đề thi bấm bừa vẫn là ngày học.** Đủ nửa số câu, đủ 1/3 thời gian, đúng 0 câu → tính (KT E). Đúng chữ đặc tả §1. Sau N-1 của soát, đề luyện cũng vậy. Cách "giữ chuỗi không học thật": mở đề nhanh 10 phút, bấm bừa đủ nửa số câu, chờ khoảng 4 phút. Không nhận XP, nhưng vẫn giữ chuỗi. Nên hỏi agent khách hàng và thầy.
- **Lọc HTML ăn cả chữ thường.** `1<2 >` thành `1`. Câu như "điểm < 5 thì làm lại, > 7 là tốt" sẽ mất một đoạn (G-K3).
- **Lưu cài đặt ngưỡng sai qua API.** Gọi thẳng API, không qua giao diện, thì máy chủ vẫn lưu `NHAC_SAU_NGAY=99`, nhưng chạy với mặc định 3. Giao diện đã chặn, nên chấp nhận được.

## 4. Bảng phát hiện
Không có K.

| Mã | Mức | Chỗ | Mô tả và cách tái hiện | Đề xuất |
|---|---|---|---|---|
| N-K1 | N (quy trình) | `apps-script/Code.gs` `canNhacList_` (VANG: `chuoiLo_(cuoi, today, …)`; KHEP: chỉ `stt.khep`), `xpForPractice_` (`hoc`); `docs/spec/pha-12-chuoi-ngay.md` §1, §5, TC-12.16 | Bản `902a206` đổi 3 luật theo soát (N-1, G-4, G-5): (1) đề luyện đúng < 1/3 vẫn là ngày học; (2) "N ngày chưa học" đếm tới hôm qua (học 6 ngày trước → "5 ngày", đặc tả TC-12.16 ghi 6); (3) em đã học lại thì bỏ lý do KHEP. Soát ghi rõ G-4, G-5 là "hỏi thầy". Đặc tả và QUYET-DINH chưa ghi các thay đổi này (CLAUDE.md mục 2). Kịch bản KT của em đã theo luật mới; bản `9e02a1d` cho kết quả theo luật cũ. | Đưa 3 điểm vào báo cáo pha cho thầy chốt. Ghi vào Google Doc, cập nhật §1, §5, TC-12.16 trong đặc tả. |
| G-K1 | G | `assets/js/app.js` `stNoteHtml` (`stKhepKey = 'ld_st_khep'`) | Máy dùng chung (phòng máy): em A bấm × ô "Chuỗi 9 ngày đã khép lại", đăng xuất. Em B có chuỗi 6 khép **cùng ngày** đăng nhập thì **không thấy** ô của mình. Khóa localStorage không gắn mã em. Đúng chữ đặc tả §7.3. Ảnh `mb-may-chung-em-B.png`. | Khóa theo em: `ld_st_khep_<mã HS>`. |
| G-K2 | G | `assets/js/app.js` `stPillHtml` | Viên "ngày cuối" ghi "🔥 9 · học hôm nay", đặc tả ghi "… học hôm nay để giữ". Ở 390 px với số lớn (1234), tên cấp của nhân vật bị cắt còn "C…". Ô không cao thêm. Ảnh `mb-vien-cuoi-so-lon.png`. | Chấp nhận (chữ đủ nghĩa nhờ `title`/`aria-label`). Có thể bỏ chữ "· học hôm nay" khi màn hẹp. |
| G-K3 | G | `Code.gs` `apiAdminNhac_` (`replace(/<[^>]*>/g,'')`) | `1<2 >` → `1`. Lời nhắc có dấu so sánh mất chữ. Giao diện đã `esc()` khi hiện, nên chỉ cần bỏ thẻ thật. | Chỉ bỏ `<` khi theo sau là chữ cái hoặc `/` (`/<\/?[a-z][^>]*>/gi`); hoặc giữ nguyên và ghi chú cho thầy "không dùng dấu < >". |
| G-K4 | G | `assets/js/admin.js` `cnXem` (`new Date().toLocaleDateString('sv-SE')`) | Ô "hôm nay" trong hộp xem nhanh lấy theo giờ máy thầy, không theo giờ VN của máy chủ. Lệch khi máy thầy đặt múi giờ khác. | Dùng ô `f` đầu tiên của máy chủ, hoặc tính theo UTC+7. |
| G-K5 | G | `assets/js/admin.js` `cnNhac` (toast WEB) | Toast ghi "bỏ qua N em (đã nhắc hôm nay)" cho mọi lý do `boQua`, kể cả "Không tìm thấy học sinh". Hiếm (em bị xóa giữa chừng). | Ghi theo `boQua[].lyDo`. |
| G-K6 | G | `Code.gs` `APP_VERSION` | Code.gs đổi sau soát (`902a206`) nhưng vẫn `1.13.0`. Chưa triển khai (đợt A) nên không hại, nhưng trái CLAUDE.md mục 6. | Tăng `1.13.1`. Kiểm thử chỉ đòi `^1\.13\.`. |
| G-K7 | G | `Code.gs` `canNhacDem_` (đệm 10 phút) | Gửi nhắc xong, ô thống kê "⚠️ Cần nhắc" ở Tổng quan vẫn số cũ tới 10 phút. Bảng bên dưới đã đúng. | Chấp nhận, hoặc xóa đệm `canNhacDem` khi `adminNhac`/lưu cài đặt. |
| G-K8 | G (để khách hàng chấm) | Luật §1 | Đề thi hoặc đề nhanh bấm bừa đủ nửa số câu và 1/3 thời gian vẫn giữ chuỗi (mục 3). | Hỏi thầy có muốn thêm "đúng ≥ 1/3" cho cả hai loại đề, hoặc chấp nhận vì không có XP. |

## 5. Kết luận
**ĐẠT.** Tất cả TC-12.1 → TC-12.27 đạt trên bản `aeb6144`, kể cả các ca biên thầy quan tâm: lỡ ngày, thẻ, ngày nghỉ, giờ VN, công tắc, Sheet cũ, quyền, lời nhắc độc hại. Không hồi quy Pha 5, 6, 10, 11.
Trước khi gộp, nên đưa N-K1 (3 luật đổi sau soát) vào báo cáo pha để thầy chốt và ghi vào đặc tả. Các G làm sau, hoặc ghi lý do giữ nguyên. G-K1 và G-K6 sửa nhanh.

## Đã sửa sau kiểm thử (10/12/2026, Code.gs 1.13.1)

| Mã | Đã sửa |
|----|--------|
| N-K1 | Đặc tả §1, §5, TC-12.9, TC-12.16 ghi 3 luật đổi sau soát, đánh dấu "chờ thầy chốt"; đưa vào báo cáo Pha 12 |
| G-K1 | Khóa ẩn ô "chuỗi đã khép" gắn mã học sinh (`ld_st_khep_<mã>`) — máy dùng chung không ẩn ô của bạn khác |
| G-K2 | Viên ngày cuối ghi đủ "học hôm nay để giữ"; màn ≤ 480 px bỏ "để giữ" để tên cấp không bị cắt |
| G-K3 | Chỉ bỏ thẻ HTML; "1<2 >" giữ nguyên (giao diện luôn thoát ký tự) |
| G-K5 | Thông báo sau khi gửi nêu đúng lý do bỏ qua của từng nhóm |
| G-K6 | `APP_VERSION` 1.13.1, VIEC-GIAO-VIEN cập nhật |
| G-K7 | Gửi nhắc trên web thì xóa đệm số "Cần nhắc" ở Tổng quan |

Để lại: G-K4 (hộp xem nhanh lấy "hôm nay" theo giờ máy thầy — chỉ lệch khi máy thầy sai múi giờ), G-K8 (bấm bừa giữ chuỗi — để khách hàng chấm và hỏi thầy, cùng G-1 của soát).

Chạy lại: pha12 24, pha12-kiem-thu 49, pha6 10, pha11 26, pha10 25, pha6-kiem-thu 106, backend 13, cache 17; e2e pha12 36 + compat 4, pha12-kiem-thu 66 + compat 8, pha11 đều ĐẠT.
