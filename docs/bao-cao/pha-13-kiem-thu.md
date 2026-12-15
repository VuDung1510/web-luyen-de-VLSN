# Pha 13 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh `claude/epic-davinci-zozcvu`, commit `b67a12f`. Bản này gồm phần "Đã sửa sau soát" (G-1 → G-12) và các quyết định thầy chốt ngày 11/12/2026. Code.gs `1.14.0`.
Đối chiếu: `docs/spec/pha-13-nhom-hoc.md` (Q1–Q8, TC-13.1 → TC-13.26), `docs/bao-cao/pha-13-soat.md`, `docs/QUYET-DINH.md` (11/12/2026: ô có viền nổi, "Gần đây" bỏ dòng "đã học hôm nay", tối đa 5 dòng), `CLAUDE.md`.
Em viết kịch bản theo đặc tả trước. Em chỉ đọc code để tra tên lệnh, tham số và tên cột. Em không sửa code sản phẩm, không commit.

File kiểm thử thêm:
- `tests/pha13-kiem-thu.test.js`: máy chủ, 51 ca biên (49 đạt, 2 ghi nhận lệch đặc tả).
- `tests/pha13-kiem-thu.e2e.js`: giao diện, 40 kiểm tra. Thêm 10 kiểm tra với `SERVER_COMPAT=1.8.0`.

Ảnh chụp (jpg): `docs/bao-cao/anh/pha-13/kiem-thu/`.

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT có điều kiện.** Không có lỗi nghiêm trọng (K).
- **Riêng tư đạt.** Em cho một bạn có XP rất lớn, chuỗi 57 ngày, email, bài làm sai. Em A không thấy những thứ đó ở thẻ Nhóm, trang chủ, trang kết quả, hay trong dữ liệu máy chủ gửi về. Em A chỉ thấy tên gọi (không có họ), nhân vật, cấp, "đã học / chưa học", số đóng góp.
- Các luật chính chạy đúng ở ca biên:
  - Lửa nhóm cần ⌈n/2⌉ bạn (2 bạn → 1; 3 và 4 bạn → 2). Lỡ 2 ngày vẫn giữ, ngày thứ 3 tắt. Ngày nghỉ chung không tính là lỡ. Bạn rời hay vào giữa chừng không làm đổi các ngày cũ.
  - Mục tiêu tuần: mức đúng cho 3 loại × 2/3/4 bạn. Sang tuần lúc 00:01 thứ Hai (giờ VN) thì về 0.
  - Thưởng +30: chỉ bạn có góp đúng loại mục tiêu. Nằm ngoài trần XP ngày. Không nhận 2 lần, kể cả khi đổi sang nhóm khác. Nhận được tới hết tuần sau.
  - Cổ vũ: 3 lượt/ngày, 1 lượt/bạn, chỉ bạn cùng nhóm, không có ô gõ chữ. Trang chủ gộp tên các bạn.
  - Mã mời: chỉ cùng lớp; em bị khóa vẫn giữ chỗ; sai 10 lần thì khóa.
  - Rời/đổi nhóm 1 lần/tuần. Thầy chuyển em thì không tính.
  - Học sinh gọi 5 lệnh của thầy đều bị chặn.
- Có **1 điểm nên sửa (N)**:
  - **N-KT1.** Thứ Hai, một bạn chăm học ở nhóm khác chuyển sang. Nhóm mới có thể được tính là **"đạt" mục tiêu tuần trước**, dù tuần trước nhóm chưa đạt. Các bạn cũ nhận +30 XP cho một tuần mình không làm đủ.
- Có **4 góp ý nhỏ (G)**. Xem bảng ở mục 4.

