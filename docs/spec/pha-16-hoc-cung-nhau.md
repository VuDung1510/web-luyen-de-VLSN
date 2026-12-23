# Pha 16 — Bạn đồng hành B: học cùng nhau

**Trạng thái: giáo viên đã duyệt 18/12/2026, chốt Q1–Q8 theo đề xuất** (thiết kế `docs/spec/mau/pha-16.html`, 10 màn). Q8: ảnh giữ tới khi thầy xóa, máy không tự xóa ảnh cũ. Soạn 18/12/2026.

Ảnh các màn: `docs/bao-cao/anh/pha-16/thiet-ke/s1.jpg` … `s10.jpg`.

Nguồn (QUYET-DINH mục 4):
- **"Game hóa — bổ sung (3)":** Bạn đồng hành có phòng học chung, câu cả nhóm hay sai, hỏi đáp theo từng câu; nhóm không thấy điểm cụ thể của bạn khác.
- **"Game hóa — bổ sung 2 (1)":**
  - Không có phòng chat chung. Mỗi câu hỏi gắn với một câu trong đề, trả lời bằng chữ (có công thức) **và** ảnh chụp lời giải viết tay (ảnh nén, lưu thư mục Drive riêng).
  - Người hỏi bấm "Hiểu rồi" thì người giảng được XP (có giới hạn mỗi ngày).
  - Lọc từ cấm, nút báo cáo; thầy xem và vào giảng được.
  - Không được hỏi nhóm câu thuộc đề Kiểm tra hoặc Thi đua đang mở.
- Pha 13 đã làm phần A (nhóm, lửa nhóm, mục tiêu tuần, cổ vũ). Bản phác thảo cũ: `docs/spec/mau/ban-dong-hanh.html` (màn ②).

## Tóm tắt cho giáo viên
- **Hỏi nhóm theo câu (phần chính):**
  - Ở câu sai trong **Sổ tay** hoặc trang xem lại bài làm, em bấm **"🙋 Hỏi nhóm"**. Em gõ chỗ chưa hiểu (có công thức) và chụp kèm một ảnh nếu muốn.
  - Bạn trong nhóm **giảng bằng chữ + công thức + ảnh lời giải viết tay**.
  - Em bấm **"❤️ Hiểu rồi"** thì bạn giảng được **+10 XP** (tối đa 30 XP/ngày từ việc giảng). Bấm "🤔 Vẫn chưa hiểu" thì nhóm được nhắc giảng thêm.
  - Mỗi câu hỏi là một trang riêng gắn với câu đó. **Không có phòng chat chung.**
- **Câu cả nhóm hay sai:** thẻ Nhóm hiện tối đa 5 câu mà từ 2 bạn trở lên **đang sai** (chưa sửa xanh trong Sổ tay), kèm "3/4 bạn đang sai". **Không ghi tên ai sai** (Q4). Có nút **"Làm đề chung"** để cả nhóm cùng làm lại các câu đó.
- **Phòng học chung (hẹn giờ làm đề chung):**
  - Một bạn hẹn giờ cho cả nhóm cùng làm **một đề chung**: đề nhanh 10 phút theo một bài, hoặc đề "câu cả nhóm hay sai".
  - Các bạn bấm "Nhận lời". Đề mở từ giờ hẹn đến hết ngày đó.
  - Nộp xong, em thấy **mỗi câu có mấy bạn đúng** (không ghi tên), rồi bấm "Hỏi nhóm" ngay ở câu mình sai.
- **An toàn:**
  - Lọc từ tục; mỗi lời hỏi, lời giảng và ảnh đều có nút **🚩 Báo cáo**.
  - Nội dung bị báo cáo **ẩn với cả nhóm cho tới khi thầy xem** (Q6).
  - Thầy thấy **mọi câu hỏi của mọi nhóm**, giảng được (hiện "Thầy"), ẩn hoặc xóa được.
