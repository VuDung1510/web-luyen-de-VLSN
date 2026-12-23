# Pha 15 — Kiểm thử (vai độc lập)

Bản kiểm: nhánh hiện tại, commit `6ae0325` (Code.gs **1.16.0**, giao diện Pha 15), chưa qua soát code.
Đối chiếu: `docs/spec/pha-15-loai-de-biet-danh.md` (Q1–Q8 thầy duyệt 16/12/2026, mục "Kiểm thử"), `CLAUDE.md`.
Em viết kịch bản theo đặc tả, tự nghĩ ca biên / ca phá / ca người dùng thật. Em chỉ đọc code để tra tên lệnh, tên cột. Em không sửa code sản phẩm, không commit.

File kiểm thử thêm:
- `tests/pha15-kiem-thu.test.js`: máy chủ, 26 ca (mã M-…). Ca "GHI NHẬN" in ra lỗi tìm thấy nhưng không làm hỏng bộ test. Chạy bản khác: `CODE_PATH=<Code.gs> node tests/pha15-kiem-thu.test.js`.
- `tests/pha15-kiem-thu.e2e.js`: giao diện như học sinh thật, 30 kiểm tra (mã G-KT…), 390×844 sáng/tối, 1280×800 sáng/tối, bàn phím, ô bấm, tương phản, giáo viên, trang cũ. File **tự chạy dev-server trong cùng tiến trình** (để ghi thẳng vào Sheet giả như thầy sửa tay) và tự tắt khi xong: `PORT=8841 HS_MAU=20 node tests/pha15-kiem-thu.e2e.js [thư mục ảnh]`.

Ảnh chụp: `anh/pha-15/kiem-thu/kt15-01` … `kt15-12` (chụp khi chạy e2e, sau khi người làm sửa).

## Tóm tắt cho giáo viên
- **Kết luận: ĐẠT có điều kiện.** Không có lỗi Nặng. Có **5 lỗi Vừa** nên sửa trước khi gộp, **9 lỗi Nhẹ**.
- Các luật chính chạy đúng ở ca biên:
  - Loại đề: thầy gõ tay "Thi đua", "luyện tập" trên Sheet vẫn nhận đúng; giá trị lạ là Kiểm tra.
  - Đề Kiểm tra: 1 giây trước giờ đóng vẫn chờ; đúng phút đóng thì hiện bảng (cả khi trang em còn đệm cũ, bảng tự cập nhật).
  - Đề Thi đua giới hạn lớp: em lớp khác gõ thẳng địa chỉ đề vào trình duyệt chỉ thấy "Không tìm thấy đề", không lộ biệt danh.
  - Bảng biệt danh: không có mã, tên, lớp trong dữ liệu gửi về.
  - Hai em bấm lưu cùng một biệt danh cùng lúc trên hai máy: đúng một em được, em kia được báo "Đã có bạn dùng".
  - Đổi biệt danh qua nửa đêm Chủ nhật → thứ Hai **giờ Việt Nam** đúng (lúc đó giờ quốc tế vẫn là Chủ nhật).
  - XP tuần: em bị khóa tài khoản, em đã xóa không lên bảng; tuần trước chỉ lấy đúng tuần liền trước.
  - Xem mọi bảng: **0 lần ghi Sheet**. Nộp đề Thi đua đọc / ghi như đề Kiểm tra.
  - Biệt danh có mã HTML (ghi tay trên Sheet) hiện nguyên chữ, không chạy mã, cả ở trang thầy.
  - Biệt danh 20 ký tự rộng nhất ("WWWWWWWWWW WWWWWWWWW") không tràn ngang ở 390 px.
  - Hộp biệt danh: Tab / Shift+Tab không ra khỏi hộp, Esc đóng và trả focus về link "Đổi biệt danh", nút cao 44 px, chữ tối đọc được.
