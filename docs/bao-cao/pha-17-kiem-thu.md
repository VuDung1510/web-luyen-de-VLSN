# Pha 17 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh `claude/epic-davinci-zozcvu`, commit `3a76677` (Code.gs **1.18.0**, giao diện Pha 17).
Trong lúc em kiểm, người làm đang sửa theo soát code trên cây làm việc (Code.gs **1.18.1**, chưa commit). Em chạy bộ máy chủ trên **cả hai bản** (mục 1) và chạy lại e2e trên bản 1.18.1 dở.
Đối chiếu: `docs/spec/pha-17-thuong-diem-cao.md` (Q1–Q9 thầy duyệt 20/12/2026, mục 1–8, "Kiểm thử"), `docs/QUYET-DINH.md` mục 4 (Pha 17), `CLAUDE.md`.
Em tự viết ca từ đặc tả, không chép ca của `tests/pha17.test.js`. Em tập trung vào ca biên, ca khó và ca của học sinh thật. Em chỉ đọc code để tra tên lệnh và tên cột. Em không sửa code sản phẩm, không commit.

File kiểm thử thêm:
- `tests/pha17-kiem-thu.test.js`: máy chủ, 35 ca (mã K-…). Ca "GHI NHẬN" in lỗi tìm thấy nhưng không làm hỏng bộ test. Chạy bản khác: `CODE_PATH=<Code.gs> node tests/pha17-kiem-thu.test.js`.
- `tests/pha17-kiem-thu.e2e.js`: giao diện như học sinh thật, 47 kiểm tra (mã G-…). Cần dev-server mới, và nếu muốn thì thêm máy chủ cũ:
  `PORT=8897 HS_MAU=8 node tests/dev-server.js`, `PORT=8896 SERVER_COMPAT=1.8.0 node tests/dev-server.js`, rồi
  `PORT=8897 COMPAT_PORT=8896 ADMIN_PW=<mật khẩu in ở log> node tests/pha17-kiem-thu.e2e.js [thư mục ảnh]`. PIN lấy từ `/__hs` lúc chạy.

Ảnh chụp: `anh/pha-17/kiem-thu/kt17-*.jpg` (390 px; Kết quả của thầy ở 1280 px; một ảnh chế độ tối).

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT.** Không có lỗi Nặng. Ở bản 1.18.0 có **1 lỗi Vừa** (K-1) và **1 lỗi Nhẹ** (K-4). Cả hai đã được sửa trên bản 1.18.1 người làm đang làm; em đã chạy lại và thấy hết lỗi.
  Còn **2 điểm thầy cần quyết** (K-2, K-3). Đặc tả chưa nói tới hai trường hợp này. Đây không phải lỗi code.