- **Ảnh lời giải:**
  - Máy em tự nén ảnh trước khi gửi (cạnh dài tối đa 1600 px, khoảng 200–400 KB).
  - Ảnh lưu ở thư mục Drive riêng "Luyện đề — Ảnh hỏi đáp nhóm", **không mở công khai**: chỉ bạn trong nhóm và thầy xem được (Q1).
- **Trang chủ không thêm ô nào** (M5). Lời nhờ giảng và lời báo "bạn đã hiểu" hiện ở **ô thông báo có sẵn** của Pha 13 (cùng chỗ cổ vũ), cộng chấm đỏ trên mục Thành tích (Q7).
- Riêng tư như Pha 13: bạn **không thấy điểm, XP hay danh sách câu sai** của nhau. Em chỉ lộ một câu sai khi **chính em** bấm Hỏi nhóm.
- Code.gs **1.17.0**, dán ở **đợt B** (sau Pha 17).

## Khớp mục tiêu
| Mục tiêu | Pha 16 giúp thế nào |
|---|---|
| M3 luyện đề, sửa lỗi sai nhanh | Trực tiếp: câu sai được bạn giảng ngay trong ngày, có ảnh lời giải viết tay. "Câu cả nhóm hay sai" và đề chung đẩy cả nhóm sửa đúng câu yếu. |
| M2 cải thiện điểm | Hiểu thật câu sai (bấm "Hiểu rồi" sau khi được giảng) thay vì chỉ xem đáp án. Người giảng cũng chắc kiến thức hơn. |
| M1 làm đề tốt hơn | Phòng học chung hẹn giờ cùng làm đề; đề chung tính XP và lửa nhóm như bài luyện thường. |
| M4 đánh giá đúng năng lực | Thầy thấy câu nào nhiều nhóm hỏi, nhóm nào hay sai câu nào, để giảng lại trên lớp. |
| M6 hứng thú, thói quen | Giảng cho bạn được XP và lời cảm ơn; hẹn giờ cùng làm đề tạo nhịp học chung. |
| M7 ôn cao điểm | Trước kỳ thi, nhóm cùng sửa câu yếu chung thay vì mỗi em tự lo. |

Khớp 6/7 (M1, M2, M3, M4, M6, M7). M5: giữ trang chủ gọn, không thêm ô. Tiến độ ghi M3, M6 là chính.

**Rủi ro:**
- **Chép đáp án đề đang mở:** chặn hỏi câu của đề Kiểm tra / Thi đua đang mở (đã chốt) và câu em chưa được xem lời giải (Q2).
- **Cày XP bằng giảng:** mỗi câu hỏi chỉ một người được XP, tối đa 30 XP/ngày, lời giảng phải đủ dài hoặc có ảnh (Q3).
- **Nội dung xấu:** lọc từ tục, báo cáo ẩn ngay, thầy xem được hết (Q6).

## Phạm vi
Làm trong Pha 16:
- hỏi nhóm theo câu (hỏi, giảng, Hiểu rồi / Vẫn chưa hiểu, ảnh, báo cáo);
- câu cả nhóm hay sai;
- phòng học chung (hẹn giờ đề chung, so sánh từng câu);
- phần thầy: khung Hỏi đáp các nhóm, thầy giảng, ẩn/xóa, cài đặt.

Không làm:
- **Hỏi thầy khi em chưa có nhóm:** chưa làm. Em chưa có nhóm thì nút "Hỏi nhóm" ghi "Vào nhóm để hỏi bạn" (để pha sau cân nhắc "Hỏi thầy").
- **Chat, gọi video, học trực tuyến cùng lúc:** không làm (đã chốt không có phòng chat). "Phòng học chung" là hẹn giờ cùng làm một đề, không phải phòng trò chuyện.
- **Hỏi đáp giữa các nhóm / cả lớp:** không làm; chỉ trong nhóm của em và thầy.
- Huy hiệu cho việc giảng: không thêm huy hiệu mới ở pha này. Bộ "Bạn đồng hành" của Pha 14 có thể đếm thêm ở pha sau.