- **Nên sửa (Vừa):**
  - **L-V1.** Biệt danh máy gán **trùng nhau**: HS0004 và HS0022 cùng là "Tên Lửa Hiền Hòa"; 96 cặp trùng trong 500 mã. Bảng Thi đua hiện hai dòng cùng tên.
  - **L-V2.** Em đặt biệt danh **bằng họ tên thật của chính mình** được nhận, nên bảng biệt danh lộ tên thật. Một phần tên bạn khác ("Văn An", "An Nguyễn") cũng được nhận.
  - **L-V3.** Đề Kiểm tra: em bắt đầu sát giờ đóng, xem bảng, rồi **nộp sau giờ đóng 3 giờ** vẫn đứng hạng 1 bảng tên thật. Pha 17 sẽ thưởng theo bảng này.
  - **L-V4.** **Từ tục lọt bộ lọc**:
    - viết liền: "Fuckboy", "Địtcon", "Concặc";
    - số thay chữ: "L0n", "Đ1t";
    - chữ Nga giống chữ Việt: "Con Lоn Lắc";
    - chữ to / đậm kiểu toán học: "ｆｕｃｋ", "𝐟𝐮𝐜𝐤".
  - **L-V5.** **Mạo danh:** em đặt được biệt danh nhìn **giống hệt** biệt danh của bạn khác, bằng chữ Nga hoặc chữ toàn hình.
- Lỗi Nhẹ: xem bảng ở mục 4 (L-N1 → L-N9).

## 1. Bộ kiểm thử đã chạy
| Lệnh | Kết quả |
|---|---|
| `node tests/pha15-kiem-thu.test.js` (mới) | 26/26 ca đạt, 12 ghi nhận (= các lỗi ở mục 4) |
| `PORT=8841 HS_MAU=20 node tests/pha15-kiem-thu.e2e.js` (mới) | 30/30 kiểm tra đạt, 4 ghi nhận, không lỗi JS |
| `node tests/pha15.test.js` (người làm) | 11/11 |
| `tests/pha15.e2e.js` (người làm, dev-server `PORT=8843 HS_MAU=20`) | 47/47 |
| `backend`, `importer`, `cache`, `pha13`, `pha14`, `pha14-kiem-thu` (`*.test.js`) | đạt (13, đạt, 17, 23, 18, 34) |

Em dùng cổng 8841–8843. Dev-server của em (8843) em đã tắt; bản e2e tự tắt.

