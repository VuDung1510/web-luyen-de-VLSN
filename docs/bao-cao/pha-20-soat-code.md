# Pha 20 — Soát code (vai độc lập)

Phạm vi: `git diff d0a8673 HEAD` (commit `7b8042f`) với `index.html`, `assets/js/app.js`, `common.js`, `so-tay.js`, `assets/css/style.css`, `apps-script/Code.gs` 1.21.0. Đối chiếu `docs/spec/pha-20-don-giao-dien.md` và `00-quy-trinh.md` mục 1, 2, 5, 6. Phần `tests/` không soát.

## Tóm tắt cho giáo viên
- Không thấy lộ đáp án, không thấy câu của đề đang mở lọt vào "Sửa câu sai".
- **1 lỗi Nặng:** em chưa có câu sai nào mở Sổ tay, bấm nút chính "Làm đề nhanh" thì ra trang không tồn tại.
- **2 lỗi Vừa:** rời trang vào đề sớm thì trang đó vẽ đè lên trang mới; ô "Sửa câu sai" ở trang chủ sang hôm sau vẫn ghi "Hôm nay sửa xong rồi".
- 9 điểm Nhẹ.
- Kết luận: **CHƯA ĐẠT**. Ba lỗi trên sửa ít dòng, chỉ ở giao diện, không phải dán lại Code.gs.

## Phát hiện

Cột "Xác minh": *chạy* = tái hiện bằng mã thật trong Node (gas-shim cho máy chủ; DOM giả tối giản cho giao diện, không phải trình duyệt thật); *đọc* = theo luồng mã.