## 1. Bộ kiểm thử đã chạy (bản `b67a12f`)
| Lệnh | Kết quả |
|---|---|
| `node tests/pha13-kiem-thu.test.js` (mới) | 49 đạt, 2 ghi nhận (N-KT1, G-KT1), 0 hỏng |
| `node tests/pha13.test.js` | 22/22 đạt |
| `tests/pha13-kiem-thu.e2e.js` (mới, dev-server `HS_MAU=20`) | 40/40 đạt |
| `tests/pha13-kiem-thu.e2e.js`, `SERVER_COMPAT=1.8.0` | 10/10 đạt |
| `tests/pha13.e2e.js` (`HS_MAU=20`) | 44/44 đạt |
| `tests/pha13.e2e.js`, `SERVER_COMPAT=1.8.0` | 2/2 đạt |
| `tests/pha12.e2e.js` | 36/36 đạt |
| `tests/e2e.js` | đạt |
| `pha12-kiem-thu` 49, `pha12` 24, `pha11` 26, `pha10` 25, `backend` 13, `cache` 17, `pha6-kiem-thu` 106 (có quét bí mật), `pha6b-kiem-thu` 97, `pha5` 11, `importer`, các bộ Pha 1–9 khác | đạt |
| `pha5-kiem-thu` | 24/27 — lỗi có sẵn từ trước, như soát đã ghi (TC-5.1, TC-5.5, giao diện in) |
| `pha8-kiem-thu` | 26/27 — lỗi có sẵn từ trước |
| `docx.test.js`, `pha3-kiem-thu`, `pha6b-hinh-kiem-thu` | không chạy: cần `LIBS_DIR` (jszip, xlsx, katex). Không liên quan Pha 13 |

Mỗi e2e chạy trên một dev-server mới, cổng riêng (8901–8907). Em đã tắt các server sau khi chạy.

## 2. Bảng TC → kết quả
"KT" = `tests/pha13-kiem-thu.test.js`, "KTe" = `tests/pha13-kiem-thu.e2e.js`, "NL" = bộ của người làm.

| TC | Kết quả | Bằng chứng |
|---|---|---|
| TC-13.1 tạo nhóm | ĐẠT | NL; KT D1 (40 em xếp + 1 em lập: mã 6 ký tự, không có 0/O/1/I/L, không trùng), E3 (tên dùng lại được sau khi nhóm tự xóa) |
| TC-13.2 vào bằng mã | ĐẠT | KT D2 (mã có khoảng trắng, gạch, chữ thường vẫn nhận), D3, D4 (sai 9 lần rồi đúng → vào; sai 10 lần → khóa cả mã đúng; hết 1 giờ → mở), D5 (đổi mã: mã cũ hết dùng), A9 (đủ 4 kể cả em bị khóa); KTe: bạn 12A2 → "lớp khác" |
| TC-13.3 rời / đổi | ĐẠT | KT E1 (rời → lập nhóm mới → rời lần 2 lỗi; Chủ nhật 23:59 vẫn lỗi; thứ Hai 00:01 được), E2 (thầy chuyển không tính), E3; KTe: hỏi lại trước khi rời, Hủy thì ở lại, vào lại thì ghi "Tuần này em đã đổi nhóm" |
| TC-13.4 lửa nhóm | ĐẠT | KT A1 (n = 2, 3, 4, từng k), A2 (lỡ 1, lỡ 2 "ngày cuối", lỡ 3 tắt, kỷ lục giữ, học lại → 1), A3 (3 ngày nghỉ + 2 ngày lỡ → giữ), A6 (nhóm 1 bạn), A7 (bài không nghiêm túc không tính), A8 (tắt công tắc 2 ngày rồi bật lại → tính đủ) |
| TC-13.5 đổi thành viên | ĐẠT | KT A4 (bạn rời: hôm nay tính theo nhóm 2 bạn), A5 (bạn mới học các ngày trước không lấp được ngày lỡ cũ) |
| TC-13.6 mục tiêu tuần | ĐẠT (G-KT1) | KT B1 (9 mức), B2, B4 (nửa đêm Chủ nhật), B11 (ngày một lần/ngày, bài chỉ bài nghiêm túc, đếm cả khi chưa có nhóm rồi mang theo) |
| TC-13.7 thưởng tuần | ĐẠT (N-KT1, G-KT2) | KT B5 (góp sai loại → không), B6 (hết tuần sau → hết hạn; 2 tuần → 2 lần), B7 (đã chạm trần vẫn +30 khi nộp bài), B8 (không nhận lần 2, kể cả "nhảy nhóm"), B9, B10 (`NHOM_XP_TUAN` 45 / 0) |
| TC-13.8 cổ vũ | ĐẠT | KT C1 (23:59 hết lượt, 00:01 có lại), C2 (khác nhóm, mã lạ, bạn bị khóa → lỗi; chữ tự do bị bỏ, chỉ lưu mã câu), C3 (gộp 3 tên, câu mới nhất, × chỉ ẩn của em), C4 (đổi nhóm không được thêm lượt), C5 |
| TC-13.9 riêng tư | ĐẠT | KT H1 (quét 8 response), H2; KTe: DOM 390 px không có XP, chuỗi, họ tên, PIN của bạn |
| TC-13.10 giáo viên | ĐẠT | KT F1 (5 lệnh), F2 (chia 2…40 em: mọi nhóm 2–4), F3 (xếp bỏ em đã có nhóm, em bị khóa), F4 |
| TC-13.11 công tắc, Sheet cũ | ĐẠT | KT G1 (7 lệnh báo tắt, bộ đếm vẫn chạy, bật lại nhận thưởng), G2, G3 (`NHOM_TU_LAP` tắt: nhóm sẵn có vẫn dùng được), I1 (ô JSON hỏng) |
| TC-13.12 một lần ghi | ĐẠT | NL |
| TC-13.20 trang chủ | ĐẠT | KTe: ô cổ vũ gộp 3 tên, chỉ tên gọi, một ô; nút làm bài ở 985 px (trong một lần cuộn); × rồi tải lại không hiện; chưa có nhóm thì không có gì |
| TC-13.21–13.23 thẻ Nhóm, cổ vũ | ĐẠT | KTe: 3 ô có viền nổi (390 và 1280 tối), "Gần đây" đúng 5 dòng khi có 6 sự kiện, không có "đã học hôm nay", nút cổ vũ ≥ 44 px, không có ô gõ chữ; tương phản 12,9 (tối) và 16,2 (sáng) |
| TC-13.24 trang kết quả | ĐẠT | KTe: có dòng nhóm, không có XP/họ tên bạn; chưa có nhóm hoặc tắt công tắc thì không có dòng |
| TC-13.25 giáo viên | ĐẠT | NL; KTe: 390 px không tràn, thấy họ tên (thầy thấy tất cả), không có PIN |
| TC-13.26 máy chủ cũ | ĐẠT | KTe compat: 390 và 1280 tối không có tab, gõ thẳng địa chỉ không lỗi, kết quả không có dòng nhóm |