- Các luật chính chạy đúng ở ca biên:
  - Đề Kiểm tra **19 câu** không có thưởng và không làm mốc. Đề **20 câu** thì có (Q1).
  - **Lượt 2** không thưởng, kể cả khi lượt 1 bị loại vì làm quá nhanh. Lượt 2 được 10 điểm cũng không thành Đỉnh và không nâng "điểm tốt nhất cũ" (Q2, Q8).
  - **Rời trang đúng 2 lần** vẫn được thưởng. **Đúng 3 lần** thì không có cả Bứt phá lẫn Đỉnh, và thầy thấy bài đó ở dòng "không xét".
    Bài bị loại vẫn tính vào điểm tốt nhất cũ, nên em không "hạ mốc" được (Q9).
  - Bài không nghiêm túc bị loại: bỏ trống 11/20 câu, hoặc làm 9,9 phút của đề 30 phút. Làm **đúng 10/30 phút** thì vẫn được.
  - **Nộp sau lúc bảng mở** (thầy bấm Đóng sớm, em nộp muộn): không Bứt phá, không Đỉnh.
  - Mốc điểm Đỉnh: **8,5 thì đạt, 8,25 thì không** (đề 40 câu). Hết hạn đúng lúc bảng mở + 7 ngày. Lúc giờ đóng + 31 phút chưa xét, đến + 32 phút mới xét.
  - Bứt phá: **6,25 → 7,25 (đúng +1) thì có, 7,25 → 8,0 (+0,75) thì không**. Thầy đổi mốc thành "0,5" (gõ dấu phẩy) thì máy dùng mốc mới.
  - Chỉ tính lượt đầu của đề Kiểm tra từ 20 câu. Luyện tập, Thi đua, Kiểm tra 19 câu và lượt 2 (dù 10 điểm) đều không thành mốc.
  - Túi thẻ: 1 → 2 → 3 → đầy (giữ 3, báo "túi thẻ đầy"). Sang tuần mới, phát thẻ không kéo 3 về 2, và hai tuần liền cũng không lên 4.
  - Mở đủ **8 nền theo đúng thứ tự**. Bứt phá **lần 9** chỉ còn thẻ, vẫn ghi dòng Bứt phá. Giao diện ghi "8/8 · Em đã mở đủ 8 nền tên".
  - Nền chưa mở, tên nền bịa, `__proto__`, `<b>` đều bị máy chủ chặn. Nền chưa mở không có ô chọn trên giao diện. Gọi thẳng lệnh để chọn cũng bị chặn.
  - **Top 3 lớp:** lớp có 9 bài thì không xét top, có 10 bài thì xét. Bằng điểm thì ai làm nhanh hơn đứng trên. Bằng cả điểm lẫn thời gian thì cùng hạng, cùng Đỉnh. Ví dụ hạng 1, 2, 3, 3 thì 4 em đều Đỉnh.
    Nếu một bài trong lớp rời trang 3 lần, lớp chỉ còn 9 bài hợp lệ nên không xét top.
    Lượt 2 không được đếm thêm. Lý do "DIEM+TOP" đúng. DINH_TOP = 0 thì chỉ xét điểm.
  - Học sinh bị **khóa trước** lúc xét thì không được Đỉnh. Bị **khóa sau** thì bạn không còn thấy em ở vinh danh.
  - **Lớp khác không thấy** vinh danh, cả ở trang chủ lẫn khi gõ thẳng `#/vinh-danh`. Em đổi lớp sau khi lên Đỉnh vẫn thấy mình và vẫn có khung.
  - **Đề đóng bằng nút Đóng:** máy xét lúc Đóng + thời gian làm bài + 2 phút. Đề có giờ đóng xa mà thầy Đóng sớm cũng xét theo lúc Đóng.
    Đề không có giờ đóng và chưa Đóng thì sau 3 ngày vẫn chưa xét.
  - Đề có **bảng mở trước lúc dán 1.18.0** (mốc `THUONG_TU`) không được xét lại; đề mở sau mốc thì xét. Bứt phá vẫn lấy đề cũ làm mốc.
    Đề có bảng mở quá 7 ngày mà chưa ai mở trang thì không xét nữa.
  - **Nhiều lượt gọi cùng lúc:** hai lệnh xét chạy liền nhau khi bảng đệm còn cũ, rồi có thêm trang chủ, thầy, Tổng quan. Kết quả chỉ có 1 dòng XET, các dòng Đỉnh không trùng.
  - Khung vàng còn khi chỉ còn 1 phút trước hết hạn, quá 1 phút thì mất. Nền tên vẫn giữ.
    Lên Đỉnh đề mới khi khung cũ còn 2 ngày: khung kéo dài theo đề mới, và hai đề cùng hiện ở vinh danh.
  - **Ẩn tên** trước lúc xét: em vẫn Đỉnh, vẫn có khung, vẫn thấy hộp chúc mừng. Bạn không thấy em, nhưng thầy vẫn thấy. `BXH_AN_TEN` bật thì bạn thấy tên viết tắt, còn em thấy tên mình đủ.
  - Khung vàng và nền tên có ở Nhóm, XP tuần, bảng Thi đua, Hỏi đáp. **Bảng Kiểm tra** và **thẻ Vinh danh** không có nền (Q6).
    Dữ liệu vinh danh gửi về không có mã học sinh, PIN, email hay ngày sinh.
  - Thầy **bỏ Đỉnh**: em rời vinh danh và Nhóm bớt đúng 1 khung vàng. **Trả lại** thì có lại.
    Mã thưởng lạ và mã dòng XET bị từ chối. Học sinh không gọi được lệnh của thầy.
  - Thầy xóa đề sau khi đã có Đỉnh: trang chủ, Nhóm, Tổng quan không vỡ.
  - **Tắt `CHO_THUONG_DIEM_CAO`:** không xét, không ghi thêm dòng nào; khung, nền và thẻ đều ẩn; dữ liệu giữ nguyên; bật lại thì hiện lại. **Tắt Thành tích** thì thưởng tắt theo.
  - **Sheet cũ** thiếu trang `ThuongDiem` và cột `nenTen`: xét Đỉnh, ẩn tên, Nhóm, thầy xem / bỏ / Tổng quan đều chạy, và lần ghi đầu tự thêm trang / cột.
  - Nộp bài Kiểm tra không có Bứt phá: **số lần đọc KetQua và tổng số lần đọc Sheet bằng khi tắt** thưởng.
  - **Không cộng XP:** hai em cùng bài, em có Bứt phá và em không có nhận số XP cộng thêm bằng nhau. Nhật ký XP không có loại mới.
  - Giao diện:
    - Hộp chúc mừng giữ tiêu điểm khi bấm Tab / Shift+Tab. Esc đóng được. Mở lại trang không hiện lại.
    - Chữ trên **8 nền ≥ 4,5:1 ở cả chế độ sáng và tối**. Em đo với màu nhạt và màu đậm nhất của từng dải.
    - 390 px và 1280 px không tràn ngang ở trang chủ, Vinh danh, Nhân vật, kết quả bài và Kết quả của thầy.
  - **Máy chủ cũ 1.8.0:** không có thẻ, khung hay nền. Gõ thẳng `#/vinh-danh` thì về trang chủ, không lỗi JS.
