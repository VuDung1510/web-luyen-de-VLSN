# Pha 16 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh `claude/epic-davinci-zozcvu`, commit `157af15` (Code.gs **1.17.0**, giao diện Pha 16), chưa qua soát code.
Trong lúc em kiểm, người làm đang sửa dở trên cây làm việc (Code.gs **1.17.1**, chưa commit). Em chạy lại bộ máy chủ trên bản dở đó: xem mục 7.
Đối chiếu: `docs/spec/pha-16-hoc-cung-nhau.md` (Q1–Q8 thầy duyệt 18/12/2026, mục "Kiểm thử" TC-16.1 → TC-16.11 và "Giao diện"), `CLAUDE.md`.
Em viết kịch bản theo đặc tả và tự nghĩ ca biên, ca phá, ca người dùng thật. Em chỉ đọc code để tra tên lệnh, tên cột. Em không sửa code sản phẩm, không commit.

File kiểm thử thêm:
- `tests/pha16-kiem-thu.test.js`: máy chủ, 26 ca (mã M-…). Ca "GHI NHẬN" in lỗi tìm thấy nhưng không làm hỏng bộ test. Chạy bản khác: `CODE_PATH=<Code.gs> node tests/pha16-kiem-thu.test.js`.
- `tests/pha16-kiem-thu.e2e.js`: giao diện như học sinh thật, 32 kiểm tra (mã G-…). Cần dev-server mới:
  `PORT=8899 HS_MAU=8 node tests/dev-server.js` và (máy chủ cũ) `PORT=8898 SERVER_COMPAT=1.8.0 node tests/dev-server.js`, rồi
  `PORT=8899 COMPAT_PORT=8898 node tests/pha16-kiem-thu.e2e.js [thư mục ảnh]`. PIN lấy từ `/__hs` khi chạy.

Ảnh chụp: `anh/pha-16/kiem-thu/kt16-01` … `kt16-08` (.jpg, 390 px, chụp khi chạy e2e).

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT có điều kiện.** Không có lỗi Nặng. Có **6 lỗi Vừa** nên sửa trước khi gộp, **10 lỗi Nhẹ**.
- Các luật chính chạy đúng ở ca biên:
  - Đề Luyện tập "hiện lời giải sau hạn": đang mở thì chặn; **quá giờ đóng là hỏi được ngay**, không cần thầy bấm Đóng. Đề Kiểm tra: đúng phút đóng thì hết chặn.
  - Thầy **mở lại** một đề Kiểm tra có câu đang được hỏi: bạn không còn thấy nội dung câu, lời giảng, ảnh; không giảng được.
  - Đề bị xóa / câu bị gỡ sau khi hỏi: trang câu hỏi, thẻ Nhóm, Hiểu rồi không vỡ.
  - Em bị khóa không nhận XP giảng; nhóm còn 1 bạn thì ẩn phần hỏi đáp. Nhóm giải tán: bạn mất quyền xem, thầy vẫn xem và giảng được ("nhóm đã giải tán").
  - Tự đóng sau 14 ngày đúng ranh (14 ngày − 1 phút còn mở, + 1 phút thì đóng); có lời giảng mới thì tính lại từ đó.
  - 3 câu hỏi/ngày tính theo **ngày giờ Việt Nam**: 23:58 hỏi câu thứ 3, 00:01 hỏi tiếp được; 07:01 sáng (qua nửa đêm giờ quốc tế) không được hỏi thêm.
  - Độ dài đúng ranh: hỏi 10 / 600 ký tự, giảng 20 / 1 500 ký tự; 9, 601, 19, 1 501 bị từ chối.
  - Phòng hẹn đúng 23:45: hẹn được, 23:44 còn chờ, 23:50 làm được, 00:00 đã đóng.
  - Nhóm 4 bạn: 1 bạn nộp không thưởng; bạn thứ 2 nộp thì cả hai +10 XP, đúng một lần; bạn 3, 4 nộp sau cũng +10.
  - Thầy tắt Nhóm giữa lúc em đang làm đề chung: bài vẫn nộp được, không mất; bật lại thì mọi thứ còn nguyên.
  - Nộp bài thường khi bật Pha 16 (nhóm có câu hỏi đang mở): **đọc 10 / ghi 3 lần, y như khi tắt**. Mở trang chủ / thẻ Nhóm khi không có việc mới: 0 lần ghi.
  - So sánh đề chung: không có tên, mã hay điểm của bạn, cả trên màn hình lẫn dữ liệu máy chủ gửi về.
  - Báo cáo: lời bị ẩn ngay trên máy người báo và cả nhóm (cả ảnh).
  - Ảnh PNG trong suốt nén ra nền trắng; ảnh 6000×4500 (26 MB) nén còn 1600×1200, 447 KB trong nửa giây; file giả đuôi .jpg báo "Không đọc được ảnh".
  - Chế độ tối: chữ trang câu hỏi và thẻ Nhóm đều tương phản ≥ 4,5. 390 px và 1280 px không tràn ngang (cả chuỗi 160 ký tự liền, công thức rất dài).
  - Máy chủ cũ 1.8.0: không có gì mới, gõ thẳng `#/hoi-dap/…`, `#/hoi-nhom/…`, `#/phong/…` không lỗi.