## 3. Kiểm thử khám phá
- **Mức mục tiêu khi nhóm 4 bạn có thể vẫn là "9 ngày học".** Ảnh `03-mb-nhom-4-ban.jpg`: nhóm có 4 bạn, ô ghi "2/9". Lý do: nhóm đã có tiến độ trước khi bạn thứ 3, thứ 4 vào, nên mức giữ theo 3 bạn. Đúng đặc tả §3, nhưng học sinh có thể thắc mắc.
- **Cấp của bạn cho biết đại khái XP** (ảnh: "An · Cấp 10"). Đặc tả Q5 cho phép thấy cấp, nên không tính là lỗi.

## 4. Bảng phát hiện
Không có K.

| Mã | Mức | Chỗ | Mô tả | Cách tái hiện | Đề xuất |
|---|---|---|---|---|---|
| N-KT1 | N | `apps-script/Code.gs:6436` (`nhomNhan_` xét cả tuần trước), `6412` (`nhomDat_`), `6387` (mức mặc định theo số bạn **hiện tại**); `6370` (`nhomChot_` chỉ chốt "đạt" tuần trước khi đúng là đã đạt) | Thứ Hai, em A (tuần trước học 7 ngày ở nhóm X) vào nhóm Y. Tuần trước Y chỉ được 2/6. Máy cộng số tuần trước của A vào Y: 9/9 → Y "đạt" tuần trước. Hai bạn cũ của Y được +30 XP cho tuần mình không đạt. Một em chăm có thể "tặng" XP cho nhóm mới mỗi thứ Hai. | KT B12 (`tests/pha13-kiem-thu.test.js:466`): in ra "GHI NHẬN N-KT1 … tuanTruoc: true". | Tuần trước chỉ xét "đạt" đã chốt (`mucTieu.dat`), hoặc chỉ tính bạn đã ở nhóm từ trước thứ Hai. Khi em vào nhóm, chốt luôn "chưa đạt" cho tuần trước. Thêm ca vào TC-13.7. |
| G-KT1 | G | `Code.gs:6727` (`apiNhomMucTieu_`: `cur.chon ? cur.n : mems.length`) | Nhóm 3 bạn đã có tiến độ, bạn thứ 4 vào, mức giữ 9 (đúng). Gọi `nhomMucTieu` với **đúng loại đang có** thì mức nhảy lên 12. Giao diện ẩn nút khi tiến độ > 0 và bỏ qua nút đang chọn, nên chỉ gặp khi gọi thẳng API. | KT B3 (`:290`). | Khi `cur.loai === loai` thì không ghi gì, trả về luôn. |
| G-KT2 | G (hỏi thầy) | `Code.gs:6433` (`nhomNhan_`: em không còn ở nhóm thì không xét) | Nhóm đạt mục tiêu. Bạn C có góp nhưng rời nhóm trước khi mở web thì mất +30. Đặc tả §3 ghi "mỗi bạn có đóng góp ≥ 1 được +30", và "bạn rời… không làm mất đạt" (cho người ở lại). | KT B9b (`:419`). | Hỏi thầy. Nếu muốn giữ: lúc em rời, chốt "đạt" rồi trả thưởng ngay cho em nếu em có góp. |
| G-KT3 | G | `Code.gs:6775` (`nhomTomGv_` chỉ liệt kê em đang hoạt động) | Em bị khóa vẫn giữ chỗ trong nhóm (đúng QUYET-DINH). Nhưng thẻ nhóm của thầy ghi "3 bạn" và không hiện em bị khóa. Thầy thêm em thứ 4 sẽ gặp báo lỗi "còn 1 em đang bị khóa…" mà không thấy em đó ở đâu. | Đọc mã; KT A9 cho thấy nhóm "3 bạn" mà không vào thêm được. | Hiện em bị khóa trong thẻ nhóm của thầy (mờ, ghi "đã khóa"). |
| G-KT4 | G (công cụ thử) | `tests/gas-shim.js:130` | Đệm giả tính hạn theo giờ thật, không theo đồng hồ tua. Vì vậy phép thử "sau 1 giờ mở lại" (D4) phải cho đệm hết hạn bằng tay. | — | Cho `cacheGet` dùng `Date.now() + env.clockOffset`. |