- **Đã sửa trên bản 1.18.1 (người làm đang sửa theo soát code):** K-1 (Vừa), K-4 (Nhẹ).
- **Thầy cần quyết (đặc tả chưa nói):** K-2, K-3.

## 1. Bộ kiểm thử đã chạy
| Lệnh | Bản | Kết quả |
|---|---|---|
| `CODE_PATH=<Code.gs của 3a76677> node tests/pha17-kiem-thu.test.js` (mới) | 1.18.0 | 35/35 ca đạt, 3 ghi nhận (K-1, K-2, K-3) |
| `node tests/pha17-kiem-thu.test.js` (mới) | 1.18.1 dở | 35/35 ca đạt, 2 ghi nhận (K-2, K-3); K-1 đã hết |
| `PORT=8897 COMPAT_PORT=8896 node tests/pha17-kiem-thu.e2e.js` (mới) | 1.18.0 và 1.18.1 dở | 47/47 đạt, không lỗi JS |
| `node tests/pha17.test.js` (người làm) | 1.18.1 dở | 12/12 |
| `node tests/scan-secrets.js` | | sạch (0 phát hiện) |

Em dùng cổng 8897 (máy chủ mới, `HS_MAU=8`) và 8896 (máy chủ cũ 1.8.0). Xong mỗi lần chạy, kịch bản tắt cả hai dev-server theo PID.