## Thiết kế kỹ thuật

### 1. Dữ liệu
- **Trang mới `HoiDap`** (mỗi hàng một lời hỏi hoặc một lời giảng; chỉ ghi thêm, trừ cột trạng thái):
  - `id` (Mã), `luc` (Lúc), `nhom` (Mã nhóm), `tu` (Mã HS hoặc `GV`), `cha` (Mã câu hỏi gốc; ô trống = đây là câu hỏi);
  - `cau` (Khóa câu, như Sổ tay: mã kho hoặc `mãĐề#stt`), `ref` (JSON vị trí câu: `{ex,s}` / `{q}`, `k`, `h` — để hiện lại đúng câu);
  - `noiDung` (chữ, tối đa 600 ký tự với câu hỏi, 1 500 với lời giảng), `anh` (mã file Drive, tối đa 1 ảnh);
  - `trangThai`: câu hỏi `MO` / `HIEU` / `DONG`; lời giảng trống hoặc `HIEU` (lời được bấm Hiểu rồi);
  - `theoDoi` (JSON mã HS bạn "cũng chưa hiểu"), `hieu` (JSON mã HS đã bấm Hiểu rồi lời này), `thuong` (lời giảng đã được XP: mã HS nhận), `chuaHieu` (lúc người hỏi bấm Vẫn chưa hiểu);
  - `baoCao` (JSON: ai báo, lúc), `an` (`CHO_THAY` khi bị báo cáo; `THAY_AN` khi thầy ẩn; `XOA` khi thầy xóa — hàng giữ lại, ảnh vào thùng rác), `capNhat`.
  - *(khi làm, 18/12)* thêm cột ở trang `ThanhTich`: `hdXem` (Xem hỏi đáp lúc — mốc để tính chấm đỏ / thông báo trang chủ; chỉ ghi khi có việc mới).
- **Trang mới `NhomPhong`** (phòng học chung):
  - `id`, `nhom`, `taoBoi`, `taoLuc`, `gio` (giờ hẹn, giờ VN), `kieu` (`BAI` đề nhanh một bài / `CHUNG_SAI` câu cả nhóm hay sai), `bai`, `tieuDe`, `qids` (JSON danh sách câu, cố định khi tạo), `phut`, `nhanLoi` (JSON mã HS), `trangThai` (trống / `HUY`; Chờ / Đang mở / Xong tính theo giờ), `thuong` (JSON mã HS đã nhận +10 XP).
  - Bài làm đề chung lưu ở `KetQuaLuyenTap` như bài luyện thường, `kieu` = `PHONG`, `examId` = mã phòng.
- **`CaiDat` mới:**
  - `CHO_HOI_DAP` (mặc định CO; cần Thành tích và Nhóm học bật);
  - `CHO_PHONG_HOC` (mặc định CO);
  - `HOI_DAP_XP` (10), `HOI_DAP_XP_NGAY` (30);
  - `HOI_DAP_TU_CAM` (thầy thêm từ cấm, cách nhau dấu phẩy).
- **Script Properties:** `HOI_DAP_FOLDER` (máy tự tạo thư mục lần đầu có ảnh, như `IMAGE_FOLDER`).
- `NhatKyXP` ghi thêm 2 loại: `GIANG` (người giảng được Hiểu rồi), `PHONG` (thưởng làm đề chung, Q5).

### 2. Hỏi nhóm theo câu
- **Nút "🙋 Hỏi nhóm"** ở:
  - từng câu trong Sổ tay (màn 4);
  - câu sai ở trang xem lại bài làm và trang so sánh của đề chung (màn 3).