## 2. Bảng ca → kết quả
### Máy chủ (`tests/pha15-kiem-thu.test.js`)
| Mã | Ca | Kết quả |
|---|---|---|
| M-A1 | Loại đề gõ tay trên Sheet: "Thi đua", "luyện tập", " THI_DUA ", "KIỂM TRA", "TD", số, ô trống; gửi `loaiDe` là mảng / object / null | ĐẠT |
| M-A2 | Thi đua lớp "12a1 ; 12A2": khớp không phân biệt hoa thường. Lớp khác không thấy đề, không xem bảng hay bắt đầu qua mã đề. Đề Kiểm tra giới hạn lớp và đề nháp cũng chặn | ĐẠT |
| M-B1 | Kiểm tra: giờ đóng −1 giây thì chờ (có điểm em, không lộ tên). Đúng phút đóng thì có bảng. Thầy luôn thấy | ĐẠT |
| M-B2 | Bắt đầu sát giờ đóng, xem bảng, nộp sau 3 giờ | ĐẠT (ghi nhận **L-V3**) |
| M-B3 | Thầy bấm Đóng đề sớm (trạng thái DONG). `BXH_AN_TEN` với tên 1 chữ, 2 chữ | ĐẠT (ghi nhận **L-N5**) |
| M-C1 | Bảng Luyện tập chỉ có các trường hang, bietDanh, diem, thoiGianLam, laToi, nhanVat, cap. Thử biệt danh = họ tên mình | ĐẠT (ghi nhận **L-V2**) |
| M-C2 | `bietDanhCuaEm` chỉ có 5 trường; 30 lượt gợi ý không trùng biệt danh đang dùng (cả biệt danh máy gán) | ĐẠT |
| M-C3 | Biệt danh máy gán có trùng không (TC-15.7) | ghi nhận **L-V1** |
| M-C4 | Bạn cùng nhóm ghép biệt danh qua nhân vật + cấp | ghi nhận **L-N9** |
| M-D1 | Ký tự lạ bị từ chối: zero-width, ZWJ, soft hyphen, đảo chiều, tab, xuống dòng, emoji, dấu câu, HTML. NBSP được gọn thành dấu cách | ĐẠT |
| M-D2 | Chữ tổ hợp (NFD) chuẩn về NFC | ĐẠT |
| M-D3 | Từ cấm: các ca đặc tả nêu đều chặn. Không chặn oan "Ngưu Lang", "Cá Ngừ", "Hạt Lớn", "Bưởi"… Ca lách luật | ĐẠT (ghi nhận **L-V4**) |
| M-D4 | Mạo danh bằng chữ đồng dạng; tên toàn chữ ngoại | ghi nhận **L-V5**, **L-N7** |
| M-D5 | `ten` là mảng / object / null / undefined thì có lỗi rõ ràng; `true`; số điện thoại | ĐẠT (ghi nhận **L-N8**) |
| M-E1 | Hai em cùng tải gợi ý, cùng đặt một tên: em sau bị từ chối. Khác hoa thường, không dấu, không cách, thừa cách đều tính là trùng. Lưu lại đúng tên đang dùng không tốn lượt | ĐẠT |
| M-E2 | Chủ nhật 23:50 VN đổi; 23:59:59 bị từ chối (báo đúng ngày thứ Hai); 00:00:00 thứ Hai đổi được (giờ quốc tế vẫn Chủ nhật) | ĐẠT |
| M-E3 | Thầy sửa biệt danh của em đã đổi trong tuần thì em vẫn chờ thứ Hai. Thầy bị chặn khi đặt tên thật của em khác hay HTML; mã HS sai báo lỗi. Khóa / mở khóa đúng. Học sinh không gọi được lệnh của thầy | ĐẠT |
| M-E4 | Lưu đúng biệt danh máy gán | ghi nhận **L-N6** |
| M-F1 | XP tuần: em bị khóa mất khỏi bảng sau đệm; em đã xóa cũng không có trên bảng | ĐẠT |
| M-F2 | Hai lớp "12/1" và "12.1" | ghi nhận **L-N1** |
| M-F3 | Em vắng 1 tuần không mang XP cũ sang "tuần trước". Thứ Hai 00:01 bảng tuần mới rỗng, "tuần trước" có tối đa 3 bạn | ĐẠT |
| M-F4 | Tắt `HIEN_BANG_XEP_HANG` thì tắt luôn XP tuần (`xhXpTuan=false`). `pham` lạ coi là lớp. Thầy gọi thì bị từ chối | ĐẠT |
| M-F5 | Bằng XP thì cùng hạng (1,1,1,1,5). Em hạng 14 có "bạn ngay trên". Không lộ mã / tên | ĐẠT |
| M-G1 | Xem bảng Kiểm tra, Thi đua, chọn đề, XP tuần (2 lần), biệt danh: 0 lần ghi. Nộp đề Thi đua đọc / ghi bằng đề Kiểm tra | ĐẠT |
| M-H1 | Ô "Ngày đổi biệt danh" hỏng ("abc", số, 2099, 31/02) không gây lỗi. Ô "Khóa biệt danh" = "có" / "x" / "TRUE" đều tính là khóa | ĐẠT |
| M-H2 | Biệt danh HTML ghi tay trên Sheet: máy chủ trả nguyên văn (giao diện phải tự thoát ký tự, xem G-KT1) | ĐẠT |