## 2. Bảng TC của đặc tả → kết quả
| TC | Nội dung | Kết quả | Ca của em |
|---|---|---|---|
| TC-17.1 | Bài được xét: loại đề, 20 câu, lượt 2, rời trang, quá nhanh, nộp sau lúc bảng mở | **ĐẠT** ở 1.18.1 (1.18.0 có K-1) | K-A1 → K-A6, G-1 → G-4 |
| TC-17.2 | Bứt phá: đúng +1, mốc đầu, túi thẻ 3, 8 nền, phát thẻ tuần | **ĐẠT** | K-B1 → K-B5, G-5, G-10 |
| TC-17.3 | Đỉnh theo điểm: 8,5 / 8,25, trước / sau lúc bảng mở, 7 ngày | **ĐẠT** | K-C1, K-D1, K-D2, G-6, G-15 |
| TC-17.4 | Đỉnh top 3: lớp 9 / 10 bài, bằng hạng, lớp riêng, xét một lần | **ĐẠT** | K-C2 → K-C4, K-C10 |
| TC-17.5 | Vinh danh: cùng lớp, viết tắt, tự ẩn, không lộ mã | **ĐẠT** | K-C5, K-C6, K-D3, K-D5, G-8, G-9 |
| TC-17.6 | Khung + nền ở Nhóm / XP tuần / Thi đua / Hỏi đáp; hết hạn | **ĐẠT** | K-D1, K-D2, K-D4, G-12 |
| TC-17.7 | Thầy bỏ / trả lại; chỉ thầy gọi được | **ĐẠT** | K-E1, K-E2, G-12 |
| TC-17.8 | Tắt công tắc, tắt Thành tích, máy chủ cũ, sheet cũ, đề trước mốc | **ĐẠT** (ghi nhận K-3) | K-F1 → K-F3, K-C8, K-C9, G-14, G-16 |
| TC-17.9 | Nộp bài không Bứt phá không đọc thêm Sheet | **ĐẠT** | K-F4 |
| Giao diện | 390 / 1280 px, tối, tương phản 8 nền, hộp chúc mừng Esc + giữ tiêu điểm | **ĐẠT** | G-5, G-7, G-10, G-11, G-13 |