- **Câu được hỏi (Q2):** em đã làm câu đó **và** đã được xem lời giải của câu đó (cùng luật mở lời giải hiện có), **và** câu không thuộc đề Kiểm tra / Thi đua đang mở. Câu bị chặn thì nút xám, ghi lý do: "Đề còn mở tới 21:00 18/12 — hỏi nhóm sau giờ này".
- **Em chưa có nhóm**, hoặc nhóm chỉ có 1 bạn: nút ghi "Vào nhóm để hỏi bạn" → thẻ Nhóm.
- **Soạn câu hỏi (màn 5):**
  - Câu hiện ở đầu (nội dung, hình, phương án); đáp án của em ẩn, bấm "Hiện bài làm của em" mới thấy.
  - Ô chữ "Em chưa hiểu chỗ nào?", 10–600 ký tự. Công thức gõ giữa `$…$`, có ô xem trước bằng KaTeX (như phần soạn đề của thầy).
  - Nút **📷 Thêm ảnh** (chụp hoặc chọn), tối đa 1 ảnh.
- **Một câu chỉ một câu hỏi đang mở trong nhóm:** bạn khác cùng sai câu đó thì bấm **"🙋 Mình cũng chưa hiểu"** để theo dõi chung, không tạo câu hỏi mới. Người theo dõi cũng bấm Hiểu rồi được.
- **Giới hạn:** mỗi em tối đa 3 câu hỏi mới/ngày, 5 câu đang mở cùng lúc (Q8).
- **Giảng (màn 6):**
  - Bạn trong nhóm và thầy giảng bằng chữ (tối đa 1 500 ký tự, có công thức) và/hoặc 1 ảnh.
  - Lời giảng **phải có ảnh hoặc ít nhất 20 ký tự**, để không giảng "a", "ok" lấy XP.
  - Không giới hạn số lời giảng trong một câu.
- **Hiểu rồi / Vẫn chưa hiểu:**
  - Người hỏi (hoặc người theo dõi) bấm **"❤️ Hiểu rồi"** dưới một lời giảng. Người giảng được **+`HOI_DAP_XP`** XP.
  - Luật XP (Q3):
    - mỗi câu hỏi chỉ **một** lời giảng được XP (lần bấm Hiểu rồi đầu tiên);
    - không tự giảng cho mình;
    - người giảng tối đa `HOI_DAP_XP_NGAY` XP/ngày từ việc giảng; XP này nằm trong trần XP ngày chung (250) như mọi XP khác;
    - thầy giảng thì không có XP.
  - Người hỏi bấm Hiểu rồi thì câu hỏi chuyển `HIEU`, xếp xuống cuối danh sách. Câu trong Sổ tay **không tự đổi màu**: em vẫn phải làm lại đúng mới xanh (luật Sổ tay giữ nguyên).
  - **"🤔 Vẫn chưa hiểu":** câu hỏi nổi lên đầu, cả nhóm nhận lời nhắc "Vy vẫn chưa hiểu câu 7".
- **Tự đóng:** câu hỏi không có hoạt động 14 ngày thì `DONG` (vẫn đọc được, không giảng thêm). Người hỏi tự đóng được.
- **Lọc chữ:** dùng danh sách từ tục của biệt danh (Pha 15) cộng `HOI_DAP_TU_CAM`. Bỏ các từ chỉ cấm trong biệt danh ("chó", "vãi", "ngu"), vì đề Vật lý có thể có các chữ này. Có từ tục thì báo "Lời của em có từ không phù hợp", không gửi.
- **Không gửi được số điện thoại, đường link:** chuỗi 9 chữ số liền trở lên và chữ `http` / `www` bị chặn (tránh trao đổi ngoài web).

### 3. Ảnh lời giải
- **Nén trên máy em**, trước khi gửi:
  - cạnh dài tối đa 1600 px, JPEG chất lượng 0,72;
  - bỏ thông tin EXIF (vị trí GPS…) vì ảnh được vẽ lại qua `canvas`.
  - Ảnh sau nén lớn hơn 600 KB thì nén tiếp tới 1200 px, rồi báo lỗi nếu vẫn quá.