- **Nên sửa (Vừa):**
  - **K-1.** Thầy đặt "XP giảng tối đa mỗi ngày" **nhỏ hơn** "XP mỗi lần giảng" (vd 30 < 50) hoặc **bằng 0** thì máy **bỏ hẳn trần**: một em nhận 150 XP giảng trong ngày (đáng lẽ ≤ 30 hoặc 0).
  - **K-2.** Lời giảng **"ok" kèm ảnh rỗng** (`data:image/jpeg;base64,`) được nhận, cả lời giảng hoàn toàn trống. Lách luật "có ảnh hoặc ≥ 20 ký tự", và người hỏi bấm Hiểu rồi thì vẫn +10 XP.
  - **K-3.** Em rời nhóm / nhóm bị giải tán: các câu hỏi ở nhóm cũ **vẫn tính "đang mở"** mà em **không đóng được**. Có 5 câu như vậy thì sang nhóm mới **không hỏi được trong 14 ngày**.
  - **K-4.** Đề chung **nộp sau 23:59** (bắt đầu 23:58, nộp lúc 3 giờ sáng) vẫn được nhận và vẫn tính "cùng làm xong" **+10 XP** (Q5: nộp trong giờ mở).
  - **K-5.** Nút **📷 Thêm ảnh** không tới được bằng bàn phím (Tab bỏ qua). Em dùng bàn phím / trình đọc màn hình không gửi được ảnh.
  - **K-6.** **Hộp hẹn giờ** không giữ focus: Tab 20 lần thì 13 lần focus chạy ra trang phía sau. Esc đóng hộp thì focus rơi về đầu trang, không về nút "Làm đề chung". Hộp xác nhận **Báo cáo** mở ra mà focus vẫn ở nút 🚩 phía sau.
- Lỗi Nhẹ: xem mục 4 (K-7 → K-16).

## 1. Bộ kiểm thử đã chạy
| Lệnh | Kết quả |
|---|---|
| `node tests/pha16-kiem-thu.test.js` (mới) | 26/26 ca đạt, 26 dòng ghi nhận (= các lỗi ở mục 4) |
| `PORT=8899 COMPAT_PORT=8898 node tests/pha16-kiem-thu.e2e.js` (mới) | 31/32 đạt, 1 không đạt (G-5d = K-8), 6 ghi nhận, không lỗi JS |
| `node tests/pha16.test.js` (người làm) | 15/15 |
| `tests/pha16.e2e.js` (người làm, dev-server mới `PORT=8899 HS_MAU=8`) | 39/39 |
| `backend`, `importer`, `pha13`, `pha15` (`*.test.js`) | đạt (13, đạt, 24, 13) |

Em dùng cổng 8898 (máy chủ cũ 1.8.0) và 8899. Cả hai dev-server em đã tắt theo PID.