### Giao diện (`tests/pha15-kiem-thu.e2e.js`)
| Mã | Ca | Kết quả |
|---|---|---|
| G-KT1 | Biệt danh `<img onerror>` (ghi tay trên Sheet) ở bảng Thi đua, XP tuần cả trường; tên thật `<b>…<i onmouseover>` ở bảng Kiểm tra | ĐẠT: hiện nguyên chữ, không chạy mã |
| G-KT2 | Biệt danh 20 ký tự rộng / nhiều dấu ở 390 px: trang và từng dòng không tràn | ĐẠT |
| G-KT3 | Lần đầu mở mục Xếp hạng có mời chọn biệt danh không | ghi nhận **L-N2** |
| G-KT4 | Hộp biệt danh (tối): tự mở lần đầu; Tab ×14 và Shift+Tab ×6 không ra khỏi hộp; Enter gửi; gõ 2 ký tự thì báo ngay; Esc khi đang gõ thì đóng; mở bằng Enter rồi Esc thì focus về link | ĐẠT. Gõ "Fuckboy Photon" + Enter được nhận (**L-V4**) |
| G-KT5 | Mọi nút trong hộp cao ≥ 44 px; chữ phụ ở chế độ tối có tương phản 6,6 | ĐẠT |
| G-KT6 | Hai máy (390 và 1280) cùng bấm lưu "Quả Táo Rơi Nhanh" | ĐẠT: 1 được, 1 báo "Đã có bạn dùng" |
| G-KT7 | Đề Kiểm tra: trước giờ đóng có khung chờ, −1 giây vẫn chờ; đúng phút đóng, trang còn đệm cũ, thì tự sang bảng tên thật | ĐẠT |
| G-KT8 | Em 12A2 gõ URL bảng / trang làm đề "Thi đua riêng 12A1" thấy "Không tìm thấy đề", không lộ biệt danh, không có nút bắt đầu. Đề Thi đua mọi lớp: 12A2 thấy bảng chung 14 bạn | ĐẠT |
| G-KT9 | Mở 4 bảng (Thi đua, Luyện tập, Kiểm tra, XP tuần): `/__stats` ghi Sheet = 0 | ĐẠT |
| G-KT10 | Thành tích: biệt danh 20 ký tự không tràn. Thanh Theo đề / XP tuần và Lớp / Cả trường cao ≥ 44 px. Nút "Đổi" cao bao nhiêu | ĐẠT (ghi nhận **L-N3**) |
| G-KT11 | Chế độ tối 390: tương phản nhãn loại 6,5 / 6,8 / 5,8; dòng của em 10; không tràn | ĐẠT |
| G-KT12 | Thầy (1280): biệt danh HTML không chạy mã; đặt biệt danh = tên thật em khác thì bị từ chối, có thông báo | ĐẠT |
| G-KT13 | Trang cũ (giao diện Pha 14, `2442829`) còn mở, máy chủ 1.16.0 | Không lộ tên thật, không lỗi JS (ghi nhận **L-N4**) |
| G-KT14 | 1280×800 tối: bảng Thi đua có dòng em với biệt danh dài; XP tuần; không tràn | ĐẠT |

## 3. Kiểm thử khám phá (không thành lỗi)
- Từ ngắn so cả từ nên không chặn oan: "Ngưu Lang", "Cá Ngừ", "Ngũ" (khác "ngu"), "Bưởi" (khác "buoi"), "Hạt Lớn" (khác "lon"). Thiết kế tốt.
- Esc trong hộp biệt danh khi đang gõ: hộp đóng và mất chữ vừa gõ. Đây là hành vi thường gặp, em không xếp là lỗi.
- "Hộp chọn biệt danh hiện một lần" được nhớ trong trình duyệt. Em mở trên máy khác thì hộp hiện lại một lần nữa. Chấp nhận được.
- Tốc độ: bảng Kiểm tra, chọn đề và XP tuần đều không đọc Sheet nhờ bộ đệm. Bảng Thi đua đọc `ThanhTich` 1 lần (nhân vật + cấp), đúng đặc tả.