## 5. Kết luận
**ĐẠT có điều kiện.** Đặc tả Q1–Q8, các ca TC-13.x, và quyết định ngày 11/12/2026 (ô có viền nổi, "Gần đây" ≤ 5 dòng, không có "đã học hôm nay") đều đạt. Riêng tư đạt ở cả máy chủ và màn hình. Không hồi quy Pha 10, 11, 12.
Trước khi gộp, nên sửa **N-KT1** (vài dòng ở `nhomNhan_`/`nhomDat_`, tăng `APP_VERSION` 1.14.1) hoặc đưa vào báo cáo pha để thầy quyết. G-KT1 sửa nhanh. G-KT2 cần hỏi thầy.

## Đã sửa sau kiểm thử (11/12/2026, Code.gs 1.14.1)

| Mã | Đã sửa thế nào | Phép thử |
|---|---|---|
| N-KT1 | Mỗi khi đổi thành viên, máy "khép" mục tiêu tuần trước của nhóm, trừ khi nhóm đã đạt. Từ đó tuần trước không còn được tính lại theo bạn mới, nên bạn chuyển sang mang số tuần trước theo cũng không làm nhóm mới "đạt" lùi. Nếu nhóm cũ của bạn đó đã đủ mức thì "đạt" được chốt trước khi bạn rời đi. | B12 (đổi từ ghi nhận sang bắt buộc đạt; hỏng trên b67a12f) |
| G-KT1 | Chọn lại đúng loại đang có thì máy không ghi gì, mức giữ nguyên. | B3 (đổi sang bắt buộc đạt; hỏng trên b67a12f) |
| G-KT3 | Thẻ nhóm ở trang quản trị ghi thêm "+ N em bị khóa giữ chỗ". | đọc mã |
| G-KT2 | Chưa sửa. Cần thầy quyết: bạn có góp nhưng rời nhóm trước khi mở web thì có được +30 không. | B9b |
| G-KT4 | Công cụ thử, không ảnh hưởng sản phẩm. | — |

Chạy lại: pha13-kiem-thu 49/49 ca đạt, e2e kiểm thử 40/40 (cả chế độ tương thích), pha13 22/22, pha13 e2e 44/44, pha12 e2e, e2e.js và các bộ cũ đều đạt.