## 2. Bảng TC của đặc tả → kết quả
| TC | Nội dung | Kết quả | Ca của em |
|---|---|---|---|
| TC-16.1 | Hỏi: chặn câu chưa làm / chưa xem lời giải / đề đang mở; hợp lệ tạo được; trùng thì theo dõi | **ĐẠT** | M-A1, M-A2, M-A3, M-A4 |
| TC-16.2 | Quyền: ngoài nhóm, rời nhóm, thầy | **ĐẠT** (ghi nhận K-3) | M-B1, M-B2, M-B3, M-D2, M-F4 |
| TC-16.3 | Giảng + Hiểu rồi, XP một lần, trần ngày, lời ngắn, thầy không XP | **KHÔNG ĐẠT** (K-1, K-2; K-7, K-15) | M-G1, M-G2, M-G3, M-D1 |
| TC-16.4 | Lọc chữ | **ĐẠT** các ví dụ của đặc tả (ghi nhận K-10, K-11, K-12) | M-E2 |
| TC-16.5 | Ảnh: cỡ, kiểu, không chia sẻ, chỉ nhóm + thầy | **ĐẠT** (ghi nhận K-2, K-13) | M-D1, M-D2, G-2 |
| TC-16.6 | Báo cáo: ẩn ngay, thầy thấy, bỏ ẩn | **ĐẠT** | M-D2, G-3 |
| TC-16.7 | Câu cả nhóm hay sai: số bạn, không tên | **ĐẠT** | M-I1, G-4b, G-5 |
| TC-16.8 | Phòng học: khung giờ, 1 lượt, so sánh chỉ số đếm, thưởng khi đủ người | **KHÔNG ĐẠT** phần "thưởng trong giờ mở" (K-4); phần còn lại đạt | M-F1 → M-F4, G-6 |
| TC-16.9 | Giới hạn 3/ngày, 5 đang mở, tự đóng 14 ngày | **ĐẠT** (ghi nhận K-3) | M-C1, M-C2, M-C3 |
| TC-16.10 | Nộp bài thường không đọc `HoiDap`, số lần ghi không đổi | **ĐẠT** | M-H1, M-H2 |
| TC-16.11 | Sheet cũ / máy chủ cũ / tắt công tắc | **ĐẠT** (ghi nhận K-14) | M-G4, M-G5, G-9 |

Giao diện (mục "Giao diện" của đặc tả):
| Yêu cầu | Kết quả | Kiểm tra |
|---|---|---|
| Bàn phím (trang câu hỏi, hộp hẹn) | **KHÔNG ĐẠT** (K-5, K-6, K-9) | G-1, G-3, G-5 |
| Chế độ tối | **ĐẠT** | G-7a → G-7d |
| 390 px không tràn ngang | **ĐẠT** | G-4a, G-4b, G-6c, G-8 |
| Nút cao ≥ 44 px | **KHÔNG ĐẠT** riêng hộp hẹn (K-8); trang câu hỏi, 🚩, thẻ Nhóm đạt | G-1e, G-3a, G-4c, G-5d |
| Máy chủ cũ `SERVER_COMPAT=1.8.0` | **ĐẠT** | G-9 |
| Ảnh PNG trong suốt / ảnh rất lớn / file giả | **ĐẠT** | G-2a, G-2b, G-2d |
| Không lộ tên bạn ở so sánh | **ĐẠT** | G-6a, G-6b |
| Báo cáo → ẩn ngay | **ĐẠT** | G-3c, G-3d |

**Tổng: 9/11 TC máy chủ đạt, 2 không đạt (TC-16.3, TC-16.8); giao diện 6/8 đạt, 2 không đạt (bàn phím, nút 44 px).**

