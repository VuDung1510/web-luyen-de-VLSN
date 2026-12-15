# Pha 11 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh `claude/epic-davinci-zozcvu`, commit `4d7e249`, Code.gs `1.12.1`.
Đối chiếu: `docs/spec/pha-11-nhiem-vu-ngay.md` (quyết định 5 thay §7.1, §7.2, TC-11.18), `docs/bao-cao/pha-11-soat.md`, `CLAUDE.md`.
Không sửa mã trong repo. Script khám phá để trong `/tmp/kt11/s/` (không đưa vào repo).

## Tóm tắt cho giáo viên
- Bộ kiểm thử có sẵn đạt hết. Em viết thêm khoảng 50 kiểm thử khám phá (máy chủ và giao diện).
- **Không có lỗi nghiêm trọng (K). Không có lỗi nên sửa (N).**
- Các chỗ dễ vỡ đều chạy đúng:
  - Làm bài lúc 23:55, nộp lúc 00:07: bài được tính cho nhiệm vụ của ngày mới. Ngày cũ vào lịch "7 ngày qua".
  - Ngày có 0, 1, 2, 3 nhiệm vụ: thưởng "xong hết" (+15) đúng **một lần**. XP nhiệm vụ ngoài trần 250.
  - Bấm nộp hai lần, mở hai tab, lưu ghi chú hai lần: chỉ tính một lần.
  - Gửi tham số xấu cho "đổi nhiệm vụ" (mã lạ, chuỗi 200.000 ký tự, kiểu sai): báo lỗi gọn, không đổi dữ liệu.
  - Trang chủ 390 × 844: dòng nhiệm vụ một hàng, tên đề dài bị cắt "…". Nút "Bắt đầu làm bài" ở 833 px (< 844).
  - Không lỗi console. Câu thoại không còn `{…}`.
- Có **9 góp ý nhỏ (G)**. Đáng chú ý nhất:
  - G-K1: bảng "Đổi nhiệm vụ" dùng bàn phím: Tab đi ra ngoài bảng, phím Esc thôi tác dụng, có thể mở chồng bảng thứ hai.
  - G-K2: tắt Sổ tay thì **một đề "Luyện câu đã sai"** xong cả ngày (2/2 nhiệm vụ, +35 XP). Đúng đặc tả (G-3 của soát), nhưng thầy nên quyết.
  - G-K3: vài trường hợp hiếm làm nhiệm vụ không thể xong trong ngày (đề bị xóa/đóng giữa ngày, ghi chú làm lúc thầy tắt nhiệm vụ).
- **Kết luận: ĐẠT.** Các góp ý G có thể làm sau, hoặc ghi lý do giữ nguyên.

## 1. Bộ kiểm thử có sẵn
| Lệnh | Kết quả |
|---|---|
| `node tests/pha11.test.js` | 23/23 đạt |
| `node tests/pha10.test.js` | 25/25 đạt |
| `node tests/pha6.test.js` | 10/10 đạt |
| `node tests/pha6-kiem-thu.test.js` | 106/106 đạt |
| `node tests/cache.test.js` | 17/17 đạt |
| `node tests/backend.test.js` | 13/13 đạt |
| `node tests/importer.test.js` | đạt |
| `node tests/pha5.test.js` | 11 đạt, 0 lỗi |
| `tests/pha11.e2e.js` (dev-server `HS_MAU=20`) | 31/31 đạt (TC-11.18 → 11.25), nút làm bài 833 px |
| `tests/pha11.e2e.js` với `SERVER_COMPAT=1.8.0` | 3/3 đạt (máy chủ cũ: không có nhiệm vụ) |
| `tests/pha10.e2e.js` (`HS_MAU=20`) | đạt tất cả |
| `tests/e2e.js` | đạt |

Mỗi e2e chạy trên một dev-server mới (cổng 8861–8865). Đã tắt các server sau khi chạy.

## 2. Kiểm thử khám phá — máy chủ
Script `/tmp/kt11/s/b1.js`, `b2.js`, `b3.js`. Dùng lại phần dựng dữ liệu của `tests/pha11.test.js`, tua giờ VN.