## 3. Bảng ca
### Máy chủ (`tests/pha17-kiem-thu.test.js`)
| Mã | Mô tả | Kết quả |
|---|---|---|
| K-A1 | Đề Kiểm tra 19 câu 10 điểm: không thưởng, không làm mốc, không Đỉnh; đề 20 câu sau đó là "mốc" | Đạt |
| K-A2 | Lượt 2 không thưởng dù lượt 1 bị loại; lượt đầu không nghiêm túc vẫn là mốc; lượt 2 không thành Đỉnh | Đạt |
| K-A3 | Rời trang đúng 2 lần: có Bứt phá + Đỉnh; đúng 3 lần: không, có ở dòng "không xét"; bài bị loại vẫn là mốc | Đạt |
| K-A4 | Bỏ trống 11/20, làm 9,9/30 phút: không thưởng; đúng 10/30 phút: có | Đạt |
| K-A5 | Thầy Đóng sớm, em nộp sau Đóng + 32 phút: `NOP_MUON`, không Bứt phá / Đỉnh | Đạt |
| K-A6 | Vào thi sát giờ đóng (lượt còn 15 phút), làm 6 phút: thưởng phải coi là nghiêm túc như XP | Đạt (1.18.0: ghi nhận **K-1**; 1.18.1: hết) |
| K-B1 | Đề 40 câu: 6,25 → 7,25 có; 7,25 → 8,0 không; đổi mốc "0,5" có hiệu lực | Đạt |
| K-B2 | Luyện tập / Thi đua / KT 19 câu / lượt 2 không tính vào điểm tốt nhất cũ | Đạt |
| K-B3 | Túi thẻ 1 → 2 → 3 → đầy; hai tuần sau vẫn 3 (không về 2, không lên 4) | Đạt |
| K-B4 | Mở 8 nền đúng thứ tự; Bứt phá lần 9 chỉ còn thẻ, vẫn ghi dòng; `butPhaLan` = 9 | Đạt |
| K-B5 | Chọn nền chưa mở / bịa / `__proto__` / `<b>` bị chặn; em chưa mở không chọn được; chưa đăng nhập bị chặn | Đạt |
| K-B6 | Không cộng XP cho Bứt phá (so hai em cùng bài); nhật ký XP không có loại mới | Đạt |
| K-C1 | 8,5 có, 8,25 không; giờ đóng + 31 phút chưa xét, + 32 phút xét; hết hạn = lúc bảng mở + 7 ngày | Đạt |
| K-C2 | Lớp 10 bài: hạng 1, 2, 3, 3 (bằng điểm xếp theo thời gian, bằng cả hai cùng hạng); lớp 9 bài không xét top | Đạt |
| K-C3 | Lớp 10 bài nhưng 1 bài rời trang 3 lần → 9 bài hợp lệ → không xét top; lượt 2 không đếm thêm | Đạt |
| K-C4 | Lý do `DIEM+TOP`; 9 bạn cùng hạng 2 đều Đỉnh; `DINH_TOP = 0` chỉ xét điểm | Đạt |
| K-C5 | Khóa trước lúc xét: không Đỉnh; khóa sau: bạn không thấy ở vinh danh | Đạt |
| K-C6 | Lớp khác không thấy; em đổi lớp sau khi Đỉnh vẫn thấy mình + khung | Đạt |
| K-C7 | Đề không giờ đóng: 3 ngày chưa Đóng thì chưa xét; Đóng + 31 phút chưa, + 33 phút xét; Đóng sớm đề có giờ đóng xa | Đạt |
| K-C8 | Đề có bảng mở trước `THUONG_TU`: không xét, thầy thấy "truocMoc"; đề sau mốc: xét | Đạt |
| K-C9 | Bảng mở quá 7 ngày, chưa ai mở trang: không xét | Đạt |
| K-C10 | Hai lệnh xét liền nhau + trang chủ + thầy + Tổng quan: 1 dòng XET, không trùng Đỉnh | Đạt |
| K-C11 | Thầy gia hạn đề sau khi đã xét: bạn nộp trong lúc gia hạn | Đạt (ghi nhận **K-2**) |
| K-C12 | Thầy xóa đề sau khi có Đỉnh: trang chủ, Nhóm, Tổng quan không vỡ | Đạt |
| K-D1 | Đỉnh đề mới khi khung cũ còn 2 ngày: khung kéo dài, hai đề cùng hiện, đề cũ hết thì chỉ còn đề mới | Đạt |
| K-D2 | Khung còn khi còn 1 phút trước hạn, quá 1 phút thì mất; nền tên giữ | Đạt |
| K-D3 | Ẩn tên trước lúc xét: vẫn Đỉnh, khung, hộp chúc mừng; bạn không thấy; thầy thấy; lớp khác không có `moi` | Đạt |
| K-D4 | Khung + nền ở Nhóm, XP tuần, Thi đua, Hỏi đáp; bảng Kiểm tra không nền / khung; không lộ mã HS / PIN | Đạt |
| K-D5 | `BXH_AN_TEN`: bạn thấy tên viết tắt, em thấy tên đủ | Đạt |
| K-E1 | Bỏ Đỉnh: rời vinh danh, mất khung ở Nhóm; trả lại; mã lạ / mã XET bị từ chối; học sinh bị chặn | Đạt |
| K-E2 | Thầy xem đề chưa tới giờ (`moBang` đúng); đề Luyện tập; đề 19 câu không liệt kê "không xét"; mã đề lạ | Đạt |
| K-F1 | Tắt công tắc: không xét / ghi, Nhóm hết khung / nền, Tổng quan `null`; bật lại hiện lại | Đạt (ghi nhận **K-3**) |
| K-F2 | Tắt Thành tích: thưởng tắt theo, lệnh báo tắt, `bootstrap` / `xpMe` không vỡ | Đạt |
| K-F3 | Thiếu trang `ThuongDiem` + cột `nenTen`: mọi lệnh chạy, Đỉnh xét được | Đạt |
| K-F4 | Nộp bài không Bứt phá: số lần đọc Sheet khi bật = khi tắt | Đạt |