## 3. Bảng ca chi tiết
### Máy chủ (`tests/pha16-kiem-thu.test.js`)
| Mã | Ca | Kết quả |
|---|---|---|
| M-A1 | LT "sau hạn" đang mở chặn, quá hạn hỏi được; đề KHONG đóng rồi vẫn chặn; KT đúng phút đóng hết chặn | ĐẠT |
| M-A2 | Thầy mở lại đề KT sau khi đã có câu hỏi: bạn không thấy câu/lời giảng/ảnh, không giảng, danh sách không lộ đầu câu | ĐẠT |
| M-A3 | Đề bị xóa sau khi hỏi: thẻ Nhóm, trang câu hỏi (báo câu đã gỡ), Hiểu rồi, Sổ tay, trang thầy | ĐẠT |
| M-A4 | Thầy sửa đề bỏ câu 6: không hỏi mới được; câu hỏi cũ vẫn đọc được | ĐẠT |
| M-B1 | Em bị khóa: người giảng không XP; người hỏi bị khóa → nhóm còn 1 | ĐẠT (ghi nhận **K-15**) |
| M-B2 | Nhóm giải tán: bạn mất quyền, thầy vẫn giảng; người hỏi sang nhóm mới | ĐẠT (ghi nhận **K-3**) |
| M-B3 | Rời nhóm, sang nhóm khác: mất quyền nhóm cũ, tên lời giảng cũ giữ nguyên, hỏi lại câu đó ở nhóm mới được | ĐẠT |
| M-C1 | Tự đóng 14 ngày đúng ranh; lời giảng ngày 10 gia hạn; câu đã đóng thì hỏi lại được | ĐẠT |
| M-C2 | 3 câu/ngày qua nửa đêm giờ VN; 06:59–07:01 (nửa đêm giờ quốc tế) không reset | ĐẠT |
| M-C3 | Câu bị thầy xóa không tính vào 5 câu đang mở | ĐẠT |
| M-D1 | Ảnh rỗng, chỉ tiền tố `data:`, hỏng, PNG, đúng 800 KB, 800 KB + 1 byte, base64 có xuống dòng; không để file rác trên Drive | ĐẠT (ghi nhận **K-2**, **K-13**) |
| M-D2 | Ảnh của lời bị báo cáo: bạn không tải được, thầy tải được, người ngoài đoán mã không được | ĐẠT |
| M-E1 | Độ dài đúng ranh 9/10/600/601, 19/20/1500/1501; khoảng trắng đầu cuối; NFD; emoji; 10 dấu chấm | ĐẠT (ghi nhận **K-16**) |
| M-E2 | Từ cấm có dấu / không dấu / hoa / viết liền / thay số; từ thầy thêm; số điện thoại, link; hằng số Vật lý dài | ĐẠT (ghi nhận **K-10**, **K-11**, **K-12**) |
| M-F1 | Phòng hẹn 23:45; 23:44 chờ; 23:50 làm; 00:00 đóng; hẹn đúng 15 phút sau | ĐẠT |
| M-F2 | Nộp đề chung 00:05 và 3 giờ sau giờ đóng | ĐẠT (ghi nhận **K-4**) |
| M-F3 | Nhóm 4: 1 nộp không thưởng, 2 nộp cả hai +10 đúng 1 lần, 3 và 4 +10; mỗi em 1 lượt; nhóm 3 cần 2 bạn | ĐẠT |
| M-F4 | Người ngoài nhóm gọi phòng bằng mã: bắt đầu / nhận lời / so sánh đều bị chặn | ĐẠT |
| M-G1 | `HOI_DAP_XP = 0`: không XP, thông báo không ghi XP, không "ăn" suất; trả về 10 thì lời sau được XP; `HOI_DAP_XP_NGAY = 0` | ĐẠT (ghi nhận **K-1**) |
| M-G2 | `HOI_DAP_XP = 50 > HOI_DAP_XP_NGAY = 30`; `7` / `30` | ĐẠT (ghi nhận **K-1**) |
| M-G3 | Đã chạm trần ngày, lời tiếp theo được Hiểu rồi | ĐẠT (ghi nhận **K-7**) |
| M-G4 | `CHO_NHOM = KHONG` giữa lúc đang làm đề chung | ĐẠT |
| M-G5 | `CHO_PHONG_HOC` tắt rồi bật lại | ĐẠT (ghi nhận **K-14**) |
| M-H1 | Nộp bài thường: đọc/ghi Sheet bật = tắt Pha 16 (đọc 10, ghi 3) | ĐẠT |
| M-H2 | Mở trang chủ / thẻ Nhóm không có việc mới: 0 lần ghi | ĐẠT |
| M-I1 | Bạn không thấy bài làm người hỏi, không thấy ai báo cáo, không có mã HS | ĐẠT |