## 4. Bảng lỗi
Không có lỗi Nặng. Mức: **Vừa** = nên sửa trước khi gộp; **Nhẹ** = góp ý, sửa nhanh hoặc ghi cho thầy.

| Mã | Mức | Chỗ | Mô tả | Cách tái hiện | Đề xuất |
|---|---|---|---|---|---|
| L-V1 | Vừa | `apps-script/Code.gs:7893` `bdAuto_` (băm mã HS → danh từ, tính từ, độc lập) | Biệt danh máy gán trùng nhau, trái TC-15.7 "không trùng". HS0004 = HS0022 = "Tên Lửa Hiền Hòa"; HS0014 = HS0028 = "Mặt Phẳng Nghiêng". 96 cặp trùng / 500 mã. Phần lớn các em sẽ không tự chọn, nên bảng Thi đua và XP tuần có hai dòng cùng tên, em không biết dòng nào là bạn nào. Test của người làm chỉ đòi `set.size > 150/200`, tức là vẫn cho trùng. | M-C3 (in đủ cặp trùng, dựng bảng Thi đua có 2 dòng cùng tên) | Dùng song ánh theo số trong mã HS: `n = số mã`, `k = (n * a) mod (40×30)` với `a` nguyên tố cùng nhau với 1200, rồi `danh = k / 30`, `tinh = k mod 30`. Không trùng tới 1200 em. Tổ hợp dài quá 20 ký tự thì lấy k kế tiếp chưa dùng. Sửa test 7 thành `set.size === 200`. |
| L-V2 | Vừa | `Code.gs:7903` `bdLoi_` (bỏ qua `x.id === sid`; chỉ so họ tên đầy đủ / tên gọi) | Em đặt biệt danh = họ tên thật của chính mình ("Nguyễn Văn An") được nhận, nên bảng "biệt danh" hiện tên thật của em. Một phần tên bạn khác cũng được nhận: "Văn An", "An Nguyễn" (đảo thứ tự). Đặc tả: "không trùng tên thật của **bất kỳ** em nào"; riêng tư: "không có trường nào nối được biệt danh với tên thật". | M-C1 ("GHI NHẬN L-V2") | So cả với tên của chính em. Chặn khi biệt danh (không dấu) chứa từ 2 chữ liền nhau trở lên của họ tên bất kỳ em nào, hoặc chứa đủ mọi chữ của "đệm + tên". |
| L-V3 | Vừa | `Code.gs:8018–8022` (`xhHocSinh_` lấy mọi bài); `Code.gs:726, 808` (lượt làm còn hạn 6 giờ, nộp muộn chỉ ghi chú) | Đề Kiểm tra: em bắt đầu lúc còn 30 giây (máy cho tối thiểu 60 giây). Sau giờ đóng em xem bảng tên thật, rồi 3 giờ sau mới nộp ("Nộp muộn 179 phút") và vẫn đứng **hạng 1**. Trong 3 giờ đó em có thể hỏi đáp án bạn. Trái tinh thần Q2 ("làm xong mới biết thứ hạng"). Pha 17 thưởng "điểm thi cao" theo bảng Kiểm tra nên càng cần chặn. Cách nộp muộn có từ trước; Pha 15 làm nó thành lỗ hổng ở bảng. | M-B2 ("GHI NHẬN L-V3") | Bảng Kiểm tra bỏ bài có giờ nộp > `ketThuc` + 2 phút (hoặc có ghi chú "Nộp muộn"). Thầy vẫn thấy đủ ở trang Kết quả. Hoặc `submitExam` của đề có giờ đóng từ chối khi quá `ketThuc + GRACE`. |
| L-V4 | Vừa | `Code.gs:7872` `bdCam_` (từ ≤ 4 chữ chỉ so cả từ); `:7856` `bdTu_` (gộp ký tự lặp trong từng từ); `:7905` (cho mọi `\p{L}`); không có NFKC | Từ tục lọt bộ lọc: "Photonfuck", "Fuckboy Photon", "Địtcon Photon", "Concặc" (viết liền); "ÓcChó Photon" (gộp "cc" thành "c" làm hỏng phép so cụm); "L0n", "Đ1t" (số thay chữ); "Con Lоn Lắc", "Сặс" (chữ Nga); "ｆｕｃｋ", "𝐟𝐮𝐜𝐤" (chữ toàn hình, chữ toán học). Ở giao diện, gõ "Fuckboy Photon" + Enter được lưu. Thầy vẫn sửa / khóa được, nhưng bảng đã hiện cho cả trường. | M-D3; G-KT4 | (1) `normalize('NFKC')` trước khi xét. (2) Chỉ cho chữ Latin + số: `/^[\p{Script=Latin}\p{N} ]+$/u`. Cách này chặn cả chữ Nga, Hán, chữ toán học, và giải luôn L-V5, L-N7. (3) Các từ tục rõ, từ 3 chữ trở lên (fuck, địt, lồn, cặc, buồi, đéo, cứt), so như chuỗi con của `lien` theo bản có dấu. Bản không dấu thì giữ so cả từ để không chặn oan "lớn", "cục". (4) Đổi 0→o, 1→i, 3→e, 4→a, @→a trước khi so. (5) So cụm trên chuỗi chưa gộp ký tự lặp. |
| L-V5 | Vừa | `Code.gs:7861` `bdKhoa_` (bỏ mọi ký tự ngoài a–z0–9) | Mạo danh: bạn A dùng "Neutrino Tốc Hành". Em B đặt "N**е**utrino Tốc Hành" (е chữ Nga) được nhận, nhìn giống hệt. "Ｎｅｕｔｒｉｎｏ Tốc Hành" (chữ toàn hình) cũng được nhận. Bảng có hai dòng giống nhau; em có thể giả làm bạn để trêu. | M-D4 ("GHI NHẬN L-V5") | Như L-V4 (1)(2). |
| L-N1 | Nhẹ | `Code.gs:8059` khóa đệm `'xhxp_' + tuần + lop.replace(/[^\w]/g,'_')` | Hai lớp chỉ khác ký tự ngoài a–z0–9 dùng chung bộ đệm 5 phút: lớp "12.1" thấy bảng XP tuần của lớp "12/1". "12 Lý" / "12 Lí", "12 Văn" / "12 Vạn" cũng chung khóa ("12_L_"). Tên lớp kiểu này hiếm. Mã băm `hhtl_` của Pha 14 có cùng cách làm. | M-F2 | Dùng `bdHash_(lop)` hoặc `Utilities.base64EncodeWebSafe(lop)` trong khóa đệm. |
| L-N2 | Nhẹ | `assets/js/app.js:2993` `renderBoard15` (chỉ `ldIntroWire` ở `:2867` tự mời) | Đặc tả §2 / Q3: hộp chọn biệt danh hiện lần đầu em mở đề Thi đua / Luyện tập **hoặc mục Xếp hạng**. Mở Xếp hạng trước (bảng Thi đua) thì không có hộp. Em thấy tên máy đặt mà không được hỏi. | G-KT3 | Trong `renderBoard15` (bảng biệt danh) và `renderXpTuan`, gọi cùng đoạn "mời một lần" như `ldIntroWire`. |
| L-N3 | Nhẹ | `app.js:2951` `<button class="btn btn-sm" id="ldBdDoi">` | Nút "Đổi" biệt danh ở Thành tích cao 34 px, dưới mức 44 px đặc tả ghi. Pha 14 đã sửa lỗi giống vậy (G-KT9). | G-KT10 | Bỏ `btn-sm` hoặc đặt `min-height: 44px`. |
| L-N4 | Nhẹ | `Code.gs:992` `apiLeaderboard_` (học sinh) + giao diện Pha 14 (`2442829:assets/js/app.js:2841`) | Trang cũ còn mở với máy chủ 1.16.0. "Tổng hợp" báo "Chưa có ai làm bài". Đề Thi đua: cột Họ tên, Lớp trống. Đề Kiểm tra chưa đóng: "Bạn đang xếp hạng **undefined/0** với 7,78 điểm". Không lộ tên, không lỗi JS. Ít gặp: Code.gs dán ở đợt B, sau khi giao diện mới đã lên. | G-KT13 (ảnh `kt15-09/10/11`) | Ghi vào báo cáo cho thầy: sau khi dán Code.gs 1.16.0, nhắc em tải lại trang. Hoặc máy chủ trả thêm `hoTen: bietDanh` cho bảng biệt danh khi gặp trang cũ (không cần). |
| L-N5 | Nhẹ | `Code.gs:8032` (chỉ xét `ketThuc`) | Thầy bấm **Đóng đề** sớm (trạng thái DONG) trước giờ đóng ghi trên đề: học sinh vẫn thấy "hiện sau giờ đóng đề (giờ cũ)". Đúng chữ đặc tả, nhưng có thể không đúng ý thầy. | M-B3 | Hỏi thầy. Nếu muốn: đề DONG thì coi như đã tới giờ đóng. |
| L-N6 | Nhẹ | `Code.gs:7952` `if (ten === bdTen_(st)) return {daChon:true…}` không ghi | Hộp mở sẵn chip đầu là biệt danh máy gán. Em bấm "Dùng “Nam Châm Hiền Hòa”" thì thấy toast "Đã lưu", nhưng máy không ghi. Lần sau `bietDanhCuaEm` vẫn `daChon=false`, Thành tích ghi "Máy đặt sẵn", thầy thấy "chưa chọn", máy khác lại mời chọn. Biệt danh máy gán còn có thể trùng (L-V1). | M-E4 | Khi `!str_(st.bietDanh)`: ghi `bietDanh = ten` (lần đầu, không tính lượt). |
| L-N7 | Nhẹ | `Code.gs:7861` `bdKhoa_` | Biệt danh toàn chữ ngoại ("Нейтрино") được nhận, khóa so trùng là chuỗi rỗng. Em thứ hai đặt tên ngoại khác hẳn ("光子君") bị báo sai "Đã có bạn dùng". | M-D4 | Hết khi sửa L-V4 (2). |
| L-N8 | Nhẹ | `Code.gs:7915` `bdGon_` (nhận mọi kiểu); `:7903` | `ten: true` lưu thành "true". Biệt danh toàn số "0912345678" được nhận, dù hộp dặn "không dùng số điện thoại". | M-D5 | `typeof ten !== 'string'` thì báo lỗi; bắt buộc có ít nhất 1 chữ cái; chặn từ 6 chữ số liền trở lên. |
| L-N9 | Nhẹ (hỏi thầy) | `Code.gs` `nhomView_` (`ban[]`: tên + nhân vật + cấp) và `apiXepHangXpTuan_` (biệt danh + nhân vật + cấp) | Bạn cùng nhóm thấy tên + nhân vật + cấp của nhau. Ở bảng XP tuần lớp, cặp (nhân vật, cấp) thường chỉ khớp 1 dòng, nên em biết biệt danh của bạn cùng nhóm, rồi biết điểm của bạn ở mọi đề Thi đua / Luyện tập. Đặc tả nói bạn cùng nhóm "đã biết nhau", nhưng ghép được cả điểm. | M-C4 | Hỏi thầy có chấp nhận không. Nếu không: bảng biệt danh bỏ cấp (chỉ giữ nhân vật), hoặc bỏ nhân vật ở bảng XP tuần. |