- **Máy chủ:** nhận base64 tối đa 800 KB, chỉ `image/jpeg`; lưu vào thư mục `HOI_DAP_FOLDER`, tên file `hd-<mã>.jpg`.
- **Riêng tư (Q1, đề xuất A):** file **không chia sẻ công khai**. Lệnh `hoiDapAnh {id}` trả ảnh (base64) **chỉ** cho bạn trong nhóm của câu hỏi và thầy. Chậm hơn ảnh đề khoảng 1–2 giây; giao diện hiện khung mờ trong lúc tải.
- **Thầy xóa / ẩn** một lời có ảnh thì file chuyển vào thùng rác Drive.

### 4. Câu cả nhóm hay sai
- Với mỗi bạn trong nhóm: danh sách câu **đang sai** = lần làm gần nhất sai và câu chưa xanh trong Sổ tay (dùng `nbCompute_` / `wrongList_` sẵn có).
- Câu có **từ 2 bạn trở lên** đang sai, bỏ câu bị chặn (đề đang mở). Xếp theo số bạn sai, rồi lần sai gần nhất. Lấy tối đa 5 câu.
- Hiện: phần, chủ đề, đầu câu (60 ký tự), "3/4 bạn đang sai". **Không tên** (Q4).
- Nút **"Làm đề chung (N câu)"** → mở hộp hẹn giờ phòng học chung với kiểu `CHUNG_SAI` (màn 2).
- **Tốc độ:** tính khi mở thẻ Nhóm, đệm 10 phút theo nhóm (`ScriptCache`). Nộp bài không tính lại.

### 5. Phòng học chung
- **Hẹn (màn 2):** bạn trong nhóm chọn:
  - **Đề:** "Đề nhanh 10 phút — chọn bài" (luật đề nhanh có sẵn) hoặc "Câu cả nhóm hay sai (N câu)".
  - **Giờ:** từ 15 phút sau tới 3 ngày tới, theo mốc 15 phút.
  - Câu của đề chốt khi hẹn, **mọi bạn cùng một bộ câu** (trộn phương án vẫn theo từng em).
- Mỗi nhóm có **tối đa 1 phòng đang chờ**. Người hẹn hủy được trước giờ.
- **Nhận lời:** bạn bấm "Nhận lời". Ô thông báo trang chủ của bạn báo "Lan hẹn cả nhóm làm Đề nhanh — Sóng cơ lúc 20:00".
- **Mở:** từ giờ hẹn đến 23:59 cùng ngày. Không cần nhận lời trước mới làm. Mỗi em làm **1 lượt**, tính như một bài luyện tập: XP luyện, lửa nhóm, mục tiêu tuần, Sổ tay.
- **So sánh (màn 3), sau khi em nộp:**
  - Bảng từng câu: đúng/sai của em, và "3/4 bạn đúng" (đếm các bạn đã nộp). **Không tên, không điểm của bạn.**
  - Câu em sai có nút "🙋 Hỏi nhóm". Câu nhiều bạn sai được tô nổi.
- **Thưởng (Q5):** khi từ 2 bạn trở lên (và ít nhất một nửa nhóm) nộp đề chung trong giờ mở, mỗi bạn đã nộp được **+10 XP "Học cùng nhau"** (một lần mỗi phòng, trong trần ngày).