### Giao diện (`tests/pha16-kiem-thu.e2e.js`, 390×844 sáng/tối, 1280×860)
| Mã | Kiểm tra | Kết quả |
|---|---|---|
| G-1a,b,d | Tab tới "✍️ Giảng", Enter mở ô soạn (focus vào ô chữ), Enter trên "Gửi" | ĐẠT |
| G-1c | Tab từ ô chữ tới "📷 Thêm ảnh" | ghi nhận **K-5** |
| G-1e | Trang câu hỏi: mọi nút ≥ 44 px | ĐẠT |
| G-2a | PNG trong suốt → JPEG nền trắng | ĐẠT |
| G-2b | Ảnh 6000×4500, 26 MB → 1600×1200, 447 KB, 0,5 giây | ĐẠT |
| G-2d | File chữ đuôi .jpg → "Không đọc được ảnh" | ĐẠT |
| G-3a | Nút 🚩 ≥ 44×44 px | ĐẠT |
| G-3b | Hộp xác nhận báo cáo nhận focus | ghi nhận **K-6** |
| G-3c,d | Báo cáo → ẩn ngay trên máy người báo; người hỏi mở lại cũng thấy ẩn | ĐẠT |
| G-4a,b,c | Chuỗi 160 ký tự liền + công thức 20 phân số: 390 px không tràn; thẻ Nhóm dòng ≥ 44 px | ĐẠT |
| G-5a,b | Mở hộp hẹn bằng Enter, focus vào hộp; role=dialog, aria-modal, aria-labelledby | ĐẠT |
| G-5 (Tab) | Tab / Shift+Tab giữ trong hộp; Esc trả focus | ghi nhận **K-6** |
| G-5 (mũi tên) | Mũi tên đổi "Giờ hẹn" | ghi nhận **K-9** |
| G-5c | Space chọn mốc giờ, focus giữ lại | ĐẠT |
| G-5d | Hộp hẹn: nút / ô chọn ≥ 44 px | **KHÔNG ĐẠT** (**K-8**) |
| G-5e,f | Esc đóng hộp; hẹn bằng Enter | ĐẠT |
| G-6a,b,c | So sánh: không tên, dữ liệu không có mã / tên, 390 px | ĐẠT |
| G-7a→d | Chế độ tối: nền tối, tương phản ≥ 4,5 ở trang câu hỏi, ô soạn, thẻ Nhóm | ĐẠT |
| G-8 | 1280 px không tràn | ĐẠT |
| G-9 | Máy chủ cũ 1.8.0: 3 địa chỉ Pha 16 + Sổ tay | ĐẠT |