### Giao diện (`tests/pha17-kiem-thu.e2e.js`, 390 × 844, 1280 × 800, chế độ tối)
| Mã | Mô tả | Kết quả |
|---|---|---|
| G-1 | Đề Kiểm tra 19 câu 10 điểm: không có dòng thưởng | Đạt |
| G-2 | Đề Kiểm tra đầu tiên: "Bài này là mốc của em: 6 … từ 7 là Bứt phá", không Bứt phá | Đạt (2 kiểm tra) |
| G-3 | Lượt 2: "Lượt 2 không tính thưởng điểm cao" | Đạt |
| G-4 | Rời trang 3 lần thật (giả chuyển tab): "rời trang từ 3 lần nên không xét"; rời 2 lần: vẫn xét (báo mốc Đỉnh), không Bứt phá vì bài bị loại là mốc | Đạt (2) |
| G-5 | Có sẵn 3 thẻ, Bứt phá 6 → 9: "Túi thẻ giữ lửa đã đầy (3/3)"; đề không giờ đóng: "hiện khi đề đóng"; 390 px; Chuỗi ngày "Thẻ giữ lửa: 3" | Đạt (4) |
| G-6 | Trước khi Đóng và lúc Đóng + 31 phút: chưa có thẻ, chưa khung | Đạt (2) |
| G-7 | Hộp chúc mừng: hiện; tiêu điểm trong hộp; Tab / Shift+Tab không ra ngoài; Esc đóng; mở lại không hiện | Đạt (5) |
| G-8 | Thẻ Vinh danh: em + B, không C (8,0); không có nền tên ở thẻ | Đạt (2) |
| G-9 | Em lớp 12A2: không thẻ; gõ `#/vinh-danh` không thấy tên bạn 12A1 | Đạt (2) |
| G-10 | 7 nền khóa không có ô chọn; gọi thẳng nền chưa mở bị chặn; Bứt phá lần 9 "đã mở đủ 8 nền", không nút "Dùng nền"; Nhân vật 8/8, 9 lần; chọn Cầu vồng; 390 px | Đạt (6) |
| G-11 | Tương phản chữ trên 8 nền ≥ 4,5:1 (sáng, tối); `#/vinh-danh` tối 390 px | Đạt (3) |
| G-12 | Thầy: Đỉnh (2), Bứt phá (1) "túi thẻ đầy"; bỏ Đỉnh B → Nhóm bớt 1 khung, B rời thẻ; trả lại; 1280 px | Đạt (5) |
| G-13 | 1280 px: trang chủ, Vinh danh, Nhân vật không tràn ngang | Đạt (3) |
| G-14 | Tắt Thành tích: không thẻ / khung; `#/vinh-danh` không vỡ | Đạt (2) |
| G-15 | Hết 7 ngày: không thẻ / khung; Nhân vật không còn "Khung vàng", vẫn "Đỉnh 1 lần"; danh sách trống có lời mời | Đạt (3) |
| G-16 | Máy chủ cũ 1.8.0: `#/`, `#/vinh-danh`, `#/thanh-tich` không thẻ / khung / nền; `#/vinh-danh` về trang chủ | Đạt (4) |

Tổng: **máy chủ 35/35 ca đạt**, **giao diện 47/47 kiểm tra đạt**, không có lỗi JS trên trang.