### 6. Máy chủ (Code.gs 1.17.0; `FEATURES` thêm `"hoiDap"`)
Lệnh học sinh:
- `hoiDapNhom` → câu hỏi của nhóm (mới nhất, tối đa 30, mỗi câu kèm số lời giảng, trạng thái, người theo dõi), câu cả nhóm hay sai, phòng đang chờ / hôm nay.
- `hoiDapSoan {key | rid+stt}` → câu, bài làm của em, lý do chặn (nếu có), câu hỏi trùng đang mở, số câu còn được hỏi hôm nay (mở màn soạn từ Sổ tay hoặc trang kết quả).
- `hoiDapDaXem` → ghi mốc đã xem (tắt chấm đỏ).
- `hoiDapXem {id}` → câu (nội dung đầy đủ qua `nbResolve_`), lời hỏi, các lời giảng (tên gọi + nhân vật như thẻ Nhóm, không có điểm).
- `hoiDapHoi {key | rid+stt, noiDung, anh?}`, `hoiDapGiang {id, noiDung, anh?}`, `hoiDapHieu {id}` (id = lời giảng), `hoiDapChuaHieu {id}`, `hoiDapTheoDoi {id}`, `hoiDapDong {id}`, `hoiDapBaoCao {id}`, `hoiDapAnh {id}`.
- `phongHen {kieu, bai?, gio}`, `phongNhanLoi {id}`, `phongHuy {id}`, `phongBatDau {id}` (dùng luồng luyện tập có sẵn với bộ câu cố định), `phongSoSanh {id}`.

Lệnh giáo viên:
- `adminHoiDapList {loc: "can_xem"|"chua_giang"|"tat_ca", lop?}`, `adminHoiDapXem {id}`, `adminHoiDapGiang {id, noiDung, anh?}`, `adminHoiDapAn {id, an: "BO"|"AN"|"XOA"}` (*khi làm*: gộp lệnh xóa vào `adminHoiDapAn`, không có `adminHoiDapXoa` riêng). Thầy tải ảnh bằng chính `hoiDapAnh`.

Quyền:
- Mọi lệnh học sinh kiểm em **đang ở nhóm** của câu hỏi / phòng. Em rời nhóm thì không xem được nữa.
- Lời giảng của em vẫn ở lại nhóm cũ, hiện tên gọi như cũ.

Tốc độ:
- Đọc `HoiDap` một lần cho cả thẻ Nhóm, đệm theo nhóm, xóa đệm khi có lời mới.
- Nộp bài thi / luyện thường **không** đọc `HoiDap`.

### 7. Giao diện học sinh (màn 1–8)
- **Thành tích → Nhóm (màn 1):** dưới phần Pha 13, thêm 3 khối:
  1. Phòng học chung (đang chờ / đang mở / "Hẹn giờ làm đề chung");
  2. 🙋 Hỏi đáp của nhóm (câu chưa hiểu lên đầu, chấm đỏ câu có lời mới);
  3. 📌 Câu cả nhóm hay sai.
- **Màn 2:** hộp hẹn giờ.
- **Màn 3:** so sánh sau đề chung.
- **Màn 4:** Sổ tay có nút Hỏi nhóm (và nút xám khi bị chặn).
- **Màn 5:** soạn câu hỏi.
- **Màn 6:** trang câu hỏi (câu, lời hỏi, lời giảng có ảnh, nút Hiểu rồi / Vẫn chưa hiểu / Giảng / 🚩).
- **Màn 7:** soạn lời giảng có ảnh (xem trước công thức, ảnh đã nén, dung lượng).
- **Màn 8:** trang chủ — ô thông báo có sẵn hiện lời nhờ giảng / "đã hiểu nhờ em +10 XP" / lời hẹn.
- Chế độ tối, 390 px, bàn phím, nút cao ≥ 44 px như các pha trước. Máy chủ cũ (chưa có `hoiDap`) thì không có gì mới.

### 8. Giao diện giáo viên (màn 9–10)
- **Học sinh → Nhóm học → thẻ mới "Hỏi đáp" (màn 9):**
  - lọc: **Cần xem** (bị báo cáo), **Chưa ai giảng quá 24 giờ**, Tất cả; lọc theo lớp;
  - mỗi câu hỏi: nhóm, câu, lời hỏi, số lời giảng;
  - thầy mở ra giảng (hiện "Thầy"), ẩn hoặc bỏ ẩn, xóa.
  - Tổng quan có thêm một dòng: "🙋 N câu hỏi cần thầy xem".
- **Cài đặt (màn 10):** `CHO_HOI_DAP`, `CHO_PHONG_HOC`, `HOI_DAP_XP`, `HOI_DAP_XP_NGAY`, `HOI_DAP_TU_CAM`.