### Ghi chú: bản đang sửa (chưa commit)
Khi em kiểm xong, thư mục làm việc đã có bản Code.gs đang sửa theo soát (`docs/bao-cao/pha-15-soat.md`, chưa commit). Em chạy lại `tests/pha15-kiem-thu.test.js` trên bản đó: 26/26 đạt, còn 5 ghi nhận.
- **Đã hết:**
  - L-V1: trên bảng, hai em không còn trùng tên, dù `bdAuto_` vẫn trùng;
  - L-V2, L-V5, L-N6, L-N7;
  - L-N1: phần "12/1" và "12.1".
- **Còn:**
  - L-V3;
  - L-V4: chỉ còn "L0n", "Đ1t";
  - L-N5, L-N8, L-N9.

Bảng ở mục 4 là kết quả trên commit `6ae0325`. Chạy lại bản commit: `CODE_PATH=<Code.gs của 6ae0325> node tests/pha15-kiem-thu.test.js` cho 26 ca đạt, 12 ghi nhận.

## 5. Kết luận
**ĐẠT có điều kiện.** Q1–Q8 và các ca TC-15.x đạt; bộ của người làm đạt lại (11/11, 47/47). Không hồi quy Pha 13–14. Riêng tư ở dữ liệu gửi về đạt (không mã, tên, lớp trong bảng biệt danh). Xem bảng không ghi Sheet. Giao diện chịu được HTML, biệt danh dài, chế độ tối, bàn phím.
Trước khi gộp nên sửa:
- **L-V1** (biệt danh máy gán trùng);
- **L-V2** (biệt danh = tên thật);
- **L-V4 + L-V5** (bộ lọc: NFKC, chỉ chữ Latin, từ tục viết liền);
- **L-V3** (bài nộp muộn ở bảng Kiểm tra).