### B. Ranh giới ngày
| # | Tình huống | Kết quả |
|---|---|---|
| B1 | Đề thi bắt đầu 23:55, nộp 00:07 hôm sau, chưa mở trang chủ | Đạt. Đếm cho nhiệm vụ hôm sau (+10, +15). Lịch có ngày cũ `[0,1]`. |
| B2 | Đề nhanh bắt đầu 23:58, nộp 00:02 | Đạt. Đếm cho ngày mới. |
| B3 | Gắn loại lỗi 23:59, ghi chú 00:01 | Đạt. `GHI_CHU 1/3`, `notebookNote` trả `xp.nv`. |
| B4 | `xpMe` lúc 23:59:59 rồi 00:00:01 | Đạt. Hai bộ khác ngày, XP hôm nay về 0, lịch `[1,1]`. |
| B5 | Xong đủ Chủ nhật, sang thứ Hai | Đạt. `duTuan = 0`, bảng lớp `nvTuan = 0`, "7 ngày qua" vẫn có CN. |
| B6 | Vắng 10 ngày | Đạt. Lịch giữ tối đa 7 ngày, `lich7` không lỗi. |

### C. Số nhiệm vụ, thưởng "xong hết"
| # | Tình huống | Kết quả |
|---|---|---|
| C1 | 0 nhiệm vụ, rồi nộp đề | Đạt. Không có `NV`. Ngày 0 việc không ghi lịch. (Xem G-5.) |
| C2 | 1 nhiệm vụ: nộp lượt 1 rồi lượt 2 | Đạt. Lượt 1: `NOP 20, DUNG 8, NV 10, NV_DU 15`. Lượt 2: không thêm. `NV_DU` một hàng. |
| C3 | 2 nhiệm vụ (Sổ tay tắt: `LUYEN_DE` + `CAU_SAI`) | Đạt theo đặc tả. Một đề câu sai xong cả hai: `LUYEN 10, NV 20, NV_DU 15` (G-2). |
| C4 | 3 nhiệm vụ, đã chạm trần 250 | Đạt. `NV` 3 hàng, `NV_DU` 1 hàng. XP hôm nay 295 = 250 + 45. XP gốc 0. |

### D. Đổi nhiệm vụ (`nvDoi`)
| # | Tình huống | Kết quả |
|---|---|---|
| D1 | 18 bộ tham số xấu: thiếu `ma`, rỗng, mã lạ, chuỗi 200.000 ký tự, object, số, `null`, `__proto__`, `constructor`, `toString`; `moi` dài, object, khác nhóm | Đạt. Lỗi gọn ("Hôm nay em không có nhiệm vụ này.", "Không đổi được sang việc này…"). Không nhắc lại chuỗi em gửi. Riêng mảng `["DE_THI"]` được hiểu như `"DE_THI"` (G-8). |
| D2 | Không token / token giáo viên / token hỏng | Đạt. "Phiên đăng nhập đã hết hạn" / "Chức năng này dành cho học sinh." |
| D4 | Đổi việc đã xong; nhóm không còn việc khác | Đạt. "Chỉ đổi được nhiệm vụ chưa bắt đầu."; `chon: []`; lần lỗi không mất lượt đổi. |
| D5 | Hai tab cùng lấy danh sách rồi cùng đổi | Đạt. Lần hai: "Hôm nay em đã đổi 1 lần rồi." |
| D6 | Đã làm 1 đề luyện, rồi đổi `DE_THI` → `LUYEN_DE` | `LUYEN_DE 0/1`: bài trước khi đổi không tính. Hợp lý, ghi nhận. |
| D7 | Tắt luyện tập, mở 2 đề thi | `coDoi = 1` nhưng `chon = []`. Đúng G-1 của soát (chưa sửa). |
| D8 | Đề của nhiệm vụ `DE_THI` bị xóa giữa ngày | Nhiệm vụ vẫn còn, không đổi được (G-3). |
| D9 | Giáo viên mở đề mới sau khi em đã có nhiệm vụ | Máy chủ cho đổi sang `DE_THI`, nhưng nút Đổi ẩn (G-4). |

### E. Nộp hai lần, ghi chú, công tắc
| # | Tình huống | Kết quả |
|---|---|---|
| E1 | Cùng lượt làm bài nộp hai lần | Đạt. Lần hai trả kết quả cũ, không thêm XP/NV. |
| E2 | Hai tab: lượt 1 và lượt 2 cùng đề | Đạt. `NV` một lần; lượt 2 chỉ có XP gốc. |
| E3 | Lưu ghi chú cùng câu hai lần; hai câu khác nhau | Đạt. Đếm 1, rồi 2. |
| E4 | Ghi chú rác: "aaaa aaaa aaaa", "..........!!!!", "a b c" | Đạt. Không đếm. |
| E5 | Tắt `CHO_NHIEM_VU` giữa ngày (đã 1/3), ghi chú 3 câu, bật lại | Bộ cũ giữ, tiến độ cũ giữ. 3 câu ghi chú lúc tắt không đếm và không đếm được nữa. Nhiệm vụ "Ghi chú 3 câu" còn 2 câu phù hợp nên không xong được hôm đó (G-3). |
| E6 | Tắt `CHO_THANH_TICH` giữa ngày, nộp đề, bật lại | Đạt. Lúc tắt: `bat:false`, không `NV`. Bật lại: bộ cũ `0/1`. |
| E7 | Tắt nhiệm vụ cả ngày 1 → bật lại ngày 3 | Đạt. Lịch có ngày 1 `[1,1]`, `duTuan` đúng. |