### 9. Tương thích
- **Máy chủ cũ:** không có nút Hỏi nhóm, thẻ Nhóm như Pha 13.
- **Sheet cũ:** `setup` thêm 2 trang mới và cài đặt; chạy lại an toàn.
- Tắt `CHO_HOI_DAP`: ẩn nút và khối Hỏi đáp; dữ liệu giữ nguyên, thầy vẫn xem được.
- Tắt `CHO_PHONG_HOC`: ẩn khối phòng học chung; phòng đang chờ coi như hủy.

### 10. Việc giáo viên cần làm (đợt B, ghi vào `docs/VIEC-GIAO-VIEN.md` khi làm)
1. Dán Code.gs bản cuối đợt B, triển khai Phiên bản mới, chạy `setup`.
2. Lần đầu có em gửi ảnh, Apps Script **xin thêm quyền Drive** nếu bản trước chưa có quyền tạo file. Thầy chạy `setup` một lần để cấp quyền trước.
3. (Nếu muốn) thêm từ cấm vào `HOI_DAP_TU_CAM`.

## Câu hỏi cho giáo viên
1. **Ảnh lời giải: riêng tư hay mở bằng link?**
   - **A (đề xuất):** file không chia sẻ; chỉ bạn trong nhóm và thầy xem được qua máy chủ. Chậm hơn 1–2 giây mỗi ảnh.
   - B: chia sẻ "ai có link đều xem được" như ảnh đề. Nhanh hơn, nhưng link lọt ra ngoài thì ai cũng mở được ảnh chữ viết của em.
2. **Câu nào được hỏi nhóm?** Đã chốt: không hỏi câu của đề Kiểm tra / Thi đua đang mở.
   - **Đề xuất thêm:** em phải đã làm câu đó và đã được xem lời giải. Như vậy đề Luyện tập "hiện lời giải sau hạn" cũng chờ tới hạn; đề Luyện tập hiện lời giải ngay thì hỏi được ngay.
3. **XP cho người giảng:** **đề xuất +10 XP** mỗi lần được bấm Hiểu rồi.
   - Mỗi câu hỏi chỉ một người được XP; tối đa 30 XP/ngày từ giảng.
   - Lời giảng phải có ảnh hoặc từ 20 ký tự. Thầy giảng không tính XP. Người hỏi không có XP (để không hỏi bừa lấy XP).
4. **Câu cả nhóm hay sai có ghi tên không?** **Đề xuất: không tên**, chỉ "3/4 bạn đang sai", giữ đúng "nhóm không thấy điểm/câu sai của nhau" (Pha 13). Em muốn thì tự bấm Hỏi nhóm.
5. **Phòng học chung:**
   - **Đề xuất:** hẹn giờ một đề chung (đề nhanh một bài hoặc câu cả nhóm hay sai); mở từ giờ hẹn đến hết ngày; nộp xong thấy mỗi câu mấy bạn đúng (không tên).
   - Thưởng **+10 XP** mỗi bạn khi từ 2 bạn (và ít nhất nửa nhóm) cùng làm xong.
   - Thầy có muốn thêm "cả nhóm làm cùng lúc, đồng hồ chung" không? Đề xuất **không** (khó cho em bận giờ khác nhau, và phải mở máy chủ liên tục).