## 4. Lỗi tìm thấy
| Mã | Mức | Mô tả | Cách tái hiện | Trạng thái |
|---|---|---|---|---|
| K-1 | Vừa | Em **vào thi sát giờ đóng** thì lượt bị rút ngắn, vd. còn 15 phút. Em làm 6 phút: XP coi là nghiêm túc (+20 nộp đề), nhưng thưởng loại bài với lý do `IT_GIO`, nên em mất Bứt phá và Đỉnh. Lý do: `tdHopLe_` so với thời gian đầy đủ của đề (30 phút), không so với thời gian thật của lượt (`a.dur`). Đặc tả mục 2 ghi "nghiêm túc = `xpSerious_` trả ''". | K-A6: đề 20 câu, 30 phút, giờ đóng sau 15 phút; em có mốc 5; làm 10 điểm trong 6 phút → `xp.thuong = {khong:'IT_GIO'}` | **Đã sửa ở 1.18.1** (`tdDur_`, soát G-1). Chạy lại: hết |
| K-2 | Nhẹ (thầy quyết) | Thầy **gia hạn / mở lại** đề Kiểm tra **sau khi** đã xét Đỉnh (đã có dòng `XET`). Bạn nộp lượt đầu trong lúc gia hạn được 10 điểm thì **không bao giờ được xét Đỉnh**; Bứt phá vẫn có. Đặc tả chưa nói trường hợp này. | K-C11: đề đóng, bảng mở, đã xét; thầy sửa giờ đóng thêm 1 giờ, trạng thái Mở; em khác làm 10 điểm; tua qua giờ đóng mới → không có dòng Đỉnh của em đó | Mở — đề xuất: giữ nguyên (đề Kiểm tra mở lại là ngoại lệ), ghi vào đặc tả; hoặc xét lại khi `moBang` đổi |
| K-3 | Nhẹ (thông tin) | Thầy **tắt** `CHO_THUONG_DIEM_CAO` đúng lúc bảng một đề mở, rồi **bật lại** trong 7 ngày. Khi bật lại, đề đó **vẫn được xét Đỉnh** và vinh danh hiện ngay. Đặc tả chỉ ghi "tắt thì không xét", không nói lúc bật lại. | K-F1: tắt; đề mới đóng + bảng mở; bật lại → có dòng Đỉnh của đề đó | Mở — em thấy hợp lý; chỉ cần ghi vào đặc tả |
| K-4 | Nhẹ | Bài bị loại vì quá nhanh hoặc bỏ trống nhiều: dòng báo ghi các điều kiện "làm ít nhất nửa số câu, dùng 1/3 thời gian, **đúng từ 1/3 số câu**". Nhưng thưởng **không xét** điều kiện "đúng từ 1/3": bài 3 điểm vẫn Bứt phá được (đúng Q4 "mọi mức điểm"). Chữ không khớp luật. | Đọc `tdResHtml` (`app.js`, bản 3a76677) với `khong = IT_GIO` | **Đã sửa ở 1.18.1**: dòng báo nêu đúng lý do từng loại (`IT_CAU`, `IT_GIO`, `QUA_GIO` …) |

Không có lỗi Nặng. Không lộ dữ liệu cá nhân: vinh danh không có mã HS / PIN / email / ngày sinh, và lớp khác không thấy.

## 5. Ghi nhận
- Học sinh **bị khóa** lúc xét bị bỏ khỏi cả danh sách Đỉnh **lẫn số bài của lớp**. Vì vậy lớp có 10 bài, trong đó 1 em bị khóa, thì không xét top.
  Đặc tả ghi "lớp có từ 10 bài nộp", không nói về em bị khóa. Em thấy cách làm này hợp lý; thầy chỉ cần biết.
- Ai mở **bảng xếp hạng đề Kiểm tra** thì máy không xét Đỉnh. Máy xét khi có người mở trang chủ, Nhóm, XP tuần, bảng Thi đua, Hỏi đáp, Tổng quan hay Kết quả của thầy, nên thực tế xét gần như ngay. Không ảnh hưởng gì.
- Trên trang Kết quả của thầy, nút ghi "Bỏ" / "Trả lại". Nhãn đọc màn hình đủ: "Bỏ thưởng của …". Mẫu thiết kế ghi "Bỏ thưởng", nên đây chỉ là khác chữ nhỏ.
- Ảnh chụp toàn trang ở 390 px có thanh đầu trang dính, chồng lên giữa ảnh (`kt17-g10-du-8-nen.jpg`). Đây là do cách chụp, không phải lỗi giao diện.
- Trong lúc em kiểm, người làm đang sửa theo soát code (`docs/bao-cao/pha-17-soat-code.md`), nên cây làm việc đổi giữa các lần chạy. Em đã chạy bộ máy chủ trên cả bản commit `3a76677` (lấy qua `git show`) lẫn bản 1.18.1 dở. Kết quả ở mục 1.
- Dữ liệu kiểm thử là câu tự soạn ("Câu thử …") và tên học sinh giả. Không có PIN thật trong file: PIN học sinh giả lấy từ `/__hs` lúc chạy. `tests/scan-secrets.js`: sạch.