### Số lượng lớn (b3.js, 40 em, shim)
- `bootstrap` lần đầu trong ngày: 1 lần ghi + 1 `flush` mỗi em. Lần hai: 0 ghi. Khớp N-3 của soát (đã giảm thời gian chờ khóa còn 5 giây). Vẫn cần đo trên Sheet thật ở đợt A.
- `adminXpLop` 41 em: chạy đúng, không có PIN, email.

## 3. Kiểm thử khám phá — giao diện
Script `/tmp/kt11/s/ui.js` (Playwright, dev-server `HS_MAU=20`). Giáo viên tạo đề tên dài 130 ký tự, hạn 2 ngày.

| Kiểm | 390 × 844 | 1280 × 860 |
|---|---|---|
| Dòng nhiệm vụ trong ô nhân vật | Có, cao 29 px, một hàng | Có |
| Tên đề dài | `nowrap` + `ellipsis`, cắt gọn | Đạt |
| Nút "Bắt đầu làm bài" | 833 px (≤ 844) | 668 px |
| Tràn ngang trang chủ / thẻ Nhiệm vụ | Không | Không |
| `{…}` trong thẻ Nhiệm vụ | Không | Không |
| Lỗi console | Không | Không |

Bàn phím (390 × 844):
- Tab lần 3 tới nút "Làm đề →", có viền focus. Enter mở đúng đề hạn gần nhất. Đạt.
- Mở bảng đổi bằng Enter: focus trong bảng. Esc (focus trong bảng) đóng, focus về nút Đổi. Chọn việc bằng Enter: focus giữ ở việc vừa chọn, `aria-pressed` đúng. Đổi xong: nút Đổi ẩn, trang chủ cập nhật việc mới. Đạt.
- **Tab ra ngoài bảng** sau 3 lần; lúc đó **Esc không đóng**; Tab tiếp tới nút "⇄ Đổi" phía sau lớp phủ, Enter **mở bảng thứ hai** (2 phần tử `#nvSheet`). Xem G-1.

Qua đêm (tua máy chủ 24 giờ, tab vẫn mở): vào lại thẻ Nhiệm vụ thì có bộ mới, "7 ngày qua" có ô hôm qua `0/1`. Chữ "Hôm nay · Thứ 5 10/12" lấy theo giờ máy em, còn ô hôm nay là T6 theo máy chủ (G-6 của soát, chỉ lộ ra khi đồng hồ máy em lệch).

Giáo viên: bảng lớp 12A1 có 13 em, 2 cột mới đúng. Ở 390 px trang không tràn, bảng cuộn ngang trong khung (dư 284 px), hai cột NV nằm khuất bên phải (G-7).

Ảnh chụp: `/tmp/kt11/ui/mb-01-trang-chu.png`, `mb-03-the-nhiem-vu.png`, `mb-04-bang-doi.png`, `mb-05-sau-doi.png`, `mb-06-qua-dem.png`, `pc-01-trang-chu.png`, `pc-07-bang-lop.png`, `mb-08-bang-lop.png`. Ảnh e2e: `/tmp/kt11/e2e11/`.

## 4. Bảng phát hiện
Không có K, không có N.