6. **Báo cáo:** **đề xuất:** một bạn bấm 🚩 là lời đó (cả ảnh) **ẩn với cả nhóm ngay**, ghi "Đang chờ thầy xem"; thầy bỏ ẩn hoặc xóa. Nhóm chỉ 2–4 bạn nên báo cáo bừa ít, an toàn cho em quan trọng hơn.
7. **Báo cho em ở đâu?** **Đề xuất:** dùng ô thông báo có sẵn ở trang chủ (cùng chỗ cổ vũ, Pha 13) cho 3 việc: bạn nhờ giảng, "Vy đã hiểu nhờ em +10 XP", lời hẹn phòng học. Cộng chấm đỏ trên Thành tích. Không thêm ô mới.
8. **Giới hạn:** **đề xuất:**
   - mỗi em tối đa 3 câu hỏi mới/ngày, 5 câu đang mở cùng lúc;
   - câu hỏi tự đóng sau 14 ngày không ai đụng tới;
   - ảnh giữ tới khi thầy xóa (Drive của thầy; mỗi ảnh khoảng 300 KB, 200 em × 50 ảnh ≈ 3 GB).
   - Thầy muốn máy tự xóa ảnh cũ sau một năm học không?

## Kiểm thử
### Máy chủ (`tests/pha16.test.js`)
- TC-16.1 Hỏi: câu chưa làm / chưa được xem lời giải / đề Kiểm tra hay Thi đua đang mở bị từ chối; câu hợp lệ tạo được; câu đã có câu hỏi mở thì thành "theo dõi".
- TC-16.2 Quyền: em ngoài nhóm không xem, không giảng, không tải ảnh được; em rời nhóm mất quyền; thầy xem được mọi nhóm.
- TC-16.3 Giảng + Hiểu rồi: +10 XP đúng một lần mỗi câu hỏi; không tự giảng cho mình; trần 30/ngày; lời ngắn không ảnh bị từ chối; thầy giảng không có XP.
- TC-16.4 Lọc chữ: từ tục, số điện thoại, link bị chặn; "con chó", "ngủ" trong lời giảng vẫn được.
- TC-16.5 Ảnh: quá 800 KB, sai kiểu bị từ chối; file không chia sẻ công khai; `hoiDapAnh` chỉ trả cho nhóm + thầy.
- TC-16.6 Báo cáo: ẩn với cả nhóm, thầy thấy ở "Cần xem", bỏ ẩn hiện lại.
- TC-16.7 Câu cả nhóm hay sai: đúng số bạn, bỏ câu đã xanh / đề đang mở, không có tên hay mã học sinh trong dữ liệu trả về.
- TC-16.8 Phòng học: hẹn trong khung giờ, một phòng chờ mỗi nhóm, mọi bạn cùng bộ câu, ngoài giờ không làm được, mỗi em 1 lượt; so sánh chỉ có số đếm; thưởng +10 khi đủ người, đúng một lần.
- TC-16.9 Giới hạn: 3 câu hỏi/ngày, 5 câu mở; tự đóng sau 14 ngày.
- TC-16.10 Nộp bài thường không đọc `HoiDap`, số lần ghi Sheet không đổi.
- TC-16.11 Sheet cũ / máy chủ cũ / tắt công tắc.

### Giao diện (`tests/pha16.e2e.js`, 390×844 và 1280×800, có chế độ tối)
- Sổ tay → Hỏi nhóm → soạn có công thức + ảnh (ảnh mẫu 4000×3000 được nén < 600 KB) → bạn thấy ở ô thông báo → giảng có ảnh → Hiểu rồi → +10 XP ở ô thông báo người giảng.
- Câu bị chặn hiện nút xám có lý do. Em chưa có nhóm: "Vào nhóm để hỏi bạn".
- Phòng học chung: hẹn → nhận lời → làm → so sánh → Hỏi nhóm từ câu sai.
- Báo cáo ẩn ngay; thầy thấy ở "Cần xem", giảng, bỏ ẩn.
- Không lộ điểm của bạn ở mọi màn; không tràn ngang 390 px; bàn phím trong hộp soạn.

## Thứ tự làm
1. Máy chủ: dữ liệu, hỏi/giảng/hiểu, quyền, lọc, ảnh, XP → `tests/pha16.test.js`.
2. Câu cả nhóm hay sai, phòng học chung.
3. Giao diện học sinh, rồi giáo viên → `tests/pha16.e2e.js`, ảnh.
4. Soát code, kiểm thử độc lập, khách hàng, báo cáo.