## 4. Lỗi tìm được
| Mã | Mức | Lỗi | Chỗ nghi ngờ |
|---|---|---|---|
| K-1 | **Vừa** | Trần XP giảng mất khi `HOI_DAP_XP_NGAY` < `HOI_DAP_XP` hoặc = 0 | `apiHoiDapHieu_`: `lim = Math.floor(hdXpNgay_() / xp)` = 0; `xpAward_` coi `lim` = 0 là "không giới hạn" (`if (lim)`) |
| K-2 | **Vừa** | Lời giảng "ok" + ảnh rỗng (hoặc trống hoàn toàn) được nhận, có thể lấy XP | `apiHoiDapGiang_` kiểm `str_(req.anh)` trước khi giải mã; `hdLuuAnh_` trả '' mà không báo lỗi |
| K-3 | **Vừa** | Câu hỏi ở nhóm cũ vẫn tính vào "5 câu đang mở", em không đóng được → kẹt 14 ngày | `apiHoiDapHoi_` (biến `mine` không lọc nhóm hiện tại); `apiHoiDapDong_` → `hdLayCau_` chặn em đã rời nhóm |
| K-4 | **Vừa** | Đề chung nộp sau 23:59 vẫn được nhận và tính thưởng "Học cùng nhau" | `practiceSubmit_` (nhánh `p.ph`) không so giờ nộp với `phHet_`; `phNhan_` / `phSoNop_` đếm mọi bài |
| K-5 | **Vừa** | "📷 Thêm ảnh" không dùng được bằng bàn phím | `app.js` `hdSoanHtml`: `<label class="btn">` bọc `<input type="file" hidden>` (không có tabindex / nút thật) |
| K-6 | **Vừa** | Hộp hẹn không giữ focus khi Tab, Esc không trả focus về nút mở; hộp xác nhận Báo cáo không nhận focus | `common.js` `modal()` (không có bẫy focus, không nhớ phần tử mở); `confirmBox` |
| K-7 | Nhẹ | Đã chạm trần XP giảng trong ngày (thực nhận 0) nhưng thông báo trang chủ ghi "+10 XP", nhãn "Đã hiểu · em +10 XP" | `hdSuKien_` và `hdView_` (`duocXp`) suy ra XP từ cột `thuong`, không từ nhật ký XP |
| K-8 | Nhẹ | Hộp hẹn: nút đóng "×" chỉ 25×11 px, ô chọn bài 42 px (< 44) | `app.js` `phHenDlg` (`button.linklike[data-close]`, `#phBai`) |
| K-9 | Nhẹ | "Giờ hẹn" khai báo `role="radiogroup"` nhưng phím mũi tên không đổi lựa chọn | `app.js` `phHenDlg` |
| K-10 | Nhẹ | Từ tục lọt: "đ.m", gõ không dấu ("deo hieu", "vai lon"), viết liền ("đéohiểu"), thay số ("đ3o"); từ thầy thêm có dấu thì bản không dấu lọt (và ngược lại). Đặc tả có chủ ý không so bản bỏ dấu; nút 🚩 là lưới an toàn | `hdCam_` |
| K-11 | Nhẹ | Số điện thoại có dấu chấm ("0912.345.678") và link không có http/www ("facebook.com/…", "zalo.me/…", "bit.ly/…") lọt | `hdLoiChu_` |
| K-12 | Nhẹ | Chặn nhầm hằng số Vật lý ≥ 9 chữ số: "c = 299792458 m/s", "$N_A = 6{,}022140857.10^{23}$" bị báo "giống số điện thoại" | `hdLoiChu_` (regex `\d(?:[ \-]?\d){8,}`) |
| K-13 | Nhẹ | Ảnh base64 hỏng bị báo "Ảnh quá lớn" (đáng lẽ "Ảnh không đọc được") | `hdLuuAnh_` (nhánh `bytes.length < 4`) |
| K-14 | Nhẹ | Tắt rồi bật lại `CHO_PHONG_HOC`: phòng đang chờ trước đó sống lại (đặc tả §9: "phòng đang chờ coi như hủy") | `phTrangThai_` / `phView_` (tắt chỉ ẩn, không đánh dấu HUY) |
| K-15 | Nhẹ | Lời giảng đầu tiên của bạn **đã bị khóa** được Hiểu rồi thì "ăn" suất XP của câu hỏi: không ai nhận, bạn giảng sau cũng không | `apiHoiDapHieu_` (đặt `thuong` trước khi kiểm `trangThai === 'KHOA'`) |
| K-16 | Nhẹ | Độ dài tính theo đơn vị UTF-16: 5 emoji (🙋×5) đủ "10 ký tự"; 300 chữ gõ dạng tổ hợp (NFD) bị báo quá 600; câu hỏi ".........." gửi được | `apiHoiDapHoi_` / `apiHoiDapGiang_` (`noiDung.length`), `hdSoanWire` |

Thông tin (không phải lỗi): bạn đã rời nhóm vẫn nhận XP khi người hỏi ở nhóm cũ bấm Hiểu rồi lời giảng cũ (khớp "lời giảng vẫn ở lại nhóm cũ"). Người giảng bị báo cáo thấy lời của chính mình cũng ẩn.