| Mã | Mức | Chỗ | Mô tả và cách tái hiện | Mong đợi / thực tế | Đề xuất |
|---|---|---|---|---|---|
| G-1 | G (tiếp cận) | `assets/js/app.js:1956-2001` (`nvDoiSheet`; `keydown` gắn vào lớp phủ) | Mở bảng đổi, bấm Tab 3 lần. Focus ra `body`. Bấm Esc. Tab tiếp tới "⇄ Đổi 1 nhiệm vụ", Enter. | Mong đợi: focus vòng trong bảng, Esc luôn đóng, không mở chồng. Thực tế: Esc không đóng; có 2 `#nvSheet` trùng id. | Giữ focus trong `.nv-sheet`; nghe Esc ở `document` khi bảng mở; không mở bảng mới khi đã có `#nvSheet` (hoặc đặt `inert` cho phần sau). |
| G-2 | G (thiết kế, đã nêu ở G-3 soát) | `Code.gs:5337-5367` (`nvMatch_`, `nvTick_`) | Tắt Sổ tay, em có `LUYEN_DE` + `CAU_SAI`. Làm 1 đề "Luyện câu đã sai" 5 câu. | Thực tế: xong cả 2 việc, +35 XP từ một bài. "Mỗi ngày 2–3 việc" thành 1 việc. | Hỏi thầy / khách hàng. Nếu muốn tách: một sự kiện `LUYEN` chỉ đếm cho một nhiệm vụ (ưu tiên nhóm B/C). |
| G-3 | G | `Code.gs:5231-5310` (bộ chọn chạy một lần), `5397-5427` | Nhiệm vụ có thể không xong được trong ngày: (a) thầy xóa / đóng đề của `DE_THI` giữa ngày, nhóm A không còn việc khác → không đổi được, không nhận +15; (b) em ghi chú lúc thầy tắt nhiệm vụ → các câu đó hết điều kiện, "Ghi chú 3 câu" chỉ còn 2 câu. | Hiếm. Em thấy nhiệm vụ "kẹt" cả ngày. | Cho đổi (không tính lượt) khi đề của `DE_THI` không còn mở; hoặc khi `can` lớn hơn số câu còn làm được thì hạ `can`. Có thể để sau. |
| G-4 | G | `Code.gs:5297-5300` (`alt` tính một lần), `5389` (`coDoi`) | Em mở web sáng (chỉ có `LUYEN_DE`), trưa thầy mở đề. | Máy chủ cho đổi sang `DE_THI` (D9), nhưng nút Đổi ẩn vì `alt.A = 0`. | Chấp nhận được. Nếu muốn: `nvView_` không dựa `alt`, luôn hiện nút khi chưa đổi và để bảng đổi báo "không còn việc khác". |
| G-5 | G (thiết kế §2) | `Code.gs:5317-5335` | Ngày 0 nhiệm vụ (chưa có đề, Sổ tay trống) giữ 0 cả ngày, kể cả khi thầy mở đề sau đó. | Đúng đặc tả "cố định tới hết ngày". Em mới vào lớp sẽ không có nhiệm vụ hôm đó. | Ghi nhận. Có thể cho chọn lại khi bộ hôm nay rỗng. |
| G-6 | G (chữ) | `assets/js/app.js:1846-1847` (`.nv-st`) | Tên việc dài bị cắt "…" trên trang chủ, không có `title`. | Em chỉ thấy đủ chữ khi bấm "Nhiệm vụ k/n". Chấp nhận được (theo quyết định 5). | Thêm `title` cho `.nv-st`. |
| G-7 | G | `assets/js/admin.js:1678-1679` | Bảng lớp trên điện thoại: 2 cột NV khuất bên phải, phải cuộn ngang. | Không lỗi; giáo viên thường xem trên máy tính. | Có thể để sau. |
| G-8 | G (độ bền) | `Code.gs:5400` (`str_(req.ma)`, `str_(req.moi)`) | `nvDoi` với `ma: ["DE_THI"]`, `moi: ["LUYEN_DE"]` vẫn đổi được. | Vô hại (cùng nghĩa, vẫn kiểm cùng nhóm, vẫn 1 lần/ngày). | Có thể chỉ nhận chuỗi. |
| G-9 | G (câu thoại, cho thầy đọc) | `Code.gs` `XP_THOAI_MAC_DINH`, tình huống `NV_XONG` | "Hết việc rồi, mình đi ngủ trưa được chưa?" (em hay làm buổi tối); "Thêm một ngày học thật. Điểm thi đang ghi nhận đó." (dễ hiểu là XP vào điểm thi; trang Nhiệm vụ lại ghi "không cộng vào điểm thật"). | Không lỗi kỹ thuật. | Thầy đọc lại khi duyệt 20 câu `NV_XONG`. |

Các góp ý của soát chưa sửa vẫn đúng: G-1 (D7), G-3 (G-2 ở trên), G-4, G-5, phần bàn phím của G-7 (G-1 ở trên), phần múi giờ của G-6 (thấy ở ảnh qua đêm).

## 5. Khớp mục tiêu
- M3, M1: nhiệm vụ đếm đúng khi học thật; ghi chú rác, bài qua loa, nộp hai lần đều không đếm.
- M5: trang chủ gọn, nút làm bài trong màn hình đầu; bàn phím dùng được (trừ G-1).
- M6: thưởng +10/+15 đúng, một lần mỗi ngày.

## Kết luận
**ĐẠT.** Không có lỗi K hay N. Luật Q1–Q6 và quyết định 5 làm đúng. Chuyển sang bước Khách hàng.
Nên hỏi thầy / khách hàng về G-2 (một bài xong nhiều nhiệm vụ). G-1 (bàn phím ở bảng đổi) nên sửa khi tiện, vài dòng.