| # | Mức | File:dòng | Tình huống gây lỗi | Cách sửa đề nghị | Xác minh |
|---|---|---|---|---|---|
| 1 | **Nặng** | `assets/js/so-tay.js:117` | `'<a … href="${quickHref}">'` nằm trong nháy đơn nên không được thay giá trị. Em chưa sai câu nào mở `#/so-tay`: nút chính "Làm đề nhanh" có địa chỉ đúng nguyên văn `${quickHref}`, bấm là rời web sang trang 404. Xảy ra với mọi máy chủ có Sổ tay và luyện tập đang bật. | Đổi nháy đơn thành nháy ngược. Thêm kiểm thử bấm nút này. | chạy |
| 2 | **Vừa** | `assets/js/app.js:419-488` (`viewExamIntro`) | Sau `await` không so lại màn đang xem. Em chạm vào một đề, đang "Đang tải" thì về Trang chủ (hoặc mở mục khác): khi dữ liệu về, màn vào đề vẽ đè lên màn mới, địa chỉ vẫn là `#/`. Thiếu kiểm tra có từ trước, nhưng Pha 20 bắt cả màn chờ thêm Sổ tay tới 4 giây nên dễ gặp hơn nhiều. Nhánh `catch` cũng vẽ đè tương tự. | `const my = App.currentView();` ở đầu; sau `await` và trong `catch`: `if (App.currentView() !== my) return;`. | chạy |
| 3 | **Vừa** | `assets/js/so-tay.js:70-78, 731-745` (`nbHomeBanner` → `nbFetch()`) | Trang chủ dùng bản Sổ tay lưu trên máy, không có hạn và không hỏi lại máy chủ. Máy chủ mới: hôm trước sửa xong, hôm sau ô vẫn ghi "Hôm nay sửa xong rồi" dù các câu đã làm lại được; bấm cũng không vào làm luôn. Tương tự, "N câu chờ đề đóng" vẫn còn sau khi đề đã đóng. Chỉ hết khi em mở Sổ tay hoặc nộp một bài. Trái với mục đích `mai` / `cho` ở B1. | Vẽ bản lưu trước rồi gọi ngầm `notebook` và vẽ lại; ít nhất coi bản lưu khác ngày hoặc quá vài phút là cũ (bản lưu đã có mốc `t`). | chạy |
| 4 | Nhẹ | `assets/js/app.js` (bộ nghe `[data-suacau]`, dòng 2934) + `common.js:492` | Ô "Sửa câu sai" ở trang chủ là thẻ `<a>`, `disabled` không có tác dụng. Chạm lại trong lúc chờ máy chủ: gọi `startPractice` lần hai (máy chủ có mục tiêu điểm thì hộp mục tiêu hiện lại), có thể tạo hai đề; nếu lỗi thì chữ trên ô kẹt ở "Đang xử lý…". | Dùng `<button>`, hoặc bỏ qua khi thẻ đang bận (`aria-busy`). | chạy (không có hộp mục tiêu) |
| 5 | Nhẹ | `assets/js/app.js:2081, 2224` | `viewHoiDap`, `viewPhong` còn gọi `setNav('achieve')`, mục này đã bỏ khỏi menu. Lệnh ghi đè `setNav('group')` của `route()`, nên hai trang này không có mục nào sáng. | Xóa hai dòng. | chạy |
| 6 | Nhẹ | `assets/js/common.js:558, 570, 594, 602-606, 620, 666` | Trang kết quả của học sinh còn gọi em là "bạn": "Bạn chưa chọn đáp án", "Bạn đúng x/4 ý", "Bạn đã vượt xa mục tiêu!", "🎉 Bạn làm đúng tất cả các câu!"… Chưa đạt A7. | Đổi sang "em"; dòng 558, 570 dùng chung với trang quản trị thì bỏ chủ ngữ như các dòng khác. | đọc |
| 7 | Nhẹ | `assets/js/app.js:2835-2837` | Bấm "Xem thêm N bài" bằng bàn phím: cả trang vẽ lại, nút biến mất, con trỏ rơi về đầu trang. | Vẽ xong thì đưa focus tới hàng thứ 31 (hàng mới đầu tiên). | đọc |
| 8 | Nhẹ | `assets/js/app.js:91-113` | Khung tên mở bằng bàn phím: Tab qua khỏi "Đăng xuất" thì khung vẫn mở và che nội dung (chỉ đóng bằng Esc hoặc chạm chuột). | Đóng khi `focusout` ra ngoài `#userBox`. | đọc |
| 9 | Nhẹ | `assets/js/app.js:2833` | Ô số "Bài đã làm" chỉ đếm đề thi, còn danh sách ngay dưới, trong tab cùng tên, gồm cả bài luyện. Em làm 3 đề thi, 10 bài luyện thấy "3" trên danh sách 13 hàng. | Ghi "Đề thi đã làm", hoặc đếm cả hai. | đọc |
| 10 | Nhẹ | `assets/js/app.js:2903, 2967` | Em tự bấm mở "Tự tạo đề" khi màn đang hiện bản lưu; dữ liệu mới về và khác bản lưu thì khối thu lại, số câu đang gõ dở (chưa có sự kiện nhập) và con trỏ mất. | Khi vẽ lại, giữ trạng thái `open` của `#ptBuilder`. | đọc |
| 11 | Nhẹ | `apps-script/Code.gs:4185` (`nbCompute_`) | Khóa đệm `nb_…` không đổi dù mục có thêm `_dung`. Trong tối đa 6 giờ sau khi dán 1.21.0, em đã làm đúng lại trước lúc dán vẫn được mời sửa lại chính các câu đó trong ngày (`san` 2 thay vì `mai` 2). Tự hết, không sai điểm. | Đổi tiền tố khóa, ví dụ `nb2_` (cả `nbPatchCache_`). Không bắt buộc. | chạy |
| 12 | Nhẹ | `assets/js/app.js:295` | Mã chết: `tok` trong `loadHome` không còn dùng sau khi bỏ khóa đệm `history`. | Xóa. | chạy (eslint) |

## Đã kiểm và ổn

**Bảo mật**
- 45 đề khắc phục dựng ngẫu nhiên (`SUA_CAU`, `ON_NHANH`, `MUOI_CAU`; 300 câu; kho luyện tập có đủ câu trùng với đề đang mở): 0 câu thuộc đề đang mở, 0 câu kèm đáp án hay lời giải. Câu gốc qua `nbRedoQid_`, câu tương tự qua `practiceCandidates_`, cả hai đều chặn câu của đề đang mở.
- `suaCau` chỉ trả số đếm và cờ, không trả mã câu. Trường nội bộ `_dung` bị `nbPublicItem_` lọc.
- Chuỗi từ dữ liệu ghép vào `innerHTML` ở phần mới (tên đề, tên em, tên nhóm, chương, bài, loại lỗi, trạng thái) đều qua `esc`; mã đề, mã bài qua `encodeURIComponent`. Không có PIN, mật khẩu trong diff mã nguồn.