Các lỗi này đều nằm trong `Code.gs` vùng biệt danh và `xhHocSinh_`, sửa xong thì tăng `APP_VERSION` 1.16.1.
L-N3 sửa một dòng CSS. L-N5 và L-N9 cần hỏi thầy.

## Người làm đã sửa (16/12/2026, Code.gs 1.16.1)
| Mã | Đã làm |
|---|---|
| L-V1 | Biệt danh máy gán không trùng (cấp theo thứ tự mã HS, xem soát S-2). |
| L-V2 | Không nhận tên thật của chính em, hai chữ cuối họ tên bạn khác (soát S-6). |
| L-V3 | Bảng đề Kiểm tra có giờ đóng mở lúc **giờ đóng + thời gian làm bài + 2 phút** (bài làm dở lúc đóng đề nộp nốt), và chỉ tính bài nộp trước lúc đó: xem bảng rồi mới nộp thì không lên bảng. M-B1, M-B2, G-KT7 đã sửa theo luật mới. **Cần thầy xác nhận** (lệch nhẹ so với Q2 "sau giờ đóng"). |
| L-V4, L-V5 | Bộ lọc mới (soát S-1): chỉ chữ tiếng Việt / Latin, chặn viết liền, đổi dấu thanh, số thay chữ. |
| L-N1 | Khóa đệm theo lớp dùng mã băm (soát S-8). |
| L-N2 | Mời chọn biệt danh lần đầu vào bảng biệt danh (soát S-9). |
| L-N3 | Nút "Đổi" cao 44 px. |
| L-N4 | Giữ nguyên: trang cũ còn mở chỉ lệch đến khi em tải lại trang; không lộ tên, không lỗi. |
| L-N5 | **Hỏi thầy** (báo cáo pha): thầy bấm Đóng đề sớm thì có mở bảng Kiểm tra ngay không. |
| L-N6 | Bấm dùng biệt danh máy gán thì ghi lại (soát S-5). |
| L-N7 | Hết, vì không còn nhận chữ ngoại. |
| L-N8 | Chỉ nhận chuỗi; không nhận dãy từ 5 chữ số liền (số điện thoại, mã). |
| L-N9 | **Hỏi thầy** (báo cáo pha): bạn cùng nhóm có thể ghép nhân vật + cấp để đoán biệt danh. |

Sau khi sửa: `tests/pha15-kiem-thu.test.js` 26 ca đạt, còn 2 ghi nhận (L-N5, L-N9); `tests/pha15-kiem-thu.e2e.js` 34 kiểm tra đạt, 1 ghi nhận (L-N4).