## 5. Cách tái hiện
- **K-1:** Cài đặt `HOI_DAP_XP = 50`, `HOI_DAP_XP_NGAY = 30` (hoặc `HOI_DAP_XP_NGAY = 0`). Em A hỏi 3 câu, em B giảng cả 3, A bấm Hiểu rồi cả 3 → B nhận 150 XP (hoặc 30 XP khi trần = 0). `ONLY=M-G2 node tests/pha16-kiem-thu.test.js`.
- **K-2:** Gọi `hoiDapGiang {id, noiDung: "ok", anh: "data:image/jpeg;base64,"}` → được nhận, lời giảng "ok" không ảnh. Giao diện chặn được vì nút Gửi tắt, nhưng gọi thẳng API là qua. `ONLY=M-D1`.
- **K-3:** Em có 5 câu hỏi đang mở trong nhóm Photon. Thầy xóa nhóm (hoặc xếp em sang nhóm khác). Em sang nhóm mới bấm Hỏi nhóm → "Em đang có 5 câu hỏi chưa xong"; mở câu cũ để đóng → "Em chỉ làm được việc này với câu hỏi của nhóm em". `ONLY=M-B2`.
- **K-4:** Hẹn đề chung, 23:50 bạn A nộp. 23:58 bạn B bấm Vào làm đề, để máy tới 03:00 sáng rồi nộp → bài được nhận (ghi chú "Nộp muộn"), cả A và B +10 XP. `ONLY=M-F2`.
- **K-5:** Mở một câu hỏi, bấm Tab tới "✍️ Giảng", Enter, Tab tiếp: focus nhảy ra đầu trang, không qua "📷 Thêm ảnh". `tests/pha16-kiem-thu.e2e.js` G-1c.
- **K-6:** Thẻ Nhóm → "Làm đề chung" bằng Enter → trong hộp bấm Tab nhiều lần: focus ra các nút "Cổ vũ" phía sau. Esc: focus về đầu trang. Ở trang câu hỏi bấm 🚩 bằng Enter: focus vẫn ở 🚩, phải Tab mới tới "Báo cáo". G-3b, G-5. Ảnh `kt16-04-hop-hen-ban-phim.jpg`.
- **K-7:** Đặt `HOI_DAP_XP_NGAY = 10`. B được Hiểu rồi 1 lần (10 XP). Câu khác, B giảng, A bấm Hiểu rồi → B không nhận XP nhưng trang chủ B ghi "… đã hiểu nhờ em giảng · +10 XP". `ONLY=M-G3`.
- **K-8, K-9:** mở hộp hẹn ở 390 px; đo nút "×" và ô chọn bài; bấm mũi tên phải trên "Giờ hẹn". G-5d.
- **K-10 → K-13, K-16:** `ONLY=M-E node tests/pha16-kiem-thu.test.js` và `ONLY=M-D1` in từng chuỗi lọt / bị chặn nhầm.
- **K-14:** Hẹn phòng cho 1 giờ sau, thầy đặt `CHO_PHONG_HOC = KHONG` rồi `CO` → thẻ Nhóm hiện lại đúng lời hẹn cũ. `ONLY=M-G5`.
- **K-15:** B giảng câu hỏi của A, thầy khóa B, A bấm Hiểu rồi lời của B, rồi C giảng và A bấm Hiểu rồi lời của C → C không có XP. `ONLY=M-B1`.

## 6. Đề nghị
- Sửa K-1 → K-6 trước khi gộp (K-1, K-2, K-4 chạm luật XP; K-3 làm em kẹt không hỏi được; K-5, K-6 là yêu cầu bàn phím của đặc tả).
- K-7 → K-16 sửa trong cùng đợt nếu nhanh; K-10 (lọc không dấu) cần thầy quyết vì đặc tả đã chọn không so bản bỏ dấu.
- Sau khi sửa: chạy lại `tests/pha16-kiem-thu.test.js` (các dòng GHI NHẬN tương ứng phải mất) và `tests/pha16-kiem-thu.e2e.js` (G-5d phải đạt).

## 7. Chạy lại trên bản người làm đang sửa (Code.gs 1.17.1, chưa commit, 18/12 02:43)
`node tests/pha16-kiem-thu.test.js`: 26/26 ca đạt, **18 ghi nhận** (bản 1.17.0: 26). Trên bản dở này:
- **Đã hết:** K-1 (trần XP giảng), K-11 (số điện thoại có dấu chấm, link facebook.com / zalo.me / bit.ly), K-12 (hằng số Vật lý dài).
- **Đỡ một phần:** K-4 — nộp 3 giờ sau giờ đóng không còn +10 XP, nhưng nộp lúc 00:05 vẫn được +10 XP và bài trễ vẫn được nhận.
- **Còn nguyên:** K-2, K-3, K-7, K-10, K-13, K-14, K-15, K-16. K-5, K-6, K-8, K-9 (giao diện) em chưa chạy lại vì `app.js` mới đổi 1 dòng sau lượt e2e của em.
Em không sửa gì vào bản dở này. Khi người làm commit, chạy lại cả hai file kiểm thử của em để chốt.