**Máy chủ**
- 36 tình huống ngẫu nhiên: `practiceMeta` và `notebook` trả cùng `suaCau`; có `san` hoặc `tuongTu` thì `practiceStart` luôn dựng được, không có thì luôn báo lỗi; số câu không ít hơn số đã hứa.
- Thiếu trang `LuyenTap`: hai lời gọi vẫn chạy.
- Đệm mục lục kho: cất khối trước, bản đầu sau cùng; mã `lan` chặn ghép khối của hai lần đọc; thiếu mảnh, lệch độ dài, sai số hàng đều trả `null` và đọc lại kho. Mỗi mảnh ≤ 90 000 byte, mỗi khối ≤ 800 000 ký tự và ≤ 2 MB, tối đa 12 khối, sống 10 phút. Tóm tắt câu bị loại chia khối theo đúng thứ tự hàng khớp với `bankUnpack_`. Kho rỗng chạy được (đọc mã và `tests/pha20.test.js`, không chạy lại bộ test này).
- Các biến đã xóa (`TEXT_SHEETS`, `XP_TINH_HUONG`, `NV_NHOM`, `HH_HANG`) và khóa `bkx_` không còn nơi dùng.

**Tương thích (đọc mã, đối chiếu `tests/fixtures`)**
- 1.20.4 và 1.8.0: không có `suaCau` thì trang Luyện tập dùng `CAU_SAI`, Sổ tay dùng `ON_NHANH`; không gửi `SUA_CAU`. Thông báo lỗi cũ "Chưa dựng được đề" vẫn mở hộp mời làm đề nhanh.
- 1.5.0: không có Sổ tay, ô "Sửa câu sai" chỉ là đường tới Luyện tập. 1.0.0: không gọi `myResults` loại `luyen`, ẩn ô "Yếu nhất".
- Web cũ gọi 1.21.0: `soCauSai`, `CAU_SAI`, `ON_NHANH`, `MUOI_CAU` còn nguyên; web cũ không dò câu chữ nào đã đổi.

**Giao diện**
- Ô chính: bài làm dở của đúng tài khoản và còn giờ → đề chưa làm đóng sớm nhất → đề nhanh → báo trống. Đề không hẹn giờ đóng xếp sau.
- Khóa `ketqua` được xóa khi nộp bài; không còn nơi đọc hay ghi `history`, `history_luyen`. Bài giữ điểm không tính vào trung bình.
- "Ôn chương này" gửi `TU_TAO` với số câu 5–40 hợp lệ; lỗi tải thì ô tự ẩn, không chặn trang.
- `eslint` (no-undef, no-unused-vars, no-template-curly-in-string) trên bốn file mã: ngoài mục 1 và 12, không có tên chưa khai báo hay mã chết mới.

## Chưa kiểm
- Không chạy bộ e2e, `chay-tat-ca.js` hay trình duyệt thật vì lượt kiểm thử đầy đủ đang chạy. Bố cục, tràn ngang, chiều cao đầu trang (TC-20.1, 20.3, 20.5) để người kiểm thử.
- Giới hạn thật của CacheService chỉ kiểm bằng gas-shim.

## Kết luận
**CHƯA ĐẠT.** Cần sửa mục 1, 2, 3 rồi soát lại vòng 2. Nên sửa luôn mục 4, 5, 6 vì rất ngắn. Các mục còn lại không chặn.

## Người làm đã sửa (24/12/2026)
Đã kiểm lại từng mục trong mã; cả 12 mục đều đúng và đã sửa.

| Mục | Cách sửa | Kiểm lại |
|---|---|---|
| 1 | Nút "Làm đề nhanh" ở Sổ tay trống dẫn đúng chỗ | `pha20.e2e`: nút chính của mọi trang trống không trỏ sai |
| 2 | Màn vào đề không vẽ khi em đã sang màn khác | `pha20.e2e`: rời màn lúc đang tải |
| 3 | Trang chủ vẽ bản lưu trước; bản lưu quá 10 phút thì hỏi lại máy chủ | `pha20.e2e`: số câu lưu từ hôm trước được cập nhật (mã cũ trượt bài này) |
| 4 | Chạm hai lần vào "Sửa câu sai" chỉ gửi một lần | `pha20.e2e`: bấm đúp, đếm lời gọi |
| 5–8, 10, 12 | Sửa như đề nghị | Đọc lại mã, các bộ e2e liên quan |
| 9 | Ô số ghi "Đề đã làm" | Đọc lại mã |
| 11 | Khóa đệm đổi thành `nb2_` | `pha20.test`, toàn bộ phần máy chủ |

**Lỗi tìm thêm khi sửa (Vừa):** ngay sau khi phát hành, máy em còn nhớ một phần bản cũ thì trang mới ghép với mã cũ (báo lỗi ở trang chủ) hoặc trang cũ ghép với mã mới (trang trắng), kéo dài tới 10 phút. Đã thêm số bản `?v=20` vào mọi đường dẫn `assets/` của hai trang và một lần tự tải lại khi thiếu file. Đã thử cả hai chiều với bản `main` đang chạy: đăng nhập và trang chủ hiện bình thường.
